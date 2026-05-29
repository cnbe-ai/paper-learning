"use client";

import {
  DEFAULT_SETTINGS,
  DEPRECATED_MODELS,
  normalizePaper,
  type Paper,
  type Settings,
} from "./types";

const PAPERS_KEY = "pl.papers.v1";
const SETTINGS_KEY = "pl.settings.v1";

function isBrowser() {
  return typeof window !== "undefined";
}

export function genId(): string {
  if (isBrowser() && "randomUUID" in crypto) return crypto.randomUUID();
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

/* ---------------------------- Papers ---------------------------- */

export function loadPapers(): Paper[] {
  if (!isBrowser()) return [];
  try {
    const raw = localStorage.getItem(PAPERS_KEY);
    if (!raw) return [];
    const papers = (JSON.parse(raw) as Paper[]).map(normalizePaper);
    return papers.sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return [];
  }
}

export function loadPaper(id: string): Paper | null {
  return loadPapers().find((p) => p.id === id) ?? null;
}

export function savePapers(papers: Paper[]) {
  if (!isBrowser()) return;
  localStorage.setItem(PAPERS_KEY, JSON.stringify(papers));
  window.dispatchEvent(new Event("pl:papers-changed"));
}

export function upsertPaper(paper: Paper) {
  const papers = loadPapers();
  const idx = papers.findIndex((p) => p.id === paper.id);
  const next = { ...paper, updatedAt: Date.now() };
  if (idx >= 0) papers[idx] = next;
  else papers.push(next);
  savePapers(papers);
}

export function deletePaper(id: string) {
  savePapers(loadPapers().filter((p) => p.id !== id));
}

/* --------------------------- Settings --------------------------- */

export function loadSettings(): Settings {
  if (!isBrowser()) return DEFAULT_SETTINGS;
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const merged = { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<Settings>) };
    // Auto-upgrade any retired model names that were saved earlier.
    merged.geminiModel = DEPRECATED_MODELS[merged.geminiModel] ?? merged.geminiModel;
    merged.chatModel = DEPRECATED_MODELS[merged.chatModel] ?? merged.chatModel;
    merged.imageModel = DEPRECATED_MODELS[merged.imageModel] ?? merged.imageModel;
    return merged;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: Settings) {
  if (!isBrowser()) return;
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  window.dispatchEvent(new Event("pl:settings-changed"));
}
