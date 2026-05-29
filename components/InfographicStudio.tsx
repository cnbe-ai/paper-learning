"use client";

import { useState } from "react";
import { generateInfographic } from "@/lib/gemini";
import { genId, loadSettings } from "@/lib/storage";
import type { Infographic, Paper, PaperSummary } from "@/lib/types";

const STYLES = [
  { id: "infographic poster", label: "인포그래픽 포스터" },
  { id: "concept diagram / flowchart", label: "개념 다이어그램" },
  { id: "mind map", label: "마인드맵" },
  { id: "comparison chart", label: "비교 차트" },
];

function summaryContext(paper: Paper): string {
  const s: PaperSummary | null = paper.summary;
  if (s) {
    return [
      `TL;DR: ${s.tldr}`,
      `Keywords: ${s.keywords?.join(", ")}`,
      `Contributions: ${s.contributions?.join(" / ")}`,
      `Method: ${s.method}`,
      `Results: ${s.results}`,
    ].join("\n");
  }
  return paper.rawText;
}

export default function InfographicStudio({
  paper,
  onChange,
}: {
  paper: Paper;
  onChange: (items: Infographic[]) => void;
}) {
  const [style, setStyle] = useState(STYLES[0].id);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function generate() {
    if (loading) return;
    setError(null);
    setLoading(true);
    try {
      const { geminiApiKey, imageModel } = loadSettings();
      const { dataUrl, note } = await generateInfographic(
        geminiApiKey,
        imageModel,
        paper.title,
        summaryContext(paper),
        style,
      );
      const item: Infographic = {
        id: genId(),
        prompt: STYLES.find((s) => s.id === style)?.label ?? style,
        dataUrl,
        caption: note || undefined,
        createdAt: Date.now(),
      };
      onChange([item, ...paper.infographics]);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  function remove(id: string) {
    onChange(paper.infographics.filter((i) => i.id !== id));
  }

  return (
    <div>
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="text-sm font-semibold text-slate-800">🎨 인포그래픽 생성</h3>
        <p className="mt-1 text-sm text-slate-500">
          논문의 핵심을 한눈에 보이는 이미지로 시각화합니다.
          {!paper.summary && " (먼저 AI 요약을 생성하면 더 정확해집니다.)"}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {STYLES.map((s) => (
            <button
              key={s.id}
              onClick={() => setStyle(s.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                style === s.id
                  ? "bg-indigo-600 text-white"
                  : "border border-slate-200 text-slate-600 hover:border-indigo-300"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        <button
          onClick={generate}
          disabled={loading}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:opacity-90 disabled:opacity-50"
        >
          {loading ? "이미지 생성 중… (수십 초)" : "✨ 인포그래픽 만들기"}
        </button>
        {error && <p className="mt-3 text-sm text-rose-500">{error}</p>}
      </div>

      {paper.infographics.length > 0 && (
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          {paper.infographics.map((img) => (
            <figure
              key={img.id}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img.dataUrl} alt={img.prompt} className="w-full" />
              <figcaption className="flex items-center justify-between gap-2 px-4 py-3">
                <span className="text-xs text-slate-500">
                  {img.prompt} · {new Date(img.createdAt).toLocaleDateString("ko-KR")}
                </span>
                <span className="flex gap-3">
                  <a
                    href={img.dataUrl}
                    download={`infographic-${img.id}.png`}
                    className="text-xs text-indigo-600 hover:underline"
                  >
                    다운로드
                  </a>
                  <button
                    onClick={() => remove(img.id)}
                    className="text-xs text-slate-400 hover:text-rose-500"
                  >
                    삭제
                  </button>
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      )}
    </div>
  );
}
