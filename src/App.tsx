import { useEffect, useState } from 'react';
import {
  Download,
  FilePlus2,
  Loader2,
  Menu,
  X,
} from 'lucide-react';
import { SAMPLE_CASES } from './data/sampleCases';
import type {
  CaseFile,
  ReviewStatus,
  Statement,
  WorkspaceTab,
} from './types';
import { CompareView } from './components/CompareView';
import { TimelineView } from './components/TimelineView';
import { ClaimsTableView } from './components/ClaimsTableView';
import { StatementsView } from './components/StatementsView';
import { BenchmarkView } from './components/BenchmarkView';
import { ExportBriefModal } from './components/ExportBriefModal';

const STORAGE_KEY_CASES = 'ch_cases_v1';
const STORAGE_KEY_REVIEWS = 'ch_reviews_v1';

interface ReviewOverride {
  status?: ReviewStatus;
  note?: string;
}

const NAV_TABS: Array<{ id: WorkspaceTab; label: string }> = [
  { id: 'compare', label: 'Compare' },
  { id: 'timeline', label: 'Timeline' },
  { id: 'claims', label: 'Claims' },
  { id: 'statements', label: 'Statements' },
  { id: 'benchmark', label: 'Benchmark' },
];

export default function App() {
  const [cases, setCases] = useState<CaseFile[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_CASES);
      if (saved) {
        const parsed = JSON.parse(saved) as CaseFile[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Ignore storage read errors
    }
    return SAMPLE_CASES;
  });

  const [reviewOverrides, setReviewOverrides] = useState<Record<string, ReviewOverride>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_REVIEWS);
      if (saved) return JSON.parse(saved) as Record<string, ReviewOverride>;
    } catch {
      // Ignore storage read errors
    }
    return {};
  });

  const [activeCaseId, setActiveCaseId] = useState<string>(() => cases[0]?.id ?? SAMPLE_CASES[0].id);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('compare');
  const [selectedFindingId, setSelectedFindingId] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [analysisNotice, setAnalysisNotice] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_CASES, JSON.stringify(cases));
    } catch {
      // Ignore quota errors
    }
  }, [cases]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_REVIEWS, JSON.stringify(reviewOverrides));
    } catch {
      // Ignore quota errors
    }
  }, [reviewOverrides]);

  const activeCase = cases.find((c) => c.id === activeCaseId) ?? cases[0];

  const handleSelectCase = (id: string) => {
    setActiveCaseId(id);
    setSelectedFindingId(null);
    setAnalysisError(null);
    setAnalysisNotice(null);
    setMobileMenuOpen(false);
  };

  const handleCreateCustomCase = () => {
    const num = cases.length + 1;
    const id = `case-custom-${Date.now()}`;
    const newCase: CaseFile = {
      id,
      code: `USR-2026-${String(num).padStart(3, '0')}`,
      title: `Custom Dossier ${num}`,
      summary:
        'Paste two or more fictional statements or logs below and run Analyze to extract claims and surface cross-statement discrepancies.',
      incidentDate: new Date().toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
      location: 'User-provided synthetic dossier',
      origin: 'custom_live',
      statements: [
        {
          id: `${id}-s1`,
          label: 'Statement A',
          speaker: 'Witness A',
          role: 'Witness',
          recordedAt: 'Draft',
          sourceType: 'Written Statement',
          content: '',
        },
        {
          id: `${id}-s2`,
          label: 'Statement B',
          speaker: 'Log / Witness B',
          role: 'System Log',
          recordedAt: 'Draft',
          sourceType: 'Automated Log',
          content: '',
        },
      ],
      claims: [],
      findings: [],
    };
    setCases((prev) => [newCase, ...prev]);
    setActiveCaseId(id);
    setActiveTab('statements');
    setSelectedFindingId(null);
    setAnalysisError(null);
    setAnalysisNotice(null);
    setMobileMenuOpen(false);
  };

  const handleUpdateStatements = (statements: Statement[]) => {
    setCases((prev) =>
      prev.map((c) => (c.id === activeCase.id ? { ...c, statements } : c))
    );
  };

  const handleUpdateReview = (findingId: string, update: ReviewOverride) => {
    setReviewOverrides((prev) => ({
      ...prev,
      [findingId]: {
        ...prev[findingId],
        ...update,
      },
    }));
  };

  const handleRunAnalysis = async () => {
    const nonEmpty = activeCase.statements.filter((s) => s.content.trim().length > 0);
    if (nonEmpty.length < 2) {
      setAnalysisError('Add non-empty text to at least two statements before running analysis.');
      setActiveTab('statements');
      return;
    }

    setIsAnalyzing(true);
    setAnalysisError(null);
    setAnalysisNotice(null);

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          statements: nonEmpty.map((s) => ({
            id: s.id,
            label: s.label,
            speaker: s.speaker,
            role: s.role,
            content: s.content,
          })),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setAnalysisError(data?.error || 'Could not complete statement analysis.');
        return;
      }

      setCases((prev) =>
        prev.map((c) =>
          c.id === activeCase.id
            ? {
                ...c,
                claims: Array.isArray(data.claims) ? data.claims : [],
                findings: Array.isArray(data.findings) ? data.findings : [],
                lastAnalyzedAt: data.analyzedAt,
                analysisMethod: data.analysisMethod || 'Live cross-statement extraction',
                origin: 'custom_live',
              }
            : c
        )
      );

      setSelectedFindingId(data.findings?.[0]?.id ?? null);
      setActiveTab('compare');
      setAnalysisNotice(
        `Extracted ${data.claims?.length ?? 0} claims and ${data.findings?.length ?? 0} cross-statement comparisons.`
      );
    } catch {
      setAnalysisError('Network error reaching the analysis server. Please try again.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleJumpToFinding = (findingId: string) => {
    setSelectedFindingId(findingId);
    setActiveTab('compare');
  };

  const handleResetSamples = () => {
    setCases(SAMPLE_CASES);
    setReviewOverrides({});
    setActiveCaseId(SAMPLE_CASES[0].id);
    setSelectedFindingId(null);
    setAnalysisError(null);
    setAnalysisNotice('Synthetic baseline dossiers restored.');
  };

  const directCount = activeCase.findings.filter((f) => f.verdict === 'direct_conflict').length;
  const reviewCount = activeCase.findings.filter((f) => f.verdict === 'needs_review').length;

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FA] text-[#111827]">
      {/* Top Bar Contract: Brand — Nav Links — 1 Primary Action */}
      <header className="sticky top-0 z-30 h-16 bg-white border-b border-[#E2E6EC] px-4 lg:px-6 flex items-center justify-between gap-8 no-print">
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle dossiers menu"
            className="lg:hidden p-2 -ml-2 rounded-md text-[#475569] hover:text-[#111827] hover:bg-[#F7F8FA] cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('compare');
            }}
            className="font-display text-[20px] font-semibold tracking-tight text-[#111827] whitespace-nowrap shrink-0"
          >
            Contradiction Hunter
          </a>
        </div>

        <nav className="hidden md:flex items-center gap-6 text-[14px] font-medium text-[#475569]">
          {NAV_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'border-[#1E3A5F] text-[#111827]'
                    : 'border-transparent hover:text-[#111827]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={handleRunAnalysis}
            disabled={isAnalyzing}
            className="inline-flex items-center gap-2 rounded-md bg-[#1E3A5F] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#162D4A] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isAnalyzing && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
            <span>{isAnalyzing ? 'Analyzing' : 'Analyze'}</span>
          </button>
        </div>
      </header>

      <div className="flex-1 flex relative">
        {/* Mobile sidebar backdrop */}
        {mobileMenuOpen && (
          <div
            className="fixed inset-0 z-20 bg-[#111827]/30 lg:hidden no-print"
            onClick={() => setMobileMenuOpen(false)}
          />
        )}

        {/* Dossier Sidebar */}
        <aside
          className={`${
            mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
          } lg:translate-x-0 fixed lg:static top-16 bottom-0 left-0 z-20 w-[264px] shrink-0 bg-white border-r border-[#E2E6EC] flex flex-col transition-transform duration-200 no-print`}
        >
          <div className="p-4 border-b border-[#E2E6EC]">
            <button
              type="button"
              onClick={handleCreateCustomCase}
              className="w-full inline-flex items-center justify-center gap-2 rounded-md border border-[#D1D5DB] bg-white px-3 py-2 text-[13px] font-medium text-[#111827] hover:bg-[#F7F8FA] transition-colors cursor-pointer"
            >
              <FilePlus2 className="w-4 h-4" aria-hidden="true" />
              <span>New custom dossier</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-1">
            <p className="px-2 pb-1.5 text-[12px] font-medium text-[#64748B]">
              Case dossiers
            </p>
            {cases.map((c) => {
              const selected = c.id === activeCase.id;
              const conflicts = c.findings.filter(
                (f) => f.verdict === 'direct_conflict' || f.verdict === 'needs_review'
              ).length;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handleSelectCase(c.id)}
                  className={`w-full text-left rounded-md px-3 py-2.5 transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#F0F4F8] text-[#111827]'
                      : 'text-[#374151] hover:bg-[#F7F8FA]'
                  }`}
                >
                  <p className="text-[13px] font-semibold leading-snug truncate">
                    {c.title}
                  </p>
                  <p className="mt-0.5 text-[11px] font-mono tabular-nums text-[#64748B]">
                    {c.code} · {conflicts} flagged
                  </p>
                </button>
              );
            })}
          </div>

          <div className="p-4 border-t border-[#E2E6EC] space-y-2 text-[12px] text-[#64748B]">
            <p>FOR07 · Synthetic data only</p>
            <button
              type="button"
              onClick={handleResetSamples}
              className="text-[#1E3A5F] font-medium hover:underline cursor-pointer"
            >
              Restore sample dossiers
            </button>
          </div>
        </aside>

        {/* Main Workspace Viewport */}
        <main className="flex-1 min-w-0 px-4 py-6 lg:px-8 lg:py-8 max-w-[1280px] mx-auto w-full">
          {/* Mobile tab selector */}
          <div className="md:hidden mb-5 overflow-x-auto no-print">
            <div className="inline-flex items-center gap-1 rounded-lg bg-[#ECEEF2] p-1">
              {NAV_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-1.5 text-[12px] font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                    activeTab === tab.id
                      ? 'bg-white text-[#111827] shadow-xs'
                      : 'text-[#475569]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Case header */}
          <div className="flex flex-wrap items-start justify-between gap-4 pb-6 mb-6 border-b border-[#E2E6EC]">
            <div className="min-w-0 max-w-3xl">
              <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#64748B] font-mono tabular-nums">
                <span>{activeCase.code}</span>
                <span aria-hidden="true">·</span>
                <span>{activeCase.incidentDate}</span>
                <span aria-hidden="true">·</span>
                <span>Synthetic data</span>
                {activeCase.analysisMethod && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-sans">{activeCase.analysisMethod}</span>
                  </>
                )}
              </div>
              <h1 className="mt-1.5 font-display text-[30px] lg:text-[34px] leading-tight text-[#111827] [text-wrap:balance]">
                {activeCase.title}
              </h1>
              <p className="mt-2 text-[14px] leading-relaxed text-[#475569]">
                {activeCase.summary}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-3 text-[13px] text-[#475569] tabular-nums">
                <span>{activeCase.statements.length} statements</span>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-[#B91C1C]">
                  {directCount} direct conflict{directCount === 1 ? '' : 's'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-[#B45309]">
                  {reviewCount} needing review
                </span>
                <span aria-hidden="true">·</span>
                <span>{activeCase.claims.length} extracted claims</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setExportOpen(true)}
              className="inline-flex items-center gap-2 rounded-md border border-[#D1D5DB] bg-white px-4 py-2 text-[13px] font-medium text-[#111827] hover:bg-[#F7F8FA] transition-colors whitespace-nowrap shrink-0 cursor-pointer no-print"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Export brief</span>
            </button>
          </div>

          {/* Feedback banners */}
          {analysisError && (
            <div
              role="alert"
              className="mb-5 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-[13px] text-[#991B1B] flex items-center justify-between gap-4 no-print"
            >
              <span>{analysisError}</span>
              <button
                type="button"
                onClick={() => setAnalysisError(null)}
                aria-label="Dismiss error"
                className="text-[#991B1B] hover:opacity-70 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {analysisNotice && (
            <div
              role="status"
              className="mb-5 rounded-md border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-3 text-[13px] text-[#166534] flex items-center justify-between gap-4 no-print"
            >
              <span>{analysisNotice}</span>
              <button
                type="button"
                onClick={() => setAnalysisNotice(null)}
                aria-label="Dismiss notice"
                className="text-[#166534] hover:opacity-70 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* View content */}
          {activeTab === 'compare' && (
            <CompareView
              caseFile={activeCase}
              selectedFindingId={selectedFindingId}
              onSelectFinding={setSelectedFindingId}
              reviewOverrides={reviewOverrides}
              onUpdateReview={handleUpdateReview}
            />
          )}

          {activeTab === 'timeline' && (
            <TimelineView
              caseFile={activeCase}
              onJumpToFinding={handleJumpToFinding}
            />
          )}

          {activeTab === 'claims' && <ClaimsTableView caseFile={activeCase} />}

          {activeTab === 'statements' && (
            <StatementsView
              caseFile={activeCase}
              onUpdateStatements={handleUpdateStatements}
              onRunAnalysis={handleRunAnalysis}
              isAnalyzing={isAnalyzing}
            />
          )}

          {activeTab === 'benchmark' && (
            <BenchmarkView cases={cases} activeCase={activeCase} />
          )}
        </main>
      </div>

      {exportOpen && (
        <ExportBriefModal
          caseFile={activeCase}
          reviewOverrides={reviewOverrides}
          onClose={() => setExportOpen(false)}
        />
      )}
    </div>
  );
}
