import { useRef, useState } from 'react';
import { FileText, Plus, Trash2, Upload } from 'lucide-react';
import type { CaseFile, Statement, StatementRole } from '../types';

interface StatementsViewProps {
  caseFile: CaseFile;
  onUpdateStatements: (statements: Statement[]) => void;
  onRunAnalysis: () => void;
  isAnalyzing: boolean;
}

const ROLES: StatementRole[] = [
  'Witness',
  'Employee',
  'Driver',
  'Visitor',
  'System Log',
  'Report',
  'Official Record',
];

export function StatementsView({
  caseFile,
  onUpdateStatements,
  onRunAnalysis,
  isAnalyzing,
}: StatementsViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [newSpeaker, setNewSpeaker] = useState('');
  const [newRole, setNewRole] = useState<StatementRole>('Witness');
  const [newContent, setNewContent] = useState('');
  const [formError, setFormError] = useState('');

  const handleAddStatement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSpeaker.trim() || !newContent.trim()) {
      setFormError('Enter both a source name and fictional statement text.');
      return;
    }
    setFormError('');
    const nextLetter = String.fromCharCode(65 + caseFile.statements.length);
    const created: Statement = {
      id: `stmt-${Date.now()}`,
      label: `Statement ${nextLetter}`,
      speaker: newSpeaker.trim(),
      role: newRole,
      recordedAt: 'Added manually',
      sourceType: newRole === 'System Log' ? 'Automated Log' : 'Written Statement',
      content: newContent.trim(),
    };
    onUpdateStatements([...caseFile.statements, created]);
    setNewSpeaker('');
    setNewContent('');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result.trim() : '';
      if (!content) return;
      const nextLetter = String.fromCharCode(65 + caseFile.statements.length);
      const nameWithoutExt = file.name.replace(/\.(txt|md|log|csv)$/i, '');
      const created: Statement = {
        id: `stmt-${Date.now()}`,
        label: `Statement ${nextLetter}`,
        speaker: nameWithoutExt || `Uploaded Source ${nextLetter}`,
        role: file.name.toLowerCase().includes('log') ? 'System Log' : 'Report',
        recordedAt: 'Uploaded file',
        sourceType: file.name.toLowerCase().includes('log') ? 'Automated Log' : 'Written Statement',
        content: content.slice(0, 6000),
      };
      onUpdateStatements([...caseFile.statements, created]);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleDelete = (id: string) => {
    onUpdateStatements(caseFile.statements.filter((s) => s.id !== id));
  };

  const handleEditContent = (id: string, content: string) => {
    onUpdateStatements(
      caseFile.statements.map((s) => (s.id === id ? { ...s, content } : s))
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-[22px] text-[#111827]">Source statements</h2>
          <p className="mt-1 text-[14px] text-[#475569]">
            Use fictional or authorized non-sensitive statements only. Edit existing text or upload plain-text files, then click Analyze.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,.md,.log,.csv"
            className="hidden"
            onChange={handleFileUpload}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-md border border-[#D1D5DB] bg-white px-3.5 py-2 text-[13px] font-medium text-[#111827] hover:bg-[#F7F8FA] cursor-pointer whitespace-nowrap shrink-0"
          >
            <Upload className="w-4 h-4" aria-hidden="true" />
            <span>Upload .txt</span>
          </button>
          <button
            type="button"
            onClick={onRunAnalysis}
            disabled={isAnalyzing || caseFile.statements.length < 2}
            className="inline-flex items-center gap-2 rounded-md bg-[#1E3A5F] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#162D4A] disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>{isAnalyzing ? 'Analyzing...' : 'Analyze statements'}</span>
          </button>
        </div>
      </div>

      {/* Existing statements */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {caseFile.statements.map((stmt) => (
          <div
            key={stmt.id}
            className="rounded-lg border border-[#E2E6EC] bg-white p-5 flex flex-col gap-3"
          >
            <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-[#E2E6EC]">
              <div>
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#64748B] shrink-0" aria-hidden="true" />
                  <h3 className="text-[14px] font-semibold text-[#111827]">{stmt.speaker}</h3>
                </div>
                <p className="mt-0.5 text-[12px] text-[#64748B]">
                  {stmt.label} · {stmt.role} · {stmt.recordedAt}
                </p>
              </div>
              {caseFile.statements.length > 2 && (
                <button
                  type="button"
                  onClick={() => handleDelete(stmt.id)}
                  aria-label={`Remove ${stmt.speaker}`}
                  className="p-1.5 rounded text-[#64748B] hover:text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
            <textarea
              rows={5}
              value={stmt.content}
              onChange={(e) => handleEditContent(stmt.id, e.target.value)}
              aria-label={`Text for ${stmt.speaker}`}
              className="w-full rounded-md border border-[#E2E6EC] bg-[#FBFBFD] px-3 py-2 text-[14px] leading-relaxed text-[#1F2937] focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:bg-white focus:border-[#1E3A5F]"
            />
          </div>
        ))}
      </div>

      {/* Add new statement */}
      <form
        onSubmit={handleAddStatement}
        className="rounded-lg border border-[#E2E6EC] bg-white p-6 space-y-4"
      >
        <h3 className="text-[15px] font-semibold text-[#111827]">Add another statement</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <label htmlFor="new-speaker" className="block text-[12px] font-medium text-[#475569] mb-1">
              Source or speaker name
            </label>
            <input
              id="new-speaker"
              type="text"
              value={newSpeaker}
              onChange={(e) => setNewSpeaker(e.target.value)}
              placeholder="e.g., Security Desk Log or J. Patel"
              className="w-full rounded-md border border-[#D1D5DB] bg-white px-3 py-2 text-[14px] text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
            />
          </div>
          <div>
            <label htmlFor="new-role" className="block text-[12px] font-medium text-[#475569] mb-1">
              Role
            </label>
            <select
              id="new-role"
              value={newRole}
              onChange={(e) => setNewRole(e.target.value as StatementRole)}
              className="w-full rounded-md border border-[#D1D5DB] bg-white px-3 py-2 text-[14px] text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20"
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label htmlFor="new-content" className="block text-[12px] font-medium text-[#475569] mb-1">
            Fictional statement text
          </label>
          <textarea
            id="new-content"
            rows={4}
            value={newContent}
            onChange={(e) => setNewContent(e.target.value)}
            placeholder="Paste a synthetic witness transcript, written report, or timestamped log excerpt..."
            className="w-full rounded-md border border-[#D1D5DB] bg-white px-3 py-2 text-[14px] text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
          />
        </div>
        {formError && <p className="text-[13px] text-[#B91C1C]">{formError}</p>}
        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-md border border-[#1E3A5F] bg-white px-4 py-2 text-[13px] font-medium text-[#1E3A5F] hover:bg-[#F0F4F8] cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Add statement</span>
        </button>
      </form>
    </div>
  );
}
