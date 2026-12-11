const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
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

function walk(directory, readDirectory = fs.readdirSync) {
  const entries = readDirectory(directory, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    if (entry.isSymbolicLink()) {
      continue;
    }

    if (entry.isDirectory()) {
      if (!excludedDirectories.has(entry.name)) {
        files.push(...walk(path.join(directory, entry.name), readDirectory));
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

function scanRepository(
  root,
  readFile = (filePath) => fs.readFileSync(filePath, "utf8"),
  readDirectory = fs.readdirSync,
) {
  const findings = [];
  const readFailures = [];

  for (const filePath of walk(root, readDirectory)) {
    let content;
    try {
      content = readFile(filePath);
    } catch (error) {
      readFailures.push({
        file: path.relative(root, filePath),
        code: error && typeof error.code === "string" ? error.code : "READ_FAILED",
      });
      continue;
    }

    for (const pattern of secretPatterns) {
      if (pattern.test(content)) {
        findings.push(path.relative(root, filePath));
        break;
      }
    }
  }

  return { findings, readFailures };
}

test("repository text contains no common MCP or Jira credential patterns", () => {
  const { findings, readFailures } = scanRepository(repositoryRoot);
  const readFailureSummary = readFailures
    .map(({ file, code }) => `${file} (${code})`)
    .join(", ");

  assert.deepEqual(readFailures, [], `Unable to read repository text files: ${readFailureSummary}`);
  assert.deepEqual(findings, [], `Potential secrets found in: ${findings.join(", ")}`);
});

test("repository secret scan ignores symbolic-link entries", () => {
  const symlinkEntry = {
    name: "linked.md",
    isSymbolicLink: () => true,
    isDirectory: () => false,
  };
  const result = scanRepository(
    repositoryRoot,
    () => assert.fail("Symbolic link target must not be read"),
    () => [symlinkEntry],
  );

  assert.deepEqual(result, { findings: [], readFailures: [] });
});

test("repository secret scan reports per-file read failures", (t) => {
  const repository = fs.mkdtempSync(path.join(os.tmpdir(), "secret-scan-read-error-test-"));
  const unreadableFile = path.join(repository, "unreadable.md");
  fs.writeFileSync(unreadableFile, "ordinary text", "utf8");
  t.after(() => fs.rmSync(repository, { recursive: true, force: true }));

  const result = scanRepository(repository, (filePath) => {
    if (filePath === unreadableFile) {
      const error = new Error("Permission denied");
      error.code = "EACCES";
      throw error;
    }
    return fs.readFileSync(filePath, "utf8");
  });

  assert.deepEqual(result.readFailures, [
    { file: "unreadable.md", code: "EACCES" },
  ]);
});
