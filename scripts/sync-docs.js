const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

const repositoryRoot = path.resolve(__dirname, "..");
const secretPatterns = [
  /(?<![A-Za-z0-9_-])(client_secret|refresh_token|access_token)\s*[:=]\s*[^\s,"'}]+/i,
  /authorization\s*[:=]\s*(bearer\s+)?[A-Za-z0-9._~-]{20,}/i,
  /(?:mcp|jira).{0,40}(?:api[_-]?key|token|secret)\s*[:=]\s*[^\s,"'}]+/i,
];

function hash(value) {
  return crypto.createHash("sha256").update(value, "utf8").digest("hex");
}

function normalizeLineEndings(value) {
  return value.replace(/\r\n/g, "\n");
}

function hasSecretLikeValue(value) {
  return secretPatterns.some((pattern) => pattern.test(value));
}

function escapeManagedMarkers(value) {
  return value.replace(/<!-- auto-doc-sync:/gi, "&lt;!-- auto-doc-sync:");
}

function countOccurrences(value, token) {
  return value.split(token).length - 1;
}

function sourceFailure(source, name) {
  if (source === undefined || source === null) {
    return { code: "SOURCE_INPUT_MISSING" };
  }

  if (typeof source !== "object" || typeof source.ok !== "boolean") {
    return { code: "SOURCE_INPUT_INVALID" };
  }

  if (source.ok) {
    return null;
  }

  const error = source.error && typeof source.error === "object" ? source.error : {};
  const kind = String(error.kind || "").toLowerCase();
  const status = Number(error.status);

  if (kind === "not_found" || status === 404) {
    return { code: "SOURCE_NOT_FOUND" };
  }
  if (kind === "network" || kind === "timeout") {
    return { code: "SOURCE_NETWORK_ERROR" };
  }
  if (kind === "unauthorized" || status === 401 || status === 403) {
    return { code: "SOURCE_AUTH_ERROR" };
  }

  return { code: `SOURCE_${name.toUpperCase()}_ERROR` };
}

function requiredString(value, field) {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`INVALID_${field.toUpperCase()}`);
  }
  return value.trim();
}

function normalizeJira(source) {
  const data = source.data;
  if (!data || typeof data !== "object") {
    throw new Error("INVALID_JIRA_DATA");
  }

  const jira = {
    key: requiredString(data.key, "jira_key"),
    summary: requiredString(data.summary, "jira_summary"),
    status: requiredString(data.status, "jira_status"),
    updated: requiredString(data.updated, "jira_updated"),
    description: requiredString(data.description, "jira_description"),
  };
  if (jira.key !== "KAN-2") {
    throw new Error("UNEXPECTED_JIRA_ISSUE");
  }
  return jira;
}

function normalizeGitHub(source) {
  const data = source.data;
  if (!data || typeof data !== "object" || !data.pullRequest) {
    throw new Error("INVALID_GITHUB_DATA");
  }

  const pullRequest = data.pullRequest;
  const changedFiles = Array.isArray(pullRequest.changedFiles)
    ? pullRequest.changedFiles.map((file) => {
        if (typeof file === "string") {
          return requiredString(file, "changed_file");
        }
        return requiredString(file && file.filename, "changed_file");
      }).sort()
    : null;

  if (!changedFiles) {
    throw new Error("INVALID_GITHUB_CHANGED_FILES");
  }

  const result = {
    repository: requiredString(data.repository, "github_repository"),
    number: Number(pullRequest.number),
    title: requiredString(pullRequest.title, "github_pr_title"),
    url: requiredString(pullRequest.url, "github_pr_url"),
    state: requiredString(pullRequest.state, "github_pr_state"),
    merged: pullRequest.merged,
    mergedAt: pullRequest.mergedAt,
    changedFiles,
  };

  if (result.repository !== "namaalekhya9963-hash/automated-documentation-sync"
    || result.number !== 2
    || typeof result.merged !== "boolean"
    || (result.merged && typeof result.mergedAt !== "string")
    || (!result.merged && result.mergedAt !== null && typeof result.mergedAt !== "string")) {
    throw new Error("UNEXPECTED_GITHUB_SOURCE");
  }

  let url;
  try {
    url = new URL(result.url);
  } catch {
    throw new Error("INVALID_GITHUB_PR_URL");
  }
  if (url.protocol !== "https:"
    || url.hostname !== "github.com"
    || url.pathname !== "/namaalekhya9963-hash/automated-documentation-sync/pull/2") {
    throw new Error("INVALID_GITHUB_PR_URL");
  }

  return result;
}

function jiraSnapshot(jira) {
  const description = escapeManagedMarkers(normalizeLineEndings(jira.description));

  return {
    source: jira,
    body: [
      "## Jira KAN-2 source snapshot",
      "",
      `- Summary: ${escapeManagedMarkers(jira.summary)}`,
      `- Status: ${escapeManagedMarkers(jira.status)}`,
      `- Updated: ${escapeManagedMarkers(jira.updated)}`,
      "",
      "### Jira description",
      "",
      description,
    ].join("\n"),
  };
}

