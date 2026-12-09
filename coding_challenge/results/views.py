from io import BytesIO
from django.shortcuts import render, redirect, get_object_or_404
from django.http import HttpResponse, JsonResponse
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.decorators import user_passes_test
from django.contrib import messages
from django.db.models import Q
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side

from students.models import Student
from quiz.models import LevelCompletion, StudentAnswer
from quiz.services import recalculate_final_result
from .models import FinalResult


def is_admin_user(user):
    return user.is_authenticated and (user.is_staff or user.is_superuser)


def student_result(request):
    student_id = request.session.get('student_id')
    if not student_id:
        return redirect('students:register')

    student = Student.objects.filter(id=student_id).first()
    if not student:
        return redirect('students:register')

    final_result = FinalResult.objects.filter(student=student).first()
    if not final_result or not final_result.is_completed:
        return redirect('quiz:arena')

    return render(request, 'results/student_result.html', {
        'student': student,
        'result': final_result,
    })


def admin_login(request):
    if is_admin_user(request.user):
        return redirect('results:admin_dashboard')

    if request.method == 'POST':
        username = request.POST.get('username', '').strip()
        password = request.POST.get('password', '')
        user = authenticate(request, username=username, password=password)
        if user is not None and (user.is_staff or user.is_superuser):
            login(request, user)
            return redirect('results:admin_dashboard')
        messages.error(request, 'Invalid admin credentials or insufficient permissions.')

    return render(request, 'results/admin_login.html')


def admin_logout(request):
    logout(request)
    messages.info(request, 'You have been logged out of the CodeRush Admin Portal.')
    return redirect('results:admin_login')


def _get_dashboard_metrics_and_rows(search_query='', batch_filter=''):
    students_qs = Student.objects.all().select_related('final_result')
    total_registered = students_qs.count()

    # Students who have submitted at least one level or completed the challenge
    submitted_student_ids = set(
        LevelCompletion.objects.values_list('student_id', flat=True).distinct()
    )
    completed_ids = set(
        FinalResult.objects.filter(is_completed=True).values_list('student_id', flat=True)
    )
    all_submitted_ids = submitted_student_ids | completed_ids

    total_submissions = len(all_submitted_ids)
    completed_count = len(completed_ids)
    not_completed_count = max(0, total_registered - completed_count)

    # Filter for leaderboard / student table
    filtered_students = students_qs
    if batch_filter and batch_filter in ('BCA A', 'BCA B'):
        filtered_students = filtered_students.filter(batch=batch_filter)
    if search_query:
        filtered_students = filtered_students.filter(
            Q(name__icontains=search_query)
            | Q(roll_number__icontains=search_query)
            | Q(email__icontains=search_query)
        )

    # Build ranked leaderboard of submitted students
    submitted_results = (
        FinalResult.objects.filter(student_id__in=all_submitted_ids)
        .select_related('student')
        .order_by('-total_score', 'completed_at', 'student__roll_number')
    )
    if batch_filter and batch_filter in ('BCA A', 'BCA B'):
        submitted_results = submitted_results.filter(student__batch=batch_filter)
    if search_query:
        submitted_results = submitted_results.filter(
            Q(student__name__icontains=search_query)
            | Q(student__roll_number__icontains=search_query)
            | Q(student__email__icontains=search_query)
        )

    leaderboard = []
    for idx, res in enumerate(submitted_results, start=1):
        code_answers = StudentAnswer.objects.filter(
            student=res.student,
            question__question_type='CODE',
        )
        has_code = code_answers.exists()
        pending_count = code_answers.filter(review_status='Pending Review').count()
        if not has_code:
            code_status = 'Not Submitted'
        elif pending_count > 0:
            code_status = 'Pending Review'
        else:
            code_status = 'Reviewed'

        leaderboard.append({
            'rank': idx,
            'student_id': res.student.id,
            'name': res.student.name,
            'roll_number': res.student.roll_number,
            'batch': res.student.batch,
            'email': res.student.email,
            'score': res.total_score,
            'total_marks': res.total_marks,
            'correct_answers': res.correct_answers,
            'incorrect_answers': res.incorrect_answers,
            'accuracy': res.accuracy_percentage,
            'is_completed': res.is_completed,
            'status': 'Completed' if res.is_completed else 'In Progress',
            'has_code': has_code,
            'code_status': code_status,
        })

    return {
        'total_registered': total_registered,
        'total_submissions': total_submissions,
        'completed_count': completed_count,
        'not_completed_count': not_completed_count,
        'leaderboard': leaderboard,
    }


@user_passes_test(is_admin_user, login_url='results:admin_login')
def admin_dashboard(request):
    search_query = request.GET.get('q', '').strip()
    batch_filter = request.GET.get('batch', '').strip().upper()

    data = _get_dashboard_metrics_and_rows(search_query, batch_filter)
    data.update({
        'search_query': search_query,
        'batch_filter': batch_filter,
    })
    return render(request, 'results/admin_dashboard.html', data)


