import type {
  AdminAnalyticsData,
  AdminDashboardData,
  AdminQuestion,
  ExamSettings,
  LevelCompletedInfoResponse,
  LevelInfo,
  LevelQuestionsResponse,
  RecordViolationResponse,
  RegisteredStudentRow,
  StudentCodeAnswersResponse,
  StudentStateResponse,
  StudentViolationsResponse,
  SubmitLevelResponse,
} from '../types';
import {
  demoAdminSignIn,
  demoAdminSignOut,
  demoDeleteQuestion,
  demoDeleteStudent,
  demoGetAdminAnalytics,
  demoGetAdminDashboard,
  demoGetAllStudents,
  demoGetLevelCompletedInfo,
  demoGetLevelQuestions,
  demoGetLevelsAndQuestions,
  demoGetPublicExamSettings,
  demoGetStudentCodeAnswers,
  demoGetStudentState,
  demoGetStudentViolations,
  demoGradeSingleAnswer,
  demoGradeStudentCode,
  demoIsAdminSignedIn,
  demoRecordViolation,
  demoRegisterStudent,
  demoSaveQuestion,
  demoSetStudentDisqualification,
  demoSubmitLevel,
  demoUpdateExamSettings,
} from './localDemoStore';
import { isSupabaseConfigured, supabase } from './supabase';

export const isLocalDemoMode = !isSupabaseConfigured;

// ----------------------------------------------------------------------------
// STUDENT API
// ----------------------------------------------------------------------------

export async function apiRegisterStudent(params: {
  name: string;
  rollNumber: string;
  batch: string;
  email: string;
}): Promise<{ session_token: string; student: { name: string } }> {
  if (isLocalDemoMode) {
    return demoRegisterStudent(params.name, params.rollNumber, params.batch, params.email);
  }

  const { data, error } = await supabase.rpc('register_student', {
    p_name: params.name,
    p_roll_number: params.rollNumber,
    p_batch: params.batch,
    p_email: params.email,
  });

  if (error || !data) {
    throw new Error(error?.message || 'Registration failed.');
  }

  return data as { session_token: string; student: { name: string } };
}

export async function apiGetStudentState(token: string): Promise<StudentStateResponse> {
  if (isLocalDemoMode) {
    return demoGetStudentState(token);
  }

  const { data, error } = await supabase.rpc('get_student_state', {
    p_session_token: token,
  });

  if (error || !data) {
    return { authenticated: false };
  }
  return data as StudentStateResponse;
}

export async function apiGetLevelQuestions(
  token: string,
  levelNumber: number
): Promise<LevelQuestionsResponse> {
  if (isLocalDemoMode) {
    return demoGetLevelQuestions(token, levelNumber);
  }

  const { data, error } = await supabase.rpc('get_level_questions', {
    p_session_token: token,
    p_level_number: levelNumber,
  });

  if (error || !data) {
    throw new Error(error?.message || 'Unable to load level questions.');
  }
  return data as LevelQuestionsResponse;
}

export async function apiSubmitLevel(
  token: string,
  levelNumber: number,
  answers: Record<string, string>
): Promise<SubmitLevelResponse> {
  if (isLocalDemoMode) {
    return demoSubmitLevel(token, levelNumber, answers);
  }

  const { data, error } = await supabase.rpc('submit_level', {
    p_session_token: token,
    p_level_number: levelNumber,
    p_answers: answers,
  });

  if (error || !data) {
    throw new Error(error?.message || 'Submission failed. Please try again.');
  }
  return data as SubmitLevelResponse;
}

export async function apiGetLevelCompletedInfo(
  token: string,
  levelNumber: number
): Promise<LevelCompletedInfoResponse> {
  if (isLocalDemoMode) {
    return demoGetLevelCompletedInfo(token, levelNumber);
  }

  const { data, error } = await supabase.rpc('get_level_completed_info', {
    p_session_token: token,
    p_level_number: levelNumber,
  });

  if (error || !data) {
    return { status: 'unauthenticated' };
  }
  return data as LevelCompletedInfoResponse;
}

