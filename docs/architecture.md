# Architecture - KAN-2

## Source of Truth

This architecture is derived from the approved Jira story KAN-2 and [docs/requirements.md](requirements.md). Jira KAN-2 remains authoritative for requirements and acceptance criteria.

## Architecture Overview

The project uses a **document-centric, agent-orchestrated architecture**.

GitHub Copilot Agent Mode coordinates the approved SDLC phases. Jira KAN-2 provides requirements and acceptance criteria. The repository stores lifecycle evidence under `docs/`. Node.js verification checks repository artifacts. GitHub CI and pull-request approval gates govern merge readiness.

```mermaid
flowchart LR
    User[Human Approver]
    Jira[(Jira KAN-2)]
    Source[Source Validation]
    Copilot[GitHub Copilot Agent Mode]
    Skills[Agent Instructions and Skills]
    Repo[(Repository)]
    Docs[Lifecycle Documents]
    Tests[Node.js Artifact Tests]
    Security[Secret and Compliance Check]
    CI[GitHub CI]
    PR[Pull Request]

    User -->|Approve phases| Copilot
    Jira -->|Requirements and acceptance criteria| Source
    Source -->|Validated source snapshot| Copilot
    Copilot -->|Load role instructions| Skills
    Copilot -->|Generate and review artifacts| Repo
    Repo --> Docs
    Repo --> Tests
    Repo --> Security
    Tests --> CI
    Security --> CI
    Docs --> PR
    CI --> PR
    PR -->|Human review| User
```

## Key Components

| Component | Responsibility |
|---|---|
| Jira KAN-2 | Supplies authoritative requirements, acceptance criteria, and Jira test cases |
| Source Validation | Revalidates Jira availability, source identity, and relevant acceptance criteria before each SDLC phase |
| GitHub Copilot Agent Mode | Coordinates the requirements, architecture, design review, implementation, verification, and PR workflow |
| Agent instructions and skills | Define phase-specific behavior and repository-quality rules |
| Repository lifecycle store | Stores the seven lifecycle documents under the repository-root `docs/` directory |
| Verification component | Runs artifact checks and `npm test` when a project test suite is configured |
| Secret and Compliance Check | Checks applicable repository files and PR content for credential and secret exposure |
| GitHub CI | Executes configured verification before pull-request merge |
| Pull request workflow | Presents required summary, changes, evidence, limitations, and reviewer checklist |

## Technology Choices

- **Markdown**: The lifecycle documents are readable, reviewable, version-controlled, and suitable for GitHub and Jira traceability.
- **GitHub Copilot Agent Mode**: It follows repository instructions and provides the requested phase-by-phase agent workflow.
- **GitHub repository**: It provides version control, CI integration, pull-request review, and merge governance.
- **Node.js 24 or later**: It is the required runtime for Node-based verification.
- **npm test**: It is the required project test command when a test suite is configured.
- **Mermaid**: It supports component diagrams directly in Markdown.
- **Jira OAuth**: Jira access may require authorized OAuth, but all credential material must remain outside the repository.

No application framework or database is selected because KAN-2 defines repository documentation and verification artifacts rather than a runtime application.

## End-to-End Data Flow

1. Source Validation reads Jira KAN-2 and verifies availability and source identity.
2. Copilot reads the applicable agent and skill files.
3. Requirements are captured in `docs/requirements.md`.
4. The human approver confirms the requirements phase.
5. Architecture decisions are recorded in `docs/architecture.md`.
6. Design review, implementation planning, implementation, code review, and verification proceed in dependency order.
7. Verification records actual commands and outcomes in `docs/verification.md`.
8. The secret and compliance check scans applicable repository content.
9. Pull-request evidence is prepared in `docs/pr-description.md`.
10. CI, secret checks, repository review, and human approval must complete before merge.

Jira remains the source of truth. The repository stores the approved lifecycle evidence and synchronized documentation.

## Integrations and Dependencies

