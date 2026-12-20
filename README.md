# LegalLens AI

Review a text-based agreement with the original PDF beside the conversation. Select a citation to open the relevant page. Use the included fictional sample to evaluate the workflow. This prototype provides document information only. Consult a qualified professional for legal advice.

![Page two and a matching passage](docs/chat.png)

## Features

The dashboard tracks documents, saved reviews and files with high-priority findings. Upload a text PDF, ask questions, follow page citations, filter clause review priorities and print a saved review to PDF. The local fallback uses keyword rules. See [clause review](docs/CLAUSE_REVIEW.md).

![Dashboard](docs/dashboard.png)

## Render deployment

Use a Render Blueprint with the included render.yaml. Supply MONGODB_URI for a dedicated Atlas database and GEMINI_API_KEY in Render. Add the service outbound ranges to Atlas network access. The blueprint generates a session secret. Check /healthz for database readiness. Never commit credentials. Only use fictional documents. Uploads are retained until deleted. Avoid sensitive data and monitor API usage. The service uses secure cookies over HTTPS in production.

## Run locally

Install Node.js 24 LTS and MongoDB Community Server. Start the MongoDB service on 127.0.0.1:27017. Compass alone is a client. Open the folder containing package.json in VS Code. In a terminal run

```sh
npm ci
npm run demo
```

Open http://127.0.0.1:5000 and create a demo account. Use a fictional email and unique test password. No email is sent. Local mode listens on loopback. Stop with Ctrl+C. After the first build, npm start starts the server. Run npm run demo again after editing React. A randomly generated signing key expires sessions on restart unless JWT_SECRET is configured.

## Three-minute walkthrough

1. Click **Try sample lease** to import the two-page fictional PDF. Alternatively upload sample/Willow-Lease.pdf.
2. Ask **What is the notice period?** Check page 2 for 30 days. Click **Security deposit** to check INR 36,000 on page 1.
3. Ask **Parking?** in local mode. There should be no supporting text.
4. Return to the library, search for Willow, reopen the lease and verify history. Delete the sample and confirm it disappears.
5. Try an invalid file and review the error. The upload limit is 5 MB, 35 pages, 95,000 extracted characters and 160 chunks.

![Library](docs/library.png)

## Optional Gemini setup

Copy .env.example to .env in the project root. In Windows Command Prompt use `copy .env.example .env`. Set GEMINI_API_KEY locally, check the generation and embedding model names available to your account and restart. Provider quotas or charges may apply. Keep .env private. Leave the key empty for local mode.

Check the Gemini consent box **before** importing a new sample. Previously local documents stay local. When enabled, the provider receives extracted text for embeddings, a question and retrieved passages for chat, and all extracted chunks for summaries. Use synthetic data only. Check the mode badge and ask a question. Look for **Gemini · matched quotes**. If embeddings fail, the service uses keyword retrieval. If generation fails or quotes cannot be matched, it shows local excerpts. Preview text in local mode shows opening passages, not a generated summary.

## Architecture and implementation

- React, Vite and PDF.js in client render the account screen, searchable library, chat and PDF pages. The viewer reads the original bytes from an authenticated route.
- Node and Express in server/app.js validate requests, hash passwords with bcrypt, use an HTTP-only JWT cookie and check document ownership on each read, write and deletion.
- MongoDB via Mongoose stores users and document records. Each record holds the PDF, page-tagged chunks, optional vectors and last 30 exchanges. Deleting the record removes those items together.
- server/rag.js uses PDF.js to extract pages and LangChain.js to split each page into overlapping chunks. A local term match score plus optional cosine similarity ranks up to four passages. Gemini receives indices for those passages. The backend checks each returned quote against normalized text and obtains page numbers from stored metadata. A matching quotation does not guarantee the explanation is correct.
- server/index.js connects to MongoDB and serves the built React application and API from one origin.

## API

All routes below start with /api. Send the session cookie and X-LegalLens header with value 1 for writes.

| Method | Path | Input or response |
|---|---|---|
| POST | /register, /login | email and password |
| POST | /logout | clear cookie |
| GET | /me | email and AI availability |
| GET | /docs | current user's library |
| POST | /docs | multipart pdf and optional cloud=true |
| GET | /docs/:id | document metadata and chat |
| GET | /docs/:id/pdf | original file |
| POST | /docs/:id/ask | question string or summary=true |
| DELETE | /docs/:id | delete owned record |

## Testing and limitations

Run `npm test` with local MongoDB running. The suite creates a unique temporary test database on localhost and drops that database after testing. See [test report](docs/TEST_REPORT.md).

No OCR, legal research or cross-document chat. Priorities are suggestions. Each question is independent. Scans or complex layouts may lose text. Search may miss paraphrases and may return irrelevant passages. No-match results do not establish that a clause is absent. Storage is not application-encrypted. This assessment demo needs stronger isolation, quotas and retention controls before use with real records.

## AI development experience

Code0 in VS Code assisted these activities. ChatGPT Codex also helped implement and test the project.

1. **Architecture review.** Code0 traced the React, Express and MongoDB flow. The sample lease confirmed page-linked retrieval and saved conversations. Summary generation uses all chunks. The six-passage limit applies only to the local summary fallback.
2. **Debugging.** Code0 initially suspected a missing API key. A successful Gemini summary and the conditional fallback message contradicted that diagnosis. Diagnostic logging later showed HTTP 503 and 504 failures. After increasing the timeout and adding a bounded retry, the sample questions returned cited answers.

**Independent review during debugging.** Code0 proposed a missing logger import, logging raw questions and accessing a block-scoped result in catch. I rejected those edits and requested fixed diagnostic labels. The observed terminal messages exposed failure categories and numeric status without the document or question text. This review was part of the same debugging session.

## Validation

The expanded suite covers 19 cases including review persistence, isolated accounts and fabricated evidence. Run npm test with local MongoDB. Live API reliability is separate from mock-based tests. An exact quotation does not prove every claim in a generated explanation.
