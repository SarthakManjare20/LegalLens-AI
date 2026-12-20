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
function Library({ docs, open, ai, run, busy, remove }) {
  const [query, set] = useState(""),
    [cloud, toggle] = useState(false);
  const input = useRef();
  function upload(file) {
    if (!file) return;
    const data = new FormData();
    data.append("pdf", file);
    data.append("cloud", cloud);
    return request("docs", data).then((r) => open(r.id));
  }
  const filtered = docs.filter((d) =>
    d.name.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <main className="library">
      <small>MY WORKSPACE</small>
      <h2>Document library</h2>
      <section className="banner">
        <div>
          <Upload />
          <h3>Review an agreement</h3>
          <p>Text PDFs only · Up to 5 MB and 35 pages</p>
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
      <div className="row">
        <h3>Documents ({docs.length})</h3>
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
      {!filtered.length && (
        <center>
          {docs.length
            ? "No matching files."
            : "Upload a PDF or try the fictional lease above."}
        </center>
      )}
      {filtered.map((d) => (
        <div className="file" key={d._id}>
          <button
            disabled={busy}
            className="plain"
            onClick={() => run(() => open(d._id))}
          >
            <FileText />
            {d.name}
          </button>
          <span>{d.pages} pages</span>
          <button
            disabled={busy}
            aria-label={"Delete " + d.name}
            className="plain"
            onClick={() => remove(d._id)}
          >
            <Trash2 />
          </button>
        </div>
      ))}
    </main>
  );
}
function Desk({ doc, back, run, setDoc, busy }) {
  const [q, set] = useState(""),
    [page, go] = useState(1);
  const [reviewing, showReview] = useState(false);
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
      </div>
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
                    <p>{h.answer}</p>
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
  async function open(id) {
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
      {busy && <div className="progress">Working…</div>}
      {error && (
        <button role="alert" onClick={() => warn("")}>
          {error} ×
        </button>
      )}
      {user ? (
        <>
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
          {doc ? (
            <Desk {...{ doc, setDoc, run, busy }} back={() => run(refresh)} />
          ) : (
            <Library
              {...{ docs, open, run, busy, ai: user.ai }}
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
