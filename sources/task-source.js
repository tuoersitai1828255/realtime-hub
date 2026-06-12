const EventEmitter = require('events');

const TASK_NAMES = [
  '数据清洗 pipeline',
  '模型训练 epoch #42',
  '前端构建打包',
  '数据库迁移 v2.3',
  '单元测试执行',
  '容器部署 staging',
  '日志归档压缩',
  'API 文档生成',
];

class TaskSource extends EventEmitter {
  constructor() {
    super();
    this.ticker = null;
    this.tasks = TASK_NAMES.map((name, i) => ({
      id: i + 1,
      name,
      progress: Math.floor(Math.random() * 50),
      status: 'running',
    }));
  }

  start(intervalMs = 2000) {
    if (this.ticker) return;
    this.ticker = setInterval(() => {
      const updates = [];
      for (const task of this.tasks) {
        if (task.status === 'running') {
          task.progress = Math.min(100, task.progress + Math.floor(Math.random() * 15) + 1);
          if (task.progress >= 100) {
            task.progress = 100;
            task.status = 'completed';
          }
          updates.push({ ...task });
        }
      }
      this.emit('data', { type: 'task', data: updates, timestamp: Date.now() });

      // 全部完成后重置任务
      if (this.tasks.every((t) => t.status === 'completed')) {
        this.tasks = TASK_NAMES.map((name, i) => ({
          id: i + 1,
          name,
          progress: 0,
          status: 'running',
        }));
      }
    }, intervalMs);
    console.log('[TaskSource] 数据生成器已启动，间隔 %dms', intervalMs);
  }

  stop() {
    if (this.ticker) {
      clearInterval(this.ticker);
      this.ticker = null;
    }
  }
}

module.exports = TaskSource;
