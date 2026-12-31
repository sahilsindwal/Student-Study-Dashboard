
  window.addEventListener('error', (ev) => {
    try {
      const el = document.getElementById('reminderTasksStatus');
      if (el && !el.textContent) el.textContent = '';
    } catch {}
  });

(() => {
  const STORAGE_KEY = 'sahil_study_room_state_v2';
  const THEME_KEY = 'sahil_study_room_theme_v1';

  function getLocalDateKey(d = new Date()) {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  const defaultSyllabus = [
    {
      id: 'sub_adv_math',
      name: 'Advanced Math',
      chapters: [
        { id: 'adv_1', title: 'Mensuration 3D', subtopics: [] },
        { id: 'adv_2', title: 'Geometry', subtopics: [] },
        { id: 'adv_3', title: 'Coordinate Geometry', subtopics: [] },
        { id: 'adv_4', title: 'Trigonometry', subtopics: [] },
        { id: 'adv_5', title: 'Height and Distance', subtopics: [] },
        { id: 'adv_6', title: 'Algebra', subtopics: [] }
      ]
    },
    {
      id: 'sub_arith_math',
      name: 'Arithmetic Math',
      chapters: [
        { id: 'ari_1', title: 'Time Speed and Distance', subtopics: [] },
        { id: 'ari_2', title: 'Train', subtopics: [] },
        { id: 'ari_3', title: 'Boat and Stream', subtopics: [] },
        { id: 'ari_4', title: 'Time and Work', subtopics: [] },
        { id: 'ari_5', title: 'Work and Wages', subtopics: [] },
        { id: 'ari_6', title: 'Pipe and Cistern', subtopics: [] },
        { id: 'ari_7', title: 'Ratio', subtopics: [] },
        { id: 'ari_8', title: 'Proportion', subtopics: [] },
        { id: 'ari_9', title: 'Ages', subtopics: [] },
        { id: 'ari_10', title: 'Partnership', subtopics: [] },
        { id: 'ari_11', title: 'Mixture and Alligation', subtopics: [] },
        { id: 'ari_12', title: 'Percentage', subtopics: [] },
        { id: 'ari_13', title: 'Profit and Loss', subtopics: [] },
        { id: 'ari_14', title: 'Discount', subtopics: [] },
        { id: 'ari_15', title: 'Simple Interest', subtopics: [] },
        { id: 'ari_16', title: 'Compound Interest', subtopics: [] }
      ]
    },
    {
      id: 'sub_english',
      name: 'English Syllabus',
      chapters: [
        { id: 'eng_1', title: 'OWS (400 per day)', subtopics: [] },
        { id: 'eng_2', title: 'Synonyms', subtopics: [] },
        { id: 'eng_3', title: 'Idioms', subtopics: [] },
        { id: 'eng_4', title: '120 Rules of Grammar', subtopics: [] }
      ]
    },
    {
      id: 'sub_gs_polity',
      name: 'GS - Polity',
      chapters: [
        { id: 'pol_1', title: 'Making of Constitution', subtopics: [] },
        { id: 'pol_2', title: 'Source and Feature', subtopics: [] },
        { id: 'pol_3', title: 'Preamble', subtopics: [] },
        { id: 'pol_4', title: 'Part 1 - Union and its Territory', subtopics: [] },
        { id: 'pol_5', title: 'Part 2 - Citizenship', subtopics: [] },
        { id: 'pol_6', title: 'Part 3 - Fundamental Rights', subtopics: [] },
        { id: 'pol_7', title: 'Part 4 - DPSP', subtopics: [] },
        { id: 'pol_8', title: 'Part 4A - Fundamental Duties', subtopics: [] }
      ]
    }
  ];

  const defaultState = {
    syllabus: defaultSyllabus,
    tasks: [
      {
        id: 't1',
        subject: 'Advanced Math',
        startTime: '09:00',
        endTime: '11:00',
        date: getLocalDateKey(),
        chapters: [
          { id: 'c1', title: 'Mensuration 3D', done: false },
          { id: 'c2', title: 'Geometry', done: false }
        ]
      }
    ],
    notes: 'Focus on Mensuration 3D formulas and Polity notes.',
    studySecondsToday: 0,
    history: {}
  };

  let state = loadState();
  let taskAddMode = 'custom'; // 'custom' | 'existing'
  let draftChapters = [];
  let activeTaskId = null;
  let isPaused = false;
  let remainingSeconds = 0; // Countdown timer
  let sessionInterval = null;
  let currentFilter = 'all';
  let selectedSyllabusSubjectId = null;
  let scrollTargetSubjectId = null;
  let editingSubjectId = null;
  let confirmingDeleteSubjectId = null;
  let editingTaskId = null;
  let selectedDate = getLocalDateKey();

  // Pomodoro state
  let pomoSeconds = 25 * 60;
  let pomoInterval = null;

  const ACTIVE_SESSION_KEY = 'sahil_study_active_session_v1';

  let ghOverlayTimer = null;
  function showGhSyncOverlay(mode = 'upload', title = '', sub = '') {
    const el = document.getElementById('ghSyncOverlay');
    const ring = document.getElementById('ghSyncRing');
    const wrap = document.getElementById('ghSyncIconWrap');
    const icon = document.getElementById('ghSyncIconText');
    const titleEl = document.getElementById('ghSyncTitle');
    const subEl = document.getElementById('ghSyncSub');
    const bar = document.getElementById('ghSyncBar');
    if (!el) return;
    if (ghOverlayTimer) { clearTimeout(ghOverlayTimer); ghOverlayTimer = null; }
    el.classList.remove('hidden');
    el.classList.add('flex');
    requestAnimationFrame(() => el.classList.remove('opacity-0'));

    if (ring) {
      ring.className = 'absolute inset-0 rounded-full border-4 border-indigo-500/20 border-t-indigo-500 gh-sync-spin';
    }
    if (wrap) {
      wrap.className = 'w-11 h-11 rounded-2xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center gh-sync-float';
    }
    if (icon) icon.textContent = mode === 'download' ? '↓' : '↑';
    if (titleEl) titleEl.textContent = title || (mode === 'download' ? 'Downloading from GitHub...' : 'Uploading to GitHub...');
    if (subEl) subEl.textContent = sub || (mode === 'download' ? 'Fetching your latest study data' : 'Saving your study data safely');
    if (bar) {
      bar.style.width = '40%';
      bar.className = 'h-full rounded-full bg-gradient-to-r from-indigo-500 via-sky-500 to-emerald-500 gh-sync-bar';
    }
  }

  function finishGhSyncOverlay(success = true, title = '', sub = '') {
    const el = document.getElementById('ghSyncOverlay');
    const ring = document.getElementById('ghSyncRing');
    const wrap = document.getElementById('ghSyncIconWrap');
    const icon = document.getElementById('ghSyncIconText');
    const titleEl = document.getElementById('ghSyncTitle');
    const subEl = document.getElementById('ghSyncSub');
    const bar = document.getElementById('ghSyncBar');
    if (!el) return;

    if (success) {
      if (ring) ring.className = 'absolute inset-0 rounded-full border-4 border-emerald-500/80';
      if (wrap) wrap.className = 'w-11 h-11 rounded-2xl bg-emerald-500 text-white flex items-center justify-center gh-sync-pop shadow-lg shadow-emerald-500/30';
      if (icon) icon.textContent = '✓';
      if (titleEl) titleEl.textContent = title || 'Sync Successful!';
      if (subEl) subEl.textContent = sub || 'Everything is up to date';
      if (bar) {
        bar.style.width = '100%';
        bar.className = 'h-full rounded-full bg-emerald-500 transition-all duration-300';
      }
      ghOverlayTimer = setTimeout(() => hideGhSyncOverlay(), 1400);
    } else {
      if (ring) ring.className = 'absolute inset-0 rounded-full border-4 border-rose-500/80';
      if (wrap) wrap.className = 'w-11 h-11 rounded-2xl bg-rose-500 text-white flex items-center justify-center gh-sync-pop';
      if (icon) icon.textContent = '✕';
      if (titleEl) titleEl.textContent = title || 'Sync Failed';
      if (subEl) subEl.textContent = sub || 'Please check your repo details';
      if (bar) {
        bar.style.width = '100%';
        bar.className = 'h-full rounded-full bg-rose-500';
      }
      ghOverlayTimer = setTimeout(() => hideGhSyncOverlay(), 2200);
    }
  }

  function hideGhSyncOverlay() {
    const el = document.getElementById('ghSyncOverlay');
    if (!el) return;
    el.classList.add('opacity-0');
    setTimeout(() => {
      el.classList.remove('flex');
      el.classList.add('hidden');
    }, 280);
  }

  function getTotalStudySeconds() {
    const histTotal = Object.entries(state.history || {}).reduce((sum, [dateKey, item]) => {
      if (dateKey === getLocalDateKey()) return sum;
      return sum + Number(item?.studySeconds || 0);
    }, 0);
    return Math.max(Number(state.totalStudySeconds || 0), histTotal + Number(state.studySecondsToday || 0));
  }

  function getStudySecondsForDate(dateKey) {
    const todayKey = getLocalDateKey();
    if (dateKey === todayKey) {
      return Number(state.studySecondsToday || 0);
    }
    return Number((state.history && state.history[dateKey] && state.history[dateKey].studySeconds) || 0);
  }

  function updateTotalStudyCardUI() {
    const totalEl = document.getElementById('rightTotalStudyTime');
    const todayEl = document.getElementById('rightTodayStudyTime');
    const sbHoursEl = document.getElementById('sidebarStudyHours');
    const daySec = getStudySecondsForDate(selectedDate);
    const isToday = selectedDate === getLocalDateKey();
    if (totalEl) totalEl.textContent = formatHMS(daySec);
    if (todayEl) {
      todayEl.textContent = isToday
        ? `Today (${selectedDate}): ${(daySec / 3600).toFixed(1)} hrs`
        : `${selectedDate}: ${(daySec / 3600).toFixed(1)} hrs`;
    }
    if (sbHoursEl) {
      sbHoursEl.textContent = isToday
        ? `Today: ${(daySec / 3600).toFixed(1)} hrs`
        : `${selectedDate}: ${(daySec / 3600).toFixed(1)} hrs`;
    }
  }

  function saveActiveSession(taskId, paused, remSec, startedAtMs = Date.now()) {
    if (!taskId) {
      localStorage.removeItem(ACTIVE_SESSION_KEY);
      return;
    }
    localStorage.setItem(ACTIVE_SESSION_KEY, JSON.stringify({
      taskId,
      isPaused: !!paused,
      remainingSeconds: Math.max(0, Math.floor(remSec)),
      lastTickAt: startedAtMs
    }));
  }

  function clearActiveSessionStorage() {
    localStorage.removeItem(ACTIVE_SESSION_KEY);
  }


  function normalizeStateForToday(raw) {
    const todayKey = getLocalDateKey();
    const st = {
      ...defaultState,
      ...(raw || {}),
      history: { ...(raw?.history || {}) },
      syllabus: Array.isArray(raw?.syllabus) && raw.syllabus.length ? raw.syllabus : structuredClone(defaultSyllabus)
    };

    const histKeys = Object.keys(st.history).filter(k => /^\d{4}-\d{2}-\d{2}$/.test(k)).sort();
    const inferredLastDate = st.lastStudyDate || (histKeys.length ? histKeys[histKeys.length - 1] : todayKey);

    if (inferredLastDate !== todayKey) {
      // Archive previous day's studySecondsToday safely without data loss
      const prevHist = st.history[inferredLastDate] || {};
      const prevSec = Math.max(Number(prevHist.studySeconds || 0), Number(st.studySecondsToday || 0));
      st.history[inferredLastDate] = {
        ...prevHist,
        date: inferredLastDate,
        studySeconds: prevSec,
        updatedAt: prevHist.updatedAt || new Date().toISOString()
      };
      // Strictly load today's studySeconds (0 if starting fresh today)
      st.studySecondsToday = Number(st.history[todayKey]?.studySeconds || 0);
    } else if (st.history[todayKey] && typeof st.history[todayKey].studySeconds === 'number') {
      st.studySecondsToday = Math.max(Number(st.studySecondsToday || 0), Number(st.history[todayKey].studySeconds || 0));
    }

    st.lastStudyDate = todayKey;
    return st;
  }

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (!saved) return normalizeStateForToday(structuredClone(defaultState));
      return normalizeStateForToday(saved);
    } catch {
      return normalizeStateForToday(structuredClone(defaultState));
    }
  }

  function saveState() {
    const todayKey = getLocalDateKey();
    state.history = state.history || {};
    state.lastStudyDate = todayKey;
    state.totalStudySeconds = getTotalStudySeconds();
    state.history[todayKey] = {
      date: todayKey,
      tasks: state.tasks,
      studySeconds: Number(state.studySecondsToday || 0),
      updatedAt: new Date().toISOString()
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function applyTheme(theme) {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      document.getElementById('themeLabel').textContent = 'Light';
      document.getElementById('themeIcon').setAttribute('data-lucide', 'sun');
    } else {
      root.classList.remove('dark');
      document.getElementById('themeLabel').textContent = 'Dark';
      document.getElementById('themeIcon').setAttribute('data-lucide', 'moon');
    }
    localStorage.setItem(THEME_KEY, theme);
    lucide.createIcons();
  }

  function getTaskDurationSeconds(task) {
    if (!task?.startTime || !task?.endTime) return 3600;
    const [sh, sm] = task.startTime.split(':').map(Number);
    const [eh, em] = task.endTime.split(':').map(Number);
    let diffMin = (eh * 60 + em) - (sh * 60 + sm);
    if (diffMin <= 0) diffMin += 24 * 60; // overnight slot support
    return diffMin * 60;
  }

  function formatTime12(hhmm) {
    if (!hhmm) return '';
    const [h, m] = hhmm.split(':').map(Number);
    const period = h >= 12 ? 'PM' : 'AM';
    const hour12 = h % 12 === 0 ? 12 : h % 12;
    return `${String(hour12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${period}`;
  }

  function formatHMS(totalSec) {
    const num = Number(totalSec) || 0;
    const sign = num < 0 ? '-' : '';
    const s = Math.abs(Math.floor(num));
    const h = String(Math.floor(s / 3600)).padStart(2, '0');
    const m = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
    const sec = String(s % 60).padStart(2, '0');
    return `${sign}${h}:${m}:${sec}`;
  }

  function getTasksForSelectedDate() {
    return state.tasks.filter(t => (t.date || '') === selectedDate);
  }

  function taskProgress(task) {
    const chapters = Array.isArray(task && task.chapters) ? task.chapters : [];
    const total = chapters.length;
    if (!total) {
      const doneFlag = Boolean(task && (task.manualCompleted || task.completed));
      return { done: 0, total: 0, pct: doneFlag ? 100 : 0, completed: doneFlag };
    }
    const done = chapters.filter(c => c.done).length;
    const pct = Math.round((done / total) * 100);
    return { done, total, pct, completed: done === total };
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function scrollToSyllabusDetail() {
    const panel = document.getElementById('syllabusDetailPanel');
    if (!panel) return;

    const header = document.querySelector('header');
    const headerOffset = (header ? header.getBoundingClientRect().height : 72) + 16;

    // Find nearest scrollable ancestor if any, otherwise window
    let scrollParent = panel.parentElement;
    while (scrollParent && scrollParent !== document.body && scrollParent !== document.documentElement) {
      const style = window.getComputedStyle(scrollParent);
      const overflowY = style.overflowY;
      if ((overflowY === 'auto' || overflowY === 'scroll') && scrollParent.scrollHeight > scrollParent.clientHeight) {
        const pRect = scrollParent.getBoundingClientRect();
        const elRect = panel.getBoundingClientRect();
        const targetTop = scrollParent.scrollTop + (elRect.top - pRect.top) - headerOffset;
        scrollParent.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
        return;
      }
      scrollParent = scrollParent.parentElement;
    }

    const absTop = panel.getBoundingClientRect().top + (window.scrollY || window.pageYOffset || 0) - headerOffset;
    window.scrollTo({ top: Math.max(0, absTop), behavior: 'smooth' });
    panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function formatDurationShort(totalSec) {
    const sign = totalSec < 0 ? '-' : '';
    const s = Math.abs(Math.floor(totalSec));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    if (h > 0) return `${sign}${h}h ${m}m`;
    return `${sign}${m}m`;
  }



  function getScheduledStartMs(task) {
    if (!task?.date || !task?.startTime) return null;
    const [y, m, d] = task.date.split('-').map(Number);
    const [hh, mm] = task.startTime.split(':').map(Number);
    if (!y || !m || !d || Number.isNaN(hh) || Number.isNaN(mm)) return null;
    return new Date(y, m - 1, d, hh, mm, 0, 0).getTime();
  }

  function recordLateStartIfNeeded(task) {
    if (!task) return;
    const schedMs = getScheduledStartMs(task);
    if (!schedMs) return;
    const nowMs = Date.now();
    const rawPlannedSec = Math.max(1, getTaskDurationSeconds(task));
    const alreadyRecorded = Boolean(task._lateStartRecorded) && typeof task.wastedSeconds === 'number' && task.wastedSeconds > 0;
    if (alreadyRecorded) return;
    if (nowMs > schedMs) {
      const lateSec = Math.floor((nowMs - schedMs) / 1000);
      task.wastedSeconds = lateSec;
      task._lateStartRecorded = true;
      const baseRem = (typeof task.remainingSeconds === 'number' && task.remainingSeconds > 0)
        ? Math.min(task.remainingSeconds, rawPlannedSec)
        : rawPlannedSec;
      const nextRem = Math.max(0, baseRem - lateSec);
      task.remainingSeconds = nextRem;
      if (activeTaskId === task.id) {
        remainingSeconds = nextRem;
      }
    } else if (typeof task.wastedSeconds !== 'number') {
      task.wastedSeconds = 0;
      task._lateStartRecorded = true;
    }
  }

  function getTaskTimeVisuals(task) {
    const rawPlannedSec = Math.max(1, getTaskDurationSeconds(task));
    const lateSec = Math.max(0, Number(task && task.wastedSeconds || 0));
    const plannedSec = Math.max(1, rawPlannedSec - lateSec);
    const isActive = activeTaskId === task.id;
    const savedRem = typeof task.remainingSeconds === 'number' ? task.remainingSeconds : plannedSec;
    const remSec = isActive ? remainingSeconds : savedRem;
    const elapsedSec = Math.max(0, plannedSec - remSec);
    const ratio = Math.min(1, Math.max(0, elapsedSec / plannedSec));
    const isOvertime = remSec < 0;
    const overtimeSec = isOvertime ? Math.abs(remSec) : 0;

    // Pure light red rgb(255, 180, 180) -> Pure red rgb(255, 0, 0)
    const r = 255;
    const g = Math.round(180 * (1 - ratio));
    const b = Math.round(180 * (1 - ratio));

    const prog = typeof taskProgress === 'function' ? taskProgress(task) : { completed: !!task.completed };
    const isCompleted = !!task.completed || !!prog.completed;
    const hasStarted = isActive || (typeof task.remainingSeconds === 'number' && task.remainingSeconds !== plannedSec);

    if (isCompleted && !isOvertime) {
      return {
        plannedSec,
        remSec,
        overtimeSec: 0,
        ratio,
        isOvertime: false,
        hasStarted,
        bgOpacity: 1,
        lightStyle: 'linear-gradient(135deg, #dcfce7 0%, #d1fae5 100%)',
        darkStyle: 'linear-gradient(135deg, rgba(16, 185, 129, 0.22), rgba(5, 150, 105, 0.28))'
      };
    }

    const bgOpacity = isOvertime ? 0.58 : (hasStarted ? (0.16 + ratio * 0.42) : 0);

    return {
      plannedSec,
      remSec,
      overtimeSec,
      ratio,
      isOvertime,
      hasStarted,
      bgOpacity,
      lightStyle: `linear-gradient(135deg, rgba(${r}, ${g}, ${b}, ${bgOpacity}), rgba(255, ${Math.max(0, Math.round(g * 0.6))}, ${Math.max(0, Math.round(b * 0.6))}, ${Math.min(0.72, bgOpacity + 0.12)}))`,
      darkStyle: `rgba(255, ${Math.round(60 * (1 - ratio))}, ${Math.round(60 * (1 - ratio))}, ${Math.min(0.55, bgOpacity + 0.06)})`
    };
  }

  function renderTimeSummaryCards() {
    const savedEl = document.getElementById('timeSavedValue');
    const savedSubEl = document.getElementById('timeSavedSub');
    const plannedEl = document.getElementById('overallPlannedTimeValue');
    const plannedSubEl = document.getElementById('overallPlannedTimeSub');
    const wasteEl = document.getElementById('rightWasteTime');
    const wasteSubEl = document.getElementById('rightWasteSub');

    let totalPlannedSec = 0;
    let totalEarnedSavedSec = 0;
    let totalLateWasteSec = 0;
    let totalOvertimeWasteSec = 0;
    let completedCount = 0;

    const dayTasks = getTasksForSelectedDate();
    dayTasks.forEach(task => {
      const rawPlannedSec = getTaskDurationSeconds(task);
      const lateSec = Math.max(0, Number(task.wastedSeconds || 0));
      const plannedSec = Math.max(0, rawPlannedSec - lateSec);
      totalPlannedSec += plannedSec;

      // Late start waste (recorded when started after scheduled startTime)
      totalLateWasteSec += lateSec;

      const isActive = activeTaskId === task.id;
      const savedRem = typeof task.remainingSeconds === 'number' ? task.remainingSeconds : plannedSec;
      const remSec = isActive ? remainingSeconds : savedRem;
      const overtimeSec = remSec < 0 ? Math.abs(remSec) : 0;
      totalOvertimeWasteSec += overtimeSec;

      const p = taskProgress(task);
      if (p.completed) {
        completedCount++;
        const spentSec = Number(task.elapsedSeconds || 0);
        if (spentSec > 0 && remSec > 0 && spentSec < plannedSec) {
          totalEarnedSavedSec += (plannedSec - spentSec);
        }
      }
    });

    const totalWasteSec = totalLateWasteSec + totalOvertimeWasteSec;
    const netBalanceSec = totalEarnedSavedSec - totalWasteSec;
    const netSign = netBalanceSec >= 0 ? '+' : '-';

    if (plannedEl) plannedEl.textContent = formatDurationShort(totalPlannedSec);
    if (plannedSubEl) plannedSubEl.textContent = `${dayTasks.length} scheduled (${selectedDate})`;

    if (savedEl) {
      savedEl.textContent = `+${formatDurationShort(totalEarnedSavedSec)}`;
      savedEl.className = 'text-lg font-extrabold font-mono text-emerald-700 dark:text-emerald-300 leading-tight';
    }
    if (savedSubEl) {
      savedSubEl.textContent = `${completedCount} done · Net: ${netSign}${formatDurationShort(Math.abs(netBalanceSec))}`;
    }

    if (wasteEl) wasteEl.textContent = formatHMS(totalWasteSec);
    if (wasteSubEl) {
      wasteSubEl.textContent = `Late: ${formatDurationShort(totalLateWasteSec)} · OT: ${formatDurationShort(totalOvertimeWasteSec)}`;
    }
  }

  // --- FOCUS MUSIC ENGINE (Wildlife, Rain, Forest, Deep Focus) ---
  const FOCUS_TRACKS = [
    { id: 'rain_forest', icon: '🌧️', title: 'Heavy Rain & Canopy', tag: 'Rain', mood: 'Calm', desc: 'Soft monsoon rain hitting dense leaves for calm focus', type: 'rain' },
    { id: 'thunder_cabin', icon: '⛈️', title: 'Distant Thunder & Drizzle', tag: 'Rain', mood: 'Cozy', desc: 'Low rolling thunder with steady study drizzle', type: 'thunder' },
    { id: 'wildlife_dawn', icon: '🦉', title: 'Wildlife Dawn Forest', tag: 'Nature', mood: 'Morning', desc: 'Gentle birdsong, distant forest breeze & nature ambience', type: 'wildlife' },
    { id: 'river_wild', icon: '🌊', title: 'Wild River Stream', tag: 'Nature', mood: 'Calm', desc: 'Continuous flowing mountain stream for long sessions', type: 'river' },
    { id: 'ocean_waves', icon: '🌅', title: 'Soft Ocean Waves', tag: 'Nature', mood: 'Relax', desc: 'Gentle rolling coastal waves for stress-free reading', type: 'ocean' },
    { id: 'brown_focus', icon: '🎧', title: 'Deep Brown Noise', tag: 'Focus', mood: 'Deep Work', desc: 'Warm low-frequency masking noise for exam prep', type: 'brown' },
    { id: 'pink_focus', icon: '🧠', title: 'Balanced Pink Noise', tag: 'Focus', mood: 'Deep Work', desc: 'Even-spectrum sound ideal for memory & mock tests', type: 'pink' },
    { id: 'binaural_alpha', icon: '⚡', title: 'Alpha Waves (10 Hz)', tag: 'Binaural', mood: 'Focus', desc: 'Gentle dual-tone hum tuned for relaxed concentration', type: 'alpha' },
    { id: 'fireplace_cozy', icon: '🔥', title: 'Cozy Fireplace Crackle', tag: 'Cozy', mood: 'Warm', desc: 'Soft crackling hearth ambience for late evening study', type: 'fireplace' },
    { id: 'library_hum', icon: '📚', title: 'Quiet Library Hum', tag: 'Ambient', mood: 'Study', desc: 'Subtle room tone with distant calm study presence', type: 'library' },
    { id: 'zen_drone', icon: '🧘', title: 'Warm Zen Pad', tag: 'Ambient', mood: 'Relax', desc: 'Slow harmonic drone for deep reading & revision', type: 'zen' },
    { id: 'krishna_flute', icon: '🪈', title: 'Radhe Radhe (Krishna Flute)', tag: 'Devotional', mood: 'Peace', desc: 'Soft bansuri melody inspired by Vrindavan for calm, positive focus', type: 'flute' },
    { id: 'night_crickets', icon: '🌙', title: 'Midnight Crickets & Wind', tag: 'Night', mood: 'Night', desc: 'Late-night wildlife chirping with soft air flow', type: 'crickets' }
  ];

  let audioCtx = null;
  let masterGain = null;
  let activeAudioNodes = [];
  let chirpTimer = null;
  let thunderTimer = null;
  let currentTrackId = null;
  let musicPlaying = false;
  let musicLoop = true;
  let musicVolume = 0.65;

  function stopAudioGraph() {
    if (chirpTimer) { clearInterval(chirpTimer); chirpTimer = null; }
    if (thunderTimer) { clearInterval(thunderTimer); thunderTimer = null; }
    activeAudioNodes.forEach(n => {
      try { n.stop?.(); } catch {}
      try { n.disconnect?.(); } catch {}
    });
    activeAudioNodes = [];
  }

  function createNoiseBuffer(ctx, seconds = 4, kind = 'brown') {
    const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    if (kind === 'white') {
      for (let i = 0; i < data.length; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.45;
      }
      return buffer;
    }
    if (kind === 'pink') {
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < data.length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
        b6 = white * 0.115926;
      }
      return buffer;
    }
    let lastOut = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.03 * white) / 1.03;
      data[i] = lastOut * 2.8;
    }
    return buffer;
  }

  function triggerBirdChirp(ctx, dest, highPitch = false) {
    const now = ctx.currentTime;
    const notes = highPitch ? [2800, 3350, 2950] : [1320, 1760, 1980, 1540];
    const freq = notes[Math.floor(Math.random() * notes.length)] * (0.95 + Math.random() * 0.12);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.18, now + 0.07);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.88, now + 0.17);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(highPitch ? 0.03 : 0.055, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  function triggerCracklePop(ctx, dest) {
    const now = ctx.currentTime;
    const buf = createNoiseBuffer(ctx, 0.06, 'white');
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 2400 + Math.random() * 2200;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.18 + Math.random() * 0.2, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
    src.connect(hp);
    hp.connect(g);
    g.connect(dest);
    src.start(now);
  }

  function triggerZenChime(ctx, dest) {
    const now = ctx.currentTime;
    const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];
    const freq = scale[Math.floor(Math.random() * scale.length)];
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    overtone.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    overtone.frequency.setValueAtTime(freq * 2, now);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.08, now + 0.18);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);

    osc.connect(g);
    overtone.connect(g);
    g.connect(dest);
    osc.start(now);
    overtone.start(now);
    osc.stop(now + 3.3);
    overtone.stop(now + 3.3);
  }

  function triggerKrishnaFluteNote(ctx, dest, freq, dur = 0.75) {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const vibrato = ctx.createOscillator();
    const vibGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    // Gentle bansuri vibrato
    vibrato.type = 'sine';
    vibrato.frequency.value = 5.2;
    vibGain.gain.value = 3.5;
    vibrato.connect(vibGain);
    vibGain.connect(osc.frequency);

    filter.type = 'lowpass';
    filter.frequency.value = 1350;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    osc.start(now);
    vibrato.start(now);
    osc.stop(now + dur + 0.05);
    vibrato.stop(now + dur + 0.05);
  }

  function triggerThunder(ctx, dest) {
    const now = ctx.currentTime;
    const buf = createNoiseBuffer(ctx, 3.0, 'brown');
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(115, now);

    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(52, now);
    sub.frequency.exponentialRampToValueAtTime(31, now + 2.6);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.55, now + 0.35);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 2.9);

    src.connect(filter);
    filter.connect(gain);
    sub.connect(gain);
    gain.connect(dest);
    src.start(now);
    sub.start(now);
    setTimeout(() => {
      try { src.stop(); src.disconnect(); sub.stop(); sub.disconnect(); } catch {}
    }, 3000);
  }

  function startTrackAudio(track) {
    stopAudioGraph();
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    if (!audioCtx) audioCtx = new AudioContextClass();
    if (audioCtx.state === 'suspended') audioCtx.resume();

    masterGain = audioCtx.createGain();
    masterGain.gain.value = musicVolume;
    masterGain.connect(audioCtx.destination);

    const kindMap = {
      rain: 'white',
      thunder: 'pink',
      wildlife: 'pink',
      river: 'white',
      ocean: 'brown',
      brown: 'brown',
      pink: 'pink',
      alpha: 'brown',
      fireplace: 'brown',
      library: 'pink',
      zen: 'brown',
      flute: 'pink',
      crickets: 'brown'
    };

    const noiseBuf = createNoiseBuffer(audioCtx, 4, kindMap[track.type] || 'brown');
    const noiseSrc = audioCtx.createBufferSource();
    noiseSrc.buffer = noiseBuf;
    noiseSrc.loop = musicLoop;
    noiseSrc.onended = () => {
      if (!musicLoop && musicPlaying && currentTrackId === track.id) {
        musicPlaying = false;
        renderFocusMusicUI();
      }
    };

    const filter = audioCtx.createBiquadFilter();
    const noiseGain = audioCtx.createGain();

    if (track.type === 'rain') {
      filter.type = 'bandpass';
      filter.frequency.value = 1850;
      filter.Q.value = 0.65;
      noiseGain.gain.value = 0.52;
      chirpTimer = setInterval(() => {
        if (musicPlaying && Math.random() > 0.45) triggerCracklePop(audioCtx, masterGain);
      }, 650);
    } else if (track.type === 'thunder') {
      filter.type = 'lowpass';
      filter.frequency.value = 950;
      noiseGain.gain.value = 0.36;
      triggerThunder(audioCtx, masterGain);
      thunderTimer = setInterval(() => {
        if (musicPlaying && Math.random() > 0.35) triggerThunder(audioCtx, masterGain);
      }, 5200);
    } else if (track.type === 'wildlife') {
      filter.type = 'bandpass';
      filter.frequency.value = 620;
      filter.Q.value = 0.5;
      noiseGain.gain.value = 0.16;
      triggerBirdChirp(audioCtx, masterGain, false);
      chirpTimer = setInterval(() => {
        if (musicPlaying && Math.random() > 0.25) triggerBirdChirp(audioCtx, masterGain, false);
      }, 1150);
    } else if (track.type === 'river') {
      filter.type = 'bandpass';
      filter.frequency.value = 780;
      filter.Q.value = 1.2;
      noiseGain.gain.value = 0.5;
      const lfo = audioCtx.createOscillator();
      const lfoGain = audioCtx.createGain();
      lfo.type = 'triangle';
      lfo.frequency.value = 0.45;
      lfoGain.gain.value = 340;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();
      activeAudioNodes.push(lfo);
    } else if (track.type === 'ocean') {
      filter.type = 'lowpass';
      filter.frequency.value = 360;
      noiseGain.gain.value = 0.25;
      const lfo = audioCtx.createOscillator();
      const lfoGain = audioCtx.createGain();
      lfo.type = 'sine';
      lfo.frequency.value = 0.11;
      lfoGain.gain.value = 0.55;
      lfo.connect(lfoGain);
      lfoGain.connect(noiseGain.gain);
      lfo.start();
      activeAudioNodes.push(lfo);
    } else if (track.type === 'brown') {
      filter.type = 'lowpass';
      filter.frequency.value = 230;
      noiseGain.gain.value = 0.85;
    } else if (track.type === 'pink') {
      filter.type = 'peaking';
      filter.frequency.value = 1200;
      filter.gain.value = 4;
      noiseGain.gain.value = 0.72;
    } else if (track.type === 'alpha') {
      filter.type = 'lowpass';
      filter.frequency.value = 160;
      noiseGain.gain.value = 0.12;
      const oscL = audioCtx.createOscillator();
      const oscR = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      oscL.type = 'sine';
      oscR.type = 'sine';
      oscL.frequency.value = 220;
      oscR.frequency.value = 230;
      g.gain.value = 0.12;
      oscL.connect(g);
      oscR.connect(g);
      g.connect(masterGain);
      oscL.start();
      oscR.start();
      activeAudioNodes.push(oscL, oscR);
    } else if (track.type === 'fireplace') {
      filter.type = 'lowpass';
      filter.frequency.value = 260;
      noiseGain.gain.value = 0.42;
      thunderTimer = setInterval(() => {
        if (musicPlaying) {
          triggerCracklePop(audioCtx, masterGain);
          if (Math.random() > 0.6) setTimeout(() => musicPlaying && triggerCracklePop(audioCtx, masterGain), 120);
        }
      }, 360);
    } else if (track.type === 'library') {
      filter.type = 'lowpass';
      filter.frequency.value = 190;
      noiseGain.gain.value = 0.22;
      const hum = audioCtx.createOscillator();
      const hg = audioCtx.createGain();
      hum.type = 'triangle';
      hum.frequency.value = 60;
      hg.gain.value = 0.04;
      hum.connect(hg);
      hg.connect(masterGain);
      hum.start();
      activeAudioNodes.push(hum);
    } else if (track.type === 'zen') {
      filter.type = 'lowpass';
      filter.frequency.value = 150;
      noiseGain.gain.value = 0.08;
      triggerZenChime(audioCtx, masterGain);
      chirpTimer = setInterval(() => {
        if (musicPlaying) triggerZenChime(audioCtx, masterGain);
      }, 3600);
    } else if (track.type === 'flute') {
      filter.type = 'lowpass';
      filter.frequency.value = 180;
      noiseGain.gain.value = 0.04;

      // Soft tanpura-like warm drone (Sa - Pa)
      const sa = audioCtx.createOscillator();
      const pa = audioCtx.createOscillator();
      const dGain = audioCtx.createGain();
      sa.type = 'sine';
      pa.type = 'sine';
      sa.frequency.value = 196.0; // G3
      pa.frequency.value = 293.66; // D4
      dGain.gain.value = 0.032;
      sa.connect(dGain);
      pa.connect(dGain);
      dGain.connect(masterGain);
      sa.start();
      pa.start();
      activeAudioNodes.push(sa, pa);

      // Gentle Raag-inspired devotional flute melody (loops softly)
      const melody = [
        392.00, 440.00, 493.88, 587.33, 523.25, 493.88, 440.00, 392.00,
        440.00, 493.88, 587.33, 659.25, 587.33, 493.88, 440.00, 392.00
      ];
      let step = 0;
      triggerKrishnaFluteNote(audioCtx, masterGain, melody[0], 0.9);
      step = 1;
      chirpTimer = setInterval(() => {
        if (!musicPlaying) return;
        const note = melody[step % melody.length];
        triggerKrishnaFluteNote(audioCtx, masterGain, note, 0.85);
        step++;
      }, 950);
    } else if (track.type === 'crickets') {
      filter.type = 'lowpass';
      filter.frequency.value = 240;
      noiseGain.gain.value = 0.18;
      chirpTimer = setInterval(() => {
        if (musicPlaying) {
          triggerBirdChirp(audioCtx, masterGain, true);
          setTimeout(() => musicPlaying && triggerBirdChirp(audioCtx, masterGain, true), 160);
        }
      }, 920);
    }

    noiseSrc.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(masterGain);
    noiseSrc.start();
    activeAudioNodes.push(noiseSrc);
  }

  function renderFocusMusicUI() {
    const track = FOCUS_TRACKS.find(t => t.id === currentTrackId) || null;
    const miniPlayer = document.getElementById('sidebarMiniPlayer');
    const miniTitle = document.getElementById('miniTrackTitle');
    const miniIcon = document.getElementById('miniPlayPauseIcon');
    const miniEq = document.getElementById('miniEqBars');
    const miniLoopBadge = document.getElementById('miniLoopBadge');

    if (miniPlayer) {
      const displayTrack = track || FOCUS_TRACKS[0];
      miniPlayer.classList.remove('hidden');
      if (miniTitle) miniTitle.textContent = `${displayTrack.icon} ${displayTrack.title}`;
      if (miniIcon) miniIcon.setAttribute('data-lucide', musicPlaying ? 'pause' : 'play');
      if (miniEq) miniEq.classList.toggle('eq-paused', !musicPlaying);
      if (miniLoopBadge) miniLoopBadge.textContent = musicLoop ? 'Loop ON' : 'Loop OFF';
    }

    const art = document.getElementById('musicArtIcon');
    const titleEl = document.getElementById('musicActiveTitle');
    const descEl = document.getElementById('musicActiveDesc');
    const pill = document.getElementById('musicStatusPill');
    const eqWrap = document.getElementById('musicEqWrap');
    const playIcon = document.getElementById('musicPlayPauseIcon');
    const playLabel = document.getElementById('musicPlayPauseLabel');
    const loopBtn = document.getElementById('musicLoopToggleBtn');
    const loopLabel = document.getElementById('musicLoopLabel');

    const selectEl = document.getElementById('musicTrackSelect');
    if (selectEl) {
      if (selectEl.options.length !== FOCUS_TRACKS.length) {
        selectEl.innerHTML = FOCUS_TRACKS.map(t => `<option value="${t.id}">${t.icon} ${escapeHtml(t.title)} (${escapeHtml(t.mood || t.tag)})</option>`).join('');
      }
      selectEl.value = currentTrackId || FOCUS_TRACKS[0].id;
    }
    if (track) {
      if (art) art.textContent = track.icon;
      if (titleEl) titleEl.textContent = track.title;
      if (descEl) descEl.textContent = track.desc;
    }
    if (pill) {
      pill.textContent = musicPlaying ? 'Playing' : (track ? 'Paused' : 'Idle');
      pill.className = `text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
        musicPlaying ? 'bg-emerald-500 text-white' : 'bg-slate-700 text-slate-200'
      }`;
    }
    if (eqWrap) {
      eqWrap.classList.toggle('hidden', !track);
      eqWrap.classList.toggle('inline-flex', !!track);
      eqWrap.classList.toggle('eq-paused', !musicPlaying);
    }
    if (playIcon) playIcon.setAttribute('data-lucide', musicPlaying ? 'pause' : 'play');
    if (playLabel) playLabel.textContent = musicPlaying ? 'Pause' : 'Play';
    if (loopLabel) loopLabel.textContent = musicLoop ? 'Loop: ON' : 'Loop: OFF';
    if (loopBtn) {
      loopBtn.className = `inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
        musicLoop ? 'bg-emerald-600 text-white' : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
      }`;
    }

    const grid = document.getElementById('focusTracksGrid');
    if (grid) {
      grid.innerHTML = FOCUS_TRACKS.map(t => {
        const isCurrent = t.id === currentTrackId;
        const isActivePlay = isCurrent && musicPlaying;
        return `
          <div class="p-4 rounded-2xl border transition flex items-center justify-between gap-3 ${
            isCurrent
              ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/35'
              : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/50 hover:border-indigo-400'
          }">
            <div class="flex items-center gap-3 min-w-0">
              <div class="w-10 h-10 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center text-xl shrink-0">${t.icon}</div>
              <div class="min-w-0">
                <div class="flex items-center gap-1.5">
                  <p class="text-sm font-bold truncate">${escapeHtml(t.title)}</p>
                  <span class="text-[10px] px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 font-semibold">${t.tag}</span>
                </div>
                <p class="text-xs text-slate-500 dark:text-slate-400 truncate">${escapeHtml(t.desc)}</p>
              </div>
            </div>
            <button type="button" data-play-track="${t.id}" class="shrink-0 inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold transition ${
              isActivePlay
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                : 'bg-indigo-600 hover:bg-indigo-700 text-white'
            }">
              <i data-lucide="${isActivePlay ? 'pause' : 'play'}" class="w-3.5 h-3.5"></i>
              ${isActivePlay ? 'Pause' : 'Play'}
            </button>
          </div>
        `;
      }).join('');
    }
    lucide.createIcons();
  }

  function playFocusTrack(trackId) {
    const track = FOCUS_TRACKS.find(t => t.id === trackId);
    if (!track) return;
    if (currentTrackId === trackId && musicPlaying) {
      musicPlaying = false;
      stopAudioGraph();
      renderFocusMusicUI();
      return;
    }
    currentTrackId = trackId;
    musicPlaying = true;
    startTrackAudio(track);
    renderFocusMusicUI();
  }

  function stopFocusMusic() {
    stopAudioGraph();
    currentTrackId = null;
    musicPlaying = false;
    renderFocusMusicUI();
  }

  function renderAll() {
    renderHeaderAndSidebar();
    renderDraftChapters();
    renderExistingPicker();
    renderOverallProgress();
    renderTaskCards();
    renderAllTasksView();
    renderSyllabusManager();
    renderSyllabusBreakdown();
    renderTimeline();
    renderMiniCalendar();
    renderActivityHeatmap();
    renderDonutStats();
    renderAnalyticsView();
    renderTimeSummaryCards();
    updateTotalStudyCardUI();
    renderTimeSummaryCards();
    lucide.createIcons();
  }

  function renderHeaderAndSidebar() {
    const now = new Date();
    document.getElementById('headerDateText').textContent = now.toLocaleDateString('en-US', {
      weekday: 'long', month: 'short', day: 'numeric', year: 'numeric'
    });
    const hours = (state.studySecondsToday / 3600).toFixed(1);
    const sbHoursEl = document.getElementById('sidebarStudyHours');
    if (sbHoursEl) sbHoursEl.textContent = `Today: ${hours} hrs`;
    document.getElementById('notesTextarea').value = state.notes || '';
  }

  function renderDraftChapters() {
    const containers = document.querySelectorAll('.draftChaptersContainer');
    containers.forEach(container => {
      if (!draftChapters.length) {
        container.innerHTML = '<span class="text-[11px] text-slate-400">No chapters added yet.</span>';
        return;
      }
      container.innerHTML = draftChapters.map((ch, idx) => `
        <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-indigo-100 text-indigo-800 dark:bg-indigo-900/60 dark:text-indigo-200">
          ${escapeHtml(ch)}
          <button type="button" data-remove-draft="${idx}" class="hover:text-rose-600 font-bold">×</button>
        </span>
      `).join('');
    });
  }

  function renderExistingPicker() {
    const selects = document.querySelectorAll('.existingSubjectSelect');
    if (!selects.length) return;

    selects.forEach(select => {
      const card = select.closest('.rounded-2xl') || document;
      const picker = card.querySelector('.existingChaptersPicker');
      if (!picker) return;

      const prevVal = select.value;
      select.innerHTML = state.syllabus.map(s => `<option value="${s.id}">${escapeHtml(s.name)}</option>`).join('');
      if (prevVal && state.syllabus.some(s => s.id === prevVal)) {
        select.value = prevVal;
      }

      const subj = state.syllabus.find(s => s.id === select.value);
      if (!subj || !subj.chapters.length) {
        picker.innerHTML = '<p class="text-[11px] text-slate-400">No chapters in this subject yet. Add them in Syllabus tab.</p>';
        return;
      }

      picker.innerHTML = subj.chapters.map(ch => `
        <div class="p-1.5 rounded-lg border border-slate-700/40 dark:border-slate-800 space-y-1">
          <label class="flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer">
            <input type="checkbox" class="existing-topic-cb rounded accent-indigo-600" data-chapter="${escapeHtml(ch.title)}" data-subtopic="" value="${escapeHtml(ch.title)}" />
            <span>${escapeHtml(ch.title)}</span>
          </label>
          ${(ch.subtopics && ch.subtopics.length) ? `
            <div class="pl-4 flex flex-wrap gap-1.5">
              ${ch.subtopics.map(st => `
                <label class="inline-flex items-center gap-1 text-[10px] bg-slate-800/70 text-slate-200 px-2 py-0.5 rounded-full cursor-pointer">
                  <input type="checkbox" class="existing-topic-cb rounded accent-indigo-600" data-chapter="${escapeHtml(ch.title)}" data-subtopic="${escapeHtml(st)}" value="${escapeHtml(ch.title + ' → ' + st)}" />
                  <span>${escapeHtml(st)}</span>
                </label>
              `).join('')}
            </div>
          ` : ''}
        </div>
      `).join('');
    });
  }

  function renderOverallProgress() {
    const tasks = getTasksForSelectedDate();
    const totalTasks = tasks.length;
    let completedTasks = 0;
    let totalChapters = 0;
    let doneChapters = 0;

    tasks.forEach(t => {
      const p = taskProgress(t);
      totalChapters += p.total;
      doneChapters += p.done;
      if (p.completed) completedTasks++;
    });

    const pct = totalChapters > 0 ? Math.round((doneChapters / totalChapters) * 100) : 0;
    document.getElementById('overallSummaryText').textContent =
      `${completedTasks} of ${totalTasks} Tasks Completed • ${doneChapters} of ${totalChapters} Chapters Done`;
    document.getElementById('overallPctBadge').textContent = `${pct}% Complete`;
    document.getElementById('overallProgressBar').style.width = `${pct}%`;
    const welcomeFill = document.getElementById('welcomeProgressFill');
    if (welcomeFill) welcomeFill.style.width = `${pct}%`;
    const wsFill = document.getElementById('workspaceProgressFill');
    if (wsFill) wsFill.style.width = `${pct}%`;
    const wsPct = document.getElementById('workspaceProgressPct');
    if (wsPct) wsPct.textContent = `${pct}%`;
    document.getElementById('overallRemainingText').textContent = `Remaining: ${totalTasks - completedTasks} Tasks`;

    const nextTask = tasks.find(t => !taskProgress(t).completed);
    document.getElementById('overallNextText').textContent = nextTask
      ? `Next Up: ${nextTask.subject} (${formatTime12(nextTask.startTime)})`
      : 'Next Up: All tasks completed!';
  }


  function renderTaskChaptersHorizontal(task) {
    const groups = [];
    const map = new Map();
    (task.chapters || []).forEach(ch => {
      const key = (ch.title || '').trim().toLowerCase();
      if (!map.has(key)) {
        const grp = { title: ch.title, items: [] };
        map.set(key, grp);
        groups.push(grp);
      }
      map.get(key).items.push(ch);
    });

    const sortedGroups = groups.map((grp, idx) => {
      const subItems = grp.items.filter(i => i.subtopic).map((stItem, sIdx) => ({ stItem, sIdx }));
      subItems.sort((a, b) => {
        if (!!a.stItem.done !== !!b.stItem.done) return a.stItem.done ? 1 : -1;
        return a.sIdx - b.sIdx;
      });
      const mainItem = grp.items.find(i => !i.subtopic) || grp.items[0];
      const grpDone = subItems.length ? subItems.every(x => x.stItem.done) && !!mainItem?.done : !!mainItem?.done;
      return { grp, idx, mainItem, subItems: subItems.map(x => x.stItem), grpDone };
    }).sort((a, b) => {
      if (a.grpDone !== b.grpDone) return a.grpDone ? 1 : -1;
      return a.idx - b.idx;
    });

    return sortedGroups.map(({ grp, mainItem, subItems, grpDone }) => `
        <div class="inline-flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-100/80 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70 px-2.5 py-1.5 ${grpDone ? 'opacity-65' : ''}">
          <label class="inline-flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" data-toggle-ch="${task.id}:${mainItem.id}" ${mainItem.done ? 'checked' : ''} class="rounded accent-emerald-600" />
            <span class="text-xs font-semibold text-slate-800 dark:text-slate-100 ${mainItem.done ? 'line-through opacity-70' : ''}">
              <span class="text-slate-500 dark:text-slate-400 font-medium">ch:</span> ${escapeHtml(grp.title)}
            </span>
          </label>
          ${subItems.length ? `
            <span class="text-slate-300 dark:text-slate-600 text-xs">|</span>
            <div class="inline-flex flex-wrap items-center gap-1">
              ${subItems.map(stItem => `
                <label class="inline-flex items-center gap-1 cursor-pointer px-2 py-0.5 rounded-lg bg-white/90 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700/80 hover:border-indigo-400/60 transition ${stItem.done ? 'opacity-60' : ''}">
                  <input type="checkbox" data-toggle-ch="${task.id}:${stItem.id}" ${stItem.done ? 'checked' : ''} class="rounded accent-emerald-600" />
                  <span class="text-[11px] text-slate-700 dark:text-slate-300 ${stItem.done ? 'line-through opacity-70' : ''}">${escapeHtml(stItem.subtopic)}</span>
                </label>
              `).join('')}
            </div>
          ` : ''}
        </div>
      `).join('');
  }

  function renderTaskCards() {
    const grid = document.getElementById('taskCardsGrid');
    const dayTasks = getTasksForSelectedDate();
    document.getElementById('taskCountBadge').textContent = `${dayTasks.length} Tasks (${selectedDate})`;

    if (!dayTasks.length) {
      grid.innerHTML = `<div class="col-span-full text-center py-10 text-sm text-slate-400">No scheduled tasks for ${selectedDate}. Add one for this date!</div>`;
      return;
    }

    grid.innerHTML = dayTasks.map(task => {
      const p = taskProgress(task);
      const isThisTaskActive = activeTaskId === task.id;
      const isRunning = isThisTaskActive && !isPaused;
      const isThisPaused = isThisTaskActive && isPaused;
      const rawDurSec = getTaskDurationSeconds(task);
      const lateWasteSec = Math.max(0, Number(task && task.wastedSeconds || 0));
      const effDurSec = Math.max(0, rawDurSec - lateWasteSec);
      const durationHrs = (effDurSec / 3600).toFixed(1).replace(/\.0$/, '');

      const startBtnClass = isRunning
        ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
        : isThisPaused
          ? 'bg-rose-600 hover:bg-rose-700 text-white'
          : 'bg-indigo-600 hover:bg-indigo-700 text-white';
      const startBtnLabel = isRunning ? 'Pause' : isThisPaused ? 'Resume' : 'Start Now';
      const startBtnIcon = isRunning ? 'pause' : 'play';
      const tv = getTaskTimeVisuals(task);
      const cardClass = p.completed
        ? 'task-card-completed'
        : tv.isOvertime
          ? 'bg-white dark:bg-slate-900 border-rose-500/70 task-card-overtime'
          : (p.completed ? 'bg-[#dcfce7] dark:bg-emerald-950/40 border-emerald-400 dark:border-emerald-500/70' : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800');

      return `
        <article class="relative overflow-hidden rounded-2xl border p-4 shadow-sm transition ${cardClass}">
          <div class="task-card-time-bg" style="opacity: ${tv.bgOpacity > 0 ? 1 : 0}; background: ${document.documentElement.classList.contains('dark') ? tv.darkStyle : tv.lightStyle};"></div>


          <div class="relative z-10 space-y-3">
            <div class="flex items-start justify-between gap-2">
              <div>
                <h4 class="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
                  ${escapeHtml(task.subject)}
                </h4>
              </div>
              <div class="flex flex-col items-end gap-1.5 shrink-0">
                <span class="text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                p.completed
                  ? 'bg-emerald-600 text-white'
                  : isRunning
                    ? 'bg-emerald-500 text-white'
                    : isThisPaused
                      ? 'bg-rose-500 text-white'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
              }">
                ${p.completed ? 'COMPLETED' : isRunning ? 'RUNNING' : isThisPaused ? 'PAUSED' : 'SCHEDULED'}
              </span>
                <button type="button" data-toggle-complete-task="${task.id}" title="${p.completed ? 'Mark as Incomplete' : 'Mark as Completed'}" class="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border transition active:scale-95 ${p.completed ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/25' : 'bg-white/80 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:border-emerald-500 hover:text-emerald-600 dark:hover:text-emerald-400'}">${p.completed ? '✓ Done' : '○ Mark Done'}</button>
              </div>
            </div>

            <div class="text-xs text-slate-600 dark:text-slate-300 flex flex-wrap gap-x-3 gap-y-1">
              <span>🕒 ${formatTime12(task.startTime)} - ${formatTime12(task.endTime)} (${durationHrs}h${lateWasteSec > 0 ? ' · -' + formatDurationShort(lateWasteSec) + ' late' : ''})</span>
              <span>📅 ${task.date}</span>
            </div>

            ${(isThisTaskActive || tv.isOvertime) ? `
              <div class="text-xs font-mono font-bold px-2.5 py-1 rounded-lg inline-flex items-center gap-1.5 ${
                tv.isOvertime
                  ? 'bg-rose-600/15 text-rose-700 dark:text-rose-300 border border-rose-500/40'
                  : 'bg-slate-900/5 dark:bg-white/5'
              }">
                ⏱ ${tv.isOvertime ? 'Overtime:' : 'Time Left:'} <span>${formatHMS(tv.remSec)}</span>
              </div>
            ` : ''}

            <!-- Chapters & Sub-topics Checklist (Grouped like sketch: Subject -> chapter : -> sub topics:) -->
            <div class="task-chapters-scroll flex flex-wrap items-center gap-2">
              ${renderTaskChaptersHorizontal(task)}
            </div>

            <!-- Chapter-Based Progress Bar -->
            <div>
              <div class="flex justify-between text-xs font-semibold mb-1">
                <span>Chapters Done: ${p.done} of ${p.total}</span>
                <span>${p.pct}%</span>
              </div>
              <div class="w-full h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div class="h-full rounded-full transition-all duration-500 ${p.completed ? 'bg-emerald-500' : 'bg-indigo-600'}" style="width: ${p.pct}%;"></div>
              </div>
            </div>

            <!-- Actions -->
            <div class="flex items-center justify-between pt-1 gap-2 flex-wrap">
              <div class="flex items-center gap-1.5 flex-wrap">
                <button data-start-task="${task.id}" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold ${startBtnClass} transition">
                  <i data-lucide="${startBtnIcon}" class="w-3.5 h-3.5"></i>
                  ${startBtnLabel}
                </button>
                ${isThisTaskActive ? `
                  <button data-reset-task="${task.id}" class="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition">
                    <i data-lucide="rotate-ccw" class="w-3.5 h-3.5"></i> Reset
                  </button>
                ` : ''}
              </div>
              <div class="flex items-center gap-1.5">
                <button data-reuse-task="${task.id}" title="Copy this task to tomorrow / another date" class="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition">
                  <i data-lucide="copy" class="w-3.5 h-3.5"></i> Reuse
                </button>
                <button data-edit-task="${task.id}" class="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold border border-indigo-200 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition">
                  <i data-lucide="pencil" class="w-3.5 h-3.5"></i> Edit Task
                </button>
                <button data-remove-task="${task.id}" class="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition">
                  <i data-lucide="trash-2" class="w-3.5 h-3.5"></i> Remove
                </button>
              </div>
            </div>

            ${editingTaskId === task.id ? `
              <div data-edit-panel="${task.id}" class="mt-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-indigo-300 dark:border-indigo-700 space-y-3">
                <div class="flex items-center justify-between">
                  <span class="text-xs font-bold text-indigo-600 dark:text-indigo-400">Edit Task (Add / Remove Chapters & Sub-topics)</span>
                  <button type="button" data-cancel-edit="${task.id}" class="text-xs text-slate-500 hover:underline">Close</button>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input type="text" data-edit-subject-input="${task.id}" value="${escapeHtml(task.subject)}" placeholder="Subject" class="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs" />
                  <input type="time" data-edit-start-input="${task.id}" value="${task.startTime}" class="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs" />
                  <input type="time" data-edit-end-input="${task.id}" value="${task.endTime}" class="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs" />
                </div>

                <div class="space-y-1.5 max-h-44 overflow-y-auto">
                  ${(task.chapters || []).map(ch => `
                    <div class="flex items-center justify-between gap-2 text-xs bg-white dark:bg-slate-900 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800">
                      <span class="truncate">${escapeHtml(ch.title)}${ch.subtopic ? ` → <span class="text-indigo-600 dark:text-indigo-400">${escapeHtml(ch.subtopic)}</span>` : ''}</span>
                      <button type="button" data-edit-remove-ch="${task.id}:${ch.id}" class="text-rose-500 font-bold hover:underline shrink-0">Remove</button>
                    </div>
                  `).join('')}
                </div>

                <div class="flex flex-wrap gap-2">
                  <input type="text" data-edit-add-ch-input="${task.id}" placeholder="Chapter name" class="flex-1 min-w-[120px] px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs" />
                  <input type="text" data-edit-add-sub-input="${task.id}" placeholder="Sub-topic (optional)" class="flex-1 min-w-[120px] px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs" />
                  <button type="button" data-edit-add-item="${task.id}" class="px-3 py-1.5 rounded-lg bg-indigo-600/15 text-indigo-700 dark:text-indigo-300 text-xs font-semibold">+ Add</button>
                </div>

                <div class="flex justify-end gap-2">
                  <button type="button" data-cancel-edit="${task.id}" class="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold">Cancel</button>
                  <button type="button" data-save-edit="${task.id}" class="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold">Save Changes</button>
                </div>
              </div>
            ` : ''}
          </div>
        </article>
      `;
    }).join('');
  }

  function getSubjectSyllabusStats(subj) {
    const totalChapters = (subj.chapters || []).length;
    const completedTitles = new Set();
    const inProgressTitles = new Set();

    getTasksForSelectedDate().forEach(t => {
      if (t.subject === subj.name) {
        (t.chapters || []).forEach(ch => {
          const baseTitle = (ch.title || '').trim().toLowerCase();
          if (!baseTitle) return;
          if (ch.done) completedTitles.add(baseTitle);
          else inProgressTitles.add(baseTitle);
        });
      }
    });

    let doneCount = 0;
    (subj.chapters || []).forEach(ch => {
      const key = (ch.title || '').trim().toLowerCase();
      if (ch.done || completedTitles.has(key)) doneCount++;
    });

    const leftCount = Math.max(0, totalChapters - doneCount);
    const pct = totalChapters > 0 ? Math.round((doneCount / totalChapters) * 100) : 0;
    return { totalChapters, doneCount, leftCount, pct };
  }

  function renderSyllabusManager() {
    const container = document.getElementById('syllabusManagerList');
    if (!container) return;

    if (!state.syllabus.length) {
      container.innerHTML = '<div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 text-center text-sm text-slate-400">No subjects in syllabus yet. Add one above!</div>';
      return;
    }

    const activeSubj = state.syllabus.find(s => s.id === selectedSyllabusSubjectId) || null;

    const cardsHtml = `
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        ${state.syllabus.map(subj => {
          const stats = getSubjectSyllabusStats(subj);
          const isSelected = activeSubj && activeSubj.id === subj.id;
          return `
            <div id="subj-card-${subj.id}" data-open-subject="${subj.id}" class="cursor-pointer rounded-2xl border p-5 transition shadow-sm ${
              isSelected
                ? 'bg-indigo-50/70 dark:bg-indigo-950/30 border-indigo-500 ring-2 ring-indigo-500/30'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-indigo-400'
            }">
              <div class="flex items-start justify-between gap-2 mb-3">
                <div class="flex-1 min-w-0">
                  ${editingSubjectId === subj.id ? `
                    <div class="flex flex-wrap items-center gap-1.5" onclick="event.stopPropagation()">
                      <input type="text" data-inline-subj-input="${subj.id}" value="${escapeHtml(subj.name)}" class="flex-1 min-w-[140px] px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-50 dark:bg-slate-950 border border-indigo-400 text-slate-900 dark:text-white focus:outline-none" />
                      <button type="button" data-save-inline-subj="${subj.id}" class="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-indigo-600 text-white hover:bg-indigo-700">Save</button>
                      <button type="button" data-cancel-inline-subj="${subj.id}" class="px-2 py-1 rounded-lg text-[11px] font-semibold border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800">Cancel</button>
                    </div>
                  ` : `
                    <h4 class="font-bold text-base text-slate-900 dark:text-white truncate">${escapeHtml(subj.name)}</h4>
                  `}
                  <p class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Click card to view chapters & sub-topics</p>
                </div>
                <div class="flex items-center gap-1.5" onclick="event.stopPropagation()">
                  ${confirmingDeleteSubjectId === subj.id ? `
                    <button type="button" data-confirm-del-subject="${subj.id}" class="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-rose-600 text-white hover:bg-rose-700">Confirm</button>
                    <button type="button" data-cancel-del-subject="${subj.id}" class="px-2 py-1 rounded-lg text-[11px] font-semibold border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800">Cancel</button>
                  ` : `
                    <button type="button" data-edit-subject="${subj.id}" title="Edit Subject" class="px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800">Edit</button>
                    <button type="button" data-del-subject="${subj.id}" title="Remove Subject" class="px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40">Remove</button>
                  `}
                </div>
              </div>

              <div class="grid grid-cols-3 gap-2 text-center mb-3">
                <div class="p-2 rounded-xl bg-slate-100 dark:bg-slate-800/80">
                  <div class="text-sm font-extrabold">${stats.totalChapters}</div>
                  <div class="text-[10px] text-slate-500 dark:text-slate-400">Chapters</div>
                </div>
                <div class="p-2 rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                  <div class="text-sm font-extrabold">${stats.doneCount}</div>
                  <div class="text-[10px]">Done</div>
                </div>
                <div class="p-2 rounded-xl bg-amber-500/10 text-amber-700 dark:text-amber-300">
                  <div class="text-sm font-extrabold">${stats.leftCount}</div>
                  <div class="text-[10px]">Left</div>
                </div>
              </div>

              <div class="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div class="h-full rounded-full bg-indigo-600 transition-all duration-500" style="width: ${stats.pct}%;"></div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;

    const detailHtml = activeSubj ? `
      <div id="syllabusDetailPanel" class="bg-white dark:bg-slate-900 rounded-2xl border border-indigo-300 dark:border-indigo-700 p-5 space-y-4 shadow-sm scroll-mt-24">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
          <div>
            <span class="text-[11px] uppercase tracking-wider font-semibold text-indigo-600 dark:text-indigo-400">Selected Subject</span>
            <h4 class="font-bold text-lg text-slate-900 dark:text-white">${escapeHtml(activeSubj.name)}</h4>
          </div>
          <div class="flex items-center gap-2">
            <button type="button" data-edit-subject="${activeSubj.id}" class="px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800">Edit Name</button>
            <button type="button" data-del-subject="${activeSubj.id}" class="px-3 py-1.5 rounded-xl text-xs font-semibold border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40">Remove Subject</button>
            <button type="button" id="closeSubjectDetailBtn" class="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-200 dark:bg-slate-800 hover:opacity-90">Close</button>
          </div>
        </div>

        <div class="space-y-3">
          ${(activeSubj.chapters || []).map((ch, idx) => `
            <div class="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 space-y-2.5">
              <div class="flex items-center justify-between gap-2">
                <p class="text-xs font-bold">Chapter ${idx + 1}: ${escapeHtml(ch.title)}</p>
                <div class="flex items-center gap-2">
                  <button type="button" data-edit-chapter="${activeSubj.id}:${ch.id}" class="text-[11px] text-indigo-600 dark:text-indigo-400 hover:underline">Edit</button>
                  <button type="button" data-del-chapter="${activeSubj.id}:${ch.id}" class="text-[11px] text-rose-500 hover:underline">Delete</button>
                </div>
              </div>

              <div class="flex flex-wrap gap-1.5">
                ${(ch.subtopics || []).map((st, sIdx) => `
                  <span class="inline-flex items-center gap-1 text-[11px] px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 dark:bg-indigo-900/60 dark:text-indigo-200">
                    ${escapeHtml(st)}
                    <button type="button" data-del-subtopic="${activeSubj.id}:${ch.id}:${sIdx}" class="hover:text-rose-600 font-bold">×</button>
                  </span>
                `).join('')}
              </div>

              <form data-add-subtopic="${activeSubj.id}:${ch.id}" class="flex gap-2">
                <input type="text" placeholder="Add sub-topic (e.g., Circle, Triangle)" class="flex-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                <button type="submit" class="px-3 py-1.5 rounded-lg bg-indigo-600/10 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-600/20 text-[11px] font-semibold whitespace-nowrap">+ Sub-topic</button>
              </form>
            </div>
          `).join('')}
        </div>

        <form data-add-chapter="${activeSubj.id}" class="flex gap-2 pt-1">
          <input type="text" placeholder="Add new chapter to ${escapeHtml(activeSubj.name)}" class="flex-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          <button type="submit" class="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold whitespace-nowrap">+ Add Chapter</button>
        </form>
      </div>
    ` : '';

    container.innerHTML = cardsHtml + detailHtml;
    if (scrollTargetSubjectId) {
      const targetId = scrollTargetSubjectId;
      scrollTargetSubjectId = null;
      requestAnimationFrame(() => {
        const el = document.getElementById(`subj-card-${targetId}`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          el.classList.add('ring-2', 'ring-indigo-500');
          setTimeout(() => el.classList.remove('ring-2', 'ring-indigo-500'), 1800);
        }
      });
    }
  }

  function renderSyllabusBreakdown() {
    const wrap = document.getElementById('syllabusBreakdown');
    if (!wrap) return;
    const bySubject = {};
    state.tasks.forEach(t => {
      if (!bySubject[t.subject]) bySubject[t.subject] = { done: 0, total: 0 };
      const p = taskProgress(t);
      bySubject[t.subject].done += p.done;
      bySubject[t.subject].total += p.total;
    });

    const entries = Object.entries(bySubject);
    wrap.innerHTML = entries.length
      ? entries.map(([subj, val]) => {
          const pct = val.total ? Math.round((val.done / val.total) * 100) : 0;
          return `
            <div>
              <div class="flex justify-between text-xs font-semibold mb-1">
                <span>${escapeHtml(subj)}</span>
                <span>${val.done}/${val.total} chapters (${pct}%)</span>
              </div>
              <div class="w-full h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div class="h-full rounded-full bg-emerald-500" style="width:${pct}%"></div>
              </div>
            </div>
          `;
        }).join('')
      : '<p class="text-sm text-slate-400">Add tasks with chapters to track progress.</p>';
  }

  function renderAllTasksView() {
    const list = document.getElementById('allTasksList');
    const filtered = state.tasks.filter(t => {
      const done = taskProgress(t).completed;
      if (currentFilter === 'completed') return done;
      if (currentFilter === 'pending') return !done;
      return true;
    });

    list.innerHTML = filtered.length
      ? filtered.map(t => {
          const p = taskProgress(t);
          const isEditing = editingTaskId === t.id;
          return `
            <div class="p-4 rounded-xl border ${p.completed ? 'task-card-completed' : 'border-slate-200 dark:border-slate-800'} space-y-3">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p class="font-bold text-sm">${escapeHtml(t.subject)}</p>
                  <p class="text-xs text-slate-500 dark:text-slate-400">${formatTime12(t.startTime)} - ${formatTime12(t.endTime)} • 📅 ${escapeHtml(t.date || '')} • ${p.done}/${p.total} chapters</p>
                </div>
                <div class="flex items-center gap-2 flex-wrap">
                  <span class="text-xs font-bold px-3 py-1 rounded-full ${p.completed ? 'bg-emerald-600 text-white' : 'bg-indigo-600/15 text-indigo-600 dark:text-indigo-400'}">${p.pct}%</span>
                  <button type="button" data-edit-task="${t.id}" class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-indigo-200 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition">
                    <i data-lucide="pencil" class="w-3.5 h-3.5"></i> Edit
                  </button>
                  <button type="button" data-remove-task="${t.id}" class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition">
                    <i data-lucide="trash-2" class="w-3.5 h-3.5"></i> Remove
                  </button>
                </div>
              </div>

              ${isEditing ? `
                <div data-edit-panel="${t.id}" class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-indigo-300 dark:border-indigo-700 space-y-3">
                  <div class="flex items-center justify-between">
                    <span class="text-xs font-bold text-indigo-600 dark:text-indigo-400">Edit Task (Subject, Time, Date, Chapters)</span>
                    <button type="button" data-cancel-edit="${t.id}" class="text-xs text-slate-500 hover:underline">Close</button>
                  </div>
                  <div class="grid grid-cols-1 sm:grid-cols-4 gap-2">
                    <input type="text" data-edit-subject-input="${t.id}" value="${escapeHtml(t.subject)}" placeholder="Subject" class="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs" />
                    <input type="time" data-edit-start-input="${t.id}" value="${t.startTime}" class="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs" />
                    <input type="time" data-edit-end-input="${t.id}" value="${t.endTime}" class="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs" />
                    <input type="date" data-edit-date-input="${t.id}" value="${escapeHtml(t.date || '')}" class="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs" />
                  </div>
                  <div class="space-y-1.5 max-h-40 overflow-y-auto">
                    ${(t.chapters || []).map(ch => `
                      <div class="flex items-center justify-between gap-2 text-xs bg-white dark:bg-slate-900 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800">
                        <span class="truncate">${escapeHtml(ch.title)}${ch.subtopic ? ` → <span class="text-indigo-600 dark:text-indigo-400">${escapeHtml(ch.subtopic)}</span>` : ''}</span>
                        <button type="button" data-edit-remove-ch="${t.id}:${ch.id}" class="text-rose-500 font-bold hover:underline shrink-0">Remove</button>
                      </div>
                    `).join('')}
                  </div>
                  <div class="flex flex-wrap gap-2">
                    <input type="text" data-edit-add-ch-input="${t.id}" placeholder="Chapter name" class="flex-1 min-w-[120px] px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs" />
                    <input type="text" data-edit-add-sub-input="${t.id}" placeholder="Sub-topic (optional)" class="flex-1 min-w-[120px] px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs" />
                    <button type="button" data-edit-add-item="${t.id}" class="px-3 py-1.5 rounded-lg bg-indigo-600/15 text-indigo-700 dark:text-indigo-300 text-xs font-semibold">+ Add</button>
                  </div>
                  <div class="flex justify-end gap-2">
                    <button type="button" data-cancel-edit="${t.id}" class="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold">Cancel</button>
                    <button type="button" data-save-edit="${t.id}" class="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold">Save Changes</button>
                  </div>
                </div>
              ` : ''}
            </div>
          `;
        }).join('')
      : '<p class="text-sm text-slate-400">No tasks match this filter.</p>';
  }

  function renderTimeline() {
    const el = document.getElementById('timelineContainer');
    const dayTasks = getTasksForSelectedDate();
    if (!dayTasks.length) {
      el.innerHTML = `<p class="text-xs text-slate-400">No blocks scheduled for ${selectedDate}.</p>`;
      return;
    }
    const sorted = [...dayTasks].sort((a, b) => a.startTime.localeCompare(b.startTime));
    el.innerHTML = sorted.map(t => {
      const p = taskProgress(t);
      const badge = p.completed ? 'Completed' : activeTaskId === t.id ? (isPaused ? 'Paused' : 'Running') : 'Scheduled';
      return `
        <div class="p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
          <div class="min-w-0">
            <p class="text-xs font-bold truncate">${escapeHtml(t.subject)}</p>
            <p class="text-[11px] text-slate-500 dark:text-slate-400">${formatTime12(t.startTime)} - ${formatTime12(t.endTime)}</p>
          </div>
          <span class="text-[10px] font-bold px-2 py-0.5 rounded-full ${
            p.completed ? 'bg-emerald-500/15 text-emerald-600' : 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400'
          }">${badge}</span>
        </div>
      `;
    }).join('');
  }

  let rightCalViewYear = null;
  let rightCalViewMonth = null;
  let rightCalControlsBound = false;

  function syncRightCalSelectors(year, month) {
    const monthSel = document.getElementById('rightCalMonthSelect');
    const yearSel = document.getElementById('rightCalYearSelect');
    if (!monthSel || !yearSel) return;

    const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
    if (monthSel.options.length !== 12) {
      monthSel.innerHTML = months.map((m, idx) => `<option value="${idx}">${m}</option>`).join('');
    }
    monthSel.value = String(month);

    const baseYear = new Date().getFullYear();
    const minY = Math.min(baseYear - 3, year - 2);
    const maxY = Math.max(baseYear + 5, year + 2);
    const currentMin = Number(yearSel.dataset.minY || 0);
    const currentMax = Number(yearSel.dataset.maxY || 0);
    if (currentMin !== minY || currentMax !== maxY || yearSel.options.length === 0) {
      const opts = [];
      for (let y = minY; y <= maxY; y++) {
        opts.push(`<option value="${y}">${y}</option>`);
      }
      yearSel.innerHTML = opts.join('');
      yearSel.dataset.minY = String(minY);
      yearSel.dataset.maxY = String(maxY);
    }
    yearSel.value = String(year);
  }

  function bindRightCalControlsOnce() {
    if (rightCalControlsBound) return;
    const prevBtn = document.getElementById('rightCalPrevBtn');
    const nextBtn = document.getElementById('rightCalNextBtn');
    const todayBtn = document.getElementById('rightCalTodayBtn');
    const monthSel = document.getElementById('rightCalMonthSelect');
    const yearSel = document.getElementById('rightCalYearSelect');
    if (!prevBtn || !nextBtn || !todayBtn || !monthSel || !yearSel) return;
    rightCalControlsBound = true;

    prevBtn.addEventListener('click', () => {
      rightCalViewMonth -= 1;
      if (rightCalViewMonth < 0) { rightCalViewMonth = 11; rightCalViewYear -= 1; }
      renderMiniCalendar();
    });

    nextBtn.addEventListener('click', () => {
      rightCalViewMonth += 1;
      if (rightCalViewMonth > 11) { rightCalViewMonth = 0; rightCalViewYear += 1; }
      renderMiniCalendar();
    });

    todayBtn.addEventListener('click', () => {
      const now = new Date();
      rightCalViewYear = now.getFullYear();
      rightCalViewMonth = now.getMonth();
      const iso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      if (typeof selectedDate !== 'undefined') {
        selectedDate = iso;
      }
      renderAll();
    });

    monthSel.addEventListener('change', () => {
      rightCalViewMonth = Number(monthSel.value);
      renderMiniCalendar();
    });

    yearSel.addEventListener('change', () => {
      rightCalViewYear = Number(yearSel.value);
      renderMiniCalendar();
    });
  }

  
  function computeActivitySecondsForDate(iso, todayIso) {
    let sec = 0;
    const tasks = Array.isArray(state.tasks) ? state.tasks : [];
    tasks.forEach(t => {
      if (!t || t.date !== iso) return;
      const spent = Number(t.elapsedSeconds || t.completedSeconds || 0);
      if (spent > 0) {
        sec += spent;
      } else {
        const p = typeof taskProgress === 'function' ? taskProgress(t) : { completed: Boolean(t.completed) };
        if (p && p.completed) {
          sec += Math.max(600, Number(getTaskDurationSeconds ? getTaskDurationSeconds(t) : 1800) || 1800);
        }
      }
    });
    if (iso === todayIso && typeof activeTaskId !== 'undefined' && activeTaskId) {
      const activeTask = tasks.find(t => t.id === activeTaskId);
      if (activeTask && activeTask.date === iso) {
        const plan = Number(getTaskDurationSeconds ? getTaskDurationSeconds(activeTask) : 0) || 0;
        const rem = typeof remainingSeconds === 'number' ? remainingSeconds : plan;
        sec = Math.max(sec, Math.max(0, plan - rem));
      }
    }
    if (iso === todayIso && state && typeof state.studySecondsToday === 'number') {
      sec = Math.max(sec, Number(state.studySecondsToday || 0));
    }
    return Math.max(0, Math.round(sec));
  }

  function getActivityLevel(sec) {
    if (sec <= 0) return 0;
    if (sec < 1800) return 1;      // < 30m
    if (sec < 5400) return 2;      // 30m - 1.5h
    if (sec < 10800) return 3;     // 1.5h - 3h
    return 4;                      // 3h+
  }

  function renderActivityHeatmap() {
    const grid = document.getElementById('activityHeatmapGrid');
    const summaryEl = document.getElementById('activityHeatmapSummary');
    const badgeEl = document.getElementById('activityActiveDaysBadge');
    const readoutEl = document.getElementById('activityHoverReadout');
    if (!grid) return;

    const now = new Date();
    const pad2 = n => String(n).padStart(2, '0');
    const toIso = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
    const todayIso = toIso(now);

    // 12 weeks (84 days) ending today, aligned to columns
    const totalDays = 84;
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (totalDays - 1));
    const cells = [];
    let activeDays = 0;
    let totalSec = 0;

    for (let i = 0; i < totalDays; i++) {
      const dt = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      const iso = toIso(dt);
      const sec = computeActivitySecondsForDate(iso, todayIso);
      const lv = getActivityLevel(sec);
      if (sec > 0) activeDays++;
      totalSec += sec;
      const isSelected = typeof selectedDate !== 'undefined' && iso === selectedDate;
      const label = sec > 0 ? `${iso}: ${formatDurationShort ? formatDurationShort(sec) : Math.round(sec/60) + 'm'} studied` : `${iso}: No study logged`;
      cells.push(
        `<button type="button" data-heatmap-date="${iso}" data-heatmap-label="${label}" title="${label}" class="activity-cell lv-${lv} ${isSelected ? 'is-selected' : ''}"></button>`
      );
    }

    grid.innerHTML = cells.join('');

    if (summaryEl) {
      const hrs = (totalSec / 3600).toFixed(1);
      summaryEl.textContent = `Last 12 weeks · ${hrs} hrs total`;
    }
    if (badgeEl) {
      badgeEl.textContent = `${activeDays} active ${activeDays === 1 ? 'day' : 'days'}`;
    }
    if (readoutEl) {
      const selSec = computeActivitySecondsForDate(selectedDate || todayIso, todayIso);
      readoutEl.textContent = selSec > 0
        ? `${selectedDate}: ${formatDurationShort ? formatDurationShort(selSec) : Math.round(selSec/60) + 'm'}`
        : `${selectedDate || todayIso}: No study`;
    }

    grid.querySelectorAll('[data-heatmap-date]').forEach(btn => {
      btn.addEventListener('mouseenter', () => {
        if (readoutEl) readoutEl.textContent = btn.dataset.heatmapLabel || '';
      });
      btn.addEventListener('click', () => {
        if (typeof selectedDate !== 'undefined') {
          selectedDate = btn.dataset.heatmapDate;
          if (typeof rightCalViewYear !== 'undefined') {
            const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(selectedDate);
            if (m) {
              rightCalViewYear = Number(m[1]);
              rightCalViewMonth = Number(m[2]) - 1;
            }
          }
          renderAll();
        }
      });
    });
  }

  function renderMiniCalendar() {
    bindRightCalControlsOnce();
    const now = new Date();
    const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

    if (rightCalViewYear === null || rightCalViewMonth === null) {
      const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(selectedDate || ''));
      if (m) {
        rightCalViewYear = Number(m[1]);
        rightCalViewMonth = Number(m[2]) - 1;
      } else {
        rightCalViewYear = now.getFullYear();
        rightCalViewMonth = now.getMonth();
      }
    }

    const year = rightCalViewYear;
    const month = rightCalViewMonth;
    syncRightCalSelectors(year, month);

    const labelEl = document.getElementById('calendarMonthLabel');
    if (labelEl) {
      labelEl.textContent = new Date(year, month, 1).toLocaleDateString('en-US', {
        month: 'long', year: 'numeric'
      });
    }

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const headers = ['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(d => `<div class="font-bold text-slate-400 py-1">${d}</div>`);
    const blanks = Array.from({ length: firstDay }, () => '<div></div>');
    const days = Array.from({ length: daysInMonth }, (_, i) => {
      const d = i + 1;
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const isSelected = iso === selectedDate;
      const isToday = iso === todayIso;
      const dayTasks = state.tasks.filter(t => t.date === iso);
      const hasTask = dayTasks.length > 0;
      const cls = isSelected
        ? 'bg-indigo-600 text-white font-bold rounded-lg ring-2 ring-indigo-300/80 shadow-sm'
        : isToday
          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 font-bold rounded-lg ring-1 ring-emerald-500/50'
          : 'hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-700 dark:text-slate-200';
      const dot = hasTask
        ? `<span class="block w-1.5 h-1.5 rounded-full mx-auto mt-0.5 ${isSelected ? 'bg-white' : 'bg-indigo-500'}"></span>`
        : `<span class="block w-1.5 h-1.5 mx-auto mt-0.5 opacity-0"></span>`;
      return `<button type="button" data-cal-date="${iso}" title="${iso} (${dayTasks.length} tasks)" class="py-1.5 leading-none transition ${cls}">${d}${dot}</button>`;
    });

    const calEl = document.getElementById('miniCalendar');
    if (calEl) {
      calEl.innerHTML = [...headers, ...blanks, ...days].join('');
      calEl.querySelectorAll('[data-cal-date]').forEach(btn => {
        btn.addEventListener('click', () => {
          selectedDate = btn.dataset.calDate;
          renderAll();
        });
      });
    }
  }

  function renderDonutStats() {
    let total = 0, done = 0;
    state.tasks.forEach(t => {
      const p = taskProgress(t);
      total += p.total;
      done += p.done;
    });
    const pct = total ? Math.round((done / total) * 100) : 0;
    const circumference = 2 * Math.PI * 38;
    const offset = circumference - (pct / 100) * circumference;
    document.getElementById('donutRing').style.strokeDashoffset = offset;
    document.getElementById('donutPctText').textContent = `${pct}%`;
    document.getElementById('donutDetailText').textContent = `${done} / ${total} done`;
  }

  function renderAnalyticsView() {
    const dates = Object.keys(state.history || {}).sort().reverse();
    document.getElementById('analyticsStats').innerHTML = `
      <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
        <p class="text-xs text-slate-500">Saved Days</p>
        <p class="text-xl font-bold">${dates.length}</p>
      </div>
      <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
        <p class="text-xs text-slate-500">Today Study</p>
        <p class="text-xl font-bold">${(state.studySecondsToday / 3600).toFixed(1)}h</p>
      </div>
      <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
        <p class="text-xs text-slate-500">Active Tasks</p>
        <p class="text-xl font-bold">${state.tasks.length}</p>
      </div>
    `;
    document.getElementById('historyList').innerHTML = dates.length
      ? dates.map(d => {
          const item = state.history[d];
          return `<div class="p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex justify-between">
            <span class="font-semibold">${d}</span>
            <span class="text-slate-500">${(item.tasks || []).length} tasks • ${((item.studySeconds || 0) / 3600).toFixed(1)}h</span>
          </div>`;
        }).join('')
      : '<p class="text-slate-400">No history snapshots yet.</p>';
  }

  // COUNTDOWN TIMER (e.g., 9:00 AM to 11:00 AM = 02:00:00 -> 00:00:00)
  let lastTickMs = Date.now();

  function applyElapsedTick(task) {
    if (!task || isPaused) return;
    const nowMs = Date.now();
    const deltaSec = Math.floor((nowMs - lastTickMs) / 1000);
    if (deltaSec <= 0) return;
    lastTickMs += deltaSec * 1000;

    const wasPositive = remainingSeconds > 0;
    remainingSeconds = remainingSeconds - deltaSec;
    task.remainingSeconds = remainingSeconds;
    state.studySecondsToday = Number(state.studySecondsToday || 0) + deltaSec;
    state.totalStudySeconds = getTotalStudySeconds();
    task.elapsedSeconds = Number(task.elapsedSeconds || 0) + deltaSec;

    const disp = document.getElementById('sessionTimerDisplay');
    if (disp) disp.textContent = formatHMS(remainingSeconds);
    updateTotalStudyCardUI();
    const inlineTimer = document.querySelector(`[data-start-task="${task.id}"]`)?.closest('article')?.querySelector('.font-mono span');
    if (inlineTimer) inlineTimer.textContent = formatHMS(remainingSeconds);

    saveActiveSession(task.id, false, remainingSeconds, lastTickMs);
    saveState();

    if (wasPositive && remainingSeconds <= 0) {
      document.getElementById('activeTaskLabel').textContent = `${task.subject} (Overtime)`;
      renderTaskCards();
      renderTimeline();
      lucide.createIcons();
    } else if (remainingSeconds < 0) {
      const card = document.querySelector(`[data-start-task="${task.id}"]`)?.closest('article');
      const bg = card?.querySelector('.task-card-time-bg');
      if (bg) {
        const tv = getTaskTimeVisuals(task);
        bg.style.opacity = '1';
        bg.style.background = tv.lightStyle;
      }
    }
  }

  function startCountdownLoop(task) {
    if (sessionInterval) clearInterval(sessionInterval);
    lastTickMs = Date.now();
    saveActiveSession(task.id, false, remainingSeconds, lastTickMs);
    sessionInterval = setInterval(() => applyElapsedTick(task), 1000);
  }

  function toggleTaskTimer(taskId) {
    const task = state.tasks.find(t => t.id === taskId);
    if (!task) return;

    if (activeTaskId === taskId) {
      if (!isPaused) {
        clearInterval(sessionInterval);
        sessionInterval = null;
        isPaused = true;
        saveActiveSession(task.id, true, remainingSeconds, Date.now());
        document.getElementById('activeTaskLabel').textContent = `${task.subject} (Paused)`;
      } else {
        recordLateStartIfNeeded(task);
        if (remainingSeconds <= 0) remainingSeconds = getTaskDurationSeconds(task);
        isPaused = false;
        document.getElementById('activeTaskLabel').textContent = `${task.subject} (${task.chapters.length} ch)`;
        startCountdownLoop(task);
        if (typeof saveState === 'function') saveState();
      }
      if (typeof renderAll === 'function') renderAll();
      return;
    }

    if (sessionInterval) clearInterval(sessionInterval);
    activeTaskId = taskId;
    recordLateStartIfNeeded(task);
    isPaused = false;
    remainingSeconds = typeof task.remainingSeconds === 'number' ? task.remainingSeconds : getTaskDurationSeconds(task);
    document.getElementById('activeTaskLabel').textContent = `${task.subject} (${task.chapters.length} ch)`;
    document.getElementById('sessionTimerDisplay').textContent = formatHMS(remainingSeconds);
    document.getElementById('stopSessionBtn').classList.remove('hidden');
    startCountdownLoop(task);
    renderTaskCards();
    renderTimeline();
    lucide.createIcons();
  }

  function resetTaskTimer(taskId) {
    if (activeTaskId !== taskId) return;
    const task = state.tasks.find(t => t.id === taskId);
    if (!task) return;
    if (sessionInterval) clearInterval(sessionInterval);
    sessionInterval = null;
    remainingSeconds = getTaskDurationSeconds(task);
    task.remainingSeconds = remainingSeconds;
    task.elapsedSeconds = 0;
    task.wastedSeconds = 0;
    task.completedSeconds = 0;
    task._lateStartRecorded = false;
    delete task._completionSnapshot;
    isPaused = true;
    document.getElementById('sessionTimerDisplay').textContent = formatHMS(remainingSeconds);
    saveActiveSession(task.id, true, remainingSeconds, Date.now());
    document.getElementById('activeTaskLabel').textContent = `${task.subject} (Reset)`;
    renderTaskCards();
    renderTimeline();
    lucide.createIcons();
  }

  function killStopwatch() {
    if (sessionInterval) clearInterval(sessionInterval);
    sessionInterval = null;
    activeTaskId = null;
    isPaused = false;
    remainingSeconds = 0;
    document.getElementById('activeTaskLabel').textContent = 'No task started';
    document.getElementById('sessionTimerDisplay').textContent = '00:00:00';
    clearActiveSessionStorage();
    document.getElementById('stopSessionBtn').classList.add('hidden');
  }

  function stopSession() {
    killStopwatch();
    saveState();
    renderAll();
  }

  function initBulkTransferTasksUI() {
    const dateInput = document.getElementById('transferTargetDate');
    const btn = document.getElementById('transferDayTasksBtn');
    const status = document.getElementById('transferTasksStatus');
    if (!btn || !dateInput) return;

    // Default target date to tomorrow
    const setDefaultTomorrow = () => {
      const base = new Date(`${selectedDate}T00:00:00`);
      if (!Number.isNaN(base.getTime())) {
        base.setDate(base.getDate() + 1);
        dateInput.value = getLocalDateKey(base);
      }
    };
    setDefaultTomorrow();

    btn.addEventListener('click', () => {
      const targetDate = (dateInput.value || '').trim();
      const fromDate = selectedDate || getLocalDateKey();

      if (!/^\d{4}-\d{2}-\d{2}$/.test(targetDate)) {
        if (status) status.textContent = 'Select a valid target date first.';
        return;
      }
      if (targetDate === fromDate) {
        if (status) status.textContent = 'Pick a different date to transfer tasks.';
        return;
      }

      const sourceTasks = (state.tasks || []).filter(task => (task.date || getLocalDateKey()) === fromDate);
      if (!sourceTasks.length) {
        if (status) status.textContent = 'No tasks found on this date.';
        return;
      }

      const clonedTasks = sourceTasks.map((task, idx) => {
        const clonedChapters = (task.chapters || []).map((ch, cIdx) => ({
          ...ch,
          id: `ch_${Date.now()}_${idx}_${cIdx}`,
          done: false
        }));
        const cloned = {
          ...task,
          id: `t_${Date.now()}_${idx}`,
          date: targetDate,
          chapters: clonedChapters,
          elapsedSeconds: 0,
          wastedSeconds: 0,
          completed: false,
          _completionToastShown: false,
          _completionSnapshot: null
        };
        cloned.remainingSeconds = getTaskDurationSeconds(cloned);
        return cloned;
      });

      state.tasks.push(...clonedTasks);
      const movedCount = clonedTasks.length;

      selectedDate = targetDate;
      document.querySelectorAll('.dateInput').forEach(el => { el.value = selectedDate; });
      saveState();
      renderAll();

      if (status) {
        status.textContent = `Repeated ${movedCount} fresh task${movedCount === 1 ? '' : 's'} on ${targetDate} (${fromDate} kept)!`;
        clearTimeout(status._t);
        status._t = setTimeout(() => { status.textContent = ''; }, 4500);
      }
    });

    const delBtn = document.getElementById('deleteDayTasksBtn');
    if (delBtn) {
      let pendingConfirm = false;
      let confirmTimer = null;

      const resetConfirm = () => {
        pendingConfirm = false;
        delBtn.textContent = 'Delete Day Tasks';
        if (confirmTimer) { clearTimeout(confirmTimer); confirmTimer = null; }
      };

      delBtn.addEventListener('click', () => {
        const dayKey = selectedDate || getLocalDateKey();
        const dayTasks = (state.tasks || []).filter(t => (t.date || getLocalDateKey()) === dayKey);
        if (!dayTasks.length) {
          if (status) status.textContent = `No tasks to delete on ${dayKey}.`;
          return;
        }

        if (!pendingConfirm) {
          pendingConfirm = true;
          delBtn.textContent = `Confirm Delete (${dayTasks.length})`;
          if (status) status.textContent = `Click again to delete all ${dayTasks.length} task(s) on ${dayKey}.`;
          confirmTimer = setTimeout(resetConfirm, 4500);
          return;
        }

        const removedIds = new Set(dayTasks.map(t => t.id));
        try {
          const BIN_KEY = 'sahil_study_room_task_bin_v1';
          const rawBin = localStorage.getItem(BIN_KEY);
          const curBin = rawBin ? JSON.parse(rawBin) : [];
          const now = Date.now();
          state.tasks.forEach((t, origIdx) => {
            if (t && removedIds.has(t.id)) {
              const dup = curBin.some(x => x.task && String(x.task.id) === String(t.id) && (now - (x.ts || 0)) < 1500);
              if (!dup) {
                curBin.unshift({
                  binId: 'bin_' + now + '_' + Math.random().toString(36).slice(2, 7),
                  ts: now,
                  deletedAt: new Date(now).toISOString(),
                  index: Number(origIdx || 0),
                  taskDate: (t && t.date) ? t.date : dayKey,
                  task: JSON.parse(JSON.stringify(t))
                });
              }
            }
          });
          localStorage.setItem(BIN_KEY, JSON.stringify(curBin.slice(0, 60)));
          const badge = document.getElementById('recycleBinCountBadge');
          if (badge) badge.textContent = String(curBin.slice(0, 60).length);
        } catch (eBin) {}
        if (activeTaskId && removedIds.has(activeTaskId)) {
          killStopwatch();
        }
        if (editingTaskId && removedIds.has(editingTaskId)) {
          editingTaskId = null;
        }
        state.tasks = (state.tasks || []).filter(t => !removedIds.has(t.id));
        resetConfirm();
        saveState();
        renderAll();

        if (status) {
          status.textContent = `Deleted ${removedIds.size} task${removedIds.size === 1 ? '' : 's'} on ${dayKey}.`;
          clearTimeout(status._t);
          status._t = setTimeout(() => { status.textContent = ''; }, 4500);
        }
      });
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    initReminderBellUI();
    initBulkTransferTasksUI();
    const savedTheme = localStorage.getItem(THEME_KEY) || 'light';
    applyTheme(savedTheme);

    let lastObservedDate = getLocalDateKey();
    selectedDate = lastObservedDate;
    document.querySelectorAll('.dateInput').forEach(el => { el.value = lastObservedDate; });

    const syncDateRollover = () => {
      const currentLocalDate = getLocalDateKey();
      if (currentLocalDate !== lastObservedDate) {
        const prevDate = lastObservedDate;
        lastObservedDate = currentLocalDate;
        if (selectedDate === prevDate) {
          selectedDate = currentLocalDate;
        }
        document.querySelectorAll('.dateInput').forEach(el => {
          if (!el.value || el.value === prevDate) {
            el.value = currentLocalDate;
          }
        });
        if (activeTaskId) {
          const activeTask = state.tasks.find(t => t.id === activeTaskId);
          if (activeTask && activeTask.date !== selectedDate) {
            killStopwatch();
          }
        }
        renderAll();
      }
    };
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        syncDateRollover();
        if (activeTaskId && !isPaused) {
          const t = state.tasks.find(x => x.id === activeTaskId);
          if (t) applyElapsedTick(t);
        }
      }
    });
    window.addEventListener('focus', () => {
      syncDateRollover();
      if (activeTaskId && !isPaused) {
        const t = state.tasks.find(x => x.id === activeTaskId);
        if (t) applyElapsedTick(t);
      }
    });

    document.getElementById('themeToggleBtn').addEventListener('click', () => {
      const next = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
      applyTheme(next);
    });

    const sidebar = document.getElementById('sidebar');
    document.getElementById('openSidebarBtn').addEventListener('click', () => sidebar.classList.remove('-translate-x-full'));
    document.getElementById('closeSidebarBtn').addEventListener('click', () => sidebar.classList.add('-translate-x-full'));

    document.querySelectorAll('.nav-link').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.nav-link').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const view = btn.dataset.view;
        document.querySelectorAll('[id^="view-"]').forEach(v => v.classList.add('hidden'));
        document.getElementById(`view-${view}`).classList.remove('hidden');
        sidebar.classList.add('-translate-x-full');
      });
    });

    // Mode switch: Custom vs Existing (Syllabus) across ALL task panels (Sidebar + My Tasks)
    const setMode = (mode) => {
      taskAddMode = mode;
      document.querySelectorAll('.modeCustomBtn').forEach(btn => {
        const isSidebar = !!btn.closest('#sidebar');
        btn.className = isSidebar
          ? `modeCustomBtn px-2 py-1 rounded-md text-[10px] font-semibold transition ${mode === 'custom' ? 'bg-white text-indigo-700' : 'text-slate-300'}`
          : `modeCustomBtn px-3 py-1.5 rounded-lg text-xs font-semibold transition ${mode === 'custom' ? 'bg-white dark:bg-slate-900 shadow-sm text-indigo-600 dark:text-indigo-400' : 'text-slate-600 dark:text-slate-300'}`;
      });
      document.querySelectorAll('.modeExistingBtn').forEach(btn => {
        const isSidebar = !!btn.closest('#sidebar');
        btn.className = isSidebar
          ? `modeExistingBtn px-2 py-1 rounded-md text-[10px] font-semibold transition ${mode === 'existing' ? 'bg-white text-indigo-700' : 'text-slate-300'}`
          : `modeExistingBtn px-3 py-1.5 rounded-lg text-xs font-semibold transition ${mode === 'existing' ? 'bg-white dark:bg-slate-900 shadow-sm text-indigo-600 dark:text-indigo-400' : 'text-slate-600 dark:text-slate-300'}`;
      });
      document.querySelectorAll('.customTaskFields').forEach(el => el.classList.toggle('hidden', mode !== 'custom'));
      document.querySelectorAll('.existingTaskFields').forEach(el => el.classList.toggle('hidden', mode !== 'existing'));
      if (mode === 'existing') renderExistingPicker();
    };

    document.querySelectorAll('.modeCustomBtn').forEach(btn => btn.addEventListener('click', () => setMode('custom')));
    document.querySelectorAll('.modeExistingBtn').forEach(btn => btn.addEventListener('click', () => setMode('existing')));
    document.querySelectorAll('.existingSubjectSelect').forEach(sel => sel.addEventListener('change', renderExistingPicker));

    // Draft Chapters (Custom) across all forms
    document.querySelectorAll('.taskForm').forEach(form => {
      const addBtn = form.querySelector('.addChapterBtn');
      const chInp = form.querySelector('.chapterInput');
      const addDraftChapter = () => {
        const val = (chInp?.value || '').trim();
        if (!val) return;
        draftChapters.push(val);
        chInp.value = '';
        renderDraftChapters();
      };
      addBtn?.addEventListener('click', addDraftChapter);
      chInp?.addEventListener('keydown', e => {
        if (e.key === 'Enter') {
          e.preventDefault();
          addDraftChapter();
        }
      });

      form.querySelector('.resetFormBtn')?.addEventListener('click', () => {
        draftChapters = [];
        form.reset();
        form.querySelectorAll('.dateInput').forEach(el => { el.value = getLocalDateKey(); });
        renderDraftChapters();
        renderExistingPicker();
      });

      form.addEventListener('submit', e => {
        e.preventDefault();
        const startTime = form.querySelector('.startTimeInput')?.value || '09:00';
        const endTime = form.querySelector('.endTimeInput')?.value || '13:00';
        const date = form.querySelector('.dateInput')?.value || getLocalDateKey();

        let subject = '';
        let chaptersList = [];

        if (taskAddMode === 'custom') {
          const subjInp = form.querySelector('.subjectInput');
          subject = (subjInp?.value || '').trim();
          if (!subject) return alert('Please enter a subject name.');
          const pendingCh = (chInp?.value || '').trim();
          if (pendingCh) {
            draftChapters.push(pendingCh);
            if (chInp) chInp.value = '';
          }
          const rawList = draftChapters.length ? [...draftChapters] : ['General Revision'];
          chaptersList = rawList.map(title => ({ title, subtopic: '' }));
          draftChapters = [];
          if (subjInp) subjInp.value = '';
        } else {
          const subjSel = form.querySelector('.existingSubjectSelect');
          const subj = state.syllabus.find(s => s.id === subjSel?.value);
          if (!subj) return alert('Please select a subject.');
          subject = subj.name;
          const checked = Array.from(form.querySelectorAll('.existing-topic-cb:checked'));
          if (!checked.length) return alert('Please select at least one chapter or sub-topic.');
          chaptersList = checked.map(cb => ({
            title: cb.dataset.chapter || cb.value,
            subtopic: cb.dataset.subtopic || ''
          }));
        }

        state.tasks.push({
          id: 't_' + Date.now(),
          subject,
          startTime,
          endTime,
          date,
          chapters: chaptersList.map((item, i) => ({
            id: `ch_${Date.now()}_${i}`,
            title: item.title,
            subtopic: item.subtopic,
            done: false
          }))
        });

        saveState();
        renderAll();
      });
    });

    document.querySelectorAll('.draftChaptersContainer').forEach(container => {
      container.addEventListener('click', e => {
        const idx = e.target.dataset.removeDraft;
        if (idx !== undefined) {
          draftChapters.splice(Number(idx), 1);
          renderDraftChapters();
        }
      });
    });

    // Syllabus Manager Events
    document.getElementById('addSubjectForm')?.addEventListener('submit', e => {
      e.preventDefault();
      const inp = document.getElementById('newSubjectName');
      const name = inp.value.trim();
      if (!name) return;
      const newSubjId = 'sub_' + Date.now();
      state.syllabus.push({ id: newSubjId, name, chapters: [] });
      scrollTargetSubjectId = newSubjId;
      inp.value = '';
      saveState();
      renderAll();
    });

    document.getElementById('syllabusManagerList')?.addEventListener('submit', e => {
      const addChSubjId = e.target.dataset.addChapter;
      if (addChSubjId) {
        e.preventDefault();
        const inp = e.target.querySelector('input');
        const title = inp.value.trim();
        if (!title) return;
        const subj = state.syllabus.find(s => s.id === addChSubjId);
        if (subj) {
          subj.chapters.push({ id: 'ch_' + Date.now(), title, subtopics: [] });
          saveState();
          renderAll();
        }
        return;
      }

      const addSubSpec = e.target.dataset.addSubtopic;
      if (addSubSpec) {
        e.preventDefault();
        const [subjId, chId] = addSubSpec.split(':');
        const inp = e.target.querySelector('input');
        const val = inp.value.trim();
        if (!val) return;
        const ch = state.syllabus.find(s => s.id === subjId)?.chapters.find(c => c.id === chId);
        if (ch) {
          ch.subtopics = ch.subtopics || [];
          ch.subtopics.push(val);
          saveState();
          renderAll();
        }
      }
    });

    document.getElementById('syllabusManagerList')?.addEventListener('click', e => {
      if (e.target.closest('#closeSubjectDetailBtn')) {
        selectedSyllabusSubjectId = null;
        renderAll();
        return;
      }

      const editSubjBtn = e.target.closest('[data-edit-subject]');
      if (editSubjBtn) {
        e.preventDefault();
        e.stopPropagation();
        editingSubjectId = editSubjBtn.dataset.editSubject;
        confirmingDeleteSubjectId = null;
        renderSyllabusManager();
        requestAnimationFrame(() => {
          const inp = document.querySelector(`[data-inline-subj-input="${editingSubjectId}"]`);
          if (inp) { inp.focus(); inp.select(); }
        });
        return;
      }

      const saveInlineBtn = e.target.closest('[data-save-inline-subj]');
      if (saveInlineBtn) {
        e.preventDefault();
        e.stopPropagation();
        const subjId = saveInlineBtn.dataset.saveInlineSubj;
        const subj = state.syllabus.find(s => s.id === subjId);
        const inp = document.querySelector(`[data-inline-subj-input="${subjId}"]`);
        const nextName = (inp?.value || '').trim();
        if (subj && nextName) {
          const prevName = subj.name;
          subj.name = nextName;
          (state.tasks || []).forEach(t => {
            if (t.subject === prevName) t.subject = nextName;
          });
          editingSubjectId = null;
          saveState();
          renderAll();
        }
        return;
      }

      const cancelInlineBtn = e.target.closest('[data-cancel-inline-subj]');
      if (cancelInlineBtn) {
        e.preventDefault();
        e.stopPropagation();
        editingSubjectId = null;
        renderSyllabusManager();
        return;
      }

      const delSubjBtn = e.target.closest('[data-del-subject]');
      if (delSubjBtn) {
        e.preventDefault();
        e.stopPropagation();
        confirmingDeleteSubjectId = delSubjBtn.dataset.delSubject;
        editingSubjectId = null;
        renderSyllabusManager();
        return;
      }

      const confirmDelBtn = e.target.closest('[data-confirm-del-subject]');
      if (confirmDelBtn) {
        e.preventDefault();
        e.stopPropagation();
        const subjId = confirmDelBtn.dataset.confirmDelSubject;
        state.syllabus = state.syllabus.filter(s => s.id !== subjId);
        if (selectedSyllabusSubjectId === subjId) selectedSyllabusSubjectId = null;
        confirmingDeleteSubjectId = null;
        saveState();
        renderAll();
        return;
      }

      const cancelDelBtn = e.target.closest('[data-cancel-del-subject]');
      if (cancelDelBtn) {
        e.preventDefault();
        e.stopPropagation();
        confirmingDeleteSubjectId = null;
        renderSyllabusManager();
        return;
      }

      const editChBtn = e.target.closest('[data-edit-chapter]');
      if (editChBtn) {
        const [subjId, chId] = editChBtn.dataset.editChapter.split(':');
        const ch = state.syllabus.find(s => s.id === subjId)?.chapters.find(c => c.id === chId);
        if (!ch) return;
        const nextTitle = prompt('Edit chapter name:', ch.title);
        if (nextTitle && nextTitle.trim()) {
          ch.title = nextTitle.trim();
          saveState();
          renderAll();
        }
        return;
      }

      if (e.target.closest('[data-inline-subj-input]')) return;
      const openCard = e.target.closest('[data-open-subject]');
      if (openCard) {
        const id = openCard.dataset.openSubject;
        const willOpen = selectedSyllabusSubjectId !== id;
        selectedSyllabusSubjectId = willOpen ? id : null;
        renderAll();
        if (willOpen) {
          requestAnimationFrame(() => {
            scrollToSyllabusDetail();
            setTimeout(scrollToSyllabusDetail, 120);
          });
        }
        return;
      }

      const delCh = e.target.dataset.delChapter;
      if (delCh) {
        const [subjId, chId] = delCh.split(':');
        const subj = state.syllabus.find(s => s.id === subjId);
        if (subj) {
          subj.chapters = subj.chapters.filter(c => c.id !== chId);
          saveState();
          renderAll();
        }
        return;
      }

      const delSub = e.target.dataset.delSubtopic;
      if (delSub) {
        const [subjId, chId, sIdx] = delSub.split(':');
        const ch = state.syllabus.find(s => s.id === subjId)?.chapters.find(c => c.id === chId);
        if (ch && ch.subtopics) {
          ch.subtopics.splice(Number(sIdx), 1);
          saveState();
          renderAll();
        }
      }
    });

    // Task Card Events
    document.getElementById('syllabusManagerList')?.addEventListener('keydown', e => {
      const inp = e.target.closest('[data-inline-subj-input]');
      if (!inp) return;
      const subjId = inp.dataset.inlineSubjInput;
      if (e.key === 'Enter') {
        e.preventDefault();
        const subj = state.syllabus.find(s => s.id === subjId);
        const nextName = inp.value.trim();
        if (subj && nextName) {
          const prevName = subj.name;
          subj.name = nextName;
          (state.tasks || []).forEach(t => {
            if (t.subject === prevName) t.subject = nextName;
          });
          editingSubjectId = null;
          saveState();
          renderAll();
        }
      } else if (e.key === 'Escape') {
        editingSubjectId = null;
        renderSyllabusManager();
      }
    });

        document.getElementById('taskCardsGrid')?.addEventListener('change', e => {
      const spec = e.target.dataset.toggleCh;
      if (!spec) return;
      const [taskId, chId] = spec.split(':');
      const task = state.tasks.find(t => t.id === taskId);
      const ch = task?.chapters.find(c => c.id === chId);
      if (!task || !ch) return;

      const checked = e.target.checked;
      ch.done = checked;

      const sameChapterItems = task.chapters.filter(
        c => (c.title || '').trim().toLowerCase() === (ch.title || '').trim().toLowerCase()
      );
      const subItems = sameChapterItems.filter(c => c.subtopic);
      const mainItem = sameChapterItems.find(c => !c.subtopic);

      if (ch.subtopic) {
        // Sub-topic toggled -> if all sub-topics are done, auto-tick chapter; otherwise untick chapter
        if (mainItem && subItems.length) {
          mainItem.done = subItems.every(s => s.done);
        }
      } else {
        // Chapter toggled -> sync all its sub-topics
        subItems.forEach(s => { s.done = checked; });
      }

      const progAfter = taskProgress(task);
      if (progAfter.completed) {
        if (activeTaskId === task.id) {
          if (!task._completionSnapshot) {
            task.remainingSeconds = remainingSeconds;
          }
          killStopwatch();
        }
        if (task._completionSnapshot) {
          // Restore original first-completion metrics so untick/re-tick never corrupts final analysis
          task.remainingSeconds = task._completionSnapshot.remainingSeconds;
          task.elapsedSeconds = task._completionSnapshot.elapsedSeconds;
          task.wastedSeconds = task._completionSnapshot.wastedSeconds;
          task.completedSeconds = task._completionSnapshot.completedSeconds;
        } else {
          task._completionSnapshot = {
            remainingSeconds: typeof task.remainingSeconds === 'number' ? task.remainingSeconds : getTaskDurationSeconds(task),
            elapsedSeconds: Number(task.elapsedSeconds || 0),
            wastedSeconds: Number(task.wastedSeconds || 0),
            completedSeconds: Number(task.completedSeconds || task.elapsedSeconds || 0)
          };
        }
        const finalRem = typeof task.remainingSeconds === 'number' ? task.remainingSeconds : 0;
        const isOvertimeDone = finalRem < 0;
        if (!task._completionToastShown) {
          task._completionToastShown = true;
          showTaskCompletionFeedback(task, isOvertimeDone);
        }
      } else {
        task._completionToastShown = false;
      }
      saveState();
      renderAll();
    });

    document.getElementById('taskCardsGrid')?.addEventListener('click', e => {
      const startBtn = e.target.closest('[data-start-task]');
      if (startBtn) return toggleTaskTimer(startBtn.dataset.startTask);

      const resetBtn = e.target.closest('[data-reset-task]');
      if (resetBtn) return resetTaskTimer(resetBtn.dataset.resetTask);

      const reuseBtn = e.target.closest('[data-reuse-task]');
      if (reuseBtn) {
        const srcId = reuseBtn.dataset.reuseTask;
        const src = state.tasks.find(t => t.id === srcId);
        if (!src) return;
        const baseD = new Date((src.date || selectedDate) + 'T00:00:00');
        baseD.setDate(baseD.getDate() + 1);
        const defaultNextDate = getLocalDateKey(baseD);
        let targetDate = defaultNextDate;
        try {
          const picked = window.prompt('Reuse task for date (YYYY-MM-DD):', defaultNextDate);
          if (picked === null) return;
          if (/^\d{4}-\d{2}-\d{2}$/.test(picked.trim())) targetDate = picked.trim();
        } catch {}
        const newId = 't_' + Date.now();
        const clonedChapters = (src.chapters || []).map((ch, idx) => ({
          ...ch,
          id: 'c_' + Date.now() + '_' + idx,
          done: false
        }));
        const clonedTask = {
          id: newId,
          subject: src.subject,
          startTime: src.startTime,
          endTime: src.endTime,
          date: targetDate,
          chapters: clonedChapters,
          elapsedSeconds: 0,
          wastedSeconds: 0,
          completed: false
        };
        clonedTask.remainingSeconds = getTaskDurationSeconds(clonedTask);
        state.tasks.push(clonedTask);
        selectedDate = targetDate;
        editingTaskId = newId;
        saveState();
        renderAll();
        return;
      }

      const editBtn = e.target.closest('[data-edit-task]');
      if (editBtn) {
        const id = editBtn.dataset.editTask;
        editingTaskId = editingTaskId === id ? null : id;
        renderAll();
        return;
      }

      const cancelEditBtn = e.target.closest('[data-cancel-edit]');
      if (cancelEditBtn) {
        editingTaskId = null;
        renderAll();
        return;
      }

      const removeChBtn = e.target.closest('[data-edit-remove-ch]');
      if (removeChBtn) {
        const [taskId, chId] = removeChBtn.dataset.editRemoveCh.split(':');
        const task = state.tasks.find(t => t.id === taskId);
        if (task) {
          task.chapters = task.chapters.filter(c => c.id !== chId);
          saveState();
          renderAll();
        }
        return;
      }

      const addItemBtn = e.target.closest('[data-edit-add-item]');
      if (addItemBtn) {
        const taskId = addItemBtn.dataset.editAddItem;
        const task = state.tasks.find(t => t.id === taskId);
        const panel = addItemBtn.closest('[data-edit-panel]');
        if (!task || !panel) return;
        const chInp = panel.querySelector(`[data-edit-add-ch-input="${taskId}"]`);
        const subInp = panel.querySelector(`[data-edit-add-sub-input="${taskId}"]`);
        const chTitle = (chInp?.value || '').trim();
        const subTitle = (subInp?.value || '').trim();
        if (!chTitle && !subTitle) return;

        const finalTitle = chTitle || (task.chapters[0]?.title || 'General Revision');
        task.chapters.push({
          id: `ch_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          title: finalTitle,
          subtopic: subTitle,
          done: false
        });
        saveState();
        renderAll();
        return;
      }

      const saveEditBtn = e.target.closest('[data-save-edit]');
      if (saveEditBtn) {
        const taskId = saveEditBtn.dataset.saveEdit;
        const task = state.tasks.find(t => t.id === taskId);
        const panel = saveEditBtn.closest('[data-edit-panel]');
        if (!task || !panel) return;
        const subjVal = (panel.querySelector(`[data-edit-subject-input="${taskId}"]`)?.value || '').trim();
        const startVal = panel.querySelector(`[data-edit-start-input="${taskId}"]`)?.value || task.startTime;
        const endVal = panel.querySelector(`[data-edit-end-input="${taskId}"]`)?.value || task.endTime;
        if (subjVal) task.subject = subjVal;
        task.startTime = startVal;
        task.endTime = endVal;
        editingTaskId = null;
        saveState();
        renderAll();
        return;
      }

      const remBtn = e.target.closest('[data-remove-task]');
      if (remBtn) {
        const id = remBtn.dataset.removeTask;
        if (activeTaskId === id) killStopwatch();
        if (editingTaskId === id) editingTaskId = null;
        state.tasks = state.tasks.filter(t => t.id !== id);
        saveState();
        renderAll();
      }
    });

    document.getElementById('stopSessionBtn').addEventListener('click', stopSession);

    document.querySelectorAll('.filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        currentFilter = btn.dataset.filter;
        renderAllTasksView();
      });
    });

    document.getElementById('allTasksList')?.addEventListener('click', e => {
      const editBtn = e.target.closest('[data-edit-task]');
      if (editBtn) {
        const id = editBtn.dataset.editTask;
        editingTaskId = editingTaskId === id ? null : id;
        renderAll();
        return;
      }

      const cancelEditBtn = e.target.closest('[data-cancel-edit]');
      if (cancelEditBtn) {
        editingTaskId = null;
        renderAll();
        return;
      }

      const removeChBtn = e.target.closest('[data-edit-remove-ch]');
      if (removeChBtn) {
        const [taskId, chId] = removeChBtn.dataset.editRemoveCh.split(':');
        const task = state.tasks.find(t => t.id === taskId);
        if (task) {
          task.chapters = task.chapters.filter(c => c.id !== chId);
          saveState();
          renderAll();
        }
        return;
      }

      const addItemBtn = e.target.closest('[data-edit-add-item]');
      if (addItemBtn) {
        const taskId = addItemBtn.dataset.editAddItem;
        const task = state.tasks.find(t => t.id === taskId);
        const panel = addItemBtn.closest('[data-edit-panel]');
        if (!task || !panel) return;
        const chInp = panel.querySelector(`[data-edit-add-ch-input="${taskId}"]`);
        const subInp = panel.querySelector(`[data-edit-add-sub-input="${taskId}"]`);
        const chTitle = (chInp?.value || '').trim();
        const subTitle = (subInp?.value || '').trim();
        if (!chTitle && !subTitle) return;
        const finalTitle = chTitle || (task.chapters[0]?.title || 'General Revision');
        task.chapters.push({
          id: `ch_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          title: finalTitle,
          subtopic: subTitle,
          done: false
        });
        saveState();
        renderAll();
        return;
      }

      const saveEditBtn = e.target.closest('[data-save-edit]');
      if (saveEditBtn) {
        const taskId = saveEditBtn.dataset.saveEdit;
        const task = state.tasks.find(t => t.id === taskId);
        const panel = saveEditBtn.closest('[data-edit-panel]');
        if (!task || !panel) return;
        const subjVal = (panel.querySelector(`[data-edit-subject-input="${taskId}"]`)?.value || '').trim();
        const startVal = panel.querySelector(`[data-edit-start-input="${taskId}"]`)?.value || task.startTime;
        const endVal = panel.querySelector(`[data-edit-end-input="${taskId}"]`)?.value || task.endTime;
        const dateVal = panel.querySelector(`[data-edit-date-input="${taskId}"]`)?.value || task.date;
        if (subjVal) task.subject = subjVal;
        task.startTime = startVal;
        task.endTime = endVal;
        task.date = dateVal;
        editingTaskId = null;
        saveState();
        renderAll();
        return;
      }

      const remBtn = e.target.closest('[data-remove-task]');
      if (remBtn) {
        const id = remBtn.dataset.removeTask;
        if (activeTaskId === id) killStopwatch();
        if (editingTaskId === id) editingTaskId = null;
        state.tasks = state.tasks.filter(t => t.id !== id);
        saveState();
        renderAll();
      }
    });

    document.getElementById('saveNotesBtn').addEventListener('click', () => {
      state.notes = document.getElementById('notesTextarea').value;
      saveState();
      alert('Notes saved!');
    });

    document.getElementById('exportJsonBtn').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `sahil-study-room-${getLocalDateKey()}.json`;
      a.click();
    });

    const importInput = document.getElementById('importJsonInput');
    document.getElementById('importJsonBtn').addEventListener('click', () => importInput.click());
    importInput.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const parsed = JSON.parse(text);
        if (!parsed || typeof parsed !== 'object') throw new Error('Invalid JSON file.');
        state = {
          ...defaultState,
          ...parsed,
          syllabus: Array.isArray(parsed.syllabus) && parsed.syllabus.length ? parsed.syllabus : state.syllabus,
          tasks: Array.isArray(parsed.tasks) ? parsed.tasks : []
        };
        saveState();
        renderAll();
        alert('Local JSON backup imported successfully!');
      } catch (err) {
        alert(`Import failed: ${err.message}`);
      } finally {
        importInput.value = '';
      }
    });

    // Pomodoro
    const updatePomo = () => {
      const m = String(Math.floor(pomoSeconds / 60)).padStart(2, '0');
      const s = String(pomoSeconds % 60).padStart(2, '0');
      document.getElementById('pomoDisplay').textContent = `${m}:${s}`;
    };
    document.getElementById('pomoStartBtn').addEventListener('click', () => {
      if (pomoInterval) return;
      pomoInterval = setInterval(() => {
        if (pomoSeconds > 0) { pomoSeconds--; updatePomo(); }
        else { clearInterval(pomoInterval); pomoInterval = null; }
      }, 1000);
    });
    document.getElementById('pomoPauseBtn').addEventListener('click', () => {
      clearInterval(pomoInterval);
      pomoInterval = null;
    });
    document.getElementById('pomoResetBtn').addEventListener('click', () => {
      clearInterval(pomoInterval);
      pomoInterval = null;
      pomoSeconds = 25 * 60;
      updatePomo();
    });

    // GitHub Sync UI
    const ghCfg = GitHubDB.getConfig();
    document.getElementById('ghOwner').value = ghCfg.owner || '';
    document.getElementById('ghRepo').value = ghCfg.repo || '';
    document.getElementById('ghBranch').value = ghCfg.branch || 'main';
    document.getElementById('ghToken').value = ghCfg.token || '';

    const readGhForm = () => ({
      owner: document.getElementById('ghOwner').value.trim(),
      repo: document.getElementById('ghRepo').value.trim(),
      branch: document.getElementById('ghBranch').value.trim() || 'main',
      token: document.getElementById('ghToken').value.trim()
    });

    document.getElementById('saveGhConfigBtn').addEventListener('click', () => {
      const cfg = readGhForm();
      GitHubDB.saveConfig(cfg);
      document.getElementById('ghStatusMsg').textContent = cfg.token
        ? 'Owner, repo, and branch saved. Password is kept in memory for this session only.'
        : 'Owner, repo, and branch saved. Enter Password whenever you sync.';
    });

    const loadBox = document.getElementById('ghLoadBox');
    const saveBox = document.getElementById('ghSaveBox');

    const openLoadBox = () => {
      const base = readGhForm();
      document.getElementById('ghLoadOwner').value = base.owner || '';
      document.getElementById('ghLoadRepo').value = base.repo || '';
      document.getElementById('ghLoadToken').value = base.token || '';
      saveBox?.classList.add('hidden');
      loadBox?.classList.remove('hidden');
    };

    const openSaveBox = () => {
      const base = readGhForm();
      document.getElementById('ghSaveOwner').value = base.owner || '';
      document.getElementById('ghSaveRepo').value = base.repo || '';
      document.getElementById('ghSaveToken').value = base.token || '';
      loadBox?.classList.add('hidden');
      saveBox?.classList.remove('hidden');
    };

    document.getElementById('pullGhBtn').addEventListener('click', openLoadBox);
    document.getElementById('closeGhLoadBoxBtn')?.addEventListener('click', () => loadBox?.classList.add('hidden'));

    document.getElementById('pushGhBtn').addEventListener('click', openSaveBox);
    document.getElementById('closeGhSaveBoxBtn')?.addEventListener('click', () => saveBox?.classList.add('hidden'));

    document.getElementById('confirmPullGhBtn')?.addEventListener('click', async () => {
      const base = readGhForm();
      const cfg = {
        owner: document.getElementById('ghLoadOwner').value.trim(),
        repo: document.getElementById('ghLoadRepo').value.trim(),
        branch: base.branch || 'main',
        token: document.getElementById('ghLoadToken').value.trim()
      };
      const filePath = 'data/study-data.json';
      const status = document.getElementById('ghStatusMsg');
      if (!cfg.owner || !cfg.repo) {
        status.textContent = 'Error: Please enter Username and Repo Name.';
        return;
      }
      try {
        status.textContent = `Loading ${filePath} from ${cfg.owner}/${cfg.repo}...`;
        showGhSyncOverlay('download', 'Downloading from GitHub...', `Fetching ${filePath}`);
        const remote = await GitHubDB.pullLatestData(cfg, filePath);
        state = normalizeStateForToday(remote);
        saveState();
        renderAll();
        document.getElementById('syncBadge').innerHTML = '<span class="w-2 h-2 rounded-full bg-emerald-500"></span> Synced with GitHub';
        status.textContent = `Loaded ${filePath} from ${cfg.owner}/${cfg.repo}!`;
        loadBox?.classList.add('hidden');
        finishGhSyncOverlay(true, 'Download Complete!', `${filePath} loaded successfully`);
      } catch (err) {
        status.textContent = `Error: ${err.message}`;
        finishGhSyncOverlay(false, 'Download Failed', err.message);
      }
    });

    document.getElementById('confirmPushGhBtn')?.addEventListener('click', async () => {
      const base = readGhForm();
      const cfg = {
        owner: document.getElementById('ghSaveOwner').value.trim(),
        repo: document.getElementById('ghSaveRepo').value.trim(),
        branch: base.branch || 'main',
        token: document.getElementById('ghSaveToken').value.trim()
      };
      const status = document.getElementById('ghStatusMsg');
      if (!cfg.owner || !cfg.repo || !cfg.token) {
        status.textContent = 'Error: Please enter Username, Repo Name, and Password.';
        return;
      }
      try {
        status.textContent = `Saving daily snapshot to ${cfg.owner}/${cfg.repo}...`;
        showGhSyncOverlay('upload', 'Uploading to GitHub...', `Saving to ${cfg.owner}/${cfg.repo}`);
        const res = await GitHubDB.pushDailySnapshot(cfg, state, {
          latestPath: 'data/study-data.json',
          historyDir: 'data/history'
        });
        document.getElementById('syncBadge').innerHTML = '<span class="w-2 h-2 rounded-full bg-emerald-500"></span> Synced with GitHub';
        status.textContent = `Saved ${res.latestPath} and ${res.historyPath} in ${cfg.owner}/${cfg.repo}!`;
        saveBox?.classList.add('hidden');
        finishGhSyncOverlay(true, 'Upload Complete!', 'Data saved to GitHub successfully');
      } catch (err) {
        status.textContent = `Error: ${err.message}`;
        finishGhSyncOverlay(false, 'Upload Failed', err.message);
      }
    });

    const tickClock = () => {
      syncDateRollover();
      const now = new Date();
      document.getElementById('liveClock').textContent = now.toLocaleTimeString('en-US', {
        hour: '2-digit', minute: '2-digit', second: '2-digit'
      });
    };
    tickClock();
    setInterval(tickClock, 1000);

    document.getElementById('miniCalendar').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cal-date]');
      if (!btn) return;
      selectedDate = btn.dataset.calDate;
      document.querySelectorAll('.dateInput').forEach(el => { el.value = selectedDate; });
      // Keep running task timer alive when browsing other dates on the calendar
      renderAll();
    });

    renderFocusMusicUI();

    document.getElementById('focusTracksGrid')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-play-track]');
      if (!btn) return;
      playFocusTrack(btn.dataset.playTrack);
    });

    const togglePlayPause = () => {
      if (!currentTrackId) {
        playFocusTrack(FOCUS_TRACKS[0].id);
        return;
      }
      if (musicPlaying) {
        musicPlaying = false;
        stopAudioGraph();
      } else {
        const track = FOCUS_TRACKS.find(t => t.id === currentTrackId);
        if (track) {
          musicPlaying = true;
          startTrackAudio(track);
        }
      }
      renderFocusMusicUI();
    };

    const toggleLoop = () => {
      musicLoop = !musicLoop;
      if (musicPlaying && currentTrackId) {
        const track = FOCUS_TRACKS.find(t => t.id === currentTrackId);
        if (track) startTrackAudio(track);
      }
      renderFocusMusicUI();
    };

    const changeTrackByStep = (delta) => {
      const idx = FOCUS_TRACKS.findIndex(t => t.id === (currentTrackId || FOCUS_TRACKS[0].id));
      const nextIdx = (idx + delta + FOCUS_TRACKS.length) % FOCUS_TRACKS.length;
      const nextTrack = FOCUS_TRACKS[nextIdx];
      currentTrackId = nextTrack.id;
      if (musicPlaying) {
        startTrackAudio(nextTrack);
      }
      renderFocusMusicUI();
    };

    document.getElementById('musicTrackSelect')?.addEventListener('change', (e) => {
      const chosenId = e.target.value;
      const track = FOCUS_TRACKS.find(t => t.id === chosenId);
      if (!track) return;
      currentTrackId = chosenId;
      if (musicPlaying) {
        startTrackAudio(track);
      }
      renderFocusMusicUI();
    });

    document.getElementById('musicPrevBtn')?.addEventListener('click', () => changeTrackByStep(-1));
    document.getElementById('miniPrevBtn')?.addEventListener('click', () => changeTrackByStep(-1));
    document.getElementById('musicNextBtn')?.addEventListener('click', () => changeTrackByStep(1));
    document.getElementById('miniNextBtn')?.addEventListener('click', () => changeTrackByStep(1));

    document.getElementById('musicPlayPauseBtn')?.addEventListener('click', togglePlayPause);
    document.getElementById('miniPlayPauseBtn')?.addEventListener('click', togglePlayPause);
    document.getElementById('musicLoopToggleBtn')?.addEventListener('click', toggleLoop);
    document.getElementById('miniLoopBtn')?.addEventListener('click', toggleLoop);
    document.getElementById('musicStopBtn')?.addEventListener('click', stopFocusMusic);
    document.getElementById('miniStopBtn')?.addEventListener('click', stopFocusMusic);

    document.getElementById('musicVolumeSlider')?.addEventListener('input', (e) => {
      const val = Number(e.target.value);
      musicVolume = val / 100;
      const lbl = document.getElementById('musicVolumeVal');
      if (lbl) lbl.textContent = `${val}%`;
      if (masterGain && audioCtx) {
        masterGain.gain.setValueAtTime(musicVolume, audioCtx.currentTime);
      }
    });

    const autoPullGitHubOnLoad = async () => {
      const cfg = readGhForm();
      if (!cfg.owner || !cfg.repo) return;
      const status = document.getElementById('ghStatusMsg');
      try {
        const remote = await GitHubDB.pullLatestData(cfg, 'data/study-data.json');
        ['ghSaveToken', 'ghLoadToken', 'ghToken'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
        if (!remote || typeof remote !== 'object') return;
        const localSaved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
        const remoteUpdated = Date.parse(remote.history?.[getLocalDateKey()]?.updatedAt || 0) || 0;
        const localUpdated = Date.parse(localSaved?.history?.[getLocalDateKey()]?.updatedAt || 0) || 0;
        const hasRemoteTasks = Array.isArray(remote.tasks) && remote.tasks.length > 0;
        if (hasRemoteTasks && (remoteUpdated >= localUpdated || !localSaved)) {
          state = normalizeStateForToday({
            ...defaultState,
            ...remote,
            syllabus: Array.isArray(remote.syllabus) && remote.syllabus.length ? remote.syllabus : defaultSyllabus
          });
          localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
          renderAll();
          document.getElementById('syncBadge').innerHTML = '<span class="w-2 h-2 rounded-full bg-emerald-500"></span> Synced with GitHub';
          if (status) status.textContent = `Auto-loaded latest data/study-data.json from ${cfg.owner}/${cfg.repo}.`;
        }
      } catch {
        // Private repo without token or offline: keep local state silently
      }
    };

    const restoreActiveSessionOnLoad = () => {
      try {
        const raw = localStorage.getItem(ACTIVE_SESSION_KEY);
        if (!raw) return;
        const saved = JSON.parse(raw);
        if (!saved?.taskId) return;
        const task = state.tasks.find(t => t.id === saved.taskId);
        if (!task) {
          clearActiveSessionStorage();
          return;
        }
        if (taskProgress(task).completed) {
          clearActiveSessionStorage();
          return;
        }
        activeTaskId = task.id;
        remainingSeconds = Math.max(0, Number(saved.remainingSeconds || 0));
        isPaused = !!saved.isPaused;
        if (!isPaused && saved.lastTickAt) {
          const missedSec = Math.max(0, Math.floor((Date.now() - Number(saved.lastTickAt)) / 1000));
          const applied = Math.min(missedSec, remainingSeconds);
          remainingSeconds = Math.max(0, remainingSeconds - applied);
          state.studySecondsToday = Number(state.studySecondsToday || 0) + applied;
          state.totalStudySeconds = getTotalStudySeconds();
          task.elapsedSeconds = Number(task.elapsedSeconds || 0) + applied;
          saveState();
        }
        document.getElementById('sessionTimerDisplay').textContent = formatHMS(remainingSeconds);
        document.getElementById('stopSessionBtn').classList.remove('hidden');
        if (isPaused) {
          document.getElementById('activeTaskLabel').textContent = `${task.subject} (Paused)`;
        } else {
          document.getElementById('activeTaskLabel').textContent = `${task.subject} (${task.chapters.length} ch)`;
          startCountdownLoop(task);
        }
      } catch {}
    };

    const hideLoader = () => {
      const loader = document.getElementById('appLoader');
      if (!loader) return;
      loader.style.opacity = '0';
      setTimeout(() => loader.remove(), 500);
    };

    restoreActiveSessionOnLoad();
    renderAll();
    autoPullGitHubOnLoad();
    setTimeout(hideLoader, 350);
  });

  // Hardened capture-phase delegation for Syllabus subject Edit / Save / Cancel / Remove
  document.addEventListener('click', e => {
    const listEl = document.getElementById('syllabusManagerList');
    if (!listEl || !listEl.contains(e.target)) return;

    const editBtn = e.target.closest('[data-edit-subject]');
    if (editBtn) {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation?.();
      const subjId = editBtn.dataset.editSubject;
      if (!subjId) return;
      editingSubjectId = subjId;
      confirmingDeleteSubjectId = null;
      renderSyllabusManager();
      requestAnimationFrame(() => {
        const inp = listEl.querySelector(`[data-inline-subj-input="${subjId}"]`);
        if (inp) { inp.focus(); inp.select(); }
      });
      return;
    }

    const saveBtn = e.target.closest('[data-save-inline-subj]');
    if (saveBtn) {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation?.();
      const subjId = saveBtn.dataset.saveInlineSubj;
      const inp = listEl.querySelector(`[data-inline-subj-input="${subjId}"]`);
      const nextName = (inp?.value || '').trim();
      const subj = state.syllabus.find(s => s.id === subjId);
      if (subj && nextName) {
        const prevName = subj.name;
        subj.name = nextName;
        (state.tasks || []).forEach(t => {
          if (t.subject === prevName) t.subject = nextName;
        });
        editingSubjectId = null;
        saveState();
        renderAll();
      }
      return;
    }

    const cancelEditBtn = e.target.closest('[data-cancel-inline-subj]');
    if (cancelEditBtn) {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation?.();
      editingSubjectId = null;
      renderSyllabusManager();
      return;
    }

    const delBtn = e.target.closest('[data-del-subject]');
    if (delBtn) {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation?.();
      const subjId = delBtn.dataset.delSubject;
      if (!subjId) return;
      confirmingDeleteSubjectId = subjId;
      editingSubjectId = null;
      renderSyllabusManager();
      return;
    }

    const confirmDelBtn = e.target.closest('[data-confirm-del-subject]');
    if (confirmDelBtn) {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation?.();
      const subjId = confirmDelBtn.dataset.confirmDelSubject;
      state.syllabus = state.syllabus.filter(s => s.id !== subjId);
      if (selectedSyllabusSubjectId === subjId) selectedSyllabusSubjectId = null;
      confirmingDeleteSubjectId = null;
      saveState();
      renderAll();
      return;
    }

    const cancelDelBtn = e.target.closest('[data-cancel-del-subject]');
    if (cancelDelBtn) {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation?.();
      confirmingDeleteSubjectId = null;
      renderSyllabusManager();
      return;
    }
  }, true);



  // Reminder Alerts (2 minutes before scheduled task start)
  const REMINDER_PREFS_KEY = 'sahil_study_reminder_prefs_v1';
  const REMINDER_FIRED_KEY = 'sahil_study_reminder_fired_v1';

  function loadReminderPrefs() {
    try {
      const p = JSON.parse(localStorage.getItem(REMINDER_PREFS_KEY) || '{}');
      return {
        enabled: p.enabled !== false,
        sound: p.sound !== false
      };
    } catch {
      return { enabled: true, sound: true };
    }
  }

  function saveReminderPrefs(prefs) {
    localStorage.setItem(REMINDER_PREFS_KEY, JSON.stringify(prefs));
  }

  function playReminderChime() {
    const prefs = loadReminderPrefs();
    if (!prefs.sound) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const notes = [587.33, 783.99, 987.77];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const start = ctx.currentTime + i * 0.14;
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(0.14, start + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.45);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.48);
      });
    } catch {}
  }

  function updateReminderPermissionUI() {
    const badge = document.getElementById('reminderPermBadge');
    const enabledToggle = document.getElementById('reminderEnabledToggle');
    const soundToggle = document.getElementById('reminderSoundToggle');
    const prefs = loadReminderPrefs();
    if (enabledToggle) enabledToggle.checked = !!prefs.enabled;
    if (soundToggle) soundToggle.checked = !!prefs.sound;

    if (!badge) return;
    if (!('Notification' in window)) {
      badge.textContent = 'Notifications Unsupported';
      badge.className = 'inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800';
      return;
    }
    if (Notification.permission === 'granted') {
      badge.textContent = 'Notifications Enabled';
      badge.className = 'inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300';
    } else if (Notification.permission === 'denied') {
      badge.textContent = 'Blocked in Browser Settings';
      badge.className = 'inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300';
    } else {
      badge.textContent = 'Permission Needed';
      badge.className = 'inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
    }
  }

  function showInAppReminderBanner(title, body) {
    try {
      let banner = document.getElementById('reminderToastBanner');
      if (!banner) {
        banner = document.createElement('div');
        banner.id = 'reminderToastBanner';
        banner.className = 'reminder-toast-surface fixed bottom-4 inset-x-3 sm:inset-x-auto sm:bottom-5 sm:right-5 z-[130] sm:max-w-sm rounded-2xl p-4 flex items-start gap-3 shadow-2xl';
        document.body.appendChild(banner);
      }
      banner.innerHTML = `
        <div class="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 text-base shadow-sm">🔔</div>
        <div class="min-w-0 flex-1">
          <div class="font-bold text-sm leading-snug text-slate-900 dark:text-white">${escapeHtml(title)}</div>
          <div class="text-xs text-slate-600 dark:text-slate-300 mt-0.5 break-words">${escapeHtml(body)}</div>
        </div>
        <button type="button" data-dismiss-reminder class="text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white text-xs font-bold px-1.5 py-0.5 rounded-md hover:bg-slate-200/60 dark:hover:bg-slate-700/60 transition">✕</button>
      `;
      const closeBtn = banner.querySelector('[data-dismiss-reminder]');
      if (closeBtn) closeBtn.addEventListener('click', () => banner.remove(), { once: true });
      clearTimeout(banner._t);
      banner._t = setTimeout(() => { if (banner && banner.parentElement) banner.remove(); }, 8000);
    } catch {}
  }


  const REMINDER_HISTORY_KEY = 'sahil_study_reminder_history_v1';

  function loadReminderHistory() {
    try {
      const list = JSON.parse(localStorage.getItem(REMINDER_HISTORY_KEY) || '[]');
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  }

  function saveReminderHistory(list) {
    try {
      localStorage.setItem(REMINDER_HISTORY_KEY, JSON.stringify(list.slice(0, 50)));
    } catch {}
  }

  function recordReminderHistory(title, body, isTest = false) {
    const list = loadReminderHistory();
    list.unshift({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title: String(title || 'Reminder'),
      body: String(body || ''),
      isTest: !!isTest,
      at: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    });
    saveReminderHistory(list);
    renderReminderHistoryUI();
  }

  function renderReminderHistoryUI() {
    const list = loadReminderHistory();
    const badge = document.getElementById('reminderBellBadge');
    const meta = document.getElementById('reminderHistoryMeta');
    const container = document.getElementById('reminderHistoryList');

    if (badge) {
      if (list.length > 0) {
        badge.textContent = list.length > 99 ? '99+' : String(list.length);
        badge.classList.remove('hidden');
      } else {
        badge.textContent = '0';
        badge.classList.add('hidden');
      }
    }
    if (meta) {
      meta.textContent = `${list.length} reminder${list.length === 1 ? '' : 's'}`;
    }
    if (container) {
      if (!list.length) {
        container.innerHTML = '<p class="p-4 text-xs text-slate-400 text-center">No reminders yet.</p>';
        return;
      }
      container.innerHTML = list.map(item => `
        <div class="px-4 py-2.5 flex items-start justify-between gap-2.5">
          <div class="min-w-0 flex-1">
            <p class="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">${escapeHtml(item.title)}</p>
            <p class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 break-words">${escapeHtml(item.body)}</p>
          </div>
          <span class="text-[10px] text-slate-400 shrink-0 mt-0.5">${escapeHtml(item.at)}</span>
        </div>
      `).join('');
    }
  }

  function initReminderBellUI() {
    const btn = document.getElementById('reminderBellBtn');
    const pop = document.getElementById('reminderHistoryPopover');
    const clearBtn = document.getElementById('clearReminderHistoryBtn');
    const wrap = document.getElementById('reminderBellWrap');

    if (btn && pop) {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        pop.classList.toggle('hidden');
        renderReminderHistoryUI();
      });
    }
    if (clearBtn) {
      clearBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        saveReminderHistory([]);
        renderReminderHistoryUI();
      });
    }
    document.addEventListener('click', (e) => {
      if (pop && wrap && !wrap.contains(e.target)) {
        pop.classList.add('hidden');
      }
    });
    renderReminderHistoryUI();
  }

  async function triggerTaskReminder(task, isTest = false) {
    const prefs = loadReminderPrefs();
    if (!isTest && !prefs.enabled) return;

    const minsLeft = Number.isFinite(Number(task._minsLeft)) ? Math.max(0, Math.round(Number(task._minsLeft))) : 5;
    const title = isTest
      ? `Test Reminder: ${task.subject || 'Study Task'}`
      : (minsLeft === 0
          ? `Starting now: ${task.subject || 'Study Task'}`
          : `Starting in ${minsLeft} min: ${task.subject || 'Study Task'}`);
    const body = `Scheduled at ${task.startTime || 'soon'} (${task.date || getLocalDateKey()})`;

    playReminderChime();
    recordReminderHistory(title, body, isTest);
    showInAppReminderBanner(title, body);

    try {
      if ('Notification' in window && Notification.permission === 'granted') {
        if ('serviceWorker' in navigator && navigator.serviceWorker.ready) {
          const reg = await navigator.serviceWorker.ready;
          if (reg && typeof reg.showNotification === 'function') {
            await reg.showNotification(title, {
              body,
              icon: './assets/icon-192.png',
              badge: './assets/icon-192.png',
              tag: `task-reminder-${task.id || 'test'}`,
              renotify: true,
              vibrate: [200, 100, 200]
            });
            return;
          }
        }
        new Notification(title, { body, icon: './assets/icon-192.png' });
      }
    } catch {}
  }

  function checkScheduledTaskReminders() {
    const prefs = loadReminderPrefs();
    if (!prefs.enabled) return;

    const now = new Date();
    const todayKey = getLocalDateKey(now);
    const nowMin = now.getHours() * 60 + now.getMinutes();

    let fired = {};
    try { fired = JSON.parse(localStorage.getItem(REMINDER_FIRED_KEY) || '{}'); } catch {}

    let changed = false;
    (state.tasks || []).forEach(task => {
      if ((task.date || todayKey) !== todayKey) return;
      if (typeof taskProgress === 'function' && taskProgress(task)?.completed) return;
      if (!task.startTime || !/^\d{2}:\d{2}$/.test(task.startTime)) return;

      const [hh, mm] = task.startTime.split(':').map(Number);
      const startMin = hh * 60 + mm;
      const diff = startMin - nowMin;
      const fireKey = `${todayKey}_${task.id}_${task.startTime}`;

      // Trigger 5 minutes before task start (and catch up if inside the 0..5 min window once)
      if (diff >= 0 && diff <= 5 && !fired[fireKey]) {
        fired[fireKey] = true;
        changed = true;
        triggerTaskReminder({ ...task, _minsLeft: diff }, false);
      }
    });

    if (changed) {
      try { localStorage.setItem(REMINDER_FIRED_KEY, JSON.stringify(fired)); } catch {}
    }
  }


  // Random Task Completion Feedback (On-Time vs. Overtime)
  const ON_TIME_MESSAGES = [
    "Shabaash! Time se pehle finish kar diya — solid focus!",
    "Boom! Target time ke andar task complete. Aise hi consistency rakho!",
    "Kamaal kar diya! Speed aur accuracy dono top-notch thi.",
    "Awesome work! Time bacha liya — chhota sa break banta hai.",
    "Champion energy! Schedule se aage chal rahe ho.",
    "Clean finish! Aaj ka discipline next level hai.",
    "Superb! Time se pehle kaam khatam — keep the streak going!",
    "Mast kaam! Focus mode ka asli power dikha diya."
  ];

  const OVERTIME_MESSAGES = [
    "Time thoda zyada laga, par give up nahi kiya — yahi asli jeet hai!",
    "Koi baat nahi agar late hua, important yeh hai ki task complete kar diya.",
    "Progress > perfection. Aaj finish kiya, kal aur tez kar loge!",
    "Overtime sahi, par mehnat poori thi. Ab deep breath lo aur next task pe badho.",
    "Har mushkil task time leta hai — tumne chhoda nahi, yeh bahut badi baat hai!",
    "Slow finish bhi zero se hazaar guna better hai. Well done for pushing through!",
    "Thoda extra time laga, lekin finish line cross kar li. Keep going!",
    "Aaj ka lesson mil gaya, kal planning aur sharp hogi. Proud of your effort!"
  ];

  function showTaskCompletionFeedback(task, isOvertime) {
    const pool = isOvertime ? OVERTIME_MESSAGES : ON_TIME_MESSAGES;
    const msg = pool[Math.floor(Math.random() * pool.length)];
    const subject = task && task.subject ? task.subject : 'Task';
    const title = isOvertime
      ? `Task Completed (Overtime) — ${subject}`
      : `Task Completed On Time! — ${subject}`;
    const accentClasses = isOvertime
      ? 'border-amber-400/50 bg-slate-900/95 text-white'
      : 'border-emerald-400/50 bg-slate-900/95 text-white';
    const iconBg = isOvertime ? 'bg-amber-500/20 text-amber-300' : 'bg-emerald-500/20 text-emerald-300';
    const iconEmoji = isOvertime ? '💪' : '🎉';

    try {
      let toast = document.getElementById('taskCompletionToast');
      if (!toast) {
        toast = document.createElement('div');
        toast.id = 'taskCompletionToast';
        document.body.appendChild(toast);
      }
      toast.className = `fixed top-5 left-1/2 -translate-x-1/2 z-[140] w-[92%] max-w-md rounded-2xl border ${accentClasses} shadow-2xl p-4 flex items-start gap-3 backdrop-blur-xl transition-all duration-300`;
      toast.innerHTML = `
        <div class="w-10 h-10 rounded-xl ${iconBg} flex items-center justify-center shrink-0 text-xl">${iconEmoji}</div>
        <div class="min-w-0 flex-1">
          <div class="font-bold text-sm leading-snug">${escapeHtml(title)}</div>
          <div class="text-xs text-slate-200 mt-1 leading-relaxed">${escapeHtml(msg)}</div>
        </div>
        <button type="button" data-dismiss-toast class="text-slate-400 hover:text-white text-xs font-bold px-1.5 py-0.5">✕</button>
      `;
      const dismissBtn = toast.querySelector('[data-dismiss-toast]');
      if (dismissBtn) dismissBtn.addEventListener('click', () => toast.remove(), { once: true });
      clearTimeout(toast._t);
      toast._t = setTimeout(() => {
        if (toast && toast.parentElement) toast.remove();
      }, 6500);
    } catch {}
  }

  function initReminderSettingsUI() {
    updateReminderPermissionUI();
    document.getElementById('reminderEnabledToggle')?.addEventListener('change', e => {
      const prefs = loadReminderPrefs();
      prefs.enabled = !!e.target.checked;
      saveReminderPrefs(prefs);
      const msg = document.getElementById('reminderStatusMsg');
      if (msg) msg.textContent = prefs.enabled ? '2-minute reminder enabled.' : '2-minute reminder disabled.';
    });
    document.getElementById('reminderSoundToggle')?.addEventListener('change', e => {
      const prefs = loadReminderPrefs();
      prefs.sound = !!e.target.checked;
      saveReminderPrefs(prefs);
      const msg = document.getElementById('reminderStatusMsg');
      if (msg) msg.textContent = prefs.sound ? 'Reminder sound enabled.' : 'Reminder sound muted.';
    });
    document.getElementById('enableReminderPermBtn')?.addEventListener('click', async () => {
      const msg = document.getElementById('reminderStatusMsg');
      if (!('Notification' in window)) {
        if (msg) msg.textContent = 'Notifications are not supported in this browser.';
        return;
      }
      const perm = await Notification.requestPermission();
      updateReminderPermissionUI();
      if (msg) msg.textContent = perm === 'granted' ? 'Notifications enabled!' : 'Permission was not granted.';
    });
    document.getElementById('testReminderBtn')?.addEventListener('click', () => {
      const firstTask = (state.tasks && state.tasks[0]) || { id: 'test', subject: 'Advanced Math', startTime: '09:00', date: getLocalDateKey() };
      triggerTaskReminder(firstTask, true);
      const msg = document.getElementById('reminderStatusMsg');
      if (msg) msg.textContent = 'Test reminder triggered.';
    });
    // Prompt for notification permission once on first user interaction if still 'default'
    const askOnceOnInteraction = async () => {
      try {
        if ('Notification' in window && Notification.permission === 'default') {
          const prefs = loadReminderPrefs();
          if (prefs.enabled) {
            await Notification.requestPermission();
            updateReminderPermissionUI();
          }
        }
      } catch {}
    };
    document.addEventListener('click', askOnceOnInteraction, { once: true });

    checkScheduledTaskReminders();
    setInterval(checkScheduledTaskReminders, 15000);
  }

  initReminderSettingsUI();

  if ('serviceWorker' in navigator) {
    let swRefreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (swRefreshing) return;
      swRefreshing = true;
      window.location.reload();
    });
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js', { scope: './' })
        .then(reg => { if (reg && reg.update) reg.update(); })
        .catch(() => {});
    });
  }


  // Guaranteed Settings / Workspace view switcher (v39)
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.nav-link[data-view]');
    if (!btn) return;
    const view = btn.dataset.view;
    const mainEl = document.querySelector('#workspaceViews > main');
    const settingsEl = document.getElementById('view-settings');
    document.querySelectorAll('.nav-link').forEach(b => b.classList.toggle('active', b === btn));
    if (view === 'settings') {
      if (mainEl) mainEl.classList.add('hidden');
      if (settingsEl) settingsEl.classList.remove('hidden');
    } else {
      if (settingsEl) settingsEl.classList.add('hidden');
      if (mainEl) mainEl.classList.remove('hidden');
    }
    if (typeof updateReminderPermissionUI === 'function') updateReminderPermissionUI();
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  }, true);


  // === Mark Done (per card) & Mark All Completed (next to Delete Day Tasks) ===
  document.addEventListener('click', function (e) {
    try {
      const target = e.target && e.target.closest ? e.target : null;
      if (!target) return;

      const applyDone = (task, done) => {
        if (!task) return;
        const flag = Boolean(done);
        task.completed = flag;
        task.manualCompleted = flag;
        if (Array.isArray(task.chapters)) {
          task.chapters.forEach(ch => {
            if (ch && typeof ch === 'object') ch.done = flag;
          });
        }
        if (flag) {
          if (task._completionSnapshot) {
            task.remainingSeconds = task._completionSnapshot.remainingSeconds;
            task.elapsedSeconds = task._completionSnapshot.elapsedSeconds;
            task.wastedSeconds = task._completionSnapshot.wastedSeconds;
            task.completedSeconds = task._completionSnapshot.completedSeconds;
          } else {
            const realSpent = Number(task.elapsedSeconds || 0);
            task.completedSeconds = realSpent;
            task._completionSnapshot = {
              remainingSeconds: typeof task.remainingSeconds === 'number' ? task.remainingSeconds : (typeof getTaskDurationSeconds === 'function' ? getTaskDurationSeconds(task) : 0),
              elapsedSeconds: realSpent,
              wastedSeconds: Number(task.wastedSeconds || 0),
              completedSeconds: realSpent
            };
          }
          task.progress = 100;
          task.status = 'completed';
        } else {
          task.status = 'scheduled';
          task.progress = 0;
        }
      };

      const isTaskComplete = (task) => {
        if (!task) return false;
        if (typeof taskProgress === 'function') return Boolean(taskProgress(task).completed);
        return Boolean(task.completed || task.manualCompleted);
      };

      const cardBtn = target.closest('[data-toggle-complete-task]');
      if (cardBtn) {
        e.preventDefault();
        e.stopPropagation();
        const id = cardBtn.getAttribute('data-toggle-complete-task');
        if (!id || typeof state === 'undefined' || !state || !Array.isArray(state.tasks)) return;
        const task = state.tasks.find(t => t && String(t.id) === String(id));
        if (!task) return;
        const nextDone = !isTaskComplete(task);
        if (nextDone && typeof activeTaskId !== 'undefined' && activeTaskId && String(activeTaskId) === String(id) && typeof killStopwatch === 'function') {
          killStopwatch();
        }
        applyDone(task, nextDone);
        if (typeof saveState === 'function') {
          const fn = saveState._v73Orig || saveState;
          fn();
        }
        if (typeof renderAll === 'function') renderAll();
        const allBtnNow = document.getElementById('completeDayTasksBtn');
        if (allBtnNow && typeof getTasksForSelectedDate === 'function') {
          const dt = getTasksForSelectedDate() || [];
          const allDoneNow = dt.length > 0 && dt.every(isTaskComplete);
          allBtnNow.textContent = allDoneNow ? 'Unmark All' : 'Mark All Completed';
          allBtnNow.setAttribute('aria-pressed', allDoneNow ? 'true' : 'false');
        }
        return;
      }

      const allBtn = target.closest('#completeDayTasksBtn');
      if (allBtn) {
        e.preventDefault();
        e.stopPropagation();
        if (typeof state === 'undefined' || !state || !Array.isArray(state.tasks)) return;
        const dayTasks = (typeof getTasksForSelectedDate === 'function') ? (getTasksForSelectedDate() || []) : [];
        const status = document.getElementById('transferTasksStatus');
        const dayKey = (typeof selectedDate !== 'undefined') ? selectedDate : '';
        if (!dayTasks.length) {
          if (status) status.textContent = `No tasks to mark completed on ${dayKey}.`;
          return;
        }
        const nextDone = !dayTasks.every(isTaskComplete);
        dayTasks.forEach(t => {
          if (!t) return;
          if (nextDone && typeof activeTaskId !== 'undefined' && activeTaskId && String(activeTaskId) === String(t.id) && typeof killStopwatch === 'function') {
            killStopwatch();
          }
          applyDone(t, nextDone);
        });
        if (typeof saveState === 'function') {
          const fn = saveState._v73Orig || saveState;
          fn();
        }
        if (typeof renderAll === 'function') renderAll();
        const btnNow = document.getElementById('completeDayTasksBtn');
        if (btnNow) {
          btnNow.textContent = nextDone ? 'Unmark All' : 'Mark All Completed';
          btnNow.setAttribute('aria-pressed', nextDone ? 'true' : 'false');
        }
        if (status) {
          status.textContent = nextDone
            ? `Marked all ${dayTasks.length} task(s) completed on ${dayKey}.`
            : `Marked all ${dayTasks.length} task(s) incomplete on ${dayKey}.`;
          setTimeout(() => { if (status) status.textContent = ''; }, 4000);
        }
      }
    } catch (err) {}
  }, true);
})();


  (function initSmoothPaneMomentum() {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const selectors = ['.pane-scroll-left', '.pane-scroll-right', '.pane-scroll-center'];
    const states = new WeakMap();

    const attach = (el) => {
      if (!el || states.has(el)) return;
      const st = { target: el.scrollTop, raf: 0, lastScrollTop: el.scrollTop };
      states.set(el, st);

      const step = () => {
        const cur = el.scrollTop;
        const diff = st.target - cur;
        if (Math.abs(diff) < 0.6) {
          el.scrollTop = st.target;
          st.raf = 0;
          return;
        }
        const factor = el.classList.contains('pane-scroll-center') ? 0.19 : 0.14;
        st.lastScrollTop = cur + diff * factor;
        el.scrollTop = st.lastScrollTop;
        st.raf = requestAnimationFrame(step);
      };

      el.addEventListener('scroll', () => {
        if (!st.raf) st.target = el.scrollTop;
      }, { passive: true });

      el.addEventListener('wheel', (e) => {
        if (e.ctrlKey || e.deltaMode !== 0) return;
        const maxScroll = el.scrollHeight - el.clientHeight;
        if (maxScroll <= 2) return;
        const nextTarget = Math.max(0, Math.min(maxScroll, (st.raf ? st.target : el.scrollTop) + e.deltaY * 0.92));
        if (Math.abs(nextTarget - el.scrollTop) < 1) return;
        e.preventDefault();
        st.target = nextTarget;
        if (!st.raf) st.raf = requestAnimationFrame(step);
      }, { passive: false });
    };

    const bindAll = () => {
      selectors.forEach(sel => document.querySelectorAll(sel).forEach(attach));
    };

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', bindAll, { once: true });
    } else {
      bindAll();
    }
if (typeof state !== 'undefined') {
    window.__SSD_STATE__ = state;
    window.__SSD_SUBMIT_TASK__ = function (payload) {
      if (!payload || !payload.subject) return;
      var startParts = (payload.startTime || '09:00').split(':');
      var endParts = (payload.endTime || '10:00').split(':');
      var sMin = (Number(startParts[0]) || 9) * 60 + (Number(startParts[1]) || 0);
      var eMin = (Number(endParts[0]) || 10) * 60 + (Number(endParts[1]) || 0);
      var durSec = Math.max(15, eMin - sMin) * 60;
      var chList = (payload.chapters || []).map(function (title, i) {
        return { id: 'ch_' + Date.now() + '_' + i, title: title, completed: false, subtopics: [] };
      });
      state.tasks = Array.isArray(state.tasks) ? state.tasks : [];
      state.tasks.push({
        id: 't_' + Date.now(),
        subject: payload.subject,
        date: payload.date,
        startTime: payload.startTime || '09:00',
        endTime: payload.endTime || '10:00',
        chapters: chList,
        completed: false,
        elapsedSeconds: 0,
        remainingSeconds: durSec
      });
      if (typeof saveState === 'function') saveState();
      if (typeof renderAll === 'function') renderAll();
    };
  }











  // === v71 Pro Search: Exact Text Locator + Red Highlight + PC/Mobile Auto-Scroll ===
  (function initV71ProSearch() {
    var activeIdx = -1;
    var currentItems = [];

    function esc(s) {
      return String(s || '').replace(/[&<>"']/g, function (c) {
        return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
      });
    }

    function escapeRegExp(s) {
      return String(s || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    function highlightSnippet(text, query) {
      var safe = esc(text);
      if (!query) return safe;
      try {
        var re = new RegExp('(' + escapeRegExp(query) + ')', 'ig');
        return safe.replace(re, '<mark class="ssd-red-hit">$1</mark>');
      } catch (e) {
        return safe;
      }
    }

    function clearRedMarks() {
      document.querySelectorAll('mark.ssd-red-hit').forEach(function (mk) {
        var parent = mk.parentNode;
        if (!parent) return;
        parent.replaceChild(document.createTextNode(mk.textContent || ''), mk);
        parent.normalize();
      });
    }

    function findScroller(el) {
      var cur = el ? el.parentElement : null;
      while (cur && cur !== document.body && cur !== document.documentElement) {
        var st = window.getComputedStyle(cur);
        var oy = st.overflowY;
        if ((oy === 'auto' || oy === 'scroll' || oy === 'overlay') && cur.scrollHeight > cur.clientHeight + 4) {
          return cur;
        }
        cur = cur.parentElement;
      }
      return null;
    }

    function scrollToTarget(el) {
      if (!el) return;
      var scroller = findScroller(el);
      if (scroller) {
        var elRect = el.getBoundingClientRect();
        var scRect = scroller.getBoundingClientRect();
        var top = scroller.scrollTop + (elRect.top - scRect.top) - Math.max(80, scRect.height * 0.25);
        scroller.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
      }
      try {
        el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
      } catch (e) {}
    }

    function highlightExactTextInContainer(container, needle, fallbackEl) {
      clearRedMarks();
      if (!container) return;
      var q = (needle || '').trim().toLowerCase();
      var matchedNode = null;

      if (q) {
        var walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, {
          acceptNode: function (node) {
            if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
            var p = node.parentElement;
            if (!p) return NodeFilter.FILTER_REJECT;
            var tag = p.tagName;
            if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'MARK' || tag === 'INPUT' || tag === 'TEXTAREA') {
              return NodeFilter.FILTER_REJECT;
            }
            if (node.nodeValue.toLowerCase().indexOf(q) !== -1) return NodeFilter.FILTER_ACCEPT;
            return NodeFilter.FILTER_SKIP;
          }
        });

        var textNodes = [];
        var n;
        while ((n = walker.nextNode())) textNodes.push(n);

        var re = new RegExp('(' + escapeRegExp(needle) + ')', 'ig');
        textNodes.forEach(function (tn) {
          var val = tn.nodeValue;
          if (!re.test(val)) return;
          re.lastIndex = 0;
          var frag = document.createDocumentFragment();
          var last = 0;
          var m;
          while ((m = re.exec(val)) !== null) {
            if (m.index > last) frag.appendChild(document.createTextNode(val.slice(last, m.index)));
            var mark = document.createElement('mark');
            mark.className = 'ssd-red-hit';
            mark.textContent = m[0];
            if (!matchedNode) matchedNode = mark;
            frag.appendChild(mark);
            last = m.index + m[0].length;
          }
          if (last < val.length) frag.appendChild(document.createTextNode(val.slice(last)));
          tn.parentNode.replaceChild(frag, tn);
        });
      }

      var scrollEl = matchedNode || fallbackEl || container;
      scrollToTarget(scrollEl);
      if (!matchedNode && (fallbackEl || container)) {
        var target = fallbackEl || container;
        target.classList.remove('ssd-subject-highlight');
        void target.offsetWidth;
        target.classList.add('ssd-subject-highlight');
        setTimeout(function () { target.classList.remove('ssd-subject-highlight'); }, 1600);
      }
    }

    function openView(viewName) {
      var nav = document.querySelector('#navMenu [data-view="' + viewName + '"], [data-view="' + viewName + '"]');
      if (nav) {
        nav.click();
      } else {
        document.querySelectorAll('[id^="view-"]').forEach(function (v) { v.classList.add('hidden'); });
        var target = document.getElementById('view-' + viewName);
        if (target) target.classList.remove('hidden');
      }
      var sidebar = document.getElementById('sidebar');
      if (sidebar && window.innerWidth < 1024) sidebar.classList.add('-translate-x-full');
    }

    window.openGithubSyncTab = function (e) {
      if (e) { e.preventDefault(); e.stopPropagation(); }
      openView('github-sync');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    function getStateSnapshot() {
      if (typeof state !== 'undefined' && state) return state;
      try {
        var raw = localStorage.getItem('sahil_study_room_state_v2');
        if (raw) return JSON.parse(raw);
      } catch (e) {}
      return null;
    }

    function locateAndHighlight(item, query) {
      if (!item) return;
      openView(item.view);

      setTimeout(function () {
        var viewEl = document.getElementById('view-' + item.view) || document.body;
        var fallbackEl = viewEl;

        if (item.view === 'dashboard') {
          var grid = document.getElementById('taskCardsGrid') || viewEl;
          if (item.taskId) {
            var c = grid.querySelector('[data-task-id="' + item.taskId + '"], [data-id="' + item.taskId + '"]');
            if (c) fallbackEl = c;
          }
          if (fallbackEl === grid && item.taskTitle) {
            var needle = item.taskTitle.toLowerCase();
            var matchCard = Array.from(grid.children).find(function (el) {
              return (el.textContent || '').toLowerCase().indexOf(needle) !== -1;
            });
            if (matchCard) {
              fallbackEl = matchCard;
            } else {
              openView('tasks');
              setTimeout(function () {
                var tv = document.getElementById('view-tasks') || document.body;
                highlightExactTextInContainer(tv, query || item.taskTitle, tv);
              }, 140);
              return;
            }
          }
          highlightExactTextInContainer(fallbackEl, query || item.taskTitle, fallbackEl);
        } else if (item.view === 'syllabus') {
          var mgr = document.getElementById('syllabusManagerList') || viewEl;
          if (item.subjectId) {
            var sc = mgr.querySelector('[data-subject-card="' + item.subjectId + '"]');
            if (sc) fallbackEl = sc;
          }
          if (fallbackEl === mgr && item.subjectName) {
            var sn = item.subjectName.toLowerCase();
            var sm = Array.from(mgr.children).find(function (el) {
              return (el.textContent || '').toLowerCase().indexOf(sn) !== -1;
            });
            if (sm) fallbackEl = sm;
          }
          highlightExactTextInContainer(fallbackEl, query || item.title, fallbackEl);
        } else {
          highlightExactTextInContainer(viewEl, query || item.title, viewEl);
        }
      }, 150);
    }

    function bindProSearch() {
      var ghBtn = document.getElementById('ssdGithubSyncBtn');
      if (ghBtn && !ghBtn.dataset.v71Bound) {
        ghBtn.dataset.v71Bound = '1';
        ghBtn.addEventListener('click', window.openGithubSyncTab);
      }

      var input = document.getElementById('headerSearchInput');
      var clearBtn = document.getElementById('clearHeaderSearchBtn');
      var results = document.getElementById('headerSearchResults');

      function setActiveRow(idx) {
        if (!results) return;
        var rows = results.querySelectorAll('[data-ridx]');
        if (!rows.length) { activeIdx = -1; return; }
        activeIdx = ((idx % rows.length) + rows.length) % rows.length;
        rows.forEach(function (r, i) { r.classList.toggle('ssd-search-active', i === activeIdx); });
        rows[activeIdx].scrollIntoView({ block: 'nearest' });
      }

      function runSearch(raw) {
        var q = (raw || '').trim();
        var ql = q.toLowerCase();
        if (clearBtn) clearBtn.classList.toggle('hidden', !q);
        if (!results) return;
        if (!q) {
          results.classList.add('hidden');
          results.innerHTML = '';
          currentItems = [];
          activeIdx = -1;
          clearRedMarks();
          return;
        }

        var items = [];
        var st = getStateSnapshot();

        // 1. Tasks (Dashboard first priority)
        if (st && Array.isArray(st.tasks)) {
          st.tasks.forEach(function (t) {
            var title = t.title || t.name || t.topic || t.subject || '';
            var hay = (title + ' ' + (t.subject || '') + ' ' + (t.topic || '') + ' ' + (t.notes || '') + ' ' + (t.date || '')).toLowerCase();
            if (hay.indexOf(ql) !== -1) {
              items.push({
                type: 'Task',
                badge: 'bg-rose-500/15 text-rose-600 dark:text-rose-300',
                title: title || 'Task Card',
                sub: [t.subject, t.date, t.startTime].filter(Boolean).join(' · ') || 'Dashboard Card',
                view: 'dashboard',
                taskId: t.id || null,
                taskTitle: title || '',
                subjectId: null,
                subjectName: null
              });
            }
          });
        }

        // 2. Syllabus subjects & chapters
        if (st && Array.isArray(st.syllabus)) {
          st.syllabus.forEach(function (subj) {
            var sName = subj.subject || subj.name || 'Subject';
            if (sName.toLowerCase().indexOf(ql) !== -1) {
              items.push({
                type: 'Subject',
                badge: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300',
                title: sName,
                sub: ((subj.chapters || []).length) + ' chapters',
                view: 'syllabus',
                taskId: null,
                subjectId: subj.id,
                subjectName: sName
              });
            }
            (subj.chapters || []).forEach(function (ch) {
              var cName = ch.title || ch.name || '';
              if (cName.toLowerCase().indexOf(ql) !== -1) {
                items.push({
                  type: 'Chapter',
                  badge: 'bg-violet-500/15 text-violet-700 dark:text-violet-300',
                  title: cName,
                  sub: sName,
                  view: 'syllabus',
                  taskId: null,
                  subjectId: subj.id,
                  subjectName: sName
                });
              }
            });
          });
        }

        // 3. Notes
        var notesEl = document.getElementById('notesTextarea');
        var notesTxt = (st && typeof st.notes === 'string') ? st.notes : (notesEl ? notesEl.value : '');
        if (notesTxt && notesTxt.toLowerCase().indexOf(ql) !== -1) {
          var idx = notesTxt.toLowerCase().indexOf(ql);
          items.push({
            type: 'Notes',
            badge: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
            title: 'Match in Notes',
            sub: notesTxt.slice(Math.max(0, idx - 22), idx + 54).replace(/\n/g, ' '),
            view: 'notes',
            taskId: null,
            subjectId: null,
            subjectName: null
          });
        }

        currentItems = items.slice(0, 12);
        activeIdx = currentItems.length ? 0 : -1;

        if (!currentItems.length) {
          results.innerHTML = '<div class="px-3 py-3 text-xs text-slate-500 dark:text-slate-400 text-center">No results for "' + esc(q) + '"</div>';
        } else {
          results.innerHTML = currentItems.map(function (it, i) {
            return '<button type="button" data-ridx="' + i + '" class="w-full text-left flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-rose-500/10 transition ' + (i === 0 ? 'ssd-search-active' : '') + '">' +
              '<span class="text-[10px] font-bold px-2 py-0.5 rounded-full ' + it.badge + ' shrink-0">' + esc(it.type) + '</span>' +
              '<div class="min-w-0 flex-1">' +
                '<p class="text-xs font-semibold text-slate-900 dark:text-white truncate">' + highlightSnippet(it.title, q) + '</p>' +
                '<p class="text-[11px] text-slate-500 dark:text-slate-400 truncate">' + highlightSnippet(it.sub, q) + '</p>' +
              '</div>' +
            '</button>';
          }).join('');

          results.querySelectorAll('[data-ridx]').forEach(function (btn) {
            btn.addEventListener('click', function () {
              var it = currentItems[Number(btn.getAttribute('data-ridx'))];
              if (!it) return;
              results.classList.add('hidden');
              locateAndHighlight(it, q);
            });
          });
        }
        results.classList.remove('hidden');
      }

      if (input && !input.dataset.v71Search) {
        input.dataset.v71Search = '1';
        input.addEventListener('input', function () { runSearch(input.value); });
        input.addEventListener('focus', function () { if (input.value.trim()) runSearch(input.value); });
        input.addEventListener('keydown', function (e) {
          if (e.key === 'ArrowDown' && currentItems.length) {
            e.preventDefault();
            setActiveRow(activeIdx + 1);
          } else if (e.key === 'ArrowUp' && currentItems.length) {
            e.preventDefault();
            setActiveRow(activeIdx - 1);
          } else if (e.key === 'Enter' && activeIdx >= 0 && currentItems[activeIdx]) {
            e.preventDefault();
            results.classList.add('hidden');
            locateAndHighlight(currentItems[activeIdx], input.value.trim());
          } else if (e.key === 'Escape') {
            input.value = '';
            runSearch('');
            input.blur();
          }
        });
      }
      if (clearBtn && input && !clearBtn.dataset.v71Clear) {
        clearBtn.dataset.v71Clear = '1';
        clearBtn.addEventListener('click', function () { input.value = ''; runSearch(''); input.focus(); });
      }
    }

    document.addEventListener('click', function (e) {
      var results = document.getElementById('headerSearchResults');
      if (!results || results.classList.contains('hidden')) return;
      if (e.target.closest('.ssd-search-wrap')) return;
      results.classList.add('hidden');
    });

    // Delegated Syllabus subject card click -> PC & Mobile auto-scroll
    document.addEventListener('click', function (e) {
      var breakdown = document.getElementById('syllabusBreakdown');
      var mgrList = document.getElementById('syllabusManagerList');
      if (!breakdown || !mgrList || !breakdown.contains(e.target)) return;

      var card = e.target.closest('div, button, article');
      if (!card || card === breakdown) return;
      while (card.parentElement && card.parentElement !== breakdown) card = card.parentElement;
      var titleEl = card.querySelector('h4, h3, p, span, strong');
      var name = titleEl ? (titleEl.textContent || '').trim().toLowerCase() : '';
      var target = Array.from(mgrList.children).find(function (c) {
        return name && (c.textContent || '').toLowerCase().indexOf(name) !== -1;
      }) || mgrList;
      highlightExactTextInContainer(target, name, target);
    });

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', bindProSearch);
    } else {
      bindProSearch();
    }
  })();



  // === v73 Task Undo Toast & Recycle Bin (Snapshot + Capture Backup) ===
  (function initV73TaskRecycleBin() {
    var BIN_KEY = 'sahil_study_room_task_bin_v1';
    var STATE_KEY = 'sahil_study_room_state_v2';
    var toastTimer = null;
    var lastDeletedEntry = null;
    var prevTasksById = {};

    function esc(s) {
      return String(s || '').replace(/[&<>"']/g, function (c) {
        return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
      });
    }

    function readBin() {
      try {
        var raw = localStorage.getItem(BIN_KEY);
        var arr = raw ? JSON.parse(raw) : [];
        return Array.isArray(arr) ? arr : [];
      } catch (e) {
        return [];
      }
    }

    function writeBin(arr) {
      try {
        localStorage.setItem(BIN_KEY, JSON.stringify((arr || []).slice(0, 60)));
      } catch (e) {}
      updateBinBadge();
    }

    function updateBinBadge() {
      var count = readBin().length;
      var badge = document.getElementById('recycleBinCountBadge');
      if (badge) badge.textContent = String(count);
    }

    function getCurrentTasks() {
      if (typeof state !== 'undefined' && state && Array.isArray(state.tasks)) {
        return state.tasks;
      }
      try {
        var raw = localStorage.getItem(STATE_KEY);
        var st = raw ? JSON.parse(raw) : null;
        if (st && Array.isArray(st.tasks)) return st.tasks;
      } catch (e) {}
      return [];
    }

    function syncTaskSnapshot() {
      var tasks = getCurrentTasks();
      var map = {};
      tasks.forEach(function (t, i) {
        if (t && t.id !== undefined) {
          map[String(t.id)] = { index: i, task: JSON.parse(JSON.stringify(t)) };
        }
      });
      prevTasksById = map;
    }

    function pushDeletedTask(taskObj, index) {
      if (!taskObj) return;
      var taskId = taskObj.id !== undefined ? String(taskObj.id) : '';
      var bin = readBin();
      // Avoid duplicate entry if capture click + snapshot diff both fire within 500ms
      var now = Date.now();
      var dup = bin.some(function (x) {
        return x.task && String(x.task.id) === taskId && (now - (x.ts || 0)) < 1200;
      });
      if (dup) return;

      var entry = {
        binId: 'bin_' + now + '_' + Math.random().toString(36).slice(2, 7),
        ts: now,
        deletedAt: new Date(now).toISOString(),
        index: Number(index || 0),
        taskDate: (taskObj && taskObj.date) ? taskObj.date : '',
        task: JSON.parse(JSON.stringify(taskObj))
      };
      bin.unshift(entry);
      writeBin(bin);
      showUndoToast(entry);
      renderRecycleModal();
    }

    function showUndoToast(entry) {
      lastDeletedEntry = entry;
      var toast = document.getElementById('taskUndoToast');
      var titleEl = document.getElementById('taskUndoToastTitle');
      if (!toast) return;
      var label = (entry && entry.task && (entry.task.title || entry.task.name || entry.task.subject)) || 'Task card';
      if (titleEl) titleEl.textContent = label;
      toast.classList.remove('hidden');
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(function () {
        toast.classList.add('hidden');
      }, 12000);
    }

    function insertTaskIntoArray(arr, taskObj, insertAt) {
      var list = Array.isArray(arr) ? arr : [];
      var exists = list.some(function (t) { return t && String(t.id) === String(taskObj.id); });
      if (!exists) {
        var pos = Math.min(Math.max(0, Number(insertAt || 0)), list.length);
        list.splice(pos, 0, taskObj);
      }
      return list;
    }

    function applyRestoredEntryToStorage(entry) {
      var restoredTask = JSON.parse(JSON.stringify(entry.task));
      if (!restoredTask.date && entry.taskDate) {
        restoredTask.date = entry.taskDate;
      }
      var insertAt = Math.max(0, Number(entry.index || 0));
      var wroteToStorage = false;

      try {
        var raw = localStorage.getItem(STATE_KEY);
        var stObj = raw ? JSON.parse(raw) : null;
        if (stObj && typeof stObj === 'object') {
          stObj.tasks = insertTaskIntoArray(stObj.tasks, restoredTask, insertAt);
          var taskDateKey = restoredTask.date || entry.taskDate;
          if (taskDateKey && stObj.history && stObj.history[taskDateKey]) {
            stObj.history[taskDateKey].tasks = insertTaskIntoArray(stObj.history[taskDateKey].tasks, restoredTask, insertAt);
          }
          localStorage.setItem(STATE_KEY, JSON.stringify(stObj));
          wroteToStorage = true;
        }
      } catch (eStorage) {}

      return { restoredTask: restoredTask, insertAt: insertAt, wroteToStorage: wroteToStorage };
    }

    function restoreFromBin(binId) {
      var bin = readBin();
      var idx = bin.findIndex(function (x) { return x.binId === binId; });
      if (idx === -1) return;
      var entry = bin[idx];
      if (!entry || !entry.task) return;

      var applied = applyRestoredEntryToStorage(entry);
      var updatedMem = false;

      try {
        if (typeof state !== 'undefined' && state) {
          state.tasks = insertTaskIntoArray(state.tasks, applied.restoredTask, applied.insertAt);
          var taskDateKey = applied.restoredTask.date || entry.taskDate;
          if (taskDateKey) {
            state.history = state.history || {};
            if (state.history[taskDateKey]) {
              state.history[taskDateKey].tasks = insertTaskIntoArray(state.history[taskDateKey].tasks, applied.restoredTask, applied.insertAt);
            }
          }
          updatedMem = true;
          if (typeof saveState === 'function') {
            var fnToCall = saveState._v73Orig || saveState;
            fnToCall();
            applied.wroteToStorage = true;
          }
          if (typeof renderAll === 'function') renderAll();
          syncTaskSnapshot();
        }
      } catch (eMem) {}

      if (!applied.wroteToStorage && !updatedMem) {
        return;
      }

      bin.splice(idx, 1);
      writeBin(bin);
      renderRecycleModal();

      var toast = document.getElementById('taskUndoToast');
      if (toast && (!lastDeletedEntry || lastDeletedEntry.binId === binId)) {
        toast.classList.add('hidden');
      }

      try {
        window.dispatchEvent(new CustomEvent('ssd:tasks-restored'));
        window.dispatchEvent(new Event('storage'));
      } catch (eEv) {}
      setTimeout(function () { window.location.reload(); }, 60);
    }

    function restoreAllFromBin() {
      var bin = readBin();
      if (!bin.length) return;

      // Restore in ascending original index order so positions stay faithful
      var ordered = bin.slice().sort(function (a, b) {
        return Number(a.index || 0) - Number(b.index || 0);
      });

      var anySaved = false;
      var updatedMem = false;

      ordered.forEach(function (entry) {
        if (!entry || !entry.task) return;
        var applied = applyRestoredEntryToStorage(entry);
        if (applied.wroteToStorage) anySaved = true;

        try {
          if (typeof state !== 'undefined' && state) {
            state.tasks = insertTaskIntoArray(state.tasks, applied.restoredTask, applied.insertAt);
            var taskDateKey = applied.restoredTask.date || entry.taskDate;
            if (taskDateKey) {
              state.history = state.history || {};
              if (state.history[taskDateKey]) {
                state.history[taskDateKey].tasks = insertTaskIntoArray(state.history[taskDateKey].tasks, applied.restoredTask, applied.insertAt);
              }
            }
            updatedMem = true;
          }
        } catch (eMem) {}
      });

      if (updatedMem && typeof saveState === 'function') {
        var fnToCall = saveState._v73Orig || saveState;
        fnToCall();
        anySaved = true;
        if (typeof renderAll === 'function') renderAll();
        syncTaskSnapshot();
      }

      if (!anySaved && !updatedMem) return;

      writeBin([]);
      renderRecycleModal();
      var toast = document.getElementById('taskUndoToast');
      if (toast) toast.classList.add('hidden');
      try {
        window.dispatchEvent(new CustomEvent('ssd:tasks-restored'));
        window.dispatchEvent(new Event('storage'));
      } catch (eEv) {}
      setTimeout(function () { window.location.reload(); }, 60);
    }
    function renderRecycleModal() {
      var listEl = document.getElementById('taskRecycleList');
      if (!listEl) return;
      var bin = readBin();
      if (!bin.length) {
        listEl.innerHTML = '<p class="text-xs text-slate-400 text-center py-6">Recycle bin empty hai.</p>';
        return;
      }
      listEl.innerHTML = bin.map(function (entry) {
        var t = entry.task || {};
        var title = t.title || t.name || t.subject || 'Untitled Task';
        var meta = [t.subject, t.date, t.startTime].filter(Boolean).join(' · ') || 'Saved Task';
        return '<div class="flex items-center justify-between gap-3 p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60">' +
          '<div class="min-w-0">' +
            '<p class="text-xs font-bold text-slate-900 dark:text-white truncate">' + esc(title) + '</p>' +
            '<p class="text-[11px] text-slate-500 dark:text-slate-400 truncate">' + esc(meta) + '</p>' +
          '</div>' +
          '<button type="button" data-restore-bin="' + esc(entry.binId) + '" class="shrink-0 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition">Restore</button>' +
        '</div>';
      }).join('');

      listEl.querySelectorAll('[data-restore-bin]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          restoreFromBin(btn.getAttribute('data-restore-bin'));
        });
      });
    }

    function openRecycleModal() {
      renderRecycleModal();
      var modal = document.getElementById('taskRecycleModal');
      if (modal) modal.classList.remove('hidden');
    }

    function closeRecycleModal() {
      var modal = document.getElementById('taskRecycleModal');
      if (modal) modal.classList.add('hidden');
    }

    window.ssdOpenTaskRecycleBin = openRecycleModal;
    window.ssdUndoLastTask = function () {
      if (lastDeletedEntry) restoreFromBin(lastDeletedEntry.binId);
    };

    // 1. Capture-phase backup when clicking `[data-remove-task]` (even if click lands on icon/span inside button)
    document.addEventListener('click', function (e) {
      var remBtn = e.target && e.target.closest ? e.target.closest('[data-remove-task]') : null;
      if (!remBtn) return;
      var id = remBtn.getAttribute('data-remove-task');
      var tasks = getCurrentTasks();
      var idx = tasks.findIndex(function (t) { return t && String(t.id) === String(id); });
      if (idx !== -1) {
        pushDeletedTask(tasks[idx], idx);
      } else if (id && prevTasksById[String(id)]) {
        pushDeletedTask(prevTasksById[String(id)].task, prevTasksById[String(id)].index);
      }
    }, true);

    // 2. Wrap `saveState` if available so any task removal anywhere is automatically caught
    if (typeof saveState === 'function' && !saveState._v73Wrapped) {
      var origSaveState = saveState;
      saveState = function () {
        var current = getCurrentTasks();
        var currentIds = {};
        current.forEach(function (t) { if (t && t.id !== undefined) currentIds[String(t.id)] = true; });
        Object.keys(prevTasksById).forEach(function (oldId) {
          if (!currentIds[oldId]) {
            var snap = prevTasksById[oldId];
            pushDeletedTask(snap.task, snap.index);
          }
        });
        var res = origSaveState.apply(this, arguments);
        syncTaskSnapshot();
        return res;
      };
      saveState._v73Wrapped = true;
    }

    function bindUi() {
      syncTaskSnapshot();
      updateBinBadge();
      renderRecycleModal();

      var undoBtn = document.getElementById('taskUndoToastBtn');
      if (undoBtn && !undoBtn.dataset.v73Bound) {
        undoBtn.dataset.v73Bound = '1';
        undoBtn.addEventListener('click', function () {
          if (lastDeletedEntry) {
            restoreFromBin(lastDeletedEntry.binId);
          } else {
            var bin = readBin();
            if (bin.length) restoreFromBin(bin[0].binId);
          }
        });
      }

      var openFromToast = document.getElementById('taskRecycleOpenBtn');
      if (openFromToast && !openFromToast.dataset.v73Bound) {
        openFromToast.dataset.v73Bound = '1';
        openFromToast.addEventListener('click', openRecycleModal);
      }

      var openFromHeader = document.getElementById('openRecycleBinHeaderBtn');
      if (openFromHeader && !openFromHeader.dataset.v73Bound) {
        openFromHeader.dataset.v73Bound = '1';
        openFromHeader.addEventListener('click', openRecycleModal);
      }

      var closeBtn = document.getElementById('closeRecycleModalBtn');
      if (closeBtn && !closeBtn.dataset.v73Bound) {
        closeBtn.dataset.v73Bound = '1';
        closeBtn.addEventListener('click', closeRecycleModal);
      }

      var restoreAllBtn = document.getElementById('restoreAllRecycleBinBtn');
      if (restoreAllBtn && !restoreAllBtn.dataset.v75Bound) {
        restoreAllBtn.dataset.v75Bound = '1';
        restoreAllBtn.addEventListener('click', restoreAllFromBin);
      }

      var clearBtn = document.getElementById('clearRecycleBinBtn');
      if (clearBtn && !clearBtn.dataset.v73Bound) {
        clearBtn.dataset.v73Bound = '1';
        clearBtn.addEventListener('click', function () {
          writeBin([]);
          renderRecycleModal();
        });
      }

      var modal = document.getElementById('taskRecycleModal');
      if (modal && !modal.dataset.v73Bound) {
        modal.dataset.v73Bound = '1';
        modal.addEventListener('click', function (e) {
          if (e.target === modal) closeRecycleModal();
        });
      }
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', bindUi);
    } else {
      bindUi();
    }
  })();



  // === v76 Zero-Reload Task Restore Sync ===
  window.addEventListener('ssd:tasks-restored', function () {
    try {
      var key = (typeof STORAGE_KEY !== 'undefined') ? STORAGE_KEY : 'sahil_study_room_state_v2';
      var raw = localStorage.getItem(key);
      if (raw && typeof state !== 'undefined' && state) {
        var parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.tasks)) {
          state.tasks = parsed.tasks;
        }
        if (parsed && parsed.history) {
          state.history = parsed.history;
        }
      }
      if (typeof renderTaskCards === 'function') renderTaskCards();
      if (typeof renderAllTasksView === 'function') renderAllTasksView();
      if (typeof renderSyllabusBreakdown === 'function') renderSyllabusBreakdown();
      if (typeof renderDonutStats === 'function') renderDonutStats();
      if (typeof renderTimeline === 'function') renderTimeline();
      if (typeof renderAll === 'function') renderAll();
      if (typeof updateBinBadge === 'function') updateBinBadge();
    } catch (e) {}
  });

})();

  // === v88: Repeat Target Date Mini Calendar Popover Controller ===
  (function initRepeatMiniCalendar() {
    const wrap = document.getElementById('repeatDatePickerWrap');
    const hiddenInput = document.getElementById('transferTargetDate');
    const btn = document.getElementById('transferTargetDateBtn');
    const label = document.getElementById('transferTargetDateLabel');
    const popover = document.getElementById('repeatMiniCalendarPopover');
    const grid = document.getElementById('repeatMiniCalendarGrid');
    const monthLabel = document.getElementById('repeatCalMonthLabel');
    const prevBtn = document.getElementById('repeatCalPrevBtn');
    const nextBtn = document.getElementById('repeatCalNextBtn');
    const todayBtn = document.getElementById('repeatCalTodayBtn');
    const closeBtn = document.getElementById('repeatCalCloseBtn');
    if (!wrap || !hiddenInput || !btn || !popover || !grid || !monthLabel) return;

    const pad2 = n => String(n).padStart(2, '0');
    const toKey = (y, m, d) => `${y}-${pad2(m + 1)}-${pad2(d)}`;
    const parseKey = key => {
      const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(key || ''));
      if (!m) return null;
      return { y: Number(m[1]), m: Number(m[2]) - 1, d: Number(m[3]) };
    };

    const getDefaultKey = () => {
      const baseKey = (typeof selectedDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(selectedDate))
        ? selectedDate
        : toKey(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());
      const p = parseKey(baseKey);
      const dt = new Date(p.y, p.m, p.d + 1);
      return toKey(dt.getFullYear(), dt.getMonth(), dt.getDate());
    };

    let viewYear = new Date().getFullYear();
    let viewMonth = new Date().getMonth();

    const syncLabel = () => {
      if (!hiddenInput.value) {
        hiddenInput.value = getDefaultKey();
      }
      const p = parseKey(hiddenInput.value);
      if (p && label) {
        label.textContent = `${pad2(p.d)}/${pad2(p.m + 1)}/${p.y}`;
      }
    };

    const renderGrid = () => {
      syncLabel();
      const selected = hiddenInput.value;
      const now = new Date();
      const todayKey = toKey(now.getFullYear(), now.getMonth(), now.getDate());
      const monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December'];
      monthLabel.textContent = `${monthNames[viewMonth]} ${viewYear}`;

      const firstDay = new Date(viewYear, viewMonth, 1).getDay();
      const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
      grid.innerHTML = '';

      for (let i = 0; i < firstDay; i++) {
        const spacer = document.createElement('span');
        grid.appendChild(spacer);
      }

      for (let d = 1; d <= daysInMonth; d++) {
        const key = toKey(viewYear, viewMonth, d);
        const dayBtn = document.createElement('button');
        dayBtn.type = 'button';
        dayBtn.textContent = String(d);
        dayBtn.className = 'repeat-cal-day';
        if (key === selected) dayBtn.classList.add('is-selected');
        if (key === todayKey) dayBtn.classList.add('is-today');
        dayBtn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          hiddenInput.value = key;
          hiddenInput.dispatchEvent(new Event('change', { bubbles: true }));
          syncLabel();
          closePopover();
        });
        grid.appendChild(dayBtn);
      }
    };

    const openPopover = () => {
      syncLabel();
      const p = parseKey(hiddenInput.value) || parseKey(getDefaultKey());
      if (p) { viewYear = p.y; viewMonth = p.m; }
      renderGrid();
      popover.classList.remove('hidden');
      btn.setAttribute('aria-expanded', 'true');
      if (typeof lucide !== 'undefined' && lucide.createIcons) lucide.createIcons();
    };

    const closePopover = () => {
      popover.classList.add('hidden');
      btn.setAttribute('aria-expanded', 'false');
    };

    btn.addEventListener('click', (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      if (popover.classList.contains('hidden')) openPopover();
      else closePopover();
    });

    prevBtn?.addEventListener('click', (ev) => {
      ev.stopPropagation();
      viewMonth -= 1;
      if (viewMonth < 0) { viewMonth = 11; viewYear -= 1; }
      renderGrid();
    });

    nextBtn?.addEventListener('click', (ev) => {
      ev.stopPropagation();
      viewMonth += 1;
      if (viewMonth > 11) { viewMonth = 0; viewYear += 1; }
      renderGrid();
    });

    todayBtn?.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const key = getDefaultKey();
      hiddenInput.value = key;
      hiddenInput.dispatchEvent(new Event('change', { bubbles: true }));
      const p = parseKey(key);
      if (p) { viewYear = p.y; viewMonth = p.m; }
      syncLabel();
      closePopover();
    });

    closeBtn?.addEventListener('click', (ev) => {
      ev.stopPropagation();
      closePopover();
    });

    document.addEventListener('click', (ev) => {
      if (!popover.classList.contains('hidden') && !wrap.contains(ev.target)) {
        closePopover();
      }
    });

    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && !popover.classList.contains('hidden')) {
        closePopover();
      }
    });

    syncLabel();
  })();
