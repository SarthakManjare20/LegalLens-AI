# Using Code0 to develop LegalLens AI

I used the Code0 extension in VS Code for the three tasks below. The second and third were part of the same debugging session. ChatGPT Codex also assisted with implementation and testing.

## 1. Trace the document workflow

I asked Code0 to inspect the project without editing files or reading credentials. It traced uploads, storage and chat through the React client, Express routes and MongoDB models.

I compared its explanation with `client/main.jsx`, `server/app.js` and `server/rag.js`. I asked about notice in the sample lease and checked that the citation opened page 2. I also corrected one detail in the explanation. Gemini summarization receives all extracted chunks. The six-passage limit applies to the local summary preview.

## 2. Diagnose why individual questions returned excerpts

I asked Code0 to compare the question and summary paths. Its first diagnosis was a missing Gemini key. I checked the running app and the conditional fallback in `respond()`. A live summary had succeeded, and the warning about unavailable or unverified output only appears when an AI provider is present. I rejected that diagnosis.

The investigation narrowed the problem to generation or validation. The original empty catch block hid which step had failed, so I requested diagnostics before changing retrieval or weakening quote checks.

## 3. Add and verify privacy-conscious error logging

Code0 proposed logging changes. I rejected a nonexistent logger import, an attempt to read a try-block variable from catch, and logging raw questions and provider messages. I accepted fixed event names and numeric HTTP status reporting instead.

I reproduced failures on the sample lease. The server reported HTTP 503 and 504 without printing the question or PDF contents. I increased the request timeout from 20 to 60 seconds and added one retry for transient generation failures with a randomized delay of 2–3 seconds. These changes are in commit `d8f70fa`.

The next manual run returned cited answers about the deposit, due date and email notice, plus a summary. This result does not guarantee provider availability. I also noticed the deposit answer mentioned the refund deadline without quoting the sentence containing it. The interface keeps the original PDF available for checking such details.
