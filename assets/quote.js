import { prefill, quoteLink, quoteMessage, whatsapp } from './quote-model.js';

export function setupQuote(root = document.querySelector('[data-quote]'), browser = window) {
  if (!root) return;
  const form = root.querySelector('form');
  const preview = root.querySelector('[data-quote-preview]');
  const error = root.querySelector('#quote-error');
  const status = root.querySelector('[data-quote-status]');
  const message = root.querySelector('#quote-message');
  const link = root.querySelector('[data-whatsapp]');
  const printSummary = root.parentElement.querySelector('[data-print-summary]');
  const printMessage = printSummary.querySelector('[data-print-message]');
  const choices = [...form.querySelectorAll('[name="service"]')];
  const requested = prefill(browser.location.search);

  for (const choice of choices) choice.checked = requested.includes(choice.value);

  function invalidate() {
    if (!preview.hidden) status.textContent = 'Os campos mudaram. Prepare a mensagem novamente.';
    preview.hidden = true;
    error.textContent = '';
    message.value = '';
    link.href = whatsapp;
    printSummary.hidden = true;
    printMessage.textContent = '';
  }

  form.addEventListener('input', invalidate);
  form.addEventListener('reset', () => {
    invalidate();
    status.textContent = 'A mensagem aparece aqui depois de preparar o pedido.';
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const fields = new browser.FormData(form);
    const value = quoteMessage({
      services: fields.getAll('service'),
      property: fields.get('property'),
      stage: fields.get('stage'),
      note: fields.get('note'),
    });
    if (!value) {
      invalidate();
      error.textContent = 'Selecione pelo menos um serviço.';
      choices[0].focus();
      return;
    }
    error.textContent = '';
    message.value = value;
    printMessage.textContent = value;
    printSummary.hidden = false;
    link.href = quoteLink(value);
    preview.hidden = false;
    status.textContent = link.href === whatsapp
      ? 'A mensagem é longa. Copie o texto completo e cole no WhatsApp.'
      : 'Mensagem pronta. Revise o texto antes de abrir o WhatsApp.';
    message.focus();
  });

  root.querySelector('[data-copy-quote]').addEventListener('click', async () => {
    const value = message.value;
    try {
      await browser.navigator.clipboard.writeText(value);
      if (!preview.hidden && message.value === value) status.textContent = 'Mensagem copiada.';
    } catch {
      if (preview.hidden || message.value !== value) return;
      message.focus();
      message.select();
      status.textContent = 'Não foi possível copiar automaticamente. Selecione e copie o texto.';
    }
  });

  root.querySelector('[data-print-quote]').addEventListener('click', () => {
    if (!printSummary.hidden) browser.print();
  });

  root.hidden = false;
}

if (typeof document !== 'undefined') setupQuote();
