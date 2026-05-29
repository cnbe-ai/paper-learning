"use client";

import type { PaperSummary } from "./types";

const ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models";

// Papers can be long; cap the text we send to keep requests fast and within limits.
const MAX_CHARS = 60_000;

function clip(text: string): string {
  if (text.length <= MAX_CHARS) return text;
  const head = text.slice(0, MAX_CHARS * 0.7);
  const tail = text.slice(-MAX_CHARS * 0.3);
  return `${head}\n\n...[중략]...\n\n${tail}`;
}

interface GeminiError {
  error?: { message?: string; status?: string };
}

async function callGemini(
  apiKey: string,
  model: string,
  prompt: string,
  generationConfig: Record<string, unknown>,
): Promise<string> {
  if (!apiKey) {
    throw new Error("Gemini API 키가 설정되지 않았습니다. 설정에서 키를 입력해 주세요.");
  }

  const res = await fetch(
    `${ENDPOINT}/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig,
      }),
    },
  );

  if (!res.ok) {
    let message = `Gemini 요청 실패 (HTTP ${res.status})`;
    try {
      const body = (await res.json()) as GeminiError;
      if (body.error?.message) message = body.error.message;
    } catch {
      // ignore parse errors
    }
    throw new Error(message);
  }

  const data = await res.json();
  const text: string | undefined =
    data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("") ??
    undefined;
  if (!text) {
    const blockReason = data?.promptFeedback?.blockReason;
    throw new Error(
      blockReason
        ? `응답이 차단되었습니다 (${blockReason}).`
        : "Gemini가 빈 응답을 반환했습니다.",
    );
  }
  return text;
}

const SUMMARY_SCHEMA = {
  type: "object",
  properties: {
    tldr: { type: "string" },
    keywords: { type: "array", items: { type: "string" } },
    contributions: { type: "array", items: { type: "string" } },
    background: { type: "string" },
    method: { type: "string" },
    results: { type: "string" },
    limitations: { type: "string" },
    glossary: {
      type: "array",
      items: {
        type: "object",
        properties: { term: { type: "string" }, definition: { type: "string" } },
        required: ["term", "definition"],
      },
    },
  },
  required: [
    "tldr",
    "keywords",
    "contributions",
    "background",
    "method",
    "results",
    "limitations",
    "glossary",
  ],
};

/** Ask Gemini to read a paper's text and produce a structured Korean summary. */
export async function summarizePaper(
  apiKey: string,
  model: string,
  title: string,
  text: string,
): Promise<PaperSummary> {
  const prompt = `당신은 학술 논문을 처음 공부하는 학생에게 친절하게 설명해주는 연구 멘토입니다.
아래 논문을 읽고, 한국어로 "이해하기 쉽게" 정리해 주세요.
전문 용어는 풀어서 설명하고, 각 항목은 구체적이고 자연스러운 문장으로 작성하세요.
마크다운 문법(굵게, 목록 등)을 본문 문자열 안에서 적절히 사용해도 됩니다.

[제목]
${title}

[본문]
${clip(text)}

요구사항:
- tldr: 이 논문을 한 문장으로 요약
- keywords: 핵심 키워드 5~8개
- contributions: 이 논문의 핵심 기여를 항목별로
- background: 어떤 배경에서, 어떤 문제를 풀려고 했는지
- method: 제안한 방법/접근을 단계적으로 설명
- results: 실험 설정과 주요 결과
- limitations: 한계점과 향후 연구 방향
- glossary: 이 논문을 이해하는 데 꼭 필요한 용어와 쉬운 정의`;

  const raw = await callGemini(apiKey, model, prompt, {
    responseMimeType: "application/json",
    responseSchema: SUMMARY_SCHEMA,
    temperature: 0.3,
  });

  try {
    return JSON.parse(raw) as PaperSummary;
  } catch {
    throw new Error("AI 응답을 해석하지 못했습니다. 다시 시도해 주세요.");
  }
}

/** Free-form Q&A grounded in the paper's text. */
export async function askAboutPaper(
  apiKey: string,
  model: string,
  title: string,
  text: string,
  question: string,
): Promise<string> {
  const prompt = `다음 논문 내용을 근거로 질문에 한국어로 친절하고 정확하게 답해 주세요.
논문에 없는 내용은 추측하지 말고, 모르면 모른다고 답하세요.

[논문 제목] ${title}

[논문 본문]
${clip(text)}

[질문]
${question}`;

  return callGemini(apiKey, model, prompt, { temperature: 0.4 });
}
