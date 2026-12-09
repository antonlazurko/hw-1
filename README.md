# Pokédex

[![Deploy to GitHub Pages](https://github.com/antonlazurko/hw-1/actions/workflows/deploy.yml/badge.svg)](https://github.com/antonlazurko/hw-1/actions/workflows/deploy.yml)

Каталог покемонів: сітка карток з іменем та офіційним артом, пошук, подробиці про кожного покемона і світла чи темна тема. Дані беруться з [PokeAPI](https://pokeapi.co/). Інтерфейс українською.

**Живий сайт:** <https://antonlazurko.github.io/hw-1/>

## Зміст

- [Можливості](#можливості)
- [Стек](#стек)
- [Вимоги](#вимоги)
- [Встановлення та запуск](#встановлення-та-запуск)
- [Скрипти](#скрипти)
- [Структура проєкту](#структура-проєкту)
- [Архітектура](#архітектура)
- [Перевірка помилок у dev-режимі](#перевірка-помилок-у-dev-режимі)
- [Тестування](#тестування)
- [Pre-commit хук](#pre-commit-хук)
- [Деплой](#деплой)

## Можливості

- **Каталог**: сітка карток з номером, іменем та офіційним артом. Наступні 24 покемони підвантажуються кнопкою «Завантажити ще».
- **Пошук** за частиною імені або за ID. Запускається клавішею Enter або кнопкою «Знайти». Якщо нічого не знайдено, показується відповідне повідомлення.
- **Подробиці покемона**: клік по картці відкриває модальне вікно з типами, базовими характеристиками та кнопками відтворення криків (нового й класичного).
- **Світла й темна тема**: кнопка-перемикач у хедері. Вибір зберігається в `localStorage`, а за замовчуванням береться системна тема (`prefers-color-scheme`).
- **Обробка помилок**: якщо запит не вдався, з'являється модальне вікно з кнопками «Повторити» та «Закрити» (також закривається клавішею Esc і кліком по фону).

## Стек

| Призначення | Інструменти                                                        |
| ----------- | ------------------------------------------------------------------ |
| Мова        | TypeScript                                                         |
| UI          | React 19                                                           |
| Збірка      | Vite 8                                                             |
| Стилі       | Tailwind CSS v4 (через `@tailwindcss/vite`, без `tailwind.config`) |
| Дані        | PokeAPI через вбудований `fetch`                                   |
| Тести       | Vitest, jsdom, Testing Library                                     |
| Лінтер      | oxlint                                                             |
| Git-хуки    | husky, lint-staged                                                 |
| CI/CD       | GitHub Actions, GitHub Pages                                       |

## Вимоги

- [Node.js](https://nodejs.org/) 22 (ця версія використовується в CI)
- npm (входить до складу Node.js)
- [Git](https://git-scm.com/)

## Встановлення та запуск

1. Склонуйте репозиторій і перейдіть у його папку:

   ```bash
   git clone https://github.com/antonlazurko/hw-1.git
   cd hw-1
   ```

2. Встановіть залежності. Ця команда також встановлює pre-commit хук:

   ```bash
   npm install
   ```

3. Запустіть dev-сервер і відкрийте <http://localhost:5173>:

   ```bash
   npm run dev
   ```

Щоб перевірити production-збірку локально, зберіть проєкт і запустіть preview. Сайт відкриється на <http://localhost:4173/hw-1/>:

```bash
npm run build
npm run preview
```

## Скрипти

| Команда                 | Що робить                                                                      |
| ----------------------- | ------------------------------------------------------------------------------ |
| `npm run dev`           | Dev-сервер з HMR на <http://localhost:5173>                                    |
| `npm run build`         | Перевірка типів (`tsc -b`) і production-збірка в `dist/`                       |
| `npm run preview`       | Локальний сервер для `dist/` на <http://localhost:4173/hw-1/>                  |
| `npm run lint`          | Перевірка коду oxlint (конфіг у `.oxlintrc.json`)                              |
| `npm run test`          | Одноразовий запуск усіх unit-тестів                                            |
| `npm run test:watch`    | Тести в режимі спостереження                                                   |
| `npm run test:coverage` | Тести зі звітом покриття; падають, якщо покриття рядків `src` нижче 85%        |

## Структура проєкту

```text
hw-1/
├── .github/workflows/deploy.yml  # CI/CD: lint, тести, збірка, деплой на GitHub Pages
├── .husky/                       # pre-commit хук
├── public/                       # статичні файли (favicon)
├── src/
│   ├── api/pokeapi.ts            # запити до PokeAPI і розбір відповідей
│   ├── hooks/                    # usePokemonList, usePokemonSearch, usePokemonDetails, useTheme
│   ├── components/               # картки, сітка, пошук, модалки, лоадер, перемикач теми
│   ├── __tests__/                # unit-тести, структура повторює src/
│   ├── App.tsx                   # головний компонент сторінки
│   ├── main.tsx                  # точка входу
│   └── index.css                 # підключення Tailwind CSS
├── index.html
├── lint-staged.config.js         # які тести запускати перед комітом
├── vite.config.ts                # конфіг Vite і Vitest
└── package.json
```

## Архітектура

Дані проходять шлях `src/api/pokeapi.ts` → хуки в `src/hooks/` → `src/App.tsx` → компоненти.

- **Каталог** робить один запит на сторінку: `GET /pokemon?limit=24&offset=…`. Список повертає лише `name` і `url`, тому ID покемона береться з `url`, а посилання на зображення будується з ID (official artwork з [репозиторію спрайтів PokeAPI](https://github.com/PokeAPI/sprites)). Окремих запитів на кожного покемона немає.
- **Пошук**: PokeAPI не вміє шукати за частиною імені, тому застосунок один раз завантажує повний список імен (`GET /pokemon?limit=100000`) і фільтрує його в браузері.
- **Подробиці** (типи, характеристики, крики) завантажуються окремим запитом `GET /pokemon/{id}` лише після кліку по картці.
- **Помилки**: збої мережі та відповіді з помилковим статусом перетворюються на зрозумілі українські повідомлення. Незавершені запити скасовуються через `AbortController`.

## Перевірка помилок у dev-режимі

У dev-режимі (`npm run dev`) адресу API можна підмінити query-параметрами, щоб побачити модальні вікна помилок:

| Параметр                | Що підмінює                                   |
| ----------------------- | --------------------------------------------- |
| `?apiBase=<url>`        | Адресу API для всіх запитів                   |
| `?detailsApiBase=<url>` | Адресу API лише для запиту подробиць покемона |

Приклади:

- <http://localhost:5173/?apiBase=http://localhost:1/api> — помилка завантаження каталогу.
- <http://localhost:5173/?detailsApiBase=http://localhost:1/api> — каталог працює, а помилка з'являється після кліку по картці.

У production-збірці ці параметри ігноруються.

## Тестування

Тести написані на [Vitest](https://vitest.dev/) з jsdom і [Testing Library](https://testing-library.com/). Вони лежать у `src/__tests__/` і повторюють структуру `src/` (`api/`, `hooks/`, `components/`, `App.test.tsx`). Налаштування — у блоці `test` файлу `vite.config.ts`.

```bash
npm run test            # усі тести один раз
npm run test:watch      # режим спостереження
npm run test:coverage   # звіт покриття, поріг 85% рядків
```

HTML-звіт покриття зберігається в `coverage/`.

## Pre-commit хук

Після `npm install` [husky](https://typicode.github.io/husky/) встановлює pre-commit хук, який запускає [lint-staged](https://github.com/lint-staged/lint-staged) з конфігом `lint-staged.config.js`:

- для staged файлів `src/**/*.{ts,tsx}` виконується `vitest related --run`, тобто лише тести, що імпортують ці файли;
- зміни в `vite.config.ts`, `package.json`, `package-lock.json` або `src/__tests__/setup.ts` запускають усі тести;
- коміти без коду з `src` тести не запускають.

Якщо тест падає, коміт скасовується. Пропустити хук можна командою `git commit --no-verify`.

## Деплой

Сайт публікується на GitHub Pages workflow-ом [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml). Він запускається при кожному push у `master`, а також вручну (`workflow_dispatch`) і виконує:

1. `npm ci`
2. `npm run lint`
3. `npm run test`
4. `npm run build`
5. завантаження `dist/` і публікацію на GitHub Pages

Для збірки `vite.config.ts` задає `base: '/hw-1/'`, а dev-сервер і тести працюють з `/`. Тому в коді не можна використовувати абсолютні шляхи до локальних файлів: потрібні імпорти або `import.meta.env.BASE_URL`.

Щоб деплой працював у форку, у налаштуваннях репозиторію (**Settings → Pages → Source**) виберіть **GitHub Actions** і замініть `base` у `vite.config.ts` на назву свого репозиторію.
