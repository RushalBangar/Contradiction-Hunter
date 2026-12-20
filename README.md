# Contradiction Hunter

A cross-statement fact-checking workspace for analysts, auditors, claim reviewers, legal-aid teams, and journalists. Contradiction Hunter ingests multiple statements, transcripts, and automated logs, extracts structured factual claims, highlights potential discrepancies side by side inside their original prose, aligns events on a shared timeline, and records human review decisions.

> **Responsible Use Notice:** Automated comparisons highlight potential textual inconsistencies requiring human verification and are never proof of deception, intent, or wrongdoing. All pre-loaded sample dossiers use fictional synthetic data.

---

## Table of Contents

- [Core Features](#core-features)
- [How It Works](#how-it-works)
- [Built-In Synthetic Dossiers](#built-in-synthetic-dossiers)
- [Evaluation & Grounding Metrics](#evaluation--grounding-metrics)
- [Architecture & Project Structure](#architecture--project-structure)
- [API Reference](#api-reference)
- [Environment Variables](#environment-variables)
- [Local Development](#local-development)
- [Deploying to Netlify](#deploying-to-netlify)
- [Deploying as a Node.js Server](#deploying-as-a-nodejs-server)
- [Safeguards & Data Handling](#safeguards--data-handling)
- [Troubleshooting](#troubleshooting)

---

## Core Features

| View | Purpose | Key Interactions |
| --- | --- | --- |
| **Compare** | Side-by-side discrepancy review | Filter by verdict (`Direct conflict`, `Needs review`, `Explainable variance`, `Corroborated`) or category; inspect verbatim highlighted excerpts in full surrounding text; review innocent alternative explanations and suggested follow-up questions; save reviewer dispositions (`Confirm discrepancy`, `Mark explainable`, `Dismiss flag`) and analyst notes. |
| **Timeline** | Temporal sequence alignment | Swimlane plot aligning extracted clock timestamps across independent sources within the incident focus window, plus a full chronological ledger. Clicking any marker or row jumps directly to its comparison item. |
| **Claims** | Structured fact extraction table | Searchable, filterable ledger of normalized claims (`Time`, `Location`, `Quantity`, `Sequence`, `Presence`, `Condition`) with inline exact-substring grounding checks. |
| **Statements** | Source management & live analysis | Edit existing statements inline, add new statements with speaker and role metadata, upload `.txt`/`.md`/`.log`/`.csv` files, create new custom dossiers, and run live cross-statement extraction. |
| **Benchmark** | Quality & grounding audit | Calculates Precision, Recall, F1, non-accusatory phrasing compliance, and live verbatim quote-grounding rate across labeled baseline dossiers and the active dossier. |
| **Export Brief** | Shareable summary report | Generates a structured Markdown review brief (automatically excluding dismissed flags and retaining analyst notes and responsible-use disclaimers) with one-click copy and print support. |

---

## How It Works

1. **Source Ingestion:** Analysts pick a pre-loaded dossier, paste fictional statements, or upload plain-text files (2–10 statements per run, up to 6,000 characters each).
2. **Structured Extraction:** The backend calls the `@google/genai` Interactions API (`gemini-helium`, `store: false`) with a strict JSON schema and neutral forensic system instructions to extract typed claims and pairwise comparison findings.
3. **Deterministic Grounding Check:** Both server-side and client-side utilities (`locateExcerpt`) verify whether each returned `excerpt`, `excerptA`, and `excerptB` matches a real substring inside its source statement. Any unmatched span is flagged visibly rather than silently trusted.
4. **Neutral Triage:** Findings are separated into four categories so rounding or perceptual variance does not drown out true factual conflicts:
   - `direct_conflict` — Mutually exclusive factual claims about the same event, place, or state.
   - `needs_review` — Notable tension requiring scope, timing, or primary-record verification.
   - `explainable_variance` — Approximate phrasing, rounding, or eyewitness perception spreads.
   - `corroborated` — Independent sources agreeing on the same fact.
5. **Human-in-the-Loop Disposition:** Analysts confirm, mark explainable, or dismiss each item and add notes persisted in browser `localStorage`, then export a clean review brief.

---

## Built-In Synthetic Dossiers

The application ships with three pre-loaded fictional dossiers so every workflow works immediately with zero setup:

1. **Harborview Warehouse Fire (`SYN-2026-014`):** 4 sources (employee transcript, driver statement, reconciliation report, access-control/alarm log). Covers power-failure timestamp drift (`21:40` vs `21:56`), conflicting docking bays, solvent drum counts (`12` vs `18`), smoke/alarm ordering, post-call keycard activity, and a corroborated emergency dispatch call.
2. **Meridian Lab Data Export (`SYN-2026-021`):** 4 sources (employee interview, colleague statement, endpoint security audit, front desk logbook). Covers stated non-return vs badge re-entry, locked laptop vs USB mount telemetry, a rounding false-positive guard (*"about a dozen"* vs `11` files), and a corroborated exit time.
3. **Oakridge Crosswalk Incident (`SYN-2026-033`):** 3 sources (driver transcript, witness statement, municipal signal controller log). Covers signal color (`green` vs 1 second into `amber`), travel lane discrepancy, and verbal speed estimate variance (`30` vs `36` vs `45–50 km/h`).

---

## Evaluation & Grounding Metrics

Run the deterministic verification script directly against the labeled baseline dossiers:

```bash
npx tsx -e "import { SAMPLE_CASES } from './src/data/sampleCases'; import { evaluateCases } from './src/utils/grounding'; console.log(evaluateCases(SAMPLE_CASES));"
```

| Metric | Baseline Result |
| --- | --- |
| True Positives | `8` |
| False Positives | `0` |
| False Negatives | `0` |
| True Negatives | `5` |
| Precision | `100%` |
| Recall | `100%` |
| F1 Score | `100%` |
| Verbatim Quote Grounding | `26 / 26` spans (`100%`) |
| Non-Accusatory Phrasing Audit | Passed |

---

## Architecture & Project Structure

The codebase shares a single analysis engine (`server/analyzeCore.ts`) across both the Node/Express server (local development and full-stack hosting) and Netlify Serverless Functions (static + serverless hosting).

```text
.
├── index.html                        # HTML entry point & Google Fonts (Fraunces, Plus Jakarta Sans, IBM Plex Mono)
├── netlify.toml                      # Netlify build, functions, API redirects & SPA fallback
├── package.json                      # Dependencies & scripts
├── server.ts                         # Express + Vite middleware server (local dev / Node production)
├── server/
│   └── analyzeCore.ts                # Shared validation, @google/genai extraction & span verification
├── netlify/
│   └── functions/
│       ├── analyze.ts                # Netlify Function handling POST /api/analyze
│       └── health.ts                 # Netlify Function handling GET /api/health
├── src/
│   ├── App.tsx                       # App shell, dossier sidebar, navigation & localStorage state
│   ├── index.css                     # Tailwind CSS v4 theme, typography & highlight styles
│   ├── types.ts                      # Core TypeScript domain models
│   ├── data/
│   │   └── sampleCases.ts            # Three synthetic baseline dossiers + ground-truth labels
│   ├── utils/
│   │   └── grounding.ts              # Substring quote matching, benchmark evaluator & Markdown exporter
│   └── components/
│       ├── BenchmarkView.tsx         # Precision/Recall/F1 & live quote grounding audit
│       ├── ClaimsTableView.tsx       # Searchable extracted claims matrix
│       ├── CompareView.tsx           # Master-detail side-by-side comparison & reviewer controls
│       ├── ExportBriefModal.tsx      # Copyable Markdown & printable review brief dialog
│       ├── HighlightedPassage.tsx    # Safe JSX text slicer for inline verbatim quote highlights
│       ├── StatementsView.tsx        # Inline editor, .txt upload & custom statement builder
│       └── TimelineView.tsx          # Swimlane timestamp alignment & chronological ledger
└── vite.config.ts                    # Vite React + Tailwind configuration
```

---

## API Reference

### `GET /api/health`

Returns service liveness metadata.

```json
{
  "ok": true,
  "service": "contradiction-hunter"
}
```

### `POST /api/analyze`

Extracts structured factual claims and pairwise cross-statement comparisons from 2–10 statements.

**Request Body** (`application/json`, max `256 KB`):

```json
{
  "statements": [
    {
      "id": "s1",
      "label": "Statement A",
      "speaker": "A. Rao",
      "role": "Witness",
      "content": "I locked the main gate at 20:15 and left immediately."
    },
    {
      "id": "s2",
      "label": "Log B",
      "speaker": "Gate Controller",
      "role": "System Log",
      "content": "GATE-MAIN locked event recorded at 20:41:09."
    }
  ]
}
```

**Success Response (`200 OK`)**:

```json
{
  "claims": [
    {
      "id": "claim-live-...",
      "statementId": "s1",
      "category": "time",
      "subject": "Main gate lock time",
      "normalizedValue": "20:15",
      "displayTime": "20:15",
      "timestampMinutes": 1215,
      "excerpt": "I locked the main gate at 20:15 and left immediately.",
      "confidence": "high"
    }
  ],
  "findings": [
    {
      "id": "finding-live-...",
      "title": "Main gate lock time differs by 26 minutes",
      "category": "time",
      "verdict": "direct_conflict",
      "statementAId": "s1",
      "excerptA": "I locked the main gate at 20:15 and left immediately.",
      "statementBId": "s2",
      "excerptB": "GATE-MAIN locked event recorded at 20:41:09.",
      "summary": "Statement A reports locking the gate at 20:15, whereas the controller log records the lock event at 20:41:09.",
      "alternativeExplanations": ["Controller clock drift or manual estimate variance."],
      "followUpQuestion": "Verify NTP sync status on the gate controller.",
      "verifiedSpanA": true,
      "verifiedSpanB": true,
      "reviewStatus": "unreviewed"
    }
  ],
  "analyzedAt": "2026-12-19T12:00:00.000Z",
  "analysisMethod": "Live cross-statement extraction"
}
```

**Error Codes:** `400` invalid input payload · `405` method not allowed · `413` body exceeds 256 KB · `429` upstream quota reached · `502` upstream or empty model response · `503` missing `GEMINI_API_KEY`.

---

## Environment Variables

Copy `.env.example` to `.env` for local runs. Never commit real secrets.

| Variable | Required | Description |
| --- | --- | --- |
| `GEMINI_API_KEY` | For live `POST /api/analyze` | Server-side API key used by `@google/genai`. Never prefixed with `VITE_` and never sent to the browser. Pre-loaded synthetic dossiers work without it. |
| `PORT` | Optional (Node server) | Listening port for `server.ts` (defaults to `3000`). |

---

## Local Development

**Prerequisites:** Node.js 20+ and npm.

```bash
npm install
cp .env.example .env
# Add your GEMINI_API_KEY to .env
npm run dev
```

Open `http://localhost:3000`.

### Scripts

| Command | Action |
| --- | --- |
| `npm run dev` | Starts `server.ts` (Express + Vite dev middleware on port 3000). |
| `npm run build` | Builds frontend (`dist/`) and bundles Node backend (`server.js`). |
| `npm start` | Runs the production Node server (`node server.js`). |
| `npm run lint` | Runs TypeScript type checking (`tsc --noEmit`). |
| `npm run clean` | Removes `dist/` and `server.js`. |

---

## Deploying to Netlify

This repository includes `netlify.toml` and serverless handlers in `netlify/functions/` so the entire app (static SPA + `/api/analyze` + `/api/health`) runs natively on Netlify.

### Option A — Deploy via GitHub (Recommended)

1. Push this repository to GitHub.
2. In Netlify, select **Add new site → Import an existing project** and pick your repository.
3. Netlify reads `netlify.toml` automatically:
   - **Build command:** `npx vite build`
   - **Publish directory:** `dist`
   - **Functions directory:** `netlify/functions`
   - **API rewrites:** `/api/analyze` → `/.netlify/functions/analyze`, `/api/health` → `/.netlify/functions/health`
   - **SPA fallback:** `/*` → `/index.html`
4. Open **Site configuration → Environment variables** and add:
   - Key: `GEMINI_API_KEY`
   - Value: your Gemini API key (keep scope available to **Functions**).
5. Trigger a deploy (or redeploy after adding the variable).

### Option B — Deploy via Netlify CLI

```bash
npm install -g netlify-cli
netlify login
netlify init
netlify env:set GEMINI_API_KEY "YOUR_KEY"
netlify deploy --build --prod
```

After deploying, verify `https://<your-site>.netlify.app/api/health` returns `{"ok":true,"service":"contradiction-hunter","runtime":"netlify"}`.

---

## Deploying as a Node.js Server

For container hosts (Cloud Run, Railway, Render, Fly.io, or a VPS):

```bash
npm install
npm run build
NODE_ENV=production GEMINI_API_KEY="YOUR_KEY" npm start
```

---

## Safeguards & Data Handling

- **Server-Side Key Isolation:** `GEMINI_API_KEY` is read strictly inside `server/analyzeCore.ts` and never bundled into client assets or requested in the UI.
- **Stateless Requests:** Model calls pass `store: false` so user-submitted statements are not retained server-side by the API.
- **Input Bounds:** Both Express and Netlify handlers validate statement count (`2–10`), non-empty text, per-statement length (`<= 6,000` characters), and total body size (`<= 256 KB`).
- **Safe Highlighting:** Source prose and highlighted quotes are rendered via React text slicing (`src/components/HighlightedPassage.tsx`) with zero raw HTML injection.
- **Non-Accusatory Framing:** System prompts prohibit guilt or deception claims, surface innocent alternative explanations alongside every discrepancy, and are audited in the Benchmark view.
- **Client Persistence:** Custom dossiers, analyst notes, and review dispositions persist solely in the user's browser `localStorage` and can be reset at any time via **Restore sample dossiers**.

---

## Troubleshooting

- **`Live AI analysis is not configured yet` (503):** Add `GEMINI_API_KEY` to `.env` (local) or Netlify **Environment variables** (production) and restart/redeploy. Pre-loaded dossiers remain fully interactive without a key.
- **Netlify `/api/analyze` returns `404` or HTML:** Confirm `netlify.toml` is committed at the repository root and that Netlify's Functions directory is set to `netlify/functions`.
- **Blank uploaded `.txt` file or missing quotes:** Ensure uploaded files are UTF-8 plain text under 6,000 characters and click **Analyze statements** after editing.
- **Resetting modified sample dossiers:** Use **Restore sample dossiers** at the bottom of the left sidebar to clear local edits and review notes.
