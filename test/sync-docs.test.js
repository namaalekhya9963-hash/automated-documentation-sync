const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");

const { syncDocuments } = require("../scripts/sync-docs");

const jiraData = {
  key: "KAN-2",
  summary: "Implement Agentic SDLC automated documentation sync",
  status: "In Progress",
  updated: "2026-11-27T16:22:42.016+0530",
  description: [
    "## Objective",
    "",
    "Implement the Agentic SDLC capstone workflow for automated documentation synchronization using GitHub Copilot Agent Mode.",
    "",
    "## Acceptance Criteria",
    "",
    "* All lifecycle documents exist in the repository.",
    "* Verification scripts pass.",
    "* MCP credentials are not committed.",
    "* Jira OAuth is authorized.",
    "* Pull request 2 is merged.",
  ].join("\n"),
};

const githubData = {
  repository: "namaalekhya9963-hash/automated-documentation-sync",
  pullRequest: {
    number: 2,
    title: "KAN-2: Record PR delivery evidence",
    url: "https://github.com/namaalekhya9963-hash/automated-documentation-sync/pull/2",
    state: "closed",
    merged: true,
    mergedAt: "2026-11-30T14:41:48Z",
    changedFiles: [
      { filename: "docs/pr-description.md" },
      { filename: "docs/verification.md" },
    ],
  },
};

function makeInput(overrides = {}) {
  return {
    jira: { ok: true, data: jiraData },
    github: { ok: true, data: githubData },
    ...overrides,
  };
}

function makeWorkspace(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "doc-sync-test-"));
  const docsRoot = path.join(root, "docs");
  fs.mkdirSync(docsRoot);
  fs.writeFileSync(path.join(docsRoot, "requirements.md"), "# Existing requirements\n", "utf8");
  fs.writeFileSync(path.join(docsRoot, "verification.md"), "# Existing verification\n", "utf8");
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  return { docsRoot };
}

test("sync adds source snapshots while preserving existing document content", (t) => {
  const { docsRoot } = makeWorkspace(t);
  const report = syncDocuments(makeInput(), { docsRoot });

  assert.deepEqual(report.created, []);
  assert.deepEqual(report.updated, ["docs/requirements.md", "docs/verification.md"]);
  assert.deepEqual(report.unchanged, []);
  assert.deepEqual(report.failed, []);
  assert.match(fs.readFileSync(path.join(docsRoot, "requirements.md"), "utf8"), /# Existing requirements/);
  assert.match(fs.readFileSync(path.join(docsRoot, "requirements.md"), "utf8"), /Pull request 2 is merged/);
  assert.match(fs.readFileSync(path.join(docsRoot, "verification.md"), "utf8"), /Merged at 2026-11-30T14:41:48Z/);
});

test("identical source data produces a no-change run", (t) => {
  const { docsRoot } = makeWorkspace(t);
  syncDocuments(makeInput(), { docsRoot });
  const before = [
    fs.readFileSync(path.join(docsRoot, "requirements.md"), "utf8"),
    fs.readFileSync(path.join(docsRoot, "verification.md"), "utf8"),
  ];

  const report = syncDocuments(makeInput(), { docsRoot });

  assert.deepEqual(report.created, []);
  assert.deepEqual(report.updated, []);
  assert.deepEqual(report.unchanged, ["docs/requirements.md", "docs/verification.md"]);
  assert.deepEqual(report.failed, []);
  assert.deepEqual([
    fs.readFileSync(path.join(docsRoot, "requirements.md"), "utf8"),
    fs.readFileSync(path.join(docsRoot, "verification.md"), "utf8"),
  ], before);
});

test("changed source data updates only the managed section", (t) => {
  const { docsRoot } = makeWorkspace(t);
  syncDocuments(makeInput(), { docsRoot });
  const changedInput = makeInput({
    jira: {
      ok: true,
      data: { ...jiraData, status: "Done" },
    },
  });

  const report = syncDocuments(changedInput, { docsRoot });
  const requirements = fs.readFileSync(path.join(docsRoot, "requirements.md"), "utf8");

  assert.deepEqual(report.updated, ["docs/requirements.md"]);
  assert.deepEqual(report.unchanged, ["docs/verification.md"]);
  assert.match(requirements, /- Status: Done/);
  assert.match(requirements, /# Existing requirements/);
});

test("missing Jira input is reported while available GitHub data still syncs", (t) => {
  const { docsRoot } = makeWorkspace(t);
  const report = syncDocuments({ github: { ok: true, data: githubData } }, { docsRoot });

  assert.deepEqual(report.failed, [
    { file: "docs/requirements.md", code: "SOURCE_INPUT_MISSING" },
  ]);
  assert.deepEqual(report.updated, ["docs/verification.md"]);
});

test("a Jira Not Found response is reported without blocking GitHub evidence", (t) => {
  const { docsRoot } = makeWorkspace(t);
  const report = syncDocuments(makeInput({
    jira: { ok: false, error: { kind: "not_found", status: 404 } },
  }), { docsRoot });

  assert.deepEqual(report.failed, [
    { file: "docs/requirements.md", code: "SOURCE_NOT_FOUND" },
  ]);
  assert.deepEqual(report.updated, ["docs/verification.md"]);
});

test("network failure is reported without blocking the other source", (t) => {
  const { docsRoot } = makeWorkspace(t);
  const report = syncDocuments(makeInput({
    github: { ok: false, error: { kind: "network" } },
  }), { docsRoot });

  assert.deepEqual(report.failed, [
    { file: "docs/verification.md", code: "SOURCE_NETWORK_ERROR" },
  ]);
  assert.deepEqual(report.updated, ["docs/requirements.md"]);
});

test("manual edits inside a managed section are reported as conflicts", (t) => {
  const { docsRoot } = makeWorkspace(t);
  syncDocuments(makeInput(), { docsRoot });
  const requirementsPath = path.join(docsRoot, "requirements.md");
  const manuallyEdited = fs.readFileSync(requirementsPath, "utf8").replace(
    "Implement the Agentic SDLC capstone workflow",
    "Human-edited objective",
  );
  fs.writeFileSync(requirementsPath, manuallyEdited, "utf8");

  const report = syncDocuments(makeInput({
    jira: { ok: true, data: { ...jiraData, status: "Done" } },
  }), { docsRoot });

  assert.deepEqual(report.failed, [
    { file: "docs/requirements.md", code: "SYNC_CONFLICT" },
  ]);
  assert.match(fs.readFileSync(requirementsPath, "utf8"), /Human-edited objective/);
  assert.deepEqual(report.unchanged, ["docs/verification.md"]);
});

test("missing target documents are created from source data", (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "doc-sync-create-test-"));
  const docsRoot = path.join(root, "docs");
  fs.mkdirSync(docsRoot);
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));

  const report = syncDocuments(makeInput(), { docsRoot });

  assert.deepEqual(report.created, ["docs/requirements.md", "docs/verification.md"]);
  assert.deepEqual(report.failed, []);
  assert.match(fs.readFileSync(path.join(docsRoot, "requirements.md"), "utf8"), /Jira KAN-2 source snapshot/);
});

