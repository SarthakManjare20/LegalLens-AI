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
