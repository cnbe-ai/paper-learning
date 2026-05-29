"use client";

import { useEffect, useState } from "react";
import { DEFAULT_SETTINGS } from "@/lib/types";
import { loadSettings, saveSettings } from "@/lib/storage";

export default function SettingsModal({ onClose }: { onClose: () => void }) {
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState(DEFAULT_SETTINGS.geminiModel);
  const [chatModel, setChatModel] = useState(DEFAULT_SETTINGS.chatModel);
  const [imageModel, setImageModel] = useState(DEFAULT_SETTINGS.imageModel);
  const [show, setShow] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const s = loadSettings();
    setApiKey(s.geminiApiKey);
    setModel(s.geminiModel);
    setChatModel(s.chatModel);
    setImageModel(s.imageModel);
  }, []);

  function handleSave() {
    saveSettings({
      geminiApiKey: apiKey.trim(),
      geminiModel: model.trim() || DEFAULT_SETTINGS.geminiModel,
      chatModel: chatModel.trim() || DEFAULT_SETTINGS.chatModel,
      imageModel: imageModel.trim() || DEFAULT_SETTINGS.imageModel,
    });
    setSaved(true);
    setTimeout(() => onClose(), 500);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-lg font-semibold text-slate-900">설정</h2>
        <p className="mt-1 text-sm text-slate-500">
          AI 기능을 사용하려면 Google Gemini API 키가 필요합니다.
        </p>

        <label className="mt-5 block text-sm font-medium text-slate-700">Gemini API 키</label>
        <div className="mt-1 flex gap-2">
          <input
            type={show ? "text" : "password"}
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="AIza..."
            className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
          />
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            className="rounded-lg border border-slate-300 px-3 text-sm text-slate-500 hover:bg-slate-50"
          >
            {show ? "숨김" : "표시"}
          </button>
        </div>
        <p className="mt-1.5 text-xs text-slate-400">
          키는 이 브라우저에만 저장되며 서버로 전송되지 않습니다.{" "}
          <a
            href="https://aistudio.google.com/app/apikey"
            target="_blank"
            rel="noreferrer"
            className="text-indigo-600 underline"
          >
            API 키 발급받기 →
          </a>
        </p>

        <div className="mt-5 space-y-3">
          <ModelField
            label="요약·퀴즈·카드 모델"
            hint="구조적 텍스트 생성"
            value={model}
            onChange={setModel}
            placeholder="gemini-3.1-flash"
          />
          <ModelField
            label="AI 교수님 채팅 모델"
            hint="대화형 Q&A"
            value={chatModel}
            onChange={setChatModel}
            placeholder="gemini-3.1-flash-lite"
          />
          <ModelField
            label="인포그래픽 이미지 모델"
            hint="이미지 생성"
            value={imageModel}
            onChange={setImageModel}
            placeholder="gemini-3.1-flash-image"
          />
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <button
            onClick={onClose}
            className="rounded-lg px-4 py-2 text-sm text-slate-500 hover:bg-slate-100"
          >
            취소
          </button>
          <button
            onClick={handleSave}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            {saved ? "저장됨 ✓" : "저장"}
          </button>
        </div>
      </div>
    </div>
  );
}

function ModelField({
  label,
  hint,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  hint: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <label className="text-sm font-medium text-slate-700">{label}</label>
        <span className="text-xs text-slate-400">{hint}</span>
      </div>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
      />
    </div>
  );
}
