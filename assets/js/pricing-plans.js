// Pricing page: choosing a plan by its name (card title or table header)
// highlights that plan's card and its column in the comparison table.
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

  buttons.forEach((b) => b.addEventListener('click', () => select(b.dataset.planSelect)));
})();
