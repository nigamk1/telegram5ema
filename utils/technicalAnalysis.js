/**
 * Technical Analysis Utilities
 */

class TechnicalAnalysis {
  /**
   * Convert 1-minute candles to 5-minute candles
   * @param {Array} oneMinuteCandles - Array of 1-minute candle objects
   * @returns {Array} Array of 5-minute candle objects
   */
  static convertTo5MinuteCandles(oneMinuteCandles) {
    if (!oneMinuteCandles || oneMinuteCandles.length === 0) {
      return [];
    }

    const fiveMinuteCandles = [];
    let currentGroup = [];

    for (const candle of oneMinuteCandles) {
      const candleTime = new Date(candle.timestamp);
      const minutes = candleTime.getMinutes();
      
      // Group candles by 5-minute intervals (0-4, 5-9, 10-14, etc.)
      const intervalStart = Math.floor(minutes / 5) * 5;
      
      // If this is the start of a new 5-minute interval, process the previous group
      if (currentGroup.length > 0) {
        const firstCandle = currentGroup[0];
        const firstTime = new Date(firstCandle.timestamp);
        const firstInterval = Math.floor(firstTime.getMinutes() / 5) * 5;
        
        if (intervalStart !== firstInterval || 
            candleTime.getHours() !== firstTime.getHours() ||
            candleTime.getDate() !== firstTime.getDate()) {
          
          // Create 5-minute candle from the group
          const fiveMinCandle = this.createFiveMinuteCandle(currentGroup);
          if (fiveMinCandle) {
            fiveMinuteCandles.push(fiveMinCandle);
          }
          currentGroup = [];
        }
      }
      
      currentGroup.push(candle);
    }

    // Process the last group
    if (currentGroup.length > 0) {
      const fiveMinCandle = this.createFiveMinuteCandle(currentGroup);
      if (fiveMinCandle) {
        fiveMinuteCandles.push(fiveMinCandle);
      }
    }

    return fiveMinuteCandles;
  }

  /**
   * Create a 5-minute candle from a group of 1-minute candles
   * @param {Array} candleGroup - Array of 1-minute candles in the same 5-minute interval
   * @returns {Object} 5-minute candle object
   */
  static createFiveMinuteCandle(candleGroup) {
    if (!candleGroup || candleGroup.length === 0) {
      return null;
    }

    // Sort by timestamp to ensure correct order
    candleGroup.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

    const firstCandle = candleGroup[0];
    const lastCandle = candleGroup[candleGroup.length - 1];

    // OHLC calculation
    const open = firstCandle.open;
    const close = lastCandle.close;
    const high = Math.max(...candleGroup.map(c => c.high));
    const low = Math.min(...candleGroup.map(c => c.low));
    const volume = candleGroup.reduce((sum, c) => sum + c.volume, 0);

    // Use the timestamp of the first candle in the group (start of 5-minute interval)
    const timestamp = firstCandle.timestamp;

    return {
      timestamp: timestamp,
      time: new Date(timestamp).toLocaleString('en-IN', { 
        timeZone: 'Asia/Kolkata',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }),
      open: parseFloat(open),
      high: parseFloat(high),
      low: parseFloat(low),
      close: parseFloat(close),
      volume: parseInt(volume),
      candleCount: candleGroup.length, // Track how many 1-min candles formed this 5-min candle
      isComplete: candleGroup.length === 5 // True if all 5 one-minute candles are present
    };
  }

  /**
   * Get the latest complete 5-minute candle and current forming candle
   * @param {Array} oneMinuteCandles - Array of 1-minute candles
   * @returns {Object} {latestComplete: candle, currentForming: candle}
   */
  static getLatestFiveMinuteCandles(oneMinuteCandles) {
    const fiveMinCandles = this.convertTo5MinuteCandles(oneMinuteCandles);
    
    if (fiveMinCandles.length === 0) {
      return { latestComplete: null, currentForming: null };
    }

    // The last candle might be incomplete (still forming)
    const lastCandle = fiveMinCandles[fiveMinCandles.length - 1];
    const secondLastCandle = fiveMinCandles.length > 1 ? fiveMinCandles[fiveMinCandles.length - 2] : null;

    if (lastCandle.isComplete) {
      return { 
        latestComplete: lastCandle, 
        currentForming: null 
      };
    } else {
      return { 
        latestComplete: secondLastCandle, 
        currentForming: lastCandle 
      };
    }
  }

