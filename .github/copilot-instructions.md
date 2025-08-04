<!-- Use this file to provide workspace-specific custom instructions to Copilot. For more details, visit https://code.visualstudio.com/docs/copilot/copilot-customization#_use-a-githubcopilotinstructionsmd-file -->

# EMA5 Alert Trading System - Copilot Instructions

This project is a Node.js trading alert system for Nifty 50 options trading using 5 EMA strategy with Upstox API and Telegram notifications.

## Project Context

- **Trading Strategy**: 5 EMA alert candle system for PUT signals on Nifty 50
- **APIs Used**: Upstox API for market data, Telegram Bot API for notifications
- **Timeframe**: 5-minute candles
- **Market**: NSE Nifty 50 index
- **Environment**: Node.js with Express-like architecture

## Key Components

1. **TradingStrategy** (`services/tradingStrategy.js`) - Main strategy logic
2. **UpstoxService** (`services/upstoxService.js`) - Market data API integration
3. **TelegramService** (`services/telegramService.js`) - Alert notifications
4. **TechnicalAnalysis** (`utils/technicalAnalysis.js`) - EMA calculations and candle analysis

## Development Guidelines

- Use async/await for API calls
- Implement proper error handling with try-catch blocks
- Log important events and errors
- Follow the existing service architecture pattern
- Use moment.js for date/time operations
- Validate market hours before processing
- Include cooldown mechanisms for alerts

## Configuration

- All settings are in `config.js` loaded from `.env`
- API credentials stored in environment variables
- Strategy parameters (EMA period, timeframe) configurable

## Testing

- Use `test.js` utilities for component testing
- Test API connections before deployment
- Validate EMA calculations with sample data
- Check market hours validation

## Alert Types

- **PUT_SIGNAL**: When alert candle low is broken
- **NEW_ALERT_CANDLE**: When new alert candle is identified
- **INFO**: System status and general information

## Code Style

- Use descriptive variable names
- Include JSDoc comments for functions
- Follow Node.js best practices
- Implement graceful shutdown handlers
- Use proper logging levels
