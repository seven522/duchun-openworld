(() => {
  "use strict";

  const root = typeof window === "object" && window ? window : globalThis;
  let ctx = null, master = null, noise = null;
  let resuming = false;
  let enabled = true;

  function unlock() {
    if (!enabled) return;
    const AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return;
    try {
      if (!ctx || ctx.state === "closed") {
        ctx = new AC();
        master = ctx.createGain();
        master.connect(ctx.destination);
        noise = null;
      }
      if (ctx.state !== "running" && !resuming) {
        resuming = true;
        Promise.resolve(ctx.resume()).catch(() => {}).finally(() => { resuming = false; });
      }
    } catch {
      resuming = false;
    }
  }

  function onGesture(event) {
    if (event.isTrusted && (!event.repeat || !ctx)) unlock();
  }
  for (const event of ["pointerdown", "pointerup", "keydown", "click"]) {
    root.addEventListener?.(event, onGesture, { capture: true, passive: true });
  }

  function envelope(ac, now, dur, vol, attack) {
    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    gain.connect(master);
    return gain;
  }

  function tone(freq, dur, type, vol, slide, delay = 0, attack = 0.012) {
    if (!enabled || ctx?.state !== "running" || !master) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = envelope(ctx, now, dur, vol || 0.08, attack);
    osc.type = type || "triangle";
    osc.frequency.setValueAtTime(freq, now);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slide), now + dur);
    osc.connect(gain);
    osc.onended = () => { osc.disconnect(); gain.disconnect(); };
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function rustle(frequency, endFrequency, dur, vol, q, delay = 0) {
    const now = ctx.currentTime + delay;
    if (!noise) {
      noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.4), ctx.sampleRate);
      const samples = noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    }
    const source = ctx.createBufferSource();
    source.buffer = noise;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(frequency, now);
    filter.frequency.exponentialRampToValueAtTime(endFrequency, now + dur);
    filter.Q.value = q;
    const gain = envelope(ctx, now, dur, vol, 0.003);
    source.connect(filter);
    filter.connect(gain);
    source.onended = () => { source.disconnect(); filter.disconnect(); gain.disconnect(); };
    source.start(now, Math.random() * 0.12, dur);
  }

  const bursts = { launch: { start: -1, count: 0 }, impact: { start: -1, count: 0 } };
  function spellPhase(path, phase, strong = false, shadowPlay = false) {
    if (!enabled || ctx?.state !== "running" || !master) return;
    if (phase !== "launch" && phase !== "impact") return;
    const burst = bursts[phase];
    const now = ctx.currentTime;
    if (now < burst.start || now - burst.start >= 0.015) {
      burst.start = now;
      burst.count = 0;
    }
    if (burst.count >= 3) return;
    const amplitude = (strong ? 1.18 : 1) * [1, 0.45, 0.24][burst.count++];
    const pluck = (freq, end, dur, vol, type = "sine", delay = 0) =>
      tone(freq, dur, type, amplitude * vol, end, delay, 0.003);
    const brush = (freq, end, dur, vol, q, delay) =>
      rustle(freq, end, dur, amplitude * vol, q, delay);
    const hit = phase === "impact";
    if (shadowPlay) {
      // A pair of hardwood-block modes gives the snapped wrist a short, dry onset.
      if (!hit) {
        pluck(705, 611, .037, .055);
        pluck(1820, 1510, .019, .026);
      } else {
        pluck(314, 262, .082, .072);
        brush(2400, 840, .033, .068, 1.6, .005);
      }
    }
    if (path === "rot") {
      if (hit) {
        pluck(270, 115, 0.11, 0.075);
        brush(1400, 720, 0.16, 0.13, 0.75);
        brush(2150, 1300, 0.075, 0.064, 1.1, 0.027);
      } else {
        pluck(490, 315, 0.045, 0.045, "triangle");
        brush(920, 2250, 0.11, 0.105, 0.85);
      }
    } else if (path === "bone") {
      if (hit) {
        brush(2300, 950, 0.04, 0.21, 0.9);
        pluck(875, 620, 0.043, 0.075, "triangle");
        pluck(515, 345, 0.058, 0.044, "sine", 0.012);
      } else {
        brush(2600, 1550, 0.055, 0.12, 1.5);
        pluck(1160, 835, 0.036, 0.055, "triangle");
      }
    } else if (path === "thunder") {
      if (hit) {
        brush(2450, 380, 0.1, 0.21, 0.65);
        pluck(152, 58, 0.19, 0.12);
        pluck(915, 720, 0.1, 0.038, "triangle");
      } else {
        pluck(936, 910, 0.22, 0.061);
        pluck(1476, 1430, 0.15, 0.035);
        brush(3200, 2550, 0.046, 0.05, 1.2);
      }
    } else {
      const base = path === "blood" ? 215 : path === "illusion" ? 548 : 378;
      pluck(base, base * (hit ? 0.62 : 1.25), hit ? 0.12 : 0.08, hit ? 0.07 : 0.045, "triangle");
      if (hit) pluck(base * 1.5, base * 1.2, 0.15, 0.032, "sine", 0.018);
    }
  }

  root.GzrAudio = {
    unlock: () => { if (root.navigator?.userActivation?.isActive) unlock(); },
    isEnabled: () => enabled,
    toggle: () => {
      enabled = !enabled;
      if (enabled && root.navigator?.userActivation?.isActive) unlock();
      if (master) master.gain.value = enabled ? 1 : 0;
      return enabled;
    },
    spellPhase,
    curtain: won => {
      tone(won ? 188 : 120, .55, "sine", .10, won ? 176 : 97, 0, .004);
      tone(won ? 411 : 287, .31, "sine", .045, won ? 395 : 259, .004, .004);
      tone(won ? 562 : 348, .18, "sine", .025, won ? 553 : 330, .012, .003);
    },
    click: () => tone(360, 0.05, "sine", 0.05, 280),
    queue: () => tone(520, 0.045, "sine", 0.045, 640),
    cast: () => {
      tone(220, 0.14, "triangle", 0.09, 390);
      tone(440, 0.09, "sine", 0.04, 260, 0.03);
    },
    killer: () => {
      tone(140, 0.32, "sawtooth", 0.09, 460);
      tone(280, 0.34, "triangle", 0.08, 120, 0.04);
      tone(620, 0.22, "sine", 0.06, 310, 0.09);
    },
    interrupt: () => {
      tone(680, 0.12, "sawtooth", 0.08, 220);
      tone(980, 0.18, "triangle", 0.07, 480, 0.04);
    },
    backlash: () => {
      tone(110, 0.28, "sawtooth", 0.11, 58);
      tone(74, 0.34, "triangle", 0.09, 46, 0.05);
    },
    scheme: () => {
      tone(290, 0.12, "triangle", 0.06, 210);
      tone(430, 0.16, "sine", 0.05, 360, 0.08);
    },
    storyOpen: () => {
      tone(196, 0.28, "sine", 0.065, 220);
      tone(294, 0.34, "triangle", 0.055, 294, 0.07);
      tone(440, 0.42, "sine", 0.045, 392, 0.15);
    },
    rebirth: () => {
      tone(220, 0.45, "sine", 0.09, 330);
      tone(330, 0.55, "triangle", 0.08, 440, 0.14);
      tone(554, 0.70, "sine", 0.07, 660, 0.30);
    },
    refineOk: () => { tone(440, 0.15, "sine", 0.08, 660); tone(660, 0.24, "triangle", 0.09, 880, 0.09); },
    refineFail: () => tone(130, 0.35, "sawtooth", 0.11, 65),
    mutate: () => { tone(210, 0.18, "sawtooth", 0.09, 620); tone(520, 0.25, "sine", 0.09, 310, 0.11); },
    reaction: () => {
      tone(340, 0.14, "sawtooth", 0.08, 720);
      tone(580, 0.22, "triangle", 0.09, 920, 0.05);
    },
    pinch: () => {
      tone(780, 0.08, "triangle", 0.08, 420);
      tone(520, 0.16, "sine", 0.07, 680, 0.05);
    },
    drawFlip: (rarity) => {
      if (rarity === "keystone") {
        tone(140, 0.36, "sawtooth", 0.10, 280);
        tone(440, 0.42, "triangle", 0.09, 880, 0.08);
        tone(880, 0.45, "sine", 0.08, 1180, 0.16);
      } else if (rarity === "variant") {
        tone(260, 0.22, "sawtooth", 0.08, 520);
        tone(540, 0.28, "triangle", 0.08, 410, 0.08);
      } else if (rarity === "prime") {
        tone(520, 0.16, "sine", 0.08, 780);
        tone(780, 0.26, "triangle", 0.08, 990, 0.08);
      } else if (rarity === "good") {
        tone(420, 0.14, "triangle", 0.07, 560);
      } else {
        tone(220, 0.10, "sine", 0.06, 170);
      }
    },
    win: () => { tone(330, 0.12, "triangle", 0.08); tone(440, 0.14, "triangle", 0.08, 0, 0.1); tone(554, 0.24, "triangle", 0.09, 0, 0.2); }
  };
})();
