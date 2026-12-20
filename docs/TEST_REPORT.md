# Verification report

## Automated checks

The local Windows run of `npm test` before publishing commit `ff69253` passed **19 of 19 tests** with no failures or skips. The Vite production build also succeeded.

| Area | Tests | Coverage |
|---|---:|---|
| Retrieval and answer verification | 5 | Semantic ranking, no match, exact quotes, invented evidence, outage fallback |
| Accounts, documents and chat | 8 | Authentication, duplicate registration, invalid PDF, sample import, page citation, empty question, ownership, history and deletion |
| Clause review | 6 | Page mapping and deduplication, invalid evidence, local-only processing, outage fallback, unverified output and saved reports with access checks |

Run `npm ci`, start local MongoDB on port 27017 and run `npm test` from the repository root. Tests use a temporary local database and controlled AI responses. The fallback tests can emit diagnostic messages even when they pass.

## Manual checks

- The sample lease gave INR 18,000 monthly rent, a fifth-of-the-month deadline, a deposit of INR 36,000 and 30 days of written notice. The email clause appeared on page 2.
- Live Gemini testing initially produced HTTP 503 and 504 failures. After timeout and retry changes, the deposit, due date, email and summary requests succeeded on a repeat run.
- The sample Gemini clause review returned four findings. Counts and priorities may vary. Local rule matches are labelled separately.
- Browser checks covered account creation, document reopening, page navigation, filtering, mobile layout and printable report output.
- The deployed [homepage](https://legallens-wopi.onrender.com/) and [health endpoint](https://legallens-wopi.onrender.com/healthz) returned HTTP 200 during verification. The health response was `{"ready":true}`. This checks MongoDB connectivity, not Gemini availability.

## Limitations

A matched quote confirms the wording appears on the indicated page. It may cover only part of an explanation. Review the complete clause and surrounding text. No load testing or production security assessment was performed. Use fictional documents only.