| Integration or Dependency | Role | Failure Impact |
|---|---|---|
| Jira KAN-2 | Source of requirements and acceptance criteria | Requirements analysis or Jira-dependent verification cannot proceed reliably |
| Jira OAuth | Authorizes Jira access | Jira operations cannot complete when authorization is unavailable |
| Source Validation | Confirms the current KAN-2 source before a phase starts | Work stops until the source can be revalidated |
| GitHub repository | Stores version-controlled artifacts | Changes and pull-request evidence cannot be maintained |
| GitHub CI | Executes automated verification | Pull request cannot be merged with required checks unresolved |
| Secret and Compliance Check | Detects credential exposure before merge | Pull-request preparation stops until findings are resolved |
| Copilot Agent Mode | Executes the role-based SDLC workflow | Human work cannot follow the repository agent process |
| Agent instructions and skills | Constrain phase behavior | Without them, repository-specific behavior cannot be guaranteed |
| Node.js 24+ and npm | Execute configured project verification | Tests cannot run under the required Node-based environment |
| Human approver | Approves phases and merge | Work must stop before the next approval gate or merge |

## Security Architecture

- MCP credentials, Jira OAuth credentials, access tokens, refresh tokens, client secrets, and bearer values must never be committed.
- Credentials must use environment variables or approved secure credential storage.
- Secrets must not appear in documentation, source code, logs, test fixtures, terminal output, or pull requests.
- Repository Markdown, JSON, JavaScript, YAML, environment, and other applicable files require secret scanning before merge.
- Pull requests must not contain credential values or secret-bearing configuration.
- Jira OAuth authorization must be completed before Jira-dependent acceptance is considered satisfied.
- Merge requires human approval and successful required CI checks.

## Failure Scenarios

| Scenario | Architecture Response |
|---|---|
| Jira unavailable or KAN-2 changed | Stop the phase and report the unavailable or stale source; do not invent requirements |
| Jira OAuth unauthorized | Record Jira authorization failure and keep credentials outside the repository |
| KAN-2 source changes during a phase | Pause work, revalidate requirements, and record the change for human review |
| Lifecycle document missing | Artifact verification fails and the missing document is reported |
| Verification command fails | Record the actual command and result in `docs/verification.md`; do not claim success |
| Verification is interrupted or partially completed | Mark the evidence incomplete and rerun the full required verification scope |
| Secret detected | Stop PR preparation and remove exposed credential material |
| CI failure | Keep the pull request open until required checks pass |
| Human approval absent | Do not advance to implementation or merge |
| Synchronization conflict | Jira KAN-2 remains authoritative; unresolved conflicts require human review |

## Architecture Constraints

- KAN-2 scope is limited to repository lifecycle artifacts and the required verification and pull-request workflow.
- The repository instructions prohibit implementation from starting before requirements, architecture, design review, and implementation planning approvals.
- The architecture must not introduce unsupported synchronization behavior.
- The synchronization trigger, automation mechanism, conflict reporting, and pull-request-number interpretation remain open in [docs/requirements.md](requirements.md).

## Traceability and Maintainability

- Requirement IDs shall be unique and map to KAN-2 acceptance criteria or Jira test cases.
- Architecture components shall identify the requirements or acceptance criteria they satisfy.
- Verification evidence shall map test cases to actual commands and outcomes.
- Lifecycle filenames shall remain fixed to the seven repository-root `docs/` locations.
- Mermaid components shall use stable names for maintainable documentation review.
- Requirements and architecture changes shall preserve a source-validation record before later phases proceed.

## Architecture Decisions

| Decision | Rationale |
|---|---|
| Use a document-centric workflow | KAN-2 explicitly requires lifecycle Markdown artifacts |
| Use agent orchestration rather than an application service | Jira KAN-2 defines an Agentic SDLC process, not a runtime application |
| Keep Jira authoritative | Repository instructions define Jira KAN-2 as the source of truth |
| Keep credentials external | Repository instructions prohibit committed secrets and credentials |
| Require approval gates | The working process requires human approval before phase advancement and merge |
| Use Node.js and npm verification where configured | These tools and Node.js 24+ are explicit repository requirements |