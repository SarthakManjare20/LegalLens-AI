# Verification notes

Local environment used Node 24, MongoDB 7.0.24 and Chromium. The Node test runner and Supertest exercised 13 cases. All passed during development.

- Ranking, absent evidence, valid quotation, invented quotation and provider outage.
- Unauthenticated access, account creation and duplicate rejection, fake PDF rejection and sample import.
- Page-two notice retrieval, empty input, cross-account read/write protection, and history persistence followed by deletion.

The browser smoke check registered a synthetic user, imported the sample, asked about notice, rendered the second page, reopened the conversation, checked width at 380 pixels and deleted the sample. The first viewer build failed to display the PDF in the test browser. Switching to the PDF.js compatibility build fixed rendering.

AI tests use controlled responses. Live Gemini generation, embedding model availability and billing were not tested. Windows installation and public hosting have not been tested.
