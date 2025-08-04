const moment = require('moment');
const UpstoxService = require('./upstoxService');
const TelegramService = require('./telegramService');
const TechnicalAnalysis = require('../utils/technicalAnalysis');
const config = require('../config');

class TradingStrategy {
  constructor() {
    this.upstox = new UpstoxService();
    this.telegram = new TelegramService();
    this.alertCandle = null;
    this.lastProcessedCandle = null;
    this.isRunning = false;
    this.monitoringInterval = null;
    
    console.log('Trading Strategy initialized with config:', {
      instrument: config.trading.instrumentKey,
      timeframe: config.trading.timeframe,
      emaPeriod: config.trading.emaPeriod
    });
  }

  /**
   * Start the trading strategy
   */
  async start() {
    if (this.isRunning) {
      console.log('Strategy is already running');
      return;
    }

    console.log('Starting EMA5 Alert Trading Strategy...');
    this.isRunning = true;

    // Send system start notification
    await this.telegram.sendSystemStatus('🟢 STARTED');

    // Start monitoring
    await this.startMonitoring();
  }

  /**
   * Stop the trading strategy
   */
  async stop() {
    if (!this.isRunning) {
      console.log('Strategy is not running');
      return;
    }

    console.log('Stopping trading strategy...');
    this.isRunning = false;

    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
      this.monitoringInterval = null;
    }

