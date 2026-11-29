import { useState } from 'react';
import axios from 'axios';
import mermaid from 'mermaid';
import { Database, Code, Info, AlertTriangle, Loader2, Send } from 'lucide-react';

// Инициализация Mermaid
mermaid.initialize({ 
  startOnLoad: true, 
  theme: 'dark', // Используем темную тему мермайда для соответствия интерфейсу
  securityLevel: 'loose',
  fontFamily: 'monospace'
});

function App() {
  const [prompt, setPrompt] = useState('');
  const [temperature, setTemperature] = useState(0.2);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      setError('Введите описание задачи.');
      return;
    }
    
    setLoading(true);
    setError('');
    setResult(null);

    try {
      const response = await axios.post('/.netlify/functions/generate', {
        userPrompt: prompt,
        temperature: temperature
      });

      const rawText = response.data.result;
      
      // Парсинг ответа
      const mermaidMatch = rawText.match(/###\s*MERMAID\s*\n([\s\S]*?)(?=###\s*SQL|$)/i);
      const sqlMatch = rawText.match(/###\s*SQL\s*\n([\s\S]*?)(?=###\s*EXPLANATION|$)/i);
      const expMatch = rawText.match(/###\s*EXPLANATION\s*\n([\s\S]*)$/i);

      let mermaidCode = mermaidMatch ? mermaidMatch[1].trim() : '';
      const sqlCode = sqlMatch ? sqlMatch[1].trim() : '';
      const explanation = expMatch ? expMatch[1].trim() : '';

      // Дополнительная очистка: убираем markdown-блоки если они остались внутри
      mermaidCode = mermaidCode.replace(/```mermaid/g, '').replace(/```/g, '').trim();

      // Проверка на отказ модели
      if (!mermaidCode && !sqlCode) {
        setResult({ type: 'refusal', text: rawText });
      } else {
        setResult({ 
          type: 'success', 
          mermaid: mermaidCode, 
          sql: sqlCode, 
          explanation 
        });
      }

    } catch (err) {
      console.error(err);
      setError(err.response?.data?.error || 'Ошибка при выполнении запроса');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 p-6 font-sans">
      {/* Стили специально для Mermaid на темном фоне */}
      <style>{`
        .mermaid-container {
          background-color: #1f2937;
          border-radius: 0.5rem;
          padding: 20px;
          display: flex;
          justify-content: center;
          align-items: center;
          min-height: 200px;
          overflow-x: auto;
        }
        /* Стили для элементов Mermaid на темном фоне */
        .mermaid .entityLabel { fill: #e5e7eb !important; }
        .mermaid .edgeLabel { fill: #9ca3af !important; }
        .mermaid rect { fill: #374151 !important; stroke: #4b5563 !important; }
        .mermaid path { stroke: #9ca3af !important; }
        
        /* Принудительный стиль для блоков кода, если стандартный компонент Gradio/Code не работает */
        pre.sql-block {
          background-color: #111827 !important; /* Очень темный фон */
          color: #10b981 !important; /* Зеленый текст как в терминале */
          border: 1px solid #374151;
        }
      `}</style>

      <div className="max-w-6xl mx-auto">
        <header className="mb-8 text-center">
          <h1 className="text-3xl font-bold flex items-center justify-center gap-2">
            <Database className="text-blue-400" />
            Генератор SQL и ER-диаграмм (AI)
          </h1>
          <p className="text-gray-400 mt-2">YandexGPT + Mermaid.js</p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Левая колонка: Ввод */}
          <div className="md:col-span-1 space-y-4">
            <div className="bg-gray-800 p-4 rounded-lg shadow-lg">
              <label className="block text-sm font-medium mb-2 text-blue-300">Описание задачи</label>
              <textarea
                className="w-full h-40 bg-gray-700 border border-gray-600 rounded p-3 text-white focus:ring-2 focus:ring-blue-500 outline-none resize-none"
                placeholder="Например: Показать всех сотрудников и их отделы..."
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
              />
              
              <div className="mt-4">
                <label className="block text-sm font-medium mb-2 text-blue-300">
                  Температура (креативность): {temperature}
                </label>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.1"
                  value={temperature}
                  onChange={(e) => setTemperature(parseFloat(e.target.value))}
                  className="w-full accent-blue-500"
                />
              </div>

              <button
                onClick={handleGenerate}
                disabled={loading}
                className={`mt-6 w-full py-3 px-4 rounded font-bold flex items-center justify-center gap-2 transition-all ${
                  loading 
                    ? 'bg-gray-600 cursor-not-allowed' 
                    : 'bg-blue-600 hover:bg-blue-500 active:scale-95'
                }`}
              >
                {loading ? <Loader2 className="animate-spin" /> : <Send size={18} />}
                {loading ? 'Генерация...' : 'Сгенерировать'}
              </button>
            </div>
            
            {error && (
              <div className="bg-red-900/50 border border-red-700 text-red-200 p-4 rounded-lg flex items-start gap-2">
                <AlertTriangle size={20} className="mt-1 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </div>

          {/* Правая колонка: Результат */}
          <div className="md:col-span-2 space-y-6">
            {!result && !loading && !error && (
              <div className="h-full flex items-center justify-center text-gray-500 border-2 border-dashed border-gray-700 rounded-xl p-10">
                Нажмите "Сгенерировать", чтобы увидеть результат
              </div>
            )}

            {result?.type === 'refusal' && (
              <div className="bg-orange-900/30 border border-orange-700 p-6 rounded-xl">
                <h3 className="text-xl font-bold text-orange-400 mb-2 flex items-center gap-2">
                  <AlertTriangle /> Запрос не по теме
                </h3>
                <p className="text-gray-300">{result.text}</p>
              </div>
            )}

            {result?.type === 'success' && (
              <>
                {/* ER Диаграмма */}
                <div className="bg-gray-800 p-6 rounded-xl shadow-lg">
                  <h3 className="text-lg font-semibold mb-4 flex items-center gap-2 text-green-400">
                    <Database size={20} /> ER-Диаграмма
                  </h3>
                  {/* Контейнер с кастомными стилями */}
                  <div className="mermaid-container">
                     <div className="mermaid">
                      {result.mermaid}
                    </div>
                  </div>
                </div>

                {/* SQL Запрос */}
                <div className="bg-gray-800 p-6 rounded-xl shadow-lg">
                  <h3 className="text-lg font-semibold mb-4 flex items-center gap-2 text-purple-400">
                    <Code size={20} /> SQL Запрос
                  </h3>
                  <pre className="bg-gray-900 p-4 rounded border border-gray-700 overflow-x-auto text-sm font-mono text-green-300">
                    {result.sql}
                  </pre>
                </div>

                {/* Пояснение */}
                <div className="bg-gray-800 p-6 rounded-xl shadow-lg">
                  <h3 className="text-lg font-semibold mb-4 flex items-center gap-2 text-yellow-400">
                    <Info size={20} /> Пояснение
                  </h3>
                  <p className="text-gray-300 leading-relaxed">{result.explanation}</p>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;