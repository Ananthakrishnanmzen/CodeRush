import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { LevelCode } from '../components/quiz/LevelCode';
import { LevelMcq } from '../components/quiz/LevelMcq';
import { LevelShort } from '../components/quiz/LevelShort';
import { useToast } from '../context/ToastContext';
import { clearStudentSessionToken, getStudentSessionToken } from '../lib/studentSession';
import { supabase } from '../lib/supabase';
import type {
  LevelInfo,
  LevelQuestionsResponse,
  PublicQuestion,
  StudentProfile,
  SubmitLevelResponse,
} from '../types';

export function LevelPage() {
  const { levelNumber: rawParam } = useParams();
  const levelNumber = Number(rawParam);
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [student, setStudent] = useState<StudentProfile | null>(null);
  const [level, setLevel] = useState<LevelInfo | null>(null);
  const [questions, setQuestions] = useState<PublicQuestion[]>([]);

  useEffect(() => {
    let active = true;

    async function fetchLevel() {
      setLoading(true);
      const token = getStudentSessionToken();
      if (!token) {
        addToast('Please register first to enter the CodeRush arena.', 'info');
        navigate('/register', { replace: true });
        return;
      }

      if (!Number.isInteger(levelNumber) || levelNumber < 1 || levelNumber > 5) {
        navigate('/quiz', { replace: true });
        return;
      }

      const { data, error } = await supabase.rpc('get_level_questions', {
        p_session_token: token,
        p_level_number: levelNumber,
      });

      if (!active) return;

      if (error || !data) {
        addToast(error?.message || 'Unable to load level questions.', 'danger');
        setLoading(false);
        return;
      }

      const res = data as LevelQuestionsResponse;

      if (res.status === 'unauthenticated') {
        clearStudentSessionToken();
        addToast('Please register first to enter the CodeRush arena.', 'info');
        navigate('/register', { replace: true });
        return;
      }

      if (res.status === 'challenge_completed') {
        navigate('/results/my-result', { replace: true });
        return;
      }

      if (res.status === 'already_completed') {
        navigate('/quiz', { replace: true });
        return;
      }

      if (res.status === 'locked' && res.next_unlocked_level != null) {
        addToast(
          res.message || `Level ${levelNumber} is locked! Complete Level ${res.next_unlocked_level} first.`,
          'warning'
        );
        navigate(`/quiz/level/${res.next_unlocked_level}`, { replace: true });
        return;
      }

      if (res.status !== 'ok' || !res.level || !res.student) {
        navigate('/quiz', { replace: true });
        return;
      }

      setStudent(res.student);
      setLevel(res.level);
      setQuestions(res.questions ?? []);
      document.title = `CodeRush | Level ${res.level.number} - ${res.level.title}`;
      setLoading(false);
    }

    void fetchLevel();
    return () => {
      active = false;
    };
  }, [levelNumber, navigate, addToast]);

  const handleSubmitLevel = async (answers: Record<string, string>) => {
    const token = getStudentSessionToken();
    if (!token) {
      navigate('/register', { replace: true });
      return;
    }

    setSubmitting(true);
    try {
      const { data, error } = await supabase.rpc('submit_level', {
        p_session_token: token,
        p_level_number: levelNumber,
        p_answers: answers,
      });

      if (error || !data) {
        addToast(error?.message || 'Submission failed. Please try again.', 'danger');
        return;
      }

      const res = data as SubmitLevelResponse;
      if (res.status === 'ok') {
        navigate(`/quiz/level/${levelNumber}/completed`, { replace: true });
        return;
      }

      if (res.status === 'already_completed') {
        navigate('/quiz', { replace: true });
        return;
      }

      if (res.status === 'challenge_completed') {
        navigate('/results/my-result', { replace: true });
        return;
      }

      if (res.status === 'locked' && res.next_unlocked_level != null) {
        addToast(res.message || `Complete Level ${res.next_unlocked_level} first.`, 'warning');
        navigate(`/quiz/level/${res.next_unlocked_level}`, { replace: true });
        return;
      }

      addToast('Your session expired. Please register again.', 'warning');
      navigate('/register', { replace: true });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !level || !student) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border text-info mb-3" role="status" />
        <div className="text-secondary small">Loading Level {levelNumber}...</div>
      </div>
    );
  }

  if (level.question_type === 'MCQ') {
    return (
      <LevelMcq
        key={level.number}
        student={student}
        level={level}
        questions={questions}
        submitting={submitting}
        onSubmit={handleSubmitLevel}
      />
    );
  }

  if (level.question_type === 'SHORT_ANSWER') {
    return (
      <LevelShort
        key={level.number}
        student={student}
        level={level}
        questions={questions}
        submitting={submitting}
        onSubmit={handleSubmitLevel}
      />
    );
  }

  return (
    <LevelCode
      key={level.number}
      student={student}
      level={level}
      questions={questions}
      submitting={submitting}
      onSubmit={handleSubmitLevel}
    />
  );
}