  /**
   * Calculate Exponential Moving Average (EMA)
   * @param {Array} prices - Array of price values
   * @param {number} period - EMA period
   * @returns {Array} Array of EMA values
   */
  static calculateEMA(prices, period) {
    if (prices.length < period) {
      return [];
    }

    const ema = [];
    const multiplier = 2 / (period + 1);

    // Calculate initial SMA for the first EMA value
    let sum = 0;
    for (let i = 0; i < period; i++) {
      sum += prices[i];
    }
    const initialSMA = sum / period;
    ema.push(initialSMA);

    // Calculate subsequent EMA values
    for (let i = period; i < prices.length; i++) {
      const emaValue = (prices[i] * multiplier) + (ema[ema.length - 1] * (1 - multiplier));
      ema.push(emaValue);
    }

    return ema;
  }

  /**
   * Get the latest EMA value
   * @param {Array} prices - Array of price values
   * @param {number} period - EMA period
   * @returns {number} Latest EMA value
   */
  static getLatestEMA(prices, period) {
    const emaArray = this.calculateEMA(prices, period);
    return emaArray.length > 0 ? emaArray[emaArray.length - 1] : null;
  }

  /**
   * Check if a candle is completely above EMA (alert candle)
   * @param {Object} candle - Candle data {open, high, low, close}
   * @param {number} emaValue - EMA value
   * @returns {boolean} True if candle is completely above EMA
   */
  static isAlertCandle(candle, emaValue) {
    return candle.low > emaValue && 
           candle.high > emaValue && 
           candle.open > emaValue && 
           candle.close > emaValue;
  }

  /**
   * Check if current candle breaks the low of alert candle
   * @param {Object} currentCandle - Current candle data
   * @param {Object} alertCandle - Alert candle data
   * @returns {boolean} True if low is broken
   */
  static isLowBroken(currentCandle, alertCandle) {
    return currentCandle.low < alertCandle.low;
  }

  /**
   * Format candle data from Upstox API response
   * @param {Array} candleArray - [timestamp, open, high, low, close, volume]
   * @returns {Object} Formatted candle object
   */
  static formatCandle(candleArray, index = 0) {
    if (!candleArray || candleArray.length < 5) {
      return null;
    }

    const [timestamp, open, high, low, close, volume] = candleArray;
    
    return {
      timestamp: timestamp,
      time: new Date(timestamp).toLocaleString('en-IN', { 
        timeZone: 'Asia/Kolkata',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }),
      open: parseFloat(open),
      high: parseFloat(high),
      low: parseFloat(low),
      close: parseFloat(close),
      volume: parseInt(volume),
      index: index
    };
  }

  /**
   * Get closing prices from candle data array
   * @param {Array} candles - Array of formatted candle objects
   * @returns {Array} Array of closing prices
   */
  static getClosingPrices(candles) {
    return candles.map(candle => candle.close);
  }

  /**
   * Validate if market is open (9:15 AM to 3:30 PM IST)
   * @returns {boolean} True if market is open
   */
  static isMarketOpen() {
    const now = new Date();
    const istTime = new Date(now.toLocaleString("en-US", {timeZone: "Asia/Kolkata"}));
    
    const hour = istTime.getHours();
    const minute = istTime.getMinutes();
    const timeInMinutes = hour * 60 + minute;
    
    // Market hours: 9:15 AM (555 minutes) to 3:30 PM (930 minutes)
    const marketOpen = 9 * 60 + 15; // 9:15 AM
    const marketClose = 15 * 60 + 30; // 3:30 PM
    
    // Check if it's a weekday (Monday = 1, Sunday = 0)
    const day = istTime.getDay();
    const isWeekday = day >= 1 && day <= 5;
    
    return isWeekday && timeInMinutes >= marketOpen && timeInMinutes <= marketClose;
  }
}

module.exports = TechnicalAnalysis;
