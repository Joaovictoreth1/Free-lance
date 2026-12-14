export function setupSummaryCopy(review, browser) {
  const text = review.querySelector('textarea');
  const status = review.querySelector('[data-plan-copy-status]');
  let revision = 0;

  function update(message) {
    if (text.value === message) return;
    revision++;
    text.value = message;
    status.textContent = '';
  }

  review.querySelector('[data-plan-copy]').addEventListener('click', async () => {
    const value = text.value;
    if (!value) return;
    const current = ++revision;
    try {
      await browser.navigator.clipboard.writeText(value);
      if (current === revision && review.open) status.textContent = 'Resumo copiado.';
    } catch {
      if (current !== revision || !review.open) return;
      text.focus();
      text.select();
      status.textContent = 'Não foi possível copiar automaticamente. O resumo ficou selecionado.';
    }
  });

  return { update };
}
