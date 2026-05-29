# 📚 논문 학습 노트 (Paper Learning)

PDF 논문을 업로드하면 **AI(Gemini)** 가 핵심을 깔끔하게 정리해 주고,
**노션처럼** 나만의 학습 노트를 계속 이어서 기록할 수 있는 웹앱입니다.

## 주요 기능

- **PDF 업로드 & 텍스트 추출** — 브라우저에서 pdf.js로 논문 텍스트를 바로 추출합니다.
- **AI 자동 정리** — 한 줄 요약 / 핵심 키워드 / 기여 / 배경·문제 / 방법론 / 실험·결과 /
  한계 / 핵심 용어 사전을 한국어로 구조적으로 정리합니다.
- **🎓 AI 교수님 채팅** — 논문을 근거로 다회차 대화를 나누며 깊이 있게 공부합니다.
  (기본 모델: `gemini-3.1-flash-lite`)
- **🎨 인포그래픽 생성** — 논문 핵심을 포스터·다이어그램·마인드맵·비교 차트 이미지로
  시각화합니다. (기본 모델: `gemini-3.1-flash-image`)
- **🧠 학습 도구** — 이해도 점검용 객관식 퀴즈와 암기용 플래시카드를 자동 생성합니다.
  (`gemini-3.1-flash-lite` 활용)
- **빠른 질문 (Q&A)** — 요약 화면에서 한 번에 묻고 답을 노트로 저장할 수 있습니다.
- **노션형 블록 노트** — 텍스트·제목·인용·할 일·코드 블록을 추가/편집/이동하며
  마크다운으로 자유롭게 기록합니다.
- **로컬 저장** — 모든 논문·노트·이미지·API 키는 이 브라우저(localStorage)에만 저장됩니다.
  서버로 전송되지 않습니다.

## 시작하기

```bash
npm install      # 의존성 설치 (+ pdf.js worker 자동 복사)
npm run dev      # 개발 서버 → http://localhost:3000
```

프로덕션 빌드:

```bash
npm run build
npm run start
```

## Gemini API 키 설정

AI 정리/질문 기능을 사용하려면 무료 Gemini API 키가 필요합니다.

1. [Google AI Studio](https://aistudio.google.com/app/apikey) 에서 API 키를 발급받습니다.
2. 앱 왼쪽 위 **⚙️ 설정** 을 열고 키를 붙여넣은 뒤 저장합니다.
3. 설정의 **‘목록 불러오기’** 버튼으로 내 키에서 실제 사용 가능한 모델을 확인하고,
   각 기능별 모델 칸에서 선택할 수 있습니다. 기본값은 다음과 같습니다.
   - 요약·퀴즈·카드: `gemini-flash-latest`
   - AI 교수님 채팅: `gemini-flash-lite-latest`
   - 인포그래픽 이미지: `gemini-3.1-flash-image`

> `-latest` 별칭은 구글이 항상 최신 모델로 연결해 주는 안정 별칭이라, 특정 버전이
> 중단되어도 계속 동작합니다. 계정에서 다른 모델만 쓸 수 있다면 ‘목록 불러오기’로
> 골라 저장하세요.

> 키 없이도 PDF 업로드·원문 보기·노트 작성은 그대로 사용할 수 있습니다.

## 기술 스택

- **Next.js 14 (App Router)** + React 18 + TypeScript
- **Tailwind CSS** — Notion 풍의 미니멀 UI
- **pdfjs-dist** — 클라이언트 측 PDF 텍스트 추출
- **react-markdown / remark-gfm** — 요약·노트 마크다운 렌더링
- **Google Gemini API** — 사용자가 직접 입력한 키로 직접 호출 (백엔드 불필요)

## 프로젝트 구조

```
app/
  layout.tsx          # 전역 레이아웃 + 사이드바(AppShell)
  page.tsx            # 홈(안내)
  paper/[id]/page.tsx # 논문 상세
components/
  AppShell.tsx          # 사이드바·업로드·검색·설정
  HomeView.tsx          # 홈(랜딩) 화면
  PaperView.tsx         # 요약/교수님/인포그래픽/학습/노트/원문 탭
  SummaryView.tsx       # AI 요약 렌더링
  ProfessorChat.tsx     # AI 교수님 다회차 채팅
  InfographicStudio.tsx # 인포그래픽 이미지 생성
  StudyTools.tsx        # 퀴즈 + 플래시카드
  NoteEditor.tsx        # 블록 단위 노트 에디터
  AskBox.tsx            # 논문 빠른 Q&A
  SettingsModal.tsx     # Gemini API 키·모델 설정
  Markdown.tsx          # 공용 마크다운 렌더러
lib/
  types.ts            # 데이터 모델
  storage.ts          # localStorage CRUD
  pdf.ts              # PDF 텍스트 추출
  gemini.ts           # Gemini API 호출
```

## 데이터 보관 안내

데이터는 브라우저의 localStorage에 저장되므로, **같은 브라우저에서만** 보입니다.
브라우저 데이터를 지우면 논문/노트도 함께 삭제됩니다. 여러 기기에서 공유하려면
별도의 백엔드(DB) 연동이 필요합니다.
