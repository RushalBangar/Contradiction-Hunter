import express, { type Request, type Response } from 'express';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

interface InputStatement {
  id: string;
  label: string;
  speaker: string;
  role: string;
  content: string;
}

const ANALYSIS_SCHEMA = {
  type: 'object',
  properties: {
    claims: {
      type: 'array',
      description: 'Key factual claims extracted from the statements.',
      items: {
        type: 'object',
        properties: {
          statementId: { type: 'string' },
          category: {
            type: 'string',
            enum: ['time', 'location', 'quantity', 'sequence', 'presence', 'condition'],
          },
          subject: { type: 'string' },
          normalizedValue: { type: 'string' },
          displayTime: { type: 'string' },
          timestampMinutes: { type: 'number' },
          excerpt: {
            type: 'string',
            description: 'Exact verbatim quote copied character-for-character from that statement content.',
          },
          confidence: { type: 'string', enum: ['high', 'medium', 'low'] },
        },
        required: ['statementId', 'category', 'subject', 'normalizedValue', 'excerpt', 'confidence'],
      },
    },
    findings: {
      type: 'array',
      description: 'Cross-statement comparisons highlighting conflicts, explainable variances, and corroborations.',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          category: {
            type: 'string',
            enum: ['time', 'location', 'quantity', 'sequence', 'presence', 'condition'],
          },
          verdict: {
            type: 'string',
            enum: ['direct_conflict', 'needs_review', 'explainable_variance', 'corroborated'],
          },
          statementAId: { type: 'string' },
          excerptA: {
            type: 'string',
            description: 'Exact verbatim quote copied character-for-character from statementA.',
          },
          statementBId: { type: 'string' },
          excerptB: {
            type: 'string',
            description: 'Exact verbatim quote copied character-for-character from statementB.',
          },
          summary: {
            type: 'string',
            description: 'Neutral, objective explanation of the comparison without accusing anyone of lying or wrongdoing.',
          },
          alternativeExplanations: {
            type: 'array',
            items: { type: 'string' },
          },
          followUpQuestion: { type: 'string' },
        },
        required: [
          'title',
          'category',
          'verdict',
          'statementAId',
          'excerptA',
          'statementBId',
          'excerptB',
          'summary',
          'alternativeExplanations',
          'followUpQuestion',
        ],
      },
    },
  },
  required: ['claims', 'findings'],
};

function sanitizeStatements(raw: unknown): InputStatement[] | null {
  if (!Array.isArray(raw) || raw.length < 2 || raw.length > 10) {
    return null;
  }
  const cleaned: InputStatement[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') return null;
    const obj = item as Record<string, unknown>;
    const id = typeof obj.id === 'string' ? obj.id.trim().slice(0, 64) : '';
    const label = typeof obj.label === 'string' ? obj.label.trim().slice(0, 80) : '';
    const speaker = typeof obj.speaker === 'string' ? obj.speaker.trim().slice(0, 80) : '';
    const role = typeof obj.role === 'string' ? obj.role.trim().slice(0, 40) : 'Witness';
    const content = typeof obj.content === 'string' ? obj.content.trim().slice(0, 6000) : '';
    if (!id || !content) return null;
    cleaned.push({ id, label: label || id, speaker: speaker || 'Unnamed Source', role, content });
  }
  return cleaned;
}

