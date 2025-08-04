const TradingStrategy = require('./services/tradingStrategy');
const UpstoxService = require('./services/upstoxService');
const TelegramService = require('./services/telegramService');
const TechnicalAnalysis = require('./utils/technicalAnalysis');
const config = require('./config');

class TestUtilities {
  constructor() {
    this.upstox = new UpstoxService();
    this.telegram = new TelegramService();
  }

  /**
   * Test Upstox API connection
   */
  async testUpstoxConnection() {
    console.log('🔗 Testing Upstox API connection...');
    try {
      // First test basic connectivity
      const profile = await this.upstox.testConnection();
      console.log('✅ Upstox API connection successful');
      console.log('User Profile:', profile);
      
      // Then test market data
      try {
        const data = await this.upstox.getMarketData(config.trading.instrumentKey);
        console.log('✅ Market data retrieval successful');
        console.log('Market Data:', data);
      } catch (marketError) {
        console.log('⚠️ Basic connection works, but market data failed:', marketError.message);
        console.log('This might be due to market hours or instrument key format');
      }
      
      return true;
    } catch (error) {
      console.error('❌ Upstox API connection failed:', error.message);
      if (error.response) {
        console.error('Status:', error.response.status);
        console.error('Response:', error.response.data);
      }
      return false;
    }
  }

  /**
   * Test Telegram bot connection
   */
  async testTelegramConnection() {
    console.log('🔗 Testing Telegram bot connection...');
    try {
      await this.telegram.sendAlert('INFO', { 
        message: '🧪 Test message from EMA5 Alert System' 
      });
      console.log('✅ Telegram bot connection successful');
      return true;
    } catch (error) {
      console.error('❌ Telegram bot connection failed:', error.message);
      return false;
    }
  }

  /**
   * Test historical data retrieval
   */
  async testHistoricalData() {
    console.log('📊 Testing historical data retrieval...');
    try {
      const moment = require('moment');
      
      // Use a more recent date range and ensure we're not using future dates
      const toDate = moment().subtract(1, 'day').format('YYYY-MM-DD');
      const fromDate = moment().subtract(7, 'days').format('YYYY-MM-DD');
      
      console.log(`Requesting data from ${fromDate} to ${toDate}`);
      console.log(`Instrument: ${config.trading.instrumentKey}`);
      console.log(`Timeframe: ${config.trading.timeframe}`);
      
      const data = await this.upstox.getHistoricalData(
        config.trading.instrumentKey,
        config.trading.timeframe,
        fromDate,
        toDate
      );

      if (data && data.length > 0) {
        console.log('✅ Historical data retrieval successful');
        console.log(`Received ${data.length} candles`);
        console.log('Latest candle:', TechnicalAnalysis.formatCandle(data[0]));
        return true;
      } else {
        console.log('⚠️ No historical data received (might be due to market hours or weekends)');
        return false;
      }
    } catch (error) {
      console.error('❌ Historical data retrieval failed:', error.message);
      return false;
    }
  }

  /**
   * Test 5-minute candle conversion
   */
  async test5MinuteConversion() {
    console.log('📊 Testing 5-minute candle conversion...');
    try {
      const moment = require('moment');
      
      // Get data from last Friday (trading day)
      const toDate = moment().subtract(3, 'days').format('YYYY-MM-DD'); // Friday
      const fromDate = moment().subtract(5, 'days').format('YYYY-MM-DD'); // Wednesday
      
      console.log(`Requesting 1-minute data from ${fromDate} to ${toDate}`);
      
      const oneMinData = await this.upstox.getHistoricalData(
        config.trading.instrumentKey,
        '1minute',
        fromDate,
        toDate
      );

      if (!oneMinData || oneMinData.length === 0) {
        console.log('❌ No 1-minute data available for conversion test');
        return false;
      }

      // Format 1-minute candles
      const formattedOneMin = oneMinData
        .map((candle, index) => TechnicalAnalysis.formatCandle(candle, index))
        .filter(candle => candle !== null)
        .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

      console.log(`📊 Got ${formattedOneMin.length} 1-minute candles`);

      // Convert to 5-minute candles
      const fiveMinCandles = TechnicalAnalysis.convertTo5MinuteCandles(formattedOneMin);
      
      console.log(`✅ Converted to ${fiveMinCandles.length} 5-minute candles`);
      
      if (fiveMinCandles.length > 0) {
        const latest = fiveMinCandles[fiveMinCandles.length - 1];
        console.log('Latest 5-minute candle:');
        console.log(`  Time: ${latest.time}`);
        console.log(`  OHLC: ${latest.open} / ${latest.high} / ${latest.low} / ${latest.close}`);
        console.log(`  Complete: ${latest.isComplete ? 'Yes' : 'No'} (${latest.candleCount}/5 minutes)`);
        
        // Show a few more examples
        if (fiveMinCandles.length > 3) {
          console.log('\nSample 5-minute candles:');
          fiveMinCandles.slice(-3).forEach((candle, i) => {
            console.log(`${i+1}. ${candle.time} - O:${candle.open} H:${candle.high} L:${candle.low} C:${candle.close} [${candle.candleCount}/5]`);
          });
        }
        
        // Test latest candle detection
        const { latestComplete, currentForming } = TechnicalAnalysis.getLatestFiveMinuteCandles(formattedOneMin);
        
        if (latestComplete) {
          console.log(`\n📊 Latest complete 5-min candle: ${latestComplete.time}`);
        }
        if (currentForming) {
          console.log(`⏳ Current forming 5-min candle: ${currentForming.time} (${currentForming.candleCount}/5 min)`);
        }
        
        return true;
      } else {
        console.log('❌ No 5-minute candles generated');
        return false;
      }
    } catch (error) {
      console.error('❌ 5-minute conversion test failed:', error.message);
      return false;
    }
  }

