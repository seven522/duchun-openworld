(() => {
  "use strict";

  const shell = document.querySelector(".atlas-shell");
  if (!shell) return;
  const toggle = shell.querySelector("#atlasTravelToggle");
  const panel = shell.querySelector("#atlasTravel");
  const scrim = shell.querySelector("#atlasScrim");
  const compact = window.matchMedia("(max-width: 860px)");
  panel.tabIndex = -1;

  function setOpen(open, restoreFocus = false) {
    shell.classList.toggle("atlas-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.textContent = open ? "收起" : "行旅";
    if (open) panel.focus({ preventScroll: true });
    else if (restoreFocus && compact.matches) toggle.focus({ preventScroll: true });
  }

  toggle.addEventListener("click", () => setOpen(!shell.classList.contains("atlas-open"), true));
  toggle.addEventListener("keydown", event => {
    if (event.code === "Space") event.stopPropagation();
  });
  scrim.addEventListener("click", () => setOpen(false, true));
  compact.addEventListener("change", () => setOpen(false));

  // Navigation and drawer buttons run their original handlers before bubbling here.
  shell.addEventListener("click", event => {
    if (!shell.classList.contains("atlas-open")) return;
    const action = event.target.closest(".atlas-dock button, .atlas-place-actions button, #btnMilestone, #btnOnboardGo, #btnStoryQuest, .atlas-shortcuts button, #hudRealmBtn, #btnOrigin, .squad-card, #minimapCanvas");
    if (action) setOpen(false);
  });
  panel.addEventListener("change", event => {
    if (event.target.id === "selQuickNav" && compact.matches) setOpen(false, true);
  });
  shell.addEventListener("keydown", event => {
    if (event.key !== "Escape" || !shell.classList.contains("atlas-open") || event.target.tagName === "SELECT") return;
    event.preventDefault();
    event.stopPropagation();
    setOpen(false, true);
  });
})();
