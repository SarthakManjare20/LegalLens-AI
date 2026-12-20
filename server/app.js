import { review } from "./review.js";
import express from "express";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import cookieParser from "cookie-parser";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { randomBytes } from "node:crypto";
import multer from "multer";
import mongoose from "mongoose";
import { extract, provider, respond } from "./rag.js";

export const User = mongoose.model(
  "User",
  new mongoose.Schema({ email: { type: String, unique: true }, hash: String }),
);
const Doc = mongoose.model(
  "Document",
  new mongoose.Schema(
    {
      owner: { type: mongoose.Schema.Types.ObjectId, index: true },
      name: String,
      pages: Number,
      skipped: [Number],
      pdf: Buffer,
      chunks: [{ page: Number, text: String, vector: [Number] }],
      history: [mongoose.Schema.Types.Mixed],
      cloud: Boolean,
      semantic: Boolean,
      review: mongoose.Schema.Types.Mixed,
    },
    { timestamps: true },
  ),
);
const secret = process.env.JWT_SECRET || randomBytes(32).toString("hex");
const ai = provider();
const fail = (res, error, status = 400) => res.status(status).json({ error });
export const app = express();
const hosted = process.env.NODE_ENV === "production";
if (hosted) app.set("trust proxy", 1);
app.get("/healthz", (req, res) => {
  const ready = mongoose.connection.readyState === 1;
  res.status(ready ? 200 : 503).json({ready});
});
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: { objectSrc: ["'self'"], frameSrc: ["'self'"] },
    },
  }),
);
app.use(express.static("client/dist"));
app.get("/sample.pdf", (req, res) =>
  res.sendFile("sample/Willow-Lease.pdf", { root: process.cwd() }),
);
app.use(
  "/api",
  (req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (req.method !== "GET" && req.get("X-LegalLens") !== "1")
      return fail(res, "Invalid request", 403);
    next();
  },
  express.json({ limit: "8kb" }),
  cookieParser(),
);
app.post(
  ["/api/register", "/api/login"],
  rateLimit({
    windowMs: 60000,
    limit: 20,
    message: { error: "Please wait a minute." },
  }),
  async (req, res) => {
    const email =
      typeof req.body?.email === "string"
        ? req.body.email.trim().toLowerCase()
        : "";
    const password = req.body?.password;
    if (
      !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ||
      email.length > 200 ||
      typeof password !== "string" ||
      password.length < 8 ||
      Buffer.byteLength(password) > 72
    )
      return fail(res, "Use a valid email and a password of 8–72 bytes.");
    let user;
    if (req.path.endsWith("register"))
      user = await User.create({
        email,
        hash: await bcrypt.hash(password, 11),
      });
    else {
      user = await User.findOne({ email });
      if (!user || !(await bcrypt.compare(password, user.hash)))
        return fail(res, "Incorrect email or password.", 401);
    }
    res
      .cookie(
        "session",
        jwt.sign({ sub: user.id }, secret, { expiresIn: "8h" }),
        {
          httpOnly: true,
          sameSite: "strict",
          secure: hosted || req.secure,
          maxAge: 28800000,
        },
      )
      .json({ email });
  },
);
app.post("/api/logout", (req, res) =>
  res.clearCookie("session").json({ ok: true }),
);
app.use("/api", async (req, res, next) => {
  try {
    req.owner = jwt.verify(req.cookies.session, secret).sub;
  } catch {
    return fail(res, "Please sign in.", 401);
  }
  const user = await User.findById(req.owner);
  if (!user) return fail(res, "Please sign in.", 401);
  req.email = user.email;
  next();
});
app.get("/api/me", (req, res) =>
  res.json({ email: req.email, ai: Boolean(ai) }),
);
const fields = "name pages skipped history cloud semantic review createdAt";
app.get("/api/docs", async (req, res) =>
  res.json(
    await Doc.find(
      { owner: req.owner },
      "name pages createdAt cloud review.mode review.findings.priority",
    ).sort({
      createdAt: -1,
    }),
  ),
);
app.post(
  "/api/docs",
  rateLimit({ windowMs: 60000, limit: 5, message: {error:"Please wait before uploading another PDF."} }),
  multer({ limits: { files: 1, fileSize: 5 * 1024 * 1024, fields: 2 } }).single(
    "pdf",
  ),
  async (req, res) => {
    if (!req.file) return fail(res, "Choose a PDF.");
    let data;
    try {
      data = await extract(req.file.buffer);
    } catch {
      return fail(
        res,
        "Use an unlocked, text-based PDF up to 35 pages and 95,000 characters. Scans need OCR first.",
      );
    }
    const cloud = Boolean(ai && req.body.cloud === "true");
    let semantic = false;
    if (cloud) {
      try {
        const vectors = [];
        for (let i = 0; i < data.chunks.length; i += 32)
          vectors.push(
            ...(await ai.embed(
              data.chunks.slice(i, i + 32).map((c) => c.text),
            )),
          );
        data.chunks.forEach((c, i) => (c.vector = vectors[i]));
        semantic = true;
      } catch {}
    }
    const doc = await Doc.create({
      ...data,
      cloud,
      semantic,
      owner: req.owner,
      pdf: req.file.buffer,
      name: req.file.originalname.slice(0, 120),
    });
    res.status(201).json({ id: doc.id });
  },
);
app.use("/api/docs/:id", (req, res, next) => {
  if (!mongoose.isObjectIdOrHexString(req.params.id))
    return fail(res, "Invalid ID");
  req.filter = { _id: req.params.id, owner: req.owner };
  next();
});
app.get("/api/docs/:id", async (req, res) => {
  const doc = await Doc.findOne(req.filter, fields);
  return doc ? res.json(doc) : fail(res, "Document not found", 404);
});
app.get("/api/docs/:id/pdf", async (req, res) => {
  const doc = await Doc.findOne(req.filter, "pdf");
  if (!doc) return fail(res, "Document not found", 404);
  res.type("pdf").send(doc.pdf);
});
app.delete("/api/docs/:id", async (req, res) =>
  res.json(await Doc.deleteOne(req.filter)),
);
app.post(
  "/api/docs/:id/review",
  rateLimit({
    windowMs: 60000,
    limit: 6,
    message: { error: "Please wait before reviewing again." },
  }),
  async (req, res) => {
    const doc = await Doc.findOne(
      req.filter,
      "chunks.text chunks.page cloud",
    ).lean();
    if (!doc) return fail(res, "Document not found", 404);
    const report = await review(doc.chunks, Boolean(doc.cloud && ai));
    const updated = await Doc.findOneAndUpdate(
      req.filter,
      { $set: { review: report } },
      { returnDocument: "after" },
    ).select(fields);
    if (!updated) return fail(res, "Document no longer available", 404);
    res.json(updated);
  },
);
app.post(
  "/api/docs/:id/ask",
  rateLimit({
    windowMs: 60000,
    limit: 30,
    message: { error: "Please wait a minute." },
  }),
  async (req, res) => {
    const summary = req.body?.summary === true;
    const question = summary ? "Summarize this document" : req.body?.question;
    if (
      typeof question !== "string" ||
      !question.trim() ||
      question.length > 500
    )
      return fail(res, "Enter a question of 1–500 characters.");
    const doc = await Doc.findOne(req.filter, "chunks cloud").lean();
    if (!doc) return fail(res, "Document not found", 404);
    const reply = await respond(
      doc.chunks,
      question,
      summary,
      doc.cloud ? ai : null,
    );
    const updated = await Doc.findOneAndUpdate(
      req.filter,
      { $push: { history: { $each: [{ question, ...reply }], $slice: -30 } } },
      { returnDocument: "after" },
    ).select(fields);
    if (!updated) return fail(res, "Document no longer available", 404);
    res.json(updated);
  },
);
app.use((err, req, res, next) => {
  if (err.code === 11000) return fail(res, "Email already registered.", 409);
  if (err instanceof multer.MulterError)
    return fail(res, "Upload one PDF up to 5 MB.", 413);
  if (err.status === 400) return fail(res, "Invalid input.");
  console.error(err.name);
  fail(res, "Could not complete request. Try again.", 500);
});
