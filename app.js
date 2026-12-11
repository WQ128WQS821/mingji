"use strict";

/* ---------- icons ---------- */

const ICONS = {
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  inbox: '<path d="M4 5.5h16v13H4z"/><path d="M4 14h4l1.5 2h5L16 14h4"/>',
  check: '<path d="M5 12.5l4.2 4.2L19 7"/>',
  sliders: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  download: '<path d="M12 3v12M7.5 10.5L12 15l4.5-4.5M5 20h14"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  "chevron-left": '<path d="M15 5l-7 7 7 7"/>',
  "chevron-right": '<path d="M9 5l7 7-7 7"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/>',
  move: '<path d="M8 6h.01M8 12h.01M8 18h.01M16 6h.01M16 12h.01M16 18h.01"/>',
  spark: '<path d="M12 3l1.5 5.5L19 10l-5.5 1.5L12 17l-1.5-5.5L5 10l5.5-1.5z"/><path d="M18.5 16.5l.7 2.3 2.3.7-2.3.7-.7 2.3-.7-2.3-2.3-.7 2.3-.7z"/>',
  "arrow-up": '<path d="M12 19V5M6.5 11L12 5.5 17.5 11"/>',
  alert: '<path d="M12 3.5L21 20H3z"/><path d="M12 9v5M12 17h.01"/>',
  lock: '<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 018 0v3"/>',
  unlock: '<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 017.4-2.1"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="16" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13M10 11v5M14 11v5"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  rotate: '<path d="M20 12a8 8 0 11-2.3-5.7M20 4v5h-5"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.34 1.88l.06.06-2.83 2.83-.06-.06a1.7 1.7 0 00-1.88-.34 1.7 1.7 0 00-1 1.55V21h-4v-.08A1.7 1.7 0 009 19.37a1.7 1.7 0 00-1.88.34l-.06.06-2.83-2.83.06-.06A1.7 1.7 0 004.63 15a1.7 1.7 0 00-1.55-1H3v-4h.08A1.7 1.7 0 004.63 9a1.7 1.7 0 00-.34-1.88l-.06-.06 2.83-2.83.06.06A1.7 1.7 0 009 4.63a1.7 1.7 0 001-1.55V3h4v.08A1.7 1.7 0 0015 4.63a1.7 1.7 0 001.88-.34l.06-.06 2.83 2.83-.06.06A1.7 1.7 0 0019.37 9a1.7 1.7 0 001.55 1H21v4h-.08A1.7 1.7 0 0019.4 15z"/>',
  "more-h": '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  coffee: '<path d="M4 9h13v5a5 5 0 01-5 5H9a5 5 0 01-5-5z"/><path d="M17 10h2a3 3 0 010 6h-2M7 3v2M11 3v2M15 3v2"/>',
  moon: '<path d="M20 15.5A8.5 8.5 0 019.5 5a7 7 0 1010.5 10.5z"/>',
  note: '<path d="M5 4h14v12l-4 4H5z"/><path d="M15 20v-4h4M8 9h8M8 13h5"/>',
  bell: '<path d="M18 8a6 6 0 10-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/>',
};

function icon(name) {
  const body = ICONS[name] || ICONS["more-h"] || "";
  return '<svg viewBox="0 0 24 24" aria-hidden="true">' + body + "</svg>";
}

function hydrateIcons(root = document) {
  root.querySelectorAll("[data-icon]").forEach((node) => {
    const name = node.getAttribute("data-icon");
    if (!node.querySelector("svg")) node.innerHTML = icon(name);
  });
}

/* ---------- state ---------- */

const ui = {
  data: null,
  selectedDate: null,
  loading: false,
  quickBusy: false,
  quickPreviewTimer: null,
  quickPreviewSeq: 0,
  dragId: null,
  timelineRange: null,
  shouldScroll: false,
  toastTimer: null,
  noteBusy: false,
  notePreviewTimer: null,
  notePreviewSeq: 0,
  noteParsed: null,
};

const els = {};

const WEEKDAYS = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
const WEEKDAYS_FULL = ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"];
const WEEKDAY_ONE = ["日", "一", "二", "三", "四", "五", "六"];
const PRIORITY_LABELS = ["P0", "P1", "P2", "P3"];
const HOUR_H = 64;
const MAX_DAYS = 60;

/* ---------- helpers ---------- */

function escapeHtml(value) {
  return String(value == null ? "" : value).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[ch]));
}

function attr(value) {
  return escapeHtml(value).replace(/\n/g, " ");
}

function pad(n) {
  return String(n).padStart(2, "0");
}

function dateKeyFromDate(d) {
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
}

function dateKeyFromIso(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return dateKeyFromDate(d);
}

function parseDateKey(key) {
  const parts = String(key || "").split("-").map(Number);
  return new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0, 0);
}

function addDays(key, amount) {
  const d = parseDateKey(key);
  d.setDate(d.getDate() + amount);
  return dateKeyFromDate(d);
}

function todayKey() {
  return (ui.data && ui.data.plan.today) || dateKeyFromDate(new Date());
}

function nowDate() {
  return new Date((ui.data && ui.data.plan.now) || Date.now());
}

function currentClock() {
  return new Date();
}

function timeOfIso(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return pad(d.getHours()) + ":" + pad(d.getMinutes());
}

function dateLabel(key) {
  const d = parseDateKey(key);
  return d.getMonth() + 1 + "月" + d.getDate() + "日";
}

function relativeTitle(key) {
  const today = todayKey();
  if (key === today) return "今天";
  if (key === addDays(today, 1)) return "明天";
  if (key === addDays(today, 2)) return "后天";
  return dateLabel(key);
}

function dueLabel(iso) {
  const key = dateKeyFromIso(iso);
  const today = todayKey();
  const time = timeOfIso(iso);
  if (key === today) return "今天 " + time;
  if (key === addDays(today, 1)) return "明天 " + time;
  return parseDateKey(key).getMonth() + 1 + "/" + parseDateKey(key).getDate() + " " + time;
}

function scheduleLabel(iso) {
  const key = dateKeyFromIso(iso);
  const time = timeOfIso(iso);
  if (key === todayKey()) return "今天 " + time;
  if (key === addDays(todayKey(), 1)) return "明天 " + time;
  return parseDateKey(key).getMonth() + 1 + "/" + parseDateKey(key).getDate() + " " + time;
}

function formatDuration(minutes) {
  const n = Math.max(0, Number(minutes) || 0);
  if (n >= 60) {
    const h = n / 60;
    const rounded = Math.round(h * 10) / 10;
    return String(rounded).replace(/\.0$/, "") + "h";
  }
  return n + "m";
}

function formatMinutesLong(minutes) {
  const n = Math.max(0, Math.round(Number(minutes) || 0));
  if (n >= 60) {
    const h = Math.floor(n / 60);
    const m = n % 60;
    return m ? h + " 小时 " + m + " 分钟" : h + " 小时";
  }
  return n + " 分钟";
}

function localIso(dateKey, timeValue) {
  const [y, m, d] = String(dateKey).split("-").map(Number);
  const [hh, mm] = String(timeValue || "18:00").split(":").map(Number);
  return new Date(y, m - 1, d, hh || 0, mm || 0, 0, 0).toISOString();
}

function splitIso(iso) {
  if (!iso) return { date: "", time: "" };
  return { date: dateKeyFromIso(iso), time: timeOfIso(iso) };
}

function isOverdue(task) {
  if (!task || !task.dueAt || task.status === "done") return false;
  return new Date(task.dueAt).getTime() < currentClock().getTime();
}

function getTask(id) {
  return (ui.data && ui.data.tasks || []).find((task) => task.id === id);
}

function getBlockForTask(taskId) {
  return (ui.data && ui.data.plan.blocks || []).find((block) => block.id === taskId && (block.kind === "auto" || block.kind === "manual"));
}

function dayInfo(key) {
  return (ui.data && ui.data.plan.days && ui.data.plan.days[key]) || {
    availableMin: 0,
    scheduledMin: 0,
    remainingMin: 0,
    blockCount: 0,
    isWorkday: false,
  };
}

function dayBlocks(key) {
  return (ui.data && ui.data.plan.blocks || [])
    .filter((block) => block.date === key)
    .sort((a, b) => new Date(a.start) - new Date(b.start));
}

function isWorkday(key) {
  return true;
}

function isInboxTask(task) {
  return !task.fixedStart && !task.pinnedStart && !task.startAt && !task.remindAt && !task.allDayDate && !task.dueAt && !task.notBefore && !task.day;
}

function minutesOfDay(iso) {
  const d = new Date(iso);
  return d.getHours() * 60 + d.getMinutes();
}

