const EventEmitter = require('events');

/**
 * EventEngine — EventEmitter 封装
 * 负责数据源注册、启动/停止、事件路由和统计
 */
class EventEngine {
  constructor() {
    this.emitter = new EventEmitter();
    this.sources = new Map();      // name -> { instance, type }
    this.emitCounts = {};          // type -> count
    this.maxListeners = 50;

    // 提高监听器上限，避免多客户端连接时的警告
    this.emitter.setMaxListeners(this.maxListeners);

    // 全局 error 处理，防止单个监听器异常拖垮整个流程
    this.emitter.on('error', (err) => {
      console.error('[EventEngine] 未捕获事件错误:', err.message);
    });
  }

  /**
   * 注册一个数据源
   * @param {string} name  数据源名称
   * @param {EventEmitter} instance  数据源实例
   * @param {string} type  事件类型标识（stock / weather / task）
   */
  register(name, instance, type) {
    this.sources.set(name, { instance, type });
    this.emitCounts[type] = 0;

    // 数据源产生数据时，由 EventEngine 重新 emit 给所有订阅者
    instance.on('data', (payload) => {
      this.emitCounts[payload.type] = (this.emitCounts[payload.type] || 0) + 1;
      this.emitter.emit(payload.type, payload);
    });

    console.log('[EventEngine] 注册数据源: %s (type=%s)', name, type);
  }

  /** 启动所有数据源 */
  startAll() {
    for (const [name, { instance }] of this.sources) {
      instance.start();
    }
    console.log('[EventEngine] 所有数据源已启动');
  }

  /** 停止所有数据源 */
  stopAll() {
    for (const [name, { instance }] of this.sources) {
      instance.stop();
    }
    console.log('[EventEngine] 所有数据源已停止');
  }

  /** 订阅指定类型的事件 */
  on(type, listener) {
    this.emitter.on(type, listener);
  }

  /** 取消订阅 */
  off(type, listener) {
    this.emitter.off(type, listener);
  }

  /** 获取推送统计 */
  getStats() {
    const sourceInfo = {};
    for (const [name, { type }] of this.sources) {
      sourceInfo[type] = {
        name,
        emitCount: this.emitCounts[type] || 0,
      };
    }
    return {
      sources: sourceInfo,
      totalEmits: Object.values(this.emitCounts).reduce((a, b) => a + b, 0),
    };
  }
}

module.exports = EventEngine;
