(() => {
  const STORAGE_KEY = "countdown_studio_events_v1";
  const PREFS_KEY = "countdown_studio_prefs_v1";

  const THEMES = [
    { id: "aurora", label: "Aurora" },
    { id: "gold", label: "Gold" },
    { id: "sunset", label: "Sunset" },
    { id: "ocean", label: "Ocean" },
    { id: "matrix", label: "Matrix" },
    { id: "frost", label: "Frost" },
  ];

  const CARD_STYLES = [
    { id: "glass", label: "Glass" },
    { id: "neon", label: "Neon" },
    { id: "minimal", label: "Minimal" },
    { id: "flip", label: "Retro Flip" },
  ];

  const FONT_STYLES = [
    { id: "modern", label: "Modern" },
    { id: "mono", label: "Mono" },
    { id: "serif", label: "Serif" },
    { id: "cyber", label: "Cyber" },
    { id: "script", label: "Script" },
  ];

  const dayEl = document.getElementById("day");
  const hourEl = document.getElementById("hour");
  const minuteEl = document.getElementById("minute");
  const secondEl = document.getElementById("second");
  const eventKickerEl = document.getElementById("event-kicker");
  const eventTitleEl = document.getElementById("event-title");
  const heroYearEl = document.getElementById("hero-year");
  const targetLabelEl = document.getElementById("target-date-label");
  const celebrationMsgEl = document.getElementById("celebration-msg");
  const progressLabelEl = document.getElementById("progress-label");
  const progressPctEl = document.getElementById("progress-pct");
  const progressFillEl = document.getElementById("progress-fill");
  const localClockEl = document.getElementById("local-clock");
  const soundBtn = document.getElementById("sound-btn");
  const celebrateBtn = document.getElementById("celebrate-btn");
  const customForm = document.getElementById("custom-form");
  const customNameInput = document.getElementById("custom-name");
  const customDateInput = document.getElementById("custom-date");
  const savedSection = document.getElementById("saved-section");
  const savedList = document.getElementById("saved-list");
  const fxCanvas = document.getElementById("fx-canvas");
  const presetBtns = Array.from(document.querySelectorAll("[data-preset]"));
  const themeCycleBtn = document.getElementById("theme-cycle-btn");
  const styleCycleBtn = document.getElementById("style-cycle-btn");
  const fontCycleBtn = document.getElementById("font-cycle-btn");
  const themeNameEl = document.getElementById("theme-name");
  const styleNameEl = document.getElementById("style-name");
  const fontNameEl = document.getElementById("font-name");
  const styleToastEl = document.getElementById("style-toast");

  let toastTimer = null;
  let prefs = loadPrefs();

  let soundEnabled = false;
  let audioCtx = null;
  let prevValues = { d: "", h: "", m: "", s: "" };
  let celebratedCurrentTarget = false;
  let activeTarget = getNewYearTarget();
  let fxFrame = null;
  let particles = [];

  function getNewYearTarget() {
    const now = new Date();
    const nextYear = now.getFullYear() + 1;
    return {
      kicker: "AUTO-UPDATING NEW YEAR TIMER",
      title: `Countdown to New Year ${nextYear}`,
      hero: String(nextYear),
      timestamp: new Date(nextYear, 0, 1, 0, 0, 0).getTime(),
      preset: "new-year",
    };
  }

  function getPresetTarget(preset) {
    const now = new Date();
    if (preset === "next-month") {
      const target = new Date(now.getFullYear(), now.getMonth() + 1, 1, 0, 0, 0);
      const label = target.toLocaleDateString("en-IN", { month: "short", year: "numeric" });
      return {
        kicker: "MONTHLY MILESTONE",
        title: `Countdown to ${label}`,
        hero: label.split(" ")[0].toUpperCase(),
        timestamp: target.getTime(),
        preset,
      };
    }
    if (preset === "weekend") {
      const day = now.getDay();
      const daysUntilSat = day === 6 ? 7 : (6 - day + 7) % 7;
      const target = new Date(now.getFullYear(), now.getMonth(), now.getDate() + daysUntilSat, 0, 0, 0);
      return {
        kicker: "WEEKEND COUNTDOWN",
        title: "Until Saturday Begins",
        hero: "WKND",
        timestamp: target.getTime(),
        preset,
      };
    }
    if (preset === "hour") {
      const target = new Date(now.getTime() + 60 * 60 * 1000);
      return {
        kicker: "FOCUS SPRINT",
        title: "1-Hour Timer",
        hero: "60M",
        timestamp: target.getTime(),
        preset,
      };
    }
    return getNewYearTarget();
  }

  function pad(num) {
    return String(Math.max(0, num)).padStart(2, "0");
  }

  function formatDate(ts) {
    return new Date(ts).toLocaleString("en-IN", {
      weekday: "short",
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  }

  function applyTarget(target) {
    activeTarget = target;
    celebratedCurrentTarget = false;
    celebrationMsgEl.hidden = true;
    eventKickerEl.textContent = target.kicker;
    eventTitleEl.textContent = target.title;
    heroYearEl.textContent = target.hero;
    targetLabelEl.textContent = formatDate(target.timestamp);
    prevValues = { d: "", h: "", m: "", s: "" };

    presetBtns.forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.preset === target.preset);
    });
    updateCountdown();
  }

  function animateTick(el, nextValue, key) {
    if (prevValues[key] !== nextValue) {
      el.textContent = nextValue;
      el.classList.remove("is-tick");
      void el.offsetWidth;
      if (prevValues[key] !== "") el.classList.add("is-tick");
      prevValues[key] = nextValue;
    }
  }

  function updateYearProgress(now) {
    const year = now.getFullYear();
    const start = new Date(year, 0, 1, 0, 0, 0).getTime();
    const end = new Date(year + 1, 0, 1, 0, 0, 0).getTime();
    const pct = Math.min(100, Math.max(0, ((now.getTime() - start) / (end - start)) * 100));
    progressLabelEl.textContent = `${year} Year Progress`;
    progressPctEl.textContent = `${pct.toFixed(4)}%`;
    progressFillEl.style.width = `${pct.toFixed(3)}%`;
  }

  function playChime() {
    if (!soundEnabled) return;
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      audioCtx = new Ctx();
    }
    if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
    [523, 659, 784, 1046].forEach((freq, i) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      const start = audioCtx.currentTime + i * 0.12;
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.09, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.4);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(start);
      osc.stop(start + 0.42);
    });
  }

  // Fireworks FX
  function spawnFirework(cx, cy) {
    const palette = ["#8b5cf6", "#38bdf8", "#34d399", "#fbbf24", "#f472b6", "#ffffff"];
    const base = palette[Math.floor(Math.random() * palette.length)];
    for (let i = 0; i < 48; i += 1) {
      const angle = (Math.PI * 2 * i) / 48 + Math.random() * 0.15;
      const speed = 2.2 + Math.random() * 4.5;
      particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color: i % 3 === 0 ? "#ffffff" : base,
        life: 1,
        size: 2 + Math.random() * 2.5,
      });
    }
  }

  function runFireworks() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = fxCanvas.getContext("2d");
    if (!ctx) return;
    const width = (fxCanvas.width = window.innerWidth);
    const height = (fxCanvas.height = window.innerHeight);

    spawnFirework(width * 0.28, height * 0.34);
    spawnFirework(width * 0.72, height * 0.3);
    window.setTimeout(() => spawnFirework(width * 0.5, height * 0.24), 260);

    function tick() {
      ctx.clearRect(0, 0, width, height);
      particles = particles.filter((p) => p.life > 0.02);
      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.08;
        p.vx *= 0.985;
        p.life -= 0.015;
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
      if (particles.length > 0) {
        fxFrame = window.requestAnimationFrame(tick);
      } else {
        fxFrame = null;
      }
    }

    if (!fxFrame) fxFrame = window.requestAnimationFrame(tick);
  }

  // Saved custom events
  function loadSaved() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function saveEvents(list) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch {
      // Ignore storage errors
    }
  }

  function renderSaved() {
    const events = loadSaved();
    if (!events.length) {
      savedSection.hidden = true;
      savedList.innerHTML = "";
      return;
    }
    savedSection.hidden = false;
    savedList.innerHTML = events
      .map(
        (ev, idx) => `
      <span class="saved-pill">
        <button type="button" data-open-saved="${idx}">${ev.title.replace(/</g, "&lt;")}</button>
        <button type="button" data-del-saved="${idx}" aria-label="Delete ${ev.title.replace(/</g, "&lt;")}">×</button>
      </span>`
      )
      .join("");
  }

  function updateCountdown() {
    const now = new Date();
    localClockEl.textContent = `Local time: ${now.toLocaleTimeString("en-IN")}`;
    updateYearProgress(now);

    const gap = activeTarget.timestamp - now.getTime();
    if (gap <= 0) {
      animateTick(dayEl, "00", "d");
      animateTick(hourEl, "00", "h");
      animateTick(minuteEl, "00", "m");
      animateTick(secondEl, "00", "s");
      celebrationMsgEl.hidden = false;
      if (!celebratedCurrentTarget) {
        celebratedCurrentTarget = true;
        runFireworks();
        playChime();
      }
      return;
    }

    const sec = 1000;
    const min = sec * 60;
    const hr = min * 60;
    const day = hr * 24;

    const d = Math.floor(gap / day);
    const h = Math.floor((gap % day) / hr);
    const m = Math.floor((gap % hr) / min);
    const s = Math.floor((gap % min) / sec);

    animateTick(dayEl, pad(d), "d");
    animateTick(hourEl, pad(h), "h");
    animateTick(minuteEl, pad(m), "m");
    animateTick(secondEl, pad(s), "s");
  }

  // Events
  presetBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const preset = btn.dataset.preset;
      if (preset === "custom-toggle") {
        customForm.hidden = !customForm.hidden;
        if (!customForm.hidden) {
          const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
          customDateInput.value = new Date(tomorrow.getTime() - tomorrow.getTimezoneOffset() * 60000)
            .toISOString()
            .slice(0, 16);
          customNameInput.focus();
        }
        return;
      }
      customForm.hidden = true;
      applyTarget(getPresetTarget(preset));
    });
  });

  customForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const title = customNameInput.value.trim();
    const ts = new Date(customDateInput.value).getTime();
    if (!title || Number.isNaN(ts)) return;

    const newEvent = { title, timestamp: ts };
    const saved = [newEvent, ...loadSaved().filter((e) => e.title !== title)].slice(0, 6);
    saveEvents(saved);
    renderSaved();
    customForm.hidden = true;
    customForm.reset();

    applyTarget({
      kicker: "CUSTOM EVENT",
      title,
      hero: String(new Date(ts).getFullYear()),
      timestamp: ts,
      preset: "custom-toggle",
    });
  });

  savedList.addEventListener("click", (event) => {
    const openBtn = event.target.closest("[data-open-saved]");
    if (openBtn) {
      const ev = loadSaved()[Number(openBtn.dataset.openSaved)];
      if (ev) {
        applyTarget({
          kicker: "SAVED EVENT",
          title: ev.title,
          hero: String(new Date(ev.timestamp).getFullYear()),
          timestamp: ev.timestamp,
          preset: "custom-toggle",
        });
      }
      return;
    }
    const delBtn = event.target.closest("[data-del-saved]");
    if (delBtn) {
      const next = loadSaved().filter((_, i) => i !== Number(delBtn.dataset.delSaved));
      saveEvents(next);
      renderSaved();
    }
  });

  function loadPrefs() {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      if (raw) return { theme: "aurora", cardStyle: "glass", font: "modern", ...JSON.parse(raw) };
    } catch {
      // Ignore storage errors
    }
    return { theme: "aurora", cardStyle: "glass", font: "modern" };
  }

  function savePrefs() {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage errors
    }
  }

  function showToast(msg) {
    window.clearTimeout(toastTimer);
    styleToastEl.textContent = msg;
    styleToastEl.hidden = false;
    toastTimer = window.setTimeout(() => {
      styleToastEl.hidden = true;
    }, 1500);
  }

  function applyPrefs() {
    const t = THEMES.find((x) => x.id === prefs.theme) || THEMES[0];
    const s = CARD_STYLES.find((x) => x.id === prefs.cardStyle) || CARD_STYLES[0];
    const f = FONT_STYLES.find((x) => x.id === prefs.font) || FONT_STYLES[0];

    document.body.dataset.theme = t.id;
    document.body.dataset.cardStyle = s.id;
    document.body.dataset.font = f.id;
    if (themeNameEl) themeNameEl.textContent = t.label;
    if (styleNameEl) styleNameEl.textContent = s.label;
    if (fontNameEl) fontNameEl.textContent = f.label;
  }

  function cycleOption(list, currentId) {
    const idx = list.findIndex((item) => item.id === currentId);
    return list[(idx + 1) % list.length];
  }

  themeCycleBtn?.addEventListener("click", () => {
    const next = cycleOption(THEMES, prefs.theme);
    prefs.theme = next.id;
    applyPrefs();
    savePrefs();
    showToast(`🎨 Theme: ${next.label}`);
  });

  styleCycleBtn?.addEventListener("click", () => {
    const next = cycleOption(CARD_STYLES, prefs.cardStyle);
    prefs.cardStyle = next.id;
    applyPrefs();
    savePrefs();
    showToast(`🃏 Style: ${next.label}`);
  });

  fontCycleBtn?.addEventListener("click", () => {
    const next = cycleOption(FONT_STYLES, prefs.font);
    prefs.font = next.id;
    applyPrefs();
    savePrefs();
    showToast(`Aa Text Style: ${next.label}`);
  });

  soundBtn.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    soundBtn.setAttribute("aria-pressed", String(soundEnabled));
    soundBtn.textContent = soundEnabled ? "🔊 Chime" : "🔇 Chime";
    if (soundEnabled) playChime();
  });

  celebrateBtn.addEventListener("click", () => {
    runFireworks();
    playChime();
  });

  applyPrefs();
  renderSaved();
  applyTarget(getNewYearTarget());
  window.setInterval(updateCountdown, 1000);
})();
