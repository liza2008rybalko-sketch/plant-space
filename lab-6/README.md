# Plant Space, лабораторна 6

Сайт спільноти любителів кімнатних рослин. Сервер на Node.js (Express), React на сервері та в браузері, база даних SQLite.

## Запуск

npm install
node server.js

Сайт: http://localhost:3000

## REST API

Документація (Swagger): http://localhost:3000/api-docs

Ендпоінти:
- GET /api/comments: спільні коментарі порціями (JSON)
- GET /api/comments/html: коментарі як готовий HTML-фрагмент
- GET /api/plants: список рослин із пошуком і фільтрами (JSON)
- GET /api/plants/:id: одна рослина (JSON)
- GET, POST /api/plants/:id/comments: коментарі до рослини
- GET /api/me: поточний користувач

## Роутинг React

Реалізований на сторінці каталогу (library.html, на неї перенаправляє catalog.html): список рослин, картка рослини за адресою #/plant/id та сторінка 404.

## AJAX

Кнопка «Показати ще» підвантажує коментарі на головній (js/more-comments.js) і рослини та коментарі в каталозі (js/library.js).

Онлайн-версія (Render): https://plant-space.onrender.com