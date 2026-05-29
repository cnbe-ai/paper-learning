import type { Metadata } from "next";
import "./globals.css";
import AppShell from "@/components/AppShell";

export const metadata: Metadata = {
  title: "논문 학습 노트 · Paper Learning",
  description: "PDF 논문을 업로드하면 AI가 깔끔하게 정리하고, 노션처럼 계속 기록할 수 있는 논문 학습 공간",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body className="min-h-screen font-sans antialiased">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
