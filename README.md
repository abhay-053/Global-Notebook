# Global Notebook

Global Notebook is a voice-first notebook for students who want to capture lecture notes naturally and turn them into organized, editable study material.

## Problem and solution

Students often split their attention between listening, typing, and organizing notes during a lecture. Global Notebook keeps the capture step simple: dictate into a normal focused editor with Wispr Flow, then review and arrange the transcription before saving it as a notebook document.

The browser does not record audio or implement speech recognition. Wispr Flow is a separate desktop application that inserts text into the currently focused editor.

## Audience and pilot estimate

The intended users are students who take lecture notes, especially students already using desktop dictation tools. The product is also suitable for self-directed learners who want notes organized by subject and chapter.

There is no validated market-size research yet. For planning only, an initial usability pilot could include 20–50 students; this is a target estimate, not a measured audience or market-size claim.

## Application

The project contains a Spring Boot REST API in [`backend/`](./backend/) and a React + Vite frontend in [`frontend/`](./frontend/). The main note-taking flow is:

1. Create a subject and chapters.
2. Type, paste, or dictate into the document editor using Wispr Flow. The circular Wispr button only focuses the editor; it does not start Wispr Flow.
3. Optionally structure the draft with the local Ollama model or deterministic fallback.
4. Review and edit the document, then explicitly save the finalized note to PostgreSQL.

## Implemented features

- Subject, chapter, and finalized-note creation, reading, editing, and deletion.
- A document-style note reader and editable rich-text editor with headings, emphasis, and lists.
- Wispr-compatible text entry through ordinary keyboard, paste, and focused text insertion.
- Optional text processing that returns structured questions, headings, definitions, examples, important notes, paragraphs, and bullets.
- Clear fallback messaging when local AI is unavailable.
- PostgreSQL persistence for only student-approved notes; processing does not save raw drafts or intermediate output.

## Architecture and technology

The application is a small, layered full-stack application:

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, React Router, Axios, and TipTap.
- **Backend:** Java 25, Spring Boot, Spring Web, Spring Data JPA, Bean Validation, and Maven.
- **Database:** PostgreSQL 17 with Flyway-managed schema migrations.
- **Optional local AI:** Ollama over its local HTTP interface. Ollama is not needed to start the default stack.
- **Containerization:** Docker Compose starts PostgreSQL, the backend, and the Nginx-served frontend. The frontend proxies `/api` requests to the backend within the Compose network.

Backend responsibilities are divided into controllers, request/response DTOs, services, repositories, entities, configuration, and centralized exception handling. The frontend keeps API calls in a shared Axios client and separates dashboard, subject, chapter, reading, and editing concerns.

### Database model

- **Subject** has many chapters and stores its name, optional description, and timestamps.
- **Chapter** belongs to one subject and has many notes; it stores its title, position, and timestamps.
- **Note** belongs to one chapter and stores a title, finalized structured blocks, a derived plain-text search representation, and timestamps.
- **Note block** belongs to one note and stores its order, semantic type, text, optional heading level, and emphasis flag.

Deleting a subject cascades through its chapters and notes; deleting a chapter cascades through its notes. Processing requests are transient and do not write to these tables.

## Wispr Flow workflow

1. Open a chapter and create a note.
2. Click the round **Dictate with Wispr** control to focus the regular document editor.
3. Use the shortcut configured in the Wispr Flow desktop app. On Mac, its default push-to-talk shortcut is Fn.
4. Wispr Flow inserts dictated text into the focused editor. The web application neither requests microphone permission nor records, uploads, or transcribes audio.
5. Review and edit the transcription before processing or saving it.

The application cannot trigger Wispr Flow's global shortcut or determine whether Wispr Flow is recording.

## Text processing and data retention

`POST /api/notes/process` accepts the current raw text and optional chapter context, then returns a title suggestion, structured blocks, provider, and AI/fallback flags. The result is displayed in the editor and is not saved automatically. Only an explicit create/update request persists the student's approved title and content.

The optional Ollama provider uses a configurable local model (default starting point: `qwen2.5:1.5b`). The model is instructed to preserve meaning, avoid inventing facts, and return structured output. If Ollama is disabled, unavailable, missing its model, or returns unusable output, deterministic formatting remains available and the response is labelled as fallback processing. This fallback does not claim AI grammar correction.

## Dependencies and costs

No OpenAI, Gemini, Wispr, or third-party AI credentials are required. The default application uses open-source components and runs locally with Docker. Local compute, storage, and network costs depend on the machine. Optional Ollama inference uses local CPU/GPU, memory, and disk; downloading a model uses network bandwidth. Any future hosted deployment would add its own infrastructure and operations costs; none are required for local use.

## Launch plan

1. Demonstrate the subject → chapter → dictate/type → structure → review → save workflow at the hackathon.
2. Run a small student usability pilot and gather feedback on editor flow, organization, and fallback expectations.
3. Improve accessibility and usability from pilot feedback while keeping the default no-credentials path intact.
4. Consider a hosted deployment only after validating demand, privacy expectations, and operating costs.

