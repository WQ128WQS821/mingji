/* 铭记 MingJi 手机版：中文解析 + 本地排程引擎。 */
(function () {
  "use strict";

  const DEFAULT_SETTINGS = {
    workdays: [0, 1, 2, 3, 4, 5, 6],
    workStart: "00:00",
    workEnd: "23:59",
    lunchStart: "00:00",
    lunchEnd: "00:00",
    bufferMin: 10,
    arriveEarlyMin: 5,
    quickAddNoTime: "schedule",
  };

  const TRAVEL_LABELS = {
    walk: "步行", bike: "骑行", transit: "公交", subway: "地铁",
    car: "开车", taxi: "打车", train: "高铁", flight: "飞机", other: "其他",
  };

  const pad = (n) => String(n).padStart(2, "0");
  const dateKey = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const parseKey = (key) => {
    const [y, m, d] = String(key).split("-").map(Number);
    return new Date(y, m - 1, d, 12, 0, 0, 0);
  };
  const addDays = (key, n) => {
    const d = parseKey(key);
    d.setDate(d.getDate() + n);
    return dateKey(d);
  };
  const atTime = (key, hhmm) => {
    const [y, m, d] = String(key).split("-").map(Number);
    const [h, min] = String(hhmm || "09:00").split(":").map(Number);
    return new Date(y, m - 1, d, h || 0, min || 0, 0, 0);
  };
  const clock = (value) => {
    const [h, m] = String(value || "00:00").split(":").map(Number);
    return (h || 0) * 60 + (m || 0);
  };
  const ceilFive = (d) => {
    const copy = new Date(d);
    copy.setSeconds(0, 0);
    const rem = copy.getMinutes() % 5;
    if (rem) copy.setMinutes(copy.getMinutes() + (5 - rem));
    return copy;
  };
  const minutesBetween = (a, b) => Math.round((b - a) / 60000);
  const overlap = (a1, a2, b1, b2) => a1 < b2 && a2 > b1;
  const overlapsAny = (a1, a2, list) => list.some(([b1, b2]) => overlap(a1, a2, b1, b2));

  function normalizeSettings(raw) {
    raw = raw || {};
    let days = Array.isArray(raw.workdays) ? raw.workdays.map(Number).filter((d) => d >= 0 && d <= 6) : DEFAULT_SETTINGS.workdays;
    days = Array.from(new Set(days)).sort();
    if (!days.length) days = [0, 1, 2, 3, 4];
    return {
      workdays: [0, 1, 2, 3, 4, 5, 6],
      workStart: "00:00",
      workEnd: "23:59",
      lunchStart: "00:00",
      lunchEnd: "00:00",
      bufferMin: Math.max(0, Math.min(60, Number(raw.bufferMin) || 0)),
      arriveEarlyMin: Math.max(0, Math.min(180, raw.arriveEarlyMin == null ? 5 : Number(raw.arriveEarlyMin) || 0)),
      quickAddNoTime: raw.quickAddNoTime === "inbox" ? "inbox" : "schedule",
    };
  }

  function defaultPlanDate(settings, now) {
    return dateKey(now);
  }

  function workWindows(dayKey, settings) {
    return [[atTime(dayKey, "00:00"), atTime(addDays(dayKey, 1), "00:00")]];
  }

  function mergeBusy(busy) {
    const ordered = busy.filter(([a, b]) => b > a).sort((x, y) => x[0] - y[0]);
    const out = [];
    ordered.forEach(([a, b]) => {
      if (!out.length || a > out[out.length - 1][1]) out.push([a, b]);
      else out[out.length - 1][1] = new Date(Math.max(out[out.length - 1][1], b));
    });
    return out;
  }

  function freeGaps(windows, busy) {
    const merged = mergeBusy(busy);
    const gaps = [];
    windows.forEach(([ws, we]) => {
      let cursor = ws;
      merged.forEach(([bs, be]) => {
        if (be <= cursor || bs >= we) return;
        if (bs > cursor) gaps.push([cursor, new Date(Math.min(bs, we))]);
        cursor = new Date(Math.max(cursor, be));
      });
      if (cursor < we) gaps.push([cursor, we]);
    });
    return gaps.filter(([a, b]) => b - a >= 60000);
  }

  function travelBuffer(mode, minutes) {
    const n = Math.max(0, Number(minutes) || 0);
    if (mode === "walk" || mode === "bike") return Math.max(5, Math.round(n * 0.1));
    if (mode === "transit" || mode === "subway") return Math.max(10, Math.round(n * 0.2));
    if (mode === "car" || mode === "taxi") return Math.max(15, Math.round(n * 0.3));
    if (mode === "train") return Math.max(30, Math.round(n * 0.2));
    if (mode === "flight") return 90;
    return Math.max(10, Math.round(n * 0.15));
  }

  function travelInfo(task, settings) {
    const location = String(task.location || "").trim();
    const minutes = Number(task.travelMinutes);
    if (!location || !Number.isFinite(minutes) || minutes <= 0) return null;
    const mode = TRAVEL_LABELS[task.travelMode] ? task.travelMode : "other";
    const buffer = task.travelBufferMin == null || task.travelBufferMin === ""
      ? travelBuffer(mode, minutes)
      : Math.max(0, Math.min(180, Number(task.travelBufferMin) || 0));
    const arrive = task.arriveEarlyMin == null || task.arriveEarlyMin === ""
      ? settings.arriveEarlyMin
      : Math.max(0, Math.min(180, Number(task.arriveEarlyMin) || 0));
    return { location, mode, label: TRAVEL_LABELS[mode], minutes, buffer, arrive, total: minutes + buffer + arrive };
  }

  function brief(task) {
    return {
      id: task.id,
      title: task.title || "未命名安排",
      notes: task.notes || "",
      priority: Number(task.priority) || 0,
      estimateMin: Math.max(5, Math.min(720, Number(task.estimateMin) || 30)),
      project: task.project || "",
      status: task.status || "todo",
    };
  }

  function makeBlock(task, start, end, kind, reason, risk) {
    const b = brief(task);
    return Object.assign(b, {
      start: start.toISOString(),
      end: end.toISOString(),
      date: dateKey(start),
      kind,
      reason,
      riskMessage: risk || "",
      risk: Boolean(risk),
    });
  }

  function decorate(block, travel, arrive) {
    if (!travel) return block;
    block.location = travel.location;
    block.travelMode = travel.mode;
    block.travelMinutes = travel.minutes;
    block.travelBufferMin = travel.buffer;
    block.arriveEarlyMin = travel.arrive;
    block.departBy = new Date(arrive.getTime() - travel.total * 60000).toISOString();
    return block;
  }

  function buildPlan(tasks, rawSettings, selectedDate, nowInput) {
    const settings = normalizeSettings(rawSettings);
    const now = nowInput ? new Date(nowInput) : new Date();
    const today = dateKey(now);
    const defaultDate = defaultPlanDate(settings, now);
    let selected = selectedDate || defaultDate;
    if (selected < today) selected = today;
    const horizonEnd = addDays(today, Math.max(20, daysBetween(today, selected) + 7));
    const horizonStop = atTime(horizonEnd, "23:59");
    const blocks = [];
    const reminders = [];
    const allDays = [];
    const risks = [];
    const conflicts = [];
    const riskSeen = new Set();
    const conflictSeen = new Set();
    const fixedBusy = [];
    const fixedEvents = [];
    const exactEvents = [];
    const travelBusy = [];
    const busy = [];

    function daysBetween(a, b) { return Math.round((parseKey(b) - parseKey(a)) / 86400000); }
    function addRisk(taskId, kind, message, title) {
      const key = taskId + kind + message;
      if (riskSeen.has(key)) return;
      riskSeen.add(key);
      risks.push({ taskId, kind, message, title });
    }
    function addConflict(taskId, otherId, kind, message, title, start, end) {
      const key = taskId + otherId + kind + message;
      if (conflictSeen.has(key)) return;
      conflictSeen.add(key);
      conflicts.push({ taskId, otherTaskId: otherId, kind, message, title, start: start.toISOString(), end: end.toISOString() });
      addRisk(taskId, "conflict", message, title);
    }
    function addTravel(task, travel, depart, arrive, risk) {
      const block = makeBlock(task, depart, arrive, "travel", travel.label + " " + travel.minutes + " 分钟 · 缓冲 " + travel.buffer + " 分钟", risk);
      block.title = "出发 · " + travel.location;
      block.travelFor = task.id;
      decorate(block, travel, arrive);
      block.departBy = depart.toISOString();
      blocks.push(block);
    }

    tasks.filter((t) => t.status !== "done" && !t.remindAt && !t.allDayDate && t.fixedStart && t.fixedEnd).forEach((task) => {
      const start = new Date(task.fixedStart);
      const end = new Date(task.fixedEnd);
      if (!(end > start) || end <= now || start > horizonStop) return;
      const travel = travelInfo(task, settings);
      let risk = "";
      if (travel) {
        const depart = new Date(start.getTime() - travel.total * 60000);
        if (depart < now) {
          risk = "建议出发时间已过，可能来不及。";
          addRisk(task.id, "travel-late", risk, task.title);
        }
        addTravel(task, travel, depart, start, risk);
        travelBusy.push([depart, start, task]);
      }
      const block = decorate(makeBlock(task, start, end, "fixed", "固定日程", ""), travel, start);
      blocks.push(block);
      if (end > now) fixedBusy.push([new Date(Math.max(start, now)), end]);
      fixedEvents.push([start, end, task]);
    });

    for (let i = 0; i < fixedEvents.length; i += 1) {
      for (let j = i + 1; j < fixedEvents.length; j += 1) {
        const [as, ae, at] = fixedEvents[i];
        const [bs, be, bt] = fixedEvents[j];
        if (as < be && ae > bs) {
          addConflict(String(at.id), String(bt.id), "fixed-fixed", "「" + at.title + "」与「" + bt.title + "」时间重叠。", at.title, new Date(Math.max(as, bs)), new Date(Math.min(ae, be)));
        }
      }
    }

    fixedBusy.concat(travelBusy.map(([a, b]) => [a, b])).forEach(([a, b]) => {
      busy.push([a, new Date(b.getTime() + settings.bufferMin * 60000)]);
    });

    tasks.filter((t) => t.status !== "done" && t.startAt && !t.fixedStart && !t.pinnedStart && !t.remindAt && !t.allDayDate).forEach((task) => {
      const start = new Date(task.startAt);
      if (Number.isNaN(start.getTime()) || start > horizonStop) return;
      const estimate = Math.max(5, Number(task.estimateMin) || 30);
      const end = new Date(start.getTime() + estimate * 60000);
      let risk = "";
      if (end <= now) {
        risk = "你指定的准确时间已过，任务仍未完成。";
        addRisk(task.id, "exact-past", risk, task.title);
      }
      const travel = travelInfo(task, settings);
      if (travel) {
        const depart = new Date(start.getTime() - travel.total * 60000);
        if (depart < now) {
          const late = "建议出发时间已过，可能来不及。";
          risk = (risk + " " + late).trim();
          addRisk(task.id, "travel-late", late, task.title);
        }
        addTravel(task, travel, depart, start, risk);
        travelBusy.push([depart, start, task]);
        busy.push([depart, start]);
      }
      if (overlapsAny(start, end, fixedBusy)) {
        const message = "与固定日程冲突，时间已保持不动。";
        risk = (risk + " " + message).trim();
        addConflict(task.id, "", "exact-fixed", message, task.title, start, end);
      }
      exactEvents.forEach(([a, b, other]) => {
        if (start < b && end > a) {
          const message = "与「" + other.title + "」的准确时间重叠。";
          risk = (risk + " " + message).trim();
          addConflict(task.id, other.id, "exact-exact", message, task.title, new Date(Math.max(start, a)), new Date(Math.min(end, b)));
        }
      });
      const due = task.dueAt ? new Date(task.dueAt) : null;
      if (due && end > due) {
        const message = "准确安排结束时间晚于截止时间。";
        risk = (risk + " " + message).trim();
        addRisk(task.id, "deadline", message, task.title);
      }
      const block = decorate(makeBlock(task, start, end, "exact", "按你指定的时间", risk), travel, start);
      blocks.push(block);
      exactEvents.push([start, end, task]);
      busy.push([start, new Date(end.getTime() + settings.bufferMin * 60000)]);
    });

    tasks.filter((t) => t.status !== "done" && t.pinnedStart && !t.remindAt && !t.allDayDate).forEach((task) => {
      const pin = new Date(task.pinnedStart);
      if (pin > horizonStop) return;
      let start = pin;
      if (start < now && dateKey(start) === today) start = now;
      let end = new Date(start.getTime() + Math.max(5, Number(task.estimateMin) || 30) * 60000);
      const travel = travelInfo(task, settings);
      let risk = "";
      let depart = null;
      if (travel) {
        depart = new Date(start.getTime() - travel.total * 60000);
        addTravel(task, travel, depart, start, "");
        travelBusy.push([depart, start, task]);
        busy.push([depart, start]);
      }
      if (overlapsAny(start, end, fixedBusy)) {
        risk = "与固定日程冲突，请调整锁定时间。";
        addConflict(task.id, "", "pinned-fixed", risk, task.title, start, end);
      }
      if (overlapsAny(start, end, exactEvents.map(([a, b]) => [a, b]))) {
        risk = (risk + " 与准确时间任务冲突。").trim();
        addConflict(task.id, "", "pinned-exact", "与准确时间任务冲突。", task.title, start, end);
      }
      const block = decorate(makeBlock(task, start, end, "manual", "手动锁定", risk), travel, start);
      blocks.push(block);
      busy.push([start, new Date(end.getTime() + settings.bufferMin * 60000)]);
    });

    const pending = tasks.filter((t) => t.status !== "done" && !t.fixedStart && !t.startAt && !t.pinnedStart && !t.remindAt && !t.allDayDate && (t.dueAt || t.notBefore || t.day)).map((t) => {
      const due = t.dueAt ? new Date(t.dueAt) : null;
      const nb = t.notBefore ? new Date(t.notBefore) : null;
      const day = t.day || null;
      const anchor = due || nb;
      return { task: t, due, nb, day, anchor, priority: Number(t.priority) || 0, overdue: Boolean(due && due < now) };
    }).sort((a, b) => {
      if (a.overdue !== b.overdue) return a.overdue ? -1 : 1;
      if (a.due && b.due) return a.due - b.due;
      if (a.due) return -1;
      if (b.due) return 1;
      return a.anchor - b.anchor;
    });

    const days = [];
    for (let d = today; d <= horizonEnd; d = addDays(d, 1)) days.push(d);

    function findSlot(earliest, duration, deadline, travelTotal, onlyDay) {
      const durationMs = duration * 60000;
      for (const day of days) {
        if (onlyDay && day !== onlyDay) continue;
        if (parseKey(day) < new Date(earliest.getFullYear(), earliest.getMonth(), earliest.getDate())) continue;
        for (const [gs, ge] of freeGaps(workWindows(day, settings), busy)) {
          let start = new Date(Math.max(gs, earliest));
          if (travelTotal && dateKey(start) === today && start - travelTotal * 60000 < now) {
            start = new Date(now.getTime() + travelTotal * 60000);
          }
          start = ceilFive(start);
          if (start >= ge || start.getTime() + durationMs > ge.getTime()) continue;
          if (deadline && start.getTime() + durationMs > deadline.getTime()) continue;
          if (travelTotal && overlapsAny(new Date(start.getTime() - travelTotal * 60000), start, busy)) continue;
          return start;
        }
      }
      return null;
    }

    pending.forEach(({ task, due, nb, day }) => {
      const travel = travelInfo(task, settings);
      const estimate = Math.max(5, Math.min(720, Number(task.estimateMin) || 30));
      let earliest = nb && nb > now ? nb : now;
      if (day) {
        const dayStart = atTime(day, "00:00");
        if (dayStart > earliest) earliest = dayStart;
      }
      let start = findSlot(earliest, estimate, due, travel ? travel.total : 0, day);
      let late = false;
      if (!start) {
        start = findSlot(earliest, estimate, null, travel ? travel.total : 0, day);
        late = Boolean(start);
      }
      if (!start) {
        addRisk(task.id, "unscheduled", "未来时间不足，请缩短用时或调整工作时间。", task.title);
        return;
      }
      const end = new Date(start.getTime() + estimate * 60000);
      let risk = "";
      if (due && due < now) {
        risk = "截止时间已过，任务仍未完成。";
        addRisk(task.id, "overdue", risk, task.title);
      } else if (due && (late || end > due)) {
        risk = "按当前安排会晚于截止时间。";
        addRisk(task.id, "deadline", risk, task.title);
      }
      const depart = travel ? new Date(start.getTime() - travel.total * 60000) : null;
      if (travel) {
        addTravel(task, travel, depart, start, risk);
        travelBusy.push([depart, start, task]);
        busy.push([depart, start]);
      }
      const reason = due ? "截止 " + due.toLocaleString("zh-CN", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }) : "最早 " + (nb ? nb.toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" }) : "");
      const block = decorate(makeBlock(task, start, end, "auto", reason, risk), travel, start);
      blocks.push(block);
      busy.push([start, new Date(end.getTime() + settings.bufferMin * 60000)]);
    });

    travelBusy.forEach(([ts, te, task]) => {
      blocks.forEach((block) => {
        if (block.id === task.id && ["auto", "manual", "fixed"].includes(block.kind)) return;
        if (block.kind === "travel" && block.travelFor === task.id) return;
        if (block.kind === "exact" && block.id === task.id) return;
        const bs = new Date(block.start);
        const be = new Date(block.end);
        if (ts < be && te > bs) {
          addConflict(task.id, block.id || "", "travel-overlap", "去「" + task.location + "」的出行时间与「" + block.title + "」重叠。", task.title, new Date(Math.max(ts, bs)), new Date(Math.min(te, be)));
        }
      });
    });

    blocks.sort((a, b) => a.start.localeCompare(b.start));
    const dayMap = {};
    days.forEach((day) => {
      const windows = workWindows(day, settings);
      const nb = day === today ? now : null;
      let available = 0;
      windows.forEach(([a, b]) => {
        const left = nb ? new Date(Math.max(a, nb)) : a;
        if (b > left) available += Math.round((b - left) / 60000);
      });
      let fixedMin = 0;
      fixedBusy.forEach(([a, b]) => {
        const left = nb ? new Date(Math.max(a, nb)) : a;
        if (b > left) fixedMin += Math.round((b - left) / 60000);
      });
      available = Math.max(0, available - fixedMin);
      let scheduled = 0;
      blocks.filter((b) => b.date === day && ["auto", "manual", "exact", "travel"].includes(b.kind)).forEach((b) => {
        const a = new Date(b.start);
        const z = new Date(b.end);
        windows.forEach(([ws, we]) => {
          const left = Math.max(a, ws, nb || a);
          const right = Math.min(z, we);
          if (right > left) scheduled += Math.round((right - left) / 60000);
        });
      });
      dayMap[day] = {
        date: day,
        availableMin: available,
        scheduledMin: Math.min(available, scheduled),
        remainingMin: Math.max(0, available - scheduled),
        blockCount: blocks.filter((b) => b.date === day).length,
        isWorkday: true,
      };
    });

    tasks.filter((t) => t.allDayDate).forEach((task) => {
      const dayValue = String(task.allDayDate);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dayValue) || dayValue < today || dayValue > horizonEnd) return;
      allDays.push({ id: task.id, title: task.title || "纪念日", notes: task.notes || "", status: task.status || "todo", priority: Number(task.priority) || 0, project: task.project || "", allDayDate: dayValue, remindAt: task.remindAt || null });
    });
    tasks.filter((t) => t.remindAt).forEach((task) => {
      const at = new Date(task.remindAt);
      if (Number.isNaN(at.getTime()) || at > horizonStop) return;
      const lead = Math.max(0, Math.min(180, Number(task.remindLeadMin) || 0));
      reminders.push({
        id: task.id, title: task.title || "提醒", notes: task.notes || "", status: task.status || "todo",
        priority: Number(task.priority) || 0, project: task.project || "", location: task.location || "", allDayDate: task.allDayDate || null,
        remindAt: at.toISOString(), remindLeadMin: lead, leadAt: new Date(at.getTime() - lead * 60000).toISOString(),
      });
    });
    allDays.sort((a, b) => a.allDayDate.localeCompare(b.allDayDate));
    reminders.sort((a, b) => a.remindAt.localeCompare(b.remindAt));

    const active = tasks.filter((t) => t.status !== "done");
    const selectedDay = dayMap[selected] || { date: selected, availableMin: 0, scheduledMin: 0, remainingMin: 0, blockCount: 0, isWorkday: false };
    return {
      blocks,
      reminders,
      allDays,
      days: dayMap,
      risks,
      conflicts,
      selectedDate: selected,
      defaultDate,
      today,
      now: now.toISOString(),
      horizon: { start: today, end: horizonEnd },
      summary: {
        activeCount: active.length,
        doneCount: tasks.filter((t) => t.status === "done").length,
        scheduledCount: blocks.filter((b) => ["auto", "manual", "exact"].includes(b.kind)).length,
        travelCount: blocks.filter((b) => b.kind === "travel").length,
        riskCount: risks.length,
        conflictCount: conflicts.length,
        reminderCount: reminders.filter((item) => item.status !== "done").length,
        allDayCount: allDays.filter((item) => item.status !== "done").length,
        plannedMinutes: active.filter((t) => !t.fixedStart).reduce((sum, t) => sum + (Number(t.estimateMin) || 30), 0),
      },
      selectedDay,
    };
  }

  /* ---------- Chinese parser ---------- */

  const CN = { 零: 0, 〇: 0, 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
  const NUM = "(?:\\d{1,2}(?:\\.\\d+)?|[零〇一二两三四五六七八九十]{1,3})";
  const PERIOD = "(?:凌晨|清晨|早上|上午|中午|下午|傍晚|晚上|夜里|夜间)";
  const WEEKDAY = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 日: 0, 天: 0 };
  const MODES = { 步行: "walk", 走路: "walk", 骑行: "bike", 骑车: "bike", 公交: "transit", 地铁: "subway", 打车: "taxi", 开车: "car", 自驾: "car", 高铁: "train", 火车: "train", 飞机: "flight" };

  function cnNum(text) {
    text = String(text || "");
    if (/^\d+(\.\d+)?$/.test(text)) return Number(text);
    if (text === "十") return 10;
    if (text.includes("十")) {
      const [a, b] = text.split("十");
      return (a ? CN[a] || 0 : 1) * 10 + (b ? CN[b] || 0 : 0);
    }
    return CN[text] == null ? null : CN[text];
  }

  function applyPeriod(hour, period) {
    let assumption = "";
    if (!period) {
      if (hour >= 1 && hour <= 6) {
        assumption = "未说明上午/下午，默认按下午 " + hour + " 点处理。";
        hour += 12;
      }
      return { hour, nextDay: false, assumption };
    }
    if (period === "下午" || period === "傍晚") return { hour: hour < 12 ? hour + 12 : hour, nextDay: false, assumption };
    if (period === "晚上" || period === "夜里" || period === "夜间") {
      if (hour === 12) return { hour: 0, nextDay: true, assumption };
      return { hour: hour < 12 ? hour + 12 : hour, nextDay: false, assumption };
    }
    if (period === "中午") return { hour: hour >= 1 && hour <= 10 ? hour + 12 : hour, nextDay: false, assumption };
    if (period === "凌晨" && hour === 12) return { hour: 0, nextDay: false, assumption };
    return { hour, nextDay: false, assumption };
  }

  function extractTimes(text) {
    const out = [];
    const occupied = [];
    const overlap = (s, e) => occupied.some(([a, b]) => s < b && e > a);
    const add = (match, period, hour, minute, nextDay, assumption) => {
      if (overlap(match.index, match.index + match[0].length)) return;
      out.push({ start: match.index, end: match.index + match[0].length, hour, minute, period, nextDay, assumption, raw: match[0] });
      occupied.push([match.index, match.index + match[0].length]);
    };
    const diffRe = new RegExp("(" + PERIOD + ")?\\s*差\\s*(一刻|三刻|" + NUM + "\\s*分?)\\s*(" + NUM + ")\\s*[点时]", "g");
    for (const m of text.matchAll(diffRe)) {
      const period = m[1] || null;
      const diff = m[2] === "一刻" ? 15 : m[2] === "三刻" ? 45 : (cnNum(String(m[2]).replace(/分$/, "")) || 0);
      let base = (cnNum(m[3]) || 0) * 60 - diff;
      let hour = Math.floor(base / 60) % 24;
      let minute = base % 60;
      const applied = applyPeriod(hour, period);
      add(m, period, applied.hour, minute, applied.nextDay, applied.assumption);
    }
    const colonRe = new RegExp("(" + PERIOD + ")?\\s*(\\d{1,2})\\s*[:：]\\s*(\\d{2})", "g");
    for (const m of text.matchAll(colonRe)) {
      const period = m[1] || null;
      const applied = applyPeriod(Number(m[2]), period);
      add(m, period, applied.hour, Number(m[3]), applied.nextDay, applied.assumption);
    }
    const cnRe = new RegExp("(" + PERIOD + ")?\\s*(" + NUM + ")\\s*[点时](半|一刻|三刻|\\d{1,2}\\s*分?|[零〇一二两三四五六七八九十]{1,3}\\s*分?)?", "g");
    for (const m of text.matchAll(cnRe)) {
      const period = m[1] || null;
      const hour = cnNum(m[2]);
      if (hour == null) continue;
      const tail = (m[3] || "").trim();
      let minute = 0;
      if (tail === "半") minute = 30;
      else if (tail === "一刻") minute = 15;
      else if (tail === "三刻") minute = 45;
      else if (tail) minute = cnNum(tail.replace(/分$/, "")) || 0;
      const applied = applyPeriod(hour, period);
      add(m, period, applied.hour, minute, applied.nextDay, applied.assumption);
    }
    return out.sort((a, b) => a.start - b.start);
  }

  function parseQuickAdd(raw, nowInput) {
    const text = String(raw || "").trim();
    if (!text) throw new Error("请输入任务内容。");
    const now = nowInput ? new Date(nowInput) : new Date();
    let working = text;
    const spans = [];
    const assumptions = [];
    const maskSpans = (source, list) => {
      const chars = source.split("");
      list.forEach(([s, e]) => {
        for (let i = Math.max(0, s); i < Math.min(chars.length, e); i += 1) chars[i] = " ";
      });
      return chars.join("");
    };
    const removeSpans = (source, list) => {
      const chars = source.split("");
      list.slice().sort((a, b) => b[0] - a[0]).forEach(([s, e]) => {
        chars.splice(Math.max(0, s), Math.max(0, e - s));
      });
      return chars.join("");
    };

    let travelMode = "";
    let travelMinutes = null;
    const modeRe = new RegExp("(" + Object.keys(MODES).join("|") + ")\\s*(?:大约|大概|需要|要|约)?\\s*(" + NUM + ")\\s*(分钟|min|小时|h|钟头)", "i");
    let mm = working.match(modeRe);
    if (mm) {
      travelMode = MODES[mm[1]] || "other";
      const amount = cnNum(mm[2]) || 0;
      travelMinutes = /小时|钟头|h/i.test(mm[3]) ? Math.round(amount * 60) : Math.round(amount);
      spans.push([mm.index, mm.index + mm[0].length]);
      working = maskSpans(working, [[mm.index, mm.index + mm[0].length]]);
    }

    const date = parseDate(working, now);
    if (date.span) {
      spans.push(date.span);
      working = maskSpans(working, [date.span]);
    }

    const times = extractTimes(working);
    times.forEach((t) => spans.push([t.start, t.end]));
    working = maskSpans(working, times.map((t) => [t.start, t.end]));

    let estimate = 30;
    let hasEstimate = false;
    const durationPatterns = [
      [new RegExp("(" + NUM + ")\\s*个?\\s*半\\s*小时"), (m) => (cnNum(m[1]) + 0.5) * 60],
      [/半\s*个?\s*小时/, () => 30],
      [new RegExp("(" + NUM + ")\\s*个?\\s*(?:小时|钟头|h)", "i"), (m) => (cnNum(m[1]) || 0) * 60],
      [new RegExp("(" + NUM + ")\\s*(?:分钟|min|m)", "i"), (m) => cnNum(m[1]) || 0],
      [new RegExp("(" + NUM + ")\\s*刻钟"), (m) => (cnNum(m[1]) || 0) * 15],
    ];
    for (const [re, fn] of durationPatterns) {
      const m = working.match(re);
      if (m) {
        estimate = Math.max(5, Math.min(720, Math.round(fn(m))));
        hasEstimate = true;
        spans.push([m.index, m.index + m[0].length]);
        working = maskSpans(working, [[m.index, m.index + m[0].length]]);
        break;
      }
    }

    let priority = 1;
    const pm = working.match(/P([0-3])|(高优先级|中优先级|低优先级|紧急|加急)/i);
    if (pm) {
      priority = pm[1] != null ? Number(pm[1]) : /高|紧急|加急/.test(pm[2]) ? 0 : /低/.test(pm[2]) ? 3 : 1;
      spans.push([pm.index, pm.index + pm[0].length]);
      working = maskSpans(working, [[pm.index, pm.index + pm[0].length]]);
    }

    let location = "";
    const lm = working.match(/(?:地点|地址)\s*[:：]\s*([^，,。；;\n]{2,30})/) || working.match(/(?:去|在)\s*([\u4e00-\u9fa5A-Za-z0-9·\-]{2,12}?)(?=办|做|参加|开|见|取|买|交|看|面|$|[，,。；;])/);
    if (lm) {
      location = lm[1].trim();
      spans.push([lm.index, lm.index + lm[0].length]);
      working = maskSpans(working, [[lm.index, lm.index + lm[0].length]]);
    }

    let isRange = false;
    if (times.length >= 2) {
      const between = text.slice(times[0].end, times[1].start);
      if (/[到至~～—-]/.test(between)) isRange = true;
    }
    if (times.length >= 2 && times[1].period == null && times[0].period) {
      const applied = applyPeriod(times[1].hour % 12 || 12, times[0].period);
      times[1].hour = applied.hour;
      times[1].nextDay = times[1].nextDay || applied.nextDay;
      times[1].assumption = "";
    }
    times.forEach((t) => {
      if (t.period == null && date.period) {
        const applied = applyPeriod(t.hour % 12 || 12, date.period);
        t.hour = applied.hour;
        t.nextDay = t.nextDay || applied.nextDay;
      }
      if (t.assumption) assumptions.push(t.assumption);
    });

    const classify = (t) => {
      const near = text.slice(t.end, t.end + 5);
      const context = text.slice(Math.max(0, t.start - 6), t.start) + " " + near;
      if (/(前|之前|以前|截止|交|提交|完成|到达)/.test(near)) return "due";
      if (/(开始|起|出发|从)/.test(near)) return "start";
      if (/(开会|会议|上课|面试|预约|看病|聚餐|活动|培训|组会)/.test(context)) return "event";
      if (/(写|做|看|学|整理|准备|读|画|改|跑|运动|锻炼|健身|睡觉)/.test(near)) return "start";
      if (location) return "event";
      return "due";
    };
    const combine = (item, base) => {
      const value = atTime(base, pad(item.hour) + ":" + pad(item.minute));
      if (item.nextDay) value.setDate(value.getDate() + 1);
      return value;
    };
    const base = date.value ? dateKey(date.value) : dateKey(now);
    let dueAt = null;
    let notBefore = null;
    let startAt = null;
    let planDay = null;
    let remindAt = null;
    let remindLead = 0;
    let allDayDate = null;
    let fixedStart = null;
    let fixedEnd = null;

    if (times.length >= 2 && isRange) {
      fixedStart = combine(times[0], base);
      fixedEnd = combine(times[1], base);
      if (fixedEnd <= fixedStart) fixedEnd = new Date(fixedEnd.getTime() + 86400000);
      estimate = Math.max(5, Math.min(720, Math.round((fixedEnd - fixedStart) / 60000)));
      assumptions.push("带结束时间，已按固定日程处理。");
    } else if (times.length >= 2) {
      const firstRole = classify(times[0]);
      const secondRole = classify(times[1]);
      const first = combine(times[0], base);
      const second = combine(times[1], base);
      if (firstRole === "start" || secondRole === "due") {
        startAt = first;
        dueAt = second;
        if (dueAt <= startAt) dueAt = new Date(dueAt.getTime() + 86400000);
        assumptions.push("按你给的开始时间精确安排，并保留截止时间。");
      } else {
        dueAt = first;
        notBefore = second;
        assumptions.push("识别到两个时间，请确认开始和截止。");
      }
      if (!hasEstimate) assumptions.push("未说明用时，默认按 30 分钟计算。");
    } else if (times.length === 1) {
      const item = times[0];
      const role = classify(item);
      let value = combine(item, base);
      if (!date.value && value <= new Date(now.getTime() + 60000)) value = new Date(value.getTime() + 86400000);
      if (role === "start") {
        startAt = value;
        assumptions.push("按你给的开始时间精确安排。");
      } else if (role === "event") {
        fixedStart = value;
        fixedEnd = new Date(value.getTime() + (hasEstimate ? estimate : 60) * 60000);
        estimate = Math.round((fixedEnd - fixedStart) / 60000);
        assumptions.push("识别为固定日程，默认不移动。");
      } else {
        dueAt = value;
        assumptions.push("未说明开始时间，按截止时间处理。");
      }
      if (!hasEstimate && role !== "event") assumptions.push("未说明用时，默认按 30 分钟计算。");
    } else if (date.value) {
      const value = atTime(base, "23:59");
      dueAt = value;
      notBefore = atTime(base, "09:00");
      planDay = base;
      assumptions.push("未说明时间，按当天 09:00 后安排。");
    }

    const allDayCue = ["纪念日", "生日", "节日", "周年", "全天", "一整天"].some((word) => text.includes(word));
    if (allDayCue && date.value && times.length === 0) {
      allDayDate = dateKey(date.value);
      dueAt = null;
      notBefore = null;
      startAt = null;
      fixedStart = null;
      fixedEnd = null;
      planDay = null;
      estimate = 0;
      remindAt = atTime(allDayDate, "09:00");
      remindLead = 0;
      for (let i = assumptions.length - 1; i >= 0; i -= 1) {
        if (/未说明开始时间|未说明用时|未说明时间|按截止时间/.test(assumptions[i])) assumptions.splice(i, 1);
      }
      assumptions.push("识别为全天纪念日，当天 09:00 提醒。");
    }
    const reminderCue = ["提醒我", "提醒", "记得", "别忘了", "叫我", "到点"].some((word) => text.includes(word));
    if (reminderCue && times.length === 1) {
      const candidate = startAt || fixedStart || dueAt || notBefore;
      if (candidate) {
        remindAt = candidate;
        dueAt = null;
        notBefore = null;
        startAt = null;
        fixedStart = null;
        fixedEnd = null;
        planDay = null;
        estimate = 0;
        for (let i = assumptions.length - 1; i >= 0; i -= 1) {
          if (/未说明开始时间|未说明用时|未说明时间|按截止时间/.test(assumptions[i])) assumptions.splice(i, 1);
        }
        assumptions.push("识别为到点提醒，不占用时间段。");
        const leadMatch = text.match(/提前\s*(\d{1,3}|[零〇一二两三四五六七八九十]+)\s*分钟/);
        if (leadMatch) {
          const leadValue = /^\d+$/.test(leadMatch[1]) ? Number(leadMatch[1]) : cnNum(leadMatch[1]);
          remindLead = Math.max(0, Math.min(180, Number(leadValue) || 0));
        }
      }
    }

    let title = removeSpans(text, spans);
    title = title.replace(/[，,。；;：:\-—~～至]+/g, " ").replace(/(?:截止|之前|以前|开始|出发|从|预计|大约|大概|需要|耗时|用时|地点|地址)/g, " ");
    title = title.replace(/^\s*(?:之前|以前|前|去|到|在)\s*/, "").replace(/\s*完成\s*$/, "").replace(/(?:之前|以前|前)\s*$/, "").replace(/\s+/g, " ").trim();
    if (allDayDate) title = title.replace(/^是\s*/, "").trim();
    if (reminderCue) {
      title = title.replace(/^(?:请)?(?:提醒我|提醒|记得|别忘了|叫我|到点)\s*/, "").trim();
      title = title.replace(/提前\s*(?:\d{1,3}|[零〇一二两三四五六七八九十]+)\s*分钟\s*/, "").trim();
      title = title.replace(/^(?:请)?(?:提醒我|提醒|记得|别忘了|叫我|到点)\s*/, "").trim();
    }
    if (!title) title = location ? "前往" + location : "新任务";
    if (location) assumptions.push("地点识别为「" + location + "」。");
    if (travelMinutes) assumptions.push("出行用时 " + travelMinutes + " 分钟。");

    return {
      title,
      notes: "",
      status: "todo",
      priority,
      estimateMin: estimate,
      dueAt: dueAt ? dueAt.toISOString() : null,
      notBefore: notBefore ? notBefore.toISOString() : null,
      startAt: startAt ? startAt.toISOString() : null,
      day: planDay,
      remindAt: remindAt ? remindAt.toISOString() : null,
      remindLeadMin: remindLead,
      allDayDate,
      fixedStart: fixedStart ? fixedStart.toISOString() : null,
      fixedEnd: fixedEnd ? fixedEnd.toISOString() : null,
      pinnedStart: null,
      project: "",
      location,
      travelMode,
      travelMinutes,
      travelBufferMin: null,
      arriveEarlyMin: null,
      assumptions,
    };
  }

  function parseQuickAddMany(raw, nowInput) {
    const source = String(raw || "").trim();
    if (!source) throw new Error("请输入任务内容。");
    const now = nowInput ? new Date(nowInput) : new Date();
    const listRe = /((?:今天|今日|明天|明日|后天|大后天)(?:\s*(?:和|、|与|及|,|，|\/)\s*(?:今天|今日|明天|明日|后天|大后天))+)/;
    const match = source.match(listRe);
    if (!match) return [parseQuickAdd(source, now)];
    const tokens = [];
    for (const token of match[1].match(/今天|今日|明天|明日|后天|大后天/g) || []) {
      if (!tokens.includes(token)) tokens.push(token);
    }
    if (tokens.length < 2) return [parseQuickAdd(source, now)];
    return tokens.map((token) => {
      const variant = source.slice(0, match.index) + token + source.slice(match.index + match[0].length);
      const task = parseQuickAdd(variant, now);
      task.title = String(task.title || "").replace(/^都要?|^都/, "").trim() || task.title;
      if (!Array.isArray(task.assumptions)) task.assumptions = [];
      task.assumptions.unshift("识别为 " + tokens.length + " 天安排，已拆成独立任务。");
      return task;
    });
  }

  function addMonths(value, months) {
    const copy = new Date(value.getFullYear(), value.getMonth(), 1, 12, 0, 0, 0);
    copy.setMonth(copy.getMonth() + months);
    const maxDay = new Date(copy.getFullYear(), copy.getMonth() + 1, 0).getDate();
    copy.setDate(Math.min(value.getDate(), maxDay));
    return copy;
  }

  function parseRelativeDay(text, now) {
    const match = text.match(/(\d{1,3}|[零〇一二两三四五六七八九十]{1,3})\s*(天|日|周|个?星期|个月|月|年)后/);
    if (!match) return null;
    const raw = match[1];
    const amount = /^\d+$/.test(raw) ? Number(raw) : cnNum(raw);
    if (amount == null) return null;
    let value;
    if (match[2] === "天" || match[2] === "日") value = new Date(now.getFullYear(), now.getMonth(), now.getDate() + amount);
    else if (["周", "星期", "个星期"].includes(match[2])) value = new Date(now.getFullYear(), now.getMonth(), now.getDate() + amount * 7);
    else if (["个月", "月"].includes(match[2])) value = addMonths(now, amount);
    else value = addMonths(now, amount * 12);
    return { value, span: [match.index, match.index + match[0].length], period: null };
  }

  function parseDate(text, now) {
    const relative = parseRelativeDay(text, now);
    if (relative) return relative;
    let m = text.match(/(明早|明晚|今晚|今早)/);
    if (m) {
      const offset = m[1].startsWith("明") ? 1 : 0;
      const period = m[1].endsWith("早") ? "早上" : "晚上";
      return { value: new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset), span: [m.index, m.index + m[0].length], period };
    }
    m = text.match(/(大后天|后天|明天|明日|今天|今日)/);
    if (m) {
      const offset = { 今天: 0, 今日: 0, 明天: 1, 明日: 1, 后天: 2, 大后天: 3 }[m[1]];
      return { value: new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset), span: [m.index, m.index + m[0].length] };
    }
    m = text.match(/(下周|本周|这周|下星期|本星期|这星期|星期|周)([一二三四五六日天])/);
    if (m) {
      const target = WEEKDAY[m[2]];
      const offset = (target - 1 + 7) % 7;
      let value;
      if (m[1] === "下周" || m[1] === "下星期") {
        let untilMon = (8 - now.getDay()) % 7 || 7;
        value = new Date(now.getFullYear(), now.getMonth(), now.getDate() + untilMon + offset);
      } else if (["本周", "这周", "本星期", "这星期"].includes(m[1])) {
        const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
        value = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + offset);
      } else {
        const ahead = (target - now.getDay() + 7) % 7;
        value = new Date(now.getFullYear(), now.getMonth(), now.getDate() + ahead);
      }
      return { value, span: [m.index, m.index + m[0].length] };
    }
    m = text.match(new RegExp("(" + NUM + ")\\s*月\\s*(" + NUM + ")\\s*[日号]"));
    if (m) {
      const month = cnNum(m[1]);
      const day = cnNum(m[2]);
      let value = new Date(now.getFullYear(), month - 1, day);
      if (value < new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)) value = new Date(now.getFullYear() + 1, month - 1, day);
      return { value, span: [m.index, m.index + m[0].length] };
    }
    m = text.match(/(?<!\d)(\d{1,2})\s*\/\s*(\d{1,2})(?!\d)/);
    if (m) {
      let value = new Date(now.getFullYear(), Number(m[1]) - 1, Number(m[2]));
      if (value < new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)) value = new Date(now.getFullYear() + 1, Number(m[1]) - 1, Number(m[2]));
      return { value, span: [m.index, m.index + m[0].length] };
    }
    return { value: null, span: null };
  }

  window.MingJiEngine = {
    DEFAULT_SETTINGS,
    TRAVEL_LABELS,
    normalizeSettings,
    buildPlan,
    parseQuickAdd,
    parseQuickAddMany,
    travelBuffer,
    defaultPlanDate,
    dateKey,
    addDays,
    parseKey,
    atTime,
  };
})();
