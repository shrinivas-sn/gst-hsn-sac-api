"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { createApp } = require("../src/app");

test("successful lookups are CDN cached; errors and freshness are not", async () => {
  const server = createApp({ rateLimit: false }).app.listen(0);
  try {
    await new Promise((resolve) => server.once("listening", resolve));
    const header = async (path) =>
      (await fetch(`http://127.0.0.1:${server.address().port}${path}`)).headers.get("cache-control");
    assert.match(await header("/v1/hsn/chapters"), /s-maxage=86400/);
    assert.match(await header("/v1/sac/search?q=legal"), /s-maxage=86400/);
    assert.equal(await header("/v1/hsn/search"), null);
    assert.equal(await header("/v1/sac/000000"), null);
    assert.equal(await header("/v1/freshness"), "no-store");
    assert.equal(await header("/health"), null);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
