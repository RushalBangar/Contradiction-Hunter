import { Clock } from 'lucide-react';
import type { CaseFile, ExtractedClaim } from '../types';
import { getCategoryLabel } from '../utils/grounding';

interface TimelineViewProps {
  caseFile: CaseFile;
  onJumpToFinding: (findingId: string) => void;
}

function formatMinutes(minutes: number): string {
  const clamped = ((Math.round(minutes) % 1440) + 1440) % 1440;
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function TimelineView({ caseFile, onJumpToFinding }: TimelineViewProps) {
  const timedClaims = caseFile.claims
    .filter(
      (c): c is ExtractedClaim & { timestampMinutes: number } =>
        typeof c.timestampMinutes === 'number' && Number.isFinite(c.timestampMinutes)
    )
    .sort((a, b) => a.timestampMinutes - b.timestampMinutes);

  const stmtMap = new Map(caseFile.statements.map((s) => [s.id, s]));

  if (timedClaims.length === 0) {
    return (
      <div className="rounded-lg border border-[#E2E6EC] bg-white p-10 text-center">
        <Clock className="w-6 h-6 text-[#64748B] mx-auto mb-3" aria-hidden="true" />
        <p className="font-display text-xl text-[#111827]">No clock timestamps extracted</p>
        <p className="mt-2 text-sm text-[#475569] max-w-md mx-auto">
          Add statements with explicit times (such as 21:40 or 09:15) to align events across sources on a shared timeline.
        </p>
      </div>
    );
  }

  // Group into the main incident window (exclude isolated morning entries from compressing the evening plot)
  const sortedTimes = timedClaims.map((c) => c.timestampMinutes);
  const median = sortedTimes[Math.floor(sortedTimes.length / 2)];
  const focusClaims = timedClaims.filter((c) => Math.abs(c.timestampMinutes - median) <= 180);
  const otherClaims = timedClaims.filter((c) => Math.abs(c.timestampMinutes - median) > 180);

  const minTime = Math.min(...focusClaims.map((c) => c.timestampMinutes)) - 4;
  const maxTime = Math.max(...focusClaims.map((c) => c.timestampMinutes)) + 4;
  const span = Math.max(10, maxTime - minTime);

  const findRelatedFinding = (claim: ExtractedClaim) => {
    return caseFile.findings.find(
      (f) =>
        (f.statementAId === claim.statementId || f.statementBId === claim.statementId) &&
        f.category === claim.category
    );
  };

  const activeStatements = caseFile.statements.filter((s) =>
    focusClaims.some((c) => c.statementId === s.id)
  );

  const tickCount = 5;
  const ticks = Array.from({ length: tickCount }, (_, i) => minTime + (span * i) / (tickCount - 1));

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-[#E2E6EC] bg-white p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-5 border-b border-[#E2E6EC]">
          <div>
            <h2 className="font-display text-[22px] text-[#111827]">
              Cross-source event timeline
            </h2>
            <p className="mt-1 text-[14px] text-[#475569]">
              Aligns extracted timestamps across independent sources to reveal overlapping or conflicting sequences. Select any marker to inspect its comparison.
            </p>
          </div>
          <span className="text-[12px] font-mono tabular-nums text-[#64748B]">
            Window: {formatMinutes(minTime)} – {formatMinutes(maxTime)}
          </span>
        </div>

        {/* Swimlane plot */}
        <div className="mt-6 space-y-5 overflow-x-auto">
          <div className="min-w-[640px]">
            {/* Time axis header */}
            <div className="grid grid-cols-12 gap-4 items-center mb-3">
              <div className="col-span-3 text-[12px] font-medium text-[#64748B]">Source</div>
              <div className="col-span-9 flex justify-between text-[12px] font-mono tabular-nums text-[#64748B]">
                {ticks.map((t, idx) => (
                  <span key={idx}>{formatMinutes(t)}</span>
                ))}
              </div>
            </div>

            <div className="divide-y divide-[#E2E6EC] border-t border-b border-[#E2E6EC]">
              {activeStatements.map((stmt) => {
                const laneClaims = focusClaims.filter((c) => c.statementId === stmt.id);
                return (
                  <div key={stmt.id} className="grid grid-cols-12 gap-4 py-6 items-center">
                    <div className="col-span-3 pr-2">
                      <p className="text-[14px] font-semibold text-[#111827] truncate">
                        {stmt.speaker}
                      </p>
                      <p className="text-[12px] text-[#64748B] truncate">
                        {stmt.label} · {stmt.sourceType}
                      </p>
                    </div>
                    <div className="col-span-9 relative h-10 flex items-center">
                      <div className="w-full h-px bg-[#D1D5DB]" aria-hidden="true" />
                      {laneClaims.map((claim) => {
                        const pct = ((claim.timestampMinutes - minTime) / span) * 100;
                        const related = findRelatedFinding(claim);
                        const isConflict = related?.verdict === 'direct_conflict';
                        const isCorrob = related?.verdict === 'corroborated';
                        const markerColor = isConflict
                          ? 'bg-[#B91C1C] border-[#B91C1C]'
                          : isCorrob
                            ? 'bg-[#15803D] border-[#15803D]'
                            : 'bg-[#1E3A5F] border-[#1E3A5F]';

                        return (
                          <button
                            key={claim.id}
                            type="button"
                            onClick={() => related && onJumpToFinding(related.id)}
                            title={`${claim.displayTime ?? formatMinutes(claim.timestampMinutes)} — ${claim.subject}: ${claim.normalizedValue}`}
                            style={{ left: `${Math.min(96, Math.max(4, pct))}%` }}
                            className={`absolute -translate-x-1/2 -translate-y-1/2 top-1/2 group cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] rounded-full`}
                          >
                            <span
                              className={`block w-3.5 h-3.5 rounded-full border-2 ${markerColor} transition-transform group-hover:scale-125`}
                            />
                            <span className="absolute left-1/2 -translate-x-1/2 -top-6 text-[11px] font-mono tabular-nums text-[#111827] whitespace-nowrap font-medium">
                              {claim.displayTime ?? formatMinutes(claim.timestampMinutes)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-5 text-[12px] text-[#475569]">
              <span className="inline-flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#B91C1C]" aria-hidden="true" />
                Direct conflict
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#1E3A5F]" aria-hidden="true" />
                Needs review / context
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#15803D]" aria-hidden="true" />
                Corroborated
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Chronological table */}
      <div className="rounded-lg border border-[#E2E6EC] bg-white overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E2E6EC]">
          <h3 className="text-[15px] font-semibold text-[#111827]">Chronological event ledger</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E2E6EC] bg-[#F7F8FA] text-[12px] font-medium text-[#475569]">
                <th className="py-2.5 px-4 whitespace-nowrap">Time</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Source</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Category</th>
                <th className="py-2.5 px-4">Event / claim</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Normalized value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E6EC] text-[13px]">
              {timedClaims.map((claim) => {
                const stmt = stmtMap.get(claim.statementId);
                const related = findRelatedFinding(claim);
                return (
                  <tr
                    key={claim.id}
                    onClick={() => related && onJumpToFinding(related.id)}
                    className={`transition-colors ${related ? 'cursor-pointer hover:bg-[#F0F4F8]' : ''}`}
                  >
                    <td className="py-3 px-4 font-mono tabular-nums text-[#111827] whitespace-nowrap font-medium">
                      {claim.displayTime ?? formatMinutes(claim.timestampMinutes)}
                    </td>
                    <td className="py-3 px-4 text-[#374151] whitespace-nowrap">
                      {stmt?.speaker ?? claim.statementId}
                    </td>
                    <td className="py-3 px-4 text-[#475569] whitespace-nowrap">
                      {getCategoryLabel(claim.category)}
                    </td>
                    <td className="py-3 px-4 text-[#111827]">{claim.subject}</td>
                    <td className="py-3 px-4 font-mono text-[12px] text-[#374151] whitespace-nowrap">
                      {claim.normalizedValue}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {otherClaims.length > 0 && (
          <div className="px-6 py-3 border-t border-[#E2E6EC] bg-[#F7F8FA] text-[12px] text-[#64748B]">
            Note: {otherClaims.length} earlier reference event(s) outside the 6-hour focus window are shown in the ledger above without compressing the swimlane plot.
          </div>
        )}
      </div>
    </div>
  );
}
