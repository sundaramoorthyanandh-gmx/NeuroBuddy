export type DocumentStatus = 'pending' | 'processing' | 'completed' | 'failed';

export type SupportedFileType =
  | 'pdf'
  | 'txt'
  | 'ppt'
  | 'pptx'
  | 'xlsx'
  | 'xls'
  | 'docx'
  | 'doc'
  | 'csv';

export const SUPPORTED_MIME_TYPES: Record<string, SupportedFileType> = {
  'application/pdf': 'pdf',
  'text/plain': 'txt',
  'text/csv': 'csv',
  'application/vnd.ms-powerpoint': 'ppt',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'pptx',
  'application/vnd.ms-excel': 'xls',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
  'application/msword': 'doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
};

export const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB

// ─────────────────────────────────────────────────────────────────────────────
// Output from the Python Parser
// ─────────────────────────────────────────────────────────────────────────────

export interface ParsedDocument {
  markdownContent: string;
  metadata: DocumentMetadata;
}

export interface DocumentMetadata {
  filename: string;
  fileType: SupportedFileType;
  pageCount?: number;
  wordCount: number;
  extractedDates: ExtractedDate[];
  extractedNumbers: ExtractedNumber[];
  extractedEntities: ExtractedEntity[];
}

// ─────────────────────────────────────────────────────────────────────────────
// Entity Flags (drive proactive reminders)
// ─────────────────────────────────────────────────────────────────────────────

export interface ExtractedDate {
  raw: string;
  /** ISO 8601 */
  normalized: string;
  /** 100-char surrounding context for display */
  context: string;
  type: 'deadline' | 'event' | 'general';
}

export interface ExtractedNumber {
  raw: string;
  value: number;
  context: string;
  type: 'salary' | 'score' | 'threshold' | 'amount' | 'general';
}

export interface ExtractedEntity {
  value: string;
  type: 'policy' | 'department' | 'person' | 'organization' | 'general';
  context: string;
}
