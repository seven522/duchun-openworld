(() => {
  "use strict";

  let enabled = false;
  let ctx = null;

  function tone(start, freq, dur, gainPeak, type = "sine", freqEnd = null) {
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (freqEnd !== null) {
      osc.frequency.exponentialRampToValueAtTime(freqEnd, start + dur);
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + dur + 0.03);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
  }

  function play(kind) {
    if (!enabled || !ctx || ctx.state !== "running" || document.hidden) return;
    const t = ctx.currentTime + 0.015;
    switch (kind) {
      case "water":
        tone(t, 420, 0.14, 0.038, "sine", 240);
        tone(t + 0.07, 560, 0.12, 0.024, "sine", 390);
        break;
      case "knock":
        tone(t, 235, 0.095, 0.075, "triangle", 190);
        tone(t, 520, 0.055, 0.022, "sine");
        break;
      case "doubleKnock":
        tone(t, 235, 0.09, 0.075, "triangle", 190);
        tone(t + 0.24, 245, 0.09, 0.075, "triangle", 195);
        break;
      case "horn":
        tone(t, 168, 0.62, 0.06, "triangle", 162);
        tone(t + 0.03, 336, 0.54, 0.024, "sine", 328);
        break;
      case "bell":
        tone(t, 748, 0.95, 0.062, "sine");
        tone(t, 1865, 0.56, 0.022, "sine");
        tone(t + 0.02, 1122, 0.72, 0.018, "sine");
        break;
      case "breath":
        tone(t, 196, 0.52, 0.032, "sine", 220);
        tone(t + 0.55, 220, 0.65, 0.026, "sine", 184);
        break;
      case "craft":
        tone(t, 310, 0.08, 0.05, "triangle", 260);
        tone(t + 0.13, 380, 0.1, 0.04, "triangle", 320);
        break;
      default:
        tone(t, 320, 0.06, 0.022, "sine", 290);
        break;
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
      play("water");
      return { supported: true, enabled: true };
    } catch {
      enabled = false;
      return { supported: true, enabled: false };
    }
  }

  function isEnabled() {
    return enabled;
  }

  window.DuchunAudio = { play, toggle, isEnabled };
})();