    await this.telegram.sendSystemStatus('🔴 STOPPED');
  }

  /**
   * Start monitoring the market
   */
  async startMonitoring() {
    // Check if market is open
    if (!TechnicalAnalysis.isMarketOpen()) {
      console.log('Market is closed. Waiting for market hours...');
      await this.telegram.sendAlert('INFO', { 
        message: '⏰ Market is closed. Monitoring will resume during market hours.' 
      });
      
      // Check every 5 minutes if market opens
      this.monitoringInterval = setInterval(async () => {
        if (TechnicalAnalysis.isMarketOpen()) {
          clearInterval(this.monitoringInterval);
          await this.startActiveMonitoring();
        }
      }, 5 * 60 * 1000); // 5 minutes
      
      return;
    }

    await this.startActiveMonitoring();
  }

  /**
   * Start active monitoring during market hours
   */
  async startActiveMonitoring() {
    console.log('Starting active market monitoring...');
    
    // Process immediately
    await this.processMarketData();
    
    // Set up interval for monitoring (every 1 minute to catch new 5-minute candle formations)
    this.monitoringInterval = setInterval(async () => {
      if (!TechnicalAnalysis.isMarketOpen()) {
        console.log('Market closed. Stopping active monitoring...');
        await this.stop();
        return;
      }
      
      await this.processMarketData();
    }, 60 * 1000); // Check every 1 minute for new 5-minute candle completion
  }

  /**
   * Process market data and apply strategy
   */
  async processMarketData() {
    try {
      console.log('Processing market data for 5-minute candle analysis...');
      
      // Get historical data for the last few days to calculate EMA and detect patterns
      const toDate = moment().format('YYYY-MM-DD');
      const fromDate = moment().subtract(5, 'days').format('YYYY-MM-DD');
      
      const oneMinuteCandleData = await this.upstox.getHistoricalData(
        config.trading.instrumentKey,
        '1minute', // Always use 1minute data
        fromDate,
        toDate
      );

      if (!oneMinuteCandleData || oneMinuteCandleData.length === 0) {
        console.log('No 1-minute candle data received');
        return;
      }

      // Format 1-minute candles
      const formattedOneMinCandles = oneMinuteCandleData
        .map((candle, index) => TechnicalAnalysis.formatCandle(candle, index))
        .filter(candle => candle !== null)
        .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

      if (formattedOneMinCandles.length < 50) { // Need enough data for EMA calculation
        console.log('Insufficient 1-minute data for analysis');
        return;
      }

      // Convert to 5-minute candles
      const fiveMinuteCandles = TechnicalAnalysis.convertTo5MinuteCandles(formattedOneMinCandles);
      
      if (fiveMinuteCandles.length < config.trading.emaPeriod + 2) {
        console.log('Insufficient 5-minute candles for EMA calculation');
        return;
      }

      console.log(`Converted ${formattedOneMinCandles.length} 1-minute candles to ${fiveMinuteCandles.length} 5-minute candles`);

      // Get the latest complete candles for analysis
      const { latestComplete, currentForming } = TechnicalAnalysis.getLatestFiveMinuteCandles(formattedOneMinCandles);
      
      if (!latestComplete) {
        console.log('No complete 5-minute candles available for analysis');
        return;
      }

      // Skip if we've already processed this complete candle
      if (this.lastProcessedCandle && 
          this.lastProcessedCandle.timestamp === latestComplete.timestamp) {
        console.log('Already processed this 5-minute candle, waiting for next completion...');
        return;
      }

      console.log(`Processing completed 5-minute candle: ${latestComplete.time}`);
      console.log(`Candle: O:${latestComplete.open} H:${latestComplete.high} L:${latestComplete.low} C:${latestComplete.close}`);
      
      if (currentForming) {
        console.log(`Current forming candle: ${currentForming.time} (${currentForming.candleCount}/5 minutes)`);
      }

      // Calculate EMA using 5-minute closing prices
      const fiveMinClosingPrices = TechnicalAnalysis.getClosingPrices(fiveMinuteCandles);
      const ema5 = TechnicalAnalysis.getLatestEMA(fiveMinClosingPrices, config.trading.emaPeriod);

      if (ema5 === null) {
        console.log('Could not calculate 5 EMA from 5-minute data');
        return;
      }

      console.log(`Current 5 EMA (5-minute): ${ema5.toFixed(2)}`);

      // Get previous candle for strategy analysis
      const previousCandle = fiveMinuteCandles.length > 1 ? 
        fiveMinuteCandles[fiveMinuteCandles.length - 2] : null;

      // Apply trading strategy using 5-minute candles
      await this.applyStrategy(latestComplete, previousCandle, ema5, fiveMinuteCandles);

      this.lastProcessedCandle = latestComplete;

    } catch (error) {
      console.error('Error processing market data:', error.message);
    }
  }

  /**
   * Apply the trading strategy logic
   */
  async applyStrategy(currentCandle, previousCandle, ema5, allCandles) {
    // Check if current candle is an alert candle (completely above 5 EMA)
    const isCurrentAlertCandle = TechnicalAnalysis.isAlertCandle(currentCandle, ema5);
    
    console.log(`\n=== 5-MINUTE CANDLE ANALYSIS ===`);
    console.log(`Time: ${currentCandle.time}`);
    console.log(`Candle: O:${currentCandle.open} H:${currentCandle.high} L:${currentCandle.low} C:${currentCandle.close}`);
    console.log(`5 EMA: ${ema5.toFixed(2)}`);
    console.log(`Alert Candle: ${isCurrentAlertCandle ? '✅ YES' : '❌ NO'}`);
    console.log(`Candle Complete: ${currentCandle.isComplete ? '✅ YES' : '⏳ FORMING'}`);
    
    if (isCurrentAlertCandle) {
      console.log(`Gap above EMA: ${(currentCandle.low - ema5).toFixed(2)} points`);
    }

    // If we have an existing alert candle, check for signal
    if (this.alertCandle) {
      console.log(`\n📍 MONITORING ALERT CANDLE from ${this.alertCandle.time}`);
      console.log(`Alert candle low: ${this.alertCandle.low}`);
      console.log(`Current candle low: ${currentCandle.low}`);
      
      // Check if current candle breaks the alert candle low
      if (TechnicalAnalysis.isLowBroken(currentCandle, this.alertCandle)) {
        console.log('\n🚨 SIGNAL TRIGGERED: Alert candle low broken!');
        
        // Send PUT signal alert
        await this.telegram.sendAlert('PUT_SIGNAL', {
          alertCandle: this.alertCandle,
          breakCandle: currentCandle,
          currentPrice: currentCandle.close,
          ema5: ema5,
          timeframe: '5-minute',
          breakAmount: (this.alertCandle.low - currentCandle.low).toFixed(2)
        });

        // Reset alert candle after signal
        this.alertCandle = null;
        console.log('✅ PUT signal sent and alert candle reset');
        return;
      } else {
        const remainingGap = (currentCandle.low - this.alertCandle.low).toFixed(2);
        console.log(`🎯 Watching... Gap to break: ${remainingGap} points`);
      }
      
      // If current candle doesn't break low but is a new alert candle, update it
      if (isCurrentAlertCandle && currentCandle.low > this.alertCandle.low) {
        console.log('\n🔄 Updating to higher alert candle');
        this.alertCandle = currentCandle;
        
        await this.telegram.sendAlert('NEW_ALERT_CANDLE', {
          candle: currentCandle,
          ema5: ema5,
          currentPrice: currentCandle.close,
          timeframe: '5-minute',
          previousAlertLow: this.alertCandle.low
        });
      }
    } else {
      // No existing alert candle, check if current is alert candle
      if (isCurrentAlertCandle) {
        console.log('\n🎯 NEW ALERT CANDLE IDENTIFIED!');
        this.alertCandle = currentCandle;
        
        await this.telegram.sendAlert('NEW_ALERT_CANDLE', {
          candle: currentCandle,
          ema5: ema5,
          currentPrice: currentCandle.close,
          timeframe: '5-minute',
          gapFromEma: (currentCandle.low - ema5).toFixed(2)
        });
        
        console.log(`✅ Alert candle set - watching for break below ${currentCandle.low}`);
      } else {
        console.log('📊 Regular candle - no alert conditions met');
      }
    }
    
    console.log(`=== END ANALYSIS ===\n`);
  }

  /**
   * Get current strategy status
   */
  getStatus() {
    return {
      isRunning: this.isRunning,
      alertCandle: this.alertCandle,
      lastProcessedCandle: this.lastProcessedCandle,
      marketOpen: TechnicalAnalysis.isMarketOpen()
    };
  }
}

module.exports = TradingStrategy;
