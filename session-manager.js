const { randomUUID } = require('crypto');

/**
 * SessionManager — 客户端连接管理
 * 注册/注销、心跳检测、死连接清理、连接统计
 */
class SessionManager {
  constructor(eventEngine, heartbeatIntervalMs = 15000, cleanupIntervalMs = 30000) {
    this.eventEngine = eventEngine;
    this.sessions = new Map();   // sessionId -> { res, channel, subscribedTypes, createdAt, lastActive }
    this.pushCounts = {};        // type -> push count
    this.totalPushes = 0;

    // 心跳保活 — 每 15s 推送一次心跳
    this.heartbeatTimer = setInterval(() => {
      this._sendHeartbeat();
    }, heartbeatIntervalMs);

    // 死连接清理 — 每 30s 检查一次
    this.cleanupTimer = setInterval(() => {
      this._cleanupDeadConnections();
    }, cleanupIntervalMs);

    // 统计广播 — 每 5s 推一次统计快照给 SSE 连接
    this.statsTimer = setInterval(() => {
      this._broadcastStats();
    }, 5000);
  }

  /**
   * 注册客户端 SSE 连接
   * @param {object} res  Express response 对象
   * @param {string} channel  订阅频道（支持逗号分隔的多频道）
   * @returns {string} sessionId
   */
  register(res, channel = 'stock') {
    const sessionId = randomUUID();
    const subscribedTypes = channel.split(',').map((c) => c.trim()).filter(Boolean);

    const session = {
      res,
      channel,
      subscribedTypes,
      createdAt: Date.now(),
      lastActive: Date.now(),
    };
    this.sessions.set(sessionId, session);

    console.log('[SessionManager] 新连接注册: %s (频道=%s, 当前连接数=%d)',
      sessionId.slice(0, 8), channel, this.sessions.size);

    // 为每个订阅类型注册监听器
    for (const type of subscribedTypes) {
      const listener = (payload) => {
        this._sendToClient(sessionId, type, payload);
      };
      session[`_listener_${type}`] = listener;
      this.eventEngine.on(type, listener);
    }

    // 连接关闭时自动注销
    res.on('close', () => {
      this.unregister(sessionId);
    });

    return sessionId;
  }

  /** 注销客户端连接 */
  unregister(sessionId) {
    const session = this.sessions.get(sessionId);
    if (!session) return;

    // 移除所有监听器
    for (const type of session.subscribedTypes) {
      const listener = session[`_listener_${type}`];
      if (listener) {
        this.eventEngine.off(type, listener);
      }
    }

    this.sessions.delete(sessionId);
    console.log('[SessionManager] 连接注销: %s (当前连接数=%d)',
      sessionId.slice(0, 8), this.sessions.size);
  }

  /** 向指定客户端推送 SSE 数据 */
  _sendToClient(sessionId, type, payload) {
    const session = this.sessions.get(sessionId);
    if (!session || session.res.destroyed) return;

    session.lastActive = Date.now();
    this.pushCounts[type] = (this.pushCounts[type] || 0) + 1;
    this.totalPushes++;

    try {
      session.res.write(`event: ${type}\n`);
      session.res.write(`id: ${payload.timestamp}\n`);
      session.res.write(`data: ${JSON.stringify(payload.data)}\n\n`);
    } catch (err) {
      console.error('[SessionManager] 写入错误 (%s):', sessionId.slice(0, 8), err.message);
      this.unregister(sessionId);
    }
  }

  /** 发送心跳事件给所有活跃连接 */
  _sendHeartbeat() {
    for (const [sessionId, session] of this.sessions) {
      if (session.res.destroyed) {
        this.unregister(sessionId);
        continue;
      }
      try {
        session.res.write(`event: heartbeat\n`);
        session.res.write(`data: {"time":${Date.now()}}\n\n`);
      } catch {
        this.unregister(sessionId);
      }
    }
  }

  /** 清理死连接（超过 60s 未活跃且有可能是僵尸） */
  _cleanupDeadConnections() {
    const now = Date.now();
    const timeout = 60000;
    let cleaned = 0;
    for (const [sessionId, session] of this.sessions) {
      if (now - session.lastActive > timeout || session.res.destroyed) {
        this.unregister(sessionId);
        cleaned++;
      }
    }
    if (cleaned > 0) {
      console.log('[SessionManager] 清理死连接: %d 个', cleaned);
    }
  }

  /** 广播统计信息到所有连接（作为 chat 事件推送） */
  _broadcastStats() {
    const stats = this.getStats();
    const payload = JSON.stringify(stats);
    for (const [sessionId, session] of this.sessions) {
      if (session.res.destroyed) continue;
      try {
        session.res.write(`event: stats\n`);
        session.res.write(`data: ${payload}\n\n`);
      } catch {
        /* 静默跳过 */
      }
    }
  }

  /** 获取当前连接统计 */
  getStats() {
    const engineStats = this.eventEngine.getStats();
    const typeDistribution = {};
    for (const [, session] of this.sessions) {
      for (const type of session.subscribedTypes) {
        typeDistribution[type] = (typeDistribution[type] || 0) + 1;
      }
    }

    return {
      activeConnections: this.sessions.size,
      totalPushes: this.totalPushes,
      perType: this.pushCounts,
      typeDistribution,
      sources: engineStats.sources,
    };
  }

  /** 优雅关闭 */
  destroy() {
    clearInterval(this.heartbeatTimer);
    clearInterval(this.cleanupTimer);
    clearInterval(this.statsTimer);

    // 关闭所有连接
    for (const [sessionId] of this.sessions) {
      this.unregister(sessionId);
    }
  }
}

module.exports = SessionManager;
