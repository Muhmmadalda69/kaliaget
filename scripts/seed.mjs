// Seeds the database with default content and the first admin user.
// Run with: npm run seed
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

// Load .env (Node >= 20.6)
try {
  process.loadEnvFile(join(process.cwd(), ".env"));
} catch {
  console.warn("No .env file found — relying on existing environment vars.");
}

const {
  MONGODB_URI,
  SEED_ADMIN_EMAIL = "admin@kaliaget.org",
  SEED_ADMIN_PASSWORD = "ChangeMe123!",
} = process.env;

if (!MONGODB_URI) {
  console.error("ERROR: MONGODB_URI is not set. Configure your .env file.");
  process.exit(1);
}

const __dirname = dirname(fileURLToPath(import.meta.url));
const defaultContent = JSON.parse(
  readFileSync(join(__dirname, "..", "lib", "default-content.json"), "utf8")
);

const SiteContentSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    data: { type: mongoose.Schema.Types.Mixed, required: true },
  },
  { timestamps: true, minimize: false }
);

const UserSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true },
    passwordHash: { type: String, required: true },
    name: String,
    role: { type: String, default: "admin" },
  },
  { timestamps: true }
);

const SiteContent =
  mongoose.models.SiteContent || mongoose.model("SiteContent", SiteContentSchema);
const User = mongoose.models.User || mongoose.model("User", UserSchema);

async function main() {
  console.log("Connecting to MongoDB…");
  await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 8000 });

  // 1. Content
  await SiteContent.findOneAndUpdate(
    { key: "main" },
    { key: "main", data: defaultContent },
    { upsert: true, new: true }
  );
  console.log("✔ Default content seeded.");

  // 2. Admin user — upsert AND (re)sync the password from .env so re-running
  //    the seed always makes SEED_ADMIN_PASSWORD valid, even for an existing user.
  const passwordHash = await bcrypt.hash(SEED_ADMIN_PASSWORD, 12);
  const existing = await User.findOne({ email: SEED_ADMIN_EMAIL.toLowerCase() });
  await User.findOneAndUpdate(
    { email: SEED_ADMIN_EMAIL.toLowerCase() },
    { email: SEED_ADMIN_EMAIL.toLowerCase(), passwordHash, name: "Admin", role: "admin" },
    { upsert: true, new: true }
  );
  console.log(
    existing
      ? `✔ Admin user updated (password synced): ${SEED_ADMIN_EMAIL}`
      : `✔ Admin user created: ${SEED_ADMIN_EMAIL}`
  );
  console.log(`  Password: ${SEED_ADMIN_PASSWORD}  (change it after first login)`);

  await mongoose.disconnect();
  console.log("Done.");
  process.exit(0);
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