function clockToMinutes(value) {
  const [h, m] = String(value || "00:00").split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

function formatClock(value) {
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return pad(d.getHours()) + ":" + pad(d.getMinutes());
}

function addMinutesToTime(value, minutes) {
  const total = (clockToMinutes(value) + Number(minutes || 0) + 1440) % 1440;
  return pad(Math.floor(total / 60)) + ":" + pad(total % 60);
}

function travelModeLabel(mode) {
  return ({ walk: "步行", bike: "骑行", transit: "公交", subway: "地铁", car: "开车", taxi: "打车", train: "高铁", flight: "飞机", other: "其他" })[mode] || "出行";
}

function travelBufferFor(mode, travelMinutes) {
  const travel = Math.max(0, Number(travelMinutes) || 0);
  if (mode === "walk" || mode === "bike") return Math.max(5, Math.round(travel * 0.1));
  if (mode === "transit" || mode === "subway") return Math.max(10, Math.round(travel * 0.2));
  if (mode === "car" || mode === "taxi") return Math.max(15, Math.round(travel * 0.3));
  if (mode === "train") return Math.max(30, Math.round(travel * 0.2));
  if (mode === "flight") return 90;
  return Math.max(10, Math.round(travel * 0.15));
}

/* ---------- API ---------- */

async function request(path, options = {}) {
  const headers = Object.assign({ "Content-Type": "application/json" }, options.headers || {});
  const response = await fetch(path, Object.assign({}, options, { headers }));
  let data = null;
  try {
    data = await response.json();
  } catch (error) {
    data = { error: "服务器返回了无法解析的内容。" };
  }
  if (!response.ok) {
    throw new Error((data && data.error) || "请求失败（" + response.status + "）");
  }
  return data;
}

function applyState(data) {
  ui.data = data;
  ui.selectedDate = data.plan.selectedDate || data.meta.defaultDate;
  const url = new URL(window.location.href);
  url.searchParams.set("date", ui.selectedDate);
  window.history.replaceState(null, "", url.pathname + url.search);
  render();
}

async function loadState(date, options = {}) {
  if (ui.loading) return;
  ui.loading = true;
  const loading = document.getElementById("timelineLoading");
  if (loading && options.showLoading !== false) loading.classList.add("show");
  try {
    const data = await request("/api/state?date=" + encodeURIComponent(date || ""));
    ui.shouldScroll = !ui.data || ui.selectedDate !== data.plan.selectedDate;
    applyState(data);
    document.getElementById("fatal").hidden = true;
  } catch (error) {
    if (!ui.data) {
      document.getElementById("fatalText").textContent = error.message;
      document.getElementById("fatal").hidden = false;
    } else {
      showToast(error.message, "error");
    }
  } finally {
    ui.loading = false;
    if (loading) loading.classList.remove("show");
  }
}

/* ---------- render ---------- */

function render() {
  if (!ui.data) return;
  renderSidebar();
  renderTopbar();
  renderWeek();
  renderNotice();
  renderAllDayStrip();
  renderTimeline();
  renderMobileNote();
  const noteSheet = document.getElementById("noteSheet");
  if (noteSheet && !noteSheet.hidden) renderNoteSheet();
  renderQueue();
  renderRisk();
  checkDueReminders();
  hydrateIcons();
}

function renderSidebar() {
  const data = ui.data;
  const active = data.tasks.filter((task) => task.status !== "done" && !task.fixedStart);
  const done = data.tasks.filter((task) => task.status === "done");
  const info = dayInfo(ui.selectedDate);
  const pct = info.availableMin > 0 ? Math.min(100, Math.round((info.scheduledMin / info.availableMin) * 100)) : 0;

  document.getElementById("navQueueCount").textContent = active.length;
  document.getElementById("navDoneCount").textContent = done.length;
  const inboxCount = data.tasks.filter((task) => task.status !== "done" && isInboxTask(task)).length;
  const inboxNav = document.getElementById("inboxNavCount");
  if (inboxNav) inboxNav.textContent = inboxCount;
  document.getElementById("rhythmLabel").textContent = ui.selectedDate === todayKey() ? "今日节奏" : "当日节奏";
  document.getElementById("rhythmStatus").textContent = info.availableMin === 0 ? "休息" : pct >= 90 ? "满载" : "自动";
  document.getElementById("rhythmPercent").textContent = info.availableMin === 0 ? "—" : pct + "%";
  document.getElementById("rhythmRing").style.setProperty("--pct", pct);
  document.getElementById("rhythmLoad").textContent = formatDuration(info.scheduledMin) + " / " + formatDuration(info.availableMin);
  document.getElementById("rhythmRemain").textContent = "剩余 " + formatDuration(info.remainingMin);
  document.getElementById("rhythmBar").style.width = pct + "%";

  document.querySelectorAll(".nav-item").forEach((item) => {
    const nav = item.getAttribute("data-nav");
    item.classList.toggle("active", nav === "today" && ui.selectedDate === todayKey());
  });

  document.querySelectorAll("[data-mobile='today']").forEach((item) => {
    item.classList.toggle("active", ui.selectedDate === todayKey());
  });
}

function renderTopbar() {
  const d = parseDateKey(ui.selectedDate);
  document.getElementById("eyebrow").textContent =
    WEEKDAYS_FULL[d.getDay()] + " · " + d.getFullYear() + "." + pad(d.getMonth() + 1) + "." + pad(d.getDate());
  document.getElementById("dateTitle").textContent = relativeTitle(ui.selectedDate);
  document.getElementById("titleChip").textContent = "全天可排";

  const prev = document.getElementById("prevDay");
  const next = document.getElementById("nextDay");
  prev.disabled = ui.selectedDate <= todayKey();
  next.disabled = ui.selectedDate >= addDays(todayKey(), MAX_DAYS);
  document.getElementById("todayBtn").disabled = ui.selectedDate === todayKey();
}

function renderWeek() {
  const today = todayKey();
  const start = ui.selectedDate > addDays(today, 3) ? addDays(ui.selectedDate, -3) : today;
  let html = "";
  for (let i = 0; i < 7; i += 1) {
    const key = addDays(start, i);
    const d = parseDateKey(key);
    const info = dayInfo(key);
    let loadClass = "";
    if (info.availableMin > 0) {
      const pct = info.scheduledMin / info.availableMin;
      loadClass = pct >= 0.85 ? "high" : pct >= 0.5 ? "mid" : "free";
    }
    const selected = key === ui.selectedDate ? "selected" : "";
    const isToday = key === today ? "today" : "";
    const loadTitle = formatDuration(info.scheduledMin) + " 已排";
    html += '<button class="day-pill ' + selected + " " + isToday + " " + loadClass + '" data-date="' + key + '" title="' + attr(loadTitle) + '">' +
      '<span class="weekday">' + (key === today ? "今天" : WEEKDAYS[d.getDay()]) + "</span>" +
      "<strong>" + d.getDate() + "</strong>" +
      '<i class="day-load ' + (loadClass === "off" ? "" : loadClass) + '"></i>' +
      "</button>";
  }
  document.getElementById("weekStrip").innerHTML = html;
}

function renderMobileNote() {
  const card = document.getElementById("mobileNote");
  if (!card) return;
  const blocks = dayBlocks(ui.selectedDate);
  const tasks = blocks.filter((block) => block.kind !== "travel");
  const travels = blocks.filter((block) => block.kind === "travel");
  const now = currentClock();
  const travel = travels.find((block) => new Date(block.end) > now && new Date(block.start) <= new Date(now.getTime() + 12 * 3600 * 1000));
  const task = tasks.find((block) => new Date(block.end) > now && new Date(block.start) <= new Date(now.getTime() + 12 * 3600 * 1000));
  const next = travel && (!task || new Date(travel.start) < new Date(task.start)) ? travel : task;
  document.getElementById("mobileNoteDate").textContent = relativeTitle(ui.selectedDate);
  if (next) {
    const isTravel = next.kind === "travel";
    document.getElementById("mobileNoteTime").textContent = timeOfIso(next.start);
    document.getElementById("mobileNoteTitle").textContent = isTravel ? "出发 · " + (next.location || "路上") : next.title;
    document.getElementById("mobileNoteMeta").textContent = isTravel
      ? travelModeLabel(next.travelMode) + " " + (next.travelMinutes || 0) + " 分钟"
      : (next.departBy ? timeOfIso(next.departBy) + " 出发 · " : "") + formatDuration(next.estimateMin) + (next.kind === "fixed" ? " · 固定" : next.kind === "exact" ? " · 按时间" : "");
  } else {
    document.getElementById("mobileNoteTime").textContent = "—";
    document.getElementById("mobileNoteTitle").textContent = "这一天还没有安排";
    document.getElementById("mobileNoteMeta").textContent = "点下面的 + 记一件小事";
  }
  const inboxCount = (ui.data.tasks || []).filter((item) => item.status !== "done" && isInboxTask(item)).length;
  const inboxButton = document.getElementById("mobileNoteInbox");
  if (inboxButton) inboxButton.textContent = "收件箱 " + inboxCount;
}

function openNoteSheet() {
  const sheet = document.getElementById("noteSheet");
  if (!sheet || !ui.data) return;
  sheet.hidden = false;
  document.body.classList.add("note-sheet-open");
  renderNoteSheet();
}

function closeNoteSheet() {
  const sheet = document.getElementById("noteSheet");
  if (!sheet) return;
  sheet.hidden = true;
  document.body.classList.remove("note-sheet-open");
}

function renderNoteSheet() {
  const list = document.getElementById("noteSheetList");
  const empty = document.getElementById("noteSheetEmpty");
  if (!list) return;
  const date = document.getElementById("noteSheetDate");
  if (date) date.textContent = relativeTitle(ui.selectedDate) + " · " + dateLabel(ui.selectedDate);
  const blocks = dayBlocks(ui.selectedDate);
  const allDayItems = (ui.data.plan.allDays || []).filter((item) => item.status !== "done" && item.allDayDate === ui.selectedDate).map((item) => Object.assign({}, item, { start: item.allDayDate + "T00:00:00", end: item.allDayDate + "T00:00:00", kind: "allday", estimateMin: 0 }));
  const reminderItems = (ui.data.plan.reminders || []).filter((item) => item.status !== "done" && !item.allDayDate && dateKeyFromIso(item.remindAt) === ui.selectedDate).map((item) => Object.assign({}, item, { start: item.remindAt, end: item.remindAt, kind: "reminder", estimateMin: 0 }));
  const items = blocks.concat(allDayItems, reminderItems).sort((a, b) => new Date(a.start) - new Date(b.start));
  const rows = items.map((block) => {
    const isTravel = block.kind === "travel";
    const isReminder = block.kind === "reminder";
    const isAllDay = block.kind === "allday";
    const label = isAllDay ? "全天" : isReminder ? "提醒" : isTravel ? "出行" : block.kind === "fixed" ? "固定" : block.kind === "exact" ? "按时间" : block.kind === "manual" ? "锁定" : "自动";
    const meta = isAllDay
      ? "全天" + (block.remindAt ? " · " + timeOfIso(block.remindAt) + " 提醒" : "")
      : isReminder
      ? "到点提醒" + (block.location ? " · " + block.location : "")
      : isTravel
      ? travelModeLabel(block.travelMode) + " " + (block.travelMinutes || 0) + " 分钟" + (block.departBy ? " · " + timeOfIso(block.departBy) + " 出发" : "")
      : formatDuration(block.estimateMin) + (block.project ? " · " + block.project : "") + (block.departBy ? " · " + timeOfIso(block.departBy) + " 出发" : "");
    return '<div class="note-sheet-item' + (block.status === "done" ? " done" : "") + (isReminder ? " reminder" : "") + (isAllDay ? " allday" : "") + '" data-id="' + attr(block.id) + '">' +
      '<span class="note-sheet-time">' + (isAllDay ? "全天" : timeOfIso(block.start)) + "</span>" +
      '<span class="note-sheet-body"><span class="note-sheet-title">' + escapeHtml(block.title) + '</span><span class="note-sheet-meta">' + escapeHtml(meta) + "</span></span>" +
      '<span class="note-sheet-kind ' + block.kind + '">' + label + "</span>" +
      (isTravel ? "" : '<button class="note-sheet-check" type="button" data-check="' + attr(block.id) + '" aria-label="' + (block.status === "done" ? "恢复" : "完成") + '">' + (block.status === "done" ? "✓" : "") + "</button>") +
      "</div>";
  }).join("");
  list.innerHTML = rows;
  if (empty) empty.hidden = items.length !== 0;
}

async function notePreview() {
  const input = document.getElementById("noteQuickInput");
  const box = document.getElementById("noteQuickPreview");
  if (!input || !box) return;
  const text = input.value.trim();
  if (!text) {
    box.hidden = true;
    box.innerHTML = "";
    ui.noteParsed = null;
    return;
  }
  const seq = ++ui.notePreviewSeq;
  try {
    const result = await request("/api/parse", { method: "POST", body: JSON.stringify({ text }) });
    if (seq !== ui.notePreviewSeq) return;
    const parsed = result.parsed;
    ui.noteParsed = parsed || null;
    if (!parsed) { box.hidden = true; return; }
    const parts = [];
    if (Number(result.count) > 1) parts.push('<span class="chip">拆成 ' + Number(result.count) + " 天</span>");
    if (parsed.fixedStart) parts.push('<span class="chip">固定 ' + escapeHtml(scheduleLabel(parsed.fixedStart)) + "</span>");
    else if (parsed.startAt) parts.push('<span class="chip">按时间 ' + escapeHtml(scheduleLabel(parsed.startAt)) + "</span>");
    else if (parsed.notBefore) parts.push('<span class="chip">最早 ' + escapeHtml(scheduleLabel(parsed.notBefore)) + "</span>");
    else if (parsed.dueAt) parts.push('<span class="chip">截止 ' + escapeHtml(scheduleLabel(parsed.dueAt)) + "</span>");
    else parts.push('<span class="chip">安排到现在</span>');
    parts.push('<span class="chip">' + escapeHtml(parsed.title || "") + "</span>");
    box.innerHTML = parts.join("");
    box.hidden = false;
  } catch (error) {
    if (seq === ui.notePreviewSeq) box.hidden = true;
  }
}

async function noteQuickAdd() {
  if (ui.noteBusy) return;
  const input = document.getElementById("noteQuickInput");
  const text = input ? input.value.trim() : "";
  if (!text) return;
  ui.noteBusy = true;
  const button = document.getElementById("noteQuickBtn");
  if (button) button.disabled = true;
  try {
    const data = await request("/api/quick-add?date=" + encodeURIComponent(ui.selectedDate), {
      method: "POST",
      body: JSON.stringify({ text }),
    });
    if (input) input.value = "";
    const preview = document.getElementById("noteQuickPreview");
    if (preview) preview.hidden = true;
    ui.noteParsed = null;
    applyState(data);
    renderNoteSheet();
    showToast("已加入 · 便签已更新", "success");
  } catch (error) {
    showToast(error.message, "error");
  } finally {
    ui.noteBusy = false;
    if (button) button.disabled = false;
    if (input) input.focus();
  }
}

function renderNotice() {
  const notice = document.getElementById("notice");
  const title = document.getElementById("noticeTitle");
  const text = document.getElementById("noticeText");
  const action = document.getElementById("noticeAction");
  const info = dayInfo(ui.selectedDate);
  const risks = ui.data.plan.risks || [];
  const conflicts = ui.data.plan.conflicts || [];
  const pct = info.availableMin > 0 ? info.scheduledMin / info.availableMin : 0;


  if (conflicts.length > 0) {
    title.textContent = "检测到 " + conflicts.length + " 个时间冲突";
    text.textContent = conflicts[0].message;
    action.textContent = "查看";
    action.dataset.mode = "risk";
    action.dataset.task = conflicts[0].taskId || "";
    notice.hidden = false;
    return;
  }

  if (risks.length > 0) {
    title.textContent = "有 " + risks.length + " 个安排需要留意";
    text.textContent = risks[0].message;
    action.textContent = "查看";
    action.dataset.mode = "risk";
    action.dataset.task = risks[0].taskId || "";
    notice.hidden = false;
    return;
  }

  if (pct >= 0.9) {
    title.textContent = "今天排得比较满";
    text.textContent = "已排 " + formatDuration(info.scheduledMin) + "，可用 " + formatDuration(info.availableMin) + "，建议留一点缓冲。";
    action.textContent = "调整";
    action.dataset.mode = "settings";
    notice.hidden = false;
    return;
  }

  notice.hidden = true;
}

function renderAllDayStrip() {
  const strip = document.getElementById("allDayStrip");
  if (!strip) return;
  const items = (ui.data.plan.allDays || []).filter((item) => item.allDayDate === ui.selectedDate && item.status !== "done");
  strip.innerHTML = items.map((item) =>
    '<button type="button" class="all-day-item" data-allday="' + attr(item.id) + '">' +
      '<span class="all-day-badge">全天</span>' +
      '<strong>' + escapeHtml(item.title) + "</strong>" +
      (item.remindAt ? '<span class="all-day-bell">' + icon("bell") + timeOfIso(item.remindAt) + "</span>" : "") +
    "</button>"
  ).join("");
  strip.hidden = items.length === 0;
}

function renderTimeline() {
  const blocks = dayBlocks(ui.selectedDate);
  const reminders = (ui.data.plan.reminders || [])
    .filter((item) => dateKeyFromIso(item.remindAt) === ui.selectedDate && item.status !== "done")
    .sort((a, b) => a.remindAt.localeCompare(b.remindAt));
  const allDays = (ui.data.plan.allDays || []).filter((item) => item.allDayDate === ui.selectedDate && item.status !== "done");
  const settings = ui.data.settings;
  const info = dayInfo(ui.selectedDate);
  // 时间轴固定展示完整 24 小时，避免早/晚的任务被截断。
  let startHour = 0;
  let endHour = 24;

  const totalHours = endHour - startHour;
  const height = totalHours * HOUR_H;
  const timeline = document.getElementById("timeline");
  timeline.style.height = height + 20 + "px";
  const axis = document.getElementById("timeAxis");
  axis.style.height = height + "px";
  const grid = document.getElementById("timelineGrid");
  grid.style.height = height + "px";
  ui.timelineRange = { startHour, endHour, dateKey: ui.selectedDate };

  let axisHtml = "";
  let gridHtml = "";
  for (let h = startHour; h <= endHour; h += 1) {
    const top = (h - startHour) * HOUR_H;
    const labelClass = h === startHour ? "first" : h === endHour ? "last" : "";
    axisHtml += '<span class="time-label ' + labelClass + '" style="top:' + top + 'px">' + pad(h) + ":00</span>";
    if (h < endHour) {
      gridHtml += '<i class="grid-line" style="top:' + top + 'px"></i>';
      gridHtml += '<i class="grid-line half" style="top:' + (top + HOUR_H / 2) + 'px"></i>';
    }
  }
  axis.innerHTML = axisHtml;
  document.getElementById("gridLines").innerHTML = gridHtml;

  const reminderLayer = document.getElementById("reminderLayer");
  reminderLayer.innerHTML = reminders.map((item) => {
    const when = new Date(item.remindAt);
    const top = (when.getHours() + when.getMinutes() / 60 - startHour) * HOUR_H;
    return '<button type="button" class="reminder-pin" style="top:' + top + 'px" data-reminder="' + attr(item.id) + '">' +
      '<span class="reminder-pin-icon">' + icon("bell") + "</span><span class=\"reminder-pin-text\">" + timeOfIso(item.remindAt) + " · " + escapeHtml(item.title) + "</span></button>";
  }).join("");

  const blockLayer = document.getElementById("blocks");
  blockLayer.innerHTML = blocks.map((block) => {
    const start = new Date(block.start);
    const end = new Date(block.end);
    const top = (start.getHours() + start.getMinutes() / 60 - startHour) * HOUR_H;
    const duration = Math.max(5, (end - start) / 60000);
    const blockHeight = Math.max(25, (duration / 60) * HOUR_H);
    const short = blockHeight < 48 ? " short" : "";
    const tiny = blockHeight < 33 ? " tiny" : "";
    const done = block.status === "done" ? " is-done" : "";
    const risk = block.risk ? " risk" : "";
    const kind = block.kind === "fixed" ? " fixed" : block.kind === "manual" ? " manual" : block.kind === "exact" ? " exact" : block.kind === "travel" ? " travel" : "";
    const draggable = block.kind !== "fixed" && block.kind !== "travel";
    const timeText = timeOfIso(block.start) + " – " + timeOfIso(block.end);
    const reason = [block.reason, block.riskMessage].filter(Boolean).join(" · ");
    const lock = block.kind === "manual" ? '<span class="lock-chip">' + icon("lock") + "已锁定</span>" : block.kind === "exact" ? '<span class="lock-chip">按时间</span>' : "";
    const travelTag = block.kind === "travel" ? '<span class="lock-chip">' + icon("move") + "出行</span>" : "";
    const meta = block.kind === "fixed"
      ? '<span class="project-tag">固定日程</span>'
      : block.kind === "travel"
        ? '<span class="project-tag">' + escapeHtml(block.location || "出行") + "</span><span>" + travelModeLabel(block.travelMode) + " " + (block.travelMinutes || 0) + " 分钟</span>"
        : '<span class="project-tag">' + escapeHtml(block.project || "任务") + "</span><span>" + formatDuration(block.estimateMin) + "</span>" + (block.departBy ? '<span class="depart-chip">' + timeOfIso(block.departBy) + " 出发</span>" : "");
    return '<article class="block p' + block.priority + kind + risk + done + short + tiny + '" style="top:' + top + "px;height:" + blockHeight + 'px" data-id="' + attr(block.id) + '" draggable="' + draggable + '" title="' + attr(reason) + '">' +
      '<div class="block-time">' + timeText + lock + travelTag + "</div>" +
      '<div class="block-title">' + escapeHtml(block.title) + "</div>" +
      '<div class="block-meta">' + meta + (block.risk ? "<span>有风险</span>" : "") + "</div>" +
      (block.kind !== "travel" ? '<button class="block-check" type="button" aria-label="' + (block.status === "done" ? "恢复任务" : "标记完成") + '">' + icon("check") + "</button>" : "") +
      (block.kind === "manual" ? '<button class="block-unpin" type="button" aria-label="解除锁定">' + icon("unlock") + "</button>" : "") +
      "</article>";
  }).join("");

  const empty = document.getElementById("timelineEmpty");
  if (blocks.length === 0 && reminders.length === 0 && allDays.length === 0) {
    const title = "这一天还没有安排";
    const text = "点“新建任务”，或双击时间轴添加。";
    const mark = "＋";
    empty.innerHTML = '<div class="empty-mark">' + mark + "</div><strong>" + title + "</strong><span>" + text + "</span>";
    empty.hidden = false;
  } else {
    empty.hidden = true;
  }

  document.getElementById("timelineFootNote").textContent = blocks.length || reminders.length || allDays.length
    ? blocks.length + " 个安排 · " + reminders.length + " 个提醒 · " + allDays.length + " 个全天 · " + formatDuration(info.scheduledMin) + " 已排"
    : "暂无安排";

  document.getElementById("timelineLoading").classList.remove("show");
  updateNowLine();

  if (ui.shouldScroll) {
    const now = currentClock();
    const targetHour = ui.selectedDate === todayKey() ? now.getHours() + now.getMinutes() / 60 : 8;
    const top = (targetHour - startHour) * HOUR_H;
    if (top > 0 && top < height) {
      const frame = document.getElementById("timelineFrame");
      frame.scrollTop = Math.max(0, top - 120);
    }
    ui.shouldScroll = false;
  }
}

function updateNowLine() {
  const line = document.getElementById("nowLine");
  if (!line || !ui.timelineRange) return;
  const range = ui.timelineRange;
  if (range.dateKey !== todayKey()) {
    line.hidden = true;
    return;
  }
  const now = currentClock();
  const minutes = now.getHours() * 60 + now.getMinutes();
  const top = ((minutes - range.startHour * 60) / 60) * HOUR_H;
  if (top < 0 || top > (range.endHour - range.startHour) * HOUR_H) {
    line.hidden = true;
    return;
  }
  line.style.top = top + "px";
  line.hidden = false;
}

function renderQueue() {
  const data = ui.data;
  const active = data.tasks
    .filter((task) => task.status !== "done" && !task.fixedStart)
    .sort((a, b) => {
      if (!a.dueAt && !b.dueAt) return 0;
      if (!a.dueAt) return 1;
      if (!b.dueAt) return -1;
      const byDue = new Date(a.dueAt) - new Date(b.dueAt);
      if (byDue !== 0) return byDue;
      return (a.priority || 2) - (b.priority || 2);
    });

  const inbox = active.filter(isInboxTask);
  const allDays = active.filter((task) => task.allDayDate).sort((a, b) => a.allDayDate.localeCompare(b.allDayDate));
  const reminders = active.filter((task) => task.remindAt && !task.allDayDate).sort((a, b) => a.remindAt.localeCompare(b.remindAt));
  const timed = active.filter((task) => !isInboxTask(task) && !task.remindAt && !task.allDayDate);
  document.getElementById("queueCount").textContent = active.length;
  document.getElementById("queueEmpty").hidden = active.length !== 0;

  document.getElementById("inboxWrap").innerHTML = inbox.length
    ? '<div class="queue-section-label">未安排 · 收件箱 · ' + inbox.length + "</div>" + inbox.map(taskCardHtml).join("")
    : "";
  document.getElementById("queueWrap").innerHTML =
    (allDays.length ? '<div class="queue-section-label">全天 · 纪念日 · ' + allDays.length + "</div>" + allDays.map(taskCardHtml).join("") : "") +
    (reminders.length ? '<div class="queue-section-label">提醒 · ' + reminders.length + "</div>" + reminders.map(taskCardHtml).join("") : "") +
    (timed.length ? '<div class="queue-section-label">已安排 · 有时间窗 · ' + timed.length + "</div>" + timed.map(taskCardHtml).join("") : "");
}

function priorityChip(priority) {
  const value = Math.max(0, Math.min(3, Number(priority) || 0));
  const labels = ["P0 紧急", "P1 高", "P2 普通", "P3 低"];
  return '<span class="priority-chip p' + value + '" title="优先级 ' + labels[value] + '">' + labels[value] + "</span>";
}

function taskCardHtml(task) {
  const block = getBlockForTask(task.id);
  const overdue = isOverdue(task);
  const scheduled = block
    ? '<span class="meta-chip scheduled">' + (block.kind === "manual" ? "锁定 " : "已排 ") + (task.dueAt && dateKeyFromIso(block.start) === dateKeyFromIso(task.dueAt) ? timeOfIso(block.start) : scheduleLabel(block.start)) + "</span>"
    : "";
  const due = task.allDayDate
    ? '<span class="meta-chip all-day-text">全天 ' + escapeHtml(task.allDayDate) + (task.remindAt ? " · " + icon("bell") + timeOfIso(task.remindAt) : "") + "</span>"
    : task.remindAt
    ? '<span class="meta-chip reminder-text">' + icon("bell") + "提醒 " + scheduleLabel(task.remindAt) + "</span>"
    : task.dueAt
    ? '<span class="meta-chip ' + (overdue ? "overdue-text" : "") + '">' + icon("clock") + dueLabel(task.dueAt) + "</span>"
    : task.startAt
      ? '<span class="meta-chip">' + icon("clock") + "按时间 " + scheduleLabel(task.startAt) + "</span>"
      : task.notBefore
        ? '<span class="meta-chip">' + icon("clock") + "最早 " + scheduleLabel(task.notBefore) + "</span>"
        : '<span class="meta-chip">收件箱</span>';
  const location = task.location ? '<span class="meta-chip">' + icon("move") + escapeHtml(task.location) + "</span>" : "";
  const departure = block && block.departBy ? '<span class="meta-chip depart-text">' + timeOfIso(block.departBy) + " 出发</span>" : "";
  return '<article class="task-card' + (overdue ? " overdue" : "") + (task.remindAt ? " reminder" : "") + (task.allDayDate ? " all-day" : "") + '" data-id="' + attr(task.id) + '" draggable="true">' +
    '<button class="task-check" type="button" aria-label="标记完成" title="标记完成">' + icon("check") + "</button>" +
    '<div class="task-main"><div class="task-title">' + escapeHtml(task.title) + "</div>" +
    '<div class="task-meta">' + due +
    (task.remindAt || task.allDayDate ? "" : '<span class="meta-chip">' + formatDuration(task.estimateMin) + "</span>") +
    (task.project ? '<span class="project">' + escapeHtml(task.project) + "</span>" : "") +
    location + scheduled + departure +
    "</div></div>" +
    priorityChip(task.priority) +
    "</article>";
}

function renderRisk() {
  const risks = (ui.data.plan.risks || []).slice(0, 3);
  const more = Math.max(0, (ui.data.plan.risks || []).length - risks.length);
  const stack = document.getElementById("riskStack");
  if (!risks.length) {
    stack.innerHTML = "";
    return;
  }
  stack.innerHTML = risks.map((risk) =>
    '<button class="risk-item" type="button" data-task="' + attr(risk.taskId || "") + '">' +
    '<span class="risk-icon">' + icon("alert") + "</span>" +
    '<span class="risk-copy"><strong>' + escapeHtml(risk.title || "任务") + "</strong><span>" + escapeHtml(risk.message) + "</span></span>" +
    "</button>"
  ).join("") + (more ? '<div class="queue-section-label">还有 ' + more + " 条风险</div>" : "");
}

/* ---------- interactions ---------- */

function bindEvents() {
  document.getElementById("newTaskBtn").addEventListener("click", () => openTaskModal());
  document.getElementById("addAtTimeBtn").addEventListener("click", () => openTaskModal(null, nextSlotPrefill()));
  document.getElementById("prevDay").addEventListener("click", () => goToDate(addDays(ui.selectedDate, -1)));
  document.getElementById("nextDay").addEventListener("click", () => goToDate(addDays(ui.selectedDate, 1)));
  document.getElementById("todayBtn").addEventListener("click", () => goToDate(todayKey()));
  document.getElementById("exportBtn").addEventListener("click", () => {
    if (window.MINGJI_LOCAL && window.MINGJI_LOCAL.exportData) {
      window.MINGJI_LOCAL.exportData();
      return;
    }
    window.location.href = "/api/export";
  });
  document.getElementById("retryBtn").addEventListener("click", () => loadState(ui.selectedDate || undefined));

  document.getElementById("weekStrip").addEventListener("click", (event) => {
    const button = event.target.closest("[data-date]");
    if (button) goToDate(button.getAttribute("data-date"));
  });

  document.querySelectorAll("[data-mobile]").forEach((item) => {
    item.addEventListener("click", () => {
      const nav = item.getAttribute("data-mobile");
      if (nav === "today") goToDate(todayKey());
      if (nav === "queue") {
        document.getElementById("queuePanel").scrollIntoView({ behavior: "smooth", block: "start" });
      }
      if (nav === "inbox") openInboxModal();
      if (nav === "completed") openCompletedModal();
      if (nav === "settings") openSettingsModal();
      if (nav === "new") openTaskModal();
    });
  });

  document.querySelectorAll(".nav-item").forEach((item) => {
    item.addEventListener("click", () => {
      const nav = item.getAttribute("data-nav");
      if (nav === "today") goToDate(todayKey());
      if (nav === "sticky" && window.pywebview && window.pywebview.api) {
        window.pywebview.api.show_sticky();
      }
      if (nav === "queue") {
        document.getElementById("queuePanel").scrollIntoView({ behavior: "smooth", block: "nearest" });
        document.getElementById("quickInput").focus();
      }
      if (nav === "inbox") openInboxModal();
      if (nav === "completed") openCompletedModal();
      if (nav === "settings") openSettingsModal();
    });
  });

  document.getElementById("noticeAction").addEventListener("click", () => {
    const action = document.getElementById("noticeAction");
    const mode = action.dataset.mode;
    if (mode === "risk" && action.dataset.task) {
      const task = getTask(action.dataset.task);
      if (task) openTaskModal(task);
    } else if (mode === "settings") {
      openSettingsModal();
    } else if (mode === "tomorrow") {
      goToDate(addDays(todayKey(), 1));
    }
  });

  const mobileNoteInbox = document.getElementById("mobileNoteInbox");
  if (mobileNoteInbox) mobileNoteInbox.addEventListener("click", openInboxModal);
  const mobileNoteJump = document.getElementById("mobileNoteJump");
  if (mobileNoteJump) mobileNoteJump.addEventListener("click", () => document.querySelector(".timeline-panel").scrollIntoView({ behavior: "smooth", block: "start" }));
  const mobileNoteExpand = document.getElementById("mobileNoteExpand");
  if (mobileNoteExpand) mobileNoteExpand.addEventListener("click", openNoteSheet);
  const noteSheet = document.getElementById("noteSheet");
  if (noteSheet) {
    noteSheet.addEventListener("click", (event) => { if (event.target === noteSheet) closeNoteSheet(); });
    const noteClose = document.getElementById("noteSheetClose");
    if (noteClose) noteClose.addEventListener("click", closeNoteSheet);
    const noteList = document.getElementById("noteSheetList");
    if (noteList) {
      noteList.addEventListener("click", (event) => {
        const check = event.target.closest("[data-check]");
        if (check) {
          event.stopPropagation();
          const task = getTask(check.getAttribute("data-check"));
          if (task) toggleComplete(task);
          return;
        }
        const row = event.target.closest("[data-id]");
        if (row && row.classList.contains("note-sheet-item")) {
          const task = getTask(row.getAttribute("data-id"));
          if (task) {
            closeNoteSheet();
            openTaskModal(task);
          }
        }
      });
    }
    const noteInput = document.getElementById("noteQuickInput");
    if (noteInput) {
      noteInput.addEventListener("input", () => {
        window.clearTimeout(ui.notePreviewTimer);
        ui.notePreviewTimer = window.setTimeout(notePreview, 240);
      });
      noteInput.addEventListener("keydown", (event) => { if (event.key === "Enter") noteQuickAdd(); });
    }
    const noteButton = document.getElementById("noteQuickBtn");
    if (noteButton) noteButton.addEventListener("click", noteQuickAdd);
  }


  document.getElementById("quickBtn").addEventListener("click", quickAdd);
  document.getElementById("quickInput").addEventListener("keydown", (event) => {
    if (event.key === "Enter") quickAdd();
  });
  document.getElementById("quickInput").addEventListener("input", scheduleQuickPreview);

  const allDayStrip = document.getElementById("allDayStrip");
  if (allDayStrip) allDayStrip.addEventListener("click", (event) => {
    const item = event.target.closest("[data-allday]");
    if (!item) return;
    const task = getTask(item.getAttribute("data-allday"));
    if (task) openTaskModal(task);
  });

  const reminderLayer = document.getElementById("reminderLayer");
  if (reminderLayer) reminderLayer.addEventListener("click", (event) => {
    const pin = event.target.closest("[data-reminder]");
    if (!pin) return;
    const task = getTask(pin.getAttribute("data-reminder"));
    if (task) openTaskModal(task);
  });

  const blockLayer = document.getElementById("blocks");
  blockLayer.addEventListener("click", (event) => {
    const block = event.target.closest(".block");
    if (!block) return;
    const task = getTask(block.getAttribute("data-id"));
    if (!task) return;
    if (event.target.closest(".block-check")) {
      event.stopPropagation();
      toggleComplete(task);
      return;
    }
    if (event.target.closest(".block-unpin")) {
      event.stopPropagation();
      unpinTask(task);
      return;
    }
    openTaskModal(task);
  });
  blockLayer.addEventListener("dragstart", (event) => {
    const block = event.target.closest(".block");
    if (!block || block.getAttribute("draggable") === "false") return;
    ui.dragId = block.getAttribute("data-id");
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", "task:" + ui.dragId);
    block.classList.add("dragging");
  });
  blockLayer.addEventListener("dragend", clearDrag);

  ["queueWrap", "inboxWrap"].forEach((id) => {
    const wrap = document.getElementById(id);
    wrap.addEventListener("click", (event) => {
      const card = event.target.closest(".task-card");
      if (!card) return;
      const task = getTask(card.getAttribute("data-id"));
      if (!task) return;
      if (event.target.closest(".task-check")) {
        event.stopPropagation();
        toggleComplete(task);
        return;
      }
      openTaskModal(task);
    });
    wrap.addEventListener("dragstart", (event) => {
      const card = event.target.closest(".task-card");
      if (!card) return;
      ui.dragId = card.getAttribute("data-id");
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", "task:" + ui.dragId);
      card.classList.add("dragging");
    });
    wrap.addEventListener("dragend", clearDrag);
  });

  document.getElementById("riskStack").addEventListener("click", (event) => {
    const item = event.target.closest("[data-task]");
    if (!item) return;
    const task = getTask(item.getAttribute("data-task"));
    if (task) openTaskModal(task);
  });

  const grid = document.getElementById("timelineGrid");
  grid.addEventListener("dragover", (event) => {
    if (!ui.dragId) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    grid.classList.add("drop-active");
    showDropPreview(computeDrop(event));
  });
  grid.addEventListener("dragleave", (event) => {
    if (!grid.contains(event.relatedTarget)) {
      grid.classList.remove("drop-active");
      document.getElementById("dropPreview").hidden = true;
    }
  });
  grid.addEventListener("drop", (event) => {
    event.preventDefault();
    grid.classList.remove("drop-active");
    document.getElementById("dropPreview").hidden = true;
    if (!ui.dragId) return;
    const drop = computeDrop(event);
    pinTask(ui.dragId, drop);
  });
  grid.addEventListener("dblclick", (event) => {
    if (event.target.closest(".block")) return;
    const drop = computeDrop(event);
    openTaskModal(null, { date: drop.dateKey, time: drop.time, estimate: 60 });
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeModal();
    const tag = (event.target.tagName || "").toLowerCase();
    if (tag === "input" || tag === "textarea" || tag === "select") return;
    if (event.key.toLowerCase() === "n" && !event.metaKey && !event.ctrlKey) {
      event.preventDefault();
      openTaskModal();
    }
    if (event.key.toLowerCase() === "t" && !event.metaKey && !event.ctrlKey) {
      event.preventDefault();
      goToDate(todayKey());
    }
  });

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && ui.data && dateKeyFromDate(new Date()) !== ui.data.plan.today) {
      loadState(ui.selectedDate);
    }
  });

  setInterval(updateNowLine, 30000);
  setInterval(() => {
    if (!ui.data || ui.loading) return;
    if (dateKeyFromDate(new Date()) !== ui.data.plan.today) {
      loadState(ui.selectedDate);
    }
  }, 60000);
}

