-- ============================================================================
-- CodeRush - Seed 5 Levels and 30 Predefined C Programming Questions
-- Run this in the Supabase SQL Editor AFTER running supabase/schema.sql.
-- Safe to re-run (idempotent via ON CONFLICT DO UPDATE).
-- ============================================================================

-- 1. Seed Levels
INSERT INTO public.levels (number, title, description, question_type)
VALUES
  (1, 'C Fundamentals', 'Variables, data types, operators, basic I/O, and conditional statements.', 'MCQ'),
  (2, 'Control Flow, Arrays & Functions', 'Loops, 1D/2D arrays, strings, and modular functions.', 'MCQ'),
  (3, 'Pointers, Memory & Structures', 'Pointers, arrays with pointers, structs, storage classes, and bitwise ops.', 'MCQ'),
  (4, 'Output Prediction Arena', 'Predict the exact one-line output of well-defined C programs.', 'SHORT_ANSWER'),
  (5, 'C Coding Finale', 'Write short C programs submitted for manual admin review.', 'CODE')
ON CONFLICT (number) DO UPDATE SET
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  question_type = EXCLUDED.question_type;

-- 2. Seed Levels 1-3 (25 MCQs)
WITH mcq_data (level_num, order_num, question_text, code_snippet, option_a, option_b, option_c, option_d, correct_option) AS (
  VALUES
    -- LEVEL 1: 9 MCQs
    (1, 1, 'Which header file is required to use printf() and scanf() in C?', '',
      '<stdlib.h>', '<stdio.h>', '<string.h>', '<math.h>', 'B'),
    (1, 2, 'Which of the following is a valid C variable identifier?', '',
      '2nd_value', 'float', '_counter_1', 'my-var', 'C'),
    (1, 3, 'What is the result of the integer division expression 17 / 5 in C?', '',
      '3.4', '3', '2', '4', 'B'),
    (1, 4, 'Which format specifier is used to print a single character in C?', '',
      '%s', '%d', '%c', '%f', 'C'),
    (1, 5, 'What is the value of 15 % 4 in C?', '',
      '3', '4', '1', '0', 'A'),
    (1, 6, 'Which operator is used to find the memory size (in bytes) of a data type or variable in C?', '',
      'length()', 'sizeof', 'typeof', 'memsize', 'B'),
    (1, 7, 'In C, every statement must end with which symbol?', '',
      'Colon (:)', 'Comma (,)', 'Semicolon (;)', 'Period (.)', 'C'),
    (1, 8, 'Which logical operator represents logical AND in C?', '',
      '&', '&&', '|', '||', 'B'),
    (1, 9, 'What does the break statement do inside a switch block?', '',
      'Restarts the switch block', 'Exits the switch block immediately', 'Skips to the default case', 'Terminates the entire program', 'B'),

    -- LEVEL 2: 8 MCQs
    (2, 1, 'Which loop in C is guaranteed to execute its body at least once?', '',
      'for loop', 'while loop', 'do-while loop', 'foreach loop', 'C'),
    (2, 2, 'What is the index of the first element in a C array declared as int arr[10];?', '',
      '1', '0', '-1', '10', 'B'),
    (2, 3, 'Which character marks the end of a C-style string?', '',
      '\n', '\t', '\0', 'EOF', 'C'),
    (2, 4, E'How many times will the loop body execute?\nfor(int i = 0; i < 5; i++) { /* body */ }', '',
      '4', '5', '6', 'Infinite', 'B'),
    (2, 5, 'What is the return type of a function that does not return any value?', '',
      'int', 'null', 'void', 'empty', 'C'),
    (2, 6, 'Which standard library function is used to find the length of a string (excluding the null terminator)?', '',
      'strcmp()', 'strcpy()', 'strlen()', 'strcat()', 'C'),
    (2, 7, 'What happens when continue is executed inside a for loop?', '',
      'The loop terminates immediately', 'The current iteration is skipped and control moves to the update/condition step', 'The program exits', 'The loop restarts from i = 0', 'B'),
    (2, 8, 'In C, array arguments passed to a function are passed as:', '',
      'A full copy of all elements', 'A pointer to the first element of the array', 'A reference variable', 'A constant integer', 'B'),

    -- LEVEL 3: 8 MCQs
    (3, 1, 'Which operator is used to obtain the memory address of a variable in C?', '',
      '*', '&', '->', '%', 'B'),
    (3, 2, 'If int x = 10; int *p = &x; what does *p evaluate to?', '',
      'The address of x', '10', 'The address of p', 'Compilation error', 'B'),
    (3, 3, 'Which keyword is used to define a user-defined composite data type grouping different types together?', '',
      'class', 'struct', 'array', 'typedef_only', 'B'),
    (3, 4, 'Which storage class retains a local variable''s value across multiple function calls?', '',
      'auto', 'register', 'static', 'extern', 'C'),
    (3, 5, 'What is the result of the bitwise expression 6 & 3 in C?', '',
      '7', '2', '1', '0', 'B'),
    (3, 6, 'Which preprocessor directive is used to define a constant macro in C?', '',
      '#include', '#define', '#ifdef', '#pragma', 'B'),
    (3, 7, 'Which operator is used to access a member of a structure through a pointer to that structure?', '',
      '.', '::', '->', '&', 'C'),
    (3, 8, 'Which function dynamically allocates memory and initializes all allocated bytes to zero?', '',
      'malloc()', 'calloc()', 'realloc()', 'free()', 'B')
)
INSERT INTO public.questions (
  level_id, order_num, question_type, question_text, code_snippet,
  option_a, option_b, option_c, option_d, correct_option, marks
)
SELECT
  l.id, m.order_num, 'MCQ', m.question_text, m.code_snippet,
  m.option_a, m.option_b, m.option_c, m.option_d, m.correct_option, 1
