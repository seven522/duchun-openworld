(() => {
  "use strict";

  const STORAGE_KEY = "duchun.chapter1.v1";
  const DAY_CN = ["", "一", "二", "三"];

  function getScenario(id) {
    const map = window.DuchunScenarios || {};
    return map[id] || map.spring;
  }

  function createFreshState(scenarioId = "spring") {
    const sc = getScenario(scenarioId);
    const init = sc.initialState();
    return {
      version: 1,
      scenarioId: sc.id,
      started: false,
      aspiration: null,
      day: 1,
      phase: "morning", // morning | evening | ended
      locationId: init.locationId || "dock",
      mode: "roam", // roam | trial | day3task | ending
      trial: null,
      day3Task: null,
      flags: {},
      items: [],
      gestures: init.gestures.map((g) => ({ ...g })),
      coops: [],
      xiMoments: [],
      bonds: { ...init.bonds },
      journal: init.journal.map((j) => ({ ...j })),
      feedback: null
    };
  }

  function phaseLabel(state) {
    if (state.mode === "ending" || state.phase === "ended") return "入夜";
    if (state.mode === "trial") {
      return state.trial?.stage === "before2" ? "试渡 · 二号前" : "试渡 · 一号前";
    }
    if (state.mode === "day3task") return "上午";
    return state.phase === "morning" ? "上午" : "傍晚";
  }

  function createApi(state, audioQueue) {
    const sc = getScenario(state.scenarioId);
    const api = {
      state,
      flag(key, value) {
        state.flags[key] = value;
      },
      addItem(item) {
        if (!state.items.some((existing) => existing.id === item.id)) {
          state.items.push({ ...item });
        }
      },
      addGesture(gesture) {
        if (!state.gestures.some((g) => g.id === gesture.id)) {
          state.gestures.push({ ...gesture });
        }
      },
      addCoop(text) {
        if (!state.coops.includes(text)) state.coops.push(text);
      },
      addXiMoment(text) {
        if (!state.xiMoments.includes(text)) state.xiMoments.push(text);
      },
      setBond(who, text) {
        state.bonds[who] = text;
      },
      journal(title, text) {
        state.journal.unshift({
          day: state.day,
          phase: state.phase === "morning" ? "上午" : "傍晚",
          title,
          text
        });
      },
      feedback(title, lines) {
        state.feedback = { title, lines: [...lines] };
      },
      audio(kind) {
        audioQueue.push(kind);
      },
      advancePhase() {
        if (state.phase === "morning") {
          state.phase = "evening";
        } else if (state.phase === "evening") {
          if (state.day < 3) {
            state.day += 1;
            state.phase = "morning";
          } else {
            state.phase = "ended";
            state.mode = "ending";
          }
        }
      },
      startTrial() {
        state.mode = "trial";
        state.locationId = "dock";
        state.trial = sc.createTrialState();
        state.feedback = null;
        audioQueue.push("bell");
      },
      endTrial(lines, title) {
        state.mode = "roam";
        state.trial = null;
        state.locationId = "dock";
        api.advancePhase(); // Day 2 morning -> Day 2 evening
        state.feedback = { title, lines: [...lines] };
      },
      startDay3Task(kind) {
        state.mode = "day3task";
        state.day3Task = sc.createDay3Task(kind);
        state.locationId = kind === "pilot" ? "boat" : kind === "shed" ? "shed" : kind === "clinic" ? "clinic" : "dock";
        state.feedback = null;
      },
      endDay3Task(title, lines) {
        const kind = state.day3Task?.kind;
        state.mode = "roam";
        state.day3Task = null;
        state.locationId = kind === "shed" ? "shed" : kind === "clinic" ? "yard" : kind === "pilot" ? "dock" : "shop";
        api.advancePhase(); // Day 3 morning -> Day 3 evening
        state.feedback = { title, lines: [...lines] };
      },
      finishScenario() {
        state.phase = "ended";
        state.mode = "ending";
        state.feedback = null;
      }
    };
    return api;
  }

  function cloneState(s) {
    return JSON.parse(JSON.stringify(s));
  }

  function chooseAspiration(state, aspirationId) {
    const next = cloneState(state);
    next.started = true;
    next.aspiration = aspirationId;
    const sc = getScenario(next.scenarioId);
    const chosen = sc.aspirations.find((a) => a.id === aspirationId);
    if (chosen) {
      next.journal.unshift({
        day: 1,
        phase: "清晨",
        title: "起手心念",
        text: "这三日想先替自己挣来：" + chosen.label + "。"
      });
    }
    return { state: next, audio: ["water"] };
  }

  function travel(state, locationId) {
    if (state.mode !== "roam" || !state.started || state.locationId === locationId) {
      return { state, audio: [] };
    }
    const sc = getScenario(state.scenarioId);
    const allowed = sc.getLocations(state).some((loc) => loc.id === locationId);
    if (!allowed) return { state, audio: [] };
    const next = cloneState(state);
    next.locationId = locationId;
    next.feedback = null;
    next.flags.justBreathed = false;
    return { state: next, audio: [] };
  }

  function actRoam(state, actionId) {
    if (state.mode !== "roam" || !state.started) return { state, audio: [] };
    const sc = getScenario(state.scenarioId);
    const actions = sc.getRoamActions(state);
    const found = actions.find((a) => a.id === actionId);
    if (!found) return { state, audio: [] };
    const next = cloneState(state);
    const audioQueue = [];
    const api = createApi(next, audioQueue);
    found.run(api);
    return { state: next, audio: audioQueue };
  }

  function inspectTrial(state, inspectId) {
    if (state.mode !== "trial" || !state.trial) return { state, audio: [] };
    const sc = getScenario(state.scenarioId);
    const tv = sc.getTrialView(state);
    const item = (tv.inspectables || []).find((entry) => entry.id === inspectId);
    if (!item) return { state, audio: [] };
    const next = cloneState(state);
    next.trial.inspected[inspectId] = true;
    next.feedback = { title: item.label, lines: [item.result] };
    const audio = [];
    if (inspectId.includes("grass") || inspectId.includes("water") || inspectId.includes("ripple")) {
      audio.push("water");
    } else if (inspectId.includes("knock") || inspectId.includes("pole")) {
      audio.push(next.flags.nightSkill === "pole" ? "doubleKnock" : "knock");
    }
    return { state: next, audio };
  }

  function submitTrialRound1(state, playerPos, xiPos, gesture) {
    if (state.mode !== "trial" || state.trial?.stage !== "before1") return { state, audio: [] };
    const sc = getScenario(state.scenarioId);
    const next = cloneState(state);
    next.feedback = null;
    const audioQueue = [];
    const api = createApi(next, audioQueue);
    sc.resolveTrialRound1(api, playerPos, xiPos, gesture);
    return { state: next, audio: audioQueue };
  }

  function actTrialRound2(state, actionId) {
    if (state.mode !== "trial" || state.trial?.stage !== "before2") return { state, audio: [] };
    const sc = getScenario(state.scenarioId);
    const tv = sc.getTrialView(state);
    const found = (tv.round2Actions || []).find((a) => a.id === actionId);
    if (!found) return { state, audio: [] };
    const next = cloneState(state);
    const audioQueue = [];
    const api = createApi(next, audioQueue);
    found.run(api);
    return { state: next, audio: audioQueue };
  }

  function inspectDay3(state, inspectId) {
    if (state.mode !== "day3task" || !state.day3Task) return { state, audio: [] };
    const sc = getScenario(state.scenarioId);
    const dv = sc.getDay3TaskView(state);
    const item = (dv.inspectables || []).find((entry) => entry.id === inspectId);
    if (!item) return { state, audio: [] };
    const next = cloneState(state);
    next.day3Task.inspected[inspectId] = true;
    next.feedback = { title: item.label, lines: [item.result] };
    return { state: next, audio: ["water"] };
  }

  function actDay3(state, actionId) {
    if (state.mode !== "day3task" || !state.day3Task) return { state, audio: [] };
    const sc = getScenario(state.scenarioId);
    const dv = sc.getDay3TaskView(state);
    const found = (dv.actions || []).find((a) => a.id === actionId);
    if (!found) return { state, audio: [] };
    const next = cloneState(state);
    next.feedback = null;
    const audioQueue = [];
    const api = createApi(next, audioQueue);
    found.run(api);
    return { state: next, audio: audioQueue };
  }

  function getView(state) {
    const sc = getScenario(state.scenarioId);
    const artKey = sc.getArtKey(state);
    const places = sc.places;
    const locObj = places[state.locationId] || { label: "白榆渡" };

    const common = {
      scenarioId: sc.id,
      scenarioName: sc.name,
      scenarioSubtitle: sc.subtitle,
      started: state.started,
      day: state.day,
      dayText: "第" + DAY_CN[state.day] + "日",
      phaseText: phaseLabel(state),
      locationId: state.locationId,
      locationName: locObj.label,
      mode: state.mode,
      artKey,
      aliases: sc.aliases,
      locations: sc.getLocations(state),
      canTravel: state.started && state.mode === "roam",
      items: state.items,
      gestures: state.gestures,
      coops: state.coops,
      xiMoments: state.xiMoments,
      bonds: state.bonds,
      journal: state.journal,
      feedback: state.feedback
    };

    if (!state.started) {
      return {
        ...common,
        intro: {
          title: sc.name,
          subtitle: sc.subtitle,
          lines: sc.intro,
          aspirations: sc.aspirations
        }
      };
    }

    if (state.mode === "ending") {
      return {
        ...common,
        ending: sc.buildEnding(state)
      };
    }

    if (state.mode === "trial") {
      return {
        ...common,
        trial: sc.getTrialView(state)
      };
    }

    if (state.mode === "day3task") {
      return {
        ...common,
        day3Task: sc.getDay3TaskView(state)
      };
    }

    const roam = sc.getRoamScene(state);
    const objects = sc.getRoamObjects(state);
    const actions = sc.getRoamActions(state);
    return {
      ...common,
      scene: roam,
      objects,
      actions
    };
  }

  function loadStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || parsed.version !== 1) return null;
      return parsed;
    } catch {
      return null;
    }
  }

  function saveStorage(payload) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, ...payload }));
      return true;
    } catch {
      return false;
    }
  }

  window.DuchunEngine = {
    createFreshState,
    chooseAspiration,
    travel,
    actRoam,
    inspectTrial,
    submitTrialRound1,
    actTrialRound2,
    inspectDay3,
    actDay3,
    getView,
    loadStorage,
    saveStorage
  };
})();
