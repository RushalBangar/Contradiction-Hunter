import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  HelpCircle,
  Info,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import type {
  CaseFile,
  ClaimCategory,
  FindingComparison,
  FindingVerdict,
  ReviewStatus,
} from '../types';
import {
  getCategoryLabel,
  getVerdictLabel,
  locateExcerpt,
} from '../utils/grounding';
import { HighlightedPassage } from './HighlightedPassage';

interface ReviewOverride {
  status?: ReviewStatus;
  note?: string;
}

interface CompareViewProps {
  caseFile: CaseFile;
  selectedFindingId: string | null;
  onSelectFinding: (id: string) => void;
  reviewOverrides: Record<string, ReviewOverride>;
  onUpdateReview: (findingId: string, update: ReviewOverride) => void;
}

function getVerdictTextClass(verdict: FindingVerdict): string {
  switch (verdict) {
    case 'direct_conflict':
      return 'text-[#B91C1C]';
    case 'needs_review':
      return 'text-[#B45309]';
    case 'explainable_variance':
      return 'text-[#475569]';
    case 'corroborated':
      return 'text-[#15803D]';
  }
}

function VerdictIcon({ verdict }: { verdict: FindingVerdict }) {
  const cls = 'w-4 h-4 shrink-0';
  switch (verdict) {
    case 'direct_conflict':
      return <AlertCircle className={`${cls} text-[#B91C1C]`} aria-hidden="true" />;
    case 'needs_review':
      return <HelpCircle className={`${cls} text-[#B45309]`} aria-hidden="true" />;
    case 'explainable_variance':
      return <Info className={`${cls} text-[#475569]`} aria-hidden="true" />;
    case 'corroborated':
      return <CheckCircle2 className={`${cls} text-[#15803D]`} aria-hidden="true" />;
  }
}

const VERDICT_FILTERS: Array<{ value: 'all' | FindingVerdict; label: string }> = [
  { value: 'all', label: 'All items' },
  { value: 'direct_conflict', label: 'Direct conflicts' },
  { value: 'needs_review', label: 'Needs review' },
  { value: 'explainable_variance', label: 'Explainable' },
  { value: 'corroborated', label: 'Corroborated' },
];

