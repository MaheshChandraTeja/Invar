# Invar

**Minimalist, local-first API requester and response inspector.**

Invar is a Tauri desktop client for crafting HTTP requests, sending them safely, and validating responses with configurable checks. It is designed for engineers who want speed, clarity, and a clean UI without a heavy cloud backend.

---

## Why Invar

Most API tools are either:
- heavy platforms that push you into workspaces and accounts, or
- simple clients with weak response inspection and validation.

Invar is built to sit in the middle:
- **Local-first**: runs entirely on your machine
- **Fast**: minimal UI, instant feedback
- **Inspectable**: response body, headers, metadata, and checks in one place
- **Composable**: variables, environments, and auth layers you can control

---

## Research Motivation

Modern API development is increasingly distributed and stateful, yet most tooling still treats requests as one-off actions without explicit guarantees about repeatability, traceability, or validation. Invar is motivated by the question:

**What does it mean for API testing to be deterministic, local-first, and inspectable by default?**

In particular, this project explores:
- How request construction can be made transparent and reproducible
- How response verification can be explicit, structured, and user-owned
- How local tooling can remain powerful without becoming heavy or opaque

Invar serves both as a practical tool and as a platform for studying trustworthy, minimal developer workflows around API composition and verification.

---

## Features

### Requests
- GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS
- Query params and custom headers
- Per-request body types: JSON, Text, Form, Multipart, GraphQL, Binary
- URL and header variable substitution

### Responses
- Body preview with size tracking
- Header inspection
- Content type detection
- JSON pretty-printing

### Checks
- Status equals
- Header contains
- JSON path equals
- Time less than
- Zod schema validation
- JSON schema validation

### Auth
- Bearer token
- Basic auth
- API key in Header or Query

### Environments
- Global and local variable layers
- Token replacement in URL, params, headers, and body

---

## Architecture Overview

Invar is a desktop application with a clean split between UI and network execution:

```
React UI (TypeScript)
        |
        | Tauri IPC
        v
Rust Core (Reqwest)
```

- The UI builds and validates requests.
- The Rust core performs network I/O and returns structured responses.
- All execution is local-only.

---

## Request + Response Flow

1. Compose request (method, URL, params, headers, body)
2. Apply environment variables and auth
3. Send via Rust core
4. Inspect response metadata and body
5. Run checks and display pass/fail state

---

## Tech Stack

- **Frontend**: React, TypeScript, Vite, Bulma, Zustand
- **Desktop Runtime**: Tauri
- **Backend**: Rust, Reqwest, Tokio
- **Storage**: Local (Dexie/IndexedDB as needed)

---

## Getting Started

### Install

```
pnpm install
```

### Run (Web UI)

```
pnpm dev
```

Vite runs at `http://localhost:1420/` by default.

### Run (Desktop)

```
pnpm tauri:dev
```

---

## Tests

Vitest is used for core logic tests (requests, responses, checks, variables, URL building, etc).

```
pnpm test:run
```

---

## Project Structure (High Level)

```
src/
  components/        UI components
  features/          Request, response, checks, env
  lib/               Utilities (auth, variables, JSON, etc)
  store/             Zustand state
  styles/            Theme + UI styles

tauri/
  src/               Rust core + Tauri commands
```

---

## Security Model

- Local-only execution (no cloud dependencies)
- Requests executed through a Rust core (single controlled entry point)
- Explicit, visible request composition

---

## Development Status

Active development. The focus is on stability, clarity, and a polished local-first workflow.

---

## Authors

**Mahesh Chandra Teja Garnepudi**  
**Sagarika Srivastava**  

Built at **Kairais Tech**

---

## License

Private project for now. Licensing details will be published later.
