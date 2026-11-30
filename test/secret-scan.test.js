const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const repositoryRoot = path.resolve(__dirname, "..");
const excludedDirectories = new Set([".git", "node_modules", "coverage"]);
const includedExtensions = new Set([
  ".md",
  ".json",
  ".js",
  ".yaml",
  ".yml",
  ".env",
  ".txt",
]);

const secretPatterns = [
  /(?<![A-Za-z0-9_-])(client_secret|refresh_token|access_token)\s*[:=]\s*[^\s,"'}]+/i,
  /authorization\s*[:=]\s*(bearer\s+)?[A-Za-z0-9._~-]{20,}/i,
  /(?:mcp|jira).{0,40}(?:api[_-]?key|token|secret)\s*[:=]\s*[^\s,"'}]+/i,
];

function walk(directory) {
  const entries = fs.readdirSync(directory, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (!excludedDirectories.has(entry.name)) {
        files.push(...walk(path.join(directory, entry.name)));
      }
      continue;
    }

    const extension = path.extname(entry.name).toLowerCase();
    if (includedExtensions.has(extension) || entry.name.startsWith(".env")) {
      files.push(path.join(directory, entry.name));
    }
  }

  return files;
}

test("repository text contains no common MCP or Jira credential patterns", () => {
  const findings = [];

  for (const filePath of walk(repositoryRoot)) {
    const content = fs.readFileSync(filePath, "utf8");

    for (const pattern of secretPatterns) {
      if (pattern.test(content)) {
        findings.push(path.relative(repositoryRoot, filePath));
        break;
      }
    }
  }

  assert.deepEqual(findings, [], `Potential secrets found in: ${findings.join(", ")}`);
});