export async function apiRecordViolation(
  token: string,
  levelNumber: number,
  violationType: string,
  details = ''
): Promise<RecordViolationResponse> {
  if (isLocalDemoMode) {
    return demoRecordViolation(token, levelNumber, violationType, details);
  }

  const { data, error } = await supabase.rpc('record_violation', {
    p_session_token: token,
    p_level_number: levelNumber,
    p_violation_type: violationType,
    p_details: details,
  });

  if (error || !data) {
    return {
      status: 'unauthenticated',
      violation_count: 0,
      max_violations: 3,
      is_disqualified: false,
      disqualification_reason: '',
    };
  }
  return data as RecordViolationResponse;
}

// ----------------------------------------------------------------------------
// ADMIN AUTH & DASHBOARD API
// ----------------------------------------------------------------------------

export async function apiCheckIsAdmin(): Promise<boolean> {
  if (isLocalDemoMode) {
    return demoIsAdminSignedIn();
  }

  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) return false;

  const { data: isAdmin, error } = await supabase.rpc('check_is_admin');
  return !error && isAdmin === true;
}

export async function apiAdminSignIn(email: string, password: string): Promise<boolean> {
  if (isLocalDemoMode) {
    return demoAdminSignIn(email, password);
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error || !data.session) return false;

  const { data: isAdmin, error: adminErr } = await supabase.rpc('check_is_admin');
  if (adminErr || isAdmin !== true) {
    await supabase.auth.signOut();
    return false;
  }
  return true;
}

export async function apiAdminSignOut(): Promise<void> {
  if (isLocalDemoMode) {
    demoAdminSignOut();
    return;
  }
  await supabase.auth.signOut();
}

