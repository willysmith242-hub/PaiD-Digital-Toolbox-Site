import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";
import test from "node:test";

const workerSource = await readFile(new URL("../service-worker.js", import.meta.url), "utf8");

function makeWorker({ online = true, cached = new Map() } = {}) {
  const listeners = new Map();
  const writes = [];
  const cache = {
    async match(request) {
      const key = typeof request === "string" ? request : request.url;
      return cached.get(key) || null;
    },
    async put(request, response) {
      const key = typeof request === "string" ? request : request.url;
      cached.set(key, response);
      writes.push(key);
    },
    async addAll() {},
  };
  const caches = {
    async open() { return cache; },
    async match(request) { return cache.match(request); },
    async keys() { return ["paid-toolbox-public-v6"]; },
    async delete() { return true; },
  };
  const self = {
    location: { origin: "https://toolbox.test" },
    addEventListener(name, callback) { listeners.set(name, callback); },
    async skipWaiting() {},
    async clientsClaim() {},
    clients: { async claim() {} },
  };
  const fetch = async request => {
    if (!online) throw new Error("offline");
    return { ok: true, type: "basic", body: "network:" + request.url, clone() { return this; } };
  };
  runInNewContext(workerSource, { self, caches, fetch, URL, Promise });
  return {
    writes,
    async dispatch(request) {
      let responsePromise;
      const event = {
        request,
        respondWith(value) { responsePromise = Promise.resolve(value); },
        waitUntil(value) { return value; },
      };
      listeners.get("fetch")(event);
      assert.ok(responsePromise, "service worker should call respondWith for same-origin GET");
      return responsePromise;
    },
  };
}

test("navigation requests prefer the network and update the cached page", async () => {
  const worker = makeWorker();
  const request = { method: "GET", mode: "navigate", url: "https://toolbox.test/modeller.html" };
  const response = await worker.dispatch(request);
  assert.equal(response.body, "network:https://toolbox.test/modeller.html");
  assert.deepEqual(worker.writes, [request.url]);
});

test("offline navigation falls back to the cached page, then the offline page", async () => {
  const pageUrl = "https://toolbox.test/modeller.html";
  const cachedPage = { body: "cached modeller" };
  const workerWithPage = makeWorker({ online: false, cached: new Map([[pageUrl, cachedPage]]) });
  const request = { method: "GET", mode: "navigate", url: pageUrl };
  assert.equal(await workerWithPage.dispatch(request), cachedPage);

  const offlinePage = { body: "offline guide" };
  const workerWithoutPage = makeWorker({
    online: false,
    cached: new Map([["./offline.html", offlinePage]]),
  });
  assert.equal(await workerWithoutPage.dispatch(request), offlinePage);
});

test("static assets use cache-first and cache successful network responses", async () => {
  const cachedAsset = { body: "cached css" };
  const worker = makeWorker({
    cached: new Map([["https://toolbox.test/styles.css", cachedAsset]]),
  });
  const cachedResponse = await worker.dispatch({
    method: "GET", mode: "cors", url: "https://toolbox.test/styles.css",
  });
  assert.equal(cachedResponse, cachedAsset);
  assert.deepEqual(worker.writes, []);

  const workerForMiss = makeWorker();
  const response = await workerForMiss.dispatch({
    method: "GET", mode: "cors", url: "https://toolbox.test/new.css",
  });
  assert.equal(response.body, "network:https://toolbox.test/new.css");
  assert.deepEqual(workerForMiss.writes, ["https://toolbox.test/new.css"]);
});


test("non-GET and cross-origin requests are left to the browser", async () => {
  let responseHandled = false;
  const listeners = new Map();
  // The harness dispatch helper intentionally asserts respondWith, so inspect
  // the registered fetch listener directly for requests the worker must ignore.
  const source = workerSource;
  const self = {
    location: { origin: "https://toolbox.test" },
    addEventListener(name, callback) { listeners.set(name, callback); },
    clients: { async claim() {} },
    async skipWaiting() {},
  };
  const cache = { async addAll() {}, async match() { return null; }, async put() {} };
  const caches = { async open() { return cache; }, async keys() { return []; }, async delete() { return true; }, async match() { return null; } };
  runInNewContext(source, { self, caches, fetch: async () => { throw new Error("unexpected fetch"); }, URL, Promise });
  for (const request of [
    { method: "POST", mode: "cors", url: "https://toolbox.test/api" },
    { method: "GET", mode: "cors", url: "https://third-party.test/library.js" },
  ]) {
    const event = { request, respondWith() { responseHandled = true; } };
    listeners.get("fetch")(event);
    assert.equal(responseHandled, false);
  }
});
