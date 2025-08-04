# Render Deployment Guide

This guide explains how to deploy the EMA5 Alert Trading System on Render for 24/7 operation.

## 🚀 Quick Deploy to Render

### Step 1: Prepare for Deployment

1. **Fork/Clone this repository** to your GitHub account
2. **Switch to production branch**: `git checkout production`
3. **Ensure all your API credentials are ready**

### Step 2: Create Render Service

1. Go to [Render Dashboard](https://dashboard.render.com/)
2. Click **"New +"** → **"Web Service"**
3. Connect your GitHub repository: `nigamk1/telegram5ema`
4. Select **production** branch

### Step 3: Configure Service Settings

**Basic Settings:**
- **Name**: `ema5-alert-system`
- **Region**: Choose closest to you (Singapore for India)
- **Branch**: `production`
- **Runtime**: `Node`
- **Build Command**: `npm install`
- **Start Command**: `npm start`

**Advanced Settings:**
- **Instance Type**: Free tier is sufficient
- **Auto-Deploy**: Enable (recommended)

### Step 4: Environment Variables

Add these environment variables in Render dashboard:

```bash
# Required - Add your actual values
UPSTOX_API_KEY=your_actual_api_key
UPSTOX_ACCESS_TOKEN=your_actual_access_token
TELEGRAM_BOT_TOKEN=your_actual_bot_token
TELEGRAM_CHAT_ID=your_actual_chat_id

# Trading Configuration
INSTRUMENT_KEY=NSE_INDEX|Nifty 50
TIMEFRAME=1minute
EMA_PERIOD=5
STRATEGY_TIMEFRAME=5minute

# Production Settings
NODE_ENV=production
LOG_LEVEL=info
ALERT_COOLDOWN_MINUTES=2
```

### Step 5: Deploy

1. Click **"Create Web Service"**
2. Wait for deployment to complete
3. Check logs for successful startup

## 📊 Monitoring Your Deployment

### Render Dashboard
- Monitor logs in real-time
- Check service health
- View deployment history

### Telegram Notifications
- You'll receive a "System Started" message when deployed
- All trading alerts will continue as normal
- System status updates

## 🔧 Maintenance

### Updating Your System
1. Make changes to your code locally
2. Commit and push to production branch:
   ```bash
   git add .
   git commit -m "Production update: description"
   git push origin production
   ```
3. Render will auto-deploy the changes

### Daily Token Updates
Since Upstox tokens expire daily, you'll need to:
1. Generate new access token from Upstox
2. Update `UPSTOX_ACCESS_TOKEN` in Render environment variables
3. Restart the service (or it will restart automatically)

### Monitoring
- Check Render logs for any errors
- Monitor Telegram for system health messages
- System auto-restarts if it crashes

## 💰 Cost

**Free Tier Limitations:**
- Service sleeps after 15 minutes of inactivity
- 750 hours/month of runtime
- May have cold starts

**Paid Plan Benefits:**
- Always-on service (recommended for trading)
- No cold starts
- Better reliability
- ~$7/month for basic plan

## 🚨 Important Notes

1. **Market Hours**: System automatically detects Indian market hours
2. **Time Zone**: All times are in IST (Asia/Kolkata)
3. **Reliability**: For critical trading, consider paid plan
4. **Backup**: Keep local copy running as backup during important trading sessions

## 🔍 Troubleshooting

### Common Issues

**Service Won't Start:**
- Check environment variables are set correctly
- Verify API credentials are valid
- Check Render logs for error details

**No Alerts Received:**
- Verify Telegram bot token and chat ID
- Check if market is open
- Review system logs in Render

**API Errors:**
- Upstox token expired (update daily)
- API rate limits reached
- Network connectivity issues

### Getting Help

1. Check Render logs first
2. Test individual components locally
3. Verify all environment variables
4. Check GitHub issues

## 📱 Success Indicators

When deployment is successful, you should see:

**In Render Logs:**
```
🚀 Starting EMA5 Alert System...
Environment: production
✅ EMA5 Alert System is running!
📊 Processing market data for 5-minute candle analysis...
```

**In Telegram:**
```
🤖 EMA5 Alert System
Status: 🟢 STARTED
Time: [Current IST time]
```

Your trading system is now running 24/7 on Render! 🎉
