export const preferenceKey = 'tecsafe.leitura.v1';
const attributes = { contrast: 'high', text: 'large', motion: 'reduce' };

export function decodePreferences(raw) {
  let value;
  try { value = JSON.parse(raw); } catch { value = null; }
  return Object.fromEntries(Object.keys(attributes).map((key) => [key, value?.[key] === true]));
}

export function setupPreferences(doc = document, browser = window) {
  const panel = doc.querySelector('[data-preferences]');
  const fields = [...(panel?.querySelectorAll('input') ?? [])];
  const status = panel?.querySelector('[data-preference-status]');

  function apply(value) {
    for (const [key, attribute] of Object.entries(attributes)) {
      if (value[key]) doc.documentElement.dataset[key] = attribute;
      else delete doc.documentElement.dataset[key];
    }
    for (const field of fields) field.checked = value[field.name];
  }

  function restore() {
    let saved;
    try { saved = browser.localStorage.getItem(preferenceKey); } catch { saved = null; }
    apply(decodePreferences(saved));
  }

  function change(value) {
    apply(value);
    try {
      browser.localStorage.setItem(preferenceKey, JSON.stringify(value));
      status.textContent = 'Preferências salvas neste navegador.';
    } catch {
      status.textContent = 'Preferências aplicadas apenas nesta página.';
    }
  }

  restore();
  browser.addEventListener('storage', (event) => {
    if (event.key === preferenceKey || event.key === null) restore();
  });
  if (!panel) return;
  panel.hidden = false;
  panel.addEventListener('change', () => change(Object.fromEntries(fields.map(({ name, checked }) => [name, checked]))));
  panel.querySelector('[data-reset-preferences]').addEventListener('click', () => change(decodePreferences(null)));
}
