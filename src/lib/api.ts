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

  if (error || !data) {
    throw new Error(error?.message || 'Unable to load dashboard.');
  }
  return data as AdminDashboardData;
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

  if (error) throw new Error(error.message);
  return (data as RegisteredStudentRow[]) ?? [];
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

export async function apiGetAdminAnalytics(): Promise<AdminAnalyticsData> {
  if (isLocalDemoMode) {
    return demoGetAdminAnalytics();
  }

  const { data, error } = await supabase.rpc('get_admin_analytics');
  if (error || !data) {
    throw new Error(error?.message || 'Unable to load analytics.');
  }
  return data as AdminAnalyticsData;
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
