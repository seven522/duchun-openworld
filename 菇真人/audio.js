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

  function tone(freq, dur, type, vol, slide, delay) {
    const ac = ensure();
    if (!ac) return;
    const now = ac.currentTime + (delay || 0);
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type || "triangle";
    osc.frequency.setValueAtTime(freq, now);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slide), now + dur);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol || 0.08, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  window.GzrAudio = {
    isEnabled: () => enabled,
    toggle: () => { enabled = !enabled; return enabled; },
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
