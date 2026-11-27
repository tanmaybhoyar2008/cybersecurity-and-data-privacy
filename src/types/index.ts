export type PIICategory =
  | 'EMAIL'
  | 'PHONE'
  | 'IP_ADDRESS'
  | 'PAN'
  | 'AADHAAR'
  | 'CREDIT_CARD'
  | 'PERSON_NAME'
  | 'ADDRESS'
  | 'DATE_OF_BIRTH'
  | 'BANK_ACCOUNT'
  | 'IFSC'
  | 'PASSPORT'
  | 'EMPLOYEE_ID';

export type RedactionMode = 'full' | 'partial' | 'pseudonym';

export type ValidationStatus =
  | 'valid_format'
  | 'luhn_valid'
  | 'contextual_match'
  | 'ipv4_valid'
  | 'ipv6_valid';

export type RiskLevel = 'HIGH' | 'MEDIUM' | 'CONTEXT_DEPENDENT';

export type VerificationState =
  | 'NOT_SCANNED'
  | 'PROCESSING'
  | 'VERIFICATION_FAILED'
  | 'REVIEW_REQUIRED'
  | 'VERIFIED_WITH_WARNINGS'
  | 'VERIFIED';

export type NavigationTab =
  | 'dashboard'
  | 'scanner'
  | 'studio'
  | 'risk'
  | 'analytics'
  | 'reports'
  | 'security'
  | 'learning'
  | 'settings';

export type AppTheme = 'navy-light' | 'slate-clean' | 'midnight-vault';

export interface DetectionRuleConfig {
  enabledCategories: Record<PIICategory, boolean>;
  allowInternationalPhones: boolean;
  contextualConfidenceOnly: boolean;
}

export interface PartialMaskPreferences {
  emailPreserveDomain: boolean;
  phoneVisibleDigits: number;
  cardVisibleDigits: number;
  aadhaarVisibleDigits: number;
  panVisiblePrefix: number;
  panVisibleSuffix: number;
}

export interface AppSettings {
  theme: AppTheme;
  defaultRedactionMode: RedactionMode;
  customFullMaskLabel: string;
  partialMaskPrefs: PartialMaskPreferences;
  maxFileSizeMB: number;
  autoClearOnUnload: boolean;
  neutralizeCsvFormulas: boolean;
  rules: DetectionRuleConfig;
}

export interface Detection {
  id: string;
  category: PIICategory;
  value: string;
  normalizedValue: string;
  start: number;
  end: number;
  validationStatus: ValidationStatus;
  validationNote: string;
  riskLevel: RiskLevel;
  confidence: 'high' | 'medium' | 'contextual';
  selected: boolean;
  excluded: boolean;
  contextLabel?: string;
  csvLocation?: {
    row: number;
    col: number;
    columnName: string;
  };
}

export interface ScanMetrics {
  durationMs: number;
  rejectedCardCandidatesCount: number;
  totalCharacters: number;
  scannedAt: string;
}

export interface ScanResult {
  detections: Detection[];
  metrics: ScanMetrics;
  inputHash: string;
  configHash: string;
  error?: string;
}

export interface RedactionSpan {
  detectionId: string;
  category: PIICategory;
  originalStart: number;
  originalEnd: number;
  sanitizedStart: number;
  sanitizedEnd: number;
  replacement: string;
  mode: RedactionMode;
}

export interface RedactionResult {
  sanitizedText: string;
  spans: RedactionSpan[];
  redactedCount: number;
  pseudonymCounters: Record<PIICategory, number>;
  pseudonymMappingCount: number;
}

export interface CsvDocumentData {
  headers: string[];
  rows: string[][];
  delimiter: string;
  newline: '\n' | '\r\n';
  hasHeader: boolean;
  originalRowCount: number;
  originalColCount: number;
  malformedRows: number[];
}

export interface UploadedFileMeta {
  fileName: string;
  fileType: 'txt' | 'csv';
  fileSizeBytes: number;
  encoding: string;
  loadedAt: string;
  csvData?: CsvDocumentData;
}

export interface VerificationCheckItem {
  id: string;
  label: string;
  passed: boolean;
  severity: 'critical' | 'warning' | 'info';
  detail: string;
}

export interface VerificationReport {
  state: VerificationState;
  checkedAt: string;
  canExport: boolean;
  remainingDetections: Detection[];
  remainingCount: number;
  unresolvedSelectedCount: number;
  staleReason?: string;
  csvIntegrityPassed: boolean;
  checks: VerificationCheckItem[];
  summaryMessage: string;
}

export interface AuditReportData {
  reportId: string;
  generatedAt: string;
  documentFilename: string;
  fileType: 'txt' | 'csv' | 'raw-text';
  totalDetectedEntities: number;
  uniqueDetectedValuesCount: number;
  countsByCategory: Record<PIICategory, number>;
  redactionsApplied: number;
  excludedCount: number;
  selectedRedactionMode: RedactionMode;
  verificationStatus: VerificationState;
  remainingDetectablePiiCount: number;
  rejectedCardCandidatesCount: number;
  csvFormulaCellsNeutralized: number;
  processingErrors: string[];
  fileIntegrityResult: string;
  disclaimer: string;
}

export interface UserSessionProfile {
  displayName: string;
  maskedPhone: string;
  sessionId: string;
  sessionFingerprint: string;
  authenticatedAt: string;
}

export interface RedactionHistoryEntry {
  excludedIds: string[];
  selectedIds: string[];
  mode: RedactionMode;
  customLabel: string;
  timestamp: number;
}