The frontend uses the Vite `/api` proxy during local development, so no browser CORS configuration or frontend API key is needed.

## Run the full application with Docker Compose

Requirements: Docker with Compose. The default stack starts PostgreSQL, the Spring Boot API, and the React frontend. No API keys, external accounts, or `.env` file are required. Development database credentials are supplied by Compose and are not production credentials.

From the repository root:

```sh
docker compose up --build
```

Open the frontend at `http://localhost:3000`; the API is available at `http://localhost:8080`. The frontend proxies `/api` to the backend over the Compose network. PostgreSQL is available locally on `localhost:5433` for development tools. PostgreSQL reports healthy before the backend starts, and the frontend waits for the backend health check. Ollama is not part of the default profile; deterministic formatting remains available and clearly reports fallback processing.

Copy [`.env.example`](./.env.example) to `.env` only if you want to override the local defaults. `.env` is ignored by Git. Change published ports or CORS origins there if the defaults conflict with your machine.

### Compose commands

```sh
# Stop containers; keep saved notebook data
docker compose down

# Follow service logs
docker compose logs -f --tail=100

# Destructively reset PostgreSQL and optional Ollama model volumes
docker compose down --volumes
```

The PostgreSQL named volume survives `docker compose down` and container restarts. The reset command removes named volumes and permanently deletes saved data.

### Optional Ollama processing

The app starts without Ollama. To enable the optional local Ollama container and AI provider:

```sh
OLLAMA_ENABLED=true docker compose --profile ai up --build -d
docker compose --profile ai exec ollama ollama pull qwen2.5:1.5b
```

The model download is several hundred megabytes and happens only when you explicitly pull it. The backend does not wait for Ollama or the model at startup. Until the model is available, processing falls back to deterministic formatting and the frontend indicates that AI was unavailable. No AI API key is used.

## Three-minute demo script

1. **0:00–0:25 — Organize:** Create or open the Java subject and add a Database Management chapter.
2. **0:25–0:55 — Capture:** Open a note, click the focus-only Wispr button, then dictate with Wispr Flow (or type/paste the same sample if Wispr is unavailable).
3. **0:55–1:30 — Structure:** Show the raw text and click **Structure & Polish**. Point out the fallback label if Ollama is not running.
4. **1:30–2:10 — Review:** Show the question/heading/paragraph visual treatment, edit the title or text, and explain that processing has not saved anything yet.
5. **2:10–2:40 — Save:** Save the approved note, reopen it in the document reader, and refresh to demonstrate persistence.
6. **2:40–3:00 — Close:** Reiterate that audio stays with Wispr Flow, only finalized notes are stored, and Ollama is optional.

Actual Wispr insertion should only be demonstrated when the Wispr desktop app and required macOS permissions are available. Otherwise, be explicit that the demo uses keyboard input or paste.

## Pitch deck outline

1. **Problem and solution:** Lecture capture competes with listening; Global Notebook separates voice-first capture from reviewing structured notes.
2. **Users:** Students and self-directed learners. The 20–50-person pilot is a planning estimate, not validated market sizing.
3. **Product workflow:** Subject and chapter organization, Wispr Flow text insertion, optional structuring, student review, and explicit save.
4. **Architecture and dependencies:** React/Vite, Spring Boot, PostgreSQL, Docker Compose, optional local Ollama; no AI API keys.
5. **Costs and resilience:** Local runtime has no third-party AI charge; compute/storage are machine-dependent. Deterministic formatting works when Ollama is off.
6. **Launch plan:** Hackathon demo, small student pilot, usability improvements, and evidence-based decision on hosted deployment.

The outline is slide content, not a generated pitch-deck PDF.

## Limitations and future scope

- Wispr Flow is an external desktop product; the application does not start its recording shortcut or verify a transcript.
- Local AI output depends on the selected model and available device resources; the deterministic fallback is intentionally basic.
- The project is a local-use hackathon prototype and does not provide accounts, synchronization, collaboration, or hosted operations.
- Future work may include accessible keyboard workflows, optional export formats, and a privacy-reviewed hosted deployment after user testing.

### Local development without containerized app services

To run the backend on the host while using Compose PostgreSQL:

```sh
docker compose up -d db
cd backend && ./mvnw spring-boot:run
```

In another terminal, run the Vite frontend:

```sh
cd frontend && npm install && npm run dev
```

The Vite server is at `http://localhost:5173` and proxies API requests to `http://localhost:8080`. `CORS_ALLOWED_ORIGINS` defaults to both local frontend origins and can be overridden for local development.

### Tests and API details

```sh
(cd backend && ./mvnw test)
(cd frontend && npm ci && npm test && npm run build)
```

See [`backend/README.md`](./backend/README.md) for the endpoint list, data-retention behavior, environment variables, and additional Ollama notes.
