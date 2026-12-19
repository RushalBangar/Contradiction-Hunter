import type { FindingVerdict } from '../types';
import { locateExcerpt } from '../utils/grounding';

interface HighlightedPassageProps {
  text: string;
  excerpt: string;
  verdict: FindingVerdict;
}

function getMarkClass(verdict: FindingVerdict): string {
  switch (verdict) {
    case 'direct_conflict':
      return 'quote-mark-direct';
    case 'needs_review':
      return 'quote-mark-review';
    case 'explainable_variance':
      return 'quote-mark-explainable';
    case 'corroborated':
      return 'quote-mark-corroborated';
  }
}

export function HighlightedPassage({ text, excerpt, verdict }: HighlightedPassageProps) {
  const match = locateExcerpt(text, excerpt);
  const markClass = getMarkClass(verdict);

  if (!match.matched) {
    return (
      <div className="space-y-3">
        <p className="text-[15px] leading-[1.7] text-[#1F2937] whitespace-pre-wrap">{text}</p>
        <div className="rounded-md border border-[#E2E6EC] bg-[#F7F8FA] p-3 text-[13px] text-[#475569]">
          <span className="font-medium text-[#111827]">Referenced excerpt (not matched verbatim): </span>
          <span>&ldquo;{excerpt}&rdquo;</span>
        </div>
      </div>
    );
  }

  const before = text.slice(0, match.start);
  const middle = text.slice(match.start, match.end);
  const after = text.slice(match.end);

  return (
    <p className="text-[15px] leading-[1.75] text-[#1F2937] whitespace-pre-wrap">
      {before}
      <mark className={`${markClass} font-medium`}>{middle}</mark>
      {after}
    </p>
  );
}
