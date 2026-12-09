// 僅適配任務數據與小學評分；列表、概覽、批改、預覽的 DOM 和互動由複製的原腳本提供。
if (primaryReportContext) {
  const copiedEssayData = structuredClone(essayData);
  const copiedScoreSource = structuredClone(scoreSource);
  const copiedMakePrintPage = makePrintPage;
  let primaryTask = primaryReportInitial.task;
  let primaryStudent = primaryReportInitial.student;
  let printAllReports = false;
  const expandedPrimaryRules = new Set();
  const viewSettingsButton = '<button class="primary-open-settings" type="button">查看教學設定 <span class="table-demand-badge demand-v2">需求V2</span></button>';
  const send = (type, extra = {}) => parent.postMessage({ type, ...extra }, location.origin);
  const fullFor = (task) => (task?.scoringDimensions || primaryReportContext.scoringPlans?.[task?.scoringPlan]?.dimensions || primaryReportContext.scoringPlans?.general?.dimensions || []).reduce((sum, item) => sum + Number(item.max || 0), 0);
  const sourceFor = (task) => task?.scoringDimensions || primaryReportContext.scoringPlans?.[task?.scoringPlan]?.dimensions || primaryReportContext.scoringPlans?.general?.dimensions || [];
  const scoreFor = (task, student) => {
    try { return JSON.parse(localStorage.getItem(`primary-essay-score-${task.id}-${student.id}`) || "null"); }
    catch { return null; }
  };
  const dimensionsFor = (task, student) => {
    const saved = scoreFor(task, student);
    if (saved?.dimensions?.length) return saved.dimensions;
    if (student?.dimensions?.length) return student.dimensions;
    const source = sourceFor(task);
    const full = fullFor(task);
    const target = Math.min(full, Math.max(0, Number(student?.score) || 0));
    const items = source.map((d) => ({ ...d, score: Math.min(d.max, Math.floor(target * d.max / (full || 1))) }));
    let rest = target - items.reduce((sum, d) => sum + d.score, 0);
    for (let i = 0; rest > 0 && items.length; i = (i + 1) % items.length) if (items[i].score < items[i].max) { items[i].score++; rest--; }
    return items;
  };
  const totalFor = (task, student) => {
    const saved = scoreFor(task, student);
    if (!isPrimaryTask(task)) return saved?.total ?? student?.score ?? 0;
    const dimensionTotal = dimensionsFor(task, student).reduce((sum, item) => sum + Number(item.score || 0), 0);
    const typoDeduction = saved?.typoManual ? Number(saved.typoDeduction || 0) : automaticTypoFor(task, student);
    return Math.max(0, dimensionTotal - typoDeduction - automaticShortFor(task, student));
  };
  const insightsFor = (student) => ({
    strengths: (student?.annotations || []).filter((item) => item.good).map((item) => item.comment),
    suggestions: (student?.annotations || []).filter((item) => !item.good).map((item) => item.comment),
  });
  const taskLabel = (task) => task?.topicTitle || task?.name || "";
  const taskListName = (task) => task?.listName || taskLabel(task);
  const taskHeadingName = (task) => task?.listName || `《${taskLabel(task)}》`;
  const wordMinimum = (task) => Number(String(task?.words || "").match(/\d+/)?.[0]) || 0;
  const deductionRules = primaryReportContext.deductionRules || { typo: [], short: [] };
  const isPrimaryTask = (task) => /^P[1-6]$/.test(String(task?.grade || "").trim());
  const rulesForTask = (task) => isPrimaryTask(task) && deductionRules.scope === "primary" && deductionRules.grades?.includes(task.grade)
    ? deductionRules : { typo: [], short: [] };
  const suggestedDeduction = (rows, count, cap) => {
    if (!Number.isInteger(count) || count < 0) return null;
    if (!Array.isArray(rows) || !rows.length) return null;
    if (count === 0) return 0;
    const tier = rows.find((item) => count >= Number(item.from) && count <= (item.to === "" ? Infinity : Number(item.to)));
    return tier ? Math.min(cap, Math.max(0, Number(tier.points) || 0)) : null;
  };
  const shortfallForTask = (task, student) => {
    const minimum = wordMinimum(task);
    return minimum && student?.wordCount != null ? Math.max(0, minimum - Number(student.wordCount)) : null;
  };
  const shortfallPercentForTask = (task, student) => {
    const shortfall = shortfallForTask(task, student), minimum = wordMinimum(task);
    return shortfall == null || !minimum ? null : Math.ceil(shortfall / minimum * 100);
  };
  const automaticShortFor = (task, student) => suggestedDeduction(rulesForTask(task).short, shortfallPercentForTask(task, student), fullFor(task)) ?? 0;
  const automaticTypoFor = (task, student) => suggestedDeduction(rulesForTask(task).typo, Number(student?.typoCount ?? 0), 5) ?? 0;
  const tierText = (rows, unit) => (rows || []).map((item) => {
    const suffix = unit === "%" ? "%" : ` ${unit}`;
    const range = item.to === "" ? `${item.from}${suffix}以上` : Number(item.from) === Number(item.to) ? `${item.from}${suffix}` : `${item.from}–${item.to}${suffix}`;
    return `${range}扣 ${item.points} 分`;
  }).join("；");
  const shortfallFor = () => shortfallForTask(primaryTask, primaryStudent);
  const reportTopic = (value) => {
    const lines = String(value || "").replace(/\r\n/g, "\n").split("\n");
    return lines.length > 3 ? `${lines.slice(0, 3).join("\n")}...` : lines.join("\n");
  };
  const imageFor = (student) => student?.imageUrl || "./assets/empty-manuscript.svg";
  const manuscriptFor = (record) => `<img src="${esc(imageFor(record))}" alt="${esc(record.name)}作文原稿">`;
  let promptImageUrls = [];
  const loadPromptImages = (task) => {
    promptImageUrls.forEach((url) => URL.revokeObjectURL(url));
    promptImageUrls = [];
    if (!task.imageCount) return;
    const request = indexedDB.open("primary-essay-topic-images", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("task-images");
    request.onsuccess = () => {
      const database = request.result;
      const read = database.transaction("task-images", "readonly").objectStore("task-images").get(String(task.id));
      read.onsuccess = () => {
        database.close();
        if (primaryTask?.id !== task.id) return;
        const files = Array.isArray(read.result) ? read.result : [];
        promptImageUrls = files.map((file) => URL.createObjectURL(file));
        const holder = $("#primary-prompt-images");
        if (holder) holder.innerHTML = promptImageUrls.map((url, index) => `<figure><img src="${url}" alt="作文題目圖片第 ${index + 1} 張"><figcaption>第 ${index + 1} 張</figcaption></figure>`).join("");
      };
      read.onerror = () => database.close();
    };
  };
  const updateCounts = () => {
    if (!primaryStudent) return;
    const minimum = wordMinimum(primaryTask);
    const count = primaryStudent.wordCount;
    const comparison = count == null ? "" : Number(count) < minimum ? "&lt;" : "≥";
    $(".counts").innerHTML = `總字數 <b>${count ?? "—"}</b> 字 ${minimum ? `${comparison} ${minimum} 字（字數要求：${minimum} 字以上）` : "（任務未設定最低字數）"}`;
  };
  const originalSetMode = setMode;
  setMode = function(modeName) { originalSetMode(modeName); updateCounts(); };
  const hydrateFilters = () => {
    for (const [id, values] of [
      ["#task-class", [...new Set(primaryReportContext.tasks.map((task) => task.classLabel).filter(Boolean))]],
      ["#task-grade", [...new Set(primaryReportContext.tasks.map((task) => task.grade).filter(Boolean))]],
    ]) {
      const select = $(id), previous = select.value;
      select.innerHTML = `<option value="">${id === "#task-class" ? "所有班級／小組" : "所有年級"}</option>` + values.map((value) => `<option value="${esc(value)}">${esc(value)}</option>`).join("");
      if (values.includes(previous)) select.value = previous;
    }
  };
  const hasScoredEssay = (task) => (task.studentRecords || []).some((record) => {
    const score = scoreFor(task, record)?.total ?? record.score;
    return score !== null && score !== undefined && score !== "" && Number.isFinite(Number(score));
  });
  const taskScores = (task) => (task.studentRecords || []).filter((record) => {
    const score = scoreFor(task, record)?.total ?? record.score;
    return score !== null && score !== undefined && score !== "" && Number.isFinite(Number(score));
  }).map((record) => totalFor(task, record));
  const taskAverage = (task) => {
    const scores = taskScores(task);
    return scores.length ? (scores.reduce((sum, score) => sum + score, 0) / scores.length).toFixed(1) : task.avg ?? "—";
  };
  const taskMaximum = (task) => {
    const scores = taskScores(task);
    return scores.length ? Math.max(...scores) : task.max ?? "—";
  };
  drawTaskList = function() {
    const q = $("#task-search").value.trim().toLowerCase(), cls = $("#task-class").value, grade = $("#task-grade").value, status = $("#task-status").value;
    const list = primaryReportContext.tasks.filter((task) => (activeTaskType === "全部任務" || activeTaskType === "命題作文") && (!q || taskListName(task).toLowerCase().includes(q)) && (!cls || task.classLabel === cls) && (!grade || task.grade === grade) && (!status || task.progress === status || task.progress === (status === "已結束" ? "已结束" : status))).sort((a, b) => Number(hasScoredEssay(b)) - Number(hasScoredEssay(a)));
    $("#task-list-rows").innerHTML = list.map((task) => `<tr><td class="task-name">${esc(taskListName(task))}${task.sampleData ? ' <small class="primary-sample-badge">歷史報告副本</small>' : ""}</td><td><span class="task-progress">${esc(task.progress || "進行中")}</span><br>${esc(task.progressCount || "0/0")}</td><td><span class="task-kind">命題作文</span></td><td>${esc(task.classLabel || "—")}</td><td>${esc(task.grade || "—")}</td><td>${esc(task.startAt || "—")}</td><td class="task-deadline">${esc(task.deadline || "—")}</td><td>${esc(taskAverage(task))}</td><td>${esc(taskMaximum(task))}</td><td class="task-row-actions"><button class="task-batch-submit" data-primary-id="${task.id}" type="button">⇧ 批量提交</button><button class="task-view-detail" data-primary-id="${task.id}" type="button">查看詳情</button><button class="task-delete" data-primary-id="${task.id}" type="button">刪除</button></td></tr>`).join("") || '<tr><td colspan="10" class="task-empty">沒有符合條件的任務</td></tr>';
  };
  drawStudents = function() {
    const records = primaryTask?.studentRecords || [];
    const q = $("#student-search").value.trim().toLowerCase();
    const list = records.filter((record) => record.name.toLowerCase().includes(q) || String(record.id).includes(q));
    const full = fullFor(primaryTask);
    $("#student-rows").innerHTML = list.map((record, index) => `<tr><td>${index + 1}</td><td>${esc(record.name)}</td><td>${totalFor(primaryTask, record)}</td><td>${full}</td><td>${esc(record.submittedAt || "—")}</td><td><span class="status-tag completed">已批改</span></td><td><button class="detail-link" data-primary-student="${record.id}">查看詳情</button></td></tr>`).join("") || `<tr><td colspan="7">${records.length ? "沒有符合條件的學生" : "目前沒有學生作文報告"}</td></tr>`;
  };
  const oldRenderScore = renderScore;
  renderScore = function() {
    oldRenderScore();
    if (!isPrimaryTask(primaryTask)) return;
    [...$("#score-panel").querySelectorAll(".score-dimension:not(.typo-score-dimension) .dimension-header > label")].forEach((label) => {
      if (["用字", "標點", "書寫"].includes(label.textContent.trim())) label.insertAdjacentHTML("beforeend", '<em class="table-demand-badge">需求</em>');
    });
    const typoRow = $("#score-panel .typo-score-dimension");
    if (!typoRow) return;
    const shortfall = shortfallFor();
    typoRow.classList.add("primary-rule-dimension");
    typoRow.innerHTML = `<div class="dimension-header"><label for="primary-typo-deduction">錯別字扣分</label><div class="dimension-numbers"><span class="primary-deduction-sign" aria-hidden="true">${scoreDraft.typoDeduction > 0 ? "−" : ""}</span><input id="primary-typo-deduction" type="number" min="0" max="5" step="0.5" value="${scoreDraft.typoDeduction || 0}" aria-label="錯別字扣分"><small>/ 5 分</small><em class="primary-inline-demand">需求</em></div><small class="primary-candidate-count">疑似錯別字 <strong>${primaryStudent?.typoCount ?? 0}</strong> 字</small><button type="button" class="primary-rule-toggle" data-primary-rule="typo" aria-controls="primary-typo-rules" aria-label="展開錯別字扣分規則" aria-expanded="${expandedPrimaryRules.has("typo")}">${expandedPrimaryRules.has("typo") ? "⌃" : "⌄"}</button></div><div id="primary-typo-rules" class="primary-rule-body" ${expandedPrimaryRules.has("typo") ? "" : "hidden"}><div class="primary-rule-inline"><span>每個錯字扣 0.5 分，最多扣 5 分；同字重複只算一次，老師可調整。</span>${viewSettingsButton}</div></div>`;
    if (shortfall != null) {
      const wordRow = document.createElement("section");
      wordRow.className = "score-dimension primary-rule-dimension primary-word-dimension";
      wordRow.innerHTML = `<div class="dimension-header"><label for="primary-short-deduction">字數不足扣分</label><div class="dimension-numbers"><span class="primary-deduction-sign" aria-hidden="true">${scoreDraft.shortDeduction > 0 ? "−" : ""}</span><input id="primary-short-deduction" type="number" value="${scoreDraft.shortDeduction || 0}" aria-label="字數不足扣分" aria-readonly="true" readonly><small>分</small><em class="primary-inline-demand">需求</em></div><small class="primary-candidate-count">${shortfall ? `還差 <strong>${shortfall}</strong> 字` : "已達字數要求"}</small><button type="button" class="primary-rule-toggle" data-primary-rule="short" aria-controls="primary-short-rules" aria-label="展開字數不足扣分規則" aria-expanded="${expandedPrimaryRules.has("short")}">${expandedPrimaryRules.has("short") ? "⌃" : "⌄"}</button></div><div id="primary-short-rules" class="primary-rule-body" ${expandedPrimaryRules.has("short") ? "" : "hidden"}><div class="primary-rule-inline primary-word-rule-inline"><span>已寫 ${Number(primaryStudent.wordCount)} 字／最低要求 ${wordMinimum(primaryTask)} 字</span>${viewSettingsButton}</div></div>`;
      typoRow.after(wordRow);
    }
    const badge = $("#score-panel .total-badge strong");
    if (badge) badge.textContent = totalScore(scoreDraft);
    const denominator = $("#score-panel .total-badge small");
    if (denominator) denominator.textContent = `/${fullFor(primaryTask)}`;
  };
  $("#score-panel").addEventListener("input", (event) => {
    if (event.target.id !== "primary-typo-deduction") return;
    const value = Math.min(5, Math.max(0, Math.round((Number(event.target.value) || 0) * 2) / 2));
    event.target.previousElementSibling.textContent = value > 0 ? "−" : "";
    scoreDraft.typoDeduction = value;
    scoreDraft.typoManual = true;
    markDirty();
    $("#score-panel .total-badge strong").textContent = totalScore(scoreDraft);
  });
  $("#score-panel").addEventListener("change", (event) => {
    if (event.target.id === "primary-typo-deduction") event.target.value = String(scoreDraft.typoDeduction);
  });
  $("#score-panel").addEventListener("click", (event) => {
    const toggle = event.target.closest("[data-primary-rule]");
    if (toggle) {
      const rule = toggle.dataset.primaryRule;
      expandedPrimaryRules.has(rule) ? expandedPrimaryRules.delete(rule) : expandedPrimaryRules.add(rule);
      toggle.setAttribute("aria-expanded", String(expandedPrimaryRules.has(rule)));
      toggle.setAttribute("aria-label", `${expandedPrimaryRules.has(rule) ? "收起" : "展開"}${rule === "typo" ? "錯別字" : "字數不足"}扣分規則`);
      toggle.textContent = expandedPrimaryRules.has(rule) ? "⌃" : "⌄";
      $(rule === "typo" ? "#primary-typo-rules" : "#primary-short-rules").hidden = !expandedPrimaryRules.has(rule);
      return;
    }
    if (event.target.closest(".primary-open-settings")) {
      if (leave()) window.parent.postMessage({ type: "primary-report-open-settings" }, window.location.origin);
      return;
    }
  });
  $("#score-panel").addEventListener("input", (event) => {
    if (!event.target.matches("[data-score]")) return;
    const badge = $("#score-panel .total-badge strong");
    if (badge) badge.textContent = totalScore(scoreDraft);
  });
  function selectStudent(record) {
    primaryStudent = record;
    const saved = scoreFor(primaryTask, record);
    const dims = dimensionsFor(primaryTask, record);
    if (record.sourceEssay) Object.assign(essayData, structuredClone(copiedEssayData), {
      student: record.name, studentNumber: String(record.id), essayTitle: taskLabel(primaryTask),
      wordCount: record.wordCount ?? copiedEssayData.wordCount,
      typoCount: record.typoCount ?? copiedEssayData.typoCount,
    });
    else Object.assign(essayData, {
      student: record.name, studentNumber: String(record.id), essayTitle: taskLabel(primaryTask),
      wordCount: record.wordCount ?? 0, typoCount: record.typoCount ?? 0,
      paragraphs: record.manuscript ? record.manuscript.split("\n") : [], notes: record.annotations || [], pages: [{ marks: [] }], gridRows: [],
      imageUrls: [imageFor(record)],
    });
    scoreSource.dimensions = dims.map((item) => ({ label: item.name || item.label, max: Number(item.max), score: Number(item.score), comment: (record.sourceEssay && window.primaryReportSourceScore?.dimensions.find((source) => source.label === (item.name || item.label))?.comment) || item.comment || "" }));
    scoreSource.overall = saved?.overallComment || (record.sourceEssay ? copiedScoreSource.overall : record.overallComment) || "能圍繞題目寫出自己的經歷，內容清楚。下次可補充具體細節。";
    const insights = insightsFor(record);
    scoreSource.strengths = record.sourceEssay ? copiedScoreSource.strengths : insights.strengths.length ? insights.strengths : ["文章能圍繞題目展開。"];
    scoreSource.suggestions = record.sourceEssay ? copiedScoreSource.suggestions : insights.suggestions.length ? insights.suggestions : ["可再補充一處具體細節，讓人物或事件更鮮明。"];
    scoreKey = `primary-essay-score-${primaryTask.id}-${record.id}`;
    savedScore = { scores: dims.map((item) => Number(item.score)), overall: scoreSource.overall, typoDeduction: isPrimaryTask(primaryTask) && !saved?.typoManual ? automaticTypoFor(primaryTask, record) : saved?.typoDeduction || 0, shortDeduction: isPrimaryTask(primaryTask) ? automaticShortFor(primaryTask, record) : saved?.shortDeduction || 0, typoManual: saved?.typoManual === true, confirmedTypoCount: null };
    scoreDraft = structuredClone(savedScore);
    expandedPrimaryRules.clear();
    notes = essayData.notes.map((item) => [item.category, item.quote, item.comment, item.good]); active = 0; editing = -1; summaryEditing = false; dirty = false;
    $(".heading .student").textContent = record.name;
    $(".heading .subtitle").innerHTML = `<span>命題作文</span>${esc(taskHeadingName(primaryTask))}${record.sampleData ? ' <small class="primary-sample-badge">歷史報告副本</small>' : ""}`;
    $(".paper").setAttribute("aria-label", `${record.name}的作文原稿`);
    updateCounts();
    const recordIndex = (primaryTask.studentRecords || []).findIndex((item) => item.id === record.id);
    $(".heading .actions button:first-of-type").disabled = recordIndex <= 0;
    $(".heading .actions button:nth-of-type(2)").disabled = recordIndex < 0 || recordIndex >= primaryTask.studentRecords.length - 1;
    $(".legend>span:first-child").hidden = !(record.sourceEssay || record.annotations?.length);
    $("#toggle-typos").hidden = !record.typoCount;
    $("#text-tab").disabled = !(record.sourceEssay || record.manuscript);
    render(); renderScore();
  }
  function selectTask(task, studentId) {
    primaryTask = task;
    const gradeButton = document.querySelector('[data-score-mode="grade"]');
    if (gradeButton) gradeButton.hidden = isPrimaryTask(task);
    if (isPrimaryTask(task) && scoreMode === "grade") scoreMode = "overall";
    taskItems[0].className = task.classLabel || taskItems[0].className;
    const records = task.studentRecords || [];
    if (records.length) selectStudent(records.find((record) => record.id === studentId) || records[0]);
    $("#task-view .overview-title h1").textContent = `${taskHeadingName(task)} - 成績概覽`;
    document.querySelectorAll(".primary-download-badge").forEach((badge) => { badge.style.display = isPrimaryTask(task) ? "" : "none"; });
    $("#task-view .overview-title small").textContent = `${task.startAt || "—"}　｜　${task.classLabel || "—"}（${String(task.progressCount || "").split("/")[1] || records.length}人） · ${task.grade || "—"}`;
    const all = Number(String(task.progressCount || "").split("/")[1]) || records.length;
    const scores = records.map((record) => totalFor(task, record));
    $(".metric-blue").textContent = scores.length ? (scores.reduce((a,b)=>a+b,0)/scores.length).toFixed(1) : "—";
    $(".metric-green").textContent = scores.length ? Math.max(...scores) : "—";
    $(".metrics section:nth-child(2) small:last-child").textContent = scores.length ? records[scores.indexOf(Math.max(...scores))].name : "";
    $(".metric-orange").textContent = scores.length ? `${Math.round(scores.filter((score) => score >= fullFor(task)*0.6).length/scores.length*100)}%` : "—";
    $(".metrics section:nth-child(4) strong").textContent = all ? `${Math.round(records.length/all*100)}%` : "0%";
    $(".metrics section:nth-child(4) div small").textContent = `（${records.length}/${all}人）`;
    $(".metrics .meter i").style.width = all ? `${records.length/all*100}%` : "0%";
    $("#overview-publish-switch").setAttribute("aria-checked", String(Boolean(task.studentResultsVisible)));
    $("#overview-publish-switch").classList.toggle("on", Boolean(task.studentResultsVisible));
    $("#overview-publish-status").textContent = task.studentResultsVisible ? "已公布" : "未公布";
    $("#overview-requirement-dialog .requirement-drawer-scroll").innerHTML = `<h3>${esc(taskHeadingName(task))}</h3><p>字數要求：${esc(task.words || "—")}</p><p style="white-space:pre-wrap">${esc(task.requirement || "—")}</p>${task.imageCount ? '<h3>圖片作文</h3><div id="primary-prompt-images" class="primary-prompt-images"></div>' : ""}`;
    loadPromptImages(task);
    $("#print-all").disabled = !records.length;
    $("#preview-overview").hidden = true;
    const dimensionItems = sourceFor(task);
    $("#dimension-bars").innerHTML = records.length ? dimensionItems.map((item, index) => {
      const average = records.length ? records.reduce((sum, record) => sum + Number(dimensionsFor(task, record)[index]?.score || 0), 0) / records.length : 0;
      const percent = item.max ? average / item.max * 100 : 0;
      const color = percent < 50 ? "red" : percent < 70 ? "blue" : "green";
      const label = item.name || item.label;
      const badge = isPrimaryTask(task) && ["用字", "標點", "書寫"].includes(label) ? '<em class="table-demand-badge primary-overview-field-badge demand-v2">需求V2</em>' : "";
      return `<div class="dimension-bar ${color}"><div>${esc(label)}${badge} <small>平均: ${Number(percent.toFixed(1))}%</small></div><div class="dimension-track"></div><div class="dimension-counts">平均 ${Number(average.toFixed(1))} / ${item.max}</div></div>`;
    }).join("") : '<p class="primary-no-score">目前沒有已批改作文，暫無維度得分。</p>';
    const radar = $(".radar");
    radar.hidden = !records.length || !dimensionItems.length;
    if (!radar.hidden) {
      const centerX = 180, centerY = 130, radius = 86, count = dimensionItems.length;
      const points = dimensionItems.map((item, index) => {
        const average = records.reduce((sum, record) => sum + Number(dimensionsFor(task, record)[index]?.score || 0), 0) / records.length;
        const percent = item.max ? Math.max(0, Math.min(100, average / item.max * 100)) : 0;
        const angle = -Math.PI / 2 + index * Math.PI * 2 / count;
        return { label: item.name || item.label, percent, angle };
      });
      const at = (angle, distance) => `${(centerX + Math.cos(angle) * distance).toFixed(1)},${(centerY + Math.sin(angle) * distance).toFixed(1)}`;
      const polygon = (scale) => points.map((point) => at(point.angle, radius * scale * point.percent / 100)).join(" ");
      radar.setAttribute("viewBox", "0 0 360 270");
      radar.setAttribute("aria-label", points.map((point) => `${point.label}${Number(point.percent.toFixed(1))}%`).join("、"));
      radar.innerHTML = `<g fill="none" stroke="#dce5f1">${[0.25, 0.5, 0.75, 1].map((level) => `<polygon points="${points.map((point) => at(point.angle, radius * level)).join(" ")}"/>`).join("")}${points.map((point) => `<line x1="${centerX}" y1="${centerY}" x2="${at(point.angle, radius).replace(",", '" y2="')}"/>`).join("")}</g><polygon points="${polygon(1)}" fill="#397dff30" stroke="#397dff" stroke-width="2"/>${points.map((point) => `<circle cx="${at(point.angle, radius * point.percent / 100).replace(",", '" cy="')}" r="3" fill="#397dff"/>`).join("")}${points.map((point) => `<text x="${(centerX + Math.cos(point.angle) * (radius + 20)).toFixed(1)}" y="${(centerY + Math.sin(point.angle) * (radius + 20)).toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="#40516d" font-size="12">${esc(point.label)}</text>`).join("")}`;
    }
    const progress = $("#primary-export-progress");
    progress.hidden = !records.length;
    progress.querySelector("strong").textContent = `作文報告已導出：${records.length} / ${records.length}（100%）`;
    progress.querySelector("small").textContent = `已完成 ${records.length} / ${records.length} 份，報告處理完成。`;
    $(".ai-summary p").textContent = records.length
      ? `本次已有 ${records.length} 篇作文完成批改，平均分 ${(scores.reduce((a,b)=>a+b,0)/scores.length).toFixed(1)} / ${fullFor(task)}。`
      : "目前沒有已批改作文。";
    drawStudents();
  }
  const oldUpdateSavedScores = updateSavedScores;
  updateSavedScores = function() {
    const record = primaryTask?.studentRecords?.find((item) => item.id === primaryStudent?.id);
    if (record) record.score = totalScore(savedScore);
    if (primaryTask) { selectTask(primaryTask, primaryStudent?.id); drawTaskList(); }
  };
  $("#task-list-rows").addEventListener("click", (event) => {
    const button = event.target.closest("button[data-primary-id]");
    if (!button) return;
    event.stopImmediatePropagation();
    const task = primaryReportContext.tasks.find((item) => String(item.id) === button.dataset.primaryId);
    if (!task) return;
    if (button.classList.contains("task-view-detail")) { selectTask(task); showTaskPage("overview"); }
    else if (button.classList.contains("task-batch-submit")) send("primary-report-bulk", { taskId: task.id });
    else if (button.classList.contains("task-delete") && confirm("確定刪除此任務？")) {
      primaryReportContext.tasks = primaryReportContext.tasks.filter((item) => item.id !== task.id);
      send("primary-report-delete", { taskId: task.id }); hydrateFilters(); drawTaskList();
    }
  }, true);
  $("#student-rows").addEventListener("click", (event) => {
    const button = event.target.closest("button[data-primary-student]");
    if (!button) return;
    event.stopImmediatePropagation();
    const record = primaryTask?.studentRecords?.find((item) => String(item.id) === button.dataset.primaryStudent);
    if (record) { selectStudent(record); showTaskPage("detail"); }
  }, true);
  const previousStudent = $(".heading .actions button:first-of-type");
  const nextStudent = $(".heading .actions button:nth-of-type(2)");
  const changeStudent = (offset) => {
    if (!leave()) return;
    const records = primaryTask?.studentRecords || [];
    const index = records.findIndex((record) => record.id === primaryStudent?.id);
    if (records[index + offset]) selectStudent(records[index + offset]);
  };
  previousStudent.onclick = () => changeStudent(-1);
  nextStudent.onclick = () => changeStudent(1);
  $("#task-create").addEventListener("click", (event) => { event.stopImmediatePropagation(); send("primary-report-create"); }, true);
  $("#confirm-publish").onclick = () => {
    const visible = !primaryTask.studentResultsVisible;
    primaryTask.studentResultsVisible = visible;
    $("#overview-publish-switch").setAttribute("aria-checked", String(visible));
    $("#overview-publish-switch").classList.toggle("on", visible);
    $("#overview-publish-status").textContent = visible ? "已公布" : "未公布";
    $("#publish-confirm-dialog").close();
    send("primary-report-publish", { taskId: primaryTask.id, result: visible });
  };
  $("#save").addEventListener("click", () => {
    if (!primaryTask || !primaryStudent || dirty) return;
    const dimensions = scoreSource.dimensions.map((item, index) => ({ name: item.label, max: item.max, score: savedScore.scores[index], comment: item.comment }));
    send("primary-report-score", { taskId: primaryTask.id, studentId: primaryStudent.id, result: { score: totalScore(savedScore), dimensions, typoDeduction: savedScore.typoDeduction || 0, shortDeduction: savedScore.shortDeduction || 0, confirmedTypoCount: savedScore.confirmedTypoCount ?? null } });
  });
  $("#export-scores").onclick = () => {
    const full = fullFor(primaryTask);
    const rows = [["班級", "年級", "學生", "得分", "滿分", ...sourceFor(primaryTask).map((item) => item.name || item.label), "錯別字扣分", "字數不足扣分"]];
    (primaryTask.studentRecords || []).forEach((record) => {
      const saved = scoreFor(primaryTask, record);
      rows.push([primaryTask.classLabel, primaryTask.grade, record.name, totalFor(primaryTask, record), full, ...dimensionsFor(primaryTask, record).map((item) => item.score), saved?.typoManual ? saved.typoDeduction || 0 : automaticTypoFor(primaryTask, record), automaticShortFor(primaryTask, record)]);
    });
    const csv = "\uFEFF" + rows.map((row) => row.map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a"); link.href = url; link.download = `${primaryTask.grade}_${primaryTask.classLabel}_作文成績.csv`; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const printCountSummary = (task, record) => `<p class="primary-print-counts">已寫 ${record.wordCount ?? "—"} 字${wordMinimum(task) ? `／最低要求 ${wordMinimum(task)} 字` : ""}　疑似錯別字 ${record.typoCount ?? "—"} 字</p>`;
  const originalScorePrint = makeScorePrintPage;
  makeScorePrintPage = function() {
    const old = essayData.essayTitle;
    essayData.essayTitle = reportTopic(old);
    let html = originalScorePrint();
    essayData.essayTitle = old;
    html = html.replace("<small>/100</small>", `<small>/${fullFor(primaryTask)}</small>`);
    const shortPrintRow = wordMinimum(primaryTask) ? `<section class="score-print-dimension"><h3><span>字數不足扣分</span><span>−${savedScore.shortDeduction || 0}</span></h3></section>` : "";
    html = html.replace(/<section class="score-print-dimension"><h3><span>錯別字<\/span>.*?<\/section>/, `<section class="score-print-dimension"><h3><span>錯別字扣分</span><span>−${savedScore.typoDeduction || 0}<small> / 最多 5 分</small></span></h3></section>${shortPrintRow}`);
    html = html.replace('<section class="score-print-overall">', `${printCountSummary(primaryTask, primaryStudent)}<section class="score-print-overall">`);
    return html;
  };
  const pageFor = (task, record) => {
    const saved = scoreFor(task, record);
    const dimensions = dimensionsFor(task, record);
    const total = totalFor(task, record);
    const topic = reportTopic(taskLabel(task));
    const insights = insightsFor(record);
    const strengths = insights.strengths.length ? insights.strengths : ["文章能圍繞題目展開。"];
    const suggestions = insights.suggestions.length ? insights.suggestions : ["可再補充一處具體細節，讓人物或事件更鮮明。"];
    const shortPrintRow = wordMinimum(task) ? `<section class="score-print-dimension"><h3><span>字數不足扣分</span><span>−${automaticShortFor(task, record)}</span></h3></section>` : "";
    return `<article class="report-sheet" aria-label="作文原稿與批註"><header class="sheet-heading unified-report-heading"><h1>作文原稿與批註</h1><div class="sheet-heading-details"><div class="print-student-meta"><span>姓名：${esc(record.name)}</span><span>班級：${esc(task.classLabel)}</span><span>年級：${esc(task.grade)}</span><span class="report-topic">題目：${esc(topic)}</span></div><span>第 1 / 2 頁</span></div></header><div class="annotated-layout"><div class="manuscript-column"><div class="sheet-manuscript">${manuscriptFor(record, true)}</div></div><aside class="marginal-column"><h3>— 旁批 —</h3>${(record.annotations || []).map((item, index) => `<p class="marginal-note ${item.good ? "praise" : "correction"}"><span>${index + 1}</span>${esc(item.comment)}</p>`).join("")}</aside></div></article><article class="report-sheet score-report-sheet" aria-label="作文評分與評語"><header class="score-print-heading"><h1>作文評分與評語</h1><p><span>姓名：${esc(record.name)}</span><span>班級：${esc(task.classLabel)}</span><span>年級：${esc(task.grade)}</span><span class="report-topic">題目：${esc(topic)}</span></p></header>${printCountSummary(task, record)}<section class="score-print-overall"><div class="score-print-total"><span class="score-print-total-line">總分：<strong>${total}</strong><small>/${fullFor(task)}</small></span></div><h2>總評</h2><p>${esc(saved?.overallComment || record.overallComment || "能圍繞題目寫出自己的經歷，內容清楚。下次可補充具體細節。")}</p></section><section class="score-print-dimensions"><h2>分項評分與評語</h2>${dimensions.map((item)=>`<section class="score-print-dimension"><h3><span>${esc(item.name||item.label)}</span><span>${item.score}<small> / ${item.max}</small></span></h3><p>${esc(item.comment||"—")}</p></section>`).join("")}<section class="score-print-dimension"><h3><span>錯別字扣分</span><span>−${saved?.typoManual ? saved.typoDeduction || 0 : automaticTypoFor(task, record)}<small> / 最多 5 分</small></span></h3></section>${shortPrintRow}</section><section class="score-print-insights"><h2>整體優點</h2><ul>${strengths.map((item)=>`<li>${esc(item)}</li>`).join("")}</ul></section><section class="score-print-insights"><h2>整體改善建議</h2><ol>${suggestions.map((item)=>`<li>${esc(item)}</li>`).join("")}</ol></section><footer class="score-print-footer">第 2 / 2 頁</footer></article>`;
  };
  const printableRecords = () => (primaryTask?.studentRecords || []).filter((record) => {
    const score = scoreFor(primaryTask, record)?.total ?? record.score;
    return score !== null && score !== undefined && score !== "" && Number.isFinite(Number(score));
  });
  const formatPrimaryPrintMarkup = (markup) => {
    const wrapper = document.createElement("div");
    wrapper.innerHTML = markup;
    [...wrapper.querySelectorAll(".score-report-sheet")].forEach((scorePage) => {
      scorePage.querySelector(".score-print-heading h1").textContent = "作文評語匯總";
      const continuation = document.createElement("article");
      continuation.className = "report-sheet score-report-sheet score-report-continuation";
      const heading = scorePage.querySelector(".score-print-heading").cloneNode(true);
      continuation.append(heading);
      const dimensions = scorePage.querySelector(".score-print-dimensions");
      const rows = [...dimensions.querySelectorAll(":scope > .score-print-dimension")];
      if (rows.length > 4) {
        const later = dimensions.cloneNode(false);
        later.innerHTML = "<h2>分項評分與評語（續）</h2>";
        rows.slice(4).forEach((row) => later.append(row));
        continuation.append(later);
      }
      [...scorePage.querySelectorAll(":scope > .score-print-insights")].forEach((section) => continuation.append(section));
      scorePage.querySelector(".score-print-footer")?.remove();
      scorePage.after(continuation);
    });
    const allSheets = [...wrapper.querySelectorAll(".report-sheet")];
    allSheets.forEach((sheet, index) => {
      sheet.dataset.reportPage = String(index + 1);
      sheet.dataset.reportTotal = String(allSheets.length);
      sheet.querySelector(".sheet-heading-details > span")?.remove();
      sheet.querySelector(".score-print-footer")?.remove();
    });
    return wrapper.innerHTML;
  };
  makePrintPage = function() {
    const selected = primaryStudent;
    const records = printAllReports ? printableRecords() : selected ? [selected] : [];
    const markup = records.map((record) => {
      if (!record.sourceEssay) return pageFor(primaryTask, record);
      selectStudent(record);
      return copiedMakePrintPage();
    }).join("");
    if (selected && primaryStudent !== selected) selectStudent(selected);
    return formatPrimaryPrintMarkup(markup);
  };
  const oldOpenPaperPreview = openPaperPreview;
  openPaperPreview = function() {
    oldOpenPaperPreview();
    const count = printAllReports ? printableRecords().length : 1;
    const pages = $("#preview-pages").querySelectorAll(".report-sheet").length;
    $("#paper-preview-scope").textContent = `A4 · 210 × 297 mm · ${printAllReports ? count + " 份作文報告" : primaryStudent?.name + " · 1 份作文報告"} · 共 ${pages} 頁`;
  };
  $("#preview-one").hidden = true;
  $("#preview-overview").hidden = true;
  $("#print-one").onclick = () => {
    if (dirty || editing >= 0 || summaryEditing) { notify("請先確認修改，再下載作文報告"); return; }
    printAllReports = false; referencePreview = false; printTrigger = $("#print-one");
    window.primaryPrintTitle = `${primaryTask.grade}_${primaryTask.classLabel}_${primaryStudent.name}_${taskLabel(primaryTask)}`;
    openPaperPreview();
  };
  $("#print-all").onclick = () => {
    if (dirty || editing >= 0 || summaryEditing) { notify("請先確認修改，再導出作文報告"); return; }
    if (!printableRecords().length) return;
    printAllReports = true; referencePreview = false; printTrigger = $("#download-export-trigger");
    window.primaryPrintTitle = `${primaryTask.grade}_${primaryTask.classLabel}_${taskLabel(primaryTask)}_全部作文報告`;
    openPaperPreview();
  };
  $("#report-display-mode").value = "score";
  reportDisplayMode = "score";
  [...$("#report-display-mode").options].forEach((option) => { if (option.value !== "score") option.remove(); });
  $("#report-display-mode").closest("label").hidden = true;
  $("#task-view .student-card th:nth-child(4)").textContent = "滿分";
  $("#print-dialog .print-note").textContent = "報告包含作文原稿與批註，以及作文評分與評語。如需雙面列印，請選擇長邊翻頁。";
  $("#task-list-rows").addEventListener("click", () => {}, true);
  window.addEventListener("message", (event) => {
    if (event.origin !== location.origin || event.data?.type !== "primary-report-tasks") return;
    primaryReportContext.tasks = event.data.tasks || [];
    const previousStudentId = primaryStudent?.id;
    primaryTask = primaryReportContext.tasks.find((task) => task.id === primaryTask?.id) || primaryReportContext.tasks[0];
    hydrateFilters(); drawTaskList();
    if (primaryTask) selectTask(primaryTask, previousStudentId);
  });
  hydrateFilters(); drawTaskList();
  if (primaryTask) selectTask(primaryTask);
  showTaskPage("tasks");
  document.body.classList.remove("primary-loading");
}
