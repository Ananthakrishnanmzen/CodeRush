from django.core.management.base import BaseCommand
from quiz.models import Level, Question, CodingTestCase


class Command(BaseCommand):
    help = 'Seed the 5 levels and 30 predefined C programming questions for CodeRush.'

    def handle(self, *args, **options):
        levels_data = [
            {
                'number': 1,
                'title': 'C Fundamentals',
                'description': 'Variables, data types, operators, basic I/O, and conditional statements.',
                'question_type': 'MCQ',
            },
            {
                'number': 2,
                'title': 'Control Flow, Arrays & Functions',
                'description': 'Loops, 1D/2D arrays, strings, and modular functions.',
                'question_type': 'MCQ',
            },
            {
                'number': 3,
                'title': 'Pointers, Memory & Structures',
                'description': 'Pointers, arrays with pointers, structs, storage classes, and bitwise ops.',
                'question_type': 'MCQ',
            },
            {
                'number': 4,
                'title': 'Output Prediction Arena',
                'description': 'Predict the exact one-line output of well-defined C programs.',
                'question_type': 'SHORT_ANSWER',
            },
            {
                'number': 5,
                'title': 'C Coding Finale',
                'description': 'Write short C programs submitted for manual admin review.',
                'question_type': 'CODE',
            },
        ]

        level_objs = {}
        for ld in levels_data:
            lvl, _ = Level.objects.update_or_create(
                number=ld['number'],
                defaults={
                    'title': ld['title'],
                    'description': ld['description'],
                    'question_type': ld['question_type'],
                },
            )
            level_objs[ld['number']] = lvl

        # Clear existing questions if re-seeding? Only if no questions exist, or update_or_create by (level, order).
        # Using update_or_create by (level, order) preserves IDs if already seeded.
        questions_data = [
            # ---------------- LEVEL 1: 9 MCQs ----------------
            (1, 1, 'MCQ', 'Which header file is required to use printf() and scanf() in C?', '',
             '<stdlib.h>', '<stdio.h>', '<string.h>', '<math.h>', 'B'),
            (1, 2, 'MCQ', 'Which of the following is a valid C variable identifier?', '',
             '2nd_value', 'float', '_counter_1', 'my-var', 'C'),
            (1, 3, 'MCQ', 'What is the result of the integer division expression 17 / 5 in C?', '',
             '3.4', '3', '2', '4', 'B'),
            (1, 4, 'MCQ', 'Which format specifier is used to print a single character in C?', '',
             '%s', '%d', '%c', '%f', 'C'),
            (1, 5, 'MCQ', 'What is the value of 15 % 4 in C?', '',
             '3', '4', '1', '0', 'A'),
            (1, 6, 'MCQ', 'Which operator is used to find the memory size (in bytes) of a data type or variable in C?', '',
             'length()', 'sizeof', 'typeof', 'memsize', 'B'),
            (1, 7, 'MCQ', 'In C, every statement must end with which symbol?', '',
             'Colon (:)', 'Comma (,)', 'Semicolon (;)', 'Period (.)', 'C'),
            (1, 8, 'MCQ', 'Which logical operator represents logical AND in C?', '',
             '&', '&&', '|', '||', 'B'),
            (1, 9, 'MCQ', 'What does the break statement do inside a switch block?', '',
             'Restarts the switch block', 'Exits the switch block immediately', 'Skips to the default case', 'Terminates the entire program', 'B'),

            # ---------------- LEVEL 2: 8 MCQs ----------------
            (2, 1, 'MCQ', 'Which loop in C is guaranteed to execute its body at least once?', '',
             'for loop', 'while loop', 'do-while loop', 'foreach loop', 'C'),
            (2, 2, 'MCQ', 'What is the index of the first element in a C array declared as int arr[10];?', '',
             '1', '0', '-1', '10', 'B'),
            (2, 3, 'MCQ', 'Which character marks the end of a C-style string?', '',
             '\\n', '\\t', '\\0', 'EOF', 'C'),
            (2, 4, 'MCQ', 'How many times will the loop body execute?\nfor(int i = 0; i < 5; i++) { /* body */ }', '',
             '4', '5', '6', 'Infinite', 'B'),
            (2, 5, 'MCQ', 'What is the return type of a function that does not return any value?', '',
             'int', 'null', 'void', 'empty', 'C'),
            (2, 6, 'MCQ', 'Which standard library function is used to find the length of a string (excluding the null terminator)?', '',
             'strcmp()', 'strcpy()', 'strlen()', 'strcat()', 'C'),
            (2, 7, 'MCQ', 'What happens when continue is executed inside a for loop?', '',
             'The loop terminates immediately', 'The current iteration is skipped and control moves to the update/condition step', 'The program exits', 'The loop restarts from i = 0', 'B'),
            (2, 8, 'MCQ', 'In C, array arguments passed to a function are passed as:', '',
             'A full copy of all elements', 'A pointer to the first element of the array', 'A reference variable', 'A constant integer', 'B'),

            # ---------------- LEVEL 3: 8 MCQs ----------------
            (3, 1, 'MCQ', 'Which operator is used to obtain the memory address of a variable in C?', '',
             '*', '&', '->', '%', 'B'),
            (3, 2, 'MCQ', 'If int x = 10; int *p = &x; what does *p evaluate to?', '',
             'The address of x', '10', 'The address of p', 'Compilation error', 'B'),
            (3, 3, 'MCQ', 'Which keyword is used to define a user-defined composite data type grouping different types together?', '',
             'class', 'struct', 'array', 'typedef_only', 'B'),
            (3, 4, 'MCQ', 'Which storage class retains a local variable\'s value across multiple function calls?', '',
             'auto', 'register', 'static', 'extern', 'C'),
            (3, 5, 'MCQ', 'What is the result of the bitwise expression 6 & 3 in C?', '',
             '7', '2', '1', '0', 'B'),
            (3, 6, 'MCQ', 'Which preprocessor directive is used to define a constant macro in C?', '',
             '#include', '#define', '#ifdef', '#pragma', 'B'),
            (3, 7, 'MCQ', 'Which operator is used to access a member of a structure through a pointer to that structure?', '',
             '.', '::', '->', '&', 'C'),
            (3, 8, 'MCQ', 'Which function dynamically allocates memory and initializes all allocated bytes to zero?', '',
             'malloc()', 'calloc()', 'realloc()', 'free()', 'B'),
        ]

        for lvl_num, order, q_type, q_text, snippet, oa, ob, oc, od, corr in questions_data:
            Question.objects.update_or_create(
                level=level_objs[lvl_num],
                order=order,
                defaults={
                    'question_type': q_type,
                    'question_text': q_text,
                    'code_snippet': snippet,
                    'option_a': oa,
                    'option_b': ob,
                    'option_c': oc,
                    'option_d': od,
                    'correct_option': corr,
                    'marks': 1,
                },
            )

        # ---------------- LEVEL 4: 3 Output Prediction Questions ----------------
        level4_questions = [
            {
                'order': 1,
                'question_text': 'What is the exact one-line output of the following C program?',
                'code_snippet': (
                    '#include <stdio.h>\n\n'
                    'int main() {\n'
                    '    int a = 4, b = 7;\n'
                    '    int c = a * 2 + b / 2;\n'
                    '    printf("%d", c);\n'
                    '    return 0;\n'
                    '}'
                ),
                'expected_output': '11',
                'accepted_answers': '11',
            },
            {
                'order': 2,
                'question_text': 'What is the exact one-line output of the following C program?',
                'code_snippet': (
                    '#include <stdio.h>\n\n'
                    'int main() {\n'
                    '    int sum = 0;\n'
                    '    for (int i = 1; i <= 4; i++) {\n'
                    '        if (i % 2 == 0) {\n'
                    '            sum += i;\n'
                    '        }\n'
                    '    }\n'
                    '    printf("%d", sum);\n'
                    '    return 0;\n'
                    '}'
                ),
                'expected_output': '6',
                'accepted_answers': '6',
            },
            {
                'order': 3,
                'question_text': 'What is the exact one-line output of the following C program?',
                'code_snippet': (
                    '#include <stdio.h>\n\n'
                    'int main() {\n'
                    '    int arr[] = {10, 20, 30, 40};\n'
                    '    int *p = arr;\n'
                    '    printf("%d %d", *(p + 1), *(p + 3));\n'
                    '    return 0;\n'
                    '}'
                ),
                'expected_output': '20 40',
                'accepted_answers': '20 40',
            },
        ]

        for l4 in level4_questions:
            Question.objects.update_or_create(
                level=level_objs[4],
                order=l4['order'],
                defaults={
                    'question_type': 'SHORT_ANSWER',
                    'question_text': l4['question_text'],
                    'code_snippet': l4['code_snippet'],
                    'expected_output': l4['expected_output'],
                    'accepted_answers': l4['accepted_answers'],
                    'marks': 1,
                },
            )

        # ---------------- LEVEL 5: 2 Short C Programming Questions ----------------
        level5_questions = [
            {
                'order': 1,
                'question_text': (
                    'Write a C program that reads two integers from standard input (stdin) '
                    'and prints their sum.'
                ),
                'starter_code': (
                    '#include <stdio.h>\n\n'
                    'int main() {\n'
                    '    int a, b;\n'
                    '    // Read a and b, then print their sum\n'
                    '    \n'
                    '    return 0;\n'
                    '}\n'
                ),
                'test_cases': [
                    {'order': 1, 'input_data': '5 7\n', 'expected_output': '12', 'is_required': True},
                    {'order': 2, 'input_data': '-3 10\n', 'expected_output': '7', 'is_required': True},
                    {'order': 3, 'input_data': '0 0\n', 'expected_output': '0', 'is_required': True},
                ],
            },
            {
                'order': 2,
                'question_text': (
                    'Write a C program that reads an integer N from standard input (stdin) '
                    'and prints "Even" if N is even, or "Odd" if N is odd (without quotes).'
                ),
                'starter_code': (
                    '#include <stdio.h>\n\n'
                    'int main() {\n'
                    '    int n;\n'
                    '    // Read n, then print Even or Odd\n'
                    '    \n'
                    '    return 0;\n'
                    '}\n'
                ),
                'test_cases': [
                    {'order': 1, 'input_data': '8\n', 'expected_output': 'Even', 'is_required': True},
                    {'order': 2, 'input_data': '13\n', 'expected_output': 'Odd', 'is_required': True},
                    {'order': 3, 'input_data': '0\n', 'expected_output': 'Even', 'is_required': True},
                ],
            },
        ]

        for l5 in level5_questions:
            q, _ = Question.objects.update_or_create(
                level=level_objs[5],
                order=l5['order'],
                defaults={
                    'question_type': 'CODE',
                    'question_text': l5['question_text'],
                    'starter_code': l5['starter_code'],
                    'marks': 1,
                },
            )
            for tc in l5['test_cases']:
                CodingTestCase.objects.update_or_create(
                    question=q,
                    order=tc['order'],
                    defaults={
                        'input_data': tc['input_data'],
                        'expected_output': tc['expected_output'],
                        'is_required': tc['is_required'],
                    },
                )

        total_q = Question.objects.count()
        self.stdout.write(self.style.SUCCESS(f'Successfully seeded {len(level_objs)} levels and {total_q} questions!'))
