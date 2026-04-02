const fs = require('fs');
const path = require('path');

class Logger {
    constructor() {
        this.baseLogDir = path.join(__dirname, 'logs');

        // Создаем базовую папку logs, если её нет
        if (!fs.existsSync(this.baseLogDir)) {
            fs.mkdirSync(this.baseLogDir);
        }
    }

    // Общий метод для записи лога с префиксом
    write(message, prefix = 'SRV', start = '', silent = true) {
        const timestamp = new Date();
        const time = timestamp.toLocaleTimeString('ru-RU', { hour12: false });
        const date = timestamp.toISOString().split('T')[0]; // Формат YYYY-MM-DD
        const hour = timestamp.getHours().toString().padStart(2, '0'); // Формат HH

        // Подготовка сообщения
        if (start) {
            start = start + ' ';
        }
        const formattedMessage = `${time} [${prefix}] ${start}${message}\n`;

        // Выводим в консоль
        !silent && console.log(formattedMessage.trim());

        // Создаем папку с датой, если её нет
        const dateLogDir = path.join(this.baseLogDir, date);
        if (!fs.existsSync(dateLogDir)) {
            fs.mkdirSync(dateLogDir);
        }

        // Формируем путь к файлу с текущим часом
        const logFilePath = path.join(dateLogDir, `${hour}.log`);

        // Записываем сообщение в файл
        fs.appendFileSync(logFilePath, formattedMessage, 'utf8');
    }
}

module.exports = new Logger();
