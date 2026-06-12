const express = require('express');
const path = require('path');
const EventEngine = require('./event-engine');
const SessionManager = require('./session-manager');
const StockSource = require('./sources/stock-source');
const WeatherSource = require('./sources/weather-source');
const TaskSource = require('./sources/task-source');

const app = express();
const PORT = process.env.PORT || 3000;

// ── 初始化事件引擎 ──────────────────────────────────
const engine = new EventEngine();
engine.register('stock', new StockSource(), 'stock');
engine.register('weather', new WeatherSource(), 'weather');
engine.register('task', new TaskSource(), 'task');
engine.startAll();

// ── 初始化会话管理 ──────────────────────────────────
const sessionManager = new SessionManager(engine);

// ── 中间件 ──────────────────────────────────────────
app.use(express.static(path.join(__dirname, 'public')));

// ── SSE 端点: GET /api/sse/:channel ─────────────────
app.get('/api/sse/:channel', (req, res) => {
  const channel = req.params.channel || 'stock';

  // SSE 响应头
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
    'X-Accel-Buffering': 'no',  // 禁用 Nginx 缓冲
  });

  // 发送初始连接确认
  res.write(`event: connected\n`);
  res.write(`data: {"channel":"${channel}","time":${Date.now()}}\n\n`);

  // 注册会话
  const sessionId = sessionManager.register(res, channel);

  // 每秒刷新响应，避免某些代理缓冲不推数据
  const flushTimer = setInterval(() => {
    if (res.destroyed) {
      clearInterval(flushTimer);
      return;
    }
    res.write(':\n\n');  // SSE 注释行，相当于空包刷新
  }, 1000);

  res.on('close', () => {
    clearInterval(flushTimer);
  });
});

// ── 统计端点: GET /api/stats ───────────────────────
app.get('/api/stats', (req, res) => {
  res.json(sessionManager.getStats());
});

// ── 启动服务器 ──────────────────────────────────────
const server = app.listen(PORT, () => {
  const addr = server.address();
  console.log('═══════════════════════════════════════════');
  console.log('  RealtimeHub 实时推送服务已启动');
  console.log('  http://localhost:%s', addr.port);
  console.log('  SSE 端点: http://localhost:%s/api/sse/:channel', addr.port);
  console.log('  统计端点: http://localhost:%s/api/stats', addr.port);
  console.log('═══════════════════════════════════════════');
});

// 优雅关闭
process.on('SIGINT', () => {
  console.log('\n[Server] 收到 SIGINT，正在关闭...');
  engine.stopAll();
  sessionManager.destroy();
  server.close(() => {
    console.log('[Server] 已关闭');
    process.exit(0);
  });
});

process.on('SIGTERM', () => {
  console.log('\n[Server] 收到 SIGTERM，正在关闭...');
  engine.stopAll();
  sessionManager.destroy();
  server.close(() => {
    console.log('[Server] 已关闭');
    process.exit(0);
  });
});
