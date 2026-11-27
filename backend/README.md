# Backend API

Express and Mongoose API. Configure `.env` from `.env.example`; `MONGODB_URI` is the MongoDB connection string and `JWT_SECRET` (at least 32 characters) signs HTTP-only auth cookies. Demo role login is disabled unless `DEMO_AUTH_ENABLED=true` and is always disabled in production. Run `npm install` then `npm run dev`. The server uses port 3000 by default.

MongoDB models are in `src/models/`. Uploaded and cloned source files are stored in the sibling project `uploads/` directory; project metadata and file inventories are stored in MongoDB.

Project access is scoped to the student's ownership or the teacher's assigned `courses`. Provision user roles and course assignments through the campus identity integration. ZIP imports reject unsafe paths and symbolic links and enforce limits of 5,000 files, 100 MB per file, and 500 MB extracted total. State-changing browser requests require the configured frontend origin.

AI chat and project reports use the local Ollama service at `OLLAMA_BASE_URL` (default `http://127.0.0.1:11434/v1`) and `OLLAMA_MODEL` (default `qwen2.5-coder:3b`). Pull the model with `ollama pull qwen2.5-coder:3b` if needed. No OpenAI API key is required. A non-local Ollama-compatible endpoint requires `AI_DATA_SHARING_APPROVED=true` because project excerpts will leave the local machine.

The project explorer lists detected stack markers and provides authenticated read-only access to indexed text source up to 200 KB per file. Likely secrets and binary files are excluded. Student submissions are never executed by the API.
