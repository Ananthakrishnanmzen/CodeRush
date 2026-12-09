from django.urls import path
from . import views

app_name = 'students'

urlpatterns = [
    path('', views.landing, name='landing'),
    path('register/', views.register, name='register'),
]