export async function apiGetAdminDashboard(
  search = '',
  batch = ''
): Promise<AdminDashboardData> {
  if (isLocalDemoMode) {
    return demoGetAdminDashboard(search, batch);
  }

  const { data, error } = await supabase.rpc('get_admin_dashboard', {
    p_search: search.trim(),
    p_batch: batch.trim().toUpperCase(),
  });

  if (!error && data) {
    return data as AdminDashboardData;
  }

  // Resilient fallback: build dashboard directly from RLS-protected tables
  // if the updated RPC hasn't been re-run in Supabase SQL Editor yet.
  const analytics = await fetchAnalyticsFromTables();
  const q = search.trim().toLowerCase();
  const b = batch.trim().toUpperCase();

  const totalRegistered = analytics.students.length;
  const disqualifiedIds = new Set(
    analytics.students.filter((s) => s.is_disqualified).map((s) => s.id)
  );
  const completedIds = new Set(
    analytics.students
      .filter((s) => s.is_completed && !s.is_disqualified)
      .map((s) => s.id)
  );
  const submittedStudents = analytics.students.filter(
    (s) => s.levels_completed > 0 || s.is_completed || s.is_disqualified || s.violation_count > 0
  );
  const codeQuestionIds = new Set(
    analytics.questions.filter((item) => item.question_type === 'CODE').map((item) => item.id)
  );

  const leaderboard = submittedStudents
    .filter((s) => {
      if ((b === 'BCA A' || b === 'BCA B') && s.batch !== b) return false;
      if (
        q &&
        !s.name.toLowerCase().includes(q) &&
        !s.roll_number.toLowerCase().includes(q) &&
        !s.email.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    })
    .sort((a, bItem) => {
      const dqA = a.is_disqualified ? 1 : 0;
      const dqB = bItem.is_disqualified ? 1 : 0;
      if (dqA !== dqB) return dqA - dqB;
      if (bItem.total_score !== a.total_score) return bItem.total_score - a.total_score;
      const ca = a.completed_at ?? '9999';
      const cb = bItem.completed_at ?? '9999';
      if (ca !== cb) return ca.localeCompare(cb);
      return a.roll_number.localeCompare(bItem.roll_number, undefined, { numeric: true });
    })
    .map((s, idx) => {
      const codeAnswers = analytics.answers.filter(
        (a) => a.student_id === s.id && codeQuestionIds.has(a.question_id)
      );
      const hasCode = codeAnswers.length > 0;
      const pending = codeAnswers.filter((a) => a.review_status === 'Pending Review').length;
      const codeStatus: 'Not Submitted' | 'Pending Review' | 'Reviewed' = !hasCode
        ? 'Not Submitted'
        : pending > 0
          ? 'Pending Review'
          : 'Reviewed';

      return {
        rank: idx + 1,
        student_id: s.id,
        name: s.name,
        roll_number: s.roll_number,
        batch: s.batch,
        email: s.email,
        score: s.total_score,
        total_marks: s.total_marks,
        correct_answers: s.correct_answers,
        incorrect_answers: s.incorrect_answers,
        accuracy: s.accuracy_percentage,
        is_completed: s.is_completed,
        is_disqualified: s.is_disqualified,
        violation_count: s.violation_count,
        disqualification_reason: s.disqualification_reason,
        status: (s.is_disqualified
          ? 'Disqualified'
          : s.is_completed
            ? 'Completed'
            : 'In Progress') as 'Completed' | 'In Progress' | 'Disqualified',
        has_code: hasCode,
        code_status: codeStatus,
      };
    });

  return {
    total_registered: totalRegistered,
    total_submissions: submittedStudents.length,
    completed_count: completedIds.size,
    not_completed_count: Math.max(0, totalRegistered - completedIds.size),
    disqualified_count: disqualifiedIds.size,
    leaderboard,
  };
}

export async function apiGetStudentCodeAnswers(
  studentId: number
): Promise<StudentCodeAnswersResponse> {
  if (isLocalDemoMode) {
    return demoGetStudentCodeAnswers(studentId);
  }

  const { data, error } = await supabase.rpc('get_student_code_answers', {
    p_student_id: studentId,
  });

  if (error || !data) {
    throw new Error(error?.message || 'Failed to load code answers.');
  }
  return data as StudentCodeAnswersResponse;
}

export async function apiGradeStudentCode(
  studentId: number,
  scores: Record<string, number>
): Promise<void> {
  if (isLocalDemoMode) {
    demoGradeStudentCode(studentId, scores);
    return;
  }

  const { error } = await supabase.rpc('grade_student_code', {
    p_student_id: studentId,
    p_scores: scores,
  });
  if (error) {
    throw new Error(error.message);
  }
}

export async function apiGetStudentViolations(
  studentId: number
): Promise<StudentViolationsResponse> {
  if (isLocalDemoMode) {
    return demoGetStudentViolations(studentId);
  }

  const { data, error } = await supabase.rpc('get_student_violations', {
    p_student_id: studentId,
  });

  if (error || !data) {
    throw new Error(error?.message || 'Failed to load violation logs.');
  }
  return data as StudentViolationsResponse;
}

export async function apiSetStudentDisqualification(
  studentId: number,
  disqualify: boolean,
  reason = ''
): Promise<void> {
  if (isLocalDemoMode) {
    demoSetStudentDisqualification(studentId, disqualify, reason);
    return;
  }

  const { error } = await supabase.rpc('set_student_disqualification', {
    p_student_id: studentId,
    p_disqualify: disqualify,
    p_reason: reason,
  });
  if (error) throw new Error(error.message);
}

export async function apiGetAllStudents(): Promise<RegisteredStudentRow[]> {
  if (isLocalDemoMode) {
    return demoGetAllStudents();
  }

  const { data, error } = await supabase
    .from('students')
    .select(
      'id, name, roll_number, batch, email, registered_at, is_disqualified, violation_count, disqualification_reason, final_results(total_score, total_marks, is_completed)'
    )
    .order('registered_at', { ascending: false });

  if (!error) {
    return (data as RegisteredStudentRow[]) ?? [];
  }

  // Fallback for schemas that haven't added anti-cheat columns yet
  const fallback = await supabase
    .from('students')
    .select(
      'id, name, roll_number, batch, email, registered_at, final_results(total_score, total_marks, is_completed)'
    )
    .order('registered_at', { ascending: false });

  if (fallback.error) throw new Error(fallback.error.message);
  return (fallback.data as RegisteredStudentRow[]) ?? [];
}

export async function apiDeleteStudent(studentId: number): Promise<void> {
  if (isLocalDemoMode) {
    demoDeleteStudent(studentId);
    return;
  }

  const { error } = await supabase.from('students').delete().eq('id', studentId);
  if (error) throw new Error(error.message);
}

export async function apiGetLevelsAndQuestions(): Promise<{
  levels: LevelInfo[];
  questions: AdminQuestion[];
}> {
  if (isLocalDemoMode) {
    return demoGetLevelsAndQuestions();
  }

  const [levelsRes, questionsRes] = await Promise.all([
    supabase.from('levels').select('*').order('number', { ascending: true }),
    supabase
      .from('questions')
      .select('*')
      .order('level_id', { ascending: true })
      .order('order_num', { ascending: true })
      .order('id', { ascending: true }),
  ]);

  if (levelsRes.error) throw new Error(levelsRes.error.message);
  if (questionsRes.error) throw new Error(questionsRes.error.message);

  return {
    levels: (levelsRes.data as LevelInfo[]) ?? [],
    questions: (questionsRes.data as AdminQuestion[]) ?? [],
  };
}

export async function apiSaveQuestion(
  payload: Omit<AdminQuestion, 'id'>,
  existingId?: number
): Promise<void> {
  if (isLocalDemoMode) {
    demoSaveQuestion(payload, existingId);
    return;
  }

  const { error } = existingId
    ? await supabase.from('questions').update(payload).eq('id', existingId)
    : await supabase.from('questions').insert(payload);

  if (error) throw new Error(error.message);
}

export async function apiDeleteQuestion(questionId: number): Promise<void> {
  if (isLocalDemoMode) {
    demoDeleteQuestion(questionId);
    return;
  }

  const { error } = await supabase.from('questions').delete().eq('id', questionId);
  if (error) throw new Error(error.message);
}

export async function apiGetPublicExamSettings(): Promise<ExamSettings> {
  if (isLocalDemoMode) {
    return demoGetPublicExamSettings();
  }

  const { data, error } = await supabase
    .from('exam_settings')
    .select('accepting_responses, closed_message, max_violations, updated_at')
    .eq('id', 1)
    .maybeSingle();

  if (error || !data) {
    return {
      accepting_responses: true,
      closed_message: 'CodeRush is currently not accepting new responses.',
      max_violations: 3,
    };
  }

  return data as ExamSettings;
}

async function fetchAnalyticsFromTables(): Promise<AdminAnalyticsData> {
  const [levelsRes, questionsRes, studentsRes, resultsRes, completionsRes, answersRes, settingsRes] =
    await Promise.all([
      supabase.from('levels').select('*').order('number', { ascending: true }),
      supabase
        .from('questions')
        .select('*')
        .order('level_id', { ascending: true })
        .order('order_num', { ascending: true })
        .order('id', { ascending: true }),
      supabase.from('students').select('*').order('registered_at', { ascending: false }),
      supabase.from('final_results').select('*'),
      supabase.from('level_completions').select('student_id, level_id'),
      supabase.from('student_answers').select('*').order('submitted_at', { ascending: false }),
      supabase.from('exam_settings').select('*').eq('id', 1).maybeSingle(),
    ]);

  if (levelsRes.error) throw new Error(levelsRes.error.message);
  if (questionsRes.error) throw new Error(questionsRes.error.message);
  if (studentsRes.error) throw new Error(studentsRes.error.message);

  const levels = (levelsRes.data as LevelInfo[]) ?? [];
  const levelNumById = new Map(levels.map((l) => [l.id, l.number]));
  const rawQuestions = (questionsRes.data as AdminQuestion[]) ?? [];
  const questions = rawQuestions
    .map((q) => ({
      ...q,
      image_url: q.image_url ?? '',
      level_number: levelNumById.get(q.level_id) ?? 1,
    }))
    .sort((a, b) => a.level_number - b.level_number || a.order_num - b.order_num || a.id - b.id);

  type RawFinalResult = {
    student_id: number;
    total_score: number;
    total_marks: number;
    correct_answers: number;
    incorrect_answers: number;
    accuracy_percentage: number;
    is_completed: boolean;
    completed_at: string | null;
  };
  const frByStudent = new Map(
    ((resultsRes.data as RawFinalResult[] | null) ?? []).map((f) => [f.student_id, f])
  );

  const compCountByStudent = new Map<number, number>();
  ((completionsRes.data as { student_id: number }[] | null) ?? []).forEach((c) => {
    compCountByStudent.set(c.student_id, (compCountByStudent.get(c.student_id) ?? 0) + 1);
  });

  type RawStudent = {
    id: number;
    name: string;
    roll_number: string;
    batch: 'BCA A' | 'BCA B';
    email: string;
    registered_at: string;
    is_disqualified?: boolean;
    violation_count?: number;
    disqualification_reason?: string;
  };
  const students = ((studentsRes.data as RawStudent[] | null) ?? []).map((s) => {
    const fr = frByStudent.get(s.id);
    return {
      id: s.id,
      name: s.name,
      roll_number: s.roll_number,
      batch: s.batch,
      email: s.email,
      registered_at: s.registered_at,
      is_disqualified: Boolean(s.is_disqualified),
      violation_count: s.violation_count ?? 0,
      disqualification_reason: s.disqualification_reason ?? '',
      total_score: fr?.total_score ?? 0,
      total_marks: fr?.total_marks ?? 30,
      correct_answers: fr?.correct_answers ?? 0,
      incorrect_answers: fr?.incorrect_answers ?? 0,
      accuracy_percentage: Number(fr?.accuracy_percentage ?? 0),
      is_completed: Boolean(fr?.is_completed),
      completed_at: fr?.completed_at ?? null,
      levels_completed: compCountByStudent.get(s.id) ?? 0,
    };
  });

  const settingsRow = settingsRes.error ? null : (settingsRes.data as ExamSettings | null);

  return {
    settings: settingsRow ?? {
      accepting_responses: true,
      closed_message:
        'CodeRush is currently not accepting new responses. Please contact the SOURCE organizing team.',
      max_violations: 3,
    },
    levels,
    questions,
    students,
    answers:
      (answersRes.data as AdminAnalyticsData['answers'] | null) ?? [],
  };
}

export async function apiGetAdminAnalytics(): Promise<AdminAnalyticsData> {
  if (isLocalDemoMode) {
    return demoGetAdminAnalytics();
  }

  const { data, error } = await supabase.rpc('get_admin_analytics');
  if (!error && data) {
    return data as AdminAnalyticsData;
  }

  // Fallback to direct admin RLS table queries if get_admin_analytics RPC
  // hasn't been created in Supabase SQL Editor yet.
  return fetchAnalyticsFromTables();
}

export async function apiUpdateExamSettings(settings: ExamSettings): Promise<ExamSettings> {
  if (isLocalDemoMode) {
    return demoUpdateExamSettings(settings);
  }

  const { data, error } = await supabase.rpc('update_exam_settings', {
    p_accepting_responses: settings.accepting_responses,
    p_closed_message: settings.closed_message,
    p_max_violations: settings.max_violations,
  });

  if (error || !data) {
    throw new Error(error?.message || 'Unable to update settings.');
  }
  return data as ExamSettings;
}

export async function apiGradeSingleAnswer(answerId: number, score: number): Promise<void> {
  if (isLocalDemoMode) {
    demoGradeSingleAnswer(answerId, score);
    return;
  }

  const { error } = await supabase.rpc('grade_single_answer', {
    p_answer_id: answerId,
    p_score: score,
  });
  if (error) throw new Error(error.message);
}