function clearDrag() {
  ui.dragId = null;
  document.getElementById("timelineGrid").classList.remove("drop-active");
  document.getElementById("dropPreview").hidden = true;
  document.querySelectorAll(".dragging").forEach((node) => node.classList.remove("dragging"));
}

function computeDrop(event) {
  const range = ui.timelineRange;
  const grid = document.getElementById("timelineGrid");
  const rect = grid.getBoundingClientRect();
  const raw = (event.clientY - rect.top) / HOUR_H * 60;
  const total = (range.endHour - range.startHour) * 60;
  const rounded = Math.max(0, Math.min(total, Math.round(raw / 15) * 15));
  const minutes = range.startHour * 60 + rounded;
  const hh = Math.floor(Math.min(1439, minutes) / 60);
  const mm = Math.min(1439, minutes) % 60;
  return {
    dateKey: range.dateKey,
    minutes,
    time: pad(hh) + ":" + pad(mm),
    label: pad(hh) + ":" + pad(mm),
  };
}

function showDropPreview(drop) {
  const preview = document.getElementById("dropPreview");
  if (!ui.timelineRange) return;
  const top = ((drop.minutes - ui.timelineRange.startHour * 60) / 60) * HOUR_H;
  preview.style.top = top + "px";
  preview.querySelector("span").textContent = drop.label;
  preview.hidden = false;
}

