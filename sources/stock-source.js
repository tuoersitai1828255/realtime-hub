const EventEmitter = require('events');

class StockSource extends EventEmitter {
  constructor() {
    super();
    this.ticker = null;
    this.stocks = {
      AAPL: { price: 198.50, change: 0 },
      GOOGL: { price: 175.30, change: 0 },
      MSFT: { price: 425.10, change: 0 },
      TSLA: { price: 245.80, change: 0 },
      AMZN: { price: 185.20, change: 0 },
    };
  }

  start(intervalMs = 1000) {
    if (this.ticker) return;
    this.ticker = setInterval(() => {
      const updates = {};
      for (const [symbol, data] of Object.entries(this.stocks)) {
        const delta = (Math.random() - 0.5) * 4;
        data.price = parseFloat((data.price + delta).toFixed(2));
        data.change = parseFloat(delta.toFixed(2));
        updates[symbol] = { ...data };
      }
      this.emit('data', { type: 'stock', data: updates, timestamp: Date.now() });
    }, intervalMs);
    console.log('[StockSource] 数据生成器已启动，间隔 %dms', intervalMs);
  }

  stop() {
    if (this.ticker) {
      clearInterval(this.ticker);
      this.ticker = null;
    }
  }
}

module.exports = StockSource;
