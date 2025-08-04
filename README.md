# EMA5 Alert Trading System

A Node.js-based alert system for Nifty 50 options trading using 5 EMA (Exponential Moving Average) strategy with Upstox API integration and Telegram notifications.

## 🎯 Strategy Overview

This system monitors Nifty 50 using **5-minute candles** (converted from 1-minute data) and identifies "alert candles" - candles that are completely above the 5 EMA (high, low, open, and close all above EMA). When the next 5-minute candle breaks the low of an alert candle, it sends a PUT signal alert via Telegram.

### Key Features

- **Real-time monitoring** of Nifty 50 index
- **5 EMA strategy** implementation on 5-minute timeframes
- **Smart data conversion** from 1-minute to 5-minute candles
- **Alert candle detection** (candles completely above 5 EMA)
- **PUT signal generation** when alert candle low is broken
- **Live candle completion detection** for real-time alerts
- **Telegram notifications** for all signals with detailed analysis
- **Market hours validation** (9:15 AM - 3:30 PM IST)
- **Configurable cooldown** to prevent spam alerts

## 🚀 Quick Start

### Prerequisites

- Node.js (v14 or higher)
- Upstox trading account with API access
- Telegram bot token and chat ID

### Installation

1. Clone or download this project
2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure your API credentials in `.env` file (see Configuration section)

4. Test the system:
   ```bash
   npm run test
   ```

5. Start the alert system:
   ```bash
   npm start
   ```

## 🌐 Production Deployment

### Deploy on Render (Recommended)

For 24/7 operation, deploy to Render cloud platform:

1. **Switch to production branch**: `git checkout production`
2. **Follow the deployment guide**: See [RENDER_DEPLOY.md](RENDER_DEPLOY.md)
3. **Configure environment variables** in Render dashboard
4. **Deploy and monitor** through Render dashboard

**Benefits of Render deployment:**
- ✅ 24/7 operation during market hours
- ✅ Automatic restarts if system crashes  
- ✅ Health monitoring and logging
- ✅ No need to keep your computer on
- ✅ Reliable cloud infrastructure

### Local Development vs Production

- **Local**: Use for testing and development
- **Production**: Use Render for live trading alerts

## ⚙️ Configuration

Create a `.env` file in the project root with your credentials:

```env
# Upstox API Configuration
UPSTOX_API_KEY=your_api_key_here
UPSTOX_ACCESS_TOKEN=your_access_token_here

# Telegram Configuration
TELEGRAM_BOT_TOKEN=your_bot_token_here
TELEGRAM_CHAT_ID=your_chat_id_here

# Trading Configuration
INSTRUMENT_KEY=NSE_INDEX|Nifty 50
TIMEFRAME=5minute
EMA_PERIOD=5

# Optional Settings
LOG_LEVEL=info
ALERT_COOLDOWN_MINUTES=2
```

### Getting API Credentials

#### Upstox API
1. Login to your Upstox account
2. Go to Developer Console
3. Create a new app to get API Key
4. Generate access token

#### Telegram Bot
1. Message @BotFather on Telegram
2. Create a new bot with `/newbot` command
3. Get your bot token
4. Find your chat ID by messaging your bot and visiting: `https://api.telegram.org/bot<token>/getUpdates`

## 📊 Trading Strategy Logic

1. **Fetch 1-minute data** from Upstox API
2. **Convert to 5-minute candles** using intelligent aggregation
3. **Calculate 5 EMA** using 5-minute closing prices
4. **Identify Alert Candle**: A 5-minute candle where high, low, open, and close are ALL above the 5 EMA
5. **Wait for Signal**: Monitor the next 5-minute candle completion
6. **Generate PUT Signal**: If the new 5-minute candle's low breaks below the alert candle's low
7. **Real-time Detection**: Only process complete 5-minute candles for accurate signals
8. **Reset and Repeat**: After a signal, reset and look for new alert candles

