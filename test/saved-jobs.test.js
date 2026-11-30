import { test } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../server.js";

async function withServer(run) {
  const server = createApp();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;
  try {
    await run(baseUrl);
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
}

async function jsonRequest(baseUrl, path, options) {
  const response = await fetch(`${baseUrl}${path}`, options);
  return { status: response.status, body: await response.json() };
}

test("GET /api/saved starts with an empty list", async () => {
  await withServer(async (baseUrl) => {
    const result = await jsonRequest(baseUrl, "/api/saved");
    assert.equal(result.status, 200);
    assert.deepEqual(result.body, { savedJobs: [] });
  });
});

test("POST /api/saved saves a valid job and GET returns it", async () => {
  await withServer(async (baseUrl) => {
    const saved = await jsonRequest(baseUrl, "/api/saved", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jobId: "j1" }),
    });
    assert.equal(saved.status, 201);
    assert.equal(saved.body.job.id, "j1");
    const listed = await jsonRequest(baseUrl, "/api/saved");
    assert.deepEqual(listed.body.savedJobs.map((job) => job.id), ["j1"]);
  });
});

test("saving the same job twice does not create a duplicate", async () => {
  await withServer(async (baseUrl) => {
    const options = { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jobId: "j2" }) };
    assert.equal((await jsonRequest(baseUrl, "/api/saved", options)).status, 201);
    const duplicate = await jsonRequest(baseUrl, "/api/saved", options);
    assert.equal(duplicate.status, 200);
    assert.equal(duplicate.body.alreadySaved, true);
    const listed = await jsonRequest(baseUrl, "/api/saved");
    assert.equal(listed.body.savedJobs.length, 1);
  });
});

test("POST rejects a missing jobId and an unknown job", async () => {
  await withServer(async (baseUrl) => {
    const headers = { "content-type": "application/json" };
    const missing = await jsonRequest(baseUrl, "/api/saved", { method: "POST", headers, body: JSON.stringify({}) });
    assert.equal(missing.status, 400);
    const unknown = await jsonRequest(baseUrl, "/api/saved", { method: "POST", headers, body: JSON.stringify({ jobId: "unknown" }) });
    assert.equal(unknown.status, 404);
  });
});

test("DELETE removes a saved job and reports an unknown saved job", async () => {
  await withServer(async (baseUrl) => {
    await jsonRequest(baseUrl, "/api/saved", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jobId: "j3" }),
    });
    const deleted = await jsonRequest(baseUrl, "/api/saved/j3", { method: "DELETE" });
    assert.equal(deleted.status, 200);
    assert.equal(deleted.body.deleted, true);
    const missing = await jsonRequest(baseUrl, "/api/saved/j3", { method: "DELETE" });
    assert.equal(missing.status, 404);
    const listed = await jsonRequest(baseUrl, "/api/saved");
    assert.deepEqual(listed.body.savedJobs, []);
  });
});

test("malformed JSON returns a 400 response without crashing the server", async () => {
  await withServer(async (baseUrl) => {
    const result = await jsonRequest(baseUrl, "/api/saved", {
      method: "POST", headers: { "content-type": "application/json" }, body: "{invalid",
    });
    assert.equal(result.status, 400);
    assert.match(result.body.error, /valid JSON/);
  });
});
