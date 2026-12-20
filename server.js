// server.ts
import express from "express";
import dotenv from "dotenv";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

// server/analyzeCore.ts
import { GoogleGenAI } from "@google/genai";
var ANALYSIS_SCHEMA = {
  type: "object",
  properties: {
    claims: {
      type: "array",
      description: "Key factual claims extracted from the statements.",
      items: {
        type: "object",
        properties: {
          statementId: { type: "string" },
          category: {
            type: "string",
            enum: ["time", "location", "quantity", "sequence", "presence", "condition"]
          },
          subject: { type: "string" },
          normalizedValue: { type: "string" },
          displayTime: { type: "string" },
          timestampMinutes: { type: "number" },
          excerpt: {
            type: "string",
            description: "Exact verbatim quote copied character-for-character from that statement content."
          },
          confidence: { type: "string", enum: ["high", "medium", "low"] }
        },
        required: ["statementId", "category", "subject", "normalizedValue", "excerpt", "confidence"]
      }
    },
    findings: {
      type: "array",
      description: "Cross-statement comparisons highlighting conflicts, explainable variances, and corroborations.",
      items: {
        type: "object",
        properties: {
          title: { type: "string" },
          category: {
            type: "string",
            enum: ["time", "location", "quantity", "sequence", "presence", "condition"]
          },
          verdict: {
            type: "string",
            enum: ["direct_conflict", "needs_review", "explainable_variance", "corroborated"]
          },
          statementAId: { type: "string" },
          excerptA: {
            type: "string",
            description: "Exact verbatim quote copied character-for-character from statementA."
          },
          statementBId: { type: "string" },
          excerptB: {
            type: "string",
            description: "Exact verbatim quote copied character-for-character from statementB."
          },
          summary: {
            type: "string",
            description: "Neutral, objective explanation of the comparison without accusing anyone of lying or wrongdoing."
          },
          alternativeExplanations: {
            type: "array",
            items: { type: "string" }
          },
          followUpQuestion: { type: "string" }
        },
        required: [
          "title",
          "category",
          "verdict",
          "statementAId",
          "excerptA",
          "statementBId",
          "excerptB",
          "summary",
          "alternativeExplanations",
          "followUpQuestion"
        ]
      }
    }
  },
  required: ["claims", "findings"]
};
var SYSTEM_INSTRUCTION = `You are a neutral forensic documentation analyst. Your job is to extract structured factual claims (dates, times, locations, quantities, event sequences, presence, conditions) from multiple fictional or authorized statements and compare them across sources.

Strict rules:
1. Copy every "excerpt", "excerptA", and "excerptB" VERBATIM (character-for-character substring) from the corresponding statement text. Never paraphrase quotes.
2. Never accuse anyone of lying, fraud, guilt, or wrongdoing. Use calm, objective language such as "discrepancy", "incompatible timing", "requires verification", or "differs from".
3. Distinguish between:
   - "direct_conflict": mutually exclusive facts (e.g., two timestamps for the exact same event or conflicting locations at the same time).
   - "needs_review": notable tension that may depend on context, framing, or scope.
   - "explainable_variance": approximate wording, rounding, or perceptual differences likely consistent with each other.
   - "corroborated": independent statements agreeing on the same fact.
4. For timestampMinutes, use minutes since midnight (e.g. 21:40 -> 1300) when a specific clock time is stated. Omit timestampMinutes if no time applies.
5. Include 1-3 realistic innocent alternative explanations for every finding and one constructive neutral follow-up verification question.
6. Only use valid statement IDs from the provided input.`;
function sanitizeStatements(raw) {
  if (!Array.isArray(raw) || raw.length < 2 || raw.length > 10) {
    return null;
  }
  const cleaned = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") return null;
    const obj = item;
    const id = typeof obj.id === "string" ? obj.id.trim().slice(0, 64) : "";
    const label = typeof obj.label === "string" ? obj.label.trim().slice(0, 80) : "";
    const speaker = typeof obj.speaker === "string" ? obj.speaker.trim().slice(0, 80) : "";
    const role = typeof obj.role === "string" ? obj.role.trim().slice(0, 40) : "Witness";
    const content = typeof obj.content === "string" ? obj.content.trim().slice(0, 6e3) : "";
    if (!id || !content) return null;
    cleaned.push({ id, label: label || id, speaker: speaker || "Unnamed Source", role, content });
  }
  return cleaned;
}
function spanExists(source, excerpt) {
  if (!source || !excerpt) return false;
  return source.toLowerCase().includes(excerpt.trim().toLowerCase());
}
async function runStatementAnalysis(rawStatements) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return {
      status: 503,
      body: {
        error: "Live AI analysis is not configured yet. Set GEMINI_API_KEY in your environment variables or Settings > Secrets, or explore the pre-loaded synthetic dossiers."
      }
    };
  }
  const statements = sanitizeStatements(rawStatements);
  if (!statements) {
    return {
      status: 400,
      body: {
        error: "Provide between 2 and 10 non-empty statements (each under 6,000 characters)."
      }
    };
  }
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } }
  });
  const formattedInput = statements.map(
    (s) => `[ID: ${s.id}]
Label: ${s.label}
Speaker: ${s.speaker} (${s.role})
Text:
${s.content}`
  ).join("\n\n---\n\n");
  try {
    const interaction = await ai.interactions.create({
      model: "gemini-helium",
      input: `Analyze the following ${statements.length} statements and return structured claims and cross-statement comparison findings:

${formattedInput}`,
      system_instruction: SYSTEM_INSTRUCTION,
      generation_config: {
        thinking_level: "low"
      },
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: ANALYSIS_SCHEMA
      },
      store: false
    });
    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      return {
        status: 502,
        body: { error: "The analysis model returned an empty response." }
      };
    }
    const parsed = JSON.parse(rawText);
    const statementMap = new Map(statements.map((s) => [s.id, s]));
    const claims = (Array.isArray(parsed.claims) ? parsed.claims : []).filter((c) => typeof c.statementId === "string" && statementMap.has(c.statementId)).map((c, idx) => ({
      id: `claim-live-${Date.now()}-${idx}`,
      statementId: String(c.statementId),
      category: String(c.category || "condition"),
      subject: String(c.subject || "Unspecified detail"),
      normalizedValue: String(c.normalizedValue || ""),
      displayTime: typeof c.displayTime === "string" ? c.displayTime : void 0,
      timestampMinutes: typeof c.timestampMinutes === "number" && Number.isFinite(c.timestampMinutes) ? c.timestampMinutes : void 0,
      excerpt: String(c.excerpt || ""),
      confidence: c.confidence === "high" || c.confidence === "medium" || c.confidence === "low" ? c.confidence : "medium"
    }));
    const findings = (Array.isArray(parsed.findings) ? parsed.findings : []).filter(
      (f) => typeof f.statementAId === "string" && typeof f.statementBId === "string" && statementMap.has(f.statementAId) && statementMap.has(f.statementBId)
    ).map((f, idx) => {
      const stmtA = statementMap.get(String(f.statementAId));
      const stmtB = statementMap.get(String(f.statementBId));
      const excerptA = String(f.excerptA || "");
      const excerptB = String(f.excerptB || "");
      return {
        id: `finding-live-${Date.now()}-${idx}`,
        title: String(f.title || "Cross-statement comparison"),
        category: String(f.category || "condition"),
        verdict: f.verdict === "direct_conflict" || f.verdict === "needs_review" || f.verdict === "explainable_variance" || f.verdict === "corroborated" ? f.verdict : "needs_review",
        statementAId: stmtA.id,
        excerptA,
        statementBId: stmtB.id,
        excerptB,
        summary: String(f.summary || ""),
        alternativeExplanations: Array.isArray(f.alternativeExplanations) ? f.alternativeExplanations.map((x) => String(x)).slice(0, 4) : [],
        followUpQuestion: String(f.followUpQuestion || "Verify primary source records."),
        verifiedSpanA: spanExists(stmtA.content, excerptA),
        verifiedSpanB: spanExists(stmtB.content, excerptB),
        reviewStatus: "unreviewed"
      };
    });
    return {
      status: 200,
      body: {
        claims,
        findings,
        analyzedAt: (/* @__PURE__ */ new Date()).toISOString(),
        analysisMethod: "Live cross-statement extraction"
      }
    };
  } catch (error) {
    const errObj = error;
    const status = typeof errObj?.status === "number" ? errObj.status : 500;
    console.error("Analysis error:", errObj?.message || error);
    if (status === 400 || status === 403) {
      return {
        status,
        body: {
          error: "Unable to authenticate with the analysis service. Please verify your GEMINI_API_KEY configuration."
        }
      };
    }
    if (status === 429) {
      return {
        status: 429,
        body: {
          error: "Analysis quota temporarily reached. Please wait a moment and try again."
        }
      };
    }
    return {
      status: 502,
      body: {
        error: "The analysis request could not be completed right now. Please try again."
      }
    };
  }
}

// server.ts
dotenv.config();
var __filename = fileURLToPath(import.meta.url);
var __dirname = path.dirname(__filename);
var PORT = Number(process.env.PORT) || 3e3;
var isProduction = process.env.NODE_ENV === "production";
async function startServer() {
  const app = express();
  app.use(express.json({ limit: "256kb" }));
  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, service: "contradiction-hunter" });
  });
  app.post("/api/analyze", async (req, res) => {
    const outcome = await runStatementAnalysis(req.body?.statements);
    res.status(outcome.status).json(outcome.body);
  });
  if (isProduction) {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      const indexFile = path.join(distPath, "index.html");
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send("Build output not found.");
      }
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Contradiction Hunter listening on http://localhost:${PORT}`);
  });
}
startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
