const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const repositoryRoot = path.resolve(__dirname, "..");

test("requirements document references Jira KAN-2 and the source-of-truth rule", () => {
  const requirementsPath = path.join(repositoryRoot, "docs", "requirements.md");
  assert.equal(fs.existsSync(requirementsPath), true, "docs/requirements.md is missing");

  const content = fs.readFileSync(requirementsPath, "utf8");
  assert.match(content, /KAN-2/);
  assert.match(content, /source of truth/i);
});

test("requirements document includes acceptance and test traceability", () => {
  const requirementsPath = path.join(repositoryRoot, "docs", "requirements.md");
  const content = fs.readFileSync(requirementsPath, "utf8");

  for (const acceptanceId of ["AC-01", "AC-02", "AC-03", "AC-04", "AC-05"]) {
    assert.match(content, new RegExp(acceptanceId));
  }

  for (let testNumber = 1; testNumber <= 6; testNumber += 1) {
    assert.match(content, new RegExp(`TC-KAN-2-0${testNumber}`));
  }
});
