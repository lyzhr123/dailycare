// ===== 页面路由 =====
const APP = {
  currentPage: 'record',

  init() {
    this.registerSW();
    this.initMenu();
    this.initBpForm();
    this.initRunForm();
    this.initSettings();
    this.switchPage('record');
    this.refreshToday();
  },

  registerSW() {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js');
    }
  },

  initMenu() {
    const menuBtn = document.getElementById('menuBtn');
    const overlay = document.getElementById('menuOverlay');
    const menu = document.getElementById('sideMenu');

    const close = () => { overlay.classList.remove('open'); menu.classList.remove('open'); };
    menuBtn.onclick = () => { overlay.classList.toggle('open'); menu.classList.toggle('open'); };
    overlay.onclick = close;

    document.querySelectorAll('.side-menu-item').forEach(item => {
      item.onclick = () => {
        this.switchPage(item.dataset.page);
        close();
      };
    });
  },

  switchPage(pageId) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.side-menu-item').forEach(m => m.classList.remove('active'));
    document.getElementById(`page-${pageId}`).classList.add('active');
    document.querySelector(`.side-menu-item[data-page="${pageId}"]`).classList.add('active');
    this.currentPage = pageId;

    const titles = { record: '📝 记录', weekly: '📈 周报', monthly: '📅 月报', settings: '⚙️ 设置' };
    document.getElementById('pageTitle').textContent = titles[pageId];

    // 页面进入时刷新数据
    if (pageId === 'record') this.refreshToday();
    else if (pageId === 'weekly') this.renderWeekly();
    else if (pageId === 'monthly') this.renderMonthly();
    else if (pageId === 'settings') this.renderSettings();
  },

  // ===== 血压录入 =====
  initBpForm() {
    document.getElementById('bpTime').value = DB.now();
    document.getElementById('bpSubmit').onclick = () => {
      const systolic = parseInt(document.getElementById('bpSystolic').value);
      const diastolic = parseInt(document.getElementById('bpDiastolic').value);
      const pulse = parseInt(document.getElementById('bpPulse').value);
      if (!systolic || !diastolic || !pulse) { alert('请完整填写血压数据'); return; }

      const config = DB.getScoringConfig();
      const record = {
        date: DB.today(),
        time: document.getElementById('bpTime').value || DB.now(),
        systolic, diastolic, pulse,
        score: SCORE.calculate({ systolic, diastolic, pulse }, config),
        note: document.getElementById('bpNote').value || ''
      };
      DB.addBpRecord(record);

      // 清空表单
      document.getElementById('bpSystolic').value = '';
      document.getElementById('bpDiastolic').value = '';
      document.getElementById('bpPulse').value = '';
      document.getElementById('bpNote').value = '';
      document.getElementById('bpTime').value = DB.now();

      this.refreshToday();
    };
  },

  // ===== 跑步录入 =====
  initRunForm() {
    const distEl = document.getElementById('runDistance');
    const durEl = document.getElementById('runDuration');
    const paceEl = document.getElementById('runPaceDisplay');

    const updatePace = () => {
      const d = parseFloat(distEl.value);
      const t = parseFloat(durEl.value);
      if (d && t) paceEl.textContent = `配速：${(d / (t * 60)).toFixed(2)} m/s`;
      else paceEl.textContent = '';
    };
    distEl.oninput = updatePace;
    durEl.oninput = updatePace;

    document.getElementById('runSubmit').onclick = () => {
      const distance = parseInt(distEl.value);
      const duration = parseFloat(durEl.value);
      if (!distance || !duration) { alert('请完整填写跑步数据'); return; }

      const record = {
        date: DB.today(),
        distance, duration,
        pace: distance / (duration * 60),
        note: document.getElementById('runNote').value || ''
      };
      DB.addRunRecord(record);

      distEl.value = '';
      durEl.value = '';
      document.getElementById('runNote').value = '';
      paceEl.textContent = '';
      this.refreshToday();
    };
  },

  // ===== 今日汇总 =====
  refreshToday() {
    const container = document.getElementById('todayContent');
    const today = DB.today();

    // 血压记录
    const bpRecords = DB.getBpRecordsByDate(today);
    // 跑步记录
    const runRecord = DB.getRunRecordByDate(today);

    let html = '';

    // 血压汇总
    if (bpRecords.length > 0) {
      const avgScore = Math.round(bpRecords.reduce((s, r) => s + r.score, 0) / bpRecords.length);
      const passing = bpRecords.filter(r => SCORE.isPassing(r.score)).length;
      html += `<p style="font-size:14px;margin-bottom:12px;">
        今日测量 <strong>${bpRecords.length}</strong> 次 ·
        平均分 <strong>${avgScore}</strong> ·
        达标 <strong>${passing}/${bpRecords.length}</strong>
      </p>`;
    }

    html += '<div class="score-cards">';
    bpRecords.forEach(r => {
      const grade = SCORE.getGrade(r.score);
      html += `
        <div class="score-card ${grade.class}">
          <div class="score-card-header">
            <span class="score-card-time">${r.time}</span>
            <span class="score-card-grade">${grade.label} · ${r.score}分</span>
          </div>
          <div class="score-card-values">
            <span>高压 <span class="highlight">${r.systolic}</span></span>
            <span>低压 <span class="highlight">${r.diastolic}</span></span>
            <span>脉搏 <span class="highlight">${r.pulse}</span></span>
          </div>
          ${r.note ? `<div class="score-card-note">📌 ${r.note}</div>` : ''}
          <button class="btn btn-danger" onclick="APP.deleteBpRecord('${r.id}')" style="margin-top:8px;">删除</button>
        </div>`;
    });
    html += '</div>';

    // 跑步记录
    if (runRecord) {
      html += `
        <div class="form-section" style="margin-top:12px;">
          <h2>🏃 今日跑步</h2>
          <p>距离：<strong>${runRecord.distance}</strong> 米</p>
          <p>时长：<strong>${runRecord.duration}</strong> 分钟</p>
          <p>配速：<strong>${runRecord.pace.toFixed(2)}</strong> m/s</p>
          ${runRecord.note ? `<p style="color:#999;">📌 ${runRecord.note}</p>` : ''}
          <button class="btn btn-danger" onclick="APP.deleteRunRecord()" style="margin-top:8px;">删除</button>
        </div>`;
    }

    if (bpRecords.length === 0 && !runRecord) {
      html = '<div class="empty-state"><div class="icon">📋</div><p>今天还没有记录，开始记录吧！</p></div>';
    }

    container.innerHTML = html;
  },

  deleteBpRecord(id) {
    if (confirm('确定删除这条记录吗？')) {
      DB.deleteBpRecord(id);
      this.refreshToday();
    }
  },

  deleteRunRecord() {
    if (confirm('确定删除今天的跑步记录吗？')) {
      const run = DB.getRunRecordByDate(DB.today());
      if (run) DB.deleteRunRecord(run.id);
      this.refreshToday();
    }
  },

  // ===== 周报 =====
  renderWeekly() {
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - 6);

    const fmt = d => d.toISOString().slice(0, 10);
    const startStr = fmt(start), endStr = fmt(end);

    const bpRecords = DB.getBpRecordsInRange(startStr, endStr);
    const runRecords = DB.getRunRecordsInRange(startStr, endStr);

    // 按天分组
    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const ds = fmt(d);
      const dayBp = bpRecords.filter(r => r.date === ds);
      const dayRun = runRecords.filter(r => r.date === ds);
      const dayLabel = `${d.getMonth()+1}/${d.getDate()}`;
      days.push({ date: ds, label: dayLabel, bp: dayBp, run: dayRun });
    }

    // 统计数字
    const totalMeasures = bpRecords.length;
    const passing = bpRecords.filter(r => SCORE.isPassing(r.score)).length;
    const avgScore = totalMeasures ? Math.round(bpRecords.reduce((s, r) => s + r.score, 0) / totalMeasures) : 0;
    const totalRun = runRecords.reduce((s, r) => s + r.distance, 0);

    document.getElementById('weeklyStats').innerHTML = `
      <div class="stat-card"><div class="stat-value">${totalMeasures}</div><div class="stat-label">测量次数</div></div>
      <div class="stat-card"><div class="stat-value">${avgScore}</div><div class="stat-label">平均分</div></div>
      <div class="stat-card"><div class="stat-value">${totalMeasures ? Math.round(passing/totalMeasures*100) : 0}%</div><div class="stat-label">达标率</div></div>
      <div class="stat-card"><div class="stat-value">${totalRun}</div><div class="stat-label">周跑量(米)</div></div>
    `;

    // 图表
    const labels = days.map(d => d.label);
    const systolicAvg = days.map(d => d.bp.length ? Math.round(d.bp.reduce((s, r) => s + r.systolic, 0) / d.bp.length) : null);
    const diastolicAvg = days.map(d => d.bp.length ? Math.round(d.bp.reduce((s, r) => s + r.diastolic, 0) / d.bp.length) : null);
    const scoreAvg = days.map(d => d.bp.length ? Math.round(d.bp.reduce((s, r) => s + r.score, 0) / d.bp.length) : null);

    CHARTS.bpTrend('weeklyBpChart', labels, systolicAvg, diastolicAvg, '本周血压趋势');
    CHARTS.scoreChart('weeklyScoreChart', labels, scoreAvg, '每日评分');
    CHARTS.runChart('weeklyRunChart', days.map(d => d.label), days.map(d => d.run.reduce((s, r) => s + r.distance, 0)), '每日跑量');
    CHARTS.pieChart('weeklyPieChart', passing, totalMeasures, '达标率');
  },

  // ===== 月报 =====
  renderMonthly() {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);

    const fmt = d => d.toISOString().slice(0, 10);
    const startStr = fmt(firstDay), endStr = fmt(lastDay);
    const daysInMonth = lastDay.getDate();

    const bpRecords = DB.getBpRecordsInRange(startStr, endStr);
    const runRecords = DB.getRunRecordsInRange(startStr, endStr);

    // 按天分组
    const days = [];
    for (let i = 1; i <= daysInMonth; i++) {
      const ds = `${startStr.slice(0, 7)}-${String(i).padStart(2, '0')}`;
      const dayBp = bpRecords.filter(r => r.date === ds);
      const dayRun = runRecords.filter(r => r.date === ds);
      days.push({ label: `${i}日`, bp: dayBp, run: dayRun });
    }

    const totalMeasures = bpRecords.length;
    const passing = bpRecords.filter(r => SCORE.isPassing(r.score)).length;
    const avgScore = totalMeasures ? Math.round(bpRecords.reduce((s, r) => s + r.score, 0) / totalMeasures) : 0;
    const totalRun = runRecords.reduce((s, r) => s + r.distance, 0);
    const runDays = runRecords.length;

    document.getElementById('monthlyStats').innerHTML = `
      <div class="stat-card"><div class="stat-value">${totalMeasures}</div><div class="stat-label">测量次数</div></div>
      <div class="stat-card"><div class="stat-value">${avgScore}</div><div class="stat-label">月平均分</div></div>
      <div class="stat-card"><div class="stat-value">${totalMeasures ? Math.round(passing/totalMeasures*100) : 0}%</div><div class="stat-label">月达标率</div></div>
      <div class="stat-card"><div class="stat-value">${runDays}</div><div class="stat-label">跑步天数</div></div>
    `;

    const labels = days.map(d => d.label);
    const systolicAvg = days.map(d => d.bp.length ? Math.round(d.bp.reduce((s, r) => s + r.systolic, 0) / d.bp.length) : null);
    const diastolicAvg = days.map(d => d.bp.length ? Math.round(d.bp.reduce((s, r) => s + r.diastolic, 0) / d.bp.length) : null);
    const scoreAvg = days.map(d => d.bp.length ? Math.round(d.bp.reduce((s, r) => s + r.score, 0) / d.bp.length) : null);

    CHARTS.bpTrend('monthlyBpChart', labels, systolicAvg, diastolicAvg, `本月血压趋势 (${year}年${month+1}月)`);
    CHARTS.scoreChart('monthlyScoreChart', labels, scoreAvg, '每日评分');
    CHARTS.runChart('monthlyRunChart', labels, days.map(d => d.run.reduce((s, r) => s + r.distance, 0)), '每日跑量');
    CHARTS.pieChart('monthlyPieChart', passing, totalMeasures, '达标率');
  },

  // ===== 设置 =====
  renderSettings() {
    const config = DB.getScoringConfig();

    ['systolic', 'diastolic', 'pulse'].forEach(type => {
      const container = document.getElementById(`${type}Settings`);
      let html = '';
      config[type].forEach((range, i) => {
        html += `
          <div class="range-row">
            <span class="range-label">${range.min}</span>
            <span class="range-sep">~</span>
            <input type="number" class="range-max" value="${range.max}" data-type="${type}" data-index="${i}">
            <span class="range-sep">→</span>
            <input type="number" class="range-score" value="${range.score}" data-type="${type}" data-index="${i}">
            <span class="range-label">分</span>
          </div>`;
      });
      container.innerHTML = html;
    });
  },

  initSettings() {
    document.getElementById('settingsSave').onclick = () => {
      const config = { systolic: [], diastolic: [], pulse: [] };

      ['systolic', 'diastolic', 'pulse'].forEach(type => {
        const maxEls = document.querySelectorAll(`.range-max[data-type="${type}"]`);
        const scoreEls = document.querySelectorAll(`.range-score[data-type="${type}"]`);
        const defaultConfig = DB.getDefaultScoringConfig();

        maxEls.forEach((el, i) => {
          config[type].push({
            min: defaultConfig[type][i]?.min ?? 0,
            max: parseInt(el.value) || defaultConfig[type][i]?.max || 999,
            score: parseInt(scoreEls[i].value) || 0
          });
        });
      });

      DB.saveScoringConfig(config);
      SCORE.recalculateAll();
      alert('评分标准已更新，所有历史记录已重新评分！');
      this.refreshToday();
    };
  }
};

document.addEventListener('DOMContentLoaded', () => APP.init());
