import React, { useState } from "react";
import { ArrowUpRight, ListChecks } from "lucide-react";
import "./review.css";

export default function Review({ report, cloud, busy, analyze, go }) {
  const [filter, select] = useState("All");
  const items = report?.findings || [];
  return (
    <div className="review">
      <div className="review-head">
        <strong>Clause review</strong>
        {report && <small>{report.mode}</small>}
      </div>
      <p>
        {report
          ? "Review priorities are suggestions. Check each quote against the PDF."
          : cloud
            ? "Gemini will review the extracted text for obligations, deadlines and costs."
            : "Find payment, notice, renewal and handover terms with local keyword rules."}
      </p>
      <button
        disabled={busy}
        onClick={() => {
          select("All");
          analyze();
        }}
      >
        <ListChecks />
        {busy ? "Reviewing…" : report ? "Review again" : "Analyze clauses"}
      </button>
      {report && (
        <>
          {report.reason && <p className="reason">{report.reason}</p>}
          <div className="filters">
            {["All", "High", "Medium", "Low"].map((p) => (
              <button
                key={p}
                aria-pressed={filter === p}
                onClick={() => select(p)}
              >
                {p}{" "}
                {items.filter((i) => p === "All" || i.priority === p).length}
              </button>
            ))}
          </div>
          {!items.length ? (
            <p>
              No verified matches. Other obligations may still appear in the
              PDF.
            </p>
          ) : (
            !items.some((i) => filter === "All" || i.priority === filter) && (
              <p>No clauses at this priority.</p>
            )
          )}
          {items.map((i, k) =>
            filter === "All" || filter === i.priority ? (
              <article key={k}>
                <div className="review-head">
                  <b>{i.title}</b>
                  <span className={i.priority}>{i.priority}</span>
                </div>
                <p>{i.explanation}</p>
                <button
                  className="quote"
                  onClick={() => {
                    go(i.page);
                    if (window.innerWidth <= 760)
                      document.querySelector(".paper")?.scrollIntoView();
                  }}
                >
                  <b>
                    Page {i.page} <ArrowUpRight />
                  </b>
                  {i.quote}
                </button>
                <div className="ask-next">
                  <small>QUESTION TO ASK</small>
                  {i.question}
                </div>
              </article>
            ) : null,
          )}
        </>
      )}
      <p>
        Up to eight findings. This review can miss terms and does not provide
        legal advice.
      </p>
    </div>
  );
}
