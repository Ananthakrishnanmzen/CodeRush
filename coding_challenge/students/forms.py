from django import forms
from .models import Student


class StudentRegistrationForm(forms.ModelForm):
    class Meta:
        model = Student
        fields = ['name', 'roll_number', 'batch', 'email']
        widgets = {
            'name': forms.TextInput(attrs={
                'class': 'form-control cyber-input',
                'placeholder': 'Enter your full name',
                'autocomplete': 'name',
                'required': True,
            }),
            'roll_number': forms.TextInput(attrs={
                'class': 'form-control cyber-input',
                'placeholder': 'e.g. 1, 15, 56',
                'inputmode': 'numeric',
                'pattern': '[0-9]+',
                'autocomplete': 'off',
                'required': True,
            }),
            'batch': forms.Select(attrs={
                'class': 'form-select cyber-input',
                'required': True,
            }),
            'email': forms.EmailInput(attrs={
                'class': 'form-control cyber-input',
                'placeholder': 'you@example.com',
                'autocomplete': 'email',
                'required': True,
            }),
        }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields['batch'].choices = [('', 'Select your batch')] + list(Student.BATCH_CHOICES)
        for field in self.fields.values():
            field.required = True

    def clean_name(self):
        name = self.cleaned_data.get('name', '').strip()
        if len(name) < 2:
            raise forms.ValidationError('Please enter your full name (at least 2 characters).')
        return name

    def clean_roll_number(self):
        raw_roll = self.cleaned_data.get('roll_number', '').strip()
        if not raw_roll:
            raise forms.ValidationError('Roll number is required.')
        if not raw_roll.isdigit() or int(raw_roll) <= 0:
            raise forms.ValidationError('Roll number must be a positive number (e.g., 1, 4, 15, 56).')
        roll = str(int(raw_roll))
        if Student.objects.filter(roll_number=roll).exists():
            raise forms.ValidationError(
                f'Roll number "{roll}" is already registered. Duplicate registrations are not allowed.'
            )
        return roll

    def clean_email(self):
        email = self.cleaned_data.get('email', '').strip().lower()
        if not email:
            raise forms.ValidationError('A valid email address is required.')
        return email
