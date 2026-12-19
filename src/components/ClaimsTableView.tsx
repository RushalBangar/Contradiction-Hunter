import { useState } from 'react';
import { Check, Search, X } from 'lucide-react';
import type { CaseFile, ClaimCategory } from '../types';
import { getCategoryLabel, locateExcerpt } from '../utils/grounding';

interface ClaimsTableViewProps {
  caseFile: CaseFile;
}

export function ClaimsTableView({ caseFile }: ClaimsTableViewProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | ClaimCategory>('all');

  const stmtMap = new Map(caseFile.statements.map((s) => [s.id, s]));

  const filtered = caseFile.claims.filter((claim) => {
    if (category !== 'all' && claim.category !== category) return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      const speaker = stmtMap.get(claim.statementId)?.speaker ?? '';
      return (
        claim.subject.toLowerCase().includes(q) ||
        claim.normalizedValue.toLowerCase().includes(q) ||
        claim.excerpt.toLowerCase().includes(q) ||
        speaker.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const categories = Array.from(new Set(caseFile.claims.map((c) => c.category)));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search
            className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter claims, sources, or quoted text..."
            className="w-full rounded-md border border-[#D1D5DB] bg-white pl-9 pr-3 py-2 text-[14px] text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
          />
        </div>

        <label className="flex items-center gap-2 text-[13px] text-[#475569]">
          <span>Category</span>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as 'all' | ClaimCategory)}
            className="rounded-md border border-[#D1D5DB] bg-white px-2.5 py-2 text-[13px] text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20"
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

      <div className="rounded-lg border border-[#E2E6EC] bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E2E6EC] bg-[#F7F8FA] text-[12px] font-medium text-[#475569]">
                <th className="py-2.5 px-4 whitespace-nowrap">Source</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Category</th>
                <th className="py-2.5 px-4">Subject</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Normalized value</th>
                <th className="py-2.5 px-4">Verbatim quote</th>
                <th className="py-2.5 px-4 whitespace-nowrap text-right">Grounded</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E6EC] text-[13px]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 px-4 text-center text-[#64748B]">
                    No extracted claims match your filter.
                  </td>
                </tr>
              ) : (
                filtered.map((claim) => {
                  const stmt = stmtMap.get(claim.statementId);
                  const grounded = locateExcerpt(stmt?.content ?? '', claim.excerpt).matched;
                  return (
                    <tr key={claim.id} className="hover:bg-[#F7F8FA] align-top">
                      <td className="py-3 px-4 whitespace-nowrap">
                        <p className="font-medium text-[#111827]">
                          {stmt?.speaker ?? claim.statementId}
                        </p>
                        <p className="text-[12px] text-[#64748B] font-mono">{stmt?.label}</p>
                      </td>
                      <td className="py-3 px-4 text-[#475569] whitespace-nowrap">
                        {getCategoryLabel(claim.category)}
                      </td>
                      <td className="py-3 px-4 text-[#111827] font-medium max-w-[200px]">
                        {claim.subject}
                      </td>
                      <td className="py-3 px-4 font-mono text-[12px] tabular-nums text-[#1E3A5F] whitespace-nowrap">
                        {claim.normalizedValue}
                      </td>
                      <td className="py-3 px-4 text-[#374151] max-w-[340px]">
                        &ldquo;{claim.excerpt}&rdquo;
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {grounded ? (
                          <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[#15803D]">
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            Exact
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[#B45309]">
                            <X className="w-3.5 h-3.5" aria-hidden="true" />
                            Check
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
