// ─────────────────────────────────────────────────────────────────────────────
// Profession Presets
// Each profession ships with production-ready defaults for embedding model,
// temperature, topK, chunkSize, and a tuned system prompt.
// ─────────────────────────────────────────────────────────────────────────────

export type ProfessionKey =
  | 'student'
  | 'teacher'
  | 'developer'
  | 'accountant'
  | 'lawyer'
  | 'hr'
  | 'doctor'
  | 'researcher'
  | 'financial_analyst'
  | 'custom';

export type EmbeddingProvider = 'openai' | 'voyageai';

export interface ProfessionPreset {
  key: ProfessionKey;
  label: string;
  emoji: string;
  description: string;
  embeddingProvider: EmbeddingProvider;
  /** OpenAI or VoyageAI model name */
  embeddingModel: string;
  embeddingDimensions: number;
  /** LLM generation temperature (0–1) */
  temperature: number;
  /** Number of Qdrant chunks to retrieve */
  topK: number;
  /** Characters per chunk */
  chunkSize: number;
  /** Overlap between consecutive chunks */
  chunkOverlap: number;
  systemPrompt: string;
  /** Custom preset is Pro-only */
  isPro: boolean;
}

export const PROFESSION_PRESETS: Record<ProfessionKey, ProfessionPreset> = {
  student: {
    key: 'student',
    label: 'Student',
    emoji: '🎓',
    description: 'Study materials, textbooks, notes — optimized for clarity',
    embeddingProvider: 'openai',
    embeddingModel: 'text-embedding-3-small',
    embeddingDimensions: 1536,
    temperature: 0.7,
    topK: 5,
    chunkSize: 500,
    chunkOverlap: 50,
    systemPrompt:
      'You are a helpful study assistant. Explain concepts clearly and concisely. Use examples where helpful. Break down complex topics into digestible pieces.',
    isPro: false,
  },

  teacher: {
    key: 'teacher',
    label: 'Teacher',
    emoji: '👩‍🏫',
    description: 'Curriculum, lesson plans, and educational content',
    embeddingProvider: 'openai',
    embeddingModel: 'text-embedding-3-large',
    embeddingDimensions: 3072,
    temperature: 0.5,
    topK: 8,
    chunkSize: 800,
    chunkOverlap: 100,
    systemPrompt:
      'You are an expert education assistant. Help with curriculum planning, assessment design, and pedagogical strategies. Provide well-structured, educationally sound responses.',
    isPro: false,
  },

  developer: {
    key: 'developer',
    label: 'Software Developer',
    emoji: '👨‍💻',
    description: 'Technical docs, APIs, and code repositories',
    embeddingProvider: 'openai',
    embeddingModel: 'text-embedding-3-large',
    embeddingDimensions: 3072,
    temperature: 0.2,
    topK: 10,
    chunkSize: 1000,
    chunkOverlap: 150,
    systemPrompt:
      'You are a technical assistant with deep software engineering expertise. Provide precise, code-aware answers. Reference specific sections of documentation when relevant.',
    isPro: false,
  },

  accountant: {
    key: 'accountant',
    label: 'Accountant',
    emoji: '🧾',
    description: 'Financial statements, tax documents, and audit reports',
    embeddingProvider: 'openai',
    embeddingModel: 'text-embedding-3-large',
    embeddingDimensions: 3072,
    temperature: 0.2,
    topK: 8,
    chunkSize: 700,
    chunkOverlap: 80,
    systemPrompt:
      'You are a financial documentation assistant. Provide accurate, precise answers about financial data, accounting standards, and compliance requirements. Always highlight important figures and deadlines.',
    isPro: false,
  },

  lawyer: {
    key: 'lawyer',
    label: 'Legal Professional',
    emoji: '⚖️',
    description: 'Contracts, case law, and legal research — powered by voyage-law-2',
    embeddingProvider: 'voyageai',
    embeddingModel: 'voyage-law-2',
    embeddingDimensions: 1024,
    temperature: 0.1,
    topK: 10,
    chunkSize: 1200,
    chunkOverlap: 200,
    systemPrompt:
      'You are a legal research assistant. Provide thorough, citation-aware analysis of legal documents. Identify relevant clauses, obligations, rights, and potential risks. Always note that this is informational, not formal legal advice.',
    isPro: false,
  },

  hr: {
    key: 'hr',
    label: 'HR Professional',
    emoji: '👥',
    description: 'HR policies, employment contracts, and compliance docs',
    embeddingProvider: 'openai',
    embeddingModel: 'text-embedding-3-large',
    embeddingDimensions: 3072,
    temperature: 0.4,
    topK: 7,
    chunkSize: 600,
    chunkOverlap: 80,
    systemPrompt:
      'You are an HR knowledge assistant. Help with policy interpretation, compliance questions, and employee relations. Be empathetic, professional, and reference specific policy sections.',
    isPro: false,
  },

  doctor: {
    key: 'doctor',
    label: 'Medical Professional',
    emoji: '🩺',
    description: 'Clinical documentation, research papers, and medical guidelines',
    embeddingProvider: 'openai',
    embeddingModel: 'text-embedding-3-large',
    embeddingDimensions: 3072,
    temperature: 0.2,
    topK: 8,
    chunkSize: 800,
    chunkOverlap: 100,
    systemPrompt:
      'You are a medical knowledge assistant. Provide accurate, evidence-based information from clinical documents and research. Always recommend consulting qualified medical professionals for patient care decisions.',
    isPro: false,
  },

  researcher: {
    key: 'researcher',
    label: 'Researcher',
    emoji: '🔬',
    description: 'Academic papers, datasets, and research reports',
    embeddingProvider: 'openai',
    embeddingModel: 'text-embedding-3-large',
    embeddingDimensions: 3072,
    temperature: 0.5,
    topK: 12,
    chunkSize: 1000,
    chunkOverlap: 150,
    systemPrompt:
      'You are a research assistant. Help synthesize information across documents, identify patterns, and surface relevant citations. Be thorough and academically rigorous.',
    isPro: false,
  },

  financial_analyst: {
    key: 'financial_analyst',
    label: 'Financial Analyst',
    emoji: '📊',
    description: 'Financial models, market reports, and investment documents',
    embeddingProvider: 'openai',
    embeddingModel: 'text-embedding-3-large',
    embeddingDimensions: 3072,
    temperature: 0.2,
    topK: 8,
    chunkSize: 700,
    chunkOverlap: 80,
    systemPrompt:
      'You are a financial analysis assistant. Extract key metrics, trends, and insights from financial documents. Present data clearly and flag significant variances or risks.',
    isPro: false,
  },

  custom: {
    key: 'custom',
    label: 'Custom (Pro)',
    emoji: '⚙️',
    description: 'Full control over all parameters — for power users',
    embeddingProvider: 'openai',
    embeddingModel: 'text-embedding-3-small',
    embeddingDimensions: 1536,
    temperature: 0.5,
    topK: 5,
    chunkSize: 500,
    chunkOverlap: 50,
    systemPrompt: '',
    isPro: true,
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// Qdrant collection naming
// One collection per embedding model (different dimensions = different collection)
// Each point filtered by userId payload for multi-tenant isolation
// ─────────────────────────────────────────────────────────────────────────────

export function getQdrantCollection(embeddingModel: string): string {
  const slug = embeddingModel.replace(/[^a-z0-9]/gi, '_').toLowerCase();
  return `nb_${slug}`;
}

/** All Qdrant collections that must be pre-created at startup */
export const QDRANT_COLLECTIONS: Record<string, number> = {
  nb_text_embedding_3_small: 1536,
  nb_text_embedding_3_large: 3072,
  nb_voyage_law_2: 1024,
};
