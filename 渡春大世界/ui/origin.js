(() => {
  const scenes = {
    dockhand: { art: "xi-shop.webp", caption: "白榆渡 · 灵兽坊", line: "最后一筐鱼搬完，缺耳的汐纹狸还蹲在秤盘上。你往哪儿走，它便往哪儿看。" },
    clan: { art: "rock-turtle.jpg", caption: "白榆渡 · 山径", line: "怀里的兽卵又响了一下。老龟停下脚步，把最软的颈窝凑到那道裂纹旁。" },
    hunter: { art: "thunder-deer.jpg", caption: "栖雷 · 旧山道", line: "江南第一声春雷落下，断角的鹿回过头去。它还记得来时的山路。" },
    merchant: { art: "dock-scene.webp", caption: "白榆渡 · 早市", line: "船还没靠岸，袖里的小金蛇先醒了。它探头嗅了嗅，尾尖仍紧紧勾着你的钱串。" }
  };
  const byId = id => document.getElementById(id);
  function render(data, returning, currentId) {
    const grid = byId("originGrid");
    const choices = data.ORIGINS;
    const list = document.createElement("div");
    list.className = "origin-options";
    list.setAttribute("role", "group");
    list.setAttribute("aria-label", "出身与同行灵兽");
    const preview = document.createElement("div");
    preview.className = "origin-detail";
    preview.setAttribute("aria-live", "polite");
    const line = document.createElement("p");
    const gear = document.createElement("small");
    preview.append(line, gear);
    const confirm = document.createElement("button");
    confirm.type = "button";
    confirm.className = "origin-confirm";
    confirm.textContent = returning ? "以此身重新启程" : "以此身入世";
    const buttons = [];
    function select(choice) {
      const scene = scenes[choice.id];
      for (const row of buttons) row.setAttribute("aria-pressed", String(row.dataset.originPreview === choice.id));
      byId("originArt").src = window.AtlasAssets["assets/" + scene.art];
      byId("originCaption").textContent = scene.caption;
      line.textContent = scene.line;
      const items = Object.entries(choice.items).slice(0, 2).map(([id, count]) => data.ITEMS[id].name + " ×" + count);
      gear.textContent = "随身　" + [choice.stones + " 灵石", ...items].join("　·　");
      confirm.dataset.pickOrigin = choice.id;
    }
    for (const choice of choices) {
      const row = document.createElement("button");
      row.type = "button";
      row.dataset.originPreview = choice.id;
      const name = document.createElement("strong");
      const beast = document.createElement("small");
      name.textContent = choice.name;
      beast.textContent = data.SPECIES[choice.beast].name;
      row.append(name, beast);
      row.addEventListener("click", () => select(choice));
      buttons.push(row);
      list.append(row);
    }
    grid.replaceChildren(list, preview, confirm);
    if (returning) {
      const warning = document.createElement("small");
      warning.className = "origin-warning";
      warning.textContent = "重新启程会替换山河版的当前进度。";
      grid.append(warning);
    }
    byId("btnCancelOrigin").hidden = !returning;
    select(choices.find(o => o.id === currentId) || choices[0]);
  }
  window.AtlasOrigin = { render };
})();
