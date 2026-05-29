"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { extractPdf } from "@/lib/pdf";
import { deletePaper, genId, loadPapers, upsertPaper } from "@/lib/storage";
import type { Paper } from "@/lib/types";
import SettingsModal from "./SettingsModal";

export default function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [papers, setPapers] = useState<Paper[]>([]);
  const [query, setQuery] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handler = () => setPapers(loadPapers());
    handler();
    window.addEventListener("pl:papers-changed", handler);
    window.addEventListener("storage", handler);
    return () => {
      window.removeEventListener("pl:papers-changed", handler);
      window.removeEventListener("storage", handler);
    };
  }, []);

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setError(null);
    for (const file of Array.from(files)) {
      if (!file.name.toLowerCase().endsWith(".pdf")) {
        setError(`${file.name}: PDF 파일만 업로드할 수 있습니다.`);
        continue;
      }
      try {
        setBusy(`"${file.name}" 분석 중…`);
        const { text, pageCount, title } = await extractPdf(file);
        if (!text.trim()) {
          setError(`${file.name}: 텍스트를 추출할 수 없습니다 (스캔본일 수 있어요).`);
          continue;
        }
        const now = Date.now();
        const paper: Paper = {
          id: genId(),
          title,
          fileName: file.name,
          pageCount,
          charCount: text.length,
          rawText: text,
          summary: null,
          notes: [],
          chat: [],
          infographics: [],
          quiz: [],
          flashcards: [],
          createdAt: now,
          updatedAt: now,
        };
        upsertPaper(paper);
        router.push(`/paper/${paper.id}`);
      } catch (e) {
        setError(`${file.name}: ${(e as Error).message}`);
      } finally {
        setBusy(null);
      }
    }
    if (fileRef.current) fileRef.current.value = "";
  }

  function handleDelete(e: React.MouseEvent, id: string) {
    e.preventDefault();
    e.stopPropagation();
    if (!confirm("이 논문과 노트를 삭제할까요?")) return;
    deletePaper(id);
    if (pathname === `/paper/${id}`) router.push("/");
  }

  const filtered = papers.filter((p) =>
    p.title.toLowerCase().includes(query.toLowerCase().trim()),
  );

  return (
    <div className="flex h-screen overflow-hidden bg-canvas">
      {/* Sidebar */}
      <aside className="flex w-[280px] shrink-0 flex-col border-r border-slate-200 bg-white">
        <div className="flex items-center justify-between px-5 py-5">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 text-sm text-white shadow-sm">
              📖
            </span>
            <span className="text-[15px] font-bold tracking-tight text-slate-900">
              논문 학습 노트
            </span>
          </Link>
          <button
            onClick={() => setSettingsOpen(true)}
            title="설정"
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            ⚙️
          </button>
        </div>

        <div className="px-4">
          <button
            onClick={() => fileRef.current?.click()}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-3 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-90"
          >
            <span className="text-base leading-none">+</span> 새 논문 업로드
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/pdf"
            multiple
            className="hidden"
            onChange={(e) => handleFiles(e.target.files)}
          />
          {busy && <p className="mt-2 text-xs font-medium text-indigo-600">{busy}</p>}
          {error && <p className="mt-2 text-xs text-rose-600">{error}</p>}
        </div>

        <div className="px-4 py-3">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="🔍 논문 검색…"
            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <div className="px-5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          내 라이브러리 {papers.length > 0 && `(${papers.length})`}
        </div>
        <nav className="flex-1 overflow-y-auto px-3 pb-4 pt-1">
          {filtered.length === 0 && (
            <p className="px-2 py-4 text-sm text-slate-400">
              {papers.length === 0
                ? "아직 업로드한 논문이 없습니다."
                : "검색 결과가 없습니다."}
            </p>
          )}
          {filtered.map((p) => {
            const active = pathname === `/paper/${p.id}`;
            return (
              <Link
                key={p.id}
                href={`/paper/${p.id}`}
                className={`group mb-0.5 flex items-start justify-between gap-2 rounded-lg px-3 py-2.5 text-sm transition ${
                  active
                    ? "bg-indigo-50 text-indigo-900 ring-1 ring-indigo-100"
                    : "text-slate-700 hover:bg-slate-100"
                }`}
              >
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 font-medium">{p.title}</span>
                  <span className="mt-0.5 block text-[11px] text-slate-400">
                    {p.pageCount}p · {new Date(p.updatedAt).toLocaleDateString("ko-KR")}
                  </span>
                </span>
                <button
                  onClick={(e) => handleDelete(e, p.id)}
                  title="삭제"
                  className="mt-0.5 text-slate-300 opacity-0 transition group-hover:opacity-100 hover:text-rose-500"
                >
                  ✕
                </button>
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-y-auto">{children}</main>

      {settingsOpen && <SettingsModal onClose={() => setSettingsOpen(false)} />}
    </div>
  );
}
