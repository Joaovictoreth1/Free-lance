export const services = {
  cftv: 'CFTV',
  alarmes: 'Alarmes',
  acesso: 'Controle de acesso',
  interfonia: 'Interfonia e portões',
  manutencao: 'Instalação e manutenção',
};

export const properties = {
  condominio: 'Condomínio',
  empresa: 'Empresa',
  casa: 'Casa',
  comercio: 'Comércio',
};

export const stages = {
  instalacao: 'Nova instalação',
  modernizacao: 'Modernização',
  manutencao: 'Manutenção',
};

export const whatsapp = 'https://wa.me/5511981846322';
export const maxNote = 360;
export const maxShareLength = 2000;

const shareable = new URL(whatsapp);

export function selectedServices(values) {
  const selected = new Set(values);
  return Object.keys(services).filter((key) => selected.has(key));
}

export function prefill(search) {
  const requested = new URLSearchParams(search).getAll('servico');
  return selectedServices(requested);
}

export function quoteMessage(value) {
  const selected = selectedServices(value.services);
  if (!selected.length) return '';
  const lines = ['Olá, Tecsafe! Gostaria de conversar sobre um orçamento.', '', 'Serviços de interesse:'];
  for (const key of selected) lines.push(`- ${services[key]}`);
  if (Object.hasOwn(properties, value.property)) lines.push(`Tipo de imóvel: ${properties[value.property]}`);
  if (Object.hasOwn(stages, value.stage)) lines.push(`Etapa: ${stages[value.stage]}`);
  const note = (value.note ?? '').slice(0, maxNote).trim();
  if (note) lines.push('', `Contexto: ${note}`);
  return lines.join('\n');
}

export function quoteLink(message) {
  const url = new URL(shareable);
  url.searchParams.set('text', message);
  return url.href.length <= maxShareLength ? url.href : whatsapp;
}
