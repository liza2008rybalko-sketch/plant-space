const commentSchema = {
  type: "object",
  properties: {
    id: { type: "integer", example: 5 },
    name: { type: "string", example: "Олена" },
    text: { type: "string", example: "Моя монстера стоїть біля східного вікна." },
    date: { type: "string", format: "date-time", example: "2026-12-05T18:40:00.000Z" }
  }
};

const plantSchema = {
  type: "object",
  properties: {
    id: { type: "string", example: "aloe" },
    name: { type: "string", example: "Алое" },
    latin: { type: "string", example: "Aloe vera" },
    level: { type: "string", enum: ["beginner", "medium", "pro"] },
    light: { type: "string", example: "Яскраве" },
    water: { type: "string", example: "Рідкий" },
    image: { type: "string", example: "img/aloe.jpg" },
    description: { type: "string" }
  }
};

const offsetParam = {
  name: "offset", in: "query", description: "Скільки елементів пропустити",
  schema: { type: "integer", minimum: 0, default: 0 }
};
const limitParam = {
  name: "limit", in: "query", description: "Скільки елементів повернути (1-20)",
  schema: { type: "integer", minimum: 1, maximum: 20, default: 3 }
};

module.exports = {
  openapi: "3.0.3",
  info: {
    title: "Plant Space API",
    version: "1.0.0",
    description: "Невеликий REST API сайту про кімнатні рослини: коментарі та каталог рослин."
  },
  servers: [{ url: "/" }],
  paths: {
    "/api/comments": {
      get: {
        summary: "Коментарі порціями (JSON)",
        parameters: [offsetParam, limitParam],
        responses: {
          200: {
            description: "Порція коментарів",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    total: { type: "integer", example: 5 },
                    items: { type: "array", items: commentSchema },
                    hasMore: { type: "boolean" }
                  }
                }
              }
            }
          }
        }
      }
    },
    "/api/comments/html": {
      get: {
        summary: "Коментарі порціями як готовий HTML-фрагмент",
        description: "Повертає елементи <li>, зібрані React на сервері. Заголовок X-Has-More показує, чи є ще коментарі (yes або no).",
        parameters: [offsetParam, limitParam],
        responses: {
          200: {
            description: "HTML-розмітка",
            headers: { "X-Has-More": { schema: { type: "string", enum: ["yes", "no"] } } },
            content: { "text/html": { schema: { type: "string" } } }
          }
        }
      }
    },
    "/api/plants": {
      get: {
        summary: "Список рослин (JSON) з пошуком",
        parameters: [
          offsetParam,
          { name: "limit", in: "query", schema: { type: "integer", minimum: 1, maximum: 20, default: 6 } },
          { name: "q", in: "query", description: "Пошук за назвою", schema: { type: "string" } }
        ],
        responses: {
          200: {
            description: "Список рослин",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    total: { type: "integer", example: 6 },
                    items: { type: "array", items: plantSchema },
                    hasMore: { type: "boolean" }
                  }
                }
              }
            }
          }
        }
      }
    },
    "/api/plants/{id}": {
      get: {
        summary: "Одна рослина",
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string" }, example: "aloe" }
        ],
        responses: {
          200: { description: "Рослина", content: { "application/json": { schema: plantSchema } } },
          404: {
            description: "Рослину не знайдено",
            content: {
              "application/json": {
                schema: { type: "object", properties: { error: { type: "string", example: "Рослину не знайдено" } } }
              }
            }
          }
        }
      }
    }
  }
};

const spec = module.exports;

// Фільтри для списку рослин
spec.paths["/api/plants"].get.parameters.push(
  {
    name: "light", in: "query", description: "Фільтр за світлом",
    schema: { type: "string", enum: ["Яскраве", "Розсіяне", "Тінь"] }
  },
  {
    name: "water", in: "query", description: "Фільтр за поливом",
    schema: { type: "string", enum: ["Рідкий", "Помірний", "Раз на тиждень"] }
  },
  {
    name: "level", in: "query", description: "Фільтр за рівнем складності",
    schema: { type: "string", enum: ["beginner", "medium", "pro"] }
  }
);

// Хто зараз увійшов
spec.paths["/api/me"] = {
  get: {
    summary: "Поточний користувач",
    description: "Повертає ім'я користувача, якщо він увійшов, інакше user дорівнює null.",
    responses: {
      200: {
        description: "Інформація про користувача",
        content: {
          "application/json": {
            schema: {
              type: "object",
              properties: {
                user: {
                  type: "object",
                  nullable: true,
                  properties: { name: { type: "string", example: "Катя" } }
                }
              }
            }
          }
        }
      }
    }
  }
};

// Коментарі до рослини
const plantIdParam = {
  name: "id", in: "path", required: true, schema: { type: "string" }, example: "aloe"
};
const errorSchema = {
  type: "object",
  properties: { error: { type: "string" } }
};

spec.paths["/api/plants/{id}/comments"] = {
  get: {
    summary: "Коментарі до рослини порціями (JSON)",
    parameters: [plantIdParam, offsetParam, limitParam],
    responses: {
      200: {
        description: "Порція коментарів",
        content: {
          "application/json": {
            schema: {
              type: "object",
              properties: {
                total: { type: "integer", example: 2 },
                items: { type: "array", items: commentSchema },
                hasMore: { type: "boolean" }
              }
            }
          }
        }
      },
      404: { description: "Рослину не знайдено", content: { "application/json": { schema: errorSchema } } }
    }
  },
  post: {
    summary: "Додати коментар до рослини",
    description: "Лише для користувачів, які увійшли на сайт (cookie сесії).",
    parameters: [plantIdParam],
    requestBody: {
      required: true,
      content: {
        "application/json": {
          schema: {
            type: "object",
            required: ["text"],
            properties: { text: { type: "string", minLength: 2, maxLength: 500, example: "Чудова рослина!" } }
          }
        }
      }
    },
    responses: {
      201: { description: "Коментар створено", content: { "application/json": { schema: commentSchema } } },
      400: { description: "Занадто короткий текст", content: { "application/json": { schema: errorSchema } } },
      401: { description: "Користувач не увійшов", content: { "application/json": { schema: errorSchema } } },
      404: { description: "Рослину не знайдено", content: { "application/json": { schema: errorSchema } } }
    }
  }
};