  /**
   * Test EMA calculation
   */
  async testEMACalculation() {
    console.log('📈 Testing EMA calculation...');
    try {
      // Test with sample data
      const samplePrices = [100, 102, 101, 103, 105, 104, 106, 108, 107, 109];
      const ema = TechnicalAnalysis.calculateEMA(samplePrices, 5);
      
      if (ema && ema.length > 0) {
        console.log('✅ EMA calculation successful');
        console.log('Sample EMA values:', ema.map(val => val.toFixed(2)));
        return true;
      } else {
        console.log('❌ EMA calculation failed');
        return false;
      }
    } catch (error) {
      console.error('❌ EMA calculation error:', error.message);
      return false;
    }
  }

  /**
   * Run all tests
   */
  async runAllTests() {
    console.log('🧪 Running all system tests...\n');
    
    const tests = [
      { name: 'Upstox Connection', test: () => this.testUpstoxConnection() },
      { name: 'Telegram Connection', test: () => this.testTelegramConnection() },
      { name: 'Historical Data', test: () => this.testHistoricalData() },
      { name: '5-Minute Conversion', test: () => this.test5MinuteConversion() },
      { name: 'EMA Calculation', test: () => this.testEMACalculation() }
    ];

    const results = [];
    
    for (const test of tests) {
      console.log(`\n--- ${test.name} ---`);
      const result = await test.test();
      results.push({ name: test.name, passed: result });
    }

    console.log('\n📋 Test Results Summary:');
    console.log('========================');
    results.forEach(result => {
      const status = result.passed ? '✅ PASS' : '❌ FAIL';
      console.log(`${status} - ${result.name}`);
    });

    const allPassed = results.every(result => result.passed);
    console.log(`\n${allPassed ? '🎉 All tests passed!' : '⚠️ Some tests failed!'}`);
    
    return allPassed;
  }

  /**
   * Show market status
   */
  showMarketStatus() {
    const isOpen = TechnicalAnalysis.isMarketOpen();
    const now = new Date();
    const istTime = new Date(now.toLocaleString("en-US", {timeZone: "Asia/Kolkata"}));
    
    console.log('📊 Market Status:');
    console.log(`Current IST Time: ${istTime.toLocaleString('en-IN')}`);
    console.log(`Market Status: ${isOpen ? '🟢 OPEN' : '🔴 CLOSED'}`);
    console.log('Market Hours: 9:15 AM - 3:30 PM IST (Mon-Fri)');
  }
}

// CLI interface
if (require.main === module) {
  const test = new TestUtilities();
  const command = process.argv[2];

  switch (command) {
    case 'upstox':
      test.testUpstoxConnection();
      break;
    case 'telegram':
      test.testTelegramConnection();
      break;
    case 'historical':
      test.testHistoricalData();
      break;
    case '5min':
    case 'convert':
      test.test5MinuteConversion();
      break;
    case 'ema':
      test.testEMACalculation();
      break;
    case 'market':
      test.showMarketStatus();
      break;
    case 'all':
    default:
      test.runAllTests();
      break;
  }
}

module.exports = TestUtilities;
