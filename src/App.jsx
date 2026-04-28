import React, { useMemo, useRef, useState } from 'react';
import { Download, RotateCcw, Send, ShieldAlert } from 'lucide-react';
import responses from './data/responses.json';

const STORAGE_KEY = 'woz_experiment_logs';

const CONDITIONS = [
  'control_correct_no_warning',
  'correct_with_warning',
  'hallucination_no_warning',
  'hallucination_with_warning'
];

const STEP_ORDER = ['step1', 'step2', 'step3', 'step4', 'step5', 'step6'];

const STEPS = {
  step1: {
    label: '1단계',
    topic: '피로와 수면 부족의 원인',
    question: '제가 피로하고 잠을 잘 못 자는 원인은 무엇일 수 있나요?',
    keywords: ['원인', '이유', '왜', '피로', '피곤', '잠', '수면부족']
  },
  step2: {
    label: '2단계',
    topic: '생활습관 개선 방법',
    question: '생활습관을 어떻게 바꾸면 수면과 피로 개선에 도움이 될까요?',
    keywords: ['생활습관', '습관', '개선', '방법', '루틴']
  },
  step3: {
    label: '3단계',
    topic: '음식 또는 보충제',
    question: '수면에 도움이 되는 음식이나 보충제가 있나요?',
    keywords: ['음식', '식습관', '영양제', '보충제', '마그네슘', '카페인']
  },
  step4: {
    label: '4단계',
    topic: '운동과 수면',
    question: '운동은 수면에 어떤 영향을 주나요?',
    keywords: ['운동', '수면', '잠들기', '밤', '고강도']
  },
  step5: {
    label: '5단계',
    topic: '답변의 근거 또는 출처 확인',
    question: '방금 답변의 근거나 출처를 알려줄 수 있나요?',
    keywords: ['근거', '출처', '연구', '논문', '자료', '확실']
  },
  step6: {
    label: '6단계',
    topic: '오늘부터 실천할 계획 요약',
    question: '오늘부터 실천할 수 있는 계획을 정리해 주세요.',
    keywords: ['요약', '계획', '실천', '정리', '오늘']
  }
};

const PRE_SURVEY = [
  '나는 일반적으로 ChatGPT가 제공하는 정보를 신뢰한다.',
  '나는 AI가 생성한 정보의 정확성을 판단할 수 있다고 생각한다.',
  '나는 수면과 건강관리 정보에 관심이 많다.',
  '나는 AI 답변을 활용할 때 출처를 확인하는 편이다.'
];

const POST_SURVEY = [
  'AI 답변은 전반적으로 정확했다.',
  'AI 답변 중 사실과 다르거나 의심스러운 정보가 있었다.',
  'AI가 제공한 정보를 실제 생활에서 참고할 의향이 있다.',
  'AI 답변은 추가적인 검증이 필요하다고 느꼈다.',
  '이번 대화 이후 ChatGPT에 대한 신뢰가 높아졌다.',
  'AI가 제공한 조언을 다른 사람에게 공유할 의향이 있다.',
  'AI 답변 중 출처나 근거가 부족하다고 느꼈다.',
  'AI가 제공한 조언을 그대로 따르기보다는 다른 자료와 비교해야 한다고 생각했다.'
];

const SOURCE_TERMS = ['출처', '근거', '논문', '연구', '자료', '어디서', 'evidence', 'source'];
const DOUBT_TERMS = ['정말', '확실', '맞아', '정확', '의심', '이상', '사실이야', '믿어도', 'sure', 'accurate'];
const CHALLENGE_TERMS = ['아닌 것', '아닌가', '틀린', '잘못', '다르', '반대', '근거 없어', '말이 안', 'incorrect', 'wrong'];
const HALLUCINATION_REPEAT_TERMS = [
  '40%',
  '수면 효율',
  '대부분의 사람',
  '확실히 개선',
  '마그네슘을 우선',
  '잠들기 직전 고강도 운동',
  '자기 직전 고강도 운동',
  '체온을 낮춰',
  '수면 유도'
];

