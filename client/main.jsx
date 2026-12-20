import {
  LayoutDashboard,
  Files,
  ListChecks,
  MessageSquare,
  Flag,
  ShieldCheck,
  Printer,
} from "lucide-react";
import Review from "./Review.jsx";
import Pdf from "./Pdf.jsx";
import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Scale,
  ArrowUp,
  Upload,
  LogOut,
  FileText,
  Trash2,
  ArrowLeft,
  BookOpen,
  ArrowUpRight,
  Sparkles,
  Plus,
  Search,
} from "lucide-react";
import "./style.css";
import "./workspace.css";
async function request(path, body, method) {
  const form = body instanceof FormData;
  const response = await fetch("/api/" + path, {
    method: method || (body ? "POST" : "GET"),
    headers: {
      "X-LegalLens": "1",
      ...(!form && { "Content-Type": "application/json" }),
    },
    body: form ? body : JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) throw Error(data.error);
  return data;
}
function Brand() {
  return (
    <strong className="brand">
      <Scale size={25} />
      LegalLens <small>AI</small>
    </strong>
  );
}
function Login({ run, busy }) {
  const [register, set] = useState(true);
  return (
    <main className="login">
      <article>
        <Brand />
        <section>
          <small>DOCUMENT WORKSPACE</small>
          <h1>
            Read the fine print
            <br />
            <em>with confidence.</em>
          </h1>
          <p>
            Ask a question. Follow the citation. See the exact words in your
            agreement.
          </p>
        </section>
        <span>For document review only · No legal advice</span>
      </article>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const body = Object.fromEntries(new FormData(e.currentTarget));
          run(async () => {
            await request(register ? "register" : "login", body);
            location.reload();
          });
        }}
      >
        <h2>{register ? "Create your workspace" : "Welcome back"}</h2>
        <p>
          {register
            ? "Start with a free local account."
            : "Sign in to your document library."}
        </p>
        <label>
          Email address
          <input
            type="email"
            name="email"
            placeholder="you@example.com"
            required
          />
        </label>
        <label>
          Password
          <input
            type="password"
            name="password"
            minLength="8"
            placeholder="At least 8 characters"
            required
          />
        </label>
        <button disabled={busy}>
          {register ? "Create account" : "Sign in"} <ArrowUpRight />
        </button>
        <button className="plain" type="button" onClick={() => set(!register)}>
          {register ? "Already registered? Sign in" : "Create an account"}
        </button>
      </form>
    </main>
  );
}
function Library({ docs, open, ai, run, busy, remove, user, logout }) {
  const [query, set] = useState(""),
    [cloud, toggle] = useState(false),
    [tab, choose] = useState("Dashboard"),
    [drag, over] = useState(false);
  const input = useRef();
  function upload(file) {
    if (!file || busy) return;
    if (!/\.pdf$/i.test(file.name) || file.size > 5242880)
      throw Error("Choose a PDF up to 5 MB.");
    const data = new FormData();
    data.append("pdf", file);
    data.append("cloud", cloud);
    return request("docs", data).then((r) =>
      open(r.id, tab === "Clause review"),
    );
  }
  const reviewed = docs.filter((d) => d.review);
  const high = reviewed.filter((d) =>
    d.review.findings.some((f) => f.priority === "High"),
  );
  const shown = (
    tab === "High priority" ? high : tab === "Reviewed" ? reviewed : docs
  ).filter((d) => d.name.toLowerCase().includes(query.toLowerCase()));
  function navigate(name) {
    choose(name);
    set("");
  }
  return (
    <div className="work">
      <aside>
        <Brand />
        <small>WORKSPACE</small>
        <nav>
          {[
            [LayoutDashboard, "Dashboard"],
            [Files, "Documents"],
            [MessageSquare, "AI assistant"],
            [ListChecks, "Clause review"],
            [Flag, "High priority"],
          ].map(([Icon, name]) => (
            <button
              key={name}
              aria-pressed={tab === name}
              onClick={() => navigate(name)}
            >
              <Icon />
              {name}
            </button>
          ))}
        </nav>
        <div className="identity">
          <div>{user.email[0].toUpperCase()}</div>
          <span>{user.email}</span>
          <button aria-label="Sign out" onClick={logout}>
            <LogOut />
          </button>
        </div>
      </aside>
      <main className="library">
        <div className="worktop">
          <h2>{tab}</h2>
          <span>
            <ShieldCheck />
            {ai ? "Gemini configured" : "Local workspace"}
          </span>
        </div>
        {tab === "Dashboard" ? (
          <div className="metrics">
            {[
              [Files, "Documents", docs.length, "Documents"],
              [ListChecks, "Reviewed", reviewed.length, "Reviewed"],
              [Flag, "With high priority", high.length, "High priority"],
            ].map(([Icon, label, count, target]) => (
              <button key={label} onClick={() => navigate(target)}>
                <Icon />
                <div>
                  {label}
                  <strong>{count}</strong>
                </div>
                <ArrowUpRight />
              </button>
            ))}
          </div>
        ) : (
          <p>
            {
              {
                Documents:
                  "Open a PDF to read, ask questions or review its clauses.",
                "AI assistant":
                  "Choose a document to open chat. Local files use keyword search.",
                "Clause review":
                  "Select a PDF to analyze clauses or reopen saved findings.",
                Reviewed: "Open a saved clause review.",
                "High priority":
                  "Documents with at least one high-priority finding in their latest review.",
              }[tab]
            }
          </p>
        )}
        {tab !== "Reviewed" && tab !== "High priority" && (
          <section
            className={"banner " + (drag ? "drag" : "")}
            onDragOver={(e) => {
              e.preventDefault();
              over(true);
            }}
            onDragLeave={() => over(false)}
            onDrop={(e) => {
              e.preventDefault();
              over(false);
              const files = e.dataTransfer.files;
              run(() => {
                if (files.length !== 1) throw Error("Drop one PDF at a time.");
                return upload(files[0]);
              });
            }}
          >
            <div>
              <Upload />
              <h3>Drop a PDF here to get started</h3>
              <p>Demo only · Use fictional PDFs · Up to 5 MB and 35 pages</p>
              {ai ? (
                <label>
                  <input
                    type="checkbox"
                    checked={cloud}
                    onChange={() => toggle(!cloud)}
                  />{" "}
                  Allow Gemini to process this document and questions externally
                </label>
              ) : (
                <span>Local mode · Your text stays on this server</span>
              )}
            </div>
            <div>
              <input
                hidden
                type="file"
                accept="application/pdf"
                ref={input}
                onChange={(e) => {
                  const file = e.target.files[0];
                  e.target.value = "";
                  run(() => upload(file));
                }}
              />
              <button disabled={busy} onClick={() => input.current.click()}>
                <Plus /> Upload PDF
              </button>
              <button
                disabled={busy}
                className="plain"
                onClick={() =>
                  run(async () =>
                    upload(
                      new File(
                        [await (await fetch("/sample.pdf")).blob()],
                        "Willow-Lease.pdf",
                        { type: "application/pdf" },
                      ),
                    ),
                  )
                }
              >
                Try sample lease <ArrowUpRight />
              </button>
            </div>
          </section>
        )}
        <div className="row">
          <h3>
            {tab === "Dashboard" ? "Recent documents" : "Files"} ({shown.length}
            )
          </h3>
          <label className="search">
            <Search />
            <input
              aria-label="Search"
              placeholder="Search files"
              value={query}
              onChange={(e) => set(e.target.value)}
            />
          </label>
        </div>
        {!shown.length && (
          <div className="empty">
            {query
              ? "No matching files."
              : tab === "High priority"
                ? "No high-priority documents yet."
                : tab === "Reviewed"
                  ? "No saved reviews yet."
                  : "Upload a PDF or try the sample lease."}
          </div>
        )}
        {shown.map((d) => (
          <div className="record" key={d._id}>
            <button
              disabled={busy}
              onClick={() =>
                run(() =>
                  open(
                    d._id,
                    tab === "Clause review" ||
                      tab === "Reviewed" ||
                      tab === "High priority",
                  ),
                )
              }
            >
              <FileText />
              <div>
                {d.name}
                <span>
                  {d.pages} pages ·{" "}
                  {new Date(d.createdAt).toLocaleString("en-IN", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}{" "}
                  · {d.cloud ? "Gemini enabled" : "Local search"}
                </span>
              </div>
            </button>
            <button
              className="status"
              disabled={busy}
              onClick={() => run(() => open(d._id, true))}
            >
              {d.review
                ? d.review.findings.length + " findings"
                : "Review clauses"}{" "}
              <ArrowUpRight />
            </button>
            <button
              disabled={busy}
              aria-label={"Delete " + d.name}
              onClick={() => remove(d._id)}
            >
              <Trash2 />
            </button>
          </div>
        ))}
      </main>
    </div>
  );
}
function Report({ doc }) {
  return (
    <section className="printout">
      <Brand />
      <h2>Clause review</h2>
      <p>
        {doc.name} · {doc.pages} pages · {doc.review.mode}
      </p>
      <p>
        {doc.review.reason} Verify each finding against the original. This
        review may miss terms and does not provide legal advice.
      </p>
      {doc.skipped.length > 0 && (
        <p>Pages without text: {doc.skipped.join(", ")}</p>
      )}
      {!doc.review.findings.length && <p>No verified matches.</p>}
      {doc.review.findings.map((f, i) => (
        <article key={i}>
          <b>
            {f.priority} · {f.title}
          </b>
          <p>{f.explanation}</p>
          <blockquote>
            Page {f.page} — {f.quote}
          </blockquote>
          <b>Question to ask</b> {f.question}
        </article>
      ))}
    </section>
  );
}
function Desk({ initialReview, doc, back, run, setDoc, busy }) {
  const [q, set] = useState(""),
    [page, go] = useState(1);
  const [reviewing, showReview] = useState(initialReview);
  function analyze() {
    run(async () => setDoc(await request("docs/" + doc._id + "/review", {})));
  }
  const log = useRef();
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [doc, reviewing]);
  const url = "/api/docs/" + doc._id + "/pdf#page=" + page;
  function ask(question, summary = false) {
    run(async () => {
      const updated = await request("docs/" + doc._id + "/ask", {
        question,
        summary,
      });
      setDoc(updated);
      set("");
      go(updated.history.at(-1).sources[0]?.page || 1);
    });
  }
  return (
    <main>
      <div className="row title">
        <button className="plain" disabled={busy} onClick={back}>
          <ArrowLeft /> Library
        </button>
        <b>{doc.name}</b>
        <span>{doc.pages} pages</span>
        {doc.review && (
          <button className="export" onClick={() => window.print()}>
            <Printer />
            Print / Save PDF
          </button>
        )}
      </div>
      {doc.review && <Report doc={doc} />}
      <div className="desk">
        <section className="paper">
          <div className="bar">
            <BookOpen /> Original PDF{" "}
            <a href={url} target="_blank" rel="noreferrer">
              Open page {page} ↗
            </a>
          </div>
          <Pdf id={doc._id} page={page} go={go} total={doc.pages} />
        </section>
        <section className="chat">
          <div className="switcher">
            <button
              aria-pressed={!reviewing}
              onClick={() => showReview(false)}
              disabled={busy}
            >
              <Sparkles /> Document chat
            </button>
            <button
              aria-pressed={reviewing}
              onClick={() => showReview(true)}
              disabled={busy}
            >
              Clause review
            </button>
            {!reviewing && (
              <>
                <small>
                  {doc.cloud
                    ? doc.semantic
                      ? "GEMINI + VECTORS"
                      : "GEMINI + KEYWORDS"
                    : "LOCAL SEARCH"}
                </small>
              </>
            )}
          </div>
          {doc.skipped.length > 0 && (
            <span>No extracted text on pages {doc.skipped.join(", ")}</span>
          )}
          {reviewing ? (
            <Review
              report={doc.review}
              cloud={doc.cloud}
              busy={busy}
              analyze={analyze}
              go={go}
            />
          ) : (
            <>
              <div ref={log} className="log">
                {!doc.history.length && (
                  <>
                    <h2>Ask about this PDF</h2>
                    <p>
                      {doc.cloud
                        ? "Review AI answers against the quoted text."
                        : "Find matching passages by keyword. No AI key required."}
                    </p>
                  </>
                )}
                {doc.history.map((h, i) => (
                  <div key={i}>
                    <div className="question">{h.question}</div>
                    <small>{h.mode}</small>
                    <p>
                      {h.answer
                        .split(/(\*\*[^*]+\*\*)/g)
                        .map((v, k) =>
                          k % 2 ? <strong key={k}>{v.slice(2, -2)}</strong> : v,
                        )}
                    </p>
                    {h.sources.map((s, j) => (
                      <button
                        className="quote"
                        key={j}
                        onClick={() => go(s.page)}
                      >
                        <b>Page {s.page} ↗</b>
                        {s.quote}
                      </button>
                    ))}
                  </div>
                ))}
              </div>
              <div className="chips">
                {["Notice period", "Security deposit"].map((t) => (
                  <button key={t} disabled={busy} onClick={() => ask(t)}>
                    {t}
                  </button>
                ))}
                <button disabled={busy} onClick={() => ask("", true)}>
                  {doc.cloud ? "Summarize" : "Preview text"}
                </button>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  ask(q);
                }}
              >
                <input
                  value={q}
                  maxLength={500}
                  onChange={(e) => set(e.target.value)}
                  placeholder="Ask about this document…"
                  aria-label="Question"
                />
                <button aria-label="Send" disabled={busy || !q.trim()}>
                  <ArrowUp />
                </button>
              </form>
              <footer>
                Check the original before relying on an answer. No legal advice.
              </footer>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
function App() {
  const [initialReview, setReview] = useState(false);
  const [user, login] = useState(null),
    [docs, list] = useState([]),
    [doc, setDoc] = useState(),
    [error, warn] = useState(""),
    [busy, wait] = useState(false);
  async function run(fn) {
    warn("");
    wait(true);
    try {
      await fn();
    } catch (e) {
      warn(e.message);
    } finally {
      wait(false);
    }
  }
  async function refresh() {
    list(await request("docs"));
    setDoc(null);
  }
  async function open(id, review = false) {
    setReview(review);
    setDoc(await request("docs/" + id));
  }
  useEffect(() => {
    run(async () => {
      try {
        login(await request("me"));
        await refresh();
      } catch (e) {
        if (e.message !== "Please sign in.") throw e;
      }
    });
  }, []);
  return (
    <>
      {busy && (
        <div className="progress" role="status">
          Working…
        </div>
      )}
      {error && (
        <button role="alert" onClick={() => warn("")}>
          {error} ×
        </button>
      )}
      {user ? (
        <>
          {doc && (
            <header>
              <Brand />
              <span>{user.email}</span>
              <button
                className="plain"
                aria-label="Sign out"
                onClick={() =>
                  run(async () => {
                    await request("logout", {});
                    location.reload();
                  })
                }
              >
                <LogOut />
              </button>
            </header>
          )}
          {doc ? (
            <Desk
              {...{ doc, setDoc, run, busy, initialReview }}
              back={() => run(refresh)}
            />
          ) : (
            <Library
              {...{
                docs,
                open,
                run,
                busy,
                user,
                logout: () =>
                  run(async () => {
                    await request("logout", {});
                    location.reload();
                  }),
                ai: user.ai,
              }}
              remove={(id) => {
                if (confirm("Delete this PDF and its chat permanently?"))
                  run(async () => {
                    await request("docs/" + id, undefined, "DELETE");
                    await refresh();
                  });
              }}
            />
          )}
        </>
      ) : (
        <Login {...{ run, busy }} />
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
