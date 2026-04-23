import OpenAI from "openai";
import dotenv from "dotenv";

dotenv.config();

const listAvailableModels = async () => {
  const key = process.env.OPENAI_API_KEY?.trim();

  if (!key) {
    console.error("❌ ERROR: OPENAI_API_KEY is missing in .env");
    process.exit(1);
  }

  console.log("\n📡 --- OPENAI MODEL DISCOVERY ---");
  console.log(`Checking API Key: ${key.substring(0, 10)}...`);

  try {
    const client = new OpenAI({ apiKey: key });

    const models = await client.models.list();

    if (!models.data || models.data.length === 0) {
      console.log("❓ No models returned.");
      return;
    }

    console.log(`✅ SUCCESS: Found ${models.data.length} models.\n`);

    console.log(`${"MODEL NAME".padEnd(35)} | ${"TYPE"}`);
    console.log("-".repeat(55));

    models.data.forEach((m) => {
      const name = m.id;

      // Highlight useful models
      if (
        name.includes("gpt") ||
        name.includes("o") ||
        name.includes("mini")
      ) {
        console.log(`✨ ${name.padEnd(32)} | core`);
      } else {
        console.log(`   ${name.padEnd(32)} | other`);
      }
    });

    console.log(
      '\n💡 TIP: Models marked with ✨ are typically usable for text generation.'
    );

    console.log("--------------------------------------\n");
  } catch (err) {
    console.error("❌ FAILED:", err.message);
  }
};

listAvailableModels();