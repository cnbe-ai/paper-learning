"use client";

import { useEffect, useRef, useState } from "react";
import { genId } from "@/lib/storage";
import type { NoteBlock } from "@/lib/types";
import Markdown from "./Markdown";

const TYPE_LABELS: Record<NoteBlock["type"], string> = {
  text: "텍스트",
  heading: "제목",
  quote: "인용",
  todo: "할 일",
  code: "코드",
};

function newBlock(type: NoteBlock["type"] = "text"): NoteBlock {
  const now = Date.now();
  return { id: genId(), type, content: "", checked: false, createdAt: now, updatedAt: now };
}

export default function NoteEditor({
  notes,
  onChange,
}: {
  notes: NoteBlock[];
  onChange: (notes: NoteBlock[]) => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);

  function update(id: string, patch: Partial<NoteBlock>) {
    onChange(
      notes.map((b) => (b.id === id ? { ...b, ...patch, updatedAt: Date.now() } : b)),
    );
  }

  function addBlock(afterId?: string, type: NoteBlock["type"] = "text") {
    const block = newBlock(type);
    if (!afterId) {
      onChange([...notes, block]);
    } else {
      const idx = notes.findIndex((b) => b.id === afterId);
      const next = [...notes];
      next.splice(idx + 1, 0, block);
      onChange(next);
    }
    setEditingId(block.id);
  }

  function removeBlock(id: string) {
    onChange(notes.filter((b) => b.id !== id));
    setEditingId(null);
  }

  function move(id: string, dir: -1 | 1) {
    const idx = notes.findIndex((b) => b.id === id);
    const target = idx + dir;
    if (target < 0 || target >= notes.length) return;
    const next = [...notes];
    [next[idx], next[target]] = [next[target], next[idx]];
    onChange(next);
  }

  return (
    <div>
      {notes.length === 0 && (
        <button
          onClick={() => addBlock()}
          className="w-full rounded-md border border-dashed border-gray-300 px-4 py-6 text-sm text-ink-light hover:border-accent hover:text-accent"
        >
          + 첫 노트 블록 추가하기
        </button>
      )}

      <div className="space-y-1">
        {notes.map((block) => (
          <BlockRow
            key={block.id}
            block={block}
            editing={editingId === block.id}
            onStartEdit={() => setEditingId(block.id)}
            onStopEdit={() => setEditingId(null)}
            onChange={(patch) => update(block.id, patch)}
            onEnter={() => addBlock(block.id)}
            onRemove={() => removeBlock(block.id)}
            onMove={(d) => move(block.id, d)}
          />
        ))}
      </div>

      {notes.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {(Object.keys(TYPE_LABELS) as NoteBlock["type"][]).map((t) => (
            <button
              key={t}
              onClick={() => addBlock(notes[notes.length - 1]?.id, t)}
              className="rounded-md border border-gray-200 px-2.5 py-1 text-xs text-ink-light hover:border-accent hover:text-accent"
            >
              + {TYPE_LABELS[t]}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function BlockRow({
  block,
  editing,
  onStartEdit,
  onStopEdit,
  onChange,
  onEnter,
  onRemove,
  onMove,
}: {
  block: NoteBlock;
  editing: boolean;
  onStartEdit: () => void;
  onStopEdit: () => void;
  onChange: (patch: Partial<NoteBlock>) => void;
  onEnter: () => void;
  onRemove: () => void;
  onMove: (dir: -1 | 1) => void;
}) {
  const taRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (editing && taRef.current) {
      const ta = taRef.current;
      ta.focus();
      ta.setSelectionRange(ta.value.length, ta.value.length);
      autoGrow(ta);
    }
  }, [editing]);

  function autoGrow(ta: HTMLTextAreaElement) {
    ta.style.height = "auto";
    ta.style.height = `${ta.scrollHeight}px`;
  }

  const placeholder =
    block.type === "heading"
      ? "제목을 입력하세요"
      : block.type === "todo"
        ? "할 일을 입력하세요"
        : block.type === "code"
          ? "코드를 입력하세요"
          : "내용을 입력하세요. (마크다운 지원, Shift+Enter 줄바꿈)";

  return (
    <div className="group flex items-start gap-1.5">
      {/* gutter controls */}
      <div className="flex w-6 shrink-0 flex-col items-center pt-1.5 opacity-0 transition group-hover:opacity-100">
        <button onClick={() => onMove(-1)} title="위로" className="text-[10px] text-gray-400 hover:text-ink">
          ▲
        </button>
        <button onClick={() => onMove(1)} title="아래로" className="text-[10px] text-gray-400 hover:text-ink">
          ▼
        </button>
      </div>

      {block.type === "todo" && (
        <input
          type="checkbox"
          checked={block.checked ?? false}
          onChange={(e) => onChange({ checked: e.target.checked })}
          className="mt-2 h-4 w-4 shrink-0 accent-accent"
        />
      )}

      <div className="min-w-0 flex-1">
        {editing ? (
          <textarea
            ref={taRef}
            value={block.content}
            placeholder={placeholder}
            onChange={(e) => {
              onChange({ content: e.target.value });
              autoGrow(e.target);
            }}
            onBlur={onStopEdit}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && block.type !== "code") {
                e.preventDefault();
                onStopEdit();
                onEnter();
              }
              if (e.key === "Backspace" && block.content === "") {
                e.preventDefault();
                onRemove();
              }
            }}
            rows={1}
            className="w-full resize-none rounded-md bg-accent-soft/40 px-2 py-1.5 text-[15px] leading-relaxed text-ink outline-none"
          />
        ) : (
          <div
            onClick={onStartEdit}
            className="cursor-text rounded-md px-2 py-1.5 hover:bg-gray-50"
          >
            {renderBlock(block)}
          </div>
        )}
      </div>

      <button
        onClick={onRemove}
        title="삭제"
        className="mt-1.5 shrink-0 px-1 text-xs text-gray-300 opacity-0 transition group-hover:opacity-100 hover:text-red-600"
      >
        ✕
      </button>
    </div>
  );
}

function renderBlock(block: NoteBlock) {
  if (!block.content.trim()) {
    return <span className="text-sm text-gray-400">빈 블록 — 클릭해서 입력</span>;
  }
  switch (block.type) {
    case "heading":
      return <h3 className="text-lg font-semibold text-ink">{block.content}</h3>;
    case "quote":
      return (
        <blockquote className="border-l-4 border-gray-300 pl-3 text-ink-light">
          <Markdown>{block.content}</Markdown>
        </blockquote>
      );
    case "code":
      return (
        <pre className="overflow-x-auto rounded-md bg-[#f7f6f3] p-3 text-sm">
          <code>{block.content}</code>
        </pre>
      );
    case "todo":
      return (
        <span className={block.checked ? "text-ink-light line-through" : "text-ink"}>
          {block.content}
        </span>
      );
    default:
      return <Markdown>{block.content}</Markdown>;
  }
}
