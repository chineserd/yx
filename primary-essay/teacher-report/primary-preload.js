// 數據橋接：原有 HTML/CSS/JS 為頁面主體，本文件只替換原型的固定題目與學生數據。
const primaryReportContext = (() => {
  try { return JSON.parse(sessionStorage.getItem("primary-essay-copied-report-context") || "null"); }
  catch { return null; }
})();
if (primaryReportContext) {
  document.body.classList.add("primary-embedded", "primary-loading");
  window.primaryReportSourceScore = structuredClone(scoreSource);
  const task = primaryReportContext.tasks?.find((item) => item.studentRecords?.length) || primaryReportContext.tasks?.[0];
  const student = task?.studentRecords?.[0];
  const plan = primaryReportContext.scoringPlans?.[task?.scoringPlan] || primaryReportContext.scoringPlans?.general;
  const source = task?.scoringDimensions || plan?.dimensions || [];
  const full = source.reduce((sum, item) => sum + Number(item.max || 0), 0);
  const wanted = Math.max(0, Math.min(full, Number(student?.score) || 0));
  const dimensions = source.map((item) => ({ ...item, score: Math.min(item.max, Math.floor(wanted * item.max / (full || 1))) }));
  let remaining = wanted - dimensions.reduce((sum, item) => sum + item.score, 0);
  for (let index = 0; remaining > 0 && dimensions.length; index = (index + 1) % dimensions.length) {
    if (dimensions[index].score < dimensions[index].max) { dimensions[index].score += 1; remaining -= 1; }
  }
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(`primary-essay-score-${task?.id}-${student?.id}`) || "null"); } catch {}
  if (!student?.sourceEssay) Object.assign(essayData, {
    student: student?.name || "",
    studentNumber: String(student?.id || ""),
    essayTitle: task?.topicTitle || task?.name || "",
    wordCount: student?.wordCount ?? 0,
    typoCount: student?.typoCount ?? 0,
    paragraphs: student?.manuscript ? [student.manuscript] : [],
    notes: Array.isArray(student?.annotations) ? student.annotations : [],
    pages: student ? [{ marks: [] }] : [],
    gridRows: [],
    imageUrls: student ? [student?.imageUrl || "./assets/empty-manuscript.svg"] : [],
  });
  Object.assign(scoreSource, {
    dimensions: (saved?.dimensions || student?.dimensions || dimensions).map((item) => ({
      label: item.name || item.label, max: Number(item.max), score: Number(item.score), comment: item.comment || "",
    })),
    overall: saved?.overallComment || (student?.sourceEssay ? scoreSource.overall : "能圍繞題目寫出自己的經歷，內容清楚。下次可補充具體細節。"),
    strengths: student?.sourceEssay ? scoreSource.strengths : ["能扣緊題目，寫出熟悉的生活經歷。", "事件的主要經過清楚。"],
    suggestions: student?.sourceEssay ? scoreSource.suggestions : ["在關鍵情節加入人物動作、對話或心情。", "結尾說明這件事帶來的感受。"],
  });
  window.primaryReportInitial = { task, student, saved };
}
