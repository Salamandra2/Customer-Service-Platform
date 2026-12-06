# Customer Support AI — Prototype (Stage 1)

A customer support (help desk) web platform built as a working prototype.
It lets you create conversations, exchange messages between customer and agent,
and manage each ticket's **status** and **priority** in real time through the UI.

The backend serves both the REST API and the static frontend, so everything runs
in a single process — no frontend build step, no Node.js, and no external database.

> **Stage 1 scope:** conversation and message CRUD + status/priority control.
> Authentication, automatic AI replies, and external integrations are **not**
> implemented yet (see [Limitations and next steps](#limitations-and-next-steps)).

---

## Table of contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Folder structure](#folder-structure)
- [Requirements](#requirements)
- [Installation](#installation)
- [Running](#running)
- [Configuration](#configuration)
- [Data model](#data-model)
- [REST API](#rest-api)
- [Web interface](#web-interface)
- [Usage examples (curl)](#usage-examples-curl)
- [Interactive docs](#interactive-docs)
- [Troubleshooting](#troubleshooting)
- [Limitations and next steps](#limitations-and-next-steps)

---

## Features

### Conversations
- Create a conversation with **customer name**, **subject**, and **priority**.
- List all conversations ordered by last update (`updated_at DESC`).
- Open a conversation with all messages in chronological order.
- Change the **status** and **priority** of an existing conversation.

### Messages
- Send messages in a conversation (identified by `sender`, e.g. `agent` or `customer`).
- The conversation's `updated_at` is refreshed on every new message,
  moving the conversation to the top of the list.

### Interface
- Responsive layout (desktop and mobile) with a conversation sidebar.
- Visual priority indicators (colors) and status labels in the list.
- Chat panel with distinct bubbles for customer and agent.
- New conversation modal.
- Send with `Enter` (and `Shift+Enter` for a line break).

---

## Tech stack

| Layer          | Technology                                              |
|----------------|---------------------------------------------------------|
| Backend        | Python 3.10+, [FastAPI](https://fastapi.tiangolo.com/)  |
| ASGI server    | [Uvicorn](https://www.uvicorn.org/)                     |
| Validation     | [Pydantic v2](https://docs.pydantic.dev/)               |
| Database       | SQLite (local file, via the `sqlite3` stdlib module)    |
| Frontend       | HTML5, CSS3, and vanilla JavaScript (ES Modules)        |
| Hosting        | Frontend served by FastAPI itself                       |

Dependencies declared in [`requirements.txt`](./requirements.txt):

```
fastapi>=0.115,<1.0
uvicorn[standard]>=0.30,<1.0
pydantic>=2.0,<3.0
httpx>=0.27,<1.0
```

---

## Architecture

```
Browser
   │
   │  GET /              → index.html
   │  GET /static/*      → CSS / JS
   │  /api/*             → JSON
   ▼
FastAPI (backend/main.py)
   ├── Mounts /static ....................... frontend/
   ├── init_db() ............................ creates tables in SQLite
   └── Router /api/conversations ............ routes/conversations.py
            │
            ▼
       chat_service.py ...................... business rules + SQL
            │
            ▼
       database.py .......................... SQLite connection (context manager)
            │
            ▼
       data/support.db ...................... persistent database
```

- **`main.py`** creates the app, initializes the database, registers routes, and serves the frontend.
- **`routes/conversations.py`** defines the HTTP endpoints and delegates to the service.
- **`services/chat_service.py`** holds the business logic and SQLite access.
- **`schemas.py`** defines the request/response contracts (Pydantic) and valid types.
- **`database.py`** opens connections with `row_factory` set up, with automatic *commit*/*rollback*.

---

## Folder structure

```
Customer Service Platform/
├── backend/
│   ├── main.py                 # FastAPI app: routes, static files, health check
│   ├── database.py             # SQLite connection and table creation
│   ├── schemas.py              # Pydantic models (input/output) and enums
│   ├── routes/
│   │   └── conversations.py    # Conversation REST endpoints
│   └── services/
│       └── chat_service.py     # Business rules and SQL queries
├── frontend/
│   ├── index.html              # UI structure
│   ├── style.css               # Styles and responsiveness
│   └── app.js                  # API calls and rendering
├── data/
│   └── support.db              # SQLite database (generated/ignored by Git)
├── requirements.txt            # Python dependencies
├── .env.example                # Example variables (reserved)
├── .gitignore
└── README.md
```

---

## Requirements

- **Python 3.10 or newer** (the code uses `list[...]` and modern type unions).
- An up-to-date **pip**.
- No database or external service is required.

Check your version:

```bash
python --version
```

---

## Installation

### 1. Enter the project folder

```bash
cd "Customer Service Platform"
```

> On Windows PowerShell, keep the quotes because of the spaces in the path.

### 2. Create and activate a virtual environment

**Windows (PowerShell):**

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

**Windows (CMD):**

```bat
python -m venv .venv
.venv\Scripts\activate.bat
```

**macOS / Linux:**

```bash
python3 -m venv .venv
source .venv/bin/activate
```

> If PowerShell blocks activation, run once:
> `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned`

### 3. Install dependencies

```bash
python -m pip install --upgrade pip
pip install -r requirements.txt
```

---

## Running

From the project root, with the virtual environment activated:

```bash
uvicorn backend.main:app --reload
```

The application starts at:

| URL                          | Description                            |
|------------------------------|----------------------------------------|
| http://127.0.0.1:8000/       | Web interface                          |
| http://127.0.0.1:8000/docs   | Swagger UI (interactive documentation) |
| http://127.0.0.1:8000/redoc  | ReDoc (alternative documentation)      |
| http://127.0.0.1:8000/health | Health check (`{"status": "ok"}`)       |

To expose it on the local network or change the port:

```bash
uvicorn backend.main:app --host 0.0.0.0 --port 8080 --reload
```

> **Important:** run the command from the **project root**. The module is imported
> as `backend.main`, so the `backend/` folder must be visible in the current path.

---

## Configuration

The [`.env.example`](./.env.example) file currently exists only as a placeholder for future stages:

```env
# Configuration reserved for future stages.

# DATABASE_PATH=data/support.db
```

> **Current state:** the application does **not** load `.env`, and the database path is fixed at
> `data/support.db` (defined in `backend/database.py`). Environment variables will only take
> effect once that reading is implemented.

The `data/` directory and `support.db` file are created automatically on the first run.
The database is **not** versioned (see `.gitignore`).

---

## Data model

SQLite uses foreign keys enabled (`PRAGMA foreign_keys = ON`) and delete *cascade*.

### `conversations` table

| Column          | Type      | Rules                                                           |
|-----------------|-----------|-----------------------------------------------------------------|
| `id`            | INTEGER   | PK, auto-increment                                              |
| `customer_name` | TEXT      | required                                                        |
| `subject`       | TEXT      | required                                                        |
| `status`        | TEXT      | required, defaults to `open`                                    |
| `priority`      | TEXT      | required, defaults to `normal`                                  |
| `created_at`    | TEXT      | defaults to `CURRENT_TIMESTAMP`                                 |
| `updated_at`    | TEXT      | defaults to `CURRENT_TIMESTAMP`, updated on edit/new message    |

### `messages` table

| Column            | Type    | Rules                                              |
|-------------------|---------|-----------------------------------------------------|
| `id`              | INTEGER | PK, auto-increment                                  |
| `conversation_id` | INTEGER | FK → `conversations.id` (`ON DELETE CASCADE`)       |
| `sender`          | TEXT    | required (e.g. `agent`, `customer`)                 |
| `message`         | TEXT    | required                                            |
| `created_at`      | TEXT    | defaults to `CURRENT_TIMESTAMP`                     |

### Accepted values

**Status** (`Status`):

| Value              | UI label            |
|--------------------|---------------------|
| `open`             | Open                |
| `in_progress`      | In progress         |
| `waiting_customer` | Waiting for customer|
| `transferred`      | Transferred         |
| `resolved`         | Resolved            |
| `closed`           | Closed              |

**Priority** (`Priority`):

| Value    | UI label | Indicator color |
|----------|----------|-----------------|
| `low`    | Low      | Green           |
| `normal` | Normal   | Gray            |
| `high`   | High     | Orange          |
| `urgent` | Urgent   | Red             |

Values outside these lists are rejected with **HTTP 422** by Pydantic validation.

### Validation limits

| Field           | Min. | Max.  |
|-----------------|------|-------|
| `customer_name` | 1    | 120   |
| `subject`       | 1    | 200   |
| `sender`        | 1    | 50    |
| `message`       | 1    | 5000  |

---

## REST API

Base prefix: **`/api/conversations`**

### Endpoints

| Method  | Route                                  | Description                            | Success |
|---------|----------------------------------------|----------------------------------------|---------|
| `GET`   | `/health`                              | Health check                           | 200     |
| `POST`  | `/api/conversations`                   | Create a conversation                  | 201     |
| `GET`   | `/api/conversations`                   | List conversations                     | 200     |
| `GET`   | `/api/conversations/{id}`              | Get conversation + messages            | 200     |
| `POST`  | `/api/conversations/{id}/messages`     | Add a message                          | 201     |
| `PATCH` | `/api/conversations/{id}/status`       | Update status                          | 200     |
| `PATCH` | `/api/conversations/{id}/priority`     | Update priority                        | 200     |
| `GET`   | `/`                                    | Serve `frontend/index.html`            | 200     |
| `GET`   | `/static/*`                            | Serve frontend CSS/JS                  | 200     |

### Request bodies

**Create conversation** — `POST /api/conversations`

```json
{
  "customer_name": "Maria Silva",
  "subject": "I can't access my account",
  "status": "open",
  "priority": "high"
}
```

> `status` and `priority` are optional (defaults: `open` and `normal`).

**Add message** — `POST /api/conversations/{id}/messages`

```json
{
  "sender": "agent",
  "message": "Hi Maria! I'll help you recover access."
}
```

**Update status** — `PATCH /api/conversations/{id}/status`

```json
{ "status": "in_progress" }
```

**Update priority** — `PATCH /api/conversations/{id}/priority`

```json
{ "priority": "urgent" }
```

### Responses

Conversation:

```json
{
  "id": 1,
  "customer_name": "Maria Silva",
  "subject": "I can't access my account",
  "status": "open",
  "priority": "high",
  "created_at": "2026-01-01 12:00:00",
  "updated_at": "2026-01-01 12:00:00"
}
```

Detailed conversation (`GET /api/conversations/{id}`) includes the `messages` list:

```json
{
  "id": 1,
  "customer_name": "Maria Silva",
  "subject": "I can't access my account",
  "status": "in_progress",
  "priority": "high",
  "created_at": "2026-01-01 12:00:00",
  "updated_at": "2026-01-01 12:05:00",
  "messages": [
    {
      "id": 1,
      "conversation_id": 1,
      "sender": "agent",
      "message": "Hi Maria! I'll help you.",
      "created_at": "2026-01-01 12:05:00"
    }
  ]
}
```

### Error codes

| Code  | When it happens                                                       |
|-------|-----------------------------------------------------------------------|
| `404` | Conversation not found (`{"detail": "Conversation not found"}`)       |
| `422` | Invalid body: missing/empty/too-large field, or invalid enum value    |

---

## Web interface

Open **http://127.0.0.1:8000/** after starting the server.

Basic flow:

1. Click **“+ New conversation”**.
2. Fill in **customer name**, **subject**, and **priority**; confirm.
3. The conversation is created and opened automatically.
4. Type in the bottom field and send (**Enter** sends, **Shift+Enter** adds a line break).
5. Use the selectors at the top to change **status** and **priority**.
6. On small screens, use the **☰** button to open the conversation list.

The interface consumes the API via `fetch` and escapes message HTML in the browser
(the `escapeHtml` function) to prevent markup injection.

---

## Usage examples (curl)

Create conversation:

```bash
curl -X POST http://127.0.0.1:8000/api/conversations \
  -H "Content-Type: application/json" \
  -d "{\"customer_name\":\"Maria Silva\",\"subject\":\"Account access\",\"priority\":\"high\"}"
```

List conversations:

```bash
curl http://127.0.0.1:8000/api/conversations
```

Get conversation details:

```bash
curl http://127.0.0.1:8000/api/conversations/1
```

Send a message:

```bash
curl -X POST http://127.0.0.1:8000/api/conversations/1/messages \
  -H "Content-Type: application/json" \
  -d "{\"sender\":\"agent\",\"message\":\"Hi! How can I help?\"}"
```

Update status:

```bash
curl -X PATCH http://127.0.0.1:8000/api/conversations/1/status \
  -H "Content-Type: application/json" \
  -d "{\"status\":\"resolved\"}"
```

Update priority:

```bash
curl -X PATCH http://127.0.0.1:8000/api/conversations/1/priority \
  -H "Content-Type: application/json" \
  -d "{\"priority\":\"urgent\"}"
```

> On PowerShell, `curl` is an alias for `Invoke-WebRequest`. For the examples above,
> use `curl.exe` or the Swagger UI at `/docs`.

---

## Interactive docs

With the server running:

- **Swagger UI:** http://127.0.0.1:8000/docs — test every endpoint.
- **ReDoc:** http://127.0.0.1:8000/redoc — clean specification view.
- **OpenAPI JSON:** http://127.0.0.1:8000/openapi.json

---

## Troubleshooting

| Symptom                                              | Likely cause / fix                                                                         |
|------------------------------------------------------|--------------------------------------------------------------------------------------------|
| `ModuleNotFoundError: No module named 'backend'`     | Command run outside the project root. Run from the folder that contains `backend/`.        |
| `uvicorn` not found                                  | Virtual environment not activated or dependencies not installed. Reactivate the venv and run `pip install -r requirements.txt`. |
| Port 8000 already in use                             | Use another port: `uvicorn backend.main:app --port 8001 --reload`.                         |
| Frontend without styles (404 on `/static/...`)        | Start via `uvicorn backend.main:app` (do not open `index.html` directly in the browser).   |
| Database "locked"/inconsistent data                  | Stop the server and delete `data/support.db` to recreate a clean database on the next run.  |
| 422 error when creating a conversation               | Check types and limits: `status`/`priority` must be in the accepted lists.                 |

---

## Limitations and next steps

Current state (Stage 1) and what does **not** exist yet:

- **No authentication/authorization** — anyone with the URL can read and write.
- **No AI** — despite the name "AI", there is no automatic reply or LLM integration.
- **No deletion** of conversations or messages through the API.
- **No pagination, search, or filters** in the listing.
- **No WebSocket/streaming** — updates require reloading the conversation.
- **No `.env` reading** — database configuration is fixed at `data/support.db`.
- **No automated tests** in the repository.
- **SQLite** is local and suitable for a prototype, not for high concurrency.

Suggested evolution:

1. Authentication (e.g. JWT/OAuth) and role separation (customer vs. agent vs. admin).
2. AI-assisted replies (response suggestions / summarization / classification).
3. Pagination, search, and filters by status/priority.
4. Real-time updates with WebSockets.
5. Tests with `pytest` + `httpx`.
6. Migration to PostgreSQL with versioned migrations.
7. Dockerization and a CI pipeline.

---

## License

Study/prototype project, with no license defined yet.
