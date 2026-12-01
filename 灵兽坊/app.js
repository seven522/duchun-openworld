(() => {
  "use strict";

  const world = window.BeastTides ? window.BeastTides.wrap(window.BeastWorld) : window.BeastWorld;
  const reading = window.BeastReading;
  const byId = (id) => document.getElementById(id);
  const storageKey = "lingshoufang.three-days.v1";
  const days = ["", "一", "二", "三"];
  const plates = {
    shop: { src: "assets/xi-shop.webp", alt: "铺子柜脚边，一只墨色汐纹狸抬起头，肩上三道银纹映着窗光，尾尖的两瓣月牙鳍翘过耳顶。" },
    yard: { src: "assets/xi-yard.webp", alt: "后院倒着一只竹笼。汐纹狸跃过树影斑驳的石阶，肩上三道银纹和尾尖的双叶鳍映着光。" },
    dock: { src: "assets/dock-scene.webp", alt: "柳树下的木跳板通往篷船，船匠坐在船沿低头理缆。" },
    sense: { src: "assets/xi-sense.webp", alt: "汐纹狸俯下身，肩上三道银纹发亮。一线水从陶碟翘起，水珠悬在它的胡须前。" },
    pair: { src: "assets/xi-pair.webp", alt: "芦苇间，两只汐纹狸伏在湿石上，鼻尖轻轻相触。两条尾巴向外弯起，各自张开两瓣月牙鳍。" },
    emptyShop: { src: "assets/empty-shop.webp", alt: "窗格投下一地碎光，柜脚旁只剩浅碟和空草窝。" },
    emptyYard: { src: "assets/empty-yard.webp", alt: "后院树影下，竹笼横在石阶边。阶上通往铺子的门敞着。" }
  };
  const endingPlates = { ordinary: "pair", river: "pair", yard: "pair", crossing: "dock" };
  let state = world.newGame();
  let collected = new Set();
  let memories = [];
  let selected = null;
  let examine = false;
  let writable = true;
  let current;

  function element(tag, words, className) {
    const node = document.createElement(tag);
    if (words !== undefined) node.textContent = words;
    if (className) node.className = className;
    return node;
  }

  function button(words, callback) {
    const node = element("button", words);
    node.type = "button";
    node.addEventListener("click", callback);
    return node;
  }

  function paragraphs(box, lines) {
    box.replaceChildren(...lines.filter(Boolean).map((line) => element("p", line)));
  }

  function setPlate(img, key) {
    const plate = plates[key] || plates.shop;
    if (img.getAttribute("src") !== plate.src) img.setAttribute("src", plate.src);
    img.alt = plate.alt;
  }

  function roomPlate() {
    const { locationId, decision, feedback } = state;
    if (locationId === "yard") {
      if (decision === "river") return "emptyYard";
      if (decision === "yard") return "pair";
    }
    if (locationId === "shop") {
      if (decision === "river" || decision === "yard") return "emptyShop";
      // Older saves record the feedback title but not which close-up was playing.
      const closeup = feedback?.senseCloseup ?? ["它空出了一边", "第三道银纹", "借来的一口水感"].includes(feedback?.title);
      if (closeup) return "sense";
    }
    return locationId;
  }

  function load() {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) return;
      const save = JSON.parse(raw);
      if (save.version !== 1) return;
      if (Array.isArray(save.collected)) {
        collected = new Set(save.collected.filter((id) => typeof id === "string"));
      }
      if (Array.isArray(save.memories)) {
        memories = save.memories.filter((entry) => entry && typeof entry.id === "string" &&
          Array.isArray(entry.text) && entry.text.every((line) => typeof line === "string"));
      }
      if (save.state && typeof save.state === "object") {
        const snapshot = world.view(save.state);
        if (Number.isInteger(save.state.turn) && save.state.turn >= 0 && save.state.turn <= 6 &&
            Array.isArray(snapshot.actions) && days[snapshot.day] && snapshot.locationName) {
          state = save.state;
          selected = save.selected || null;
        }
      }
    } catch {
      // A fresh visit also works when the browser blocks storage or a save is incomplete.
    }
  }

  function persist() {
    try {
      localStorage.setItem(storageKey, JSON.stringify({
        version: 1, state, collected: [...collected], memories, selected
      }));
      writable = true;
    } catch {
      writable = false;
    }
  }

  function focusResult(node) {
    node.tabIndex = -1;
    node.focus({ preventScroll: true });
    const bounds = node.getBoundingClientRect();
    if (bounds.top < 0 || bounds.top > window.innerHeight - 90) {
      node.scrollIntoView({ block: "start" });
    }
  }

  function navigate(id) {
    if (dialog.open) dialog.close();
    if (id === current.locationId || current.ending) return;
    state = world.travel(state, id);
    selected = null;
    examine = false;
    render();
    persist();
    focusResult(byId("scene-title"));
  }

  function act(id) {
    const nextState = world.act(state, id);
    if (!nextState || nextState === state) return;
    const closeup = (id === "watch" && !state.flags.watched && nextState.flags.watched) ||
      (id === "breathe" && !state.flags.sense && nextState.flags.sense);
    state = closeup ? { ...nextState, feedback: { ...nextState.feedback, senseCloseup: true } } : nextState;
    examine = false;
    render();
    persist();
    focusResult(byId(current.ending ? "ending-title" : "scene-title"));
  }

  function chooseObject(id) {
    selected = id;
    const firstLook = current.actions.find((action) => action.objectId === id && !action.disabled &&
      ["watch", "hay", "keeper", "inspect", "talk"].includes(action.id));
    if (firstLook) return act(firstLook.id);
    if (id !== "kit" && roomPlate() === "sense") {
      state = { ...state, feedback: { ...state.feedback, senseCloseup: false } };
      setPlate(byId("scene-art"), roomPlate());
    }
    examine = true;
    showObject(id);
    persist();
    const action = byId("actions").querySelector("button:not(.pass-time)");
    if (action && action.getBoundingClientRect().top > window.innerHeight - 50) {
      byId("object-detail").scrollIntoView({ block: "center" });
    }
  }

  function objectLink(obj, name, inProse) {
    const link = button(name, () => chooseObject(obj.id));
    link.className = inProse ? "story-word" : "object-link";
    link.dataset.id = obj.id;
    link.setAttribute("aria-label", "细看" + obj.label);
    link.setAttribute("aria-controls", "object-detail actions");
    return link;
  }

  function storyParagraphs(lines, objects) {
    const text = byId("scene-text");
    const linked = new Set();
    text.replaceChildren();
    const keywords = objects.flatMap((obj) =>
      [...new Set([obj.label, ...(reading.aliases[obj.id] || [])])].map((word) => ({ word, obj })));
    for (const line of lines) {
      const p = element("p");
      let from = 0;
      while (from < line.length) {
        let next;
        for (const { word, obj } of keywords) {
          if (linked.has(obj.id)) continue;
          const at = line.indexOf(word, from);
          if (at !== -1 && (!next || at < next.at || (at === next.at && word.length > next.word.length))) {
            next = { at, word, obj };
          }
        }
        if (!next) {
          p.append(line.slice(from));
          break;
        }
        p.append(line.slice(from, next.at), objectLink(next.obj, next.word, true));
        linked.add(next.obj.id);
        from = next.at + next.word.length;
      }
      text.append(p);
    }
    const extras = objects.filter((obj) => !linked.has(obj.id));
    const rail = byId("objects");
    rail.hidden = !extras.length;
    rail.replaceChildren(...extras.map((obj) => objectLink(obj, obj.label, false)));
  }

  function showObject(id) {
    selected = id;
    const obj = current.objects.find((entry) => entry.id === id);
    const detail = byId("object-detail");
    detail.hidden = !examine || !obj?.description;
    detail.textContent = detail.hidden ? "" : obj.description;
    for (const node of document.querySelectorAll("#scene-play [data-id]")) {
      node.setAttribute("aria-pressed", String(examine && node.dataset.id === id));
    }
    const visible = current.actions.filter((action) => !action.objectId || action.objectId === id);
    const available = visible.filter((action) => !action.disabled);
    const controls = available.map((action) => {
      const node = button(undefined, () => act(action.id));
      node.dataset.action = action.id;
      node.classList.toggle("pass-time", action.id === "wait");
      node.append(element("strong", reading.actionLabel(action)));
      if (action.cost && action.id !== "wait") node.append(element("small", "一晌"));
      node.title = action.detail + (action.cost ? "（占一时段）" : "（不耗时）");
      return node;
    });
    const list = byId("actions");
    list.replaceChildren(...controls);
    const locked = visible.filter((action) => action.disabled);
    if (locked.length && (examine || !available.some((action) => action.objectId))) {
      const clues = element("details", undefined, "clue-fold");
      clues.append(element("summary", "想想还有什么办法"));
      locked.forEach((action) => clues.append(element("p", reading.actionLabel(action) + " · " + action.reason)));
      list.append(clues);
    }
  }

  function renderNotes(view) {
    const bag = byId("inventory");
    if (view.inventory.length) {
      const list = element("ul", undefined, "items");
      list.append(...view.inventory.map((item) => element("li", item)));
      bag.replaceChildren(list);
    } else {
      bag.replaceChildren(element("p", "行囊尚空。"));
    }
    const book = byId("journal");
    const records = view.journal;
    const entries = records.map((entry) => {
      const line = element("p", undefined, "journal-entry");
      line.append(element("small", "第" + days[entry.day] + "日"), document.createTextNode(entry.text));
      return line;
    });
    book.replaceChildren(...entries.slice(0, 3));
    if (!entries.length) book.append(element("p", "经历过的事会记在这里。"));
    if (entries.length > 3) {
      const older = element("details");
      older.append(element("summary", "翻看前页（" + (entries.length - 3) + "）"), ...entries.slice(3));
      book.append(older);
    }
  }

  function renderEnding(view) {
    const ending = view.ending;
    collected.add(ending.id);
    const openings = ["白榆初至", "雾渡失铃", "南汊退水"];
    const chapter = openings[state.scenario || 0];
    if (!memories.some((entry) => entry.id === ending.id && entry.chapter === chapter &&
        entry.text.join("\n") === ending.text.join("\n"))) {
      memories.push({ id: ending.id, chapter, text: [...ending.text] });
    }
    byId("ending-title").textContent = ending.title;
    paragraphs(byId("ending-text"), ending.text);
    byId("scene-caption").textContent = ending.title;
    setPlate(byId("scene-art"), endingPlates[ending.id]);
    const count = view.endings.filter((entry) => collected.has(entry.id)).length;
    const progress = element("p", "已记下 " + count + " / " + view.endings.length + " 篇");
    const visited = element("ul");
    for (const entry of view.endings) {
      const row = element("li");
      const pages = memories.filter((record) => record.id === entry.id);
      if (pages.length) {
        const volume = element("details");
        volume.append(element("summary", entry.title));
        for (const page of pages) {
          volume.append(element("h4", page.chapter), ...page.text.map((line) => element("p", line)));
        }
        row.append(volume);
      } else {
        row.textContent = collected.has(entry.id) ? entry.title : "尚未经历";
      }
      visited.append(row);
    }
    byId("collection").replaceChildren(progress, visited);
  }

  function render() {
    const view = world.view(state);
    current = view;
    byId("day").textContent = "第" + days[view.day] + "日";
    byId("phase").textContent = view.phase;
    byId("remaining").textContent = view.ending ? "" : "余 " + (6 - state.turn) + " 个时段";
    byId("place").textContent = view.locationName;
    const ended = Boolean(view.ending);
    document.body.dataset.place = view.locationId;
    document.body.classList.toggle("finished", ended);
    byId("route-button").disabled = ended;
    byId("scene-play").hidden = ended;
    byId("ending").hidden = !ended;
    if (ended) {
      renderEnding(view);
      return;
    }
    byId("scene-title").textContent = view.feedback?.title || view.title;
    byId("scene-caption").textContent = view.caption || "";
    setPlate(byId("scene-art"), roomPlate());
    let lines = reading.scene(view, state);
    if (view.feedback) {
      lines = [view.feedback.text];
      const recent = view.journal[0];
      if (recent && !recent.text.includes(view.feedback.title) && recent.day === view.day) {
        lines.push(recent.text);
      }
    }
    storyParagraphs(lines, view.objects);
    const paper = byId("scene-play");
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches && paper.animate) {
      paper.animate([{ opacity: 0.55 }, { opacity: 1 }], { duration: 180, easing: "ease-out" });
    }
    const target = view.objects.find((obj) => obj.id === selected) || view.objects[0];
    showObject(target?.id || null);
  }

  const dialog = byId("dialog");
  function openDialog(title) {
    byId("dialog-title").textContent = title;
    byId("dialog-content").replaceChildren();
    if (!dialog.open) dialog.showModal();
    byId("dialog-close").focus({ preventScroll: true });
    return byId("dialog-content");
  }

  function restart(scenario) {
    if (dialog.open) dialog.close();
    state = world.newGame(scenario);
    selected = null;
    examine = false;
    render();
    persist();
    focusResult(byId("scene-title"));
  }

  function showHelp() {
    const body = openDialog("在坊中过三日");
    paragraphs(body, [
      "正文里带细线的人与物可以点。蹲下来看看小兽、问陶娘一句，都不花时辰。点「行路」可以换个地方。",
      "动作旁的「一晌」是半天，每天上午、傍晚各有一晌。「过这一晌」会直接把这段工夫花在当地。",
      "第三日傍晚用完，船就离渡。你和谁结过伴、替幼兽做过什么，会写进这三日的后记。",
      "读完后记，选「再过三日」会遇上另一桩渡口往事。三种开局依次轮换。「重游这次开局」可以回到同一日，试一条别的路。",
      writable ? "每次行动后会在这个浏览器里存档。再过一局，已经读过的后记会留在册中。" :
        "这个浏览器当前无法写入存档。这一局可以继续游玩，关闭页面后进度可能丢失。"
    ]);
  }

  function confirmRestart() {
    if (current.ending) return restart(state.scenario || 0);
    const body = openDialog("回到第一日？");
    body.append(element("p", "这一局的行动将重新开始，已读的后记会留在册中。"));
    const controls = element("div", undefined, "dialog-actions");
    const cancel = button("留在此刻", () => dialog.close());
    controls.append(cancel, button("重新开局", () => restart(state.scenario || 0)));
    body.append(controls);
    cancel.focus();
  }
  byId("route-button").addEventListener("click", () => {
    const body = openDialog("往哪里去");
    const nav = element("nav");
    nav.id = "locations";
    const notes = { shop: "陶娘的铺子", dock: "通往回水湾", yard: "铺后的小院" };
    for (const location of current.locations) {
      const node = button(undefined, () => navigate(location.id));
      node.dataset.location = location.id;
      const here = location.id === current.locationId;
      node.setAttribute("aria-pressed", String(here));
      node.append(element("strong", location.label), element("small", here ? "你在此处" : notes[location.id]));
      nav.append(node);
    }
    body.append(nav);
  });
  byId("notes-button").addEventListener("click", () => {
    const body = openDialog("随身手记");
    const bag = element("div");
    const book = element("div");
    bag.id = "inventory";
    book.id = "journal";
    body.append(element("h3", "行囊"), bag, element("h3", "见闻"), book);
    renderNotes(current);
  });
  byId("menu-button").addEventListener("click", () => {
    const body = openDialog("灵兽坊");
    const status = current.ending ? "三日已尽" : "离收航还有 " + (6 - state.turn) + " 个时段";
    body.append(element("p", "第" + days[current.day] + "日 · " + current.phase + "　" + status));
    const controls = element("div", undefined, "dialog-actions");
    const help = button("怎么玩", showHelp);
    const reset = button("重新开始", confirmRestart);
    help.id = "help";
    reset.id = "restart";
    controls.append(help, reset);
    body.append(controls);
  });
  byId("replay").addEventListener("click", () => restart(((state.scenario || 0) + 1) % 3));
  byId("revisit").addEventListener("click", () => restart(state.scenario || 0));
  byId("dialog-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });

  load();
  render();
  persist();
})();
