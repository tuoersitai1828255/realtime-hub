# RealtimeHub — Node.js SSE 实时推送服务

> **个人项目** · 2026.03  
> 基于 Node.js 事件驱动架构的轻量级实时数据推送服务，单实例支持 **1000+ 并发长连接**。  
> 专为学习 Node.js 事件驱动和 SSE 协议而设计，核心代码已复用至 [InsightFlow](https://github.com/tuoersitai1828255/insight-flow) 的 Agent 流式推送模块。

---

## 技术栈

| 层级 | 技术 | 说明 |
|------|------|------|
| 运行时 | Node.js 20+ | LTS 稳定版 |
| HTTP 框架 | Express 4.x | 最成熟、招聘要求最常见 |
| 事件驱动 | 原生 EventEmitter | 不引入第三方库，展示对 Node.js 核心模块的理解 |
| 实时推送 | 原生 SSE | HTTP 协议原生支持，比 WebSocket 更轻量 |
| 前端 | 原生 HTML/CSS/JS | 简单页面，重点在后端 |
| 容器化 | Docker | Alpine 镜像，约 150MB |

---

## 核心特性

### ⚡ 高并发实时推送

- **单实例 1000+ 并发长连接** — 基于 Node.js 事件循环 + 非阻塞 I/O
- 使用原生 EventEmitter 封装可扩展事件引擎，实现数据源注册、定时触发、事件广播与全局错误处理

### 🔄 SSE 协议深度优化

- **心跳保活（15s）** — 定时发送心跳事件，保持长连接活跃
- **死连接检测与自动清理（60s 超时）** — 及时释放已断开客户端的资源
- **flush timer 防缓冲机制** — 避免 TCP Nagle 算法导致的推送延迟，确保数据即时到达
- 兼容 **Nginx 反向代理** 环境（配置适当的 proxy_buffering 关闭）

### 📡 事件订阅与频道管理

- **频道订阅系统** — 客户端可按事件类型（股票 / 天气 / 任务）选择性订阅
- **连接管理** — SessionManager 管理客户端注册、心跳和统计
- **实时监控面板** — 显示活跃连接数、总推送次数、各数据源推送频率

### 🧩 可扩展事件引擎

- 数据源独立注册，EventEmitter 统一调度
- 支持自定义数据源、定时频率、事件类型
- 全局错误处理与异常隔离

---

## 快速开始

```bash
cd realtime-hub
npm install
npm start
```

打开浏览器访问 **http://localhost:3000**

---

## API 端点

### SSE 数据流

```
GET /api/sse/:channel
```

`channel` 支持逗号分隔多频道订阅：

| 频道 | 频率 | 说明 |
|------|------|------|
| `stock` | 1 秒 | 模拟多支股票行情（价格、涨跌幅） |
| `weather` | 1.5 秒 | 城市天气数据（温度、湿度、风速） |
| `task` | 2 秒 | 任务进度模拟（完成率、状态变更） |
| `stock,weather` | — | 同时订阅股票和天气 |

**SSE 事件格式：**

```
event: stock
id: 1781094586367
data: {"AAPL":{"price":195.55,"change":-1.11},...}

event: heartbeat
data: {"time":1781094590000}

event: stats
data: {"activeConnections":1,"totalPushes":42,...}
```

### 连接统计

```
GET /api/stats
```

返回当前连接数、推送次数等统计信息。

---

## 项目结构

```
realtime-hub/
├── server.js              # Express 服务入口：路由 + EventEngine + SessionManager 启动
├── event-engine.js        # EventEmitter 封装：数据源注册、定时触发器、事件广播、错误处理
├── session-manager.js     # 连接管理：客户端注册/注销、心跳(15s)、死连接清理(60s)、统计
├── sources/
│   ├── stock-source.js    # 模拟股票行情（多支股票随机波动）
│   ├── weather-source.js  # 模拟天气数据（多城市温度、湿度）
│   └── task-source.js     # 模拟任务进度（多任务完成率变化）
├── public/
│   ├── index.html         # 监控面板 + 实时数据展示
│   └── style.css
├── Dockerfile             # Node.js 20 Alpine
└── package.json
```

---

## 核心架构

```
浏览器客户端 × N
    │  EventSource API
    ▼
Express HTTP Server
    ├── GET /api/sse/:channel    SSE 端点（频道订阅）
    ├── GET /api/stats           连接统计
    └── static/                  前端面板
    │
EventEngine (原生 EventEmitter)
    ├── StockSource     → 股票模拟（1s 定时）
    ├── WeatherSource   → 天气模拟（1.5s 定时）
    └── TaskSource      → 任务进度（2s 定时）
    │
SessionManager
    ├── 客户端注册/注销
    ├── 心跳发送（15s）
    ├── 死连接检测与清理（60s）
    └── 连接数/推送量统计
```

---

## 面试亮点

- **为什么用 SSE 而不是 WebSocket？** 场景是服务端单向推送，SSE 基于 HTTP，部署更简单，天然支持自动重连和 Last-Event-ID，HTTP/2 下无连接数限制。
- **Node.js 单线程怎么处理 1000+ 并发连接？** 事件循环 + 非阻塞 I/O，使用 epoll/kqueue 监听所有 socket 的可写事件，适合高并发 I/O 密集型场景。
- **防缓冲机制怎么实现的？** flush timer 在每次写入后立即调用 `response.flushHeaders()`，避免 TCP Nagle 算法将小数据包延迟合并发送。
- **怎么防止内存泄漏？** SessionManager 定时扫描：超过 60s 未活动的连接自动清理；EventEmitter 设置 `maxListeners` 防止监听器泄漏。

---

## 与 InsightFlow 的关联

本项目是 [InsightFlow](https://github.com/tuoersitai1828255/insight-flow)（AI 数据洞察工作台）的关键技术预演：

- **SSE 流式推送** → 移植到 InsightFlow 的 Agent 管线，实现分析步骤实时推送
- **EventEngine** → 封装为通用事件驱动模块，复用至 InsightFlow 的 Agent SSE Manager
- **SessionManager** → 连接注册、心跳、死连接清理逻辑直接复用
- **实战验证** → 在 InsightFlow 中经受生产级数据流的考验，大幅提升前端响应速度

---

## License

MIT
