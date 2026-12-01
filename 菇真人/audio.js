(() => {
  "use strict";

  let ctx = null;
  let enabled = true;

  function ensure() {
    if (!enabled) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, dur, type, vol, slide) {
    const ac = ensure();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type || "triangle";
    osc.frequency.setValueAtTime(freq, now);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slide), now + dur);
    gain.gain.setValueAtTime(vol || 0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + dur);
  }

  window.GzrAudio = {
    isEnabled: () => enabled,
    toggle: () => { enabled = !enabled; return enabled; },
    click: () => tone(360, 0.05, "sine", 0.05, 280),
    cast: () => tone(240, 0.14, "triangle", 0.09, 420),
    killer: () => { tone(160, 0.26, "sawtooth", 0.09, 520); tone(320, 0.30, "triangle", 0.07, 140); },
    refineOk: () => { tone(440, 0.15, "sine", 0.08, 660); setTimeout(() => tone(660, 0.24, "triangle", 0.09, 880), 90); },
    refineFail: () => tone(130, 0.35, "sawtooth", 0.11, 65),
    mutate: () => { tone(210, 0.18, "sawtooth", 0.09, 620); setTimeout(() => tone(520, 0.25, "sine", 0.09, 310), 110); },
    win: () => { tone(330, 0.12, "triangle", 0.08); setTimeout(() => tone(440, 0.14, "triangle", 0.08), 100); setTimeout(() => tone(554, 0.24, "triangle", 0.09), 200); }
  };
})();
