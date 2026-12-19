# Contradiction Hunter — Cross-Statement Fact Checker

**DECODEP HACKDAY 2.0 Submission** · **Problem Statement ID:** `FOR07` (ForensicTech)

Contradiction Hunter helps investigators, auditors, claim reviewers, and journalists compare multiple statements, transcripts, and system logs side by side to uncover factual discrepancies without jumping to accusations.

> **Responsible Use Notice:** All pre-loaded dossiers use fictional synthetic data. Automated flags identify potential textual inconsistencies requiring human verification and are **never proof of deception or wrongdoing**.

## Key Capabilities

- **Side-by-Side Excerpt Comparator (`Compare`):** Highlights conflicting quotes verbatim inside their full source context, labels discrepancy type (`Time`, `Location`, `Quantity`, `Sequence`, `Presence`, `Condition`), lists innocent alternative explanations, and provides a neutral follow-up question.
- **Human-in-the-Loop Review:** Reviewers can mark each item as `Confirm discrepancy`, `Mark explainable`, or `Dismiss flag`, add analyst notes (saved locally in the browser), and export a clean case review brief.
- **Cross-Source Event Timeline (`Timeline`):** Aligns extracted clock timestamps across independent sources on a unified swimlane axis so timing collisions jump off the page.
- **Structured Claims Matrix (`Claims`):** Filterable tabular ledger of normalized extracted facts with inline verbatim quote-grounding verification.
- **Custom Dossiers & Live Analysis (`Statements`):** Edit existing text, upload `.txt`/`.md`/`.log`/`.csv` files, or create a brand-new synthetic dossier and click **Analyze** to run server-side structured extraction via `@google/genai` (`gemini-helium`).
- **Evaluation & Grounding Benchmark (`Benchmark`):** Measures precision, recall, F1, neutral-phrasing checks, and exact substring quote grounding against labeled synthetic baseline cases (including false-positive traps such as rounding phrases and verbal speed estimates).

## Baseline Evaluation (3 Synthetic Dossiers)

| Metric | Result |
| --- | --- |
| True Positives / False Positives / False Negatives / True Negatives | 8 / 0 / 0 / 5 |
| Precision | 100% |
| Recall | 100% |
| F1 Score | 100% |
| Verbatim Quote Grounding | 26 / 26 spans (100%) |
| Non-Accusatory Phrasing Audit | Passed |

## Architecture

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons
- **Backend:** Express (`server.ts`) serving the app and `POST /api/analyze`
- **AI Extraction:** Server-side `@google/genai` Interactions API (`gemini-helium`, `store: false`, strict JSON schema) with verbatim substring verification and input size validation
- **Local State:** Browser `localStorage` for reviewer dispositions, analyst notes, and custom dossiers

## Running Locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and add your Gemini API key:
   ```env
   GEMINI_API_KEY="YOUR_KEY"
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```
4. Build and start for production:
   ```bash
   npm run build
   npm start
   ```

The application serves on `http://localhost:3000`.
