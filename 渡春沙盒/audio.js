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
      case "card":
        tone(t, 360, 0.055, 0.035, "triangle", 280);
        break;
      case "drop":
        tone(t, 240, 0.09, 0.065, "triangle", 190);
        tone(t + 0.04, 480, 0.08, 0.025, "sine");
        break;
      case "water":
        tone(t, 440, 0.14, 0.042, "sine", 250);
        tone(t + 0.07, 580, 0.12, 0.024, "sine", 410);
        break;
      case "spark":
        tone(t, 920, 0.07, 0.04, "sawtooth", 420);
        tone(t + 0.06, 1280, 0.08, 0.03, "triangle", 640);
        break;
      case "breath":
        tone(t, 200, 0.45, 0.032, "sine", 236);
        break;
      case "alert":
        tone(t, 310, 0.12, 0.055, "triangle", 220);
        tone(t + 0.13, 290, 0.14, 0.05, "triangle", 190);
        break;
      case "hit":
        tone(t, 145, 0.16, 0.08, "triangle", 72);
        tone(t + 0.02, 410, 0.09, 0.03, "sawtooth", 180);
        break;
      case "combo":
        tone(t, 520, 0.18, 0.05, "triangle", 780);
        tone(t + 0.09, 780, 0.28, 0.055, "sine", 1040);
        break;
      case "bell":
        tone(t, 740, 0.95, 0.062, "sine");
        tone(t, 1850, 0.55, 0.024, "sine");
        break;
      case "coin":
        tone(t, 1180, 0.12, 0.038, "sine", 1320);
        tone(t + 0.08, 1520, 0.16, 0.03, "sine");
        break;
      default:
        tone(t, 300, 0.06, 0.022, "sine");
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

  window.SandboxAudio = { play, toggle, isEnabled: () => enabled };
})();
