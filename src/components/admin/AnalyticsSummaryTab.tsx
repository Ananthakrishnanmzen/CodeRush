import { useMemo, useState } from 'react';
import type { AdminAnalyticsData } from '../../types';

interface AnalyticsSummaryTabProps {
  analytics: AdminAnalyticsData;
}

const SCORE_BUCKETS = [
  { label: '0-5', min: 0, max: 5 },
  { label: '6-10', min: 6, max: 10 },
  { label: '11-15', min: 11, max: 15 },
  { label: '16-20', min: 16, max: 20 },
  { label: '21-25', min: 21, max: 25 },
  { label: '26-30', min: 26, max: 999 },
];

export function AnalyticsSummaryTab({ analytics }: AnalyticsSummaryTabProps) {
  const [levelFilter, setLevelFilter] = useState<number>(0); // 0 = All levels

  const insights = useMemo(() => {
    const activeStudents = analytics.students.filter((s) => !s.is_disqualified);
    const respondents = activeStudents.filter((s) => s.levels_completed > 0 || s.is_completed);
    const scores = respondents.map((s) => s.total_score).sort((a, b) => a - b);
    const maxMarks = analytics.questions.reduce((acc, q) => acc + q.marks, 0) || 30;

    const avg =
      scores.length > 0
        ? Math.round((scores.reduce((sum, v) => sum + v, 0) / scores.length) * 10) / 10
        : 0;
    const median =
      scores.length === 0
        ? 0
        : scores.length % 2 === 1
          ? scores[Math.floor(scores.length / 2)]
          : Math.round(((scores[scores.length / 2 - 1] + scores[scores.length / 2]) / 2) * 10) / 10;
    const min = scores.length > 0 ? scores[0] : 0;
    const max = scores.length > 0 ? scores[scores.length - 1] : 0;

    const completedCount = activeStudents.filter((s) => s.is_completed).length;
    const disqualifiedCount = analytics.students.filter((s) => s.is_disqualified).length;
    const completionRate =
      analytics.students.length > 0
        ? Math.round((completedCount / analytics.students.length) * 100)
        : 0;

    // Score distribution histogram
    const buckets = SCORE_BUCKETS.map((b) => ({
      ...b,
      count: scores.filter((sc) => sc >= b.min && sc <= b.max).length,
    }));
    const maxBucketCount = Math.max(1, ...buckets.map((b) => b.count));

    // Batch breakdown (BCA A vs BCA B)
    const batches = (['BCA A', 'BCA B'] as const).map((batch) => {
      const list = analytics.students.filter((s) => s.batch === batch);
      const batchActive = list.filter((s) => !s.is_disqualified && (s.levels_completed > 0 || s.is_completed));
      const batchAvg =
        batchActive.length > 0
          ? Math.round(
              (batchActive.reduce((sum, s) => sum + s.total_score, 0) / batchActive.length) * 10
            ) / 10
          : 0;
      const batchCompleted = list.filter((s) => s.is_completed && !s.is_disqualified).length;
      return {
        batch,
        total: list.length,
        completed: batchCompleted,
        avgScore: batchAvg,
        sharePct: analytics.students.length > 0 ? Math.round((list.length / analytics.students.length) * 100) : 0,
      };
    });

    // Group answers by question_id
    const answersByQuestion = new Map<number, typeof analytics.answers>();
    analytics.answers.forEach((a) => {
      const list = answersByQuestion.get(a.question_id) ?? [];
      list.push(a);
      answersByQuestion.set(a.question_id, list);
    });

    // Level-by-level accuracy
    const levelStats = analytics.levels.map((lvl) => {
      const lvlQs = analytics.questions.filter((q) => q.level_id === lvl.id);
      let totalAns = 0;
      let correctAns = 0;
      lvlQs.forEach((q) => {
        const qAns = answersByQuestion.get(q.id) ?? [];
        totalAns += qAns.length;
        correctAns += qAns.filter((a) => a.is_correct).length;
      });
      const pct = totalAns > 0 ? Math.round((correctAns / totalAns) * 100) : 0;
      return {
        level: lvl,
        questionCount: lvlQs.length,
        totalAns,
        correctAns,
        accuracyPct: pct,
      };
    });

    // Frequently missed questions (< 50% correct with at least 1 response)
    const missedQuestions = analytics.questions
      .map((q) => {
        const qAns = answersByQuestion.get(q.id) ?? [];
        const total = qAns.length;
        const correct = qAns.filter((a) => a.is_correct).length;
        const pct = total > 0 ? Math.round((correct / total) * 100) : 100;
        return { question: q, total, correct, pct };
      })
      .filter((item) => item.total > 0 && item.pct < 50)
      .sort((a, b) => a.pct - b.pct);

    return {
      respondentsCount: respondents.length,
      maxMarks,
      avg,
      median,
      min,
      max,
      completedCount,
      disqualifiedCount,
      completionRate,
      buckets,
      maxBucketCount,
      batches,
      levelStats,
      missedQuestions,
      answersByQuestion,
    };
  }, [analytics]);

  const filteredQuestions =
    levelFilter === 0
      ? analytics.questions
      : analytics.questions.filter((q) => q.level_number === levelFilter);

  return (
    <div className="d-grid gap-4">
      {/* 1. GOOGLE FORMS INSIGHTS CARD */}
      <div className="gf-section-card">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
          <div>
            <h5 className="font-display fw-bold text-white mb-0">
              <i className="bi bi-bar-chart-line-fill text-info me-2" />
              Insights
            </h5>
            <div className="small text-secondary">
              Score distribution &amp; response analytics across {insights.respondentsCount} active
              respondent{insights.respondentsCount === 1 ? '' : 's'}
            </div>
          </div>
          <span className="badge bg-info bg-opacity-10 text-info border border-info border-opacity-25 font-mono">
            MAX {insights.maxMarks} PTS
          </span>
        </div>

        {/* Average / Median / Range / Completion Strip */}
        <div className="row g-2 g-md-3 mb-4">
          <div className="col-6 col-md-3">
            <div className="gf-mobile-card h-100">
              <div className="font-mono text-secondary" style={{ fontSize: '0.72rem' }}>
                AVERAGE
              </div>
              <div className="font-display fs-3 fw-bold text-info mt-1">
                {insights.avg}{' '}
                <span className="fs-6 text-secondary">/ {insights.maxMarks}</span>
              </div>
            </div>
          </div>
          <div className="col-6 col-md-3">
            <div className="gf-mobile-card h-100">
              <div className="font-mono text-secondary" style={{ fontSize: '0.72rem' }}>
                MEDIAN
              </div>
              <div className="font-display fs-3 fw-bold text-white mt-1">
                {insights.median}{' '}
                <span className="fs-6 text-secondary">/ {insights.maxMarks}</span>
              </div>
            </div>
          </div>
          <div className="col-6 col-md-3">
            <div className="gf-mobile-card h-100">
              <div className="font-mono text-secondary" style={{ fontSize: '0.72rem' }}>
                RANGE
              </div>
              <div className="font-display fs-3 fw-bold text-success mt-1">
                {insights.min} &ndash; {insights.max}
              </div>
            </div>
          </div>
          <div className="col-6 col-md-3">
            <div className="gf-mobile-card h-100">
              <div className="font-mono text-secondary" style={{ fontSize: '0.72rem' }}>
                COMPLETION RATE
              </div>
              <div className="font-display fs-3 fw-bold text-warning mt-1">
                {insights.completionRate}%
              </div>
            </div>
          </div>
        </div>

        {/* Total Points Distribution Histogram */}
        <div className="small font-mono text-secondary mb-2">
          TOTAL POINTS DISTRIBUTION (NUMBER OF STUDENTS PER SCORE BRACKET)
        </div>
        <div className="gf-histogram">
          {insights.buckets.map((bucket) => {
            const heightPct =
              bucket.count > 0 ? Math.max(12, Math.round((bucket.count / insights.maxBucketCount) * 100)) : 4;
            return (
              <div key={bucket.label} className="gf-hist-col">
                <span className="font-mono small fw-bold text-info">{bucket.count}</span>
                <div
                  className="gf-hist-bar"
                  style={{
                    height: `${heightPct}%`,
                    opacity: bucket.count > 0 ? 1 : 0.2,
                  }}
                  title={`${bucket.label} pts: ${bucket.count} student(s)`}
                />
              </div>
            );
          })}
        </div>
        <div
          className="d-grid text-center font-mono text-secondary mt-2"
          style={{ gridTemplateColumns: 'repeat(6, 1fr)', fontSize: '0.74rem' }}
        >
          {insights.buckets.map((b) => (
            <span key={b.label}>{b.label}</span>
          ))}
        </div>
      </div>

      {/* 2. FREQUENTLY MISSED QUESTIONS */}
      <div className="gf-section-card">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <div>
            <h5 className="font-display fw-bold text-white mb-0">
              <i className="bi bi-exclamation-octagon-fill text-danger me-2" />
              Frequently Missed Questions
            </h5>
            <div className="small text-secondary">
              Questions where fewer than 50% of students answered correctly
            </div>
          </div>
          <span className="badge bg-danger bg-opacity-15 text-danger border border-danger border-opacity-30 font-mono">
            {insights.missedQuestions.length} FLAGGED
          </span>
        </div>

        {insights.missedQuestions.length === 0 ? (
          <div className="text-secondary small font-mono py-2">
            {insights.respondentsCount === 0
              ? 'No responses submitted yet — missed questions will appear here automatically.'
              : 'Great performance! No questions have fallen below 50% accuracy yet.'}
          </div>
        ) : (
          <div className="d-grid gap-2">
            {insights.missedQuestions.slice(0, 6).map(({ question, correct, total, pct }) => (
              <div
                key={question.id}
                className="d-flex flex-wrap justify-content-between align-items-center gap-2 p-3 rounded-3"
                style={{
                  background: 'rgba(56, 8, 22, 0.28)',
                  border: '1px solid rgba(244, 63, 94, 0.3)',
                }}
              >
                <div className="flex-grow-1" style={{ minWidth: 200 }}>
                  <span className="badge bg-info bg-opacity-15 text-info font-mono me-2">
                    L{question.level_number} Q{question.order_num}
                  </span>
                  <span className="text-light small">{question.question_text}</span>
                </div>
                <div className="font-mono small text-danger fw-bold text-nowrap">
                  {correct} / {total} correct ({pct}%)
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 3. BATCH COMPARISON & LEVEL ACCURACY */}
      <div className="row g-4">
        <div className="col-lg-5">
          <div className="gf-section-card h-100">
            <h6 className="font-display fw-bold text-white mb-3">
              <i className="bi bi-pie-chart-fill text-info me-2" />
              Batch Breakdown
            </h6>
            <div className="d-grid gap-3">
              {insights.batches.map((b) => (
                <div key={b.batch} className="gf-mobile-card">
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <span className="font-display fw-bold text-white">{b.batch}</span>
                    <span className="font-mono small text-info">
                      {b.total} students ({b.sharePct}%)
                    </span>
                  </div>
                  <div className="gf-bar-track mb-2">
                    <div className="gf-bar-fill" style={{ width: `${b.sharePct}%` }} />
                  </div>
                  <div className="d-flex justify-content-between font-mono text-secondary" style={{ fontSize: '0.74rem' }}>
                    <span>Completed: {b.completed}</span>
                    <span>Avg Score: {b.avgScore} pts</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="col-lg-7">
          <div className="gf-section-card h-100">
            <h6 className="font-display fw-bold text-white mb-3">
              <i className="bi bi-layers-fill text-info me-2" />
              Accuracy by Stage (Levels 1 &ndash; 5)
            </h6>
            <div className="d-grid gap-3">
              {insights.levelStats.map((st) => (
                <div key={st.level.id}>
                  <div className="d-flex justify-content-between align-items-center small mb-1">
                    <span className="text-light fw-medium">
                      <span className="font-mono text-info me-2">L{st.level.number}</span>
                      {st.level.title}
                    </span>
                    <span className="font-mono text-secondary">
                      {st.totalAns > 0 ? `${st.accuracyPct}% (${st.correctAns}/${st.totalAns})` : 'No data'}
                    </span>
                  </div>
                  <div className="gf-bar-track">
                    <div
                      className={`gf-bar-fill ${
                        st.accuracyPct >= 70 ? 'correct' : st.accuracyPct >= 45 ? 'warn' : 'danger'
                      }`}
                      style={{ width: `${st.totalAns > 0 ? st.accuracyPct : 0}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 4. QUESTION-BY-QUESTION SUMMARY CHARTS */}
      <div className="gf-section-card">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
          <div>
            <h5 className="font-display fw-bold text-white mb-0">
              <i className="bi bi-ui-checks-grid text-info me-2" />
              Question Response Breakdown
            </h5>
            <div className="small text-secondary">
              Option percentages &amp; answer distributions for every question
            </div>
          </div>

          <div className="hr-rail-scroll">
            <button
              type="button"
              className={`btn btn-sm btn-cyber-outline py-1 px-3 ${levelFilter === 0 ? 'active' : ''}`}
              onClick={() => setLevelFilter(0)}
            >
              All
            </button>
            {analytics.levels.map((lvl) => (
              <button
                key={lvl.id}
                type="button"
                className={`btn btn-sm btn-cyber-outline py-1 px-3 ${
                  levelFilter === lvl.number ? 'active' : ''
                }`}
                onClick={() => setLevelFilter(lvl.number)}
              >
                L{lvl.number}
              </button>
            ))}
          </div>
        </div>

        <div className="d-grid gap-3">
          {filteredQuestions.map((q) => {
            const qAns = insights.answersByQuestion.get(q.id) ?? [];
            const total = qAns.length;
            const correct = qAns.filter((a) => a.is_correct).length;
            const correctPct = total > 0 ? Math.round((correct / total) * 100) : 0;

            return (
              <div key={q.id} className="gf-mobile-card">
                <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
                  <div className="fw-semibold text-white">
                    <span className="badge bg-info bg-opacity-15 text-info font-mono me-2">
                      L{q.level_number} Q{q.order_num}
                    </span>
                    {q.question_text}
                  </div>
                  <span
                    className={`badge font-mono ${
                      total === 0
                        ? 'bg-secondary bg-opacity-25 text-secondary'
                        : correctPct >= 50
                          ? 'bg-success bg-opacity-20 text-success'
                          : 'bg-danger bg-opacity-20 text-danger'
                    }`}
                  >
                    {correct} / {total} correct ({correctPct}%)
                  </span>
                </div>

                {q.question_type === 'MCQ' && (
                  <div className="d-grid gap-2 mt-3">
                    {(['A', 'B', 'C', 'D'] as const).map((opt) => {
                      const label =
                        opt === 'A'
                          ? q.option_a
                          : opt === 'B'
                            ? q.option_b
                            : opt === 'C'
                              ? q.option_c
                              : q.option_d;
                      const count = qAns.filter((a) => a.selected_option === opt).length;
                      const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                      const isRight = q.correct_option === opt;
                      return (
                        <div key={opt}>
                          <div className="d-flex justify-content-between small mb-1">
                            <span className={isRight ? 'text-success fw-semibold' : 'text-light-emphasis'}>
                              <span className="font-mono me-2">{opt})</span>
                              {label}
                              {isRight && <i className="bi bi-check-circle-fill ms-2" />}
                            </span>
                            <span className="font-mono text-secondary">
                              {count} ({pct}%)
                            </span>
                          </div>
                          <div className="gf-bar-track">
                            <div
                              className={`gf-bar-fill ${isRight ? 'correct' : ''}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {q.question_type === 'SHORT_ANSWER' && (
                  <div className="mt-2">
                    <div className="small font-mono text-success mb-2">
                      Expected: <strong>{q.expected_output}</strong>
                    </div>
                    {total === 0 ? (
                      <div className="small text-secondary font-mono">No submissions yet.</div>
                    ) : (
                      <div className="d-flex flex-wrap gap-2">
                        {Array.from(
                          qAns.reduce((map, a) => {
                            const key = a.submitted_answer.trim() || '(Blank)';
                            const prev = map.get(key) ?? { count: 0, correct: a.is_correct };
                            map.set(key, { count: prev.count + 1, correct: prev.correct || a.is_correct });
                            return map;
                          }, new Map<string, { count: number; correct: boolean }>())
                        ).map(([text, info]) => (
                          <span
                            key={text}
                            className={`badge font-mono px-3 py-2 ${
                              info.correct
                                ? 'bg-success bg-opacity-20 text-success border border-success border-opacity-40'
                                : 'bg-secondary bg-opacity-25 text-light border border-secondary border-opacity-25'
                            }`}
                          >
                            {text} &times; {info.count}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {q.question_type === 'CODE' && (
                  <div className="d-flex flex-wrap gap-2 mt-2 font-mono small">
                    <span className="badge bg-success bg-opacity-20 text-success">
                      Correct: {qAns.filter((a) => a.is_correct).length}
                    </span>
                    <span className="badge bg-warning bg-opacity-20 text-warning">
                      Pending Review: {qAns.filter((a) => a.review_status === 'Pending Review').length}
                    </span>
                    <span className="badge bg-secondary bg-opacity-25 text-light">
                      Total Submissions: {total}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
