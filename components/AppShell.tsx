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
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar */}
      <aside className="flex w-72 shrink-0 flex-col border-r border-gray-200 bg-canvas">
        <div className="flex items-center justify-between px-4 py-4">
          <Link href="/" className="text-[15px] font-semibold text-ink">
            📚 논문 학습 노트
          </Link>
          <button
            onClick={() => setSettingsOpen(true)}
            title="설정"
            className="rounded-md p-1.5 text-ink-light hover:bg-gray-200"
          >
            ⚙️
          </button>
        </div>

        <div className="px-3">
          <button
            onClick={() => fileRef.current?.click()}
            className="w-full rounded-md bg-accent px-3 py-2 text-sm font-medium text-white hover:bg-accent/90"
          >
            + 새 논문 업로드
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/pdf"
            multiple
            className="hidden"
            onChange={(e) => handleFiles(e.target.files)}
          />
          {busy && <p className="mt-2 text-xs text-accent">{busy}</p>}
          {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
        </div>

        <div className="px-3 py-3">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="논문 검색…"
            className="w-full rounded-md border border-gray-200 bg-white px-3 py-1.5 text-sm outline-none focus:border-accent"
          />
        </div>

        <nav className="flex-1 overflow-y-auto px-2 pb-4">
          {filtered.length === 0 && (
            <p className="px-2 py-4 text-sm text-ink-light">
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
                className={`group flex items-center justify-between gap-2 rounded-md px-2 py-2 text-sm ${
                  active ? "bg-accent-soft text-ink" : "text-ink hover:bg-gray-100"
                }`}
              >
                <span className="line-clamp-2 flex-1">{p.title}</span>
                <button
                  onClick={(e) => handleDelete(e, p.id)}
                  title="삭제"
                  className="opacity-0 transition group-hover:opacity-100 hover:text-red-600"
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
