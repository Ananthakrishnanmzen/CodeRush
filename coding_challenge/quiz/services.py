import re
from django.utils import timezone
from .models import Question, StudentAnswer, LevelCompletion
from results.models import FinalResult


def normalize_output(text: str) -> str:
    """Normalize stdout/short-answer text for fair whitespace comparison."""
    if text is None:
        return ''
    lines = [re.sub(r'[ \t]+', ' ', line).strip() for line in text.replace('\r\n', '\n').split('\n')]
    while lines and lines[-1] == '':
        lines.pop()
    while lines and lines[0] == '':
        lines.pop(0)
    return '\n'.join(lines)


def evaluate_mcq(question: Question, selected_option: str):
    cleaned = (selected_option or '').strip().upper()
    is_correct = bool(cleaned and cleaned == question.correct_option.strip().upper())
    marks = question.marks if is_correct else 0
    return is_correct, marks, cleaned


def evaluate_short_answer(question: Question, submitted_answer: str):
    cleaned_input = normalize_output(submitted_answer or '')
    if not cleaned_input:
        return False, 0, ''

    valid_answers = []
    if question.expected_output:
        valid_answers.append(normalize_output(question.expected_output))
    if question.accepted_answers:
        for alt in question.accepted_answers.replace('\r\n', '\n').split('\n'):
            norm_alt = normalize_output(alt)
            if norm_alt:
                valid_answers.append(norm_alt)

    is_correct = cleaned_input in valid_answers
    marks = question.marks if is_correct else 0
    return is_correct, marks, (submitted_answer or '').strip()


def evaluate_code_question(question: Question, source_code: str):
    """
    Save Level 5 C programming submission for manual admin review.
    Awards 0 marks initially until reviewed by an admin.
    """
    code = (source_code or '').strip()
    if not code:
        return False, 0, 'No Code Submitted', 'Empty code submission.'
    return False, 0, 'Pending Review', 'Submitted for manual admin review.'


def recalculate_final_result(student, mark_completed=False):
    total_questions = Question.objects.count() or 30
    total_marks = sum(q.marks for q in Question.objects.all()) or 30

    answers = StudentAnswer.objects.filter(student=student)
    total_score = sum(a.marks_obtained for a in answers)
    correct_count = answers.filter(is_correct=True).count()
    incorrect_count = max(0, total_questions - correct_count) if mark_completed else answers.filter(is_correct=False).count()
    accuracy = round((correct_count / total_questions) * 100, 2) if total_questions > 0 else 0.0

    final_result, _ = FinalResult.objects.get_or_create(
        student=student,
        defaults={'total_marks': total_marks},
    )
    final_result.total_score = total_score
    final_result.total_marks = total_marks
    final_result.correct_answers = correct_count
    final_result.incorrect_answers = incorrect_count
    final_result.accuracy_percentage = accuracy

    if mark_completed and not final_result.is_completed:
        final_result.is_completed = True
        final_result.completed_at = timezone.now()

    final_result.save()
    return final_result
