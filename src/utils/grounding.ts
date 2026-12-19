import type {
  CaseFile,
  ClaimCategory,
  FindingComparison,
  FindingVerdict,
} from '../types';

export interface SpanMatch {
  matched: boolean;
  start: number;
  end: number;
  mode: 'exact' | 'case_insensitive' | 'missing';
}

export function locateExcerpt(source: string, excerpt: string): SpanMatch {
  const needle = excerpt.trim();
  if (!needle) {
    return { matched: false, start: -1, end: -1, mode: 'missing' };
  }

  const exactIndex = source.indexOf(needle);
  if (exactIndex !== -1) {
    return {
      matched: true,
      start: exactIndex,
      end: exactIndex + needle.length,
      mode: 'exact',
    };
  }

  const lowerSource = source.toLowerCase();
  const lowerNeedle = needle.toLowerCase();
  const ciIndex = lowerSource.indexOf(lowerNeedle);
  if (ciIndex !== -1) {
    return {
      matched: true,
      start: ciIndex,
      end: ciIndex + needle.length,
      mode: 'case_insensitive',
    };
  }

  return { matched: false, start: -1, end: -1, mode: 'missing' };
}

export function getVerdictLabel(verdict: FindingVerdict): string {
  switch (verdict) {
    case 'direct_conflict':
      return 'Direct conflict';
    case 'needs_review':
      return 'Needs review';
    case 'explainable_variance':
      return 'Explainable variance';
    case 'corroborated':
      return 'Corroborated';
  }
}

export function getCategoryLabel(category: ClaimCategory): string {
  switch (category) {
    case 'time':
      return 'Time';
    case 'location':
      return 'Location';
    case 'quantity':
      return 'Quantity';
    case 'sequence':
      return 'Sequence';
    case 'presence':
      return 'Presence';
    case 'condition':
      return 'Condition';
  }
}

export interface BenchmarkMetrics {
  truePositives: number;
  falsePositives: number;
  falseNegatives: number;
  trueNegatives: number;
  precision: number;
  recall: number;
  f1: number;
  groundedQuotes: number;
  totalQuotes: number;
  groundingRate: number;
  nonAccusatoryPass: boolean;
}

const ACCUSATORY_TERMS = [
  'is lying',
  'lied about',
  'proves guilt',
  'guilty of',
  'committed the crime',
  'definitely forged',
  'undoubtedly guilty',
];

export function evaluateCases(cases: CaseFile[]): BenchmarkMetrics {
  let tp = 0;
  let fp = 0;
  let fn = 0;
  let tn = 0;
  let groundedQuotes = 0;
  let totalQuotes = 0;
  let nonAccusatoryPass = true;

  for (const c of cases) {
    const stmtMap = new Map(c.statements.map((s) => [s.id, s.content]));

    for (const f of c.findings) {
      totalQuotes += 2;
      if (locateExcerpt(stmtMap.get(f.statementAId) ?? '', f.excerptA).matched) {
        groundedQuotes += 1;
      }
      if (locateExcerpt(stmtMap.get(f.statementBId) ?? '', f.excerptB).matched) {
        groundedQuotes += 1;
      }
      const combinedText = `${f.title} ${f.summary}`.toLowerCase();
      if (ACCUSATORY_TERMS.some((term) => combinedText.includes(term))) {
        nonAccusatoryPass = false;
      }
    }

    if (!c.groundTruth || c.groundTruth.length === 0) continue;

    const isPositiveVerdict = (v: FindingVerdict) =>
      v === 'direct_conflict' || v === 'needs_review';

    const matchedFindings = new Set<string>();

    for (const gt of c.groundTruth) {
      const pairKey = [gt.statementAId, gt.statementBId].sort().join('|');
      const found = c.findings.find((f) => {
        const fKey = [f.statementAId, f.statementBId].sort().join('|');
        return fKey === pairKey && f.category === gt.category && !matchedFindings.has(f.id);
      });

      const expectedPos = isPositiveVerdict(gt.expectedVerdict);
      if (found) {
        matchedFindings.add(found.id);
        const actualPos = isPositiveVerdict(found.verdict);
        if (expectedPos && actualPos) tp += 1;
        else if (!expectedPos && actualPos) fp += 1;
        else if (expectedPos && !actualPos) fn += 1;
        else tn += 1;
      } else {
        if (expectedPos) fn += 1;
        else tn += 1;
      }
    }

    for (const f of c.findings) {
      if (!matchedFindings.has(f.id) && isPositiveVerdict(f.verdict)) {
        fp += 1;
      }
    }
  }

  const precision = tp + fp === 0 ? 1 : tp / (tp + fp);
  const recall = tp + fn === 0 ? 1 : tp / (tp + fn);
  const f1 = precision + recall === 0 ? 0 : (2 * precision * recall) / (precision + recall);
  const groundingRate = totalQuotes === 0 ? 1 : groundedQuotes / totalQuotes;

  return {
    truePositives: tp,
    falsePositives: fp,
    falseNegatives: fn,
    trueNegatives: tn,
    precision,
    recall,
    f1,
    groundedQuotes,
    totalQuotes,
    groundingRate,
    nonAccusatoryPass,
  };
}

