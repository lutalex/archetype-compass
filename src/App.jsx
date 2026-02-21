import { useMemo, useState } from "react";
import { ARCHETYPES } from "./data/archetypes";
import { QUESTION_TEMPLATES, RESPONSE_SCALE } from "./data/questions";

const QUESTIONS_PER_ARCHETYPE = 2;

function pickRandom(items, count) {
  const pool = [...items];
  const result = [];

  while (pool.length > 0 && result.length < count) {
    const index = Math.floor(Math.random() * pool.length);
    result.push(pool.splice(index, 1)[0]);
  }

  return result;
}

function shuffle(items) {
  const copy = [...items];

  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }

  return copy;
}

function generateQuestions() {
  const generated = ARCHETYPES.flatMap((archetype) => {
    const sampled = pickRandom(
      QUESTION_TEMPLATES[archetype.id],
      QUESTIONS_PER_ARCHETYPE
    );

    return sampled.map((text, idx) => ({
      id: `${archetype.id}-${idx}-${Math.random().toString(36).slice(2, 8)}`,
      archetypeId: archetype.id,
      text
    }));
  });

  return shuffle(generated);
}

function calculateResult(questions, answers) {
  const scoreMap = Object.fromEntries(ARCHETYPES.map(({ id }) => [id, 0]));

  questions.forEach((question) => {
    scoreMap[question.archetypeId] += answers[question.id] ?? 0;
  });

  const ranking = ARCHETYPES.map((archetype) => ({
    ...archetype,
    score: scoreMap[archetype.id]
  })).sort((a, b) => b.score - a.score);

  const leaders = ranking.filter((item) => item.score === ranking[0].score);

  return {
    ranking,
    leaders,
    primary: ranking[0]
  };
}

export default function App() {
  const [mode, setMode] = useState("intro");
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [validationError, setValidationError] = useState("");

  const currentQuestion = questions[currentIndex];
  const currentAnswer = currentQuestion ? answers[currentQuestion.id] : undefined;

  const progress = useMemo(() => {
    if (!questions.length) return 0;
    return ((currentIndex + 1) / questions.length) * 100;
  }, [currentIndex, questions.length]);

  const startTest = () => {
    setQuestions(generateQuestions());
    setCurrentIndex(0);
    setAnswers({});
    setResult(null);
    setValidationError("");
    setMode("quiz");
  };

  const handleAnswer = (value) => {
    if (!currentQuestion) return;

    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: value
    }));
    setValidationError("");
  };

  const nextQuestion = () => {
    if (!currentQuestion) return;
    if (currentAnswer == null) {
      setValidationError("Выберите один вариант ответа, чтобы продолжить.");
      return;
    }

    if (currentIndex === questions.length - 1) {
      setResult(calculateResult(questions, answers));
      setMode("result");
      return;
    }

    setCurrentIndex((prev) => prev + 1);
  };

  const prevQuestion = () => {
    if (currentIndex === 0) return;
    setCurrentIndex((prev) => prev - 1);
  };

  return (
    <main className="page">
      <section className="orb orb-a" aria-hidden="true" />
      <section className="orb orb-b" aria-hidden="true" />
      <section className="app-shell">
        <header className="header">
          <p className="eyebrow">Психологический опросник</p>
          <h1>Тест на ведущий архетип Юнга</h1>
        </header>

        {mode === "intro" && (
          <article className="card intro-card">
            <p>
              Тест генерирует индивидуальный набор вопросов по 12 архетипам. Вопросы
              показываются по одному, а в конце вы получаете ведущий архетип с
              описанием.
            </p>
            <ul className="facts">
              <li>24 вопроса (по 2 на каждый архетип)</li>
              <li>Шкала ответа от 1 до 5</li>
              <li>Результат: ведущий архетип + топ-3 профиля</li>
            </ul>
            <button className="primary-btn" onClick={startTest}>
              Сгенерировать тест
            </button>
          </article>
        )}

        {mode === "quiz" && currentQuestion && (
          <article className="card quiz-card">
            <div className="progress-row">
              <span>
                Вопрос {currentIndex + 1} из {questions.length}
              </span>
              <span>{Math.round(progress)}%</span>
            </div>

            <div className="progress-track" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)}>
              <div className="progress-fill" style={{ width: `${progress}%` }} />
            </div>

            <h2>{currentQuestion.text}</h2>

            <div className="answers-grid">
              {RESPONSE_SCALE.map((item) => (
                <button
                  key={item.value}
                  className={`answer-btn ${currentAnswer === item.value ? "is-selected" : ""}`}
                  onClick={() => handleAnswer(item.value)}
                >
                  <strong>{item.short}</strong>
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
            {validationError && (
              <p className="validation-error" role="alert">
                {validationError}
              </p>
            )}

            <div className="actions">
              <button
                className="ghost-btn"
                onClick={prevQuestion}
                disabled={currentIndex === 0}
              >
                Назад
              </button>
              <button
                className="primary-btn"
                onClick={nextQuestion}
              >
                {currentIndex === questions.length - 1 ? "Показать результат" : "Далее"}
              </button>
            </div>
          </article>
        )}

        {mode === "result" && result && (
          <article className="card result-card">
            <p className="eyebrow">Ваш ведущий архетип</p>
            <h2>{result.primary.name}</h2>
            <p>{result.primary.description}</p>
            <p className="focus">Фокус: {result.primary.keyFocus}</p>

            {result.leaders.length > 1 && (
              <p className="tie-note">
                По баллам есть равенство: {result.leaders.map((item) => item.name).join(", ")}.
              </p>
            )}

            <div className="top-list">
              {result.ranking.slice(0, 3).map((item, idx) => (
                <div className="top-item" key={item.id}>
                  <span>
                    {idx + 1}. {item.name}
                  </span>
                  <strong>{item.score}</strong>
                </div>
              ))}
            </div>

            <button className="primary-btn" onClick={startTest}>
              Пройти заново
            </button>
          </article>
        )}
      </section>
    </main>
  );
}
