import { progressLabel, readSteps, storageKey, toggleStep } from './preparacao-model.js';

export function setupPreparation(doc = document, browser = window) {
  const list = doc.querySelector('[data-prep-list]');
  if (!list) return;
  const controls = doc.querySelector('[data-prep-controls]');
  const status = controls.querySelector('[data-prep-status]');
  const storageWarning = controls.querySelector('[data-prep-storage]');
  const reset = controls.querySelector('[data-prep-reset]');
  const fields = new Map();

  for (const item of list.querySelectorAll('[data-step]')) {
    const key = item.dataset.step;
    const heading = item.querySelector('h3');
    const label = doc.createElement('label');
    const checkbox = doc.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.setAttribute('aria-describedby', item.querySelector('p').id);
    label.append(checkbox, ...heading.childNodes);
    heading.append(label);
    fields.set(key, checkbox);
  }
  const allowed = [...fields.keys()];
  let selected = [];
  let storage;

  function render() {
    for (const [key, field] of fields) field.checked = selected.includes(key);
    status.textContent = progressLabel(selected.length, allowed.length);
  }

  try {
    storage = browser.localStorage;
    selected = readSteps(storage.getItem(storageKey), allowed);
  } catch {
    storageWarning.hidden = false;
  }

  function save() {
    try {
      storage.setItem(storageKey, JSON.stringify(selected));
      storageWarning.hidden = true;
    } catch {
      storageWarning.hidden = false;
    }
    render();
  }

  for (const [key, field] of fields) {
    field.addEventListener('change', () => {
      selected = toggleStep(selected, key, field.checked, allowed);
      save();
    });
  }

  reset.addEventListener('click', () => {
    selected = [];
    save();
    const disclosure = reset.closest('details');
    disclosure.open = false;
    disclosure.querySelector('summary').focus();
  });

  browser.addEventListener('storage', (event) => {
    if (!storage || event.storageArea !== storage) return;
    if (event.key !== storageKey && event.key !== null) return;
    selected = readSteps(event.newValue, allowed);
    render();
  });

  render();
  controls.hidden = false;
}

if (typeof document !== 'undefined') setupPreparation();