FROM mcq_data m
JOIN public.levels l ON l.number = m.level_num
ON CONFLICT (level_id, order_num) DO UPDATE SET
  question_type = EXCLUDED.question_type,
  question_text = EXCLUDED.question_text,
  code_snippet = EXCLUDED.code_snippet,
  option_a = EXCLUDED.option_a,
  option_b = EXCLUDED.option_b,
  option_c = EXCLUDED.option_c,
  option_d = EXCLUDED.option_d,
  correct_option = EXCLUDED.correct_option,
  marks = EXCLUDED.marks;

-- 3. Seed Level 4 (3 Output Prediction Questions)
WITH l4_data (order_num, question_text, code_snippet, expected_output, accepted_answers) AS (
  VALUES
    (
      1,
      'What is the exact one-line output of the following C program?',
      E'#include <stdio.h>\n\nint main() {\n    int a = 4, b = 7;\n    int c = a * 2 + b / 2;\n    printf("%d", c);\n    return 0;\n}',
      '11',
      '11'
    ),
    (
      2,
      'What is the exact one-line output of the following C program?',
      E'#include <stdio.h>\n\nint main() {\n    int sum = 0;\n    for (int i = 1; i <= 4; i++) {\n        if (i % 2 == 0) {\n            sum += i;\n        }\n    }\n    printf("%d", sum);\n    return 0;\n}',
      '6',
      '6'
    ),
    (
      3,
      'What is the exact one-line output of the following C program?',
      E'#include <stdio.h>\n\nint main() {\n    int arr[] = {10, 20, 30, 40};\n    int *p = arr;\n    printf("%d %d", *(p + 1), *(p + 3));\n    return 0;\n}',
      '20 40',
      '20 40'
    )
)
INSERT INTO public.questions (
  level_id, order_num, question_type, question_text, code_snippet,
  expected_output, accepted_answers, marks
)
SELECT
  l.id, d.order_num, 'SHORT_ANSWER', d.question_text, d.code_snippet,
  d.expected_output, d.accepted_answers, 1
FROM l4_data d
JOIN public.levels l ON l.number = 4
ON CONFLICT (level_id, order_num) DO UPDATE SET
  question_type = EXCLUDED.question_type,
  question_text = EXCLUDED.question_text,
  code_snippet = EXCLUDED.code_snippet,
  expected_output = EXCLUDED.expected_output,
  accepted_answers = EXCLUDED.accepted_answers,
  marks = EXCLUDED.marks;

-- 4. Seed Level 5 (2 Short C Programming Questions + Test Cases)
WITH l5_data (order_num, question_text, starter_code) AS (
  VALUES
    (
      1,
      'Write a C program that reads two integers from standard input (stdin) and prints their sum.',
      E'#include <stdio.h>\n\nint main() {\n    int a, b;\n    // Read a and b, then print their sum\n    \n    return 0;\n}\n'
    ),
    (
      2,
      'Write a C program that reads an integer N from standard input (stdin) and prints "Even" if N is even, or "Odd" if N is odd (without quotes).',
      E'#include <stdio.h>\n\nint main() {\n    int n;\n    // Read n, then print Even or Odd\n    \n    return 0;\n}\n'
    )
)
INSERT INTO public.questions (
  level_id, order_num, question_type, question_text, starter_code, marks
)
SELECT
  l.id, d.order_num, 'CODE', d.question_text, d.starter_code, 1
FROM l5_data d
JOIN public.levels l ON l.number = 5
ON CONFLICT (level_id, order_num) DO UPDATE SET
  question_type = EXCLUDED.question_type,
  question_text = EXCLUDED.question_text,
  starter_code = EXCLUDED.starter_code,
  marks = EXCLUDED.marks;

WITH tc_data (q_order, tc_order, input_data, expected_output, is_required) AS (
  VALUES
    (1, 1, E'5 7\n', '12', TRUE),
    (1, 2, E'-3 10\n', '7', TRUE),
    (1, 3, E'0 0\n', '0', TRUE),
    (2, 1, E'8\n', 'Even', TRUE),
    (2, 2, E'13\n', 'Odd', TRUE),
    (2, 3, E'0\n', 'Even', TRUE)
)
INSERT INTO public.coding_test_cases (question_id, order_num, input_data, expected_output, is_required)
SELECT
  q.id, t.tc_order, t.input_data, t.expected_output, t.is_required
FROM tc_data t
JOIN public.levels l ON l.number = 5
JOIN public.questions q ON q.level_id = l.id AND q.order_num = t.q_order
ON CONFLICT (question_id, order_num) DO UPDATE SET
  input_data = EXCLUDED.input_data,
  expected_output = EXCLUDED.expected_output,
  is_required = EXCLUDED.is_required;