def leaderboard_data(request):
    if not is_admin_user(request.user):
        return JsonResponse({'error': 'Admin authentication required.'}, status=403)

    search_query = request.GET.get('q', '').strip()
    batch_filter = request.GET.get('batch', '').strip().upper()
    data = _get_dashboard_metrics_and_rows(search_query, batch_filter)
    return JsonResponse(data)


def student_code_answers(request, student_id):
    if not is_admin_user(request.user):
        return JsonResponse({'error': 'Admin authentication required.'}, status=403)

    student = get_object_or_404(Student, id=student_id)
    code_answers = (
        StudentAnswer.objects.filter(student=student, question__question_type='CODE')
        .select_related('question')
        .order_by('question__order', 'id')
    )
    items = [
        {
            'answer_id': ans.id,
            'question_order': ans.question.order,
            'question_text': ans.question.question_text,
            'submitted_code': ans.submitted_answer or '',
            'marks_obtained': ans.marks_obtained,
            'max_marks': ans.question.marks,
            'review_status': ans.review_status,
        }
        for ans in code_answers
    ]
    return JsonResponse({
        'student_id': student.id,
        'name': student.name,
        'roll_number': student.roll_number,
        'batch': student.batch,
        'answers': items,
    })


def grade_student_code(request, student_id):
    if not is_admin_user(request.user):
        return JsonResponse({'error': 'Admin authentication required.'}, status=403)
    if request.method != 'POST':
        return JsonResponse({'error': 'POST required.'}, status=405)

    student = get_object_or_404(Student, id=student_id)
    code_answers = list(
        StudentAnswer.objects.filter(student=student, question__question_type='CODE')
        .select_related('question', 'question__level')
        .order_by('question__order', 'id')
    )

    for ans in code_answers:
        raw_score = request.POST.get(f'score_{ans.id}', '').strip()
        try:
            score = int(raw_score)
        except (TypeError, ValueError):
            score = 0
        score = max(0, min(score, ans.question.marks))
        ans.marks_obtained = score
        ans.is_correct = score > 0
        ans.review_status = 'Reviewed'
        ans.save()

    # Sync Level 5 LevelCompletion score
    if code_answers:
        lvl = code_answers[0].question.level
        lc = LevelCompletion.objects.filter(student=student, level=lvl).first()
        if lc:
            lc.score = sum(a.marks_obtained for a in code_answers)
            lc.save()

    final_res = recalculate_final_result(student)
    return JsonResponse({
        'ok': True,
        'total_score': final_res.total_score,
        'total_marks': final_res.total_marks,
    })


@user_passes_test(is_admin_user, login_url='results:admin_login')
def export_excel(request):
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = 'CodeRush Results'

    headers = [
        'Sl. No.',
        'Name',
        'Roll Number',
        'Batch',
        'Email',
        'Score',
        'Total Marks',
        'Completion Status',
    ]

    header_fill = PatternFill(start_color='0B132B', end_color='0B132B', fill_type='solid')
    header_font = Font(name='Calibri', size=11, bold=True, color='FFFFFF')
    thin_border = Border(
        left=Side(style='thin', color='CBD5E1'),
        right=Side(style='thin', color='CBD5E1'),
        top=Side(style='thin', color='CBD5E1'),
        bottom=Side(style='thin', color='CBD5E1'),
    )

    ws.append(headers)
    for col_idx in range(1, len(headers) + 1):
        cell = ws.cell(row=1, column=col_idx)
        cell.fill = header_fill
        cell.font = header_font
        cell.alignment = Alignment(horizontal='center', vertical='center')
        cell.border = thin_border
    ws.row_dimensions[1].height = 24

    students = Student.objects.all().select_related('final_result').order_by('batch', 'roll_number')

    for idx, student in enumerate(students, start=1):
        final_res = getattr(student, 'final_result', None)
        score = final_res.total_score if final_res else 0
        total_marks = final_res.total_marks if final_res else 30
        status = 'Completed' if (final_res and final_res.is_completed) else 'Not Completed'

        row_values = [
            idx,
            student.name,
            student.roll_number,
            student.batch,
            student.email,
            score,
            total_marks,
            status,
        ]
        ws.append(row_values)

        row_num = idx + 1
        for col_idx in range(1, len(headers) + 1):
            c = ws.cell(row=row_num, column=col_idx)
            c.border = thin_border
            if col_idx in (1, 4, 6, 7, 8):
                c.alignment = Alignment(horizontal='center', vertical='center')
            else:
                c.alignment = Alignment(horizontal='left', vertical='center')

    # Auto-adjust column widths
    for col in ws.columns:
        max_len = 0
        col_letter = col[0].column_letter
        for cell in col:
            val_str = str(cell.value or '')
            if len(val_str) > max_len:
                max_len = len(val_str)
        ws.column_dimensions[col_letter].width = max(max_len + 4, 12)

    output = BytesIO()
    wb.save(output)
    output.seek(0)

    response = HttpResponse(
        output.getvalue(),
        content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    )
    response['Content-Disposition'] = 'attachment; filename="CodeRush_Student_Results.xlsx"'
    return response
