import { useState } from 'react';
import { Check, Copy, Printer, X } from 'lucide-react';
import type { CaseFile, ReviewStatus } from '../types';
import { buildCaseBriefMarkdown } from '../utils/grounding';

interface ExportBriefModalProps {
  caseFile: CaseFile;
  reviewOverrides: Record<string, { status?: ReviewStatus; note?: string }>;
  onClose: () => void;
}

export function ExportBriefModal({
  caseFile,
  reviewOverrides,
  onClose,
}: ExportBriefModalProps) {
  const [copied, setCopied] = useState(false);
  const markdown = buildCaseBriefMarkdown(caseFile, reviewOverrides);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(markdown);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#111827]/40 backdrop-blur-[1px] flex items-center justify-center p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-brief-title"
    >
      <div className="w-full max-w-3xl max-h-[85vh] rounded-lg border border-[#E2E6EC] bg-white shadow-xl flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E2E6EC]">
          <div>
            <h2 id="export-brief-title" className="font-display text-[20px] text-[#111827]">
              Export review brief
            </h2>
            <p className="text-[12px] text-[#64748B]">
              {caseFile.code} · Dismissed flags are excluded automatically
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export modal"
            className="p-2 rounded-md text-[#64748B] hover:text-[#111827] hover:bg-[#F7F8FA] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 bg-[#F7F8FA]">
          <pre className="whitespace-pre-wrap font-mono text-[12px] leading-relaxed text-[#1F2937] bg-white border border-[#E2E6EC] rounded-md p-4">
            {markdown}
          </pre>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 px-6 py-4 border-t border-[#E2E6EC] bg-white">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-md border border-[#D1D5DB] bg-white px-4 py-2 text-[13px] font-medium text-[#111827] hover:bg-[#F7F8FA] cursor-pointer"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            <span>Print</span>
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-2 rounded-md bg-[#1E3A5F] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#162D4A] cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" aria-hidden="true" />
                <span>Copy markdown</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
