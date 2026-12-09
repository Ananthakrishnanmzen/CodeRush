from django.contrib import admin
from .models import Student


@admin.register(Student)
class StudentAdmin(admin.ModelAdmin):
    list_display = ('name', 'roll_number', 'batch', 'email', 'registered_at')
    list_filter = ('batch', 'registered_at')
    search_fields = ('name', 'roll_number', 'email')
    ordering = ('-registered_at',)
