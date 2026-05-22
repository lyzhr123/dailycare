const DB = {
  // 获取所有血压记录
  getBpRecords() {
    return JSON.parse(localStorage.getItem('bp_records') || '[]');
  },
  // 保存血压记录
  saveBpRecords(records) {
    localStorage.setItem('bp_records', JSON.stringify(records));
  },
  // 添加血压记录
  addBpRecord(record) {
    const records = this.getBpRecords();
    record.id = `${record.date}-${String(records.filter(r => r.date === record.date).length + 1).padStart(3, '0')}`;
    records.push(record);
    this.saveBpRecords(records);
    return record;
  },
  // 删除血压记录
  deleteBpRecord(id) {
    this.saveBpRecords(this.getBpRecords().filter(r => r.id !== id));
  },
  // 获取指定日期的血压记录
  getBpRecordsByDate(date) {
    return this.getBpRecords().filter(r => r.date === date).sort((a, b) => a.time.localeCompare(b.time));
  },
  // 获取日期范围内的血压记录
  getBpRecordsInRange(startDate, endDate) {
    return this.getBpRecords().filter(r => r.date >= startDate && r.date <= endDate)
      .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
  },
  // 获取所有跑步记录
  getRunRecords() {
    return JSON.parse(localStorage.getItem('run_records') || '[]');
  },
  saveRunRecords(records) {
    localStorage.setItem('run_records', JSON.stringify(records));
  },
  addRunRecord(record) {
    const records = this.getRunRecords();
    // 检查当天是否已有记录
    const existing = records.findIndex(r => r.date === record.date);
    if (existing >= 0) {
      records[existing] = record;
    } else {
      record.id = `run-${record.date}-001`;
      records.push(record);
    }
    this.saveRunRecords(records);
    return record;
  },
  deleteRunRecord(id) {
    this.saveRunRecords(this.getRunRecords().filter(r => r.id !== id));
  },
  getRunRecordByDate(date) {
    return this.getRunRecords().find(r => r.date === date) || null;
  },
  getRunRecordsInRange(startDate, endDate) {
    return this.getRunRecords().filter(r => r.date >= startDate && r.date <= endDate)
      .sort((a, b) => a.date.localeCompare(b.date));
  },
  // 获取评分标准
  getScoringConfig() {
    return JSON.parse(localStorage.getItem('scoring_config') || 'null') || this.getDefaultScoringConfig();
  },
  saveScoringConfig(config) {
    localStorage.setItem('scoring_config', JSON.stringify(config));
  },
  getDefaultScoringConfig() {
    return {
      systolic: [
        { min: 100, max: 129, score: 40 },
        { min: 130, max: 139, score: 30 },
        { min: 90, max: 99, score: 15 },
        { min: 140, max: 149, score: 15 },
        { min: 0, max: 89, score: 0 },
        { min: 150, max: 300, score: 0 }
      ],
      diastolic: [
        { min: 60, max: 79, score: 30 },
        { min: 80, max: 84, score: 20 },
        { min: 55, max: 59, score: 10 },
        { min: 85, max: 89, score: 10 },
        { min: 0, max: 54, score: 0 },
        { min: 90, max: 200, score: 0 }
      ],
      pulse: [
        { min: 55, max: 70, score: 30 },
        { min: 71, max: 80, score: 20 },
        { min: 45, max: 54, score: 10 },
        { min: 81, max: 90, score: 10 },
        { min: 0, max: 44, score: 0 },
        { min: 91, max: 300, score: 0 }
      ]
    };
  },
  // 获取今日日期字符串 YYYY-MM-DD
  today() {
    return new Date().toISOString().slice(0, 10);
  },
  // 获取当前时间 HH:mm
  now() {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }
};