export function CompareView({
  caseFile,
  selectedFindingId,
  onSelectFinding,
  reviewOverrides,
  onUpdateReview,
}: CompareViewProps) {
  const [verdictFilter, setVerdictFilter] = useState<'all' | FindingVerdict>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ClaimCategory>('all');

  const stmtMap = new Map(caseFile.statements.map((s) => [s.id, s]));

  const filteredFindings = caseFile.findings.filter((f) => {
    if (verdictFilter !== 'all' && f.verdict !== verdictFilter) return false;
    if (categoryFilter !== 'all' && f.category !== categoryFilter) return false;
    return true;
  });

  const activeFinding: FindingComparison | undefined =
    filteredFindings.find((f) => f.id === selectedFindingId) ?? filteredFindings[0];

  const categories = Array.from(new Set(caseFile.findings.map((f) => f.category)));

  if (caseFile.findings.length === 0) {
    return (
      <div className="rounded-lg border border-[#E2E6EC] bg-white p-10 text-center">
        <p className="font-display text-xl text-[#111827]">No comparisons generated yet</p>
        <p className="mt-2 text-sm text-[#475569] max-w-md mx-auto">
          Add at least two statements in the Statements view and run analysis to compare factual claims side by side.
        </p>
      </div>
    );
  }

  const activeOverride = activeFinding ? reviewOverrides[activeFinding.id] : undefined;
  const activeStatus: ReviewStatus =
    activeOverride?.status ?? activeFinding?.reviewStatus ?? 'unreviewed';
  const activeNote = activeOverride?.note ?? activeFinding?.analystNote ?? '';

  const stmtA = activeFinding ? stmtMap.get(activeFinding.statementAId) : undefined;
  const stmtB = activeFinding ? stmtMap.get(activeFinding.statementBId) : undefined;

  const spanACheck =
    stmtA && activeFinding ? locateExcerpt(stmtA.content, activeFinding.excerptA) : null;
  const spanBCheck =
    stmtB && activeFinding ? locateExcerpt(stmtB.content, activeFinding.excerptB) : null;

  return (
    <div className="space-y-5">
      {/* Responsible framing notice */}
      <div className="flex items-start gap-3 rounded-lg border border-[#E2E6EC] bg-white px-4 py-3 text-[13px] text-[#475569]">
        <ShieldAlert className="w-4 h-4 text-[#1E3A5F] mt-0.5 shrink-0" aria-hidden="true" />
        <p>
          Automated flags identify potential textual inconsistencies for human review and are{' '}
          <span className="font-medium text-[#111827]">never proof of deception or wrongdoing</span>.
          Always verify primary records and consider innocent explanations.
        </p>
      </div>

      {/* Filter bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#ECEEF2] p-1">
          {VERDICT_FILTERS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setVerdictFilter(opt.value)}
              className={`px-3 py-1.5 text-[12px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                verdictFilter === opt.value
                  ? 'bg-white text-[#111827] shadow-xs'
                  : 'text-[#475569] hover:text-[#111827]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <label className="flex items-center gap-2 text-[13px] text-[#475569]">
          <span>Category</span>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'all' | ClaimCategory)}
            className="rounded-md border border-[#E2E6EC] bg-white px-2.5 py-1.5 text-[13px] text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20"
          >
            <option value="all">All categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {getCategoryLabel(cat)}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Master-detail layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Findings index list */}
        <div className="xl:col-span-4 rounded-lg border border-[#E2E6EC] bg-white divide-y divide-[#E2E6EC]">
          {filteredFindings.length === 0 ? (
            <div className="p-6 text-center text-sm text-[#475569]">
              No items match the current filters.
            </div>
          ) : (
            filteredFindings.map((finding) => {
              const isSelected = activeFinding?.id === finding.id;
              const fOverride = reviewOverrides[finding.id];
              const fStatus = fOverride?.status ?? finding.reviewStatus ?? 'unreviewed';
              const sA = stmtMap.get(finding.statementAId);
              const sB = stmtMap.get(finding.statementBId);

              return (
                <button
                  key={finding.id}
                  type="button"
                  onClick={() => onSelectFinding(finding.id)}
                  className={`w-full text-left p-4 transition-colors cursor-pointer ${
                    isSelected ? 'bg-[#F0F4F8]' : 'hover:bg-[#F7F8FA]'
                  }`}
                >
                  <div className="flex items-center gap-2 text-[12px] text-[#475569]">
                    <VerdictIcon verdict={finding.verdict} />
                    <span className={`font-medium ${getVerdictTextClass(finding.verdict)}`}>
                      {getVerdictLabel(finding.verdict)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{getCategoryLabel(finding.category)}</span>
                  </div>
                  <p className="mt-1.5 text-[14px] font-semibold text-[#111827] leading-snug">
                    {finding.title}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[12px] text-[#64748B]">
                    <span>{sA?.label ?? finding.statementAId}</span>
                    <span aria-hidden="true">/</span>
                    <span>{sB?.label ?? finding.statementBId}</span>
                    {fStatus !== 'unreviewed' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="capitalize font-medium text-[#1E3A5F]">{fStatus}</span>
                      </>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Active comparison detail */}
        {activeFinding && (
          <div className="xl:col-span-8 space-y-5">
            {/* Finding summary header */}
            <div className="rounded-lg border border-[#E2E6EC] bg-white p-6">
              <div className="flex flex-wrap items-center gap-2 text-[13px] text-[#475569]">
                <VerdictIcon verdict={activeFinding.verdict} />
                <span className={`font-semibold ${getVerdictTextClass(activeFinding.verdict)}`}>
                  {getVerdictLabel(activeFinding.verdict)}
                </span>
                <span aria-hidden="true">·</span>
                <span>{getCategoryLabel(activeFinding.category)}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-[12px] tabular-nums">
                  {spanACheck?.matched && spanBCheck?.matched
                    ? '2/2 verbatim spans verified'
                    : 'Check excerpt alignment'}
                </span>
              </div>
              <h2 className="mt-2 font-display text-[24px] leading-tight text-[#111827] [text-wrap:balance]">
                {activeFinding.title}
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-[#374151] max-w-[70ch]">
                {activeFinding.summary}
              </p>
            </div>

            {/* Side-by-side full context passages */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
              <article className="rounded-lg border border-[#E2E6EC] bg-white p-5 flex flex-col">
                <div className="pb-3 mb-3 border-b border-[#E2E6EC]">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-[14px] font-semibold text-[#111827]">
                      {stmtA?.speaker ?? activeFinding.statementAId}
                    </h3>
                    <span className="text-[12px] font-mono text-[#64748B] shrink-0">
                      {stmtA?.label}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[12px] text-[#64748B]">
                    {stmtA?.role} · {stmtA?.sourceType} · {stmtA?.recordedAt}
                  </p>
                </div>
                <div className="flex-1">
                  <HighlightedPassage
                    text={stmtA?.content ?? ''}
                    excerpt={activeFinding.excerptA}
                    verdict={activeFinding.verdict}
                  />
                </div>
              </article>

              <article className="rounded-lg border border-[#E2E6EC] bg-white p-5 flex flex-col">
                <div className="pb-3 mb-3 border-b border-[#E2E6EC]">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-[14px] font-semibold text-[#111827]">
                      {stmtB?.speaker ?? activeFinding.statementBId}
                    </h3>
                    <span className="text-[12px] font-mono text-[#64748B] shrink-0">
                      {stmtB?.label}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[12px] text-[#64748B]">
                    {stmtB?.role} · {stmtB?.sourceType} · {stmtB?.recordedAt}
                  </p>
                </div>
                <div className="flex-1">
                  <HighlightedPassage
                    text={stmtB?.content ?? ''}
                    excerpt={activeFinding.excerptB}
                    verdict={activeFinding.verdict}
                  />
                </div>
              </article>
            </div>

            {/* Alternative explanations & follow-up */}
            <div className="rounded-lg border border-[#E2E6EC] bg-white p-6 space-y-5">
              <div>
                <h3 className="text-[14px] font-semibold text-[#111827]">
                  Possible innocent explanations
                </h3>
                <ul className="mt-2 space-y-1.5 text-[14px] leading-relaxed text-[#374151] list-disc pl-5">
                  {activeFinding.alternativeExplanations.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 border-t border-[#E2E6EC]">
                <h3 className="text-[14px] font-semibold text-[#111827]">
                  Suggested verification step
                </h3>
                <p className="mt-1.5 text-[14px] leading-relaxed text-[#374151]">
                  {activeFinding.followUpQuestion}
                </p>
              </div>

              {/* Human-in-the-loop review disposition */}
              <div className="pt-4 border-t border-[#E2E6EC] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-[14px] font-semibold text-[#111827]">Reviewer disposition</h3>
                  {activeStatus !== 'unreviewed' && (
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateReview(activeFinding.id, { status: 'unreviewed' })
                      }
                      className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#64748B] hover:text-[#111827] cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Reset</span>
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      { id: 'confirmed', label: 'Confirm discrepancy' },
                      { id: 'explainable', label: 'Mark explainable' },
                      { id: 'dismissed', label: 'Dismiss flag' },
                    ] as const
                  ).map((btn) => (
                    <button
                      key={btn.id}
                      type="button"
                      onClick={() => onUpdateReview(activeFinding.id, { status: btn.id })}
                      className={`px-3.5 py-2 text-[13px] font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        activeStatus === btn.id
                          ? 'bg-[#1E3A5F] text-white border-[#1E3A5F]'
                          : 'bg-white text-[#1F2937] border-[#D1D5DB] hover:bg-[#F7F8FA]'
                      }`}
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>

                <div>
                  <label
                    htmlFor="analyst-note-input"
                    className="block text-[12px] font-medium text-[#475569] mb-1.5"
                  >
                    Analyst note (saved locally in browser)
                  </label>
                  <textarea
                    id="analyst-note-input"
                    rows={2}
                    value={activeNote}
                    onChange={(e) =>
                      onUpdateReview(activeFinding.id, { note: e.target.value })
                    }
                    placeholder="Record verification status, evidence reference, or follow-up owner..."
                    className="w-full rounded-md border border-[#D1D5DB] bg-white px-3 py-2 text-[14px] text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
