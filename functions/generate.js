// functions/generate.js
export const handler = async (event) => {
  console.log("🚀 Функция вызвана!");

  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Content-Type': 'application/json'
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  try {
    if (!event.body) {
      throw new Error("Пустое тело запроса");
    }

    const { userPrompt, temperature } = JSON.parse(event.body);
    console.log(" Получен запрос:", userPrompt.substring(0, 50) + "...");

    const apiKey = process.env.YANDEX_API_KEY;
    const folderId = process.env.YANDEX_FOLDER_ID;

    if (!apiKey || !folderId) {
      console.error(" ОШИБКА: Отсутствуют переменные окружения!");
      return { 
        statusCode: 500, 
        headers, 
        body: JSON.stringify({ error: "Сервер не настроен: отсутствуют ключи API" }) 
      };
    }

    const MODEL_URI = `gpt://${folderId}/yandexgpt`;
    
    // Строгий системный промпт из вашего задания
    const SYSTEM_PROMPT = `Ты — опытный архитектор баз данных и SQL-разработчик. Твоя единственная задача — работать с запросами о базах данных, SQL и проектировании структур данных.

КРИТИЧЕСКИ ВАЖНЫЕ ПРАВИЛА СИНТАКСИСА MERMAID:
1. АТРИБУТЫ ТАБЛИЦ: КАЖДЫЙ атрибут должен начинаться с НОВОЙ СТРОКИ внутри фигурных скобок {}.
   НЕПРАВИЛЬНО: User { id int name string }
   ПРАВИЛЬНО: 
   User {
       int id PK
       string name
   }
2. ТИПЫ ДАННЫХ: Используй простые типы: int, string, date, decimal. Не используй скобки в типах (например, пиши 'string' вместо 'varchar(100)').
3. СВЯЗИ: Используй только стандартные обозначения: ||--o{, ||--||, }o--||.
4. ФОРМАТ ОТВЕТА (строго):
### MERMAID
erDiagram
    TABLE1 ||--o{ TABLE2 : "relation"
    TABLE1 {
        type fieldName PK/FK
        type fieldName
    }
    TABLE2 {
        type fieldName
    }

### SQL
(SQL-код)

### EXPLANATION
(пояснение)

ВАЖНО: Если запрос не по теме — НЕ используй формат, просто вежливо откажи.`;

    const url = 'https://llm.api.cloud.yandex.net/foundationModels/v1/completion';
    
    const payload = {
      modelUri: MODEL_URI,
      completionOptions: {
        stream: false,
        temperature: parseFloat(temperature) || 0.2,
        maxTokens: "2000"
      },
      messages: [
        { role: "system", text: SYSTEM_PROMPT },
        { role: "user", text: userPrompt }
      ]
    };

    console.log("🌐 Отправка запроса к YandexGPT...");

    // РЕАЛЬНЫЙ ВЫЗОВ API
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Api-Key ${apiKey}`,
        'x-folder-id': folderId
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error(" Ошибка от Yandex API:", response.status, errText);
      throw new Error(`Yandex API Error: ${response.status} - ${errText}`);
    }

    const data = await response.json();
    
    // Извлекаем текст ответа
    const resultText = data.result.alternatives[0].message.text;
    console.log("✅ Ответ получен от модели");

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ result: resultText })
    };

  } catch (error) {
    console.error("💥 КРИТИЧЕСКАЯ ОШИБКА В ФУНКЦИИ:", error.message);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: error.message || 'Internal Server Error' })
    };
  }
};