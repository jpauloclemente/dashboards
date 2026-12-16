// A ESCALA DA SEMANA. Para a próxima semana, mude só este arquivo: a página (index.html) e o painel do sistema
// (node enviar-ao-sistema.js) leem daqui. Valores decididos por JP em 16/12/2026.
const SEMANA = {
  titulo: '16 a 21 de dezembro', atualizado: '16/12/2026', inicio: '2026-12-16', fim: '2026-12-21',
  valores: { ida: 6.5, treino: 10 },
  pessoas: {
    yuri:   { nome: 'Yuri', cor: '#7B1FA2', socio: true },
    jp:     { nome: 'JP', cor: '#5F6368', socio: true },
    lele:   { nome: 'Lele', cor: '#D9630A' },
    alexia: { nome: 'Alexia', cor: '#B06000' },
    mila:   { nome: 'Mila', cor: '#C2185B' },
    sol:    { nome: 'Sol', cor: '#1E8E3E' },
    noite:  { nome: 'Noite', cor: '#00796B' },
    victor: { nome: 'Victor', cor: '#1A73E8', hora: 20, semDesl: true }
  },
  funcoes: {
    chapa:      { n: 'Chapa', hora: 20, ic: 'outdoor_grill', sis: 'chapa', faz: ['Fazer os hambúrgueres em levas de 5 a 10', 'Preparar as massas de quesadilla e os cogumelos', 'Puxar o ritmo da cozinha e tocar o sino quando o prato sair'], mat: ['l-chapa1', 'l-chapa2', 'r-chapa'] },
    fritadeira: { n: 'Fritadeira', hora: 16, ic: 'lunch_dining', sis: 'fritadeira', faz: ['Fritar na ordem dos pedidos', 'Montar as porções e avisar o que está pronto', 'Abastecer a chapa e manter a cozinha limpa'], mat: ['l-frit', 'r-frit', 'm-frit'] },
    mesas:      { n: 'Mesas', hora: 15, ic: 'table_restaurant', sis: 'gmesas', faz: ['Receber, pedir, servir, recolher e fechar a conta', 'Cuidar do gelo e dos molhos sem a mesa pedir', 'Lançar os pedidos no sistema'], mat: ['l-mesas', 'r-mesas', 'g-garcom'] },
    ggeral:     { n: 'Gerente geral', hora: 20, ic: 'supervisor_account', sis: 'ggeral', faz: ['Cuidar do WhatsApp, do iFood e da comunicação digital', 'Fazer a ronda da casa', 'Cobrir a função que estiver sobrecarregada'], mat: ['l-geral', 'r-geral'] },
    cozinha:    { n: 'Cozinha geral', ic: 'skillet', sis: 'chapa', faz: ['Cuidar da chapa e da fritadeira na noite'], mat: ['l-chapa1', 'l-chapa2', 'l-frit', 'r-chapa', 'r-frit'] },
    faxina:     { n: 'Faxina', fixo: 80, ic: 'cleaning_services', sis: 'outro', faz: ['Faxina da casa durante o dia', 'Combinar o horário com o Yuri'], mat: [] },
    blends:     { n: 'Produção de blends', un: 0.75, ic: 'blender', sis: 'outro', faz: ['Produzir 200 blends com a dupla, durante a tarde', 'Combinar o horário com o Yuri'], mat: [] }
  },
  dias: [
    { d: '2026-12-16', tema: 'Faxina', ic: 'cleaning_services', turnos: [
      { p: 'sol', f: 'faxina', quando: 'Horário a combinar com o Yuri' }, { p: 'noite', f: 'faxina', quando: 'Horário a combinar com o Yuri' },
      { p: 'yuri', f: 'ggeral', det: 'com o JP', ag: '18:00', extra: 'Combinar com a Sol e a Noite o horário da faxina. A Noite avisou: "consigo ir até as 17h". À noite, só você e o JP.' }, { p: 'jp', f: 'ggeral', det: 'com o Yuri' }] },
    { d: '2026-12-17', tema: 'Blends', ic: 'blender', turnos: [
      { p: 'sol', f: 'blends', qtd: 100, quando: 'À tarde, horário a combinar com o Yuri' }, { p: 'noite', f: 'blends', qtd: 100, quando: 'À tarde, horário a combinar com o Yuri' },
      { p: 'yuri', f: 'ggeral', det: 'com o JP', ag: '18:00', extra: 'Combinar com a Sol e a Noite o horário da produção: 200 blends durante a tarde. À noite, só você e o JP.' }, { p: 'jp', f: 'ggeral', det: 'com o Yuri' }] },
    { d: '2026-12-18', tema: 'Casa cheia', ic: 'local_fire_department', turnos: [
      { p: 'lele', f: 'chapa', ini: '17:00', fim: '00:00', fech: true }, { p: 'alexia', f: 'fritadeira', ini: '17:00', fim: '00:00', fech: true },
      { p: 'victor', f: 'mesas', ini: '17:00', fim: '00:00', fech: true }, { p: 'yuri', f: 'ggeral' }] },
    { d: '2026-12-19', tema: 'Casa cheia e treino', ic: 'school', turnos: [
      { p: 'lele', f: 'chapa', ini: '17:00', fim: '00:00', fech: true }, { p: 'mila', f: 'fritadeira', ini: '17:00', fim: '00:00', fech: true },
      { p: 'sol', f: 'mesas', det: 'mesas de dentro', ini: '17:00', fim: '00:00', fech: true, treino: true },
      { p: 'noite', f: 'mesas', det: 'mesas de fora', ini: '17:00', fim: '00:00', fech: true, treino: true, conf: 'Presença a confirmar com a Noite.' }, { p: 'yuri', f: 'ggeral' }] },
    { d: '2026-12-20', tema: 'Casa cheia', ic: 'local_fire_department', turnos: [
      { p: 'lele', f: 'chapa', ini: '17:00', fim: '23:00', fech: true }, { p: 'sol', f: 'fritadeira', ini: '17:00', fim: '23:00', fech: true },
      { p: 'noite', f: 'mesas', ini: '17:00', fim: '23:00', fech: true }, { p: 'yuri', f: 'ggeral' }] },
    { d: '2026-12-21', tema: 'Noite leve', ic: 'nights_stay', turnos: [
      { p: 'victor', f: 'ggeral', ini: '17:00', fim: '23:00', fech: true }, { p: 'yuri', f: 'cozinha' }] }
  ],
  materiais: {
    'l-geral':  { t: 'Gerente geral', tipo: 'Lâmina A3', g: 'Gerente geral', a: 'lamina-gerente-geral.pdf' },
    'r-geral':  { t: 'Gerente geral', tipo: 'Leitura', g: 'Gerente geral', a: 'leitura-gerente-geral.pdf' },
    'l-mesas':  { t: 'Gerente de mesas', tipo: 'Lâmina A3', g: 'Mesas', a: 'lamina-gerente-de-mesas.pdf' },
    'r-mesas':  { t: 'Gerente de mesas', tipo: 'Leitura', g: 'Mesas', a: 'leitura-gerente-de-mesas.pdf' },
    'g-garcom': { t: 'Guia do garçom: o sistema', tipo: 'Leitura', g: 'Mesas', a: 'guia-do-garcom.pdf' },
    'l-chapa1': { t: 'Ciclo da chapa (folha 1)', tipo: 'Lâmina A3', g: 'Chapa', a: 'lamina-chapa-1-ciclo-da-chapa.pdf' },
    'l-chapa2': { t: 'Ciclo da leva (folha 2)', tipo: 'Lâmina A3', g: 'Chapa', a: 'lamina-chapa-2-ciclo-da-leva.pdf' },
    'r-chapa':  { t: 'Chefe de chapa', tipo: 'Leitura', g: 'Chapa', a: 'leitura-chapa.pdf' },
    'l-frit':   { t: 'Chefe de fritura', tipo: 'Lâmina A3', g: 'Fritadeira', a: 'lamina-fritadeira.pdf' },
    'r-frit':   { t: 'Chefe de fritura', tipo: 'Leitura', g: 'Fritadeira', a: 'leitura-fritadeira.pdf' },
    'm-frit':   { t: 'Manual da fritadeira', tipo: 'Leitura', g: 'Fritadeira', a: 'manual-da-fritadeira.pdf' }
  }
};
// a conta de um turno: base (horas, valor fixo ou unidades), hora do fechamento à parte e a ida
function contaTurno(t) {
  const p = SEMANA.pessoas[t.p], f = SEMANA.funcoes[t.f]; if (p.socio) return null;
  const r = { ida: p.semDesl ? 0 : SEMANA.valores.ida, hora: 0, horas: 0, base: 0 };
  if (f.fixo) { r.base = f.fixo; r.tipo = 'fixo'; } else if (f.un) { r.base = t.qtd * f.un; r.tipo = 'un'; }
  else { r.tipo = 'hora'; r.hora = t.treino ? SEMANA.valores.treino : (p.hora || f.hora); const m = h => { const [a, b] = h.split(':').map(Number); return (a < 8 ? a + 24 : a) * 60 + b; }; r.horas = (m(t.fim) - m(t.ini)) / 60; r.base = r.horas * r.hora; }
  r.fech = t.fech ? r.hora : 0; return r;
}
if (typeof module !== 'undefined') module.exports = { SEMANA, contaTurno };
