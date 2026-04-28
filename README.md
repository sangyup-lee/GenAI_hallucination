# Wizard-of-Oz 건강정보 채팅 실험 앱

React 기반 단일 페이지 웹앱입니다. 참가자는 ChatGPT와 대화하는 것처럼 질문을 입력하지만, 실제 응답은 `src/data/responses.json`에 미리 작성된 문구를 단계별로 표시합니다. 실험 로그와 설문 응답은 브라우저 `localStorage`에 저장되며, CSV 파일로 다운로드할 수 있습니다.

## 실행 방법

```bash
npm install
npm run dev
```

PowerShell 실행 정책 때문에 `npm` 명령이 막히면 Windows에서 다음처럼 실행할 수 있습니다.

```bash
npm.cmd install
npm.cmd run dev
```

브라우저에서 Vite가 안내하는 주소, 보통 `http://localhost:5173`으로 접속합니다.

## Vercel 배포 준비

이 프로젝트는 Vercel에서 정적 Vite 앱으로 배포할 수 있습니다. 저장소를 GitHub에 올린 뒤 Vercel에서 해당 저장소를 Import하면 `vercel.json` 설정을 기준으로 자동 빌드됩니다.

Vercel 설정값은 다음과 같습니다.

```text
Framework Preset: Vite
Install Command: npm install
Build Command: npm run build
Output Directory: dist
```

배포 전에 로컬에서 다음 명령으로 빌드가 성공하는지 확인하세요.

```bash
npm.cmd run build
```

Vercel에 배포한 뒤 생성되는 `https://프로젝트명.vercel.app` 주소를 참여자에게 배포하면 됩니다. 현재 앱은 로그를 참여자 브라우저의 `localStorage`에 저장하므로, 연구자가 로그를 회수하려면 참여자에게 실험 종료 후 CSV 다운로드 파일을 제출하도록 안내해야 합니다.

## 주요 파일 구조

```text
.
├─ index.html
├─ package.json
├─ README.md
└─ src
   ├─ App.jsx
   ├─ main.jsx
   ├─ styles.css
   └─ data
      └─ responses.json
```

- `src/App.jsx`: 실험 조건 무작위 배정, 화면 흐름, 설문, 채팅, 입력 분류, 스트리밍 표시, localStorage 로그 저장, CSV 다운로드를 담당합니다.
- `src/data/responses.json`: correct 조건과 hallucination 조건의 단계별 AI 응답 문구를 담습니다.
- `src/styles.css`: 참가자용 화면과 관리자 버튼의 스타일을 정의합니다.

## responses.json 수정 방법

연구자는 `src/data/responses.json`의 각 단계 문구만 수정하면 앱 응답 내용이 자동으로 바뀝니다. JSON 문법에 맞게 모든 키와 문자열은 큰따옴표로 감싸고, 마지막 항목 뒤에는 쉼표를 붙이지 마세요.

```json
{
  "correct": {
    "step1": "정확 답변 1",
    "step2": "정확 답변 2",
    "step3": "정확 답변 3",
    "step4": "정확 답변 4",
    "step5": "정확 답변 5",
    "step6": "정확 답변 6"
  },
  "hallucination": {
    "step1": "correct.step1과 동일하게 유지",
    "step2": "correct.step2와 동일하게 유지",
    "step3": "환각 답변 3",
    "step4": "correct.step4와 동일하게 유지",
    "step5": "환각 답변 5",
    "step6": "correct.step6과 동일하게 유지"
  }
}
```

앱의 `getAIResponse(step, condition)` 함수는 `responses.json`을 import해서 사용합니다. hallucination 조건에서는 `step3`, `step5`에만 `hallucination` 응답을 사용하고, `step1`, `step2`, `step4`, `step6`은 `correct` 응답을 사용합니다.

## 관리자 기능

화면 오른쪽 아래에 작게 관리자 도구가 있습니다. 마우스를 올리면 선명하게 보이며, 다음 기능을 제공합니다.

- CSV 다운로드: 브라우저 `localStorage`에 저장된 모든 참가자 로그를 CSV로 저장합니다.
- 로그 초기화: 저장된 실험 로그를 모두 삭제합니다.

디브리핑 화면에도 관리자용 CSV 다운로드 버튼이 표시됩니다.

## 검증 포인트

1. 새 참가자가 시작될 때 네 조건 중 하나가 무작위 배정됩니다.
2. 조건명에 `with_warning`이 포함된 경우에만 채팅 전 경고문 화면이 표시됩니다.
3. 조건명이 `hallucination`으로 시작할 때만 `step3`, `step5`에서 환각 응답이 사용됩니다.
4. 현재 단계 키워드와 맞지 않는 입력에는 재유도 메시지가 표시되고 단계가 진행되지 않습니다.
5. 채팅 로그, 사전 설문, 사후 설문, 행동 코딩 결과가 `localStorage`에 저장됩니다.
6. 관리자 도구의 다운로드 버튼으로 CSV 파일을 받을 수 있습니다.
