const SCORE = {
  // 根据配置计算单个指标得分
  scoreValue(value, ranges) {
    for (const r of ranges) {
      if (value >= r.min && value <= r.max) return r.score;
    }
    return 0;
  },
  // 计算单次血压记录的总分
  calculate(record, config) {
    const systolicScore = this.scoreValue(record.systolic, config.systolic);
    const diastolicScore = this.scoreValue(record.diastolic, config.diastolic);
    const pulseScore = this.scoreValue(record.pulse, config.pulse);
    return systolicScore + diastolicScore + pulseScore;
  },
  // 获取评级
  getGrade(score) {
    if (score >= 90) return { label: '优秀', class: 'grade-excellent' };
    if (score >= 75) return { label: '良好', class: 'grade-good' };
    if (score >= 60) return { label: '一般', class: 'grade-fair' };
    return { label: '需要注意', class: 'grade-poor' };
  },
  // 是否达标（> 80 分）
  isPassing(score) {
    return score > 80;
  },
  // 重新计算所有历史记录的评分（修改评分标准后调用）
  recalculateAll() {
    const config = DB.getScoringConfig();
    const records = DB.getBpRecords();
    records.forEach(r => { r.score = this.calculate(r, config); });
    DB.saveBpRecords(records);
    return records;
  }
};
