from django.db import models
from students.models import Student


class FinalResult(models.Model):
    student = models.OneToOneField(Student, on_delete=models.CASCADE, related_name='final_result')
    total_score = models.PositiveSmallIntegerField(default=0)
    total_marks = models.PositiveSmallIntegerField(default=30)
    correct_answers = models.PositiveSmallIntegerField(default=0)
    incorrect_answers = models.PositiveSmallIntegerField(default=0)
    accuracy_percentage = models.FloatField(default=0.0)
    is_completed = models.BooleanField(default=False)
    completed_at = models.DateTimeField(null=True, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-total_score', 'completed_at', 'student__roll_number']

    def __str__(self):
        status = 'Completed' if self.is_completed else 'In Progress'
        return f"{self.student.roll_number}: {self.total_score}/{self.total_marks} ({status})"