"use client";

import { useEffect, useState } from "react";
import { loadSettings, saveSettings } from "@/lib/storage";

export default function SettingsModal({ onClose }: { onClose: () => void }) {
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState("gemini-2.0-flash");
  const [show, setShow] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const s = loadSettings();
    setApiKey(s.geminiApiKey);
    setModel(s.geminiModel);
  }, []);

  function handleSave() {
    saveSettings({ geminiApiKey: apiKey.trim(), geminiModel: model.trim() || "gemini-2.0-flash" });
    setSaved(true);
    setTimeout(() => onClose(), 500);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-xl bg-paper p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-lg font-semibold text-ink">설정</h2>
        <p className="mt-1 text-sm text-ink-light">
          AI 요약 기능을 사용하려면 Google Gemini API 키가 필요합니다.
        </p>

        <label className="mt-5 block text-sm font-medium text-ink">Gemini API 키</label>
        <div className="mt-1 flex gap-2">
          <input
            type={show ? "text" : "password"}
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="AIza..."
            className="flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
          />
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            className="rounded-md border border-gray-300 px-3 text-sm text-ink-light hover:bg-gray-50"
          >
            {show ? "숨김" : "표시"}
          </button>
        </div>
        <p className="mt-1.5 text-xs text-ink-light">
          키는 이 브라우저에만 저장되며 서버로 전송되지 않습니다.{" "}
          <a
            href="https://aistudio.google.com/app/apikey"
            target="_blank"
            rel="noreferrer"
            className="text-accent underline"
          >
            API 키 발급받기 →
          </a>
        </p>

        <label className="mt-4 block text-sm font-medium text-ink">모델</label>
        <select
          value={model}
          onChange={(e) => setModel(e.target.value)}
          className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-accent"
        >
          <option value="gemini-2.0-flash">gemini-2.0-flash (빠름, 권장)</option>
          <option value="gemini-2.0-flash-lite">gemini-2.0-flash-lite (가장 빠름)</option>
          <option value="gemini-1.5-flash">gemini-1.5-flash</option>
          <option value="gemini-1.5-pro">gemini-1.5-pro (정확)</option>
          <option value="gemini-2.5-flash">gemini-2.5-flash</option>
          <option value="gemini-2.5-pro">gemini-2.5-pro</option>
        </select>

        <div className="mt-6 flex justify-end gap-2">
          <button
            onClick={onClose}
            className="rounded-md px-4 py-2 text-sm text-ink-light hover:bg-gray-100"
          >
            취소
          </button>
          <button
            onClick={handleSave}
            className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent/90"
          >
            {saved ? "저장됨 ✓" : "저장"}
          </button>
        </div>
      </div>
    </div>
  );
}
