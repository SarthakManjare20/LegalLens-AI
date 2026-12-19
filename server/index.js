import mongoose from "mongoose";
import { app, User } from "./app.js";
await mongoose.connect(
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/legallens",
  { serverSelectionTimeoutMS: 5000 },
);
await User.init();
const port = Number(process.env.PORT || 5000);
app.listen(port, "127.0.0.1", () =>
  console.log("LegalLens ready at http://127.0.0.1:" + port),
);
