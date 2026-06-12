# RealtimeHub — Node.js SSE 实时推送服务

基于 **Node.js + Express** 的轻量级实时数据推送服务，通过 **SSE（Server-Sent Events）** 协议向多客户端并发推送实时数据流。1-2 天的小项目，专门为学习 Node.js 事件驱动架构和面试展示而设计。

## 技术栈

| 层级 | 技术 | 说明 |
|------|------|------|
| 运行时 | Node.js 20+ | LTS 稳定版 |
| HTTP 框架 | Express 4.x | 最成熟、招聘要求最常见 |
| 事件驱动 | 原生 EventEmitter | 不引入第三方库，展示对 Node.js 核心模块的理解 |
| 实时推送 | 原生 SSE | HTTP 协议原生支持，比 WebSocket 更轻量 |
| 前端 | 原生 HTML/CSS/JS | 简单页面，重点在后端 |

## 快速开始

```bash
# 克隆或进入项目目录
cd realtime-hub

# 安装依赖
npm install

# 启动服务
npm start

# 或开发模式（热重载）
npm run dev
```

打开浏览器访问 **http://localhost:3000**

## 功能特性

- **3 种实时数据源** — 股票行情（每秒）、天气更新（1.5 秒）、任务进度（2 秒）
- **多客户端并发** — 多个浏览器 Tab 同时连接，各自接收独立数据流
- **事件类型过滤** — 客户端可择按订阅特定类型的数据（股票/天气/任务）
- **心跳保活** — 每 15 秒推送心跳事件，检测死连接并清理
- **自动重连** — 断开后客户端自动重连，SSE 协议内置支持 + Last-Event-ID
- **实时监控面板** — 显示活跃连接数、总推送次数、各数据源推送频率

## API 端点

### SSE 数据流

```
GET /api/sse/:channel
```

订阅实时数据流。`channel` 支持逗号分隔多频道，例如：

| 频道 | 说明 |
|------|------|
| `stock` | 股票行情 |
| `weather` | 天气数据 |
| `task` | 任务进度 |
| `stock,weather` | 同时订阅股票和天气 |

**返回格式（SSE）：**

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

## 项目结构

```
realtime-hub/
├── server.js              # 服务入口：Express + SSE + EventEngine 启动
├── event-engine.js        # EventEmitter 封装：数据源注册、定时推送
├── session-manager.js     # 客户端连接管理：注册、注销、心跳、统计
├── sources/
│   ├── stock-source.js    # 模拟股票数据生成
│   ├── weather-source.js  # 模拟天气数据生成
│   └── task-source.js     # 模拟任务进度数据生成
├── public/
│   ├── index.html         # 前端页面（监控面板 + 实时数据展示）
│   └── style.css          # 样式
├── package.json
└── README.md
```

## 核心架构

```
浏览器客户端 × N
    │  EventSource API
    ▼
Express HTTP Server
    ├── GET /api/sse/:channel    SSE 端点
    ├── GET /api/stats           连接统计
    └── static/                  前端页面
    │
EventEngine (EventEmitter)
    ├── StockSource    股票数据生成器
    ├── WeatherSource  天气数据生成器
    └── TaskSource     任务进度生成器
    │
SessionManager
    ├── 客户端连接注册/注销
    ├── 心跳检测 + 死连接清理
    └── 连接数 / 推送量统计
```

## 面试亮点

- **为什么用 SSE 而不是 WebSocket？** 这个场景是服务端单向推送，客户端不需要向服务端发消息。SSE 基于 HTTP，部署更简单，天然支持自动重连，HTTP/2 下没有连接数限制。
- **EventEmitter 底层怎么工作的？** 基于观察者模式，内部维护事件名到回调函数数组的 Map，emit 时遍历回调数组同步执行。
- **Node.js 单线程怎么处理并发连接？** 事件循环 + 非阻塞 I/O，用 epoll/kqueue 监听所有 socket 的可写事件，适合高并发 I/O 而非 CPU 密集型计算。
- **怎么防止内存泄漏？** 心跳检测死连接，定时清理失活的 response 对象，EventEmitter 设置 maxListeners。

## 与 InsightFlow 的衔接

该项目是 InsightFlow（AI 数据洞察工作台）的技术预演：

- **SSE 流式推送** → 移植到 InsightFlow 的 BFF 层
- **Agent 步骤实时展示** → 事件驱动推送机制
- **SessionManager** → 连接注册/心跳/清理直接复用

## License

MIT
