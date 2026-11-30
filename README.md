# Global Notebook

Global Notebook is a voice-first notebook for students. Students dictate through the external Wispr Flow desktop application into a focused text editor, review and structure the text, then approve and save the final notes. The browser does not record audio or implement speech recognition.

## Application

The project contains a Spring Boot REST API in [`backend/`](./backend/) and a React + Vite frontend in [`frontend/`](./frontend/). The main note-taking flow is:

1. Create a subject and chapters.
2. Type or dictate into the regular note editor using Wispr Flow. The browser does not record audio or implement speech recognition; the Wispr button only focuses the text field.
3. Structure the text with the optional local Ollama model or the built-in deterministic formatter.
4. Review and edit the structured blocks, then save only the finalized note to PostgreSQL.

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
