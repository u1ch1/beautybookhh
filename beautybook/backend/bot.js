import TelegramBot from "node-telegram-bot-api";

const token = "8617096870:AAG1H-lVatJuqo0D7UyZgjxhsp2QHdjYvbY";
const bot = new TelegramBot(token, { polling: true });

bot.onText(/\/start/, (msg) => {
  const chatId = msg.chat.id;

  bot.sendMessage(chatId, "Открыть приложение 👇", {
    reply_markup: {
      keyboard: [
        [
          {
            text: "Открыть BeautyBook",
            web_app: {
              url: "https://landless-idealism-brewery.ngrok-free.dev"
            }
          }
        ]
      ],
      resize_keyboard: true
    }
  });
});