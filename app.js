(() => {
  'use strict';

  const STORAGE_KEYS = {
    HISTORY: 'gym_pwa_history_v1',
    DRAFT_PREFIX: 'gym_pwa_draft_'
  };

  const SCHEDULE = window.GYM_SCHEDULE || {};
  const WEEK_ORDER = window.WEEK_DAY_ORDER || [1, 2, 3, 4, 5, 6, 0];

  // Trạng thái ứng dụng
  const state = {
    todayKey: getDateKey(new Date()),
    todayDay: new Date().getDay(),
    selectedDay: new Date().getDay(),
    activeTab: 'workout',
    history: [],
    drafts: {}, // cache theo `${dateKey}_${day}`
    timer: {
      active: false,
      endTime: 0,
      totalSeconds: 90,
      intervalId: null
    }
  };

  // DOM Elements
  const els = {
    headerDate: document.getElementById('header-date'),
    headerTitle: document.getElementById('header-title'),
    btnOpenTimer: document.getElementById('btn-open-timer'),
    headerTimerLabel: document.getElementById('header-timer-label'),
    weekStrip: document.getElementById('week-strip'),
    tabWorkout: document.getElementById('tab-workout'),
    tabHistory: document.getElementById('tab-history'),
    tabSettings: document.getElementById('tab-settings'),
    navBtns: document.querySelectorAll('.nav-btn'),
    restTimerBar: document.getElementById('rest-timer-bar'),
    restTimerDisplay: document.getElementById('rest-timer-display'),
    restTimerFill: document.getElementById('rest-timer-progress-fill'),
    btnTimerSkip: document.getElementById('btn-timer-skip'),
    modalBackdrop: document.getElementById('modal-backdrop'),
    modalTitle: document.getElementById('modal-title'),
    modalBody: document.getElementById('modal-body'),
    modalFooter: document.getElementById('modal-footer'),
    modalClose: document.getElementById('modal-close'),
    toast: document.getElementById('toast')
  };

  let toastTimeout = null;
  let audioCtx = null;

  // =========================================================
  // TIỆN ÍCH NGÀY THÁNG & FORMAT
  // =========================================================
  function getDateKey(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function formatVietnameseDate(date) {
    const dayObj = SCHEDULE[date.getDay()];
    const dayName = dayObj ? dayObj.fullLabel : 'Hôm nay';
    const d = String(date.getDate()).padStart(2, '0');
    const m = String(date.getMonth() + 1).padStart(2, '0');
    return `${dayName}, ${d}/${m}`;
  }

  function formatDateKeyShort(dateKey) {
    const parts = dateKey.split('-');
    if (parts.length !== 3) return dateKey;
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }

  function getMondayOfCurrentWeek() {
    const now = new Date();
    const day = now.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diff);
    monday.setHours(0, 0, 0, 0);
    return monday;
  }

  function formatDuration(minutes) {
    if (!minutes || minutes < 1) return '< 1 phút';
    if (minutes < 60) return `${minutes} phút`;
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return m ? `${h}g ${m}p` : `${h} giờ`;
  }

  function formatMMSS(totalSec) {
    const s = Math.max(0, Math.ceil(totalSec));
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.hidden = false;
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      els.toast.hidden = true;
    }, 2400);
  }

  // =========================================================
  // LƯU TRỮ LOCALSTORAGE
  // =========================================================
  function loadHistory() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.HISTORY);
      const parsed = raw ? JSON.parse(raw) : [];
      state.history = Array.isArray(parsed) ? parsed : [];
    } catch {
      state.history = [];
    }
  }

  function saveHistory() {
    try {
      localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(state.history));
    } catch {
      showToast('Không thể lưu dữ liệu (bộ nhớ đầy)');
    }
  }

  function cleanupOldDrafts() {
    const todayPrefix = STORAGE_KEYS.DRAFT_PREFIX + state.todayKey;
    try {
      const keysToRemove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(STORAGE_KEYS.DRAFT_PREFIX) && !k.startsWith(todayPrefix)) {
          keysToRemove.push(k);
        }
      }
      keysToRemove.forEach((k) => localStorage.removeItem(k));
    } catch {
      // Bỏ qua lỗi đọc storage
    }
  }

  function getDraftStorageKey(dayNum) {
    return `${STORAGE_KEYS.DRAFT_PREFIX}${state.todayKey}_day_${dayNum}`;
  }

  function getOrCreateDraft(dayNum) {
    const key = getDraftStorageKey(dayNum);
    if (state.drafts[key]) return state.drafts[key];

    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.exercises) {
          state.drafts[key] = parsed;
          return parsed;
        }
      }
    } catch {
      // Tạo mới nếu lỗi parse
    }

    const dayPlan = SCHEDULE[dayNum];
    const exercisesMap = {};
    if (dayPlan && Array.isArray(dayPlan.exercises)) {
      dayPlan.exercises.forEach((ex) => {
        const setsArr = [];
        const count = Math.max(1, ex.sets || 1);
        for (let i = 0; i < count; i++) {
          setsArr.push({ weight: '', reps: '', done: false });
        }
        exercisesMap[ex.id] = setsArr;
      });
    }

    const fresh = {
      dateKey: state.todayKey,
      scheduleDay: dayNum,
      startedAt: null,
      note: '',
      exercises: exercisesMap
    };
    state.drafts[key] = fresh;
    return fresh;
  }

  function saveDraft(dayNum) {
    const key = getDraftStorageKey(dayNum);
    const draft = state.drafts[key];
    if (!draft) return;
    try {
      localStorage.setItem(key, JSON.stringify(draft));
    } catch {
      // Bỏ qua
    }
  }

  function clearDraft(dayNum) {
    const key = getDraftStorageKey(dayNum);
    delete state.drafts[key];
    try {
      localStorage.removeItem(key);
    } catch {
      // Bỏ qua
    }
  }

  // =========================================================
  // TRA CỨU LỊCH SỬ & PROGRESSIVE OVERLOAD
  // =========================================================
  function getLastExercisePerf(exerciseId) {
    for (let i = 0; i < state.history.length; i++) {
      const session = state.history[i];
      if (!session.exercises) continue;
      const found = session.exercises.find((e) => e.id === exerciseId && e.sets && e.sets.some((s) => s.done));
      if (found) {
        return {
          dateKey: session.dateKey,
          sets: found.sets.filter((s) => s.done)
        };
      }
    }
    return null;
  }

  function getCompletedDaysThisWeek() {
    const monday = getMondayOfCurrentWeek();
    const mondayKey = getDateKey(monday);
    const doneSet = new Set();
    state.history.forEach((item) => {
      if (item.dateKey >= mondayKey) {
        doneSet.add(item.scheduleDay);
      }
    });
    return doneSet;
  }

  function isTodayCompleted() {
    return state.history.some((item) => item.dateKey === state.todayKey);
  }

  function findNextWorkoutDay(fromDay) {
    for (let offset = 1; offset <= 7; offset++) {
      const candidate = (fromDay + offset) % 7;
      if (SCHEDULE[candidate] && !SCHEDULE[candidate].isRestDay) {
        return SCHEDULE[candidate];
      }
    }
    return null;
  }

  function computeWorkoutStats(draft, dayPlan) {
    let completedSets = 0;
    let totalSets = 0;
    let totalVolume = 0;

    (dayPlan.exercises || []).forEach((ex) => {
      const sets = draft.exercises[ex.id] || [];
      sets.forEach((s) => {
        totalSets += 1;
        if (s.done) {
          completedSets += 1;
          if (ex.type === 'strength') {
            const w = parseFloat(String(s.weight).replace(',', '.')) || 0;
            const r = parseInt(s.reps, 10) || 0;
            totalVolume += w * r;
          }
        }
      });
    });

    const elapsedMin = draft.startedAt
      ? Math.max(1, Math.round((Date.now() - draft.startedAt) / 60000))
      : 0;

    return { completedSets, totalSets, totalVolume: Math.round(totalVolume), elapsedMin };
  }

  // =========================================================
  // ĐỒNG HỒ NGHỈ (DATE.NOW + WEB AUDIO API + VIBRATE)
  // =========================================================
  function playBeep() {
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      if (!audioCtx) audioCtx = new AudioContextClass();
      if (audioCtx.state === 'suspended') audioCtx.resume();

      const now = audioCtx.currentTime;
      [0, 0.22].forEach((offset) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, now + offset);
        gain.gain.setValueAtTime(0.001, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.18, now + offset + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.16);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.17);
      });
    } catch {
      // Bỏ qua nếu thiết bị chặn audio
    }
  }

  function startRestTimer(seconds) {
    const dur = Math.max(5, seconds || 90);
    state.timer.active = true;
    state.timer.totalSeconds = dur;
    state.timer.endTime = Date.now() + dur * 1000;

    els.restTimerBar.hidden = false;
    els.btnOpenTimer.classList.add('active');
    updateRestTimerUI();

    clearInterval(state.timer.intervalId);
    state.timer.intervalId = setInterval(tickRestTimer, 250);
  }

  function adjustRestTimer(deltaSec) {
    if (!state.timer.active) {
      startRestTimer(Math.max(15, 90 + deltaSec));
      return;
    }
    const remaining = Math.max(0, (state.timer.endTime - Date.now()) / 1000);
    const nextRem = Math.max(1, remaining + deltaSec);
    state.timer.endTime = Date.now() + nextRem * 1000;
    if (nextRem > state.timer.totalSeconds) {
      state.timer.totalSeconds = Math.ceil(nextRem);
    }
    updateRestTimerUI();
  }

  function stopRestTimer(silent = true) {
    state.timer.active = false;
    clearInterval(state.timer.intervalId);
    state.timer.intervalId = null;
    els.restTimerBar.hidden = true;
    els.btnOpenTimer.classList.remove('active');
    els.headerTimerLabel.textContent = 'Nghỉ';
    if (!silent) {
      playBeep();
      if (navigator.vibrate) {
        navigator.vibrate([180, 80, 180]);
      }
      showToast('Hết giờ nghỉ! Vào hiệp tiếp theo');
    }
  }

  function tickRestTimer() {
    if (!state.timer.active) return;
    const remaining = (state.timer.endTime - Date.now()) / 1000;
    if (remaining <= 0) {
      stopRestTimer(false);
      return;
    }
    updateRestTimerUI();
  }

  function updateRestTimerUI() {
    const remaining = Math.max(0, (state.timer.endTime - Date.now()) / 1000);
    const formatted = formatMMSS(remaining);
    els.restTimerDisplay.textContent = formatted;
    els.headerTimerLabel.textContent = formatted;
    const pct = Math.min(100, Math.max(0, (remaining / state.timer.totalSeconds) * 100));
    els.restTimerFill.style.width = `${pct}%`;
  }

  // =========================================================
  // RENDER GIAO DIỆN
  // =========================================================
  function renderHeader() {
    els.headerDate.textContent = formatVietnameseDate(new Date());
    if (state.activeTab === 'workout') {
      const plan = SCHEDULE[state.selectedDay];
      els.headerTitle.textContent = plan ? plan.name : 'Lịch Tập Gym';
      els.weekStrip.hidden = false;
      renderWeekStrip();
    } else if (state.activeTab === 'history') {
      els.headerTitle.textContent = 'Lịch Sử & Tiến Độ';
      els.weekStrip.hidden = true;
    } else {
      els.headerTitle.textContent = 'Cài Đặt & Sao Lưu';
      els.weekStrip.hidden = true;
    }
  }

  function renderWeekStrip() {
    const doneDays = getCompletedDaysThisWeek();
    els.weekStrip.innerHTML = WEEK_ORDER.map((dayNum) => {
      const plan = SCHEDULE[dayNum];
      if (!plan) return '';
      const isToday = dayNum === state.todayDay;
      const isSelected = dayNum === state.selectedDay;
      const isDone = doneDays.has(dayNum);
      const classes = [
        'day-pill',
        isToday ? 'is-today' : '',
        isSelected ? 'is-selected' : '',
        plan.isRestDay ? 'is-rest' : ''
      ]
        .filter(Boolean)
        .join(' ');

      return `
        <button type="button" class="${classes}" data-select-day="${dayNum}" aria-label="${plan.fullLabel}">
          <span>${plan.shortLabel}</span>
          <span class="day-pill-dots">
            ${isToday ? '<span class="day-dot today-dot" title="Hôm nay"></span>' : ''}
            ${isDone ? '<span class="day-dot done-dot" title="Đã hoàn thành tuần này"></span>' : ''}
          </span>
        </button>
      `;
    }).join('');
  }

  function renderWorkoutTab() {
    const dayPlan = SCHEDULE[state.selectedDay];
    if (!dayPlan) {
      els.tabWorkout.innerHTML = '<div class="empty-state">Không có dữ liệu lịch tập.</div>';
      return;
    }

    const isMakeup = state.selectedDay !== state.todayDay;
    const todayDone = isTodayCompleted();
    let html = '';

    // Thông báo đang xem ngày khác (tập bù)
    if (isMakeup) {
      html += `
        <div class="notice-banner">
          <span>Đang xem lịch <strong>${escapeHtml(dayPlan.fullLabel)}</strong> — tập bù / xem trước</span>
          <button type="button" class="notice-link-btn" id="btn-back-today">Về hôm nay</button>
        </div>
      `;
    } else if (todayDone) {
      html += `
        <div class="notice-banner done-banner">
          <span>Bạn đã hoàn thành buổi tập hôm nay!</span>
          <button type="button" class="notice-link-btn" data-jump-tab="history">Xem lịch sử</button>
        </div>
      `;
    }

    // Giao diện Ngày Nghỉ (Rest Day)
    if (dayPlan.isRestDay) {
      const nextDay = findNextWorkoutDay(state.selectedDay);
      html += `
        <div class="rest-card">
          <div class="rest-icon">
            <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
            </svg>
          </div>
          <h2 class="rest-title">${escapeHtml(dayPlan.name)}</h2>
          <p class="rest-activity">${escapeHtml(dayPlan.restActivity || 'Nghỉ phục hồi')}</p>
          <p class="rest-note">${escapeHtml(dayPlan.restNote || '')}</p>
          <button type="button" id="btn-pick-makeup" class="btn-secondary">Chọn buổi tập bù</button>
        </div>
      `;

      if (nextDay) {
        const listItems = (nextDay.exercises || [])
          .map((ex) => `<li><strong>${escapeHtml(ex.name)}</strong> — ${escapeHtml(ex.target)}</li>`)
          .join('');
        html += `
          <div class="next-preview">
            <h3>Buổi tập kế tiếp: ${escapeHtml(nextDay.fullLabel)} — ${escapeHtml(nextDay.name)}</h3>
            <ul>${listItems}</ul>
          </div>
        `;
      }

      els.tabWorkout.innerHTML = html;
      return;
    }

    // Giao diện Ngày Tập
    const draft = getOrCreateDraft(state.selectedDay);
    const stats = computeWorkoutStats(draft, dayPlan);
    const pct = stats.totalSets ? Math.round((stats.completedSets / stats.totalSets) * 100) : 0;

    html += `
      <div class="session-hero">
        <div class="session-hero-top">
          <div>
            <h2 class="session-name">${escapeHtml(dayPlan.name)}</h2>
            <p class="session-sub">${escapeHtml(dayPlan.subtitle || '')}</p>
          </div>
          <span class="session-badge">${escapeHtml(dayPlan.fullLabel)}</span>
        </div>
        <div class="session-progress-wrap">
          <div class="session-progress-meta">
            <span>Tiến độ: ${stats.completedSets}/${stats.totalSets} hiệp</span>
            <span>${pct}%</span>
          </div>
          <div class="progress-bar">
            <div class="progress-fill" style="width:${pct}%"></div>
          </div>
        </div>
      </div>
    `;

    // Danh sách bài tập
    dayPlan.exercises.forEach((ex, exIdx) => {
      const sets = draft.exercises[ex.id] || [];
      const allDone = sets.length > 0 && sets.every((s) => s.done);
      const lastPerf = ex.type === 'strength' || ex.type === 'timed' ? getLastExercisePerf(ex.id) : null;

      let lastPerfHtml = '';
      if (lastPerf && lastPerf.sets.length > 0) {
        const summary = lastPerf.sets
          .map((s) => {
            if (ex.type === 'timed') {
              return s.weight ? `${s.weight}kg×${s.reps || 0}s` : `${s.reps || 0}s`;
            }
            return `${s.weight || 0}kg×${s.reps || 0}`;
          })
          .join(' • ');
        lastPerfHtml = `<div class="last-perf">Lần trước (${formatDateKeyShort(lastPerf.dateKey)}): <strong>${escapeHtml(summary)}</strong></div>`;
      }

      let setsHtml = '';
      if (ex.type === 'warmup' || ex.type === 'cardio') {
        const s = sets[0] || { done: false };
        setsHtml = `
          <div class="sets-list">
            <div class="set-row simple-row ${s.done ? 'is-done' : ''}">
              <div class="simple-label">${ex.type === 'warmup' ? 'Hoàn thành khởi động' : 'Hoàn thành bài cardio'} (${escapeHtml(ex.target)})</div>
              <button type="button" class="set-check-btn ${s.done ? 'is-done' : ''}" data-action="toggle-set" data-ex="${ex.id}" data-idx="0" aria-label="Đánh dấu hoàn thành">
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
              </button>
            </div>
          </div>
        `;
      } else {
        const repColLabel = ex.type === 'timed' ? 'Giây' : 'Rep';
        const rowsHtml = sets
          .map((s, idx) => {
            const prevSet = lastPerf && lastPerf.sets[idx] ? lastPerf.sets[idx] : null;
            const wPh = prevSet && prevSet.weight ? prevSet.weight : 'kg';
            const rPh = prevSet && prevSet.reps ? prevSet.reps : (ex.type === 'timed' ? 'giây' : 'rep');
            return `
              <div class="set-row ${s.done ? 'is-done' : ''}">
                <div class="set-index">${idx + 1}</div>
                <input
                  type="text"
                  inputmode="decimal"
                  class="set-input"
                  placeholder="${escapeHtml(wPh)}"
                  value="${escapeHtml(s.weight)}"
                  data-action="input-weight"
                  data-ex="${ex.id}"
                  data-idx="${idx}"
                  aria-label="Mức tạ hiệp ${idx + 1}"
                >
                <input
                  type="text"
                  inputmode="numeric"
                  class="set-input"
                  placeholder="${escapeHtml(rPh)}"
                  value="${escapeHtml(s.reps)}"
                  data-action="input-reps"
                  data-ex="${ex.id}"
                  data-idx="${idx}"
                  aria-label="${repColLabel} hiệp ${idx + 1}"
                >
                <button
                  type="button"
                  class="set-check-btn ${s.done ? 'is-done' : ''}"
                  data-action="toggle-set"
                  data-ex="${ex.id}"
                  data-idx="${idx}"
                  aria-label="Hoàn thành hiệp ${idx + 1}"
                >
                  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                </button>
              </div>
            `;
          })
          .join('');

        setsHtml = `
          <div class="sets-list">
            <div class="sets-header">
              <span>Hiệp</span>
              <span>Tạ (kg)</span>
              <span>${repColLabel}</span>
              <span>Xong</span>
            </div>
            ${rowsHtml}
          </div>
          <div class="exercise-footer">
            <button type="button" class="btn-add-set" data-action="add-set" data-ex="${ex.id}">+ Thêm 1 hiệp</button>
          </div>
        `;
      }

      html += `
        <article class="exercise-card float-in ${allDone ? 'all-done' : ''}" style="--i:${exIdx + 1}">
          <div class="exercise-head">
            <h3 class="exercise-name">${escapeHtml(ex.name)}</h3>
          </div>
          <div class="exercise-meta">
            <span class="meta-chip accent">Mục tiêu: ${escapeHtml(ex.target)}</span>
            ${ex.restLabel && ex.restLabel !== '—' ? `<span class="meta-chip">Nghỉ: ${escapeHtml(ex.restLabel)}</span>` : ''}
          </div>
          ${ex.note ? `<p class="exercise-note">${escapeHtml(ex.note)}</p>` : ''}
          ${lastPerfHtml}
          ${setsHtml}
        </article>
      `;
    });

    // Ghi chú buổi tập & Nút hoàn thành
    html += `
      <div class="note-card">
        <label for="session-note-input">Ghi chú buổi tập hôm nay</label>
        <textarea id="session-note-input" class="note-textarea" placeholder="Cảm nhận cơ, mức năng lượng, lưu ý cho buổi sau...">${escapeHtml(draft.note)}</textarea>
      </div>
      <button type="button" id="btn-finish-workout" class="btn-primary">
        Hoàn thành buổi tập
      </button>
    `;

    els.tabWorkout.innerHTML = html;
  }

  function renderHistoryTab() {
    const doneThisWeek = getCompletedDaysThisWeek().size;
    const totalSessions = state.history.length;

    // Tính chuỗi ngày tập gần nhất (số tuần liên tiếp hoặc số buổi)
    const prMap = {};
    state.history.forEach((session) => {
      (session.exercises || []).forEach((ex) => {
        if (ex.type !== 'strength') return;
        (ex.sets || []).forEach((s) => {
          if (!s.done) return;
          const w = parseFloat(String(s.weight).replace(',', '.')) || 0;
          if (w > 0) {
            if (!prMap[ex.id] || w > prMap[ex.id].weight) {
              prMap[ex.id] = { name: ex.name, weight: w, reps: s.reps || '' };
            }
          }
        });
      });
    });

    const prEntries = Object.values(prMap).sort((a, b) => b.weight - a.weight);

    let html = `
      <div class="stats-grid">
        <div class="stat-card">
          <span class="stat-value">${doneThisWeek}/4</span>
          <span class="stat-label">Tuần này</span>
        </div>
        <div class="stat-card">
          <span class="stat-value">${totalSessions}</span>
          <span class="stat-label">Tổng buổi</span>
        </div>
        <div class="stat-card">
          <span class="stat-value">${prEntries.length}</span>
          <span class="stat-label">Bài có PR</span>
        </div>
      </div>
    `;

    html += '<h3 class="section-heading">Các buổi đã tập</h3>';
    if (state.history.length === 0) {
      html += '<div class="empty-state">Chưa có buổi tập nào được lưu. Hoàn thành buổi đầu tiên để bắt đầu theo dõi!</div>';
    } else {
      html += state.history
        .map((item, idx) => {
          const dayObj = SCHEDULE[item.scheduleDay];
          const dayLabel = dayObj ? dayObj.fullLabel : '';
          return `
            <button type="button" class="history-card float-in" style="--i:${idx}" data-open-history="${item.id}">
              <div>
                <h4 class="history-card-title">${escapeHtml(item.sessionName)}</h4>
                <p class="history-card-meta">${escapeHtml(dayLabel)} • ${formatDateKeyShort(item.dateKey)} • ${formatDuration(item.durationMin)} • ${item.totalVolume || 0} kg</p>
              </div>
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>
            </button>
          `;
        })
        .join('');
    }

    html += '<h3 class="section-heading">Mức tạ cao nhất (PR)</h3>';
    if (prEntries.length === 0) {
      html += '<div class="empty-state">Chưa có dữ liệu tạ. Hãy nhập số kg và đánh dấu hoàn thành hiệp!</div>';
    } else {
      html += `
        <div class="pr-list">
          ${prEntries
            .map(
              (pr) => `
              <div class="pr-row">
                <span>${escapeHtml(pr.name)}</span>
                <span class="pr-weight">${pr.weight} kg${pr.reps ? ` × ${escapeHtml(pr.reps)}` : ''}</span>
              </div>
            `
            )
            .join('')}
        </div>
      `;
    }

    els.tabHistory.innerHTML = html;
  }

  function renderSettingsTab() {
    els.tabSettings.innerHTML = `
      <div class="settings-card">
        <h3>Sao lưu & Khôi phục dữ liệu</h3>
        <p class="settings-desc">Dữ liệu được lưu hoàn toàn offline trên máy của bạn. Hãy xuất file sao lưu định kỳ để phòng khi đổi điện thoại hoặc xóa bộ nhớ trình duyệt.</p>
        <button type="button" id="btn-export-json" class="btn-primary">Xuất dữ liệu sao lưu (.json)</button>
        <button type="button" id="btn-import-json" class="btn-secondary">Khôi phục dữ liệu (.json)</button>
        <input type="file" id="import-file-input" accept="application/json,.json" hidden>
      </div>

      <div class="settings-card">
        <h3>Thông tin ứng dụng</h3>
        <p class="settings-desc">Chế độ: <strong>Offline 100% (PWA)</strong><br>Số buổi đã lưu: <strong>${state.history.length}</strong><br>Để chỉnh sửa lịch tập, sửa trực tiếp file <code>schedule.js</code>.</p>
        <button type="button" id="btn-reset-draft" class="btn-secondary">Đặt lại tiến độ đang tập dở hôm nay</button>
        <button type="button" id="btn-clear-all" class="btn-danger">Xóa toàn bộ lịch sử tập</button>
      </div>
    `;
  }

  function renderAll() {
    renderHeader();
    if (state.activeTab === 'workout') renderWorkoutTab();
    if (state.activeTab === 'history') renderHistoryTab();
    if (state.activeTab === 'settings') renderSettingsTab();
  }

  // =========================================================
  // MODAL HELPERS
  // =========================================================
  function openModal(title, bodyHtml, footerHtml) {
    els.modalTitle.textContent = title;
    els.modalBody.innerHTML = bodyHtml;
    els.modalFooter.innerHTML = footerHtml;
    els.modalBackdrop.hidden = false;
  }

  function closeModal() {
    els.modalBackdrop.hidden = true;
  }

  function openFinishWorkoutModal() {
    const dayPlan = SCHEDULE[state.selectedDay];
    const draft = getOrCreateDraft(state.selectedDay);
    const stats = computeWorkoutStats(draft, dayPlan);

    if (stats.completedSets === 0) {
      showToast('Hãy tick hoàn thành ít nhất 1 hiệp trước khi lưu');
      return;
    }

    const bodyHtml = `
      <div class="summary-grid">
        <div class="summary-box">
          <strong>${stats.completedSets}/${stats.totalSets}</strong>
          <span>Hiệp hoàn thành</span>
        </div>
        <div class="summary-box">
          <strong>${stats.totalVolume} kg</strong>
          <span>Tổng khối lượng (Volume)</span>
        </div>
        <div class="summary-box">
          <strong>${formatDuration(stats.elapsedMin)}</strong>
          <span>Thời gian tập</span>
        </div>
        <div class="summary-box">
          <strong>${escapeHtml(dayPlan.fullLabel)}</strong>
          <span>${escapeHtml(dayPlan.name)}</span>
        </div>
      </div>
      <p style="margin:0;color:var(--text-muted);font-size:0.88rem;">Xác nhận lưu buổi tập này vào lịch sử?</p>
    `;

    const footerHtml = `
      <button type="button" id="btn-confirm-finish" class="btn-primary">Lưu vào lịch sử</button>
      <button type="button" id="btn-cancel-modal" class="btn-secondary">Quay lại tập tiếp</button>
    `;

    openModal('Hoàn thành buổi tập', bodyHtml, footerHtml);

    document.getElementById('btn-confirm-finish').addEventListener('click', () => {
      const record = {
        id: 'w_' + Date.now(),
        dateKey: state.todayKey,
        scheduleDay: state.selectedDay,
        sessionName: dayPlan.name,
        durationMin: stats.elapsedMin,
        totalVolume: stats.totalVolume,
        completedSets: stats.completedSets,
        note: draft.note || '',
        exercises: dayPlan.exercises.map((ex) => ({
          id: ex.id,
          name: ex.name,
          type: ex.type,
          sets: (draft.exercises[ex.id] || []).map((s) => ({
            weight: s.weight,
            reps: s.reps,
            done: Boolean(s.done)
          }))
        }))
      };

      state.history.unshift(record);
      saveHistory();
      clearDraft(state.selectedDay);
      stopRestTimer(true);
      closeModal();
      showToast('Đã lưu buổi tập thành công!');
      renderAll();
    });

    document.getElementById('btn-cancel-modal').addEventListener('click', closeModal);
  }

  function openHistoryDetailModal(recordId) {
    const rec = state.history.find((h) => h.id === recordId);
    if (!rec) return;

    const exHtml = (rec.exercises || [])
      .map((ex) => {
        const doneSets = (ex.sets || []).filter((s) => s.done);
        if (doneSets.length === 0) return '';
        let detail = '';
        if (ex.type === 'warmup' || ex.type === 'cardio') {
          detail = 'Đã hoàn thành';
        } else if (ex.type === 'timed') {
          detail = doneSets
            .map((s, i) => `H${i + 1}: ${s.weight ? s.weight + 'kg × ' : ''}${s.reps || 0}s`)
            .join(' • ');
        } else {
          detail = doneSets
            .map((s, i) => `H${i + 1}: ${s.weight || 0}kg × ${s.reps || 0}`)
            .join(' • ');
        }
        return `
          <div class="detail-ex">
            <div class="detail-ex-name">${escapeHtml(ex.name)}</div>
            <div class="detail-ex-sets">${escapeHtml(detail)}</div>
          </div>
        `;
      })
      .join('');

    const bodyHtml = `
      <div class="summary-grid">
        <div class="summary-box">
          <strong>${formatDuration(rec.durationMin)}</strong>
          <span>Thời gian</span>
        </div>
        <div class="summary-box">
          <strong>${rec.totalVolume || 0} kg</strong>
          <span>Tổng volume</span>
        </div>
      </div>
      ${rec.note ? `<p style="margin:0 0 10px;padding:8px 10px;background:var(--bg);border-radius:8px;font-size:0.86rem;"><strong>Ghi chú:</strong> ${escapeHtml(rec.note)}</p>` : ''}
      ${exHtml || '<p style="color:var(--text-muted)">Không có chi tiết bài tập.</p>'}
    `;

    const footerHtml = `
      <button type="button" id="btn-delete-history" class="btn-danger">Xóa bản ghi này</button>
      <button type="button" id="btn-close-detail" class="btn-secondary">Đóng</button>
    `;

    openModal(`${rec.sessionName} (${formatDateKeyShort(rec.dateKey)})`, bodyHtml, footerHtml);

    document.getElementById('btn-delete-history').addEventListener('click', () => {
      if (!confirm('Bạn chắc chắn muốn xóa buổi tập này khỏi lịch sử?')) return;
      state.history = state.history.filter((h) => h.id !== recordId);
      saveHistory();
      closeModal();
      showToast('Đã xóa bản ghi');
      renderAll();
    });

    document.getElementById('btn-close-detail').addEventListener('click', closeModal);
  }

  function openMakeupPickerModal() {
    const workoutDays = WEEK_ORDER.map((d) => SCHEDULE[d]).filter((p) => p && !p.isRestDay);
    const bodyHtml = workoutDays
      .map(
        (p) => `
        <button type="button" class="history-card" data-pick-day="${p.day}">
          <div>
            <h4 class="history-card-title">${escapeHtml(p.fullLabel)} — ${escapeHtml(p.name)}</h4>
            <p class="history-card-meta">${escapeHtml(p.subtitle || '')}</p>
          </div>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"></polyline></svg>
        </button>
      `
      )
      .join('');

    openModal('Chọn buổi tập bù', bodyHtml, '<button type="button" id="btn-cancel-makeup" class="btn-secondary">Đóng</button>');

    els.modalBody.querySelectorAll('[data-pick-day]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.selectedDay = Number(btn.dataset.pickDay);
        closeModal();
        renderAll();
      });
    });
    document.getElementById('btn-cancel-makeup').addEventListener('click', closeModal);
  }

  // =========================================================
  // SAO LƯU & KHÔI PHỤC JSON
  // =========================================================
  function exportBackupJson() {
    const payload = {
      app: 'gym-tracker-pwa',
      version: 1,
      exportedAt: new Date().toISOString(),
      history: state.history
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lich-tap-backup-${state.todayKey}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Đã tải file sao lưu .json');
  }

  function handleImportFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        const importedHistory = Array.isArray(parsed) ? parsed : parsed.history;
        if (!Array.isArray(importedHistory)) {
          showToast('File sao lưu không hợp lệ');
          return;
        }
        if (!confirm(`Khôi phục ${importedHistory.length} buổi tập? Dữ liệu hiện tại sẽ được thay thế.`)) {
          return;
        }
        state.history = importedHistory;
        saveHistory();
        showToast('Khôi phục dữ liệu thành công!');
        renderAll();
      } catch {
        showToast('Lỗi đọc file JSON');
      }
    };
    reader.readAsText(file);
  }

  // =========================================================
  // GẮN SỰ KIỆN
  // =========================================================
  function switchTab(tabName) {
    state.activeTab = tabName;
    els.tabWorkout.hidden = tabName !== 'workout';
    els.tabHistory.hidden = tabName !== 'history';
    els.tabSettings.hidden = tabName !== 'settings';
    els.navBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tabName);
    });
    renderAll();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function bindEvents() {
    // Bottom nav
    els.navBtns.forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    // Header timer button
    els.btnOpenTimer.addEventListener('click', () => {
      if (state.timer.active) {
        els.restTimerBar.hidden = !els.restTimerBar.hidden;
      } else {
        startRestTimer(90);
      }
    });

    // Rest timer controls
    els.restTimerBar.addEventListener('click', (e) => {
      const deltaBtn = e.target.closest('[data-timer-delta]');
      if (deltaBtn) {
        adjustRestTimer(Number(deltaBtn.dataset.timerDelta));
        return;
      }
      const setBtn = e.target.closest('[data-timer-set]');
      if (setBtn) {
        startRestTimer(Number(setBtn.dataset.timerSet));
        return;
      }
    });
    els.btnTimerSkip.addEventListener('click', () => stopRestTimer(true));

    // Week strip day selection
    els.weekStrip.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-select-day]');
      if (!btn) return;
      state.selectedDay = Number(btn.dataset.selectDay);
      renderAll();
    });

    // Workout tab delegated events
    els.tabWorkout.addEventListener('click', (e) => {
      if (e.target.closest('#btn-back-today')) {
        state.selectedDay = state.todayDay;
        renderAll();
        return;
      }
      if (e.target.closest('[data-jump-tab="history"]')) {
        switchTab('history');
        return;
      }
      if (e.target.closest('#btn-pick-makeup')) {
        openMakeupPickerModal();
        return;
      }
      if (e.target.closest('#btn-finish-workout')) {
        openFinishWorkoutModal();
        return;
      }

      const addSetBtn = e.target.closest('[data-action="add-set"]');
      if (addSetBtn) {
        const exId = addSetBtn.dataset.ex;
        const draft = getOrCreateDraft(state.selectedDay);
        if (!draft.exercises[exId]) draft.exercises[exId] = [];
        const prev = draft.exercises[exId][draft.exercises[exId].length - 1];
        draft.exercises[exId].push({
          weight: prev ? prev.weight : '',
          reps: prev ? prev.reps : '',
          done: false
        });
        saveDraft(state.selectedDay);
        renderWorkoutTab();
        return;
      }

      const toggleBtn = e.target.closest('[data-action="toggle-set"]');
      if (toggleBtn) {
        const exId = toggleBtn.dataset.ex;
        const idx = Number(toggleBtn.dataset.idx);
        const draft = getOrCreateDraft(state.selectedDay);
        const dayPlan = SCHEDULE[state.selectedDay];
        const ex = (dayPlan.exercises || []).find((item) => item.id === exId);
        const setObj = draft.exercises[exId] && draft.exercises[exId][idx];
        if (!setObj) return;

        if (!draft.startedAt) draft.startedAt = Date.now();
        setObj.done = !setObj.done;
        saveDraft(state.selectedDay);

        // Tự bật đồng hồ nghỉ khi tick hoàn thành hiệp
        if (setObj.done && ex && (ex.type === 'strength' || ex.type === 'timed')) {
          startRestTimer(ex.restSeconds || 90);
        }

        renderWorkoutTab();
      }
    });

    els.tabWorkout.addEventListener('input', (e) => {
      const target = e.target;
      if (target.id === 'session-note-input') {
        const draft = getOrCreateDraft(state.selectedDay);
        draft.note = target.value;
        saveDraft(state.selectedDay);
        return;
      }

      const action = target.dataset.action;
      if (action === 'input-weight' || action === 'input-reps') {
        const exId = target.dataset.ex;
        const idx = Number(target.dataset.idx);
        const draft = getOrCreateDraft(state.selectedDay);
        if (!draft.startedAt) draft.startedAt = Date.now();
        if (draft.exercises[exId] && draft.exercises[exId][idx]) {
          if (action === 'input-weight') {
            draft.exercises[exId][idx].weight = target.value;
          } else {
            draft.exercises[exId][idx].reps = target.value;
          }
          saveDraft(state.selectedDay);
        }
      }
    });

    // History tab delegated events
    els.tabHistory.addEventListener('click', (e) => {
      const card = e.target.closest('[data-open-history]');
      if (card) {
        openHistoryDetailModal(card.dataset.openHistory);
      }
    });

    // Settings tab delegated events
    els.tabSettings.addEventListener('click', (e) => {
      if (e.target.closest('#btn-export-json')) {
        exportBackupJson();
        return;
      }
      if (e.target.closest('#btn-import-json')) {
        const input = document.getElementById('import-file-input');
        if (input) input.click();
        return;
      }
      if (e.target.closest('#btn-reset-draft')) {
        if (confirm('Xóa tiến độ đang tập dở của buổi hiện tại?')) {
          clearDraft(state.selectedDay);
          showToast('Đã đặt lại buổi tập hiện tại');
          renderAll();
        }
        return;
      }
      if (e.target.closest('#btn-clear-all')) {
        if (confirm('Xóa toàn bộ lịch sử tập? Hành động này không thể hoàn tác!')) {
          state.history = [];
          saveHistory();
          showToast('Đã xóa toàn bộ lịch sử');
          renderAll();
        }
      }
    });

    els.tabSettings.addEventListener('change', (e) => {
      if (e.target.id === 'import-file-input') {
        handleImportFile(e.target.files[0]);
        e.target.value = '';
      }
    });

    // Modal close
    els.modalClose.addEventListener('click', closeModal);
    els.modalBackdrop.addEventListener('click', (e) => {
      if (e.target === els.modalBackdrop) closeModal();
    });

    // Tự kiểm tra sang ngày mới & cập nhật đồng hồ nghỉ khi mở lại app
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        const now = new Date();
        const newKey = getDateKey(now);
        if (newKey !== state.todayKey) {
          state.todayKey = newKey;
          state.todayDay = now.getDay();
          state.selectedDay = state.todayDay;
          cleanupOldDrafts();
          renderAll();
        }
        if (state.timer.active) {
          tickRestTimer();
        }
      }
    });
  }

  // =========================================================
  // ĐĂNG KÝ SERVICE WORKER (OFFLINE 100%)
  // =========================================================
  function registerServiceWorker() {
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(() => {
          // Bỏ qua khi mở trực tiếp bằng file://
        });
      });
    }
  }

  // Khởi chạy
  function init() {
    loadHistory();
    cleanupOldDrafts();
    bindEvents();
    renderAll();
    registerServiceWorker();
  }

  init();
})();
