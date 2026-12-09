from django.contrib import admin
from .models import Level, Question, CodingTestCase, StudentAnswer, LevelCompletion
from .services import recalculate_final_result


class CodingTestCaseInline(admin.TabularInline):
    model = CodingTestCase
    extra = 1
    fields = ('order', 'input_data', 'expected_output', 'is_required')


@admin.register(Level)
class LevelAdmin(admin.ModelAdmin):
    list_display = ('number', 'title', 'question_type')
    ordering = ('number',)


@admin.register(Question)
class QuestionAdmin(admin.ModelAdmin):
    list_display = ('__str__', 'level', 'order', 'question_type', 'marks')
    list_filter = ('level', 'question_type')
    search_fields = ('question_text', 'code_snippet')
    ordering = ('level__number', 'order')
    inlines = [CodingTestCaseInline]


@admin.register(CodingTestCase)
class CodingTestCaseAdmin(admin.ModelAdmin):
    list_display = ('question', 'order', 'is_required')
    list_filter = ('is_required', 'question__level')


@admin.register(StudentAnswer)
class StudentAnswerAdmin(admin.ModelAdmin):
    list_display = ('student', 'question', 'is_correct', 'marks_obtained', 'review_status', 'submitted_at')
    list_filter = ('is_correct', 'review_status', 'question__level', 'question__question_type')
    search_fields = ('student__name', 'student__roll_number')
    readonly_fields = ('submitted_at',)

    def save_model(self, request, obj, form, change):
        super().save_model(request, obj, form, change)
        # Keep LevelCompletion and FinalResult in sync after manual admin grading
        level_answers = StudentAnswer.objects.filter(
            student=obj.student, question__level=obj.question.level
        )
        lc = LevelCompletion.objects.filter(
            student=obj.student, level=obj.question.level
        ).first()
        if lc:
            lc.score = sum(a.marks_obtained for a in level_answers)
            lc.save()
        recalculate_final_result(obj.student)


@admin.register(LevelCompletion)
class LevelCompletionAdmin(admin.ModelAdmin):
    list_display = ('student', 'level', 'score', 'max_score', 'completed_at')
    list_filter = ('level', 'completed_at')
    search_fields = ('student__name', 'student__roll_number')
