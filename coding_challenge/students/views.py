from django.shortcuts import render, redirect
from django.contrib import messages
from .forms import StudentRegistrationForm
from .models import Student
from results.models import FinalResult


def landing(request):
    return render(request, 'students/landing.html')


def register(request):
    student_id = request.session.get('student_id')
    if student_id and Student.objects.filter(id=student_id).exists():
        return redirect('quiz:arena')

    if request.method == 'POST':
        form = StudentRegistrationForm(request.POST)
        if form.is_valid():
            student = form.save()
            FinalResult.objects.get_or_create(
                student=student,
                defaults={'total_marks': 30, 'is_completed': False},
            )
            request.session['student_id'] = student.id
            messages.success(request, f'Welcome to CodeRush, {student.name}! Level 1 is unlocked.')
            return redirect('quiz:level_view', level_number=1)
        else:
            messages.error(request, 'Please fix the errors highlighted below.')
    else:
        form = StudentRegistrationForm()

    return render(request, 'students/register.html', {'form': form})
