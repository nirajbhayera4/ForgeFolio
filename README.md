# ForgeFolio · MERN project review portal

ForgeFolio is a full-stack MERN starter for student project submissions and teacher reviews. Its code is separated into `frontend/` and `backend/`, with JSX components split by responsibility.

## Project layout

```text
frontend/                         React + Vite app
  src/App.jsx                     Application state and page routing
  src/components/*.jsx            Sidebar, dashboard, project explorer, forms, chat, analytics
  src/api/client.js               Frontend API client
  src/data/demoProjects.js        UI demo data
  public/styles.css               Shared visual styles
backend/                          Express + Mongoose API
  src/server.js                   API entry point
  src/config/database.js          MongoDB connection
  src/models/*.js                 MongoDB schemas
  src/controllers/*.js            Request handlers
  src/routes/*.js                 REST routes
  src/middleware/*.js             Authentication and request helpers
  src/services/*.js               Repository/ZIP importing and file indexing
  .env.example                    Backend configuration template
uploads/                          Imported project source files
```

## Run locally

Install and start MongoDB locally, or create a MongoDB Atlas database. In one terminal:

```sh
cd backend
npm install
```

Copy `backend/.env.example` to `backend/.env`, then set `MONGODB_URI` and a random `JWT_SECRET` of at least 32 characters. For local demos only, set `DEMO_AUTH_ENABLED=true`. Start the API:

```sh
npm run dev
```

In a second terminal:

```sh
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. Vite proxies `/api` calls to the backend on port 3000.

## Where the data goes

- MongoDB stores user profile records and project records, including student ownership, repository URL, file inventory, submission status, grade, rubric, and teacher feedback.
- Project source files and extracted ZIP/Git contents are stored on the backend host under `uploads/<project-id>/`; MongoDB stores the path and file index. For multi-server production, move file storage to S3-compatible object storage.
- Demo authentication stores no ERP credentials and is disabled unless `DEMO_AUTH_ENABLED=true`; it is always disabled in production. A signed JWT is held in an HTTP-only cookie. `JWT_SECRET` belongs only in the backend `.env` or deployment secret store and must never be committed.
- The `data/forgefolio.sqlite` file left from the previous prototype is legacy only; the MERN backend does not read or write it.

## Implemented and still to integrate

The app includes student/teacher demo access, project submission via public GitHub/GitLab URL or ZIP, MongoDB persistence, grading, AI reports, and a source explorer. The explorer detects common stack markers and safely displays readable source files up to 200 KB; likely secrets and binaries are excluded. It does not execute student code. ZIP files are limited to 100 MB upload, 5,000 extracted files, 100 MB per extracted file, and 500 MB total extracted data; unsafe paths and symbolic links are rejected. Teachers see and act on projects only for courses assigned to their account; students can act only on their own submissions. Assign course names to provisioned accounts through the university identity integration. Teacher chat and reports use the local Ollama OpenAI-compatible chat endpoint by default (`http://127.0.0.1:11434/v1`) and the `OLLAMA_MODEL` model setting. Project excerpts stay on the local machine with this default. If you configure a non-local endpoint, set `AI_DATA_SHARING_APPROVED=true` only after approving source-code sharing with that endpoint.

### Review workflow

- Each project keeps up to 20 submission versions. Students can submit a new ZIP or public repository from the project detail page; the previous files and grades remain available in the version selector.
- Teachers can leave file and line-range comments on a specific version. Students and teachers can reply, and either can resolve or reopen a thread. Comments remain attached to the version that was reviewed.
- Teachers can save rubric templates for a course and reuse them while grading. Rubric criteria and scores are stored with each grade and submission version.
- Teachers can set or clear a project deadline, start a review, and grade it. The project page shows submitted, in-review, and graded progress; the dashboard highlights upcoming deadlines.

The demo role-login route is disabled by default and in production. Replace it with Graphic Era's approved OIDC/SAML integration; no provider metadata or credentials are present in this project, so real SSO cannot be completed here. Do not collect ERP passwords or automate the ERP CAPTCHA. Production deployment still needs provider-backed role/course provisioning, upload scanning, audit logs, and backups.
