// The local dev server, run against a throwaway folder on a free port.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { request } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";

import { createSiteServer } from "../scripts/serve.mjs";

describe("the local server", () => {
  let dir;
  let server;

  // node:http rather than fetch, which would normalise ../ before sending it.
  const get = (path, method = "GET") =>
    new Promise((done, fail) => {
      const req = request({ host: "127.0.0.1", port: server.address().port, path, method }, (res) => {
        let body = "";
        res.on("data", (chunk) => (body += chunk));
        res.on("end", () => done({ status: res.statusCode, headers: res.headers, body }));
      });
      req.on("error", fail);
      req.end();
    });

  before(async () => {
    dir = mkdtempSync(join(tmpdir(), "serve-"));
    const site = join(dir, "site");
    mkdirSync(join(site, "dist"), { recursive: true });
    mkdirSync(join(dir, "site-private"));
    writeFileSync(join(site, "index.html"), "home");
    writeFileSync(join(site, "404.html"), "missing");
    writeFileSync(join(site, "dist", "main.js"), "export {};");
    writeFileSync(join(dir, "secret.txt"), "secret");
    writeFileSync(join(dir, "site-private", "secret.txt"), "secret");
    server = createSiteServer(site);
    await new Promise((ready) => server.listen(0, "127.0.0.1", ready));
  });

  after(async () => {
    await new Promise((closed) => server.close(closed));
    rmSync(dir, { recursive: true, force: true });
  });

  it("serves index.html at the root, query string or not", async () => {
    for (const path of ["/", "/?theme=nord"]) {
      const res = await get(path);
      assert.equal(res.status, 200);
      assert.equal(res.body, "home");
      assert.match(res.headers["content-type"], /^text\/html/);
    }
  });

  it("sends modules as JavaScript, or the browser refuses them", async () => {
    const res = await get("/dist/main.js");
    assert.equal(res.status, 200);
    assert.match(res.headers["content-type"], /^text\/javascript/);
  });

  it("turns caching off", async () => {
    assert.equal((await get("/")).headers["cache-control"], "no-store");
  });

  it("answers a missing or malformed address with 404.html", async () => {
    for (const path of ["/nope", "/dist/", "/%E0%A4%A"]) {
      const res = await get(path);
      assert.equal(res.status, 404, path);
      assert.equal(res.body, "missing", path);
    }
  });

  it("never leaves the served folder", async () => {
    for (const path of ["/../secret.txt", "/%2e%2e/secret.txt", "/..%2fsite-private/secret.txt"]) {
      const res = await get(path);
      assert.equal(res.status, 404, path);
      assert.equal(res.body, "missing", path);
    }
  });

  it("answers HEAD without a body and refuses other methods", async () => {
    const head = await get("/", "HEAD");
    assert.equal(head.status, 200);
    assert.equal(head.headers["content-length"], "4");
    assert.equal(head.body, "");
    assert.equal((await get("/", "POST")).status, 405);
  });
});
