export type RiskLevel = 'Low' | 'Medium' | 'High' | 'Critical';

export interface UrlSignal {
  label: string;
  severity: 'info' | 'warning' | 'danger';
  detail: string;
}

export interface UrlAnalysisResult {
  providedUrl: string | null;
  normalizedUrl: string | null;
  hostname: string | null;
  scheme: string | null;
  isHttps: boolean;
  isValidPublicUrl: boolean;
  domainRiskScore: number;
  emailDomain: string | null;
  isFreeEmailProvider: boolean;
  emailMatchesUrlDomain: boolean | null;
  signals: UrlSignal[];
}

export interface RedFlagItem {
  category: string;
  severity: 'Medium' | 'High' | 'Critical';
  evidenceQuote: string;
  explanation: string;
}

export interface DeterministicFeature {
  id: string;
  label: string;
  weight: number;
  matchedText: string;
}

export type ScanInputMode = 'text' | 'image' | 'pdf' | 'screenshot';

export type AllowedAttachmentMime =
  | 'image/png'
  | 'image/jpeg'
  | 'image/webp'
  | 'application/pdf';

export interface AttachmentInput {
  fileName: string;
  mimeType: AllowedAttachmentMime;
  base64Data: string;
  sizeBytes: number;
}

export interface AttachmentMeta {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}

export interface ScanRecord {
  id: string;
  createdAt: string;
  jobTitle: string;
  companyName: string;
  recruiterEmail: string;
  jobUrl: string;
  sourceChannel: string;
  region?: 'India' | 'Global';
  location?: string;
  inputMode?: ScanInputMode;
  attachmentMeta?: AttachmentMeta;
  riskScore: number;
  riskLevel: RiskLevel;
  confidence: number;
  scamTaxonomy: string;
  summary: string;
  recommendedAction: string;
  redFlags: RedFlagItem[];
  legitimacySignals: string[];
  deterministicFeatures: DeterministicFeature[];
  urlAnalysis: UrlAnalysisResult;
  snippet: string;
}

export interface ScanInput {
  jobTitle: string;
  companyName: string;
  recruiterEmail?: string;
  jobUrl?: string;
  sourceChannel?: string;
  region?: 'India' | 'Global';
  location?: string;
  inputMode?: ScanInputMode;
  content: string;
  attachment?: AttachmentInput;
}

export interface GroundingSource {
  title: string;
  url: string;
}

export interface CompanyVerificationRecord {
  id: string;
  createdAt: string;
  companyName: string;
  claimedDomain: string;
  recruiterEmail: string;
  region?: 'India' | 'Global';
  verificationStatus: 'Verified' | 'Caution' | 'Unverified' | 'Impersonation Risk';
  trustScore: number;
  officialDomainDetected: string | null;
  domainConsistency: string;
  summary: string;
  findings: string[];
  warningSigns: string[];
  sources: GroundingSource[];
}

export interface CompanyVerifyInput {
  companyName: string;
  claimedDomain?: string;
  recruiterEmail?: string;
}

export type ReportStatus = 'Verified Scam' | 'Under Review' | 'Community Alert';

export interface ScamReport {
  id: string;
  createdAt: string;
  companyClaimed: string;
  jobTitle: string;
  scamType: string;
  severity: 'Medium' | 'High' | 'Critical';
  status: ReportStatus;
  channel: string;
  region?: 'India' | 'Global';
  location?: string;
  domainOrContact: string;
  description: string;
  confirmations: number;
}

export interface CreateReportInput {
  companyClaimed: string;
  jobTitle: string;
  scamType: string;
  severity: 'Medium' | 'High' | 'Critical';
  channel: string;
  region?: 'India' | 'Global';
  location?: string;
  domainOrContact: string;
  description: string;
}

export interface DashboardMetrics {
  totalScans: number;
  threatsFlagged: number;
  verifiedCompanies: number;
  communityReports: number;
  averageRiskScore: number;
  riskDistribution: {
    Low: number;
    Medium: number;
    High: number;
    Critical: number;
  };
  topVectors: Array<{
    taxonomy: string;
    count: number;
  }>;
  recentScans: ScanRecord[];
  recentVerifications: CompanyVerificationRecord[];
}
