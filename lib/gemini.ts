"use client";

import type {
  ChatMessage,
  Flashcard,
  PaperSummary,
  QuizQuestion,
} from "./types";

const ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models";

// Papers can be long; cap the text we send to keep requests fast and within limits.
const MAX_CHARS = 60_000;

function clip(text: string): string {
  if (text.length <= MAX_CHARS) return text;
  const head = text.slice(0, MAX_CHARS * 0.7);
  const tail = text.slice(-MAX_CHARS * 0.3);
  return `${head}\n\n...[중략]...\n\n${tail}`;
}

interface Part {
  text?: string;
  inlineData?: { mimeType: string; data: string };
}

interface Content {
  role: "user" | "model";
  parts: Part[];
}

interface GenerateOptions {
  contents: Content[];
  systemInstruction?: string;
  generationConfig?: Record<string, unknown>;
}

interface GeminiError {
  error?: { message?: string; status?: string };
}

/** Low-level call to the Gemini generateContent endpoint. Returns the first candidate's parts. */
async function generate(
  apiKey: string,
  model: string,
  { contents, systemInstruction, generationConfig }: GenerateOptions,
): Promise<Part[]> {
  if (!apiKey) {
    throw new Error("Gemini API 키가 설정되지 않았습니다. 설정에서 키를 입력해 주세요.");
  }

  const body: Record<string, unknown> = { contents };
  if (systemInstruction) {
    body.systemInstruction = { parts: [{ text: systemInstruction }] };
  }
  if (generationConfig) body.generationConfig = generationConfig;

  const res = await fetch(
    `${ENDPOINT}/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
  );

  if (!res.ok) {
    let message = `Gemini 요청 실패 (HTTP ${res.status})`;
    try {
      const errBody = (await res.json()) as GeminiError;
      if (errBody.error?.message) message = errBody.error.message;
    } catch {
      // ignore parse errors
    }
    throw new Error(message);
  }

  const data = await res.json();
  const parts: Part[] | undefined = data?.candidates?.[0]?.content?.parts;
  if (!parts || parts.length === 0) {
    const blockReason = data?.promptFeedback?.blockReason;
    throw new Error(
      blockReason ? `응답이 차단되었습니다 (${blockReason}).` : "Gemini가 빈 응답을 반환했습니다.",
    );
  }
  return parts;
}

function textOf(parts: Part[]): string {
  return parts.map((p) => p.text ?? "").join("");
}

function userTurn(text: string): Content {
  return { role: "user", parts: [{ text }] };
}

/* --------------------------- List models --------------------------- */

export interface ModelInfo {
  name: string; // short name, e.g. "gemini-flash-latest"
  displayName: string;
  methods: string[];
  supportsGenerate: boolean;
  supportsImage: boolean;
}

/** Fetch the models actually available to this API key. */
export async function listModels(apiKey: string): Promise<ModelInfo[]> {
  if (!apiKey) {
    throw new Error("먼저 API 키를 입력해 주세요.");
  }
  const res = await fetch(`${ENDPOINT}?pageSize=200&key=${encodeURIComponent(apiKey)}`);
  if (!res.ok) {
    let message = `모델 목록을 불러오지 못했습니다 (HTTP ${res.status})`;
    try {
      const errBody = (await res.json()) as GeminiError;
      if (errBody.error?.message) message = errBody.error.message;
    } catch {
      // ignore
    }
    throw new Error(message);
  }
  const data = await res.json();
  const models = (data?.models ?? []) as {
    name?: string;
    displayName?: string;
    supportedGenerationMethods?: string[];
  }[];

  return models
    .map((m) => {
      const short = (m.name ?? "").replace(/^models\//, "");
      const methods = m.supportedGenerationMethods ?? [];
      return {
        name: short,
        displayName: m.displayName ?? short,
        methods,
        supportsGenerate: methods.includes("generateContent"),
        supportsImage:
          /image/i.test(short) || /image/i.test(m.displayName ?? ""),
      };
    })
    .filter((m) => m.name && m.supportsGenerate)
    .sort((a, b) => a.name.localeCompare(b.name));
}

/* ----------------------------- Summary ----------------------------- */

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

  const parts = await generate(apiKey, model, {
    contents: [userTurn(prompt)],
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: SUMMARY_SCHEMA,
      temperature: 0.3,
    },
  });

  try {
    return JSON.parse(textOf(parts)) as PaperSummary;
  } catch {
    throw new Error("AI 응답을 해석하지 못했습니다. 다시 시도해 주세요.");
  }
}

/* --------------------------- Single Q&A --------------------------- */

/** Free-form one-shot Q&A grounded in the paper's text. */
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

  const parts = await generate(apiKey, model, {
    contents: [userTurn(prompt)],
    generationConfig: { temperature: 0.4 },
  });
  return textOf(parts);
}

/* ----------------------- AI Professor chat ----------------------- */

/** Multi-turn chat with an "AI Professor" persona, grounded in the paper. */
export async function chatWithProfessor(
  apiKey: string,
  model: string,
  title: string,
  text: string,
  history: ChatMessage[],
): Promise<string> {
  const systemInstruction = `당신은 친절하고 통찰력 있는 대학교수 "AI Professor"입니다.
학생이 아래 논문을 깊이 이해하도록 소크라테스식으로, 그러나 명확하게 한국어로 지도합니다.
- 항상 논문 내용을 근거로 답하고, 논문에 없으면 일반 지식임을 밝히거나 모른다고 말하세요.
- 어려운 개념은 비유와 예시로 풀어서 설명하세요.
- 답변은 너무 길지 않게, 핵심부터 말하고 필요하면 후속 질문을 제안하세요.
- 마크다운(목록, 굵게, 수식 표기 등)을 적절히 사용하세요.

[논문 제목] ${title}

[논문 본문]
${clip(text)}`;

  const contents: Content[] = history.map((m) => ({
    role: m.role,
    parts: [{ text: m.content }],
  }));

  const parts = await generate(apiKey, model, {
    contents,
    systemInstruction,
    generationConfig: { temperature: 0.6 },
  });
  return textOf(parts);
}

/* -------------------------- Infographic -------------------------- */

export interface GeneratedImage {
  dataUrl: string;
  note: string;
}

/** Generate an infographic image from the paper using an image-capable model. */
export async function generateInfographic(
  apiKey: string,
  model: string,
  title: string,
  context: string,
  style: string,
): Promise<GeneratedImage> {
  const prompt = `Create a clear, professional ${style} that visually explains the key idea of this academic paper.
Design guidance: clean modern layout, clear visual hierarchy, minimal text, readable labels, soft professional color palette, suitable for a study notebook. Avoid dense paragraphs.
All text labels in the image should be in Korean where possible.

[Paper title] ${title}

[Key content to visualize]
${clip(context).slice(0, 12_000)}`;

  const parts = await generate(apiKey, model, {
    contents: [userTurn(prompt)],
    generationConfig: { responseModalities: ["TEXT", "IMAGE"] },
  });

  const imagePart = parts.find((p) => p.inlineData?.data);
  if (!imagePart?.inlineData) {
    const txt = textOf(parts).trim();
    throw new Error(
      txt
        ? `이미지를 생성하지 못했습니다. 모델 응답: ${txt.slice(0, 200)}`
        : "이미지를 생성하지 못했습니다. 이미지 생성 모델 이름을 확인해 주세요.",
    );
  }
  const { mimeType, data } = imagePart.inlineData;
  return {
    dataUrl: `data:${mimeType};base64,${data}`,
    note: textOf(parts).trim(),
  };
}

/* ----------------------------- Quiz ------------------------------ */

const QUIZ_SCHEMA = {
  type: "object",
  properties: {
    questions: {
      type: "array",
      items: {
        type: "object",
        properties: {
          question: { type: "string" },
          options: { type: "array", items: { type: "string" } },
          answerIndex: { type: "integer" },
          explanation: { type: "string" },
        },
        required: ["question", "options", "answerIndex", "explanation"],
      },
    },
  },
  required: ["questions"],
};

/** Generate multiple-choice quiz questions to test understanding of the paper. */
export async function generateQuiz(
  apiKey: string,
  model: string,
  title: string,
  text: string,
  count = 5,
): Promise<QuizQuestion[]> {
  const prompt = `다음 논문 내용을 바탕으로 학생의 이해도를 점검할 4지선다 객관식 퀴즈 ${count}문제를 한국어로 만들어 주세요.
- 단순 암기보다 개념 이해를 묻는 문제로 구성하세요.
- 각 문제는 보기(options) 4개, 정답 인덱스(answerIndex, 0부터 시작), 그리고 친절한 해설(explanation)을 포함합니다.

[논문 제목] ${title}

[논문 본문]
${clip(text)}`;

  const parts = await generate(apiKey, model, {
    contents: [userTurn(prompt)],
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: QUIZ_SCHEMA,
      temperature: 0.5,
    },
  });

  try {
    const parsed = JSON.parse(textOf(parts)) as { questions: QuizQuestion[] };
    return parsed.questions ?? [];
  } catch {
    throw new Error("퀴즈 응답을 해석하지 못했습니다. 다시 시도해 주세요.");
  }
}

/* --------------------------- Flashcards -------------------------- */

const FLASHCARD_SCHEMA = {
  type: "object",
  properties: {
    cards: {
      type: "array",
      items: {
        type: "object",
        properties: { front: { type: "string" }, back: { type: "string" } },
        required: ["front", "back"],
      },
    },
  },
  required: ["cards"],
};

/** Generate term/definition flashcards for spaced study. */
export async function generateFlashcards(
  apiKey: string,
  model: string,
  title: string,
  text: string,
  count = 8,
): Promise<Flashcard[]> {
  const prompt = `다음 논문을 공부할 때 암기하면 좋은 핵심 개념·용어 플래시카드 ${count}개를 한국어로 만들어 주세요.
- front: 용어 또는 질문 (짧게)
- back: 쉽고 정확한 설명 (2~3문장)

[논문 제목] ${title}

[논문 본문]
${clip(text)}`;

  const parts = await generate(apiKey, model, {
    contents: [userTurn(prompt)],
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: FLASHCARD_SCHEMA,
      temperature: 0.5,
    },
  });

  try {
    const parsed = JSON.parse(textOf(parts)) as { cards: Flashcard[] };
    return parsed.cards ?? [];
  } catch {
    throw new Error("플래시카드 응답을 해석하지 못했습니다. 다시 시도해 주세요.");
  }
}
