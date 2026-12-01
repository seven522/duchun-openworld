/* Section shortcuts live outside the rendered body, so feeding, buying and crafting
   can replace its contents without rebuilding the navigation or losing its focus. */
(() => {
  "use strict";

  const drawerPages = {
    beasts: [
      ["名册", ".beast-roster-list"], ["兽像", ".beast-hero"], ["投喂", /投喂/],
      ["阵法", /阵法/], ["进化", /进化坛/], ["灵饰与招式", /灵饰与招式/]
    ],
    sanctuary: [
      ["境界", ".panel-card"], ["孵卵", /孵卵/], ["灵田", /灵田/], ["驻守", /驻守/], ["难度存档", /道途难度/]
    ],
    alchemy: [["丹方", /炼丹制符/], ["行囊", /行囊/]],
    bounties: [
      ["悬赏", /悬赏榜/], ["异兽图鉴", /异兽图鉴/], ["传闻", /九州传闻/], ["行记", /行记/]
    ]
  };
  const townSections = [
    ["休整", ".panel-card"], ["集市", /集市/], ["灵饰铺", /灵饰铺/], ["秘籍书阁", /秘籍书阁/], ["本地悬赏", /本地悬赏/]
  ];

  function makeIndex(body, label) {
    const index = document.createElement("nav");
    index.className = "leaf-index";
    index.setAttribute("aria-label", label);
    index.hidden = true;
    body.before(index);
    let entries = [];

    function destination(marker) {
      if (typeof marker === "string") return body.querySelector(marker);
      const headings = body.querySelectorAll(".section-title");
      for (const heading of headings) {
        if (marker.test(heading.firstElementChild?.textContent || heading.textContent)) return heading;
      }
      return null;
    }

    index.addEventListener("click", event => {
      const button = event.target.closest("button[data-section]");
      if (!button) return;
      const entry = entries[Number(button.dataset.section)];
      const target = entry && destination(entry[1]);
      if (!target) return;
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: "start", inline: "nearest" });
    });

    return function update(sections) {
      entries = sections.filter(([, marker]) => destination(marker));
      const buttons = entries.map(([name], position) => {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = name;
        button.dataset.section = position;
        button.setAttribute("aria-controls", body.id);
        return button;
      });
      index.replaceChildren(...buttons);
      index.hidden = buttons.length < 2;
      body.scrollTop = 0;
    };
  }

  const drawer = document.getElementById("drawerModal");
  const town = document.getElementById("townModal");
  if (!drawer || !town) return;
  const tabs = [...drawer.querySelectorAll(".tab-btn[data-drawer]")];
  const updateDrawerIndex = makeIndex(document.getElementById("drawerBody"), "手册篇目");
  const updateTownIndex = makeIndex(document.getElementById("townBody"), "本地去处");
  let currentTab = "";

  function syncDrawer() {
    if (drawer.classList.contains("hidden")) {
      currentTab = "";
      return;
    }
    const selected = tabs.find(tab => tab.classList.contains("is-active"));
    const name = selected?.dataset.drawer;
    if (!name || currentTab === name) return;
    currentTab = name;
    for (const tab of tabs) {
      tab.setAttribute("aria-pressed", String(tab === selected));
      tab.setAttribute("aria-controls", "drawerBody");
    }
    updateDrawerIndex(drawerPages[name] || []);
  }

  function syncTown() {
    if (!town.classList.contains("hidden")) updateTownIndex(townSections);
  }

  // Observe only the fixed tab strip and the open/close flags. The game can
  // repaint quantities, experience and the battle canvas without touching these.
  const drawerObserver = new MutationObserver(syncDrawer);
  drawerObserver.observe(drawer, { attributes: true, attributeFilter: ["class"] });
  for (const tab of tabs) {
    drawerObserver.observe(tab, { attributes: true, attributeFilter: ["class"] });
  }
  new MutationObserver(syncTown).observe(town, { attributes: true, attributeFilter: ["class"] });
  syncDrawer();
  syncTown();
})();
