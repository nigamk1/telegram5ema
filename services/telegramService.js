const TelegramBot = require('node-telegram-bot-api');
const config = require('../config');

class TelegramService {
  constructor() {
    this.bot = new TelegramBot(config.telegram.botToken, { polling: false });
    this.chatId = config.telegram.chatId;
    this.lastAlertTime = null;
    this.cooldownMs = config.trading.alertCooldownMinutes * 60 * 1000;
  }

  /**
   * Send a trading alert message
   * @param {string} type - Alert type ('PUT_SIGNAL', 'NEW_ALERT_CANDLE', 'INFO')
   * @param {Object} data - Alert data containing candle and strategy information
   */
  async sendAlert(type, data) {
    // Check cooldown
    const now = new Date();
    if (this.lastAlertTime && (now - this.lastAlertTime) < this.cooldownMs) {
      console.log('Alert cooldown active, skipping alert');
      return;
    }

    let message = '';
    
    switch (type) {
      case 'PUT_SIGNAL':
        message = this.formatPutSignalMessage(data);
        break;
      case 'NEW_ALERT_CANDLE':
        message = this.formatNewAlertCandleMessage(data);
        break;
      case 'INFO':
        message = data.message || 'Info message';
        break;
      default:
        message = 'Unknown alert type';
    }

    try {
      await this.bot.sendMessage(this.chatId, message, { 
        parse_mode: 'Markdown',
        disable_web_page_preview: true 
      });
      
      this.lastAlertTime = now;
      console.log(`Alert sent: ${type}`);
    } catch (error) {
      console.error('Error sending Telegram message:', error.message);
    }
  }

  /**
   * Format PUT signal alert message
   */
  formatPutSignalMessage(data) {
    const { alertCandle, breakCandle, currentPrice, ema5, timeframe, breakAmount } = data;
    
    return `🚨 *PUT SIGNAL ALERT* 🚨

📊 *Nifty 50 - ${timeframe || '5-minute'} Chart*

🔴 *SELL SIGNAL TRIGGERED*
Alert candle low broken by ${breakAmount || 'N/A'} points!

📈 *Alert Candle Details:*
• Time: ${alertCandle.time}
• High: ${alertCandle.high}
• Low: ${alertCandle.low} ⚡
• Open: ${alertCandle.open}
• Close: ${alertCandle.close}

📉 *Breaking Candle:*
• Time: ${breakCandle.time}
• Current Low: ${breakCandle.low}
• Break Amount: ${breakAmount} points below alert low

💰 *Market Data:*
• Current Price: ${currentPrice}
• 5 EMA: ${ema5.toFixed(2)}
• Signal Strength: Strong (Complete candle break)

⚡ *ACTION: BUY PUT OPTIONS NOW*
🎯 *Entry: Market Price*
🛑 *Stop Loss: Above alert candle high (${alertCandle.high})*

*Time: ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}*`;
  }

  /**
   * Format new alert candle message
   */
  formatNewAlertCandleMessage(data) {
    const { candle, ema5, currentPrice, timeframe, gapFromEma, previousAlertLow } = data;
    
    let gapInfo = '';
    if (gapFromEma) {
      gapInfo = `• Gap from 5 EMA: +${gapFromEma} points`;
    }
    
    let updateInfo = '';
    if (previousAlertLow) {
      updateInfo = `\n🔄 *Updated Alert Candle* (Previous: ${previousAlertLow})`;
    }

    return `📊 *NEW ALERT CANDLE IDENTIFIED*${updateInfo}

🟢 *Nifty 50 - ${timeframe || '5-minute'} Chart*

📈 *Alert Candle Details:*
• Time: ${candle.time}
• High: ${candle.high}
• Low: ${candle.low} 🎯
• Open: ${candle.open}
• Close: ${candle.close}

📊 *Technical Analysis:*
• 5 EMA: ${ema5.toFixed(2)}
• Current Price: ${currentPrice}
${gapInfo}
• Candle Status: Completely above EMA ✅

🎯 *Strategy Status:*
• Watching for break below: ${candle.low}
• Alert candle confirmed on ${timeframe} timeframe
• Waiting for next candle formation...

⏰ *Next Check: Every minute for candle completion*

*Time: ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}*`;
  }

  /**
   * Send system status message
   */
  async sendSystemStatus(status) {
    const message = `🤖 *EMA5 Alert System*

Status: ${status}
Time: ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}

📊 Monitoring: Nifty 50 (5min)
📈 Strategy: 5 EMA Alert Candle
🎯 Action: PUT signals on low break`;

    await this.sendAlert('INFO', { message });
  }
}

module.exports = TelegramService;
