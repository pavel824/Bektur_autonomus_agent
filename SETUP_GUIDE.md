# 🚀 Setup Guide - OpenClaw-TS

## Issue: API Key Error (401)

Если вы получаете ошибку `401 Incorrect API key`, это может быть по причинам:

1. **Неправильный провайдер** - код ожидал OpenAI, а вы используете OpenRouter
2. **Неправильный API ключ** - ключ не рабочий или скопирован неправильно
3. **Истекший ключ** - ключ был отозван на провайдере

## ✅ Решение для OpenRouter (РЕКОМЕНДУЕТСЯ)

### Шаг 1: Создать аккаунт OpenRouter
- Перейти на https://openrouter.ai
- Зарегистрироваться (бесплатно)
- Получить API ключ в личном кабинете

### Шаг 2: Обновить конфиг

```bash
cd /home/sirius/projects/my_personal_agent/openclaw-ts
cat > default_workspace/config.user.yaml << 'YAML'
llm:
  provider: openrouter
  model: qwen/qwen3.6-plus:free
  apiKey: sk-or-v1-YOUR-ACTUAL-KEY-HERE
  apiBase: null
  temperature: 0.7
  maxTokens: 2048

name: "Assistant"
description: "A helpful AI assistant with tools"
defaultAgent: "assistant"
YAML
```

**ВАЖНО:** Замените `sk-or-v1-YOUR-ACTUAL-KEY-HERE` на ваш реальный ключ от OpenRouter!

### Шаг 3: Запустить агент

```bash
npm run dev
```

## 🎯 Доступные Бесплатные Модели (OpenRouter)

Используйте любую из этих моделей в конфиге:

```yaml
# Рекомендуемые
model: qwen/qwen3.6-plus:free     # Быстрая и хорошая
model: mistral/mistral-7b-instruct:free
model: meta-llama/llama-2-70b-chat:free

# Другие варианты
model: nousresearch/nous-hermes-2-mistral-7b-dpo:free
model: openchat/openchat-3.5:free
```

## 🔄 Альтернативные Провайдеры

### Ollama (Локально, полностью БЕСПЛАТНО)

Если хотите запустить модель локально без интернета:

```bash
# 1. Установить Ollama: https://ollama.ai
# 2. Запустить сервер: ollama serve
# 3. Загрузить модель: ollama pull llama2
# 4. Обновить конфиг:
```

```yaml
llm:
  provider: openai                # Ollama использует OpenAI API format
  model: llama2                   # Или другая локальная модель
  apiKey: dummy-key               # Любой текст, не используется
  apiBase: http://localhost:11434/v1  # Важно!
  temperature: 0.7
  maxTokens: 2048
```

### Groq (Бесплатно, очень быстро)

```bash
# 1. Зарегистрироваться: https://console.groq.com
# 2. Получить API ключ
# 3. Обновить конфиг:
```

```yaml
llm:
  provider: openai                # Groq совместим с OpenAI API
  model: mixtral-8x7b-32768      # Рекомендуемая модель
  apiKey: gsk_YOUR-KEY-HERE      # От https://console.groq.com
  apiBase: https://api.groq.com/openai/v1
  temperature: 0.7
  maxTokens: 2048
```

## ❓ Часто Задаваемые Вопросы

### Q: Как узнать правильный ключ?
**A:** Проверьте в личном кабинете провайдера:
- OpenRouter: https://openrouter.ai/settings/keys
- Groq: https://console.groq.com/keys
- OpenAI: https://platform.openai.com/account/api-keys

### Q: Ошибка "401 Incorrect API key"?
**A:** 
1. Скопируйте ключ еще раз (внимательно, без пробелов)
2. Проверьте провайдер в конфиге совпадает с ключом
3. Проверьте баланс/активность аккаунта на провайдере

### Q: Как проверить работает ли конфиг?
**A:** 
```bash
DEBUG=* npm run dev  # Посмотрите вывод
```
Должны быть строки:
```
✓ Config loaded from default_workspace/config.user.yaml
ℹ Using model: qwen/qwen3.6-plus:free
→ LLM Provider: openrouter
→ Base URL: https://openrouter.ai/api/v1
```

### Q: Есть ограничения на бесплатные модели?
**A:** OpenRouter free модели имеют:
- Ограничение на скорость запросов
- Может быть очередь
- Для production нужен платный план
- Но для тестирования - идеально!

## 🎓 Рекомендации

1. **Для начинающих:** OpenRouter (просто и бесплатно)
2. **Для локального развития:** Ollama (полный контроль)
3. **Для быстрых ответов:** Groq (наиболее быстрый)
4. **Для production:** OpenAI GPT-4 или Claude API

## 📝 Команды для Тестирования

```bash
# Запустить с debug
DEBUG_EVENTS=1 npm run dev

# Запустить production версию
npm run build
npm start

# Просмотреть последние сохраненные чаты
ls -la default_workspace/conversations/

# Просмотреть созданные snapshots
ls -la default_workspace/snapshots/
```

## 🆘 Если ничего не помогает

1. Проверьте что Node.js 18+ установлен: `node --version`
2. Переустановите зависимости: `npm install`
3. Очистите старые конфиги: `rm default_workspace/config.user.yaml`
4. Заново скопируйте: `cp default_workspace/config.example.yaml default_workspace/config.user.yaml`
5. Добавьте свежий API ключ

## 📚 Ссылки

- OpenRouter: https://openrouter.ai
- Groq: https://console.groq.com
- Ollama: https://ollama.ai
- OpenAI: https://platform.openai.com

---

**Готово?** Запустите: `npm run dev`
