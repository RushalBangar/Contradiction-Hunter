export type StatementRole =
  | 'Witness'
  | 'Employee'
  | 'System Log'
  | 'Report'
  | 'Driver'
  | 'Visitor'
  | 'Official Record';

export type ClaimCategory =
  | 'time'
  | 'location'
  | 'quantity'
  | 'sequence'
  | 'presence'
  | 'condition';

export type FindingVerdict =
  | 'direct_conflict'
  | 'needs_review'
  | 'explainable_variance'
  | 'corroborated';

export type ReviewStatus =
  | 'unreviewed'
  | 'confirmed'
  | 'explainable'
  | 'dismissed';

export interface Statement {
  id: string;
  label: string;
  speaker: string;
  role: StatementRole;
  recordedAt: string;
  sourceType: 'Transcript' | 'Written Statement' | 'Automated Log' | 'Inventory Sheet' | 'Report';
  content: string;
}

export interface ExtractedClaim {
  id: string;
  statementId: string;
  category: ClaimCategory;
  subject: string;
  normalizedValue: string;
  timestampMinutes?: number | null;
  displayTime?: string;
  excerpt: string;
  confidence: 'high' | 'medium' | 'low';
}

export interface FindingComparison {
  id: string;
  title: string;
  category: ClaimCategory;
  verdict: FindingVerdict;
  statementAId: string;
  excerptA: string;
  statementBId: string;
  excerptB: string;
  summary: string;
  alternativeExplanations: string[];
  followUpQuestion: string;
  verifiedSpanA?: boolean;
  verifiedSpanB?: boolean;
  reviewStatus?: ReviewStatus;
  analystNote?: string;
}

export interface GroundTruthItem {
  id: string;
  expectedVerdict: FindingVerdict;
  category: ClaimCategory;
  statementAId: string;
  statementBId: string;
  label: string;
}

export interface CaseFile {
  id: string;
  code: string;
  title: string;
  summary: string;
  incidentDate: string;
  location: string;
  origin: 'synthetic_baseline' | 'custom_live';
  lastAnalyzedAt?: string;
  analysisMethod?: string;
  statements: Statement[];
  claims: ExtractedClaim[];
  findings: FindingComparison[];
  groundTruth?: GroundTruthItem[];
}

export type WorkspaceTab =
  | 'compare'
  | 'timeline'
  | 'claims'
  | 'statements'
  | 'benchmark';
