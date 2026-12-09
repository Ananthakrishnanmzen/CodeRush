from django.db import models


class Student(models.Model):
    BATCH_CHOICES = [
        ('BCA A', 'BCA A'),
        ('BCA B', 'BCA B'),
    ]

    name = models.CharField(max_length=150)
    roll_number = models.CharField(max_length=50, unique=True)
    batch = models.CharField(max_length=10, choices=BATCH_CHOICES)
    email = models.EmailField(max_length=254)
    registered_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-registered_at']

    def save(self, *args, **kwargs):
        if self.roll_number:
            self.roll_number = self.roll_number.strip().upper()
        if self.name:
            self.name = self.name.strip()
        if self.email:
            self.email = self.email.strip().lower()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.name} ({self.roll_number} - {self.batch})"