function spanExists(source: string, excerpt: string): boolean {
  if (!source || !excerpt) return false;
  return source.toLowerCase().includes(excerpt.trim().toLowerCase());
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'contradiction-hunter' });
  });

  app.post('/api/analyze', async (req: Request, res: Response) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error:
          'Live AI analysis is not configured yet. Please check your GEMINI_API_KEY in Settings > Secrets, or explore the pre-loaded synthetic cases.',
      });
      return;
    }

    const statements = sanitizeStatements(req.body?.statements);
    if (!statements) {
      res.status(400).json({
        error: 'Provide between 2 and 10 non-empty statements (each under 6,000 characters).',
      });
      return;
    }

    const formattedInput = statements
      .map(
        (s) =>
          `[ID: ${s.id}]\nLabel: ${s.label}\nSpeaker: ${s.speaker} (${s.role})\nText:\n${s.content}`
      )
      .join('\n\n---\n\n');

    const systemInstruction = `You are a neutral forensic documentation analyst. Your job is to extract structured factual claims (dates, times, locations, quantities, event sequences, presence, conditions) from multiple fictional or authorized statements and compare them across sources.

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

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: `Analyze the following ${statements.length} statements and return structured claims and cross-statement comparison findings:\n\n${formattedInput}`,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: ANALYSIS_SCHEMA,
        },
        store: false,
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'The analysis model returned an empty response.' });
        return;
      }

      const parsed = JSON.parse(rawText) as {
        claims?: Array<Record<string, unknown>>;
        findings?: Array<Record<string, unknown>>;
      };

      const statementMap = new Map(statements.map((s) => [s.id, s]));

      const claims = (Array.isArray(parsed.claims) ? parsed.claims : [])
        .filter((c) => typeof c.statementId === 'string' && statementMap.has(c.statementId))
        .map((c, idx) => ({
          id: `claim-live-${Date.now()}-${idx}`,
          statementId: String(c.statementId),
          category: String(c.category || 'condition'),
          subject: String(c.subject || 'Unspecified detail'),
          normalizedValue: String(c.normalizedValue || ''),
          displayTime: typeof c.displayTime === 'string' ? c.displayTime : undefined,
          timestampMinutes:
            typeof c.timestampMinutes === 'number' && Number.isFinite(c.timestampMinutes)
              ? c.timestampMinutes
              : undefined,
          excerpt: String(c.excerpt || ''),
          confidence:
            c.confidence === 'high' || c.confidence === 'medium' || c.confidence === 'low'
              ? c.confidence
              : 'medium',
        }));

      const findings = (Array.isArray(parsed.findings) ? parsed.findings : [])
        .filter(
          (f) =>
            typeof f.statementAId === 'string' &&
            typeof f.statementBId === 'string' &&
            statementMap.has(f.statementAId) &&
            statementMap.has(f.statementBId)
        )
        .map((f, idx) => {
          const stmtA = statementMap.get(String(f.statementAId))!;
          const stmtB = statementMap.get(String(f.statementBId))!;
          const excerptA = String(f.excerptA || '');
          const excerptB = String(f.excerptB || '');
          return {
            id: `finding-live-${Date.now()}-${idx}`,
            title: String(f.title || 'Cross-statement comparison'),
            category: String(f.category || 'condition'),
            verdict:
              f.verdict === 'direct_conflict' ||
              f.verdict === 'needs_review' ||
              f.verdict === 'explainable_variance' ||
              f.verdict === 'corroborated'
                ? f.verdict
                : 'needs_review',
            statementAId: stmtA.id,
            excerptA,
            statementBId: stmtB.id,
            excerptB,
            summary: String(f.summary || ''),
            alternativeExplanations: Array.isArray(f.alternativeExplanations)
              ? f.alternativeExplanations.map((x) => String(x)).slice(0, 4)
              : [],
            followUpQuestion: String(f.followUpQuestion || 'Verify primary source records.'),
            verifiedSpanA: spanExists(stmtA.content, excerptA),
            verifiedSpanB: spanExists(stmtB.content, excerptB),
            reviewStatus: 'unreviewed',
          };
        });

      res.json({
        claims,
        findings,
        analyzedAt: new Date().toISOString(),
        analysisMethod: 'Live cross-statement extraction',
      });
    } catch (error: unknown) {
      const errObj = error as { status?: number; message?: string };
      const status = typeof errObj?.status === 'number' ? errObj.status : 500;
      console.error('Analysis error:', errObj?.message || error);

      if (status === 400 || status === 403) {
        res.status(status).json({
          error:
            'Unable to authenticate with the analysis service. Please verify your API key in Settings > Secrets.',
        });
        return;
      }
      if (status === 429) {
        res.status(429).json({
          error:
            'Analysis quota temporarily reached. Please wait a moment and try again, or review the Settings > Secrets panel.',
        });
        return;
      }
      res.status(502).json({
        error: 'The analysis request could not be completed right now. Please try again.',
      });
    }
  });

  if (isProduction) {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Contradiction Hunter listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