async function pinTask(taskId, drop) {
  if (!drop || !taskId) return;
  const task = getTask(taskId);
  if (!task) return;
  try {
    const data = await request("/api/tasks/" + encodeURIComponent(taskId) + "?date=" + encodeURIComponent(ui.selectedDate), {
      method: "PATCH",
      body: JSON.stringify({ pinnedStart: localIso(drop.dateKey, drop.time) }),
    });
    applyState(data);
    showToast("已锁定到 " + drop.label + "，自动排程会避开它。", "success");
  } catch (error) {
    showToast(error.message, "error");
  } finally {
    clearDrag();
  }
}

async function unpinTask(task) {
  try {
    const data = await request("/api/tasks/" + encodeURIComponent(task.id) + "?date=" + encodeURIComponent(ui.selectedDate), {
      method: "PATCH",
      body: JSON.stringify({ pinnedStart: null }),
    });
    applyState(data);
    showToast("已解除锁定，重新参与自动排程。", "info");
  } catch (error) {
    showToast(error.message, "error");
  }
}

async function toggleComplete(task) {
  const next = task.status === "done" ? "todo" : "done";
  try {
    const data = await request("/api/tasks/" + encodeURIComponent(task.id) + "?date=" + encodeURIComponent(ui.selectedDate), {
      method: "PATCH",
      body: JSON.stringify({ status: next }),
    });
    applyState(data);
    showToast(next === "done" ? "完成一项，时间轴已重新排程。" : "任务已恢复。", "success");
  } catch (error) {
    showToast(error.message, "error");
  }
}

