import { GoogleGenAI } from '@google/genai';

export interface InputStatement {
  id: string;
  label: string;
  speaker: string;
  role: string;
  content: string;
}

export interface AnalysisResult {
  claims: Array<{
    id: string;
    statementId: string;
    category: string;
    subject: string;
    normalizedValue: string;
    displayTime?: string;
    timestampMinutes?: number;
    excerpt: string;
    confidence: 'high' | 'medium' | 'low';
  }>;
  findings: Array<{
    id: string;
    title: string;
    category: string;
    verdict: 'direct_conflict' | 'needs_review' | 'explainable_variance' | 'corroborated';
    statementAId: string;
    excerptA: string;
    statementBId: string;
    excerptB: string;
    summary: string;
    alternativeExplanations: string[];
    followUpQuestion: string;
    verifiedSpanA: boolean;
    verifiedSpanB: boolean;
    reviewStatus: 'unreviewed';
  }>;
  analyzedAt: string;
  analysisMethod: string;
}

export interface AnalysisOutcome {
  status: number;
  body: AnalysisResult | { error: string };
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

const SYSTEM_INSTRUCTION = `You are a neutral forensic documentation analyst. Your job is to extract structured factual claims (dates, times, locations, quantities, event sequences, presence, conditions) from multiple fictional or authorized statements and compare them across sources.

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

export function sanitizeStatements(raw: unknown): InputStatement[] | null {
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

export async function runStatementAnalysis(rawStatements: unknown): Promise<AnalysisOutcome> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return {
      status: 503,
      body: {
        error:
          'Live AI analysis is not configured yet. Set GEMINI_API_KEY in your environment variables or Settings > Secrets, or explore the pre-loaded synthetic dossiers.',
      },
    };
  }

  const statements = sanitizeStatements(rawStatements);
  if (!statements) {
    return {
      status: 400,
      body: {
        error: 'Provide between 2 and 10 non-empty statements (each under 6,000 characters).',
      },
    };
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const formattedInput = statements
    .map(
      (s) =>
        `[ID: ${s.id}]\nLabel: ${s.label}\nSpeaker: ${s.speaker} (${s.role})\nText:\n${s.content}`
    )
    .join('\n\n---\n\n');

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: `Analyze the following ${statements.length} statements and return structured claims and cross-statement comparison findings:\n\n${formattedInput}`,
      system_instruction: SYSTEM_INSTRUCTION,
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
      return {
        status: 502,
        body: { error: 'The analysis model returned an empty response.' },
      };
    }

    const parsed = JSON.parse(rawText) as {
      claims?: Array<Record<string, unknown>>;
      findings?: Array<Record<string, unknown>>;
    };

    const statementMap = new Map(statements.map((s) => [s.id, s]));

    const claims = (Array.isArray(parsed.claims) ? parsed.claims : [])
      .filter((c) => typeof c.statementId === 'string' && statementMap.has(c.statementId))
      .map((c, idx) => {
        const confidence: 'high' | 'medium' | 'low' =
          c.confidence === 'high' || c.confidence === 'medium' || c.confidence === 'low'
            ? c.confidence
            : 'medium';
        return {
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
          confidence,
        };
      });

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
        const verdict: 'direct_conflict' | 'needs_review' | 'explainable_variance' | 'corroborated' =
          f.verdict === 'direct_conflict' ||
          f.verdict === 'needs_review' ||
          f.verdict === 'explainable_variance' ||
          f.verdict === 'corroborated'
            ? f.verdict
            : 'needs_review';
        return {
          id: `finding-live-${Date.now()}-${idx}`,
          title: String(f.title || 'Cross-statement comparison'),
          category: String(f.category || 'condition'),
          verdict,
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
          reviewStatus: 'unreviewed' as const,
        };
      });

    return {
      status: 200,
      body: {
        claims,
        findings,
        analyzedAt: new Date().toISOString(),
        analysisMethod: 'Live cross-statement extraction',
      },
    };
  } catch (error: unknown) {
    const errObj = error as { status?: number; message?: string };
    const status = typeof errObj?.status === 'number' ? errObj.status : 500;
    console.error('Analysis error:', errObj?.message || error);

    if (status === 400 || status === 403) {
      return {
        status,
        body: {
          error:
            'Unable to authenticate with the analysis service. Please verify your GEMINI_API_KEY configuration.',
        },
      };
    }
    if (status === 429) {
      return {
        status: 429,
        body: {
          error:
            'Analysis quota temporarily reached. Please wait a moment and try again.',
        },
      };
    }
    return {
      status: 502,
      body: {
        error: 'The analysis request could not be completed right now. Please try again.',
      },
    };
  }
}