export function buildCaseBriefMarkdown(
  caseFile: CaseFile,
  reviewOverrides: Record<string, { status?: string; note?: string }>
): string {
  const stmtMap = new Map(caseFile.statements.map((s) => [s.id, s]));
  const activeFindings = caseFile.findings.filter((f) => {
    const status = reviewOverrides[f.id]?.status ?? f.reviewStatus ?? 'unreviewed';
    return status !== 'dismissed';
  });

  const lines: string[] = [
    `# Contradiction Hunter — Case Review Brief`,
    ``,
    `- **Case ID:** ${caseFile.code}`,
    `- **Title:** ${caseFile.title}`,
    `- **Incident Date:** ${caseFile.incidentDate}`,
    `- **Location:** ${caseFile.location}`,
    `- **Statements Reviewed:** ${caseFile.statements.length}`,
    `- **Active Items:** ${activeFindings.length}`,
    ``,
    `> **Notice:** Automated flags highlight potential textual inconsistencies requiring human verification. They are never proof of deception or wrongdoing. All sample dossiers use synthetic data.`,
    ``,
    `## Flagged Comparisons & Notes`,
    ``,
  ];

  activeFindings.forEach((f: FindingComparison, index: number) => {
    const sA = stmtMap.get(f.statementAId);
    const sB = stmtMap.get(f.statementBId);
    const override = reviewOverrides[f.id];
    const status = override?.status ?? f.reviewStatus ?? 'unreviewed';
    const note = override?.note ?? f.analystNote ?? '';

    lines.push(`### ${index + 1}. ${f.title}`);
    lines.push(
      `Category: ${getCategoryLabel(f.category)} · Assessment: ${getVerdictLabel(f.verdict)} · Reviewer status: ${status}`
    );
    lines.push(``);
    lines.push(`${f.summary}`);
    lines.push(``);
    lines.push(`- **${sA?.speaker ?? f.statementAId} (${sA?.label ?? ''}):** "${f.excerptA}"`);
    lines.push(`- **${sB?.speaker ?? f.statementBId} (${sB?.label ?? ''}):** "${f.excerptB}"`);
    if (f.alternativeExplanations.length > 0) {
      lines.push(``);
      lines.push(`Possible innocent explanations:`);
      f.alternativeExplanations.forEach((alt) => lines.push(`- ${alt}`));
    }
    lines.push(``);
    lines.push(`Suggested follow-up: ${f.followUpQuestion}`);
    if (note.trim()) {
      lines.push(``);
      lines.push(`**Analyst note:** ${note.trim()}`);
    }
    lines.push(``);
  });

  return lines.join('\n');
}
