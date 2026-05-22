const CHARTS = {
  _instances: {},

  // 销毁已有图表实例
  _destroy(id) {
    if (this._instances[id]) {
      this._instances[id].destroy();
      delete this._instances[id];
    }
  },

  // 血压趋势折线图（高压/低压两条线）
  bpTrend(canvasId, labels, systolicData, diastolicData, title) {
    this._destroy(canvasId);
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;
    this._instances[canvasId] = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [
          { label: '高压', data: systolicData, borderColor: '#e74c3c', tension: 0.3, pointRadius: 4 },
          { label: '低压', data: diastolicData, borderColor: '#4a90d9', tension: 0.3, pointRadius: 4 }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: { title: { display: true, text: title } },
        scales: {
          y: { beginAtZero: false, title: { display: true, text: 'mmHg' } }
        }
      }
    });
  },

  // 每日评分柱状图（达标线用 HTML 文字显示在图表上方）
  scoreChart(canvasId, labels, scores, title) {
    this._destroy(canvasId);
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;

    this._instances[canvasId] = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: '平均分',
          data: scores,
          backgroundColor: scores.map(s => s > 80 ? '#27ae60' : s >= 60 ? '#e67e22' : '#e74c3c'),
          borderRadius: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
          title: { display: true, text: title }
        },
        scales: { y: { min: 0, max: 100, title: { display: true, text: '分数' } } }
      }
    });
  },

  // 达标率饼图
  pieChart(canvasId, passing, total, title) {
    this._destroy(canvasId);
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;
    this._instances[canvasId] = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['达标', '未达标'],
        datasets: [{
          data: [passing, total - passing],
          backgroundColor: ['#27ae60', '#e74c3c']
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: { title: { display: true, text: title } }
      }
    });
  },

  // 跑步统计柱状图
  runChart(canvasId, labels, distances, title) {
    this._destroy(canvasId);
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;
    this._instances[canvasId] = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: '距离(米)',
          data: distances,
          backgroundColor: '#e67e22',
          borderRadius: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: { title: { display: true, text: title } },
        scales: { y: { beginAtZero: true, title: { display: true, text: '米' } } }
      }
    });
  },

  // 清除所有图表
  destroyAll() {
    Object.keys(this._instances).forEach(id => this._destroy(id));
  }
};
