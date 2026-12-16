"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const { createApp } = require("../src/app");

let server;
let baseUrl;

test.before(async () => {
  const { app } = createApp({ rateLimit: false });
  await new Promise((resolve) => {
    server = http.createServer(app);
    server.listen(0, () => {
      const port = server.address().port;
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

test("GET / returns 200 with health and API info", async () => {
  const res = await fetch(`${baseUrl}/`);
  assert.equal(res.status, 200);
  const json = await res.json();

  assert.equal(json.success, true);
  assert.equal(json.data.name, "GST HSN/SAC Classification API");
  assert.equal(json.data.status, "healthy");
  assert.ok(Array.isArray(json.data.endpoints));
  assert.ok(json.data.endpoints.length >= 5);
  assert.ok(json.data.stats.total_hsn_codes > 16000);
  assert.ok(json.data.stats.total_sac_codes > 500);
});

test("CORS headers are present on all routes", async () => {
  const res = await fetch(`${baseUrl}/`, { method: "OPTIONS" });
  assert.equal(res.headers.get("access-control-allow-origin"), "*");
});

test("GET /v1/hsn/search requires q parameter", async () => {
  const res = await fetch(`${baseUrl}/v1/hsn/search`);
  assert.equal(res.status, 400);
  const json = await res.json();

  assert.equal(json.success, false);
  assert.equal(json.error.code, "MISSING_PARAM");
  assert.ok(json.error.message.includes("Query parameter 'q' is required"));
});

test("GET /v1/hsn/search returns matching items", async () => {
  const res = await fetch(`${baseUrl}/v1/hsn/search?q=horses`);
  assert.equal(res.status, 200);
  const json = await res.json();

  assert.equal(json.success, true);
  assert.ok(Array.isArray(json.data));
  assert.ok(json.data.length > 0);
  assert.equal(json.meta.query, "horses");
  assert.ok(json.data.some((d) => d.code === "0101"));
});

test("GET /v1/hsn/:code returns exact match", async () => {
  const res = await fetch(`${baseUrl}/v1/hsn/0101`);
  assert.equal(res.status, 200);
  const json = await res.json();

  assert.equal(json.success, true);
  assert.equal(json.data.code, "0101");
  assert.equal(json.data.type, "goods");
  assert.ok(json.data.description.toLowerCase().includes("horses"));
  assert.equal(Object.keys(json.data).some((key) => /rate|tax|condition/i.test(key)), false);
});

test("classification responses do not expose unverified tax rates", async () => {
  for (const path of ["/v1/hsn/search?q=horses", "/v1/hsn/chapters/01", "/v1/sac/search?q=construction", "/v1/sac/995411"]) {
    const res = await fetch(`${baseUrl}${path}`);
    assert.equal(res.status, 200, path);
    const json = await res.json();
    const records = Array.isArray(json.data) ? json.data : [json.data];
    assert.ok(records.length > 0, path);
    for (const record of records) {
      assert.equal(Object.keys(record).some((key) => /rate|tax|condition/i.test(key)), false, path);
    }
  }
});

test("HSN endpoint cannot return a SAC record", async () => {
  const res = await fetch(`${baseUrl}/v1/hsn/995411`);
  assert.equal(res.status, 404);
});

test("GET /v1/hsn/:code returns 404 for unknown code", async () => {
  const res = await fetch(`${baseUrl}/v1/hsn/00000000`);
  assert.equal(res.status, 404);
  const json = await res.json();

  assert.equal(json.success, false);
  assert.equal(json.error.code, "NOT_FOUND");
});

test("GET /v1/hsn/chapters returns chapter list", async () => {
  const res = await fetch(`${baseUrl}/v1/hsn/chapters`);
  assert.equal(res.status, 200);
  const json = await res.json();

  assert.equal(json.success, true);
  assert.ok(Array.isArray(json.data));
  assert.ok(json.data.length >= 90);
  const ch10 = json.data.find((c) => c.chapter === "10");
  assert.ok(ch10);
  assert.equal(ch10.name, "Cereals");
});

test("GET /v1/hsn/chapters/:chapter returns items in chapter", async () => {
  const res = await fetch(`${baseUrl}/v1/hsn/chapters/10`);
  assert.equal(res.status, 200);
  const json = await res.json();

  assert.equal(json.success, true);
  assert.ok(Array.isArray(json.data));
  assert.ok(json.data.length > 0);
  assert.equal(json.meta.chapter, "10");
  assert.ok(json.data.every((item) => item.code.startsWith("10")));
});

test("GET /v1/hsn/chapters/:chapter returns 404 for nonexistent chapter", async () => {
  const res = await fetch(`${baseUrl}/v1/hsn/chapters/999`);
  assert.equal(res.status, 404);
  const json = await res.json();

  assert.equal(json.success, false);
  assert.equal(json.error.code, "NOT_FOUND");
});

test("GET /v1/sac/search requires q parameter", async () => {
  const res = await fetch(`${baseUrl}/v1/sac/search`);
  assert.equal(res.status, 400);
  const json = await res.json();

  assert.equal(json.success, false);
  assert.equal(json.error.code, "MISSING_PARAM");
});

test("GET /v1/sac/search returns matching services", async () => {
  const res = await fetch(`${baseUrl}/v1/sac/search?q=construction`);
  assert.equal(res.status, 200);
  const json = await res.json();

  assert.equal(json.success, true);
  assert.ok(Array.isArray(json.data));
  assert.ok(json.data.length > 0);
  assert.ok(json.data.some((d) => d.code === "995411"));
});

test("GET /v1/sac/:code returns exact service match", async () => {
  const res = await fetch(`${baseUrl}/v1/sac/995411`);
  assert.equal(res.status, 200);
  const json = await res.json();

  assert.equal(json.success, true);
  assert.equal(json.data.code, "995411");
  assert.equal(json.data.type, "service");
  assert.ok(json.data.description.toLowerCase().includes("construction"));
});

test("GET /v1/freshness reports the pinned upstream snapshot", async () => {
  const res = await fetch(`${baseUrl}/v1/freshness`);
  assert.equal(res.status, 200);
  const json = await res.json();

  assert.equal(json.success, true);
  assert.match(json.data.source_date, /^\d{4}-\d{2}-\d{2}$/);
  assert.match(json.data.source_commit, /^[a-f0-9]{40}$/);
  assert.equal(json.data.source_repo, "QuantumByteStudios/gst-hsn-sac-codes");
  assert.ok(Number.isInteger(json.data.age_days));
  assert.equal(json.data.row_counts.hsn, 16825);
  assert.equal(json.data.row_counts.sac, 568);
});

test("GET / advertises the snapshot date", async () => {
  const json = await (await fetch(`${baseUrl}/`)).json();
  assert.match(json.data.source_date, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(json.data.endpoints.includes("GET /v1/freshness"));
});

test("data files match the checksums recorded in meta.json", () => {
  const { checkSnapshot } = require("../scripts/check-snapshot");
  assert.deepEqual(checkSnapshot().errors, []);
});

test("upstream check flags drift only when the newest data commit differs", async () => {
  const { checkUpstream } = require("../scripts/check-snapshot");
  const meta = { source_repo: "owner/repo", source_commit: "aaa" };
  const reply = (sha) => async () => ({
    ok: true,
    json: async () => [{ sha, commit: { committer: { date: "2026-01-01T00:00:00Z" } } }],
  });
  assert.equal((await checkUpstream(meta, reply("aaa"))).drift, false);
  assert.equal((await checkUpstream(meta, reply("bbb"))).drift, true);
  await assert.rejects(checkUpstream(meta, async () => ({ ok: false, status: 403 })), /403/);
});

test("GET /v1/nonexistent returns 404", async () => {
  const res = await fetch(`${baseUrl}/v1/nonexistent`);
  assert.equal(res.status, 404);
  const json = await res.json();

  assert.equal(json.success, false);
  assert.equal(json.error.code, "NOT_FOUND");
});

test("upstream 404 is reported as gone (exit 3)", async () => {
  const { runSnapshotCheck } = require("../scripts/check-snapshot");
  const { result, exitCode } = await runSnapshotCheck({
    upstream: true,
    fetchImpl: async () => ({ ok: false, status: 404 }),
  });
  assert.equal(exitCode, 3);
  assert.equal(result.upstream.status, "gone");
});

test("upstream 500 stays an error (exit 1)", async () => {
  const { runSnapshotCheck } = require("../scripts/check-snapshot");
  const { result, exitCode } = await runSnapshotCheck({
    upstream: true,
    fetchImpl: async () => ({ ok: false, status: 500 }),
  });
  assert.equal(exitCode, 1);
  assert.ok(result.errors.some((e) => e.includes("500")));
});
