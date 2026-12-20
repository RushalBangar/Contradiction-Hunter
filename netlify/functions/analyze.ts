import { runStatementAnalysis } from '../../server/analyzeCore';

const MAX_BODY_BYTES = 256 * 1024;

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed.' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json', Allow: 'POST' },
    });
  }

  let rawText = '';
  try {
    rawText = await req.text();
  } catch {
    return new Response(JSON.stringify({ error: 'Failed to read request body.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  if (rawText.length > MAX_BODY_BYTES) {
    return new Response(JSON.stringify({ error: 'Request payload is too large.' }), {
      status: 413,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  let parsedBody: { statements?: unknown };
  try {
    parsedBody = JSON.parse(rawText) as { statements?: unknown };
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON request body.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const outcome = await runStatementAnalysis(parsedBody?.statements);
  return new Response(JSON.stringify(outcome.body), {
    status: outcome.status,
    headers: { 'Content-Type': 'application/json' },
  });
}
