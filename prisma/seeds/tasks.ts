import { faker } from '@faker-js/faker';
import { PrismaClient } from '../../src/generated/prisma/client';

const LANGUAGES = ['javascript', 'golang', 'python'] as const;

interface TaskTemplate {
  title: string;
  descriptionHtml: string;
  testCases: { input: string; expected: string }[];
  initialCode: Record<string, string>;
}

const TASKS: TaskTemplate[] = [
  {
    title: 'Сумма двух чисел',
    descriptionHtml: `
      <h2>Сумма двух чисел</h2>
      <p>Даны два целых числа <code>a</code> и <code>b</code>. Верните их сумму.</p>

      <h3>Пример 1</h3>
      <pre><code>Вход: a = 2, b = 3
Выход: 5
Объяснение: 2 + 3 = 5</code></pre>

      <h3>Пример 2</h3>
      <pre><code>Вход: a = -1, b = 1
Выход: 0
Объяснение: -1 + 1 = 0</code></pre>

      <h3>Ограничения</h3>
      <ul>
        <li><code>-10^9 &lt;= a, b &lt;= 10^9</code></li>
        <li>Результат помещается в 32-битное знаковое целое.</li>
      </ul>

      <blockquote>
        <p><strong>Подсказка:</strong> В выбранном вами языке уже есть оператор <code>+</code> для целых чисел.</p>
      </blockquote>
    `,
    testCases: [
      { input: JSON.stringify([2, 3]), expected: '5' },
      { input: JSON.stringify([-1, 1]), expected: '0' },
      { input: JSON.stringify([100, 250]), expected: '350' },
    ],
    initialCode: {
      javascript:
        'function solution(a, b) {\n  // Напишите ваш код здесь\n  return a + b;\n}',
      golang:
        'func solution(a int, b int) int {\n    // Напишите ваш код здесь\n    return a + b\n}',
      python:
        'def solution(a, b):\n    # Напишите ваш код здесь\n    return a + b',
    },
  },
  {
    title: 'Разворот строки',
    descriptionHtml: `
      <h2>Разворот строки</h2>
      <p>Дана строка <code>s</code>. Верните новую строку с символами в обратном порядке.</p>

      <h3>Пример 1</h3>
      <pre><code>Вход: s = "hello"
Выход: "olleh"</code></pre>

      <h3>Пример 2</h3>
      <pre><code>Вход: s = "a"
Выход: "a"</code></pre>

      <h3>Подход</h3>
      <ol>
        <li>Преобразуйте строку в изменяемую последовательность (массив / срез рун / список).</li>
        <li>Поменяйте символы с обоих концов, двигаясь к центру.</li>
        <li>Соберите последовательность обратно в строку.</li>
      </ol>

      <h3>Ограничения</h3>
      <ul>
        <li><code>0 &lt;= s.length &lt;= 10^5</code></li>
        <li><code>s</code> состоит из печатных ASCII-символов.</li>
      </ul>

      <blockquote>
        <p><strong>Примечание:</strong> В Go предпочитайте <code>[]rune(s)</code>, а не <code>[]byte(s)</code>, чтобы корректно работать с Unicode.</p>
      </blockquote>
    `,
    testCases: [
      { input: JSON.stringify(['hello']), expected: '"olleh"' },
      { input: JSON.stringify(['a']), expected: '"a"' },
      { input: JSON.stringify(['abcdef']), expected: '"fedcba"' },
    ],
    initialCode: {
      javascript:
        'function solution(s) {\n  // Напишите ваш код здесь\n  return s.split("").reverse().join("");\n}',
      golang:
        'func solution(s string) string {\n    // Напишите ваш код здесь\n    runes := []rune(s)\n    for i, j := 0, len(runes)-1; i < j; i, j = i+1, j-1 {\n        runes[i], runes[j] = runes[j], runes[i]\n    }\n    return string(runes)\n}',
      python:
        'def solution(s):\n    # Напишите ваш код здесь\n    return s[::-1]',
    },
  },
  {
    title: 'Факториал',
    descriptionHtml: `
      <h2>Факториал</h2>
      <p>Дано неотрицательное целое число <code>n</code>. Верните <code>n!</code> (произведение всех положительных целых чисел до <code>n</code> включительно).</p>
      <p>По определению <code>0! = 1</code>.</p>

      <h3>Пример 1</h3>
      <pre><code>Вход: n = 5
Выход: 120
Объяснение: 5! = 5 * 4 * 3 * 2 * 1 = 120</code></pre>

      <h3>Пример 2</h3>
      <pre><code>Вход: n = 0
Выход: 1</code></pre>

      <h3>Ограничения</h3>
      <ul>
        <li><code>0 &lt;= n &lt;= 12</code></li>
        <li>Результат помещается в 32-битное знаковое целое.</li>
      </ul>

      <table>
        <thead>
          <tr><th>n</th><th>n!</th></tr>
        </thead>
        <tbody>
          <tr><td>0</td><td>1</td></tr>
          <tr><td>1</td><td>1</td></tr>
          <tr><td>5</td><td>120</td></tr>
          <tr><td>7</td><td>5040</td></tr>
        </tbody>
      </table>

      <blockquote>
        <p><strong>Подсказка:</strong> Итеративный цикл проще и позволяет избежать переполнения стека.</p>
      </blockquote>
    `,
    testCases: [
      { input: JSON.stringify([0]), expected: '1' },
      { input: JSON.stringify([5]), expected: '120' },
      { input: JSON.stringify([7]), expected: '5040' },
    ],
    initialCode: {
      javascript:
        'function solution(n) {\n  // Напишите ваш код здесь\n  let result = 1;\n  for (let i = 2; i <= n; i++) result *= i;\n  return result;\n}',
      golang:
        'func solution(n int) int {\n    // Напишите ваш код здесь\n    result := 1\n    for i := 2; i <= n; i++ {\n        result *= i\n    }\n    return result\n}',
      python:
        'def solution(n):\n    # Напишите ваш код здесь\n    result = 1\n    for i in range(2, n + 1):\n        result *= i\n    return result',
    },
  },
  {
    title: 'Максимум в массиве',
    descriptionHtml: `
      <h2>Максимум в массиве</h2>
      <p>Дан непустой массив целых чисел <code>nums</code>. Верните наибольший элемент.</p>

      <h3>Пример 1</h3>
      <pre><code>Вход: nums = [1, 5, 3]
Выход: 5</code></pre>

      <h3>Пример 2</h3>
      <pre><code>Вход: nums = [-10, -2, -30]
Выход: -2
Объяснение: Все значения отрицательные; -2 — наибольшее.</code></pre>

      <h3>Подход</h3>
      <ul>
        <li>Инициализируйте <code>max</code> первым элементом.</li>
        <li>Пройдите по остальным элементам, обновляя <code>max</code> при нахождении большего значения.</li>
      </ul>

      <h3>Ограничения</h3>
      <ul>
        <li><code>1 &lt;= nums.length &lt;= 10^5</code></li>
        <li><code>-10^9 &lt;= nums[i] &lt;= 10^9</code></li>
      </ul>

      <blockquote>
        <p><strong>Внимание:</strong> Не инициализируйте <code>max</code> нулём — массив может содержать только отрицательные числа.</p>
      </blockquote>
    `,
    testCases: [
      { input: JSON.stringify([[1, 5, 3]]), expected: '5' },
      { input: JSON.stringify([[-10, -2, -30]]), expected: '-2' },
      { input: JSON.stringify([[42]]), expected: '42' },
    ],
    initialCode: {
      javascript:
        'function solution(nums) {\n  // Напишите ваш код здесь\n  return Math.max(...nums);\n}',
      golang:
        'func solution(nums []int) int {\n    // Напишите ваш код здесь\n    max := nums[0]\n    for _, v := range nums {\n        if v > max {\n            max = v\n        }\n    }\n    return max\n}',
      python:
        'def solution(nums):\n    # Напишите ваш код здесь\n    return max(nums)',
    },
  },
  {
    title: 'Проверка на палиндром',
    descriptionHtml: `
      <h2>Проверка на палиндром</h2>
      <p>Дана строка <code>s</code>. Верните <code>true</code>, если она читается одинаково слева направо и справа налево, иначе <code>false</code>.</p>

      <h3>Пример 1</h3>
      <pre><code>Вход: s = "racecar"
Выход: true</code></pre>

      <h3>Пример 2</h3>
      <pre><code>Вход: s = "hello"
Выход: false</code></pre>

      <h3>Пример 3</h3>
      <pre><code>Вход: s = "abba"
Выход: true</code></pre>

      <h3>Подход</h3>
      <p>Используйте два указателя: один в начале, другой в конце. Двигайте их навстречу друг другу, пока символы совпадают. При любом несовпадении верните <code>false</code>.</p>

      <h3>Ограничения</h3>
      <ul>
        <li><code>1 &lt;= s.length &lt;= 10^5</code></li>
        <li><code>s</code> состоит из строчных английских букв.</li>
      </ul>

      <table>
        <thead>
          <tr><th>Вход</th><th>Перевёрнутая</th><th>Результат</th></tr>
        </thead>
        <tbody>
          <tr><td>racecar</td><td>racecar</td><td>true</td></tr>
          <tr><td>hello</td><td>olleh</td><td>false</td></tr>
          <tr><td>abba</td><td>abba</td><td>true</td></tr>
        </tbody>
      </table>
    `,
    testCases: [
      { input: JSON.stringify(['racecar']), expected: 'true' },
      { input: JSON.stringify(['hello']), expected: 'false' },
      { input: JSON.stringify(['abba']), expected: 'true' },
    ],
    initialCode: {
      javascript:
        'function solution(s) {\n  // Напишите ваш код здесь\n  const rev = s.split("").reverse().join("");\n  return s === rev;\n}',
      golang:
        'func solution(s string) bool {\n    // Напишите ваш код здесь\n    runes := []rune(s)\n    for i, j := 0, len(runes)-1; i < j; i, j = i+1, j-1 {\n        if runes[i] != runes[j] {\n            return false\n        }\n    }\n    return true\n}',
      python:
        'def solution(s):\n    # Напишите ваш код здесь\n    return s == s[::-1]',
    },
  },
  {
    title: 'Подсчёт гласных',
    descriptionHtml: `
      <h2>Подсчёт гласных</h2>
      <p>Дана строка <code>s</code>. Верните количество гласных букв (<code>a, e, i, o, u</code>) в ней. Сравнение не зависит от регистра.</p>

      <h3>Пример 1</h3>
      <pre><code>Вход: s = "hello"
Выход: 2
Объяснение: 'e' и 'o' — гласные.</code></pre>

      <h3>Пример 2</h3>
      <pre><code>Вход: s = "AEIOU"
Выход: 5</code></pre>

      <h3>Пример 3</h3>
      <pre><code>Вход: s = "xyz"
Выход: 0</code></pre>

      <h3>Справка по гласным</h3>
      <table>
        <thead>
          <tr><th>Строчные</th><th>Прописные</th></tr>
        </thead>
        <tbody>
          <tr><td>a</td><td>A</td></tr>
          <tr><td>e</td><td>E</td></tr>
          <tr><td>i</td><td>I</td></tr>
          <tr><td>o</td><td>O</td></tr>
          <tr><td>u</td><td>U</td></tr>
        </tbody>
      </table>

      <h3>Ограничения</h3>
      <ul>
        <li><code>0 &lt;= s.length &lt;= 10^5</code></li>
        <li><code>s</code> состоит из ASCII-букв и пробелов.</li>
      </ul>

      <blockquote>
        <p><strong>Подсказка:</strong> Приведите строку к нижнему регистру перед подсчётом, чтобы обрабатывать оба регистра единообразно.</p>
      </blockquote>
    `,
    testCases: [
      { input: JSON.stringify(['hello']), expected: '2' },
      { input: JSON.stringify(['AEIOU']), expected: '5' },
      { input: JSON.stringify(['xyz']), expected: '0' },
    ],
    initialCode: {
      javascript:
        'function solution(s) {\n  // Напишите ваш код здесь\n  const vowels = "aeiouAEIOU";\n  let count = 0;\n  for (const ch of s) if (vowels.includes(ch)) count++;\n  return count;\n}',
      golang:
        'func solution(s string) int {\n    // Напишите ваш код здесь\n    vowels := "aeiouAEIOU"\n    count := 0\n    for _, ch := range s {\n        for _, v := range vowels {\n            if ch == v {\n                count++\n                break\n            }\n        }\n    }\n    return count\n}',
      python:
        'def solution(s):\n    # Напишите ваш код здесь\n    return sum(1 for ch in s.lower() if ch in "aeiou")',
    },
  },
  {
    title: 'Число Фибоначчи',
    descriptionHtml: `
      <h2>Число Фибоначчи</h2>
      <p>Последовательность Фибоначчи определяется так:</p>
      <pre><code>F(0) = 0
F(1) = 1
F(n) = F(n-1) + F(n-2) для n &gt; 1</code></pre>
      <p>Дано <code>n</code>. Верните <code>F(n)</code>.</p>

      <h3>Пример 1</h3>
      <pre><code>Вход: n = 0
Выход: 0</code></pre>

      <h3>Пример 2</h3>
      <pre><code>Вход: n = 10
Выход: 55</code></pre>

      <h3>Пример 3</h3>
      <pre><code>Вход: n = 15
Выход: 610</code></pre>

      <h3>Начало последовательности</h3>
      <table>
        <thead>
          <tr><th>n</th><th>0</th><th>1</th><th>2</th><th>3</th><th>4</th><th>5</th><th>6</th><th>7</th><th>8</th></tr>
        </thead>
        <tbody>
          <tr><td>F(n)</td><td>0</td><td>1</td><td>1</td><td>2</td><td>3</td><td>5</td><td>8</td><td>13</td><td>21</td></tr>
        </tbody>
      </table>

      <h3>Ограничения</h3>
      <ul>
        <li><code>0 &lt;= n &lt;= 30</code></li>
      </ul>

      <blockquote>
        <p><strong>Подсказка:</strong> Используйте итеративное решение с двумя переменными для сложности <code>O(n)</code> по времени и <code>O(1)</code> по памяти. Избегайте наивной рекурсии — она экспоненциальна.</p>
      </blockquote>
    `,
    testCases: [
      { input: JSON.stringify([0]), expected: '0' },
      { input: JSON.stringify([10]), expected: '55' },
      { input: JSON.stringify([15]), expected: '610' },
    ],
    initialCode: {
      javascript:
        'function solution(n) {\n  // Напишите ваш код здесь\n  if (n < 2) return n;\n  let a = 0, b = 1;\n  for (let i = 2; i <= n; i++) [a, b] = [b, a + b];\n  return b;\n}',
      golang:
        'func solution(n int) int {\n    // Напишите ваш код здесь\n    if n < 2 {\n        return n\n    }\n    a, b := 0, 1\n    for i := 2; i <= n; i++ {\n        a, b = b, a+b\n    }\n    return b\n}',
      python:
        'def solution(n):\n    # Напишите ваш код здесь\n    if n < 2:\n        return n\n    a, b = 0, 1\n    for _ in range(2, n + 1):\n        a, b = b, a + b\n    return b',
    },
  },
  {
    title: 'Сумма элементов массива',
    descriptionHtml: `
      <h2>Сумма элементов массива</h2>
      <p>Дан массив целых чисел <code>nums</code>. Верните сумму всех его элементов.</p>

      <h3>Пример 1</h3>
      <pre><code>Вход: nums = [1, 2, 3, 4]
Выход: 10
Объяснение: 1 + 2 + 3 + 4 = 10</code></pre>

      <h3>Пример 2</h3>
      <pre><code>Вход: nums = [-5, 5]
Выход: 0</code></pre>

      <h3>Пример 3</h3>
      <pre><code>Вход: nums = [7]
Выход: 7</code></pre>

      <h3>Подход</h3>
      <ol>
        <li>Инициализируйте аккумулятор <code>sum = 0</code>.</li>
        <li>Пройдите по каждому элементу и добавьте его к <code>sum</code>.</li>
        <li>Верните <code>sum</code>.</li>
      </ol>

      <h3>Ограничения</h3>
      <ul>
        <li><code>1 &lt;= nums.length &lt;= 10^5</code></li>
        <li><code>-10^4 &lt;= nums[i] &lt;= 10^4</code></li>
        <li>Общая сумма помещается в 32-битное знаковое целое.</li>
      </ul>
    `,
    testCases: [
      { input: JSON.stringify([[1, 2, 3, 4]]), expected: '10' },
      { input: JSON.stringify([[-5, 5]]), expected: '0' },
      { input: JSON.stringify([[7]]), expected: '7' },
    ],
    initialCode: {
      javascript:
        'function solution(nums) {\n  // Напишите ваш код здесь\n  return nums.reduce((a, b) => a + b, 0);\n}',
      golang:
        'func solution(nums []int) int {\n    // Напишите ваш код здесь\n    sum := 0\n    for _, v := range nums {\n        sum += v\n    }\n    return sum\n}',
      python:
        'def solution(nums):\n    # Напишите ваш код здесь\n    return sum(nums)',
    },
  },
  {
    title: 'Проверка на чётность',
    descriptionHtml: `
      <h2>Проверка на чётность</h2>
      <p>Дано целое число <code>n</code>. Верните <code>true</code>, если оно чётное, иначе <code>false</code>.</p>

      <h3>Пример 1</h3>
      <pre><code>Вход: n = 4
Выход: true</code></pre>

      <h3>Пример 2</h3>
      <pre><code>Вход: n = 7
Выход: false</code></pre>

      <h3>Пример 3</h3>
      <pre><code>Вход: n = 0
Выход: true</code></pre>

      <h3>Правило</h3>
      <p>Целое число является чётным, если остаток от деления на <code>2</code> равен <code>0</code>.</p>
      <pre><code>n % 2 === 0  ⟹  чётное</code></pre>

      <h3>Ограничения</h3>
      <ul>
        <li><code>-10^9 &lt;= n &lt;= 10^9</code></li>
      </ul>

      <blockquote>
        <p><strong>Примечание:</strong> Оператор взятия остатка корректно работает с отрицательными числами во всех поддерживаемых языках — <code>-4 % 2 === 0</code>.</p>
      </blockquote>
    `,
    testCases: [
      { input: JSON.stringify([4]), expected: 'true' },
      { input: JSON.stringify([7]), expected: 'false' },
      { input: JSON.stringify([0]), expected: 'true' },
    ],
    initialCode: {
      javascript:
        'function solution(n) {\n  // Напишите ваш код здесь\n  return n % 2 === 0;\n}',
      golang:
        'func solution(n int) bool {\n    // Напишите ваш код здесь\n    return n%2 == 0\n}',
      python:
        'def solution(n):\n    # Напишите ваш код здесь\n    return n % 2 == 0',
    },
  },
  {
    title: 'Заглавная первая буква',
    descriptionHtml: `
      <h2>Заглавная первая буква</h2>
      <p>Дана непустая строка <code>s</code>. Верните копию, в которой первый символ переведён в верхний регистр, а остальные не изменены.</p>

      <h3>Пример 1</h3>
      <pre><code>Вход: s = "hello"
Выход: "Hello"</code></pre>

      <h3>Пример 2</h3>
      <pre><code>Вход: s = "world"
Выход: "World"</code></pre>

      <h3>Пример 3</h3>
      <pre><code>Вход: s = "a"
Выход: "A"</code></pre>

      <h3>Подход</h3>
      <ol>
        <li>Если строка пуста, верните её как есть.</li>
        <li>Переведите первый символ в верхний регистр.</li>
        <li>Соедините его с остатком строки (начиная с индекса 1).</li>
      </ol>

      <h3>Ограничения</h3>
      <ul>
        <li><code>1 &lt;= s.length &lt;= 10^5</code></li>
        <li><code>s</code> состоит из строчных английских букв.</li>
      </ul>

      <table>
        <thead>
          <tr><th>Вход</th><th>Первый символ</th><th>Остаток</th><th>Выход</th></tr>
        </thead>
        <tbody>
          <tr><td>hello</td><td>h → H</td><td>ello</td><td>Hello</td></tr>
          <tr><td>world</td><td>w → W</td><td>orld</td><td>World</td></tr>
          <tr><td>a</td><td>a → A</td><td>""</td><td>A</td></tr>
        </tbody>
      </table>

      <blockquote>
        <p><strong>Совет для Go:</strong> Поскольку строки неизменяемы, преобразуйте в <code>[]rune</code>, измените первую руну и преобразуйте обратно.</p>
      </blockquote>
    `,
    testCases: [
      { input: JSON.stringify(['hello']), expected: '"Hello"' },
      { input: JSON.stringify(['world']), expected: '"World"' },
      { input: JSON.stringify(['a']), expected: '"A"' },
    ],
    initialCode: {
      javascript:
        'function solution(s) {\n  // Напишите ваш код здесь\n  if (!s) return s;\n  return s[0].toUpperCase() + s.slice(1);\n}',
      golang:
        "func solution(s string) string {\n    // Напишите ваш код здесь\n    if len(s) == 0 {\n        return s\n    }\n    runes := []rune(s)\n    if runes[0] >= 'a' && runes[0] <= 'z' {\n        runes[0] -= 32\n    }\n    return string(runes)\n}",
      python:
        'def solution(s):\n    # Напишите ваш код здесь\n    if not s:\n        return s\n    return s[0].upper() + s[1:]',
    },
  },
];

export async function seedTasks(prisma: PrismaClient, count = 10) {
  console.log('🌱 Seeding tasks...');

  const selected = TASKS.slice(0, count);

  const created = await prisma.$transaction(
    selected.map((task) =>
      prisma.task.create({
        data: {
          title: task.title,
          description: { html: task.descriptionHtml },
          language: [...LANGUAGES],
          testCases: task.testCases,
          initialCode: {
            create: LANGUAGES.map((lang) => ({
              language: lang,
              template: task.initialCode[lang],
            })),
          },
          createdAt: faker.date.past(),
          updatedAt: faker.date.recent(),
        },
      }),
    ),
  );

  console.log(`✅ Seeded ${created.length} tasks.`);
}
