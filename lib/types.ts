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
  createdAt: number;
  updatedAt: number;
}

/** App-wide settings, persisted locally. */
export interface Settings {
  geminiApiKey: string;
  geminiModel: string;
}

export const DEFAULT_SETTINGS: Settings = {
  geminiApiKey: "",
  geminiModel: "gemini-2.0-flash",
};
