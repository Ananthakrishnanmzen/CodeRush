from django.urls import path
from . import views

app_name = 'results'

urlpatterns = [
    path('my-result/', views.student_result, name='student_result'),
    path('admin-login/', views.admin_login, name='admin_login'),
    path('admin-logout/', views.admin_logout, name='admin_logout'),
    path('admin-dashboard/', views.admin_dashboard, name='admin_dashboard'),
    path('admin-dashboard/leaderboard-data/', views.leaderboard_data, name='leaderboard_data'),
    path('admin-dashboard/student/<int:student_id>/code-answers/', views.student_code_answers, name='student_code_answers'),
    path('admin-dashboard/student/<int:student_id>/grade-code/', views.grade_student_code, name='grade_student_code'),
    path('admin-dashboard/export-excel/', views.export_excel, name='export_excel'),
]
