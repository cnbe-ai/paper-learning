"use client";

import { useState } from "react";
import { generateFlashcards, generateQuiz } from "@/lib/gemini";
import { loadSettings } from "@/lib/storage";
import type { Flashcard, Paper, QuizQuestion } from "@/lib/types";
import Markdown from "./Markdown";

export default function StudyTools({
  paper,
  onChangeQuiz,
  onChangeFlashcards,
}: {
  paper: Paper;
  onChangeQuiz: (q: QuizQuestion[]) => void;
  onChangeFlashcards: (f: Flashcard[]) => void;
}) {
  return (
    <div className="space-y-8">
      <QuizPanel paper={paper} onChange={onChangeQuiz} />
      <FlashcardPanel paper={paper} onChange={onChangeFlashcards} />
    </div>
  );
}

/* ------------------------------ Quiz ------------------------------ */

function QuizPanel({
  paper,
  onChange,
}: {
  paper: Paper;
  onChange: (q: QuizQuestion[]) => void;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [picked, setPicked] = useState<Record<number, number>>({});

  async function generate() {
    if (loading) return;
    setError(null);
    setLoading(true);
    setPicked({});
    try {
      const { geminiApiKey, chatModel } = loadSettings();
      const q = await generateQuiz(geminiApiKey, chatModel, paper.title, paper.rawText, 5);
      onChange(q);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  const score = Object.entries(picked).filter(
    ([i, opt]) => paper.quiz[Number(i)]?.answerIndex === opt,
  ).length;
  const answered = Object.keys(picked).length;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-slate-800">🧠 이해도 퀴즈</h3>
          <p className="mt-0.5 text-sm text-slate-500">개념 이해를 점검하는 객관식 문제</p>
        </div>
        <button
          onClick={generate}
          disabled={loading}
          className="rounded-lg border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-sm font-medium text-indigo-700 transition hover:bg-indigo-100 disabled:opacity-50"
        >
          {loading ? "생성 중…" : paper.quiz.length ? "↻ 새 퀴즈" : "퀴즈 생성"}
        </button>
      </div>
      {error && <p className="mt-3 text-sm text-rose-500">{error}</p>}

      {answered > 0 && (
        <p className="mt-3 text-sm font-medium text-indigo-700">
          점수: {score} / {paper.quiz.length}
        </p>
      )}

      <div className="mt-4 space-y-5">
        {paper.quiz.map((q, qi) => {
          const sel = picked[qi];
          const done = sel !== undefined;
          return (
            <div key={qi} className="rounded-xl border border-slate-100 p-4">
              <p className="text-sm font-medium text-slate-800">
                {qi + 1}. {q.question}
              </p>
              <div className="mt-3 space-y-2">
                {q.options.map((opt, oi) => {
                  const isAnswer = oi === q.answerIndex;
                  const isPicked = sel === oi;
                  let cls = "border-slate-200 hover:border-indigo-300";
                  if (done && isAnswer) cls = "border-emerald-400 bg-emerald-50 text-emerald-800";
                  else if (done && isPicked) cls = "border-rose-300 bg-rose-50 text-rose-700";
                  return (
                    <button
                      key={oi}
                      disabled={done}
                      onClick={() => setPicked((p) => ({ ...p, [qi]: oi }))}
                      className={`flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm transition ${cls}`}
                    >
                      <span className="font-medium text-slate-400">
                        {String.fromCharCode(65 + oi)}
                      </span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>
              {done && (
                <div className="mt-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
                  <span className="font-medium text-slate-700">해설 · </span>
                  {q.explanation}
                </div>
              )}
            </div>
          );
        })}
        {paper.quiz.length === 0 && !loading && (
          <p className="text-sm text-slate-400">아직 퀴즈가 없습니다. ‘퀴즈 생성’을 눌러보세요.</p>
        )}
      </div>
    </section>
  );
}

/* --------------------------- Flashcards --------------------------- */

function FlashcardPanel({
  paper,
  onChange,
}: {
  paper: Paper;
  onChange: (f: Flashcard[]) => void;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [flipped, setFlipped] = useState<Record<number, boolean>>({});

  async function generate() {
    if (loading) return;
    setError(null);
    setLoading(true);
    setFlipped({});
    try {
      const { geminiApiKey, chatModel } = loadSettings();
      const cards = await generateFlashcards(geminiApiKey, chatModel, paper.title, paper.rawText, 8);
      onChange(cards);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-slate-800">🃏 암기 플래시카드</h3>
          <p className="mt-0.5 text-sm text-slate-500">카드를 눌러 뒤집으며 핵심 개념을 복습</p>
        </div>
        <button
          onClick={generate}
          disabled={loading}
          className="rounded-lg border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-sm font-medium text-indigo-700 transition hover:bg-indigo-100 disabled:opacity-50"
        >
          {loading ? "생성 중…" : paper.flashcards.length ? "↻ 새 카드" : "카드 생성"}
        </button>
      </div>
      {error && <p className="mt-3 text-sm text-rose-500">{error}</p>}

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {paper.flashcards.map((c, i) => {
          const isFlipped = flipped[i];
          return (
            <button
              key={i}
              onClick={() => setFlipped((f) => ({ ...f, [i]: !f[i] }))}
              className="min-h-[120px] rounded-xl border border-slate-200 bg-gradient-to-br from-slate-50 to-white p-4 text-left transition hover:border-indigo-300 hover:shadow-sm"
            >
              <span className="text-[11px] font-semibold uppercase tracking-wide text-indigo-400">
                {isFlipped ? "설명" : "용어"}
              </span>
              <div className="mt-1 text-sm text-slate-800">
                {isFlipped ? <Markdown>{c.back}</Markdown> : <span className="font-medium">{c.front}</span>}
              </div>
            </button>
          );
        })}
        {paper.flashcards.length === 0 && !loading && (
          <p className="text-sm text-slate-400">아직 플래시카드가 없습니다. ‘카드 생성’을 눌러보세요.</p>
        )}
      </div>
    </section>
  );
}
