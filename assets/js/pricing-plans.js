// Pricing page: choosing a plan highlights that plan's card and its column in
// the comparison table. A click anywhere on a plan card or a table column
// selects it; the plan-name buttons keep it reachable by keyboard and screen
// readers. Links inside the card (inquiry, pilot request) still do their own
// job — the click is never cancelled, it only also selects the plan.
// The page ships with Project selected, so it reads the same without JS.
(() => {
  const buttons = document.querySelectorAll('[data-plan-select]');
  if (!buttons.length) return;

  const select = (plan) => {
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.planSelect === plan)));
    document.querySelectorAll('[data-plan-card], [data-plan-col]').forEach((el) => {
      el.toggleAttribute('data-selected', (el.dataset.planCard || el.dataset.planCol) === plan);
    });
  };

  document.addEventListener('click', (e) => {
    const area = e.target.closest('[data-plan-card], [data-plan-col]');
    if (area) select(area.dataset.planCard || area.dataset.planCol);
  });
})();
