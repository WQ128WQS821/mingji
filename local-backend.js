/* 铭记 MingJi 手机版：把桌面版的 /api 请求映射到本机 localStorage。 */
(function () {
  "use strict";

  const ENGINE = window.MingJiEngine;
  const STORAGE_KEY = "mingji.mobile.state.v1";
  const originalFetch = window.fetch.bind(window);

  function uid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID().replace(/-/g, "");
    return "t" + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  }

  function defaultState() {
    return { version: 1, tasks: [], settings: ENGINE.normalizeSettings(ENGINE.DEFAULT_SETTINGS) };
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const data = JSON.parse(raw);
      return {
        version: 1,
        tasks: Array.isArray(data.tasks) ? data.tasks : [],
        settings: ENGINE.normalizeSettings(data.settings),
      };
    } catch (error) {
      return defaultState();
    }
  }

  function save(data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }

  function nowIso() { return new Date().toISOString(); }

  function normalizeTask(payload, existing) {
    const base = Object.assign({}, existing || {}, payload || {});
    const title = String(base.title || "").trim();
    if (!title) throw new Error("任务标题不能为空。");
    const status = base.status === "done" ? "done" : "todo";
    const priority = Math.max(0, Math.min(3, Number(base.priority) || 0));
    let estimate = Math.max(5, Math.min(720, Number(base.estimateMin) || 30));
    const fixedStart = base.fixedStart || null;
    const fixedEnd = base.fixedEnd || null;
    const remindAt = base.remindAt || null;
    const allDayDate = base.allDayDate || null;
    const remindLead = base.remindLeadMin == null || base.remindLeadMin === "" ? 0 : Math.max(0, Math.min(180, Number(base.remindLeadMin) || 0));
    if ((fixedStart && !fixedEnd) || (!fixedStart && fixedEnd)) throw new Error("固定日程需要同时填写开始和结束时间。");
    if (fixedStart && fixedEnd) {
      if (new Date(fixedEnd) <= new Date(fixedStart)) throw new Error("结束时间必须晚于开始时间。");
      estimate = Math.max(5, Math.min(720, Math.round((new Date(fixedEnd) - new Date(fixedStart)) / 60000)));
    }
    if (allDayDate) {
      base.dueAt = null;
      base.notBefore = null;
      base.startAt = null;
      base.day = null;
      base.fixedStart = null;
      base.fixedEnd = null;
      base.pinnedStart = null;
      estimate = 0;
    }
    if (remindAt) {
      base.dueAt = null;
      base.notBefore = null;
      base.startAt = null;
      base.day = null;
      base.fixedStart = null;
      base.fixedEnd = null;
      base.pinnedStart = null;
      estimate = 0;
    }
    const travelMinutes = base.travelMinutes == null || base.travelMinutes === "" ? null : Math.max(0, Math.min(1440, Number(base.travelMinutes) || 0));
    const travelBuffer = base.travelBufferMin == null || base.travelBufferMin === "" ? null : Math.max(0, Math.min(180, Number(base.travelBufferMin) || 0));
    const arrive = base.arriveEarlyMin == null || base.arriveEarlyMin === "" ? null : Math.max(0, Math.min(180, Number(base.arriveEarlyMin) || 0));
    const travelMode = ENGINE.TRAVEL_LABELS[base.travelMode] ? base.travelMode : "";
    return {
      id: base.id || uid(),
      title,
      notes: String(base.notes || "").trim(),
      status,
      priority,
      estimateMin: estimate,
      dueAt: base.dueAt || null,
      notBefore: base.notBefore || null,
      startAt: base.startAt || null,
      day: base.day || null,
      remindAt,
      remindLeadMin: remindLead,
      allDayDate,
      fixedStart: remindAt ? null : fixedStart,
      fixedEnd: remindAt ? null : fixedEnd,
      pinnedStart: remindAt ? null : (base.pinnedStart || null),
      project: String(base.project || "").trim(),
      location: String(base.location || "").trim(),
      travelMode: remindAt ? "" : travelMode,
      travelMinutes: remindAt ? null : travelMinutes,
      travelBufferMin: remindAt ? null : travelBuffer,
      arriveEarlyMin: remindAt ? null : arrive,
      createdAt: base.createdAt || nowIso(),
      completedAt: status === "done" ? (base.completedAt || nowIso()) : null,
    };
  }

  function applyQuickDefaults(parsed, settings, now) {
    if (parsed.dueAt || parsed.notBefore || parsed.startAt || parsed.remindAt || parsed.allDayDate || parsed.fixedStart || parsed.pinnedStart) return parsed;
    if ((settings || {}).quickAddNoTime !== "schedule") return parsed;
    parsed.startAt = now.toISOString();
    if (!Array.isArray(parsed.assumptions)) parsed.assumptions = [];
    parsed.assumptions.push("未写时间，已安排在现在。");
    return parsed;
  }

  function statePayload(date) {
    const data = load();
    const selected = date || null;
    const plan = ENGINE.buildPlan(data.tasks, data.settings, selected, new Date());
    return {
      tasks: data.tasks,
      settings: data.settings,
      plan,
      meta: {
        now: plan.now,
        today: plan.today,
        defaultDate: plan.defaultDate,
        serverTimeZone: "local",
      },
    };
  }

  function seedDemo() {
    const data = load();
    const today = ENGINE.dateKey(new Date());
    const at = (offset, hhmm) => ENGINE.atTime(ENGINE.addDays(today, offset), hhmm).toISOString();
    data.tasks = [
      {
        id: uid(), title: "产品晨会", notes: "示例固定日程", status: "todo", priority: 1,
        estimateMin: 30, dueAt: null, notBefore: null, fixedStart: at(0, "09:30"), fixedEnd: at(0, "10:00"),
        pinnedStart: null, project: "工作", location: "", travelMode: "", travelMinutes: null,
        travelBufferMin: null, arriveEarlyMin: null, createdAt: nowIso(), completedAt: null,
      },
      {
        id: uid(), title: "完成「铭记」首页交互稿", notes: "", status: "todo", priority: 0,
        estimateMin: 120, dueAt: at(0, "16:00"), notBefore: null, fixedStart: null, fixedEnd: null,
        pinnedStart: null, project: "工作", location: "", travelMode: "", travelMinutes: null,
        travelBufferMin: null, arriveEarlyMin: null, createdAt: nowIso(), completedAt: null,
      },
      {
        id: uid(), title: "回复客户邮件", notes: "", status: "todo", priority: 1,
        estimateMin: 45, dueAt: at(0, "18:00"), notBefore: null, fixedStart: null, fixedEnd: null,
        pinnedStart: null, project: "工作", location: "", travelMode: "", travelMinutes: null,
        travelBufferMin: null, arriveEarlyMin: null, createdAt: nowIso(), completedAt: null,
      },
      {
        id: uid(), title: "预约体检", notes: "", status: "todo", priority: 2,
        estimateMin: 15, dueAt: null, notBefore: null, fixedStart: null, fixedEnd: null,
        pinnedStart: null, project: "生活", location: "", travelMode: "", travelMinutes: null,
        travelBufferMin: null, arriveEarlyMin: null, createdAt: nowIso(), completedAt: null,
      },
    ];
    save(data);
  }

  function respond(payload, status) {
    return new Response(JSON.stringify(payload), {
      status: status || 200,
      headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
    });
  }

  async function body(init) {
    if (!init || !init.body) return {};
    try { return JSON.parse(init.body); } catch (error) { throw new Error("请求格式无效。"); }
  }

  function queryDate(url) {
    return url.searchParams.get("date") || null;
  }

  function exportData() {
    const data = load();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "mingji-backup-" + ENGINE.dateKey(new Date()) + ".json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 2000);
  }

  async function handle(input, init) {
    const url = new URL(typeof input === "string" ? input : input.url, window.location.origin);
    const path = url.pathname;
    const method = (init && init.method ? init.method : "GET").toUpperCase();

    if (path === "/api/health") return respond({ ok: true, time: nowIso() });
    if (path === "/api/state" && method === "GET") return respond(statePayload(queryDate(url)));
    if (path === "/api/export") return respond(load());

    if (path === "/api/parse" && method === "POST") {
      const payload = await body(init);
      const data = load();
      const now = new Date();
      const parsed = ENGINE.parseQuickAddMany(String(payload.text || "")).map((item) => applyQuickDefaults(item, data.settings, now));
      return respond({ parsed: parsed[0], count: parsed.length, all: parsed });
    }

    if (path === "/api/tasks" && method === "POST") {
      const payload = await body(init);
      const task = normalizeTask(payload);
      const data = load();
      data.tasks.push(task);
      save(data);
      return respond(statePayload(queryDate(url)), 201);
    }

    const taskMatch = path.match(/^\/api\/tasks\/([^/]+)$/);
    if (taskMatch) {
      const id = decodeURIComponent(taskMatch[1]);
      const data = load();
      const index = data.tasks.findIndex((t) => t.id === id);
      if (index < 0) return respond({ error: "找不到这个任务。" }, 404);
      if (method === "DELETE") {
        data.tasks.splice(index, 1);
        save(data);
        return respond(statePayload(queryDate(url)));
      }
      if (method === "PATCH") {
        const payload = await body(init);
        data.tasks[index] = normalizeTask(payload, data.tasks[index]);
        save(data);
        return respond(statePayload(queryDate(url)));
      }
    }

    if (path === "/api/quick-add" && method === "POST") {
      const payload = await body(init);
      const data = load();
      const now = new Date();
      const parsed = ENGINE.parseQuickAddMany(String(payload.text || "")).map((item) => applyQuickDefaults(item, data.settings, now));
      const tasks = parsed.map((item) => normalizeTask(item));
      data.tasks.push(...tasks);
      save(data);
      return respond(statePayload(queryDate(url)), 201);
    }

    if (path === "/api/settings" && method === "PUT") {
      const payload = await body(init);
      const data = load();
      data.settings = ENGINE.normalizeSettings(payload);
      save(data);
      return respond(statePayload(queryDate(url)));
    }

    if (path === "/api/demo" && method === "POST") {
      seedDemo();
      return respond(statePayload(queryDate(url)));
    }

    return respond({ error: "接口不存在。" }, 404);
  }

  window.fetch = function (input, init) {
    const url = new URL(typeof input === "string" ? input : input.url, window.location.origin);
    if (!url.pathname.startsWith("/api/")) return originalFetch(input, init);
    return handle(input, init).catch((error) => respond({ error: error.message || "操作失败。" }, 400));
  };

  function importData(payload) {
    if (!payload || !Array.isArray(payload.tasks)) throw new Error("备份文件格式不正确。");
    const data = {
      version: 1,
      tasks: payload.tasks.map((task) => normalizeTask(task)),
      settings: ENGINE.normalizeSettings(payload.settings),
    };
    save(data);
  }

  window.MINGJI_LOCAL = { exportData, importData, load, save };
})();
