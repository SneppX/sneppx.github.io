const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const htmlPath = path.join(root, "index.html");
const html = fs.readFileSync(htmlPath, "utf8");

test("homepage has essential document metadata and landmarks", () => {
  assert.match(html, /<html lang="en"/);
  assert.match(html, /<title>SneppX/);
  assert.match(html, /name="description"/);
  assert.match(html, /<main id="main">/);
  assert.match(html, /<a class="skip-link" href="#main">/);
});

test("homepage exposes the primary organization sections", () => {
  for (const id of ["work", "engineering", "resources"]) {
    assert.match(html, new RegExp('id="' + id + '"'));
    assert.match(html, new RegExp('href="#' + id + '"'));
  }
});

test("all local HTML references resolve inside the repository", () => {
  const references = [...html.matchAll(/\b(?:href|src)="([^"]+)"/g)].map((match) => match[1]);
  for (const reference of references) {
    if (/^(?:https?:|mailto:|tel:|#|data:|javascript:)/i.test(reference)) continue;
    const pathname = decodeURIComponent(reference.split(/[?#]/, 1)[0]);
    const target = path.resolve(root, pathname || ".");
    assert.ok(target === root || target.startsWith(root + path.sep), "reference escapes site root: " + reference);
    assert.ok(fs.existsSync(target), "missing local reference: " + reference);
  }
});

test("site stylesheet and browser script exist", () => {
  assert.ok(fs.statSync(path.join(root, "css/site.css")).size > 0);
  assert.ok(fs.statSync(path.join(root, "js/site.js")).size > 0);
  assert.ok(fs.statSync(path.join(root, "assets/brand/sneppx-symbol.svg")).size > 0);
});

test("browser script contains no remote runtime dependency", () => {
  const script = fs.readFileSync(path.join(root, "js/site.js"), "utf8");
  assert.doesNotMatch(script, /https?:\/\//);
  assert.match(script, /aria-expanded/);
  assert.match(script, /prefers-color-scheme|dataset\.theme|setTheme/);
});
