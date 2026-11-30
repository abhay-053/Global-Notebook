# Global Notebook Backend

Spring Boot REST API for subjects, chapters, and student-approved notes. Note processing returns structured content but never writes to the database. Only the final content submitted to a note create/update endpoint is persisted.

## Requirements

- Java 25 or newer. The project compiles to Java 25 bytecode and was tested with OpenJDK 26.
- Docker with Docker Compose, or a PostgreSQL 17 database.
- Maven 3.9+ (or use the included Maven Wrapper).

## Start locally

From the repository root:

```sh
docker compose up -d db
cd backend
./mvnw spring-boot:run
```

The local database defaults are `localhost:5433`, `global_notebook` for the database and username, and `global_notebook_dev` for the password. These are development-only values, not production credentials. Override the backend connection with `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USERNAME`, and `DB_PASSWORD`; use `DB_PUBLISH_PORT` to change the host port published by Compose.

The API listens on `http://localhost:8080`. PostgreSQL data is kept in the `global-notebook-postgres` Docker volume.

## Optional local Ollama processing

The deterministic formatter is available by default and does not require network access, model downloads, or credentials. For native local use, install Ollama (for example, `brew install ollama` on macOS, or use the installer at https://ollama.com/download), start it with `ollama serve`, and pull the default model:

```sh
ollama pull qwen2.5:1.5b
```

Then start the backend with:

```sh
OLLAMA_ENABLED=true OLLAMA_MODEL=qwen2.5:1.5b OLLAMA_BASE_URL=http://localhost:11434 ./mvnw spring-boot:run
```

`OLLAMA_MODEL` selects the local model; `OLLAMA_BASE_URL` sets the local Ollama HTTP endpoint. The API does not check Ollama during startup. If Ollama or the selected model is unavailable, the request uses deterministic formatting. The response identifies the provider, whether AI processing occurred, and the fallback reason. Fallback only detects and formats recognizable structures; it does not claim to correct grammar. The raw text is sent to Ollama only when enabled and is never persisted by the processing endpoint.

To try AI processing, submit text to the processing endpoint while Ollama is running:

```sh
curl -sS http://localhost:8080/api/notes/process \
  -H 'Content-Type: application/json' \
  -d '{"rawText":"What is database? Database is collection of related information. It stores data in organized manner. What is SQL? SQL is structured query language used to communicate with database.","chapterContext":"Databases"}'
```

Check `aiProcessed: true` and a provider beginning with `ollama:` to confirm the model handled the request. When fallback was used, `aiProcessed` is `false`, `fallback` is `true`, and `fallbackReason` explains why.

## Run tests

```sh
./mvnw test
```

Integration tests use an in-memory H2 database and do not require Docker or PostgreSQL.

## API

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/subjects` | Create a subject |
| GET | `/api/subjects` | List subjects |
| GET | `/api/subjects/{id}` | Get a subject |
| PUT | `/api/subjects/{id}` | Update a subject |
| DELETE | `/api/subjects/{id}` | Delete a subject and its chapters/notes |
| POST | `/api/subjects/{subjectId}/chapters` | Create a chapter |
| GET | `/api/subjects/{subjectId}/chapters` | List subject chapters |
| GET | `/api/chapters/{id}` | Get a chapter |
| PUT | `/api/chapters/{id}` | Update a chapter |
| DELETE | `/api/chapters/{id}` | Delete a chapter and its notes |
| POST | `/api/chapters/{chapterId}/notes` | Save finalized note content |
| GET | `/api/chapters/{chapterId}/notes` | List chapter notes |
| GET | `/api/notes/{id}` | Get a note |
| PUT | `/api/notes/{id}` | Update finalized note content |
| DELETE | `/api/notes/{id}` | Delete a note |
| POST | `/api/notes/process` | Process raw text without saving it |

`POST /api/notes/process` accepts `rawText`, optional `chapterContext`, and optional preferences (`preserveParagraphBreaks`, `suggestTitle`). It returns a suggested title, ordered structured blocks, provider, `aiProcessed`, `fallback`, and `fallbackReason`.

Note create/update requests accept only the finalized title and structured blocks. Plain text for searching is derived from those blocks on the server; dictated transcripts and intermediate processing results are not stored.

Create/update requests return `201 Created`/`200 OK`; delete requests return `204 No Content`. Invalid requests return `400`, missing resources `404`, and data conflicts `409`.
