require('dotenv').config();

module.exports = {
  upstox: {
    apiKey: process.env.UPSTOX_API_KEY,
    accessToken: process.env.UPSTOX_ACCESS_TOKEN,
    baseUrl: 'https://api.upstox.com/v2'
  },
  telegram: {
    botToken: process.env.TELEGRAM_BOT_TOKEN,
    chatId: process.env.TELEGRAM_CHAT_ID
  },
  trading: {
    instrumentKey: process.env.INSTRUMENT_KEY || 'NSE_INDEX|Nifty 50',
    timeframe: process.env.TIMEFRAME || '1minute',
    strategyTimeframe: process.env.STRATEGY_TIMEFRAME || '5minute',
    emaPeriod: parseInt(process.env.EMA_PERIOD) || 5,
    alertCooldownMinutes: parseInt(process.env.ALERT_COOLDOWN_MINUTES) || 2
  },
  app: {
    logLevel: process.env.LOG_LEVEL || 'info'
  }
};
