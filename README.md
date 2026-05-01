# Invar

Local-first API requester, response inspector, and validation runner for desktop.

Fast to open. Explicit by design. Built for engineers who want request composition, response inspection, and repeatable checks without handing the workflow to a cloud workspace.

[![Runtime](https://img.shields.io/badge/runtime-Tauri%20v2-24C8DB)](https://tauri.app/)
[![Frontend](https://img.shields.io/badge/frontend-React%20%2B%20TypeScript-3178C6)](https://react.dev/)
[![Backend](https://img.shields.io/badge/backend-Rust%20%2B%20Reqwest-000000)](https://www.rust-lang.org/)
[![Storage](https://img.shields.io/badge/storage-local%20IndexedDB-2F855A)](https://dexie.org/)
[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Quick Start | Core Capabilities | Architecture | Testing | Packaging | Authors

---

## What Is Invar?

**Invar** is a desktop API client for composing HTTP requests, sending them through a local Rust core, inspecting responses, and validating results with explicit checks.

It is designed for local developer workflows where the request, the response, and the validation result should be inspectable in one place.

Invar helps you:

- compose requests across methods, headers, query params, auth, and body types,
- apply environment and local variables before execution,
- send requests through Tauri IPC into a Rust `reqwest` runtime,
- inspect response status, headers, body, size, and timing,
- run checks for status, headers, JSON paths, response time, Zod schemas, and JSON schemas,
- save, reload, export, import, and run request collections locally.

---

## Design Goals

- **Local-first operation**: request history, collections, variables, and execution stay on the machine.
- **Inspectable behavior**: request building, auth application, response metadata, and checks are visible.
- **Repeatable validation**: checks turn ad hoc manual inspection into explicit pass/fail signals.
- **Small desktop footprint**: Tauri shell, React UI, and Rust network execution without a hosted backend.
- **Practical workflow**: compose, send, inspect, save, rerun, and export without ceremony.

---

## Core Capabilities

### Request Composer

- HTTP methods: `GET`, `POST`, `PUT`, `PATCH`, `DELETE`, `HEAD`, `OPTIONS`
- Query parameter editor
- Header editor
- Request tabs
- Split request/response workspace
- Variable replacement for URL, params, headers, and body

### Body Modes

- JSON
- Raw text
- Form URL encoded
- Multipart form data
- GraphQL
- Binary payload metadata

### Authentication

- No auth
- Bearer token
- Basic auth
- API key in header or query string

### Response Inspector

- Status and timing metadata
- Response headers
- Body viewer
- JSON-aware display
- Size and content-type handling

### Checks

- Status equals
- Header contains
- JSON path equals
- Time less than
- Zod schema validation
- JSON Schema validation

### Local Persistence

- Saved requests
- Default collection support
- Request history
- Environment variables
- JSON import/export for local data transfer

### Collection Runner

- Select saved requests
- Run requests in sequence
- Track status, duration, and pass/fail result
- Apply a built-in response time rule for runner execution

---

## Architecture

```text
React UI (TypeScript)
  |
  | Tauri IPC
  v
Rust Command Layer
  |
  | reqwest + tokio
  v
HTTP Runtime
```

The UI owns composition and inspection. The Rust side owns network execution. Persistence stays local through IndexedDB/Dexie-backed storage.

---

## Request Execution Flow

1. Compose method, URL, params, headers, auth, body, and checks.
2. Merge global, environment, collection, and local variables.
3. Apply auth to the outgoing request.
4. Send the request through the Tauri command layer.
5. Receive structured response output.
6. Inspect metadata, headers, and body.
7. Run enabled checks and surface pass/fail state.
8. Save or export the request state when needed.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Desktop shell | Tauri v2 |
| Frontend | React, TypeScript, Vite |
| UI styling | Bulma, custom CSS |
| State | Zustand, Immer |
| Local storage | Dexie / IndexedDB |
| Backend runtime | Rust, Reqwest, Tokio |
| Validation | Zod, AJV / JSON Schema |
| Tests | Vitest |

---

## Repository Layout

```text
.
|- src/
|  |- components/        shared UI components
|  |- features/
|  |  |- checks/         check models, editor, and evaluation logic
|  |  |- env/            environment variable UI
|  |  |- inspector/      response inspection panes
|  |  |- request/        request composer, body editors, auth, toolbar
|  |  `- response/       response metadata, headers, body rendering
|  |- layout/            split-pane layout
|  |- lib/               auth, variables, persistence, JSON, Tauri bridge
|  |- pages/             main app and collection runner screens
|  |- store/             Zustand stores
|  `- styles/            app styling
|- tauri/
|  |- src/main.rs        Rust command surface and HTTP execution
|  |- icons/             generated app icons
|  `- tauri.conf.json    Tauri app and bundle configuration
|- tests/                Vitest coverage for request/check/variable logic
|- release/              generated installers, ignored by Git
`- public/               source web/static assets
```

---

## Quick Start

### Prerequisites

- Node.js `>= 18`
- pnpm
- Rust stable toolchain
- Tauri v2 system prerequisites for your OS

### Install

```bash
pnpm install
```

### Run Web UI

```bash
pnpm dev
```

Vite runs at `http://localhost:1420` by default.

### Run Desktop App

```bash
pnpm tauri:dev
```

### Build Frontend

```bash
pnpm build
```

### Build Desktop App

```bash
pnpm tauri:build
```

---

## Testing

Run the Vitest suite:

```bash
pnpm test:run
```

The current tests cover request construction, params, headers, body behavior, auth application, variables, environments, response helpers, JSON path behavior, and check evaluation.

---

## Packaging

Tauri can produce Windows installers from this project.

### EXE Installer

```bash
pnpm tauri build --bundles nsis --ci
```

### MSI Installer

```bash
pnpm tauri build --bundles msi --ci
```

Generated installer artifacts should be copied into:

```text
release/
```

The `release/` directory is intentionally ignored by Git.

---

## Useful Scripts

| Command | Description |
|---|---|
| `pnpm dev` | Start the Vite dev server |
| `pnpm build` | Type-check and build the frontend |
| `pnpm preview` | Preview the production frontend bundle |
| `pnpm test` | Start Vitest in watch mode |
| `pnpm test:run` | Run Vitest once with verbose output |
| `pnpm tauri:dev` | Start the Tauri desktop app in dev mode |
| `pnpm tauri:build` | Build the production desktop app |
| `pnpm tauri:icon` | Regenerate Tauri icons from `public/icon.png` |

---

## Security Model

Invar is not a proxy service and does not require a hosted backend.

- Request execution happens through the local Tauri/Rust process.
- Saved requests and environment data are stored locally.
- Secrets are sanitized before persisted request snapshots where supported.
- Validation rules are explicit and user-controlled.
- Network behavior is inspectable through the response metadata and body output returned by the Rust command layer.

---

## Current Implementation Notes

- The app is designed primarily for Tauri desktop execution.
- Browser-only mode is useful for UI development, but request execution depends on the Tauri command bridge.
- The collection runner currently applies a simple built-in success rule around `2xx` status and response time.
- Large frontend chunks may trigger a Vite warning during production builds; the build still completes.

---

## Roadmap Direction

- Harden collection runner reporting and saved run history.
- Expand import/export ergonomics for team handoff without requiring cloud sync.
- Improve response body rendering for large and binary-like payloads.
- Add richer check result details and reusable check presets.
- Continue tightening packaging, icons, release notes, and installer verification.

---

## About

**Built by**

**Mahesh Chandra Teja Garnepudi**  
**Sagarika Srivastava**

**Organization**

**Kairais Tech**  
https://www.kairais.com

---

## Authors

**Mahesh Chandra Teja Garnepudi**  
**Sagarika Srivastava**

Built at **Kairais Tech**

---

## License

This project is licensed under the [MIT License](LICENSE).
