(() => {
  const modals = Array.from(document.querySelectorAll(".overlay-backdrop[role=dialog]"));
  const open = modal => !modal.classList.contains("hidden");
  const targets = 'button:not(:disabled), select:not(:disabled), input:not(:disabled), summary, [tabindex="0"]';
  let current = null;
  const initiators = new WeakMap();
  function visibleActions(modal) {
    return Array.from(modal.querySelectorAll(targets)).filter(node => node.getClientRects().length && getComputedStyle(node).visibility !== "hidden");
  }
  function sync() {
    const next = modals.filter(open).sort((a,b) => (parseInt(getComputedStyle(a).zIndex) || 0) - (parseInt(getComputedStyle(b).zIndex) || 0)).pop() || null;
    if (next === current) return;
    const previous = current;
    const active = document.activeElement;
    current = next;
    if (next) {
      if (next.contains(active)) return;
      const invoker = previous && previous.contains(active) ? initiators.get(previous) : active;
      initiators.set(next, invoker);
      const focus = next.querySelector("h2, [id=battleTitle]") || next;
      focus.tabIndex = -1;
      focus.focus({preventScroll:true});
    } else {
      const invoker = previous && initiators.get(previous);
      const fallback = document.querySelector("#btnPrimaryContext");
      (invoker && invoker !== document.body && invoker.getClientRects().length ? invoker : fallback)?.focus({preventScroll:true});
    }
  }
  const observer = new MutationObserver(sync);
  modals.forEach(m => observer.observe(m,{attributes:true,attributeFilter:["class"]}));
  document.addEventListener("keydown", e => {
    if (!current || e.key !== "Tab") return;
    const actions = visibleActions(current);
    const active = document.activeElement;
    if (!actions.length) { e.preventDefault(); return; }
    if (e.shiftKey && (!actions.includes(active) || active === actions[0])) {
      e.preventDefault(); actions.at(-1).focus();
    } else if (!e.shiftKey && (!current.contains(active) || active === actions.at(-1))) {
      e.preventDefault(); actions[0].focus();
    }
  }, true);
  sync();
})();
