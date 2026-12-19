import { CheckCircle2, ShieldCheck } from 'lucide-react';
import type { CaseFile } from '../types';
import { evaluateCases, getCategoryLabel, getVerdictLabel, locateExcerpt } from '../utils/grounding';

interface BenchmarkViewProps {
  cases: CaseFile[];
  activeCase: CaseFile;
}

export function BenchmarkView({ cases, activeCase }: BenchmarkViewProps) {
  const labeledCases = cases.filter((c) => c.groundTruth && c.groundTruth.length > 0);
  const metrics = evaluateCases(labeledCases);
  const activeMetrics = evaluateCases([activeCase]);

  const stmtMap = new Map(activeCase.statements.map((s) => [s.id, s]));

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-[#E2E6EC] bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-[22px] text-[#111827]">
              Evaluation & grounding benchmark
            </h2>
            <p className="mt-1 text-[14px] text-[#475569] max-w-2xl">
              Measures detection accuracy against labeled synthetic ground-truth dossiers (including false-positive traps such as rounding phrases and verbal speed estimates) and verifies that highlighted excerpts exist verbatim in source text.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 text-[13px] font-medium text-[#15803D]">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>
              {metrics.nonAccusatoryPass
                ? 'Neutral language check passed'
                : 'Review phrasing'}
            </span>
          </div>
        </div>

        {/* 4-column metric strip */}
        <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 border-t border-[#E2E6EC] pt-6 gap-6">
          <div>
            <p className="text-[12px] font-medium text-[#64748B]">Precision</p>
            <p className="mt-1 font-mono text-[28px] font-semibold tabular-nums text-[#111827]">
              {(metrics.precision * 100).toFixed(0)}%
            </p>
            <p className="mt-0.5 text-[12px] text-[#64748B] tabular-nums">
              {metrics.truePositives} TP · {metrics.falsePositives} FP
            </p>
          </div>
          <div>
            <p className="text-[12px] font-medium text-[#64748B]">Recall</p>
            <p className="mt-1 font-mono text-[28px] font-semibold tabular-nums text-[#111827]">
              {(metrics.recall * 100).toFixed(0)}%
            </p>
            <p className="mt-0.5 text-[12px] text-[#64748B] tabular-nums">
              {metrics.falseNegatives} FN missed
            </p>
          </div>
          <div>
            <p className="text-[12px] font-medium text-[#64748B]">F1 score</p>
            <p className="mt-1 font-mono text-[28px] font-semibold tabular-nums text-[#111827]">
              {(metrics.f1 * 100).toFixed(0)}%
            </p>
            <p className="mt-0.5 text-[12px] text-[#64748B] tabular-nums">
              Across {labeledCases.length} labeled cases
            </p>
          </div>
          <div>
            <p className="text-[12px] font-medium text-[#64748B]">Verbatim quote grounding</p>
            <p className="mt-1 font-mono text-[28px] font-semibold tabular-nums text-[#15803D]">
              {(metrics.groundingRate * 100).toFixed(0)}%
            </p>
            <p className="mt-0.5 text-[12px] text-[#64748B] tabular-nums">
              {metrics.groundedQuotes}/{metrics.totalQuotes} spans matched
            </p>
          </div>
        </div>
      </div>

      {/* Live audit of current case excerpts */}
      <div className="rounded-lg border border-[#E2E6EC] bg-white overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E2E6EC] flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-[15px] font-semibold text-[#111827]">
              Active dossier verification — {activeCase.title}
            </h3>
            <p className="text-[12px] text-[#64748B] mt-0.5">
              Live substring check verifying every citation against source text.
            </p>
          </div>
          <span className="font-mono text-[13px] tabular-nums text-[#111827]">
            {activeMetrics.groundedQuotes}/{activeMetrics.totalQuotes} spans verified
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E2E6EC] bg-[#F7F8FA] text-[12px] font-medium text-[#475569]">
                <th className="py-2.5 px-4">Comparison item</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Category</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Assessment</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Quote A</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Quote B</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E6EC] text-[13px]">
              {activeCase.findings.map((f) => {
                const sA = stmtMap.get(f.statementAId);
                const sB = stmtMap.get(f.statementBId);
                const checkA = locateExcerpt(sA?.content ?? '', f.excerptA);
                const checkB = locateExcerpt(sB?.content ?? '', f.excerptB);

                return (
                  <tr key={f.id}>
                    <td className="py-3 px-4 text-[#111827] font-medium">{f.title}</td>
                    <td className="py-3 px-4 text-[#475569] whitespace-nowrap">
                      {getCategoryLabel(f.category)}
                    </td>
                    <td className="py-3 px-4 text-[#374151] whitespace-nowrap">
                      {getVerdictLabel(f.verdict)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {checkA.matched ? (
                        <span className="inline-flex items-center gap-1 text-[#15803D] text-[12px] font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          Verified
                        </span>
                      ) : (
                        <span className="text-[#B45309] text-[12px] font-medium">Unmatched</span>
                      )}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {checkB.matched ? (
                        <span className="inline-flex items-center gap-1 text-[#15803D] text-[12px] font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          Verified
                        </span>
                      ) : (
                        <span className="text-[#B45309] text-[12px] font-medium">Unmatched</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Confusion matrix breakdown */}
      <div className="rounded-lg border border-[#E2E6EC] bg-white p-6">
        <h3 className="text-[15px] font-semibold text-[#111827]">
          Synthetic ground-truth ledger ({labeledCases.length} baseline dossiers)
        </h3>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E2E6EC] text-[12px] font-medium text-[#475569]">
                <th className="py-2 pr-4">Dossier</th>
                <th className="py-2 pr-4">Planted test case</th>
                <th className="py-2 pr-4 whitespace-nowrap">Category</th>
                <th className="py-2 pr-4 whitespace-nowrap">Expected</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E6EC] text-[13px]">
              {labeledCases.flatMap((c) =>
                (c.groundTruth ?? []).map((gt) => (
                  <tr key={gt.id}>
                    <td className="py-2.5 pr-4 font-mono text-[12px] text-[#64748B] whitespace-nowrap">
                      {c.code}
                    </td>
                    <td className="py-2.5 pr-4 text-[#111827]">{gt.label}</td>
                    <td className="py-2.5 pr-4 text-[#475569] whitespace-nowrap">
                      {getCategoryLabel(gt.category)}
                    </td>
                    <td className="py-2.5 pr-4 text-[#374151] whitespace-nowrap">
                      {getVerdictLabel(gt.expectedVerdict)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
