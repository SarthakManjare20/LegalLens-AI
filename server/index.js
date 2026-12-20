import mongoose from "mongoose";
import { app, User } from "./app.js";
const hosted = process.env.NODE_ENV === "production";
if (hosted && (!process.env.MONGODB_URI || !process.env.JWT_SECRET)) {
  throw new Error("Set MONGODB_URI and JWT_SECRET on the server.");
}
await mongoose.connect(
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/legallens",
  { serverSelectionTimeoutMS: 15000 },
).catch(() => {
  console.error('Database connection failed. Check Atlas credentials and network access.');
  process.exit(1);
});
await User.init();
const port = Number(process.env.PORT || 5000);
app.listen(port, hosted ? "0.0.0.0" : "127.0.0.1", () =>
  console.log("LegalLens ready on port " + port),
);
