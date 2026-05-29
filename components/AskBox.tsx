"use client";

import { useState } from "react";
import { askAboutPaper } from "@/lib/gemini";
import { loadSettings } from "@/lib/storage";
import type { Paper } from "@/lib/types";
import Markdown from "./Markdown";

interface QA {
  q: string;
  a: string;
}

export default function AskBox({
  paper,
  onSaveToNote,
}: {
  paper: Paper;
  onSaveToNote: (text: string) => void;
}) {
  const [question, setQuestion] = useState("");
  const [history, setHistory] = useState<QA[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function ask() {
    const q = question.trim();
    if (!q || loading) return;
    setError(null);
    setLoading(true);
    try {
      const { geminiApiKey, geminiModel } = loadSettings();
      const a = await askAboutPaper(geminiApiKey, geminiModel, paper.title, paper.rawText, q);
      setHistory((h) => [{ q, a }, ...h]);
      setQuestion("");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="flex gap-2">
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && ask()}
          placeholder="이 논문에 대해 무엇이든 물어보세요…"
          className="flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-accent"
        />
        <button
          onClick={ask}
          disabled={loading}
          className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent/90 disabled:opacity-50"
        >
          {loading ? "생각 중…" : "질문"}
        </button>
      </div>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}

      <div className="mt-4 space-y-4">
        {history.map((qa, i) => (
          <div key={i} className="rounded-lg border border-gray-100 bg-canvas p-3">
            <p className="text-sm font-semibold text-ink">Q. {qa.q}</p>
            <div className="mt-2">
              <Markdown>{qa.a}</Markdown>
            </div>
            <button
              onClick={() => onSaveToNote(`**Q. ${qa.q}**\n\n${qa.a}`)}
              className="mt-2 text-xs text-accent hover:underline"
            >
              + 노트에 저장
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
