const EventEmitter = require('events');

class WeatherSource extends EventEmitter {
  constructor() {
    super();
    this.ticker = null;
    this.cities = [
      { city: '北京', temperature: 28, condition: '晴', humidity: 45 },
      { city: '上海', temperature: 26, condition: '多云', humidity: 60 },
      { city: '深圳', temperature: 31, condition: '晴', humidity: 70 },
      { city: '杭州', temperature: 25, condition: '小雨', humidity: 80 },
      { city: '成都', temperature: 27, condition: '阴', humidity: 55 },
    ];
    this.conditions = ['晴', '多云', '阴', '小雨', '晴', '多云'];
  }

  start(intervalMs = 1500) {
    if (this.ticker) return;
    this.ticker = setInterval(() => {
      const updates = this.cities.map((c) => {
        const delta = (Math.random() - 0.5) * 3;
        const temp = parseFloat((c.temperature + delta).toFixed(1));
        return {
          city: c.city,
          temperature: temp,
          condition: this.conditions[Math.floor(Math.random() * this.conditions.length)],
          humidity: Math.min(100, Math.max(20, c.humidity + Math.floor((Math.random() - 0.5) * 10))),
        };
      });
      this.emit('data', { type: 'weather', data: updates, timestamp: Date.now() });
    }, intervalMs);
    console.log('[WeatherSource] 数据生成器已启动，间隔 %dms', intervalMs);
  }

  stop() {
    if (this.ticker) {
      clearInterval(this.ticker);
      this.ticker = null;
    }
  }
}

module.exports = WeatherSource;