function githubSnapshot(github) {
  const mergeState = github.merged
    ? `Merged at ${github.mergedAt}`
    : `Not merged (${github.state})`;

  return {
    source: github,
    body: [
      "## GitHub PR #2 source snapshot",
      "",
      `- Repository: ${github.repository}`,
      `- Title: ${escapeManagedMarkers(github.title)}`,
      `- State: ${mergeState}`,
      `- Pull request: ${github.url}`,
      "",
      "### Changed files",
      "",
      ...(github.changedFiles.length
        ? github.changedFiles.map((file) => `- \`${escapeManagedMarkers(file).replace(/`/g, "\\`")}\``)
        : ["- None reported"]),
    ].join("\n"),
  };
}

function makeManagedBlock(key, sourceHash, body, newline) {
  const start = `<!-- auto-doc-sync:${key}:start -->`;
  const end = `<!-- auto-doc-sync:${key}:end -->`;
  const contentHash = hash(normalizeLineEndings(body));

  return [
    start,
    `<!-- source-sha256: ${sourceHash} -->`,
    `<!-- content-sha256: ${contentHash} -->`,
    body,
    end,
  ].join(newline);
}

function inspectManagedBlock(content, key) {
  const start = `<!-- auto-doc-sync:${key}:start -->`;
  const end = `<!-- auto-doc-sync:${key}:end -->`;
  const startCount = countOccurrences(content, start);
  const endCount = countOccurrences(content, end);

  if (startCount === 0 && endCount === 0) {
    return { exists: false };
  }
  if (startCount !== 1 || endCount !== 1) {
    return { conflict: true };
  }

  const startIndex = content.indexOf(start);
  const contentStart = startIndex + start.length;
  const endIndex = content.indexOf(end, contentStart);
  if (endIndex < 0) {
    return { conflict: true };
  }

  const inner = content.slice(contentStart, endIndex);
  const header = inner.match(
    /^\r?\n<!-- source-sha256: ([a-f0-9]{64}) -->\r?\n<!-- content-sha256: ([a-f0-9]{64}) -->\r?\n/,
  );
  if (!header) {
    return { conflict: true };
  }

  const body = inner.slice(header[0].length).replace(/\r?\n$/, "");
  if (hash(normalizeLineEndings(body)) !== header[2]) {
    return { conflict: true };
  }

  return {
    exists: true,
    startIndex,
    endIndex: endIndex + end.length,
    sourceHash: header[1],
  };
}

function appendManagedBlock(content, block, newline) {
  if (content.length === 0) {
    return `${block}${newline}`;
  }
  const separator = content.endsWith("\n") ? newline : `${newline}${newline}`;
  return `${content}${separator}${block}${newline}`;
}

function atomicWrite(targetPath, next, original, existed) {
  const temporaryPath = path.join(
    path.dirname(targetPath),
    `.${path.basename(targetPath)}.${process.pid}.${crypto.randomBytes(8).toString("hex")}.tmp`,
  );
  let failureCode;
  let descriptor;
  let temporaryCreated = false;

  try {
    const mode = existed ? fs.statSync(targetPath).mode : 0o666;
    descriptor = fs.openSync(temporaryPath, "wx", mode);
    temporaryCreated = true;
    fs.writeFileSync(descriptor, next, "utf8");
    fs.fsyncSync(descriptor);
    fs.closeSync(descriptor);
    descriptor = undefined;

    let latest;
    try {
      latest = fs.readFileSync(targetPath, "utf8");
    } catch (error) {
      if (existed || error.code !== "ENOENT") {
        failureCode = "SYNC_CONFLICT";
      }
    }
    if ((existed && latest !== original) || (!existed && latest !== undefined)) {
      failureCode = "SYNC_CONFLICT";
    }
    if (!failureCode) {
      fs.renameSync(temporaryPath, targetPath);
      temporaryCreated = false;
    }
  } catch {
    failureCode = "TARGET_WRITE_FAILED";
  }

  if (descriptor !== undefined) {
    try {
      fs.closeSync(descriptor);
    } catch {
      failureCode = failureCode || "TARGET_WRITE_FAILED";
    }
  }
  if (temporaryCreated) {
    try {
      fs.unlinkSync(temporaryPath);
    } catch {
      failureCode = failureCode || "TEMP_CLEANUP_FAILED";
    }
  }

  return failureCode ? { code: failureCode } : null;
}

