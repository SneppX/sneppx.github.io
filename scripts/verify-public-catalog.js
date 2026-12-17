"use strict";

const fs = require("node:fs");
const path = require("node:path");

const API_URL = "https://api.github.com/orgs/SneppX/repos?type=public&per_page=100&sort=full_name";

function canonicalRepositoryName(repositoryUrl) {
  try {
    const url = new URL(repositoryUrl);
    if (url.protocol !== "https:" || url.hostname.toLowerCase() !== "github.com") return null;
    const parts = url.pathname.split("/").filter(Boolean);
    if (parts.length !== 2 || parts[0].toLowerCase() !== "sneppx") return null;
    return `${parts[0]}/${parts[1]}`.toLowerCase();
  } catch {
    return null;
  }
}

function comparePublicRepositories(catalog, repositories) {
  const expected = new Set(repositories.map((repository) => String(repository.full_name || "").toLowerCase()));
  const counts = new Map();
  const invalid = [];

  for (const entry of catalog.repositories || []) {
    const name = canonicalRepositoryName(entry.repository);
    if (!name) {
      invalid.push(entry.slug || entry.name || "(unnamed catalog entry)");
      continue;
    }
    counts.set(name, (counts.get(name) || 0) + 1);
  }

  const actual = new Set(counts.keys());
  const missing = [...expected].filter((name) => !actual.has(name)).sort();
  const stale = [...actual].filter((name) => !expected.has(name)).sort();
  const duplicates = [...counts.entries()].filter(([, count]) => count > 1).map(([name]) => name).sort();

  return { missing, stale, duplicates, invalid };
}

function delay(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

async function requestPage(url, token, attempt = 0) {
  const headers = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "SneppX-public-catalog-validation"
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(url, { headers });
  } catch (error) {
    if (attempt < 2) {
      await delay(500 * (attempt + 1));
      return requestPage(url, token, attempt + 1);
    }
    throw new Error(`GitHub API request failed after retries: ${error.message}`);
  }

  if (!response.ok) {
    const retryable = response.status === 429 || response.status >= 500 ||
      (response.status === 403 && response.headers.get("x-ratelimit-remaining") === "0");
    if (retryable && attempt < 2) {
      const retryAfter = Number(response.headers.get("retry-after"));
      await delay(Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 500 * (attempt + 1));
      return requestPage(url, token, attempt + 1);
    }
    throw new Error(`GitHub API returned ${response.status}: ${await response.text()}`);
  }

  return response;
}

async function fetchPublicRepositories(token = process.env.GITHUB_TOKEN) {
  const repositories = [];
  let url = API_URL;

  while (url) {
    const response = await requestPage(url, token);
    const page = await response.json();
    if (!Array.isArray(page)) throw new Error("GitHub API returned an unexpected public repository response.");
    repositories.push(...page);

    const nextLink = (response.headers.get("link") || "")
      .split(",")
      .find((part) => /rel="next"/.test(part));
    url = nextLink ? (nextLink.match(/<([^>]+)>/) || [])[1] || null : null;
  }

  return repositories;
}

async function main() {
  const root = path.resolve(__dirname, "..");
  const catalogPath = path.join(root, "data", "repositories.json");
  const catalog = JSON.parse(fs.readFileSync(catalogPath, "utf8"));
  const repositories = await fetchPublicRepositories();
  const result = comparePublicRepositories(catalog, repositories);

  if (result.missing.length || result.stale.length || result.duplicates.length || result.invalid.length) {
    console.error("Public repository catalog does not match the current GitHub organization inventory.");
    if (result.missing.length) console.error("Missing public repositories:", result.missing.join(", "));
    if (result.stale.length) console.error("Entries that are no longer public:", result.stale.join(", "));
    if (result.duplicates.length) console.error("Duplicate catalog entries:", result.duplicates.join(", "));
    if (result.invalid.length) console.error("Invalid repository URLs:", result.invalid.join(", "));
    process.exitCode = 1;
    return;
  }

  const software = catalog.repositories.filter((entry) => entry.kind === "software").length;
  const resources = catalog.repositories.filter((entry) => entry.kind === "organization-resource").length;
  console.log(`Verified ${repositories.length} public repositories: ${software} software projects and ${resources} organization resources.`);
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}

module.exports = { canonicalRepositoryName, comparePublicRepositories, fetchPublicRepositories };
