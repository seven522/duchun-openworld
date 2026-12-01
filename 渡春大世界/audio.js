(() => {
  "use strict";
  let enabled = false;
  let ctx = null;

  function tone(start, freq, dur, peak, type = "sine", freqEnd = null) {
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (freqEnd !== null) osc.frequency.exponentialRampToValueAtTime(freqEnd, start + dur);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(peak, start + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + dur + 0.03);
    osc.onended = () => { osc.disconnect(); g.disconnect(); };
  }

  function play(kind) {
    if (!enabled || !ctx || ctx.state !== "running" || document.hidden) return;
    const t = ctx.currentTime + 0.01;
    switch (kind) {
      case "step": tone(t, 210, 0.05, 0.025, "triangle", 150); break;
      case "gather": tone(t, 440, 0.11, 0.04, "sine", 620); break;
      case "coin": tone(t, 1080, 0.1, 0.036, "sine", 1380); tone(t + 0.07, 1460, 0.14, 0.028, "sine"); break;
      case "water": tone(t, 420, 0.14, 0.045, "sine", 240); tone(t + 0.06, 560, 0.12, 0.025, "sine", 390); break;
      case "spark": tone(t, 960, 0.08, 0.045, "sawtooth", 380); tone(t + 0.05, 1340, 0.09, 0.03, "triangle", 580); break;
      case "hit": tone(t, 150, 0.15, 0.08, "triangle", 65); break;
      case "crit": tone(t, 190, 0.18, 0.09, "sawtooth", 70); tone(t + 0.04, 680, 0.16, 0.045, "triangle", 980); break;
      case "break": tone(t, 520, 0.14, 0.06, "triangle", 880); tone(t + 0.08, 880, 0.22, 0.06, "sine", 1240); break;
      case "shatter": tone(t, 1280, 0.09, 0.06, "sawtooth", 420); tone(t + 0.03, 180, 0.28, 0.085, "triangle", 72); tone(t + 0.07, 920, 0.22, 0.045, "sine", 1360); break;
      case "domain_open":
        tone(t, 293.66, 1.35, 0.075, "sine");
        tone(t, 587.33, 0.9, 0.035, "triangle");
        tone(t + 0.14, 329.63, 0.45, 0.042, "sine");
        tone(t + 0.28, 392.00, 0.5, 0.045, "sine");
        tone(t + 0.42, 440.00, 0.6, 0.048, "sine");
        tone(t + 0.58, 587.33, 1.1, 0.06, "sine");
        break;
      case "bell": tone(t, 740, 0.9, 0.06, "sine"); tone(t, 1840, 0.5, 0.024, "sine"); break;
      case "alert": tone(t, 330, 0.13, 0.055, "triangle", 210); break;
      case "heal": tone(t, 380, 0.24, 0.038, "sine", 540); break;
      default: tone(t, 340, 0.06, 0.022, "sine");
    }
  }

  async function toggle() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return { supported: false, enabled: false };
    if (enabled) {
      enabled = false;
      if (ctx) await ctx.suspend().catch(() => {});
      return { supported: true, enabled: false };
    }
    try {
      ctx ||= new AudioCtx();
      await ctx.resume();
      enabled = true;
      play("bell");
      return { supported: true, enabled: true };
    } catch {
      enabled = false;
      return { supported: true, enabled: false };
    }
  }

  window.WorldAudio = { play, toggle, isEnabled: () => enabled };
})();