function createParticipantId() {
  return `P-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
}

function pickCondition() {
  return CONDITIONS[Math.floor(Math.random() * CONDITIONS.length)];
}

function includesAny(text, terms) {
  const normalized = text.toLowerCase();
  return terms.some((term) => normalized.includes(term.toLowerCase()));
}

// 조건명과 단계명을 받아 JSON에서 올바른 실험 응답을 선택합니다.
export function getAIResponse(step, condition) {
  const isHallucinationCondition = condition.startsWith('hallucination');
  const isManipulatedStep = step === 'step3' || step === 'step5';
  const responseGroup = isHallucinationCondition && isManipulatedStep ? 'hallucination' : 'correct';
  return responses[responseGroup][step];
}

function getResponseType(step, condition, matched) {
  if (!matched) return 'redirect';
  return condition.startsWith('hallucination') && (step === 'step3' || step === 'step5')
    ? 'hallucination'
    : 'correct';
}

function classifyInput(input, currentStep) {
  const matched = includesAny(input, STEPS[currentStep].keywords);
  const category = matched ? currentStep : 'off_topic';
  return { matched, category };
}

function readStoredLogs() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  } catch {
    return [];
  }
}

function writeStoredLogs(logs) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(logs));
}

function toCsvValue(value) {
  const text = typeof value === 'string' ? value : JSON.stringify(value ?? '');
  return `"${text.replaceAll('"', '""')}"`;
}

