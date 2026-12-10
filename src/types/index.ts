export type BatchOption = 'BCA A' | 'BCA B';

export type QuestionType = 'MCQ' | 'SHORT_ANSWER' | 'CODE';

export interface StudentProfile {
  id: number;
  name: string;
  roll_number: string;
  batch: BatchOption;
  email: string;
}

export interface StudentStateResponse {
  authenticated: boolean;
  student?: StudentProfile;
  completed_levels?: number[];
  next_unlocked_level?: number | null;
  is_completed?: boolean;
  is_disqualified?: boolean;
  violation_count?: number;
  disqualification_reason?: string;
}

export interface LevelInfo {
  id: number;
  number: number;
  title: string;
  description: string;
  question_type: QuestionType;
}

export interface SampleTestCase {
  order_num: number;
  input_data: string;
  expected_output: string;
}

export interface PublicQuestion {
  id: number;
  order_num: number;
  question_type: QuestionType;
  question_text: string;
  code_snippet: string;
  image_url: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  starter_code: string;
  marks: number;
  sample_test_cases?: SampleTestCase[];
}

export interface AdminQuestion extends PublicQuestion {
  level_id: number;
  correct_option: '' | 'A' | 'B' | 'C' | 'D';
  expected_output: string;
  accepted_answers: string;
}

export interface LevelQuestionsResponse {
  status:
    | 'ok'
    | 'unauthenticated'
    | 'disqualified'
    | 'closed'
    | 'challenge_completed'
    | 'already_completed'
    | 'locked'
    | 'not_found';
  student?: StudentProfile;
  level?: LevelInfo;
  questions?: PublicQuestion[];
  next_unlocked_level?: number | null;
  violation_count?: number;
  disqualification_reason?: string;
  message?: string;
}

export interface SubmitLevelResponse {
  status:
    | 'ok'
    | 'unauthenticated'
    | 'disqualified'
    | 'closed'
    | 'challenge_completed'
    | 'already_completed'
    | 'locked'
    | 'not_found';
  level_number?: number;
  is_final?: boolean;
  next_level_number?: number | null;
  next_unlocked_level?: number | null;
  violation_count?: number;
  disqualification_reason?: string;
  message?: string;
}

export interface LevelCompletedInfoResponse {
  status: 'ok' | 'unauthenticated' | 'disqualified' | 'not_found' | 'not_completed';
  student?: Omit<StudentProfile, 'email'>;
  level?: {
    number: number;
    title: string;
  };
  is_final?: boolean;
  next_level_number?: number | null;
}

export interface RecordViolationResponse {
  status: 'ok' | 'unauthenticated';
  violation_count: number;
  max_violations: number;
  is_disqualified: boolean;
  disqualification_reason: string;
}

export interface AntiCheatLogItem {
  id: number;
  level_number: number | null;
  violation_type: string;
  details: string;
  created_at: string;
}

export interface StudentViolationsResponse {
  student_id: number;
  name: string;
  roll_number: string;
  batch: BatchOption;
  is_disqualified: boolean;
  violation_count: number;
  disqualification_reason: string;
  logs: AntiCheatLogItem[];
}

export interface LeaderboardRow {
  rank: number;
  student_id: number;
  name: string;
  roll_number: string;
  batch: BatchOption;
  email: string;
  score: number;
  total_marks: number;
  correct_answers: number;
  incorrect_answers: number;
  accuracy: number;
  is_completed: boolean;
  is_disqualified?: boolean;
  violation_count?: number;
  disqualification_reason?: string;
  status: 'Completed' | 'In Progress' | 'Disqualified';
  has_code: boolean;
  code_status: 'Not Submitted' | 'Pending Review' | 'Reviewed';
}

export interface AdminDashboardData {
  total_registered: number;
  total_submissions: number;
  completed_count: number;
  not_completed_count: number;
  disqualified_count?: number;
  leaderboard: LeaderboardRow[];
}

export interface StudentCodeAnswerItem {
  answer_id: number;
  question_order: number;
  question_text: string;
  submitted_code: string;
  reference_answer?: string;
  marks_obtained: number;
  max_marks: number;
  review_status: string;
}

export interface StudentCodeAnswersResponse {
  student_id: number;
  name: string;
  roll_number: string;
  batch: BatchOption;
  answers: StudentCodeAnswerItem[];
}

export interface RegisteredStudentRow {
  id: number;
  name: string;
  roll_number: string;
  batch: BatchOption;
  email: string;
  registered_at: string;
  is_disqualified?: boolean;
  violation_count?: number;
  disqualification_reason?: string;
  final_results:
    | {
        total_score: number;
        total_marks: number;
        is_completed: boolean;
      }
    | {
        total_score: number;
        total_marks: number;
        is_completed: boolean;
      }[]
    | null;
}

export type ToastVariant = 'success' | 'info' | 'warning' | 'danger';

export interface ToastMessage {
  id: string;
  variant: ToastVariant;
  text: string;
}

export interface ExamSettings {
  accepting_responses: boolean;
  closed_message: string;
  max_violations: number;
  updated_at?: string;
}

export interface AnalyticsQuestion extends AdminQuestion {
  level_number: number;
}

export interface AnalyticsStudent {
  id: number;
  name: string;
  roll_number: string;
  batch: BatchOption;
  email: string;
  registered_at: string;
  is_disqualified: boolean;
  violation_count: number;
  disqualification_reason: string;
  total_score: number;
  total_marks: number;
  correct_answers: number;
  incorrect_answers: number;
  accuracy_percentage: number;
  is_completed: boolean;
  completed_at: string | null;
  levels_completed: number;
}

export interface AnalyticsAnswer {
  id: number;
  student_id: number;
  question_id: number;
  selected_option: string;
  submitted_answer: string;
  is_correct: boolean;
  marks_obtained: number;
  review_status: string;
  submitted_at: string;
}

export interface AdminAnalyticsData {
  settings: ExamSettings;
  levels: LevelInfo[];
  questions: AnalyticsQuestion[];
  students: AnalyticsStudent[];
  answers: AnalyticsAnswer[];
}
