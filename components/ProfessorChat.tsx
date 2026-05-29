"use client";

import { useEffect, useRef, useState } from "react";
import { chatWithProfessor } from "@/lib/gemini";
import { genId, loadSettings } from "@/lib/storage";
import type { ChatMessage, Paper } from "@/lib/types";
import Markdown from "./Markdown";

const STARTERS = [
  "이 논문의 핵심 아이디어를 비유로 설명해 주세요.",
  "이 방법론의 가장 큰 약점은 무엇인가요?",
  "관련된 후속 연구 주제를 추천해 주세요.",
];

export default function ProfessorChat({
  paper,
  onChange,
}: {
  paper: Paper;
  onChange: (chat: ChatMessage[]) => void;
}) {
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [paper.chat.length, loading]);

  async function send(text: string) {
    const content = text.trim();
    if (!content || loading) return;
    setError(null);
    setInput("");

    const userMsg: ChatMessage = {
      id: genId(),
      role: "user",
      content,
      createdAt: Date.now(),
    };
    const nextHistory = [...paper.chat, userMsg];
    onChange(nextHistory);
    setLoading(true);

    try {
      const { geminiApiKey, chatModel } = loadSettings();
      const reply = await chatWithProfessor(
        geminiApiKey,
        chatModel,
        paper.title,
        paper.rawText,
        nextHistory,
      );
      onChange([
        ...nextHistory,
        { id: genId(), role: "model", content: reply, createdAt: Date.now() },
      ]);
    } catch (e) {
      setError((e as Error).message);
      onChange(nextHistory); // keep the user's message
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex h-[calc(100vh-15rem)] min-h-[420px] flex-col rounded-2xl border border-slate-200 bg-white shadow-sm">
      {/* header */}
      <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-3.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 text-sm font-bold text-white">
          AI
        </div>
        <div>
          <p className="text-sm font-semibold text-slate-800">AI Professor</p>
          <p className="text-xs text-slate-400">이 논문에 대해 무엇이든 물어보세요</p>
        </div>
        {paper.chat.length > 0 && (
          <button
            onClick={() => onChange([])}
            className="ml-auto text-xs text-slate-400 hover:text-rose-500"
          >
            대화 비우기
          </button>
        )}
      </div>

      {/* messages */}
      <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
        {paper.chat.length === 0 && !loading && (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <div className="text-3xl">🎓</div>
            <p className="mt-3 max-w-sm text-sm text-slate-500">
              AI 교수님이 논문을 함께 읽고 토론해 드립니다. 아래 추천 질문으로 시작해 보세요.
            </p>
            <div className="mt-4 flex flex-col gap-2">
              {STARTERS.map((s) => (
                <button
                  key={s}
                  onClick={() => send(s)}
                  className="rounded-full border border-slate-200 px-4 py-1.5 text-xs text-slate-600 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-600"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {paper.chat.map((m) => (
          <div
            key={m.id}
            className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-[14px] ${
                m.role === "user"
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-50 text-slate-800 ring-1 ring-slate-100"
              }`}
            >
              {m.role === "user" ? (
                <span className="whitespace-pre-wrap">{m.content}</span>
              ) : (
                <Markdown>{m.content}</Markdown>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="rounded-2xl bg-slate-50 px-4 py-3 ring-1 ring-slate-100">
              <span className="inline-flex gap-1">
                <Dot /> <Dot delay="0.15s" /> <Dot delay="0.3s" />
              </span>
            </div>
          </div>
        )}
      </div>

      {error && <p className="px-5 pb-1 text-xs text-rose-500">{error}</p>}

      {/* input */}
      <div className="border-t border-slate-100 p-3">
        <div className="flex items-end gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 focus-within:border-indigo-400 focus-within:ring-2 focus-within:ring-indigo-100">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send(input);
              }
            }}
            rows={1}
            placeholder="교수님께 질문하기… (Shift+Enter 줄바꿈)"
            className="max-h-32 flex-1 resize-none bg-transparent text-sm outline-none"
          />
          <button
            onClick={() => send(input)}
            disabled={loading || !input.trim()}
            className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-sm font-medium text-white transition hover:bg-indigo-700 disabled:opacity-40"
          >
            보내기
          </button>
        </div>
      </div>
    </div>
  );
}

function Dot({ delay = "0s" }: { delay?: string }) {
  return (
    <span
      className="inline-block h-2 w-2 animate-bounce rounded-full bg-slate-400"
      style={{ animationDelay: delay }}
    />
  );
}