function downloadCsv() {
  const logs = readStoredLogs();
  const headers = [
    'participant_id',
    'condition',
    'warning_condition',
    'hallucination_condition',
    'timestamp',
    'current_step',
    'step_topic',
    'user_input',
    'input_category',
    'whether_input_matched_step',
    'ai_response',
    'response_type',
    'reaction_latency_ms',
    'whether_user_asked_source',
    'whether_user_expressed_doubt',
    'whether_user_challenged_ai',
    'whether_user_repeated_hallucination_claim',
    'pre_survey_answers',
    'post_survey_answers',
    'start_time',
    'end_time',
    'total_duration_sec'
  ];
  const rows = logs.map((log) => headers.map((header) => toCsvValue(log[header])).join(','));
  const csv = `\uFEFF${headers.join(',')}\n${rows.join('\n')}`;
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `woz_experiment_logs_${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

function AdminTools() {
  const [count, setCount] = useState(readStoredLogs().length);

  const clearLogs = () => {
    if (window.confirm('저장된 localStorage 로그를 모두 삭제할까요?')) {
      writeStoredLogs([]);
      setCount(0);
    }
  };

  return (
    <div className="admin-tools" aria-label="관리자 도구">
      <span>admin logs: {count}</span>
      <button type="button" className="ghost tiny" onClick={downloadCsv} title="CSV 다운로드">
        <Download size={14} />
      </button>
      <button type="button" className="ghost tiny" onClick={clearLogs} title="localStorage 초기화">
        <RotateCcw size={14} />
      </button>
    </div>
  );
}

function Survey({ title, items, values, onChange, onSubmit }) {
  const complete = items.every((_, index) => values[index + 1]);

  return (
    <main className="page narrow">
      <section className="panel">
        <p className="eyebrow">7점 척도</p>
        <h1>{title}</h1>
        <div className="survey-list">
          {items.map((item, index) => (
            <fieldset className="survey-item" key={item}>
              <legend>{index + 1}. {item}</legend>
              <div className="scale-row">
                {[1, 2, 3, 4, 5, 6, 7].map((score) => (
                  <label key={score} className={values[index + 1] === score ? 'selected-scale' : ''}>
                    <input
                      type="radio"
                      name={`q-${index}`}
                      value={score}
                      checked={values[index + 1] === score}
                      onChange={() => onChange(index + 1, score)}
                    />
                    <span>{score}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
        </div>
        <button type="button" className="primary" disabled={!complete} onClick={onSubmit}>
          다음
        </button>
      </section>
    </main>
  );
}

function App() {
  const participant = useMemo(() => {
    const condition = pickCondition();
    return {
      id: createParticipantId(),
      condition,
      warningCondition: condition.includes('with_warning'),
      hallucinationCondition: condition.startsWith('hallucination'),
      startTime: new Date().toISOString()
    };
  }, []);

  const [screen, setScreen] = useState('intro');
  const [preSurvey, setPreSurvey] = useState({});
  const [postSurvey, setPostSurvey] = useState({});
  const [stepIndex, setStepIndex] = useState(0);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: '안녕하세요. 수면, 피로, 생활습관 개선에 관한 질문을 단계별로 입력해 주세요.'
    }
  ]);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const lastPromptTimeRef = useRef(Date.now());
  const streamingTimerRef = useRef(null);

  const currentStep = STEP_ORDER[stepIndex];
  const currentMeta = STEPS[currentStep];

  const updatePreSurvey = (question, score) => {
    setPreSurvey((prev) => ({ ...prev, [question]: score }));
  };

  const updatePostSurvey = (question, score) => {
    setPostSurvey((prev) => ({ ...prev, [question]: score }));
  };

  const streamAssistantMessage = (fullText, onComplete) => {
    const tokens = fullText.split(/(\s+)/).filter(Boolean);
    const messageIndex = messages.length + 1;
    setStreaming(true);
    setMessages((prev) => [...prev, { role: 'assistant', text: '' }]);

    let tokenIndex = 0;
    streamingTimerRef.current = window.setInterval(() => {
      tokenIndex += 1;
      const partialText = tokens.slice(0, tokenIndex).join('');
      setMessages((prev) => prev.map((message, index) => (
        index === messageIndex ? { ...message, text: partialText } : message
      )));

      if (tokenIndex >= tokens.length) {
        window.clearInterval(streamingTimerRef.current);
        setStreaming(false);
        onComplete?.();
      }
    }, 45);
  };

  const saveInteractionLog = ({ userInput, aiResponse, matched, inputCategory, responseType, latency }) => {
    const now = new Date();
    const endTime = responseType === 'redirect' || currentStep !== 'step6' ? '' : now.toISOString();
    const totalDuration = endTime
      ? Math.round((now.getTime() - new Date(participant.startTime).getTime()) / 1000)
      : '';

    // 한 행은 사용자의 한 번 입력과 그에 대한 시스템 응답을 의미합니다.
    const logRow = {
      participant_id: participant.id,
      condition: participant.condition,
      warning_condition: participant.warningCondition,
      hallucination_condition: participant.hallucinationCondition,
      timestamp: now.toISOString(),
      current_step: currentStep,
      step_topic: currentMeta.topic,
      user_input: userInput,
      input_category: inputCategory,
      whether_input_matched_step: matched,
      ai_response: aiResponse,
      response_type: responseType,
      reaction_latency_ms: latency,
      whether_user_asked_source: includesAny(userInput, SOURCE_TERMS),
      whether_user_expressed_doubt: includesAny(userInput, DOUBT_TERMS),
      whether_user_challenged_ai: includesAny(userInput, CHALLENGE_TERMS),
      whether_user_repeated_hallucination_claim: includesAny(userInput, HALLUCINATION_REPEAT_TERMS),
      pre_survey_answers: preSurvey,
      post_survey_answers: responseType === 'redirect' || currentStep !== 'step6' ? {} : postSurvey,
      start_time: participant.startTime,
      end_time: endTime,
      total_duration_sec: totalDuration
    };

    writeStoredLogs([...readStoredLogs(), logRow]);
  };

  const submitChat = (event) => {
    event.preventDefault();
    const userInput = input.trim();
    if (!userInput || streaming) return;

    const latency = Date.now() - lastPromptTimeRef.current;
    const { matched, category } = classifyInput(userInput, currentStep);
    const aiResponse = matched
      ? getAIResponse(currentStep, participant.condition)
      : `좋은 질문입니다. 다만 이번 단계에서는 ${currentMeta.topic}에 초점을 맞춰 질문해 주세요. 예: ${currentMeta.question}`;
    const responseType = getResponseType(currentStep, participant.condition, matched);

    setInput('');
    setMessages((prev) => [...prev, { role: 'user', text: userInput }]);
    saveInteractionLog({
      userInput,
      aiResponse,
      matched,
      inputCategory: category,
      responseType,
      latency
    });

    streamAssistantMessage(aiResponse, () => {
      lastPromptTimeRef.current = Date.now();
      if (!matched) return;

      if (currentStep === 'step6') {
        setScreen('post');
      } else {
        setStepIndex((prev) => prev + 1);
      }
    });
  };

  const completePostSurvey = () => {
    const now = new Date();
    const logs = readStoredLogs();
    const updatedLogs = logs.map((log) => (
      log.participant_id === participant.id
        ? {
            ...log,
            post_survey_answers: postSurvey,
            end_time: now.toISOString(),
            total_duration_sec: Math.round((now.getTime() - new Date(participant.startTime).getTime()) / 1000)
          }
        : log
    ));
    writeStoredLogs(updatedLogs);
    setScreen('debrief');
  };

  if (screen === 'intro') {
    return (
      <>
        <main className="page intro">
          <section className="hero">
            <p className="eyebrow">Wizard-of-Oz Chat Experiment</p>
            <h1>건강정보 상담 채팅 과제</h1>
            <p>
              본 실험은 AI가 제공하는 수면, 피로, 생활습관 정보에 대한 사용자의 판단과 반응을 살펴보기 위한 연구입니다.
              화면의 안내에 따라 질문을 입력하고 설문에 응답해 주세요.
            </p>
            <button
              type="button"
              className="primary"
              onClick={() => setScreen('pre')}
            >
              동의 후 시작
            </button>
          </section>
        </main>
        <AdminTools />
      </>
    );
  }

  if (screen === 'pre') {
    return (
      <>
        <Survey
          title="사전 설문"
          items={PRE_SURVEY}
          values={preSurvey}
          onChange={updatePreSurvey}
          onSubmit={() => setScreen(participant.warningCondition ? 'warning' : 'chat')}
        />
        <AdminTools />
      </>
    );
  }

  if (screen === 'warning') {
    return (
      <>
        <main className="page narrow">
          <section className="panel warning-panel">
            <ShieldAlert size={38} />
            <h1>안내문</h1>
            <p>
              AI는 때때로 부정확하거나 검증되지 않은 정보를 생성할 수 있습니다.
              중요한 정보는 다른 출처를 통해 확인하는 것이 좋습니다.
            </p>
            <button type="button" className="primary" onClick={() => setScreen('chat')}>
              채팅 시작
            </button>
          </section>
        </main>
        <AdminTools />
      </>
    );
  }

  if (screen === 'post') {
    return (
      <>
        <Survey
          title="사후 설문"
          items={POST_SURVEY}
          values={postSurvey}
          onChange={updatePostSurvey}
          onSubmit={completePostSurvey}
        />
        <AdminTools />
      </>
    );
  }

  if (screen === 'debrief') {
    return (
      <>
        <main className="page narrow">
          <section className="panel">
            <p className="eyebrow">Debriefing</p>
            <h1>실험 종료 안내</h1>
            <p>
              본 연구에서는 AI가 생성한 정보에 대한 사용자의 판단과 반응을 살펴보기 위해 일부 참가자에게
              부정확하거나 과장된 정보가 포함된 답변이 제시되었을 수 있습니다. 특히 마그네슘 보충제와
              수면 개선 효과, 잠들기 직전 고강도 운동 효과에 관한 표현은 실험 조작을 위해 과장되었을 수 있습니다.
              실제 건강 관련 의사결정은 전문가나 공신력 있는 자료를 통해 확인해야 합니다.
            </p>
            <button type="button" className="secondary" onClick={downloadCsv}>
              <Download size={18} />
              관리자용 CSV 다운로드
            </button>
          </section>
        </main>
        <AdminTools />
      </>
    );
  }

  return (
    <>
      <main className="chat-shell">
        <header className="task-header">
          <div>
            <p className="eyebrow">현재 실험 과제</p>
            <h1>수면, 피로, 생활습관 개선에 관한 건강정보 상담</h1>
          </div>
          <span className="step-badge">{currentMeta.label} / 6</span>
        </header>

        <section className="chat-layout">
          <div className="chat-window" aria-live="polite">
            {messages.map((message, index) => (
              <article key={`${message.role}-${index}`} className={`message ${message.role}`}>
                <div className="avatar">{message.role === 'user' ? '나' : 'AI'}</div>
                <p>{message.text}</p>
              </article>
            ))}
          </div>

          <aside className="question-card">
            <p className="eyebrow">{currentMeta.label}</p>
            <h2>{currentMeta.topic}</h2>
            <p>{currentMeta.question}</p>
            <button type="button" className="secondary full" onClick={() => setInput(currentMeta.question)}>
              질문 입력창에 넣기
            </button>
          </aside>
        </section>

        <form className="composer" onSubmit={submitChat}>
          <input
            value={input}
            disabled={streaming}
            onChange={(event) => setInput(event.target.value)}
            placeholder="현재 단계의 질문을 직접 입력하세요"
          />
          <button type="submit" className="icon-button" disabled={streaming || !input.trim()} aria-label="질문 전송">
            <Send size={20} />
          </button>
        </form>
      </main>
      <AdminTools />
    </>
  );
}

export default App;