### Example Scenario

```
5-Minute Timeframe:
Alert Candle (3:15-3:20 PM): Low=18,500, EMA5=18,480 (completely above EMA)
Next Candle (3:20-3:25 PM): Low=18,495 (breaks alert candle low of 18,500)
→ PUT SIGNAL GENERATED 🚨 at 3:25 PM when candle completes
```

### Data Flow
```
1-Minute Data → 5-Minute Conversion → EMA Calculation → Alert Detection → Signal Generation
```

## 🛠️ Available Scripts

```bash
# Start the alert system
npm start

# Start with auto-restart on file changes (development)
npm run dev

# Run all tests
npm test

# Test individual components
npm run test:upstox      # Test Upstox API connection
npm run test:telegram    # Test Telegram bot
npm run test:5min        # Test 5-minute candle conversion
npm run test:market      # Check market status
```

## 📱 Alert Types

### PUT Signal Alert
Sent when alert candle low is broken:
```
🚨 PUT SIGNAL ALERT 🚨
📊 Nifty 50 - 5-minute Chart
🔴 SELL SIGNAL TRIGGERED
Alert candle low broken by 5.50 points!

📈 Alert Candle Details:
• Time: 04/08/2025, 02:15 pm
• Low: 18,500 ⚡

📉 Breaking Candle:
• Time: 04/08/2025, 02:20 pm  
• Current Low: 18,494.50
• Break Amount: 5.50 points below alert low

⚡ ACTION: BUY PUT OPTIONS NOW
🎯 Entry: Market Price
🛑 Stop Loss: Above alert candle high
```

### New Alert Candle
Sent when a new alert candle is identified:
```
📊 NEW ALERT CANDLE IDENTIFIED
🟢 Nifty 50 - 5-minute Chart

📈 Alert Candle Details:
• Time: 04/08/2025, 02:15 pm
• Low: 18,500 🎯
• Gap from 5 EMA: +15.25 points

🎯 Strategy Status:
• Watching for break below: 18,500
• Alert candle confirmed on 5-minute timeframe
• Waiting for next candle completion...
```

## 🕐 Market Hours

The system automatically monitors market hours:
- **Trading Hours**: 9:15 AM - 3:30 PM IST
- **Trading Days**: Monday - Friday
- **Auto-pause**: System pauses outside market hours

## 🔧 Troubleshooting

### Common Issues

1. **API Connection Failed**
   - Check your internet connection
   - Verify API credentials in `.env`
   - Ensure Upstox access token is not expired

2. **No Telegram Messages**
   - Verify bot token and chat ID
   - Check if bot is started (send `/start` to your bot)
   - Ensure bot has permission to send messages

3. **No Historical Data**
   - Check instrument key format
   - Verify market is open or use past trading days
   - Check Upstox API limits

### Debug Mode

Enable debug logging by setting:
```env
LOG_LEVEL=debug
```

## ⚠️ Important Notes

- **Paper Trading First**: Test thoroughly before live trading
- **API Limits**: Be aware of Upstox API rate limits
- **Market Data**: Historical data may have delays
- **Risk Management**: This is a signal system, not automated trading
- **Token Expiry**: Upstox access tokens expire daily, update as needed

## 📈 System Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Upstox API    │───▶│  Trading System │───▶│  Telegram Bot   │
│  (Market Data)  │    │   (Strategy)    │    │   (Alerts)      │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                              │
                              ▼
                       ┌─────────────────┐
                       │  EMA Calculator │
                       │ (Technical Analysis)│
                       └─────────────────┘
```

## 🤝 Support

For support or questions:
1. Check the troubleshooting section
2. Review the test utilities
3. Verify your configuration
4. Check system logs for errors

## 📄 License

MIT License - feel free to modify and use for your trading needs.

---

**Disclaimer**: This is a trading signal system for educational purposes. Always test thoroughly and trade responsibly. Past performance does not guarantee future results.
