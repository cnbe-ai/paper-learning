"use client";

import type { PaperSummary } from "@/lib/types";
import Markdown from "./Markdown";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-gray-100 py-5 first:border-t-0 first:pt-0">
      <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-ink-light">
        {title}
      </h3>
      {children}
    </section>
  );
}

export default function SummaryView({ summary }: { summary: PaperSummary }) {
  return (
    <div>
      <div className="rounded-lg bg-accent-soft px-4 py-3">
        <div className="text-xs font-semibold text-accent">한 줄 요약</div>
        <p className="mt-1 text-[15px] font-medium text-ink">{summary.tldr}</p>
      </div>

      {summary.keywords?.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {summary.keywords.map((k) => (
            <span
              key={k}
              className="rounded-full bg-gray-100 px-2.5 py-1 text-xs text-ink-light"
            >
              #{k}
            </span>
          ))}
        </div>
      )}

      <div className="mt-4">
        <Section title="핵심 기여">
          <ul className="md list-disc space-y-1 pl-5 text-[15px] text-ink">
            {summary.contributions?.map((c, i) => (
              <li key={i}>
                <Markdown>{c}</Markdown>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="배경 · 문제 정의">
          <Markdown>{summary.background}</Markdown>
        </Section>

        <Section title="방법론">
          <Markdown>{summary.method}</Markdown>
        </Section>

        <Section title="실험 · 결과">
          <Markdown>{summary.results}</Markdown>
        </Section>

        <Section title="한계 · 향후 연구">
          <Markdown>{summary.limitations}</Markdown>
        </Section>

        {summary.glossary?.length > 0 && (
          <Section title="핵심 용어 정리">
            <dl className="space-y-2">
              {summary.glossary.map((g, i) => (
                <div key={i} className="rounded-md border border-gray-100 bg-canvas px-3 py-2">
                  <dt className="text-sm font-semibold text-ink">{g.term}</dt>
                  <dd className="mt-0.5 text-sm text-ink-light">{g.definition}</dd>
                </div>
              ))}
            </dl>
          </Section>
        )}
      </div>
    </div>
  );
}