async function goToDate(key) {
  if (!key || key < todayKey() || key > addDays(todayKey(), MAX_DAYS)) return;
  if (key === ui.selectedDate) return;
  ui.shouldScroll = true;
  await loadState(key);
}

function scheduleQuickPreview() {
  const input = document.getElementById("quickInput");
  const preview = document.getElementById("quickPreview");
  window.clearTimeout(ui.quickPreviewTimer);
  const text = input.value.trim();
  if (!text) {
    preview.hidden = true;
    preview.innerHTML = "";
    return;
  }
  ui.quickPreviewTimer = window.setTimeout(() => requestQuickPreview(text), 320);
}

async function requestQuickPreview(text) {
  const preview = document.getElementById("quickPreview");
  const seq = ++ui.quickPreviewSeq;
  try {
    const data = await request("/api/parse", {
      method: "POST",
      body: JSON.stringify({ text }),
    });
    if (seq !== ui.quickPreviewSeq || !data.parsed) return;
    const parsed = data.parsed;
    const chips = [];
    if (Number(data.count) > 1) chips.push('<span class="preview-chip">拆成 ' + Number(data.count) + ' 天</span>');
    if (parsed.fixedStart && parsed.fixedEnd) {
      chips.push('<span class="preview-chip fixed">日程</span>');
      chips.push('<span class="preview-chip">' + escapeHtml(scheduleLabel(parsed.fixedStart)) + " – " + timeOfIso(parsed.fixedEnd) + "</span>");
    } else {
      chips.push('<span class="preview-chip task">' + (parsed.allDayDate ? "全天" : parsed.remindAt ? "提醒" : "任务") + '</span>');
      if (parsed.allDayDate) chips.push('<span class="preview-chip">' + escapeHtml(parsed.allDayDate) + " 全天</span>");
      if (parsed.remindAt) chips.push('<span class="preview-chip">' + icon("bell") + escapeHtml(scheduleLabel(parsed.remindAt)) + "</span>");
      if (parsed.startAt) chips.push('<span class="preview-chip">按时间 ' + escapeHtml(scheduleLabel(parsed.startAt)) + "</span>");
      if (parsed.notBefore) chips.push('<span class="preview-chip">最早 ' + escapeHtml(scheduleLabel(parsed.notBefore)) + "</span>");
      if (parsed.dueAt) chips.push('<span class="preview-chip">截止 ' + escapeHtml(dueLabel(parsed.dueAt)) + "</span>");
    }
    if (parsed.estimateMin) chips.push('<span class="preview-chip">' + formatDuration(parsed.estimateMin) + "</span>");
    if (parsed.location) chips.push('<span class="preview-chip">' + icon("move") + escapeHtml(parsed.location) + "</span>");
    if (parsed.travelMinutes) chips.push('<span class="preview-chip">' + escapeHtml(travelModeLabel(parsed.travelMode)) + " " + parsed.travelMinutes + " 分钟</span>");
    const assumptions = (parsed.assumptions || []).slice(0, 2);
    preview.innerHTML = '<div class="preview-row">' + chips.join("") + '</div>' + (assumptions.length ? '<div class="preview-note">' + assumptions.map(escapeHtml).join(" · ") + "</div>" : "");
    preview.hidden = false;
  } catch (error) {
    if (seq === ui.quickPreviewSeq) {
      preview.hidden = true;
    }
  }
}

async function quickAdd() {
  if (ui.quickBusy) return;
  const input = document.getElementById("quickInput");
  const text = input.value.trim();
  if (!text) {
    input.focus();
    return;
  }
  ui.quickBusy = true;
  const button = document.getElementById("quickBtn");
  button.disabled = true;
  try {
    const data = await request("/api/quick-add?date=" + encodeURIComponent(ui.selectedDate), {
      method: "POST",
      body: JSON.stringify({ text }),
    });
    input.value = "";
    document.getElementById("quickPreview").hidden = true;
    ui.quickPreviewSeq += 1;
    applyState(data);
    showToast("已加入序列，自动排程已更新。", "success");
  } catch (error) {
    showToast(error.message, "error");
  } finally {
    ui.quickBusy = false;
    button.disabled = false;
    input.focus();
  }
}

/* ---------- modal framework ---------- */

function openModal(html) {
  const root = document.getElementById("modalRoot");
  root.innerHTML = '<div class="modal-backdrop" data-backdrop>' + html + "</div>";
  document.body.classList.add("modal-open");
  hydrateIcons(root);
  root.querySelector("[data-backdrop]").addEventListener("mousedown", (event) => {
    if (event.target === event.currentTarget) closeModal();
  });
  root.querySelectorAll("[data-close]").forEach((button) => button.addEventListener("click", closeModal));
  const focusable = root.querySelector("[autofocus]") || root.querySelector("input, textarea, select, button");
  if (focusable) window.setTimeout(() => focusable.focus(), 30);
}

