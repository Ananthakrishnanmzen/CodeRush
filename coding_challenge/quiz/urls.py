from django.urls import path
from . import views

app_name = 'quiz'

urlpatterns = [
    path('', views.arena, name='arena'),
    path('level/<int:level_number>/', views.level_view, name='level_view'),
    path('level/<int:level_number>/completed/', views.level_completed, name='level_completed'),
]