test("invalid source fields fail safely without writing their target", (t) => {
  const { docsRoot } = makeWorkspace(t);
  const report = syncDocuments(makeInput({
    jira: { ok: true, data: { ...jiraData, key: "KAN-999" } },
  }), { docsRoot });

  assert.deepEqual(report.failed, [
    { file: "docs/requirements.md", code: "UNEXPECTED_JIRA_ISSUE" },
  ]);
  assert.equal(fs.readFileSync(path.join(docsRoot, "requirements.md"), "utf8"), "# Existing requirements\n");
  assert.deepEqual(report.updated, ["docs/verification.md"]);
});

test("a non-object source bundle is reported as invalid without writing", (t) => {
  const { docsRoot } = makeWorkspace(t);
  const report = syncDocuments("not-a-source-bundle", { docsRoot });

  assert.deepEqual(report.failed, [
    { file: "docs/requirements.md", code: "INPUT_INVALID" },
    { file: "docs/verification.md", code: "INPUT_INVALID" },
  ]);
  assert.equal(fs.readFileSync(path.join(docsRoot, "requirements.md"), "utf8"), "# Existing requirements\n");
  assert.equal(fs.readFileSync(path.join(docsRoot, "verification.md"), "utf8"), "# Existing verification\n");
});

test("secret-like source values are rejected without being echoed", (t) => {
  const { docsRoot } = makeWorkspace(t);
  const fieldName = ["client", "secret"].join("_");
  const report = syncDocuments(makeInput({
    jira: {
      ok: true,
      data: { ...jiraData, description: `${fieldName}=do-not-log-this` },
    },
  }), { docsRoot });

  assert.deepEqual(report.failed, [
    { file: "docs/requirements.md", code: "SOURCE_CONTAINS_SECRET_PATTERN" },
  ]);
  assert.equal(fs.readFileSync(path.join(docsRoot, "requirements.md"), "utf8"), "# Existing requirements\n");
});
