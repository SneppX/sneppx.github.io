const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { comparePublicRepositories } = require("../scripts/verify-public-catalog");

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
});

test("browser script contains no remote runtime dependency", () => {
  const script = fs.readFileSync(path.join(root, "js/site.js"), "utf8");
  assert.doesNotMatch(script, /https?:\/\//);
  assert.match(script, /aria-expanded/);
  assert.match(script, /prefers-color-scheme|dataset\.theme|setTheme/);
});


test("public repository catalog contains only valid public entry types", () => {
  const catalog = JSON.parse(fs.readFileSync(path.join(root, "data/repositories.json"), "utf8"));
  assert.equal(catalog.schema_version, 1);
  assert.equal(catalog.organization, "SneppX");
  assert.match(catalog.policy, /Only public/i);
  assert.equal(catalog.repositories.length, 7);
  assert.equal(new Set(catalog.repositories.map((item) => item.slug)).size, 7);
  for (const item of catalog.repositories) {
    assert.ok(["software", "organization-resource"].includes(item.kind));
    for (const field of ["name", "slug", "category", "description", "maturity", "repository", "documentation"]) {
      assert.equal(typeof item[field], "string", item.slug + " missing " + field);
      assert.ok(item[field].length > 0, item.slug + " empty " + field);
    }
    assert.match(item.repository, /^https:\/\/github\.com\/SneppX\//);
    assert.match(item.documentation, /^https:\/\//);
    const detailDirectory = item.kind === "software" ? "projects" : "resources";
    assert.match(item.details, new RegExp("^https://sneppx\\.github\\.io/" + detailDirectory + "/[a-z0-9.-]+\\.html$"));
  }
  assert.ok(catalog.repositories.some((item) => item.slug === "sneppx.github.io" && item.kind === "organization-resource"));
  assert.ok(!catalog.repositories.some((item) => /bashlit/i.test(item.name + " " + item.slug)));
});

test("repository directory has accessible controls and local assets", () => {
  const page = fs.readFileSync(path.join(root, "projects.html"), "utf8");
  assert.match(page, /<html lang="en"/);
  assert.match(page, /<main id="main">/);
  assert.match(page, /id="project-search"/);
  assert.match(page, /id="project-kind"/);
  assert.match(page, /aria-live="polite"/);
  assert.match(page, /role="alert"/);
  assert.match(page, /js\/projects\.js/);
  const directoryScript = fs.readFileSync(path.join(root, "js/projects.js"), "utf8");
  assert.match(directoryScript, /data\/repositories\.json/);
  for (const reference of [...page.matchAll(/\b(?:href|src)="([^"]+)"/g)].map((match) => match[1])) {
    if (/^(?:https?:|mailto:|tel:|#|data:|javascript:)/i.test(reference)) continue;
    const target = path.resolve(root, decodeURIComponent(reference.split(/[?#]/, 1)[0]) || ".");
    assert.ok(target === root || target.startsWith(root + path.sep), "reference escapes site root: " + reference);
    assert.ok(fs.existsSync(target), "missing local reference: " + reference);
  }
});

test("repository directory renders catalog entries without HTML injection", () => {
  const script = fs.readFileSync(path.join(root, "js/projects.js"), "utf8");
  assert.match(script, /textContent/);
  assert.match(script, /replaceChildren/);
  assert.doesNotMatch(script, /\.innerHTML\s*=/);
  assert.match(script, /noopener noreferrer/);
  assert.match(script, /response\.ok/);
});


test("unapproved organization artwork is not presented as official branding", () => {
  const pages = [html, fs.readFileSync(path.join(root, "projects.html"), "utf8")];
  for (const page of pages) {
    assert.ok(!page.includes("assets/brand/sneppx-symbol.svg"));
    assert.ok(!page.includes('<link rel="icon"'));
    assert.ok(page.includes("<span>SneppX</span>"));
  }
  const stylesheet = fs.readFileSync(path.join(root, "css/site.css"), "utf8");
  assert.ok(!stylesheet.includes(".brand img"));
  assert.ok(!stylesheet.includes(".footer-brand img"));
});


test("every public repository resolves to an evidence-based detail page", () => {
  const catalog = JSON.parse(fs.readFileSync(path.join(root, "data/repositories.json"), "utf8"));
  assert.equal(catalog.repositories.length, 7);
  for (const item of catalog.repositories) {
    const pathname = new URL(item.details).pathname;
    const pagePath = path.join(root, pathname.replace(/^\/+/, ""));
    assert.ok(fs.existsSync(pagePath), item.slug + " detail page is missing");
    const page = fs.readFileSync(pagePath, "utf8");
    assert.match(page, /<html lang="en"/);
    assert.match(page, /<main id="main">/);
    assert.ok(page.includes(item.name), item.slug + " page does not identify the repository");
    assert.ok(page.includes(item.repository), item.slug + " page is missing its source link");
    assert.ok(page.includes(item.documentation), item.slug + " page is missing its primary information link");
    assert.ok(!page.includes("assets/brand/sneppx-symbol.svg"));
    assert.ok(!page.includes('<link rel="icon"'));

    const references = [...page.matchAll(/\b(?:href|src)="([^"]+)"/g)].map((match) => match[1]);
    for (const reference of references) {
      if (/^(?:https?:|mailto:|tel:|#|data:|javascript:)/i.test(reference)) continue;
      const target = path.resolve(path.dirname(pagePath), decodeURIComponent(reference.split(/[?#]/, 1)[0]) || ".");
      assert.ok(target === root || target.startsWith(root + path.sep), "reference escapes site root: " + reference);
      assert.ok(fs.existsSync(target), item.slug + " has missing local reference: " + reference);
    }
  }
});

test("directory distinguishes project profiles from resource details", () => {
  const script = fs.readFileSync(path.join(root, "js/projects.js"), "utf8");
  assert.match(script, /repository\.details/);
  assert.match(script, /Project overview/);
  assert.match(script, /Resource details/);
  assert.match(script, /Documentation/);
});


test("organization pages have metadata, navigation, and valid local references", () => {
  const pages = ["about.html", "documentation.html", "contributing.html", "contact.html", "technology.html", "updates.html"];
  for (const filename of pages) {
    const page = fs.readFileSync(path.join(root, filename), "utf8");
    assert.match(page, /<html lang="en"/);
    assert.match(page, /<title>/);
    assert.match(page, /<main id="main">/);
    for (const reference of [...page.matchAll(/\b(?:href|src)="([^"]+)"/g)].map((match) => match[1])) {
      if (/^(?:https?:|mailto:|tel:|#|data:|javascript:)/i.test(reference)) continue;
      const target = path.resolve(root, decodeURIComponent(reference.split(/[?#]/, 1)[0]) || ".");
      assert.ok(target === root || target.startsWith(root + path.sep), "reference escapes site root: " + reference);
      assert.ok(fs.existsSync(target), filename + " has missing local reference: " + reference);
    }
  }
});

test("all detail pages link to organization navigation", () => {
  const pages = [
    "index.html", "projects.html",
    "projects/sneppx-alg.html", "projects/vstodo.html", "projects/sfaa.html",
    "resources/sneppxov.html", "resources/brandings.html", "resources/github.html"
  ];
  for (const filename of pages) {
    const page = fs.readFileSync(path.join(root, filename), "utf8");
    assert.ok(page.includes("documentation.html"), filename + " is missing documentation navigation");
    assert.ok(page.includes("about.html"), filename + " is missing about navigation");
    assert.ok(page.includes("contributing.html"), filename + " is missing contributing navigation");
  }
});


test("public inventory verifier detects missing, stale, duplicate, and invalid entries", () => {
  const catalog = {
    repositories: [
      { slug: "alpha", repository: "https://github.com/SneppX/alpha" },
      { slug: "beta", repository: "https://github.com/SneppX/beta" }
    ]
  };
  const matching = comparePublicRepositories(catalog, [
    { full_name: "SneppX/alpha" },
    { full_name: "SneppX/beta" }
  ]);
  assert.deepEqual(matching, { missing: [], stale: [], duplicates: [], invalid: [] });

  const mismatch = comparePublicRepositories({
    repositories: [
      { slug: "alpha", repository: "https://github.com/SneppX/alpha" },
      { slug: "alpha-copy", repository: "https://github.com/SneppX/alpha" },
      { slug: "stale", repository: "https://github.com/SneppX/stale" },
      { slug: "invalid", repository: "https://example.com/not-a-repository" }
    ]
  }, [
    { full_name: "SneppX/alpha" },
    { full_name: "SneppX/new-public-repo" }
  ]);
  assert.deepEqual(mismatch, {
    missing: ["sneppx/new-public-repo"],
    stale: ["sneppx/stale"],
    duplicates: ["sneppx/alpha"],
    invalid: ["invalid"]
  });
});
