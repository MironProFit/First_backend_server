// Используем ТОЛЬКО встроенные модули http и fs
const http = require('http')
const fs = require('fs')

const path = require('path')

// создаем абсолютный путь к файлу
const usersFilePath = path.join(__dirname, 'data', 'users.json')

const hostname = '127.0.0.1'
const port = 3003

// Функция для безопасного чтения файла
const readFileSafe = (filePath, callback) => {
  fs.readFile(filePath, 'utf8', (err, data) => {
    if (err) {
      console.error(`Ошибка чтения файла ${filePath}:`, err.message)
      callback(err, null)
      return
    }
    try {
      // Проверяем валидность JSON
      JSON.parse(data)
      callback(null, data)
    } catch (parseErr) {
      console.error(`Ошибка парсинга JSON в ${filePath}:`, parseErr.message)
      callback(parseErr, null)
    }
  })
}

// Функция для разбора query-параметров БЕЗ использования модуля url
const parseQueryString = (url) => {
  // Извлекаем часть после '?'
  const queryString = url.split('?')[1] || ''

  if (!queryString) return {}

  // Разбиваем на пары ключ=значение
  return queryString.split('&').reduce((params, pair) => {
    const [key, value = ''] = pair.split('=')
    // Декодируем URI-компоненты
    const decodedKey = decodeURIComponent(key.trim())
    const decodedValue = decodeURIComponent(value.trim())

    // Сохраняем только непустые ключи
    if (decodedKey) {
      params[decodedKey] = decodedValue
    }
    return params
  }, {})
}

// Создаём сервер
const server = http.createServer((req, res) => {
  // Устанавливаем базовые заголовки для всех ответов
  res.setHeader('Content-Type', 'text/plain; charset=utf-8')

  try {
    // Разбираем параметры запроса
    const queryParams = parseQueryString(req.url)
    const paramKeys = Object.keys(queryParams)
    const paramCount = paramKeys.length

    // Случай 1: Нет параметров
    if (paramCount === 0) {
      res.writeHead(200)
      res.end('Hello, World!')
      return
    }

    // Случай 2: Больше одного параметра или неизвестные параметры
    if (
      paramCount > 1 ||
      (paramCount === 1 && !['hello', 'users'].includes(paramKeys[0]))
    ) {
      res.writeHead(404)
      res.end('Некорректный запрос')
      return
    }

    // Случай 3: Параметр 'hello'
    if (paramKeys[0] === 'hello') {
      const name = queryParams.hello

      if (!name || name.trim() === '') {
        res.writeHead(400)
        res.end('Enter a name')
      } else {
        res.writeHead(200)
        res.end(`Hello, ${name.trim()}.`)
      }
      return
    }

    // Случай 4: Параметр 'users'
    if (paramKeys[0] === 'users') {
      readFileSafe(usersFilePath, (err, data) => {
        if (err) {
          res.writeHead(500)
          res.end(`Список пользователей не найден`)
          return
        }

        // Устанавливаем правильный Content-Type для JSON
        res.setHeader('Content-Type', 'application/json; charset=utf-8')
        res.writeHead(200)
        res.end(data)
      })
      return
    }

    // Фолбэк: неизвестная ситуация
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end('Некорректный запрос')
  } catch (error) {
    console.error('Критическая ошибка обработки запроса:', error)
    res.writeHead(404)
    res.end('Критическая ошибка обработки запроса:', error)
  }
})

// Запуск сервера
server.listen(port, hostname, () => {
  console.log('╔══════════════════════════════════════════════╗')
  console.log('║           🚀 СЕРВЕР ЗАПУЩЕН                  ║')
  console.log('╠══════════════════════════════════════════════╣')
  console.log(`║  🌐 Адрес: http://${hostname}:${port}/        ║`)
  console.log('╠══════════════════════════════════════════════╣')
  console.log('║  📌 Доступные запросы:                       ║')
  console.log(`║     GET /                    → "Hello, World!"`)
  console.log(`║     GET /?hello=Имя          → "Hello, Имя."`)
  console.log(`║     GET /?hello=             → "Enter a name" (400)`)
  console.log(`║     GET /?users              → JSON из файла`)
  console.log(`║     GET /?любой_другой_парам → Пусто (500)   ║`)
  console.log('╚══════════════════════════════════════════════╝')
})
