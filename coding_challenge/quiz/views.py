from django.shortcuts import render, redirect, get_object_or_404
from django.contrib import messages
from django.db import transaction
from students.models import Student
from results.models import FinalResult
from .models import Level, Question, StudentAnswer, LevelCompletion
from .services import (
    evaluate_mcq,
    evaluate_short_answer,
    evaluate_code_question,
    recalculate_final_result,
)


def _get_student(request):
    student_id = request.session.get('student_id')
    if not student_id:
        return None
    return Student.objects.filter(id=student_id).first()


def _get_next_unlocked_level(student):
    completed_numbers = set(
        LevelCompletion.objects.filter(student=student).values_list('level__number', flat=True)
    )
    for num in range(1, 6):
        if num not in completed_numbers:
            return num
    return None


def arena(request):
    student = _get_student(request)
    if not student:
        return redirect('students:register')

    final_res = FinalResult.objects.filter(student=student, is_completed=True).first()
    if final_res:
        return redirect('results:student_result')

    next_level = _get_next_unlocked_level(student)
    if next_level is None:
        return redirect('results:student_result')
    return redirect('quiz:level_view', level_number=next_level)


def level_view(request, level_number):
    student = _get_student(request)
    if not student:
        messages.info(request, 'Please register first to enter the CodeRush arena.')
        return redirect('students:register')

    if FinalResult.objects.filter(student=student, is_completed=True).exists():
        return redirect('results:student_result')

    level = get_object_or_404(Level, number=level_number)

    # Prevent re-taking an already completed level
    if LevelCompletion.objects.filter(student=student, level=level).exists():
        return redirect('quiz:arena')

    # Enforce strict sequential level progression (1 -> 2 -> 3 -> 4 -> 5)
    next_unlocked = _get_next_unlocked_level(student)
    if next_unlocked is None:
        return redirect('results:student_result')
    if level_number != next_unlocked:
        messages.warning(
            request,
            f'Level {level_number} is locked! Complete Level {next_unlocked} first.'
        )
        return redirect('quiz:level_view', level_number=next_unlocked)

    questions = list(level.questions.all().order_by('order', 'id'))

    if request.method == 'POST':
        with transaction.atomic():
            # Re-verify inside transaction to prevent race-condition duplicate submissions
            if LevelCompletion.objects.filter(student=student, level=level).exists():
                return redirect('quiz:arena')

            level_score = 0
            level_max = sum(q.marks for q in questions)

            for q in questions:
                field_name = f'question_{q.id}'
                raw_val = request.POST.get(field_name, '')

                if q.question_type == 'MCQ':
                    is_correct, marks, cleaned = evaluate_mcq(q, raw_val)
                    StudentAnswer.objects.update_or_create(
                        student=student,
                        question=q,
                        defaults={
                            'selected_option': cleaned,
                            'submitted_answer': '',
                            'is_correct': is_correct,
                            'marks_obtained': marks,
                        },
                    )
                elif q.question_type == 'SHORT_ANSWER':
                    is_correct, marks, cleaned = evaluate_short_answer(q, raw_val)
                    StudentAnswer.objects.update_or_create(
                        student=student,
                        question=q,
                        defaults={
                            'selected_option': '',
                            'submitted_answer': cleaned,
                            'is_correct': is_correct,
                            'marks_obtained': marks,
                        },
                    )
                elif q.question_type == 'CODE':
                    is_correct, marks, review_status, review_notes = evaluate_code_question(q, raw_val)
                    StudentAnswer.objects.update_or_create(
                        student=student,
                        question=q,
                        defaults={
                            'selected_option': '',
                            'submitted_answer': raw_val,
                            'is_correct': is_correct,
                            'marks_obtained': marks,
                            'review_status': review_status,
                            'review_notes': review_notes,
                        },
                    )
                else:
                    marks = 0

                level_score += marks

            LevelCompletion.objects.create(
                student=student,
                level=level,
                score=level_score,
                max_score=level_max,
            )

            is_final = (level_number == 5)
            recalculate_final_result(student, mark_completed=is_final)

        return redirect('quiz:level_completed', level_number=level_number)

    context = {
        'student': student,
        'level': level,
        'questions': questions,
        'total_questions_in_level': len(questions),
        'all_levels': range(1, 6),
    }

    if level.question_type == 'MCQ':
        return render(request, 'quiz/level_mcq.html', context)
    elif level.question_type == 'SHORT_ANSWER':
        return render(request, 'quiz/level_short.html', context)
    else:
        return render(request, 'quiz/level_code.html', context)


def level_completed(request, level_number):
    student = _get_student(request)
    if not student:
        return redirect('students:register')

    level = get_object_or_404(Level, number=level_number)
    if not LevelCompletion.objects.filter(student=student, level=level).exists():
        return redirect('quiz:arena')

    is_final = (level_number == 5)
    # Intentionally DO NOT pass any score, marks, or statistics to the celebration template
    return render(request, 'quiz/level_completed.html', {
        'student': student,
        'level': level,
        'is_final': is_final,
        'next_level_number': None if is_final else level_number + 1,
    })
