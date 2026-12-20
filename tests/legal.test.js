import { review, verify } from "../server/review.js";
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import request from "supertest";
import { app, User } from "../server/app.js";
import { respond, rank } from "../server/rag.js";
const chunks = [
  { text: "Notice must be given in writing.", page: 2, vector: [1, 0] },
];
test("semantic retrieval without keyword overlap", () =>
  assert.equal(rank(chunks, "notification", [1, 0])[0].page, 2));
test("unrelated query has no evidence", async () =>
  assert.equal((await respond(chunks, "parking?", false)).sources.length, 0));
test("AI answer accepts exact evidence", async () => {
  const reply = await respond(chunks, "notice", false, {
    generate: async () => ({
      answer: "Write it.",
      quotes: [{ index: 0, quote: chunks[0].text }],
    }),
  });
  assert.equal(reply.answer, "Write it.");
  assert.equal(reply.sources[0].page, 2);
});
test("rejects invented evidence", async () => {
  const reply = await respond(chunks, "notice", false, {
    generate: async () => ({
      answer: "Just call.",
      quotes: [{ index: 0, quote: "Call the landlord." }],
    }),
  });
  assert.equal(reply.mode, "Local excerpts");
});
test("summary falls back during outage", async () => {
  assert.equal(
    (
      await respond(chunks, "", true, {
        generate: async () => {
          throw Error();
        },
      })
    ).mode,
    "Local excerpts",
  );
});
const a = request.agent(app),
  b = request.agent(app);
const credentials = { email: "test@example.com", password: "only-for-tests" };
const post = (agent, url) => agent.post("/api/" + url).set("X-LegalLens", "1");
let id;
before(async () => {
  await mongoose.connect(
    "mongodb://127.0.0.1:27017/legallens_test_" + randomUUID(),
    { serverSelectionTimeoutMS: 4000 },
  );
  await User.init();
});
after(async () => {
  if (mongoose.connection.readyState === 1)
    await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});
test("library requires authentication", async () => {
  await a.get("/api/docs").expect(401);
});
test("register and handle duplicate email", async () => {
  await post(a, "register").send(credentials).expect(200);
  await post(b, "register").send(credentials).expect(409);
});
test("reject fake PDF", async () => {
  await post(a, "docs")
    .attach("pdf", Buffer.from("fake"), "test.pdf")
    .expect(400);
});
test("index two-page sample", async () => {
  id = (
    await post(a, "docs").attach("pdf", "sample/Willow-Lease.pdf").expect(201)
  ).body.id;
  assert.equal((await a.get("/api/docs/" + id)).body.pages, 2);
});
test("question cites notice on page two", async () => {
  const result = await post(a, "docs/" + id + "/ask")
    .send({ question: "What is the notice period?" })
    .expect(200);
  assert.equal(result.body.history[0].sources[0].page, 2);
  assert.match(result.body.history[0].sources[0].quote, /30 days/);
});
test("reject empty question", async () => {
  await post(a, "docs/" + id + "/ask")
    .send({ question: " " })
    .expect(400);
});
test("another account cannot read, ask or delete", async () => {
  await post(b, "register")
    .send({ ...credentials, email: "second@example.com" })
    .expect(200);
  await b.get("/api/docs/" + id + "/pdf").expect(404);
  await b.get("/api/docs/" + id).expect(404);
  await post(b, "docs/" + id + "/ask")
    .send({ question: "rent" })
    .expect(404);
  assert.equal(
    (await b.delete("/api/docs/" + id).set("X-LegalLens", "1")).body
      .deletedCount,
    0,
  );
});
const passages = [
  { page: 7, text: "The deposit must be paid before handover." },
];
const proposed = {
  index: 0,
  priority: "Medium",
  title: "Deposit",
  quote: "The deposit must be paid before handover.",
  explanation: "Check timing.",
  question: "When is payment required?",
};
test("review uses source page, normalizes whitespace and removes duplicates", async () => {
  const result = await review(passages, true, async () => [
    { ...proposed, page: 99, quote: proposed.quote.replace("must", "  must ") },
    proposed,
  ]);
  assert.equal(result.mode, "Gemini");
  assert.equal(result.findings.length, 1);
  assert.equal(result.findings[0].page, 7);
});
test("review rejects invented text, invalid priorities and bad indices", () => {
  assert.deepEqual(
    verify(
      [
        { ...proposed, index: 9 },
        { ...proposed, quote: "A refund is guaranteed." },
        { ...proposed, priority: "Safe" },
        null,
      ],
      passages,
    ),
    [],
  );
});
test("local review never contacts Gemini", async () => {
  let calls = 0;
  const output = await review(passages, false, async () => {
    calls++;
  });
  assert.equal(calls, 0);
  assert.equal(output.mode, "Local rules");
  assert.deepEqual(output.findings, []);
});
test("AI outage falls back to clearly labeled local findings", async () => {
  const output = await review(
    [{ page: 1, text: "There is a termination fee of INR 100." }],
    true,
    async () => {
      throw Error();
    },
  );
  assert.equal(output.mode, "Local rules");
  assert.equal(output.findings[0].priority, "High");
});
test("unverified AI quotes trigger fallback", async () => {
  const output = await review(passages, true, async () => [
    { ...proposed, index: -1 },
  ]);
  assert.equal(output.mode, "Local rules");
  assert.match(output.reason, /verified/);
});
test("review persists independently of document chat", async () => {
  const result = await post(a, "docs/" + id + "/review")
    .send({})
    .expect(200);
  const report = result.body.review;
  assert.equal(report.mode, "Local rules");
  assert.equal(report.findings.length, 4);
  assert.equal(report.findings.find((f) => f.title === "Handover").page, 2);
  assert.equal(
    report.findings.find((f) => f.title === "Notice requirements").page,
    2,
  );
  assert.equal(
    report.findings.find((f) => f.title === "Deposit and refund").page,
    1,
  );
  const saved = (await a.get("/api/docs/" + id)).body;
  assert.deepEqual(saved.review, report);
  assert.equal(saved.history.length, 1);
  await post(b, "docs/" + id + "/review")
    .send({})
    .expect(404);
  await post(request(app), "docs/" + id + "/review")
    .send({})
    .expect(401);
});
test("history persists across sign-in, then deletion removes it", async () => {
  await post(a, "logout").expect(200);
  await a.get("/api/docs").expect(401);
  await post(a, "login").send(credentials).expect(200);
  assert.equal((await a.get("/api/docs/" + id)).body.history.length, 1);
  await a
    .delete("/api/docs/" + id)
    .set("X-LegalLens", "1")
    .expect(200);
  await a.get("/api/docs/" + id).expect(404);
});