function updateDocument({ docsRoot, relativePath, key, snapshot }) {
  const targetPath = path.resolve(docsRoot, relativePath);
  const docsRootPath = path.resolve(docsRoot);
  if (!targetPath.startsWith(`${docsRootPath}${path.sep}`)) {
    return { outcome: "failed", code: "INVALID_TARGET_PATH" };
  }

  const body = snapshot.body;
  if (hasSecretLikeValue(body)) {
    return { outcome: "failed", code: "SOURCE_CONTAINS_SECRET_PATTERN" };
  }

  const sourceHash = hash(JSON.stringify(snapshot.source));
  let original;
  let existed = true;
  try {
    original = fs.readFileSync(targetPath, "utf8");
  } catch (error) {
    if (error.code !== "ENOENT") {
      return { outcome: "failed", code: "TARGET_READ_FAILED" };
    }
    existed = false;
    original = "";
  }

  const newline = original.includes("\r\n") ? "\r\n" : "\n";
  const block = makeManagedBlock(key, sourceHash, body, newline);
  const current = inspectManagedBlock(original, key);
  if (current.conflict) {
    return { outcome: "failed", code: "SYNC_CONFLICT" };
  }
  if (current.exists && current.sourceHash === sourceHash) {
    return { outcome: "unchanged" };
  }

  let next;
  if (current.exists) {
    next = `${original.slice(0, current.startIndex)}${block}${original.slice(current.endIndex)}`;
  } else {
    next = appendManagedBlock(original, block, newline);
  }

  const writeError = atomicWrite(targetPath, next, original, existed);
  if (writeError) {
    return { outcome: "failed", code: writeError.code };
  }

  return { outcome: existed ? "updated" : "created" };
}

function failureForSource(source, sourceName) {
  const failure = sourceFailure(source, sourceName);
  if (failure) {
    return failure;
  }
  return null;
}

function syncDocuments(input, options = {}) {
  const docsRoot = options.docsRoot || path.join(repositoryRoot, "docs");
  const report = { created: [], updated: [], unchanged: [], failed: [] };
  const jobs = [
    {
      sourceName: "jira",
      relativePath: "requirements.md",
      key: "requirements",
      render: (source) => jiraSnapshot(normalizeJira(source)),
    },
    {
      sourceName: "github",
      relativePath: "verification.md",
      key: "verification",
      render: (source) => githubSnapshot(normalizeGitHub(source)),
    },
  ];

  if (!input || typeof input !== "object" || Array.isArray(input)) {
    for (const job of jobs) {
      report.failed.push({ file: `docs/${job.relativePath}`, code: "INPUT_INVALID" });
    }
    return report;
  }

  for (const job of jobs) {
    const source = input && input[job.sourceName];
    const sourceError = failureForSource(source, job.sourceName);
    if (sourceError) {
      report.failed.push({ file: `docs/${job.relativePath}`, code: sourceError.code });
      continue;
    }

    let snapshot;
    try {
      snapshot = job.render(source);
    } catch (error) {
      report.failed.push({
        file: `docs/${job.relativePath}`,
        code: error.message.startsWith("INVALID_") || error.message.startsWith("UNEXPECTED_")
          ? error.message
          : "SOURCE_INPUT_INVALID",
      });
      continue;
    }

    const result = updateDocument({
      docsRoot,
      relativePath: job.relativePath,
      key: job.key,
      snapshot,
    });
    if (result.outcome === "failed") {
      report.failed.push({ file: `docs/${job.relativePath}`, code: result.code });
    } else {
      report[result.outcome].push(`docs/${job.relativePath}`);
    }
  }

  return report;
}

function readInput(inputPath) {
  const content = inputPath === "-"
    ? fs.readFileSync(0, "utf8")
    : fs.readFileSync(path.resolve(process.cwd(), inputPath), "utf8");
  return JSON.parse(content);
}

function printReport(report) {
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
}

function runCli(args) {
  let inputPath;
  if (args.length === 1 && args[0] === "-") {
    inputPath = "-";
  } else if (args.length === 1 && !args[0].startsWith("-")) {
    inputPath = args[0];
  } else if (args.length === 2 && args[0] === "--input" && args[1]) {
    inputPath = args[1];
  } else {
    printReport({
      created: [],
      updated: [],
      unchanged: [],
      failed: [{ file: "input", code: "USAGE: provide <path|-> or --input <path|->" }],
    });
    process.exitCode = 1;
    return;
  }

  let input;
  try {
    input = readInput(inputPath);
  } catch (error) {
    const code = error instanceof SyntaxError ? "INPUT_INVALID_JSON" : "INPUT_READ_FAILED";
    printReport({
      created: [],
      updated: [],
      unchanged: [],
      failed: [
        { file: "docs/requirements.md", code },
        { file: "docs/verification.md", code },
      ],
    });
    process.exitCode = 1;
    return;
  }

  const report = syncDocuments(input);
  printReport(report);
  if (report.failed.length > 0) {
    process.exitCode = 1;
  }
}

if (require.main === module) {
  runCli(process.argv.slice(2));
}

module.exports = {
  syncDocuments,
};
