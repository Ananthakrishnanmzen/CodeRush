from django.db import models
from students.models import Student


class Level(models.Model):
    QUESTION_TYPE_CHOICES = [
        ('MCQ', 'Multiple Choice Question'),
        ('SHORT_ANSWER', 'One-Line Output Prediction'),
        ('CODE', 'Short C Programming'),
    ]

    number = models.PositiveSmallIntegerField(unique=True)
    title = models.CharField(max_length=150)
    description = models.TextField(blank=True)
    question_type = models.CharField(max_length=20, choices=QUESTION_TYPE_CHOICES, default='MCQ')

    class Meta:
        ordering = ['number']

    def __str__(self):
        return f"Level {self.number}: {self.title}"


class Question(models.Model):
    QUESTION_TYPE_CHOICES = [
        ('MCQ', 'MCQ'),
        ('SHORT_ANSWER', 'SHORT_ANSWER'),
        ('CODE', 'CODE'),
    ]

    OPTION_CHOICES = [
        ('A', 'Option A'),
        ('B', 'Option B'),
        ('C', 'Option C'),
        ('D', 'Option D'),
    ]

    level = models.ForeignKey(Level, on_delete=models.CASCADE, related_name='questions')
    order = models.PositiveSmallIntegerField(default=1)
    question_type = models.CharField(max_length=20, choices=QUESTION_TYPE_CHOICES, default='MCQ')
    question_text = models.TextField()
    code_snippet = models.TextField(
        blank=True,
        help_text='C code snippet for output prediction or reference.'
    )

    # MCQ options
    option_a = models.CharField(max_length=300, blank=True)
    option_b = models.CharField(max_length=300, blank=True)
    option_c = models.CharField(max_length=300, blank=True)
    option_d = models.CharField(max_length=300, blank=True)
    correct_option = models.CharField(max_length=1, choices=OPTION_CHOICES, blank=True)

    # One-line output prediction (Level 4)
    expected_output = models.TextField(
        blank=True,
        help_text='Primary expected output for SHORT_ANSWER questions.'
    )
    accepted_answers = models.TextField(
        blank=True,
        help_text='Optional alternative accepted answers, one per line.'
    )

    # Coding starter template (Level 5)
    starter_code = models.TextField(
        blank=True,
        help_text='Optional starter C code shown in the editor for CODE questions.'
    )

    marks = models.PositiveSmallIntegerField(default=1)

    class Meta:
        ordering = ['level__number', 'order', 'id']

    def __str__(self):
        return f"L{self.level.number} Q{self.order} ({self.question_type})"


class CodingTestCase(models.Model):
    question = models.ForeignKey(Question, on_delete=models.CASCADE, related_name='test_cases')
    order = models.PositiveSmallIntegerField(default=1)
    input_data = models.TextField(blank=True, help_text='Standard input (stdin) passed to the C program.')
    expected_output = models.TextField(help_text='Expected standard output (stdout).')
    is_required = models.BooleanField(default=True)

    class Meta:
        ordering = ['order', 'id']

    def __str__(self):
        return f"TestCase #{self.order} for {self.question}"


class StudentAnswer(models.Model):
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name='answers')
    question = models.ForeignKey(Question, on_delete=models.CASCADE, related_name='student_answers')
    selected_option = models.CharField(max_length=1, blank=True)
    submitted_answer = models.TextField(blank=True)
    is_correct = models.BooleanField(default=False)
    marks_obtained = models.PositiveSmallIntegerField(default=0)
    review_status = models.CharField(max_length=100, blank=True, default='Auto-Graded')
    review_notes = models.TextField(blank=True)
    submitted_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ('student', 'question')
        ordering = ['question__level__number', 'question__order']

    def __str__(self):
        return f"{self.student.roll_number} - {self.question} ({self.marks_obtained}m)"


class LevelCompletion(models.Model):
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name='level_completions')
    level = models.ForeignKey(Level, on_delete=models.CASCADE, related_name='completions')
    score = models.PositiveSmallIntegerField(default=0)
    max_score = models.PositiveSmallIntegerField(default=0)
    completed_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('student', 'level')
        ordering = ['level__number']

    def __str__(self):
        return f"{self.student.roll_number} - Level {self.level.number} ({self.score}/{self.max_score})"
