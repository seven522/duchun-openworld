(() => {
  "use strict";

  const episode = window.BellEpisode;
  const id = (name) => document.getElementById(name);
  const key = "bell-at-the-pier.v1";
  const nextBeat = { under: "one", one: "near", near: "beat", beat: "call" };
  const lengths = { ...episode.lengths, beat: 1250 };
  const phases = ["offer", "teach", "under", "one", "near", "beat", "call", "reveal", "end"];
  const blank = () => ({ phase: "offer", signal: null, prep: null, finish: null, interval: 1250 });

  let state = blank();
  let history = [];
  let left = 0;
  let timer = null;
  let deadline = 0;
  let soundOn = false;
  let context;
  let firstTap = null;
  const duration = (phase) => phase === "beat" ? state.interval : lengths[phase] || 0;

  function frame() {
    if (state.phase !== "beat") return episode.scene(state);
    const wood = state.signal === "wood";
    return {
      title: wood ? "掌下，一声。" : "袖口，一下。",
      text: [wood ? "船板从掌心底下轻轻一震。" : "贴着腕骨的那圈绳，轻轻收紧。"],
      cue: wood ? "还差一下。" : "你的手没有松。", actions: []
    };
  }

  function nowLeft() {
    return timer === null ? left : Math.max(0, deadline - performance.now());
  }

  function save() {
    try {
      localStorage.setItem(key, JSON.stringify({ state, remainingMs: nowLeft(), history }));
    } catch {
      // A session remains playable if this browser does not permit local storage.
    }
  }

  function load() {
    try {
      const entry = JSON.parse(localStorage.getItem(key) || "null");
      const s = entry?.state;
      if (!s || !phases.includes(s.phase) || (s.phase !== "offer" && !["wood", "cord"].includes(s.signal)) ||
          ![null, "lamp", "board"].includes(s.prep) || ![null, "ring", "partner"].includes(s.finish) ||
          (s.phase === "end" && !s.finish)) return;
      const interval = Number.isFinite(s.interval) && s.interval >= 320 && s.interval <= 4000 ? s.interval : 1250;
      state = { phase: s.phase, signal: s.signal, prep: s.prep, finish: s.finish, interval };
      const max = duration(s.phase);
      left = Number.isFinite(entry.remainingMs) ? Math.max(0, Math.min(max, entry.remainingMs)) : max;
      if (Array.isArray(entry.history)) {
        history = entry.history.filter((note) => typeof note?.title === "string" &&
          Array.isArray(note.lines) && note.lines.every((line) => typeof line === "string")).slice(-18);
      }
    } catch {
      // A missing or unreadable entry starts a new crossing.
    }
  }

  function stopClock() {
    if (timer === null) return;
    left = nowLeft();
    clearTimeout(timer);
    timer = null;
  }

  function isReadingBack() {
    return document.hidden || id("previous").open || id("reset-dialog").open;
  }

  function startClock() {
    if (!nextBeat[state.phase] || timer !== null || isReadingBack()) return;
    deadline = performance.now() + left;
    timer = setTimeout(() => {
      timer = null;
      left = 0;
      if (!isReadingBack()) advance();
    }, left);
  }

  function syncClock() {
    stopClock();
    if (isReadingBack()) firstTap = null;
    save();
    startClock();
  }

  function playTone(start, frequency, duration, strength, type) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(strength, start + 0.009);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
  }

  function playCue(phase) {
    if (!soundOn || context?.state !== "running" || document.hidden) return;
    const t = context.currentTime + 0.012;
    if (["teach", "under", "one", "beat", "call"].includes(phase)) {
      const wood = state.signal === "wood";
      playTone(t, wood ? 255 : 119, wood ? 0.105 : 0.17, 0.085, "triangle");
      playTone(t, wood ? 540 : 184, 0.07, 0.025, "sine");
    } else if (phase === "reveal") {
      playTone(t, 735, 0.92, 0.065, "sine");
      playTone(t, 1824, 0.58, 0.025, "sine");
    }
  }

  function remember() {
    const scene = frame();
    const lines = [...scene.text];
    if (scene.cue && !lines.includes(scene.cue)) lines.push(scene.cue);
    const last = history[history.length - 1];
    if (last && last.title === scene.title && last.lines.join("") === lines.join("")) return;
    history.push({ title: scene.title, lines });
  }

  function showHistory() {
    const list = id("history");
    list.replaceChildren();
    for (const note of history) {
      const row = document.createElement("section");
      const title = document.createElement("h3");
      title.textContent = note.title;
      row.append(title);
      for (const text of note.lines) {
        const p = document.createElement("p");
        p.textContent = text;
        row.append(p);
      }
      list.append(row);
    }
    if (!history.length) list.textContent = "你才刚把脚踏上船。";
  }

  function render() {
    const scene = frame();
    const focusedAction = document.activeElement?.dataset.action;
    const skipFocused = document.activeElement === id("skip");
    document.body.dataset.stage = state.phase;
    document.body.dataset.signal = state.signal || "";
    id("scene-name").textContent = scene.title;
    const story = id("story");
    story.replaceChildren(...scene.text.map((text) => {
      const p = document.createElement("p");
      p.textContent = text;
      return p;
    }));
    const cue = id("cue");
    cue.textContent = scene.cue || "";
    cue.hidden = !scene.cue;
    const area = id("actions");
    area.replaceChildren(...scene.actions.map((action) => {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.action = action.id;
      const label = document.createElement("strong");
      label.textContent = action.label;
      button.append(label);
      if (action.note) {
        const detail = document.createElement("small");
        detail.textContent = action.note;
        button.append(detail);
      }
      button.addEventListener("click", () => choose(action.id));
      return button;
    }));
    if (state.phase === "end") {
      const again = document.createElement("button");
      again.type = "button";
      again.textContent = "再候一次";
      again.addEventListener("click", restart);
      area.append(again);
    }
    id("skip").hidden = !nextBeat[state.phase];
    id("again").hidden = ["offer", "end"].includes(state.phase);
    id("previous").hidden = state.phase === "offer" || !history.length;
    showHistory();
    if (focusedAction || (skipFocused && id("skip").hidden)) {
      const target = Array.from(area.querySelectorAll("button")).find((node) =>
        node.dataset.action === focusedAction) || id("scene-name");
      target.focus({ preventScroll: true });
    }
  }

  function enter(phase) {
    stopClock();
    state.phase = phase;
    left = duration(phase);
    remember();
    render();
    save();
    playCue(phase);
    startClock();
  }

  function advance() {
    if (nextBeat[state.phase] && !isReadingBack()) enter(nextBeat[state.phase]);
  }

  function choose(choice) {
    if (!frame().actions.some((action) => action.id === choice)) return;
    if (choice === "wood" || choice === "cord") {
      state.signal = choice;
      firstTap = performance.now();
      enter("teach");
    } else if (choice === "mark") {
      const gap = firstTap === null ? 0 : Math.round(performance.now() - firstTap);
      if (gap >= 320 && gap <= 4000) state.interval = gap;
      firstTap = null;
      enter("under");
    } else if (choice === "lamp" || choice === "board") {
      stopClock();
      state.prep = choice;
      // Leave a moment to read the immediate consequence of a late preparation.
      left = Math.max(left, 3100);
      remember();
      render();
      save();
      startClock();
    } else if (choice === "answer") {
      enter("reveal");
    } else if (choice === "ring" || choice === "partner") {
      state.finish = choice;
      enter("end");
    }
  }

  function restart() {
    stopClock();
    if (id("reset-dialog").open) id("reset-dialog").close();
    id("previous").open = false;
    state = blank();
    firstTap = null;
    history = [];
    enter("offer");
    id("scene-name").focus({ preventScroll: true });
  }

  id("again").addEventListener("click", () => {
    if (state.phase === "end") return restart();
    id("reset-dialog").showModal();
    id("reset-no").focus();
    syncClock();
  });
  id("reset-yes").addEventListener("click", restart);
  id("reset-no").addEventListener("click", () => id("reset-dialog").close());
  id("reset-dialog").addEventListener("close", syncClock);
  id("previous").addEventListener("toggle", syncClock);
  id("skip").addEventListener("click", advance);
  document.addEventListener("visibilitychange", syncClock);
  window.addEventListener("pagehide", () => { stopClock(); save(); });
  window.addEventListener("pageshow", startClock);

  const sound = id("sound");
  sound.setAttribute("aria-pressed", "false");
  sound.addEventListener("click", async () => {
    if (soundOn) {
      soundOn = false;
      if (context) await context.suspend().catch(() => {});
    } else {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) { sound.disabled = true; sound.textContent = "此处无声"; return; }
      try {
        context ||= new Audio();
        await context.resume();
        soundOn = true;
      } catch {
        soundOn = false;
      }
    }
    sound.setAttribute("aria-pressed", String(soundOn));
    sound.textContent = soundOn ? "声音已开" : "声音已关";
  });

  load();
  render();
  if (!history.length) { remember(); showHistory(); }
  startClock();
})();
