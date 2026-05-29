"use client";

import { useEffect, useState } from "react";
import { loadPapers, loadSettings } from "@/lib/storage";

const FEATURES = [
  { icon: "📄", title: "PDF 업로드", desc: "논문 PDF를 올리면 텍스트를 자동 추출합니다." },
  { icon: "✨", title: "AI 요약 정리", desc: "기여·방법론·결과·용어까지 구조적으로 정리." },
  { icon: "🎓", title: "AI 교수님 채팅", desc: "논문을 근거로 깊이 있는 토론형 Q&A." },
  { icon: "🎨", title: "인포그래픽", desc: "핵심 개념을 한눈에 보이는 이미지로 시각화." },
  { icon: "🧠", title: "퀴즈 · 플래시카드", desc: "이해도 점검과 암기를 돕는 학습 도구." },
  { icon: "📝", title: "노션형 노트", desc: "블록 단위로 나만의 학습 노트를 계속 기록." },
];

export default function HomeView() {
  const [count, setCount] = useState(0);
  const [hasKey, setHasKey] = useState(true);

  useEffect(() => {
    setCount(loadPapers().length);
    setHasKey(Boolean(loadSettings().geminiApiKey));
  }, []);

  return (
    <div className="relative min-h-full overflow-hidden">
      {/* decorative gradient */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-gradient-to-b from-indigo-50 via-violet-50/40 to-transparent" />

      <div className="relative mx-auto max-w-4xl px-8 py-20">
        <div className="inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-white px-3 py-1 text-xs font-medium text-indigo-600 shadow-sm">
          <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
          AI 기반 논문 학습 워크스페이스
        </div>

        <h1 className="mt-5 text-4xl font-extrabold leading-tight tracking-tight text-slate-900">
          논문을 <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">쉽게 이해</span>하고,
          <br />
          나만의 노트로 <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">계속 기록</span>하세요
        </h1>
        <p className="mt-4 max-w-2xl text-lg text-slate-500">
          PDF 논문을 업로드하면 AI가 핵심을 깔끔하게 정리하고, 교수님과 토론하듯 질문하고,
          인포그래픽·퀴즈로 공부하며, 노션처럼 자유롭게 노트를 이어갈 수 있습니다.
        </p>

        {!hasKey && (
          <div className="mt-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            <span className="text-base">💡</span>
            <span>
              AI 기능을 쓰려면 왼쪽 위 <b>⚙️ 설정</b>에서 Gemini API 키를 먼저 입력해 주세요.
              (키 없이도 업로드·노트 작성은 가능합니다.)
            </span>
          </div>
        )}

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((c) => (
            <div
              key={c.title}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-xl">
                {c.icon}
              </div>
              <div className="mt-3 font-semibold text-slate-900">{c.title}</div>
              <p className="mt-1 text-sm text-slate-500">{c.desc}</p>
            </div>
          ))}
        </div>

        <p className="mt-12 text-sm text-slate-400">
          {count > 0
            ? `현재 ${count}개의 논문이 저장되어 있습니다. 왼쪽 라이브러리에서 선택하세요.`
            : "왼쪽의 ‘+ 새 논문 업로드’ 버튼으로 첫 논문을 추가해 보세요."}
        </p>
      </div>
    </div>
  );
}
