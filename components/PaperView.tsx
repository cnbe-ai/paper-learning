"use client";

import { useEffect, useState } from "react";
import { summarizePaper } from "@/lib/gemini";
import { genId, loadPaper, loadSettings, upsertPaper } from "@/lib/storage";
import type { NoteBlock, Paper } from "@/lib/types";
import AskBox from "./AskBox";
import NoteEditor from "./NoteEditor";
import SummaryView from "./SummaryView";

type Tab = "summary" | "notes" | "raw";

export default function PaperView({ id }: { id: string }) {
  const [paper, setPaper] = useState<Paper | null | undefined>(undefined);
  const [tab, setTab] = useState<Tab>("summary");
  const [summarizing, setSummarizing] = useState(false);

  useEffect(() => {
    setPaper(loadPaper(id));
  }, [id]);

  function persist(next: Paper) {
    setPaper(next);
    upsertPaper(next);
  }

  async function runSummary() {
    if (!paper || summarizing) return;
    const { geminiApiKey, geminiModel } = loadSettings();
    if (!geminiApiKey) {
      persist({ ...paper, summaryError: "Gemini API 키가 없습니다. 왼쪽 위 ⚙️ 설정에서 입력해 주세요." });
      return;
    }
    setSummarizing(true);
    persist({ ...paper, summaryError: null });
    try {
      const summary = await summarizePaper(
        geminiApiKey,
        geminiModel,
        paper.title,
        paper.rawText,
      );
      persist({ ...paper, summary, summaryError: null });
    } catch (e) {
      persist({ ...paper, summaryError: (e as Error).message });
    } finally {
      setSummarizing(false);
    }
  }

  function addNoteFromText(text: string) {
    if (!paper) return;
    const now = Date.now();
    const block: NoteBlock = {
      id: genId(),
      type: "text",
      content: text,
      createdAt: now,
      updatedAt: now,
    };
    persist({ ...paper, notes: [...paper.notes, block] });
    setTab("notes");
  }

  if (paper === undefined) {
    return <div className="p-8 text-ink-light">불러오는 중…</div>;
  }
  if (paper === null) {
    return (
      <div className="p-8">
        <p className="text-ink-light">논문을 찾을 수 없습니다. 삭제되었을 수 있어요.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-8 py-8">
      <input
        value={paper.title}
        onChange={(e) => persist({ ...paper, title: e.target.value })}
        className="w-full bg-transparent text-2xl font-bold text-ink outline-none"
      />
      <p className="mt-1 text-xs text-ink-light">
        {paper.fileName} · {paper.pageCount}페이지 · {paper.charCount.toLocaleString()}자 ·
        업로드 {new Date(paper.createdAt).toLocaleDateString("ko-KR")}
      </p>

      {/* Tabs */}
      <div className="mt-5 flex gap-1 border-b border-gray-200">
        {([
          ["summary", "✨ AI 요약"],
          ["notes", `📝 내 노트${paper.notes.length ? ` (${paper.notes.length})` : ""}`],
          ["raw", "📄 원문"],
        ] as [Tab, string][]).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium ${
              tab === key
                ? "border-accent text-accent"
                : "border-transparent text-ink-light hover:text-ink"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="py-6">
        {tab === "summary" && (
          <div>
            {paper.summary ? (
              <>
                <div className="mb-4 flex justify-end">
                  <button
                    onClick={runSummary}
                    disabled={summarizing}
                    className="text-xs text-ink-light hover:text-accent disabled:opacity-50"
                  >
                    {summarizing ? "다시 생성 중…" : "↻ 다시 정리"}
                  </button>
                </div>
                <SummaryView summary={paper.summary} />
              </>
            ) : (
              <div className="rounded-lg border border-dashed border-gray-300 p-8 text-center">
                <p className="text-ink-light">
                  아직 AI 요약이 없습니다. 버튼을 누르면 논문을 읽고 깔끔하게 정리해 드려요.
                </p>
                <button
                  onClick={runSummary}
                  disabled={summarizing}
                  className="mt-4 rounded-md bg-accent px-5 py-2.5 text-sm font-medium text-white hover:bg-accent/90 disabled:opacity-50"
                >
                  {summarizing ? "정리하는 중… (수십 초 소요)" : "✨ AI로 정리하기"}
                </button>
              </div>
            )}

            {paper.summaryError && (
              <p className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">
                {paper.summaryError}
              </p>
            )}

            <div className="mt-8 border-t border-gray-100 pt-6">
              <h3 className="mb-3 text-sm font-semibold text-ink">💬 논문에게 질문하기</h3>
              <AskBox paper={paper} onSaveToNote={addNoteFromText} />
            </div>
          </div>
        )}

        {tab === "notes" && (
          <NoteEditor
            notes={paper.notes}
            onChange={(notes) => persist({ ...paper, notes })}
          />
        )}

        {tab === "raw" && (
          <pre className="whitespace-pre-wrap break-words rounded-lg bg-canvas p-4 text-sm leading-relaxed text-ink-light">
            {paper.rawText}
          </pre>
        )}
      </div>
    </div>
  );
}
