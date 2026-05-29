"use client";

import { useEffect, useState } from "react";
import { summarizePaper } from "@/lib/gemini";
import { genId, loadPaper, loadSettings, upsertPaper } from "@/lib/storage";
import type {
  Flashcard,
  Infographic,
  NoteBlock,
  Paper,
  QuizQuestion,
} from "@/lib/types";
import AskBox from "./AskBox";
import InfographicStudio from "./InfographicStudio";
import NoteEditor from "./NoteEditor";
import ProfessorChat from "./ProfessorChat";
import StudyTools from "./StudyTools";
import SummaryView from "./SummaryView";

type Tab = "summary" | "professor" | "infographic" | "study" | "notes" | "raw";

const TABS: { key: Tab; label: string; icon: string }[] = [
  { key: "summary", label: "AI 요약", icon: "✨" },
  { key: "professor", label: "AI 교수님", icon: "🎓" },
  { key: "infographic", label: "인포그래픽", icon: "🎨" },
  { key: "study", label: "학습 도구", icon: "🧠" },
  { key: "notes", label: "내 노트", icon: "📝" },
  { key: "raw", label: "원문", icon: "📄" },
];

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
      persist({ ...paper, summaryError: "Gemini API 키가 없습니다. 오른쪽 위 설정에서 입력해 주세요." });
      return;
    }
    setSummarizing(true);
    persist({ ...paper, summaryError: null });
    try {
      const summary = await summarizePaper(geminiApiKey, geminiModel, paper.title, paper.rawText);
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
    const block: NoteBlock = { id: genId(), type: "text", content: text, createdAt: now, updatedAt: now };
    persist({ ...paper, notes: [...paper.notes, block] });
    setTab("notes");
  }

  if (paper === undefined) {
    return <div className="p-10 text-ink-light">불러오는 중…</div>;
  }
  if (paper === null) {
    return (
      <div className="p-10">
        <p className="text-ink-light">논문을 찾을 수 없습니다. 삭제되었을 수 있어요.</p>
      </div>
    );
  }
  const p = paper;

  const counts: Partial<Record<Tab, number>> = {
    professor: p.chat.length,
    infographic: p.infographics.length,
    notes: p.notes.length,
  };

  return (
    <div>
      {/* Header */}
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/80 backdrop-blur-md">
        <div className="mx-auto max-w-4xl px-8 pt-6">
          <input
            value={p.title}
            onChange={(e) => persist({ ...p, title: e.target.value })}
            className="w-full bg-transparent text-2xl font-bold tracking-tight text-slate-900 outline-none placeholder:text-slate-300"
            placeholder="논문 제목"
          />
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
            <span>{p.fileName}</span>
            <span>·</span>
            <span>{p.pageCount}페이지</span>
            <span>·</span>
            <span>{p.charCount.toLocaleString()}자</span>
            <span>·</span>
            <span>업로드 {new Date(p.createdAt).toLocaleDateString("ko-KR")}</span>
          </p>

          {/* Tabs */}
          <nav className="mt-4 flex gap-1 overflow-x-auto">
            {TABS.map((t) => {
              const active = tab === t.key;
              const c = counts[t.key];
              return (
                <button
                  key={t.key}
                  onClick={() => setTab(t.key)}
                  className={`flex shrink-0 items-center gap-1.5 rounded-t-lg border-b-2 px-3.5 py-2.5 text-sm font-medium transition ${
                    active
                      ? "border-indigo-600 text-indigo-700"
                      : "border-transparent text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <span>{t.icon}</span>
                  <span>{t.label}</span>
                  {c ? (
                    <span className="rounded-full bg-slate-100 px-1.5 text-[11px] text-slate-500">
                      {c}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Body */}
      <div className="mx-auto max-w-4xl animate-fade-up px-8 py-8">
        {tab === "summary" && (
          <div>
            {p.summary ? (
              <>
                <div className="mb-4 flex justify-end">
                  <button
                    onClick={runSummary}
                    disabled={summarizing}
                    className="text-xs text-slate-400 hover:text-indigo-600 disabled:opacity-50"
                  >
                    {summarizing ? "다시 생성 중…" : "↻ 다시 정리"}
                  </button>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <SummaryView summary={p.summary} />
                </div>
              </>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
                <div className="text-3xl">✨</div>
                <p className="mt-3 text-slate-500">
                  논문을 읽고 핵심을 한눈에 보이도록 정리해 드립니다.
                </p>
                <button
                  onClick={runSummary}
                  disabled={summarizing}
                  className="mt-5 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-2.5 text-sm font-medium text-white shadow-sm transition hover:opacity-90 disabled:opacity-50"
                >
                  {summarizing ? "정리하는 중… (수십 초 소요)" : "AI로 정리하기"}
                </button>
              </div>
            )}

            {p.summaryError && (
              <p className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-600">
                {p.summaryError}
              </p>
            )}

            <div className="mt-8">
              <h3 className="mb-3 text-sm font-semibold text-slate-700">💬 빠른 질문</h3>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <AskBox paper={p} onSaveToNote={addNoteFromText} />
              </div>
            </div>
          </div>
        )}

        {tab === "professor" && (
          <ProfessorChat paper={p} onChange={(chat) => persist({ ...p, chat })} />
        )}

        {tab === "infographic" && (
          <InfographicStudio
            paper={p}
            onChange={(infographics: Infographic[]) => persist({ ...p, infographics })}
          />
        )}

        {tab === "study" && (
          <StudyTools
            paper={p}
            onChangeQuiz={(quiz: QuizQuestion[]) => persist({ ...p, quiz })}
            onChangeFlashcards={(flashcards: Flashcard[]) => persist({ ...p, flashcards })}
          />
        )}

        {tab === "notes" && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <NoteEditor notes={p.notes} onChange={(notes) => persist({ ...p, notes })} />
          </div>
        )}

        {tab === "raw" && (
          <pre className="whitespace-pre-wrap break-words rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-600 shadow-sm">
            {p.rawText}
          </pre>
        )}
      </div>
    </div>
  );
}
