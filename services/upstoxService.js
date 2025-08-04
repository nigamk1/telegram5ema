const axios = require('axios');
const config = require('../config');

class UpstoxService {
  constructor() {
    this.baseUrl = config.upstox.baseUrl;
    this.accessToken = config.upstox.accessToken;
    this.apiKey = config.upstox.apiKey;
    
    this.client = axios.create({
      baseURL: this.baseUrl,
      headers: {
        'Authorization': `Bearer ${this.accessToken}`,
        'Api-Version': '2.0',
        'Content-Type': 'application/json'
      }
    });
  }

  /**
   * Test API connectivity by getting user profile
   * @returns {Promise<Object>} User profile data
   */
  async testConnection() {
    try {
      const response = await this.client.get('/user/profile');
      
      if (response.data && response.data.status === 'success') {
        return response.data.data;
      } else {
        throw new Error(`API Error: ${response.data.message || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Error testing connection:', error.message);
      throw error;
    }
  }

  /**
   * Get historical candle data
   * @param {string} instrumentKey - The instrument key (e.g., NSE_INDEX|Nifty 50)
   * @param {string} interval - The interval (e.g., 5minute)
   * @param {string} fromDate - From date in YYYY-MM-DD format
   * @param {string} toDate - To date in YYYY-MM-DD format
   * @returns {Promise<Array>} Array of candle data
   */
  async getHistoricalData(instrumentKey, interval, fromDate, toDate) {
    try {
      // Encode the instrument key properly
      const encodedKey = encodeURIComponent(instrumentKey);
      const url = `/historical-candle/${encodedKey}/${interval}/${toDate}/${fromDate}`;
      
      console.log('Fetching historical data from URL:', url);
      const response = await this.client.get(url);

      if (response.data && response.data.status === 'success') {
        return response.data.data.candles || [];
      } else {
        throw new Error(`API Error: ${response.data.message || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Error fetching historical data:', error.message);
      if (error.response) {
        console.error('Status:', error.response.status);
        console.error('Response:', error.response.data);
      }
      throw error;
    }
  }

  /**
   * Get live market data
   * @param {string} instrumentKey - The instrument key
   * @returns {Promise<Object>} Market data object
   */
  async getMarketData(instrumentKey) {
    try {
      const response = await this.client.get('/market-quote/ltp', {
        params: {
          instrument_key: instrumentKey
        }
      });

      if (response.data && response.data.status === 'success') {
        return response.data.data;
      } else {
        throw new Error(`API Error: ${response.data.message || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Error fetching market data:', error.message);
      throw error;
    }
  }

  /**
   * Subscribe to live data feed (WebSocket)
   * This would require WebSocket implementation
   * For now, we'll use polling mechanism
   */
  async subscribeToLiveData(instrumentKey, callback) {
    // Polling every 30 seconds for 5-minute timeframe
    const pollInterval = 30000; // 30 seconds
    
    const poll = async () => {
      try {
        const data = await this.getMarketData(instrumentKey);
        callback(data);
      } catch (error) {
        console.error('Error in polling:', error.message);
      }
    };

    // Initial call
    await poll();
    
    // Set up polling
    setInterval(poll, pollInterval);
  }
}

module.exports = UpstoxService;
