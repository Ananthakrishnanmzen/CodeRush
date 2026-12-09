from io import BytesIO
from django.test import TestCase, Client
from django.urls import reverse
from django.contrib.auth.models import User
from django.core.management import call_command
import openpyxl

from students.models import Student
from quiz.models import Level, Question, StudentAnswer
from quiz.services import recalculate_final_result
from results.models import FinalResult


class CodeRushEndToEndTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command('seed_questions')
        cls.admin_user = User.objects.create_superuser(
            username='admin',
            email='admin@coderush.local',
            password='AdminPassword123!'
        )

    def setUp(self):
        self.client = Client()

    def test_landing_page_branding_and_source(self):
        resp = self.client.get(reverse('students:landing'))
        self.assertEqual(resp.status_code, 200)
        html = resp.content.decode('utf-8')
        self.assertIn('CodeRush', html)
        self.assertIn('SOURCE', html)
        self.assertIn('Shambhagiri Outreach for Upskilling Research Creativity and Exploration', html)
        self.assertIn('START CHALLENGE', html)
        self.assertNotIn('SoC CodeRush', html)
        self.assertNotIn('admin-dashboard', html)

    def test_question_distribution_is_exact_30(self):
        self.assertEqual(Level.objects.count(), 5)
        self.assertEqual(Question.objects.filter(level__number=1, question_type='MCQ').count(), 9)
        self.assertEqual(Question.objects.filter(level__number=2, question_type='MCQ').count(), 8)
        self.assertEqual(Question.objects.filter(level__number=3, question_type='MCQ').count(), 8)
        self.assertEqual(Question.objects.filter(level__number=4, question_type='SHORT_ANSWER').count(), 3)
        self.assertEqual(Question.objects.filter(level__number=5, question_type='CODE').count(), 2)
        self.assertEqual(Question.objects.count(), 30)

    def test_student_registration_and_duplicate_roll_prevention(self):
        # Non-numeric roll number should be rejected
        bad_resp = self.client.post(reverse('students:register'), {
            'name': 'Aarav Sharma',
            'roll_number': 'BCA101',
            'batch': 'BCA A',
            'email': 'aarav@example.com',
        })
        self.assertEqual(bad_resp.status_code, 200)
        self.assertEqual(Student.objects.count(), 0)
        self.assertIn('positive number', bad_resp.content.decode('utf-8'))

        resp = self.client.post(reverse('students:register'), {
            'name': 'Aarav Sharma',
            'roll_number': '15',
            'batch': 'BCA A',
            'email': 'aarav@example.com',
        })
        self.assertRedirects(resp, reverse('quiz:level_view', args=[1]))
        self.assertEqual(Student.objects.count(), 1)
        student = Student.objects.first()
        self.assertEqual(student.roll_number, '15')
        self.assertEqual(student.batch, 'BCA A')
        self.assertTrue(FinalResult.objects.filter(student=student, is_completed=False).exists())

        client2 = Client()
        resp2 = client2.post(reverse('students:register'), {
            'name': 'Duplicate User',
            'roll_number': '015',
            'batch': 'BCA B',
            'email': 'dup@example.com',
        })
        self.assertEqual(resp2.status_code, 200)
        self.assertEqual(Student.objects.count(), 1)
        self.assertIn('already registered', resp2.content.decode('utf-8'))

        # Old batch choices like IMCA should be rejected
        resp3 = client2.post(reverse('students:register'), {
            'name': 'Invalid Batch User',
            'roll_number': '56',
            'batch': 'IMCA',
            'email': 'inv@example.com',
        })
        self.assertEqual(resp3.status_code, 200)
        self.assertEqual(Student.objects.count(), 1)

    def test_level_progression_and_celebration_no_score_leak(self):
        self.client.post(reverse('students:register'), {
            'name': 'Priya Nair',
            'roll_number': '4',
            'batch': 'BCA B',
            'email': 'priya@example.com',
        })

        resp_l2 = self.client.get(reverse('quiz:level_view', args=[2]))
        self.assertRedirects(resp_l2, reverse('quiz:level_view', args=[1]))

        resp_l5 = self.client.get(reverse('quiz:level_view', args=[5]))
        self.assertRedirects(resp_l5, reverse('quiz:level_view', args=[1]))

        l1_questions = Question.objects.filter(level__number=1)
        l1_post = {f'question_{q.id}': q.correct_option for q in l1_questions}
        resp_sub1 = self.client.post(reverse('quiz:level_view', args=[1]), l1_post)
        self.assertRedirects(resp_sub1, reverse('quiz:level_completed', args=[1]))

        resp_cel = self.client.get(reverse('quiz:level_completed', args=[1]))
        cel_html = resp_cel.content.decode('utf-8')
        self.assertIn('LEVEL COMPLETED!', cel_html)
        self.assertIn('NEXT LEVEL UNLOCKED', cel_html)
        self.assertIn('GO TO NEXT LEVEL', cel_html)
        self.assertNotIn('9 / 30', cel_html)
        self.assertNotIn('Accuracy', cel_html)

    def test_full_5_level_flow_manual_code_review_and_excel_export(self):
        Student.objects.create(
            name='Incomplete Student',
            roll_number='99',
            batch='BCA B',
            email='incomplete@example.com',
        )

        self.client.post(reverse('students:register'), {
            'name': 'Rohan Verma',
            'roll_number': '56',
            'batch': 'BCA A',
            'email': 'rohan@example.com',
        })
        student = Student.objects.get(roll_number='56')

        for lvl_num in (1, 2, 3):
            qs = Question.objects.filter(level__number=lvl_num)
            post_data = {f'question_{q.id}': q.correct_option for q in qs}
            resp = self.client.post(reverse('quiz:level_view', args=[lvl_num]), post_data)
            self.assertRedirects(resp, reverse('quiz:level_completed', args=[lvl_num]))

        l4_qs = list(Question.objects.filter(level__number=4).order_by('order'))
        l4_post = {
            f'question_{l4_qs[0].id}': '  11  ',
            f'question_{l4_qs[1].id}': '6',
            f'question_{l4_qs[2].id}': '20   40',
        }
        resp_l4 = self.client.post(reverse('quiz:level_view', args=[4]), l4_post)
        self.assertRedirects(resp_l4, reverse('quiz:level_completed', args=[4]))

        # Level 5: submitted for manual admin review (0 marks initially)
        l5_qs = list(Question.objects.filter(level__number=5).order_by('order'))
        l5_post = {
            f'question_{l5_qs[0].id}': '#include <stdio.h>\nint main(){int a,b;scanf("%d%d",&a,&b);printf("%d",a+b);return 0;}',
            f'question_{l5_qs[1].id}': '#include <stdio.h>\nint main(){int n;scanf("%d",&n);printf(n%2==0?"Even":"Odd");return 0;}',
        }
        resp_l5 = self.client.post(reverse('quiz:level_view', args=[5]), l5_post)
        self.assertRedirects(resp_l5, reverse('quiz:level_completed', args=[5]))

        # Verify Level 5 answers are Pending Review with 0 marks initially
        l5_ans = StudentAnswer.objects.filter(student=student, question__level__number=5)
        self.assertEqual(l5_ans.count(), 2)
        for ans in l5_ans:
            self.assertEqual(ans.marks_obtained, 0)
            self.assertEqual(ans.review_status, 'Pending Review')

        # Initial score is 28 / 30 (Levels 1-4 all correct, Level 5 pending review)
        final_res = FinalResult.objects.get(student=student)
        self.assertEqual(final_res.total_score, 28)
        self.assertTrue(final_res.is_completed)

        # Student result page must NOT display any score, marks, or accuracy
        resp_res = self.client.get(reverse('results:student_result'))
        self.assertEqual(resp_res.status_code, 200)
        res_html = resp_res.content.decode('utf-8')
        self.assertIn('Submission Recorded', res_html.replace('SUBMISSION RECORDED', 'Submission Recorded'))
        self.assertNotIn('100.0%', res_html)
        self.assertNotIn('Final Score', res_html)

        # Student cannot access admin dashboard, leaderboard API, code-answers API, or Excel export
        self.assertEqual(self.client.get(reverse('results:admin_dashboard')).status_code, 302)
        self.assertEqual(self.client.get(reverse('results:leaderboard_data')).status_code, 403)
        self.assertEqual(
            self.client.get(reverse('results:student_code_answers', args=[student.id])).status_code,
            403,
        )
        self.assertEqual(self.client.get(reverse('results:export_excel')).status_code, 302)

        # Admin login, code review modal endpoints, dashboard & Excel export
        admin_client = Client()
        admin_client.force_login(self.admin_user)

        code_get = admin_client.get(reverse('results:student_code_answers', args=[student.id]))
        self.assertEqual(code_get.status_code, 200)
        code_json = code_get.json()
        self.assertEqual(len(code_json['answers']), 2)

        grade_post = admin_client.post(
            reverse('results:grade_student_code', args=[student.id]),
            {f'score_{ans["answer_id"]}': '1' for ans in code_json['answers']},
        )
        self.assertEqual(grade_post.status_code, 200)
        self.assertEqual(grade_post.json()['total_score'], 30)

        dash_resp = admin_client.get(reverse('results:admin_dashboard'))
        self.assertEqual(dash_resp.status_code, 200)
        self.assertIn('Rohan Verma', dash_resp.content.decode('utf-8'))

        lb_resp = admin_client.get(reverse('results:leaderboard_data'))
        self.assertEqual(lb_resp.status_code, 200)
        lb_json = lb_resp.json()
        self.assertEqual(lb_json['total_registered'], 2)
        self.assertEqual(lb_json['completed_count'], 1)
        self.assertEqual(lb_json['not_completed_count'], 1)

        excel_resp = admin_client.get(reverse('results:export_excel'))
        self.assertEqual(excel_resp.status_code, 200)
        self.assertIn('CodeRush_Student_Results.xlsx', excel_resp['Content-Disposition'])

        wb = openpyxl.load_workbook(BytesIO(excel_resp.content))
        ws = wb.active
        rows = list(ws.iter_rows(values_only=True))
        self.assertEqual(rows[0], ('Sl. No.', 'Name', 'Roll Number', 'Batch', 'Email', 'Score', 'Total Marks', 'Completion Status'))
        rolls = {r[2]: r for r in rows[1:]}
        self.assertIn('56', rolls)
        self.assertEqual(rolls['56'][5], 30)
        self.assertEqual(rolls['56'][7], 'Completed')
        self.assertIn('99', rolls)
        self.assertEqual(rolls['99'][5], 0)
        self.assertEqual(rolls['99'][7], 'Not Completed')