function closeModal() {
  document.getElementById("modalRoot").innerHTML = "";
  document.body.classList.remove("modal-open");
}

function modalHead(kicker, title, subtitle) {
  return '<div class="modal-head"><div><div class="eyebrow">' + escapeHtml(kicker) + "</div><h2>" + escapeHtml(title) + "</h2>" +
    (subtitle ? '<p class="settings-note" style="margin-top:4px">' + escapeHtml(subtitle) + "</p>" : "") +
    '</div><button class="modal-close" type="button" data-close aria-label="关闭">' + icon("x") + "</button></div>";
}

function downloadReminderIcs(task) {
  const at = new Date(task.remindAt);
  if (Number.isNaN(at.getTime())) return;
  const stamp = (value) => value.getFullYear() + pad(value.getMonth() + 1) + pad(value.getDate()) + "T" + pad(value.getHours()) + pad(value.getMinutes()) + "00";
  const end = new Date(at.getTime() + 60000);
  const lead = Math.max(0, Number(task.remindLeadMin) || 0);
  const escapeText = (value) => String(value || "").replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//MingJi//Reminder//CN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    "UID:" + task.id + "@mingji.local",
    "DTSTAMP:" + stamp(new Date()),
    "DTSTART:" + stamp(at),
    "DTEND:" + stamp(end),
    "SUMMARY:" + escapeText(task.title || "铭记提醒"),
    task.notes ? "DESCRIPTION:" + escapeText(task.notes) : "",
    "BEGIN:VALARM",
    "TRIGGER:-PT" + lead + "M",
    "ACTION:DISPLAY",
    "DESCRIPTION:" + escapeText(task.title || "铭记提醒"),
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].filter(Boolean).join("\r\n");
  const blob = new Blob(["\ufeff" + ics], { type: "text/calendar;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "mingji-reminder.ics";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 2000);
  showToast("已生成日历文件，打开后可加入系统日历。", "info");
}

function openTaskModal(task = null, prefill = {}) {
  const editing = Boolean(task);
  const fixed = Boolean(task && task.fixedStart);
  const allDay = Boolean(task && task.allDayDate);
  const allDayDate = task && task.allDayDate ? splitIso(task.allDayDate + "T12:00:00") : { date: prefill.date || ui.selectedDate, time: "" };
  const allDayRemind = task ? Boolean(task.remindAt) : true;
  const allDayRemindTime = task && task.remindAt ? splitIso(task.remindAt).time : "09:00";
  const reminder = Boolean(task && task.remindAt && !task.allDayDate);
  const remind = task && task.remindAt ? splitIso(task.remindAt) : { date: prefill.date || ui.selectedDate, time: prefill.time || "09:00" };
  const remindLead = task && task.remindLeadMin != null ? task.remindLeadMin : 0;
  const startValue = task && (task.startAt || task.notBefore) ? (task.startAt || task.notBefore) : null;
  const notBefore = startValue ? splitIso(startValue) : { date: "", time: "" };
  const due = task && task.dueAt ? splitIso(task.dueAt) : { date: prefill.date || "", time: prefill.time || "" };
  const fixedStart = task && task.fixedStart ? splitIso(task.fixedStart) : { date: prefill.date || ui.selectedDate, time: prefill.time || "09:00" };
  const fixedEnd = task && task.fixedEnd ? splitIso(task.fixedEnd) : { date: prefill.date || ui.selectedDate, time: prefill.estimate ? addMinutesToTime(prefill.time || "09:00", prefill.estimate) : "10:00" };
  const estimate = task ? task.estimateMin : (prefill.estimate || 30);
  const priority = task ? task.priority : 1;
  const title = task ? task.title : "";
  const notes = task ? task.notes : "";
  const project = task ? task.project : "";
  const location = task ? task.location || "" : prefill.location || "";
  const travelMode = task ? task.travelMode || "" : "";
  const travelMinutes = task && task.travelMinutes != null ? task.travelMinutes : "";
  const travelBuffer = task && task.travelBufferMin != null ? task.travelBufferMin : "";
  const arriveEarly = task && task.arriveEarlyMin != null ? task.arriveEarlyMin : "";
  const mode = allDay ? "allday" : reminder ? "reminder" : fixed ? "schedule" : "task";

  const travelOptions = [
    ["", "不设置"], ["walk", "步行"], ["bike", "骑行"], ["transit", "公交"],
    ["subway", "地铁"], ["car", "开车"], ["taxi", "打车"], ["train", "高铁"], ["flight", "飞机"], ["other", "其他"]
  ];

  const html = '<div class="modal task-modal" role="dialog" aria-modal="true" aria-labelledby="modalTitle">' +
    modalHead(editing ? "EDIT" : "NEW", editing ? "编辑安排" : "新建安排") +
    '<form id="taskForm" novalidate><div class="modal-body">' +
      '<label class="field"><span>标题</span><input name="title" type="text" maxlength="120" autofocus placeholder="例如：完成课程设计报告" value="' + attr(title) + '" /></label>' +
      '<div class="mode-tabs" role="tablist">' +
        '<button type="button" class="mode-tab ' + (mode === "task" ? "active" : "") + '" data-mode="task" role="tab">任务 · 准确开始</button>' +
        '<button type="button" class="mode-tab ' + (mode === "schedule" ? "active" : "") + '" data-mode="schedule" role="tab">日程 · 必须开始</button>' +
        '<button type="button" class="mode-tab ' + (mode === "reminder" ? "active" : "") + '" data-mode="reminder" role="tab">提醒 · 到点提醒</button>' +
        '<button type="button" class="mode-tab ' + (mode === "allday" ? "active" : "") + '" data-mode="allday" role="tab">纪念日 · 全天</button>' +
      '</div>' +
      '<div id="taskFields"' + (mode !== "task" ? " hidden" : "") + '>' +
        '<div class="field-row"><label class="field"><span>准确开始日期</span><input name="notBeforeDate" type="date" value="' + attr(notBefore.date) + '" /></label><label class="field"><span>准确开始时间</span><input name="notBeforeTime" type="time" value="' + attr(notBefore.time) + '" /></label></div>' +
        '<div class="field-row"><label class="field"><span>截止日期</span><input name="dueDate" type="date" value="' + attr(due.date) + '" /></label><label class="field"><span>截止时间</span><input name="dueTime" type="time" value="' + attr(due.time) + '" /></label></div>' +
        '<div class="field-row"><label class="field"><span>预计用时</span><div class="input-with-suffix"><input name="estimateMin" type="number" min="5" max="720" step="5" value="' + attr(estimate) + '" /><em>分钟</em></div></label><label class="field"><span>优先级</span><select name="priority">' +
          [0, 1, 2, 3].map((p) => '<option value="' + p + '"' + (Number(priority) === p ? " selected" : "") + ">" + PRIORITY_LABELS[p] + " · " + ["紧急", "重要", "普通", "低"][p] + "</option>").join("") +
        '</select></label></div>' +
        '<div class="form-note"><span>填了开始时间就按这个时间精确安排；留空则按截止自动找空档。</span><button class="link-btn" type="button" id="inboxBtn">设为收件箱</button></div>' +
      '</div>' +
      '<div id="scheduleFields"' + (mode === "schedule" ? "" : " hidden") + '>' +
        '<div class="field-row"><label class="field"><span>开始日期</span><input name="fixedDate" type="date" value="' + attr(fixedStart.date) + '" /></label><label class="field"><span>开始时间</span><input name="fixedStartTime" type="time" value="' + attr(fixedStart.time) + '" /></label></div>' +
        '<div class="field-row"><label class="field"><span>结束日期</span><input name="fixedEndDate" type="date" value="' + attr(fixedEnd.date) + '" /></label><label class="field"><span>结束时间</span><input name="fixedEndTime" type="time" value="' + attr(fixedEnd.time) + '" /></label></div>' +
        '<p class="settings-note">日程必须有明确的开始和结束时间，排程器不会移动它。</p>' +
        '<div class="field"><span>优先级</span><select name="fixedPriority">' +
          [0, 1, 2, 3].map((p) => '<option value="' + p + '"' + (Number(priority) === p ? " selected" : "") + ">" + PRIORITY_LABELS[p] + " · " + ["紧急", "重要", "普通", "低"][p] + "</option>").join("") +
        '</select></div>' +
      '</div>' +
      '<div id="allDayFields"' + (mode === "allday" ? "" : " hidden") + '>' +
        '<label class="field"><span>全天日期</span><input name="allDayDate" type="date" value="' + attr(allDayDate.date) + '" /></label>' +
        '<div class="field-row"><label class="field field-check"><span>当天提醒</span><input name="allDayRemind" type="checkbox"' + (allDayRemind ? " checked" : "") + ' /></label><label class="field"><span>提醒时间</span><input name="allDayRemindTime" type="time" value="' + attr(allDayRemindTime) + '" /></label></div>' +
        '<p class="settings-note">纪念日只占一天，不占用时间轴；可单独选择是否在当天提醒。</p>' +
      '</div>' +
      '<div id="reminderFields"' + (mode === "reminder" ? "" : " hidden") + '>' +
        '<div class="field-row"><label class="field"><span>提醒日期</span><input name="remindDate" type="date" value="' + attr(remind.date) + '" /></label><label class="field"><span>提醒时间</span><input name="remindTime" type="time" value="' + attr(remind.time) + '" /></label></div>' +
        '<label class="field"><span>提前提醒</span><select name="remindLead">' +
          [[0, "准时"], [5, "提前 5 分钟"], [10, "提前 10 分钟"], [30, "提前 30 分钟"], [60, "提前 1 小时"]].map(([v, label]) => '<option value="' + v + '"' + (Number(remindLead) === v ? " selected" : "") + ">" + label + "</option>").join("") +
        '</select></label>' +
        '<p class="settings-note">提醒只占一个时间点，不占用时间轴，也不参与冲突和缓冲。</p>' +
      '</div>' +
      '<div class="settings-section travel-section" id="travelSection"><h3 class="settings-title">地点与出行</h3>' +
        '<label class="field"><span>地点（可选）</span><input name="location" type="text" maxlength="120" placeholder="例如：市民中心、公司会议室" value="' + attr(location) + '" /></label>' +
        '<div class="field-row three"><label class="field"><span>出行方式</span><select name="travelMode">' + travelOptions.map(([v, label]) => '<option value="' + v + '"' + (travelMode === v ? " selected" : "") + ">" + label + "</option>").join("") + '</select></label><label class="field"><span>单程用时</span><div class="input-with-suffix"><input name="travelMinutes" type="number" min="0" max="1440" step="5" value="' + attr(travelMinutes) + '" placeholder="40" /><em>分钟</em></div></label><label class="field"><span>额外缓冲</span><div class="input-with-suffix"><input name="travelBufferMin" type="number" min="0" max="180" step="5" value="' + attr(travelBuffer) + '" placeholder="自动" /><em>分钟</em></div></label></div>' +
        '<div class="field-row"><label class="field"><span>提前到达</span><div class="input-with-suffix"><input name="arriveEarlyMin" type="number" min="0" max="180" step="5" value="' + attr(arriveEarly) + '" placeholder="5" /><em>分钟</em></div></label><div class="field travel-hint"><span>出发时间</span><strong id="departurePreview">填写地点和用时候自动计算</strong></div></div>' +
        '<p class="settings-note">选择“不设置”不会产生出行块；缓冲留空会按出行方式自动推荐。</p>' +
      '</div>' +
      '<label class="field"><span>备注</span><textarea name="notes" placeholder="补充说明、链接或下一步…">' + escapeHtml(notes) + "</textarea></label>" +
      '<label class="field"><span>项目 / 标签</span><input name="project" type="text" maxlength="40" placeholder="工作、学习、生活…" value="' + attr(project) + '" /></label>' +
      (task && task.pinnedStart ? '<div class="form-note"><span>已手动锁定在 ' + escapeHtml(scheduleLabel(task.pinnedStart)) + '</span><button class="link-btn" type="button" id="unpinModal">解除锁定</button></div>' : "") +
      '<div class="form-error" id="formError"></div>' +
    "</div>" +
    '<div class="modal-actions">' +
      (editing && task && task.remindAt ? '<button class="mini-btn" type="button" id="calendarReminder">加入系统日历</button>' : "") +
      (editing ? '<button class="mini-btn danger" type="button" id="deleteTask">删除</button>' : "") +
      '<div class="spacer"></div><button class="btn ghost" type="button" data-close>取消</button><button class="btn primary" type="submit" id="saveTask">' + (editing ? "保存修改" : "加入序列") + "</button>" +
    "</div></form></div>";

  openModal(html);

  const form = document.getElementById("taskForm");
  const calendarButton = document.getElementById("calendarReminder");
  if (calendarButton && task && task.remindAt) calendarButton.addEventListener("click", () => downloadReminderIcs(task));
  const taskFields = document.getElementById("taskFields");
  const scheduleFields = document.getElementById("scheduleFields");
  const allDayFields = document.getElementById("allDayFields");
  const reminderFields = document.getElementById("reminderFields");
  const travelSection = document.getElementById("travelSection");
  const errorBox = document.getElementById("formError");
  let activeMode = mode;

  function syncMode(next) {
    activeMode = next;
    taskFields.hidden = next !== "task";
    scheduleFields.hidden = next !== "schedule";
    reminderFields.hidden = next !== "reminder";
    allDayFields.hidden = next !== "allday";
    travelSection.hidden = next === "reminder" || next === "allday";
    document.querySelectorAll(".mode-tab").forEach((tab) => tab.classList.toggle("active", tab.dataset.mode === next));
    updateDeparturePreview();
  }
  document.querySelectorAll(".mode-tab").forEach((tab) => tab.addEventListener("click", () => syncMode(tab.dataset.mode)));

  function selectedStart() {
    if (activeMode === "schedule") {
      if (!form.elements.fixedDate.value) return null;
      return localIso(form.elements.fixedDate.value, form.elements.fixedStartTime.value || "09:00");
    }
    if (!form.elements.notBeforeDate.value) return null;
    return localIso(form.elements.notBeforeDate.value, form.elements.notBeforeTime.value || "09:00");
  }

  function updateDeparturePreview() {
    const preview = document.getElementById("departurePreview");
    if (!preview) return;
    const startIso = selectedStart();
    const minutes = Number(form.elements.travelMinutes.value);
    if (!startIso || !form.elements.travelMinutes.value || !Number.isFinite(minutes) || minutes <= 0) {
      preview.textContent = "填写地点和用时候自动计算";
      return;
    }
    const modeValue = form.elements.travelMode.value || "other";
    const autoBuffer = travelBufferFor(modeValue, minutes);
    const buffer = form.elements.travelBufferMin.value === "" ? autoBuffer : Number(form.elements.travelBufferMin.value) || 0;
    const arrive = form.elements.arriveEarlyMin.value === "" ? Number(ui.data.settings.arriveEarlyMin || 5) : Number(form.elements.arriveEarlyMin.value) || 0;
    const depart = new Date(new Date(startIso).getTime() - (minutes + buffer + arrive) * 60000);
    preview.textContent = formatClock(depart) + " 出发 · " + travelModeLabel(modeValue) + " " + minutes + " 分钟 + 缓冲 " + buffer + " 分钟";
  }

  ["location", "travelMode", "travelMinutes", "travelBufferMin", "arriveEarlyMin", "notBeforeDate", "notBeforeTime", "fixedDate", "fixedStartTime"].forEach((name) => {
    const field = form.elements[name];
    if (field) field.addEventListener("input", updateDeparturePreview);
  });
  syncMode(mode);

  const inboxBtn = document.getElementById("inboxBtn");
  if (inboxBtn) {
    inboxBtn.addEventListener("click", () => {
      form.elements.notBeforeDate.value = "";
      form.elements.notBeforeTime.value = "";
      form.elements.dueDate.value = "";
      form.elements.dueTime.value = "";
      updateDeparturePreview();
    });
  }

  const unpin = document.getElementById("unpinModal");
  if (unpin) {
    unpin.addEventListener("click", async () => {
      await unpinTask(task);
      closeModal();
    });
  }

  const deleteButton = document.getElementById("deleteTask");
  if (deleteButton) {
    deleteButton.addEventListener("click", async () => {
      if (!window.confirm("确定删除「" + task.title + "」吗？此操作无法撤销。")) return;
      try {
        const data = await request("/api/tasks/" + encodeURIComponent(task.id) + "?date=" + encodeURIComponent(ui.selectedDate), {
          method: "DELETE",
        });
        closeModal();
        applyState(data);
        showToast("安排已删除。", "info");
      } catch (error) {
        errorBox.textContent = error.message;
      }
    });
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    errorBox.textContent = "";
    const titleValue = form.elements.title.value.trim();
    if (!titleValue) {
      errorBox.textContent = "请填写标题。";
      form.elements.title.focus();
      return;
    }

    const taskMode = activeMode === "task";
    const reminderMode = activeMode === "reminder";
    const allDayMode = activeMode === "allday";
    const travelMinutesValue = form.elements.travelMinutes.value;
    const travelBufferValue = form.elements.travelBufferMin.value;
    const arriveValue = form.elements.arriveEarlyMin.value;
    const payload = {
      title: titleValue,
      notes: form.elements.notes.value.trim(),
      project: form.elements.project.value.trim(),
      status: task ? task.status : "todo",
      priority: Number(activeMode === "task" || activeMode === "reminder" || activeMode === "allday" ? form.elements.priority.value : form.elements.fixedPriority.value),
      estimateMin: activeMode === "reminder" ? 0 : Number(form.elements.estimateMin.value) || 30,
      dueAt: null,
      notBefore: null,
      startAt: null,
      remindAt: null,
      remindLeadMin: 0,
      allDayDate: null,
      day: task ? task.day : null,
      fixedStart: null,
      fixedEnd: null,
      pinnedStart: task ? task.pinnedStart : null,
      location: form.elements.location.value.trim(),
      travelMode: form.elements.travelMode.value,
      travelMinutes: travelMinutesValue === "" ? null : Number(travelMinutesValue),
      travelBufferMin: travelBufferValue === "" ? null : Number(travelBufferValue),
      arriveEarlyMin: arriveValue === "" ? null : Number(arriveValue),
    };

    if (allDayMode) {
      const dateValue = form.elements.allDayDate.value;
      if (!dateValue) {
        errorBox.textContent = "请选择纪念日日期。";
        return;
      }
      payload.allDayDate = dateValue;
      payload.estimateMin = 0;
      payload.location = "";
      payload.travelMode = "";
      payload.travelMinutes = null;
      payload.travelBufferMin = null;
      payload.arriveEarlyMin = null;
      if (form.elements.allDayRemind.checked) {
        payload.remindAt = localIso(dateValue, form.elements.allDayRemindTime.value || "09:00");
        payload.remindLeadMin = 0;
      }
    } else if (reminderMode) {
      const dateValue = form.elements.remindDate.value;
      const timeValue = form.elements.remindTime.value;
      if (!dateValue || !timeValue) {
        errorBox.textContent = "提醒需要完整的日期和时间。";
        return;
      }
      payload.remindAt = localIso(dateValue, timeValue);
      payload.remindLeadMin = Number(form.elements.remindLead.value) || 0;
      payload.estimateMin = 0;
      payload.location = "";
      payload.travelMode = "";
      payload.travelMinutes = null;
      payload.travelBufferMin = null;
      payload.arriveEarlyMin = null;
    } else if (taskMode) {
      const startDate = form.elements.notBeforeDate.value;
      const dueDate = form.elements.dueDate.value;
      if (startDate) payload.startAt = localIso(startDate, form.elements.notBeforeTime.value || "09:00");
      if (dueDate) payload.dueAt = localIso(dueDate, form.elements.dueTime.value || "23:59");
      if (payload.startAt && payload.dueAt && new Date(payload.dueAt) <= new Date(payload.startAt)) {
        errorBox.textContent = "截止时间必须晚于准确开始时间。";
        return;
      }
    } else {
      const startDate = form.elements.fixedDate.value;
      const endDate = form.elements.fixedEndDate.value;
      const startTime = form.elements.fixedStartTime.value;
      const endTime = form.elements.fixedEndTime.value;
      if (!startDate || !endDate || !startTime || !endTime) {
        errorBox.textContent = "日程需要完整的开始和结束时间。";
        return;
      }
      payload.fixedStart = localIso(startDate, startTime);
      payload.fixedEnd = localIso(endDate, endTime);
      payload.pinnedStart = null;
      if (new Date(payload.fixedEnd) <= new Date(payload.fixedStart)) {
        errorBox.textContent = "结束时间必须晚于开始时间。";
        return;
      }
    }

    const save = document.getElementById("saveTask");
    save.disabled = true;
    save.textContent = "保存中…";
    try {
      const path = editing ? "/api/tasks/" + encodeURIComponent(task.id) + "?date=" + encodeURIComponent(ui.selectedDate) : "/api/tasks?date=" + encodeURIComponent(ui.selectedDate);
      const data = await request(path, {
        method: editing ? "PATCH" : "POST",
        body: JSON.stringify(payload),
      });
      closeModal();
      applyState(data);
      showToast(editing ? "修改已保存，时间轴已更新。" : "已加入序列，自动排程已更新。", "success");
    } catch (error) {
      errorBox.textContent = error.message;
      save.disabled = false;
      save.textContent = editing ? "保存修改" : "加入序列";
    }
  });
}

