# Code0 development worksheet

These are suggested tasks. No Code0 session is claimed. Open only the project folder and install the extension from https://marketplace.visualstudio.com/items?itemName=frigga.code0. Initialize Git, sign in and add this repository to Code0. Keep credentials and real documents out of prompts. Review each change before accepting.

| Task | Prompt to try | Independent check |
|---|---|---|
| Understand retrieval | Trace a notice period question from React through Express to the quote card. Explain how page numbers are assigned. | Compare the explanation to server/rag.js and page 2 of the sample. |
| Improve search | Add a test for “How long before moving out?” in local mode. Propose a small synonym mapping and explain possible false positives. | Run the test before and after. Ensure “Parking?” still has no evidence. |
| Review access control | Inspect how the API handles requests for another account’s document. Add a test for a malformed ID. | Confirm invalid IDs return 400 and a different owner cannot access the file. |
| Improve the viewer | Add a keyboard-accessible control to jump to a typed page number. | Test pages 1, 2, 0 and 3 against the sample. Verify small-screen layout. |
| Check AI failures | Add a test for an out-of-range quote index and another for malformed model JSON. | Verify that neither case displays an unsupported generated answer. |

For each activity actually completed, record the prompt, the suggestion, what you changed or rejected and why, the verification command or steps, observed result and optional commit reference. Replace the pending section in README with your experience. Do not report unused prompts as completed work.


## Activity 1 – Application Architecture and RAG Analysis

### Objective
Understand the existing MERN architecture, database
relationships and AI document processing pipeline.

### Code0 Assistance
Code0 analyzed the project structure, identified the
technologies, explained MongoDB models and traced the
document processing and retrieval workflow.

### Independent Verification
Reviewed server/app.js, server/rag.js and client/main.jsx
to verify the API routes, database models, document
chunking and quotation verification logic.

### Outcome
Improved understanding of the application architecture
and identified areas requiring further investigation,
particularly the AI response fallback mechanism.


## Activity 2 – Debugging Gemini AI Response Failures

### Objective
Resolve the issue where individual questions returned
local document excerpts instead of AI-generated answers.

### Code0 Assistance
Code0 analyzed the RAG pipeline and assisted in adding
diagnostic logging for embedding, generation and JSON
parsing failures.

### Independent Verification
I reviewed Code0's suggestions and rejected changes
that introduced undefined imports, variable scope
errors and potentially sensitive logging.

The diagnostic logs revealed an HTTP 504 timeout.
I increased the Gemini request timeout from 20 seconds
to 60 seconds and tested the application again.

### Outcome
Successfully received a Gemini-generated answer with
a verified supporting quotation and correct page reference.
All 13 automated tests passed.

Further live testing is required to assess reliability.

### Additional Debugging and Improvements

Diagnostic logging revealed intermittent HTTP 503
and HTTP 504 errors during Gemini API requests.

Code0 assisted with implementing diagnostic logging.
I independently reviewed the proposed changes and
verified the actual errors using server logs.

I subsequently implemented:

- Increased API timeout from 20 to 60 seconds.
- Automatic retry for temporary server errors.
- Randomized retry delay of 2–3 seconds.
- Maximum of two generation attempts.
- Preservation of evidence verification and fallback.

### Verification

Manually verified security deposit, rent due date,
email notice and document summarization.

All four requests returned Gemini-generated answers
with matching source quotations during the latest test.

Provider availability remains an external dependency.
Citation completeness requires further improvement.