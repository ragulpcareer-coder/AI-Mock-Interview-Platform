import dotenv from "dotenv";
import { fileURLToPath } from "node:url";
import { createApp } from "./app.js";
import { connectDatabase, resolveMongoUri, isDatabaseReady } from "./config/db.js";
import { createMemoryUser, findMemoryUserByEmail } from "./services/memoryStore.js";
import User from "./models/User.js";
import bcrypt from "bcryptjs";

dotenv.config({
  path: fileURLToPath(new URL("../../.env", import.meta.url)),
});

function warnIfAiProviderMisconfigured() {
  const provider = (process.env.AI_PROVIDER || "").toLowerCase();
  if (!provider || provider === "fallback") return;

  const missingKey =
    (provider === "gemini" && !process.env.GEMINI_API_KEY) ||
    (provider === "openai" && !process.env.OPENAI_API_KEY);

  if (missingKey) {
    console.warn(
      "\n⚠️  AI_PROVIDER is set to \"" + provider + "\" but its API key is missing.\n" +
      "   The app will still run — question generation and scoring will use the\n" +
      "   deterministic fallback logic instead of the real AI provider — but if\n" +
      "   you expected live AI responses, set " +
      (provider === "gemini" ? "GEMINI_API_KEY" : "OPENAI_API_KEY") +
      " in .env.\n",
    );
  }
}

warnIfAiProviderMisconfigured();

const port = Number(process.env.PORT || 5000);
const mongo = resolveMongoUri();

await connectDatabase(mongo.uri, mongo.source);

// Demo user seeding is opt-in so the first real signup can own the first user record.
async function seedDemoUser() {
  if (process.env.SEED_DEMO_USER !== "true") return;

  try {
    const demoEmail = "demo@signalhire.ai";

    const existing = isDatabaseReady()
      ? await User.findOne({ email: demoEmail })
      : await findMemoryUserByEmail(demoEmail);

    if (!existing) {
      const passwordHash = await bcrypt.hash("demo-password-2026", 10);
      if (isDatabaseReady()) {
        await User.create({
          name: "Demo User",
          email: demoEmail,
          passwordHash,
          preferredRole: "Full Stack",
          experienceLevel: "Intermediate",
        });
      } else {
        await createMemoryUser({
          name: "Demo User",
          email: demoEmail,
          passwordHash,
          provider: "local",
          preferredRole: "Full Stack",
          experienceLevel: "Intermediate",
        });
      }
      console.log("✓ Demo user seeded: demo@signalhire.ai / demo-password-2026");
    }
  } catch (error) {
    console.error("Demo user seed failed:", error.message);
  }
}

await seedDemoUser();

const app = createApp();

app.listen(port, () => {
  console.log(`Server listening on http://localhost:${port}`);
});
