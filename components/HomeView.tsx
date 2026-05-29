"use client";

import { useEffect, useState } from "react";
import { loadPapers, loadSettings } from "@/lib/storage";

export default function HomeView() {
  const [count, setCount] = useState(0);
  const [hasKey, setHasKey] = useState(true);

  useEffect(() => {
    setCount(loadPapers().length);
    setHasKey(Boolean(loadSettings().geminiApiKey));
  }, []);

  return (
    <div className="mx-auto flex min-h-full max-w-3xl flex-col justify-center px-8 py-16">
      <h1 className="text-3xl font-bold text-ink">PDF 논문, 쉽게 이해하고 계속 기록하세요</h1>
      <p className="mt-3 text-ink-light">
        논문 PDF를 업로드하면 AI가 핵심을 깔끔하게 정리해 주고, 노션처럼 자유롭게
        나만의 학습 노트를 이어서 작성할 수 있습니다.
      </p>

      {!hasKey && (
        <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          AI 요약 기능을 쓰려면 왼쪽 위 <b>⚙️ 설정</b>에서 Gemini API 키를 먼저
          입력해 주세요. (키 없이도 업로드·노트 작성은 가능합니다.)
        </div>
      )}

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {[
          { icon: "📄", title: "1. 업로드", desc: "왼쪽 ‘새 논문 업로드’로 PDF를 올리면 텍스트를 자동 추출합니다." },
          { icon: "✨", title: "2. AI 정리", desc: "한 줄 요약·기여·방법론·결과·용어까지 구조적으로 정리해 줍니다." },
          { icon: "📝", title: "3. 기록", desc: "블록 단위 노트로 떠오르는 생각을 계속 이어서 적을 수 있어요." },
        ].map((c) => (
          <div key={c.title} className="rounded-lg border border-gray-200 bg-paper p-4">
            <div className="text-2xl">{c.icon}</div>
            <div className="mt-2 font-semibold text-ink">{c.title}</div>
            <p className="mt-1 text-sm text-ink-light">{c.desc}</p>
          </div>
        ))}
      </div>

      <p className="mt-10 text-sm text-ink-light">
        {count > 0
          ? `현재 ${count}개의 논문이 저장되어 있습니다. 왼쪽 목록에서 선택하세요.`
          : "왼쪽의 ‘+ 새 논문 업로드’ 버튼으로 시작해 보세요."}
      </p>
    </div>
  );
}
