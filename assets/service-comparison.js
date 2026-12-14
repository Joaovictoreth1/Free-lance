import { services } from './quote-model.js';

export function setupServiceComparison(doc = document) {
  const form = doc.getElementById('service-comparison');
  if (!form) return;
  const choices = form.querySelector('.comparison-choices');
  const status = form.querySelector('[data-comparison-status]');
  const fields = Object.entries(services).map(([id, name]) => {
    const label = doc.createElement('label');
    const input = doc.createElement('input');
    input.type = 'checkbox';
    input.name = 'servico';
    input.value = id;
    label.append(input, doc.createTextNode(name));
    choices.append(label);
    return input;
  });

  function selection() {
    return fields.filter((field) => field.checked);
  }

  form.addEventListener('change', () => {
    const count = selection().length;
    status.textContent = count === 1 ? '1 serviço selecionado.' : `${count} serviços selecionados.`;
  });

  form.addEventListener('submit', (event) => {
    if (selection().length) return;
    event.preventDefault();
    status.textContent = 'Selecione pelo menos um serviço para continuar.';
    fields[0].focus();
  });
  form.hidden = false;
}
