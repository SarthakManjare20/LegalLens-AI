# Clause review

Open an existing PDF, choose **Clause review** and select **Analyze clauses**. Review again replaces the saved findings. The chat remains separate. Click a quotation to open its page. Filter by High, Medium or Low to choose what to read first. Priority is a reading aid, not a legal determination.

![Local review using the fictional lease](review.png)

## Implementation

POST /api/docs/:id/review reuses the authenticated owner filter and write header. It reads stored text and page numbers. The server saves the latest report under Document.review. Documents uploaded without cloud consent stay local. For opted-in documents the review sends all extracted text to the configured Gemini model, with one request per run. The model proposes structured findings. The server verifies contiguous quotations against their source after collapsing whitespace and derives page numbers from stored metadata. This cannot verify every interpretation. Review explanations against the original.

If the service is unavailable or no proposed quotes pass verification, the interface labels local keyword matches. Local rules find the first match per supported category. They can miss clauses, negation or exceptions. A locally generated result can be replaced by a later successful Gemini review. A valid empty AI list stays empty. Neither mode guarantees full coverage. No OCR. Up to eight findings are displayed.

## Manual checks

1. Open a local Willow lease. Expect four matches, including deposit on page 1 and notice on page 2.
2. Click the notice quote, filter by priority and reopen the document. Confirm saved findings and unchanged chat.
3. For live testing, use a Gemini-enabled fictional lease. Confirm the Gemini label and read each quote on its cited page. Generated counts and priorities can vary. Local rules indicate fallback or local processing.
4. Run npm test with local MongoDB running. The review tests use simulated model output, including a service outage.