function nextSlotPrefill() {
  const now = currentClock();
  let minutes = now.getHours() * 60 + now.getMinutes();
  if (ui.selectedDate !== todayKey()) minutes = 9 * 60;
  minutes = Math.ceil(minutes / 15) * 15;
  minutes = Math.max(0, Math.min(23 * 60 + 45, minutes));
  const hh = Math.floor(minutes / 60);
  const mm = minutes % 60;
  return { date: ui.selectedDate, time: pad(hh) + ":" + pad(mm), estimate: 30 };
}

function openSettingsModal() {
  const settings = ui.data.settings;
  const html = '<div class="modal settings-modal" role="dialog" aria-modal="true">' +
    modalHead("SETTINGS", "排程设置", "每天 00:00–24:00 都可安排；准确时间优先，冲突只提醒。") +
    '<form id="settingsForm" novalidate><div class="modal-body">' +
      '<div class="settings-section"><h3 class="settings-title">排程规则</h3>' +
        '<div class="field-row"><label class="field"><span>任务间隔缓冲</span><div class="input-with-suffix"><input name="bufferMin" type="number" min="0" max="60" step="5" value="' + attr(settings.bufferMin) + '" /><em>分钟</em></div></label><label class="field"><span>默认提前到达</span><div class="input-with-suffix"><input name="arriveEarlyMin" type="number" min="0" max="180" step="5" value="' + attr(settings.arriveEarlyMin || 5) + '" /><em>分钟</em></div></label></div>' +
        '<label class="field"><span>一句话添加没写时间</span><select name="quickAddNoTime"><option value="schedule"' + (settings.quickAddNoTime !== "inbox" ? " selected" : "") + '>安排到今天现在</option><option value="inbox"' + (settings.quickAddNoTime === "inbox" ? " selected" : "") + '>先放进收件箱</option></select></label>' +
        '<p class="settings-note">每天 00:00–24:00 都可排；准确开始时间不会被自动挪动，冲突只标红。</p>' +
      '</div>' +
      '<div class="settings-section"><h3 class="settings-title">数据与演示</h3>' +
        '<div class="danger-zone"><div><strong>重新载入示例数据</strong><span>会替换当前全部任务，不影响设置。</span></div><button class="mini-btn" type="button" id="demoBtn">载入示例</button></div>' +
        '<div class="danger-zone" id="mobileImportZone" hidden style="margin-top:8px"><div><strong>从备份恢复</strong><span>导入之前导出的 JSON 文件。</span></div><button class="mini-btn" type="button" id="mobileImportBtn">选择文件</button><input type="file" id="mobileImportInput" accept="application/json,.json" hidden /></div>' +
        '<p class="settings-note">数据只保存在这台设备的浏览器里，不会上传。可随时导出 JSON 备份。</p>' +
      '</div>' +
      '<div class="form-error" id="settingsError"></div>' +
    "</div>" +
    '<div class="modal-actions"><div class="spacer"></div><button class="btn ghost" type="button" data-close>取消</button><button class="btn primary" type="submit" id="saveSettings">保存设置</button></div>' +
    "</form></div>";
  openModal(html);

  const form = document.getElementById("settingsForm");
  const importZone = document.getElementById("mobileImportZone");
  if (window.MINGJI_LOCAL && window.MINGJI_LOCAL.importData) {
    importZone.hidden = false;
    document.getElementById("mobileImportBtn").addEventListener("click", () => document.getElementById("mobileImportInput").click());
    document.getElementById("mobileImportInput").addEventListener("change", (event) => {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const payload = JSON.parse(reader.result);
          window.MINGJI_LOCAL.importData(payload);
          location.reload();
        } catch (error) {
          document.getElementById("settingsError").textContent = "导入失败：" + error.message;
        }
      };
      reader.readAsText(file);
    });
  }
  document.getElementById("demoBtn").addEventListener("click", async () => {
    if (!window.confirm("载入示例会替换当前全部任务，继续吗？")) return;
    try {
      const data = await request("/api/demo?date=" + encodeURIComponent(ui.selectedDate), { method: "POST", body: JSON.stringify({}) });
      closeModal();
      applyState(data);
      showToast("示例数据已载入。", "info");
    } catch (error) {
      document.getElementById("settingsError").textContent = error.message;
    }
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const errorBox = document.getElementById("settingsError");
    errorBox.textContent = "";
    const payload = {
      bufferMin: Number(form.elements.bufferMin.value) || 0,
      arriveEarlyMin: Number(form.elements.arriveEarlyMin.value) || 0,
      quickAddNoTime: form.elements.quickAddNoTime.value === "inbox" ? "inbox" : "schedule",
    };
    const save = document.getElementById("saveSettings");
    save.disabled = true;
    save.textContent = "保存中…";
    try {
      const data = await request("/api/settings?date=" + encodeURIComponent(ui.selectedDate), {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      closeModal();
      applyState(data);
      showToast("设置已保存，计划已重新排序。", "success");
    } catch (error) {
      errorBox.textContent = error.message;
      save.disabled = false;
      save.textContent = "保存设置";
    }
  });
}

function openInboxModal() {
  const inbox = ui.data.tasks
    .filter((task) => task.status !== "done" && isInboxTask(task))
    .sort((a, b) => (a.priority || 2) - (b.priority || 2));
  const list = inbox.length
    ? '<div class="inbox-list">' + inbox.map((task) =>
      '<div class="inbox-item"><div class="inbox-main"><strong>' + escapeHtml(task.title) + '</strong><span>' + formatDuration(task.estimateMin) + (task.project ? " · " + escapeHtml(task.project) : "") + '</span></div>' +
      '<button class="mini-btn" type="button" data-plan="' + attr(task.id) + '">安排</button>' +
      '<button class="mini-btn" type="button" data-finish="' + attr(task.id) + '">完成</button></div>'
    ).join("") + "</div>"
    : '<div class="queue-empty" style="min-height:220px"><div class="empty-mark">✓</div><strong>收件箱是空的</strong><span>没有写时间的任务会先放在这里。</span></div>';
  openModal('<div class="modal wide inbox-modal" role="dialog" aria-modal="true">' +
    modalHead("INBOX", "收件箱", "还没安排时间的任务。点“安排”把它们放进时间轴。") +
    '<div class="modal-body">' + list + '</div>' +
    '<div class="modal-actions"><div class="spacer"></div><button class="btn ghost" type="button" data-close>关闭</button></div></div>');
  const root = document.getElementById("modalRoot");
  root.querySelectorAll("[data-plan]").forEach((button) => {
    button.addEventListener("click", () => {
      const task = getTask(button.getAttribute("data-plan"));
      if (task) openTaskModal(task, { date: ui.selectedDate });
    });
  });
  root.querySelectorAll("[data-finish]").forEach((button) => {
    button.addEventListener("click", async () => {
      const task = getTask(button.getAttribute("data-finish"));
      if (!task) return;
      try {
        const data = await request("/api/tasks/" + encodeURIComponent(task.id) + "?date=" + encodeURIComponent(ui.selectedDate), { method: "PATCH", body: JSON.stringify({ status: "done" }) });
        applyState(data);
        openInboxModal();
        showToast("已完成。", "success");
      } catch (error) {
        showToast(error.message, "error");
      }
    });
  });
}

function openCompletedModal() {
  const done = ui.data.tasks
    .filter((task) => task.status === "done")
    .sort((a, b) => new Date(b.completedAt || b.createdAt) - new Date(a.completedAt || a.createdAt));

  const list = done.length
    ? '<div class="completed-list">' + done.map((task) => {
      const when = task.completedAt ? scheduleLabel(task.completedAt) : "已完成";
      return '<div class="completed-item"><div class="completed-main"><strong>' + escapeHtml(task.title) + "</strong><span>" + escapeHtml(when) + (task.project ? " · " + escapeHtml(task.project) : "") + "</span></div>" +
        '<button class="mini-btn" type="button" data-restore="' + attr(task.id) + '">恢复</button>' +
        '<button class="mini-btn danger" type="button" data-remove="' + attr(task.id) + '">删除</button></div>';
    }).join("") + "</div>"
    : '<div class="queue-empty" style="min-height:220px"><div class="empty-mark">✓</div><strong>还没有完成记录</strong><span>完成的任务会归档在这里。</span></div>';

  openModal('<div class="modal wide" role="dialog" aria-modal="true">' + modalHead("ARCHIVE", "已完成", "完成任务不会消失，可以随时恢复。") +
    '<div class="modal-body">' + list + "</div>" +
    '<div class="modal-actions"><div class="spacer"></div><button class="btn ghost" type="button" data-close>关闭</button></div></div>');

  const root = document.getElementById("modalRoot");
  root.querySelectorAll("[data-restore]").forEach((button) => {
    button.addEventListener("click", async () => {
      const task = getTask(button.getAttribute("data-restore"));
      if (!task) return;
      try {
        const data = await request("/api/tasks/" + encodeURIComponent(task.id) + "?date=" + encodeURIComponent(ui.selectedDate), {
          method: "PATCH",
          body: JSON.stringify({ status: "todo", completedAt: null }),
        });
        applyState(data);
        openCompletedModal();
        showToast("任务已恢复到待办队列。", "success");
      } catch (error) {
        showToast(error.message, "error");
      }
    });
  });
  root.querySelectorAll("[data-remove]").forEach((button) => {
    button.addEventListener("click", async () => {
      const task = getTask(button.getAttribute("data-remove"));
      if (!task || !window.confirm("确定永久删除「" + task.title + "」吗？")) return;
      try {
        const data = await request("/api/tasks/" + encodeURIComponent(task.id) + "?date=" + encodeURIComponent(ui.selectedDate), {
          method: "DELETE",
        });
        applyState(data);
        openCompletedModal();
        showToast("任务已删除。", "info");
      } catch (error) {
        showToast(error.message, "error");
      }
    });
  });
}

/* ---------- toast ---------- */

function checkDueReminders() {
  if (!ui.data) return;
  const now = Date.now();
  (ui.data.plan.reminders || []).filter((item) => item.status !== "done").forEach((item) => {
    const due = new Date(item.leadAt || item.remindAt).getTime();
    if (!Number.isFinite(due) || due > now || now - due > 5 * 60 * 1000) return;
    const key = "mingji.fired." + item.id;
    let last = 0;
    try { last = Number(localStorage.getItem(key) || 0); } catch (error) { last = 0; }
    if (last && now - last < 10 * 60 * 1000) return;
    try { localStorage.setItem(key, String(now)); } catch (error) { /* ignore */ }
    showToast("🔔 提醒：" + item.title, "info");
    if (window.pywebview && window.pywebview.api && window.pywebview.api.notify) {
      try { window.pywebview.api.notify("铭记提醒", item.title); } catch (error) { /* ignore */ }
    }
  });
}

function showToast(message, type = "success") {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.className = "toast show " + (type || "");
  clearTimeout(ui.toastTimer);
  ui.toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2800);
}

/* ---------- boot ---------- */

function updateDesktopUi() {
  const button = document.getElementById("stickyNavBtn");
  if (button) button.hidden = !(window.pywebview && window.pywebview.api && window.pywebview.api.show_sticky);
}

document.addEventListener("DOMContentLoaded", () => {
  hydrateIcons();
  bindEvents();
  updateDesktopUi();
  window.addEventListener("pywebviewready", updateDesktopUi);
  window.setTimeout(updateDesktopUi, 800);
  window.setInterval(checkDueReminders, 20000);
  const params = new URLSearchParams(window.location.search);
  const wanted = params.get("date");
  loadState(wanted || undefined);
});
