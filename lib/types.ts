// Core data model for the paper-learning app.

/** A structured AI-generated summary of a paper. */
export interface PaperSummary {
  tldr: string; // 한 줄 요약
  keywords: string[]; // 핵심 키워드
  contributions: string[]; // 핵심 기여
  background: string; // 배경 / 풀고자 하는 문제
  method: string; // 방법론
  results: string; // 실험 / 결과
  limitations: string; // 한계 및 향후 과제
  glossary: { term: string; definition: string }[]; // 핵심 용어 정리
}

/** A single editable note block (Notion-style). */
export interface NoteBlock {
  id: string;
  type: "text" | "heading" | "quote" | "todo" | "code";
  content: string;
  checked?: boolean; // for todo blocks
  createdAt: number;
  updatedAt: number;
}

/** A message in the AI Professor chat. */
export interface ChatMessage {
  id: string;
  role: "user" | "model";
  content: string;
  createdAt: number;
}

/** A generated infographic image (stored as a data URL). */
export interface Infographic {
  id: string;
  prompt: string;
  dataUrl: string;
  caption?: string;
  createdAt: number;
}

/** A multiple-choice quiz question. */
export interface QuizQuestion {
  question: string;
  options: string[];
  answerIndex: number;
  explanation: string;
}

/** A flashcard for spaced study. */
export interface Flashcard {
  front: string;
  back: string;
}

/** A paper the user has uploaded. */
export interface Paper {
  id: string;
  title: string;
  fileName: string;
  pageCount: number;
  charCount: number;
  rawText: string; // extracted full text
  summary: PaperSummary | null;
  summaryError?: string | null;
  notes: NoteBlock[];
  chat: ChatMessage[];
  infographics: Infographic[];
  quiz: QuizQuestion[];
  flashcards: Flashcard[];
  createdAt: number;
  updatedAt: number;
}

/** App-wide settings, persisted locally. */
export interface Settings {
  geminiApiKey: string;
  geminiModel: string; // 요약·퀴즈·플래시카드 등 구조적 생성
  chatModel: string; // AI 교수님 채팅
  imageModel: string; // 인포그래픽 이미지 생성
}

export const DEFAULT_SETTINGS: Settings = {
  geminiApiKey: "",
  geminiModel: "gemini-3.1-flash-lite",
  chatModel: "gemini-3.1-flash-lite",
  imageModel: "gemini-3.1-flash-image",
};

/** Models that Google has retired / renamed; map them to a current replacement. */
export const DEPRECATED_MODELS: Record<string, string> = {
  "gemini-2.0-flash": "gemini-3.1-flash-lite",
  "gemini-2.0-flash-lite": "gemini-3.1-flash-lite",
  "gemini-1.5-flash": "gemini-3.1-flash-lite",
  "gemini-1.5-pro": "gemini-3.1-flash-lite",
  "gemini-3.1-flash": "gemini-3.1-flash-lite",
  "gemini-flash-latest": "gemini-3.1-flash-lite",
  "gemini-flash-lite-latest": "gemini-3.1-flash-lite",
};

/** Backfill older stored papers that lack newer fields. */
export function normalizePaper(p: Partial<Paper>): Paper {
  return {
    chat: [],
    infographics: [],
    quiz: [],
    flashcards: [],
    notes: [],
    summary: null,
    ...p,
  } as Paper;
}
