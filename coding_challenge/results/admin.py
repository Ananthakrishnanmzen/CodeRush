from django.contrib import admin
from .models import FinalResult


@admin.register(FinalResult)
class FinalResultAdmin(admin.ModelAdmin):
    list_display = (
        'student',
        'total_score',
        'total_marks',
        'correct_answers',
        'incorrect_answers',
        'accuracy_percentage',
        'is_completed',
        'completed_at',
    )
    list_filter = ('is_completed', 'student__batch')
    search_fields = ('student__name', 'student__roll_number', 'student__email')
    ordering = ('-total_score', 'completed_at')
