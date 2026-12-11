const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const repositoryRoot = path.resolve(__dirname, "..");
const agentsRoot = path.join(repositoryRoot, ".github", "agents");
const orchestratorPath = path.join(agentsRoot, "orchestrator.agent.md");
const orchestrator = fs.readFileSync(orchestratorPath, "utf8");

function agentName(fileName) {
  const content = fs.readFileSync(path.join(agentsRoot, fileName), "utf8");
  const match = content.match(/^name:\s*(.+)$/m);
  return match && match[1].trim();
}

test("Orchestrator definition uses the existing Copilot agent format", () => {
  assert.match(orchestrator, /^---\r?\nname: Orchestrator\r?\n/);
  assert.match(orchestrator, /# Orchestrator Agent/);
  assert.match(orchestrator, /## Objective/);
});

test("Orchestrator routes work only to the existing specialist agents", () => {
  const specialists = [
    { file: "requirements.agent.md", name: "Requirements", task: "requirements" },
    { file: "architect.agent.md", name: "Architect", task: "architecture" },
    { file: "reviewer.agent.md", name: "Reviewer", task: "review" },
  ];

  for (const specialist of specialists) {
    assert.equal(fs.existsSync(path.join(agentsRoot, specialist.file)), true);
    assert.equal(agentName(specialist.file), specialist.name);
    assert.match(orchestrator, new RegExp(`\\| \`${specialist.name}\` \\|[^\\n]*${specialist.task}`, "i"));
    assert.match(orchestrator, new RegExp(`agent: ${specialist.name}\\s`));
  }

  assert.match(orchestrator, /only repository specialist agents/i);
  assert.match(orchestrator, /no separate planner, documentation validator, or synchronization agent/i);
});

test("Orchestrator defines inputs, prerequisites, outputs, and evidence checks", () => {
  for (const phrase of [
    "Current Jira KAN-2 content",
    "Human-approved requirements",
    "Defined review scope",
    "Expected output",
    "before each handoff",
    "actual response and artifact",
  ]) {
    assert.ok(orchestrator.includes(phrase), `Missing handoff contract detail: ${phrase}`);
  }
});

test("Orchestrator presents workflow stages in order and prevents silent skips", () => {
  const stages = [
    "Select task and starting stage",
    "Analyze requirements",
    "Plan documentation work",
    "Generate or synchronize documentation",
    "Validate documentation",
    "Perform quality review",
    "Run final verification",
    "Report completion",
  ];
  const positions = stages.map((stage) => orchestrator.indexOf(`**${stage}.**`));

  assert.ok(positions.every((position) => position >= 0), "A required workflow stage is missing");
  assert.deepEqual(positions, [...positions].sort((left, right) => left - right));
  assert.match(orchestrator, /Do not silently skip a required stage/);
  assert.match(orchestrator, /not applicable only with a reason and human confirmation/i);
});

test("Orchestrator preserves human approval and external-operation gates", () => {
  assert.match(orchestrator, /At the start of each orchestration, ask which task or specialist should start/i);
  assert.match(orchestrator, /request that approval before handing off or advancing/i);
  assert.match(orchestrator, /Never treat a handoff suggestion or silence as approval/i);
  assert.match(orchestrator, /Never commit, push, merge, or make external Jira\/GitHub changes without explicit authorization/i);
  assert.match(orchestrator, /Review output is not approval/i);
  assert.match(orchestrator, /send: false/);
});

test("Orchestrator records concrete reasons and next actions for blocked stages", () => {
  for (const phrase of [
    "Missing agent definition",
    "Missing required input or approval",
    "Incomplete specialist output",
    "Failed validation or test",
    "Synchronization error",
    "Conflicting documentation",
    "Blocked approval gate",
    "Affected artifact",
    "Next action",
  ]) {
    assert.ok(orchestrator.includes(phrase), `Missing failure-handling rule: ${phrase}`);
  }
});

test("Orchestrator delegates synchronization to the existing script and preserves its rules", () => {
  const syncScriptPath = path.join(repositoryRoot, "scripts", "sync-docs.js");
  const syncScript = fs.readFileSync(syncScriptPath, "utf8");

  assert.match(orchestrator, /scripts\/sync-docs\.js/);
  assert.match(orchestrator, /does not fetch Jira or GitHub data/);
  assert.match(orchestrator, /source of truth/);
  assert.match(orchestrator, /preserving surrounding content/);
  assert.match(orchestrator, /conflicts with existing content, stop the affected sync/i);
  assert.match(syncScript, /function syncDocuments/);
  assert.match(syncScript, /SYNC_CONFLICT/);
  assert.match(syncScript, /"requirements\.md"/);
  assert.match(syncScript, /"verification\.md"/);
});

test("Orchestrator requires human-verifiable source freshness before synchronization", () => {
  assert.match(orchestrator, /Before invoking the script, require human-verifiable freshness evidence/i);
  assert.match(orchestrator, /authoritative identifier and URL/i);
  assert.match(orchestrator, /when it was checked in an authorized Jira\/GitHub view/i);
  assert.match(orchestrator, /last-updated timestamp or a dated observation/i);
  assert.match(orchestrator, /require them to verify and confirm it is current for the requested sync/i);
  assert.match(orchestrator, /If the evidence is absent, ambiguous, or cannot be checked, block synchronization/i);
  assert.match(orchestrator, /neither source hashes nor managed-block hashes establish when or whether the source was current/i);
});

test("Orchestrator requires evidence and never reports an unobserved success", () => {
  assert.match(orchestrator, /do not claim a specialist, validation, approval, or integration completed without observable output or evidence/i);
  assert.match(orchestrator, /A handoff is pending until its response is received and checked/i);
  assert.match(orchestrator, /Do not describe the work as complete while a required stage, approval, or verification remains pending or blocked/i);
});
