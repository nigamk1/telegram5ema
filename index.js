const TradingStrategy = require('./services/tradingStrategy');
const config = require('./config');
const http = require('http');

class EMA5AlertSystem {
  constructor() {
    this.strategy = new TradingStrategy();
    this.setupGracefulShutdown();
    this.setupHealthCheck();
  }

  /**
   * Start the alert system
   */
  async start() {
    try {
      console.log('🚀 Starting EMA5 Alert System...');
      console.log('Environment:', process.env.NODE_ENV || 'development');
      console.log('Configuration:', {
        instrument: config.trading.instrumentKey,
        timeframe: config.trading.timeframe,
        strategyTimeframe: config.trading.strategyTimeframe,
        emaPeriod: config.trading.emaPeriod,
        alertCooldown: config.trading.alertCooldownMinutes + ' minutes'
      });

      await this.strategy.start();
      
      console.log('✅ EMA5 Alert System is running!');
      if (process.env.NODE_ENV !== 'production') {
        console.log('Press Ctrl+C to stop the system');
      }
      
    } catch (error) {
      console.error('❌ Error starting system:', error.message);
      process.exit(1);
    }
  }

  /**
   * Stop the alert system
   */
  async stop() {
    try {
      console.log('🛑 Stopping EMA5 Alert System...');
      await this.strategy.stop();
      
      if (this.healthServer) {
        this.healthServer.close();
        console.log('🌐 Health check server stopped');
      }
      
      console.log('✅ System stopped successfully');
    } catch (error) {
      console.error('❌ Error stopping system:', error.message);
    }
  }

  /**
   * Get system status
   */
  getStatus() {
    return {
      system: 'EMA5 Alert System',
      version: '1.0.0',
      status: this.strategy.getStatus(),
      config: {
        instrument: config.trading.instrumentKey,
        timeframe: config.trading.timeframe,
        emaPeriod: config.trading.emaPeriod
      }
    };
  }

  /**
   * Setup health check endpoint for Render
   */
  setupHealthCheck() {
    if (process.env.NODE_ENV === 'production') {
      const port = process.env.PORT || 10000;
      
      const server = http.createServer((req, res) => {
        if (req.url === '/health' || req.url === '/') {
          const status = this.getStatus();
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({
            status: 'healthy',
            timestamp: new Date().toISOString(),
            system: status,
            message: 'EMA5 Alert System is running'
          }));
        } else {
          res.writeHead(404, { 'Content-Type': 'text/plain' });
          res.end('Not Found');
        }
      });

      server.listen(port, () => {
        console.log(`🌐 Health check server running on port ${port}`);
      });

      this.healthServer = server;
    }
  }

  /**
   * Setup graceful shutdown handlers
   */
  setupGracefulShutdown() {
    process.on('SIGINT', async () => {
      console.log('\n📤 Received SIGINT (Ctrl+C), shutting down gracefully...');
      await this.stop();
      process.exit(0);
    });

    process.on('SIGTERM', async () => {
      console.log('\n📤 Received SIGTERM, shutting down gracefully...');
      await this.stop();
      process.exit(0);
    });

    process.on('uncaughtException', async (error) => {
      console.error('❌ Uncaught Exception:', error.message);
      console.error(error.stack);
      await this.stop();
      process.exit(1);
    });

    process.on('unhandledRejection', async (reason, promise) => {
      console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
      await this.stop();
      process.exit(1);
    });
  }
}

// Start the system if this file is run directly
if (require.main === module) {
  const alertSystem = new EMA5AlertSystem();
  alertSystem.start();
}

module.exports = EMA5AlertSystem;
