/* Seu Trem 100% Vegano · Sistema de atendimento
   Telas: ?v=base (computador) · ?v=garcom&t=TOKEN (celular do garçom) · ?v=cozinha (TV)
          ?v=mesa&m=3&k=... (cliente na mesa) · ?v=pedido (delivery pelo WhatsApp) · ?v=pago (volta da InfinitePay)
          ?v=lista&d=DIA&k=CHAVE (lista de compras e tarefas, gerada na aba Noite)
          ?v=escala&k=CHAVE (a escala de uma pessoa ou da equipe, enviada pelo calendário de Equipe e loja)
   Dados: Firebase Firestore (nuvem) ou modo local (ensaio num navegador só).
   ARQUIVO GERADO (29/11/2026): não edite o app.js. Edite as partes em ..\app-partes e rode montar.ps1;
   o MAPA-DO-CODIGO.md de lá diz o que mora em cada parte. */
(function () {
'use strict';

// ================= utilidades =================
const LOJA = (new URLSearchParams(location.search).get('loja') || window.LOJA_ID || 'st1').replace(/[^\w-]/g, '');
const NOME_CURTO = 'Seu Trem 100% Vegano';
const FRASE = 'Quando der pague via pix para que nenhum centavo do seu momento pare no bolso do Trump.';
const AVISO_10 = '10% é opcional, nos ajuda a pagar a mão de obra do pessoal.';
const LGPD = 'Autorizo o Seu Trem a guardar meu nome e WhatsApp para o atendimento e para avisos da casa. Posso pedir para sair quando quiser.';
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const R = v => 'R$ ' + (Math.round((+v || 0) * 100) / 100).toFixed(2).replace('.', ',');
const r2 = v => Math.round((+v || 0) * 100) / 100;
// Preço curto, sempre com R$ (JP, 24/11/2026: "tudo que representar preço não pode ser somente 8"): R$ 8 · R$ 49,90
const Rc = v => { v = r2(v); return 'R$ ' + (Number.isInteger(v) ? String(v) : v.toFixed(2).replace('.', ',')); };
const agora = () => Date.now();
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-5);
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const minDesde = ts => Math.max(0, Math.floor((agora() - ts) / 60000));
const hora = ts => new Date(ts).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const dataBR = ts => new Date(ts).toLocaleDateString('pt-BR');
// Data curta do relógio da TV (Prompt 3B, item 1.1): "qua 03/12"
const diaTV = ts => { const d = new Date(ts); return ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'][d.getDay()] + ' ' + d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }); };
const soDig = s => String(s || '').replace(/\D/g, '');
const telWa = t => { let d = soDig(t); if (d.length === 10 || d.length === 11) d = '55' + d; return d; };
const clone = o => o == null ? o : JSON.parse(JSON.stringify(o));
// Ícones desenhados aqui, que a fonte Material Symbols não tem (Prompt 3B, item 1.2 · JP 30/11/2026: as iscas são de
// cogumelo shimeji, não de peixe). Herdam a cor e o tamanho do .ms, como os glifos da fonte.
const IC_SVG = {
  shimeji: '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M11 21.5C10.6 17.2 9 13.8 6.6 11.3"/><path d="M12 21.5V9.1"/><path d="M13 21.5c.5-4 2.2-7.2 4.7-9.6"/><path d="M9.2 21.6h5.6"/></g><g fill="currentColor"><path d="M2.8 11.4a3.8 3.1 0 0 1 7.6 0z"/><path d="M8.1 9.2a3.9 3.3 0 0 1 7.8 0z"/><path d="M14.2 12a3.6 3 0 0 1 7.2 0z"/></g></svg>'
};
const ic = n => IC_SVG[n] ? `<span class="ms ms-svg">${IC_SVG[n]}</span>` : `<span class="ms">${n}</span>`;
const PARAMS = new URLSearchParams(location.search);
const VIEW = PARAMS.get('v') || 'inicio';
// Celular: tela estreita com toque. Na base, o celular entra só com código de sócio (JP, 23/11/2026).
const CELULAR = (() => { try { return matchMedia('(max-width: 820px)').matches && !(Math.min(screen.width, screen.height) >= 600) /* tablet de 10 pol. em pé não é celular */ && (matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window); } catch (e) { return false; } })();
const BASE_URL = location.origin + location.pathname;
// Links que o sistema gera carregam a loja quando não é a padrão (ex.: ?loja=ensaio para treinar a equipe)
const BQ = BASE_URL + '?' + (PARAMS.get('loja') ? 'loja=' + encodeURIComponent(LOJA) + '&' : '');
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} }
};
const wa = (tel, txt) => `https://wa.me/${telWa(tel)}?text=${encodeURIComponent(txt)}`;
// WhatsApp Business da casa (JP, 26/11/2026): a conta sai sempre do número da loja, 31 99309-6150, nunca do WhatsApp
// pessoal de quem usa a plataforma. No Android o link força o app WhatsApp Business (com.whatsapp.w4b); no computador
// abre o WhatsApp Web (onde a casa fica conectada); no iPhone, o WhatsApp que estiver instalado.
const WA_CASA = '31993096150';
const ANDROID = /Android/i.test(navigator.userAgent || '');
const TOQUE = (() => { try { return matchMedia('(pointer: coarse)').matches; } catch (e) { return false; } })();
function modoWaPC() { try { return localStorage.getItem('st-wa-pc') === 'app' ? 'app' : 'web'; } catch (e) { return 'web'; } }
function abrirWaCasa(tel, txt) {
  const n = telWa(tel);
  if (ANDROID) { location.href = `intent://send/?phone=${n}&text=${encodeURIComponent(txt)}#Intent;scheme=whatsapp;package=com.whatsapp.w4b;S.browser_fallback_url=${encodeURIComponent(wa(tel, txt))};end`; return; }
  // v21: no computador, o WhatsApp Web (aba "st-whatsapp", reaproveitada) ou o app do WhatsApp instalado (abre direto na conversa)
  if (!TOQUE && modoWaPC() === 'app') { location.href = `whatsapp://send?phone=${n}&text=${encodeURIComponent(txt)}`; return; }
  if (!TOQUE) { const w = window.open(`https://web.whatsapp.com/send?phone=${n}&text=${encodeURIComponent(txt)}`, 'st-whatsapp'); if (w) return; }
  abrir(wa(tel, txt));
}
function abrir(url) {
  const w = window.open(url, '_blank');
  if (w) return;
  if (VIEW === 'base' || VIEW === 'garcom') abrirModal({ render: () => `<h2>Abrir o WhatsApp</h2><p class="sub">O navegador segurou a janela. Toque abaixo.</p><a class="bt verde grande bloco" href="${esc(url)}" target="_blank" data-a="fecharModal">${ic('chat')} Abrir o WhatsApp</a>` });
  else location.href = url;
}
function ordinal(n) { return n + 'º'; }

function toast(msg, desfazer) {
  const t = document.createElement('div'); t.className = 't';
  t.innerHTML = `<span>${esc(msg)}</span>` + (desfazer ? '<button>Desfazer</button>' : '');
  if (desfazer) t.querySelector('button').onclick = () => { desfazer(); t.remove(); };
  $('#toast').appendChild(t); setTimeout(() => t.remove(), desfazer ? 8000 : 3500);
}
// Mensagem de erro em português claro (antes saía o texto técnico do Firebase)
function msgErro(e) {
  const t = String((e && e.code) || '') + ' ' + String((e && e.message) || e || '');
  if (/unavailable|offline|deadline|network|failed to fetch|aborted|failed-precondition/i.test(t)) return 'Sem conexão com a nuvem: não gravou. Confira o Wi-Fi e toque de novo.';
  if (/permission/i.test(t)) return 'A nuvem recusou a gravação. Recarregue a página e tente de novo.';
  return 'Não deu certo: ' + (String((e && e.message) || e || '').slice(0, 140) || 'erro desconhecido');
}
// Erros que o navegador dispara sem efeito na tela (não assustam a equipe)
const ERRO_BOBO = /ResizeObserver|Script error|Load failed|NetworkError when attempting|cancelad|AbortError/i;
window.addEventListener('error', e => { try { const m = String(e.message || e); if (!ERRO_BOBO.test(m)) toast('Erro: ' + m); } catch (x) {} });
window.addEventListener('unhandledrejection', e => { try { const m = String((e.reason && e.reason.message) || e.reason || ''); if (!ERRO_BOBO.test(m)) toast(msgErro(e.reason)); } catch (x) {} });

// ================= cardápio e preços =================
const C = window.CARDAPIO;
const P = {};
let BURGUERS = [], ADICIONAIS = [];
// Bebidas e sobremesas: lista editável na base (config.extras); enquanto ninguém editar, vale a lista inicial do menu.js.
let EXTRAS_CFG = null;
function extrasAtuais() { return Array.isArray(EXTRAS_CFG) ? EXTRAS_CFG : C.EXTRAS; }
// Ajustes do menu.js (EXTRAS_AJUSTES) sobre a lista que a base já gravou: valem na leitura até a próxima edição na base,
// que grava a lista ajustada e marca os ajustes como feitos (config.ajustesExtras). Assim o item novo do cardápio
// impresso chega ao garçom e à página de pedido mesmo quando a base já tem a própria lista (R50).
function aplicarAjustesExtras(lista, feitos) {
  const out = clone(lista); const ja = feitos || [];
  (C.EXTRAS_AJUSTES || []).forEach(a => {
    if (ja.includes(a.id)) return;
    Object.keys(a.set || {}).forEach(cod => {
      const it = out.find(x => x.cod === +cod); const ref = C.EXTRAS.find(x => x.cod === +cod);
      if (it && ref) a.set[cod].forEach(k => { it[k] = clone(ref[k]); });
    });
    (a.novo || []).forEach(cod => { const ref = C.EXTRAS.find(x => x.cod === cod); if (ref && !out.some(x => x.cod === cod)) out.push(clone(ref)); });
  });
  return out;
}
const idsAjustesExtras = () => (C.EXTRAS_AJUSTES || []).map(a => a.id);
// Cardápio fixo também se edita na base (v11, R50: tudo o que se vende tem uma fonte só, a base). O menu.js é o
// ponto de partida; a base grava por cima, em config.fixosCfg: { edit: { código: campos mudados }, novos: [itens novos] }.
// A estrutura dos combos (o que vem em cada um) e as regras de preço seguem no menu.js; nome, preço, descrição,
// abreviação, glúten, selo e ligar/desligar mudam na base.
let FIXOS_CFG = null;
C.FIXOS_BASE = C.fixos.slice();
function montarCardapio() {
  Object.keys(P).forEach(k => { delete P[k]; });
  const ed = (FIXOS_CFG && FIXOS_CFG.edit) || {}; const novos = (FIXOS_CFG && Array.isArray(FIXOS_CFG.novos)) ? FIXOS_CFG.novos : [];
  C.fixos = C.FIXOS_BASE.map(i => ed[i.cod] ? Object.assign({}, i, ed[i.cod], { editado: true }) : Object.assign({}, i))
    .concat(novos.filter(n => !C.FIXOS_BASE.some(b => b.cod === n.cod)).map(n => Object.assign({}, n, { novo: true })));
  C.fixos.forEach(i => { P[i.cod] = i; });
  const ex = extrasAtuais().map(i => Object.assign({ setor: 'bar', tipo: 'bebida' }, i, { desc: i.ingredientes || i.desc || '', extra: true }));
  ex.forEach(i => { if (!P[i.cod]) P[i.cod] = i; });
  // Foto do produto (v10): arquivo fotos/<código>.jpg registrado em FOTOS no menu.js
  C.fixos.concat(ex).forEach(i => { const f = (C.FOTOS || {})[i.cod]; if (f && !i.foto) i.foto = f; });
  C.itens = C.fixos.filter(i => i.ativo !== false).concat(ex.filter(i => i.ativo !== false && P[i.cod] === i));
  // O burguer do Lado B (loja do iFood) não entra na escolha dos combos da casa
  // O Desafio (só no iFood) também fica de fora (v26)
  BURGUERS = C.itens.filter(i => i.tipo === 'burguer' && i.marca !== 'ladob' && !i.soIfood);
  ADICIONAIS = C.itens.filter(i => i.tipo === 'adicional');
}
montarCardapio();
const ativo = p => p && p.ativo !== false;
// Bebida do combo do burguer vem da lista de bebidas da base (R50, JP 24/11/2026): cada bebida diz em que combo entra
// (sucoRefri, soda, cerveja, drink ou nenhum). Sem marcação na base, vale o padrão do menu.js (COMBO_BEBIDA).
function comboDe(x) { return x && x.combo != null ? x.combo : ((C.COMBO_BEBIDA || {})[x && x.cod] || ''); }
function bebidasDoCombo(tipo) { return C.itens.filter(p => p.extra && ativo(p) && comboDe(p) === tipo); }
const ROT_COMBO = { sucoRefri: 'Suco ou refri', soda: 'Soda italiana', cerveja: 'Cerveja', drink: 'Drink da casa' };
// Perguntas das escolhas (JP: em vez de "Sabor", "Qual o sabor da soda?")
const COMUNS = ['soda', 'suco', 'cerveja', 'caipirinha', 'caipi', 'dose', 'água', 'refrigerante', 'drink'];
function daBebida(p) { const w = String(p.nome || '').split(' ')[0]; const lw = w.toLowerCase(); const n = COMUNS.includes(lw) ? lw : w; return (/a$/i.test(w) ? 'da ' : 'do ') + n; }
function pergunta(p, g) {
  const t = String(g.t || '').trim();
  if (/\?$/.test(t)) return t;
  if (/sabor/i.test(t)) return 'Qual o sabor ' + daBebida(p) + '?';
  if (/destilado/i.test(t)) return 'Com qual destilado?';
  if (/tamanho/i.test(t)) return 'Qual o tamanho?';
  if (/^qual$/i.test(t)) return 'Qual ' + String(p.nome || '').split(' ')[0].toLowerCase() + '?';
  return t + '?';
}
const ehMix = o => o && /^mix$/i.test(o.n);
// Bebida com uma escolha além do tamanho (sabor, destilado, qual): "3x" escolhe cada uma (etapa 4.2, JP 29/11/2026)
const bebidaPorUnidade = p => !!p && p.tipo === 'bebida' && (p.grupos || []).some(g => !/tamanho/i.test(g.t) && (g.ops || []).length > 1);
// Na tela, o Mix aparece como "2 sabores (mix)": o cliente e o garçom entendem que pode ter dois sabores
const rotOp = o => ehMix(o) ? '2 sabores (mix)' : o.n;
// Nome, abreviação e acréscimo de uma bebida com as escolhas feitas (Mix: os sabores escolhidos por toque)
function descBebida(p, opsSel, mix) {
  const ops = (p.grupos || []).map((g, i) => g.ops[opsSel[i]]).filter(Boolean);
  const mixOps = (mix || []).map(i => { const g = (p.grupos || []).find(gg => gg.ops.some(ehMix)); return g && g.ops[i]; }).filter(Boolean);
  const nomes = ops.map(o => ehMix(o) && mixOps.length ? 'Mix (' + mixOps.map(m => m.n).join(' + ') + ')' : o.n);
  const abs = ops.map(o => ehMix(o) && mixOps.length ? 'MIX ' + mixOps.map(m => m.ab || m.n).join('/') : o.ab);
  return { nome: p.nome + (nomes.length ? ' · ' + nomes.join(' · ') : ''), ab: [p.ab].concat(abs).filter(Boolean).join(' '), mais: ops.reduce((s, o) => s + (+o.mais || 0), 0) };
}
// Blocos de escolha por toque de uma bebida (grupos + sabores do Mix). pre: prefixo das ações (op/mix ou cbOp/cbMix)
function htmlEscolhasBebida(p, opsSel, mix, pre) {
  let h = '';
  (p.grupos || []).forEach((g, gi) => {
    h += `<div class="passo ${opsSel[gi] == null ? 'falta' : ''}"><div class="pt">${ic('local_bar')} ${esc(pergunta(p, g))}</div><div class="chips">${g.ops.map((o, oi) => `<button class="chip ${opsSel[gi] === oi ? 'on' : ''}" data-a="${pre}Op" data-g="${gi}" data-c="${oi}">${esc(rotOp(o))}${o.mais ? ` <span class="sub">+ ${Rc(o.mais)}</span>` : ''}</button>`).join('')}</div>`;
    const esc1 = g.ops[opsSel[gi]];
    if (ehMix(esc1)) {
      const n = (mix || []).length;
      h += `<div class="mix ${n < 2 ? 'falta' : ''}"><div class="sub" style="margin:10px 0 6px">Quais os 2 sabores? <b>Toque em 2</b> (ou mais, para um mix maior)</div><div class="chips">${g.ops.map((o, oi) => ehMix(o) ? '' : `<button class="chip ${(mix || []).includes(oi) ? 'on' : ''}" data-a="${pre}Mix" data-c="${oi}">${ic((mix || []).includes(oi) ? 'check_box' : 'check_box_outline_blank')} ${esc(o.n)}</button>`).join('')}</div></div>`;
    }
    h += '</div>';
  });
  return h;
}
function faltaBebida(p, opsSel, mix) {
  const f = [];
  (p.grupos || []).forEach((g, i) => { if (opsSel[i] == null) f.push(pergunta(p, g).replace(/\?$/, '').toLowerCase()); else if (ehMix(g.ops[opsSel[i]]) && (mix || []).length < 2) f.push('os sabores do mix'); });
  return f;
}

// Combo de adicionais: 2 por R$ 10, 3 por R$ 12 (misturando os de R$ 8 e R$ 5). No espeto: 3 por R$ 10.
function precoAdds(adds, espeto) {
  adds = adds || [];
  const comb = adds.filter(a => P[a.cod] && P[a.cod].combina).map(a => a.preco).sort((a, b) => b - a);
  let t = adds.filter(a => !(P[a.cod] && P[a.cod].combina)).reduce((s, a) => s + a.preco, 0);
  let i = 0;
  while (comb.length - i >= 3) { t += espeto ? 10 : Math.min(12, comb[i] + comb[i + 1] + comb[i + 2]); i += 3; }
  const resto = comb.slice(i);
  if (resto.length === 2) t += Math.min(10, resto[0] + resto[1]); else if (resto.length === 1) t += resto[0];
  return t;
}
function precoCheio(it) { return r2((it.base || 0) + (it.acresc || 0) + (it.partes || []).reduce((s, p) => s + precoAdds(p.adds, p.espeto), 0)); }
// Desconto no item da mesa (d100, d50, d5...): só com código de gerente ou sócio; vai para o relatório e a conferência
function precoItem(it) { const c = precoCheio(it); const d = it.desconto; if (!d) return c; if (d.fixo != null) return r2(Math.max(0, c - d.fixo)); return d.pct > 0 ? r2(c * (1 - Math.min(100, d.pct) / 100)) : c; }
// Texto do desconto: −R$ 5,40 (em valor) ou 50% (em porcentagem)
const txtDesc = d => d && d.fixo != null ? R(d.fixo) : pctTxt((d && d.pct) || 0);
const temDesc = it => !!(it.desconto && (it.desconto.fixo > 0 || it.desconto.pct > 0));
const pctTxt = p => String(r2(p)).replace('.', ',') + '%';
function itensValidos(itens) { return (itens || []).filter(i => !i.cancelado); }
function subtotal(itens) { return r2(itensValidos(itens).reduce((s, i) => s + precoItem(i), 0)); }
function descItem(it) {
  const linhas = [];
  // v50: combo inteiro para viagem sai numa linha só, sem repetir em cada parte
  const tudoV = (it.partes || []).length > 1 && it.partes.every(p => p.viagem);
  if (tudoV) linhas.push('tudo para viagem');
  (it.partes || []).forEach(p => {
    const extra = [p.viagem && !tudoV ? 'para viagem' : '', p.partir ? 'partido ao meio' : '', ...(p.adds || []).map(a => '+ ' + a.nome), p.det, p.obs, ...trocasParte(p), p.alergia].filter(Boolean);
    if (it.combo || (it.partes.length > 1)) linhas.push(p.nome + (extra.length ? ' (' + extra.join(', ') + ')' : ''));
    else if (extra.length) linhas.push(extra.join(', '));
  });
  if (temDesc(it)) linhas.push('desconto de ' + txtDesc(it.desconto) + ' (de ' + R(precoCheio(it)) + ')');
  return linhas;
}
// Trocas do cliente (v21, JP 26/11/2026): "sem alface", "com tomate no lugar". Ficam na parte do item e vão em destaque na TV.
// v50 (JP, 13/12/2026): além dos ingredientes tocados (sem), o que não vai por escrito (naoVai) e o que vai no lugar (lugar).
function trocasParte(p) {
  const nv = String(p.naoVai || '').trim(), lg = String(p.lugar || '').trim();
  return [...(p.sem || []).map(s => 'sem ' + s), nv ? (/^sem\b/i.test(nv) ? nv : 'sem ' + nv) : '', lg ? (/^(com|trocar|p[oô]r)\b/i.test(lg) ? lg : 'com ' + lg) + (/no lugar\W*$/i.test(lg) ? '' : ' no lugar') : '', p.troca].filter(Boolean);
}
function temTroca(it) { return (it.partes || []).some(p => trocasParte(p).length); }
function ehBebida(it) { return (it.partes || []).every(p => p.setor === 'bar'); }
function temSetor(it, s) { return (it.partes || []).some(p => p.setor === s); }

// ================= banco de dados =================
let DB = null;
function dbLocal() {
  const pre = 'stl:' + LOJA + ':';
  const subs = {}; let bc = null;
  try { bc = new BroadcastChannel('stl-' + LOJA); } catch (e) {}
  const ler = c => LS.get(pre + c, {});
  const avisar = c => (subs[c] || []).slice().forEach(f => f());
  const gravar = (c, o) => { LS.set(pre + c, o); avisar(c); try { bc && bc.postMessage(c); } catch (e) {} };
  if (bc) bc.onmessage = e => avisar(e.data);
  window.addEventListener('storage', e => { if (e.key && e.key.indexOf(pre) === 0) avisar(e.key.slice(pre.length)); });
  const sub = (c, f) => { (subs[c] = subs[c] || []).push(f); f(); return () => { subs[c] = subs[c].filter(x => x !== f); }; };
  return {
    modo: 'local',
    listen(c, cb, filtro) { return sub(c, () => { let a = Object.entries(ler(c)).map(([id, d]) => Object.assign({}, d, { id })); if (filtro) a = a.filter(d => d[filtro[0]] === filtro[1]); cb(a); }); },
    listenDoc(c, id, cb) { return sub(c, () => { const d = ler(c)[id]; cb(d ? Object.assign({}, d, { id }) : null); }); },
    async get(c, id) { const d = ler(c)[id]; return d ? Object.assign({}, clone(d), { id }) : null; },
    async set(c, id, data) { const o = ler(c); o[id] = clone(data); gravar(c, o); },
    async update(c, id, patch) { const o = ler(c); o[id] = Object.assign(o[id] || {}, clone(patch)); gravar(c, o); },
    async del(c, id) { const o = ler(c); delete o[id]; gravar(c, o); },
    // fn(cur, ops): devolve o documento novo (null apaga, undefined não muda nada); em ops entram gravações em outros
    // documentos que precisam acontecer junto (ex.: os cards da cozinha ao enviar a mesa)
    async mutate(c, id, fn) {
      const cache = {}; const L = x => (cache[x] = cache[x] || ler(x));
      const o = L(c); const cur = o[id] ? clone(o[id]) : null; const ops = [];
      const nx = fn(cur, ops); if (nx === undefined) return cur;
      if (nx === null) delete o[id]; else o[id] = clone(nx);
      ops.forEach(x => { const d = L(x.c); if (x.op === 'del') delete d[x.id]; else if (x.op === 'update') d[x.id] = Object.assign(d[x.id] || {}, clone(x.data)); else d[x.id] = clone(x.data); });
      Object.keys(cache).forEach(k => gravar(k, cache[k])); return nx;
    },
    pendente() { return false; }, reconectar() {}, estado: { pend: 0, offline: false },
    async batch(ops) {
      const cache = {};
      ops.forEach(x => { const o = cache[x.c] = cache[x.c] || ler(x.c); if (x.op === 'del') delete o[x.id]; else if (x.op === 'update') o[x.id] = Object.assign(o[x.id] || {}, clone(x.data)); else o[x.id] = clone(x.data); });
      Object.keys(cache).forEach(c => gravar(c, cache[c]));
    }
  };
}
async function dbNuvem(cfg) {
  const V = '10.12.2';
  const [{ initializeApp }, fs, au] = await Promise.all([
    import(`https://www.gstatic.com/firebasejs/${V}/firebase-app.js`),
    import(`https://www.gstatic.com/firebasejs/${V}/firebase-firestore.js`),
    import(`https://www.gstatic.com/firebasejs/${V}/firebase-auth.js`)
  ]);
  const app = initializeApp(cfg);
  const auth = au.getAuth(app);
  await au.signInAnonymously(auth);
  // Login anônimo que cai com a página aberta (Prompt 1, etapa 1.2, 30/11/2026): no iPhone de um cliente o link de pedido
  // deu "Missing or insufficient permissions" e depois funcionou. Se o login sumir, entra de novo sozinho; se uma gravação
  // for recusada por permissão, renova o login e tenta UMA vez mais (a gravação recusada não gravou nada: não duplica).
  au.onAuthStateChanged(auth, u => { if (!u) au.signInAnonymously(auth).catch(e => console.warn('login anônimo', e)); });
  async function renovarLogin() {
    try { if (auth.currentUser) { await auth.currentUser.getIdToken(true); return; } } catch (e) { console.warn('token', e); }
    await au.signInAnonymously(auth);
  }
  const negado = e => !!e && (e.code === 'permission-denied' || /insufficient permissions/i.test(e.message || ''));
  async function comLogin(f) { try { return await f(); } catch (e) { if (!negado(e)) throw e; console.warn('permissão recusada: renovando o login e tentando de novo'); await renovarLogin(); return await f(); } }
  // Cache em memória: o Firestore segura as gravações durante quedas curtas de Wi-Fi e reenvia sozinho.
  // Conexão por "long polling" (v19, 26/11/2026): no Wi-Fi da casa e no 4G, o canal ao vivo podia ficar represado e a
  // mudança só chegava na tela junto com a próxima gravação ("lancei outra caipirinha e apareceram as duas"). Com long
  // polling cada resposta fecha a requisição e chega na hora.
  const db = fs.initializeFirestore(app, { experimentalForceLongPolling: true });
  const col = c => fs.collection(db, 'lojas', LOJA, c);
  const ref = (c, id) => fs.doc(db, 'lojas', LOJA, c, String(id));
  const limpo = o => JSON.parse(JSON.stringify(o));
  const arr = s => s.docs.map(d => Object.assign({}, d.data(), { id: d.id }));

  // ---------- o que este aparelho grava aparece na hora (v19, 26/11/2026) ----------
  // Antes, abrir a mesa ou lançar um item gravava na nuvem e a tela esperava a nuvem devolver a mudança pelo canal ao
  // vivo; com o canal travado (celular que apagou a tela, Wi-Fi que oscila), a gravação acontecia e a tela não ficava
  // sabendo: só aparecia ao recarregar. Agora cada gravação vira uma "camada" por cima do que a nuvem mandou: aparece
  // antes mesmo de a nuvem confirmar e some quando a nuvem devolve a versão igual ou mais nova (_r, contador de versão de
  // cada documento). Se a nuvem não devolve em 9 s, o canal está travado: o sistema refaz a conexão sozinho.
  const OV = new Map();      // 'coleção/id' -> camada { c, id, d (documento ou null = apagado), r, cc, antes, pend }
  const OUV = new Set();     // ouvintes ativos { c, doc, filtro, cb, srv }
  const PENDK = {};          // gravações em andamento por documento
  const FINAL = {};          // resultado confirmado esperando as outras gravações do mesmo documento terminarem
  const est = { pend: 0, offline: false };
  let congelado = false;     // só no modo de teste: simula o canal ao vivo travado
  const k_ = (c, id) => c + '/' + id;
  const avisarEstado = () => { try { api.aoEstado && api.aoEstado(est); } catch (e) {} };
  const ocupar = n => { est.pend = Math.max(0, est.pend + n); avisarEstado(); };
  function cobre(c, id, d) {
    for (const o of OUV) { if (o.c !== c) continue; if (o.doc != null) { if (o.doc === String(id)) return true; continue; } if (!o.filtro || (d && d[o.filtro[0]] === o.filtro[1])) return true; }
    return false;
  }
  // O documento como este aparelho o conhece agora (camada ou último envio da nuvem); ok:false = não sabe
  function local(c, id) {
    id = String(id); const v = OV.get(k_(c, id)); if (v) return { ok: true, d: v.d ? clone(v.d) : null };
    for (const o of OUV) {
      if (o.c !== c || o.srv === undefined) continue;
      if (o.doc != null) { if (o.doc === id) return { ok: true, d: o.srv ? clone(o.srv) : null }; continue; }
      const x = o.srv.find(y => y.id === id); if (x) return { ok: true, d: clone(x) }; if (!o.filtro) return { ok: true, d: null };
    }
    return { ok: false };
  }
  function emitir(o) {
    if (o.srv === undefined) return;
    if (o.doc != null) { const v = OV.get(k_(o.c, o.doc)); o.cb(v ? (v.d ? Object.assign(clone(v.d), { id: o.doc }) : null) : (o.srv ? clone(o.srv) : null)); return; }
    const a = o.srv.slice();
    OV.forEach(v => {
      if (v.c !== o.c) return;
      const i = a.findIndex(x => x.id === v.id); const cabe = v.d && (!o.filtro || v.d[o.filtro[0]] === o.filtro[1]);
      if (cabe) { const novo = Object.assign(clone(v.d), { id: v.id }); if (i >= 0) a[i] = novo; else a.push(novo); }
      else if (i >= 0) a.splice(i, 1);
    });
    o.cb(a);
  }
  const emitirCols = cols => { const s = new Set(cols); OUV.forEach(o => { if (s.has(o.c)) emitir(o); }); };
  function tirarOv(k, v) { if (v.vigia) clearTimeout(v.vigia); OV.delete(k); }
  // Confere as camadas da coleção contra o que a nuvem acabou de mandar. A camada sai quando a nuvem mostra a versão
  // gravada (ou uma mais nova). Se chegam vários envios da nuvem sem ela, a nuvem seguiu adiante (ex.: outro aparelho
  // fechou a mesa): a camada sai também. Sem envio nenhum (canal travado), ela fica: o que foi gravado não some da tela.
  function confirmar(c, m, opt) {
    OV.forEach((v, k) => {
      if (v.c !== c || v.pend) return;
      if (opt.soId != null && v.id !== opt.soId) return;
      const cobreEste = opt.soId != null || opt.tudo || (opt.filtro && ((v.d && v.d[opt.filtro[0]] === opt.filtro[1]) || (v.antes && v.antes[opt.filtro[0]] === opt.filtro[1])));
      if (!cobreEste) return;
      const sd = m.get(v.id); let ok;
      if (v.d) ok = sd && (sd._r || 0) >= (v.r || 0);
      else ok = sd ? (sd._c !== v.cc || (sd._r || 0) > (v.r || 0)) : true;
      if (ok) { tirarOv(k, v); return; }
      v.semConf = (v.semConf || 0) + 1;
      if (v.semConf >= 3 && agora() - v.t0 > 5000) tirarOv(k, v);
    });
  }
  function ovPend(c, id, d, antes) {
    const k = k_(c, id); const old = OV.get(k); if (old && old.vigia) clearTimeout(old.vigia);
    OV.set(k, { c, id: String(id), d: d ? clone(d) : null, antes: antes || null, pend: true });
  }
  // fin: { d, r, cc, antes } (resultado confirmado pela nuvem) ou null (falhou)
  function ovFinal(c, id, fin) {
    const k = k_(c, id);
    if (fin && (!FINAL[k] || (fin.r || 0) >= (FINAL[k].r || 0))) FINAL[k] = fin;
    if ((PENDK[k] || 0) > 0) return;
    const best = FINAL[k]; delete FINAL[k];
    const old = OV.get(k);
    if (!best) { if (old && old.pend) tirarOv(k, old); return; }
    if (old) tirarOv(k, old);
    if (!cobre(c, id, best.d || best.antes)) return;
    const v = { c, id: String(id), d: best.d ? clone(best.d) : null, r: best.r || 0, cc: best.cc, antes: best.antes || null, pend: false, t0: agora(), semConf: 0 };
    // Vigia: se a nuvem não devolve a gravação, o canal ao vivo travou; refaz a conexão e confere de novo a cada 15 s
    const vigiar = () => {
      if (OV.get(k) !== v) return;
      if (v.semConf >= 1 && agora() - v.t0 > 20000) { tirarOv(k, v); emitirCols([c]); return; }
      reconectar('a nuvem não devolveu a gravação'); v.vigia = setTimeout(vigiar, 15000);
    };
    v.vigia = setTimeout(vigiar, 9000);
    OV.set(k, v);
  }
  // Refaz a conexão (canal ao vivo travado, celular que voltou da tela apagada, internet que voltou)
  let reconectando = false, ultRecon = 0;
  async function reconectar(motivo, forcar) {
    if (reconectando || (!forcar && agora() - ultRecon < 8000)) return;
    if (!forcar && Object.keys(PENDK).some(k => PENDK[k] > 0)) return; // não derruba uma gravação em andamento
    reconectando = true; ultRecon = agora();
    console.warn('Refazendo a conexão com a nuvem:', motivo);
    try { await fs.disableNetwork(db); await fs.enableNetwork(db); } catch (e) { console.warn(e); }
    if (congelado) { congelado = false; OUV.forEach(o => { if (o.atrasado) { const s = o.atrasado; o.atrasado = null; processar(o, s); } }); }
    reconectando = false;
  }
  // Um envio da nuvem para um ouvinte: guarda, confere as camadas e avisa a tela
  function processar(o, s) {
    if (congelado) { o.atrasado = s; return; }
    if (o.doc != null) { o.srv = s.exists() ? Object.assign({}, s.data(), { id: s.id }) : null; const m = new Map(); if (o.srv) m.set(o.doc, o.srv); confirmar(o.c, m, { soId: o.doc }); }
    else { o.srv = arr(s); confirmar(o.c, new Map(o.srv.map(x => [x.id, x])), { tudo: !o.filtro, filtro: o.filtro }); }
    emitirCols([o.c]);
  }
  // Ouvinte que se religa sozinho se a nuvem derrubar (antes, um erro calava o ouvinte até recarregar a página)
  function ouvir(o) {
    OUV.add(o); let off = null, vivo = true, tent = 0;
    const liga = () => {
      const alvo = o.doc != null ? ref(o.c, o.doc) : (o.filtro ? fs.query(col(o.c), fs.where(o.filtro[0], '==', o.filtro[1])) : col(o.c));
      off = fs.onSnapshot(alvo, s => { tent = 0; processar(o, s); }, e => {
        console.error('Ouvinte ' + o.c + ':', e);
        if (!vivo) return; tent++;
        if (tent === 1) toast('A conexão com a nuvem caiu. Tentando de novo…');
        setTimeout(() => { if (vivo) liga(); }, Math.min(30000, 1500 * tent));
      });
    };
    liga();
    return () => { vivo = false; OUV.delete(o); if (off) off(); };
  }
  // Gravações simples (o Firestore já mostra na hora): não seguram a tela se a internet cair; sobem quando ela voltar
  function semPrender(p) {
    ocupar(1);
    return new Promise((ok, falha) => {
      let pronto = false; const t = setTimeout(() => { if (!pronto) { pronto = true; ok(); } }, 2500);
      p.then(() => { ocupar(-1); clearTimeout(t); if (!pronto) { pronto = true; ok(); } },
        e => { ocupar(-1); clearTimeout(t); if (!pronto) { pronto = true; falha(e); } else toast(msgErro(e)); });
    });
  }
  // v47 (JP, 12/12/2026): "a tela ficava travada ao registrar os pagamentos; tive que fechar e abrir". O celular que apaga
  // a tela ou troca de rede mata a conexão no meio da gravação, e a transação ficava pendurada até 1 min. Nas gravações
  // que podem repetir sem duplicar, se a nuvem não responde em 6 s, sai outra tentativa por uma conexão nova; vale a
  // primeira que voltar. Segue tentando por alguns minutos (a tela já mostra o que foi lançado e o aviso Salvando…).
  const semVolta = e => /permission-denied|invalid-argument|unauthenticated/.test((e && e.code) || '');
  function comReserva(f) {
    return new Promise((ok, falha) => {
      let vivas = 0, n = 0, fim = false, t = null;
      const vai = () => {
        n++; vivas++;
        f().then(r => { if (fim) return; fim = true; clearTimeout(t); ok(r); }, e => {
          vivas--; if (fim) return;
          if (semVolta(e) || (!vivas && n >= 25)) { fim = true; clearTimeout(t); falha(e); }
        });
        if (n < 25) t = setTimeout(() => { if (fim) return; if (n % 4 === 1) reconectar('gravação demorando', true); vai(); }, n < 4 ? 6000 : 12000);
      };
      vai();
    });
  }
  // Sem internet: o próprio Firestore avisa (fromCache) num ouvinte do documento de configuração
  try { fs.onSnapshot(ref('config', 'main'), { includeMetadataChanges: true }, s => { const off = !!s.metadata.fromCache; if (off !== est.offline) { est.offline = off; avisarEstado(); } }, () => {}); } catch (e) {}

  const api = {
    modo: 'nuvem', estado: est, aoEstado: null,
    listen(c, cb, filtro) { return ouvir({ c, doc: null, filtro: filtro || null, cb }); },
    listenDoc(c, id, cb) { return ouvir({ c, doc: String(id), filtro: null, cb }); },
    async get(c, id) { const d = await fs.getDoc(ref(c, id)); return d.exists() ? Object.assign({}, d.data(), { id: d.id }) : null; },
    set(c, id, data) { return semPrender(comLogin(() => fs.setDoc(ref(c, id), limpo(data)))); },
    update(c, id, patch) { return semPrender(comLogin(() => fs.updateDoc(ref(c, id), limpo(patch)))); },
    del(c, id) { return semPrender(comLogin(() => fs.deleteDoc(ref(c, id)))); },
    // fn(cur, ops) roda numa transação (ninguém grava por cima de ninguém). Antes de a nuvem responder, roda também
    // sobre o que o aparelho já sabe, para a tela mostrar o resultado na hora. Em ops entram as gravações em outros
    // documentos que precisam acontecer junto (tudo ou nada).
    // v47: opt.repete = a função pode rodar de novo sem duplicar (pagamento com uid, fechar mesa): ver comReserva
    async mutate(c, id, fn, opt) {
      id = String(id); const marcados = [];
      const loc = local(c, id);
      if (loc.ok) {
        try {
          const ops0 = []; const nx0 = fn(loc.d, ops0);
          if (nx0 !== undefined) {
            const marca = (cc, iid, d, antes) => { if (!cobre(cc, iid, d || antes)) return; const k = k_(cc, iid); PENDK[k] = (PENDK[k] || 0) + 1; marcados.push([cc, String(iid)]); ovPend(cc, iid, d, antes); };
            marca(c, id, nx0, loc.d);
            // Prompt 3B, item 5 (R61): o update em outro documento também aparece na hora (ex.: o nome "Mesa 7 + 8" nos cards da TV)
            ops0.forEach(o => { if (o.op === 'set') marca(o.c, o.id, o.data, null); else if (o.op === 'del') { const l = local(o.c, o.id); marca(o.c, o.id, null, l.ok ? l.d : null); } else if (o.op === 'update') { const l = local(o.c, o.id); if (l.ok && l.d) marca(o.c, o.id, Object.assign(clone(l.d), o.data), l.d); } });
          }
        } catch (e) { /* a função pode depender do que só a nuvem tem: segue sem a prévia */ }
      }
      if (marcados.length) emitirCols(marcados.map(x => x[0]));
      ocupar(1); let res = null, erro = null;
      const lento = setTimeout(() => toast('A internet está lenta: ainda gravando…'), 8000);
      try {
        const gravar = () => comLogin(() => fs.runTransaction(db, async tx => {
          const d = await tx.get(ref(c, id)); const cur = d.exists() ? d.data() : null;
          const ops = []; const nx = fn(cur ? clone(cur) : null, ops);
          if (nx === undefined) return { cur, nx: undefined, ops: [] };
          // update em outro documento (Prompt 3B, item 5): lê na transação (o Firestore pede as leituras antes das gravações)
          // e grava o documento inteiro com a versão nova (_r), para a camada da tela confirmar e o canal caído não apagar
          for (const o of ops) if (o.op === 'update') { const s = await tx.get(ref(o.c, o.id)); o.antes = s.exists() ? s.data() : null; }
          if (nx !== null) { nx._r = ((cur && cur._r) || 0) + 1; nx._c = (cur && cur._c) || nx._c || uid(); }
          if (nx === null) tx.delete(ref(c, id)); else tx.set(ref(c, id), limpo(nx));
          ops.forEach(o => {
            if (o.op === 'del') tx.delete(ref(o.c, o.id));
            else if (o.op === 'update') { if (!o.antes) { tx.update(ref(o.c, o.id), limpo(o.data)); return; } o.full = limpo(Object.assign({}, o.antes, o.data, { _r: (o.antes._r || 0) + 1, _c: o.antes._c || uid() })); tx.set(ref(o.c, o.id), o.full); }
            else { o.data = Object.assign({}, o.data, { _r: 1, _c: uid() }); tx.set(ref(o.c, o.id), limpo(o.data)); }
          });
          return { cur, nx, ops };
        }));
        res = await (opt && opt.repete ? comReserva(gravar) : gravar());
      } catch (e) { erro = e; }
      clearTimeout(lento); ocupar(-1);
      marcados.forEach(([cc, iid]) => { PENDK[k_(cc, iid)]--; });
      const cols = new Set([c].concat(marcados.map(x => x[0])));
      if (!erro) {
        const { cur, nx, ops } = res;
        if (nx === undefined) ovFinal(c, id, cur ? { d: cur, r: cur._r || 0, cc: cur._c, antes: cur } : { d: null, r: 0, antes: null });
        else ovFinal(c, id, nx === null ? { d: null, r: (cur && cur._r) || 0, cc: cur && cur._c, antes: cur } : { d: nx, r: nx._r, cc: nx._c, antes: cur });
        ops.forEach(o => {
          cols.add(o.c);
          if (o.op === 'set') ovFinal(o.c, o.id, { d: o.data, r: o.data._r || 1, cc: o.data._c, antes: null });
          else if (o.op === 'update' && o.full) ovFinal(o.c, o.id, { d: o.full, r: o.full._r, cc: o.full._c, antes: o.antes });
          else if (o.op === 'del') { const l = local(o.c, o.id); const a = l.ok ? l.d : null; ovFinal(o.c, o.id, { d: null, r: (a && a._r) || 0, cc: a && a._c, antes: a }); }
        });
      }
      marcados.forEach(([cc, iid]) => ovFinal(cc, iid, null));
      emitirCols([...cols]);
      if (erro) throw erro;
      return res.nx === undefined ? res.cur : res.nx;
    },
    batch(ops) {
      const enviar = () => {
        const ps = [];
        for (let i = 0; i < ops.length; i += 400) {
          const b = fs.writeBatch(db);
          ops.slice(i, i + 400).forEach(x => { if (x.op === 'del') b.delete(ref(x.c, x.id)); else if (x.op === 'update') b.update(ref(x.c, x.id), limpo(x.data)); else b.set(ref(x.c, x.id), limpo(x.data)); });
          ps.push(b.commit());
        }
        return Promise.all(ps);
      };
      return semPrender(comLogin(enviar));
    },
    renovarLogin,
    pendente(c, id) { const v = OV.get(k_(c, id)); return !!(v && v.pend); },
    reconectar
  };
  // Modo de teste: congelar o canal ao vivo para ensaiar a queda (window.__st.congelar(true)); reconectar descongela
  if (MODO_TESTE) api.teste = { congelar(v) { congelado = !!v; return congelado; }, camadas: () => [...OV.keys()] };
  return api;
}

// ================= estado =================
const S = { cfg: undefined, mesas: {}, cards: [], delivery: [], vendas: [], fretes: [], eu: null, ui: LS.get('st-ui-' + VIEW, {}), f: {} };
const F = S.f; // formulários
function salvarUI() { LS.set('st-ui-' + VIEW, { aba: S.ui.aba }); }
let agendado = false;
// Relógio aberto (campo de hora ou data em foco): a tela espera ele fechar para repintar. No iPhone, repintar com o
// relógio aberto o fechava no meio da escolha (freelas, JP 04/12/2026). Depois de 2 min em foco, a tela volta a pintar.
let FOCO_EM = 0; document.addEventListener('focusin', () => { FOCO_EM = Date.now(); }, true);
const relogioAberto = () => { const a = document.activeElement; return !!(a && a.tagName === 'INPUT' && /^(time|date|datetime-local)$/.test(a.type) && Date.now() - FOCO_EM < 120000); };
function render() {
  if (agendado) return; agendado = true;
  const vai = () => { if (!agendado) return; agendado = false; if (S.arrastando && agora() - S.arrastando < 15000) return; if (relogioAberto()) { setTimeout(render, 400); return; } gravarHoras(); pintar(); };
  requestAnimationFrame(vai); setTimeout(vai, 60); // o setTimeout garante a pintura com a aba em segundo plano
}
// Mudança que chega da nuvem (outro aparelho, cozinha, garçom): se a pessoa está digitando, a tela espera ela dar uma
// pausa para não engolir letra nem fechar o teclado (v19, 26/11/2026). O dado já está guardado; só a pintura espera.
let compondo = false, ultTecla = 0, timerDados = null;
document.addEventListener('compositionstart', () => { compondo = true; }, true);
document.addEventListener('compositionend', () => { compondo = false; }, true);
function renderDados() {
  const a = document.activeElement;
  if (a && /^(INPUT|TEXTAREA)$/.test(a.tagName) && a.type !== 'checkbox' && (compondo || agora() - ultTecla < 900)) { clearTimeout(timerDados); timerDados = setTimeout(renderDados, 450); return; }
  render();
}
// A tela só troca o que mudou de verdade: se o desenho novo é igual ao que está na tela, nada se mexe (sem piscar,
// sem perder o toque no meio, sem tirar o foco). SUJO = a pessoa digitou ou marcou algo desde a última pintura.
let ULT_HTML = null, SUJO = false;
function pintar() {
  const app = $('#app');
  // v39: com a janela aberta (fora da TV), só a janela se atualiza; a tela de trás repinta quando ela fecha
  if (MODAL && prendeFundo() && app.firstElementChild) {
    SUJO = false; FUNDO_PEND = true; pintarModal(true); // v40: dado novo espera o toque e não repinta o que não mudou
    if (DEPOIS.length) { const fs = DEPOIS.splice(0); fs.forEach(f => f()); }
    SIG = sigTempo(); return;
  }
  const html = (MODO_TESTE ? faixaTeste() : '') + (TELAS[VIEW] ? TELAS[VIEW]() : TELAS.inicio());
  let nova = false; const sujo = SUJO; SUJO = false;
  if (sujo || html !== ULT_HTML || !app.firstElementChild) {
    const a = document.activeElement; let foco = null;
    if (a && a.id && (app.contains(a) || $('#modal').contains(a))) foco = { id: a.id, s: a.selectionStart, e: a.selectionEnd };
    const rolagem = window.scrollY;
    // Faixas que rolam de lado (destaques, categorias, abas, kanban) ficam onde a pessoa deixou (JP, 24/11/2026:
    // o carrossel dos destaques voltava sozinho para o primeiro a cada repintura)
    const lados = {}; app.querySelectorAll('[data-rola]').forEach(el => { lados[el.dataset.rola] = el.scrollLeft; });
    app.innerHTML = html; ULT_HTML = html; nova = true;
    app.querySelectorAll('[data-rola]').forEach(el => { const x = lados[el.dataset.rola]; if (x) el.scrollLeft = x; });
    if (MODAL) pintarModal(true);
    if (foco) { const el = document.getElementById(foco.id); if (el) { el.focus({ preventScroll: true }); try { el.setSelectionRange(foco.s, foco.e); } catch (e) {} } }
    window.scrollTo(0, rolagem);
  } else if (MODAL) pintarModal(true);
  if (DEPOIS.length) { const fs = DEPOIS.splice(0); fs.forEach(f => f()); }
  if (nova) posPintura();
  SIG = sigTempo();
}
// Situação da conexão, no alto das telas da equipe: "Salvando…" quando a nuvem demora e "Sem conexão" quando cai
let REDE = { pend: 0, offline: false, desde: 0 }, timerRede = null;
function aoEstadoRede(e) {
  const antes = rotuloRede();
  if (e.pend > 0 && !REDE.desde) REDE.desde = agora(); if (!e.pend) REDE.desde = 0;
  REDE.pend = e.pend; REDE.offline = e.offline || (typeof navigator !== 'undefined' && navigator.onLine === false);
  clearTimeout(timerRede); if (REDE.pend) timerRede = setTimeout(() => { if (rotuloRede() !== antes) render(); }, 800);
  if (rotuloRede() !== antes) render();
}
function rotuloRede() { if (REDE.offline) return 'off'; if (REDE.pend && REDE.desde && agora() - REDE.desde > 700) return 'salvando'; return ''; }
function pilulaRede() {
  const r = rotuloRede();
  if (r === 'off') return `<span class="rede off" title="O que for lançado fica guardado e sobe quando a internet voltar">${ic('cloud_off')}<span>Sem conexão</span></span>`;
  if (r === 'salvando') return `<span class="rede">${ic('cloud_upload')}<span>Salvando…</span></span>`;
  return '';
}
window.addEventListener('online', () => { aoEstadoRede(DB ? DB.estado : REDE); if (DB) DB.reconectar('a internet voltou', true); });
window.addEventListener('offline', () => { aoEstadoRede(DB ? DB.estado : REDE); });
// Celular que volta da tela apagada: o canal ao vivo costuma ter morrido no caminho; refaz a conexão na hora
let escondidoEm = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { escondidoEm = agora(); return; }
  if (escondidoEm && agora() - escondidoEm > 15000 && DB) DB.reconectar('voltou à tela', true); // v47: mesmo com gravação pendurada
  escondidoEm = 0;
});
// Sem repintura por relógio (JP, 24/11/2026: "quem utilizar precisa ter liberdade de navegação própria").
// A tela só se redesenha quando algo muda de verdade (pedido novo, item, pagamento). Os relógios (minutos, cores
// de urgência, hora) se atualizam no lugar, sem mexer em rolagem, foco ou no que a pessoa está fazendo.
// Única exceção: quando o tempo muda o que está na fila (bebida "com o prato" que entra sozinha).
const CORES_T = ['verde', 'amarelo', 'laranja', 'vermelho'];
let SIG = '';
function sigTempo() { return ['base', 'garcom', 'cozinha'].includes(VIEW) && S.cfg ? ['cozinha', 'bar'].map(s => filaDe(s).map(c => c.id).join(',')).join('|') : ''; }
function tique() {
  const antes = S.eu; tentarEu();
  if (S.eu !== antes || sigTempo() !== SIG) { render(); return; }
  document.querySelectorAll('[data-min]').forEach(el => { el.textContent = minDesde(+el.dataset.min) + ' min'; });
  document.querySelectorAll('[data-ate]').forEach(el => { el.textContent = Math.max(0, Math.ceil((+el.dataset.ate - agora()) / 60000)); });
  document.querySelectorAll('[data-cor]').forEach(el => { const m = minDesde(+el.dataset.cor); const cor = el.dataset.esc === 'bar' ? corBar(m) : el.dataset.esc === 'desp' ? corDesp(m) : corCoz(m); const p = el.dataset.pref || ''; CORES_T.forEach(c => el.classList.remove(p + c)); el.classList.add(p + cor); });
  document.querySelectorAll('[data-relogio]').forEach(el => { el.textContent = hora(agora()); });
  document.querySelectorAll('[data-dia]').forEach(el => { const t = diaTV(agora()); if (el.textContent !== t) el.textContent = t; });
}
const DEPOIS = [];
function posPintura() {
  quadroFin(); // v53: o painel financeiro da Gestão (17-z)
  if (VIEW === 'cozinha' || (VIEW === 'base' && S.ui.aba === 'cozinha')) ligarArrastar();
  ajustarTV(); ajustarTablet();
  document.querySelectorAll('[data-qr]').forEach(el => { if (el.dataset.feito === el.dataset.qr) return; el.innerHTML = ''; desenharQR(el, el.dataset.qr); el.dataset.feito = el.dataset.qr; });
}
const cfg = () => S.cfg || {};
const noiteId = () => (cfg().noite && cfg().noite.id) || 'sem-noite';

function assinar(cols) {
  if (cols.includes('config')) DB.listenDoc('config', 'main', d => { S.cfg = d; EXTRAS_CFG = d && Array.isArray(d.extras) ? aplicarAjustesExtras(d.extras, d.ajustesExtras) : null; FIXOS_CFG = (d && d.fixosCfg) || null; montarCardapio(); tentarEu(); renderDados(); });
  if (cols.includes('mesas')) DB.listen('mesas', a => { const antes = MESAS_OK ? S.mesas : null; S.mesas = {}; a.forEach(m => { S.mesas[m.id] = m; }); if (antes) avisarEntradas(antes, a); MESAS_OK = true; renderDados(); });
  if (cols.includes('cards')) DB.listen('cards', a => { const antes = S.cards.length; S.cards = a; aoMudarCards(antes); renderDados(); });
  if (cols.includes('delivery')) DB.listen('delivery', a => { S.delivery = a; renderDados(); });
  if (cols.includes('fretes')) DB.listen('fretes', a => { S.fretes = a; renderDados(); });
}
// "Fulano entrou": quando o cliente lê o QR da conta, quem atende fica sabendo na hora (aviso, bip e vibração)
let MESAS_OK = false;
function avisarEntradas(antes, lista) {
  if (!['base', 'garcom'].includes(VIEW)) return;
  // v21: na base, toda conta que entra na fila (QR do cliente ou pedido do garçom) avisa com bip duplo
  lista.forEach(m => { const a = antes[m.id]; if (!a) return; const rot = m.label || rotuloMesa(m.id);
    const novos = (m.clientes || []).filter(c => contaNaFila(c) && !(a.clientes || []).some(x => soDig(x.tel) === soDig(c.tel) && contaNaFila(x) && x.pediuEm === c.pediuEm));
    if (!novos.length) return; const c = novos[novos.length - 1];
    if (VIEW === 'base') { toast('Conta da ' + rot + ' para enviar · ' + c.nome); bip(2); return; }
    if (c.manual) return;
    toast(c.nome + ' entrou pela conta da ' + rot); bip(1); try { navigator.vibrate && navigator.vibrate(150); } catch (e) {} });
}
let vendasOff = null, vendasNoite = null;
function assinarVendas(id) {
  if (vendasNoite === id) return; vendasNoite = id;
  if (vendasOff) vendasOff();
  vendasOff = DB.listen('vendas', a => { S.vendas = a.sort((x, y) => (x.fechadaEm || 0) - (y.fechadaEm || 0)); renderDados(); }, ['noiteId', id]);
}
// Consumo interno e perdas: coleção própria, fora das vendas e do caixa (R41)
let consumoOff = null, consumoNoite = null;
S.consumo = [];
function assinarConsumo(id) {
  if (consumoNoite === id) return; consumoNoite = id;
  if (consumoOff) consumoOff();
  consumoOff = DB.listen('consumo', a => { S.consumo = a.sort((x, y) => (x.ts || 0) - (y.ts || 0)); renderDados(); }, ['noiteId', id]);
}


// ================= teclado e volta da tela apagada (v52, JP 13/12/2026) =================
// "Quando abre o teclado a região que eu preciso ver se esconde: a movimentação das telas exiba sempre o que está sendo tocado."
// No iPhone o teclado cobre a página sem avisar o layout; quem sabe a área visível é o visualViewport. Com o teclado aberto:
// (1) a janela aberta passa a caber só na área visível; (2) o campo em foco vem para essa área (o de busca vai para o alto, para
// a lista de resultados ficar à vista embaixo dele).
const VV = window.visualViewport;
const ehCampo = a => !!(a && (a.tagName === 'TEXTAREA' || a.isContentEditable || (a.tagName === 'INPUT' && !/^(checkbox|radio|button|file|range|submit|time|date|datetime-local)$/.test(a.type))));
let tecTimer = null, TEC_ALT = 0;
function tecladoAberto() { return !!VV && VV.scale < 1.05 && ehCampo(document.activeElement) && (innerHeight - VV.height > 120 || (TEC_ALT && TEC_ALT - innerHeight > 120)); }
function ajustarTeclado() {
  if (!VV) return; const de = document.documentElement; if (!ehCampo(document.activeElement)) TEC_ALT = innerHeight; const on = tecladoAberto();
  de.classList.toggle('teclado', on); de.style.setProperty('--vvh', on ? Math.round(VV.height) + 'px' : ''); de.style.setProperty('--vvt', on ? Math.round(VV.offsetTop) + 'px' : '');
  if (on) mostrarCampo();
}
function mostrarCampo() {
  const a = document.activeElement; if (!ehCampo(a) || !VV) return;
  // a barra presa no alto (marca, categorias, estação) cobre a página: a área à vista começa embaixo dela
  const barra = a.closest('#modal .caixa') ? 0 : Math.max(0, ...[...document.querySelectorAll('.topo,.cats-nav,.cc-topo,.et-topo')].filter(e => !e.contains(a) && getComputedStyle(e).position === 'sticky').map(e => { const q = e.getBoundingClientRect(); return q.height && q.top < 120 ? q.bottom : 0; }));
  const r = a.getBoundingClientRect(), topo = Math.max(VV.offsetTop, barra), pe = VV.offsetTop + VV.height; const cx = a.closest('#modal .caixa'); const busca = !!a.closest('.busca');
  const min = cx ? Math.max(topo, cx.getBoundingClientRect().top) + 12 : topo + 12;
  let dy = 0; if (busca && r.top - min > 40) dy = r.top - min; else if (r.top < min) dy = r.top - min; else if (r.bottom > pe - 76) dy = r.bottom - (pe - 76); // 76: sobra para o botão logo abaixo do campo
  if (Math.abs(dy) < 4) return; if (cx) cx.scrollTop += dy; else if (ROLAGEM_PRESA == null) window.scrollBy(0, dy);
}
const cuidarTeclado = ms => { clearTimeout(tecTimer); tecTimer = setTimeout(ajustarTeclado, ms); };
if (VV) { VV.addEventListener('resize', () => cuidarTeclado(60)); document.addEventListener('focusin', () => cuidarTeclado(320), true); document.addEventListener('focusout', () => cuidarTeclado(160), true); }
// "Quando eu bloqueio a tela e abro novamente fica travado." O print de JP mostra a janela Desfazer do próprio iPhone (Agitar para
// desfazer): ela aparece quando o aparelho balança com um campo de texto ativo e, no atalho da tela de início, fica presa no alto. Ao
// apagar a tela, o campo solta o foco (sem campo ativo, não há o que desfazer). Na volta, solta também tudo o que possa ter ficado
// preso no meio de um toque, e a tela se redesenha.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { const a = document.activeElement; if (ehCampo(a) && matchMedia('(pointer: coarse)').matches) a.blur(); return; } // no computador o foco fica (copiar de outra aba)
  voltouTela();
});
window.addEventListener('pageshow', e => { if (e.persisted) voltouTela(); });
function voltouTela() {
  TOQUE_MODAL = false; TOQUE_ATE = 0; S.arrastando = false; agendado = false;
  if (!MODAL) { document.documentElement.classList.remove('com-modal'); soltarRolagem(); }
  ajustarTeclado(); SUJO = true; if (S.cfg !== undefined) render();
}
// ================= som, vibração e tela ligada =================
let audio = null;
function bip(vezes) {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    for (let i = 0; i < (vezes || 1); i++) {
      const o = audio.createOscillator(), g = audio.createGain(); const t = audio.currentTime + i * 0.25;
      o.frequency.value = 880; o.connect(g); g.connect(audio.destination);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
      o.start(t); o.stop(t + 0.22);
    }
  } catch (e) {}
}
// v22 (Yuri, 26/11/2026: "quando chegar pedido na TV, bip duplo"): o bip já existia, mas o navegador do celular da TV
// só libera o som depois de um toque na tela. O primeiro toque destrava; até lá, a TV mostra o botão "Ligar o som".
function somOk() { return !!(audio && audio.state === 'running'); }
function destravarSom() {
  try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); if (audio.state !== 'running') audio.resume().then(() => { if (VIEW === 'cozinha') render(); }).catch(() => {}); } catch (e) {}
}
document.addEventListener('pointerdown', destravarSom, true);
document.addEventListener('keydown', destravarSom, true);
// v26 (JP, 27/11/2026): "toda vez que chegar algo pra preparar a TV faz um duplo bip", de qualquer canal (salão,
// WhatsApp e iFood), com um botão para ligar e desligar o volume. Antes a TV contava os cards: quando um pedido novo
// chegava junto com outro marcado FEITO, a conta não subia e não apitava (por isso o WhatsApp e o iFood pareciam mudos).
// Agora a TV olha quais cards são novos: card que entra para produzir (inclusive o do WhatsApp quando a base confirma
// o pagamento) apita uma vez, com o bip duplo.
let SOM_LIGADO = LS.get('st-som-tv', true);
let vistos = null;
function idsProd(setor) { return new Set(filaDe(setor).filter(c => c.status !== 'aguardando').map(c => c.id)); }
function aoMudarCards() {
  // v52: a fritadeira e o despachar apitam só pelo que é deles (parte 09-z)
  if (VIEW === 'cozinha' && ['frituras', 'despacho'].includes(PARAMS.get('painel')) && !(S.eu && S.eu.papel === 'barista')) { somEstacao(PARAMS.get('painel')); return; }
  const atual = { cozinha: idsProd('cozinha'), bar: idsProd('bar') };
  if (vistos) {
    const novo = s => [...atual[s]].some(id => !vistos[s].has(id));
    const painel = PARAMS.get('painel') || (S.eu && S.eu.papel === 'barista' ? 'bebidas' : null);
    if (VIEW === 'cozinha') {
      const setor = painel === 'bebidas' ? 'bar' : 'cozinha'; const novos = [...atual[setor]].filter(id => !vistos[setor].has(id));
      if (novos.length) {
        if (SOM_LIGADO) bip(2);
        // etapa 5: com a voz ligada, uma fala por canal que chegou (salão, WhatsApp, iFood), depois do bip
        if (VOZ_LIGADA) { const ors = [...new Set(novos.map(id => (S.cards.find(c => c.id === id) || {}).origem).map(o => ['whatsapp', 'ifood'].includes(o) ? o : 'salao'))]; setTimeout(() => ors.forEach(falar), SOM_LIGADO ? 700 : 0); }
      }
    }
    if (VIEW === 'garcom' && novo('bar')) { try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (e) {} bip(1); }
  }
  vistos = atual;
}
// Botão do som na TV: "Ligar o som" enquanto o navegador não libera; depois, liga e desliga o bip
function botaoSom() {
  if (VIEW !== 'cozinha') return '';
  if (!somOk()) return `<button class="bt-tv som" data-a="ligarSom">${ic('volume_off')} Ligar o som</button>`;
  return `<button class="bt-tv ${SOM_LIGADO ? 'on' : 'mudo'}" data-a="somTV" title="Bip duplo quando chega pedido">${ic(SOM_LIGADO ? 'volume_up' : 'volume_off')} Bip<span class="tv-est">${SOM_LIGADO ? ' ligado' : ' desligado'}</span></button>` + botaoVoz();
}
// ================= voz da Pitty (etapa 5, JP 29/11/2026) =================
// Dois botões independentes na TV: o Bip (acima) e a Voz da Pitty, cada um liga e desliga e o aparelho lembra.
// De partida: bip ligado, voz desligada. Com a voz ligada, uma fala para pedido novo do salão, do WhatsApp e do iFood, e
// falas variadas quando um pedido fica parado no despacho há mais de 10 min (repete a cada 5 min enquanto houver).
// Os áudios moram em app/audio/pitty com nomes fixos: <base>-1.mp3 até <base>-4.mp3 (variações sorteadas, sem repetir
// a última). Basta pôr o arquivo na pasta e publicar: ele entra sozinho. Fala sem áudio toca o bip, para nunca ficar mudo.
let VOZ_LIGADA = LS.get('st-voz-tv', false);
const PITTY_DIR = 'audio/pitty/', PITTY_MAX = 4, DESP_PARADO_MIN = 10, DESP_REPETE_MIN = 5;
const FALAS = [
  { k: 'salao', base: 'novo-salao', quando: 'Pedido novo do salão' },
  { k: 'whatsapp', base: 'novo-whatsapp', quando: 'Pedido novo do WhatsApp' },
  { k: 'ifood', base: 'novo-ifood', quando: 'Pedido novo do iFood' },
  { k: 'despacho', base: 'despacho', quando: 'Pedido parado no despacho há mais de ' + DESP_PARADO_MIN + ' min (repete a cada ' + DESP_REPETE_MIN + ' min)' }
];
let PITTY_TEM = null, procurandoFalas = null;
function procurarFalas(denovo) {
  if (PITTY_TEM && !denovo) return Promise.resolve(PITTY_TEM);
  if (procurandoFalas) return procurandoFalas;
  const tem = {}; const nomes = FALAS.flatMap(f => Array.from({ length: PITTY_MAX }, (_, i) => f.base + '-' + (i + 1)));
  procurandoFalas = Promise.all(nomes.map(n => fetch(PITTY_DIR + n + '.mp3', { cache: 'no-store', headers: { Range: 'bytes=0-1' } }).then(r => { if (r.ok) tem[n] = true; }).catch(() => {})))
    .then(() => { PITTY_TEM = tem; procurandoFalas = null; return tem; });
  return procurandoFalas;
}
const arquivosFala = k => { const f = FALAS.find(x => x.k === k); return f && PITTY_TEM ? Object.keys(PITTY_TEM).filter(n => n.indexOf(f.base + '-') === 0).sort() : []; };
let filaVoz = [], tocandoVoz = false; const ultimaFala = {};
function falar(k, arquivo) { filaVoz.push([k, arquivo]); if (!tocandoVoz) proximaFala(); }
async function proximaFala() {
  const x = filaVoz.shift(); if (!x) { tocandoVoz = false; return; } tocandoVoz = true;
  const fim = () => setTimeout(proximaFala, 400);
  await procurarFalas(); const arqs = x[1] ? [x[1]] : arquivosFala(x[0]);
  if (!arqs.length) { bip(2); setTimeout(fim, 600); return; } // fala sem áudio: o bip
  let n = arqs[Math.floor(Math.random() * arqs.length)];
  if (arqs.length > 1 && n === ultimaFala[x[0]]) n = arqs[(arqs.indexOf(n) + 1) % arqs.length];
  ultimaFala[x[0]] = n;
  try { const a = new Audio(PITTY_DIR + n + '.mp3'); a.onended = fim; a.onerror = () => { bip(2); fim(); }; await a.play(); } catch (e) { bip(2); fim(); }
}
function botaoVoz() {
  if (VIEW !== 'cozinha' || !somOk()) return '';
  return `<button class="bt-tv ${VOZ_LIGADA ? 'on' : 'mudo'}" data-a="vozTV" title="Voz da Pitty: fala quando chega pedido e quando o despacho fica parado">${ic(VOZ_LIGADA ? 'record_voice_over' : 'voice_over_off')} <span class="tv-est">Voz da </span>Pitty<span class="tv-est">${VOZ_LIGADA ? ': ligada' : ': desligada'}</span></button><button class="bt-tv" data-a="falasPitty" title="Ouvir e testar as falas da Pitty">${ic('play_circle')}</button>`;
}
// os cliques A.vozTV e A.falasPitty ficam na parte 09 (o A nasce na parte 06)
function acaoVozTV() { VOZ_LIGADA = !VOZ_LIGADA; LS.set('st-voz-tv', VOZ_LIGADA); if (VOZ_LIGADA) procurarFalas(true); render(); }
function acaoFalasPitty() {
  procurarFalas(true).then(() => { if (MODAL && MODAL.pitty) pintarModal(); });
  abrirModal({
    pitty: true,
    render: () => `<div class="entre"><h2>${ic('record_voice_over')} Falas da Pitty</h2><button class="bt-ic" data-a="fecharModal">${ic('close')}</button></div>
      <p class="sub">Cada fala toca a gravação da pasta audio/pitty. Sem gravação, toca o bip (nunca fica mudo). Com mais de um arquivo, a Pitty sorteia.</p>
      ${FALAS.map(f => { const arqs = arquivosFala(f.k); return `<div class="passo pitty-f"><div class="entre" style="gap:8px;flex-wrap:wrap"><div><b>${esc(f.quando)}</b><div class="sub">${PITTY_TEM ? (arqs.length ? arqs.map(n => n + '.mp3').join(' · ') : 'sem áudio ainda: toca o bip · grave ' + f.base + '-1.mp3') : 'procurando os áudios…'}</div></div>
        <button class="bt ton" data-a="testaFala" data-c="${f.k}">${ic('play_arrow')} Testar</button></div>
        ${arqs.length > 1 ? `<div class="chips" style="margin-top:6px">${arqs.map(n => `<button class="chip" data-a="testaArq" data-c="${f.k}" data-n="${n}">${ic('play_arrow')} ${esc(n)}</button>`).join('')}</div>` : ''}</div>`; }).join('')}
      <p class="sub">${VOZ_LIGADA ? 'A voz está ligada nesta TV.' : 'A voz está desligada nesta TV: o teste toca mesmo assim.'}</p>`,
    testaFala(d) { falar(d.c); },
    testaArq(d) { falar(d.c, d.n); }
  });
}
// Despacho parado: confere a cada 30 s; fala na hora em que o primeiro passa de 10 min e repete a cada 5 min
let despAvisoEm = 0;
function vigiaDespacho() {
  if (VIEW !== 'cozinha' || !VOZ_LIGADA || !S.cfg) return;
  const painel = PARAMS.get('painel'); if (painel && painel !== 'despacho') return;
  let parados = []; try { parados = despachoLista().filter(x => agora() - (x.t || agora()) > DESP_PARADO_MIN * 60000); } catch (e) { return; }
  if (!parados.length) { despAvisoEm = 0; return; }
  if (agora() - despAvisoEm >= DESP_REPETE_MIN * 60000) { despAvisoEm = agora(); falar('despacho'); }
}
setInterval(vigiaDespacho, 30000);
// Tela sempre ligada na TV da cozinha (um ouvinte só; antes cada entrada somava mais um)
let telaTrava = null, telaOuvindo = false;
async function telaLigada() {
  if (!('wakeLock' in navigator)) return;
  if (!telaOuvindo) { telaOuvindo = true; document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && (!telaTrava || telaTrava.released)) navigator.wakeLock.request('screen').then(w => { telaTrava = w; }).catch(() => {}); }); }
  try { if (!telaTrava || telaTrava.released) telaTrava = await navigator.wakeLock.request('screen'); } catch (e) {}
}

// ================= QR e PIX =================
function desenharQR(el, txt) {
  if (!window.QRCode) { el.innerHTML = '<div class="sub">QR indisponível sem internet</div>'; return; }
  new QRCode(el, { text: txt, width: 520, height: 520, correctLevel: QRCode.CorrectLevel.M });
}
function crc16(s) {
  let crc = 0xFFFF;
  for (let i = 0; i < s.length; i++) { crc ^= s.charCodeAt(i) << 8; for (let j = 0; j < 8; j++) crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) & 0xFFFF : (crc << 1) & 0xFFFF; }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}
function pixCopiaCola(valor, txid) {
  const p = Object.assign({ chave: WA_CASA }, cfg().pix || {}); if (!p.chave) p.chave = WA_CASA;
  const f = (id, v) => id + String(v.length).padStart(2, '0') + v;
  const limpa = (s, n) => norm(s).toUpperCase().replace(/[^A-Z0-9 ]/g, '').slice(0, n) || 'SEU TREM';
  let chave = String(p.chave).trim();
  if (/^\(?\d{2}\)?\s?9?\d{4}-?\d{4}$/.test(chave) && soDig(chave).length >= 10 && soDig(chave).length <= 11) chave = '+55' + soDig(chave);
  else if (/^\d{3}\.?\d{3}\.?\d{3}-?\d{2}$/.test(chave) || /^\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}$/.test(chave)) chave = soDig(chave);
  const mai = f('00', 'br.gov.bcb.pix') + f('01', chave);
  let s = f('00', '01') + f('26', mai) + f('52', '0000') + f('53', '986');
  if (valor > 0) s += f('54', r2(valor).toFixed(2));
  s += f('58', 'BR') + f('59', limpa(p.nome, 25)) + f('60', limpa(p.cidade || 'Belo Horizonte', 15));
  s += f('62', f('05', (txid || '***').replace(/[^A-Za-z0-9]/g, '').slice(0, 25) || '***'));
  s += '6304';
  return s + crc16(s);
}

// ================= InfinitePay (checkout por link) =================
async function criarLinkIP(pedido, total) {
  const handle = (cfg().infiniteTag || 'seutrem').replace(/^\$/, '');
  const body = {
    handle,
    items: [{ quantity: 1, price: Math.round(total * 100), description: `Pedido ${pedido.num} - Seu Trem` }],
    order_nsu: pedido.id,
    redirect_url: `${BQ}v=pago&id=${encodeURIComponent(pedido.id)}`
  };
  if (pedido.cliente) body.customer = { name: pedido.cliente.nome, phone_number: '+' + telWa(pedido.cliente.tel) };
  const r = await fetch('https://api.checkout.infinitepay.io/links', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.url) throw new Error('InfinitePay não gerou o link' + (j.message ? ': ' + j.message : ''));
  return j.url;
}
async function checarIP(q) {
  const handle = (cfg().infiniteTag || 'seutrem').replace(/^\$/, '');
  const r = await fetch('https://api.checkout.infinitepay.io/payment_check', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle, order_nsu: q.order_nsu, transaction_nsu: q.transaction_nsu, slug: q.slug }) });
  return r.json();
}

// ================= equipe e acesso =================
// Acesso total: gerente e sócio (os poderes de cada um serão refinados depois, a pedido de JP em 23/11)
// Sócio gestor do sistema (v22, JP 25/11/2026): "mudanças sensíveis, relatórios, recursos antifraude, essas coisas só
// eu posso modificar, só eu posso ter acesso". Só JP; criar outro gestor pede o código de um gestor. Tem tudo o que o
// sócio tem e, só ele: relatório da noite e conferência do caixa, equipe (funções, códigos, ver os códigos) e dados da loja.
const ACESSO_TOTAL = ['gestor', 'gerente', 'socio'];
const SOCIOS = ['gestor', 'socio'];
const ehGestor = () => !!(S.eu && S.eu.papel === 'gestor');
// Hierarquia da equipe (JP, 23/11): sócio > gerente > chefe de chapa e chefe de fritura (painel da cozinha) > gerente de mesas (app do garçom)
// Barista (v27, JP 29/11/2026): vê só a fila de bebidas pendentes (bebidas e sobremesas), no painel de bebidas
const PAPEIS = [['gestor', 'Sócio gestor do sistema'], ['socio', 'Sócio (acesso total)'], ['gerente', 'Gerente (acesso total)'], ['cozinha', 'Chefe de chapa (cozinha)'], ['fritura', 'Chefe de fritura (cozinha)'], ['barista', 'Barista (bebidas e sobremesas)'], ['garcom', 'Gerente de mesas (garçom)']];
const PAPEIS_COZINHA = ['cozinha', 'fritura'];
const ordemPapel = p => { const i = PAPEIS.findIndex(x => x[0] === p); return i < 0 ? 99 : i; };
function equipeOrdenada() { return (cfg().pessoas || []).slice().sort((a, b) => ordemPapel(a.papel) - ordemPapel(b.papel) || a.nome.localeCompare(b.nome, 'pt-BR')); }
// O código pessoal nunca fica gravado em texto: guarda-se só a impressão (SHA-256).
async function hashPin(pin, loja) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('seutrem:' + (loja || LOJA) + ':' + String(pin).trim()));
  return Array.from(new Uint8Array(b)).map(x => x.toString(16).padStart(2, '0')).join('');
}

// ================= modo de teste (JP, 24/11/2026) =================
// Botão na base, só com código de sócio. Leva para a loja de ensaio (dados separados da loja real), já com o
// sócio cadastrado (o mesmo código) e o cardápio da loja real copiado. Tudo fica com outro ambiente visual
// (faixa listrada, cores roxas) para ficar explícito que é teste. Os links gerados lá (garçom, cozinha, pedido)
// carregam o modo de teste junto.
const LOJA_TESTE = 'ensaio';
const MODO_TESTE = LOJA === LOJA_TESTE || LOJA === 'local';
function faixaTeste() {
  const sair = ['base', 'cozinha', 'pedido'].includes(VIEW);
  return `<div class="faixa-teste">${ic('science')}<span class="t">Modo de teste<span class="d"> · ${DB && DB.modo === 'local' ? 'ensaio neste navegador' : 'loja de ensaio'} · nada aqui vale para a loja real</span></span>${VIEW === 'base' ? `<button data-a="limparTeste" title="Apagar tudo o que ficou de testes anteriores">${ic('cleaning_services')} Limpar teste</button>` : ''}${sair ? `<button data-a="sairTeste">${ic('logout')} Sair do teste</button>` : ''}</div>`;
}
const acaoModoTeste = () => pedirPIN('Entrar no modo de teste', SOCIOS, async (p, pin) => {
  const c = cfg();
  const ida = {
    eu: { id: p.id, nome: p.nome, h: await hashPin(pin, LOJA_TESTE), papel: p.papel },
    cardapio: { extras: Array.isArray(c.extras) ? c.extras : null, fixosCfg: c.fixosCfg || null },
    loja: { nome: c.nome || NOME_CURTO, frase: c.frase || FRASE, mesas: c.mesas || 14, minPrato: c.minPrato || 15, whatsapp: c.whatsapp || '', endereco: c.endereco || '', pix: c.pix || {}, infiniteTag: c.infiniteTag || 'seutrem' }
  };
  try { sessionStorage.setItem('st-teste', JSON.stringify(ida)); } catch (e) {}
  location.href = BASE_URL + '?v=base&loja=' + LOJA_TESTE;
});
const acaoSairTeste = () => { location.href = BASE_URL + '?v=' + (VIEW === 'pedido' || VIEW === 'cozinha' ? VIEW : 'base'); };
// Chegada na loja de ensaio: garante o sócio (mesmo código) e copia o cardápio da loja real
async function chegadaTeste() {
  let ida = null; try { ida = JSON.parse(sessionStorage.getItem('st-teste') || 'null'); sessionStorage.removeItem('st-teste'); } catch (e) {}
  if (!ida || LOJA !== LOJA_TESTE) return;
  await DB.mutate('config', 'main', c => {
    c = c || Object.assign({}, ida.loja, { pessoas: [], noite: novaNoiteObj(), noites: [], seqPedido: 0, criadoEm: agora() });
    c.pessoas = (c.pessoas || []).filter(x => x.id !== ida.eu.id).concat({ id: ida.eu.id, nome: ida.eu.nome, h: ida.eu.h, papel: ida.eu.papel === 'gestor' ? 'gestor' : 'socio' });
    c.extras = ida.cardapio.extras; c.fixosCfg = ida.cardapio.fixosCfg;
    c.logLoja = [{ t: agora(), quem: ida.eu.nome, o: 'entrou no modo de teste (cardápio copiado da loja real)' }].concat(c.logLoja || []).slice(0, 100);
    return c;
  });
  LS.set('st-eu-' + LOJA + '-base', { id: ida.eu.id });
  const n = await limparLojaTeste();
  toast('Modo de teste limpo e pronto' + (n ? ` (${n} registros antigos apagados)` : '') + ': cardápio da loja real copiado');
}
// v24 (JP, 27/11/2026): "quero o painel de teste sempre limpo e pronto para testes novos". Toda entrada no modo de
// teste apaga o que ficou de testes anteriores (mesas, cards da TV, pedidos, vendas, consumo, conferências, jornada,
// compras, clientes e fretes) e zera a numeração dos pedidos. Fica só o que faz a loja funcionar: equipe e cardápio.
// Só roda na loja de ensaio; a loja real nunca passa por aqui.
const COLS_TESTE = ['mesas', 'cards', 'delivery', 'vendas', 'consumo', 'conferencias', 'jornada', 'compras', 'listacfg', 'resumos', 'clientes', 'fretes', 'comprovantes', 'ranking', 'relatos', 'freelas', 'escalas'];
async function limparLojaTeste() {
  if (!MODO_TESTE || LOJA === 'st1') return 0;
  let n = 0;
  for (const c of COLS_TESTE) {
    const docs = await lerUmaVez(c).catch(() => []);
    for (let i = 0; i < docs.length; i += 400) { await DB.batch(docs.slice(i, i + 400).map(d => ({ op: 'del', c, id: d.id }))); }
    n += docs.length;
  }
  await DB.mutate('config', 'main', c => { if (c) { c.seqPedido = 0; c.noite = novaNoiteObj(); } return c; });
  return n;
}
const acaoLimparTeste = () => {
  if (!confirm('Limpar o teste? Apaga mesas, cards, pedidos e vendas da loja de ensaio. A loja real não é tocada.')) return;
  return limparLojaTeste().then(n => toast(n ? `Teste limpo: ${n} registros apagados` : 'O teste já estava limpo'));
};
async function pessoaPorPin(pin, papeis) {
  if (!pin) return null;
  const h = await hashPin(pin);
  return (cfg().pessoas || []).find(p => (p.h === h || (p.pin != null && String(p.pin) === String(pin))) && (!papeis || papeis.includes(p.papel)));
}
function carregarEu() {
  const e = LS.get('st-eu-' + LOJA + '-' + VIEW, null);
  if (!e || !S.cfg) return null;
  const p = (cfg().pessoas || []).find(x => x.id === e.id);
  if (!p) return null;
  if (VIEW === 'garcom' && e.token !== (cfg().noite || {}).token) return null;
  return p;
}
function quem() { return (S.eu && S.eu.nome) || 'sistema'; }
function logLinha(o) { return { t: agora(), quem: quem(), o }; }

// ================= cards de produção =================
function cardInicio(c) { return c.status === 'espera' ? c.liberaEm : (c.inicio || c.criadoEm); }
function emFila(c) { return c.status === 'fila' || c.status === 'aguardando' || (c.status === 'espera' && c.liberaEm <= agora()); }
// O bar só vê o pedido de 1º cliente depois do pagamento confirmado; a cozinha vê o card cinza.
function filaDe(setor) { return S.cards.filter(c => c.setor === setor && emFila(c) && !(setor === 'bar' && c.status === 'aguardando')).sort((a, b) => ordemDe(a) - ordemDe(b)); }
function ordemDe(c) { return c.status === 'espera' ? c.liberaEm : c.ordem; }
function corCoz(m) { return m < 20 ? 'verde' : m < 30 ? 'amarelo' : m < 35 ? 'laranja' : 'vermelho'; }
function corBar(m) { return m < 5 ? 'verde' : m < 10 ? 'amarelo' : 'vermelho'; }
// Escolha do prato como a TV mostra (v26, JP 28/11/2026: no FOC, "Meio a meio" sai TRADICIONAL na linha de produção)
function detTV(p) {
  const m = p.cod && P[p.cod] && P[p.cod].tvEscolha; const e = p.esc || '';
  if (!m || !m[e] || !p.det) return p.det;
  return String(p.det).split(' · ').map(x => x === e ? m[e] : x).join(' · ');
}
// filtro (v26): só algumas partes do item (ex.: o doce do combo segurado vai depois, a bebida vai agora)
function blocosDe(itens, setor, filtro) {
  return itens.map(it => {
    const ps = (it.partes || []).filter(p => p.setor === setor && (!filtro || filtro(p, it)));
    if (!ps.length) return null;
    return {
      item: it.uid, combo: it.combo ? it.nome : null, comboAb: it.combo ? (it.comboAb || '') : '',
      linhas: ps.map(p => ({ nome: p.nome, ab: p.ab || '', alergia: p.alergia || '', troca: trocasParte(p), trocas: [...(p.adds || []).map(a => '+ ' + a.nome), detTV(p), p.obs].filter(Boolean), grupo: p.grupo || 0, chapa: p.chapa || null, discos: p.discos || 0, cod: p.cod || null, fritas: p.fritas || null, esc: p.esc || p.det || '', adds: (p.adds || []).map(a => a.cod), partir: !!p.partir, viagem: !!p.viagem, bebida: !!p.bebida }))
    };
  }).filter(Boolean);
}
function cardNovo(setor, itens, o, filtro) {
  const t = agora();
  const c = Object.assign({ id: uid(), setor, origem: 'salao', marca: 'st', ref: '', refId: '', criadoEm: t, inicio: t, ordem: t, status: 'fila', blocos: blocosDe(itens, setor, filtro), por: quem(), noiteId: noiteId() }, o);
  // Produto do Lado B no card: a etiqueta vai para a TV, venha do salão, do WhatsApp ou do iFood (JP, 29/11/2026)
  if (itens.some(it => c.blocos.some(b => b.item === it.uid) && temLadoB(it))) c.marca = 'ladob';
  return c;
}
function temLadoB(it) { return [it.cod].concat((it.partes || []).map(p => p.cod)).some(k => P[k] && P[k].marca === 'ladob'); }
async function marcarFeito(id) {
  const c = S.cards.find(x => x.id === id); if (!c) return;
  // Prompt 3B, item 5 (R61): FEITO grava por transação (mudaDoc): sai da fila na hora, mesmo com o canal ao vivo caído
  const t = agora(), eu = quem(), antes = c.status;
  await mudaDoc('cards', id, { status: 'feito', feitoEm: t, feitoPor: eu });
  toast((c.ref || 'Card') + ' feito', () => mudaDoc('cards', id, { status: antes, feitoEm: null }));
  // v47 (JP, 12/12/2026): o FEITO não junta mais sozinho o que chegou: quem produz toca ADICIONAR no painel
  if (c.origem === 'whatsapp' && c.setor === 'cozinha') {
    const resta = S.cards.filter(x => x.refId === c.refId && x.setor === 'cozinha' && x.id !== id && x.status !== 'feito');
    if (!resta.length) DB.mutate('delivery', c.refId, d => { if (!d) return undefined; if (d.status === 'preparo') d.status = 'pronto'; d.prontoEm = agora(); return d; });
  }
}
async function confirmarPagamento(deliveryId, forma) {
  const d = S.delivery.find(x => x.id === deliveryId);
  await DB.mutate('delivery', deliveryId, x => {
    if (!x) return undefined;
    x.pg = Object.assign({}, x.pg, { confirmado: true, por: quem(), em: agora(), forma: forma || (x.pg && x.pg.forma) || (x.pagamento === 'pix' ? 'PIX' : 'Cartão') });
    if (x.status === 'pagamento') x.status = x.prontoEm ? 'pronto' : 'preparo';
    return x;
  });
  const ops = S.cards.filter(c => c.refId === deliveryId && (c.status === 'aguardando' || c.pgPendente)).map(c => ({ op: 'update', c: 'cards', id: c.id, data: c.status === 'aguardando' ? { status: 'fila', inicio: agora(), pgPendente: false } : { pgPendente: false } }));
  if (ops.length) await DB.batch(ops);
  toast('Pagamento confirmado' + (d ? ' · pedido ' + d.num : ''));
}

// ================= montar item (modal de escolhas) =================
function grupoDe(t) { return { burguer: 0, quesadilla: 1, espeto: 2, sobremesaFamilia: 3 }[t] || 0; }
function addsObj(cods) { return (cods || []).map(c => ({ cod: c, nome: P[c].nome, preco: P[c].preco })); }
function parteBurg(b, s, g) {
  const adds = addsObj(s.adds);
  // partir (v26, JP 27/11/2026): o burguer sai partido ao meio; vai em destaque na TV e no despacho
  return Object.assign({ cod: b.cod, nome: b.nome, ab: b.ab || '', gl: ('pao ' + (b.gl || '')).trim(), setor: 'cozinha', chapa: 'burguer', discos: (b.discos || 1) + adds.filter(a => P[a.cod].disco).length, adds, obs: s.obs || '', grupo: g || 0 }, s.partir ? { partir: true } : {});
}
// Pedido sem glúten (alergia): tudo o que tem glúten entra no alerta (JP, 23 e 24/11/2026). A isca de shimeji empanada
// vai só no fubá, o onion ring sai, o pão brioche e a tortilha da quesadilla são de trigo. Toda parte da cozinha do item
// ganha o aviso, em vermelho na TV. Quando a ficha técnica existir, os ingredientes com glúten virão dela.
const TXT_GL = { isca: 'ISCA SÓ NO FUBÁ', onion: 'SEM ONION RINGS', trigo: 'TORTILHA DE TRIGO', oniprato: 'ONION RINGS TÊM GLÚTEN' };
function glutenNoItem(p) { return p.setor === 'cozinha'; }
function textosGluten(pt) {
  const t = [];
  String(pt.gl || '').split(' ').filter(Boolean).forEach(k => {
    if (k === 'pao') t.push((pt.adds || []).some(a => a.cod === 73) ? 'PÃO SEM GLÚTEN' : 'PÃO BRIOCHE TEM TRIGO');
    else if (TXT_GL[k]) t.push(TXT_GL[k]);
  });
  if ((pt.adds || []).some(a => a.cod === 64)) t.push('ADICIONAL ONION TEM GLÚTEN');
  return t;
}
function aplicarGluten(partes) {
  partes.forEach(pt => { if (pt.setor === 'cozinha') { const t = textosGluten(pt); pt.alergia = 'ALERGIA GLÚTEN' + (t.length ? ': ' + t.join(' · ') : ''); } });
}
// Bebida com opções (sabor, destilado, tamanho): preço e abreviação somam as escolhas. Ex.: BELO GIN PIT.
function opsEscolhidas(p, MI) { return (p.grupos || []).map((g, i) => g.ops[MI.ops[i]]).filter(Boolean); }
function temMix(p, MI) { return opsEscolhidas(p, MI).some(o => /^mix$/i.test(o.n)); }
function bebidaCombo(c, MI) {
  const sab = MI.sabor ? ' · ' + MI.sabor : '';
  if (c.bebida === 'sucoRefri') return (MI.bebTipo || 'Suco 500 ml') + sab;
  if (c.bebida === 'soda') return 'Soda italiana' + sab;
  if (c.bebida === 'cerveja') return 'Cerveja' + sab;
  return 'Drink da casa' + sab;
}
function rotuloCombo(c) { return { sucoRefri: 'combo', soda: 'combo soda', cerveja: 'combo cerveja', drink: 'combo drink' }[c.bebida] || 'combo'; }
// Bebida do combo escolhida por toque da lista da base (v10); sem ela (itens antigos), vale o texto de antes
function bebidaDoCombo(c, MI) {
  const b = MI.cbCod && P[MI.cbCod];
  if (!b) return { nome: bebidaCombo(c, MI), ab: '', mais: 0 };
  return descBebida(b, MI.cbOps, MI.cbMix);
}
function partesCombo(c, MI) {
  const b = bebidaDoCombo(c, MI);
  // v26 (JP, 28/11/2026): dentro do combo, cada parte aceita o detalhe por texto (ex.: o drink com pouco açúcar)
  return [
    { nome: 'Fritas (combo)', ab: 'FRI 100g', fritas: 'P', setor: 'cozinha', adds: [], grupo: 1, obs: (MI.cbObsF || '').trim() },
    { nome: MI.doce || 'Super brownie', setor: 'bar', adds: [], grupo: 1 },
    { cod: MI.cbCod || null, nome: b.nome, ab: b.ab, setor: 'bar', adds: [], grupo: 1, bebida: true, obs: (MI.cbObs || '').trim() }
  ];
}
function novoMI(p) {
  const MI = { p, sel: [], combo: null, doce: null, bebTipo: null, sabor: '', obs: '', escolha: null, preco: null, ops: {}, mix: [], cbCod: null, cbOps: {}, cbMix: [], cbObs: '', cbObsF: '', semGluten: false, viagem: false, delivery: false, avulsos: [], meia: false, extras: [], fixObs: {} };
  (p.grupos || []).forEach((g, i) => { if (/tamanho/i.test(g.t)) MI.ops[i] = 0; });
  const n = p.tipo === 'comboMesa' ? p.partes.length : 1;
  for (let i = 0; i < n; i++) MI.sel.push({ burg: p.tipo === 'burguer' ? p.cod : null, quesa: null, adds: [], obs: '' });
  if (p.tipo === 'comboBurguer') { MI.combo = p.cod; autoBebCombo(MI); }
  if (p.tipo === 'comboFixo') MI.sel = [{ adds: [], obs: '' }];
  return MI;
}
// Combo com uma bebida só na lista (ex.: soda italiana): já vem marcada e o cliente escolhe só o sabor
function escolherBebCombo(MI, c) {
  if (MI.cbCod === c) return;
  MI.cbCod = c; MI.cbOps = {}; MI.cbMix = [];
  const b = P[c]; ((b && b.grupos) || []).forEach((g, i) => { if (/tamanho/i.test(g.t)) MI.cbOps[i] = 0; });
}
function autoBebCombo(MI) { if (!MI.combo) return; const l = bebidasDoCombo(P[MI.combo].bebida); if (l.length === 1) escolherBebCombo(MI, l[0].cod); }
function faltaMI(MI) {
  const p = MI.p, f = [];
  if (p.tipo === 'comboBurguer' && !MI.sel[0].burg) f.push('o burguer');
  if (p.tipo === 'comboMesa') p.partes.forEach((d, i) => { if (d.t === 'burguer' && !MI.sel[i].burg) f.push('o burguer ' + (i + 1)); if (d.t === 'quesadilla' && !MI.sel[i].quesa) f.push('a quesadilla'); });
  (MI.extras || []).forEach((x, k) => { if (!x.burg) f.push('o hambúrguer extra ' + (k + 1)); });
  if (MI.combo) {
    if (!MI.doce) f.push('o doce do combo');
    if (!MI.cbCod) f.push('a bebida do combo'); else f.push(...faltaBebida(P[MI.cbCod], MI.cbOps, MI.cbMix));
  }
  if (p.escolha && !MI.escolha) f.push(p.escolha.titulo.toLowerCase());
  if (p.precoLivre && !(MI.preco >= p.precoLivre[0])) f.push('o preço do drink');
  if (p.tipo === 'bebida') f.push(...faltaBebida(p, MI.ops, MI.mix));
  return f;
}
function montarItem(MI) {
  const p = MI.p; const partes = []; let base = (MI.delivery && p.precoDelivery) || p.preco, acresc = 0, nome = p.nome, combo = false, comboAb = '';
  if (p.tipo === 'burguer') {
    partes.push(parteBurg(p, MI.sel[0], 0));
    if (MI.combo) { const c = P[MI.combo]; base += c.preco; acresc += bebidaDoCombo(c, MI).mais; combo = true; comboAb = c.ab || ''; nome = p.nome + ' + ' + rotuloCombo(c); partes.push(...partesCombo(c, MI)); }
  } else if (p.tipo === 'comboBurguer') {
    const b = P[MI.sel[0].burg]; base = b.preco + p.preco; acresc += bebidaDoCombo(p, MI).mais; combo = true; comboAb = p.ab || ''; nome = b.nome + ' + ' + rotuloCombo(p);
    partes.push(parteBurg(b, MI.sel[0], 0), ...partesCombo(p, MI));
  } else if (p.tipo === 'comboMesa') {
    combo = p.partes.length > 1; comboAb = p.ab || '';
    p.partes.forEach((d, i) => {
      const s = MI.sel[i], g = grupoDe(d.t);
      if (d.t === 'burguer') { const b = P[s.burg]; if (!p.semPremium) acresc += (C.ACRESCIMO_COMBO_MESA[b.cod] || 0); partes.push(parteBurg(b, s, g)); }
      else if (d.t === 'quesadilla') partes.push({ nome: 'Quesadilla ' + s.quesa, ab: (C.AB_QUESA || {})[s.quesa] || '', gl: 'trigo', setor: 'cozinha', chapa: 'quesadilla', adds: [], det: 'sem fritas', obs: s.obs || '', grupo: g });
      else if (d.t === 'espeto') partes.push({ nome: 'Espetinho', ab: 'E1', gl: 'isca', setor: 'cozinha', chapa: 'cogumelo', adds: addsObj(s.adds), espeto: true, det: 'sem fritas', obs: s.obs || '', grupo: g });
      else if (d.t === 'sobremesaFamilia') partes.push({ nome: 'Sobremesa brownie & açaí', setor: 'bar', adds: [], grupo: g });
    });
    // v26 (JP, 28/11/2026): hambúrguer extra dentro do Combo Família, R$ 38 cada (sem CTB e Bitrem)
    (MI.extras || []).forEach(x => { if (!x.burg || !P[x.burg]) return; acresc += p.extraBurguer || 38; partes.push(Object.assign(parteBurg(P[x.burg], x, 0), { extra: true })); });
    if ((MI.extras || []).length) nome = p.nome + ' + ' + MI.extras.length + (MI.extras.length > 1 ? ' hambúrgueres extras' : ' hambúrguer extra');
    if (!combo) nome = p.nome.replace('(combo da mesa)', '').trim() + (partes[0] && p.partes[0].t === 'burguer' ? ': ' + partes[0].nome : partes[0] && p.partes[0].t === 'quesadilla' ? ': ' + partes[0].nome.replace('Quesadilla ', '') : '') + ' (combo da mesa)';
  } else if (p.tipo === 'comboFixo') {
    combo = true; comboAb = p.ab || '';
    p.fixas.forEach((x, i) => partes.push(Object.assign({ cod: x.cod || null, fritas: x.fritas || null, nome: x.nome, ab: x.ab || '', gl: x.gl || '', setor: x.setor, chapa: x.chapa || null, discos: x.chapa === 'burguer' ? 1 : 0, adds: x.burguer ? addsObj(MI.sel[0].adds) : [], obs: x.burguer ? MI.sel[0].obs : String((MI.fixObs || {})[i] || '').trim(), grupo: i }, x.burguer && MI.sel[0].partir ? { partir: true } : {})));
  } else if (p.tipo === 'bebida') {
    if (p.precoLivre) base = +MI.preco;
    const d = descBebida(p, MI.ops, MI.mix);
    base += d.mais;
    nome = MI.sabor ? d.nome + ' · ' + MI.sabor : d.nome;
    partes.push({ cod: p.cod, nome, ab: d.ab, setor: 'bar', adds: [], obs: MI.obs || '', bebida: true });
  } else {
    const abE = p.abEscolha && MI.escolha && p.abEscolha[MI.escolha];
    const meia = !!(MI.meia && p.tipo === 'aperitivo');
    if (meia) { base = r2(base / 2); nome = p.nome + ' (meia porção)'; }
    const pt = { cod: p.cod, esc: MI.escolha || '', nome: p.nome, ab: abE || p.ab || '', gl: (p.glEscolha && MI.escolha && p.glEscolha[MI.escolha]) || p.gl || '', setor: p.setor, chapa: p.chapa || null, discos: 0, adds: addsObj(MI.sel[0].adds), espeto: !!p.espeto, det: [abE ? '' : (MI.escolha || ''), meia ? 'MEIA PORÇÃO' : ''].filter(Boolean).join(' · '), obs: MI.sel[0].obs || MI.obs || '' };
    if (meia) { pt.meia = true; if (p.fritas) pt.fritas = { G: 'M', M: 'P', P: 'P' }[p.fritas] || p.fritas; }
    partes.push(pt);
  }
  if (MI.semGluten) aplicarGluten(partes);
  if (MI.viagem) partes.forEach(pt => { pt.viagem = true; }); // v50: a cozinha e o bar já embalam
  return { uid: uid(), cod: p.cod, nome, base: r2(base), acresc, combo, comboAb, partes, tipo: p.tipo, sel: false, comPrato: false, enviado: false, cards: [], por: quem(), ts: agora() };
}

// ================= modal =================
let MODAL = null; // { render: fn -> html, ...estado }
// v39 (JP, 05/12/2026, iPhone): "não reconhece meus toques na tela de conta, está reconhecendo na tela de trás". Com a
// janela aberta e o teclado subindo, a tela de trás repintava e rolava (window.scrollTo) e o iPhone passava a acertar o
// toque fora do lugar. Agora: (1) a tela de trás fica presa (body fixo na posição em que estava) enquanto a janela está
// aberta; (2) fora da TV, a tela de trás não repinta com a janela aberta: repinta uma vez ao fechar (FUNDO_PEND).
let ROLAGEM_PRESA = null, FUNDO_PEND = false;
const prendeFundo = () => VIEW !== 'cozinha';
function prenderRolagem() {
  if (ROLAGEM_PRESA != null || !prendeFundo()) return; ROLAGEM_PRESA = window.scrollY || 0;
  const b = document.body.style; b.position = 'fixed'; b.top = -ROLAGEM_PRESA + 'px'; b.left = '0'; b.right = '0'; b.width = '100%';
}
function soltarRolagem() {
  if (ROLAGEM_PRESA == null) return; const y = ROLAGEM_PRESA; ROLAGEM_PRESA = null;
  const b = document.body.style; b.position = ''; b.top = ''; b.left = ''; b.right = ''; b.width = ''; window.scrollTo(0, y);
}
let NMODAL = 0;
function abrirModal(m) { m._n = ++NMODAL; MODAL = m; document.documentElement.classList.add('com-modal'); prenderRolagem(); pintarModal(); }
function fecharModal() {
  if (MODAL) fechouEm = agora(); MODAL = null; clearTimeout(timerModal); $('#modal').innerHTML = ''; document.documentElement.classList.remove('com-modal'); soltarRolagem();
  if (FUNDO_PEND) { FUNDO_PEND = false; SUJO = true; render(); }
}
// v40 (JP, 07/12/2026, iPhone): "não consigo clicar no botão de registrar pagamento", "a tela inteira congelava". Na noite
// cheia, cada pedido, item feito ou mesa mexida repintava a janela da conta inteira: o QR do PIX era gerado de novo (pesado
// no iPhone) e o botão era trocado por outro no meio do toque, que se perdia. Agora: (1) pintura vinda dos dados espera o
// dedo sair da tela e a rolagem parar; (2) só o miolo da janela se troca (a rolagem continua onde estava); (3) o QR já
// desenhado é reaproveitado quando o PIX não mudou; (4) desenho igual não mexe em nada.
// v47: se o iPhone não avisa que o dedo saiu (o botão tocado foi trocado no meio), o toque caduca em 3 s
let TOQUE_MODAL = false, TOQUE_EM = 0, TOQUE_ATE = 0, ROLOU_EM = 0, timerModal = null;
const dentroModal = e => !!(e.target && e.target.closest && e.target.closest('#modal'));
['touchstart', 'pointerdown'].forEach(t => document.addEventListener(t, e => { if (dentroModal(e)) { TOQUE_MODAL = true; TOQUE_EM = agora(); } }, { capture: true, passive: true }));
['touchend', 'touchcancel', 'pointerup', 'pointercancel'].forEach(t => document.addEventListener(t, () => { if (TOQUE_MODAL) { TOQUE_MODAL = false; TOQUE_ATE = agora() + 500; } }, { capture: true, passive: true }));
document.addEventListener('scroll', e => { if (dentroModal(e)) ROLOU_EM = agora(); }, { capture: true, passive: true });
// v47: com o atalho da tela de início, o teclado que fecha deixa a página deslocada e o toque cai fora do botão: volta ao lugar
document.addEventListener('focusout', () => setTimeout(() => { const a = document.activeElement; if (ROLAGEM_PRESA == null || (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))) return; window.scrollTo(0, 0); }, 120), true);
const modalOcupado = () => (TOQUE_MODAL && agora() - TOQUE_EM < 3000) || agora() < TOQUE_ATE || agora() - ROLOU_EM < 450;
// soSeMudou: pintura vinda de uma mudança de dados; só troca a janela se o desenho mudou e ninguém está tocando nela
function pintarModal(soSeMudou) {
  if (!MODAL) return;
  const cx = $('#modal .caixa'), mesma = !!(cx && +cx.dataset.n === MODAL._n);
  if (soSeMudou && mesma && modalOcupado()) { clearTimeout(timerModal); timerModal = setTimeout(() => pintarModal(true), 300); return; }
  const corpo = MODAL.render();
  if (mesma && corpo === MODAL._ult) return;
  MODAL._ult = corpo;
  const a = document.activeElement; let foco = null;
  if (a && a.id && $('#modal').contains(a)) foco = { id: a.id, s: a.selectionStart, e: a.selectionEnd };
  const qrs = {}; if (mesma) cx.querySelectorAll('[data-qr]').forEach(el => { if (el.dataset.feito === el.dataset.qr && el.firstChild) qrs[el.dataset.qr] = [...el.childNodes]; });
  const cls = 'caixa' + (MODAL.largo ? ' largo' : '');
  if (mesma) { const sc = cx.scrollTop; cx.className = cls; cx.innerHTML = corpo; cx.scrollTop = sc; }
  else $('#modal').innerHTML = `<div class="fundo" data-a="fundoModal"><div class="${cls}" data-n="${MODAL._n}">${corpo}</div></div>`;
  if (foco) { const el = document.getElementById(foco.id); if (el) { el.focus({ preventScroll: true }); try { el.setSelectionRange(foco.s, foco.e); } catch (e) {} } }
  else if (MODAL.foco) { const el = document.getElementById(MODAL.foco); MODAL.foco = null; if (el) el.focus(); }
  document.querySelectorAll('#modal [data-qr]').forEach(el => {
    const v = qrs[el.dataset.qr]; if (v) { el.append(...v); delete qrs[el.dataset.qr]; } else { el.innerHTML = ''; desenharQR(el, el.dataset.qr); }
    el.dataset.feito = el.dataset.qr;
  });
}
function pedirPIN(titulo, papeis, cb) {
  F.pinM = '';
  abrirModal({
    foco: 'pinM',
    render: () => `<h2>${esc(titulo)}</h2><p class="sub">Digite o código de 4 números de quem autoriza. Fica registrado com nome e hora.</p>
      <div class="campo">${inputPin('pinM', 'okPin')}</div>
      <div class="linha"><button class="bt" data-a="fecharModal">Cancelar</button><button class="bt pri" data-a="okPin">Confirmar</button></div>`,
    async okPin() { const pin = F.pinM; const p = await pessoaPorPin(pin, papeis); F.pinM = ''; if (!p) { toast('Código não confere'); pintarModal(); return; } fecharModal(); return cb(p, pin); }
  });
}
// Campo do código pessoal: texto mascarado (não é campo de senha), para o navegador não guardar nem preencher sozinho
// o código de quem autorizou da última vez (aconteceu na noite teste de 23/11 com o código de sócio).
function inputPin(id, enter, st, extra) {
  return `<input id="${id}" class="inp pin" style="${st || ''}" data-f="${id}" inputmode="numeric" maxlength="6" type="text" name="c${uid()}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" data-lpignore="true" data-1p-ignore value="${esc(F[id] || '')}" data-enter="${enter}" ${extra || ''}>`;
}
// Pede o código do gerente/sócio e um motivo (antifraude)
const MOTIVOS = ['Cliente desistiu', 'Lançado errado', 'Aberta por engano', 'Saiu errado da cozinha', 'Cortesia da casa', 'Outro'];
function pedirAutorizacao(titulo, cb, motivos) {
  F.pinM = ''; F.motivoM = ''; let motivo = null; const lista = motivos || MOTIVOS;
  abrirModal({
    foco: 'pinM',
    render: () => `<h2>${esc(titulo)}</h2><p class="sub">Só gerente ou sócio. Fica registrado quem pediu, quem autorizou, o motivo e a hora, e aparece na conferência da noite.</p>
      <div class="chips" style="margin-bottom:10px">${lista.map(m => `<button class="chip ${motivo === m ? 'on' : ''}" data-a="mot" data-c="${m}">${m}</button>`).join('')}</div>
      ${motivo === 'Outro' ? `<input id="motivoM" class="inp" style="margin-bottom:10px" data-f="motivoM" placeholder="Qual o motivo?" value="${esc(F.motivoM)}">` : ''}
      <div class="campo"><label for="pinM">Código do gerente ou sócio</label>${inputPin('pinM', 'okA')}</div>
      <div class="linha"><button class="bt" data-a="fecharModal">Voltar</button><button class="bt verm pri" data-a="okA">Autorizar</button></div>`,
    mot(d) { motivo = d.c; pintarModal(); },
    async okA() {
      const m = motivo === 'Outro' ? (F.motivoM || '').trim() : motivo;
      if (!m) { toast('Escolha o motivo'); return; }
      const p = await pessoaPorPin(F.pinM, ACESSO_TOTAL);
      F.pinM = '';
      if (!p) { toast('Código não confere'); pintarModal(); return; }
      fecharModal(); return cb(p, m);
    }
  });
}

// Modal de escolha do item (garçom, base e cliente)
function modalItem(p, onAdd, opts) {
  opts = opts || {};
  const MI = novoMI(p);
  MI.delivery = !!opts.delivery; // o link do cliente leva sempre o preço do cardápio físico (JP, 30/11/2026)
  if (opts.q) preencherOps(p, MI, opts.q);
  // bebida com sabor (soda, suco, drinks): quantas e a escolha de cada uma (etapa 4.2)
  const porUn = !opts.umSo && bebidaPorUnidade(p); if (opts.umSo && p.precoLivre) MI.preco = p.precoLivre[0];
  MI.qtd = porUn ? Math.max(1, opts.qtd || 1) : 1; MI.feitos = []; MI.feitosMI = [];
  abrirModal({
    MI, foco: p.pedeSabor ? 'saborMI' : null,
    render() {
      const falta = faltaMI(MI);
      const it = falta.length ? null : montarItem(MI);
      let h;
      if (opts.cliente) {
        const k = catK(p.cat); const inc = inclusosDe(p);
        h = `<div class="md-hero${p.foto ? ' foto' : ''}" style="background:${k.bg};color:${k.cor}">${p.foto ? `<img src="${esc(p.foto)}" alt="">` : ic(icProd(p))}<button class="bt-ic md-x" data-a="fecharModal">${ic('close')}</button>${p.selo ? `<span class="selo">${esc(p.selo)}</span>` : ''}</div>
          <h2 style="margin-top:14px">${esc(p.nome)}</h2>${p.desc ? `<p class="md-desc">${esc(p.desc)}</p>` : ''}${glLinkHtml(p, true)}${avisoFaltaHtml(p.cod)}
          ${inc ? htmlInclusos(inc, true) : ''}${p.economia ? `<div class="pc-eco" style="margin:6px 0 4px">${esc(p.economia)}</div>` : ''}`;
      } else {
        h = `<div class="entre"><h2><span class="cod">${p.cod}</span> ${esc(p.nome)}</h2><button class="bt-ic" data-a="fecharModal">${ic('close')}</button></div>`;
        if (p.desc) h += `<p class="sub">${esc(p.desc)}</p>`;
        h += avisoFaltaHtml(p.cod);
      }
      const chipsAdds = (i, espeto, burg) => {
        const lista = ADICIONAIS.filter(a => burg || (a.cod !== 72 && a.cod !== 73));
        // v26 (JP, 27/11/2026): pedir o burguer partido ao meio na hora de lançar (não aparece para o cliente do link)
        return (burg && !opts.cliente ? `<div class="chips" style="margin-top:4px"><button class="chip ${MI.sel[i].partir ? 'on' : ''}" data-a="miPartir" data-i="${i}">${ic(MI.sel[i].partir ? 'check_box' : 'check_box_outline_blank')} Partir ao meio</button></div>` : '') + `<div class="sub" style="margin:8px 0 6px">Adicionais ${espeto ? '(no espeto: 3 por R$ 10)' : '(2 por R$ 10 · 3 por R$ 12)'}</div><div class="chips">` +
          lista.map(a => `<button class="chip ${MI.sel[i].adds.includes(a.cod) ? 'on' : ''}" data-a="miAdd" data-i="${i}" data-c="${a.cod}">${esc(a.nome)} <span class="sub">${Rc(a.preco)}</span></button>`).join('') + '</div>' +
          `<input id="obsMI${i}" class="inp" style="margin-top:8px" placeholder="Troca ou observação (ex.: sem cebola)" data-f="obsMI${i}" data-mi="${i}" value="${esc(MI.sel[i].obs)}">`;
      };
      const escolheBurg = (i) => `<div class="chips">` + BURGUERS.filter(b => !(opts.cliente && esgotado(b.cod)) && !(p.semPremium && C.ACRESCIMO_COMBO_MESA[b.cod])).map(b => `<button class="chip ${MI.sel[i].burg === b.cod ? 'on' : ''}" data-a="miBurg" data-i="${i}" data-c="${b.cod}"><b>${b.cod}</b> ${esc(b.nome)}${opts.comboMesa && C.ACRESCIMO_COMBO_MESA[b.cod] ? ' <span class="sub">+ ' + Rc(C.ACRESCIMO_COMBO_MESA[b.cod]) + '</span>' : ''}</button>`).join('') + '</div>';
      if (p.tipo === 'burguer' || p.tipo === 'comboBurguer') {
        if (p.tipo === 'comboBurguer') h += `<div class="passo ${MI.sel[0].burg ? '' : 'falta'}"><div class="pt">${ic('lunch_dining')} Qual burguer?</div>${escolheBurg(0)}</div>`;
        if (p.tipo === 'burguer') {
          // o burguer do Lado B fica fora dos combos da casa (só o acompanhamento avulso)
          const comCombo = p.marca !== 'ladob';
          h += `<div class="passo"><div class="pt">${ic('fastfood')} ${comCombo ? 'Completar com o combo?' : 'Acompanhamento'}</div>` + (comCombo ? `<div class="combo-ops">
            <button class="combo-op ${MI.combo === null ? 'on' : ''}" data-a="miCombo" data-c=""><b>Só o burguer</b><small>sem combo</small></button>` +
            [30, 31, 32, 33].map(c => { const pc = P[c]; return `<button class="combo-op ${MI.combo === c ? 'on' : ''}" data-a="miCombo" data-c="${c}"><b>+ ${R(pc.preco)}</b>${htmlInclusos(inclusoCombo(pc))}${pc.economia ? `<small class="eco">${esc(pc.economia.split('·').pop().trim())}</small>` : ''}</button>`; }).join('') + '</div>' : '') +
            (MI.combo === null ? `<div class="avulsos"><span class="sub">${comCombo ? 'Ou só o acompanhamento, avulso:' : 'Avulso:'}</span>${[81, 82].filter(c => P[c] && ativo(P[c])).map(c => `<button class="chip ${MI.avulsos.includes(c) ? 'on' : ''}" data-a="miAvulso" data-c="${c}">${ic(MI.avulsos.includes(c) ? 'check' : 'add')} ${esc(P[c].nome.replace(' (acompanha)', ''))} <span class="sub">${Rc(P[c].preco)}</span></button>`).join('')}</div>` : '') + '</div>';
        }
        if (MI.combo) {
          const c = P[MI.combo];
          // Tudo por toque (JP, 24/11/2026): doce, bebida da lista da base e as escolhas da bebida (sabor, destilado, Mix)
          const bebs = bebidasDoCombo(c.bebida).filter(x => !(opts.cliente && esgotado(x.cod)));
          const b1 = MI.cbCod && P[MI.cbCod];
          h += `<div class="passo ${MI.doce ? '' : 'falta'}"><div class="pt">${ic('cake')} Qual o doce do combo?</div><div class="chips">${C.DOCES.filter(d => !(opts.cliente && C.itens.some(x => x.nome === d && esgotado(x.cod)))).map(d => `<button class="chip ${MI.doce === d ? 'on' : ''}" data-a="miDoce" data-c="${esc(d)}">${esc(d)}</button>`).join('')}</div></div>`;
          h += `<div class="passo ${b1 ? '' : 'falta'}"><div class="pt">${ic('local_bar')} ${c.bebida === 'drink' ? 'Qual drink?' : c.bebida === 'cerveja' ? 'Qual cerveja?' : c.bebida === 'soda' ? 'A bebida do combo' : 'Qual a bebida do combo?'}</div>
            ${bebs.length ? `<div class="chips">${bebs.map(x => `<button class="chip ${MI.cbCod === x.cod ? 'on' : ''}" data-a="miCbBeb" data-c="${x.cod}">${esc(x.nome)}</button>`).join('')}</div>` : `<div class="sub">Nenhuma bebida ligada para este combo na base.</div>`}</div>`;
          if (b1) h += htmlEscolhasBebida(b1, MI.cbOps, MI.cbMix, 'miCb');
          // v26: detalhes do combo por texto (vão em destaque para o bar e para a fritura)
          h += `<div class="passo"><div class="pt">${ic('edit_note')} Detalhes do combo (opcional)</div><input id="cbObs" class="inp" data-f="cbObs" autocomplete="off" placeholder="Bebida: ex.: pouco açúcar, sem gelo" value="${esc(MI.cbObs)}">${opts.cliente ? '' : `<input id="cbObsF" class="inp" style="margin-top:8px" data-f="cbObsF" autocomplete="off" placeholder="Fritas: ex.: bem sequinhas" value="${esc(MI.cbObsF)}">`}</div>`;
        }
        if (MI.sel[0].burg) h += `<div class="passo"><div class="pt">${ic('add_circle')} ${esc(P[MI.sel[0].burg].nome)}: ${opts.cliente ? 'do seu jeito' : 'do jeito do cliente'}</div>${chipsAdds(0, false, true)}</div>`;
      } else if (p.tipo === 'comboMesa') {
        p.partes.forEach((d, i) => {
          const ok = d.t === 'burguer' ? MI.sel[i].burg : d.t === 'quesadilla' ? MI.sel[i].quesa : true;
          h += `<div class="passo ${ok ? '' : 'falta'}">`;
          if (d.t === 'burguer') { opts.comboMesa = true; h += `<div class="pt">${ic('lunch_dining')} Burguer ${p.partes.filter(x => x.t === 'burguer').length > 1 ? (p.partes.slice(0, i + 1).filter(x => x.t === 'burguer').length) : ''}</div>${escolheBurg(i)}${MI.sel[i].burg ? chipsAdds(i, false, true) : ''}`; }
          else if (d.t === 'quesadilla') h += `<div class="pt">${ic('local_pizza')} Quesadilla (sem fritas)</div><div class="chips">${C.QUESADILLAS.map(q => `<button class="chip ${MI.sel[i].quesa === q ? 'on' : ''}" data-a="miQuesa" data-i="${i}" data-c="${q}">${q}</button>`).join('')}</div><input id="obsMI${i}" class="inp" style="margin-top:8px" placeholder="Observação" data-f="obsMI${i}" data-mi="${i}" value="${esc(MI.sel[i].obs)}">`;
          else if (d.t === 'espeto') h += `<div class="pt">${ic('kebab_dining')} Espetinho (sem fritas)</div>${chipsAdds(i, true, false)}`;
          else h += `<div class="pt">${ic('icecream')} Sobremesa brownie & açaí <span class="tag cinza">bar</span></div>`;
          h += '</div>';
        });
        // v26 (JP, 28/11/2026): hambúrguer extra dentro do combo (Combo Família: R$ 38 cada, sem CTB e Bitrem)
        if (p.extraBurguer) {
          (MI.extras || []).forEach((x, k) => {
            h += `<div class="passo ${x.burg ? '' : 'falta'}"><div class="entre"><div class="pt">${ic('lunch_dining')} Hambúrguer extra ${k + 1} <span class="sub">+ ${Rc(p.extraBurguer)}</span></div><button class="bt txt verm" data-a="miExtraTira" data-c="${k}">${ic('close')} tirar</button></div>
              <div class="chips">${BURGUERS.filter(b => !C.ACRESCIMO_COMBO_MESA[b.cod]).map(b => `<button class="chip ${x.burg === b.cod ? 'on' : ''}" data-a="miExtraBurg" data-i="${k}" data-c="${b.cod}"><b>${b.cod}</b> ${esc(b.nome)}</button>`).join('')}</div>
              ${x.burg ? `${opts.cliente ? '' : `<div class="chips" style="margin-top:6px"><button class="chip ${x.partir ? 'on' : ''}" data-a="miExtraPartir" data-i="${k}">${ic(x.partir ? 'check_box' : 'check_box_outline_blank')} Partir ao meio</button></div>`}<div class="sub" style="margin:8px 0 6px">Adicionais (2 por R$ 10 · 3 por R$ 12)</div><div class="chips">${ADICIONAIS.map(a => `<button class="chip ${x.adds.includes(a.cod) ? 'on' : ''}" data-a="miExtraAdd" data-i="${k}" data-c="${a.cod}">${esc(a.nome)} <span class="sub">${Rc(a.preco)}</span></button>`).join('')}</div>
              <input id="obsEx${k}" class="inp" style="margin-top:8px" placeholder="Troca ou observação (ex.: sem cebola)" data-f="obsEx${k}" data-ex="${k}" value="${esc(x.obs)}">` : ''}</div>`;
          });
          h += `<button class="bt ton bloco" style="margin:4px 0 8px" data-a="miExtra">${ic('add')} Adicionar hambúrguer extra (${Rc(p.extraBurguer)})</button>`;
        }
      } else if (p.tipo === 'comboFixo') {
        h += `<div class="passo"><div class="pt">${ic('star')} Vem no combo</div>${p.fixas.map(x => `<div>• ${esc(x.nome)} ${x.setor === 'bar' ? '<span class="tag cinza">bar</span>' : ''}</div>`).join('')}</div>`;
        const fb = p.fixas.find(x => x.burguer);
        if (fb) h += `<div class="passo"><div class="pt">${ic('add_circle')} ${esc(fb.nome)}: do jeito do cliente</div>${chipsAdds(0, false, true)}</div>`;
        // v26 (JP, 28/11/2026): toda parte do combo aceita detalhe por texto
        h += `<div class="passo"><div class="pt">${ic('edit_note')} Detalhes das outras partes (opcional)</div>${p.fixas.map((x, i) => x.burguer ? '' : `<input id="fixObs${i}" class="inp" style="margin-top:6px" data-f="fixObs${i}" data-fx="${i}" autocomplete="off" placeholder="${esc(x.nome)}: troca ou observação" value="${esc(MI.fixObs[i] || '')}">`).join('')}</div>`;
      } else if (p.tipo === 'bebida') {
        // etapa 4.2 (JP, 29/11/2026): "3x soda" com o sabor de cada uma (e o atalho igual à anterior)
        if (porUn) {
          const ant = MI.feitos[MI.feitos.length - 1];
          h += `<div class="passo un-qtd"><div class="pt">${ic('local_bar')} Quantas?</div><div class="linha" style="gap:8px;flex-wrap:wrap">
            ${MI.feitos.length ? '' : `<button class="bt-ic" data-a="miQtd" data-c="-1" ${MI.qtd > 1 ? '' : 'disabled'}>${ic('remove')}</button><b style="font-size:20px;min-width:24px;text-align:center">${MI.qtd}</b><button class="bt-ic" data-a="miQtd" data-c="1">${ic('add')}</button>`}
            ${MI.qtd > 1 ? `<span class="tag combo">${esc(p.nome)} ${MI.feitos.length + 1} de ${MI.qtd}</span>` : ''}</div>
            ${MI.feitos.length ? `<div class="chips" style="margin-top:6px">${MI.feitos.map((f, i) => `<span class="chip on">${i + 1}ª ${esc(f.nome.replace(p.nome + ' · ', ''))}</span>`).join('')}</div>` : ''}
            ${ant ? `<button class="bt ton" style="margin-top:8px" data-a="miIgual">${ic('content_copy')} Igual à anterior (${esc(ant.nome.replace(p.nome + ' · ', ''))})</button>` : ''}</div>`;
        }
        h += htmlEscolhasBebida(p, MI.ops, MI.mix, 'mi');
        if (p.pedeSabor) h += `<div class="passo"><div class="pt">${ic('local_bar')} ${esc(p.pedeSabor)}</div><input id="saborMI" class="inp" data-f="saborMI" value="${esc(MI.sabor)}" data-enter="miOk" placeholder="${esc(p.pedeSabor)} (opcional)"></div>`;
        if (p.precoLivre && !opts.umSo) { const ps = []; for (let v = p.precoLivre[0]; v <= p.precoLivre[1]; v++) ps.push(v); h += `<div class="sub" style="margin:10px 0 6px">Preço</div><div class="chips">${ps.map(v => `<button class="chip ${MI.preco === v ? 'on' : ''}" data-a="miPreco" data-c="${v}">${Rc(v)}</button>`).join('')}</div>`; }
        h += `<input id="obsBeb" class="inp" style="margin-top:8px" data-f="obsBeb" value="${esc(MI.obs)}" data-enter="miOk" placeholder="Observação (opcional, ex.: sem gelo)">`;
        const abNow = descBebida(p, MI.ops, MI.mix).ab;
        if (abNow && !opts.cliente) h += `<p class="sub" style="margin-top:8px">No painel do bar: <b>${esc(abNow)}</b></p>`;
      } else {
        if (p.escolha) h += `<div class="passo ${MI.escolha ? '' : 'falta'}"><div class="pt">${esc(p.escolha.titulo)}</div><div class="chips">${p.escolha.opcoes.map(o => `<button class="chip ${MI.escolha === o ? 'on' : ''}" data-a="miEsc" data-c="${esc(o)}">${esc(o)}</button>`).join('')}</div></div>`;
        if (p.tipo === 'aperitivo') h += `${opts.cliente ? '' : `<div class="passo"><div class="pt">${ic('contrast')} Tamanho</div><div class="chips"><button class="chip ${MI.meia ? '' : 'on'}" data-a="miMeia" data-c="0">Porção inteira <span class="sub">${Rc(p.preco)}</span></button><button class="chip ${MI.meia ? 'on' : ''}" data-a="miMeia" data-c="1">Meia porção <span class="sub">${Rc(r2(p.preco / 2))}</span></button></div></div>`}<div class="passo"><div class="pt">${ic('add_circle')} Do jeito do cliente</div>${chipsAdds(0, !!p.espeto, false)}</div>`;
        else h += `<input id="obsMI0" class="inp" placeholder="Observação (opcional)" data-f="obsMI0" data-mi="0" value="${esc(MI.sel[0].obs)}" data-enter="miOk">`;
      }
      // v50 (JP, 13/12/2026): "para viagem" no salão: a cozinha prepara e já embala (no delivery tudo já vai embalado)
      if (!opts.cliente && !opts.delivery && !opts.umSo && glutenNoItem(p)) h += `<div class="passo"><button class="chip ${MI.viagem ? 'on' : ''}" data-a="miViagem">${ic(MI.viagem ? 'check_box' : 'check_box_outline_blank')} Para viagem <span class="sub">a cozinha já embala</span></button></div>`;
      // Checkpoint da alergia a glúten (garçom e base): a troca vai em destaque forte para a linha de produção
      if (!opts.cliente && glutenNoItem(p)) {
        let av = '';
        if (MI.semGluten) {
          const prev = it ? it.partes.filter(pt => pt.setor === 'cozinha').map(pt => (pt.ab || pt.nome) + ': ' + (pt.alergia || 'ALERGIA GLÚTEN').replace('ALERGIA GLÚTEN: ', '').replace('ALERGIA GLÚTEN', 'cuidado com glúten')) : [];
          const txt = prev.join(' | ');
          av = `<div class="sub" style="margin-top:8px">Na TV, em vermelho: ${esc(txt || 'complete as escolhas para ver')}.</div>`;
          if (/BRIOCHE/.test(txt)) av += `<div class="sub" style="color:var(--vermelho);margin-top:4px">${ic('info')} O pão brioche é de trigo: ofereça o pão sem glúten (+R$ 5) nos adicionais.</div>`;
          if (/TORTILHA|ONION RINGS TÊM/.test(txt)) av += `<div class="sub" style="color:var(--vermelho);margin-top:4px">${ic('info')} Este prato tem glúten na base (tortilha de trigo ou onion rings): avise o cliente antes de enviar.</div>`;
        }
        h += `<div class="passo ${MI.semGluten ? 'alergia' : ''}"><div class="pt">${ic('warning')} Alergia ou intolerância a glúten?</div>
          <button class="chip ${MI.semGluten ? 'on verm' : ''}" data-a="miGl">${ic(MI.semGluten ? 'check_box' : 'check_box_outline_blank')} Sem glúten (alergia)</button>${av}</div>`;
      }
      h += `<div class="entre rodape-m"><div><div class="sub">${falta.length ? 'Falta escolher: ' + esc(falta.join(', ')) : 'Preço'}</div><div style="font-size:22px;font-weight:500">${it ? R(precoItem(it) + MI.avulsos.reduce((s, c) => s + (P[c] ? P[c].preco : 0), 0)) : '—'}</div>${MI.avulsos.length ? `<div class="sub">com ${MI.avulsos.map(c => P[c].nome.replace(' (acompanha)', '').toLowerCase()).join(' e ')} avulsa${MI.avulsos.length > 1 ? 's' : ''}</div>` : ''}</div>
        <button class="bt pri grande" data-a="miOk" ${falta.length ? 'disabled' : ''}>${ic(porUn && MI.feitos.length + 1 < MI.qtd ? 'arrow_forward' : 'add')} ${esc(porUn && MI.qtd > 1 ? (MI.feitos.length + 1 < MI.qtd ? 'Próxima (' + (MI.feitos.length + 2) + ' de ' + MI.qtd + ')' : (opts.botao || 'Adicionar').replace(/\s\d+$/, '') + ' ' + MI.qtd) : (opts.botao || 'Adicionar'))}</button></div>`;
      return h;
    },
    miAdd(d) { const s = MI.sel[+d.i]; const c = +d.c; s.adds = s.adds.includes(c) ? s.adds.filter(x => x !== c) : s.adds.concat(c); pintarModal(); },
    miBurg(d) { MI.sel[+d.i].burg = +d.c; pintarModal(); },
    miQuesa(d) { MI.sel[+d.i].quesa = d.c; pintarModal(); },
    miCombo(d) { MI.combo = d.c ? +d.c : null; MI.cbCod = null; MI.cbOps = {}; MI.cbMix = []; if (MI.combo) MI.avulsos = []; autoBebCombo(MI); pintarModal(); },
    miAvulso(d) { const c = +d.c; MI.avulsos = MI.avulsos.includes(c) ? MI.avulsos.filter(x => x !== c) : MI.avulsos.concat(c); pintarModal(); },
    miMeia(d) { MI.meia = d.c === '1'; pintarModal(); },
    miDoce(d) { MI.doce = d.c; pintarModal(); },
    miBeb(d) { MI.bebTipo = d.c; pintarModal(); },
    miEsc(d) { MI.escolha = d.c; pintarModal(); },
    miPreco(d) { MI.preco = +d.c; pintarModal(); },
    miOp(d) { MI.ops[+d.g] = +d.c; if (!ehMix(((p.grupos || [])[+d.g] || { ops: [] }).ops[+d.c])) MI.mix = []; pintarModal(); },
    miMix(d) { const i = +d.c; MI.mix = MI.mix.includes(i) ? MI.mix.filter(x => x !== i) : MI.mix.concat(i); pintarModal(); },
    miCbBeb(d) { escolherBebCombo(MI, +d.c); pintarModal(); },
    miCbOp(d) { const b = P[MI.cbCod]; MI.cbOps[+d.g] = +d.c; if (!ehMix(((b && b.grupos) || [])[+d.g] && b.grupos[+d.g].ops[+d.c])) MI.cbMix = []; pintarModal(); },
    miCbMix(d) { const i = +d.c; MI.cbMix = MI.cbMix.includes(i) ? MI.cbMix.filter(x => x !== i) : MI.cbMix.concat(i); pintarModal(); },
    miViagem() { MI.viagem = !MI.viagem; pintarModal(); },
    miGl() { MI.semGluten = !MI.semGluten; pintarModal(); },
    miPartir(d) { const s = MI.sel[+d.i]; s.partir = !s.partir; pintarModal(); },
    miExtra() { MI.extras.push({ burg: null, adds: [], obs: '', partir: false }); pintarModal(); },
    miExtraTira(d) { MI.extras.splice(+d.c, 1); pintarModal(); },
    miExtraBurg(d) { const x = MI.extras[+d.i]; if (x) x.burg = +d.c; pintarModal(); },
    miExtraPartir(d) { const x = MI.extras[+d.i]; if (x) x.partir = !x.partir; pintarModal(); },
    miExtraAdd(d) { const x = MI.extras[+d.i]; if (!x) return; const c = +d.c; x.adds = x.adds.includes(c) ? x.adds.filter(y => y !== c) : x.adds.concat(c); pintarModal(); },
    miQtd(d) { MI.qtd = Math.max(1, Math.min(20, MI.qtd + (+d.c))); pintarModal(); },
    miIgual() { const a = MI.feitosMI[MI.feitosMI.length - 1]; if (!a) return; MI.ops = clone(a.ops); MI.mix = a.mix.slice(); MI.obs = a.obs; MI.preco = a.preco; return this.miOk(); },
    miOk() {
      if (faltaMI(MI).length) { toast('Falta escolher: ' + faltaMI(MI).join(', ')); return; }
      if (porUn && MI.qtd > 1) {
        MI.feitos.push(montarItem(MI)); MI.feitosMI.push({ ops: clone(MI.ops), mix: MI.mix.slice(), obs: MI.obs, preco: MI.preco });
        if (MI.feitos.length < MI.qtd) { MI.ops = {}; MI.mix = []; MI.obs = ''; if (opts.q) preencherOps(p, MI, opts.q); pintarModal(); return; }
        const lista = MI.feitos.slice(); fecharModal();
        if (opts.lista) return onAdd(lista);
        return lista.reduce((pr, x) => pr.then(() => onAdd(x)), Promise.resolve());
      }
      const it = montarItem(MI); const av = MI.avulsos.slice(); fecharModal();
      if (!av.length) return onAdd(it);
      // os avulsos entram como itens próprios, logo depois do burguer
      return Promise.resolve(onAdd(it)).then(async () => { for (const c of av) { const m = novoMI(P[c]); m.delivery = MI.delivery; m.viagem = MI.viagem; await onAdd(montarItem(m)); } });
    },
    campo(k, v, el) {
      if (k === 'saborMI') MI.sabor = v;
      else if (k === 'cbObs') MI.cbObs = v;
      else if (k === 'cbObsF') MI.cbObsF = v;
      else if (el.dataset.fx != null) MI.fixObs[+el.dataset.fx] = v;
      else if (el.dataset.ex != null) { const x = MI.extras[+el.dataset.ex]; if (x) x.obs = v; }
      else if (k === 'obsBeb') { const antes = !!String(MI.obs || '').trim(); MI.obs = v; if (antes !== !!v.trim()) pintarModal(); }
      else if (el.dataset.mi != null) MI.sel[+el.dataset.mi].obs = v;
    }
  });
}
// Busca que já traz a opção: "belo gin pit" abre o Belorihills com gin e pitanga marcados; "coca 600" marca a Coca.
function preencherOps(p, MI, q) {
  const t = ' ' + norm(q) + ' ';
  (p.grupos || []).forEach((g, i) => {
    let melhor = -1, tam = 0;
    g.ops.forEach((o, oi) => { const a = norm(o.ab); if (a && t.indexOf(' ' + a + ' ') >= 0 && a.length > tam) { melhor = oi; tam = a.length; } });
    if (melhor >= 0) { MI.ops[i] = melhor; MI._porAb = (MI._porAb || {}); MI._porAb[i] = 1; }
  });
  // v30: também pelo nome da opção ("coca zero" já marca Coca zero)
  const pn = opsDoTexto(p, q); Object.keys(pn).forEach(i => { if (!(MI._porAb || {})[i]) MI.ops[i] = pn[i]; });
}

// ================= busca de produtos =================
function buscar(q) {
  q = norm(q); if (!q) return [];
  const num = /^\d+$/.test(q) ? +q : null;
  const res = [];
  const t = ' ' + q + ' ';
  C.itens.forEach(p => {
    let sc = 0; const n = norm(p.nome); const ab = norm(p.ab);
    if (num != null) { if (p.cod === num) sc = 100; else if (String(p.cod).indexOf(q) === 0) sc = 50; }
    const m = q.match(/^(\d+)\s+(.+)$/); const tq = m ? m[2] : q;
    if (m && p.cod === +m[1]) sc = 100;
    // abreviação da linha de produção (TV, CLASS, XT, B24, PILSEN, BELO GIN PIT...)
    // o ponto da abreviação não conta: "q truffa" acha Q. TRUFFA
    const a0 = ab.replace(/\./g, ''), q0 = q.replace(/\./g, '');
    if (a0 && num == null) { if (a0 === q0) sc = Math.max(sc, 95); else if (q0.indexOf(a0 + ' ') === 0) sc = Math.max(sc, 88); else if (a0.indexOf(q0) === 0) sc = Math.max(sc, 70); }
    (p.grupos || []).forEach(g => g.ops.forEach(o => { const a = norm(o.ab); if (a && a.indexOf(' ') > 0 && t.indexOf(' ' + a + ' ') >= 0) sc = Math.max(sc, 92); }));
    // v30 (JP, 29/11/2026): "coca" não achava nada; agora a busca olha também as opções do produto (Coca, Coca zero, Guaraná)
    if (num == null && tq.length > 2) { const tb = tq.replace(/coca[\s-]*cola/g, 'coca'); (p.grupos || []).forEach(g => g.ops.forEach(o => { const on = norm(o.n); if (on.length > 2 && (' ' + on).indexOf(' ' + tb) >= 0) sc = Math.max(sc, 55); })); }
    if (n.indexOf(tq) === 0) sc = Math.max(sc, 80); else if (n.indexOf(tq) > 0) sc = Math.max(sc, 60);
    else { const ts = tq.split(' '); if (ts.every(t => n.indexOf(t) >= 0)) sc = Math.max(sc, 40); }
    if (sc) res.push([sc, p]);
  });
  return res.sort((a, b) => b[0] - a[0] || a[1].cod - b[1].cod).slice(0, 8).map(x => x[1]);
}
function precisaModal(p) {
  if (p.tipo === 'bebida') return !!((p.grupos && p.grupos.length) || p.pedeSabor || p.precoLivre);
  return !(p.tipo === 'simples' && !p.escolha);
}

// ================= ações (cliques) =================
const A = {};
const CH = {};
A.modoTeste = acaoModoTeste; A.sairTeste = acaoSairTeste; A.limparTeste = () => acaoLimparTeste();
// Toque duplo não grava duas vezes (v19, 26/11/2026): enquanto uma ação que grava na nuvem não termina, o mesmo botão
// (mesma ação, mesma mesa, mesmo item) não roda de novo. Antes, dois toques em Enviar mandavam o pedido duas vezes para
// a cozinha, e dois em Recebido registravam o pagamento duas vezes. O erro sai em português claro.
const TRAVA = new Set();
function rodarAcao(fn, d, el, e, nome) {
  const chave = [nome, d.id, d.u, d.c, d.i, d.l, d.k].join('|');
  if (TRAVA.has(chave)) return;
  let r; try { r = fn(d, el, e); } catch (x) { console.error(x); toast(msgErro(x)); return; }
  if (r && typeof r.then === 'function') {
    TRAVA.add(chave); el.classList.add('ocupado');
    r.catch(x => { console.error(x); toast(msgErro(x)); }).then(() => { TRAVA.delete(chave); el.classList.remove('ocupado'); });
  }
}
// Toque fantasma: o segundo toque de um toque duplo que fechou uma janela cai no que estava por baixo. Ignora por 350 ms.
let fechouEm = 0;
document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]'); if (!el) return;
  const nome = el.dataset.a;
  if (nome === 'fundoModal') { if (e.target === el) fecharModal(); return; }
  if (MODAL && MODAL[nome] && $('#modal').contains(el)) { e.preventDefault(); rodarAcao(MODAL[nome].bind(MODAL), el.dataset, el, e, 'm:' + nome); return; }
  if (agora() - fechouEm < 350 && !$('#modal').contains(el)) { e.preventDefault(); return; }
  if (A[nome]) { e.preventDefault(); rodarAcao(A[nome], el.dataset, el, e, nome); }
});
document.addEventListener('mousedown', e => { if (e.target.closest && e.target.closest('.res') && document.activeElement && document.activeElement.id === 'busca') e.preventDefault(); });
document.addEventListener('input', e => {
  const el = e.target; if (!el.dataset || !el.dataset.f) return;
  F[el.dataset.f] = el.type === 'checkbox' ? el.checked : el.value; SUJO = true; ultTecla = agora();
  if (MODAL && MODAL.campo && $('#modal').contains(el)) MODAL.campo(el.dataset.f, el.value, el);
  if (el.dataset.vivo != null) render();
});
document.addEventListener('change', e => {
  const el = e.target; SUJO = true;
  if (el.dataset && el.dataset.f && el.type === 'checkbox') { F[el.dataset.f] = el.checked; render(); }
  if (el.dataset && el.dataset.ch && CH[el.dataset.ch]) {
    // iPhone: o relógio dispara change a cada giro da roda; gravar ali repintava a tela e fechava o relógio (JP,
    // 04/12/2026). Com o campo de hora ainda em foco, o horário só grava quando a pessoa sai do campo.
    if (/^(time|date)$/.test(el.type) && document.activeElement === el) { el.dataset.pend = '1'; return; }
    rodarCH(el);
  }
});
function rodarCH(el) { let r; try { r = CH[el.dataset.ch](el, el.dataset); } catch (x) { console.error(x); toast(msgErro(x)); } if (r && r.catch) r.catch(x => { console.error(x); toast(msgErro(x)); render(); }); }
// grava o horário pendente quando o campo sai de foco; a vigia de 1 s e o toque cobrem o aparelho que não avisa a saída
function gravarHoras() { document.querySelectorAll('[data-pend]').forEach(el => { if (el === document.activeElement) return; delete el.dataset.pend; if (el.isConnected && CH[el.dataset.ch]) rodarCH(el); }); }
document.addEventListener('focusout', () => setTimeout(gravarHoras, 0), true);
document.addEventListener('pointerdown', () => setTimeout(gravarHoras, 0), true);
setInterval(gravarHoras, 1000);
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter') return; const el = e.target; if (!el.dataset || !el.dataset.enter) return;
  e.preventDefault(); const n = el.dataset.enter;
  if (MODAL && MODAL[n] && $('#modal').contains(el)) rodarAcao(MODAL[n].bind(MODAL), el.dataset, el, e, 'm:' + n); else if (A[n]) rodarAcao(A[n], el.dataset, el, e, n);
});
A.fecharModal = () => fecharModal();
A.aba = d => { S.ui.aba = d.c; S.ui.mesa = null; S.ui.menuLat = false; salvarUI(); window.scrollTo(0, 0); render(); };
A.sair = () => { LS.del('st-eu-' + LOJA + '-' + VIEW); S.eu = null; render(); };
A.copiar = d => { try { navigator.clipboard.writeText(d.c); toast('Copiado'); } catch (e) { prompt('Copie:', d.c); } };
A.link = d => abrir(d.c);
A.abrirLink = d => { const w = window.open(d.c, '_blank'); if (!w) location.href = d.c; };

// ================= login, primeira configuração =================
function telaLogin(titulo, papeis, extra) {
  return `<div class="pag-estreita" style="padding-top:48px"><div class="card plano" style="text-align:center">
    <div class="logo" style="margin:0 auto 12px;width:56px;height:56px;border-radius:50%;background:var(--verde-v);color:#fff;display:grid;place-items:center;font-weight:900;font-size:22px">ST</div>
    <h1>${esc(titulo)}</h1><p class="sub">${esc(NOME_CURTO)} · digite o seu código pessoal de 4 números</p>${extra || ''}
    ${inputPin('pinL', 'entrar', 'text-align:center;font-size:28px;letter-spacing:.4em;max-width:220px;margin:12px auto', `data-papeis="${papeis.join(',')}"`)}
    <div><button class="bt pri grande" data-a="entrar" data-papeis="${papeis.join(',')}">Entrar</button></div>
    <p class="sub" style="margin-top:14px">${DB.modo === 'local' ? 'Modo local (ensaio neste navegador)' : 'Conectado à nuvem'}</p></div></div>`;
}
A.entrar = async d => {
  const p = await pessoaPorPin(F.pinL, d.papeis.split(','));
  if (!p) { F.pinL = ''; toast(CELULAR && VIEW === 'base' ? 'Código não confere (no celular, a base é só para sócio)' : 'Código não confere'); render(); return; }
  F.pinL = ''; S.eu = p;
  LS.set('st-eu-' + LOJA + '-' + VIEW, { id: p.id, token: (cfg().noite || {}).token });
  if (VIEW === 'cozinha') { telaLigada(); bip(1); }
  render();
};
function telaConfigInicial() {
  return `<div class="pag-estreita"><div class="card plano"><h1>Primeira configuração</h1>
    <p class="sub">Uma vez só. Depois tudo isso se ajusta em "Equipe e loja".</p>
    ${campo('Seu nome', 'cNome', 'João Paulo')}${campo('Seu código pessoal (4 números)', 'cPin', '', 'numeric')}
    ${campo('WhatsApp da casa (com DDD)', 'cWa', '31 9…', 'tel')}${campo('Chave PIX da casa', 'cPix', 'CNPJ, telefone, e-mail ou aleatória')}
    ${campo('Nome no PIX (como aparece no banco)', 'cPixNome', 'SEU TREM')}${campo('Cidade do PIX', 'cPixCid', 'Belo Horizonte')}
    ${campo('InfiniteTag (InfinitePay)', 'cTag', 'seutrem')}${campo('Endereço de retirada (Uber Flash)', 'cEnd', 'Rua…, nº, bairro')}
    <button class="bt pri grande bloco" data-a="criarConfig">Criar o sistema</button></div></div>`;
}
function campo(rot, k, ph, modo, tipo) {
  return `<div class="campo"><label for="${k}">${esc(rot)}</label><input id="${k}" class="inp" data-f="${k}" placeholder="${esc(ph || '')}" ${modo ? `inputmode="${modo}"` : ''} type="${tipo || 'text'}" value="${esc(F[k] == null ? '' : F[k])}"></div>`;
}
// Prompt 3A (03/12/2026): a noite guarda a sua data (dia comercial, recuo de HORAS_RECUO) e o id começa por ela
function novaNoiteObj() { const t = agora(); const dia = diaComercial(t); return { id: dia + '-' + uid().slice(0, 4), dia, token: uid() + uid(), inicio: t }; }
A.criarConfig = async () => {
  if (!F.cNome || !/^\d{4}$/.test(F.cPin || '')) { toast('Preencha o nome e um código de 4 números'); return; }
  const eu = { id: uid(), nome: F.cNome.trim(), h: await hashPin(F.cPin), papel: 'gerente' };
  const c = {
    nome: NOME_CURTO, frase: FRASE, mesas: 14, minPrato: 15,
    pessoas: [eu], whatsapp: F.cWa || '', endereco: F.cEnd || '',
    pix: { chave: F.cPix || '', nome: F.cPixNome || 'SEU TREM', cidade: F.cPixCid || 'Belo Horizonte' },
    infiniteTag: (F.cTag || 'seutrem').replace(/^\$/, ''), noite: novaNoiteObj(), noites: [], seqPedido: 0, criadoEm: agora()
  };
  await DB.set('config', 'main', c);
  S.eu = eu; LS.set('st-eu-' + LOJA + '-base', { id: eu.id });
  toast('Sistema criado'); render();
};

// ================= mesas (compartilhado: garçom e base) =================
function listaMesas() {
  const n = cfg().mesas || 14; const ids = [];
  for (let i = 1; i <= n; i++) ids.push(String(i));
  Object.keys(S.mesas).filter(id => !ids.includes(id) && !S.mesas[id].grupo).sort((a, b) => a.localeCompare(b, 'pt-BR', { numeric: true })).forEach(id => ids.push(id));
  return ids;
}
function inicioMesa(id) {
  const ids = [id].concat(comandasDe(id).map(c => c.id));
  const cs = S.cards.filter(c => ids.includes(c.refId) && c.origem === 'salao' && c.setor === 'cozinha' && emFila(c) && c.status !== 'aguardando');
  return cs.length ? Math.min(...cs.map(cardInicio)) : null;
}
function corMesa(id) { const t = inicioMesa(id); return t == null ? null : corCoz(minDesde(t)); }
// Bolinha de urgência que muda de cor sozinha (sem repintar a tela)
function pontoMesa(id) { const t = inicioMesa(id); return t == null ? '' : `<span class="ponto c-${corCoz(minDesde(t))}" data-cor="${t}" data-pref="c-"></span>`; }
function telaSlots() {
  const ids = listaMesas();
  const ci = consumoValidos(); const porTipo = contarPorTipo(ci);
  let h = faixaFaltas() + `<button class="slot-ci" data-a="verCI"><span class="ci-ic">${ic('inventory_2')}</span><span class="ci-t"><b>Consumo interno e perdas</b>
    <small>${ci.length ? Object.entries(porTipo).map(([k, v]) => `${v} ${k.toLowerCase()}`).join(' · ') : 'Tudo o que sai sem virar venda: consumo, cortesia, bonificação, desconto e perda'}</small></span>
    <span class="ci-n">${ci.length ? `<b>${ci.length}</b><small>lançamento${ci.length > 1 ? 's' : ''}</small>` : ic('add')}</span></button>${painelConsumo()}`;
  h += '<div class="slots">';
  ids.forEach(id => {
    const m = S.mesas[id];
    if (!m) { h += `<button class="slot livre" data-a="abrirMesa" data-id="${id}"><div class="num">${esc(rotuloMesa(id))}</div><div class="inf">livre</div></button>`; return; }
    if (m.vinculo) { h += `<button class="slot vinc" data-a="verMesa" data-id="${id}"><div class="num">${esc(rotuloMesa(id))}</div><div class="inf">${m.junta ? ic('merge') + ' na conta da ' : ic('groups') + ' grupo da '}${esc(rotuloMesa(m.vinculo))}</div></button>`; return; }
    if (m.comandas) {
      const cs = comandasDe(id); const tot = r2(cs.reduce((s, c) => s + subtotal(c.itens), 0)); const pend = cs.reduce((s, c) => s + itensValidos(c.itens).filter(i => !i.enviado).length, 0);
      h += `<button class="slot grupo" data-a="verMesa" data-id="${id}"><div class="num">${esc(rotuloMesa(id))} ${pontoMesa(id)}</div><div class="nomes">${ic('groups')} ${esc(m.comandas.nome || 'Grupo')} · ${cs.length}</div>
        <div class="inf">${R(tot)} · <span data-min="${m.abertaEm}">${minDesde(m.abertaEm)} min</span>${pend ? ` · <b style="color:var(--laranja)">${pend} a enviar</b>` : ''}</div></button>`; return;
    }
    const tot = subtotal(m.itens); const pend = itensValidos(m.itens).filter(i => !i.enviado).length; const cls = m.clientes || [];
    h += `<button class="slot${quitada(m) ? ' paga' : ''}" data-a="verMesa" data-id="${id}"><div class="num">${esc(m.label || rotuloMesa(id))} ${pontoMesa(id)}</div>
      <div class="nomes">${esc((m.nomes || []).join(', ') || '—')}</div>
      ${cls.length ? `<div class="entrou-s">${ic('check_circle')} ${esc(cls.map(c => c.nome).join(', '))} entrou</div>` : ''}
      <div class="inf">${R(tot)} · <span data-min="${m.abertaEm}">${minDesde(m.abertaEm)} min</span>${pend ? ` · <b style="color:var(--laranja)">${pend} a enviar</b>` : ''}</div></button>`;
  });  h += `<button class="slot novo" data-a="novoSlot">${ic('add')} Slot extra (fila)</button></div>`;
  return h;
}
function rotuloMesa(id) { return /^\d+$/.test(id) ? 'Mesa ' + id : (S.mesas[id] && S.mesas[id].label) || id; }
A.abrirMesa = d => modalAbrirMesa(d.id);
A.novoSlot = () => { const n = Object.keys(S.mesas).filter(k => /^F/.test(k)).length + 1; let id = 'F' + n; while (S.mesas[id]) id = 'F' + (+id.slice(1) + 1); modalAbrirMesa(id, 'Fila ' + id.slice(1)); };
function modalAbrirMesa(id, label) {
  F.nomesM = ''; F.labelM = label || '';
  abrirModal({
    foco: 'nomesM',
    render: () => `<h2>${label ? 'Novo slot' : 'Abrir ' + esc(rotuloMesa(id))}</h2>
      ${label ? campo('Nome do slot', 'labelM', 'Fila 1') : ''}
      <div class="campo"><label for="nomesM">Quem está na mesa? (separe por vírgula)</label>
      <input id="nomesM" class="inp" data-f="nomesM" placeholder="Ana, Bruno" value="${esc(F.nomesM)}" data-enter="okAbrir" autocomplete="off"></div>
      <p class="sub">Os nomes aparecem no slot e dão o número de pessoas da divisão da conta.</p>
      <div class="linha"><button class="bt" data-a="fecharModal">Cancelar</button><button class="bt pri" data-a="okAbrir">Abrir mesa</button></div>`,
    // v19: a mesa abre na tela na hora (antes esperava a nuvem devolver e às vezes só aparecia ao recarregar)
    async okAbrir() {
      const nomes = (F.nomesM || '').split(',').map(s => s.trim()).filter(Boolean).map(s => s[0].toUpperCase() + s.slice(1));
      const t = agora(); const rot = label ? (F.labelM || label) : '';
      fecharModal(); S.ui.mesa = id; F.busca = ''; window.scrollTo(0, 0);
      const pr = DB.mutate('mesas', id, cur => cur ? undefined : { id, label: rot, nomes, itens: [], pagamentos: [], dez: true, clientes: [], abertaEm: t, por: quem(), log: [logLinha('abriu a mesa' + (nomes.length ? ' (' + nomes.join(', ') + ')' : ''))] });
      render();
      let r;
      try { r = await pr; } catch (e) { if (!S.mesas[id]) { S.ui.mesa = null; render(); } throw e; }
      if (r && r.abertaEm !== t) toast('Essa mesa já estava aberta');
    }
  });
}
A.verMesa = d => { const m = S.mesas[d.id]; S.ui.mesa = (m && m.vinculo && S.mesas[m.vinculo]) ? m.vinculo : d.id; F.busca = ''; window.scrollTo(0, 0); render(); };

// ================= consumo interno e perdas (slot fixo no painel das mesas) =================
// Não cobra, não abre conta, não entra no caixa nem na conferência. Sem preço: o fiscal valora pelo custo de mercado
// ou da ficha técnica, nunca pelo cardápio (R41). Todos lançam; apagar pede código de gerente ou sócio (JP, 24/11/2026).
const CI_ID = '__ci';
const CI_TIPOS = [['Consumo', 'Sócios, equipe e freelas comem ou bebem'], ['Cortesia', 'A casa oferece ao cliente'], ['Bonificação', 'Bônus prometido, ex.: o do recado de substituição'], ['Desconto', 'Desconto dado a um cliente'], ['Perda', 'Feito sem precisar, estragou, caiu']];
const CI_PARA = ['Sócio', 'Equipe', 'Freela', 'Cliente'];
const CI_MOTIVOS_APAGAR = ['Lançado errado', 'Lançado em dobro', 'Outro'];
function consumoValidos() { return (S.consumo || []).filter(c => !c.apagado); }
function contarPorTipo(lista) { const o = {}; lista.forEach(c => { o[c.tipo] = (o[c.tipo] || 0) + (+c.qtd || 1); }); return o; }
function paraQuem(c) { return c.para ? c.para + (c.nome ? ' · ' + c.nome : '') : '—'; }
A.verCI = () => { S.ui.mesa = CI_ID; F.ciBusca = ''; window.scrollTo(0, 0); render(); };
// ---- valor estimado do consumo (JP, 13/12/2026): "à medida que a gente vai lançando, um painel com o valor estimado do
// que já foi consumido" (a ficha técnica ainda não está completa). Em ordem: a ficha do item, se estiver completa; o
// preço da última compra no fiscal (bebida e item de mercado); e, sem isso, uma parte do preço do cardápio (o teto de
// CMV da casa). É estimativa para acompanhar a noite: o fiscal lança pelo custo (R41). Só na base.
const CI_CMV = 0.35;
// bebida comprada em fardo ou caixa: "Fardo Coca-Cola zero 600 ml (12)" na nota → o preço de uma garrafa
function custoFardo(nome) {
  const n = norm(nome), ml = (/(\d+(?:[.,]\d+)?)\s*(ml|l)\b/.exec(n) || [])[0], marca = ['coca', 'guarana', 'heineken', 'agua'].find(m => n.includes(m));
  if (!marca || !PRECOS || (!ml && marca !== 'heineken')) return null; const tem = (x, k) => x.includes(k), s = x => x.replace(/\s/g, '');
  const zero = x => /zero|0[.,]0/.test(x); const it = (PRECOS.itens || []).find(x => { const y = norm(x.nome || x.n || ''); return /\((\d+)\)/.test(y) && tem(y, marca) && zero(y) === zero(n) && /com gas/.test(y) === /com gas/.test(n) && (!ml || s(y).includes(s(ml))); });
  if (!it) return null; const un = +/\((\d+)\)/.exec(it.nome || it.n)[1]; const ps = (it.precos || []).slice().sort((a, b) => String(b.data).localeCompare(String(a.data)))[0];
  return ps && ps.preco > 0 && un > 0 ? r2(ps.preco / un) : null;
}
function estimaConsumo(c) {
  const q = +c.qtd || 1, p = c.cod ? P[c.cod] : null, cheio = p && +p.preco > 0 ? r2(+p.preco * q) : null;
  const u = custoConsumo(c); if (u != null) return { v: r2(u * q), de: 'ficha técnica', cheio };
  const fd = custoFardo(c.item); if (fd != null && (!p || fd <= +p.preco * 0.9)) return { v: r2(fd * q), de: 'última compra no fiscal (preço do fardo ÷ garrafas)', cheio };
  if (PRECOS && (!p || p.setor === 'bar')) { try { const x = pcPreco({ txt: c.item }, ''); const t = x && +x.total;
    if (t > 0 && (!p || (cheio && t >= +p.preco * 0.12 && t <= +p.preco * 0.9))) return { v: r2(t * q), de: 'última compra no fiscal', cheio }; } catch (e) { console.warn('consumo', e); } }
  return cheio != null ? { v: r2(cheio * CI_CMV), de: Math.round(CI_CMV * 100) + '% do preço do cardápio', cheio } : { v: null, de: 'sem preço para estimar', cheio: null };
}
function painelConsumo() {
  if (VIEW !== 'base') return ''; assinarPrecos(); assinarFicha();
  const l = consumoValidos(); if (!l.length) return '';
  const tp = {}; let v = 0, cheio = 0, sem = 0; l.forEach(c => { const e = estimaConsumo(c); const t = tp[c.tipo] = tp[c.tipo] || { v: 0, n: 0 }; t.n += +c.qtd || 1; if (e.v == null) sem++; else { v += e.v; t.v += e.v; t.ok = 1; } cheio += e.cheio || 0; });
  const ts = Object.entries(tp).sort((a, b) => b[1].v - a[1].v), mx = Math.max(0.01, ...ts.map(x => x[1].v)), ult = l.slice().sort((a, b) => b.ts - a.ts)[0], eu = estimaConsumo(ult);
  return `<div class="ci-est"><div class="ci-est-v"><small>Já saiu nesta noite, em custo estimado</small><b>≈ ${R(v)}</b><small>${cheio ? 'no cardápio valeria ' + R(cheio) : ''}${sem ? `${cheio ? ' · ' : ''}${sem} sem preço para estimar` : ''}</small></div>
    <div class="ci-est-t">${ts.map(([k, x]) => `<div><span>${esc(k)} <i>${x.n}</i></span><span class="ci-bar"><i style="width:${Math.max(3, Math.round(x.v / mx * 100))}%"></i></span><b>${x.ok ? R(x.v) : 'sem preço'}</b></div>`).join('')}</div>
    <div class="ci-est-u">${ic('history')} <span>Último: ${ult.qtd} × ${esc(ult.item)}${ult.nome || ult.para ? ' · ' + esc(ult.nome || ult.para) : ''}${eu.v != null ? ` · ≈ ${R(eu.v)}` : ''}</span></div></div>`;
}
function telaConsumo() {
  const f = S.ui.ci = S.ui.ci || { item: null, qtd: 1, tipo: null, para: null };
  const lista = (S.consumo || []).slice().reverse(); const val = consumoValidos(); const porTipo = contarPorTipo(val);
  let h = `<div class="mesa-topo"><button class="bt-ic" data-a="voltarMesas">${ic('arrow_back')}</button><h1 style="margin:0;flex:1">Consumo interno e perdas</h1></div>
    <p class="sub" style="margin-top:-6px">Não é venda: não cobra, não entra no caixa. O fiscal lança pelo custo (preço do mercado ou ficha técnica). Tudo fica com o seu nome e a hora.</p>
    ${painelConsumo()}<div class="ci-foto"><label class="bt pri">${ic('photo_camera')} Foto da prancheta ou do recado<input type="file" accept="image/*" data-ch="ciFoto" style="display:none"></label><span class="sub">${esc(F.ciFotoSt || 'A IA lê a foto e prepara os lançamentos para você conferir e lançar de uma vez.')}</span></div>
    <div class="card ci-form">`;
  // 1. item
  if (f.item) h += `<div class="secao-t" style="margin-top:0">Item</div><div class="ci-item">${f.item.cod ? `<span class="cod">${f.item.cod}</span>` : `<span class="tag cinza">item livre</span>`}<b style="flex:1">${esc(f.item.nome)}</b><button class="bt-ic" data-a="ciTirarItem">${ic('close')}</button></div>`;
  else {
    const q = (F.ciBusca || '').trim(); const res = q ? buscar(q).slice(0, 6) : [];
    h += `<div class="secao-t" style="margin-top:0">Item</div><div class="busca">${ic('search')}<input id="ciBusca" data-f="ciBusca" data-vivo placeholder="Código, nome, abreviação ou item livre (ex.: cerveja do mercado)" autocomplete="off" value="${esc(F.ciBusca || '')}" data-enter="ciPrimeiro"></div>`;
    if (q) h += `<div class="resultados">${res.map(p => `<div class="res" data-a="ciItem" data-c="${p.cod}"><span class="cod">${p.cod}</span><span class="nm">${esc(p.nome)}${p.ab ? ` <span class="sub">${esc(p.ab)}</span>` : ''}</span></div>`).join('')}
      <div class="res" data-a="ciLivre">${ic('edit_note')}<span class="nm">Item livre: <b>${esc(q)}</b> <span class="sub">(fora do cardápio, ex.: comprado no mercado)</span></span></div></div>`;
  }
  // 2. quantidade
  h += `<div class="secao-t">Quantidade</div><div class="linha"><button class="bt-ic borda" data-a="ciQtd" data-c="-1">${ic('remove')}</button><b class="ci-qtd">${f.qtd}</b><button class="bt-ic borda" data-a="ciQtd" data-c="1">${ic('add')}</button></div>`;
  // 3. tipo
  h += `<div class="secao-t">Tipo</div><div class="chips">${CI_TIPOS.map(([t, s]) => `<button class="chip ${f.tipo === t ? 'on' : ''}" data-a="ciTipo" data-c="${t}" title="${esc(s)}">${t}</button>`).join('')}</div>`;
  if (f.tipo) h += `<div class="sub" style="margin-top:6px">${esc((CI_TIPOS.find(x => x[0] === f.tipo) || [])[1] || '')}</div>`;
  // 4. para quem
  h += `<div class="secao-t">Para quem${f.tipo === 'Perda' ? ' <span style="text-transform:none;letter-spacing:0;font-weight:400">(na perda, opcional)</span>' : ''}</div><div class="chips">${CI_PARA.map(t => `<button class="chip ${f.para === t ? 'on' : ''}" data-a="ciPara" data-c="${t}">${t}</button>`).join('')}</div>
    ${f.para && f.para !== 'Cliente' && (cfg().pessoas || []).length ? `<div class="chips" style="margin-top:8px">${cfg().pessoas.filter(x => x && x.nome && (f.para !== 'Sócio' || SOCIOS.includes(x.papel))).map(x => { const n = String(x.nome).split(' ').slice(0, 2).join(' '); return `<button class="chip ${F.ciNome === n ? 'on' : ''}" data-a="ciNomeDe" data-c="${esc(n)}">${esc(n)}</button>`; }).join('')}</div>` : ''}
    <input id="ciNome" class="inp" style="margin-top:8px" data-f="ciNome" placeholder="Nome (opcional, ex.: Yuri, Júlia, mesa 4)" value="${esc(F.ciNome || '')}" autocomplete="off">`;
  // 5. motivo e pedido
  h += `<div class="secao-t">Motivo curto</div><input id="ciMotivo" class="inp" data-f="ciMotivo" placeholder="Ex.: refeição da equipe, caiu no chão, aniversário do cliente" value="${esc(F.ciMotivo || '')}" autocomplete="off" data-enter="ciLancar">`;
  if (['Cortesia', 'Bonificação', 'Desconto'].includes(f.tipo)) h += `<div class="secao-t">Nº do pedido (opcional)</div><input id="ciPedido" class="inp" data-f="ciPedido" placeholder="Ex.: 1051 (iFood) ou 23 (WhatsApp)" value="${esc(F.ciPedido || '')}" autocomplete="off">`;
  const falta = [!f.item && 'o item', !f.tipo && 'o tipo', !f.para && f.tipo !== 'Perda' && 'para quem'].filter(Boolean);
  h += `<div class="entre" style="margin-top:14px"><span class="sub">${falta.length ? 'Falta: ' + falta.join(', ') : 'Lançado por ' + esc(quem()) + ' às ' + hora(agora())}</span>
    <button class="bt pri grande" data-a="ciLancar" ${falta.length ? 'disabled' : ''}>${ic('add_task')} Lançar</button></div></div>`;
  // lista da noite
  h += `<div class="entre" style="margin-top:18px"><div class="secao-t" style="margin:0">Nesta noite</div><div class="chips">${Object.entries(porTipo).map(([k, v]) => `<span class="tag cinza">${esc(k)} ${v}</span>`).join('')}</div></div>`;
  h += lista.length ? `<div class="itens" style="margin-top:8px">${lista.map(c => `<div class="item ${c.apagado ? 'apagado' : ''}"><div class="corpo">
      <div class="nm">${esc(c.item)} <span class="sub">× ${c.qtd}</span> <span class="tag ci-${norm(c.tipo).replace(/\W/g, '')}">${esc(c.tipo)}</span>${VIEW === 'base' && !c.apagado ? (e => e.v != null ? ` <span class="ci-vl" title="Estimativa: ${esc(e.de)}">≈ ${R(e.v)}</span>` : '')(estimaConsumo(c)) : ''}</div>
      <div class="det">${esc(paraQuem(c))}${c.motivo ? ' · ' + esc(c.motivo) : ''}${c.pedido ? ' · pedido ' + esc(c.pedido) : ''}</div>
      <div class="det">${hora(c.ts)} · lançou ${esc(c.por)}${c.livre ? ' · item livre' : ''}${(c.ajustes || []).length ? (x => ` · ajustado${c.ajustes.length > 1 ? ' ' + c.ajustes.length + '×, o último' : ''} ${x.de}→${x.para} por ${esc(x.por)} ${hora(x.ts)}`)(c.ajustes[c.ajustes.length - 1]) : ''}${c.apagado ? ` · <b>apagado</b> por ${esc(c.apagado.pediu)}, autorizou ${esc(c.apagado.autorizou)} (${esc(c.apagado.motivo)})` : ''}</div></div>
      ${c.apagado ? '' : `<div class="ci-acoes"><button class="bt-ic borda" data-a="ciMaisMenos" data-id="${c.id}" data-c="-1" ${(+c.qtd || 1) > 1 ? '' : 'disabled'} title="Tirar 1">${ic('remove')}</button><button class="bt-ic borda" data-a="ciMaisMenos" data-id="${c.id}" data-c="1" title="Pôr mais 1">${ic('add')}</button><button class="bt-ic" data-a="ciApagar" data-id="${c.id}" title="Apagar (pede código de gerente ou sócio)">${ic('delete')}</button></div>`}</div>`).join('')}</div>`
    : '<div class="vazio">Nada lançado nesta noite.</div>';
  return h;
}
A.ciPrimeiro = () => { const r = buscar(F.ciBusca); if (r[0]) A.ciItem({ c: r[0].cod }); else if ((F.ciBusca || '').trim()) A.ciLivre(); };
// v50 (fiscal, 13/12/2026): bebida com sabor (Coca e Guaraná têm custos diferentes) e item com opção perguntam qual
A.ciItem = d => {
  const p = P[+d.c]; const q = F.ciBusca; const poe = (nome, ab) => { S.ui.ci.item = { cod: p.cod, nome, ab: ab || '' }; F.ciBusca = ''; render(); };
  if (!((p.tipo === 'bebida' && (p.grupos || []).length) || (p.tipo === 'simples' && p.escolha))) return poe(p.nome, p.ab);
  modalItem(p, it => { const pt = it.partes[0] || {}; poe(p.tipo === 'bebida' ? it.nome : p.nome + (pt.esc ? ' · ' + pt.esc : ''), pt.ab || p.ab); }, { q, umSo: true, botao: 'Escolher' });
};
A.ciNomeDe = d => { F.ciNome = F.ciNome === d.c ? '' : d.c; render(); };
A.ciLivre = () => { const n = (F.ciBusca || '').trim(); if (!n) return; S.ui.ci.item = { cod: null, nome: n[0].toUpperCase() + n.slice(1), ab: '' }; F.ciBusca = ''; render(); };
A.ciTirarItem = () => { S.ui.ci.item = null; render(); setTimeout(() => { const b = $('#ciBusca'); b && b.focus(); }, 0); };
A.ciQtd = d => { S.ui.ci.qtd = Math.max(1, Math.min(99, S.ui.ci.qtd + (+d.c))); render(); };
A.ciTipo = d => { S.ui.ci.tipo = d.c; render(); };
A.ciPara = d => { S.ui.ci.para = S.ui.ci.para === d.c ? null : d.c; render(); };
A.ciLancar = async () => {
  const f = S.ui.ci; if (!f || !f.item || !f.tipo || (!f.para && f.tipo !== 'Perda')) { toast('Escolha o item, o tipo e para quem'); return; }
  const t = agora(); const id = 'ci-' + t + '-' + uid().slice(0, 4);
  const doc = { id, noiteId: noiteId(), ts: t, item: f.item.nome, cod: f.item.cod, ab: f.item.ab || '', livre: !f.item.cod, qtd: f.qtd, tipo: f.tipo, para: f.para || '', nome: (F.ciNome || '').trim(), motivo: (F.ciMotivo || '').trim(), pedido: ['Cortesia', 'Bonificação', 'Desconto'].includes(f.tipo) ? (F.ciPedido || '').trim() : '', por: quem() };
  await DB.set('consumo', id, doc);
  S.ui.ci = { item: null, qtd: 1, tipo: f.tipo, para: f.para }; F.ciNome = ''; F.ciMotivo = ''; F.ciPedido = ''; F.ciBusca = '';
  toast(doc.tipo + ' lançado: ' + doc.qtd + ' × ' + doc.item); render();
};
// Foto da prancheta ou do recado de substituição (JP, 25/11/2026): a IA lê, o sistema acha o item no cardápio e mostra
// os lançamentos para conferir (tipo e para quem se trocam ali mesmo); um toque lança todos, com o seu nome e a hora.
CH.ciFoto = async el => {
  const f = el.files && el.files[0]; if (!f) return; el.value = ''; F.ciFotoSt = 'A IA está lendo a foto… (uns segundos)'; render();
  let lista;
  try { lista = await iaLerConsumo(f); } catch (e) { F.ciFotoSt = 'A IA não conseguiu ler agora (' + (e.message || e) + '). Lance à mão abaixo.'; render(); return; }
  F.ciFotoSt = ''; render();
  if (!lista.length) { toast('A IA não achou lançamentos na foto'); return; }
  const tipos = CI_TIPOS.map(x => x[0]);
  const L = lista.map(x => { const p = melhorProduto(String(x.item)); const tipo = tipos.find(t => norm(t) === norm(x.tipo)) || '';
    return { on: true, item: p ? p.nome : String(x.item).trim(), cod: p ? p.cod : null, ab: p ? p.ab || '' : '', lido: String(x.item).trim(), qtd: Math.max(1, Math.min(99, parseInt(x.qtd, 10) || 1)), tipo, para: CI_PARA.find(t => norm(t) === norm(x.para)) || '', nome: String(x.nome || '').trim(), motivo: String(x.motivo || '').trim(), pedido: String(x.pedido || '').trim() }; });
  abrirModal({ largo: true, L, render() {
      const ok = L.filter(x => x.on); const falta = ok.filter(x => !x.tipo || (!x.para && x.tipo !== 'Perda')).length;
      return `<div class="entre"><h2>${ic('photo_camera')} Lançamentos da foto</h2><button class="bt-ic" data-a="fecharModal">${ic('close')}</button></div>
        <p class="sub">A IA leu ${L.length} lançamento${L.length > 1 ? 's' : ''}. Confira o tipo e para quem; desmarque o que não for lançar.</p>
        <div class="ci-lidos">${L.map((x, i) => `<div class="ci-lido ${x.on ? '' : 'fora'}"><input type="checkbox" data-ch="ciLidoOn" data-i="${i}" ${x.on ? 'checked' : ''}>
          <div style="min-width:0;flex:1"><b>${x.qtd} × ${esc(x.item)}</b> ${x.cod ? `<span class="cod">${x.cod}</span>` : '<span class="tag cinza">item livre</span>'}${x.lido && norm(x.lido) !== norm(x.item) ? ` <span class="sub">(na foto: ${esc(x.lido)})</span>` : ''}
            <div class="linha" style="margin-top:6px;flex-wrap:wrap"><select class="inp" data-ch="ciLidoTipo" data-i="${i}" style="width:auto">${['<option value="">Tipo?</option>'].concat(tipos.map(t => `<option ${x.tipo === t ? 'selected' : ''}>${t}</option>`)).join('')}</select>
            <select class="inp" data-ch="ciLidoPara" data-i="${i}" style="width:auto">${['<option value="">Para quem?</option>'].concat(CI_PARA.map(t => `<option ${x.para === t ? 'selected' : ''}>${t}</option>`)).join('')}</select></div>
            <div class="sub">${[x.nome, x.motivo, x.pedido ? 'pedido ' + x.pedido : ''].filter(Boolean).map(esc).join(' · ')}</div></div></div>`).join('')}</div>
        <div class="entre" style="margin-top:12px"><span class="sub">${falta ? 'Falta escolher tipo ou para quem em ' + falta : ok.length + ' para lançar'}</span><span class="linha"><button class="bt" data-a="fecharModal">Cancelar</button><button class="bt pri" data-a="ok" ${falta || !ok.length ? 'disabled' : ''}>${ic('add_task')} Lançar ${ok.length}</button></span></div>`; },
    async ok() {
      const ok = L.filter(x => x.on); let n = 0;
      for (const x of ok) { const t = agora() + n; const id = 'ci-' + t + '-' + uid().slice(0, 4);
        await DB.set('consumo', id, { id, noiteId: noiteId(), ts: t, item: x.item, cod: x.cod, ab: x.ab, livre: !x.cod, qtd: x.qtd, tipo: x.tipo, para: x.para || '', nome: x.nome, motivo: [x.motivo, 'pela foto'].filter(Boolean).join(' · '), pedido: ['Cortesia', 'Bonificação', 'Desconto'].includes(x.tipo) ? x.pedido : '', por: quem(), foto: true }); n++; }
      fecharModal(); toast(n + ' lançamento' + (n > 1 ? 's' : '') + ' da foto'); render(); } });
};
CH.ciLidoOn = (el, d) => { MODAL.L[+d.i].on = el.checked; pintarModal(); };
CH.ciLidoTipo = (el, d) => { MODAL.L[+d.i].tipo = el.value; pintarModal(); };
CH.ciLidoPara = (el, d) => { MODAL.L[+d.i].para = el.value; pintarModal(); };
A.ciApagar = d => {
  const c = (S.consumo || []).find(x => x.id === d.id); if (!c) return;
  pedirAutorizacao('Apagar ' + c.qtd + ' × ' + c.item + ' (' + c.tipo + ')?', async (p, motivo) => {
    await DB.update('consumo', c.id, { apagado: { pediu: quem(), autorizou: p.nome, motivo, ts: agora() } });
    toast('Lançamento apagado · autorizado por ' + p.nome);
  }, CI_MOTIVOS_APAGAR);
};
// + e − nos itens já lançados (JP, 10/12/2026): muda a quantidade sem apagar e lançar de novo. Grava por DB.mutate (R61);
// cada ajuste fica no lançamento (de, para, quem, hora). O relatório da noite e o fiscal leem a qtd nova (R41). Para zerar, a lixeira.
A.ciMaisMenos = d => { const n = +d.c; const por = quem(); const ts = agora();
  return DB.mutate('consumo', d.id, x => { if (!x || x.apagado) return undefined; const de = +x.qtd || 1; const para = Math.max(1, Math.min(99, de + n)); if (para === de) return undefined;
    x.qtd = para; x.ajustes = (x.ajustes || []).concat([{ de, para, por, ts }]); return x; }); };
A.voltarMesas = () => { const m = S.mesas[S.ui.mesa]; S.ui.mesa = (m && m.grupo && S.mesas[m.grupo]) ? m.grupo : null; F.busca = ''; render(); };

// v47: a cozinha marca item a item (como o bar); a mesa vê o que já ficou pronto antes do pedido inteiro
function partesNoCard(c, u) { let n = 0, ok = 0; const fl = c.feitos || {}; (c.blocos || []).forEach((b, bi) => { if (b.item !== u) return; (b.linhas || []).forEach((l, li) => { n++; if (fl[bi + '-' + li]) ok++; }); }); return { n, ok }; }
function prontoNoCard(c, u) { if (c.status === 'feito') return true; const r = partesNoCard(c, u); return r.n > 0 && r.ok === r.n; }
function statusItem(it) {
  if (!it.enviado) return '';
  const cs = (it.cards || []).map(id => S.cards.find(c => c.id === id)).filter(Boolean);
  if (!cs.length) return '<span class="tag cinza">enviado</span>';
  const pend = cs.filter(c => !prontoNoCard(c, it.uid));
  if (!pend.length) return '<span class="tag ok">pronto ✓</span>';
  return pend.map(c => {
    if (c.status === 'espera' && c.liberaEm > agora()) return `<span class="tag cinza">bebida com o prato · <span data-ate="${c.liberaEm}">${Math.ceil((c.liberaEm - agora()) / 60000)}</span> min</span>`;
    // v26 (JP, 28/11/2026): comida (ou doce) em pausa até a mesa pedir; um toque libera para a produção
    if (c.status === 'pausado') return `<button class="tag pausa-tag" data-a="liberarPausa" data-id="${c.id}">${ic('pause_circle')} ${c.setor === 'bar' ? 'doce' : 'cozinha'} em pausa · <b>Liberar agora</b></button>`;
    const t0 = cardInicio(c); const m = minDesde(t0); const cor = c.setor === 'bar' ? corBar(m) : corCoz(m);
    const pausar = c.setor === 'cozinha' && c.status === 'fila' && !c.naLeva ? ` <button class="bt-mini" data-a="pausarCard" data-id="${c.id}" title="A mesa vai pedir depois: a cozinha segura">${ic('pause')} pausar</button>` : '';
    return `<span class="tag" style="background:#fff;border:1px solid var(--borda)"><span class="ponto c-${cor}" data-cor="${t0}" data-esc="${c.setor === 'bar' ? 'bar' : 'coz'}" data-pref="c-"></span> ${c.setor === 'bar' ? 'bar' : 'cozinha'} <span data-min="${t0}">${m} min</span>${(r => r.ok ? ` · ${r.ok} de ${r.n} prontos` : '')(partesNoCard(c, it.uid))}</span>${pausar}`;
  }).join(' ');
}
A.liberarPausa = d => { const t = agora(), eu = quem(); return DB.mutate('cards', d.id, c => c && c.status === 'pausado' ? Object.assign(c, { status: 'fila', inicio: t, ordem: t, liberadoEm: t, liberadoPor: eu }) : undefined).then(() => toast('Liberado para a produção')); };
A.pausarCard = d => { const c = S.cards.find(x => x.id === d.id); if (!c || c.status !== 'fila' || c.naLeva) { toast('A cozinha já começou este pedido'); return; } const t = agora(), eu = quem(); return DB.mutate('cards', d.id, x => x && x.status === 'fila' && !x.naLeva ? Object.assign(x, { status: 'pausado', pausadoEm: t, pausadoPor: eu }) : undefined).then(() => toast('Em pausa: toque Liberar quando a mesa pedir')); };
// Busca com quantidade (v20): "2x 103" ou "3x xt" lança 2 ou 3 de uma vez (o garçom anota no papel e lança tudo depois)
function qtdBusca(q) { const m = String(q || '').match(/^\s*(\d{1,2})\s*[x×*]\s*(.+)$/i); return m ? { n: Math.max(1, Math.min(30, +m[1])), q: m[2] } : { n: 1, q: String(q || '') }; }
function totalPago(m) { return r2((m.pagamentos || []).reduce((s, p) => s + p.valor, 0)); }
// Números da conta com o que já foi pago (Prompt 1, etapa 1.1, JP 29/11/2026): a divisão, o texto, o PDF e a fila mostram
// o que FALTA (com 10% e sem), nunca o total cheio, quando parte já entrou (ex.: 217,80 − 45,00 = 172,80; por 3 = 57,60)
// Divisão por pessoas (JP, 04/12/2026: "dividir pelas pessoas da mesa, na hora de cobrar vem o valor diferente"). O N vale na
// Conta e no Receber (fica gravado na mesa, m.nDiv). Quem já pagou conta pelo valor (abaixo, v38) e o que
// falta se divide pelas que restam: 200,09 por 2 = 100,05 e a última paga o resto exato (100,04). Antes o Receber dividia
// pelo nº de nomes da mesa ("Amigas" = 1) e o valor era digitado à mão (Mesa 4 de 04/12: 105,05 + 95,04).
// v38 (JP, 05/12/2026): "se um cliente paga em PIX parte e a outra em dinheiro, eu informo como foi feito". Quem já pagou
// se conta pelo VALOR, não pelo número de pagamentos: cada parte é o total ÷ N; uma parte paga em duas formas (PIX + dinheiro)
// conta como uma pessoa, e enquanto a parte está pela metade a próxima sugestão é o resto dela. A última paga o resto exato.
// v39 (JP, 06/12/2026): "quero que o valor dividido permaneça ao informar o número de pessoas; vou lançando pagamento a
// pagamento". A parte de cada um é fixa (total ÷ N) e não muda com os pagamentos; a tela mostra quanto já entrou, quanto
// falta e quantas partes isso dá. O campo do Receber já vem com uma parte; quando o que falta é uma parte ou menos, vem o
// resto exato (200,09 por 2: 100,05 e depois 100,04).
function divConta(m, n) {
  const c = contaMesa(m); n = Math.max(1, n || 1);
  const per = r2(c.com / n), perSem = r2(c.base / n);
  const cada = c.falta <= per + 0.02 ? c.falta : per, cadaSem = c.com > 0 ? r2(cada * c.base / c.com) : 0;
  const partesPagas = per > 0 ? c.pago / per : 0, partesFaltam = per > 0 ? c.falta / per : 0;
  return { n, per, perSem, cada, cadaSem: Math.max(0, cadaSem), falta: c.falta, pago: c.pago, partesPagas, partesFaltam };
}
// "1 parte", "1,5 parte", "2 partes" (o que já entrou ou o que falta, em partes da divisão)
function txtPartes(x) { const v = Math.round(x * 10) / 10; if (v <= 0) return ''; const t = String(v).replace('.', ','); return t + (v > 1 ? ' partes' : ' parte'); }
// v39 (JP, 05/12/2026): "me dá a opção de dar desconto em % ou R$ na conta total". O desconto da conta (m.descConta, com
// código do gerente) sai do subtotal; os 10% contam sobre o valor com desconto, a não ser que se desmarque "desconto
// também nos 10%" (noDez: false), e então os 10% contam sobre o subtotal cheio. Tudo (conta, Receber, PDF, plaquinha,
// venda) passa por aqui.
function descontoConta(m, tot) { const dc = m && m.descConta; if (!dc) return 0; return r2(Math.min(tot, Math.max(0, dc.fixo != null ? dc.fixo : tot * (dc.pct || 0) / 100))); }
function contaMesa(m) {
  const tot = subtotal(m.itens), desc = descontoConta(m, tot), base = r2(tot - desc), temDez = m.dez !== false;
  const dez = temDez ? r2((m.descConta && m.descConta.noDez === false ? tot : base) * 0.1) : 0, com = r2(base + dez), pago = totalPago(m);
  return { tot, desc, base, dez, temDez, com, pago, falta: Math.max(0, r2(com - pago)), faltaSem: Math.max(0, r2(base - pago)), dc: m.descConta || null };
}
const contaNum = contaMesa;
// Linhas de subtotal, desconto e 10% (iguais na mesa, na conta e no Receber)
function linhasConta(c, id, comCheck) {
  return `<div class="total-linha"><span>Subtotal</span><span>${R(c.tot)}</span></div>
    ${c.desc ? `<div class="total-linha desc-conta"><span>${ic('sell')} Desconto na conta${c.dc.pct && c.dc.fixo == null ? ' (' + pctTxt(c.dc.pct) + ')' : ''}${c.dc.noDez === false ? ' <span class="sub">· 10% sobre o cheio</span>' : ''}</span><span>− ${R(c.desc)}</span></div>` : ''}
    ${comCheck ? `<label class="total-linha" style="cursor:pointer"><span><input type="checkbox" data-ch="dez" data-id="${id}" ${c.temDez ? 'checked' : ''}> 10% (opcional)</span><span>${R(c.dez)}</span></label>` : `<div class="total-linha"><span>${c.temDez ? '10% (opcional)' : 'Sem os 10%'}</span><span>${R(c.dez)}</span></div>`}`;
}
// v39 (JP, 05/12/2026): "no descritivo da conta, no meu painel e no PDF, agrupe sempre bebidas de um lado e pratos do outro"
const ehOutro = it => ((P[it.cod] || {}).cat === 'Tabacaria'); // payol: nem prato nem bebida (sai do bar, mas não é bebida)
function blocosConta(itens) {
  const outro = ehOutro;
  const g = agrupar(itens), pr = g.filter(x => !ehBebida(x.it) && !outro(x.it)), be = g.filter(x => ehBebida(x.it) && !outro(x.it)), ou = g.filter(x => outro(x.it));
  const soma = l => r2(l.reduce((s, x) => s + x.total, 0));
  return [{ t: 'Pratos', ico: 'restaurant', gs: pr, total: soma(pr) }, { t: 'Bebidas', ico: 'local_bar', gs: be, total: soma(be) }, { t: 'Outros', ico: 'storefront', gs: ou, total: soma(ou) }].filter(b => b.gs.length);
}
function htmlBlocosConta(itens) {
  return blocosConta(itens).map(b => `<div class="bloco-conta-t"><span>${ic(b.ico)} ${b.t}</span><span>${R(b.total)}</span></div>` + b.gs.map(gr => `<div class="total-linha"><span>${esc(nomeGrupo(gr))}${descGrupo(gr).length ? `<br><span class="sub">${esc(descGrupo(gr).join(' · '))}</span>` : ''}</span><span>${R(gr.total)}</span></div>`).join('')).join('');
}
// ---- bebidas agrupadas (Prompt 3B, item 2 · JP 30/11 e 03/12/2026) ----
// "Não quero as bebidas lançadas como itens soltos, quero agrupadas: 2x, 3x, 4x, para qualquer bebida." Na mesa e na
// conta, a mesma bebida aparece numa linha só. Por dentro cada unidade segue sendo um item (cards, cancelamento,
// relatório e fiscal não mudam). Só agrupa o mesmo produto com o mesmo preço: Belorihills e soda agrupam em qualquer
// sabor (o barista vê o sabor de cada uma); com desconto, 900 ml ou whisky o preço muda e a linha fica separada.
function chaveGrupo(it) { return ehBebida(it) ? 'b|' + (it.cod || it.nome) + '|' + precoItem(it) : 'u|' + it.uid; }
function agrupar(itens) {
  const g = [], idx = {};
  (itens || []).forEach(it => { const k = chaveGrupo(it); if (idx[k] != null) g[idx[k]].its.push(it); else { idx[k] = g.length; g.push({ k, its: [it] }); } });
  return g.map(x => Object.assign(x, { it: x.its[x.its.length - 1], q: x.its.length, total: r2(x.its.reduce((s, i) => s + precoItem(i), 0)) }));
}
// Nome do grupo: com sabores diferentes ("Soda italiana · Pitanga" e "· Morango") vale o nome do produto
function nomeBaseGrupo(gr) { const it = gr.it; if (gr.its.every(i => i.nome === it.nome)) return it.nome; const p = P[it.cod]; return (p && p.nome) || String(it.nome).split(' · ')[0]; }
// Detalhes das unidades, juntando os iguais ("2x Pitanga", "Morango")
function descGrupo(gr) {
  if (gr.q === 1) return descItem(gr.it);
  const base = nomeBaseGrupo(gr);
  const c = []; gr.its.forEach(i => { const suf = i.nome !== base ? String(i.nome).replace(base, '').replace(/^\s*[·\-:]\s*/, '') : ''; const t = [suf].concat(descItem(i)).filter(Boolean).join(', '); if (!t) return; const x = c.find(y => y.t === t); if (x) x.n++; else c.push({ t, n: 1 }); });
  return c.map(x => (x.n > 1 ? x.n + 'x ' : '') + x.t);
}
const nomeGrupo = gr => (gr.q > 1 ? gr.q + 'x ' : '') + nomeBaseGrupo(gr);
// Situação do grupo numa linha: "2 prontos ✓" e, das que faltam, a mais recente com a contagem ("1x · bar 3 min")
function statusGrupo(gr) {
  if (gr.q === 1) return statusItem(gr.it);
  const pronta = i => { const cs = (i.cards || []).map(id => S.cards.find(c => c.id === id)).filter(Boolean); return cs.length && cs.every(c => prontoNoCard(c, i.uid)); };
  const ok = gr.its.filter(pronta), falta = gr.its.filter(i => !pronta(i));
  return (ok.length ? `<span class="tag ok">${ok.length} ${ok.length > 1 ? 'prontas' : 'pronta'} ✓</span> ` : '') + (falta.length ? `${falta.length > 1 ? `<b class="qx">${falta.length}x</b> ` : ''}${statusItem(falta[falta.length - 1])}` : '');
}
function quitada(m) { const c = contaMesa(m); return c.tot > 0 && c.pago >= c.com - 0.004; }
const vazia = m => !(m.itens || []).length && !(m.pagamentos || []).length;
function telaMesa(id) {
  const m = S.mesas[id];
  if (!m) return DB.pendente('mesas', id) ? `<div class="carregando">Abrindo a mesa…</div>` : `<div class="vazio">${esc(rotuloMesa(id))} não está aberta (foi fechada ou zerada).<br><br><button class="bt" data-a="voltarMesas">Voltar às mesas</button></div>`;
  if (m.vinculo && S.mesas[m.vinculo]) return telaMesa(m.vinculo);
  if (m.comandas) return telaGrupo(id, m);
  const val = itensValidos(m.itens); const pend = val.filter(i => !i.enviado); const env = val.filter(i => i.enviado);
  const cls = m.clientes || [];
  let h = `<div class="mesa-topo"><button class="bt-ic" data-a="voltarMesas">${ic('arrow_back')}</button>
    <h1 style="margin:0;flex:1">${esc(m.label || rotuloMesa(id))} ${pontoMesa(id)}</h1>
    ${m.grupo ? `<span class="tag combo">${ic('groups')} comanda</span>` : m.junto ? `<button class="bt ton" data-a="juntarMesas" data-id="${id}" title="Juntar mais uma mesa nesta conta">${ic('merge')}<span class="so-largo"> Juntar mais</span></button><button class="bt" data-a="separarMesa" data-id="${id}" title="Tirar uma mesa desta conta">${ic('call_split')}<span class="so-largo"> Separar</span></button>` : `<button class="bt ton" data-a="juntarMesas" data-id="${id}" title="Grupo grande que paga junto: várias mesas, uma conta só">${ic('merge')}<span class="so-largo"> Juntar mesas</span></button><button class="bt" data-a="trocarMesa" data-id="${id}" title="A mesa toda mudou de lugar">${ic('move_down')}<span class="so-largo"> Trocar de mesa</span></button><button class="bt ton" data-a="comandas" data-id="${id}" title="Grupo grande: uma comanda por pessoa">${ic('groups')}<span class="so-largo"> Comandas</span></button>`}</div>
    <div class="nomes-mesa">${m.grupo ? '' : (m.nomes || []).map(n => `<span class="nome-p">${esc(n)}</span>`).join('') + `<button class="chip" data-a="editarNomes" data-id="${id}">${ic('edit')} nomes</button>`}
    ${cls.map(c => `<span class="tag whatsapp">${ic('check_circle')} ${esc(c.nome)} entrou</span>`).join('')}</div>
    <div class="busca">${ic('search')}<input id="busca" data-f="busca" data-vivo placeholder="Código ou nome · 2x 103 lança 2" autocomplete="off" value="${esc(F.busca || '')}" data-enter="addPrimeiro" data-id="${id}" inputmode="search" enterkeyhint="done">
    ${F.busca ? `<button class="bt-ic" data-a="limparBusca">${ic('close')}</button>` : ''}</div>`;
  const qb = qtdBusca(F.busca); const res = buscar(qb.q);
  if (res.length) h += `<div class="resultados">${res.map(p => `<div class="res" data-a="addProd" data-id="${id}" data-c="${p.cod}"><span class="cod">${p.cod}</span><span class="nm">${qb.n > 1 ? `<b class="qx">${qb.n}×</b> ` : ''}${esc(p.nome)}${p.ab ? ` <span class="sub">${esc(p.ab)}</span>` : ''}${esgotado(p.cod) ? ' <span class="tag verm">ESGOTADO</span>' : faltasDoProd(p.cod).length ? ` <span class="tag aviso">acabou: ${esc(faltasDoProd(p.cod).join(', ').toLowerCase())}</span>` : ''}</span><span class="pr">${p.precoLivre ? 'R$ 17 a 30' : R(p.preco * qb.n)}</span></div>`).join('')}</div>`;
  if (pend.length) {
    h += `<div class="secao-t">A enviar · marque o que sai primeiro</div><div class="itens">` + pend.map(it => `
      <div class="item"><input type="checkbox" class="ck" data-ch="selItem" data-id="${id}" data-u="${it.uid}" ${it.sel ? 'checked' : ''}>
        <div class="corpo"><div class="nm toca" data-a="trocasItem" data-id="${id}" data-u="${it.uid}" title="Trocas: sem isso, com aquilo no lugar">${esc(it.nome)}${temTroca(it) ? ' <span class="tag troca-tag">troca</span>' : ''}</div>${descItem(it).map(l => `<div class="troca">${esc(l)}</div>`).join('')}${tagDesconto(it, id)}
        ${temSetor(it, 'bar') && !it.segurar && !ehOutro(it) ? `<label class="sub" style="display:flex;align-items:center;gap:6px;margin-top:4px"><input type="checkbox" data-ch="comPrato" data-id="${id}" data-u="${it.uid}" ${it.comPrato ? 'checked' : ''}> bebida vai com o prato (${cfg().minPrato || 15} min)</label>` : ''}
        ${temSetor(it, 'cozinha') ? `<label class="sub segurar ${it.segurar ? 'on' : ''}" style="display:flex;align-items:center;gap:6px;margin-top:4px"><input type="checkbox" data-ch="segurar" data-id="${id}" data-u="${it.uid}" ${it.segurar ? 'checked' : ''}> ${ic('pause_circle')} segurar: a mesa pede depois${temSetor(it, 'bar') ? ' (a bebida vai agora)' : ''}</label>` : ''}
        ${ehBebida(it) && !ehOutro(it) ? `<button class="bt-mini" style="margin-top:4px" data-a="trocasItem" data-id="${id}" data-u="${it.uid}">${ic('edit_note')} ${trocasParte(it.partes[0] || {}).length ? 'mudar o detalhe' : 'detalhe para o bar'}</button>` : `<button class="bt-mini" style="margin-top:4px" data-a="trocasItem" data-id="${id}" data-u="${it.uid}">${ic('tune')} ajustar: viagem, partir, sem isso…</button>`}</div>
        ${precoHtml(it, id)}<button class="bt-ic" data-a="tirarItem" data-id="${id}" data-u="${it.uid}">${ic('close')}</button></div>`).join('') + '</div>';
    h += `<div class="barra-acao"><button class="bt pri grande" style="flex:1" data-a="enviarMesa" data-id="${id}">${ic('send')} Enviar ${pend.length} ${pend.length > 1 ? 'itens' : 'item'}</button></div>
      <p class="sub" style="margin-top:-4px">${esc(previaEnvio(pend))}</p>`;
  }
  if (env.length) {
    // Prompt 3B, item 2: a mesma bebida numa linha só (2x, 3x); o + manda mais uma direto para o bar; a lixeira cancela uma
    // v39 (JP, 05/12/2026): pratos de um lado e bebidas do outro, para conferir rápido
    // v39 (revisão de 07/12): o payol vai em Outros, como na conta, no PDF e na plaquinha
    const grs = agrupar(env), prs = grs.filter(g => !ehBebida(g.it) && !ehOutro(g.it)), bes = grs.filter(g => ehBebida(g.it) && !ehOutro(g.it)), ous = grs.filter(g => ehOutro(g.it)), dois = [prs, bes, ous].filter(l => l.length).length > 1;
    const subT = (t, l, ico) => dois ? `<div class="bloco-conta-t sub-mesa"><span>${ic(ico)} ${t}</span><span>${R(r2(l.reduce((s, g) => s + g.total, 0)))}</span></div>` : '';
    h += `<div class="secao-t">Na produção e servidos</div>` + [[prs, 'Pratos', 'restaurant'], [bes, 'Bebidas', 'local_bar'], [ous, 'Outros', 'storefront']].filter(x => x[0].length).map(([lista, tit, ico]) => subT(tit, lista, ico) + `<div class="itens">` + lista.map(gr => { const it = gr.it; return `
      <div class="item enviado"><div class="corpo"><div class="nm toca" data-a="trocasItem" data-id="${id}" data-u="${it.uid}" title="Trocas: sem isso, com aquilo no lugar">${gr.q > 1 ? `<b class="qx">${gr.q}x</b> ` : ''}${esc(nomeBaseGrupo(gr))}${temTroca(it) ? ' <span class="tag troca-tag">troca</span>' : ''}</div>${descGrupo(gr).map(l => `<div class="troca">${esc(l)}</div>`).join('')}${tagDesconto(it, id)}<div style="margin-top:4px">${statusGrupo(gr)}</div>${gr.its.filter(i => !i.cancelado).flatMap(servirDoItem).map(x => htmlServir(x)).join('')}</div>
      ${gr.q > 1 ? `<div class="pr toca" data-a="descontoItem" data-id="${id}" data-u="${it.uid}" title="Desconto em uma unidade (código de gerente ou sócio)">${R(gr.total)}<br><span class="sub pr-cada">${R(precoItem(it))} cada</span></div>` : precoHtml(it, id)}${ehBebida(it) ? `<button class="bt-ic mais-um" data-a="maisUm" data-id="${id}" data-u="${it.uid}" title="Mais uma igual: vai direto para o bar">${ic('add')}</button>` : ''}<button class="bt-ic" data-a="cancelarItem" data-id="${id}" data-u="${it.uid}" title="${gr.q > 1 ? 'Cancelar uma' : 'Cancelar'} (pede código do gerente)">${ic(gr.q > 1 ? 'remove' : 'delete')}</button></div>`; }).join('') + '</div>').join('');
  }
  if (!val.length) h += `<div class="vazio">${ic('restaurant_menu')}<br>Digite o código ou o nome do prato acima.<br><span class="sub">Anotou no papel? Lance tudo em sequência e toque Enviar uma vez.</span></div>`;
  else h += `<p class="sub" style="margin-top:6px">${ic('tune')} Toque no <b>nome</b> do prato para ajustar antes de enviar: para viagem, partir ao meio, meia porção, sem isso e com aquilo no lugar. ${ic('sell')} Toque no <b>preço</b> para desconto: d50 tira 50%, c5,40 tira R$ 5,40 (código de gerente ou sócio).</p>`;
  const cn = contaMesa(m); const pago = cn.pago;
  h += `<div class="card" style="margin-top:16px"><div class="total-linha"><span>Subtotal</span><b>${R(cn.tot)}</b></div>
    ${cn.desc ? `<div class="total-linha desc-conta toca" data-a="descontoConta" data-id="${id}" title="Mudar ou tirar o desconto"><span>${ic('sell')} Desconto na conta${cn.dc.pct && cn.dc.fixo == null ? ' (' + pctTxt(cn.dc.pct) + ')' : ''}${cn.dc.noDez === false ? ' <span class="sub">· 10% sobre o cheio</span>' : ''}</span><span>− ${R(cn.desc)}</span></div>` : ''}
    ${pago || cn.desc ? `<div class="total-linha"><span>Total${cn.temDez ? ' com 10%' : ''}</span><span>${R(cn.com)}</span></div>` : ''}${pago ? `<div class="total-linha"><span>Já recebido</span><span>− ${R(pago)}</span></div><div class="total-linha forte"><span>Falta${cn.temDez ? ' (com 10%)' : ''}</span><span>${R(cn.falta)}</span></div>` : ''}
    <div class="linha" style="margin-top:10px"><button class="bt pri" data-a="conta" data-id="${id}">${ic('receipt')} Conta</button><button class="bt" data-a="receber" data-id="${id}">${ic('payments')} Receber</button>${val.length ? `<button class="bt ton" data-a="descontoConta" data-id="${id}" title="Desconto na conta toda (código de gerente ou sócio)">${ic('sell')} Desconto</button>` : ''}<span style="flex:1"></span>${vazia(m) ? `<button class="bt txt verm" data-a="liberarMesa" data-id="${id}">${ic('close')} Liberar (vazia)</button>` : `<button class="bt txt verm" data-a="zerarMesa" data-id="${id}" title="Só gerente ou sócio">${ic('restart_alt')} Zerar</button>`}</div></div>`;
  h += `<details style="margin-top:14px"><summary class="sub">Histórico (${(m.log || []).length})</summary>${(m.log || []).slice().reverse().map(l => `<div class="sub">${hora(l.t)} · ${esc(l.quem)}: ${esc(l.o)}</div>`).join('')}</details>`;
  return h;
}
// Trocar de mesa (v22, JP 26/11/2026): a mesa inteira (itens, pagamentos, clientes, histórico) vai para outro slot
// livre; os cards da cozinha e do bar passam a mostrar a mesa nova. Mesa de grupo (comandas) não troca.
A.trocarMesa = d => {
  const de = d.id; const m0 = S.mesas[de]; if (!m0 || m0.comandas || m0.grupo || m0.vinculo || m0.junto) return;
  const livres = () => { const n = cfg().mesas || 14; const l = []; for (let i = 1; i <= n; i++) if (!S.mesas[String(i)] && String(i) !== de) l.push(String(i)); return l; };
  abrirModal({
    render: () => `<div class="entre"><h2>${ic('move_down')} Trocar ${esc(m0.label || rotuloMesa(de))} de lugar</h2><button class="bt-ic" data-a="fecharModal">${ic('close')}</button></div>
      <p class="sub">Para qual mesa a turma foi? Tudo vai junto: itens, pagamentos, clientes e histórico. A cozinha e o bar passam a ver a mesa nova.</p>
      <div class="chips mesas-chips">${livres().map(x => `<button class="chip" data-a="para" data-c="${x}">${x}</button>`).join('') || '<span class="sub">Nenhuma mesa livre.</span>'}</div>
      <div class="linha" style="margin-top:12px"><button class="bt" data-a="novoSlotPara">${ic('add')} Para um slot extra (fila)</button></div>`,
    para(dd) { return mover(dd.c, ''); },
    novoSlotPara() { const n = Object.keys(S.mesas).filter(k => /^F/.test(k)).length + 1; let x = 'F' + n; while (S.mesas[x]) x = 'F' + (+x.slice(1) + 1); return mover(x, 'Fila ' + x.slice(1)); }
  });
  async function mover(para, label) {
    if (S.mesas[para]) { toast('Essa mesa já está ocupada'); return; }
    const rotNovo = label || rotuloMesa(para); const rotAntigo = m0.label || rotuloMesa(de);
    const cs = S.cards.filter(c => c.refId === de && c.origem === 'salao');
    fecharModal(); S.ui.mesa = para; render();
    await DB.mutate('mesas', de, (mm, ops) => {
      if (!mm) return undefined;
      const nova = Object.assign({}, mm, { id: para, label: label || '', log: (mm.log || []).concat(logLinha('trocou de lugar: ' + rotAntigo + ' → ' + rotNovo)) });
      ops.push({ op: 'set', c: 'mesas', id: para, data: nova });
      cs.forEach(c => ops.push({ op: 'update', c: 'cards', id: c.id, data: { refId: para, ref: String(c.ref || '').replace(rotAntigo, rotNovo) || rotNovo } }));
      return null;
    });
    toast(rotAntigo + ' agora é ' + rotNovo);
  }
};
// ================= juntar mesas com uma conta só (etapa 4.1, JP 29/11/2026) =================
// Grupo grande que paga junto e não precisa de comanda por pessoa. A mesa onde se tocou Juntar é a principal: as outras
// viram "na conta da Mesa 7" (o mesmo vínculo das comandas) e a principal passa a se chamar "Mesa 7 + 8", nome que a
// cozinha, o bar, a conta e a venda já mostram. Mesa já ocupada traz itens, pagamentos, clientes e histórico, marcados
// com daMesa, para o Separar devolver à mesa o que veio dela. Fechar ou zerar a conta libera todas.
const rotJunto = (id, ms) => (/^\d+$/.test(id) ? 'Mesa ' + id : rotuloMesa(id)) + ' + ' + ms.map(x => /^\d+$/.test(x) ? x : rotuloMesa(x)).join(' + ');
const ordMesas = a => a.slice().sort((x, y) => String(x).localeCompare(String(y), 'pt-BR', { numeric: true }));
A.juntarMesas = d => {
  const id = d.id; const m0 = S.mesas[id]; if (!m0 || m0.comandas || m0.grupo || m0.vinculo) return;
  const ja = (m0.junto && m0.junto.mesas) || []; const sel = new Set();
  const pode = x => { const o = S.mesas[x]; return x !== id && !ja.includes(x) && (!o || (!o.comandas && !o.grupo && !o.vinculo && !o.junto)); };
  abrirModal({
    render() {
      const n = cfg().mesas || 14; const nums = []; for (let i = 1; i <= n; i++) nums.push(String(i));
      const ms = ordMesas([...sel]); const ocup = ms.filter(x => S.mesas[x]);
      return `<div class="entre"><h2>${ic('merge')} Juntar mesas · uma conta só</h2><button class="bt-ic" data-a="fecharModal">${ic('close')}</button></div>
        <p class="sub" style="margin:0 0 6px">Grupo grande que paga junto: as mesas tocadas entram na conta da ${esc(rotuloMesa(id))}. Uma conta por pessoa? Use Comandas.</p>
        <div class="chips mesas-chips">${nums.map(x => `<button class="chip ${sel.has(x) ? 'on' : ''}" data-a="jMesa" data-c="${x}" ${pode(x) ? '' : 'disabled'}>${x}${S.mesas[x] && pode(x) ? ' ·' : ''}</button>`).join('')}</div>
        <p class="sub" style="margin-top:6px">Mesa com ponto (·) já tem gente: itens, pagamentos e histórico vêm para esta conta.</p>
        ${ocup.length ? `<p class="sub">${ic('info')} Vêm com o que já tem: ${ocup.map(x => 'Mesa ' + x).join(', ')}.</p>` : ''}
        <div class="entre rodape-m"><div><div class="sub">A cozinha e o bar vão ver</div><div style="font-size:18px;font-weight:500">${esc(ms.length ? rotJunto(id, ja.concat(ms)) : (m0.label || rotuloMesa(id)))}</div></div>
          <button class="bt pri grande" data-a="ok" ${ms.length ? '' : 'disabled'}>${ic('merge')} Juntar</button></div>`;
    },
    jMesa(dd) { if (!pode(dd.c)) return; if (sel.has(dd.c)) sel.delete(dd.c); else sel.add(dd.c); pintarModal(); },
    ok() {
      // tudo calculado antes do mutate (R61: dentro da fn não se lê S)
      const ms = ordMesas([...sel]); if (!ms.length) return; const t = agora();
      const snap = {}; ms.forEach(x => { if (S.mesas[x]) snap[x] = JSON.parse(JSON.stringify(S.mesas[x])); });
      const rotNovo = rotJunto(id, ordMesas(ja.concat(ms))); const rotP = rotuloMesa(id);
      const cs = S.cards.filter(c => c.origem === 'salao' && c.status !== 'feito' && (c.refId === id || ms.includes(c.refId))).map(c => c.id);
      fecharModal(); S.ui.mesa = id; window.scrollTo(0, 0);
      const pr = DB.mutate('mesas', id, (mm, ops) => {
        if (!mm || mm.comandas || mm.grupo || mm.vinculo) return undefined;
        const j = mm.junto || { mesas: [], labelAntes: mm.label || '', desde: t };
        ms.forEach(x => {
          const o = snap[x];
          if (o) {
            const tag = a => (a || []).map(v => Object.assign({}, v, { daMesa: v.daMesa || x }));
            mm.itens = (mm.itens || []).concat(tag(o.itens)); mm.pagamentos = (mm.pagamentos || []).concat(tag(o.pagamentos));
            if ((o.estornos || []).length) mm.estornos = (mm.estornos || []).concat(tag(o.estornos));
            mm.clientes = (mm.clientes || []).concat(tag(o.clientes)); mm.nomes = [...new Set((mm.nomes || []).concat(o.nomes || []))];
            if ((o.nomes || []).length) j.nomes = Object.assign({}, j.nomes || {}, { [x]: o.nomes });
            mm.log = (mm.log || []).concat((o.log || []).map(l => Object.assign({}, l, { o: '[Mesa ' + x + '] ' + l.o })));
          }
          ops.push({ op: 'set', c: 'mesas', id: x, data: { id: x, vinculo: id, junta: true, label: '', nomes: [], itens: [], pagamentos: [], clientes: [], abertaEm: (o && o.abertaEm) || t, por: quem(), log: [logLinha('juntou na conta da ' + rotP)] } });
        });
        j.mesas = ordMesas(j.mesas.concat(ms)); mm.junto = j; mm.label = rotNovo;
        mm.log = (mm.log || []).concat(logLinha('juntou ' + ms.map(x => 'Mesa ' + x).join(', ') + ' · uma conta só'));
        cs.forEach(cid => ops.push({ op: 'update', c: 'cards', id: cid, data: { refId: id, ref: rotNovo } }));
        return mm;
      });
      render(); return pr.then(() => toast(rotNovo + ': uma conta só'));
    }
  });
};
A.separarMesa = d => {
  const id = d.id; const m0 = S.mesas[id]; if (!m0 || !m0.junto) return;
  abrirModal({
    render: () => { const m = S.mesas[id]; const ms = (m && m.junto && m.junto.mesas) || [];
      return `<div class="entre"><h2>${ic('call_split')} Separar mesa</h2><button class="bt-ic" data-a="fecharModal">${ic('close')}</button></div>
        <p class="sub">A mesa tocada sai desta conta. O que veio dela quando foi juntada (itens e pagamentos) volta com ela; o que foi lançado depois de juntar fica aqui.</p>
        <div class="chips mesas-chips">${ms.map(x => { const n = ((m.itens || []).filter(i => i.daMesa === x && !i.cancelado).length); return `<button class="chip" data-a="sep" data-c="${x}">Mesa ${esc(x)}${n ? ' · ' + n + (n > 1 ? ' itens' : ' item') : ''}</button>`; }).join('') || '<span class="sub">Nenhuma mesa junta.</span>'}</div>`; },
    sep(dd) {
      const x = dd.c; const m = S.mesas[id]; if (!m || !m.junto) return; const t = agora();
      const uids = (m.itens || []).filter(i => i.daMesa === x).map(i => i.uid);
      const cx = S.cards.filter(c => c.origem === 'salao' && c.refId === id && c.status !== 'feito' && (c.blocos || []).some(b => uids.includes(b.item))).map(c => c.id);
      const cp = S.cards.filter(c => c.origem === 'salao' && c.refId === id && c.status !== 'feito' && !cx.includes(c.id)).map(c => c.id);
      const rest = m.junto.mesas.filter(y => y !== x); const rotN = rest.length ? rotJunto(id, rest) : (m.junto.labelAntes || ''); const rotP = rotuloMesa(id);
      fecharModal();
      const pr = DB.mutate('mesas', id, (mm, ops) => {
        if (!mm || !mm.junto || !(mm.junto.mesas || []).includes(x)) return undefined;
        const vai = a => (a || []).filter(v => v.daMesa === x), fica = a => (a || []).filter(v => v.daMesa !== x);
        const it = vai(mm.itens), pg = vai(mm.pagamentos), es = vai(mm.estornos), cl = vai(mm.clientes);
        const nm = (mm.junto.nomes || {})[x] || [];
        mm.itens = fica(mm.itens); mm.pagamentos = fica(mm.pagamentos); if (mm.estornos) mm.estornos = fica(mm.estornos); mm.clientes = fica(mm.clientes);
        if (nm.length) { mm.nomes = (mm.nomes || []).filter(n => !nm.includes(n)); const jn = Object.assign({}, mm.junto.nomes); delete jn[x]; mm.junto.nomes = jn; }
        if (it.length || pg.length) ops.push({ op: 'set', c: 'mesas', id: x, data: { id: x, label: '', nomes: nm, itens: it, pagamentos: pg, estornos: es, clientes: cl, abertaEm: t, por: quem(), log: [logLinha('separou da conta da ' + rotP)] } });
        else ops.push({ op: 'del', c: 'mesas', id: x });
        cx.forEach(cid => ops.push({ op: 'update', c: 'cards', id: cid, data: { refId: x, ref: rotuloMesa(x) } }));
        cp.forEach(cid => ops.push({ op: 'update', c: 'cards', id: cid, data: { ref: rotN || rotP } }));
        if (rest.length) mm.junto.mesas = rest; else mm.junto = null;
        mm.label = rotN; mm.log = (mm.log || []).concat(logLinha('separou a Mesa ' + x + (it.length ? ' (levou ' + it.length + ' itens)' : '')));
        return mm;
      });
      render(); return pr.then(() => toast('Mesa ' + x + ' separada'));
    }
  });
};
// Mesas juntas que saem junto com a principal (fechar, zerar, liberar)
const delJuntas = (m, ops) => ((m && m.junto && m.junto.mesas) || []).forEach(x => ops.push({ op: 'del', c: 'mesas', id: x }));
// ================= comandas individuais (v20, JP 26/11/2026) =================
// Grupo grande (evento, aniversário): a mesa vira o "grupo", com as mesas que ele ocupa, e cada pessoa ganha a própria
// comanda (uma mesa por dentro: itens, envio, conta, QR, pagamento e fechamento). O que já estava lançado vai para a
// comanda "Mesa toda". As outras mesas do grupo aparecem no painel como "grupo da Mesa X".
function comandasDe(id) { return Object.values(S.mesas).filter(x => x.grupo === id).sort((a, b) => (a.abertaEm || 0) - (b.abertaEm || 0) || String(a.pessoa || '').localeCompare(String(b.pessoa || ''), 'pt-BR')); }
const lerNomes = s => String(s || '').split(/[,;\n]+/).map(x => x.trim()).filter(Boolean).map(x => x[0].toUpperCase() + x.slice(1));
function telaGrupo(id, m) {
  const cs = comandasDe(id); const g = m.comandas || {};
  const tot = r2(cs.reduce((s, c) => s + subtotal(c.itens), 0)); const pendT = cs.reduce((s, c) => s + itensValidos(c.itens).filter(i => !i.enviado).length, 0);
  let h = `<div class="mesa-topo"><button class="bt-ic" data-a="voltarMesas">${ic('arrow_back')}</button><h1 style="margin:0;flex:1">${esc(rotuloMesa(id))}${g.nome ? ' · ' + esc(g.nome) : ''} ${pontoMesa(id)}</h1></div>
    <p class="sub" style="margin-top:-6px">${ic('groups')} Comandas individuais · mesas ${(g.mesas || [id]).map(esc).join(' · ')} · ${cs.length} ${cs.length === 1 ? 'comanda' : 'comandas'} · ${R(tot)}</p>
    <div class="comandas">${cs.map(c => { const p = itensValidos(c.itens).filter(i => !i.enviado).length; const q = quitada(c);
      return `<button class="comanda ${q ? 'paga' : ''}" data-a="verMesa" data-id="${c.id}"><span class="cm-n">${esc(c.pessoa || c.label)} ${pontoMesa(c.id)}</span><b>${R(subtotal(c.itens))}</b>
        <small>${p ? `<span style="color:var(--laranja);font-weight:700">${p} a enviar</span>` : itensValidos(c.itens).length ? itensValidos(c.itens).length + ' itens' : 'vazia'}${q ? ' · pago ✓' : ''}${(c.clientes || []).length ? ' · ' + ic('chat') : ''}</small></button>`; }).join('')}</div>
    <div class="linha" style="margin-top:12px"><input id="pessoasG" class="inp" style="flex:1;min-width:0" data-f="pessoasG" placeholder="Mais gente: Ana, Bruno" autocomplete="off" value="${esc(F.pessoasG || '')}" data-enter="addPessoas" data-id="${id}"><button class="bt" data-a="addPessoas" data-id="${id}">${ic('person_add')} Abrir</button></div>`;
  if (pendT) h += `<div class="barra-acao"><button class="bt pri grande" style="flex:1" data-a="enviarGrupo" data-id="${id}">${ic('send')} Enviar tudo do grupo (${pendT} ${pendT > 1 ? 'itens' : 'item'})</button></div>`;
  h += `<p class="sub">Toque numa pessoa para lançar o que ela pediu (pode lançar várias e enviar tudo de uma vez aqui). Cada uma tem a própria conta e pagamento.</p>`;
  if (!cs.length) h += `<button class="bt verm bloco" style="margin-top:8px" data-a="encerrarGrupo" data-id="${id}">${ic('done_all')} Encerrar o grupo e liberar as mesas</button>`;
  return h;
}
A.comandas = d => {
  const id = d.id; const m = S.mesas[id]; if (!m || m.grupo) return;
  if (m.junto) { toast('Mesas juntas têm uma conta só: separe antes de abrir comandas'); return; }
  const sel = new Set([id]); F.gNome = ''; F.gPessoas = (m.nomes || []).join(', ');
  const temAlgo = () => !vazia(m);
  abrirModal({
    foco: 'gPessoas',
    render() {
      const n = cfg().mesas || 14; const nums = []; for (let i = 1; i <= n; i++) nums.push(String(i));
      const ps = lerNomes(F.gPessoas); const ms = [...sel].sort((a, b) => a.localeCompare(b, 'pt-BR', { numeric: true }));
      return `<div class="entre"><h2>${ic('groups')} Comandas individuais</h2><button class="bt-ic" data-a="fecharModal">${ic('close')}</button></div>
        <p class="sub" style="margin:0 0 6px">Para grupo grande (evento, aniversário): cada pessoa com a própria comanda, conta e pagamento.</p>
        <div class="secao-t">1 · Mesas que o grupo usa (toque)</div>
        <div class="chips mesas-chips">${nums.map(x => { const ocup = S.mesas[x] && x !== id; return `<button class="chip ${sel.has(x) ? 'on' : ''}" data-a="gMesa" data-c="${x}" ${ocup ? 'disabled' : ''}>${x}</button>`; }).join('')}</div>
        <div class="secao-t">2 · Quem está no grupo</div>
        <textarea id="gPessoas" class="inp" data-f="gPessoas" rows="3" placeholder="Ana, Bruno, Carla (vírgula ou um por linha)">${esc(F.gPessoas || '')}</textarea>
        <div class="campo" style="margin-top:10px"><label for="gNome">Nome do grupo (opcional)</label><input id="gNome" class="inp" data-f="gNome" placeholder="Ex.: Aniversário da Ana" autocomplete="off" value="${esc(F.gNome || '')}"></div>
        ${temAlgo() ? '<p class="sub">O que já está lançado nesta mesa vai para a comanda "Mesa toda" (para dividir no fim).</p>' : ''}
        <div class="entre rodape-m"><div><div class="sub">Mesas ${ms.join(', ')}</div><div style="font-size:18px;font-weight:500">${ps.length} ${ps.length === 1 ? 'comanda' : 'comandas'}</div></div>
          <button class="bt pri grande" data-a="ok" ${ps.length || temAlgo() ? '' : 'disabled'}>${ic('groups')} Abrir comandas</button></div>`;
    },
    campo(k) { if (k === 'gPessoas') pintarModal(); },
    gMesa(dd) { if (dd.c === id) return; if (sel.has(dd.c)) sel.delete(dd.c); else sel.add(dd.c); pintarModal(); },
    ok() {
      const ps = lerNomes(F.gPessoas); const ms = [...sel].sort((a, b) => a.localeCompare(b, 'pt-BR', { numeric: true })); const nomeG = String(F.gNome || '').trim(); const t = agora();
      const ids = ps.map(() => id + '-' + uid().slice(0, 5)); const idTodo = id + '-' + uid().slice(0, 5); const rot = rotuloMesa(id);
      const livres = ms.filter(x => x !== id && !S.mesas[x]); // antes da prévia na tela (que já ocupa as mesas)
      fecharModal(); S.ui.mesa = id; window.scrollTo(0, 0);
      const pr = DB.mutate('mesas', id, (mm, ops) => {
        if (!mm || mm.comandas || mm.grupo) return undefined;
        const nova = (cid, nome, extra) => Object.assign({ id: cid, label: nome + ' · ' + rot, nomes: [nome], pessoa: nome, grupo: id, itens: [], pagamentos: [], dez: true, clientes: [], abertaEm: t + ids.indexOf(cid) + 1, por: quem(), log: [logLinha('abriu a comanda de ' + nome)] }, extra || {});
        if ((mm.itens || []).length || (mm.pagamentos || []).length) ops.push({ op: 'set', c: 'mesas', id: idTodo, data: nova(idTodo, 'Mesa toda', { itens: mm.itens || [], pagamentos: mm.pagamentos || [], estornos: mm.estornos || [], dez: mm.dez, clientes: mm.clientes || [], abertaEm: mm.abertaEm, log: (mm.log || []).concat(logLinha('virou a comanda Mesa toda do grupo')) }) });
        ps.forEach((p, i) => ops.push({ op: 'set', c: 'mesas', id: ids[i], data: nova(ids[i], p) }));
        livres.forEach(x => ops.push({ op: 'set', c: 'mesas', id: x, data: { id: x, vinculo: id, label: '', nomes: [], itens: [], pagamentos: [], clientes: [], abertaEm: t, por: quem(), log: [logLinha('entrou no grupo da ' + rot)] } }));
        mm.comandas = { mesas: ms, nome: nomeG, desde: t }; mm.itens = []; mm.pagamentos = []; mm.estornos = []; mm.clientes = []; if (ps.length) mm.nomes = ps;
        mm.log = (mm.log || []).concat(logLinha('ativou comandas individuais: ' + ps.length + ' pessoas, mesas ' + ms.join(', ')));
        return mm;
      });
      render(); return pr;
    }
  });
};
A.addPessoas = d => {
  const id = d.id; const ps = lerNomes(F.pessoasG); if (!ps.length) { toast('Escreva o nome (ou vários, separados por vírgula)'); const el = $('#pessoasG'); if (el) el.focus(); return; }
  const t = agora(); const ids = ps.map(() => id + '-' + uid().slice(0, 5)); const rot = rotuloMesa(id); F.pessoasG = '';
  const pr = DB.mutate('mesas', id, (mm, ops) => {
    if (!mm || !mm.comandas) return undefined;
    ps.forEach((p, i) => ops.push({ op: 'set', c: 'mesas', id: ids[i], data: { id: ids[i], label: p + ' · ' + rot, nomes: [p], pessoa: p, grupo: id, itens: [], pagamentos: [], dez: true, clientes: [], abertaEm: t + i, por: quem(), log: [logLinha('abriu a comanda de ' + p)] } }));
    mm.nomes = (mm.nomes || []).concat(ps); mm.log = (mm.log || []).concat(logLinha('mais comandas: ' + ps.join(', '))); return mm;
  });
  render(); return pr;
};
A.enviarGrupo = async d => {
  let n = 0;
  for (const c of comandasDe(d.id)) { if (itensValidos(c.itens).some(i => !i.enviado)) { await A.enviarMesa({ id: c.id }); n++; } }
  if (n > 1) toast('Grupo enviado: ' + n + ' comandas');
};
A.encerrarGrupo = d => {
  const id = d.id; if (comandasDe(id).length) { toast('Feche as comandas antes'); return; }
  const ops = [{ op: 'del', c: 'mesas', id }].concat(Object.values(S.mesas).filter(x => x.vinculo === id).map(x => ({ op: 'del', c: 'mesas', id: x.id })));
  S.ui.mesa = null; render(); toast(rotuloMesa(id) + ': grupo encerrado, mesas livres');
  return DB.batch(ops);
};
// Mesa aberta por engano e ainda vazia: libera sem código (não há o que conferir)
A.liberarMesa = d => {
  const id = d.id; const m0 = S.mesas[id]; if (!m0 || !vazia(m0)) return;
  S.ui.mesa = m0.grupo || null; render();
  return DB.mutate('mesas', id, (mm, ops) => { if (!mm || !vazia(mm) || mm.comandas) return undefined; delJuntas(mm, ops); return null; }).then(() => { toast(S.mesas[id] ? 'A mesa tem lançamentos: use Zerar' : (m0.label || rotuloMesa(id)) + ' liberada'); });
};function previaEnvio(pend) {
  const sel = pend.some(i => i.sel);
  const coz = pend.filter(i => temSetor(i, 'cozinha')), bar = pend.filter(i => temSetor(i, 'bar'));
  const partes = [];
  if (coz.length) {
    let g = sel ? [coz.filter(i => i.sel), coz.filter(i => !i.sel)] : [coz.filter(i => i.tipo === 'aperitivo'), coz.filter(i => i.tipo !== 'aperitivo')];
    g = g.filter(x => x.length);
    partes.push(g.length > 1 ? `Cozinha em 2 cards: 1º ${g[0].map(i => i.nome).join(', ')}; depois o resto` : 'Cozinha: 1 card com tudo');
  }
  if (bar.length) {
    const jp = bar.filter(i => i.comPrato).length;
    partes.push(`Bar: ${bar.length - jp} agora${jp ? `, ${jp} com o prato` : ''}`);
  }
  return partes.join(' · ');
}
// --- desconto no item: toca no item, digita d100 / d50 / d5 (qualquer valor), confirma com código de gerente ou sócio ---
function precoHtml(it, id) {
  const tem = temDesc(it);
  return `<div class="pr toca" data-a="descontoItem" data-id="${id}" data-u="${it.uid}" title="Desconto (código de gerente ou sócio)">${tem ? `<s class="sub">${R(precoCheio(it))}</s><br>` : ''}${R(precoItem(it))}</div>`;
}
function tagDesconto(it, id) { const d = it.desconto; return temDesc(it) ? `<div><span class="tag desc">${ic('sell')} −${txtDesc(d)} · autorizou ${esc(d.autorizou)}${d.motivo ? ' · ' + esc(d.motivo) : ''}</span>${id != null ? ` <button class="bt-mini" data-a="tirarDescItem" data-id="${esc(id)}" data-u="${it.uid}" title="Tirar o desconto (código de gerente ou sócio)">${ic('close')} tirar desconto</button>` : ''}</div>` : ''; }
// v39 (JP, 05/12/2026): "me dá a opção de remover um desconto já aplicado". Um toque, com o código do gerente ou sócio.
A.tirarDescItem = d => {
  const id = d.id, u = d.u; const m0 = S.mesas[id]; const it0 = m0 && (m0.itens || []).find(i => i.uid === u); if (!it0 || !temDesc(it0)) return;
  pedirAutorizacao('Tirar o desconto de ' + txtDesc(it0.desconto) + ' em ' + it0.nome + '?', async (pe, motivo) => {
    await DB.mutate('mesas', id, mm => { const it = mm && (mm.itens || []).find(i => i.uid === u); if (!it || !it.desconto) return undefined; const tx = txtDesc(it.desconto); delete it.desconto; mm.log = (mm.log || []).concat({ t: agora(), quem: quem(), o: 'tirou o desconto de ' + tx + ' em ' + it.nome + ' · autorizado por ' + pe.nome + ' · ' + motivo }); return mm; });
    toast('Desconto tirado: ' + it0.nome + ' volta a ' + R(precoCheio(it0)));
  }, ['Lançado errado', 'Cliente não aceitou', 'Desconto já dado na conta', 'Outro']);
};
// v39 (JP, 05/12/2026): desconto na conta toda, em % ou R$, com o código do gerente ou sócio. "Desconto também nos 10%"
// vem marcado (os 10% contam sobre o valor com desconto); desmarcado, os 10% contam sobre o subtotal cheio.
A.descontoConta = d => {
  const id = d.id; const m0 = S.mesas[id]; if (!m0) return;
  const d0 = m0.descConta; S.ui.dcTipo = d0 && d0.fixo != null ? 'c' : 'd'; S.ui.dcDez = !(d0 && d0.noDez === false);
  F.dcV = d0 ? String(d0.fixo != null ? d0.fixo : d0.pct).replace('.', ',') : ''; F.dcMot = (d0 && d0.motivo) || ''; F.pinDC = '';
  const lerV = () => { const v = parseFloat(String(F.dcV || '').replace(',', '.')); if (!(v > 0)) return null; return S.ui.dcTipo === 'c' ? { fixo: r2(v) } : v <= 100 ? { pct: r2(v) } : null; };
  abrirModal({
    foco: 'dcV',
    render() {
      const m = S.mesas[id]; if (!m) return '<div class="vazio">Mesa fechada.</div><button class="bt bloco" data-a="fecharModal">OK</button>';
      const x = lerV(), tp = S.ui.dcTipo; const prev = x ? contaMesa(Object.assign({}, m, { descConta: Object.assign({}, x, { noDez: S.ui.dcDez }) })) : null; const atual = contaMesa(m);
      return `<div class="entre"><h2>${ic('sell')} Desconto na conta · ${esc(m.label || rotuloMesa(id))}</h2><button class="bt-ic" data-a="fecharModal">${ic('close')}</button></div>
        <p class="sub" style="margin:0 0 10px">Subtotal ${R(atual.tot)}${atual.desc ? ' · desconto atual − ' + R(atual.desc) : ''}</p>
        <div class="desc-tipo"><button class="chip ${tp === 'd' ? 'on' : ''}" data-a="dcTipo" data-c="d">% porcentagem</button><button class="chip ${tp === 'c' ? 'on' : ''}" data-a="dcTipo" data-c="c">R$ valor</button></div>
        <div class="desc-campo"><span class="desc-pre">${tp === 'c' ? 'R$' : ''}</span><input id="dcV" class="inp" style="font-size:26px;text-align:center" data-f="dcV" inputmode="decimal" enterkeyhint="done" autocomplete="off" placeholder="${tp === 'c' ? '20' : '10'}" value="${esc(F.dcV)}" data-enter="okDC"><span class="desc-pre">${tp === 'd' ? '%' : ''}</span></div>
        <div class="chips" style="justify-content:center;margin-top:8px">${[['d', '5', '5%'], ['d', '10', '10%'], ['d', '15', '15%'], ['c', '10', 'R$ 10'], ['c', '20', 'R$ 20']].map(([t, v, r]) => `<button class="chip" data-a="dcRapido" data-c="${t}${v}">${r}</button>`).join('')}</div>
        <label class="total-linha" style="cursor:pointer;margin-top:10px"><span><input type="checkbox" data-a="dcDez" ${S.ui.dcDez ? 'checked' : ''}> Desconto também nos 10%</span><span class="sub">${S.ui.dcDez ? '10% sobre o valor com desconto' : '10% sobre o subtotal cheio'}</span></label>
        <div class="desc-prev" id="dcPrev">${prev ? `<b>− ${R(prev.desc)}</b> · total ${R(atual.com)} → <b>${R(prev.com)}</b>${prev.temDez ? ` <span class="sub">(10%: ${R(prev.dez)})</span>` : ''}` : tp === 'c' ? 'Digite o valor em reais a tirar da conta.' : 'Digite a porcentagem (de 1 a 100).'}</div>
        <input id="dcMot" class="inp" style="margin-top:10px" data-f="dcMot" autocomplete="off" placeholder="Motivo (ex.: demorou, cliente fiel, aniversário)" value="${esc(F.dcMot)}">
        <div class="campo" style="margin-top:10px"><label for="pinDC">Código do gerente ou sócio</label>${inputPin('pinDC', 'okDC')}</div>
        <div class="linha">${m.descConta ? `<button class="bt txt verm" data-a="tirarDC">${ic('close')} Tirar o desconto</button>` : `<button class="bt" data-a="fecharModal">Voltar</button>`}<span style="flex:1"></span><button class="bt pri" data-a="okDC">${ic('sell')} Aplicar</button></div>`;
    },
    campo(f) { if (f !== 'dcV') return; const el = $('#dcPrev'); const m = S.mesas[id]; const x = lerV(); if (!el || !m) return; if (!x) { el.textContent = S.ui.dcTipo === 'c' ? 'Digite o valor em reais a tirar da conta.' : 'Digite a porcentagem (de 1 a 100).'; return; } const p = contaMesa(Object.assign({}, m, { descConta: Object.assign({}, x, { noDez: S.ui.dcDez }) })); el.innerHTML = `<b>− ${R(p.desc)}</b> · total ${R(contaMesa(m).com)} → <b>${R(p.com)}</b>${p.temDez ? ` <span class="sub">(10%: ${R(p.dez)})</span>` : ''}`; },
    dcTipo(dd) { S.ui.dcTipo = dd.c; pintarModal(); const e = $('#dcV'); if (e) e.focus(); },
    dcRapido(dd) { S.ui.dcTipo = dd.c[0]; F.dcV = dd.c.slice(1); pintarModal(); const p = $('#pinDC'); if (p) p.focus(); },
    dcDez() { S.ui.dcDez = !S.ui.dcDez; pintarModal(); },
    async okDC() {
      const x = lerV(); if (!x) { toast(S.ui.dcTipo === 'c' ? 'Digite o valor, ex.: 20' : 'Digite a porcentagem, de 1 a 100'); return; }
      const pe = await pessoaPorPin(F.pinDC, ACESSO_TOTAL); F.pinDC = '';
      if (!pe) { toast('Código não confere (só gerente ou sócio)'); pintarModal(); return; }
      const motivo = (F.dcMot || '').trim(), eu = quem(), t = agora(), dz = S.ui.dcDez;
      const dc = Object.assign({}, x, { noDez: dz, motivo, pediu: eu, autorizou: pe.nome, ts: t });
      const tx = x.fixo != null ? R(x.fixo) : pctTxt(x.pct);
      await DB.mutate('mesas', id, mm => { if (!mm) return undefined; mm.descConta = dc; mm.log = (mm.log || []).concat({ t, quem: eu, o: 'desconto de ' + tx + ' na conta' + (dz ? '' : ' (10% sobre o cheio)') + ' · autorizado por ' + pe.nome + (motivo ? ' · ' + motivo : '') }); return mm; });
      fecharModal(); toast('Desconto de ' + tx + ' na conta');
    },
    async tirarDC() {
      const pe = await pessoaPorPin(F.pinDC, ACESSO_TOTAL); F.pinDC = '';
      if (!pe) { toast('Digite o código do gerente ou sócio para tirar o desconto'); pintarModal(); const p = $('#pinDC'); if (p) p.focus(); return; }
      const eu = quem(), t = agora();
      await DB.mutate('mesas', id, mm => { if (!mm || !mm.descConta) return undefined; delete mm.descConta; mm.log = (mm.log || []).concat({ t, quem: eu, o: 'tirou o desconto da conta · autorizado por ' + pe.nome }); return mm; });
      fecharModal(); toast('Desconto da conta tirado');
    }
  });
};
// Desconto (JP, 24 e 26/11/2026): d50 tira 50% (d100 zera o item); c5,40 tira R$ 5,40 (o valor exato depois do c).
// d0 ou c0 tira o desconto. Sempre com código de gerente ou sócio.
function lerDesc(s) {
  const t = String(s || '').trim().replace(/\s+/g, '');
  let m = t.match(/^c(?:r\$)?(\d{1,4}(?:[.,]\d{1,2})?)$/i); if (m) return { fixo: parseFloat(m[1].replace(',', '.')) };
  m = t.match(/^d?(\d{1,3}(?:[.,]\d{1,2})?)%?$/i); if (m) { const v = parseFloat(m[1].replace(',', '.')); return v >= 0 && v <= 100 ? { pct: v } : null; }
  return null;
}
A.descontoItem = d => {
  const id = d.id, u = d.u; const m0 = S.mesas[id]; const it0 = m0 && m0.itens.find(i => i.uid === u); if (!it0 || it0.cancelado) return;
  const d0 = it0.desconto; S.ui.descTipo = d0 && d0.fixo != null ? 'c' : 'd'; F.descM = d0 && d0.fixo != null ? String(d0.fixo).replace('.', ',') : d0 && d0.pct > 0 ? String(d0.pct).replace('.', ',') : ''; F.motivoD = (d0 && d0.motivo) || ''; F.pinM = '';
  // v22 (JP, 27/11/2026): teclado numérico direto. Escolhe % ou R$ no toque e digita só o número (d/c digitado ainda vale).
  const lerUI = () => { const t = String(F.descM || '').trim(); return /^[dc]/i.test(t) ? lerDesc(t) : lerDesc((S.ui.descTipo === 'c' ? 'c' : 'd') + t); };
  abrirModal({
    foco: 'descM',
    render() {
      const m = S.mesas[id]; const it = m && m.itens.find(i => i.uid === u); if (!it) return '<div class="vazio">Item não está mais na mesa.</div><button class="bt bloco" data-a="fecharModal">OK</button>';
      const c = precoCheio(it); const x = lerUI(); const ok = !!x; const tp = S.ui.descTipo === 'c' ? 'c' : 'd';
      const tira = x ? (x.fixo != null ? Math.min(c, x.fixo) : c * x.pct / 100) : 0; const zero = x && ((x.fixo != null && x.fixo === 0) || x.pct === 0);
      return `<div class="entre"><h2>Desconto</h2><button class="bt-ic" data-a="fecharModal">${ic('close')}</button></div>
        <p class="sub" style="margin:0 0 10px">${esc(it.nome)} · ${R(c)}</p>
        <div class="desc-tipo"><button class="chip ${tp === 'd' ? 'on' : ''}" data-a="descTipo" data-c="d">% porcentagem</button><button class="chip ${tp === 'c' ? 'on' : ''}" data-a="descTipo" data-c="c">R$ valor</button></div>
        <div class="desc-campo"><span class="desc-pre">${tp === 'c' ? 'R$' : ''}</span><input id="descM" class="inp" style="font-size:26px;text-align:center;letter-spacing:.04em" data-f="descM" data-vivo inputmode="decimal" pattern="[0-9]*[.,]?[0-9]*" enterkeyhint="done" autocomplete="off" autocapitalize="off" placeholder="${tp === 'c' ? '5,40' : '50'}" value="${esc(F.descM)}" data-enter="okD"><span class="desc-pre">${tp === 'd' ? '%' : ''}</span></div>
        <div class="chips" style="justify-content:center;margin-top:8px">${[['d', '100', '100%'], ['d', '50', '50%'], ['d', '10', '10%'], ['c', '5', 'R$ 5'], ['c', '10', 'R$ 10']].map(([t, v, r]) => `<button class="chip" data-a="descRapido" data-c="${t}${v}">${r}</button>`).join('')}</div>
        <div class="desc-prev">${!String(F.descM || '').trim() ? (tp === 'c' ? 'Digite o valor em reais a tirar (5,40 = R$ 5,40).' : 'Digite a porcentagem (50 = 50%; 100 zera o item).') + ' 0 tira o desconto.' : !ok ? '<span style="color:var(--vermelho)">' + (tp === 'c' ? 'Digite um valor, ex.: 5,40' : 'Digite um número de 0 a 100') + '</span>' : zero ? 'Sem desconto: volta a ' + R(c) : `${x.fixo != null ? '<b>' + R(Math.min(c, x.fixo)) + '</b> de desconto' : '<b>' + pctTxt(x.pct) + '</b> de desconto'}: ${R(c)} → <b>${R(c - tira)}</b> <span class="sub">(−${R(tira)})</span>${x.fixo != null && x.fixo > c ? '<br><span class="sub">o desconto não passa do preço do item</span>' : ''}`}</div>
        <input id="motivoD" class="inp" style="margin-top:10px" data-f="motivoD" autocomplete="off" placeholder="Motivo (ex.: demorou, cliente fiel, saiu errado)" value="${esc(F.motivoD)}">
        <div class="campo" style="margin-top:10px"><label for="pinM">Código do gerente ou sócio</label>${inputPin('pinM', 'okD')}</div>
        <div class="linha"><button class="bt" data-a="fecharModal">Voltar</button><span style="flex:1"></span><button class="bt pri" data-a="okD" ${ok ? '' : 'disabled'}>${ic('sell')} Aplicar</button></div>`;
    },
    descRapido(dd) { S.ui.descTipo = dd.c[0]; F.descM = dd.c.slice(1); pintarModal(); const p = $('#pinM'); if (p) p.focus(); },
    descTipo(dd) { S.ui.descTipo = dd.c; pintarModal(); const e = $('#descM'); if (e) e.focus(); },
    async okD() {
      const x = lerUI(); if (!x) { toast(S.ui.descTipo === 'c' ? 'Digite o valor, ex.: 5,40' : 'Digite a porcentagem, ex.: 50'); return; }
      const pe = await pessoaPorPin(F.pinM, ACESSO_TOTAL); F.pinM = '';
      if (!pe) { toast('Código não confere (só gerente ou sócio)'); pintarModal(); return; }
      const motivo = (F.motivoD || '').trim(); let txt = '';
      await DB.mutate('mesas', id, mm => {
        const it = mm && mm.itens.find(i => i.uid === u); if (!it) return undefined;
        const c = precoCheio(it); const zero = (x.fixo != null && x.fixo === 0) || x.pct === 0;
        if (zero) { if (!it.desconto) return undefined; txt = 'tirou o desconto de ' + it.nome; delete it.desconto; }
        else {
          const valor = r2(x.fixo != null ? Math.min(c, x.fixo) : c * x.pct / 100);
          it.desconto = Object.assign({ pct: r2(c > 0 ? valor / c * 100 : 0), cheio: c, valor, pediu: quem(), autorizou: pe.nome, motivo, ts: agora() }, x.fixo != null ? { fixo: valor } : { pct: x.pct });
          txt = 'desconto de ' + txtDesc(it.desconto) + ' em ' + it.nome;
        }
        mm.log = (mm.log || []).concat({ t: agora(), quem: quem(), o: txt + ' · autorizado por ' + pe.nome + (motivo ? ' · ' + motivo : '') });
        return mm;
      });
      fecharModal(); if (txt) toast(txt[0].toUpperCase() + txt.slice(1));
    }
  });
};
// --- trocas no item (v21, JP 26/11/2026): toca no nome do prato, abre os ingredientes (da ficha técnica); toque num
// ingrediente = "sem" ele; a caixa de texto diz o que vai no lugar. Só antes de enviar: depois, a cozinha já tem o card.
// Na TV a troca sai em destaque laranja, com a faixa "TEM TROCA" no card.
function ingredientesDe(pt) {
  if (!pt || !pt.cod) return [];
  try {
    const r = calcFicha(pt.cod); const vis = new Set();
    return r.linhas.filter(x => x.ins && x.ins.tipo !== 'Embalagem').map(x => x.ins.nome).filter(n => { const k = norm(n); if (vis.has(k)) return false; vis.add(k); return true; });
  } catch (e) { return []; }
}
// v50 (JP, 13/12/2026): "clicar no nome do produto antes de enviar e, na caixa que abre, selecionar se é partido ao meio,
// meia porção, para viagem, com ingrediente a menos (o que não vai e o que vai no lugar)". A meia porção muda o preço.
const podePartir = p => p.chapa === 'burguer';
const podeMeia = it => { const p = P[it.cod]; return !!(p && p.tipo === 'aperitivo' && (it.partes || []).length === 1); };
function porMeia(it, on) {
  const p = P[it.cod], pt = it.partes[0]; if (!podeMeia(it) || !!pt.meia === !!on) return;
  it.base = on ? r2(p.preco / 2) : p.preco; it.nome = p.nome + (on ? ' (meia porção)' : '');
  pt.det = String(pt.det || '').split(' · ').filter(x => x && x !== 'MEIA PORÇÃO').concat(on ? 'MEIA PORÇÃO' : []).join(' · ');
  if (on) { pt.meia = true; if (p.fritas) pt.fritas = { G: 'M', M: 'P', P: 'P' }[p.fritas] || p.fritas; } else { delete pt.meia; delete pt.fritas; }
}
A.trocasItem = d => {
  const id = d.id, u = d.u; const m0 = S.mesas[id]; const it0 = m0 && m0.itens.find(i => i.uid === u); if (!it0 || it0.cancelado) return;
  assinarFicha();
  const sem = (it0.partes || []).map(p => (p.sem || []).slice());
  const partir = (it0.partes || []).map(p => !!p.partir); let viagem = !!(it0.partes || []).length && it0.partes.every(p => p.viagem), meia = !!((it0.partes || [])[0] || {}).meia;
  (it0.partes || []).forEach((p, k) => { F['trc' + k] = p.troca || ''; F['nvi' + k] = p.naoVai || ''; F['lug' + k] = p.lugar || ''; });
  abrirModal({
    foco: it0.enviado || !ehBebida(it0) ? null : 'trc0',
    render() {
      const m = S.mesas[id]; const it = m && m.itens.find(i => i.uid === u); if (!it) return '<div class="vazio">Item não está mais na mesa.</div><button class="bt bloco" data-a="fecharModal">OK</button>';
      const ro = !!it.enviado; const varias = (it.partes || []).length > 1;
      const beb = ehBebida(it);
      let h = `<div class="entre"><h2>${beb ? 'Detalhe para o bar' : 'Ajustes do item'}</h2><button class="bt-ic" data-a="fecharModal">${ic('close')}</button></div>
        <p class="sub" style="margin:0 0 10px">${esc(it.nome)}${ro ? '' : beb ? '' : ' · vale para este item; vai em destaque para a cozinha'}</p>`;
      if (ro) h += `<div class="card" style="background:var(--amarelo-cl, #fef7e0);border:0;padding:10px 12px;margin-bottom:10px">${ic('info')} Este item já foi para a cozinha. Para mudar agora, mande um recado neste produto; se mudar o preço, cancele e lance de novo.</div>${S.cards.some(c => c.setor === 'cozinha' && c.status !== 'feito' && c.blocos.some(b => b.item === u)) ? `<button class="bt ton bloco" style="margin-bottom:10px" data-a="recado">${ic('edit_note')} Mandar recado para a cozinha</button>` : ''}`;
      else h += `<div class="chips aj-chips"><button class="chip ${viagem ? 'on' : ''}" data-a="ajViagem">${ic(viagem ? 'check_box' : 'check_box_outline_blank')} Para viagem</button>${podeMeia(it) ? `<button class="chip ${meia ? 'on' : ''}" data-a="ajMeia">${ic(meia ? 'check_box' : 'check_box_outline_blank')} Meia porção <span class="sub">${Rc(r2(P[it.cod].preco / 2))}</span></button>` : ''}${!varias && podePartir(it.partes[0] || {}) ? `<button class="chip ${partir[0] ? 'on' : ''}" data-a="ajPartir" data-k="0">${ic(partir[0] ? 'check_box' : 'check_box_outline_blank')} Partir ao meio</button>` : ''}</div>`;
      (it.partes || []).forEach((p, k) => {
        const ings = ingredientesDe(p); const desc = p.cod && P[p.cod] && P[p.cod].desc;
        h += `<div class="troca-parte">${varias ? `<div class="secao-t" style="margin-top:6px">${esc(p.nome)}</div>` : ''}`;
        if (ro) { const t = [p.viagem ? 'para viagem' : '', p.partir ? 'partir ao meio' : '', p.meia ? 'meia porção' : ''].filter(Boolean).concat(trocasParte(p)); h += t.length ? `<div class="kx kx-m">${t.map(x => `<span>${esc(x)}</span>`).join('')}</div>` : '<p class="sub">Sem ajuste.</p>'; h += '</div>'; return; }
        if (varias && podePartir(p)) h += `<div class="chips" style="margin-bottom:8px"><button class="chip ${partir[k] ? 'on' : ''}" data-a="ajPartir" data-k="${k}">${ic(partir[k] ? 'check_box' : 'check_box_outline_blank')} Partir ao meio</button></div>`;
        if (ings.length) h += `<div class="chips">${ings.map(n => { const on = sem[k].includes(n); return `<button class="chip ing ${on ? 'sem' : ''}" data-a="togIng" data-k="${k}" data-c="${esc(n)}">${on ? ic('block') + ' sem ' : ''}${esc(n)}</button>`; }).join('')}</div>`;
        else if (beb) h += `<p class="sub" style="margin:0 0 6px">Escreva como o cliente quer: aparece em destaque laranja para quem faz no bar.</p>`;
        else h += `<p class="sub" style="margin:0 0 6px">${desc ? esc(desc) + '' : ''}</p>`;
        if (p.setor === 'cozinha') h += `<div class="aj-dupla"><label>${ic('block')} O que não vai<input id="nvi${k}" class="inp" data-f="nvi${k}" autocomplete="off" placeholder="Ex.: picles" value="${esc(F['nvi' + k] || '')}" data-enter="okT"></label><label>${ic('swap_horiz')} O que vai no lugar<input id="lug${k}" class="inp" data-f="lug${k}" autocomplete="off" placeholder="Ex.: rúcula" value="${esc(F['lug' + k] || '')}" data-enter="okT"></label></div>`;
        h += `<input id="trc${k}" class="inp" style="margin-top:8px" data-f="trc${k}" autocomplete="off" placeholder="${beb ? 'Ex.: pouco açúcar, sem gelo' : 'Outro detalhe (ex.: bem passado, molho à parte)'}" value="${esc(F['trc' + k] || '')}" data-enter="okT"></div>`;
      });
      h += ro ? `<button class="bt bloco" style="margin-top:12px" data-a="fecharModal">OK</button>`
        : `<div class="linha" style="margin-top:12px"><button class="bt" data-a="fecharModal">Voltar</button><button class="bt txt" data-a="limparT">Limpar</button><span style="flex:1"></span><button class="bt pri" data-a="okT">${ic('check')} Salvar</button></div>`;
      return h;
    },
    togIng(dd) { const k = +dd.k, n = dd.c; const a = sem[k]; const i = a.indexOf(n); if (i >= 0) a.splice(i, 1); else a.push(n); pintarModal(); },
    ajViagem() { viagem = !viagem; pintarModal(); }, ajMeia() { meia = !meia; pintarModal(); }, ajPartir(dd) { partir[+dd.k] = !partir[+dd.k]; pintarModal(); },
    recado() { const c = S.cards.find(x => x.setor === 'cozinha' && x.status !== 'feito' && x.blocos.some(b => b.item === u)); if (!c) { toast('A cozinha já terminou este item'); return; } return A.notaCard({ id: c.id, u }); },
    limparT() { sem.forEach(a => a.splice(0)); viagem = false; meia = false; partir.fill(false); (it0.partes || []).forEach((p, k) => { F['trc' + k] = F['nvi' + k] = F['lug' + k] = ''; }); pintarModal(); },
    async okT() {
      const novos = sem.map((a, k) => ({ sem: a.slice(), troca: String(F['trc' + k] || '').trim(), naoVai: String(F['nvi' + k] || '').trim(), lugar: String(F['lug' + k] || '').trim(), partir: !!partir[k] }));
      const vg = viagem, me = meia;
      let txt = ''; fecharModal();
      const r = await DB.mutate('mesas', id, mm => {
        const it = mm && mm.itens.find(i => i.uid === u); if (!it || it.enviado) return undefined;
        (it.partes || []).forEach((p, k) => { const n = novos[k] || { sem: [], troca: '' }; if (n.sem.length) p.sem = n.sem; else delete p.sem; ['troca', 'naoVai', 'lugar'].forEach(c => { if (n[c]) p[c] = n[c]; else delete p[c]; }); if (n.partir && podePartir(p)) p.partir = true; else delete p.partir; if (vg) p.viagem = true; else delete p.viagem; });
        if (podeMeia(it)) porMeia(it, me);
        const t = [vg ? 'para viagem' : '', me ? 'meia porção' : '', (it.partes || []).some(p => p.partir) ? 'partir ao meio' : ''].filter(Boolean).concat((it.partes || []).map(trocasParte).flat()); txt = t.length ? 'ajuste em ' + it.nome + ': ' + t.join(', ') : 'tirou os ajustes de ' + it.nome;
        mm.log = (mm.log || []).concat(logLinha(txt)); return mm;
      });
      if (!r || !txt) toast('O item já foi enviado: avise a cozinha'); else toast(txt[0].toUpperCase() + txt.slice(1));
    }
  });
};
A.limparBusca = () => { F.busca = ''; render(); setTimeout(() => { const b = $('#busca'); b && b.focus(); }, 0); };
A.addPrimeiro = d => { const r = buscar(qtdBusca(F.busca).q); if (r[0]) return A.addProd({ id: d.id, c: r[0].cod }); };
// Brownie e alfajor a R$ 10 só como extra de uma sobremesa montada (JP, 25/11/2026): avulso é R$ 13 (83 e 84).
// Sem sobremesa montada na mesa ou na sacola, o 88 vira o 83 e o 89 vira o 84, com aviso.
const ADD_SOBREMESA = { 88: 83, 89: 84 };
const SOB_MONTADA = [53, 85, 86, 87, 43, 50];
function ehSobremesaMontada(cod) { const p = P[cod]; return SOB_MONTADA.includes(+cod) || !!(p && p.cat === 'Sobremesas' && !ADD_SOBREMESA[cod]); }
function temSobremesaMontada(itens) { return (itens || []).some(i => !i.cancelado && ehSobremesaMontada(i.cod)); }
function trocaAddSobremesa(p, itens) {
  if (!p || !ADD_SOBREMESA[p.cod] || temSobremesaMontada(itens)) return p;
  const av = P[ADD_SOBREMESA[p.cod]]; if (!av) return p;
  toast(`Sem sobremesa montada: entrou ${av.nome} avulso, ${R(av.preco)}`); return av;
}
// Sacola do cliente: se a sobremesa saiu, o extra de R$ 10 volta a ser o avulso
function conferirAddsSobremesa(lista) {
  if (temSobremesaMontada(lista)) return false; let mudou = false;
  lista.forEach((it, i) => { const av = ADD_SOBREMESA[it.cod] && P[ADD_SOBREMESA[it.cod]]; if (!av) return; const MI = novoMI(av); MI.delivery = true; const n = montarItem(MI); n.uid = it.uid; lista[i] = n; mudou = true; });
  return mudou;
}
A.addProd = d => {
  const id = d.id; const qb = qtdBusca(F.busca); const p = trocaAddSobremesa(P[+d.c], itensValidos((S.mesas[id] || {}).itens || [])); if (!p) return;
  if (p.tipo === 'adicional') return modalAdicionalAvulso(id, p);
  if (esgotado(p.cod)) toast('Cuidado: ' + p.nome + ' esgotado hoje'); // avisa, não trava: quem está na mesa decide
  // v20: lança na hora, limpa a busca e deixa o teclado aberto para o próximo item da comanda de papel
  const add = async it => {
    // lista = bebidas escolhidas uma a uma no modal (etapa 4.2): já vem com a quantidade certa
    const lote = Array.isArray(it) ? it : [it]; if (!Array.isArray(it)) for (let k = 1; k < qb.n; k++) lote.push(Object.assign(clone(it), { uid: uid() }));
    it = lote[0];
    const pr = DB.mutate('mesas', id, m => { if (!m) return undefined; m.itens = (m.itens || []).concat(lote); m.log = (m.log || []).concat(logLinha('lançou ' + (lote.length > 1 ? lote.length + '× ' : '') + it.nome)); return m; });
    F.busca = ''; const b = $('#busca'); if (b) { b.value = ''; b.focus(); } render();
    if (lote.length > 1) toast(lote.length + '× ' + it.nome);
    const r = await pr; if (!r) toast('A mesa não está mais aberta: o item não entrou');
  };
  if (!precisaModal(p)) return add(montarItem(novoMI(p)));
  modalItem(p, add, { q: qb.q, botao: qb.n > 1 ? 'Adicionar ' + qb.n : '', qtd: qb.n, lista: true });
};function modalAdicionalAvulso(id, p) {
  const m = S.mesas[id]; if (!m) return; const pend = itensValidos(m.itens).filter(i => !i.enviado);
  abrirModal({
    render: () => `<h2>${esc(p.nome)} · ${R(p.preco)}</h2><p class="sub">Em qual item entra? (itens ainda não enviados)</p>
      <div class="itens">${pend.map(it => it.partes.map((pt, k) => pt.setor === 'cozinha' ? `<button class="item" style="cursor:pointer;text-align:left" data-a="okAdd" data-u="${it.uid}" data-k="${k}"><div class="corpo"><div class="nm">${esc(pt.nome)}</div><div class="det">${esc(it.nome)}</div></div></button>` : '').join('')).join('') || '<div class="vazio">Nenhum item a enviar. Lance o prato antes, ou mande avulso.</div>'}</div>
      <div class="linha" style="margin-top:12px"><button class="bt" data-a="fecharModal">Cancelar</button><button class="bt" data-a="okAvulso">Mandar avulso</button></div>`,
    okAdd(d) {
      fecharModal(); F.busca = ''; render();
      return DB.mutate('mesas', id, mm => { const it = mm && mm.itens.find(i => i.uid === d.u); if (!it || it.enviado) return undefined; it.partes[+d.k].adds = (it.partes[+d.k].adds || []).concat({ cod: p.cod, nome: p.nome, preco: p.preco }); it.partes[+d.k].discos = (it.partes[+d.k].discos || 0) + (p.disco || 0); mm.log = (mm.log || []).concat(logLinha('+ ' + p.nome + ' em ' + it.nome)); return mm; });
    },
    okAvulso() {
      const it = montarItem(novoMI(Object.assign({}, p, { tipo: 'simples' })));
      fecharModal(); F.busca = ''; render();
      return DB.mutate('mesas', id, mm => { if (!mm) return undefined; mm.itens = (mm.itens || []).concat(it); mm.log = (mm.log || []).concat(logLinha('lançou ' + p.nome + ' avulso')); return mm; });
    }
  });
}
CH.selItem = (el, d) => { const v = el.checked; return DB.mutate('mesas', d.id, m => { const it = m && m.itens.find(i => i.uid === d.u); if (!it) return undefined; it.sel = v; return m; }); };
CH.comPrato = (el, d) => { const v = el.checked; return DB.mutate('mesas', d.id, m => { const it = m && m.itens.find(i => i.uid === d.u); if (!it) return undefined; it.comPrato = v; return m; }); };
// v26 (JP, 28/11/2026): "a mesa quer o drink agora e a comida mais tarde": o item vai segurado (cozinha e doce em pausa)
CH.segurar = (el, d) => { const v = el.checked; return DB.mutate('mesas', d.id, m => { const it = m && m.itens.find(i => i.uid === d.u); if (!it || it.enviado) return undefined; it.segurar = v; if (v) it.comPrato = false; return m; }); };
// v26 (JP, 28/11/2026): bebida já lançada ganha um + para lançar outra igual; aparece o Enviar e vai para o bar
// Prompt 3B, item 2 (JP, 30/11/2026): "ao clicar no mais eu envio pro barista": a unidade nova já sai enviada, num card
// só dela (o barista recebe só o acréscimo, com o sabor), e na mesa e na conta soma na linha agrupada (2x, 3x)
A.maisUm = d => {
  const m0 = S.mesas[d.id]; const it0 = m0 && m0.itens.find(i => i.uid === d.u); if (!it0) return;
  const t = agora(); const ids = [uid(), uid(), uid()];
  const novo = Object.assign(clone(it0), { uid: uid(), enviado: true, enviadoEm: t, cards: [], sel: false, comPrato: false, segurar: false, por: quem(), ts: t });
  delete novo.cancelado; delete novo.desconto;
  let nCards = 0;
  return DB.mutate('mesas', d.id, (m, ops) => {
    nCards = 0; if (!m) return undefined;
    const x = clone(novo); const cards = cardsDaMesa(m, d.id, [x], t, ids);
    cards.forEach(([, c]) => { ops.push({ op: 'set', c: 'cards', id: c.id, data: c }); x.cards.push(c.id); });
    m.itens = (m.itens || []).concat(x); m.log = (m.log || []).concat(logLinha('lançou mais 1 ' + x.nome + (cards.length ? ' (foi direto para o bar)' : '')));
    nCards = cards.length; return m;
  }).then(() => toast('+1 ' + novo.nome + (nCards ? ' · foi para o bar' : '')));
};
A.tirarItem = d => DB.mutate('mesas', d.id, m => { const it = m && m.itens.find(i => i.uid === d.u); if (!it || it.enviado) return undefined; m.itens = m.itens.filter(i => i.uid !== d.u); m.log = (m.log || []).concat(logLinha('tirou ' + it.nome + ' (antes de enviar)')); return m; });
// Tira do card os blocos de um item e acerta as marcas por posição ("bloco-linha": feitos, saídas, garrafas servidas)
function semBloco(c, u) {
  const fica = []; (c.blocos || []).forEach((b, i) => { if (b.item !== u) fica.push(i); });
  ['feitos', 'saidas', 'servidas'].forEach(k => { if (!c[k]) return; const novo = {}; Object.entries(c[k]).forEach(([p, v]) => { const [bi, li] = p.split('-'); const j = fica.indexOf(+bi); if (j >= 0) novo[j + '-' + li] = v; }); c[k] = novo; });
  c.blocos = fica.map(i => c.blocos[i]); return c.blocos.length ? c : null;
}
A.cancelarItem = d => {
  const m = S.mesas[d.id]; const it = m && m.itens.find(i => i.uid === d.u); if (!it) return;
  pedirAutorizacao('Cancelar ' + it.nome + ' (' + R(precoItem(it)) + ')?', async (p, motivo) => {
    try {
      await DB.mutate('mesas', d.id, mm => { const x = mm && mm.itens.find(i => i.uid === d.u); if (!x || x.cancelado) return undefined; x.cancelado = { pediu: quem(), autorizou: p.nome, motivo, ts: agora(), valor: precoItem(x) }; mm.log = (mm.log || []).concat({ t: agora(), quem: quem(), o: 'cancelou ' + x.nome + ' (já enviado) · autorizado por ' + p.nome + ' · ' + motivo }); return mm; });
      for (const cid of (it.cards || [])) await DB.mutate('cards', cid, c => { if (!c) return undefined; return semBloco(c, it.uid); });
      toast('Cancelado por ' + p.nome);
    } catch (e) { toast(msgErro(e)); }
  });
};
// Zerar mesa (aberta por engano ou lançada errada): só acesso total, com motivo; fica registrado para a conferência
A.zerarMesa = d => {
  const id = d.id; const m0 = S.mesas[id]; if (!m0) return;
  const rot = m0.label || rotuloMesa(id);
  pedirAutorizacao('Zerar a ' + rot + '? Ela volta a ficar livre.', async (p, motivo) => {
    const t = agora();
    // Tudo junto numa transação (v19): o registro da mesa zerada sai com o estado de agora, e um segundo toque não duplica
    try {
      let zerou = false;
      await DB.mutate('mesas', id, (m, ops) => {
        zerou = false; if (!m) return undefined;
        const enviados = itensValidos(m.itens).filter(i => i.enviado);
        const reg = {
          id: 'z' + id + '-' + t, noiteId: m.noiteId || noiteId(), canal: 'salao', marca: 'st', ref: rot + ' (ZERADA)', cancelado: true, zerada: true, nomes: m.nomes || [],
          itens: [], cancelados: enviados.map(i => ({ nome: i.nome, valor: precoItem(i), pediu: quem(), autorizou: p.nome, motivo, ts: t })),
          estornos: (m.pagamentos || []).map(x => Object.assign({}, x, { tiradoPor: quem(), autorizou: p.nome, motivo, tiradoEm: t })),
          garcons: [...new Set((m.itens || []).map(i => i.por).concat([m.por]))].filter(Boolean),
          subtotal: 0, dez: 0, frete: 0, total: 0, pagamentos: [], abertaEm: m.abertaEm, fechadaEm: t, por: quem(),
          log: (m.log || []).concat({ t, quem: quem(), o: 'zerou a mesa · autorizado por ' + p.nome + ' · ' + motivo })
        };
        ops.push({ op: 'set', c: 'vendas', id: reg.id, data: reg }); delJuntas(m, ops);
        zerou = true; return null;
      });
      if (!zerou) { S.ui.mesa = m0.grupo || null; render(); return; }
      const ops = S.cards.filter(c => c.refId === id && c.origem === 'salao' && c.status !== 'feito').map(c => ({ op: 'del', c: 'cards', id: c.id }));
      if (ops.length) await DB.batch(ops);
      S.ui.mesa = m0.grupo || null; render();
      toast(rot + ' zerada por ' + p.nome);
    } catch (e) { toast(msgErro(e)); }
  });
};
A.editarNomes = d => {
  const m = S.mesas[d.id]; if (!m) return; F.nomesE = (m.nomes || []).join(', ');
  abrirModal({
    foco: 'nomesE',
    render: () => `<h2>Quem está na mesa?</h2><input id="nomesE" class="inp" data-f="nomesE" value="${esc(F.nomesE)}" data-enter="ok" autocomplete="off"><div class="linha" style="margin-top:12px"><button class="bt" data-a="fecharModal">Cancelar</button><button class="bt pri" data-a="ok">Salvar</button></div>`,
    ok() { const nomes = String(F.nomesE || '').split(',').map(s => s.trim()).filter(Boolean); fecharModal(); return DB.mutate('mesas', d.id, mm => { if (!mm) return undefined; mm.nomes = nomes; mm.log = (mm.log || []).concat(logLinha('nomes: ' + nomes.join(', '))); return mm; }); }
  });
};
// Cards da cozinha e do bar de uma mesa (aperitivo primeiro, o que foi marcado primeiro, bebida com o prato)
function cardsDaMesa(m, id, pend, t, ids) {
  const sel = pend.some(i => i.sel); const ref = m.grupo ? m.label : (m.label || rotuloMesa(id)) + ((m.nomes || []).length ? ' · ' + m.nomes[0] : '');
  const base = { origem: 'salao', ref, refId: id }; const cards = []; let n = 0; const novoId = () => ids[n++] || uid();
  // card só com os itens que entraram nele (v26: com o filtro, um item pode ficar fora do card do seu setor)
  const poeCard = (setor, g, o, filtro) => { if (!g.length) return; const c = cardNovo(setor, g, Object.assign({}, base, { id: novoId(), criadoEm: t, inicio: t }, o), filtro); const dentro = g.filter(it => c.blocos.some(b => b.item === it.uid)); if (dentro.length) cards.push([dentro, c]); };
  // v26 (JP, 28/11/2026): item "segurar" vai para a cozinha em pausa (e o doce dele também); a bebida sai agora
  const coz = pend.filter(i => temSetor(i, 'cozinha') && !i.segurar), segC = pend.filter(i => temSetor(i, 'cozinha') && i.segurar);
  const gc = sel ? [coz.filter(i => i.sel), coz.filter(i => !i.sel)] : [coz.filter(i => i.tipo === 'aperitivo'), coz.filter(i => i.tipo !== 'aperitivo')];
  gc.filter(g => g.length).forEach((g, k) => poeCard('cozinha', g, { ordem: t + k }));
  poeCard('cozinha', segC, { ordem: t + 5, status: 'pausado', pausadoEm: t, pausadoPor: quem() });
  const bar = pend.filter(i => temSetor(i, 'bar'));
  const jaB = bar.filter(i => !i.comPrato), pratoB = bar.filter(i => i.comPrato);
  const agoraBar = (p, it) => !it.segurar || p.bebida;
  const gb = sel ? [jaB.filter(i => i.sel), jaB.filter(i => !i.sel)] : [jaB];
  gb.filter(g => g.length).forEach((g, k) => poeCard('bar', g, { ordem: t + k }, agoraBar));
  poeCard('bar', jaB.filter(i => i.segurar), { ordem: t + 6, status: 'pausado', pausadoEm: t, pausadoPor: quem() }, p => !p.bebida);
  if (pratoB.length) { const lib = t + (cfg().minPrato || 15) * 60000; cards.push([pratoB, cardNovo('bar', pratoB, Object.assign({}, base, { id: novoId(), criadoEm: t, inicio: t, status: 'espera', liberaEm: lib, ordem: lib }))]); }
  return cards;
}
// Enviar (v19): a mesa e os cards gravam juntos, numa transação só. Ou vai tudo ou nada; e se dois toques ou dois
// aparelhos mandarem ao mesmo tempo, o segundo encontra os itens já enviados e não duplica o pedido na cozinha.
A.enviarMesa = async d => {
  const id = d.id; const m0 = S.mesas[id]; if (!m0 || !itensValidos(m0.itens).some(i => !i.enviado)) return;
  const t = agora(); const ids = [uid(), uid(), uid(), uid(), uid(), uid()]; let nCards = 0;
  await DB.mutate('mesas', id, (mm, ops) => {
    nCards = 0;
    if (!mm) return undefined;
    const pend = itensValidos(mm.itens).filter(i => !i.enviado); if (!pend.length) return undefined;
    const cards = cardsDaMesa(mm, id, pend, t, ids);
    cards.forEach(([g, c]) => {
      ops.push({ op: 'set', c: 'cards', id: c.id, data: c });
      g.forEach(it => { const x = mm.itens.find(i => i.uid === it.uid); if (x) x.cards = (x.cards || []).concat(c.id); });
    });
    mm.itens.forEach(x => { if (pend.some(p => p.uid === x.uid)) { x.enviado = true; x.sel = false; x.enviadoEm = t; } });
    mm.log = (mm.log || []).concat(logLinha('enviou ' + pend.length + ' itens em ' + cards.length + ' card(s)'));
    nCards = cards.length; return mm;
  });
  if (nCards) toast('Enviado: ' + nCards + ' card(s)');
};

// --- conta, QR do cliente, receber ---
const AVISO_MAQ = 'Em breve o atendente vai trazer a maquininha 😌';
// Sugestões de divisão da conta: 2, 3 e 4 pessoas e o número da mesa (sem repetir), só quando a conta tem valor
function sugestoesDivisao(tot, n) { if (!(tot > 0)) return []; return [...new Set([2, 3, 4, n].filter(k => k > 1))].sort((a, b) => a - b); }
function contaTexto(m, n) {
  const val = itensValidos(m.itens); const c = contaMesa(m); const tot = c.tot;
  let s = `*${NOME_CURTO}* · ${m.label || rotuloMesa(m.id)}\n${(m.nomes || []).join(', ')}\n`;
  // v39: pratos de um lado, bebidas do outro
  blocosConta(val).forEach(b => { s += `\n*${b.t}* (${R(b.total)})\n`; b.gs.forEach(gr => { s += `• ${nomeGrupo(gr)}: ${R(gr.total)}\n`; descGrupo(gr).forEach(l => { s += `   ${l}\n`; }); }); });
  s += `\nSubtotal: ${R(tot)}\n`;
  if (c.desc) s += `Desconto na conta: − ${R(c.desc)}\n`;
  s += `${c.temDez ? '10%' : 'Sem os 10%'}: ${R(c.dez)}\n${c.pago ? 'Total' : '*Total'}${c.temDez ? ' com 10%' : ''}: ${R(c.com)}${c.pago ? '' : '*'}\n`;
  if (c.pago) s += `Já recebido: ${R(c.pago)}\n*FALTA: ${R(c.falta)}*${c.temDez ? ` (sem 10%: ${R(c.faltaSem)})` : ''}\n`;
  const dv = divConta(m, n);
  if (n > 1 && c.com > 0) s += `Dividido por ${n}: ${R(dv.per)} cada${c.temDez ? ` (sem 10%: ${R(dv.perSem)})` : ''}${c.pago && dv.falta > 0 ? ` · falta ${txtPartes(dv.partesFaltam)}` : ''}\n`;
  // v22 (JP, 26/11/2026): a conta é só para a mesa conferir (itens, 10%, divisão); o pagamento é na maquininha
  if (!c.pago) sugestoesDivisao(c.com, n).forEach(k => { if (k !== n) s += `Por ${k}: ${R(r2(c.com / k))} cada${c.temDez ? ` (sem 10%: ${R(r2(c.base / k))})` : ''}\n`; });
  s += `_${AVISO_10}_\n\n${AVISO_MAQ}`;
  return s;
}
// Conta (v20, JP 26/11/2026): o QR entra só aqui, na hora de pagar. O cliente lê, deixa o nome e o WhatsApp e a conta
// chega na conversa dele com o WhatsApp Business da casa (um passo só para todos). O slot mostra "fulano entrou" e o
// garçom ainda pode mandar (ou reenviar) a conta do Business da casa por um toque, ou digitar o número se o QR falhar.
// Logo abaixo, o QR do PIX da casa com o valor certo.
// v47 (Loja, 11/12/2026): "troque o botão de enviar a conta pro WhatsApp por um botão que, ao clicar, aparece o QR Code
// pra ele acessar o descritivo da conta, assim como no QR da plaquinha". É a mesma tela da plaquinha (?v=conta), já na
// mesa certa; o k (hora em que a mesa abriu) faz o QR parar de valer quando a conta fecha.
const urlContaCli = (id, m) => `${BQ}v=conta&m=${encodeURIComponent(id)}&k=${m.abertaEm}`;
// Pessoas pagando (v47): grava sem segurar o botão; um toque mais novo vale sobre o anterior que ainda está subindo
const ND_ULT = {};
function gravarNDiv(id, v) { const t = {}; ND_ULT[id] = t; DB.mutate('mesas', id, mm => { if (!mm || ND_ULT[id] !== t) return undefined; mm.nDiv = v; return mm; }, { repete: true }).catch(e => toast(msgErro(e))); }
A.conta = d => {
  const id = d.id; const m0 = S.mesas[id]; if (!m0) return; S.ui.nDiv = nDivMesa(m0); S.ui.pixV = 'com'; let qrConta = false;
  abrirModal({
    render() {
      const m = S.mesas[id]; if (!m) return '<div class="vazio">Mesa fechada.</div><button class="bt bloco" data-a="fecharModal">OK</button>';
      const n = S.ui.nDiv, pc = VIEW === 'base';
      if (qrConta) return `<div class="entre"><h2>${ic('qr_code_2')} ${esc(m.label || rotuloMesa(id))}</h2><button class="bt-ic" data-a="verQrConta">${ic('close')}</button></div>
        <div class="qr qr-conta" data-qr="${esc(urlContaCli(id, m))}"></div>
        <p class="qr-conta-t">Aponte a câmera e veja a conta no seu celular</p>
        <p class="sub" style="text-align:center;margin:0 0 14px">Itens, 10%, quanto falta, divisão e o PDF. É só para conferir: este QR não é do PIX.</p>
        <button class="bt bloco grande" data-a="verQrConta">${ic('arrow_back')} Voltar para a conta</button>
        <button class="bt pri bloco grande" style="margin-top:10px" data-a="irReceber">${ic('payments')} Registrar o pagamento</button>`;
      const cn = contaMesa(m), pago = cn.pago;
      const dv = divConta(m, n); const vals = { com: cn.falta, sem: cn.faltaSem, cada: dv.cada };
      const vPix = Math.max(0, vals[S.ui.pixV] != null ? vals[S.ui.pixV] : vals.com);
      const pix = vPix > 0 ? pixCopiaCola(vPix, 'ST' + String(id).replace(/\W/g, '') + 'C' + Math.round(vPix * 100)) : null;
      const chave = (cfg().pix || {}).chave || WA_CASA;
      return `<div class="entre"><h2>Conta · ${esc(m.label || rotuloMesa(id))}</h2><button class="bt-ic" data-a="fecharModal">${ic('close')}</button></div>
        <details class="conta-itens" open><summary><span>${itensValidos(m.itens).length} itens</span><span>ver ou esconder</span></summary>
        ${htmlBlocosConta(itensValidos(m.itens))}</details>
        ${linhasConta(cn, id)}
        <div class="total-linha forte"><span>Total${cn.temDez ? ' com 10%' : ''}</span><span>${R(cn.com)}</span></div>
        ${pago ? `<div class="total-linha"><span>Já recebido</span><span>− ${R(pago)}</span></div><div class="falta-conta"><span>FALTA</span><b>${R(cn.falta)}</b>${cn.temDez ? `<small>sem 10%: ${R(cn.faltaSem)}</small>` : ''}</div>` : ''}
        <div class="entre" style="margin:8px 0"><span>Dividir a conta por</span><span class="linha"><button class="bt-ic borda" data-a="nDiv" data-c="-1">${ic('remove')}</button><b style="font-size:20px;min-width:24px;text-align:center">${n}</b><button class="bt-ic borda" data-a="nDiv" data-c="1">${ic('add')}</button></span></div>
        ${n > 1 && cn.com > 0 ? `<div class="card" style="background:var(--azul-cl);border:0;padding:10px 12px"><b>${R(dv.per)}</b> cada${cn.temDez ? ` com 10% · ${R(dv.perSem)} sem` : ''}${pago ? `<div class="sub">já entrou ${R(pago)}${txtPartes(dv.partesPagas) ? ' (' + txtPartes(dv.partesPagas) + ')' : ''} · ${dv.falta > 0 ? 'falta <b>' + R(dv.falta) + '</b> (' + txtPartes(dv.partesFaltam) + ')' : 'tudo pago'}</div>` : ''}</div>` : ''}
        <div class="secao-t">1 · A conta no celular do cliente</div>
        <button class="bt ton bloco grande" data-a="verQrConta">${ic('qr_code_2')} Mostrar o QR Code da conta</button>
        <div class="secao-t">2 · PIX da casa (na mesa, se o cliente preferir)</div>
        <div class="chips">${[['com', pago ? 'Falta' : 'Total'], ...(cn.temDez ? [['sem', pago ? 'Falta sem 10%' : 'Sem 10%']] : []), ...(n > 1 ? [['cada', 'Uma parte (1/' + n + ')']] : [])].map(([k, l]) => `<button class="chip ${S.ui.pixV === k ? 'on' : ''}" data-a="pixV" data-c="${k}">${l} · ${R(Math.max(0, vals[k]))}</button>`).join('')}</div>
        ${pix ? `<div class="qr" data-qr="${esc(pix)}"></div><p class="sub" style="text-align:center;margin:0">Se o cliente preferir pagar no PIX ali na mesa: PIX de <b>${R(vPix)}</b> · chave ${esc(chave)}. O cliente lê com o app do banco e mostra a tela de pago.</p>` : `<p class="sub">${vPix > 0 ? 'Cadastre a chave PIX em Equipe e loja.' : 'Nada a receber.'}</p>`}
        ${pc ? `<button class="bt bloco" style="margin-top:12px" data-a="pdfConta">${ic('picture_as_pdf')} Baixar PDF da conta</button>` : ''}
        <div style="margin-top:14px"><button class="bt pri bloco grande" data-a="irReceber">${ic('payments')} Registrar o pagamento</button></div>`;
    },
    nDiv(dd) { const v = Math.max(1, S.ui.nDiv + (+dd.c)); S.ui.nDiv = v; gravarNDiv(id, v); pintarModal(); },
    pixV(dd) { S.ui.pixV = dd.c; pintarModal(); },
    verQrConta() { qrConta = !qrConta; pintarModal(); const cx = $('#modal .caixa'); if (cx) cx.scrollTop = 0; },
    pdfConta() { return pdfConta(id, '', S.ui.nDiv); },
    irReceber() { fecharModal(); A.receber({ id }); }
  });
};
// ================= contas para enviar pelo computador (v21, JP 26/11/2026) =================
// O computador da casa fica logado no WhatsApp Business (31 99309-6150). O cliente entra na fila lendo o QR da conta
// (deixa nome e WhatsApp e manda "quero a conta" para a casa: a conversa fica com a mesa no texto) ou o garçom digita o
// número e toca Pedir. No topo da base aparece "Contas para enviar": um clique abre a conversa do cliente com a conta
// já escrita, Enter envia. O pagamento segue como já é: PIX da casa no QR do slot ou cartão na maquininha, e o garçom registra.
function contaNaFila(c) { return !!(c && c.pediuEm) && !(c.contaEm >= c.pediuEm); }
function nDivMesa(m) { return Math.max(1, (m && m.nDiv) || (m && m.nomes || []).length || 1); }
function contasNaFila() {
  const out = [];
  Object.values(S.mesas || {}).forEach(m => { if (!m || m.vinculo || m.comandas) return; (m.clientes || []).forEach(c => { if (contaNaFila(c)) out.push({ m, c }); }); });
  return out.sort((a, b) => a.c.pediuEm - b.c.pediuEm);
}
function faixaContas() {
  const l = contasNaFila(); if (!l.length) return '';
  return `<div class="fila-contas"><div class="fc-t">${ic('send_to_mobile')} Contas para enviar (${l.length})<span class="esp"></span><span class="fc-modo">abrir no ${[['web', 'WhatsApp Web'], ['app', 'app do WhatsApp']].map(([k, t]) => `<button class="chip ${modoWaPC() === k ? 'on' : ''}" data-a="modoWa" data-c="${k}">${t}</button>`).join('')}</span></div>`
    + l.map(({ m, c }) => { const cn = contaNum(m); const valTxt = cn.pago ? `falta ${R(cn.falta)} (já recebido ${R(cn.pago)})` : `total com 10% ${R(cn.com)}`;
      // v26 (JP, 29/11/2026): pedido pela plaquinha da mesa (sem telefone: a conversa já está aberta no WhatsApp da casa).
      // JP baixa o PDF, escolhendo antes por quantos divide, e manda à mão; depois marca como enviada.
      if (c.plaquinha) return `<div class="fc-l"><span class="nm"><b>${esc(m.label || rotuloMesa(m.id))} · ${esc(c.nome)}</b><small>${ic('qr_code_2')} plaquinha às ${hora(c.pediuEm)} · conversa já aberta no WhatsApp da casa · ${valTxt}</small></span><button class="bt verde" data-a="pdfDividir" data-id="${esc(m.id)}" data-c="${esc(c.nome)}">${ic('picture_as_pdf')} Baixar PDF</button><button class="bt" data-a="contaEnviada" data-id="${esc(m.id)}" data-c="${esc(String(c.pediuEm))}">${ic('done')} Enviada</button></div>`;
      return `<div class="fc-l"><span class="nm"><b>${esc(m.label || rotuloMesa(m.id))} · ${esc(c.nome)}</b><small>${esc(c.tel)} · ${c.manual ? 'pedida por ' + esc(c.pediuPor || 'garçom') : 'leu o QR'} às ${hora(c.pediuEm)} · ${valTxt}${nDivMesa(m) > 1 ? ' (÷' + nDivMesa(m) + ')' : ''}</small></span><button class="bt" data-a="pdfDividir" data-id="${esc(m.id)}" data-c="${esc(c.nome === 'Cliente' ? '' : c.nome)}" title="Reserva: baixa a conta em PDF para mandar à mão">${ic('picture_as_pdf')} Baixar PDF</button><button class="bt verde" data-a="enviarContaPC" data-id="${esc(m.id)}" data-c="${esc(c.tel)}">${ic('send')} Enviar conta</button></div>`; }).join('')
    + `<p class="sub" style="margin:8px 0 0">Enviar conta abre a conversa do cliente no WhatsApp Business da casa com a conta já escrita: aperte Enter e ela sai, e a linha some sozinha. Deu erro? Baixar PDF salva a conta para você anexar na conversa à mão.</p></div>`;
}
A.enviarContaPC = async d => {
  const id = d.id, tel = soDig(d.c); const m = S.mesas[id]; if (!m) return;
  abrirWaCasa(tel, contaTexto(m, nDivMesa(m)));
  const t = agora(), eu = quem();
  await DB.mutate('mesas', id, mm => { if (!mm) return undefined; mm.clientes = (mm.clientes || []).map(c => soDig(c.tel) === tel ? Object.assign({}, c, { contaEm: t, contaPor: eu }) : c); mm.log = (mm.log || []).concat({ t, quem: eu, o: 'enviou a conta para ' + tel + ' pelo WhatsApp Business do computador' }); return mm; });
};
// PDF da conta (v21, JP 26/11/2026): reserva para quando o WhatsApp falhar. Baixa um PDF com a conta (itens, trocas,
// descontos, 10%, divisão, PIX com QR e copia e cola) para mandar à mão na conversa do cliente.
let JSPDF_P = null;
function carregarJsPDF() {
  if (window.jspdf) return Promise.resolve();
  if (!JSPDF_P) JSPDF_P = new Promise((ok, erro) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'; s.onload = ok; s.onerror = () => { JSPDF_P = null; erro(new Error('Sem internet para gerar o PDF')); }; document.head.appendChild(s); });
  return JSPDF_P;
}
function qrPng(txt) {
  if (!window.QRCode || !txt) return null;
  const div = document.createElement('div'); new QRCode(div, { text: txt, width: 300, height: 300, correctLevel: QRCode.CorrectLevel.M });
  const c = div.querySelector('canvas'); return c ? c.toDataURL('image/png') : null;
}
async function pdfConta(id, nomeCli, nDiv, o) {
  const m = S.mesas[id]; if (!m) return;
  try { await carregarJsPDF(); } catch (e) { toast(e.message); return; }
  const { jsPDF } = window.jspdf; const doc = new jsPDF({ unit: 'mm', format: 'a5' });
  const W = 148, X = 12, D = W - 12; let y = 0;
  const rot = m.label || rotuloMesa(id); const val = itensValidos(m.itens); const n = nDiv || nDivMesa(m);
  const cn = contaMesa(m), tot = cn.tot, dez = cn.dez, pago = cn.pago, falta = r2(cn.com - pago);
  const pagina = need => { if (y + need > 198) { doc.addPage(); y = 14; } };
  // revisão v39 (07/12): a fonte padrão do PDF não tem o sinal "−" (U+2212) e o texto saía embaralhado; vira "-"
  const linha = (esq, dir, o) => { o = o || {}; esq = String(esq).replace(/−/g, '-'); if (dir) dir = String(dir).replace(/−/g, '-'); doc.setFont('helvetica', o.b ? 'bold' : 'normal'); doc.setFontSize(o.t || 10); doc.setTextColor(...(o.cor || [32, 33, 36]));
    const ls = doc.splitTextToSize(esq, dir ? 92 : D - X); pagina(ls.length * (o.t || 10) * 0.42 + 1); doc.text(ls, o.x || X, y); if (dir) doc.text(dir, D, y, { align: 'right' }); y += ls.length * (o.t || 10) * 0.42 + (o.esp != null ? o.esp : 1.6); };
  const traco = () => { pagina(4); doc.setDrawColor(218, 220, 224); doc.line(X, y, D, y); y += 4.5; };
  // topo azul
  doc.setFillColor(26, 115, 232); doc.rect(0, 0, W, 26, 'F'); doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(15); doc.text(NOME_CURTO, X, 11);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(11); doc.text('Conta · ' + rot + (nomeCli ? ' · ' + nomeCli : ''), X, 19);
  doc.setFontSize(9); doc.text(dataBR(agora()) + ' ' + hora(agora()), D, 19, { align: 'right' });
  y = 34;
  if ((m.nomes || []).length) linha('Na mesa: ' + m.nomes.join(', '), '', { t: 9, cor: [95, 99, 104], esp: 3 });
  // v39: pratos de um lado, bebidas do outro, cada bloco com a sua soma
  blocosConta(val).forEach(b => { pagina(10); linha(b.t.toUpperCase(), R(b.total), { b: true, t: 9.5, cor: [23, 78, 166], esp: 2 }); b.gs.forEach(gr => { linha(nomeGrupo(gr), R(gr.total), { t: 10.5, x: X + 2 }); descGrupo(gr).forEach(l => linha(l, '', { t: 8.5, cor: [176, 96, 0], x: X + 5, esp: 1.2 })); y += 1; }); y += 1.5; });
  traco();
  linha('Subtotal', R(tot)); if (cn.desc) linha('Desconto na conta', '− ' + R(cn.desc), { cor: [176, 96, 0] }); linha(cn.temDez ? '10% (opcional)' : 'Sem os 10%', R(dez)); linha('Total' + (cn.temDez ? ' com 10%' : ''), R(cn.com), { b: !pago, t: pago ? 11 : 13, esp: 2.5 });
  // etapa 1.1: com pagamento já feito, FALTA em destaque
  if (pago) { linha('Já recebido', '− ' + R(pago)); linha(falta > 0.004 ? 'FALTA' : 'Tudo pago', R(Math.max(0, falta)), { b: true, t: 14, cor: [23, 78, 166], esp: 1.2 }); if (falta > 0.004 && cn.temDez) linha('Sem os 10%: ' + R(cn.faltaSem), '', { t: 8.5, cor: [95, 99, 104], esp: 2.5 }); }
  const dv = divConta(m, n);
  if (n > 1 && cn.com > 0 && !(o && o.pers)) linha('Dividido por ' + n + ': ' + R(dv.per) + ' cada' + (cn.temDez ? ' (sem 10%: ' + R(dv.perSem) + ')' : '') + (pago && dv.falta > 0 ? ' · falta ' + txtPartes(dv.partesFaltam) : ''), '', { t: 9.5 });
  if (cn.temDez) linha(AVISO_10, '', { t: 8.5, cor: [95, 99, 104], esp: 2 });
  // v22 (JP, 26/11/2026): o PDF é só para a mesa ver a conta (itens, 10%, sugestões de divisão); sem PIX nem cartão
  // v39: a divisão personalizada que o cliente escreveu na plaquinha (só no celular dele) sai no PDF
  if (o && o.pers) { traco(); linha('Divisão escolhida na mesa', '', { b: true, t: 11.5, esp: 2 }); o.pers.forEach(p => linha(p.nome, R(p.v), { t: 10, esp: 1 })); const s = r2(o.pers.reduce((a, p) => a + p.v, 0)), dif = r2(cn.falta - s); linha(Math.abs(dif) < 0.01 ? 'Soma: ' + R(s) + ' · fecha a conta' : 'Soma: ' + R(s) + (dif > 0 ? ' · ainda falta dividir ' : ' · passou da conta em ') + R(Math.abs(dif)), '', { t: 8.5, cor: [95, 99, 104], esp: 2 }); }
  const sug = pago || (o && o.pers) ? [] : sugestoesDivisao(cn.com, n);
  if (sug.length) { traco(); linha('Sugestões de divisão', '', { b: true, t: 11.5, esp: 2 }); sug.forEach(k => linha('Por ' + k + ' pessoas', R(r2(cn.com / k)) + ' cada', { t: 10, esp: 1 })); if (cn.temDez) linha('Sem os 10%: ' + sug.map(k => k + ' × ' + R(r2(cn.base / k))).join(' · '), '', { t: 8.5, cor: [95, 99, 104], esp: 2 }); }
  traco();
  pagina(16); doc.setFillColor(232, 240, 254); doc.roundedRect(X, y - 4, D - X, 13, 2, 2, 'F'); doc.setFont('helvetica', 'bold'); doc.setFontSize(11.5); doc.setTextColor(23, 78, 166); doc.text('Em breve o garçom vai chegar com a maquininha', X + 4, y + 3.8); y += 14;
  const d = new Date(); const arq = `Conta ${rot}${nomeCli ? ' - ' + nomeCli : ''} - ${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}h${String(d.getMinutes()).padStart(2, '0')}.pdf`;
  // v38: na plaquinha (cliente) o PDF abre na tela, para ver; na equipe, baixa para mandar
  if (o && o.abrir) { location.href = doc.output('bloburl'); return; }
  doc.save(arq.replace(/[\\/:*?"<>|]/g, ''));
  toast('PDF baixado: mande no WhatsApp do cliente (é só para consulta; o pagamento é na maquininha)');
}
A.pdfConta = d => pdfConta(d.id, d.c || '');
// v26 (JP, 29/11/2026): "antes de baixar o PDF seleciono o número de pessoas para a sugestão de divisão"
A.pdfDividir = d => {
  const id = d.id, nome = d.c || ''; const m0 = S.mesas[id]; if (!m0) return; let n = nDivMesa(m0);
  abrirModal({
    render: () => { const m = S.mesas[id]; if (!m) return '<div class="vazio">Mesa fechada.</div><button class="bt bloco" data-a="fecharModal">OK</button>'; const cn = contaNum(m);
      return `<div class="entre"><h2>${ic('picture_as_pdf')} Conta · ${esc(m.label || rotuloMesa(id))}${nome ? ' · ' + esc(nome) : ''}</h2><button class="bt-ic" data-a="fecharModal">${ic('close')}</button></div>
        <div class="total-linha ${cn.pago ? '' : 'forte'}"><span>Total com 10%</span><span>${R(cn.com)}</span></div>
        ${cn.pago ? `<div class="total-linha"><span>Já recebido</span><span>− ${R(cn.pago)}</span></div><div class="falta-conta"><span>FALTA</span><b>${R(cn.falta)}</b><small>sem 10%: ${R(cn.faltaSem)}</small></div>` : ''}
        <div class="entre" style="margin:12px 0"><span>Quantas pessoas dividem?</span><span class="linha"><button class="bt-ic borda" data-a="menos">${ic('remove')}</button><b style="font-size:24px;min-width:30px;text-align:center">${n}</b><button class="bt-ic borda" data-a="mais">${ic('add')}</button></span></div>
        ${n > 1 && cn.falta > 0 ? `<div class="card" style="background:var(--azul-cl);border:0;padding:10px 12px"><b>${R(r2(cn.falta / n))}</b> cada com 10% · ${R(r2(cn.faltaSem / n))} sem${cn.pago ? ' (do que falta)' : ''}</div>` : ''}
        <button class="bt pri bloco grande" style="margin-top:12px" data-a="baixar">${ic('download')} Baixar PDF</button>`; },
    menos() { n = Math.max(1, n - 1); pintarModal(); }, mais() { n = Math.min(40, n + 1); pintarModal(); },
    async baixar() { const nn = n; fecharModal(); DB.mutate('mesas', id, mm => { if (!mm) return undefined; mm.nDiv = nn; return mm; }).catch(() => {}); return pdfConta(id, nome, nn); }
  });
};
A.contaEnviada = d => { const t = agora(), eu = quem(); return DB.mutate('mesas', d.id, mm => { if (!mm) return undefined; mm.clientes = (mm.clientes || []).map(c => String(c.pediuEm) === d.c ? Object.assign({}, c, { contaEm: t, contaPor: eu }) : c); mm.log = (mm.log || []).concat({ t, quem: eu, o: 'mandou a conta (PDF) pelo WhatsApp da casa' }); return mm; }); };
A.modoWa = d => { try { localStorage.setItem('st-wa-pc', d.c === 'app' ? 'app' : 'web'); } catch (e) {} render(); };
// --- comprovante do PIX da mesa (v26, JP 28/11/2026) ---
// A foto sai reduzida (até 1000 px, JPEG) e grava em comprovantes/<id>, fora da mesa e das vendas (que todo aparelho
// escuta), para não pesar a noite. O pagamento guarda só o id; a base abre a foto quando precisa conferir.
function reduzirFoto(arquivo, max, q) {
  return new Promise((ok, erro) => {
    const url = URL.createObjectURL(arquivo); const img = new Image();
    img.onload = () => { const s = Math.min(1, (max || 1000) / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); let d = c.toDataURL('image/jpeg', q || 0.6); if (d.length > 700000) d = c.toDataURL('image/jpeg', 0.4); ok(d); };
    img.onerror = () => { URL.revokeObjectURL(url); erro(new Error('Não deu para ler a foto')); };
    img.src = url;
  });
}
async function salvarComprovante(img, mesaId, m, pg, idPronto) {
  const cid = idPronto || 'c' + uid();
  await DB.set('comprovantes', cid, { id: cid, noiteId: noiteId(), mesa: mesaId, ref: (m && (m.label || rotuloMesa(mesaId))) || mesaId, valor: pg.valor, txid: pg.txid || '', por: quem(), ts: agora(), img });
  return cid;
}
CH.fotoComp = async el => { const f = el.files && el.files[0]; if (!f) return; try { S.ui.compFoto = await reduzirFoto(f); } catch (e) { toast(e.message); } pintarModal(); };
CH.fotoCompPg = async (el, d) => {
  const f = el.files && el.files[0]; if (!f) return; const i = +d.i; const id = d.id;
  const m = S.mesas[id]; const p0 = m && (m.pagamentos || [])[i]; if (!p0) return;
  const img = await reduzirFoto(f); const cid = await salvarComprovante(img, id, m, p0);
  await DB.mutate('mesas', id, mm => { if (!mm) return undefined; const x = (mm.pagamentos || []).find(y => y.ts === p0.ts && y.valor === p0.valor); if (!x) return undefined; x.comprovante = cid; mm.log = (mm.log || []).concat(logLinha('foto do comprovante do PIX de ' + R(x.valor))); return mm; });
  toast('Comprovante guardado'); pintarModal();
};
A.verComp = async d => {
  const doc = await DB.get('comprovantes', d.c).catch(() => null);
  const ant = MODAL;
  abrirModal({ largo: false, render: () => doc ? `<div class="entre"><h2>${ic('receipt')} Comprovante · ${esc(doc.ref)}</h2><button class="bt-ic" data-a="voltarComp">${ic('close')}</button></div><p class="sub" style="margin-top:0">${doc.tipo ? esc(doc.tipo) : 'PIX'} de <b>${R(doc.valor)}</b> · ${hora(doc.ts)} · ${esc(doc.por)}${doc.txid ? ' · código ' + esc(doc.txid) : ''}</p><img class="comp-img" src="${doc.img}" alt="Comprovante">` : `<div class="vazio">Comprovante não encontrado.</div><button class="bt bloco" data-a="voltarComp">OK</button>`,
    voltarComp() { if (ant) { MODAL = ant; pintarModal(); } else fecharModal(); } });
};
// Formas de pagamento do salão. Voucher (JP, 12/12/2026): vale-refeição, vale-alimentação e outros cartões de benefício
const FORMAS_PG = ['PIX', 'Crédito', 'Débito', 'Voucher', 'Dinheiro'];
// v47: o pagamento grava por trás, sem segurar a tela. Antes, com a conexão caída, o primeiro ficava pendurado e o toque
// seguinte em Recebido era ignorado sem aviso (a "tela travada"). Cada pagamento leva um uid: pode insistir na nuvem sem
// entrar duas vezes. PG_PEND guarda os que ainda sobem: a mesa só fecha depois deles.
const PG_PEND = {};
function pgEmFundo(id, p) { const s = PG_PEND[id] = PG_PEND[id] || new Set(); s.add(p); const sai = () => s.delete(p); p.then(sai, sai); return p; }
A.receber = d => {
  const id = d.id; F.valorR = ''; S.ui.forma = null; S.ui.compFoto = null;
  abrirModal({
    render() {
      const m = S.mesas[id]; if (!m) return `<div class="vazio">Mesa fechada.</div><button class="bt bloco" data-a="fecharModal">OK</button>`;
      // v39 (JP, 06/12/2026): pessoas e valor de cada uma fixos no alto; lança pagamento a pagamento; a lista mostra o que
      // entrou e o resumo diz quanto falta e quantas partes isso dá. Sem o botão "1ª de 2" (o campo já vem com uma parte).
      const c = contaMesa(m), falta = r2(c.com - c.pago), n = nDivMesa(m), dv = divConta(m, n), vDiv = n > 1 ? dv.cada : Math.max(0, falta);
      const v = F.valorR !== '' ? parseFloat(String(F.valorR).replace(',', '.')) : vDiv;
      const pgs = m.pagamentos || [];
      let h = `<div class="entre"><h2>Receber · ${esc(m.label || rotuloMesa(id))}</h2><span style="flex:1"></span>${pilulaRede()}<button class="bt-ic" data-a="fecharModal">${ic('close')}</button></div>
        ${linhasConta(c, id, true)}
        <div class="total-linha forte"><span>Total</span><span>${R(c.com)}</span></div>
        <div class="div-receber"><div class="dr-l"><span class="dr-t">Pessoas pagando</span><span class="linha" style="flex:none;flex-wrap:nowrap"><button class="bt-ic borda" data-a="nDivR" data-c="-1" aria-label="Menos pessoas">${ic('remove')}</button><b class="dr-n">${n}</b><button class="bt-ic borda" data-a="nDivR" data-c="1" aria-label="Mais pessoas">${ic('add')}</button></span></div>
          ${n > 1 ? `<div class="dr-cada"><b>${R(dv.per)}</b> para cada uma${c.temDez ? ` <span class="sub">(${R(dv.perSem)} sem os 10%)</span>` : ''}</div>` : `<div class="sub">Uma pessoa paga tudo. Toque + se a mesa vai dividir.</div>`}</div>
        ${pgs.length ? `<div class="secao-t">Já entrou</div>` + pgs.map((p, i) => `<div class="total-linha pg-linha"><span>${ic('check_circle')} <b>${esc(p.forma)}</b> <span class="sub">${hora(p.ts)} · ${esc(p.por)}${p.troco ? ' · pagou ' + R(p.recebido) + ', troco ' + R(p.troco) : ''}</span>${p.forma === 'PIX' ? (p.comprovante ? ` <button class="tag ok" data-a="verComp" data-c="${esc(p.comprovante)}">${ic('receipt')} comprovante</button>` : ` <label class="tag aviso foto-comp-l">${ic('photo_camera')} foto do comprovante<input type="file" accept="image/*" capture="environment" data-ch="fotoCompPg" data-id="${esc(id)}" data-i="${i}" hidden></label>`) : ''}</span><span class="pg-v">${R(p.valor)} <button class="bt-ic" data-a="tirarPg" data-i="${i}" aria-label="Tirar este pagamento">${ic('close')}</button></span></div>`).join('') : ''}
        <div class="falta-receber ${Math.abs(falta) > 0.004 ? (falta > 0 ? 'falta' : 'passou') : 'ok'}"><span>${falta > 0.004 ? 'Falta' : falta < -0.004 ? 'Passou do total' : 'Tudo pago'}</span><b>${R(Math.abs(falta))}</b>${falta > 0.004 && n > 1 && c.pago ? `<small>${txtPartes(dv.partesFaltam)} de ${R(dv.per)}</small>` : ''}</div>`;
      if (falta > 0.004) {
        h += `<div class="secao-t">Novo pagamento</div><div class="chips formas-pg">${FORMAS_PG.map(f => `<button class="chip ${S.ui.forma === f ? 'on' : ''}" data-a="forma" data-c="${f}">${f}</button>`).join('')}</div>
          <div class="linha valor-pg" style="margin-top:10px"><span class="desc-pre">R$</span><input id="valorR" class="inp" style="flex:1;min-width:0;font-size:22px" data-f="valorR" inputmode="decimal" enterkeyhint="done" autocomplete="off" placeholder="${R(vDiv).replace('R$', '').trim()}" value="${esc(F.valorR)}" data-enter="regPg">${n > 1 && Math.abs(vDiv - falta) > 0.004 ? `<button class="chip" data-a="parte" data-c="${falta}">tudo ${R(falta)}</button>` : ''}</div>
          <p class="sub" style="margin:4px 0 0">${F.valorR === '' ? (n > 1 ? (Math.abs(vDiv - falta) < 0.005 && c.pago ? 'Vazio = o resto exato, ' + R(vDiv) + '.' : 'Vazio = uma parte, ' + R(vDiv) + '. Digite outro valor se a pessoa pagar diferente.') : 'Vazio = tudo, ' + R(vDiv) + '. Digite o valor se for só uma parte.') : ''}</p>`;
        if (S.ui.forma === 'PIX') {
          if (!S.ui.txid) S.ui.txid = 'ST' + String(id).replace(/\W/g, '') + 'H' + new Date().toTimeString().slice(0, 5).replace(':', '') + uid().slice(0, 3).toUpperCase();
          const pix = pixCopiaCola(v, S.ui.txid);
          h += pix ? `<div class="qr" id="qrRec" data-qr="${esc(pix)}"></div><p class="sub" style="text-align:center">PIX de <b id="qrRecV">${R(v)}</b> para ${esc((cfg().pix || {}).nome || '')} · código ${esc(S.ui.txid)}. O cliente lê com o app do banco e mostra a tela de pago. Tire a foto do comprovante e toque em Recebido.</p>`
            : `<p class="sub">Cadastre a chave PIX em Equipe e loja (base) para o QR aparecer aqui.</p>`;
          // v26 (JP, 28/11/2026): segurança do PIX na mesa. A foto do comprovante fica presa ao pagamento e aparece na
          // conferência do caixa e na venda, para conferir no fim da noite com o extrato.
          h += `<div class="foto-comp">${S.ui.compFoto ? `<img src="${S.ui.compFoto}" alt="Comprovante"><div class="sub">${ic('check_circle')} Comprovante pronto: vai junto com o pagamento</div><button class="bt txt" data-a="tirarFotoComp">${ic('close')} tirar a foto</button>` : `<label class="bt bloco">${ic('photo_camera')} Foto do comprovante<input type="file" accept="image/*" capture="environment" data-ch="fotoComp" hidden></label>`}</div>`;
        }
        h += `<button id="btRegPg" class="bt pri bloco grande" style="margin-top:12px" data-a="regPg" ${S.ui.forma && v > 0 ? '' : 'disabled'}>${ic('check')} <span class="rp-t">${S.ui.forma ? 'Recebido ' + R(v) + ' em ' + S.ui.forma : 'Escolha como pagou'}</span></button>`;
      } else if (falta < -0.004) {
        // v25 (fiscal, 27/11/2026): pagamento acima do total não fecha (Mesa 5 de 26/11: R$ 148,50 lançados numa conta de R$ 143,00)
        h += `<div class="card" style="margin-top:12px;background:var(--vermelho-cl);border-color:var(--vermelho)"><b style="color:var(--vermelho)">${ic('error')} Os pagamentos passam do total em ${R(-falta)}</b><div class="sub" style="margin-top:4px">Confira na maquininha o que foi cobrado de verdade e tire o pagamento errado (no ${ic('close')} ao lado dele, com o código do gerente). A mesa só fecha quando a soma for igual ao total.</div></div>`;
      } else {
        h += `<button class="bt verde bloco grande" style="margin-top:12px" data-a="fecharMesa">${ic('done_all')} Fechar a mesa</button>`;
      }
      return h;
    },
    // o valor digitado só muda o texto do botão (sem repintar a janela: no iPhone, repintar a cada tecla atrapalhava o toque)
    campo(f) {
      if (f !== 'valorR') return; const m = S.mesas[id]; const b = $('#btRegPg'); if (!m || !b) return;
      const c = contaMesa(m), nD = nDivMesa(m), vDiv = nD > 1 ? divConta(m, nD).cada : Math.max(0, r2(c.com - c.pago));
      const v = F.valorR !== '' ? parseFloat(String(F.valorR).replace(',', '.')) : vDiv;
      b.disabled = !(S.ui.forma && v > 0); const s = b.querySelector('.rp-t'); if (s) s.textContent = S.ui.forma ? 'Recebido ' + R(v > 0 ? v : 0) + ' em ' + S.ui.forma : 'Escolha como pagou';
      // revisão v39 (07/12): no PIX o QR acompanha o valor digitado (sem repintar a janela, só o QR, com uma pausa curta)
      if (S.ui.forma === 'PIX') {
        clearTimeout(A._tQR); A._tQR = setTimeout(() => {
          const q = $('#qrRec'), qv = $('#qrRecV'); if (!q || !(v > 0)) return; const pix = pixCopiaCola(v, S.ui.txid); if (!pix) return;
          q.dataset.qr = pix; q.innerHTML = ''; desenharQR(q, pix); q.dataset.feito = pix; if (qv) qv.textContent = R(v);
        }, 350);
      }
    },
    forma(dd) { S.ui.forma = dd.c; S.ui.txid = null; pintarModal(); },
    parte(dd) { F.valorR = String(dd.c).replace('.', ','); pintarModal(); },
    nDivR(dd) { const m = S.mesas[id]; if (!m) return; const v = Math.max(1, Math.min(40, nDivMesa(m) + (+dd.c))); F.valorR = ''; gravarNDiv(id, v); pintarModal(); },
    tirarFotoComp() { S.ui.compFoto = null; pintarModal(); },
    regPg() {
      const m = S.mesas[id]; if (!m || !S.ui.forma) { if (!S.ui.forma) toast('Escolha como pagou: PIX, crédito, débito, voucher ou dinheiro'); return; }
      const c = contaMesa(m), falta = r2(c.com - c.pago);
      const nD = nDivMesa(m), vDiv = nD > 1 ? divConta(m, nD).cada : falta;
      const v = r2(F.valorR !== '' ? parseFloat(String(F.valorR).replace(',', '.')) : vDiv);
      if (!(v > 0)) { toast('Digite o valor recebido'); return; }
      // v25 (fiscal, 27/11/2026): no cartão e no PIX não existe troco; no dinheiro, o troco fica registrado e o valor é o da conta
      if (v - falta > 0.004 && S.ui.forma !== 'Dinheiro') { toast('Passa do que falta (' + R(falta) + '). No ' + S.ui.forma + ' não há troco: confira o valor cobrado.'); return; }
      const troco = S.ui.forma === 'Dinheiro' && v - falta > 0.004 ? r2(v - falta) : 0;
      const pg = troco ? { forma: 'Dinheiro', valor: falta, recebido: v, troco, por: quem(), ts: agora() } : { forma: S.ui.forma, valor: v, por: quem(), ts: agora() };
      if (troco) toast('Troco de ' + R(troco) + ' (recebido ' + R(v) + ')');
      if (S.ui.forma === 'PIX') { pg.txid = S.ui.txid; pg.qr = !!pixCopiaCola(v, S.ui.txid); pg.chave = (cfg().pix || {}).chave || ''; }
      pg.uid = uid();
      if (S.ui.forma === 'PIX' && S.ui.compFoto) { pg.comprovante = 'c' + uid(); salvarComprovante(S.ui.compFoto, id, m, pg, pg.comprovante).catch(() => toast('A foto do comprovante não subiu: tire de novo pelo pagamento')); }
      else if (S.ui.forma === 'PIX') toast('PIX sem foto do comprovante: tire a foto pelo botão ao lado do pagamento');
      const forma = S.ui.forma; F.valorR = ''; S.ui.forma = null; S.ui.txid = null; S.ui.compFoto = null;
      const meu = p => p.uid === pg.uid, linha = logLinha('recebeu ' + R(pg.valor) + ' em ' + forma + (pg.troco ? ' (pagou ' + R(pg.recebido) + ', troco ' + R(pg.troco) + ')' : '') + (pg.txid ? ' (PIX ' + pg.txid + ')' : ''));
      pgEmFundo(id, DB.mutate('mesas', id, mm => {
        if (!mm || mm.abertaEm !== m.abertaEm || (mm.pagamentos || []).some(meu) || (mm.estornos || []).some(meu)) return undefined;
        mm.pagamentos = (mm.pagamentos || []).concat(pg); mm.log = (mm.log || []).concat(linha); return mm;
      }, { repete: true })).then(r => { if (!r || !((r.pagamentos || []).some(meu) || (r.estornos || []).some(meu))) toast('O pagamento de ' + R(pg.valor) + ' não entrou: a mesa já foi fechada. Confira na base.'); },
        e => { console.error(e); toast('O pagamento de ' + R(pg.valor) + ' não gravou. Lance de novo. ' + msgErro(e)); });
      const ae = document.activeElement; if (ae && ae.id === 'valorR') ae.blur(); // fecha o teclado: a lista e o próximo pagamento aparecem
      pintarModal();
    },
    tirarPg(dd) {
      const p0 = ((S.mesas[id] || {}).pagamentos || [])[+dd.i]; if (!p0) return;
      pedirAutorizacao('Tirar o pagamento de ' + R(p0.valor) + ' em ' + p0.forma + '?', async (p, motivo) => {
        pgEmFundo(id, DB.mutate('mesas', id, mm => { if (!mm) return undefined; const i = (mm.pagamentos || []).findIndex(x => x.ts === p0.ts && x.valor === p0.valor); if (i < 0) return undefined; const x = mm.pagamentos.splice(i, 1)[0]; mm.estornos = (mm.estornos || []).concat(Object.assign({}, x, { tiradoPor: quem(), autorizou: p.nome, motivo, tiradoEm: agora() })); mm.log = (mm.log || []).concat({ t: agora(), quem: quem(), o: 'tirou pagamento ' + R(x.valor) + ' ' + x.forma + ' · autorizado por ' + p.nome + ' · ' + motivo }); return mm; }, { repete: true })).catch(e => toast(msgErro(e)));
        A.receber({ id });
      });
    },
    // v47: se a nuvem demora e a pessoa já foi para outra mesa ou janela, a resposta não fecha a janela nova nem troca a tela
    async fecharMesa() { const gr = (S.mesas[id] || {}).grupo || null, jan = MODAL; if (await fecharMesa(id)) { if (MODAL === jan) fecharModal(); if (S.ui.mesa === id) { S.ui.mesa = gr; render(); } } }
  });
};
CH.dez = (el, d) => { const v = el.checked; return DB.mutate('mesas', d.id, m => { if (!m) return undefined; m.dez = v; m.log = (m.log || []).concat(logLinha(v ? 'incluiu 10%' : 'tirou 10%')); return m; }); };
function vendaDaMesa(m, id, t) {
  const c = contaMesa(m), tot = c.tot, dez = c.dez, dc = m.descConta;
  // v39: o desconto da conta entra na lista de descontos da venda (relatório e conferência) e baixa o total
  const descConta = c.desc ? [{ nome: 'Conta toda', conta: true, pct: dc.fixo == null ? dc.pct : r2(tot > 0 ? c.desc / tot * 100 : 0), fixo: dc.fixo != null ? dc.fixo : null, cheio: tot, valor: c.desc, noDez: dc.noDez !== false, pediu: dc.pediu, autorizou: dc.autorizou, motivo: dc.motivo || '', ts: dc.ts }] : [];
  return {
    id: 'm' + id + '-' + m.abertaEm, noiteId: m.noiteId || noiteId() /* Prompt 3A: a noite escolhida na virada */, canal: 'salao', marca: 'st', ref: m.label || rotuloMesa(id), nomes: m.nomes || [], clientes: m.clientes || [],
    itens: itensValidos(m.itens).map(i => Object.assign({ cod: i.cod, nome: i.nome, preco: precoItem(i), desc: descItem(i), pt: ptVenda(i) }, temDesc(i) ? Object.assign({ cheio: precoCheio(i), descPct: i.desconto.pct }, i.desconto.fixo != null ? { descFixo: i.desconto.fixo } : {}) : {})),
    descontos: itensValidos(m.itens).filter(temDesc).map(i => ({ nome: i.nome, pct: i.desconto.pct, fixo: i.desconto.fixo != null ? i.desconto.fixo : null, cheio: precoCheio(i), valor: r2(precoCheio(i) - precoItem(i)), pediu: i.desconto.pediu, autorizou: i.desconto.autorizou, motivo: i.desconto.motivo || '', ts: i.desconto.ts })).concat(descConta),
    cancelados: (m.itens || []).filter(i => i.cancelado).map(i => Object.assign({ nome: i.nome }, typeof i.cancelado === 'object' ? i.cancelado : {})),
    tiradosAntes: (m.log || []).filter(l => /tirou .* \(antes de enviar\)/.test(l.o)).length,
    semDez: m.dez === false, estornos: m.estornos || [], garcons: [...new Set((m.itens || []).map(i => i.por).concat((m.pagamentos || []).map(p => p.por)))],
    subtotal: tot, descConta: c.desc, dez, frete: 0, total: c.com, pagamentos: m.pagamentos || [], abertaEm: m.abertaEm, fechadaEm: t, por: quem(), log: (m.log || []).concat(logLinha('fechou a mesa'))
  };
}
// Fechar (v19): a venda e o fim da mesa gravam juntos, numa transação, com a mesa como ela está na nuvem agora.
// Só fecha com a soma dos pagamentos batendo; dois toques não fecham duas vezes. Devolve true quando fechou.
async function fecharMesa(id) {
  const m0 = S.mesas[id]; if (!m0) return false;
  // v47: primeiro terminam de subir os pagamentos; depois fecha, insistindo se a conexão caiu (a venda tem id fixo: não duplica)
  const pend = PG_PEND[id]; if (pend && pend.size) { toast('Terminando de gravar o pagamento…'); await Promise.all([...pend].map(p => p.catch(() => {}))); }
  const t = agora(); let venda = null, pronta = null, motivo = '';
  const r = await DB.mutate('mesas', id, (m, ops) => {
    motivo = '';
    if (!m || m.abertaEm !== m0.abertaEm) { motivo = 'A mesa já não está aberta'; return undefined; }
    const v = vendaDaMesa(m, id, t); const pago = r2((m.pagamentos || []).reduce((s, p) => s + p.valor, 0));
    if (v.total - pago > 0.004) { motivo = 'Ainda faltam ' + R(v.total - pago) + ' para fechar'; return undefined; }
    if (pago - v.total > 0.004) { motivo = 'Os pagamentos passam do total em ' + R(pago - v.total) + ': tire o pagamento errado antes de fechar'; return undefined; }
    ops.push({ op: 'set', c: 'vendas', id: v.id, data: v }); delJuntas(m, ops); pronta = v; return null;
  }, { repete: true });
  if (r === null && !motivo) venda = pronta;
  else if (pronta && /já não está/.test(motivo)) { // a primeira tentativa fechou e a resposta se perdeu: confere a venda
    const g = await Promise.race([DB.get('vendas', pronta.id).catch(() => null), new Promise(ok => setTimeout(() => ok(null), 6000))]);
    if (g && g.fechadaEm === t) venda = g;
  }
  if (!venda) { toast(motivo || 'A mesa não fechou'); return false; }
  toast((venda.ref) + ' fechada · ' + R(venda.total) + (venda.noiteId !== noiteId() ? ' · na ' + rotNoiteId(venda.noiteId).replace('Noite de ', 'noite de ') : ''));
  if (venda.noiteId !== noiteId()) refazRank([venda.noiteId]); // Prompt 3A: mesa de uma noite que já fechou
  // Depois de fechada: bebidas pendentes da mesa saem do bar e os clientes ganham a visita (não seguram o fechamento)
  const ops = S.cards.filter(c => c.refId === id && c.origem === 'salao' && c.setor === 'bar' && c.status !== 'feito').map(c => ({ op: 'update', c: 'cards', id: c.id, data: { status: 'feito', feitoEm: agora(), semFazer: true } }));
  if (ops.length) DB.batch(ops).catch(e => console.warn(e));
  (venda.clientes || []).forEach(c => { DB.mutate('clientes', telWa(c.tel), x => { x = x || { nome: c.nome, tel: telWa(c.tel), pedidos: 0, visitas: 0, lgpd: true, criadoEm: agora() }; x.visitas = (x.visitas || 0) + 1; x.ultimo = agora(); return x; }).catch(e => console.warn(e)); });
  return true;
}

// ================= bebidas (aba do garçom) =================
function telaBebidas(solo) {
  let fila = filaDe('bar');
  const espera = S.cards.filter(c => c.setor === 'bar' && c.status === 'espera' && c.liberaEm > agora()).sort((a, b) => a.liberaEm - b.liberaEm);
  let h = `<div class="entre" style="flex-wrap:wrap;gap:8px"><h2 style="margin:0">Bebidas pendentes</h2>${VIEW === 'cozinha' ? '' : chipProducao('bar')}</div>`;
  // v52: no tablet do bar, sem o título (está no cabeçalho); os iguais somados no alto e o passo a passo quando não há fila
  if (solo) h = ''; const todos = fila; if (fila.length && (solo || fila.length > 1)) { h += demandaBar(fila); fila = filtraBar(fila); }
  if (!todos.length) h += solo ? (espera.length ? '<div class="et-vazio peq">' + ic('task_alt') + '<b>Bar em dia</b></div>' : vazioEst('bebidas', 'Nada para preparar agora')) : '<div class="vazio">Nada pendente no bar.</div>';
  // v26 (JP, 27/11/2026): "as bebidas são feitas primeiro e as sobremesas depois": cada item do pedido se marca sozinho
  // com um toque (fica riscado); quando o último é marcado, o pedido sai da fila. O detalhe (ex.: pouco açúcar) vem em
  // destaque laranja, como na TV da cozinha.
  h += '<div class="grade">' + fila.map(c => {
    const t0 = cardInicio(c); const m = minDesde(t0); const veio = c.status === 'espera'; const fl = c.feitos || {};
    const nL = c.blocos.reduce((s, b) => s + b.linhas.length, 0);
    const linha = ({ l, k }) => { const ok = !!fl[k]; const det = [...new Set((l.viagem && c.origem === 'salao' ? ['para viagem'] : []).concat(l.trocas, l.troca || []))]; return `<button class="bl bl-it ${ok ? 'feito' : ''}" ${nL > 1 ? `data-a="barItem" data-id="${c.id}" data-k="${k}"` : 'disabled'}>${nL > 1 ? `<span class="ms bl-ck">${ok ? 'check_circle' : 'radio_button_unchecked'}</span>` : ''}<span class="bl-tx">${esc(l.ab || l.nome)}${det.length ? `<span class="bx">${ic('edit_note')} ${esc(det.join(' · '))}</span>` : ''}</span></button>`; };
    // v52: as bebidas em cima; o doce embaixo, separado, com o andamento do prato (a hora de servir)
    const ls = c.blocos.flatMap((b, bi) => b.linhas.map((l, li) => ({ l, k: bi + '-' + li }))); const doces = ls.filter(x => ehDoce(x.l)), bebs = ls.filter(x => !ehDoce(x.l));
    return `<div class="bc ${corBar(m)}" data-cor="${t0}" data-esc="bar"><div class="entre"><span><span class="tag ${c.origem}">${c.origem === 'salao' ? 'salão' : c.origem}</span> <b>${esc(c.ref)}</b></span><b data-min="${t0}">${m} min</b></div>
      ${(c.notas || []).filter(n => !n.u).map(n => `<div class="et-nota">${ic('campaign')} ${esc(n.txt)}</div>`).join('')}${bebs.map(linha).join('')}${doces.length && bebs.length ? '<div class="bc-doce">' + ic('cake') + ' sobremesa</div>' : ''}${doces.map(linha).join('')}${faixaPrato(c)}
      ${servirDoCard(c).map(x => htmlServir(x)).join('')}${c.pgPendente ? '<span class="tag aviso">pagamento a confirmar</span>' : ''}
      <div class="linha"><button class="bt verde" style="flex:1" data-a="feito" data-id="${c.id}">${ic('check')} Feito</button>${veio ? `<button class="bt" data-a="voltaEspera" data-id="${c.id}">${ic('undo')} Voltar p/ espera</button>` : ''}</div></div>`;
  }).join('') + '</div>';
  h += telaServir(todos);
  if (espera.length) {
    h += `<div class="secao-t">Vão com o prato (entram sozinhas)</div><div class="grade">` + espera.map(c => `<div class="bc espera"><div class="entre"><b>${esc(c.ref)}</b><span>entra em <span data-ate="${c.liberaEm}">${Math.ceil((c.liberaEm - agora()) / 60000)}</span> min</span></div>
      ${c.blocos.map(b => b.linhas.map(l => `<div class="bl">${esc(l.ab || l.nome)}</div>`).join('')).join('')}
      <button class="bt" data-a="liberarJa" data-id="${c.id}">${ic('play_arrow')} Fazer agora</button></div>`).join('') + '</div>';
  }
  return h;
}
// ================= garrafas do combo (JP, 10/12/2026) =================
// "O Combo Verace dá direito a 5 garrafas: check-points para ir marcando a medida que for servindo." O controle mora no
// card do bar (servidas: { "bloco-linha": [{ ts, por }] }), que a base, o garçom e o barista já recebem: marca num, aparece
// nos três na hora (DB.mutate, R61). Vale para qualquer produto do bar com várias unidades servidas aos poucos: basta pôr
// o código em SERVIR (ou servir: N no menu.js). As duplas de drink saem juntas, por isso não entram.
const SERVIR = { 108: 5 };
function nServir(l) { const p = prodDaLinha(l); return (p && (p.servir || SERVIR[p.cod])) || (/combo verace/i.test(l.nome || '') ? 5 : 0); }
// As linhas com garrafas de um card (ou só as do item uid da mesa)
function servirDoCard(c, uidItem) {
  const out = []; if (!c || c.setor !== 'bar' || c.origem !== 'salao') return out;
  (c.blocos || []).forEach((b, bi) => { if (uidItem && b.item !== uidItem) return; (b.linhas || []).forEach((l, li) => { const n = nServir(l); if (!n) return; const k = bi + '-' + li; out.push({ c, k, l, n, sv: ((c.servidas || {})[k] || []) }); }); });
  return out;
}
function servirDoItem(it) { return (it.cards || []).map(id => S.cards.find(c => c.id === id)).filter(Boolean).flatMap(c => servirDoCard(c, it.uid)); }
function htmlServir(x, comRef) {
  const feitas = x.sv.length; const fim = feitas >= x.n; const ult = x.sv[feitas - 1];
  return `<div class="servir ${fim ? 'fim' : ''}"><span class="sv-t">${ic('sports_bar')} ${comRef ? `<b>${esc(x.c.ref)}</b> · ` : ''}garrafas <b>${feitas}/${x.n}</b></span><span class="sv-ck">${Array.from({ length: x.n }, (_, i) => `<button class="sv-b ${i < feitas ? 'on' : ''}" data-a="servir" data-id="${x.c.id}" data-k="${x.k}" data-c="${i}" title="${i < feitas ? 'Desmarcar a ' + (i + 1) + 'ª' : 'Marcar a ' + (i + 1) + 'ª garrafa servida'}">${i < feitas ? ic('check') : i + 1}</button>`).join('')}</span>${ult ? `<span class="sub sv-u">${fim ? 'todas servidas' : 'última'} ${hora(ult.ts)}${ult.por ? ' · ' + esc(ult.por) : ''}</span>` : ''}</div>`;
}
// No barista: os combos da noite que ainda têm garrafa para servir (o card pode já ter saído da fila com o FEITO)
function telaServir(fila) {
  const naFila = new Set((fila || []).map(c => c.id));
  const l = S.cards.filter(c => !naFila.has(c.id) && c.setor === 'bar' && c.origem === 'salao' && noiteDoCard(c) && !c.cancelado).flatMap(c => servirDoCard(c)).filter(x => x.sv.length < x.n);
  return l.length ? `<div class="secao-t">${ic('sports_bar')} Garrafas do combo para servir</div><div class="servir-lista">${l.map(x => htmlServir(x, true)).join('')}</div>` : '';
}
// Toque na bolinha i: se ainda não foi servida, marca até ela; se já foi, desmarca dela em diante (para corrigir)
A.servir = d => { const i = +d.c; const por = quem(); const ts = agora();
  return DB.mutate('cards', d.id, c => { if (!c) return undefined; const sv = Object.assign({}, c.servidas || {}); const at = (sv[d.k] || []).slice();
    if (i < at.length) at.length = i; else while (at.length <= i) at.push({ ts, por });
    sv[d.k] = at; c.servidas = sv; return c; }); };
A.feito = d => marcarFeito(d.id);
A.barItem = async d => {
  const t = agora(), eu = quem(); let fechou = false;
  const r = await DB.mutate('cards', d.id, c => {
    fechou = false; if (!c || c.status === 'feito') return undefined;
    const total = (c.blocos || []).reduce((s, b) => s + b.linhas.length, 0);
    const fl = Object.assign({}, c.feitos || {}); if (fl[d.k]) delete fl[d.k]; else fl[d.k] = t;
    c.feitos = fl; if (Object.keys(fl).length >= total) { c.status = 'feito'; c.feitoEm = t; c.feitoPor = eu; fechou = true; }
    return c;
  });
  if (fechou && r) toast((r.ref || 'Pedido') + ' feito');
};
A.voltaEspera = d => { const lib = agora() + (cfg().minPrato || 15) * 60000; DB.update('cards', d.id, { status: 'espera', liberaEm: lib, ordem: lib }); toast('Volta em ' + (cfg().minPrato || 15) + ' min'); };
A.liberarJa = d => { DB.update('cards', d.id, { status: 'fila', inicio: agora(), ordem: agora(), liberaEm: null }); };

// ================= estudo (cardápio na palma da mão) =================
function telaEstudo() {
  const q = norm(F.estudo || '');
  const cats = [];
  C.itens.forEach(p => { if (q && !(norm(p.nome).includes(q) || String(p.cod).startsWith(q))) return; let c = cats.find(x => x.n === p.cat); if (!c) cats.push(c = { n: p.cat, i: [] }); c.i.push(p); });
  return `<h2>Estudo · cardápio e códigos</h2><p class="sub">Burguers de 1 a 11 (12 = Desafio, só no iFood) · aperitivos 21 a 28 · combo do burguer 30 a 33 · combos da mesa 41 a 46 · Circuito 50 a 53 · Lado B 55 a 58 e 76 a 79 · adicionais 61 a 75 · acompanhamentos e sobremesas 81 a 89 · bebidas 91 a 107 · combos do bar 108 a 110. Lance pelo código, pelo nome ou pela abreviação da linha (ex.: XT, B24, PILSEN, BELO GIN PIT).</p>
    <div class="busca" style="margin:12px 0">${ic('search')}<input id="estudo" data-f="estudo" data-vivo placeholder="Procurar" value="${esc(F.estudo || '')}"></div>
    ${cats.map(c => `<div class="secao-t">${esc(c.n)}</div><div class="card" style="padding:4px 12px">${c.i.map(p => `<div class="res" style="cursor:default"><span class="cod">${p.cod}</span><span class="nm">${esc(p.nome)}${p.ab ? ` <span class="tag cinza">${esc(p.ab)}</span>` : ''}${p.desc ? `<br><span class="sub">${esc(p.desc)}</span>` : ''}${p.grupos ? `<br><span class="sub">${esc(p.grupos.map(g => g.t + ': ' + g.ops.map(o => o.n + (o.ab ? ' (' + o.ab + ')' : '') + (o.mais ? ' + ' + Rc(o.mais) : '')).join(', ')).join(' · '))}</span>` : ''}</span><span class="pr">${p.precoLivre ? 'R$ 17 a 30' : R(p.preco)}${p.setor === 'bar' ? '<br><span class="tag cinza">bar</span>' : ''}</span></div>`).join('')}</div>`).join('')}
    <div class="secao-t">Regras de preço</div><div class="card sub" style="line-height:1.6">
    • Adicionais: 2 por R$ 10, 3 por R$ 12 (o sistema calcula sozinho). No espeto, 3 por R$ 10.<br>
    • Combo do burguer: fritas + brownie ou alfajor + suco 500 ml ou refri 600 ml = + R$ 28. Soda + R$ 30, cerveja + R$ 36, drink + R$ 37.<br>
    • Combos 41 e 42 com Bitrem: +R$ 15; com CTB: +R$ 5. No Combo Família e no + burguer, Bitrem e CTB não entram.<br>
    • Antes de enviar, o garçom tira o que quiser. Depois de enviado, só o gerente ou sócio cancela, com código e motivo.<br>
    • Alergia a glúten: marque "Sem glúten (alergia)" no item. A TV mostra em vermelho: isca de shimeji só no fubá e sem onion rings. Pão sem glúten +R$ 5 nos adicionais.<br>
    • Consumo da equipe, cortesia, bonificação, desconto e perda: lance no slot Consumo interno e perdas (não é venda, não cobra).<br>
    • Cozinha: verde até 20 min, amarelo 20 a 30, laranja 30 a 35, vermelho 35+. Bebidas: verde até 5, amarelo 5 a 10, vermelho 10+.</div>`;
}

// ================= cozinha (TV) =================
function somaFila(cards) {
  const s = { burguer: 0, quesadilla: 0, cogumelo: 0 };
  cards.forEach(c => c.blocos.forEach((b, bi) => b.linhas.forEach((l, li) => { if (linhaFeita(c, bi, li)) return; if (l.chapa === 'burguer') s.burguer += (l.discos || 1); else if (l.chapa) s[l.chapa] += 1; })));
  return s;
}
// v47 (JP, 12/12/2026): "check list na TV da cozinha nos pedidos: finalizar somente o que fez, não o pedido todo". Cada
// item do card se marca com um toque (a mesma marca do bar: card.feitos); o último fecha o pedido. O item feito sai da
// demanda e das frituras, aparece pronto na mesa e, no salão, já pode sair pelo Despachar.
const linhaFeita = (c, bi, li) => !!(c.feitos && c.feitos[bi + '-' + li]);
const nLinhas = c => (c.blocos || []).reduce((s, b) => s + (b.linhas || []).length, 0);
A.cozItem = d => {
  const c = S.cards.find(x => x.id === d.id); if (!c || c.status === 'feito') return;
  const fl = c.feitos || {}, on = !fl[d.k], total = nLinhas(c), t = agora(), eu = quem();
  if (on && Object.keys(fl).length + 1 >= total) return marcarFeito(d.id);
  return DB.mutate('cards', d.id, x => {
    if (!x || x.status === 'feito') return undefined;
    const f = Object.assign({}, x.feitos || {});
    if (on) f[d.k] = t; else { delete f[d.k]; if (x.saidas) { x.saidas = Object.assign({}, x.saidas); delete x.saidas[d.k]; } }
    x.feitos = f; if (Object.keys(f).length >= nLinhas(x)) Object.assign(x, { status: 'feito', feitoEm: t, feitoPor: eu });
    return x;
  });
};
// v50 (JP, 12/12/2026): a nota pode ser de um produto do pedido (u = item, li = linha dele); sem u, vale para o pedido todo
const notasLinha = (c, bi, li) => (c.notas || []).filter(n => n.u && ((c.blocos || [])[bi] || {}).item === n.u && (n.li || 0) === li);
function cardCozinha(c) {
  const ag = c.status === 'aguardando'; const t0 = ag ? c.criadoEm : cardInicio(c); const m = minDesde(t0);
  const cor = ag ? 'aguardando' : corCoz(m);
  const tagO = c.origem === 'salao' ? 'salão' : c.origem === 'ifood' ? 'iFood' : 'WhatsApp';
  const alergia = c.blocos.some(b => b.linhas.some(l => l.alergia));
  const troca = c.blocos.some(b => b.linhas.some(l => (l.troca || []).length));
  let h = `<div class="kc ${cor} ${alergia ? 'com-alergia' : ''} ${troca ? 'com-troca' : ''} ${!ag && !c.naLeva ? 'recem' : ''}" data-card="${c.id}"${ag ? '' : ` data-cor="${t0}"`}><div class="kh"><span class="tag ${c.origem}">${tagO}</span>${c.marca === 'ladob' ? '<span class="tag ladob">Lado B</span>' : ''}<span class="ref">${esc(c.ref)}</span>${!ag && !c.naLeva ? '<span class="tag novo-tag">+ NOVO</span>' : ''}<span class="tempo" data-min="${t0}">${m} min</span></div>`;
  if (alergia) h += `<div class="kalerta">${ic('warning')} ALERGIA A GLÚTEN</div>`;
  if (troca) h += `<div class="ktroca-t">${ic('swap_horiz')} TEM TROCA</div>`;
  if (c.nPedido) h += `<div class="npedido">${ordinal(c.nPedido)} pedido com a gente</div>`;
  if (c.origem !== 'salao') h += `<div class="kentrega ${tipoEntrega(c.entrega) || 'indef'}">${ic(icEntrega(c.entrega))} ${c.origem === 'ifood' && !c.entrega ? 'Entrega iFood' : rotEntrega(c.entrega)}${c.codMoto && tipoEntrega(c.entrega) === 'moto' ? ` · ${esc(c.codMoto)}` : ''}</div>`;
  if (c.origem === 'ifood' && (c.previsao || c.criadoEm)) h += `<div class="kif">${ic('schedule')} pedido ${esc(c.pedidoAs || hora(c.criadoEm))}${c.previsao ? ` · <b>entrega até ${esc(c.previsao)}</b>` : ''}</div>`;
  (c.notas || []).filter(n => !n.u).forEach(n => { h += `<div class="knota">${ic('campaign')} ${esc(n.txt)}</div>`; });
  // v50 (JP, 13/12/2026): para viagem. O pedido todo: uma faixa no alto; só alguns itens: a etiqueta na linha
  const lv = c.blocos.flatMap(b => b.linhas); const tudoV = lv.length > 0 && lv.every(l => l.viagem);
  if (tudoV) h += `<div class="kviagem">${ic('takeout_dining')} PARA VIAGEM · EMBALAR</div>`;
  // Na TV, a abreviação da linha de produção (como nas fichas de montagem); sem abreviação, o nome
  const marca = !ag && nLinhas(c) > 1; const nF = Object.keys(c.feitos || {}).length;
  const pf = pecasFrit(c), fritL = (bi, li) => pf.filter(p => p.bi === bi && p.li === li); // v52: o que a fritadeira já entregou deste pedido
  const linhaK = (l, sep, bi, li) => `<div class="kl ${sep ? 'sep' : ''}${marca ? ' kl-it' : ''}${marca && linhaFeita(c, bi, li) ? ' ok' : ''}"${marca ? ` data-a="cozItem" data-id="${c.id}" data-k="${bi}-${li}" role="button" title="Tocar marca este item como feito"` : ''}>${marca ? `<span class="ms kl-ck">${linhaFeita(c, bi, li) ? 'check_circle' : 'radio_button_unchecked'}</span>` : ''}${esc(l.ab || l.nome)}${(ps => ps.length && !linhaFeita(c, bi, li) ? (ps.every(p => p.ok) ? `<span class="kfrit">${ic('check_circle')} FRITO</span>` : ps.some(p => p.ok) ? `<span class="kfrit meio">${ic('local_fire_department')} ${ps.filter(p => p.ok).length}/${ps.length}</span>` : '') : '')(fritL(bi, li))}${l.viagem && !tudoV ? `<div class="kviagem">${ic('takeout_dining')} PARA VIAGEM</div>` : ''}${notasLinha(c, bi, li).map(n => `<div class="knota knota-it">${ic('campaign')} ${esc(n.txt)}</div>`).join('')}${l.partir ? `<div class="kpartir">${ic('content_cut')} PARTIR AO MEIO</div>` : ''}${l.trocas.length ? '<br>' + l.trocas.filter(t => !(l.troca || []).includes(t)).map(t => `<span class="kt">${esc(t)}</span>`).join('') : ''}${(l.troca || []).length ? `<div class="kx">${l.troca.map(t => `<span>${esc(t)}</span>`).join('')}</div>` : ''}${l.alergia ? `<br><span class="ka">${esc(l.alergia)}</span>` : ''}</div>`;
  h += '<div class="klinhas">'; // Prompt 3B, item 1.3: as linhas juntas, para o card alto poder abrir em 2 colunas na TV
  c.blocos.forEach((b, bi) => {
    if (b.combo) {
      let g = null;
      h += `<div class="bloco combo"><span class="tc">${esc(b.comboAb || 'COMBO')}</span>` + b.linhas.map((l, li) => { const sep = g !== null && l.grupo !== g; g = l.grupo; return linhaK(l, sep, bi, li); }).join('') + '</div>';
    } else {
      h += b.linhas.map((l, li) => linhaK(l, false, bi, li)).join('');
    }
  });
  h += '</div>';
  // v40 (JP, 08/12/2026): "pra chapa chegam todos os pedidos: que apareça o pedido completo, brownie, alfajor e bebidas
  // também". Os itens do bar do mesmo pedido aparecem no card, discretos, com o ✓ quando o bar já fez.
  const junto = juntoNoPedido(c);
  if (junto.length) h += `<div class="kjunto"><span class="kj-t">${ic('local_bar')} junto no pedido</span>${junto.map(x => `<span class="kj-i${x.ok ? ' ok' : ''}">${x.ok ? ic('check') : ''}${esc(x.l.ab || x.l.nome)}</span>`).join('')}</div>`;  if (ag) h += `<div class="aviso-pg">${ic('hourglass_top')} Aguardando pagamento<small>a base confirma e o tempo começa</small></div>`;
  else {
    if (c.pgPendente) h += `<div class="linha"><span class="tag aviso">pagamento a confirmar na base</span></div>`;
    if (!c.naLeva) h += `<button class="kleva" data-a="levaTodos" title="Pôr o que chegou na demanda do painel">${ic('add')} ADICIONAR</button>`;
    h += `<button class="kfeito" data-a="feito" data-id="${c.id}">✓ FEITO${pf.some(p => !p.ok) && pf.some(p => p.ok) && !(marca && nF) ? '<small>falta fritura</small>' : ''}${marca && nF ? `<small>falta${nLinhas(c) - nF > 1 ? 'm' : ''} ${nLinhas(c) - nF} de ${nLinhas(c)}</small>` : ''}</button>`;
  }
  // v30 (etapa 3.3): nota e item que faltou também no painel da cozinha (antes a nota só existia na base)
  h += `<div class="kmove"><button data-a="mover" data-id="${c.id}" data-c="-1" title="Adiantar">${ic('arrow_back')}</button><button data-a="notaCard" data-id="${c.id}" title="Nota ou detalhe no pedido">${ic('edit_note')}</button><button data-a="addFaltou" data-id="${c.id}" title="Acrescentar um item que faltou">${ic('playlist_add')}</button><button data-a="mover" data-id="${c.id}" data-c="1" title="Atrasar">${ic('arrow_forward')}</button></div></div>`;
  return h;
}
// Itens do bar do mesmo pedido: mesmo refId (a mesa ou o delivery); no salão, o mesmo envio (criados juntos, até 15 s)
function juntoNoPedido(c) {
  if (!c.refId) return [];
  const perto = x => c.origem !== 'salao' || Math.abs((x.criadoEm || 0) - (c.criadoEm || 0)) < 15000;
  const out = [];
  S.cards.filter(x => x.setor === 'bar' && x.refId === c.refId && !x.despachadoEm && noiteDoCard(x) && perto(x)).forEach(b => {
    const fl = b.feitos || {};
    (b.blocos || []).forEach((bl, bi) => (bl.linhas || []).forEach((l, li) => out.push({ l, ok: b.status === 'feito' || !!fl[bi + '-' + li] })));
  });
  return out;
}// ================= leva de produção (JP, 24/11/2026) =================
// O painel mostra o que a leva da vez pede: proteínas de grão de bico e de soja, recheios de iscas, bacon de shitake,
// onion rings dos burguers, porções de onion e as fritas P, M e G.
// v48 (JP, 12/12/2026): a divisão por levas saiu. A "próxima leva" é o que não coube na tela (ver ajustarTV).
// O produto da linha: pelo código (cards novos) ou, nos cards antigos, pela abreviação ou pelo nome
function prodDaLinha(l) {
  if (l.cod && P[l.cod]) return P[l.cod];
  const ab = norm(l.ab), nm = norm(l.nome);
  return C.fixos.find(p => (ab && norm(p.ab) === ab && (p.tipo === 'burguer') === (l.chapa === 'burguer')) || norm(p.nome) === nm) || null;
}
function prodLinha(l) {
  const r = { burg: 0, gb: 0, soja: 0, protX: 0, isca: 0, iscaP: 0, bacon: 0, baconP: 0, oniB: 0, oniP: 0, P: 0, M: 0, G: 0, meio: 0 };
  const p = prodDaLinha(l); const adds = l.adds || [];
  // Frituras (v20): bacon de shitake (no burguer, na porção ou adicional) e iscas da porção ou do espeto
  // v50 (JP, 12/12/2026): o bacon de shitake do hambúrguer (bacon) separado do que vai na porção (baconP)
  r[l.chapa === 'burguer' ? 'bacon' : 'baconP'] = adds.filter(c => c === 63).length + (p && p.tipo !== 'adicional' && /bacon de shitake/i.test(p.desc || '') ? 1 : 0);
  const iscasAdd = adds.filter(c => c === 74).length; // v22: adicional de iscas de shimeji
  if (iscasAdd && l.chapa !== 'burguer') r.iscaP += iscasAdd;
  if (l.chapa !== 'burguer' && ((p && /\bisca\b/.test(p.gl || '')) || /^E1\b/.test(l.ab || ''))) r.iscaP = 1;
  const semOnion = /SEM ONION/.test(l.alergia || '');
  if (l.chapa === 'burguer') {
    r.burg = 1;
    const prot = (p && p.prot) || [];
    prot.forEach(k => { r[k] += 1; });
    adds.filter(c => c === 72).forEach(() => { if (prot[0]) r[prot[0]] += 1; else r.protX += 1; });
    const gl = String((p && p.gl) || '');
    if (/\bisca\b/.test(gl)) r.isca = 1;
    r.isca += iscasAdd;
    if (/\bonion\b/.test(gl) && !semOnion) r.oniB += (p && p.oni) || 2;
    r.oniB += adds.filter(c => c === 64).length * 2;
    return r;
  }
  const esc = l.esc || ''; const tam = l.fritas || (p && p.fritas) || (/^FRI 100g$/i.test(l.ab) ? 'P' : /^1\/2 FIL/i.test(l.ab) ? 'M' : /FRI/i.test(l.ab) && !p ? 'G' : null);
  const oniEsc = p && p.escolha && esc && /oniprato/.test(((p.glEscolha || {})[esc]) || '');
  const meio = /meio|mix/i.test(esc);
  const soOnion = oniEsc && !meio;
  if (tam && !soOnion) { r[tam] += 1; if (meio) r.meio += 1; }
  if (oniEsc || (p && !p.escolha && /oniprato/.test(p.gl || ''))) r.oniP += 1;
  return r;
}
// A marca naLeva no card diz se o pedido já entrou na demanda do painel (ADICIONAR) ou se acabou de chegar.
const LEVA_VAZIA = () => ({ burg: 0, gb: 0, soja: 0, protX: 0, isca: 0, iscaP: 0, bacon: 0, baconP: 0, oniB: 0, oniP: 0, P: 0, M: 0, G: 0, meio: 0 });
function somaLeva(cards) { const x = LEVA_VAZIA(); cards.forEach(c => (c.blocos || []).forEach((b, bi) => (b.linhas || []).forEach((l, li) => { if (linhaFeita(c, bi, li)) return; const r = prodLinha(l); Object.keys(r).forEach(k => { if (!fritOk(c, bi, li, k)) x[k] += r[k]; }); }))); return x; } // v52: a peça que a fritadeira marcou sai da demanda
const prodOk = c => c.status !== 'aguardando';
const levaAtual = fila => fila.filter(c => prodOk(c) && c.naLeva);
const levaEspera = fila => fila.filter(c => prodOk(c) && !c.naLeva);
// ---- painel de produção sem leva (Prompt 1B, etapa 3.1; JP, 29/11/2026) ----
// O primeiro pedido entra direto na produção (número grande); o que chega depois aparece como ACRÉSCIMO, um selo +N em
// cada número, até o toque em ADICIONAR; o item marcado ou o FEITO desconta. Aguardando pagamento e em pausa ficam fora.
// Sem leva: com nada em produção, o que chegou entra sozinho (o primeiro pedido aparece no número, sem +N)
let autoPainelEm = 0, autoPainelT = null;
function autoPainel() {
  if (!['cozinha', 'base'].includes(VIEW)) return;
  const todos = filaDe('cozinha'), f = naTela(todos); if (levaAtual(f).length) return; const es = levaEspera(f); if (!es.length) return;
  if (agora() - autoPainelEm < 1500) { clearTimeout(autoPainelT); autoPainelT = setTimeout(autoPainel, 1600); return; }
  // na TV, o que está na tela; nas outras telas (que não sabem o que cabe na TV), só o primeiro da fila
  autoPainelEm = agora(); poeNaLeva(TV_AJUSTA ? es : es.slice(0, 1)).catch(() => {});
}
// v49 (JP, 12/12/2026): "não apresentar no painel o que está na próxima leva". NA_TELA = ids dos pedidos que couberam na TV
// (null: cabem todos, ou a tela rola). O painel, as frituras, o Chegou e o ADICIONAR valem só para eles; o pedido que sobe
// da próxima leva entra como novidade (+N) até o toque em ADICIONAR.
let NA_TELA = null, TV_AJUSTA = false;
const naTela = fila => NA_TELA ? fila.filter(c => NA_TELA.has(c.id)) : fila;
function painelDaTela(tv) {
  const fila = naTela(filaDe('cozinha')); const compacta = !!tv.querySelector('.painel.compacta');
  [['.painel', telaPainel(fila, compacta)], ['.frituras', telaLidera(fila, compacta)]].forEach(([s, html]) => {
    const el = tv.querySelector(s); if (!el) return; const lado = (el.querySelector('.fr-fila') || {}).scrollLeft;
    const cx = document.createElement('div'); cx.innerHTML = html; const novo = cx.firstElementChild; if (!novo) { el.remove(); return; }
    novo.style.cssText = el.style.cssText; el.replaceWith(novo); const ff = novo.querySelector('.fr-fila'); if (ff && lado) ff.scrollLeft = lado;
  });
}
// v40 (JP, 08/12/2026): "entender com um olhar exatamente o que foi adicionado à demanda de insumos da última olhada
// para esta". O número grande é a DEMANDA TODA (o que está sendo feito + o que acabou de chegar). O que chegou desde a
// última olhada acende em laranja: o selo +N, o "era 3" embaixo do número e a faixa "Chegou" com cada pedido e o que
// ele trouxe. A última olhada é o toque em VI (ou o FEITO de um pedido): o laranja apaga e tudo vira demanda normal.
// Por baixo segue a marca da leva (naLeva): visto = na leva; chegou = em espera (frituras e base contam igual).
// v47 (JP, 12/12/2026): "mantém o tamanho das informações no painel, sempre nítidas; quando chegar coisa nova, em vez de
// VI escreve ADICIONAR, a pessoa clica e adiciona as informações no painel". O número grande volta a ser só o que está em
// produção; o que chegou fica no selo +N e na linha do alto (que tem lugar fixo: nada se mexe quando chega pedido) até o
// toque em ADICIONAR. Com nada em produção, o que chega entra sozinho.
const PA_T = [['burg', 'lunch_dining', 'hambúrgueres', 'burguer'], ['gb', 'grain', 'grão de bico', 'grão de bico'], ['soja', 'eco', 'soja', 'soja'], ['protX', 'add_circle', 'proteína extra', 'prot. extra'],
  ['isca', 'shimeji', 'iscas nos burguers', 'isca no burguer'], ['iscaP', 'shimeji', 'porções de iscas', 'porção de iscas'], ['bacon', 'bakery_dining', 'shitake nos burguers', 'shitake no burguer'], ['baconP', 'bakery_dining', 'shitake na porção', 'shitake na porção'],
  ['oniB', 'donut_large', 'onions nos burguers', 'onion no burguer'], ['oniP', 'donut_small', 'porções de onion', 'porção de onion'],
  ['P', 'fastfood', 'fritas P', 'fritas P'], ['M', 'fastfood', 'fritas M', 'fritas M'], ['G', 'fastfood', 'fritas G', 'fritas G'],
  ['quesa', 'layers', 'quesadillas', 'quesadilla'], ['cogu', 'nature', 'cogumelos', 'cogumelo']];
function somaPainel(cards) { const x = somaLeva(cards), s = somaFila(cards); x.quesa = s.quesadilla; x.cogu = s.cogumelo; return x; }
function telaPainel(fila, compacta) {
  const atual = levaAtual(fila), espera = levaEspera(fila);
  if (!atual.length && !espera.length) return '';
  const a = somaPainel(atual), e = somaPainel(espera);
  // v50 (JP, 12/12/2026): toda caixa mostra o +N do que chegou, também a que ainda está em 0 (ex.: +2 grão de bico)
  const tile = ([k, i1, rot]) => `<div class="pa-t pa-${k}${e[k] ? ' tem-novo' : ''}">${ic(i1)}<b class="pa-n">${a[k]}</b>${e[k] ? `<button class="pa-mais" data-a="levaTodos" title="Chegou agora: toque em ADICIONAR">+${e[k]}</button>` : ''}<span class="pa-l">${rot}</span></div>`;
  // o que chegou, do mais novo para o mais antigo, numa linha só
  const novos = espera.slice().sort((x, y) => (cardInicio(y) || 0) - (cardInicio(x) || 0)).map(c => {
    const d = somaPainel([c]); const ch = PA_T.filter(([k]) => d[k]).map(([k, , , curto]) => `<span class="pa-d">+${d[k]} ${curto}</span>`).join('');
    return `<span class="pa-novo"><b>${esc(String(c.ref || '').split(' · ')[0])}</b>${ch}</span>`;
  }).join('');
  return `<div class="painel${compacta ? ' compacta' : ''}${espera.length ? ' com-novo' : ''}"><div class="pa-cab"><span class="pa-tit">${ic('skillet')} Demanda da noite</span><span class="sub pa-np">${atual.length} ${atual.length === 1 ? 'pedido' : 'pedidos'}</span>
    ${espera.length ? `<div class="pa-novos"><span class="pa-ch-t">${ic('notifications_active')} Chegou</span>${novos}</div><button class="pa-vi" data-a="levaTodos">${ic('add')} ADICIONAR${espera.length > 1 ? ' ' + espera.length : ''}</button>`
      : '<span class="pa-leg"><b>número</b> = o que está em produção · item marcado ou FEITO desconta</span>'}</div>
    ${(gs => gs.length ? `<div class="pa-grupos">${gs.map(([cls, rot, ts]) => `<div class="pa-g ${cls}" style="--n:${ts.length}"><span class="pa-gt">${rot}</span><div class="pa-grade">${ts.map(tile).join('')}</div></div>`).join('')}</div>` : '<span class="sub">Nada da chapa em produção.</span>')([['ch', 'Na chapa', PA_T.filter(([k]) => !FRIT_COR[k] && (a[k] || e[k]))], ['fr', 'Na fritadeira', PA_T.filter(([k]) => FRIT_COR[k] && (a[k] || e[k]))]].filter(g => g[2].length))}</div>`;
}
// Gravação por transação (DB.mutate): aparece na tela na hora mesmo com o canal ao vivo travado (R61)
const mudaDoc = (c, id, patch) => DB.mutate(c, id, x => x ? Object.assign(x, patch) : undefined);
const poeNaLeva = cs => { const t = agora(); return Promise.all(cs.map(c => mudaDoc('cards', c.id, { naLeva: true, levaEm: t }))); };
A.levaTodos = () => { const es = levaEspera(naTela(filaDe('cozinha'))); if (es.length) return poeNaLeva(es); };
// Em pausa (v26, JP 28/11/2026): a mesa pediu tudo, mas a comida sai depois; a cozinha vê só uma linha discreta
function telaPausados() {
  const ps = S.cards.filter(c => c.setor === 'cozinha' && c.status === 'pausado');
  if (!ps.length) return '';
  return `<div class="pausados">${ic('pause_circle')}<b>Em pausa · a mesa pede depois:</b>${ps.map(c => `<span>${esc(String(c.ref || '').split(' · ')[0])} · ${esc(c.blocos.map(b => b.linhas.map(l => l.ab || l.nome).join(', ')).join(' / '))}</span>`).join('')}</div>`;
}
// Produção da noite (v26, JP 27 e 29/11/2026): quantos produtos a cozinha e o bar já fizeram; no toque, o detalhe
function noiteDoCard(c) { return !c.noiteId || c.noiteId === noiteId(); }
function tipoBar(l) {
  const t = norm((l.ab || '') + ' ' + (l.nome || ''));
  if (/sobremesa|brownie|alfajor|doce/.test(t)) return 'sobremesas';
  if (/\bdose\b/.test(t)) return 'doses';
  if (/soda/.test(t)) return 'sodas';
  if (/suco|\bcx\b/.test(t)) return 'sucos';
  if (/caipi|belo|jorge|drink|dupla|cvodk/.test(t)) return 'drinks';
  if (/pilsen|cerveja|balance|heineken|\blow\b|0\.0|verace|cerv/.test(t)) return 'cervejas';
  if (/refrigerante|coca|zero|guarana|\bgua\b/.test(t)) return 'refrigerantes';
  if (/agua|h2o|hgas/.test(t)) return 'águas';
  return 'outros';
}
const ORDEM_BAR = ['cervejas', 'drinks', 'doses', 'sucos', 'sodas', 'refrigerantes', 'águas', 'sobremesas', 'outros'];
const ORDEM_COZ = ['hambúrgueres', 'aperitivos', 'acompanhamentos', 'combos'];
function qtdLinhaBar(l) { const m = String(l.ab || '').match(/^(\d+)\s*x\b/i); if (m) return +m[1]; return /dupla/i.test(l.nome || '') ? 2 : 1; }
function producao(setor) {
  const g = {}; const add = (k, n) => { g[k] = (g[k] || 0) + n; }; let total = 0;
  S.cards.filter(c => c.setor === setor && noiteDoCard(c) && !c.semFazer).forEach(c => {
    const feito = c.status === 'feito'; const fl = c.feitos || {};
    (c.blocos || []).forEach((b, bi) => {
      let algum = false;
      (b.linhas || []).forEach((l, li) => {
        if (!feito && !fl[bi + '-' + li]) return; algum = true;
        if (setor === 'bar') { const n = qtdLinhaBar(l); add(tipoBar(l), n); total += n; return; }
        const p = prodDaLinha(l);
        const k = l.chapa === 'burguer' ? 'hambúrgueres' : (l.chapa || (p && p.tipo === 'aperitivo')) ? 'aperitivos' : 'acompanhamentos';
        add(k, 1); total += 1;
      });
      if (setor === 'cozinha' && b.combo && algum && feito) add('combos', 1);
    });
  });
  return { total, g, ordem: setor === 'bar' ? ORDEM_BAR : ORDEM_COZ };
}
function chipProducao(setor, rot) { const p = producao(setor); return `<button class="bt-tv prod-n" data-a="verProducao" data-c="${setor}" title="O que já saiu nesta noite">${ic('task_alt')} <b>${p.total}</b> ${rot || 'feitos hoje'}</button>`; }
function htmlProducao(setor) {
  // v27 (JP, 29/11/2026): os combos ficam separados, só como informação: os itens de cada combo já estão nas linhas de cima
  const p = producao(setor); const ls = p.ordem.filter(k => p.g[k] && k !== 'combos'); const nc = p.g.combos || 0;
  return `<div class="prod-cx"><div class="prod-t">${ic(setor === 'bar' ? 'local_bar' : 'skillet')} ${setor === 'bar' ? 'Bar' : 'Cozinha'} <b>${p.total}</b></div>${ls.map(k => `<div class="total-linha"><span>${k}</span><b>${p.g[k]}</b></div>`).join('') || '<div class="sub">Nada feito ainda nesta noite.</div>'}${nc ? `<div class="prod-info">${ic('info')}<span><b>${nc} ${nc === 1 ? 'combo' : 'combos'}</b> · só informação, não soma: os itens de cada combo já estão contados nas linhas de cima</span></div>` : ''}${setor === 'cozinha' ? PROD_SUMARIO : ''}</div>`;
}
// Sumário da caixa (JP, 10/12/2026: "o que são os acompanhamentos?"): o que entra em cada linha da cozinha
const PROD_SUMARIO = `<div class="prod-sum"><div><b>Hambúrgueres</b> · cada burguer da chapa, avulso ou de dentro de um combo (Circuito, Lado B, combo do burguer, combo da mesa).</div>
  <div><b>Aperitivos</b> · quesadillas, iscas, shimentinha, espetinhos e filezinhos (o que vai na chapa ou é aperitivo no cardápio), também os de dentro dos combos.</div>
  <div><b>Acompanhamentos</b> · o resto da cozinha: fritas e onions avulsas (acompanha) e as fritas que vêm nos combos do burguer.</div>
  <div><b>Combo</b> · conta 1 por combo pronto (combo do burguer, da mesa, Circuito, Família) quando o card inteiro sai FEITO; as peças dele já estão nas linhas acima.</div></div>`;
A.verProducao = d => {
  const ambos = d.c === 'ambos';
  abrirModal({ render: () => { const tc = producao('cozinha').total, tb = producao('bar').total;
    return `<div class="entre"><h2>${ic('task_alt')} Produção da noite${ambos ? ` · ${tc + tb}` : ''}</h2><button class="bt-ic" data-a="fecharModal">${ic('close')}</button></div>
      <p class="sub" style="margin-top:0">Conta o que foi marcado FEITO nesta noite (no bar, também o item marcado sozinho).</p>
      ${ambos || d.c === 'cozinha' ? htmlProducao('cozinha') : ''}${ambos || d.c === 'bar' ? htmlProducao('bar') : ''}`; } });
};
function telaFilaCozinha(compacta) {
  const fila = filaDe('cozinha');
  setTimeout(autoPainel, 0); // v30: com nada em produção, o primeiro pedido entra direto
  const painel = telaPainel(fila, compacta); const nDesp = despachoLista().length;
  const topo = `<div class="tv-topo">${compacta ? '' : `<b style="font-size:20px">Chapa</b>`}
    ${chipProducao('cozinha')}<span class="esp" style="flex:1"></span>${botaoProxLeva()}${botaoSom()}
    ${botaoFalta()}<button class="bt-tv" data-a="receitasTV">${ic('menu_book')} Cardápio</button><button class="bt-tv ${DESPACHO ? 'on' : ''}" data-a="despacho">${ic('package_2')} Despachar${nDesp ? ` <span class="badge">${nDesp}</span>` : ''}</button>
    ${pilulaRede()}${relogioTV()}${compacta ? '' : `<button class="bt-ic" data-a="sair" title="Sair">${ic('logout')}</button>`}</div>`;
  const prod = `${painel}${fila.length ? `<div class="px-topo" hidden></div><div class="fila" id="fila">${fila.map(cardCozinha).join('')}</div><button class="px-pe" data-a="proxLeva" hidden></button>` : '<div class="tv-vazia">Fila vazia</div>'}${telaPausados()}${telaLidera(fila, compacta)}`;
  const rec = receitaNaTela();
  if (DESPACHO) return topo + `<div class="tv-split${nDesp ? '' : ' desp-vazio'}"><div class="tv-prod">${prod}</div>${telaDespacho()}</div>` + rec;
  return topo + prod + (compacta ? telaFeitosRecentes() : '') + rec;
}
// Relógio das telas da cozinha com a data do dia (Prompt 3B, item 1.1 · JP 30/11/2026)
function relogioTV() { return `<span class="tv-rel"><span class="tv-dia" data-dia>${diaTV(agora())}</span><span class="tv-hora" data-relogio>${hora(agora())}</span></span>`; }
// ---- a TV nunca esconde informação (Prompt 3B, item 1.3 · JP 30/11/2026) ----
// "À medida que forem chegando pedidos maiores ou em maior quantidade, a tela precisa ir se adaptando para exibir todas
// as informações de preparo, o menu no alto, a fritadeira no rodapé, o despacho quando acionado." Depois de cada pintura,
// a TV principal (?v=cozinha, sem painel de área) mede se tudo cabe na tela, sem rolar, e, se não couber, reduz o zoom
// aos poucos até caber; com zoom menor cabem mais colunas de cards. Pedido pequeno volta ao tamanho cheio sozinho.
// Abaixo do último degrau (32%) para de reduzir e a tela rola. A fila das frituras e o despacho deixam de rolar por
// dentro (quebram linha), para nada ficar escondido. A receita do canto mantém o tamanho.
// v47 (JP, 12/12/2026): "encolhendo a imagem da TV quando chega pedido novo. Nunca diminuir as informações de preparo, elas
// precisam estar sempre em evidência". O painel da demanda e o menu ficam sempre no tamanho cheio (numa tela baixa, como o
// celular deitado espelhado, o cheio é proporcional à altura e não muda com a quantidade de pedidos); os cards encolhem no
// máximo até 80%.
// v48 (JP, 12/12/2026): "mude a dinâmica do modo leva para ser um repositório do que não cabe na tela". Só aparecem os
// pedidos que cabem inteiros, na ordem da fila; os outros ficam na PRÓXIMA LEVA e sobem sozinhos quando os primeiros saem.
// O botão do alto (o lugar do antigo "divisão por levas") e a barra embaixo dos cards mostram quantos são; o toque abre a
// próxima leva no lugar da fila, com o que ela vai pedir, e outro toque volta. Cada tela calcula a sua: depende do tamanho
// dela. Sem ninguém tocar, volta sozinha para a produção em 45 s, para a TV nunca esconder o que está sendo feito.
const TV_ZOOMS = [1, .92, .85, .8];
let tvAjTimer = null, FILA_TOPO = 0, PROX = false, PROX_N = 0, proxTimer = null;
const PROX_VOLTA = 45000;
const nPed = n => n + (n === 1 ? ' pedido' : ' pedidos');
function botaoProxLeva() { return `<button class="bt-tv lv-modo" data-a="proxLeva" title="Os pedidos que ainda não couberam na tela">${ic('view_week')} <span class="px-rot">Próxima leva</span> <span class="badge px-n" hidden></span></button>`; }
function proxConta() { clearTimeout(proxTimer); if (PROX) proxTimer = setTimeout(() => { PROX = false; ajustarTV(); }, PROX_VOLTA); }
A.proxLeva = () => {
  if (!PROX && !PROX_N) { toast('Todos os pedidos estão na tela: não há próxima leva'); return; }
  PROX = !PROX; FILA_TOPO = 0; proxConta(); ajustarTV();
};
document.addEventListener('pointerdown', () => { if (PROX) proxConta(); }, true);
function ajustarTV() {
  // Só na tela deitada (a TV, ou o celular deitado espelhado nela); em pé, na mão, a tela rola como antes
  let tv = document.querySelector('#app .tv[data-ajusta]');
  const solta = el => { el.style.zoom = ''; el.style.maxHeight = ''; el.style.height = ''; el.classList.remove('rola', 'corta'); };
  if (tv) {
    tv.querySelectorAll('.fila,.tv-vazia,.pausados,.frituras,.desp,.painel,.px-topo,.px-pe').forEach(solta);
    tv.querySelectorAll('.px-topo,.px-pe').forEach(e => { e.hidden = true; });
    tv.querySelectorAll('#fila .kc').forEach(c => { c.style.display = ''; });
  }
  if (tv && innerWidth <= innerHeight) { tv.classList.remove('apertada'); const f = tv.querySelector('#fila'); if (f) { f.classList.remove('fila-encaixe'); f.querySelectorAll('.kc').forEach(c => { c.style.gridRowEnd = ''; c.classList.remove('largo', 'largo3'); }); } delete tv.dataset.zoom; tv = null; }
  document.body.classList.toggle('tv-ajusta', !!tv); TV_AJUSTA = !!tv; if (!tv) { PROX = false; PROX_N = 0; NA_TELA = null; return; }
  const de = document.documentElement; const cabe = () => de.scrollHeight <= innerHeight + 1 && de.scrollWidth <= innerWidth + 1;
  const fila = tv.querySelector('#fila'), desp = tv.querySelector('.desp');
  const esc0 = Math.min(1, innerHeight / 720); tv.querySelectorAll('.painel,.px-topo,.px-pe').forEach(e => { e.style.zoom = esc0 < 1 ? esc0 : ''; });
  // mede com o painel e as frituras completos (a medida não pode depender do resultado dela); no fim, ficam só os da tela
  if (NA_TELA) { NA_TELA = null; painelDaTela(tv); }
  const partes = [...tv.querySelectorAll('.fila,.tv-vazia,.pausados,.frituras,.desp')];
  let z = 1; let fora = [];
  // apertada: os detalhes da linha (+ ISCAS, SEM CEBOLA) seguem ao lado do nome, em vez de descer uma linha
  const tenta = (zz, ap) => { z = zz * esc0; partes.forEach(ch => { ch.style.zoom = z === 1 ? '' : z; }); tv.classList.toggle('apertada', ap); if (fila) encaixarFila(fila); return cabe(); };
  if (!tenta(1, false) && !TV_ZOOMS.some(x => tenta(x, true))) {
    // não coube no menor tamanho: o despacho rola por dentro; da fila, fica o que cabe inteiro
    if (desp) { desp.style.maxHeight = Math.max(200, innerHeight - desp.getBoundingClientRect().top - scrollY) / z + 'px'; desp.classList.add('rola'); }
    if (fila && !cabe()) {
      const cs = [...fila.children].filter(c => c.classList.contains('kc')); const pe = tv.querySelector('.px-pe');
      fila.classList.add('corta'); pe.hidden = false; pe.innerHTML = '&nbsp;';
      const alt = () => { const irmaos = [...fila.parentElement.children]; const depois = irmaos.slice(irmaos.indexOf(fila) + 1).filter(x => !x.classList.contains('receita-tv')).reduce((s, x) => s + x.getBoundingClientRect().height, 0); return Math.max(innerHeight * .28, innerHeight - fila.getBoundingClientRect().top - scrollY - depois); };
      let h = alt(); const lim = fila.getBoundingClientRect().top + h + 1;
      const t0 = cs[0].getBoundingClientRect().top + 4; // a primeira fileira aparece sempre (card mais alto que a tela rola por dentro)
      let n = cs.findIndex(c => { const r = c.getBoundingClientRect(); return r.top > t0 && r.bottom > lim; }); if (n < 0) n = cs.length;
      fora = cs.slice(n);
      if (fora.length) { NA_TELA = new Set(cs.slice(0, n).map(c => c.dataset.card)); painelDaTela(tv); h = alt(); }
      if (PROX && fora.length) {
        // a próxima leva no lugar da fila: o que ela pede, os cards e o botão de voltar
        cs.slice(0, n).forEach(c => { c.style.display = 'none'; }); pe.hidden = true;
        const ids = fora.map(c => c.dataset.card); const cards = S.cards.filter(c => ids.includes(c.id) && prodOk(c)); const s = somaPainel(cards);
        const topo = tv.querySelector('.px-topo'); topo.hidden = false;
        topo.innerHTML = `<b class="px-t">${ic('view_week')} Próxima leva · ${nPed(fora.length)}</b><span class="px-its">${PA_T.filter(([k]) => s[k]).map(([k, i1, rot, curto]) => `<span>${ic(i1)}<b>${s[k]}</b> ${s[k] === 1 ? curto : rot}</span>`).join('')}</span><button class="bt-tv" data-a="proxLeva">${ic('undo')} Voltar à produção</button>`;
        encaixarFila(fila); h = alt();
      } else {
        fora.forEach(c => { c.style.display = 'none'; });
        if (fora.length) pe.innerHTML = `${ic('view_week')}<b>${nPed(fora.length)} na próxima leva</b><span class="px-ref">${fora.map(c => esc((c.querySelector('.ref') || {}).textContent || '')).join(' · ')}</span><span class="px-ver">Ver ${ic('chevron_right')}</span>`; else pe.hidden = true;
      }
      if (fora.length) fila.style.height = h / z + 'px'; fila.style.maxHeight = h / z + 'px';
      if (fila.scrollHeight > fila.clientHeight + 20) { fila.classList.add('rola'); if (PROX) fila.scrollTop = FILA_TOPO; }
      fila.onscroll = () => { FILA_TOPO = fila.scrollTop; };
    }
  }
  PROX_N = fora.length; if (!PROX_N) { PROX = false; FILA_TOPO = 0; }
  const bt = tv.querySelector('.lv-modo'); if (bt) { bt.classList.toggle('on', PROX); bt.querySelector('.px-rot').textContent = PROX ? 'Voltar à produção' : 'Próxima leva'; const b = bt.querySelector('.px-n'); b.hidden = PROX || !PROX_N; b.textContent = PROX_N; }
  tv.dataset.zoom = Math.round(z * 100);
}
// Cards encaixados: cada card ocupa só a altura que tem e o seguinte sobe para o espaço livre embaixo do mais curto
// (a ordem da fila segue da esquerda para a direita). Antes, uma linha nova de cards começava abaixo do card mais alto.
function encaixarFila(fila) {
  const cs = [...fila.children].filter(e => e.classList.contains('kc') && e.style.display !== 'none');
  fila.classList.remove('fila-encaixe'); cs.forEach(c => { c.style.gridRowEnd = ''; c.classList.remove('largo', 'largo3'); });
  if (!cs.length) return;
  const esc = (fila.getBoundingClientRect().width / (fila.offsetWidth || 1)) || 1; // zoom efetivo, em qualquer navegador
  const alt = () => cs.map(c => c.getBoundingClientRect().height / esc);
  let hs = alt();
  // Card mais alto que meia tela, havendo colunas sobrando: fica 2 (ou 3) colunas de largura, com as linhas lado a lado
  const vh = innerHeight / esc; const ncol = getComputedStyle(fila).gridTemplateColumns.split(' ').length;
  let mudou = false;
  cs.forEach((c, i) => { if (ncol >= 2 && hs[i] > vh * .55) { c.classList.add(ncol >= 3 && hs[i] > vh * 1.1 ? 'largo3' : 'largo'); mudou = true; } });
  if (mudou) hs = alt();
  if (cs.length < 2) return;
  fila.classList.add('fila-encaixe');
  cs.forEach((c, i) => { c.style.gridRowEnd = 'span ' + Math.ceil((hs[i] + 12) / 4); });
}
window.addEventListener('resize', () => { clearTimeout(tvAjTimer); tvAjTimer = setTimeout(ajustarTV, 150); });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ajustarTV()).catch(() => {});
// ================= despacho (v22, JP e Yuri, 26 e 27/11/2026) =================
// Botão "Despachar" na TV: a tela se divide ao meio (a produção segue à esquerda, como está) e à direita aparece o que
// já ficou pronto e precisa sair: o prato e a mesa para onde vai; no delivery (WhatsApp e iFood), o pedido completo
// (aperitivos, burguers, doces e bebidas) para montar o pacote, o nome ou código para escrever no saco e a entrega
// (Uber Flash ou moto iFood). Quem despacha dá o check e o pedido sai do painel. No futuro vira um tablet só do despacho.
let DESPACHO = LS.get('st-despacho2', false); // v52: chave nova: com o tablet do despachar, a TV volta a ser só da chapa (o botão ainda abre ao lado)
function despachoLista() {
  // só desta noite e das últimas 6 h (card antigo, de antes do despacho existir, não aparece)
  const nid = noiteId(); const lim = agora() - 6 * 3600000; const daNoite = c => (!c.noiteId || c.noiteId === nid) && (c.feitoEm || c.criadoEm || 0) > lim; const out = [];
  const prontos = S.cards.filter(c => c.setor === 'cozinha' && c.status === 'feito' && !c.despachadoEm && daNoite(c));
  prontos.filter(c => c.origem === 'salao').forEach(c => out.push({ tipo: 'mesa', id: c.id, ref: c.ref, t: c.feitoEm || c.criadoEm, cards: [c] }));
  // v47: item da mesa que já ficou pronto com o resto ainda na chapa: pode sair na frente (card.saidas marca o que já foi)
  S.cards.filter(c => c.setor === 'cozinha' && c.origem === 'salao' && c.status === 'fila' && daNoite(c)).forEach(c => { const ks = Object.keys(c.feitos || {}).filter(k => !(c.saidas || {})[k]); if (ks.length) out.push({ tipo: 'mesa', parcial: true, resta: nLinhas(c) - Object.keys(c.feitos).length, id: c.id, ref: c.ref, t: Math.max(...ks.map(k => c.feitos[k])), cards: [c] }); });
  const refs = new Set(prontos.filter(c => c.origem !== 'salao').map(c => c.refId));
  // delivery só de bebida ou doce (sem prato da cozinha): entra direto, quando já está liberado
  S.cards.filter(c => c.origem !== 'salao' && c.setor === 'bar' && !c.despachadoEm && c.status !== 'aguardando' && daNoite(c) && !S.cards.some(x => x.refId === c.refId && x.setor === 'cozinha')).forEach(c => refs.add(c.refId));
  refs.forEach(r => {
    const todos = S.cards.filter(c => c.refId === r && !c.despachadoEm);
    if (!todos.length || todos.some(c => c.setor === 'cozinha' && c.status !== 'feito')) return; // ainda tem prato saindo
    const c0 = todos.find(c => c.setor === 'cozinha') || todos[0];
    out.push({ tipo: c0.origem, id: r, ref: c0.ref, t: Math.max(...todos.map(c => c.feitoEm || c.criadoEm || 0)), cards: todos, entrega: c0.entrega, marca: c0.marca, codMoto: (todos.find(c => c.codMoto) || {}).codMoto || '', previsao: c0.previsao || '', pedidoEm: c0.origem === 'ifood' ? (c0.pedidoAs || hora(c0.criadoEm)) : '' });
  });
  return out.sort((a, b) => a.t - b.t);
}
// v50: cada linha leva as notas do próprio produto
function linhasDesp(x) { const out = []; x.cards.forEach(c => (c.blocos || []).forEach((b, bi) => (b.linhas || []).forEach((l, li) => { const k = bi + '-' + li; if ((c.saidas || {})[k] || (x.parcial && !linhaFeita(c, bi, li))) return; out.push({ l, k, pk: c.id + '|' + k, pronto: c.status === 'feito' || linhaFeita(c, bi, li), setor: c.setor, combo: b.combo, notas: notasLinha(c, bi, li) }); }))); return out; }
function cardDesp(x, solo) {
  const ls = linhasDesp(x); const m = minDesde(x.t);
  // v52 (tablet do despachar): a borda segue a espera, o chamado da chapa vem no alto e, no pacote, cada item se confere com um toque
  const cor = solo ? ` et-esp ${corDesp(m)}${x.ch ? ' chamado' : ''}" data-cor="${x.t}" data-esc="desp` : ''; const chama = solo && x.ch ? `<div class="et-chama">${ic('campaign')} A CHAPA PEDIU: PRIMEIRO</div>` : '';
  const conf = solo && x.tipo !== 'mesa'; const nOk = conf ? ls.filter(y => PAC[y.pk]).length : 0;
  // v26 (JP, 28/11/2026): na mesa, ênfase nos detalhes (partir ao meio, trocas, pão sem glúten, adicionais) para o prato
  // ir perfeito; no delivery, o pedido completo com bebidas e doces em destaque, para nada ficar fora do pacote.
  const detalhes = (l, notas) => `${l.viagem && x.tipo === 'mesa' ? ` <span class="dv">${ic('takeout_dining')} PARA VIAGEM</span>` : ''}${(notas || []).map(n => ` <span class="dn">${ic('campaign')} ${esc(n.txt)}</span>`).join('')}${l.partir ? ` <span class="dp">${ic('content_cut')} PARTIR AO MEIO</span>` : ''}${(l.trocas || []).length ? ` <span class="dt ${x.tipo === 'mesa' ? 'forte' : ''}">${esc(l.trocas.join(', '))}</span>` : ''}${(l.troca || []).length ? ` <span class="dx">${esc(l.troca.join(', '))}</span>` : ''}${l.alergia ? ` <span class="da">${esc(l.alergia)}</span>` : ''}`;
  const it = ({ l, setor, notas, pk, pronto }) => conf ? `<li class="conf ${PAC[pk] ? 'ok' : ''}" data-a="pacItem" data-k="${esc(pk)}" role="button"><span class="ms">${PAC[pk] ? 'check_box' : 'check_box_outline_blank'}</span><span>${esc(l.nome)}${setor === 'bar' && !pronto ? ` <span class="db">${ic('local_bar')} bar fazendo</span>` : ''}${detalhes(l, notas)}</span></li>` : `<li><span class="ms">${setor === 'bar' ? 'local_bar' : 'restaurant'}</span><span>${esc(l.nome)}${detalhes(l, notas)}</span></li>`;
  if (x.tipo === 'mesa') {
    const [mesa, ...nomes] = String(x.ref || '').split(' · ');
    const temDet = ls.some(({ l, notas }) => l.viagem || notas.length || l.partir || (l.trocas || []).length || (l.troca || []).length || l.alergia);
    return `<div class="dc mesa${cor}">${chama}<div class="dc-h"><span class="tag salao">salão</span><b class="dc-dest">${esc(mesa)}</b>${nomes.length ? `<span class="sub">${esc(nomes.join(' · '))}</span>` : ''}<span class="dc-min" data-min="${x.t}">${m} min</span></div>
      ${temDet ? `<div class="dc-conf">${ic('fact_check')} Confira os detalhes antes de levar</div>` : ''}
      ${x.parcial ? `<div class="dc-parte">${ic('timelapse')} Pode sair na frente · ${x.resta === 1 ? 'falta 1 item' : 'faltam ' + x.resta + ' itens'} na cozinha</div>` : Object.keys(x.cards[0].saidas || {}).length ? `<div class="dc-parte">${ic('done_all')} O resto do pedido já foi para a mesa</div>` : ''}
      ${notasDesp(x)}<ul class="dc-its">${ls.map(it).join('')}</ul>${x.parcial ? '' : acoesDesp(x)}<button class="dc-ok" data-a="despOk" data-id="${esc(x.id)}">✓ ENTREGUE NA MESA</button></div>`;
  }
  const coz = ls.filter(y => y.setor !== 'bar'), bar = ls.filter(y => y.setor === 'bar');
  const nomeSaco = x.tipo === 'whatsapp' ? String(x.ref || '').split(' · ')[0] : String(x.ref || '').replace(/^iFood\s*/, '');
  return `<div class="dc pacote${cor}">${chama}<div class="dc-h"><span class="tag ${x.tipo}">${x.tipo === 'ifood' ? 'iFood' : 'WhatsApp'}</span>${x.marca === 'ladob' ? '<span class="tag ladob">Lado B</span>' : ''}<b class="dc-dest">${esc(x.ref)}</b><span class="dc-min" data-min="${x.t}">${m} min</span></div>
    <div class="dc-ent ${tipoEntrega(x.entrega) || 'indef'}">${ic(icEntrega(x.entrega))} ${x.tipo === 'ifood' && !x.entrega ? 'Entrega iFood' : rotEntrega(x.entrega)}</div>
    ${x.tipo === 'whatsapp' && tipoEntrega(x.entrega) === 'moto' ? (x.codMoto ? `<div class="dc-cod">${ic('pin')} Código da moto: <b>${esc(x.codMoto)}</b></div>` : `<div class="dc-cod falta">${ic('pending')} Código da moto: a base ainda não pôs</div>`) : ''}
    ${x.pedidoEm ? `<div class="dc-prev">${ic('schedule')} pedido ${esc(x.pedidoEm)}${x.previsao ? ` · <b>entrega até ${esc(x.previsao)}</b>` : ''}</div>` : ''}
    <div class="dc-saco">${ic('edit')} No saco: <b>${esc(nomeSaco)}</b></div>
    ${notasDesp(x)}<ul class="dc-its">${coz.map(it).join('')}</ul>
    ${bar.length ? `<div class="dc-bar"><div class="dc-bar-t">${ic('local_bar')} Bebidas e doces · não esqueça no pacote (${bar.length})</div><ul class="dc-its">${bar.map(it).join('')}</ul></div>` : ''}
    ${acoesDesp(x)}<button class="dc-ok" data-a="despOk" data-id="${esc(x.id)}">✓ PACOTE PRONTO${conf ? `<small>${nOk === ls.length ? 'tudo conferido' : nOk ? `conferidos ${nOk} de ${ls.length}` : `${ls.length} ${ls.length === 1 ? 'item' : 'itens'} para conferir`}</small>` : ''}</button></div>`;
}
// v30 (etapas 3.2 e 3.3): notas dos cards no despacho e os botões de corrigir (nota, item que faltou, voltar à cozinha)
const notasDesp = x => x.cards.flatMap(c => (c.notas || []).filter(n => !n.u)).map(n => `<div class="knota dc-nota">${ic('campaign')} ${esc(n.txt)}</div>`).join('');
function acoesDesp(x) { const c0 = x.cards.find(c => c.setor === 'cozinha') || x.cards[0]; if (!c0) return '';
  return `<div class="dc-acoes"><button class="bt-tv" data-a="notaCard" data-id="${c0.id}">${ic('edit_note')} Nota</button><button class="bt-tv" data-a="addFaltou" data-id="${c0.id}">${ic('playlist_add')} Item que faltou</button><button class="bt-tv" data-a="despVolta" data-id="${esc(x.id)}" title="Foi para o despacho sem querer">${ic('undo')} Voltar à cozinha</button></div>`; }
function htmlSaidos() { const l = saidosRecentes(); if (!l.length) return '';
  return `<details class="saidos"><summary>${ic('history')} Saíram há pouco (${l.length}) · recuperar um marcado sem querer</summary>${l.map(x => `<div class="saido"><span><b>${esc(x.ref)}</b> <span class="sub">${hora(x.t)}</span></span><span class="saido-bts"><button class="bt txt" data-a="saidoVolta" data-k="${esc(x.k)}" data-c="desp">Voltar ao despacho</button><button class="bt txt" data-a="saidoVolta" data-k="${esc(x.k)}" data-c="coz">Voltar à cozinha</button></span></div>`).join('')}</details>`; }
function telaDespacho(solo) {
  const l = despachoLista();
  return `<div class="desp${solo ? ' solo' : ''}"><div class="desp-cab">${ic('package_2')}<b>Despacho</b><span class="sub">${l.length ? l.length + ' para sair' : 'nada pronto agora'}</span><span style="flex:1"></span>${botaoHistDesp()}${solo ? '' : `<button class="bt-ic" data-a="despacho" title="Fechar o despacho">${ic('close')}</button>`}</div>
    <div class="desp-lista">${l.map(cardDesp).join('') || '<div class="desp-vazio">Quando um prato ficar pronto (FEITO), ele aparece aqui com o destino: a mesa, ou o pedido completo para montar o pacote.</div>'}${htmlSaidos()}</div></div>`;
}
// ================= áreas (v24, JP 27/11/2026) =================
// Aba "Áreas" da base: cada estação da produção num painel só dela (bebidas, frituras e despachante), para conferir
// uma de cada vez. É a preparação para os tablets: cada painel abre sozinho em ?v=cozinha&painel=<área>.
const AREAS = [['frituras', 'local_fire_department', 'Fritadeira'], ['despacho', 'package_2', 'Despachar'], ['bebidas', 'local_bar', 'Bar']];
const nArea = k => k === 'bebidas' ? filaDe('bar').length : k === 'despacho' ? despachoLista().length : filaFrit().filter(c => fritPend(c).length).length;
function painelArea(k) {
  if (k === 'bebidas') return `<div class="et-corpo et-bar-c">${telaBebidas(true)}</div>`;
  if (k === 'frituras') return telaFritadeira();
  return telaDespachar();
}
function telaAreas() {
  const sel = S.ui.area || LS.get('st-area', 'bebidas'); const k = AREAS.some(([a]) => a === sel) ? sel : 'bebidas';
  return `<div class="areas-topo"><div class="chips">${AREAS.map(([a, i, l]) => { const n = nArea(a); return `<button class="chip ${a === k ? 'on' : ''}" data-a="area" data-c="${a}">${ic(i)} ${l}${n ? ` <span class="badge">${n}</span>` : ''}</button>`; }).join('')}</div>
    <button class="bt txt" data-a="abrirPainel" data-c="${k}" title="Abrir este painel sozinho, como vai ficar no tablet">${ic('tablet')} Abrir só este painel</button></div>
    <div class="tv area-tv" style="min-height:0">${painelArea(k)}</div>`;
}
A.area = d => { S.ui.area = d.c; LS.set('st-area', d.c); render(); };
A.abrirPainel = d => window.open(BQ + 'v=cozinha&painel=' + d.c, '_blank');
A.despacho = () => { DESPACHO = !DESPACHO; LS.set('st-despacho2', DESPACHO); window.scrollTo(0, 0); render(); };
A.despOk = async d => {
  const x = despachoLista().find(y => y.id === d.id); if (!x) return;
  // Prompt 3B, item 5 (R61): PACOTE PRONTO e ENTREGUE NA MESA gravam por transação, todos os cards juntos; saem do
  // despacho na hora, mesmo com o canal ao vivo caído (antes, batch: só sumiam quando o canal voltava)
  const t = agora(), eu = quem();
  if (x.parcial) { // só os itens prontos: o card segue na chapa com o que falta
    const ks = linhasDesp(x).map(y => y.k); const marca = v => DB.mutate('cards', x.id, c => { if (!c) return undefined; const s = Object.assign({}, c.saidas || {}); ks.forEach(k => { if (v) s[k] = t; else delete s[k]; }); c.saidas = s; return c; });
    await marca(true); toast('Foi para a mesa: ' + x.ref, () => marca(false)); return;
  }
  const patches = x.cards.map(c => ({ id: c.id, data: Object.assign({ despachadoEm: t, despachadoPor: eu }, c.status !== 'feito' ? { status: 'feito', feitoEm: t } : {}) }));
  const juntos = ps => { const [p0, ...resto] = ps; return DB.mutate('cards', p0.id, (c, ops) => { if (!c) return undefined; resto.forEach(p => ops.push({ op: 'update', c: 'cards', id: p.id, data: p.data })); return Object.assign(c, p0.data); }); };
  await juntos(patches);
  if (x.tipo === 'whatsapp') mudaDoc('delivery', x.id, { embaladoEm: t }).catch(() => {});
  toast(x.tipo === 'mesa' ? 'Entregue: ' + x.ref : 'Pacote pronto: ' + x.ref, () => juntos(x.cards.map(c => ({ id: c.id, data: { despachadoEm: null, despachadoPor: null } }))));
};
A.ligarSom = () => { destravarSom(); SOM_LIGADO = true; LS.set('st-som-tv', true); setTimeout(() => { bip(2); render(); }, 150); };
A.vozTV = acaoVozTV; A.falasPitty = acaoFalasPitty; // etapa 5: voz da Pitty (parte 05)
A.somTV = () => { SOM_LIGADO = !SOM_LIGADO; LS.set('st-som-tv', SOM_LIGADO); if (SOM_LIGADO) bip(2); render(); };
// ================= cardápio na TV (v22, JP 26/11/2026) =================
// Botão "Cardápio": escolhe uma receita (do cardápio, o especial da semana ou o que só sai no iFood, como o Desafio Seu
// Trem) e a descrição fica no canto da tela para quem produz saber montar. Fecha no X.
let RECEITA_TV = LS.get('st-receita-tv', null);
function receitasTV() {
  const rec = (p, grupo) => ({ id: 'p' + p.cod, cod: p.cod, nome: p.nome, ab: p.ab, desc: p.desc || '', grupo });
  const ps = C.fixos.filter(p => ativo(p) && p.marca !== 'ladob' && ['burguer', 'aperitivo'].includes(p.tipo)).map(p => rec(p, p.tipo === 'burguer' ? 'Burguers' : 'Aperitivos'));
  // Lado B (JP, 29/11/2026): um grupo só, com todos os produtos, combo e sobremesa; o combo mostra a montagem das partes
  const lb = C.fixos.filter(p => ativo(p) && p.marca === 'ladob').map(p => Object.assign(rec(p, 'Lado B (iFood)'), { onde: p.ab === 'LADO B' ? '' : 'Lado B', partes: (p.fixas || []).map(f => P[f.cod]).filter(Boolean) }));
  return ps.concat(lb, (C.RECEITAS_TV || []).map(r => Object.assign({ grupo: 'Fora do cardápio da casa' }, r)));
}
function receitaNaTela() {
  const r = RECEITA_TV && receitasTV().find(x => x.id === RECEITA_TV); if (!r) return '';
  let ins = []; try { if (r.cod) ins = ingredientesDe({ cod: r.cod }); } catch (e) {}
  return `<div class="receita-tv"><div class="rt-h">${ic('menu_book')}<b>${esc(r.nome)}</b>${r.ab ? `<span class="tag cinza">${esc(r.ab)}</span>` : ''}${r.onde ? `<span class="tag aviso">${esc(r.onde)}</span>` : ''}<span style="flex:1"></span><button class="bt-ic" data-a="fecharReceita" title="Fechar">${ic('close')}</button></div>
    <p>${esc(r.desc)}</p>${(r.partes || []).map(p => `<p><b>${esc(p.nome)}${p.ab ? ' (' + esc(p.ab) + ')' : ''}:</b> ${esc(p.desc || '')}</p>`).join('')}${ins.length ? `<div class="rt-ins"><b>Na ficha:</b> ${esc(ins.join(' · '))}</div>` : ''}</div>`;
}
A.receitasTV = () => abrirModal({ largo: true, render: () => { const l = receitasTV(); const gs = [...new Set(l.map(x => x.grupo))];
  return `<div class="entre"><h2>${ic('menu_book')} Cardápio da produção</h2><button class="bt-ic" data-a="fecharModal">${ic('close')}</button></div><p class="sub">Toque numa receita: a descrição fica no canto da TV.</p>`
    + gs.map(g => `<div class="secao-t">${esc(g)}</div><div class="rt-lista">${l.filter(x => x.grupo === g).map(x => `<button class="rt-op ${RECEITA_TV === x.id ? 'on' : ''}" data-a="verReceita" data-c="${esc(x.id)}"><b>${esc(x.nome)}</b>${x.ab ? `<small>${esc(x.ab)}</small>` : x.onde ? `<small>${esc(x.onde)}</small>` : ''}</button>`).join('')}</div>`).join(''); },
  verReceita(dd) { RECEITA_TV = dd.c; LS.set('st-receita-tv', RECEITA_TV); fecharModal(); render(); } });
A.fecharReceita = () => { RECEITA_TV = null; LS.set('st-receita-tv', null); render(); };
// ================= nota da base no card da cozinha (v22, JP 26/11/2026) =================
// "Interferir no painel da cozinha pela base": na aba Cozinha da base, cada card ganha o botão Nota; o texto aparece
// no card da TV em destaque azul. Dá para tirar a nota depois.
// v50 (JP, 12/12/2026): "a informação sem picles com rúcula era pro FUT: me deixa selecionar qual produto quero alterar"
A.notaCard = d => {
  F.notaTxt = ''; let alvo = d.u ? d.u + '|0' : '';
  const linhasDe = c => (c.blocos || []).flatMap(b => (b.linhas || []).map((l, li) => ({ k: b.item + '|' + li, u: b.item, li, nome: l.ab || l.nome }))).filter(x => x.u);
  abrirModal({ foco: 'notaTxt', render: () => { const c = S.cards.find(x => x.id === d.id); if (!c) return '<div class="vazio">O card saiu da fila.</div><button class="bt bloco" data-a="fecharModal">OK</button>';
      return `<div class="entre"><h2>${ic('campaign')} Nota para a cozinha · ${esc(c.ref)}</h2><button class="bt-ic" data-a="fecharModal">${ic('close')}</button></div>
        ${(ls => ls.length > 1 ? `<div class="secao-t" style="margin-top:4px">Para qual produto?</div><div class="chips"><button class="chip ${alvo ? '' : 'on'}" data-a="notaAlvo" data-c="">Pedido todo</button>${ls.map(x => `<button class="chip ${alvo === x.k ? 'on' : ''}" data-a="notaAlvo" data-c="${esc(x.k)}">${esc(x.nome)}</button>`).join('')}</div>` : '')(linhasDe(c))}
        <p class="sub">O texto aparece no card da TV, em destaque${alvo ? ', embaixo do produto' : ''}.</p>
        ${(c.notas || []).map((n, i) => `<div class="entre knota-l"><span>${n.prod ? `<b>${esc(n.prod)}:</b> ` : ''}${esc(n.txt)} <span class="sub">${esc(n.quem)} · ${hora(n.t)}</span></span><button class="bt-ic" data-a="tiraNota" data-i="${i}">${ic('delete')}</button></div>`).join('')}
        <textarea id="notaTxt" class="inp" data-f="notaTxt" rows="3" placeholder="Ex.: caprichar no molho, sai junto com a mesa 3, cliente com pressa">${esc(F.notaTxt || '')}</textarea>
        <div class="linha" style="margin-top:10px"><span style="flex:1"></span><button class="bt" data-a="fecharModal">Fechar</button><button class="bt pri" data-a="ok">${ic('send')} Mandar para a TV</button></div>`; },
    notaAlvo(dd) { alvo = dd.c || ''; pintarModal(); },
    async ok() { const t = String(F.notaTxt || '').trim(); if (!t) { toast('Escreva a nota'); return; } F.notaTxt = ''; const n = { txt: t, quem: quem(), t: agora() };
      const x = alvo && linhasDe(S.cards.find(y => y.id === d.id) || {}).find(y => y.k === alvo); if (x) Object.assign(n, { u: x.u, li: x.li, prod: x.nome }); await DB.mutate('cards', d.id, c => { if (!c) return undefined; c.notas = (c.notas || []).concat(n); return c; }); fecharModal(); toast('Nota na TV'); },
    async tiraNota(dd) { const i = +dd.i; await DB.mutate('cards', d.id, c => { if (!c) return undefined; c.notas = (c.notas || []).filter((x, k) => k !== i); return c; }); pintarModal(); } });
};
// ================= frituras em aberto (v20, JP 26/11/2026) =================
// No rodapé da cozinha: tudo o que a fritura ainda precisa entregar, na ordem da fila, com o tempo de cada pedido.
// Quem chega sabe o que falta; quem frita vê a fila. Some sozinho quando o prato é marcado FEITO.
// v50 (JP, 12/12/2026): "porção de shitake para hambúrguer ou para porção?": cada fritura diz para onde vai e, no pedido, de qual
// produto é (XT, TÔSU).
const FRIT = [['isca', 'shimeji', 'isca p/ burguer', 'iscas p/ burguer'], ['iscaP', 'shimeji', 'porção de iscas', 'porções de iscas'], ['bacon', 'bakery_dining', 'shitake p/ burguer', 'shitake p/ burguer'], ['baconP', 'bakery_dining', 'shitake p/ porção', 'shitake p/ porção'], ['P', 'fastfood', 'fritas P', 'fritas P'], ['M', 'fastfood', 'fritas M', 'fritas M'], ['G', 'fastfood', 'fritas G', 'fritas G'], ['oniB', 'donut_large', 'onion p/ burguer', 'onions p/ burguer'], ['oniP', 'donut_small', 'porção de onion', 'porções de onion']];
function telaFeitosRecentes() {
  const f = S.cards.filter(c => c.setor === 'cozinha' && c.status === 'feito').sort((a, b) => b.feitoEm - a.feitoEm).slice(0, 10);
  if (!f.length) return '';
  return `<div class="pag"><div class="secao-t">Feitos recentes</div>${f.map(c => `<div class="entre card" style="margin-bottom:6px;padding:10px"><span><span class="tag ${c.origem}">${c.origem}</span> <b>${esc(c.ref)}</b> · ${esc(c.blocos.map(b => b.linhas.map(l => l.nome).join(', ')).join(' / '))}</span><span class="sub">${hora(c.feitoEm)} <button class="bt txt" data-a="reabrir" data-id="${c.id}">Voltar para a fila</button></span></div>`).join('')}</div>`;
}
// v30 (etapa 3.2): grava por transação (R61) e devolve à cozinha o pedido inteiro (todos os cards de cozinha dele)
A.reabrir = d => { const c = S.cards.find(x => x.id === d.id); if (!c) return; return voltarCozinha(c.origem === 'salao' ? [c] : S.cards.filter(x => x.refId === c.refId), c.origem, c.refId); };
// ---- voltar para a cozinha (Prompt 1B, etapa 3.2; JP, 29/11/2026) ----
// Pedido que foi para o Despachar sem querer (ou já marcado como entregue): volta para a fila da cozinha; os cards do
// bar ficam como estão, mas voltam a aparecer no pacote quando a cozinha terminar. No WhatsApp, o status volta junto
// (pronto → em preparo); depois de despachado pela base (venda gravada), o status do WhatsApp não muda.
async function voltarCozinha(cards, origem, refId) {
  const t = agora(), eu = quem(); const coz = cards.filter(c => c.setor === 'cozinha');
  await Promise.all(cards.map(c => DB.mutate('cards', c.id, x => { if (!x) return undefined; x.despachadoEm = null; x.despachadoPor = null; if (x.setor === 'cozinha') { x.status = 'fila'; x.feitoEm = null; x.voltouEm = t; x.voltouPor = eu; } return x; })));
  if (origem === 'whatsapp' && refId && coz.length) DB.mutate('delivery', refId, x => { if (!x || x.status !== 'pronto') return undefined; x.status = 'preparo'; x.prontoEm = null; x.embaladoEm = null; return x; }).catch(() => {});
  toast(coz.length ? 'De volta para a cozinha' : 'De volta para o despacho');
}
A.despVolta = d => { const x = despachoLista().find(y => y.id === d.id); if (x) return voltarCozinha(x.cards, x.tipo === 'mesa' ? 'salao' : x.tipo, x.tipo === 'mesa' ? null : x.id); };
// Saíram há pouco: o que o despacho já deu como entregue/pronto nesta noite, para recuperar um marcado sem querer
// horas = até quantas horas atrás (0 = a noite toda); max = quantos no máximo
function saidosDaNoite(horas, max) {
  const nid = noiteId(); const lim = horas ? agora() - horas * 3600000 : 0; const out = []; const vistos = new Set();
  S.cards.filter(c => c.despachadoEm && c.despachadoEm > lim && (!c.noiteId || c.noiteId === nid)).sort((a, b) => b.despachadoEm - a.despachadoEm).forEach(c => {
    const k = c.origem === 'salao' ? c.id : c.refId; if (vistos.has(k) || (c.origem === 'salao' && c.setor !== 'cozinha')) return; vistos.add(k);
    out.push({ k, ref: c.ref, t: c.despachadoEm, por: c.despachadoPor || '', origem: c.origem, marca: c.marca, cards: c.origem === 'salao' ? [c] : S.cards.filter(x => x.refId === c.refId && x.despachadoEm) });
  });
  return max ? out.slice(0, max) : out;
}
const saidosRecentes = () => saidosDaNoite(3, 8);
// ---- histórico dos despachados (Prompt 3B, item 4.1 · JP 30/11/2026) ----
// "Um botão para eu poder acessar os pedidos que já foram despachados, um histórico": todos os pedidos que saíram nesta
// noite (salão, WhatsApp e iFood), do mais recente ao mais antigo, com a hora, quem despachou e o que foi; dá para
// trazer de volta ao despacho ou à cozinha. Botão no painel Despachar da TV e no WhatsApp do dia da base.
const botaoHistDesp = (rot) => { const n = saidosDaNoite(0, 0).length; return `<button class="bt-tv hist-desp" data-a="histDesp" title="Pedidos que já saíram nesta noite">${ic('history')} ${rot || 'Histórico'}${n ? ` <span class="badge cinza">${n}</span>` : ''}</button>`; };
A.histDesp = () => abrirModal({ largo: true, render: () => {
  const l = saidosDaNoite(0, 0); const rotO = o => o === 'salao' ? 'salão' : o === 'ifood' ? 'iFood' : 'WhatsApp';
  const its = x => x.cards.flatMap(c => (c.blocos || []).flatMap(b => (b.linhas || []).map(li => li.ab || li.nome))).join(' · ');
  return `<div class="entre"><h2>${ic('history')} Despachados nesta noite · ${l.length}</h2><button class="bt-ic" data-a="fecharModal">${ic('close')}</button></div>
    <p class="sub" style="margin-top:0">Do mais recente ao mais antigo. Saiu sem querer? Traga de volta ao despacho ou à cozinha.</p>
    ${l.map(x => `<div class="hd-l"><div class="hd-h"><span class="tag ${x.origem}">${rotO(x.origem)}</span>${x.marca === 'ladob' ? '<span class="tag ladob">Lado B</span>' : ''}<b>${esc(x.ref)}</b><span style="flex:1"></span><span class="sub">${hora(x.t)}${x.por ? ' · ' + esc(x.por) : ''}</span></div>
      <div class="sub hd-its">${esc(its(x))}</div>
      <div class="saido-bts"><button class="bt txt" data-a="saidoVolta" data-k="${esc(x.k)}" data-c="desp">Voltar ao despacho</button><button class="bt txt" data-a="saidoVolta" data-k="${esc(x.k)}" data-c="coz">Voltar à cozinha</button></div></div>`).join('') || '<div class="vazio">Nada saiu ainda nesta noite.</div>'}`; } });
A.saidoVolta = d => { const x = saidosDaNoite(0, 0).find(y => y.k === d.k); if (!x) return; if (d.c === 'desp') return Promise.all(x.cards.map(c => mudaDoc('cards', c.id, { despachadoEm: null, despachadoPor: null }))).then(() => toast('De volta para o despacho')); return voltarCozinha(x.cards, x.origem, x.origem === 'salao' ? null : x.k); };
// ---- corrigir um pedido já enviado (Prompt 1B, etapa 3.3; JP, 29/11/2026) ----
// Pelo painel da cozinha e pelo despacho: nota no card (o botão que só existia na base) e o item que faltou (ex.: o
// refrigerante). O item novo vai para a cozinha ou o bar e entra na venda: na mesa, como item enviado da conta; no
// iFood e no WhatsApp, na venda e no pedido (relatório e ranking contam). Tudo numa transação (R61).
A.addFaltou = d => {
  const c0 = S.cards.find(x => x.id === d.id); if (!c0) return; F.buscaFt = '';
  abrirModal({ foco: 'buscaFt',
    render: () => { const r = buscar(F.buscaFt);
      return `<div class="entre"><h2>${ic('playlist_add')} Acrescentar ao pedido · ${esc(c0.ref)}</h2><button class="bt-ic" data-a="fecharModal">${ic('close')}</button></div>
        <p class="sub">O item vai para a cozinha ou o bar e entra na venda (relatório e ranking).</p>
        <div class="busca">${ic('search')}<input id="buscaFt" data-f="buscaFt" placeholder="Código ou nome (ex.: coca)" autocomplete="off" value="${esc(F.buscaFt || '')}"></div>
        ${r.length ? `<div class="resultados">${r.map(p => `<div class="res" data-a="esc1" data-c="${p.cod}"><span class="cod">${p.cod}</span><span class="nm">${esc(p.nome)}</span></div>`).join('')}</div>` : ''}`; },
    campo() { pintarModal(); },
    esc1(dd) { const p = P[+dd.c]; const q = F.buscaFt; fecharModal(); const go = it => addAoPedido(c0, it); if (!precisaModal(p)) return go(montarItem(novoMI(p))); modalItem(p, go, { q, delivery: c0.origem === 'whatsapp' }); } });
};
async function addAoPedido(c0, it) {
  const t = agora(); const x = Object.assign(clone(it), { enviado: true, enviadoEm: t, sel: false, cards: [], acrescimo: true });
  const venda = { cod: x.cod, nome: x.nome, preco: precoItem(x), desc: descItem(x), pt: ptVenda(x) };
  const cardsDe = () => ['cozinha', 'bar'].filter(s => temSetor(x, s)).map(s => cardNovo(s, [x], { origem: c0.origem, marca: c0.marca, ref: c0.ref, refId: c0.refId, entrega: c0.entrega || null, codMoto: c0.codMoto || null, cliente: c0.cliente || null, previsao: c0.previsao || null, pedidoAs: c0.pedidoAs || null, status: c0.status === 'aguardando' ? 'aguardando' : 'fila', pgPendente: c0.pgPendente || null, acrescimo: true }));
  const cs = cardsDe(); // calculado fora da fn do mutate (não ler S lá dentro)
  if (c0.origem === 'salao') {
    const ids = [uid(), uid(), uid(), uid()]; let ok = false;
    await DB.mutate('mesas', c0.refId, (mm, ops) => { ok = false; if (!mm) return undefined;
      const xi = clone(x); mm.itens = (mm.itens || []).concat(xi); cardsDaMesa(mm, c0.refId, [xi], t, ids).forEach(([g, c]) => { c.acrescimo = true; ops.push({ op: 'set', c: 'cards', id: c.id, data: c }); xi.cards = xi.cards.concat(c.id); });
      mm.log = (mm.log || []).concat(logLinha('acrescentou ' + x.nome + ' pelo painel (item que faltou)')); ok = true; return mm; });
    toast(ok ? 'Acrescentado na mesa: ' + x.nome : 'A mesa já foi fechada: lance o item numa mesa aberta'); return;
  }
  const vid = (c0.origem === 'ifood' ? 'i' : 'w') + c0.refId;
  if (c0.origem === 'whatsapp') await DB.mutate('delivery', c0.refId, (p, ops) => { if (!p) return undefined; p.itens = (p.itens || []).concat(x); cs.forEach(c => ops.push({ op: 'set', c: 'cards', id: c.id, data: c })); return p; });
  else await Promise.all(cs.map(c => DB.mutate('cards', c.id, () => c)));
  // a venda (já gravada no iFood; no WhatsApp, depois do Despachar da base) ganha o item: relatório e ranking contam
  await DB.mutate('vendas', vid, v => { if (!v) return undefined; v.itens = (v.itens || []).concat(venda); v.subtotal = r2((v.subtotal || 0) + venda.preco); v.total = r2((v.total || 0) + venda.preco); if (v.pagamentos && v.pagamentos.length === 1) v.pagamentos = [Object.assign({}, v.pagamentos[0], { valor: r2((v.pagamentos[0].valor || 0) + venda.preco) })]; v.acrescimos = (v.acrescimos || []).concat({ nome: venda.nome, preco: venda.preco, t, por: quem() }); return v; }).catch(() => {});
  toast('Acrescentado: ' + x.nome);
}
A.pgCozinha = d => confirmarPagamento(d.id);
A.mover = async d => {
  const fila = filaDe('cozinha'); const i = fila.findIndex(c => c.id === d.id); const j = i + (+d.c);
  if (i < 0 || j < 0 || j >= fila.length) return;
  const a = fila[i], b = fila[j];
  await DB.batch([{ op: 'update', c: 'cards', id: a.id, data: { ordem: ordemDe(b), status: a.status === 'espera' ? 'fila' : a.status } }, { op: 'update', c: 'cards', id: b.id, data: { ordem: ordemDe(a), status: b.status === 'espera' ? 'fila' : b.status } }]);
};
let sortable = null;
function ligarArrastar() {
  const el = $('#fila'); if (!el || !window.Sortable) return;
  // A cada repintura a fila é nova: desliga a anterior (antes elas se acumulavam na memória da TV a noite toda)
  if (sortable) { try { sortable.destroy(); } catch (e) {} sortable = null; }
  sortable = Sortable.create(el, {
    animation: 150, handle: '.kh', delay: 120, delayOnTouchOnly: true,
    onStart: () => { S.arrastando = agora(); },
    onEnd: async ev => {
      S.arrastando = false;
      const fila = filaDe('cozinha'); const movido = fila[ev.oldIndex]; if (!movido || ev.oldIndex === ev.newIndex) { render(); return; }
      const resto = fila.filter(c => c.id !== movido.id);
      const ant = resto[ev.newIndex - 1], dep = resto[ev.newIndex];
      const nova = ant && dep ? (ordemDe(ant) + ordemDe(dep)) / 2 : ant ? ordemDe(ant) + 1 : ordemDe(dep) - 1;
      await DB.update('cards', movido.id, { ordem: nova });
      render();
    }
  });
}


// ================= estações: uma tela para cada tablet (v52, JP 14/12/2026) =================
// "Eu comprei os tablets: preciso das telas exclusivas para a fritadeira, despachar e bar. Quem está na chapa lidera a
// fritadeira e o despachar." Cada estação abre em ?v=cozinha&painel=frituras|despacho|bebidas e mostra só o trabalho dela,
// com o mesmo desenho: no alto, o que falta (números grandes, iguais juntos; o toque filtra); no meio, os pedidos na ordem
// de fazer; cada item se marca com um toque. O que uma estação marca aparece nas outras na hora (DB.mutate, R61):
//   fritadeira marca a peça (card.frit)  → a chapa vê ✓ na fritura e desconta da demanda; fritas e onions avulsas fecham a linha
//   chapa toca num pedido da faixa LIDERANÇA (card.chamaFrit / card.chamaDesp) → a estação apita e o pedido vai para a frente
//   bar marca o item (card.feitos) → o despacho vê se a bebida do pacote está pronta
const FRIT_COR = { isca: 'roxo', iscaP: 'roxo', bacon: 'verm', baconP: 'verm', P: 'amar', M: 'amar', G: 'amar', oniB: 'lara', oniP: 'lara' };
const CHAMA_VALE = 15 * 60000; // o chamado da chapa perde o destaque depois de 15 min
const chamado = t => !!(t && agora() - t < CHAMA_VALE);
// As linhas que são só fritura: quando a fritadeira marca, a linha do pedido fica pronta. Nas outras (FBC leva cheddar, FOC leva
// coguporó, burguer leva shitake) a fritadeira entrega a parte dela e quem está na chapa finaliza.
const SO_FRITURA = new Set([21, 25, 81, 82]);
const soFritura = l => l.cod ? SO_FRITURA.has(+l.cod) : (!l.chapa && /^FRI 100g$/i.test(l.ab || ''));
const fritOk = (c, bi, li, k) => !!(c.frit && c.frit[bi + '-' + li + '-' + k]);
// Todas as peças de fritura do pedido: { bi, li, k, n, l, ok }. A linha já marcada pela chapa sai da conta.
function pecasFrit(c) {
  const out = [];
  (c.blocos || []).forEach((b, bi) => (b.linhas || []).forEach((l, li) => {
    const x = prodLinha(l); const feita = linhaFeita(c, bi, li);
    FRIT.forEach(([k, i1, t1, tn]) => { if (!x[k]) return; const ok = fritOk(c, bi, li, k); if (feita && !ok) return; out.push({ bi, li, k, ic: i1, n: x[k], rot: x[k] === 1 ? t1 : tn, l, ok, meio: k === 'G' && x.meio }); });
  }));
  return out;
}
const fritPend = c => pecasFrit(c).filter(p => !p.ok);
// Quem é da vez na fritadeira: chamado pela chapa, depois o que a chapa já pôs na demanda, depois o que chegou
const ordFrit = (a, b) => (chamado(b.chamaFrit) - chamado(a.chamaFrit)) || (!!b.naLeva - !!a.naLeva) || (ordemDe(a) - ordemDe(b));
function filaFrit() { return filaDe('cozinha').filter(c => prodOk(c) && pecasFrit(c).length).sort(ordFrit); }

A.fritOk = async d => {
  const c = S.cards.find(x => x.id === d.id); if (!c || c.status === 'feito') return;
  const [bi, li] = d.k.split('-').map(Number); const l = ((c.blocos[bi] || {}).linhas || [])[li]; if (!l) return;
  const on = !fritOk(c, bi, li, d.c), t = agora(), lk = bi + '-' + li, so = soFritura(l);
  const ks = FRIT.map(f => f[0]).filter(k => prodLinha(l)[k]); const total = nLinhas(c);
  const linhaPronta = on && so && ks.every(k => k === d.c || fritOk(c, bi, li, k));
  const ultima = linhaPronta && Object.keys(Object.assign({}, c.feitos, { [lk]: 1 })).length >= total;
  await DB.mutate('cards', d.id, x => {
    if (!x || x.status === 'feito') return undefined;
    const f = Object.assign({}, x.frit || {}); if (on) f[lk + '-' + d.c] = t; else delete f[lk + '-' + d.c]; x.frit = f;
    if (so && !ultima) { const fe = Object.assign({}, x.feitos || {}); if (linhaPronta) fe[lk] = t; else if (!on) { delete fe[lk]; if (x.saidas) { x.saidas = Object.assign({}, x.saidas); delete x.saidas[lk]; } } x.feitos = fe; }
    return x;
  });
  if (ultima) return marcarFeito(d.id); // era a última coisa do pedido: vai direto para o despachar
};
// Tudo o que é fritura do pedido, de uma vez
A.fritTudo = async d => {
  const c = S.cards.find(x => x.id === d.id); if (!c || c.status === 'feito') return; const t = agora(); const ps = fritPend(c); if (!ps.length) return;
  const antesF = Object.assign({}, c.frit || {}), antesL = Object.assign({}, c.feitos || {});
  const soLinhas = [...new Set(ps.filter(p => soFritura(p.l)).map(p => p.bi + '-' + p.li))];
  const fe = Object.assign({}, antesL); soLinhas.forEach(k => { fe[k] = t; }); const ultima = Object.keys(fe).length >= nLinhas(c);
  await DB.mutate('cards', d.id, x => { if (!x || x.status === 'feito') return undefined; const f = Object.assign({}, x.frit || {}); ps.forEach(p => { f[p.bi + '-' + p.li + '-' + p.k] = t; }); x.frit = f;
    if (!ultima) { const y = Object.assign({}, x.feitos || {}); soLinhas.forEach(k => { y[k] = t; }); x.feitos = y; } return x; });
  if (ultima) return marcarFeito(d.id);
  toast('Frituras prontas: ' + refCurta(c), () => mudaDoc('cards', d.id, { frit: antesF, feitos: antesL }));
};
const refCurta = c => String(c.ref || '').split(' · ')[0];
// A chapa lidera: um toque chama (a estação apita e põe na frente); outro toque desfaz
A.chamaFrit = d => { const c = S.cards.find(x => x.id === d.id); if (!c) return; const on = !chamado(c.chamaFrit); toast(on ? 'Fritadeira avisada: ' + refCurta(c) + ' primeiro' : 'Aviso desfeito'); return mudaDoc('cards', c.id, { chamaFrit: on ? agora() : null }); };
A.chamaDesp = d => { const x = despachoLista().find(y => y.id === d.id); if (!x) return; const on = !x.cards.some(c => chamado(c.chamaDesp)); toast(on ? 'Despachar avisado: ' + String(x.ref).split(' · ')[0] + ' primeiro' : 'Aviso desfeito'); return Promise.all(x.cards.map(c => mudaDoc('cards', c.id, { chamaDesp: on ? agora() : null }))); };

// ---- cabeçalho comum ----
const EST = {
  frituras: { nome: 'Fritadeira', ic: 'local_fire_department', cls: 'frit', sub: () => { const n = filaFrit().filter(c => fritPend(c).length).length; return n ? nPed(n) + ' para fritar' : 'em dia'; } },
  despacho: { nome: 'Despachar', ic: 'package_2', cls: 'desp', sub: () => { const n = despachoLista().length; return n ? n + ' para sair' : 'em dia'; } },
  bebidas: { nome: 'Bar', ic: 'local_bar', cls: 'bar', sub: () => { const n = filaDe('bar').length; return n ? nPed(n) + ' para preparar' : 'em dia'; } }
};
function telaEstacao(k) {
  const e = EST[k];
  return `<div class="tv et et-${e.cls}"><div class="tv-topo et-topo"><span class="et-ic">${ic(e.ic)}</span><span class="et-nome"><b>${e.nome}</b><small>${e.sub()}</small></span><span class="esp" style="flex:1"></span>
    ${k === 'bebidas' ? chipProducao('bar', 'feitos') : ''}${k === 'despacho' ? botaoHistDesp('Já saíram') : ''}${botaoFalta()}${botaoSom()}<button class="bt-tv et-so" data-a="comoUsar" data-c="${k}" title="Como usar esta tela">${ic('help')} Como usar</button>
    ${document.fullscreenEnabled ? `<button class="bt-tv et-so" data-a="telaCheia" title="Usar a tela inteira do tablet">${ic('fullscreen')} Tela cheia</button>` : ''}${pilulaRede()}${relogioTV()}<button class="bt-ic" data-a="sair" title="Sair">${ic('logout')}</button></div>
    ${painelArea(k)}</div>`;
}
A.telaCheia = () => { const d = document; if (d.fullscreenElement) return d.exitFullscreen().catch(() => {}); return d.documentElement.requestFullscreen().catch(() => toast('Este navegador não abre em tela cheia')); };
// Como usar: três passos por estação. Aparecem também quando a fila está vazia, que é quando dá tempo de ler.
const COMO = {
  frituras: [['looks_one', 'Olhe os números do alto', 'São todas as frituras que faltam, somadas. Toque num número para ver só os pedidos que levam aquilo e fritar junto.'],
    ['looks_two', 'Siga a ordem dos cards', 'O 1 é o primeiro. Faixa azul A CHAPA PEDIU passa na frente de todos.'],
    ['looks_3', 'Toque no que ficou pronto', 'A chapa vê o ✓ na hora. Fritas e onions avulsas já ficam prontas para sair; shitake e iscas vão para quem monta na chapa.']],
  despacho: [['looks_one', 'Azul é mesa, verde é pacote', 'O card mais antigo vem primeiro. A cor do tempo avisa: passou de 4 min amarela, passou de 8 vermelha.'],
    ['looks_two', 'Confira item por item', 'No pacote, toque em cada item ao pôr no saco. Amarelo em "bar" quer dizer que a bebida ainda não ficou pronta.'],
    ['looks_3', 'Toque no botão grande', 'ENTREGUE NA MESA ou PACOTE PRONTO tira da tela. Errou? Já saíram, no alto, traz de volta.']],
  bebidas: [['looks_one', 'Faça os iguais juntos', 'No alto, as bebidas e doces que faltam, somados. Toque num deles para ver de quem são.'],
    ['looks_two', 'Bebida agora, doce depois', 'No card, as bebidas vêm em cima. Embaixo, o doce, com o andamento do prato na cozinha para você saber a hora.'],
    ['looks_3', 'Toque no que ficou pronto', 'O item fica riscado; com o último, o pedido sai da fila. Vermelho: o pacote já está pronto e só espera você.']]
};
const htmlComo = k => `<div class="et-como">${COMO[k].map(([i, t, x]) => `<div class="et-passo">${ic(i)}<div><b>${t}</b><span>${x}</span></div></div>`).join('')}</div>`;
A.comoUsar = d => abrirModal({ largo: true, render: () => `<div class="entre"><h2>${ic('help')} Como usar · ${EST[d.c].nome}</h2><button class="bt-ic" data-a="fecharModal">${ic('close')}</button></div>${htmlComo(d.c)}<button class="bt pri grande bloco" data-a="fecharModal">Entendi</button>` });
const vazioEst = (k, t) => `<div class="et-vazio">${ic('task_alt')}<b>${t}</b></div>${htmlComo(k)}`;
// Filtro por toque no número do alto (cada aparelho tem o seu); o mesmo toque, ou Ver tudo, volta
A.etFiltro = d => { const k = 'flt_' + d.c; S.ui[k] = S.ui[k] === d.k ? null : d.k; window.scrollTo(0, 0); render(); };
const barraFiltro = (a, rot) => `<button class="et-filtro" data-a="etFiltro" data-c="${a}" data-k="">${ic('filter_alt')} Mostrando só: <b>${esc(rot)}</b><span>Ver tudo</span></button>`;

// ---- fritadeira ----
function telaFritadeira() {
  const fila = filaFrit(); const pend = fila.filter(c => fritPend(c).length), prontos = fila.filter(c => !fritPend(c).length);
  if (!fila.length) return `<div class="et-corpo">${vazioEst('frituras', 'Nada para fritar agora')}</div>`;
  const tot = {}, novo = {}; let meio = 0;
  pend.forEach(c => fritPend(c).forEach(p => { tot[p.k] = (tot[p.k] || 0) + p.n; if (!c.naLeva) novo[p.k] = (novo[p.k] || 0) + p.n; if (p.meio) meio += 1; }));
  let f = S.ui.flt_frituras || null; if (f && !tot[f]) f = S.ui.flt_frituras = null;
  const dem = FRIT.filter(([k]) => tot[k]).map(([k, i1, t1, tn]) => `<button class="et-t et-c-${FRIT_COR[k]} ${f === k ? 'on' : ''}" data-a="etFiltro" data-c="frituras" data-k="${k}">${ic(i1)}<b>${tot[k]}</b><span>${tot[k] === 1 ? t1 : tn}${k === 'G' && meio ? `<small>${meio} meio a meio</small>` : ''}</span>${novo[k] ? `<i class="et-novo">+${novo[k]}</i>` : ''}</button>`).join('');
  const lista = f ? pend.filter(c => fritPend(c).some(p => p.k === f)) : pend;
  const rotF = f ? (FRIT.find(x => x[0] === f) || [])[3] : '';
  return `<div class="et-corpo">${dem ? `<div class="et-dem">${dem}</div>` : ''}${f ? barraFiltro('frituras', rotF) : ''}
    ${lista.length ? `<div class="et-grade">${lista.map(c => cardFrit(c, pend.indexOf(c) + 1, f)).join('')}</div>` : `<div class="et-vazio peq">${ic('task_alt')}<b>Tudo frito</b></div>`}
    ${prontos.length ? `<div class="et-sec">${ic('done_all')} Fritura pronta · a chapa está montando</div><div class="et-prontos">${prontos.map(c => `<div class="et-pr"><b>${esc(refCurta(c))}</b>${pecasFrit(c).map(p => `<button data-a="fritOk" data-id="${c.id}" data-k="${p.bi}-${p.li}" data-c="${p.k}" title="Tocar volta para a fila">${ic('check_circle')} ${p.n} ${esc(p.rot)}</button>`).join('')}</div>`).join('')}</div>` : ''}</div>`;
}
function cardFrit(c, n, f) {
  const t0 = cardInicio(c), m = minDesde(t0), ps = pecasFrit(c), falta = ps.filter(p => !p.ok).length; const ch = chamado(c.chamaFrit);
  const porQue = l => l.chapa === 'burguer' || (l.cod && !SO_FRITURA.has(+l.cod)) ? `para ${esc(l.ab || l.nome)}` : '';
  // detalhe que interessa a quem frita: alergia sempre; a observação só quando a linha é de fritura (o burguer é da chapa)
  const det = p => { const tr = p.l.chapa === 'burguer' ? [] : (p.l.trocas || []).filter(t => !/^(Fritas|Onions|Onion rings)$/i.test(t) && !(p.meio && /meio|mix/i.test(t))); const nt = notasLinha(c, p.bi, p.li).map(x => x.txt); return `${p.l.alergia && ['isca', 'iscaP', 'oniB', 'oniP'].includes(p.k) ? `<em class="al">${ic('warning')} ${esc(p.l.alergia)}</em>` : ''}${p.l.viagem ? `<em class="vi">${ic('takeout_dining')} para viagem</em>` : ''}${tr.concat(nt).map(t => `<em>${esc(t)}</em>`).join('')}`; };
  return `<div class="et-card ${corCoz(m)} ${ch ? 'chamado' : ''}" data-cor="${t0}">${ch ? `<div class="et-chama">${ic('campaign')} A CHAPA PEDIU: PRIMEIRO</div>` : ''}
    <div class="et-ch"><span class="et-num">${n}</span><b>${esc(c.ref)}</b>${c.origem !== 'salao' ? `<span class="tag ${c.origem}">${c.origem === 'ifood' ? 'iFood' : 'WhatsApp'}</span>` : ''}${c.naLeva ? '' : '<span class="tag novo-tag">CHEGOU</span>'}<span class="et-min" data-min="${t0}">${m} min</span></div>
    ${c.blocos.some(b => b.linhas.some(l => l.alergia)) ? `<div class="kalerta">${ic('warning')} ALERGIA A GLÚTEN</div>` : ''}
    ${(c.notas || []).filter(x => !x.u).map(x => `<div class="et-nota">${ic('campaign')} ${esc(x.txt)}</div>`).join('')}
    ${ps.map(p => `<button class="et-it et-c-${FRIT_COR[p.k]} ${p.ok ? 'ok' : ''} ${f && p.k !== f ? 'fraco' : ''}" data-a="fritOk" data-id="${c.id}" data-k="${p.bi}-${p.li}" data-c="${p.k}"><span class="ms et-ck">${p.ok ? 'check_circle' : 'radio_button_unchecked'}</span><b class="et-q">${p.n}</b><span class="et-tx">${esc(p.rot)}${p.meio ? ' · meio a meio' : ''}${porQue(p.l) ? `<small>${porQue(p.l)}</small>` : ''}${det(p)}</span></button>`).join('')}
    ${falta > 1 ? `<button class="et-tudo" data-a="fritTudo" data-id="${c.id}">${ic('done_all')} TUDO PRONTO</button>` : ''}</div>`;
}

// ---- despachar ----
const corDesp = m => m < 4 ? 'verde' : m < 8 ? 'amarelo' : 'vermelho';
// O que já entrou no saco: fica neste tablet (é a conferência de quem monta), limpo sozinho no dia seguinte
let PAC = LS.get('st-pac', {});
const pacDoDia = () => { const dia = diaComercial(agora()); if (PAC.dia !== dia) PAC = { dia }; return PAC; };
A.pacItem = d => { pacDoDia(); if (PAC[d.k]) delete PAC[d.k]; else PAC[d.k] = 1; LS.set('st-pac', PAC); render(); };
const chamadoDesp = x => x.cards.some(c => chamado(c.chamaDesp));
function telaDespachar() {
  pacDoDia();
  const l = despachoLista().map(x => Object.assign(x, { ch: chamadoDesp(x) })).sort((a, b) => (b.ch - a.ch) || (a.t - b.t));
  const vem = vemAi(); const mesas = l.filter(x => x.tipo === 'mesa'), pacs = l.filter(x => x.tipo !== 'mesa');
  const col = (t, i, cls, xs) => xs.length ? `<section class="et-col ${cls}"><div class="et-col-t">${ic(i)} ${t} <span class="badge">${xs.length}</span></div><div class="et-grade">${xs.map(x => cardDesp(x, true)).join('')}</div></section>` : '';
  return `<div class="et-corpo desp solo">${l.length ? `<div class="et-cols${mesas.length && pacs.length ? ' duas' : ''}">${col('Levar à mesa', 'table_restaurant', 'm', mesas)}${col('Montar o pacote', 'shopping_bag', 'p', pacs)}</div>` : vem.length ? `<div class="et-vazio peq">${ic('task_alt')}<b>Nada pronto agora</b><span>Veja o que vem aí e adiante os sacos</span></div>` : vazioEst('despacho', 'Nada para sair agora')}
    ${vem.length ? `<div class="et-sec">${ic('hourglass_top')} Vem aí · o que a cozinha está terminando</div><div class="et-vem">${vem.map(v => `<div class="et-v ${v.tipo === 'salao' ? 'm' : 'p'}"><div class="et-v-t"><b>${esc(v.ref)}</b><span data-min="${v.t0}">${minDesde(v.t0)} min</span></div><div class="et-v-b"><i style="width:${Math.round(v.ok / v.n * 100)}%"></i></div><small>${v.ok} de ${v.n} prontos${v.prev ? ` · entrega até ${esc(v.prev)}` : ''}</small><span class="et-v-i">${esc(v.falta)}</span></div>`).join('')}</div>` : ''}${htmlSaidos()}</div>`;
}
// Os pedidos que a cozinha ainda está fazendo, do mais adiantado para o menos (o pacote do delivery soma todos os cards dele)
function vemAi() {
  const g = new Map(); filaDe('cozinha').filter(prodOk).forEach(c => { const k = c.origem === 'salao' ? c.id : c.refId; if (!g.has(k)) g.set(k, { tipo: c.origem, ref: c.ref, t0: cardInicio(c), n: 0, ok: 0, prev: c.origem === 'ifood' ? c.previsao || '' : '', f: [] }); const x = g.get(k); x.t0 = Math.min(x.t0, cardInicio(c));
    c.blocos.forEach((b, bi) => b.linhas.forEach((l, li) => { x.n += 1; if (linhaFeita(c, bi, li)) x.ok += 1; else x.f.push(l.ab || l.nome); })); });
  return [...g.values()].map(x => Object.assign(x, { falta: 'falta ' + x.f.slice(0, 4).join(', ') + (x.f.length > 4 ? '…' : '') })).sort((a, b) => (b.ok / b.n - a.ok / a.n) || (a.t0 - b.t0)).slice(0, 8);
}

// ---- bar ----
const ehDoce = l => tipoBar(l) === 'sobremesas';
const BAR_IC = { cervejas: 'sports_bar', drinks: 'local_bar', doses: 'liquor', sucos: 'local_drink', sodas: 'glass_cup', refrigerantes: 'water_full', 'águas': 'water_drop', sobremesas: 'cake', outros: 'local_bar' };
const pendBar = c => (c.blocos || []).flatMap((b, bi) => (b.linhas || []).map((l, li) => ({ l, k: bi + '-' + li }))).filter(x => !(c.feitos || {})[x.k]);
const chaveBar = l => norm(String(l.ab || l.nome).replace(/^\d+\s*x\s*/i, '') + ' ' + ((l.trocas || [])[0] && l.esc ? l.esc : ''));
function somaBar(fila) {
  const g = new Map(); fila.forEach(c => pendBar(c).forEach(({ l }) => { const k = chaveBar(l); if (!g.has(k)) g.set(k, { k, nome: String(l.ab || l.nome).replace(/^\d+\s*x\s*/i, ''), esc: l.esc && !norm(l.ab || l.nome).includes(norm(l.esc)) ? l.esc : '', tipo: tipoBar(l), n: 0 }); g.get(k).n += qtdLinhaBar(l); }));
  return [...g.values()].sort((a, b) => ((a.tipo === 'sobremesas') - (b.tipo === 'sobremesas')) || (b.n - a.n));
}
function demandaBar(fila) {
  const s = somaBar(fila); if (!s.length) return ''; const f = S.ui.flt_bebidas;
  return `<div class="et-dem et-dem-bar">${s.map(x => `<button class="et-t et-c-${x.tipo === 'sobremesas' ? 'rosa' : 'bar'} ${f === x.k ? 'on' : ''}" data-a="etFiltro" data-c="bebidas" data-k="${esc(x.k)}">${ic(BAR_IC[x.tipo])}<b>${x.n}</b><span>${esc(x.nome)}${x.esc ? `<small>${esc(x.esc)}</small>` : ''}</span></button>`).join('')}</div>${f && s.some(x => x.k === f) ? barraFiltro('bebidas', (s.find(x => x.k === f) || {}).nome) : ''}`;
}
function filtraBar(fila) { const f = S.ui.flt_bebidas; if (!f) return fila; const l = fila.filter(c => pendBar(c).some(x => chaveBar(x.l) === f)); if (!l.length) S.ui.flt_bebidas = null; return l.length ? l : fila; }
// O andamento do prato do mesmo pedido: diz a hora do doce e se o pacote só espera o bar
function pratoDoPedido(c) {
  if (!c.refId) return null; const perto = x => c.origem !== 'salao' || Math.abs((x.criadoEm || 0) - (c.criadoEm || 0)) < 15000;
  const cs = S.cards.filter(x => x.setor === 'cozinha' && x.refId === c.refId && noiteDoCard(x) && x.status !== 'pausado' && !x.cancelado && perto(x)); if (!cs.length) return null;
  const n = cs.reduce((s, x) => s + nLinhas(x), 0), ok = cs.reduce((s, x) => s + (x.status === 'feito' ? nLinhas(x) : Object.keys(x.feitos || {}).length), 0);
  return { n, ok, pronto: ok >= n, saiu: cs.every(x => x.despachadoEm) };
}
function faixaPrato(c) {
  const p = pratoDoPedido(c); if (!p) return c.origem === 'salao' ? '' : `<div class="bc-prato">${ic('shopping_bag')} Vai no pacote</div>`;
  if (c.origem !== 'salao') return p.pronto ? `<div class="bc-prato urg">${ic('priority_high')} Pacote pronto: só falta o bar</div>` : `<div class="bc-prato">${ic('shopping_bag')} Vai no pacote · prato ${p.ok} de ${p.n}</div>`;
  const doce = pendBar(c).some(x => ehDoce(x.l));
  return `<div class="bc-prato ${p.pronto && doce ? 'ok' : ''}">${ic('skillet')} ${p.saiu ? 'Prato já está na mesa' : p.pronto ? 'Prato pronto' : `Prato ${p.ok} de ${p.n}`}${p.pronto && doce ? ' · hora do doce' : ''}</div>`;
}

// ---- a chapa lidera: faixa no rodapé da TV (no lugar da fila das frituras) ----
// Os totais da fritadeira já estão no painel do alto; aqui ficam os pedidos: o que está fritando, o que já fritou e o que está
// pronto esperando sair. O toque num pedido chama a estação.
function telaLidera(fila, compacta) {
  const fs = fila.filter(c => prodOk(c) && pecasFrit(c).length).sort((a, b) => (!fritPend(a).length - !fritPend(b).length) || ordFrit(a, b)); const nf = fs.filter(c => fritPend(c).length).length;
  const ds = DESPACHO ? [] : despachoLista(); const bar = filaDe('bar'); const barT = bar.length ? Math.min(...bar.map(cardInicio)) : 0;
  const pf = c => { const ps = pecasFrit(c), falta = ps.filter(p => !p.ok).length, t0 = cardInicio(c), m = minDesde(t0), ch = chamado(c.chamaFrit);
    return `<button class="ld-p ${falta ? 'c-borda-' + corCoz(m) : 'pronto'} ${ch && falta ? 'chamado' : ''}" ${falta ? `data-cor="${t0}" data-pref="c-borda-" data-a="chamaFrit" data-id="${c.id}" title="Tocar pede à fritadeira para fazer este primeiro"` : 'disabled'}><span class="ld-r">${ch && falta ? ic('campaign') : falta ? '' : ic('check_circle')}<b>${esc(refCurta(c))}</b>${falta ? `<i data-min="${t0}">${m} min</i>` : '<i>frito</i>'}</span>
      <span class="ld-i">${ps.map(p => `<span class="${p.ok ? 'ok' : ''}">${p.ok ? '✓ ' : ''}<b>${p.n}</b> ${esc(p.rot)}${['isca', 'bacon', 'baconP', 'oniB'].includes(p.k) ? ` <small>${esc(p.l.ab || p.l.nome)}</small>` : ''}</span>`).join('')}</span></button>`; };
  const pd = x => { const m = minDesde(x.t), ch = chamadoDesp(x); return `<button class="ld-p c-borda-${corDesp(m)} ${ch ? 'chamado' : ''}" data-cor="${x.t}" data-esc="desp" data-pref="c-borda-" data-a="chamaDesp" data-id="${esc(x.id)}" title="Tocar pede ao despachar para levar este primeiro"><span class="ld-r">${ch ? ic('campaign') : ''}<b>${esc(String(x.ref).split(' · ')[0])}</b><i data-min="${x.t}">${m} min</i></span><span class="ld-i"><span>${x.tipo === 'mesa' ? (x.parcial ? 'parte do pedido' : 'levar à mesa') : 'pacote'}</span></span></button>`; };
  return `<div class="frituras lidera${compacta ? ' compacta' : ''}"><div class="ld-col f"><div class="ld-t">${ic('local_fire_department')} Fritadeira <span>${fs.length ? (nf ? nPed(nf) + ' fritando' : 'tudo frito') : 'nada para fritar'}</span>${fs.length ? '<em>toque para pedir primeiro</em>' : ''}</div>${fs.length ? `<div class="fr-fila ld-fila" data-rola="frituras">${fs.map(pf).join('')}</div>` : ''}</div>
    <div class="ld-col d"><div class="ld-t">${ic('package_2')} Despachar <span>${DESPACHO ? 'aberto ao lado' : ds.length ? ds.length + ' para sair' : 'nada parado'}</span><span class="ld-bar">${ic('local_bar')} Bar ${bar.length ? `${bar.length} na fila · <i data-min="${barT}">${minDesde(barT)} min</i>` : 'em dia'}</span></div>${ds.length ? `<div class="ld-fila">${ds.map(pd).join('')}</div>` : ''}</div></div>`;
}

// ---- som: cada estação apita só pelo que é dela; o chamado da chapa apita três vezes ----
function novidadesEstacao(k) {
  if (k === 'frituras') return { ids: filaFrit().filter(c => fritPend(c).length).map(c => c.id), ch: filaDe('cozinha').filter(c => chamado(c.chamaFrit)).map(c => c.id + c.chamaFrit) };
  const l = despachoLista(); return { ids: l.map(x => x.id + (x.parcial ? ':' + linhasDesp(x).length : '')), ch: l.filter(chamadoDesp).map(x => x.id) };
}
let VISTO_EST = null;
function somEstacao(k) {
  if (!S.cfg) return; // sem a noite carregada, tudo pareceria novo
  const at = novidadesEstacao(k); const a = VISTO_EST; VISTO_EST = { ids: new Set(at.ids), ch: new Set(at.ch) }; if (!a || !SOM_LIGADO) return;
  if (at.ch.some(x => !a.ch.has(x))) { bip(3); try { navigator.vibrate && navigator.vibrate([200, 80, 200, 80, 200]); } catch (e) {} } else if (at.ids.some(x => !a.ids.has(x))) bip(2);
}

// ================= tablets de 10,1 polegadas (v54, JP 16/12/2026) =================
// "Os tablets têm 10,1 polegadas, todos iguais: todas as telas da operação precisam ficar bem visíveis e encaixadas."
// Cada marca declara uma largura diferente para o mesmo tamanho de tela (962, 1280…). Por isso a tela é desenhada sempre como se
// tivesse 1040 de largura deitada (640 em pé) e cresce ou encolhe inteira até preencher o tablet: o tamanho no olho é o mesmo.
const TAB_MED = () => { const w = innerWidth, h = innerHeight; return w > h ? (w >= 880 && w <= 1400 && h <= 940 ? w / 1040 : 0) : (w >= 580 && w <= 940 ? w / 640 : 0); };
const TAB_TOQUE = (() => { try { return PARAMS.get('tablet') === '1' || matchMedia('(pointer: coarse)').matches; } catch (e) { return false; } })();
function ajustarTablet() {
  const z = TAB_MED(); const et = document.querySelector('#app .tv.et');
  document.body.classList.toggle('tablet', !!(z && TAB_TOQUE && !CELULAR && !et && ['base', 'garcom', 'inicio'].includes(VIEW)));
  if (!et) return;
  et.classList.toggle('tab', !!z); et.style.zoom = z ? z.toFixed(3) : ''; et.style.minHeight = z ? (innerHeight - et.getBoundingClientRect().top - scrollY) / z + 'px' : '';
  const t = et.querySelector('.et-topo'); if (t) et.style.setProperty('--ett', t.offsetHeight + (document.body.classList.contains('teste') ? 36 / (z || 1) : 0) + 'px');
  et.querySelectorAll('.et-grade, .grade').forEach(g => encaixarGrade(g));
}
// Cada pedido vai para a coluna mais livre: não sobra buraco embaixo do card curto, e a ordem segue da esquerda para a direita
function encaixarGrade(g) {
  const cs = [...g.children]; g.classList.remove('enc'); cs.forEach(c => { c.style.gridColumn = ''; c.style.gridRow = ''; });
  const n = getComputedStyle(g).gridTemplateColumns.split(' ').length; if (n < 2 || cs.length <= n) return;
  const hs = cs.map(c => Math.ceil(c.offsetHeight) + 10); const col = Array(n).fill(0); g.classList.add('enc');
  cs.forEach((c, i) => { const k = col.indexOf(Math.min(...col)); c.style.gridColumn = k + 1; c.style.gridRow = `${col[k] + 1} / span ${hs[i]}`; col[k] += hs[i]; });
}
window.addEventListener('resize', () => { clearTimeout(ajustarTablet.t); ajustarTablet.t = setTimeout(ajustarTablet, 120); });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ajustarTablet()).catch(() => {});
// ================= WhatsApp do dia (base) =================
function colunaPedido(d) {
  if (d.status === 'cancelado' || d.status === 'mesa') return null; // v26: 'mesa' = foi para uma mesa (consumir no local)
  if (d.status === 'frete') return 'frete';
  if (d.status === 'fim') return 'posvenda';
  if (d.status === 'despachado') return 'despachado';
  if (d.status === 'pronto') return 'pronto';
  // v22 (JP, 27/11/2026): todo pedido do link espera o pagamento; a base confirma e só então a cozinha conta o tempo
  if (!(d.pg && d.pg.confirmado)) return 'pagamento';
  return 'preparo';
}
// Entrega do delivery (v22): Uber Flash (o cliente chama a moto) ou moto do iFood (a casa chama). Combinada no WhatsApp
// e marcada na base; vai para a TV, para o painel do despacho e para a mensagem de pronto. 'retirada' (antigo) = Uber Flash.
// v26 (JP, 28/11/2026): mais duas: o cliente retira na loja, ou vem consumir no local (o pedido vai para uma mesa)
const ENTREGAS = [['uber', 'Uber Flash', 'hail'], ['moto', 'Moto iFood', 'two_wheeler'], ['retira', 'Retira', 'storefront'], ['local', 'Consumir no local', 'table_restaurant']];
// v24 (JP, 27/11/2026): no pedido do iFood, o que a casa precisa saber da entrega: pedir a moto, o iFood já busca a
// moto sozinho, ou o cliente retira. ('retirada' sem prefixo é o nome antigo do Uber Flash no WhatsApp.)
const ENTREGAS_IF = [['ifPedir', 'Pedir moto', 'two_wheeler'], ['ifAuto', 'Moto automática iFood', 'autorenew'], ['ifRetira', 'Retirada pelo cliente', 'storefront']];
const tipoEntrega = t => t === 'retirada' ? 'uber' : (t || '');
const rotEntrega = t => ({ uber: 'Uber Flash', moto: 'Moto iFood', retira: 'Retira na loja', local: 'Consumir no local', ifPedir: 'Pedir moto', ifAuto: 'Moto automática iFood', ifRetira: 'Retirada pelo cliente' })[tipoEntrega(t)] || 'entrega a definir';
const icEntrega = t => ({ uber: 'hail', moto: 'two_wheeler', retira: 'storefront', local: 'table_restaurant', ifPedir: 'two_wheeler', ifAuto: 'autorenew', ifRetira: 'storefront' })[tipoEntrega(t)] || 'help';
// Mensagens do WhatsApp (JP, 26 e 27/11/2026)
const MSG_FIM_PEDIDO = 'Eii trem, já finalizei meu pedido 😌\n\nQuais são as formas de pagamento e de frete por favor 🙋';
const MSG_UBER_PRONTO = 'Seu pedido está pronto. Sua entrega é através do *Uber flash* pode enviar a moto 😊 _por favor me informe o nome do motoboy, a placa e tempo._ ✔️\n\nAo solicitar o Uber se lembre de ativar a opção de código ✅ Assim você aumenta a segurança do frete ⚠️';
const MSG_POS_VENDA = 'Se importa de avaliar o Seu Trem no Google? É muito importante pra gente poder crescer!! ♥️ https://g.page/r/CdNsgbKQkix9EB0/review';
function totalPedido(d) { return r2(subtotal(d.itens) + (d.frete || 0)); }
function sugestaoFrete(bairro) {
  const b = norm(bairro); if (!b) return null;
  const vs = S.fretes.filter(f => f.bairro === b).map(f => f.valor).sort((x, y) => x - y);
  if (vs.length < 2) return null;
  return { valor: vs[Math.floor(vs.length / 2)], n: vs.length };
}
function msgCobranca(d) {
  const tot = totalPedido(d);
  let s = `*${NOME_CURTO}* · Pedido ${d.num}\n`;
  if (d.frete) s += `Itens: ${R(subtotal(d.itens))}\nFrete: ${R(d.frete)}\n`;
  s += `*Total: ${R(tot)}*\n\n`;
  if (d.pagamento === 'cartao') s += d.pg && d.pg.link ? `Pague com cartão de crédito ou débito por este link:\n${d.pg.link}\n\nDepois, mande aqui o comprovante.` : 'O link do cartão vem em instantes.';
  else { const pix = pixCopiaCola(tot, 'P' + d.num); s += `PIX (chave): ${(cfg().pix || {}).chave || ''}\n` + (pix ? `\nPIX copia e cola:\n${pix}\n` : '') + `\nDepois, mande aqui o comprovante.`; }
  s += d.nPedido > 1 ? '\nSeu pedido já está indo para a produção.' : '\nAssim que o pagamento for confirmado, começamos o seu pedido.';
  return s + `\n\n${FRASE}`;
}
// Prompt 3A (JP, 02/12/2026: "virei a noite porém a trilha do WhatsApp não zerou"): a trilha mostra só os pedidos da
// noite aberta. Sem noite aberta, mostra os que seguem abertos. Pedido de outra noite que ficou aberto aparece numa faixa
// com Resolver (fica na noite de hoje ou vai para o histórico da noite dele).
function pedidosDaTrilha() { return S.delivery.filter(d => noiteAberta() ? d.noiteId === noiteId() : !['fim', 'cancelado', 'mesa'].includes(d.status)); }
function telaWhatsApp() {
  const ped = pedidosDaTrilha().sort((a, b) => a.ts - b.ts);
  const outras = noiteAberta() ? S.delivery.filter(d => d.noiteId !== noiteId() && !['fim', 'cancelado', 'mesa', 'despachado'].includes(d.status)) : [];
  const cols = [['frete', 'Aguardando frete'], ['pagamento', 'Aguardando pagamento'], ['preparo', 'Em preparo'], ['pronto', 'Pronto'], ['despachado', 'Despachado'], ['posvenda', 'Pós-venda']].filter(([k]) => k !== 'frete' || ped.some(d => colunaPedido(d) === 'frete'));
  const linkPedido = BQ + 'v=pedido';
  let h = `<div class="entre" style="margin-bottom:12px"><div><h2 style="margin:0">WhatsApp do dia</h2><div class="sub">Link para a saudação do WhatsApp: ${esc(linkPedido)}</div></div>
    <div class="linha"><button class="bt" data-a="histDesp" title="Pedidos que já saíram nesta noite (Prompt 3B, item 4.1)">${ic('history')} Histórico de despachados</button><button class="bt" data-a="copiar" data-c="${esc(linkPedido)}">${ic('content_copy')} Copiar link</button><button class="bt ton" data-a="lancarPedidoWa">${ic('add')} Lançar pedido</button></div></div>${outras.length ? `<div class="faixa-noite velha">${ic('history')}<span><b>${outras.length} pedido${outras.length > 1 ? 's' : ''} de outra noite ${outras.length > 1 ? 'ficaram abertos' : 'ficou aberto'}</b> (${outras.map(d => '#' + esc(String(d.num))).join(', ')}) e não ${outras.length > 1 ? 'aparecem' : 'aparece'} na trilha de hoje.</span><button class="bt pri" data-a="resolverPedidos">${ic('rule')} Resolver</button></div>` : ''}<div class="kanban" data-rola="kanban">`;
  // v30 (etapa 3.4, JP 29/11/2026): cada coluna abre e fecha no título, para não empilhar; o Pós-venda começa fechado e
  // o aparelho lembra o que ficou aberto ou fechado
  const fech = colsFechadas();
  cols.forEach(([k, nome]) => {
    const ps = ped.filter(d => colunaPedido(d) === k); const f = fech.includes(k);
    h += `<div class="kcol${f ? ' fechada' : ''}"><h3 class="kcol-t" data-a="waCol" data-c="${k}" title="${f ? 'Abrir' : 'Fechar'} a coluna"><span>${ic(f ? 'chevron_right' : 'expand_more')} ${nome}</span><span>${ps.length}</span></h3>${f ? '' : ps.map(d => cardPedido(d, k)).join('')}</div>`;
  });
  return h + '</div>';
}
const colsFechadas = () => { const v = LS.get('st-wa-fechadas', null); return Array.isArray(v) ? v : ['posvenda']; };
A.waCol = d => { const f = colsFechadas(); LS.set('st-wa-fechadas', f.includes(d.c) ? f.filter(k => k !== d.c) : f.concat(d.c)); render(); };
// Prompt 3B, item 4.2 (JP, 02/12/2026): "além de fechar a coluna pelo título, abrir ou fechar cada pedido, para a tela
// não ficar tão longa". Fechado, o card mostra só o número, o nome, o total e a situação; o aparelho lembra.
const cardsFechados = () => { const v = LS.get('st-wa-cards', null); return Array.isArray(v) ? v : []; };
A.waCard = d => { const f = cardsFechados(); LS.set('st-wa-cards', (f.includes(d.id) ? f.filter(k => k !== d.id) : f.concat(d.id)).slice(-300)); render(); };
function cardPedido(d, col) {
  const tot = totalPedido(d); const pg = d.pg || {}; const fechado = cardsFechados().includes(d.id);
  const tg = `<button class="bt-ic pd-tg" data-a="waCard" data-id="${d.id}" title="${fechado ? 'Abrir' : 'Fechar'} este pedido">${ic(fechado ? 'expand_more' : 'expand_less')}</button>`;
  if (fechado) return `<div class="pd fechado"><div class="entre"><span class="pt">#${d.num} · ${esc(d.cliente.nome)}</span><span class="pd-cab-d"><span class="sub">${hora(d.ts)}</span>${tg}</span></div>
    <div class="linha"><b>${R(tot)}</b><span class="tag cinza">${ic(icEntrega(d.entrega.tipo))} ${rotEntrega(d.entrega.tipo)}</span>${pg.confirmado ? '<span class="tag ok">pago ✓</span>' : '<span class="tag aviso">a confirmar</span>'}${freteFalta(d) ? '<span class="tag aviso">falta o frete</span>' : ''}${d.embaladoEm ? '<span class="tag ok">pacote pronto ✓</span>' : ''}</div></div>`;
  let h = `<div class="pd"><div class="entre"><span class="pt">#${d.num} · ${esc(d.cliente.nome)}</span><span class="pd-cab-d"><span class="sub">${hora(d.ts)}</span>${tg}</span></div>
    <div class="linha"><span class="tag ${d.nPedido > 1 ? 'ok' : 'aviso'}">${ordinal(d.nPedido)} pedido</span><span class="tag ${tipoEntrega(d.entrega.tipo) ? 'cinza' : 'aviso'}">${ic(icEntrega(d.entrega.tipo))} ${rotEntrega(d.entrega.tipo)}</span>${d.pagamento ? `<span class="tag cinza">${d.pagamento === 'pix' ? 'PIX' : 'cartão'}</span>` : ''}${d.embaladoEm ? '<span class="tag ok">pacote pronto ✓</span>' : ''}</div>
    <div class="sub">${ic('call')} ${esc(d.cliente.tel)}</div>
    <div class="sub">${d.itens.map(i => esc(i.nome)).join(' · ')}</div>
    ${d.entrega.rua ? `<div class="sub">${ic('location_on')} ${esc([d.entrega.rua, d.entrega.numero, d.entrega.compl, d.entrega.bairro].filter(Boolean).join(', '))}${d.entrega.ref ? ' · ' + esc(d.entrega.ref) : ''}</div>` : ''}
    ${['pagamento', 'preparo', 'pronto'].includes(col) ? `<div class="pd-sec">Entrega</div><div class="chips">${ENTREGAS.map(([k, l, i]) => `<button class="chip ${tipoEntrega(d.entrega.tipo) === k ? 'on' : ''}" data-a="pdEntrega" data-id="${d.id}" data-c="${k}">${ic(i)} ${l}</button>`).join('')}</div>` : ''}
    ${tipoEntrega(d.entrega.tipo) === 'moto' && ['pagamento', 'preparo', 'pronto', 'despachado'].includes(col) ? campoCodMoto(d) : ''}
    <div><b>${R(tot)}</b>${d.frete ? ` <span class="sub">(frete ${R(d.frete)})</span>` : ''}</div>
    <div class="linha">${pg.confirmado ? `<span class="tag ok">pago ✓</span>` : '<span class="tag aviso">pagamento a confirmar</span>'}${d.manual ? '<span class="tag cinza">lançado na base</span>' : ''}</div>`;
  // v26 (JP, 27 e 28/11/2026): "integração do WhatsApp somente no link onde o cliente faz a compra; o resto na trilha só
  // como lembrete, sem conexão com o WhatsApp". O pagamento e a conversa ficam com JP no WhatsApp; aqui só se marca:
  // pago (a cozinha fica verde e o tempo começa), cliente avisado, despachado e pós-venda.
  // v51 (JP, 13/12/2026): Uber Flash o cliente chama e paga por fora; na Moto iFood a casa cota, cobra junto e chama
  const ehMoto = tipoEntrega(d.entrega.tipo) === 'moto';
  if (ehMoto && ['frete', 'pagamento', 'preparo', 'pronto', 'despachado'].includes(col)) h += freteFalta(d) ? `<button class="fm-bt falta" data-a="pdFreteMoto" data-id="${d.id}">${ic('two_wheeler')}<span><b>Informar o frete da moto</b><small>quanto foi cobrado do cliente pela cotação</small></span></button>` : `<button class="fm-bt" data-a="pdFreteMoto" data-id="${d.id}">${ic('two_wheeler')}<span><b>Frete cobrado: ${R(d.frete)}</b><small>toque para mudar</small></span></button>`;
  if (tipoEntrega(d.entrega.tipo) === 'uber' && ['frete', 'pagamento', 'preparo', 'pronto'].includes(col)) h += `<div class="sub fm-uber">${ic('hail')} O cliente chama o Uber e paga o frete por fora.${d.frete ? ` Este pedido tem ${R(d.frete)} de frete. <button class="bt txt" data-a="pdTiraFrete" data-id="${d.id}">Tirar</button>` : ''}</div>`;
  const fk = 'frete-' + d.id;
  const campoFrete = `<div class="linha" style="margin-top:6px"><input id="${fk}" class="inp" style="flex:1;min-width:0" data-f="${fk}" data-enter="pdFrete" data-id="${d.id}" inputmode="decimal" placeholder="Frete pago à moto R$ (opcional)" value="${esc(F[fk] != null ? F[fk] : (d.frete ? String(d.frete).replace('.', ',') : ''))}"><button class="bt" data-a="pdFrete" data-id="${d.id}" title="Salvar o frete">${ic('save')}</button></div>`;
  if (!tipoEntrega(d.entrega.tipo) && col === 'frete') h += campoFrete;
  if (tipoEntrega(d.entrega.tipo) === 'local' && ['frete', 'pagamento', 'preparo', 'pronto'].includes(col)) h += `<button class="bt pri" data-a="pdParaMesa" data-id="${d.id}">${ic('table_restaurant')} Levar para uma mesa</button><div class="sub">Sem mesa ainda? Vai para o slot Consumo no local; quando a pessoa chegar, Trocar de mesa.</div>`;
  if (!pg.confirmado) h += `<button class="bt verde bloco" data-a="confPg" data-id="${d.id}">${ic('task_alt')} Pago</button><div class="sub">Pagamento combinado no WhatsApp: marque quando cair, e a cozinha começa.</div>`;
  const lembrete = (k, txt, icn, ok) => `<button class="lembrete ${ok ? 'ok' : ''}" data-a="pdLembrete" data-id="${d.id}" data-c="${k}">${ic(ok ? 'check_circle' : icn)} ${txt}${ok ? ` <small>${hora(ok)}</small>` : ''}</button>`;
  if (col === 'pronto') h += lembrete('avisadoEm', 'Cliente avisado que está pronto', 'notifications', d.avisadoEm) + `<button class="bt pri" data-a="despachar" data-id="${d.id}">${ic('local_shipping')} Despachado</button>`;
  if (col === 'despachado') h += `<button class="bt" data-a="posVenda" data-id="${d.id}">${ic('favorite')} Ir para o pós-venda</button>`;
  if (col === 'posvenda') h += lembrete('avaliacaoEm', 'Pedi a avaliação no Google', 'star', d.avaliacaoEm);
  if (['frete', 'pagamento', 'preparo'].includes(col)) h += `<div class="linha"><button class="bt txt verm" data-a="cancelarPedido" data-id="${d.id}">cancelar</button></div>`;
  return h + '</div>';
}
const pedidoDe = id => S.delivery.find(x => x.id === id);
A.sugFrete = d => { F['frete-' + d.id] = String(d.c).replace('.', ','); render(); };
// v22: entrega e forma de pagamento combinadas no WhatsApp, marcadas aqui (a entrega vai para a TV e o despacho)
A.pdEntrega = async d => {
  const p = pedidoDe(d.id); if (!p) return; const novo = tipoEntrega(p.entrega.tipo) === d.c ? '' : d.c;
  // v51: só a Moto iFood leva frete no pedido; ao trocar para outra entrega, o frete sai (depois de perguntar)
  const tiraFrete = novo !== 'moto' && p.frete > 0;
  if (tiraFrete && !confirm((novo ? rotEntrega(novo) + ' não leva frete no pedido.' : 'Sem a Moto iFood, o pedido fica sem frete.') + ' Tirar os ' + R(p.frete) + '?' + (p.pg && p.pg.confirmado ? ' O pedido já está pago: se o cliente pagou o frete, combine a devolução.' : ''))) return;
  const ops = [{ op: 'update', c: 'delivery', id: d.id, data: Object.assign({ entrega: Object.assign({}, p.entrega, { tipo: novo || null }) }, tiraFrete || novo !== 'moto' ? { frete: 0, freteEm: null } : {}) }];
  S.cards.filter(c => c.refId === d.id).forEach(c => ops.push({ op: 'update', c: 'cards', id: c.id, data: { entrega: novo || null } }));
  await DB.batch(ops);
  if (novo === 'local') A.pdParaMesa({ id: d.id }); // v26: consumir no local pergunta a mesa
  if (novo === 'moto') modalFrete(d.id);
};
// v51 (JP, 13/12/2026): "ao selecionar na trilha que a entrega vai ser via iFood Moto, abre uma caixa pedindo o valor
// cobrado pelo frete, para entrar no relatório e o fiscal entender". O valor soma no total do pedido; 0 = a casa pagou.
const freteFalta = d => tipoEntrega((d.entrega || {}).tipo) === 'moto' && !(d.frete > 0) && !d.freteEm;
function modalFrete(id, depois) {
  const p = pedidoDe(id); if (!p) return; const sug = sugestaoFrete((p.entrega || {}).bairro);
  F.fmV = p.frete > 0 || p.freteEm ? String(p.frete || 0).replace('.', ',') : '';
  abrirModal({ foco: 'fmV',
    render() {
      const v = valBR(F.fmV);
      return `<div class="entre"><h2>${ic('two_wheeler')} Frete da Moto iFood · #${p.num}</h2><button class="bt-ic" data-a="fecharModal">${ic('close')}</button></div>
        <p class="sub" style="margin-top:0">Quanto foi cobrado de ${esc(p.cliente.nome || 'o cliente')} pelo frete, pela cotação do iFood? Entra no total do pedido e no relatório da noite.</p>
        <div class="fm-campo"><span>R$</span><input id="fmV" class="inp" data-f="fmV" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${esc(F.fmV || '')}" data-enter="okFrete"></div>
        ${sug ? `<div class="chips" style="margin:8px 0"><button class="chip" data-a="usaSug">${ic('history')} Costuma ser ${R(sug.valor)} neste bairro</button></div>` : ''}
        <div class="total-linha"><span>Itens</span><span>${R(subtotal(p.itens))}</span></div><div class="total-linha"><span>Frete</span><span>${v == null ? '—' : R(v)}</span></div><div class="total-linha forte"><span>Total a cobrar</span><span>${R(r2(subtotal(p.itens) + (v || 0)))}</span></div>
        <p class="sub">Se a casa pagar o frete, digite 0.</p>
        <div class="linha"><button class="bt" data-a="semFrete">${depois ? 'Seguir sem o frete' : 'Ainda não tenho'}</button><button class="bt pri grande" data-a="okFrete" ${v == null || v < 0 ? 'disabled' : ''}>${ic('check')} Salvar o frete</button></div>`;
    },
    campo() { pintarModal(); },
    usaSug() { F.fmV = String(sug.valor).replace('.', ','); pintarModal(); },
    semFrete() { fecharModal(); if (depois) return depois(); toast('O pedido fica com o aviso: falta o frete'); },
    async okFrete() {
      const v = valBR(F.fmV); if (v == null || v < 0) { toast('Digite o valor do frete'); return; }
      const t = agora(), por = quem(); fecharModal();
      await DB.mutate('delivery', id, x => { if (!x) return undefined; x.frete = v; x.freteEm = t; x.fretePor = por; return x; });
      // já despachado: a venda da noite acompanha
      if (['despachado', 'fim'].includes(p.status)) await DB.mutate('vendas', 'w' + id, x => { if (!x) return undefined; x.frete = v; x.entrega = 'moto'; if ((x.pagamentos || [])[0]) x.pagamentos[0].valor = r2((x.total || 0) + v); return x; });
      if (v > 0 && p.entrega && p.entrega.bairro) DB.set('fretes', uid(), { bairro: norm(p.entrega.bairro), valor: v, ts: t, por }).catch(() => {});
      toast('Frete salvo: ' + R(v)); if (depois) return depois();
    }
  });
}
A.pdFreteMoto = d => modalFrete(d.id);
A.pdTiraFrete = d => DB.mutate('delivery', d.id, x => { if (!x) return undefined; x.frete = 0; x.freteEm = null; return x; }).then(() => toast('Frete tirado do pedido'));
// v23 (JP, 27/11/2026): pedido do WhatsApp que vai pela moto do iFood. Depois de pedir a moto, o iFood dá um código;
// a base digita aqui e ele aparece no despacho (TV), para quem despacha entregar o pacote certo ao motoboy.
function campoCodMoto(d) {
  const k = 'cmoto-' + d.id; const cod = d.entrega.codigo || '';
  const v = F[k] != null ? F[k] : cod;
  return `<div class="pd-sec">Código da moto iFood</div><div class="linha"><input id="${k}" class="inp" style="flex:1;min-width:0" data-f="${k}" data-enter="pdCodMoto" data-id="${d.id}" autocomplete="off" placeholder="Código que o iFood deu ao pedir a moto" value="${esc(v)}"><button class="bt ${cod && v === cod ? '' : 'pri'}" data-a="pdCodMoto" data-id="${d.id}" title="Salvar o código">${ic(cod && v === cod ? 'check' : 'save')}</button></div>${cod ? `<div class="sub">${ic('package_2')} No despacho: código <b>${esc(cod)}</b></div>` : ''}`;
}
A.pdCodMoto = async d => {
  const p = pedidoDe(d.id); if (!p) return;
  const k = 'cmoto-' + d.id; const v = String(F[k] != null ? F[k] : (p.entrega.codigo || '')).trim().slice(0, 30);
  const ops = [{ op: 'update', c: 'delivery', id: d.id, data: { entrega: Object.assign({}, p.entrega, { codigo: v || null }) } }];
  S.cards.filter(c => c.refId === d.id).forEach(c => ops.push({ op: 'update', c: 'cards', id: c.id, data: { codMoto: v || null } }));
  await DB.batch(ops); F[k] = null;
  toast(v ? 'Código da moto salvo: ' + v : 'Código da moto apagado');
};
A.pdPgto = d => { const p = pedidoDe(d.id); if (!p) return; return DB.update('delivery', d.id, { pagamento: p.pagamento === d.c ? null : d.c }); };
A.pdFrete = async d => {
  const v = r2(parseFloat(String(F['frete-' + d.id] || '').replace(',', '.')));
  if (!(v >= 0)) { toast('Digite o frete'); return; }
  const p = pedidoDe(d.id); await DB.update('delivery', d.id, { frete: v }); F['frete-' + d.id] = null;
  if (p && p.entrega && p.entrega.bairro) DB.set('fretes', uid(), { bairro: norm(p.entrega.bairro), valor: v, ts: agora(), por: quem() }).catch(() => {});
  toast('Frete salvo: ' + R(v));
};
A.conversaPd = d => { const p = pedidoDe(d.id); if (p) abrirWaCasa(p.cliente.tel, 'Olá, ' + p.cliente.nome + '!'); };
A.salvarFrete = async d => {
  const v = r2(parseFloat(String(F['frete-' + d.id] || '').replace(',', '.')));
  if (!(v >= 0)) { toast('Digite o frete'); return; }
  const p = pedidoDe(d.id);
  const pago = (p.pg && p.pg.confirmado) || p.nPedido > 1;
  await DB.update('delivery', d.id, { frete: v, status: !pago ? 'pagamento' : p.prontoEm ? 'pronto' : 'preparo' });
  await DB.set('fretes', uid(), { bairro: norm(p.entrega.bairro), valor: v, ts: agora(), por: quem() });
  toast('Frete salvo: ' + R(v)); // v26: a cobrança é com JP no WhatsApp; o sistema não abre conversa
};
A.gerarLink = async d => {
  const p = pedidoDe(d.id);
  try { const link = await criarLinkIP(p, totalPedido(p)); const pg = Object.assign({}, p.pg, { link }); await DB.update('delivery', d.id, { pg }); abrirWaCasa(p.cliente.tel, msgCobranca(Object.assign({}, p, { pg }))); }
  catch (e) { toast(e.message + ' · gere o link no app da InfinitePay e cole na conversa'); }
};
A.cobrar = d => { const p = pedidoDe(d.id); if (!p.pagamento) { toast('Marque PIX ou cartão'); return; } abrirWaCasa(p.cliente.tel, msgCobranca(p)); };
CH.comprovante = (el, d) => { const p = pedidoDe(d.id); DB.update('delivery', d.id, { pg: Object.assign({}, p.pg, { comprovante: el.checked }) }); };
// v26 (JP, 28/11/2026): "o botão que pergunta pago em pix ou cartão muda para um check de pago sem especificar"
A.confPg = d => { const p = pedidoDe(d.id); const vai = () => confirmarPagamento(d.id, 'WhatsApp'); return p && freteFalta(p) ? modalFrete(d.id, vai) : vai(); };
// Lembretes da trilha (v26): só marcam no sistema, com a hora; a mensagem ao cliente JP manda à mão no WhatsApp
A.pdLembrete = d => { if (!['avisadoEm', 'avaliacaoEm'].includes(d.c)) return; const t = agora(); return DB.mutate('delivery', d.id, x => { if (!x) return undefined; x[d.c] = x[d.c] ? null : t; return x; }); };
A.despachar = async d => {
  const p = pedidoDe(d.id);
  if (!(p.pg && p.pg.confirmado)) { if (!confirm('O pagamento ainda não foi confirmado. Despachar mesmo assim?')) return; }
  await DB.update('delivery', d.id, { status: 'despachado', despachadoEm: agora() });
  // Prompt 3A: a venda entra na noite do pedido (a que a virada escolheu); sem noite real, na noite aberta
  const nid = ehNoiteReal(p.noiteId) && !p.passa ? p.noiteId : noiteId();
  await DB.set('vendas', 'w' + p.id, vendaDoPedido(p, nid));
  if (nid !== noiteId()) refazRank([nid]);
};
A.posVenda = d => mudaDoc('delivery', d.id, { status: 'fim', posVendaEm: agora() });
A.cancelarPedido = d => pedirAutorizacao('Cancelar o pedido?', async (pe, motivo) => {
  const p = pedidoDe(d.id);
  await DB.update('delivery', d.id, { status: 'cancelado', canceladoPor: pe.nome, canceladoEm: agora(), motivoCancel: motivo });
  await DB.set('vendas', 'x' + d.id, { id: 'x' + d.id, noiteId: ehNoiteReal(p.noiteId) ? p.noiteId : noiteId(), canal: 'whatsapp', marca: 'st', ref: 'Pedido ' + p.num + ' · ' + p.cliente.nome + ' (CANCELADO)', cancelado: true, itens: [], cancelados: itensValidos(p.itens).map(i => ({ nome: i.nome, valor: precoItem(i), autorizou: pe.nome, pediu: quem(), motivo, ts: agora() })), subtotal: 0, dez: 0, frete: 0, total: 0, pagamentos: [], fechadaEm: agora(), por: quem() });
  await DB.batch(S.cards.filter(c => c.refId === d.id).map(c => ({ op: 'del', c: 'cards', id: c.id })));
  toast('Pedido cancelado');
});
// ---- consumir no local (v26, JP 28/11/2026) ----
// "Pedido feito pelo WhatsApp para consumo no local: a opção de migrar para uma das mesas." Vai para uma mesa livre, junta
// numa mesa aberta ou fica no slot "No local · Fulano" até a pessoa chegar (depois, Trocar de mesa). Os cards da cozinha
// e do bar passam a mostrar a mesa; se já foi pago no WhatsApp, o pagamento entra na mesa como recebido.
A.pdParaMesa = d => {
  const p0 = pedidoDe(d.id); if (!p0) return; const pago = !!(p0.pg && p0.pg.confirmado); const nome1 = String(p0.cliente.nome || 'Cliente').split(' ')[0];
  const livres = () => { const n = cfg().mesas || 14; const l = []; for (let i = 1; i <= n; i++) if (!S.mesas[String(i)]) l.push(String(i)); return l; };
  const abertas = () => Object.keys(S.mesas).filter(k => { const m = S.mesas[k]; return m && !m.vinculo && !m.comandas && !m.grupo; }).sort((a, b) => a.localeCompare(b, 'pt-BR', { numeric: true }));
  abrirModal({
    render: () => `<div class="entre"><h2>${ic('table_restaurant')} ${esc(nome1)} vai consumir no local</h2><button class="bt-ic" data-a="fecharModal">${ic('close')}</button></div>
      <p class="sub" style="margin-top:0">O pedido #${p0.num} sai do WhatsApp do dia e entra na mesa, do jeito que já está na cozinha. ${pago ? 'O pagamento feito no WhatsApp entra na mesa como recebido.' : 'O pagamento fica para a mesa.'}</p>
      <button class="bt pri bloco" data-a="slotLocal">${ic('schedule')} Slot Consumo no local (ainda não chegou)</button>
      <div class="secao-t">Ou direto numa mesa livre</div><div class="chips mesas-chips">${livres().map(x => `<button class="chip" data-a="paraMesa" data-c="${x}">${x}</button>`).join('') || '<span class="sub">Nenhuma mesa livre.</span>'}</div>
      ${abertas().length ? `<div class="secao-t">Ou junto de uma mesa aberta</div><div class="chips">${abertas().map(x => `<button class="chip" data-a="paraMesa" data-c="${esc(x)}">${esc(S.mesas[x].label || rotuloMesa(x))}</button>`).join('')}</div>` : ''}`,
    slotLocal() { let n = 1; while (S.mesas['L' + n]) n++; return levarParaMesa(p0.id, 'L' + n, 'No local · ' + nome1); },
    paraMesa(dd) { return levarParaMesa(p0.id, dd.c, ''); }
  });
};
async function levarParaMesa(pid, mesaId, label) {
  const p = pedidoDe(pid); if (!p) return; fecharModal();
  // tudo calculado antes da transação (dentro dela não se lê S)
  const t = agora(); const cs = S.cards.filter(c => c.refId === pid); const pago = !!(p.pg && p.pg.confirmado);
  const nome1 = String(p.cliente.nome || 'Cliente').split(' ')[0]; const existe = !!S.mesas[mesaId];
  const rot = label || (existe ? (S.mesas[mesaId].label || rotuloMesa(mesaId)) : rotuloMesa(mesaId));
  // preço do salão quando ainda não pagou (o suco do delivery tem R$ 1 de embalagem); pago, fica o preço que foi pago
  const itens = itensValidos(p.itens).map(it => { const x = clone(it); const pp = P[x.cod]; if (!pago && pp && pp.precoDelivery && r2(x.base) === r2(pp.precoDelivery)) x.base = pp.preco; x.enviado = true; x.enviadoEm = x.enviadoEm || t; x.cards = cs.filter(c => (c.blocos || []).some(b => b.item === x.uid)).map(c => c.id); return x; });
  const pg = pago ? { forma: 'WhatsApp', valor: subtotal(p.itens), por: (p.pg && p.pg.por) || quem(), ts: (p.pg && p.pg.em) || t, obs: 'pago no WhatsApp (pedido #' + p.num + ')' } : null;
  const nomeCard = label ? rot : rot + ' · ' + nome1; // o slot já leva o nome
  await DB.mutate('mesas', mesaId, (m, ops) => {
    if (m && (m.vinculo || m.comandas)) return undefined;
    m = m || { id: mesaId, label: label || '', nomes: [nome1], itens: [], pagamentos: [], dez: !pago, clientes: [], abertaEm: t, por: quem(), log: [logLinha('abriu a mesa para o pedido #' + p.num + ' do WhatsApp')] };
    m.itens = (m.itens || []).concat(itens); if (pg) m.pagamentos = (m.pagamentos || []).concat(pg);
    if (p.cliente.tel && !(m.clientes || []).some(c => soDig(c.tel) === soDig(p.cliente.tel))) m.clientes = (m.clientes || []).concat({ nome: p.cliente.nome, tel: p.cliente.tel, ts: t, viaWhatsApp: true });
    m.log = (m.log || []).concat(logLinha('recebeu o pedido #' + p.num + ' do WhatsApp (consumir no local)' + (pg ? ', já pago: ' + R(pg.valor) : '')));
    ops.push({ op: 'update', c: 'delivery', id: pid, data: { status: 'mesa', mesa: mesaId, mesaEm: t } });
    cs.forEach(c => ops.push({ op: 'update', c: 'cards', id: c.id, data: Object.assign({ refId: mesaId, origem: 'salao', ref: nomeCard, entrega: null, pgPendente: false }, c.status === 'aguardando' ? { status: 'fila', inicio: t } : {}) }));
    return m;
  });
  toast('Pedido #' + p.num + ' agora está na ' + rot);
}
// ---- lançar pedido do WhatsApp na base (v26, JP 28/11/2026) ----
// "Uma opção na área do WhatsApp para lançar um pedido manualmente, para casos extraordinários", com a mesma dinâmica de
// escolhas do app do garçom. O pedido entra no quadro como se tivesse vindo do link (vai para a TV e para o relatório).
let LP = null;
const lpNovo = () => ({ itens: [], entrega: '', pago: false });
A.lancarPedidoWa = () => { if (!LP) { LP = lpNovo(); F.lpNome = ''; F.lpTel = ''; F.lpBusca = ''; F.lpFrete = ''; } abrirLancar(); };
function abrirLancar() {
  abrirModal({
    foco: F.lpNome ? 'lpBusca' : 'lpNome', largo: true,
    render() {
      const tot = subtotal(LP.itens); const res = buscar(F.lpBusca || '');
      return `<div class="entre"><h2>${ic('add_shopping_cart')} Lançar pedido do WhatsApp</h2><button class="bt-ic" data-a="fecharModal" title="Fechar (o rascunho fica guardado)">${ic('close')}</button></div>
        <p class="sub" style="margin-top:0">Para o pedido que chegou por fora do link. Fica igual aos do link: TV, despacho e relatório.</p>
        <div class="linha"><input id="lpNome" class="inp" style="flex:2;min-width:0" data-f="lpNome" autocomplete="off" placeholder="Nome do cliente" value="${esc(F.lpNome || '')}"><input id="lpTel" class="inp" style="flex:1;min-width:0" data-f="lpTel" inputmode="tel" autocomplete="off" placeholder="WhatsApp (opcional)" value="${esc(F.lpTel || '')}"></div>
        <div class="pd-sec">Entrega</div><div class="chips">${ENTREGAS.map(([k, l, i]) => `<button class="chip ${LP.entrega === k ? 'on' : ''}" data-a="lpEnt" data-c="${k}">${ic(i)} ${l}</button>`).join('')}</div>
        ${LP.entrega === 'moto' ? `<div class="fm-campo peq"><span>Frete cobrado R$</span><input id="lpFrete" class="inp" data-f="lpFrete" inputmode="decimal" autocomplete="off" placeholder="pela cotação" value="${esc(F.lpFrete || '')}"></div>` : LP.entrega === 'uber' ? '<div class="sub" style="margin-top:6px">O cliente chama o Uber e paga o frete por fora.</div>' : ''}
        <div class="busca" style="margin-top:12px">${ic('search')}<input id="lpBusca" data-f="lpBusca" data-vivo autocomplete="off" placeholder="Código, nome ou abreviação do produto" value="${esc(F.lpBusca || '')}" data-enter="lpPrimeiro"></div>
        ${res.length ? `<div class="resultados">${res.map(p => `<div class="res" data-a="lpProd" data-c="${p.cod}"><span class="cod">${p.cod}</span><span class="nm">${esc(p.nome)}${p.ab ? ` <span class="sub">${esc(p.ab)}</span>` : ''}</span><span class="pr">${R(p.precoDelivery || p.preco)}</span></div>`).join('')}</div>` : ''}
        <div class="itens" style="margin-top:10px">${LP.itens.map((it, i) => `<div class="item"><div class="corpo"><div class="nm">${esc(it.nome)}</div>${descItem(it).map(l => `<div class="troca">${esc(l)}</div>`).join('')}</div><div class="pr">${R(precoItem(it))}</div><button class="bt-ic" data-a="lpTira" data-c="${i}">${ic('close')}</button></div>`).join('') || '<div class="vazio">Busque e toque nos produtos do pedido.</div>'}</div>
        <label class="sub" style="display:flex;gap:8px;align-items:center;margin:12px 0"><input type="checkbox" data-f="lpPago" ${LP.pago ? 'checked' : ''} data-ch="lpPago"> Já pago (a cozinha começa na hora)</label>
        <div class="entre rodape-m"><div><div class="sub">${LP.entrega === 'moto' && valBR(F.lpFrete) > 0 ? 'Itens + frete' : 'Itens'}</div><div style="font-size:22px;font-weight:500">${R(r2(tot + (LP.entrega === 'moto' ? Math.max(0, valBR(F.lpFrete) || 0) : 0)))}</div></div><div class="linha"><button class="bt txt verm" data-a="lpDescartar">Descartar</button><button class="bt pri grande" data-a="lpOk" ${LP.itens.length ? '' : 'disabled'}>${ic('send')} Lançar</button></div></div>`;
    },
    lpEnt(dd) { LP.entrega = LP.entrega === dd.c ? '' : dd.c; pintarModal(); },
    lpTira(dd) { LP.itens.splice(+dd.c, 1); pintarModal(); },
    lpPrimeiro() { const r = buscar(F.lpBusca || ''); if (r[0]) return this.lpProd({ c: r[0].cod }); },
    lpProd(dd) {
      const p = P[+dd.c]; if (!p) return; F.lpBusca = '';
      const add = it => { LP.itens.push(it); abrirLancar(); };
      if (p.tipo === 'adicional') { add(montarItem(Object.assign(novoMI(Object.assign({}, p, { tipo: 'simples' })), { delivery: true }))); return; }
      if (!precisaModal(p)) { const MI = novoMI(p); MI.delivery = true; add(montarItem(MI)); return; }
      modalItem(p, add, { delivery: true, botao: 'Pôr no pedido' });
    },
    lpDescartar() { LP = null; fecharModal(); },
    async lpOk() {
      const nome = String(F.lpNome || '').trim(); const tel = soDig(F.lpTel);
      if (!nome) { toast('Digite o nome do cliente'); const el = $('#lpNome'); if (el) el.focus(); return; }
      if (!LP.itens.length) return;
      const c = await DB.mutate('config', 'main', x => { x.seqPedido = (x.seqPedido || 0) + 1; return x; });
      const num = c.seqPedido; let nPedido = 1;
      if (tel.length >= 10) { const cl = await DB.mutate('clientes', telWa(tel), x => { x = x || { nome, tel: telWa(tel), pedidos: 0, visitas: 0, criadoEm: agora() }; x.nome = x.nome || nome; x.pedidos = (x.pedidos || 0) + 1; x.ultimo = agora(); return x; }); nPedido = cl.pedidos; }
      const id = 'p' + num + '-' + uid().slice(0, 4); const t = agora(); const pago = !!LP.pago; const fv = LP.entrega === 'moto' ? valBR(F.lpFrete) : null;
      const itens = LP.itens.map(i => Object.assign({}, i, { enviado: true }));
      const ped = { id, num, ts: t, noiteId: noiteId(), cliente: { nome, tel }, nPedido, itens, entrega: { tipo: LP.entrega || null }, frete: fv > 0 ? fv : 0, freteEm: fv != null && fv >= 0 ? t : null, pagamento: null, status: pago ? 'preparo' : 'pagamento', pg: pago ? { confirmado: true, forma: 'WhatsApp', por: quem(), em: t } : { confirmado: false }, obs: '', manual: true, por: quem() };
      const base = { origem: 'whatsapp', ref: nome.split(' ')[0] + ' · #' + num, refId: id, nPedido, status: pago ? 'fila' : 'aguardando', pgPendente: false, entrega: LP.entrega || null, criadoEm: t, inicio: t, ordem: t };
      const ops = [];
      ['cozinha', 'bar'].forEach(s => { const g = itens.filter(i => temSetor(i, s)); if (g.length) { const cd = cardNovo(s, g, base); ops.push({ op: 'set', c: 'cards', id: cd.id, data: cd }); } });
      ops.push({ op: 'set', c: 'delivery', id, data: ped });
      await DB.batch(ops);
      LP = null; F.lpNome = ''; F.lpTel = ''; F.lpFrete = ''; fecharModal();
      toast('Pedido #' + num + ' lançado' + (pago ? ': já na cozinha' : ': aguardando o pagamento'));
      if (ped.entrega.tipo === 'local') A.pdParaMesa({ id });
    },
    campo(k) { if (k === 'lpFrete') pintarModal(); }
  });
}
CH.lpPago = el => { if (LP) LP.pago = el.checked; pintarModal(); };

// ================= iFood: colar texto ou print =================
// Lê o texto copiado do Gestor de Pedidos do iFood (ou o texto de um print). Formato do gestor (noite teste de 23/11):
// o nº do pedido sozinho na 1ª linha, "Feito às 20:05" e, depois de "Itens no pedido", cada item em 3 linhas
// (nome / R$ preço / quantidade); complemento = nome / R$ preço sem quantidade; texto solto = observação.
// Texto que a IA transcreveu do print (começa com [IA]): formato fixo, então a leitura é direta:
// "Nx nome" é item, "- algo" é complemento (adicional do cardápio quando acha, senão observação), "- Obs: …" é observação.
// v24 (JP, 27/11/2026): no pedido do iFood não aparecem sachês (catchup, mostarda, maionese) nem o recado dos
// descartáveis; o que importa é código, nome, hora, previsão de entrega, o pedido e a entrega. Outras observações
// (ex.: "sem cebola") seguem, porque mudam o prato.
const LIXO_IF = /catchup|ketchup|mostarda|maionese|sach[eê]|descart[aá]ve|talher|guardanapo|canudo|utens[ií]lio/i;
function limparObsIf(t) { return String(t || '').split(/\s*[,;]\s*/).map(s => s.trim()).filter(s => s && !LIXO_IF.test(s)).join(', '); }
// Nome do cliente, previsão de entrega e tipo de entrega no texto do gestor ou da IA
function extrasIfood(txt, out) {
  const t = String(txt || '');
  const mc = t.match(/^\s*cliente\s*:?\s*(.+)$/im); if (mc && !/^\d/.test(mc[1].trim())) out.cliente = mc[1].replace(/\s*(?:·|\||-)\s*\d.*$/, '').trim().slice(0, 40);
  const mp = t.match(/(?:previs[aã]o(?:\s+de\s+entrega)?|entrega\s+prevista|entregar\s+at[eé]|previsto\s+para|entrega\s+at[eé])\s*:?\s*(?:às|as|at[eé])?\s*([01]?\d|2[0-3])[:h]([0-5]\d)/i);
  if (mp) out.prev = mp[1].padStart(2, '0') + ':' + mp[2];
  const me = t.match(/^\s*entrega\s*:\s*(.+)$/im); const e = norm(me ? me[1] : t);
  if (/retirad|retirar|cliente retira|pra retirar|para retirar/.test(e)) out.entrega = 'ifRetira';
  else if (/solicitar|pedir moto|chamar entregador|solicite/.test(e)) out.entrega = 'ifPedir';
  else if (/automatic|buscando entregador|entregador a caminho|entrega ifood|entrega parceira/.test(e)) out.entrega = 'ifAuto';
}
function lerIfoodIA(txt) {
  const L = String(txt).split(/\r?\n/).map(l => l.trim()).filter(Boolean).slice(1);
  const out = { num: '', hora: '', marca: /lado\s*b/i.test(L[0] || '') ? 'ladob' : 'st', itens: [], obs: [] };
  const mn = (L[0] || '').match(/(\d{3,6})/); if (mn) out.num = mn[1];
  const mh = String(txt).match(/feito\s*(?:às|as|a)?\s*([01]?\d|2[0-3])[:h]([0-5]\d)/i); if (mh) out.hora = mh[1].padStart(2, '0') + ':' + mh[2];
  extrasIfood(txt, out);
  let grupo = null;
  L.forEach(l => {
    let m;
    if ((m = l.match(/^(\d{1,2})\s*x\s+(.+)$/i))) { const nome = m[2].trim(); const r = produtoIf(nome); grupo = []; for (let k = 0; k < Math.min(Math.max(1, +m[1]), 20); k++) { const it = { texto: nome, nome, cod: r ? r.p.cod : null, ops: r ? r.ops : null, esc: r ? r.esc : null }; out.itens.push(it); grupo.push(it); } return; }
    if (/^[-•]/.test(l) && grupo) {
      const c = l.replace(/^[-•+*\s]+/, '').trim(); if (!c) return;
      const o = c.match(/^obs\.?\s*:?\s*(.+)$/i);
      if (!o && bebidaComplemento(c, grupo, out)) return; // v30: refrigerante do lanche vai para o bar
      const a = o ? null : melhorProduto(c, 'adicional');
      const ob = a ? '' : limparObsIf(o ? o[1] : c);
      grupo.forEach(it => { if (a) it.adds = (it.adds || []).concat(a.cod); else if (ob) it.obs = [it.obs, ob].filter(Boolean).join(', '); });
      return;
    }
    if (/^obs\.?\s*:/i.test(l)) { const ob = limparObsIf(l.replace(/^obs\.?\s*:\s*/i, '')); if (ob) out.obs.push(ob); }
  });
  return out;
}
function lerIfood(txt) {
  if (/^\[IA\]/.test(String(txt || '').trim())) return kitsIf(lerIfoodIA(txt));
  const L = String(txt || '').split(/\r?\n/).map(l => l.replace(/[ \s]+/g, ' ').trim()).filter(l => l && l !== '●' && l !== '•');
  const out = { num: '', hora: '', marca: /lado\s*b/i.test(txt) ? 'ladob' : 'st', itens: [], obs: [] };
  extrasIfood(txt, out);
  const l0 =L.slice(0, 8).find(l => /^#?\d{3,5}$/.test(l)) || (L.slice(0, 8).join('\n').match(/^#?(\d{3,5}) [A-Za-zÀ-ú]/m) || [])[1];
  if (l0) out.num = String(l0).replace('#', '');
  else { for (const l of L) { const m = l.match(/(?:^|\s)(?:pedido\s*(?:n[ºo°.]?\s*)?#?\s*|#)(\d{3,6})\b/i); if (m && !/^\d+º/.test(l)) { out.num = m[1]; break; } } }
  const mh = txt.match(/feito\s*(?:às|as|a)?\s*([01]?\d|2[0-3])[:h]([0-5]\d)/i) || txt.match(/\b([01]?\d|2[0-3])[:h]([0-5]\d)\b/);
  if (mh) out.hora = mh[1].padStart(2, '0') + ':' + mh[2];
  const ehPreco = l => /^-?\s*R\$\s*[\d.,]+$/.test(l || '');
  const ehQtd = l => /^\d{1,2}x?$/i.test(l || '');
  const fim = /^(taxa de entrega|taxa de servi|subtotal|total\b|incentivos|valores cobrados|pago via|forma de pagamento|cobrar do cliente|troco)/i;
  const lixo = /seu trem|^substituir itens$|^itens no pedido|^observa[cç][aã]o do pedido$/i;
  let ini = L.findIndex(l => /^itens no pedido/i.test(l));
  const sec = []; if (ini >= 0) { for (let i = ini + 1; i < L.length && !fim.test(L[i]); i++) sec.push(L[i]); }
  let ultimo = null;
  const novoItem = (nome, q) => { nome = nome.replace(/R\$\s*[\d.,]+/g, '').replace(/^\d{1,2}\s*x\s+/i, '').trim(); if (!nome) return; const r = produtoIf(nome); for (let k = 0; k < Math.min(Math.max(1, +q || 1), 20); k++) out.itens.push({ texto: nome, nome, cod: r ? r.p.cod : null, ops: r ? r.ops : null, esc: r ? r.esc : null }); ultimo = out.itens.length - 1; };
  const complemento = (nome) => {
    const limpo = nome.replace(/^[-•+*]\s*/, '').replace(/R\$\s*[\d.,]+/g, '').trim(); if (!limpo || ultimo == null) return;
    const base = out.itens.filter(x => x.texto === out.itens[ultimo].texto);
    if (bebidaComplemento(limpo, base, out)) return; // v30: refrigerante do lanche vai para o bar
    const a = melhorProduto(limpo, 'adicional');
    const ob = a ? '' : limparObsIf(limpo); if (!a && !ob) return; // sachê ou descartável: fica de fora
    base.forEach(it => { if (a) it.adds = (it.adds || []).concat(a.cod); else it.obs = [it.obs, ob].filter(Boolean).join(', '); });
  };
  if (sec.length) {
    for (let i = 0; i < sec.length; i++) {
      // "Seu Trem Lado B" é o nome da loja e também do combo: com preço logo abaixo, é o item (v23)
      const l = sec[i]; if ((lixo.test(l) && !ehPreco(sec[i + 1]) && !/R\$/.test(l)) || ehPreco(l) || ehQtd(l)) continue;
      const mq = l.match(/^(\d{1,2})\s*x\s+(.+)$/i);
      if (mq) { const nm = mq[2].replace(/R\$\s*[\d.,]+.*$/, '').trim(); if (ultimo == null || (pratoIf(nm) && !melhorProduto(nm, 'adicional'))) novoItem(nm, mq[1]); else complemento(nm); continue; }
      if (ehPreco(sec[i + 1]) && ehQtd(sec[i + 2])) { novoItem(l, parseInt(sec[i + 2], 10)); i += 2; continue; }
      if (/R\$\s*[\d.,]+/.test(l) && ehQtd(sec[i + 1])) { novoItem(l, parseInt(sec[i + 1], 10)); i += 1; continue; }
      if (ehPreco(sec[i + 1]) || /R\$\s*[\d.,]+/.test(l)) {
        const nm = l.replace(/R\$\s*[\d.,]+.*$/, '').trim(); const qf = (l.match(/R\$\s*[\d.,]+\s+(\d{1,2})x?$/i) || [])[1];
        if (ultimo == null || (pratoIf(nm) && !melhorProduto(nm, 'adicional'))) novoItem(nm, qf || 1); else complemento(l);
        if (ehPreco(sec[i + 1])) i += 1; continue;
      }
      if (ultimo != null) complemento(l); else { const ob = limparObsIf(l); if (ob) out.obs.push(ob); }
    }
  } else {
    // Sem a seção "Itens no pedido" (outro formato ou print): "2x Nome", "2 Nome R$ 10,00"; só entra o que parece produto
    // No print, o OCR junta o que está na mesma linha da tela: "1x X-Trem R$ 52,90", "X-Trem R$ 52,90 1".
    const naoItem = /taxa|subtotal|total|incentivo|cobran|pago via|repassar|desconto|entrega|localizador|prepare|cancelar|problemas/i;
    L.forEach(l => {
      if (/seu trem/i.test(l) && !/R\$/.test(l)) return;
      const lim = l.replace(/^[^\wÀ-ú]+/, '');
      const m = lim.match(/^(\d{1,2})\s*x\s*(.{3,})$/i) || lim.match(/^(\d{1,2})\s+(.{3,}?)\s+R\$\s*[\d.,]+$/i);
      if (m) { const nome = m[2].replace(/R\$\s*[\d.,]+.*$/g, '').trim(); if (produtoIf(nome) || (/R\$/.test(l) && !naoItem.test(l))) novoItem(nome, m[1]); else if (ultimo != null) complemento(nome); return; }
      const mp = lim.match(/^(.{3,}?)\s+R\$\s*[\d.,]+(?:\s+(\d{1,2})x?)?$/i);
      if (mp && !naoItem.test(mp[1])) { if (produtoIf(mp[1])) { novoItem(mp[1], mp[2] || 1); return; } if (ultimo != null) { complemento(mp[1]); return; } }
      if (ultimo != null && /^[-•+*]|^obs|^observa|^sem |^com |^n[aã]o enviar/i.test(lim)) complemento(lim);
    });
  }
  return kitsIf(out);
}
// v26 (JP, 27/11/2026): "Cogu Poró" do iFood não achava o Coguporó, e "Desafio Seu Trem" virava o combo do Lado B.
// Agora o nome também se compara sem espaços (cogu poro = coguporo) e as palavras da marca (seu, trem) não contam na
// comparação por partes: só o nome inteiro pode casar com elas.
const MARCA_IF = new Set(['seu', 'trem', 'com', 'dos', 'das']);
// Grafias que variam no print e no que a IA transcreve: truffa/trufa, burger/burguer, quesadila/quesadilla
const nomeIf = s => norm(s).replace(/truffa/g, 'trufa').replace(/\bburger\b/g, 'burguer').replace(/quesadila\b/g, 'quesadilla');
function melhorProduto(nome, tipo) {
  const n = nomeIf(nome); if (!n) return null; const nj = n.replace(/[^a-z0-9]/g, '');
  let best = null, bs = 0;
  C.itens.forEach(p => {
    if (tipo && p.tipo !== tipo) return;
    // "Quesadilla Pesto & pimenta calabresa" não é o burguer de mesmo recheio (Lado B, 29/11/2026)
    if (/^quesadilla/.test(n) && p.tipo === 'burguer') return;
    const pn = nomeIf(p.nome); const pj = pn.replace(/[^a-z0-9]/g, ''); let s = 0;
    if (n.includes(pn)) s = 100 + pn.length;
    else if (pj.length > 4 && nj.includes(pj)) s = 99 + pj.length;
    else { const ts = pn.split(' ').filter(t => t.length > 2 && !MARCA_IF.has(t)); const hit = ts.filter(t => n.includes(t) || nj.includes(t.replace(/[^a-z0-9]/g, ''))).length; s = ts.length ? (hit / ts.length) * 80 : 0; }
    if (!tipo && p.tipo === 'adicional') s -= 5; // item do pedido: o prato vence o adicional de mesmo nome (Coguporó)
    if (s > bs) { bs = s; best = p; }
  });
  return bs >= 50 ? best : null;
}
// ===== v30 (JP, 29/11/2026): bebida como complemento, nome aprendido, busca nas opções =====
// "1 Coca Cola Zero 200ml" vinha como complemento do Classic Surreal (pedido do Alexandre; o da Marina também) e virava
// observação do lanche: o bar nunca via. Agora a bebida do complemento vira item próprio do bar, com o sabor e o
// tamanho certos. No combo do burguer com bebida (que se lança pela busca), ela é a bebida do combo: não duplica.
const BEB_IF = /\b(coca|guarana|refri|refrigerante|suco|soda|agua|cerveja|lata|long neck|heineken|pilsen|chopp?|kombucha|limonada|zero|h2o|schweppes|tonica|sprite|fanta|ml)\b/;
const nomeBeb = s => nomeIf(s).replace(/coca[\s-]*cola/g, 'coca').replace(/\bguarana antarctica\b/g, 'guarana').replace(/(\d{3,4})\s*ml\b/g, '$1 ml').replace(/\s+/g, ' ').trim();
// Escolhas da bebida que o texto já diz ("coca zero 200 ml" → Qual: Coca zero), pelo nome ou pela abreviação da opção
function opsDoTexto(p, txt) {
  const n = ' ' + nomeBeb(txt) + ' '; const ops = {};
  (p.grupos || []).forEach((g, gi) => { let m = -1, tam = 0; g.ops.forEach((o, oi) => [o.n, o.ab].forEach(v => { const a = nomeBeb(v || ''); if (a.length > 2 && n.includes(' ' + a + ' ') && a.length > tam) { m = oi; tam = a.length; } })); if (m >= 0) ops[gi] = m; });
  return ops;
}
function melhorBebida(txt) {
  const n = nomeBeb(txt); if (!n) return null;
  const nums = n.match(/\b\d{3,4}\b/g) || []; const cands = [];
  C.itens.forEach(p => {
    if (p.tipo !== 'bebida') return;
    const pn = nomeBeb(p.nome); const pnums = pn.match(/\b\d{3,4}\b/g) || [];
    const ops = opsDoTexto(p, txt); const g0 = (p.grupos || []).findIndex(g => !/tamanho/i.test(g.t));
    const ts = pn.split(' ').filter(t => t.length > 2 && !/^\d+$/.test(t)); const hit = ts.filter(t => n.includes(t)).length;
    let s = n.includes(pn) ? 90 : (ts.length ? hit / ts.length * 60 : 0);
    if (g0 >= 0 && ops[g0] != null) s = Math.max(s, 50) + 20 + nomeBeb(p.grupos[g0].ops[ops[g0]].n).length;
    if (pnums.length && nums.length) s += pnums.some(x => nums.includes(x)) ? 15 : -40; // 200 ml não é o de 600 ml
    if (s > 0) cands.push([s, p, ops]);
  });
  cands.sort((a, b) => b[0] - a[0] || a[1].cod - b[1].cod);
  const c = cands[0]; if (!c || c[0] < 50 || (c[0] < 90 && !BEB_IF.test(n))) return null;
  return { cod: c[1].cod, ops: c[2] };
}
// Complemento que é bebida: um item do bar para cada lanche do grupo (x a quantidade do complemento). Devolve true se tratou.
function bebidaComplemento(txt, pais, out) {
  const mq = String(txt).match(/^\s*(\d{1,2})\s*x?\s+(.+)$/i); const q = mq ? Math.min(Math.max(1, +mq[1]), 10) : 1; const nome = (mq ? mq[2] : String(txt)).trim();
  const b = melhorBebida(nome); if (!b || !pais || !pais.length) return false;
  const rot = descBebida(P[b.cod], b.ops, []).nome;
  pais.forEach(pai => {
    const pp = pai.cod && P[pai.cod];
    if (pp && pp.tipo === 'comboBurguer') { pai.bebCombo = rot; return; } // é a bebida do combo: não duplica
    for (let k = 0; k < q; k++) out.itens.push({ texto: nome + ' (veio no ' + (pai.nome || pai.texto) + ')', nome, cod: b.cod, ops: b.ops });
  });
  return true;
}
// Nomes do iFood que o sistema já sabe (JP, 29/11/2026: "é este" no item não reconhecido guarda o nome na nuvem, em
// config/main.ifoodNomes, para todos os aparelhos). Os fixos abaixo vêm do cardápio do iFood das duas lojas
// (prints de 30/11/2026). Número = código; { c, e } = código + escolha (Base / Qual?).
const IFOOD_NOMES_FIXOS = {
  // Seu Trem Hamburguer · Os Clássicos
  'Trem Vegano': 1, 'Classic Surreal': 2, 'Cogu Poró': 3, 'Tôsurreal': 4, 'Futurístico': 5, '3 Queijos': 6,
  // Linha super & bacon
  'X-Bacon': 7, 'X-Trem': 9, 'Cheddar Trem Bacon | Ctb': 10, 'Cheddar Trem Bacon': 10, 'Bitrem': 11, 'Desafio Seu Trem': 12,
  // Aperitivo de Boteco!
  'Porção de Batata Frita': { c: 25, e: 'Fritas' }, 'Porção de Cebola Empanada': { c: 25, e: 'Onions' },
  'Porção de Fritas, Onion Rings e Cogumelo Shimeji': { c: 23, e: 'Meio a meio' },
  'Porção de Fritas, Cheddar e Bacon': 22,
  'Iscas Empanadas C/Batata Frita e Yogurt de Limão': 21, // Iscas de shimeji + fritas (JP confirmou em 30/11)
  // Seu Trem Lado B
  'Burguer Shimeji, rúculas e truffa': 76, 'Burguer Shimeji, rúculas e truffa | preço de lançamento': 76,
  'Pesto & Pimenta calabresa': 77,
  'Quesadilla Pesto & pimenta calabresa + fritas': 78, 'Quesadilla Shimeji & truffa + fritas': 79
};
// Nomes do iFood que viram mais de um item no sistema (JP, 30/11/2026): o combo do Trem Vegano é o 1 + o 23 meio a
// meio; as iscas em dobro são 2x o 21. Complementos e observações ficam com a primeira parte.
const IFOOD_KITS = {
  'Trem Vegano + Fritas, Onions e Shimeji salteado com alho poró': [{ c: 1 }, { c: 23, e: 'Meio a meio' }],
  'Iscas empanadas em dobro com fritas': [{ c: 21 }, { c: 21 }]
};
const chaveIf = s => nomeIf(String(s || '').replace(/\s*\(veio no .*\)$/, '')).replace(/[^a-z0-9]/g, '');
function nomesIf() {
  const m = {}; Object.entries(IFOOD_NOMES_FIXOS).forEach(([n, c]) => { m[chaveIf(n)] = c; });
  Object.entries(IFOOD_KITS).forEach(([n, k]) => { m[chaveIf(n)] = k[0].e ? { c: k[0].c, e: k[0].e } : k[0].c; });
  return Object.assign(m, cfg().ifoodNomes || {});
}
function kitsIf(out) {
  const K = {}; Object.entries(IFOOD_KITS).forEach(([n, k]) => { K[chaveIf(n)] = k; });
  const novos = [];
  out.itens.forEach(it => {
    const k = K[chaveIf(it.nome || it.texto)];
    if (!k || it.bebCombo) { novos.push(it); return; }
    k.forEach((pt, i) => novos.push(i === 0 ? Object.assign({}, it, { cod: pt.c, esc: pt.e || null, ops: null }) : { texto: P[pt.c].nome + ' (do ' + it.texto + ')', nome: P[pt.c].nome, cod: pt.c, ops: null, esc: pt.e || null }));
  });
  out.itens = novos; return out;
}
// Produto de um nome do iFood: primeiro o nome aprendido, depois o mais parecido do cardápio, depois as bebidas pelas opções
function produtoIf(nome) {
  const v = nomesIf()[chaveIf(nome)]; const ap = v && typeof v === 'object' ? v.c : v;
  if (ap && P[ap]) return { p: P[ap], ops: P[ap].tipo === 'bebida' ? opsDoTexto(P[ap], nome) : null, esc: (v && v.e) || null, aprendido: true };
  const p = melhorProduto(nome); if (p) return { p, ops: p.tipo === 'bebida' ? opsDoTexto(p, nome) : null };
  const b = melhorBebida(nome); if (b) return { p: P[b.cod], ops: b.ops, soBebida: true };
  return null;
}
// Escolha do produto (Base, Qual?) que o nome do iFood já diz: Batata frita → Fritas
function escolhaDoTexto(p, txt) { const n = nomeIf(txt); return ((p.escolha && p.escolha.opcoes) || []).find(o => n.includes(nomeIf(o))) || ((p.escolha && p.escolha.opcoes) || []).find(o => /^frita/.test(nomeIf(o)) && /batata|frita/.test(n)) || null; }
// Para decidir se a linha é um item novo ou um complemento do lanche de cima: bebida achada só pelas opções não conta
const pratoIf = nome => { const r = produtoIf(nome); return r && !r.soBebida ? r.p : null; };
// guarda o código e, no produto com escolha (Fritas ou onions), a escolha feita: { c: 25, e: 'Fritas' }
function aprenderNomeIf(nome, cod, esc) {
  const k = chaveIf(nome); if (k.length < 3 || !P[cod]) return; const v = esc ? { c: cod, e: esc } : cod;
  return DB.mutate('config', 'main', x => { if (!x) return undefined; x.ifoodNomes = Object.assign({}, x.ifoodNomes || {}, { [k]: v }); return x; })
    .then(() => toast('Guardado: da próxima vez, "' + nome + '" já entra como ' + P[cod].nome), e => { console.warn('nome do iFood', e); toast('Não consegui guardar o nome agora'); });
}
let ocr = null;
// Print do iFood (JP, 25/11/2026): primeiro a IA, que devolve o pedido no formato do Gestor; se falhar, o Tesseract
// v22 (JP, 26 e 27/11/2026: "colei o print, leu e depois não aconteceu nada"): a leitura agora tem prazo e aparece na
// tela com contagem regressiva ("Processando… 25 s"). A IA tem até 30 s; se não responder, o leitor do navegador tenta
// por até 60 s; se nada der certo, a tela diz o motivo e o caminho mais rápido (copiar o texto do pedido no gestor).
const comPrazo = (p, ms, msg) => Promise.race([p, new Promise((_, erro) => setTimeout(() => erro(new Error(msg)), ms))]);
let timerSeg = null;
function etapaLeitura(txt, seg) {
  S.ui.lendoIf = { txt, ate: agora() + seg * 1000 }; render();
  if (!timerSeg) timerSeg = setInterval(() => { document.querySelectorAll('[data-seg]').forEach(el => { el.textContent = Math.max(0, Math.ceil((+el.dataset.seg - agora()) / 1000)); }); }, 500);
}
function fimLeitura(erro) { clearInterval(timerSeg); timerSeg = null; S.ui.lendoIf = null; S.ui.erroIf = erro || ''; render(); }
async function lerPrint(arquivo) {
  S.ui.erroIf = ''; let motivo = '';
  etapaLeitura('A IA está lendo o print', 30);
  try { const t = await comPrazo(iaLerIfood(arquivo), 30000, 'a IA passou de 30 s sem responder'); if (/itens no pedido/i.test(t)) etapaLeitura('Pedido lido', 1); if (/itens no pedido/i.test(t)) return '[IA] lido pela IA\n' + t; motivo = 'a IA não achou os itens no print'; console.warn('iFood pela IA sem itens:', t); }
  catch (e) { motivo = String((e && e.message) || e); console.warn('iFood pela IA', e); }
  etapaLeitura('A IA não respondeu (' + motivo + '). Lendo com o leitor do navegador', 60);
  if (!window.Tesseract) await comPrazo(new Promise((ok, erro) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js'; s.onload = ok; s.onerror = () => erro(new Error('sem internet para o leitor')); document.head.appendChild(s); }), 20000, 'o leitor do navegador não carregou');
  const r = await comPrazo(Tesseract.recognize(arquivo, 'por'), 60000, 'o leitor do navegador passou de 60 s');
  return r.data.text;
}
async function lerPrintNaTela(arquivo) {
  try { F.ifoodTxt = await lerPrint(arquivo); fimLeitura(); prepararIfood(F.ifoodTxt); if (!S.ui.ifood || !S.ui.ifood.itens.length) S.ui.erroIf = 'Li o print, mas não achei os itens do pedido.'; render(); }
  catch (e) { fimLeitura('Não consegui ler o print: ' + ((e && e.message) || e) + '.'); }
}
// ---- histórico do iFood (JP, 13/12/2026): "um botão para histórico, para a gente saber o que já foi pedido e
// despachado na noite". Um pedido por linha (os cards da cozinha e do bar juntos), do mais novo ao mais antigo.
function pedidosIfood() {
  const nid = noiteId(), m = {};
  S.cards.filter(c => c.origem === 'ifood' && (!c.noiteId || c.noiteId === nid)).forEach(c => {
    const x = m[c.refId] = m[c.refId] || { k: c.refId, ref: c.ref, marca: c.marca, t: c.criadoEm || c.inicio, as: c.pedidoAs, prev: c.previsao, entrega: c.entrega, cards: [] }; x.cards.push(c);
  });
  return Object.values(m).map(x => { const s = x.cards.map(c => c.despachadoEm).filter(Boolean);
    x.saiu = s.length ? Math.max(...s) : null; x.por = (x.cards.find(c => c.despachadoPor) || {}).despachadoPor || '';
    x.sit = x.saiu ? 'despachado' : x.cards.every(c => c.status === 'feito') ? 'pronto' : 'cozinha'; return x; }).sort((a, b) => b.t - a.t);
}
A.ifHist = () => { assinarVendas(noiteId()); S.ui.ifH = S.ui.ifH || 'todos';
  const ROT = { cozinha: ['Na cozinha', 'aviso'], pronto: ['Pronto, esperando sair', 'cinza'], despachado: ['Despachado', 'ok'] };
  abrirModal({ largo: true, render() {
    const l = pedidosIfood(), n = k => l.filter(x => x.sit === k).length, ver = S.ui.ifH === 'todos' ? l : l.filter(x => x.sit === S.ui.ifH);
    const val = x => { const v = S.vendas.find(y => y.id === 'i' + x.k); return v ? v.total : null; }; const tot = r2(l.reduce((s, x) => s + (val(x) || 0), 0));
    return `<div class="entre"><h2>${ic('history')} iFood nesta noite</h2><button class="bt-ic" data-a="fecharModal">${ic('close')}</button></div>
      <div class="ih-nums"><div><b>${l.length}</b><small>pedido${l.length === 1 ? '' : 's'}</small></div><div><b>${n('despachado')}</b><small>despachado${n('despachado') === 1 ? '' : 's'}</small></div><div><b>${l.length - n('despachado')}</b><small>ainda na casa</small></div><div><b>${R(tot)}</b><small>no preço do cardápio</small></div></div>
      <div class="chips" style="margin:10px 0">${[['todos', 'Todos', l.length], ['cozinha', 'Na cozinha', n('cozinha')], ['pronto', 'Prontos', n('pronto')], ['despachado', 'Despachados', n('despachado')]].map(([k, r, q]) => `<button class="chip ${S.ui.ifH === k ? 'on' : ''}" data-a="ver" data-c="${k}">${r} · ${q}</button>`).join('')}</div>
      ${ver.map(x => { const its = x.cards.flatMap(c => (c.blocos || []).flatMap(b => (b.linhas || []).map(li => li.nome || li.ab))); const v = val(x);
        return `<div class="hd-l"><div class="hd-h"><span class="tag ${ROT[x.sit][1]}">${ROT[x.sit][0]}</span>${x.marca === 'ladob' ? '<span class="tag ladob">Lado B</span>' : ''}<b>${esc(x.ref)}</b><span style="flex:1"></span>${v != null ? `<b>${R(v)}</b>` : ''}</div>
          <div class="sub hd-its">${esc(its.join(' · '))}</div>
          <div class="sub ih-h">${ic('schedule')} pedido às ${esc(x.as || hora(x.t))}${x.prev ? ' · previsto ' + esc(x.prev) : ''}${x.saiu ? ` · <b>saiu às ${hora(x.saiu)}</b>${x.por ? ' por ' + esc(x.por) : ''}` : ''}${x.entrega ? ' · ' + esc(rotEntrega(x.entrega)) : ''}</div>
          ${x.saiu ? `<div class="saido-bts"><button class="bt txt" data-a="saidoVolta" data-k="${esc(x.k)}" data-c="desp">Voltar ao despacho</button></div>` : ''}</div>`; }).join('') || `<div class="vazio">${l.length ? 'Nenhum pedido nesta situação.' : 'Nenhum pedido do iFood nesta noite.'}</div>`}`; },
    ver(d) { S.ui.ifH = d.c; pintarModal(); } }); };
function telaIfood() {
  const it = S.ui.ifood;
  const lendo = S.ui.lendoIf;
  const nIf = pedidosIfood().length;
  let h = `<div class="entre" style="margin-bottom:6px"><h2 style="margin:0">iFood na mesma fila</h2><button class="bt ton" data-a="ifHist">${ic('history')} Histórico da noite${nIf ? ` <span class="badge cinza">${nIf}</span>` : ''}</button></div><p class="sub">Mais rápido: no gestor do iFood, com o pedido aberto e a lista de itens à vista, tecle <b>Win+Shift+S</b>, recorte o painel do pedido (do número até o subtotal) e cole aqui com <b>Ctrl+V</b>. Também vale colar o texto copiado do pedido. Confira o card e mande para a TV.</p>
    <textarea id="ifoodTxt" class="inp" data-f="ifoodTxt" placeholder="Cole o pedido aqui (Ctrl+V)">${esc(F.ifoodTxt || '')}</textarea>
    <div class="linha" style="margin:10px 0"><button class="bt pri" data-a="lerIfood">${ic('auto_fix_high')} Ler o pedido</button>
    <label class="bt">${ic('image')} Escolher print<input type="file" accept="image/*" data-ch="printIfood" style="display:none"></label>
    ${F.ifoodTxt || it || S.ui.erroIf ? `<span style="flex:1"></span><button class="bt txt verm" data-a="ifZerar" title="Limpar o pedido lido e começar outro">${ic('restart_alt')} Zerar</button>` : ''}</div>`;
  if (lendo) h += `<div class="card lendo-if"><span class="giro"></span><div><b>Processando…</b> <span class="seg"><b data-seg="${lendo.ate}">${Math.max(0, Math.ceil((lendo.ate - agora()) / 1000))}</b> s</span><div class="sub">${esc(lendo.txt)}</div></div></div>`;
  if (S.ui.erroIf && !lendo) h += `<div class="card erro-if">${ic('error')}<div><b>${esc(S.ui.erroIf)}</b><div class="sub">O jeito mais rápido e certeiro: no Gestor de Pedidos, abra o pedido, selecione do número até o subtotal, copie (Ctrl+C) e cole aqui (Ctrl+V). O texto é lido na hora, sem IA. Ou lance os itens pela busca.</div></div><button class="bt-ic" data-a="fechaErroIf">${ic('close')}</button></div>`;
  if (it) {
    h += `<div class="card"><div class="linha if-campos"><div class="campo" style="flex:1 1 110px"><label>Nº do pedido</label><input id="ifNum" class="inp" data-f="ifNum" inputmode="numeric" value="${esc(F.ifNum || '')}"></div>
      <div class="campo" style="flex:2 1 160px"><label>Nome do cliente</label><input id="ifNome" class="inp" data-f="ifNome" placeholder="como está no iFood" autocomplete="off" value="${esc(F.ifNome || '')}"></div></div>
      <div class="linha if-campos"><div class="campo" style="flex:1 1 110px"><label>Pedido às</label><input id="ifHora" class="inp" data-f="ifHora" inputmode="numeric" placeholder="20:15" value="${esc(F.ifHora || '')}"></div>
      <div class="campo" style="flex:1 1 110px"><label>Previsão de entrega</label><input id="ifPrev" class="inp" data-f="ifPrev" inputmode="numeric" placeholder="20:55" value="${esc(F.ifPrev || '')}"></div></div>
      <div class="chips" style="margin-bottom:6px"><button class="chip ${it.marca === 'st' ? 'on' : ''}" data-a="ifMarca" data-c="st">Seu Trem</button><button class="chip ${it.marca === 'ladob' ? 'on' : ''}" data-a="ifMarca" data-c="ladob" style="${it.marca === 'ladob' ? 'background:var(--ladob);color:#fff' : ''}">Lado B</button></div>
      <div class="pd-sec">Entrega${it.entrega ? '' : ' <span class="tag aviso">marque uma</span>'}</div><div class="chips" style="margin-bottom:10px">${ENTREGAS_IF.map(([k, l, i]) => `<button class="chip ${it.entrega === k ? 'on' : ''}" data-a="ifEntrega" data-c="${k}">${ic(i)} ${l}</button>`).join('')}</div>
      <div class="itens">${it.itens.map((x, i) => `<div class="item${it.alvo === i ? ' if-alvo' : ''}"><div class="corpo">${x.item ? `<div class="nm">${esc(x.item.nome)}</div>${descItem(x.item).map(l => `<div class="troca">${esc(l)}</div>`).join('')}` : `<div class="nm" style="color:var(--vermelho)">Não reconhecido: ${esc(x.texto)}</div>${it.alvo === i ? `<div class="sub"><b>Busque abaixo qual produto é este.</b> O sistema guarda o nome do iFood para todos os aparelhos.</div>` : `<button class="bt txt if-este" data-a="ifEste" data-i="${i}">${ic('ads_click')} É este… (escolher o produto)</button>`}`}<div class="sub">do iFood: ${esc(x.texto || '')}</div></div><button class="bt-ic" data-a="ifTirar" data-i="${i}">${ic('close')}</button></div>`).join('')}</div>
      <div class="busca" style="margin-top:10px">${ic('search')}<input id="buscaIf" data-f="buscaIf" data-vivo placeholder="${it.alvo != null && it.itens[it.alvo] ? esc('Qual produto é "' + (it.itens[it.alvo].orig || it.itens[it.alvo].texto) + '"?') : 'Acrescentar item (código ou nome)'}" value="${esc(F.buscaIf || '')}" autocomplete="off"></div>
      ${buscar(F.buscaIf).length ? `<div class="resultados">${buscar(F.buscaIf).map(p => `<div class="res" data-a="ifAdd" data-c="${p.cod}"><span class="cod">${p.cod}</span><span class="nm">${esc(p.nome)}</span></div>`).join('')}</div>` : ''}
      <div class="entre" style="margin-top:14px"><span class="sub">Referência pelo cardápio: ${R(subtotal(it.itens.filter(x => x.item).map(x => x.item)))}</span><button class="bt verde grande" data-a="ifConfirmar" ${it.itens.some(x => !x.item) || !it.itens.length || !it.entrega ? 'disabled' : ''}>${ic('check')} Mandar para a TV</button></div></div>`;
  }
  // v30: nomes do iFood que a equipe ensinou com "É este" (dá para esquecer um que ficou errado)
  const apr = Object.entries(cfg().ifoodNomes || {});
  if (apr.length) h += `<details class="if-nomes"><summary>${ic('school')} Nomes do iFood aprendidos (${apr.length})</summary>${apr.map(([k, c]) => `<div class="entre"><span class="sub">${esc(k)} → <b>${esc((x => P[x.c] ? P[x.c].nome + (x.e ? ' · ' + x.e : '') : 'código ' + x.c)(c && typeof c === 'object' ? c : { c }))}</b></span><button class="bt-ic" data-a="ifEsquecer" data-k="${esc(k)}" title="Esquecer">${ic('delete')}</button></div>`).join('')}</details>`;
  return h;
}
function prepararIfood(txt) {
  const r = lerIfood(txt);
  F.ifNum = r.num; F.ifHora = r.hora; F.ifNome = r.cliente || ''; F.ifPrev = r.prev || '';
  if (r.obs.length && r.itens[0]) r.itens[0].obs = [r.itens[0].obs].concat(r.obs).filter(Boolean).join(', ');
  if (!r.itens.length) toast('Não achei itens no texto. Copie o pedido inteiro no gestor (do número até "Pago via iFood") ou lance pela busca.');
  S.ui.erroIf = '';
  S.ui.ifood = {
    // item do Lado B marca o pedido, mesmo que o texto não traga o nome da loja
    marca: r.itens.some(x => P[x.cod] && P[x.cod].marca === 'ladob') ? 'ladob' : r.marca, entrega: r.entrega || null,
    itens: r.itens.map(x => {
      const orig = x.nome || x.texto;
      if (!x.cod) return { texto: x.texto, orig, item: null };
      const p = P[x.cod]; let it;
      if (p.tipo === 'burguer' || p.tipo === 'aperitivo' || p.tipo === 'simples' || p.tipo === 'bebida') {
        const MI = novoMI(p); MI.sel[0].adds = x.adds || []; MI.sel[0].obs = x.obs || ''; MI.obs = x.obs || ''; if (p.precoLivre) MI.preco = p.precoLivre[0];
        if (p.escolha) { MI.escolha = x.esc || escolhaDoTexto(p, orig); if (!MI.escolha) return { texto: x.texto + ' (falta: ' + p.escolha.titulo.toLowerCase() + ')', orig, item: null }; }
        if (p.tipo === 'bebida') { Object.assign(MI.ops, x.ops || {}); const f = faltaBebida(p, MI.ops, MI.mix); if (f.length) return { texto: x.texto + ' (falta: ' + f.join(', ') + ')', orig, item: null }; }
        it = montarItem(MI);
      } else if (p.tipo === 'comboFixo') {
        // combo sem escolhas (Circuito, Lado B): entra direto, com os adicionais no burguer
        const MI = novoMI(p); MI.sel[0].adds = x.adds || []; MI.sel[0].obs = x.obs || ''; it = montarItem(MI);
      } else return { texto: x.texto + ' (combo: lance pela busca para escolher' + (x.bebCombo ? '; bebida do combo: ' + x.bebCombo : '') + ')', orig, item: null };
      return { texto: x.texto, orig, item: it };
    })
  };
  render();
}
A.lerIfood = () => { if (!F.ifoodTxt) { toast('Cole o pedido primeiro'); return; } prepararIfood(F.ifoodTxt); };
CH.printIfood = async el => { const f = el.files[0]; el.value = ''; if (!f) return; return lerPrintNaTela(f); };
A.fechaErroIf = () => { S.ui.erroIf = ''; render(); };
// v24 (JP, 27/11/2026): Zerar limpa o que foi lido para começar outro pedido do zero
A.ifZerar = () => { S.ui.ifood = null; S.ui.erroIf = ''; ['ifoodTxt', 'ifNum', 'ifHora', 'ifNome', 'ifPrev', 'buscaIf'].forEach(k => { F[k] = ''; }); const t = $('#ifoodTxt'); if (t) t.value = ''; render(); };
A.ifEntrega = d => { S.ui.ifood.entrega = d.c; render(); };
document.addEventListener('paste', async e => {
  if (VIEW !== 'base' || S.ui.aba !== 'ifood') return;
  const img = [...(e.clipboardData || {}).items || []].find(i => i.type && i.type.indexOf('image') === 0);
  if (img) { e.preventDefault(); if (S.ui.lendoIf) { toast('Ainda lendo o print anterior…'); return; } return lerPrintNaTela(img.getAsFile()); }
  // Texto colado na caixa do iFood: já lê sozinho (um clique a menos)
  if (e.target && e.target.id === 'ifoodTxt') setTimeout(() => { F.ifoodTxt = e.target.value; if (F.ifoodTxt.trim()) prepararIfood(F.ifoodTxt); }, 0);
});
A.ifMarca = d => { S.ui.ifood.marca = d.c; render(); };
A.ifTirar = d => { const u = S.ui.ifood; u.itens.splice(+d.i, 1); if (u.alvo === +d.i) u.alvo = null; else if (u.alvo > +d.i) u.alvo--; render(); };
// v30 (JP, 29/11/2026): "É este" no item não reconhecido: a busca escolhe o produto, o item é trocado e o nome do iFood
// fica guardado na nuvem (vale para todos os aparelhos a partir do próximo pedido)
A.ifEste = d => { S.ui.ifood.alvo = +d.i; F.buscaIf = ''; render(); const b = $('#buscaIf'); if (b) { b.focus(); b.scrollIntoView({ block: 'center' }); } };
A.ifEsquecer = d => DB.mutate('config', 'main', x => { if (!x || !x.ifoodNomes) return undefined; const m = Object.assign({}, x.ifoodNomes); delete m[d.k]; x.ifoodNomes = m; return x; });
A.ifAdd = d => {
  const p = P[+d.c]; const u = S.ui.ifood; const alvo = u.alvo != null && u.itens[u.alvo] && !u.itens[u.alvo].item ? u.alvo : null;
  const add = it => {
    if (alvo != null) {
      // o mesmo nome repetido no pedido (2x) também se resolve
      const k = chaveIf(u.itens[alvo].orig || u.itens[alvo].texto);
      u.itens.forEach((x, i) => { if (!x.item && chaveIf(x.orig || x.texto) === k) u.itens[i] = { texto: x.texto, orig: x.orig, item: i === alvo ? it : Object.assign(clone(it), { uid: uid() }) }; });
      u.alvo = null; aprenderNomeIf(u.itens[alvo].orig || u.itens[alvo].texto, p.cod, p.escolha && it.partes && it.partes[0] ? it.partes[0].esc || null : null);
    }
    else u.itens.push({ texto: '(lançado)', item: it });
    if (p.marca === 'ladob') u.marca = 'ladob'; F.buscaIf = ''; render();
  };
  // a busca "coca zero" já marca a opção; no "é este", o nome do iFood também ajuda a marcar o sabor
  const q = [F.buscaIf, alvo != null ? u.itens[alvo].orig : ''].filter(Boolean).join(' ');
  if (!precisaModal(p)) add(montarItem(novoMI(p))); else modalItem(p, add, { q });
};
A.ifConfirmar = async () => {
  const it = S.ui.ifood; const itens = it.itens.map(x => x.item);
  let ts = agora();
  // JP, 04/12/2026: o #3174 da Raissa entrou com "pedido 13:30" às 19:16 e o card nasceu com 346 min. A hora do pedido só
  // vale para o relógio do card se for das últimas 2 h; fora disso o tempo conta de agora (a hora lida fica no card para conferir).
  if (/^\d{1,2}:\d{2}$/.test(F.ifHora || '')) { const [hh, mm] = F.ifHora.split(':').map(Number); const d = new Date(); d.setHours(hh, mm, 0, 0); const t = d.getTime(); if (t <= agora() + 60000 && agora() - t <= 2 * 3600000) ts = t; else toast('Hora do pedido ' + F.ifHora + ' fora das últimas 2 h: o tempo do card conta de agora'); }
  if (!it.entrega) { toast('Marque a entrega: pedir moto, moto automática ou retirada'); return; }
  const nome = String(F.ifNome || '').trim().slice(0, 40);
  const prev = /^\d{1,2}:\d{2}$/.test(String(F.ifPrev || '').trim()) ? String(F.ifPrev).trim().padStart(5, '0') : '';
  const ref = (F.ifNum ? '#' + F.ifNum : 'iFood ' + hora(ts)) + (nome ? ' · ' + nome : '');
  const base = { origem: 'ifood', marca: it.marca, entrega: it.entrega, ref, refId: 'if-' + (F.ifNum || uid()), cliente: nome || null, previsao: prev || null, pedidoAs: /^\d{1,2}:\d{2}$/.test(F.ifHora || '') ? F.ifHora.padStart(5, '0') : hora(ts), criadoEm: ts, inicio: ts, ordem: ts };
  const ops = [];
  ['cozinha', 'bar'].forEach(s => { const g = itens.filter(i => temSetor(i, s)); if (g.length) { const c = cardNovo(s, g, base); ops.push({ op: 'set', c: 'cards', id: c.id, data: c }); } });
  ops.push({ op: 'set', c: 'vendas', id: 'i' + base.refId, data: { id: 'i' + base.refId, noiteId: noiteId(), canal: 'ifood', marca: it.marca, ref: 'iFood ' + ref, itens: itens.map(i => ({ cod: i.cod, nome: i.nome, preco: precoItem(i), desc: descItem(i), pt: ptVenda(i) })), subtotal: subtotal(itens), dez: 0, frete: 0, total: subtotal(itens), referencia: true, pagamentos: [{ forma: 'iFood', valor: subtotal(itens) }], abertaEm: ts, fechadaEm: agora(), por: quem() } });
  await DB.batch(ops);
  S.ui.ifood = null; F.ifoodTxt = ''; F.ifNum = ''; F.ifHora = ''; F.ifNome = ''; F.ifPrev = ''; render(); toast('Pedido do iFood na fila');
};

// ================= noite: links, relatório, nova noite =================
// Forma de pagamento curta, do jeito que JP lança as notas à mão (v22, 27/11/2026): 70 pix · 40 c.c · 50 c.d
const formaCurta = f => ({ 'PIX': 'pix', 'Crédito': 'c.c', 'Débito': 'c.d', 'Dinheiro': 'din', 'Voucher': 'voucher' })[f] || (/pix/i.test(f) ? 'pix' : /cr[eé]d|cart/i.test(f) ? 'c.c' : /d[eé]b/i.test(f) ? 'c.d' : String(f || '').toLowerCase());
function pagCurto(v) { const g = {}; (v.pagamentos || []).forEach(p => { const k = formaCurta(p.forma); g[k] = r2((g[k] || 0) + p.valor); }); return Object.entries(g).map(([k, x]) => `${brN(x)} ${k}`).join(' · '); }
function itensAgrupados(itens) { const g = []; (itens || []).forEach(i => { const k = i.nome + '|' + i.preco + '|' + (i.descPct || 0) + '|' + (i.desc || []).join(','); const x = g.find(y => y.k === k); if (x) x.q++; else g.push({ k, q: 1, i }); }); return g; }
// Vendas da noite para as notas (v22, JP 27/11/2026): "as mesas da noite em uma lista com o nome de cada mesa; ao
// clicar, abre a mesa: produtos, valores e como a conta foi paga, exatamente como a mesa passou". JP lança as NFC-e à
// mão no fim do dia, uma a uma, e marca cada nota lançada (fica gravado na conferência da noite).
// ETAPA 3 (JP, 29/11/2026): virou o miolo da caixa "Vendas da noite · notas"; a contagem de notas vai no título da caixa
function notasLancadas(vs) { const notas = (S.conf || {}).notas || {}; const ok = vs.filter(v => !v.cancelado); return { feitas: ok.filter(v => notas[v.id]).length, total: ok.length }; }
function telaVendasNota(vs) {
  const notas = (S.conf || {}).notas || {};
  return `<div class="vendas-nota">${vs.map(v => { const nt = notas[v.id]; const nomes = (v.nomes || []).join(', ');
      return `<button class="vn ${v.cancelado ? 'cancelada' : ''} ${nt ? 'ok' : ''}" data-a="verVenda" data-id="${esc(v.id)}"><span class="vn-h">${hora(v.fechadaEm)}</span>
        <span class="vn-n"><b>${esc(v.ref)}</b><small><span class="tag ${v.canal}">${v.canal === 'salao' ? 'salão' : v.canal}</span>${v.marca === 'ladob' ? ' <span class="tag ladob">Lado B</span>' : ''}${nomes ? ' ' + esc(nomes) : ''}</small></span>
        <span class="vn-v"><b>${R(v.total)}</b><small>${esc(pagCurto(v)) || (v.cancelado ? 'cancelada' : '—')}</small></span><span class="ms vn-ok">${nt ? 'task_alt' : 'chevron_right'}</span></button>`; }).join('') || '<div class="card vazio">Nenhuma venda fechada ainda.</div>'}</div>`;
}
A.verVenda = d => {
  let cur = d.id;
  abrirModal({
    render() {
      const v = S.vendas.find(x => x.id === cur); if (!v) return '<div class="vazio">Venda não encontrada.</div><button class="bt bloco" data-a="fecharModal">OK</button>';
      const lista = S.vendas; const i = lista.indexOf(v); const nt = ((S.conf || {}).notas || {})[v.id];
      return `<div class="entre"><h2 style="margin:0">${esc(v.ref)}</h2><button class="bt-ic" data-a="fecharModal">${ic('close')}</button></div>
        <p class="sub" style="margin:4px 0 10px"><span class="tag ${v.canal}">${v.canal === 'salao' ? 'salão' : v.canal}</span> fechada às ${hora(v.fechadaEm)}${(v.nomes || []).length ? ' · ' + esc(v.nomes.join(', ')) : ''}${v.cancelado ? ' · <b style="color:var(--vermelho)">cancelada</b>' : ''}</p>
        <div class="nota-itens">${itensAgrupados(v.itens).map(g => `<div class="total-linha"><span><b>${g.q}×</b> ${esc(g.i.nome)}${g.i.descPct ? ` <span class="tag desc">−${g.i.descFixo != null ? R(g.i.descFixo) : pctTxt(g.i.descPct)}</span>` : ''}${g.q > 1 ? `<br><span class="sub">${R(g.i.preco)} cada</span>` : ''}${(g.i.desc || []).length ? `<br><span class="sub">${esc(g.i.desc.join(' · '))}</span>` : ''}</span><span>${R(r2(g.i.preco * g.q))}</span></div>`).join('') || '<div class="sub">Sem itens.</div>'}</div>
        <div class="total-linha"><span>Subtotal</span><span>${R(v.subtotal)}</span></div>${v.descConta ? `<div class="total-linha"><span>Desconto na conta</span><span>− ${R(v.descConta)}</span></div>` : ''}<div class="total-linha"><span>10%</span><span>${R(v.dez || 0)}</span></div>${v.frete ? `<div class="total-linha"><span>Frete (fora da nota)</span><span>${R(v.frete)}</span></div>` : ''}
        <div class="total-linha forte"><span>Total da NFC-e</span><span>${R(v.total)}</span></div>
        <div class="secao-t">Como pagou</div>
        ${(v.pagamentos || []).map(p => `<div class="pg-nfce"><span class="pg-f"><b>${esc(p.forma)}</b><small>${esc(formaCurta(p.forma))}</small></span><span class="pg-h">${p.ts ? hora(p.ts) : ''}${p.por ? `<small>${esc(p.por)}</small>` : ''}${p.comprovante ? ` <button class="tag ok" data-a="verComp" data-c="${esc(p.comprovante)}">${ic('receipt')} comprovante</button>` : ''}</span><b class="pg-v">${R(p.valor)}</b></div>`).join('') || '<div class="sub">Sem pagamento registrado.</div>'}
        ${v.cancelado ? '' : `<button class="bt bloco grande ${nt ? 'verde' : 'pri'}" style="margin-top:12px" data-a="notaFeita">${ic(nt ? 'task_alt' : 'receipt_long')} ${nt ? 'Nota lançada' : 'Marcar a nota como lançada'}</button>${nt ? `<p class="sub" style="text-align:center;margin:6px 0 0">marcada por ${esc(nt.por)} às ${hora(nt.em)} · toque de novo para desmarcar</p>` : ''}<div class="linha" style="margin-top:8px"><span class="sub" style="flex:1">Nº da NFC-e (opcional)</span><input id="nnf-${esc(v.id)}" class="inp" style="width:130px" inputmode="numeric" autocomplete="off" data-f="nnf-${esc(v.id)}" data-ch="notaNum" data-id="${esc(v.id)}" placeholder="número" value="${esc(F['nnf-' + v.id] != null ? F['nnf-' + v.id] : ((nt || {}).num || ''))}"></div>`}
        <div class="linha" style="margin-top:12px"><button class="bt" data-a="vizinha" data-c="-1" ${i > 0 ? '' : 'disabled'}>${ic('chevron_left')} Anterior</button><span style="flex:1;text-align:center" class="sub">${i + 1} de ${lista.length}</span><button class="bt" data-a="vizinha" data-c="1" ${i < lista.length - 1 ? '' : 'disabled'}>Próxima ${ic('chevron_right')}</button></div>`;
    },
    vizinha(dd) { const l = S.vendas; const i = l.findIndex(x => x.id === cur) + (+dd.c); if (l[i]) { cur = l[i].id; pintarModal(); } },
    async notaFeita() { const id = cur; await salvarConf(c => { c.notas = c.notas || {}; if (c.notas[id]) delete c.notas[id]; else c.notas[id] = { por: quem(), em: agora() }; }); pintarModal(); }
  });
};
function telaNoite() {
  const n = cfg().noite || {}; const linkG = `${BQ}v=garcom&t=${n.token}`; const linkC = `${BQ}v=cozinha`; const linkD = `${BQ}v=cozinha&painel=despacho`; /* v30 (etapa 3.5): o ?v=conta segue funcionando, já está impresso nas plaquinhas */ const linkB = `${BQ}v=cozinha&painel=bebidas`;
  // v26 (JP, 28/11/2026): "pra ambos os acessos, um botão para abrir link"
  const botoesLink = u => `<div class="linha" style="margin-top:8px"><button class="bt" data-a="copiar" data-c="${esc(u)}">${ic('content_copy')} Copiar</button><button class="bt ton" data-a="abrirLink" data-c="${esc(u)}">${ic('open_in_new')} Abrir link</button></div>`;
  const pc = producao('cozinha').total, pb = producao('bar').total;
  // v41 (JP, 09/12/2026): a lista de compras e as tarefas foram para a aba Projeção e compras
  // v52 (JP, 14/12/2026): "deixa lá os QR codes e links para abrir cada tela individualmente". Uma tela, um aparelho.
  const linkF = `${BQ}v=cozinha&painel=frituras`;
  const tela = (cor, i, nome, onde, u, sub) => `<div class="card tl" style="--c:${cor}"><div class="tl-t"><span class="tl-ic">${ic(i)}</span><div><h3>${nome}</h3><small>${onde}</small></div></div>${u ? `<div class="qr" data-qr="${esc(u)}"></div>` : `<div class="tl-sem">${ic('bedtime')}</div>`}<p class="sub">${sub}</p>${u ? `<div class="copia">${esc(u)}</div>${botoesLink(u)}` : ''}</div>`;
  // v54 (JP, 16/12/2026): aqui fica só o que faz a casa funcionar: abrir e fechar a noite, a produção, a escala do ciclo, como
  // foi a noite e os QR das telas. Vendas, notas, caixa e ranking foram para a Gestão (área Relatórios).
  assinarRank(); guardarRank(S.ui.noiteVer || noiteId()); rankEmDia(); // a contagem da noite se guarda com qualquer pessoa da base
  return `<div class="nt-topo"><div class="card nt-noite">${cartaoNoite()}</div>
    <button class="card prod-card" data-a="verProducao" data-c="ambos"><h3>${ic('task_alt')} Produção da noite</h3><div class="prod-big">${pc + pb}</div><div class="sub">cozinha ${pc} · bar ${pb}</div><span class="bt ton">${ic('list_alt')} Ver item por item</span></button></div>
    ${telaEscalaCiclo()}${telaRelato()}
    <div class="tl-cab"><h2>${ic('devices')} Cada tela no seu aparelho</h2><p class="sub">No tablet, aponte a câmera para o QR, entre com o código pessoal e toque em <b>Tela cheia</b>. O link das telas da cozinha e do bar é sempre o mesmo: salve na tela inicial do tablet e não precisa ler o QR de novo.</p></div>
    <div class="tl-g">
    ${tela('#188038', 'smartphone', 'Garçom', 'celular de cada um', noiteAberta() ? linkG : '', noiteAberta() ? 'Este link muda a cada noite iniciada. Cada um entra com o próprio código.' : 'O link dos garçons nasce quando você toca em Iniciar noite.')}
    ${tela('#202124', 'skillet', 'Chapa', 'TV da cozinha · quem lidera', linkC, 'Todos os pedidos, a demanda da noite e a faixa para pedir à fritadeira e ao despachar o que vai primeiro.')}
    ${tela('#e8710a', 'local_fire_department', 'Fritadeira', 'tablet da fritadeira', linkF, 'Só o que vai para o óleo: os iguais somados e os pedidos na ordem. O que ela marca, a chapa vê na hora.')}
    ${tela('#1a73e8', 'package_2', 'Despachar', 'tablet da saída', linkD, 'O que levar à mesa, o pacote para conferir item por item e o que vem aí.')}
    ${tela('#007b83', 'local_bar', 'Bar', 'tablet do bar', linkB, 'Bebidas e sobremesas, com a hora do doce e o aviso do pacote que só espera a bebida.')}
    </div>
`;
}
// A escala do ciclo (quarta a segunda) para a equipe ver: quem vem, em que função e a que horas. Sem valores. Na terça, a da
// semana que começa amanhã. Quem muda a escala é a Gestão (Funcionários).
function telaEscalaCiclo() {
  const hoje = diaComercial(agora()); const ini = cicloFr(diaDe(hoje).getDay() === 2 ? somaDias(hoje, 1) : hoje); const ds = diasCiclo(ini);
  const sems = [...new Set(ds.map(semDoDia))]; assinarFreelas(sems); const veio = sems.every(s => S.frDocs[s] !== undefined);
  return `<section class="card nt-esc"><div class="entre"><h3>${ic('groups')} Escala do ciclo</h3><span class="sub">${ddmm(ini)} a ${ddmm(ds[5])}</span></div><div class="nt-dias">${ds.map(k => {
    const l = linhasDoDia(k).filter(x => nomeFr(x)).sort((a, b) => String(a.pEnt || '').localeCompare(String(b.pEnt || ''))); const f = extraDia(k).fechado;
    return `<div class="nt-dia ${k === hoje ? 'hoje' : ''} ${k < hoje ? 'passou' : ''}"><div class="nt-d"><b>${DIAS_DOM[diaDe(k).getDay()].slice(0, 3)}</b> ${ddmm(k)}${k === hoje ? '<i>hoje</i>' : ''}</div>${f ? '<p class="sub">Casa fechada</p>' : l.map(x => `<div class="nt-p"><b>${esc(nomeFr(x))}</b><small>${esc(x.det || (ehSocioFr(x) ? 'Sócio' : fnFr(x.funcao)))}${x.extra ? ' · treino' : ''}</small>${x.pEnt ? `<span>${x.pEnt}${x.pSai ? ' às ' + x.pSai : ''}</span>` : ''}</div>`).join('') || `<p class="sub">${veio ? 'Ninguém escalado' : 'Carregando…'}</p>`}</div>`; }).join('')}</div></section>`;
}
// ================= Relatórios (Gestão, v54) =================
function telaRelatorios() {
  if (!S.ui.noiteVer || !(ehNoiteReal(S.ui.noiteVer) || S.ui.noiteVer === 'sem-noite')) S.ui.noiteVer = noiteDoRelatorio();
  assinarVendas(S.ui.noiteVer); assinarConf(S.ui.noiteVer); assinarConsumo(S.ui.noiteVer); assinarRank(); guardarRank(S.ui.noiteVer); rankEmDia();
  if (!podeSensivel()) return avisoGestor('Relatório da noite e conferência do caixa');
  const n = cfg().noite || {}; let h = '';
  const vs = S.vendas; const tot = r2(vs.reduce((s, v) => s + v.total, 0));
  const formas = {}; vs.forEach(v => (v.pagamentos || []).forEach(p => { formas[p.forma] = r2((formas[p.forma] || 0) + p.valor); }));
  const canais = {}; vs.forEach(v => { canais[v.canal] = r2((canais[v.canal] || 0) + v.total); });
  const dez = r2(vs.reduce((s, v) => s + (v.dez || 0), 0));
  const descs = descontosDaNoite(); const totDesc = r2(descs.reduce((s, x) => s + (x.valor || 0), 0));
  // ETAPA 3 (JP, 29/11/2026): "cada demonstrativo coloque como uma caixa retangular que ao clicar se abre as informações,
  // na caixa coloque o título da categoria". Fechadas por padrão; no Imprimir / PDF saem todas abertas.
  const nl = notasLancadas(vs);
  h += `<div class="nao-imprimir rel-topo"><div class="entre" style="flex-wrap:wrap"><h2 style="margin:0">Relatório da noite</h2>
      <select class="inp" style="width:auto;max-width:100%" data-ch="verNoite">${(noiteAberta() ? [n.id] : ['sem-noite']).concat((cfg().noites || []).map(x => x.id)).filter((id, i, a) => id && a.indexOf(id) === i).map(id => `<option ${id === S.ui.noiteVer ? 'selected' : ''} value="${id}">${esc(rotNoiteId(id))}${noiteAberta() && id === n.id ? ' · atual' : ''}</option>`).join('')}</select></div>
      <div class="linha" style="margin-top:8px"><button class="bt" data-a="imprimir">${ic('print')} Imprimir / PDF</button><button class="bt" data-a="csv">${ic('download')} Planilha (CSV)</button><button class="bt" data-a="fiscalExportar" title="Toda terça: a semana de quarta a segunda">${ic('outbox')} Semana para o fiscal</button><button class="bt" data-a="rkDiaAnos">${ic('stacked_line_chart')} Este dia nos anos</button><button class="bt-link" style="margin-left:auto" data-a="relTodas">${REL_CX.every(k => (S.ui.relCx || {})[k]) ? 'fechar todas' : 'abrir todas'}</button></div></div>
    <div class="rel-lista">
    ${telaFecho()}
    ${caixaRel('numeros', 'monitoring', 'Números da noite', `${R(tot)} · ${nl.total} venda${nl.total === 1 ? '' : 's'}`, `<div class="kpis" style="margin:0"><div class="kpi"><div class="v">${R(tot)}</div><div class="l">Total para NFC-e (com 10%)</div></div><div class="kpi"><div class="v">${nl.total}</div><div class="l">Vendas fechadas</div></div><div class="kpi"><div class="v">${R(dez)}</div><div class="l">10% incluído</div></div>${descs.length ? `<div class="kpi" style="border-color:var(--laranja)"><div class="v" style="color:var(--laranja)">−${R(totDesc)}</div><div class="l">${descs.length} desconto${descs.length > 1 ? 's' : ''} nas contas (pelo cardápio)</div></div>` : ''}
      ${Object.entries(canais).map(([k, v]) => `<div class="kpi"><div class="v">${R(v)}</div><div class="l">${k === 'salao' ? 'Salão' : k === 'ifood' ? 'iFood (pelo cardápio)' : 'WhatsApp'}</div></div>`).join('')}
      ${Object.entries(formas).map(([k, v]) => `<div class="kpi"><div class="v">${R(v)}</div><div class="l">${esc(k)}</div></div>`).join('')}</div>
      <p class="sub" style="margin:10px 0 0">iFood entra pelo preço do cardápio (referência); o valor real e as taxas ficam na planilha de Gestão do iFood. O 10% está dentro do total da NFC-e até a contadora responder.</p>`)}
    ${caixaRel('vendas', 'receipt_long', 'Vendas da noite · notas', `<span class="tag ${nl.feitas === nl.total && nl.total ? 'ok' : 'cinza'}">${nl.feitas} de ${nl.total} notas</span>`, telaVendasNota(vs), 'nao-imprimir')}
    ${telaMes()}${telaRanking()}${telaComparativo()}`;
  // a tabela das vendas fica só no papel (Imprimir / PDF); na tela, a lista das vendas acima
  const impressao = `<div class="card so-imprimir" style="overflow-x:auto"><table class="tab"><tr><th>Hora</th><th>Venda</th><th>Itens</th><th class="n">Subtotal</th><th class="n">10%</th><th class="n">Total NFC-e</th><th>Pagamentos</th></tr>
    ${vs.map(v => `<tr><td>${hora(v.fechadaEm)}</td><td><span class="tag ${v.canal}">${v.canal === 'salao' ? 'salão' : v.canal}</span>${v.marca === 'ladob' ? ' <span class="tag ladob">Lado B</span>' : ''}<br>${esc(v.ref)}${v.nomes && v.nomes.length ? '<br><span class="sub">' + esc(v.nomes.join(', ')) + '</span>' : ''}</td>
      <td>${v.itens.map(i => `${esc(i.nome)} <span class="sub">${i.descPct ? `<s>${R(i.cheio)}</s> ` : ''}${R(i.preco)}</span>${i.descPct ? ` <span class="tag desc">−${i.descFixo != null ? R(i.descFixo) : pctTxt(i.descPct)}</span>` : ''}`).join('<br>')}${v.frete ? `<br><span class="sub">frete ${R(v.frete)} (fora da nota)</span>` : ''}${v.descConta ? `<br><span class="tag desc">desconto na conta −${R(v.descConta)}</span>` : ''}</td><td class="n">${R(v.subtotal)}</td><td class="n">${R(v.dez)}</td><td class="n"><b>${R(v.total)}</b></td>
      <td>${(v.pagamentos || []).map(p => `${esc(p.forma)} ${R(p.valor)}`).join('<br>')}${v.comprovante ? '<br><span class="tag ok">comprovante</span>' : ''}</td></tr>`).join('') || '<tr><td colspan="7" class="vazio">Nenhuma venda fechada ainda.</td></tr>'}</table></div>`;
  // v22 (JP, 27/11/2026): as compras ficam só na aba Compras e tarefas; os apontamentos delas vão no CSV da noite
  // ETAPA 3B: no fim da aba, o relatório escrito da noite (JP)
  return h + telaResumoIA() + telaRelConsumo() + telaConferencia() + '</div>' + telaRelato() + impressao;
}
// --- caixas do relatório (ETAPA 3, JP 29/11/2026): título sempre à vista, conteúdo no toque. O que está aberto mora em
// S.ui.relCx (a tela repinta a cada venda nova e a caixa aberta continua aberta). O corpo vai sempre no HTML, escondido,
// para o Imprimir / PDF sair com tudo.
const REL_CX = ['fecho', 'numeros', 'vendas', 'mes', 'ranking', 'comparativo', 'ia', 'consumo', 'garcons', 'pix', 'ocorr', 'regras'];
function caixaRel(k, icone, titulo, resumo, corpo, cls) {
  const ab = !!(S.ui.relCx || {})[k];
  return `<section class="rel-cx ${ab ? 'aberta' : ''} ${cls || ''}"><button class="rel-cx-t" data-a="relCx" data-c="${k}" aria-expanded="${ab}"><span class="ms rel-cx-ic">${icone}</span><span class="rel-cx-nome">${titulo}</span>${resumo ? `<span class="rel-cx-res">${resumo}</span>` : ''}<span class="ms rel-cx-seta">expand_more</span></button><div class="rel-cx-corpo">${corpo}</div></section>`;
}
A.relCx = d => { S.ui.relCx = Object.assign({}, S.ui.relCx); S.ui.relCx[d.c] = !S.ui.relCx[d.c]; render(); };
A.relTodas = () => { const abrir = !REL_CX.every(k => (S.ui.relCx || {})[k]); S.ui.relCx = {}; REL_CX.forEach(k => { S.ui.relCx[k] = abrir; }); render(); };
// linha de lista no lugar das tabelas largas: hora · o que foi (com o detalhe pequeno embaixo) · valor; o toque abre o detalhe
function linhaRel(o) {
  const tag = o.a ? 'button' : 'div';
  return `<${tag} class="rl-i ${o.cls || ''}"${o.a ? ` data-a="${o.a}" data-c="${esc(o.c)}"` : ''}><span class="rl-h">${o.h || ''}</span><span class="rl-n"><b>${o.t}</b>${o.s ? `<small>${o.s}</small>` : ''}</span><span class="rl-v">${o.v || ''}${o.a ? '<span class="ms">chevron_right</span>' : ''}</span></${tag}>`;
}
const linhaDet = (k, v) => v === '' || v == null ? '' : `<div class="total-linha"><span class="sub">${k}</span><span style="text-align:right">${v}</span></div>`;

// ================= evolução do mês (v40, JP 08/12/2026) =================
// "No painel noite, um gráfico da evolução de vendas do mês anterior: vendas por dia, semana, horários, um gráfico
// informativo que indique pontos para testar algo diferente no mês atual." A conta é a dos produtos que a cozinha e o
// bar fizeram (cada peça vendida: no combo, o hambúrguer, as fritas e a bebida contam cada um no seu setor), tirada do
// ranking de cada noite (ranking/<noite>.prod). Novembro começa em 23/11, quando o sistema entrou. O horário é o da
// abertura da mesa (ou da chegada do pedido): é estimativa da hora em que o pedido foi feito.
const COR_COZ = '#1A73E8', COR_BAR = '#12A4AF'; // validadas (dataviz: CVD ΔE 17,5; normal 17,8)
const ymDe = dia => dia.slice(0, 7);
const MESES_L = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const rotMes = ym => MESES_L[+ym.slice(5, 7) - 1] + ' de ' + ym.slice(0, 4);
function mesAntes(ym) { const [y, m] = ym.split('-').map(Number); return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`; }
// semana da casa: de quarta a segunda (terça fechado); a chave é a quarta
function quartaDe(dia) { const [y, m, d] = dia.split('-').map(Number); const dt = new Date(y, m - 1, d, 12); const volta = (dt.getDay() - 3 + 7) % 7; return addDias(dia, -volta); }
// dia -> { coz, bar, h: { hora: [coz, bar] } }, só das noites com a contagem nova (versão 3)
function prodDias() {
  const id = S.ui.noiteVer || noiteId(); const out = {};
  (S.rank || []).filter(r => r.tipo !== 'hist' && r.id !== id).concat([rankDoc(id, S.vendas)]).forEach(r => {
    if (!r.dia || !r.prod || !(r.prod.coz + r.prod.bar)) return;
    const o = out[r.dia] = out[r.dia] || { coz: 0, bar: 0, h: {} }; o.coz += r.prod.coz; o.bar += r.prod.bar;
    Object.entries(r.prod.h || {}).forEach(([h, v]) => { const x = o.h[h] = o.h[h] || [0, 0]; x[0] += +v[0] || 0; x[1] += +v[1] || 0; });
  });
  return out;
}
// barras empilhadas (cozinha embaixo, bar em cima), SVG puro; o rótulo de valor só no maior e no menor
function grafBarras(cols, alt) {
  if (!cols.length) return '<div class="sub">Sem dados.</div>';
  const H = alt || 200, top = 22, base = H - 36, n = cols.length, W = Math.max(560, n * 34), passo = W / n, bw = Math.max(10, Math.min(40, passo * .6));
  const tots = cols.map(c => c.c + c.b), mx = Math.max(1, ...tots), mxI = tots.indexOf(Math.max(...tots));
  const vivos = tots.filter(x => x > 0), mnI = vivos.length > 2 ? tots.indexOf(Math.min(...vivos)) : -1;
  const esc_ = v => (base - top) * v / mx;
  const grade = [.5, 1].map(f => `<line x1="0" x2="${W}" y1="${base - (base - top) * f}" y2="${base - (base - top) * f}" class="gm-grade"/><text x="2" y="${base - (base - top) * f - 3}" class="gm-eixo">${Math.round(mx * f)}</text>`).join('');
  const barras = cols.map((c, i) => {
    const x = i * passo + (passo - bw) / 2, hc = esc_(c.c), hb = esc_(c.b), t = c.c + c.b;
    const yb = base - hc - (hb && hc ? 2 : 0) - hb;
    const topoC = !hb; // o segmento de cima leva a ponta arredondada
    const seg = (y, h, cor, arred) => h <= 0 ? '' : arred ? `<path d="M${x},${y + h}V${y + Math.min(4, h)}Q${x},${y} ${x + Math.min(4, bw / 2)},${y}H${x + bw - Math.min(4, bw / 2)}Q${x + bw},${y} ${x + bw},${y + Math.min(4, h)}V${y + h}Z" fill="${cor}"/>` : `<rect x="${x}" y="${y}" width="${bw}" height="${h}" fill="${cor}"/>`;
    const rot = (i === mxI || i === mnI) && t ? `<text x="${x + bw / 2}" y="${base - hc - hb - (hb && hc ? 2 : 0) - 4}" class="gm-val">${t}</text>` : '';
    return `<g class="gm-col"><title>${c.tip || c.rot}: ${t} produtos · cozinha ${c.c} · bar ${c.b}</title><rect x="${i * passo}" y="0" width="${passo}" height="${H}" fill="transparent"/>${seg(base - hc, hc, COR_COZ, topoC)}${seg(yb, hb, COR_BAR, true)}${rot}<text x="${x + bw / 2}" y="${base + 16}" class="gm-x">${c.rot}</text>${c.sub ? `<text x="${x + bw / 2}" y="${base + 31}" class="gm-x2">${c.sub}</text>` : ''}</g>`;
  }).join('');
  return `<div class="gm-rola"><svg class="gm" viewBox="0 0 ${W} ${H}" style="max-width:${W}px;min-width:${Math.max(360, n * 24)}px" role="img">${grade}<line x1="0" x2="${W}" y1="${base}" y2="${base}" class="gm-base"/>${barras}</svg></div>`;
}
const legendaMes = () => `<div class="gm-leg"><span><i style="background:${COR_COZ}"></i>cozinha</span><span><i style="background:${COR_BAR}"></i>bar (bebidas e doces)</span></div>`;
const DIAS_CASA = [3, 4, 5, 6, 0, 1]; // qua a seg
function telaMes() {
  assinarRank();
  const pd = prodDias(); const hoje = diaComercial(agora()); const ymAtual = ymDe(hoje);
  const ym = S.ui.msMes || mesAntes(ymAtual);
  const dias = Object.keys(pd).filter(d => ymDe(d) === ym).sort();
  const meses = [...new Set(Object.keys(pd).map(ymDe))].sort();
  const ctl = `<div class="rk-ctl">${[...new Set(meses.concat([mesAntes(ymAtual), ymAtual]))].sort().slice(-4).map(m => `<button class="chip ${m === ym ? 'on' : ''}" data-a="msMes" data-c="${m}">${rotMes(m)}${m === ymAtual ? ' (até agora)' : ''}</button>`).join('')}</div>`;
  if (!dias.length) {
    const corpo = ctl + `<p class="sub">Nenhuma noite com a contagem da cozinha e do bar em ${rotMes(ym)}. ${(S.rank || []).length ? 'As noites antigas se recontam sozinhas na próxima abertura da base pelo gestor; se não aparecer, use Montar com as vendas já registradas, no Ranking de vendas.' : ''}</p>`;
    return caixaRel('mes', 'bar_chart', 'Evolução do mês', 'sem dados', corpo, 'nao-imprimir');
  }
  const tot = dias.reduce((s, d) => s + pd[d].coz + pd[d].bar, 0), coz = dias.reduce((s, d) => s + pd[d].coz, 0), bar = tot - coz;
  const media = tot / dias.length;
  const ordem = dias.slice().sort((a, b) => (pd[b].coz + pd[b].bar) - (pd[a].coz + pd[a].bar)); const melhor = ordem[0], pior = ordem[ordem.length - 1];
  // por dia
  const gDia = grafBarras(dias.map(d => ({ rot: d.slice(8, 10), sub: dsemDe(d).slice(0, 3), c: pd[d].coz, b: pd[d].bar, tip: dsemDe(d) + ' ' + diaBR(d) })));
  // por semana (quarta a segunda)
  const sem = {}; dias.forEach(d => { const k = quartaDe(d); const o = sem[k] = sem[k] || { c: 0, b: 0, n: 0 }; o.c += pd[d].coz; o.b += pd[d].bar; o.n++; });
  const gSem = grafBarras(Object.keys(sem).sort().map(k => ({ rot: diaBR(k), sub: sem[k].n + (sem[k].n === 1 ? ' noite' : ' noites'), c: sem[k].c, b: sem[k].b, tip: 'semana de ' + diaBR(k) + ' a ' + diaBR(addDias(k, 5)) })));
  // média por dia da semana
  const dw = {}; dias.forEach(d => { const [y, m, dd] = d.split('-').map(Number); const w = new Date(y, m - 1, dd, 12).getDay(); const o = dw[w] = dw[w] || { c: 0, b: 0, n: 0 }; o.c += pd[d].coz; o.b += pd[d].bar; o.n++; });
  const ws = DIAS_CASA.filter(w => dw[w]);
  const gDw = grafBarras(ws.map(w => ({ rot: DSEM[w], sub: dw[w].n + 'x', c: Math.round(dw[w].c / dw[w].n), b: Math.round(dw[w].b / dw[w].n), tip: 'média de ' + DSEM[w] + ' (' + dw[w].n + ' noites)' })));
  // por horário (de 17 h às 4 h, na ordem da noite)
  const hs = {}; dias.forEach(d => Object.entries(pd[d].h).forEach(([h, v]) => { const x = hs[h] = hs[h] || [0, 0]; x[0] += v[0]; x[1] += v[1]; }));
  const ordH = h => (+h + 24 - 12) % 24; const horas = Object.keys(hs).filter(h => hs[h][0] + hs[h][1]).sort((a, b) => ordH(a) - ordH(b));
  const gH = grafBarras(horas.map(h => ({ rot: h + 'h', c: hs[h][0], b: hs[h][1], tip: 'das ' + h + 'h às ' + ((+h + 1) % 24) + 'h, no mês' })));
  // pontos para testar (ofertas, não ordens: a palavra final é de JP)
  const pts = [];
  if (ws.length >= 3) {
    const med = w => (dw[w].c + dw[w].b) / dw[w].n; const fraco = ws.slice().sort((a, b) => med(a) - med(b))[0], forte = ws.slice().sort((a, b) => med(b) - med(a))[0];
    const pf = Math.round((1 - med(fraco) / media) * 100);
    if (pf >= 15) pts.push(`<b>${DSEM[fraco]}</b> rende ${pf}% abaixo da média das noites (${Math.round(med(fraco))} contra ${Math.round(media)} produtos). Um teste nesse dia: uma ação só dele (prato do dia, combo, divulgação no WhatsApp).`);
    pts.push(`A noite mais forte é <b>${DSEM[forte]}</b> (média de ${Math.round(med(forte))}): equipe e insumos no máximo nela; vale testar o que a deixa forte nas outras.`);
  }
  if (horas.length >= 3) {
    const th = horas.reduce((s, h) => s + hs[h][0] + hs[h][1], 0); const pico = horas.slice().sort((a, b) => (hs[b][0] + hs[b][1]) - (hs[a][0] + hs[a][1]))[0];
    const cedo = horas.filter(h => ordH(h) < ordH('20')).reduce((s, h) => s + hs[h][0] + hs[h][1], 0); const pc = Math.round(cedo / th * 100);
    pts.push(`O pico é entre <b>${pico}h e ${(+pico + 1) % 24}h</b> (${Math.round((hs[pico][0] + hs[pico][1]) / th * 100)}% do mês): chapa e fritadeira reforçadas meia hora antes.`);
    if (pc < 20) pts.push(`Antes das 20h saem só <b>${pc}%</b> dos produtos: um teste para o começo da noite (happy hour, combo até as 20h).`);
  }
  if (coz) { const r = bar / coz; pts.push(r < .8 ? `Saem <b>${n1(r)}</b> bebida ou doce para cada prato: teste o garçom oferecer bebida e sobremesa em todo pedido e compare no mês seguinte.` : `Saem <b>${n1(r)}</b> bebida ou doce para cada prato: a venda casada está boa; acompanhe se mantém.`); }
  if (dias.length >= 8) { const meio = Math.floor(dias.length / 2); const s1 = dias.slice(0, meio), s2 = dias.slice(meio); const m1 = s1.reduce((s, d) => s + pd[d].coz + pd[d].bar, 0) / s1.length, m2 = s2.reduce((s, d) => s + pd[d].coz + pd[d].bar, 0) / s2.length; const p = Math.round((m2 - m1) / m1 * 100); if (Math.abs(p) >= 10) pts.push(`A segunda metade do mês ${p > 0 ? 'cresceu' : 'caiu'} <b>${Math.abs(p)}%</b> sobre a primeira (média por noite). ${p > 0 ? 'O que mudou? Vale manter.' : 'Vale olhar o que mudou nesse período.'}`); }
  pts.push(`A melhor noite foi <b>${dsemDe(melhor)} ${diaBR(melhor)}</b> (${pd[melhor].coz + pd[melhor].bar} produtos) e a mais fraca <b>${dsemDe(pior)} ${diaBR(pior)}</b> (${pd[pior].coz + pd[pior].bar}): o relatório escrito dessas noites diz o que teve de diferente.`);
  const parcial = ym === ymAtual ? ' · mês em andamento' : ym === '2026-11' ? ' · desde 23/11, quando o sistema entrou' : '';
  const corpo = ctl + `<div class="kpis">${kpiRk(tot, `produtos · ${rotMes(ym)}${parcial}`)}${kpiRk(dias.length, 'noites com venda')}${kpiRk(Math.round(media), 'média por noite')}${kpiRk(coz, 'cozinha')}${kpiRk(bar, 'bar (bebidas e doces)')}</div>
    <div class="gm-pontos"><div class="gm-pt-t">${ic('science')} Pontos para testar em ${rotMes(ymAtual)}</div><ul>${pts.map(p => `<li>${p}</li>`).join('')}</ul><div class="sub">Leitura automática dos números: é sugestão; quem decide é você.</div></div>
    ${legendaMes()}
    <div class="secao-t">Por noite</div>${gDia}
    <div class="secao-t">Por semana (quarta a segunda)</div>${gSem}
    <div class="secao-t">Média por dia da semana</div>${gDw}
    <div class="secao-t">Por horário <span class="sub" style="text-transform:none;letter-spacing:0">(estimativa: hora em que a mesa abriu ou o pedido chegou)</span></div>${gH}
    <p class="sub" style="margin:10px 0 0">Conta cada produto que a cozinha e o bar fizeram para as vendas (no combo, cada peça no seu setor; adicionais, cortesias e consumo interno ficam fora). Passe o dedo ou o mouse numa barra para o detalhe.</p>`;
  return caixaRel('mes', 'bar_chart', 'Evolução do mês', `${rotMes(ym)} · ${tot} produtos`, corpo, 'nao-imprimir');
}
A.msMes = d => { S.ui.msMes = d.c; render(); };
// ================= ranking de vendas (ETAPA 3, JP 29/11/2026) e comparativo ano a ano (ETAPA 3B, JP 29/11/2026) =================
// "Ranking de vendas dentro do sistema": guarda, por noite, o que foi vendido, tirado das vendas já registradas (vendas
// canceladas não contam; cada item da conta é uma unidade), em ranking/<noite>, com o dia comercial (a noite que passa da
// meia-noite conta no dia em que começou: recuo de 6 h, como no rk_extrair).
// ETAPA 3B (regra de JP, 29/11/2026): registrar TUDO o que é vendido; duas visões, e a tela diz sempre qual está mostrando:
// · Visão geral: tudo o que é vendido, todas as categorias e canais, por noite, com quantidade e valor; o que vai dentro dos
//   combos e os adicionais aparecem como informação (já estão no preço do item: não somam duas vezes). Consumo interno
//   (coleção consumo) e cortesias (item com desconto de 100%) ficam fora das vendas.
// · Base comparável: só hambúrguer e aperitivo, contados como nas anotações de JP de 2024 a 2026 (grupo SEU TREM). No
//   combo conta cada hambúrguer e aperitivo de dentro; bebida, sobremesa e fritas de acompanhamento não contam.
// O histórico (Documentos\Histórico de vendas\historico-vendas.json, que não vai ao GitHub) entra pelo botão Importar
// histórico, um documento por mês (ranking/hist-AAAA-MM). Num dia com anotação do histórico, vale a anotação.
// Nenhuma noite fica sem registro: a base confere, uma vez por sessão, as noites fechadas sem ranking e as monta
// (rankEmDia), e a Nova noite grava a que fecha (mesmo sem venda).
// Prompt 3A (JP, 03/12/2026): a data da noite é a do lançamento menos 6 horas (o que passa da meia-noite continua na
// noite anterior). Leitura de partida, a confirmar com JP: se mudar, muda só aqui.
const HORAS_RECUO = 6;
const diaComercial = ts => ymd(new Date(ts - HORAS_RECUO * 3600e3));
function addDias(dia, n) { const [y, m, d] = dia.split('-').map(Number); return ymd(new Date(y, m - 1, d + n, 12)); }
function anoAntes(dia, modo) { if (modo === 'semana') return addDias(dia, -364); const [y, m, d] = dia.split('-'); return m === '02' && d === '29' ? `${y - 1}-02-28` : `${y - 1}-${m}-${d}`; }
const diaBR = dia => dia.slice(8, 10) + '/' + dia.slice(5, 7);
const DSEM = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const dsemDe = dia => { const [y, m, d] = dia.split('-').map(Number); return DSEM[new Date(y, m - 1, d, 12).getDay()]; };
const MESES_C = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const n1 = x => String(Math.round(x * 10) / 10).replace('.', ',');
const RK_VERSAO = 4; // v40: a noite guarda também os produtos da cozinha e do bar por hora (prod); v42: a divisão por dia comercial (porDia)
const ehCirc = cod => cod != null && !!P[cod] && /circuito/i.test(P[cod].cat || '');
// O que é cada parte do item (a mesma regra para a venda nova, que já traz as partes, e para a antiga, refeita pelo cardápio)
function classeParte(p) {
  const pr = p.cod != null ? P[p.cod] : null; const nm = p.nome || '';
  if (p.chapa === 'burguer' || (pr && pr.tipo === 'burguer')) return 'burguer';
  if (p.chapa === 'quesadilla' || p.espeto || (pr && pr.tipo === 'aperitivo') || /filezinho|quesadilla|espetinho/i.test(nm)) return 'aperitivo';
  if (p.fritas || /^(fritas|onions?)\b/i.test(nm)) return 'fritas';
  if ((pr && /sobremesa/i.test(pr.cat || '')) || /brownie|sobremesa|alfajor|doce|açaí/i.test(nm)) return 'sobremesa';
  if (p.bebida || p.setor === 'bar') return 'bebida';
  return 'outro';
}
// v40: quem produz cada peça vendida: cozinha (hambúrguer, aperitivo, fritas e o resto da chapa) ou bar (bebida e doce)
function setorPeca(pp) {
  if (pp.k === 'bebida' || pp.k === 'sobremesa') return 'bar';
  if (pp.k === 'burguer' || pp.k === 'aperitivo' || pp.k === 'fritas') return 'coz';
  const pr = pp.c != null ? P[pp.c] : null; if (pr && pr.tipo === 'adicional') return null;
  return pr && pr.setor === 'bar' ? 'bar' : 'coz';
}
const ROT_PARTE = { burguer: 'hambúrguer', aperitivo: 'aperitivo', fritas: 'fritas', sobremesa: 'sobremesa', bebida: 'bebida', outro: 'outro' };
// Partes do item, guardadas na venda (v27): { n: nome, k: classe, c: código, a: códigos dos adicionais, x: extra }
function ptVenda(i) {
  return (i.partes || []).map(p => { const o = { n: p.nome || '', k: classeParte(p) }; if (p.cod != null) o.c = p.cod; const a = (p.adds || []).map(x => x.cod).filter(x => x != null); if (a.length) o.a = a; if (p.extra) o.x = 1; return o; });
}
// Venda antiga (sem as partes): refeita pelo cardápio e pelas linhas do detalhe ("+ Cheddar", "Fritas (combo)")
function addsDoTexto(desc) {
  const out = []; const ads = Object.values(P).filter(x => x.tipo === 'adicional');
  (desc || []).forEach(l => { const re = /(?:^|[(,]\s?)\+ ([^,()]+)/g; let m; while ((m = re.exec(l))) { const nm = m[1].trim(); const ad = ads.find(a => norm(a.nome) === norm(nm)); out.push(ad ? ad.cod : nm); } });
  return out;
}
function ptLegado(i) {
  const pr = i.cod != null ? P[i.cod] : null; const desc = (i.desc || []).filter(l => !/^desconto de /.test(l));
  const nomeDe = l => /^Fritas \(combo\)/.test(l) ? 'Fritas (combo)' : l.split(' (')[0].trim();
  const adds = addsDoTexto(desc); const comA = o => adds.length ? Object.assign(o, { a: adds }) : o;
  if (!pr) return [{ n: i.nome || '', k: classeParte({ nome: i.nome }) }];
  if (pr.tipo === 'burguer' || pr.tipo === 'comboBurguer') {
    const bNome = pr.tipo === 'burguer' ? pr.nome : String(i.nome || '').split(' + ')[0];
    const b = pr.tipo === 'burguer' ? pr : Object.values(P).find(x => x.tipo === 'burguer' && x.nome === bNome);
    const out = [comA(Object.assign({ n: bNome, k: 'burguer' }, b ? { c: b.cod } : {}))];
    if (pr.tipo === 'comboBurguer' || / \+ combo/.test(i.nome || '')) desc.slice(1).forEach(l => out.push({ n: nomeDe(l), k: classeParte({ nome: nomeDe(l), setor: 'bar' }) }));
    return out;
  }
  if (pr.tipo === 'comboMesa') {
    const K = { burguer: 'burguer', quesadilla: 'aperitivo', espeto: 'aperitivo', sobremesaFamilia: 'sobremesa' }; const varias = pr.partes.length > 1;
    const out = pr.partes.map((d, k) => ({ n: varias && desc[k] ? nomeDe(desc[k]) : (varias ? d.t : i.nome || d.t), k: K[d.t] || 'outro' }));
    const ex = /\+ (\d+) hamb/.exec(i.nome || ''); for (let k = 0; k < (ex ? +ex[1] : 0); k++) { const l = desc[pr.partes.length + k]; out.push({ n: l ? nomeDe(l) : 'Hambúrguer extra', k: 'burguer', x: 1 }); }
    return out;
  }
  if (pr.tipo === 'comboFixo') return pr.fixas.map(x => { const o = { n: x.nome, k: classeParte(x) }; if (x.cod != null) o.c = x.cod; if (x.burguer) comA(o); return o; });
  return [comA({ c: pr.cod, n: pr.nome, k: classeParte({ cod: pr.cod, nome: pr.nome, setor: pr.setor, fritas: pr.fritas }) })];
}
const pecasDoItem = i => Array.isArray(i.pt) && i.pt.length ? i.pt : ptLegado(i);
function contarVendas(vs) {
  const m = {}, dentro = {}, adds = {}, circ = {}, cats = {}; const base = { burguer: 0, aperitivo: 0, q: 0, circ: 0 }; let q = 0, v = 0, n = 0, cort = 0;
  const prod = { coz: 0, bar: 0, h: {} }; // v40: produtos da cozinha e do bar, por hora (gráficos do mês)
  vs.filter(x => !x.cancelado).forEach(x => { n++; const canal = x.canal || 'outro';
    const hh = String(new Date(x.abertaEm || x.criadoEm || x.fechadaEm || 0).getHours()); const ph = prod.h[hh] = prod.h[hh] || [0, 0];
    (x.itens || []).forEach(i => {
      const p = +i.preco || 0;
      if (p <= 0 && (i.descPct >= 100 || i.descFixo > 0)) { cort++; return; } // cortesia dada na conta: fora das vendas
      const pr = i.cod != null ? P[i.cod] : null; const cat = (pr && pr.cat) || 'Outros'; const ci = ehCirc(i.cod);
      const o = m[i.nome] = m[i.nome] || { n: i.nome, cat, q: 0, v: 0, c: {} }; o.q++; o.v = r2(o.v + p); o.c[canal] = (o.c[canal] || 0) + 1; q++; v = r2(v + p);
      const ct = cats[cat] = cats[cat] || { q: 0, v: 0 }; ct.q++; ct.v = r2(ct.v + p);
      if (ci) { const z = circ[i.nome] = circ[i.nome] || { n: i.nome, q: 0, v: 0 }; z.q++; z.v = r2(z.v + p); }
      const pt = pecasDoItem(i);
      pt.forEach(pp => {
        const sb = setorPeca(pp); if (sb) { prod[sb]++; ph[sb === 'coz' ? 0 : 1]++; }
        if (pp.k === 'burguer' || pp.k === 'aperitivo') { base[pp.k]++; base.q++; if (ci || ehCirc(pp.c)) base.circ++; }
        if (pt.length > 1) { const k = pp.n + '|' + pp.k; const d = dentro[k] = dentro[k] || { n: pp.n, k: pp.k, q: 0 }; d.q++; }
        (pp.a || []).forEach(a => { const ad = typeof a === 'number' ? P[a] : null; const nm = ad ? ad.nome : String(a); const z = adds[nm] = adds[nm] || { n: nm, q: 0, v: 0 }; z.q++; z.v = r2(z.v + (ad ? +ad.preco || 0 : 0)); });
      });
    }); });
  const ord = o => Object.values(o).sort((a, b) => b.q - a.q || String(a.n).localeCompare(String(b.n)));
  return { itens: ord(m), dentro: ord(dentro), adds: ord(adds), circ: ord(circ), cats, base, q, v, vendas: n, cortesias: cort, prod };
}
// Parte 2.4 (regra de JP, 10/12/2026): a venda conta no dia comercial em que a mesa abriu (e quase sempre fechou); a mesa
// que passa da meia-noite conta no dia em que abriu (o recuo de HORAS_RECUO resolve). A hora da NFC-e não serve (JP lança
// as notas à mão, no fim do expediente ou dias depois). Uma noite que não foi virada e cobriu dois dias guarda cada dia à
// parte em porDia (vendas, produtos, peças dos combos e adicionais): a projeção usa os dias, não a noite.
const diaDaVenda = x => { const t = x.abertaEm || x.criadoEm || x.fechadaEm; return t ? diaComercial(t) : ''; };
function porDiaDe(vs) {
  const g = {}; vs.filter(x => !x.cancelado).forEach(x => { const d = diaDaVenda(x); if (d) (g[d] = g[d] || []).push(x); });
  const o = {}; Object.entries(g).forEach(([d, l]) => { const c = contarVendas(l); o[d] = { vendas: c.vendas, itens: c.itens.map(i => ({ n: i.n, q: i.q })), dentro: c.dentro.map(i => ({ n: i.n, k: i.k, q: i.q })), adds: c.adds.map(i => ({ n: i.n, q: i.q })) }; });
  return o;
}
function rankDoc(id, vs) { const da = vs.filter(v => v.noiteId === id); return Object.assign({ noiteId: id, dia: diaComercial(inicioDaNoite(id)), em: agora(), por: S.eu ? quem() : 'sistema', versao: RK_VERSAO }, contarVendas(da), { porDia: porDiaDe(da) }); }
// assinatura só com texto e números (a nuvem devolve os mapas em outra ordem; comparar objetos regravaria sem parar)
const sigRank = d => d ? [d.versao || 1, d.vendas, d.dia, (d.itens || []).map(i => i.n + ':' + i.q + ':' + i.v).join(','), d.base ? d.base.q + ':' + d.base.circ : '', (d.adds || []).map(i => i.n + ':' + i.q).join(','), (d.dentro || []).map(i => i.n + ':' + i.q).join(','), d.prod ? d.prod.coz + ':' + d.prod.bar : '', Object.keys(d.porDia || {}).sort().map(k => k + ':' + (d.porDia[k].vendas || 0)).join(',')].join('|') : '';
let rankOff = null, rankTimer = null, rankChecado = false; S.rank = undefined;
function assinarRank() { if (rankOff) return; rankOff = DB.listen('ranking', a => { S.rank = a; renderDados(); }); }
// grava a contagem da noite em tela se ela mudou (espera 2,5 s: várias vendas seguidas viram uma gravação só)
function guardarRank(id) {
  if (S.rank === undefined || vendasNoite !== id || !S.eu) return;
  const muda = () => { const d = rankDoc(id, S.vendas); const salvo = S.rank.find(r => r.id === id); return d.vendas && sigRank(d) !== sigRank(salvo) ? d : null; };
  if (!muda()) return;
  clearTimeout(rankTimer); rankTimer = setTimeout(() => { const d = muda(); if (d) Promise.resolve(DB.set('ranking', id, d)).catch(e => console.warn('ranking', e)); }, 2500);
}
// Nenhuma noite sem registro (ETAPA 3B): uma vez por sessão da base, monta as noites fechadas sem ranking (ou da versão antiga)
async function rankEmDia() {
  assinarRank(); if (rankChecado || S.rank === undefined || !S.cfg || !S.eu) return; rankChecado = true;
  const tem = {}; S.rank.forEach(r => { tem[r.id] = r; });
  const ids = (cfg().noites || []).map(x => x.id).filter((id, i, a) => id && id !== 'sem-noite' && a.indexOf(id) === i && !(tem[id] && tem[id].versao >= RK_VERSAO));
  for (const id of ids) { try { const vs = await lerUmaVez('vendas', ['noiteId', id]); await DB.set('ranking', id, rankDoc(id, vs)); } catch (e) { console.warn('ranking', id, e); } }
}
// --- somar noites: acumulado com mapas (produtos, dentro dos combos, adicionais, circuito, categorias e a base)
const novoAcum = () => ({ m: {}, dentro: {}, adds: {}, circ: {}, cats: {}, base: null, q: 0, v: 0, vendas: 0, dias: 0 });
function somaLista(alvo, lista, chave) { (lista || []).forEach(i => { const k = chave ? chave(i) : i.n; const o = alvo[k] = alvo[k] || Object.assign({}, i, { q: 0, v: 0, c: {} }); o.q += i.q || 0; o.v = r2((o.v || 0) + (i.v || 0)); Object.entries(i.c || {}).forEach(([c, x]) => { o.c[c] = (o.c[c] || 0) + x; }); }); }
function acumular(a, r) {
  const L = x => Array.isArray(x) ? x : Object.values(x || {});
  a.q += r.q || 0; a.v = r2(a.v + (r.v || 0)); a.vendas += r.vendas || 0;
  somaLista(a.m, L(r.itens || r.m)); somaLista(a.dentro, L(r.dentro), i => i.n + '|' + i.k); somaLista(a.adds, L(r.adds)); somaLista(a.circ, L(r.circ));
  Object.entries(r.cats || {}).forEach(([k, x]) => { const o = a.cats[k] = a.cats[k] || { q: 0, v: 0 }; o.q += x.q || 0; o.v = r2(o.v + (x.v || 0)); });
  if (r.base) { const b = a.base = a.base || { burguer: 0, aperitivo: 0, q: 0, circ: 0 }; ['burguer', 'aperitivo', 'q', 'circ'].forEach(k => { b[k] += r.base[k] || 0; }); }
}
// dia -> acumulado do sistema (a noite em tela entra ao vivo, por cima do que estiver guardado)
function rankDias() {
  const id = S.ui.noiteVer || noiteId(); const dias = {};
  (S.rank || []).filter(r => r.id !== id && r.tipo !== 'hist').concat([rankDoc(id, S.vendas)]).forEach(r => { if (!r.dia || !r.vendas) return; acumular(dias[r.dia] = dias[r.dia] || novoAcum(), r); });
  return dias;
}
function juntarPeriodo(dias, fim, n) { const out = novoAcum(); for (let i = 0; i < n; i++) { const d = dias[addDias(fim, -i)]; if (!d) continue; out.dias++; acumular(out, d); } return out; }
// anotações do histórico importado: dia -> { q, circ, nota }
let histCache = { ref: null, m: {} };
function histNoites() { if (histCache.ref === S.rank) return histCache.m; const m = {}; (S.rank || []).filter(r => r.tipo === 'hist').forEach(r => (r.noites || []).forEach(n => { m[n.dia] = n; })); histCache = { ref: S.rank, m }; return m; }
// base comparável de um dia: a anotação do histórico vale; sem ela, a contagem do sistema
function baseDia(dia, dias) {
  const h = histNoites()[dia]; if (h) return { q: +h.q || 0, circ: +h.circ || 0, nota: h.nota || '', fonte: 'histórico' };
  const d = dias[dia]; if (d && d.base) return { q: d.base.q, circ: d.base.circ, b: d.base.burguer, a: d.base.aperitivo, fonte: 'sistema' };
  return null;
}
function juntarBase(dias, fim, n) { const o = { q: 0, circ: 0, b: 0, a: 0, noites: 0, split: true }; for (let i = 0; i < n; i++) { const b = baseDia(addDias(fim, -i), dias); if (!b) continue; o.noites++; o.q += b.q; o.circ += b.circ; if (b.b != null) { o.b += b.b; o.a += b.a; } else o.split = false; } return o; }
function rankContexto() {
  const id = S.ui.noiteVer || noiteId(); const dias = rankDias(); const fim = diaComercial(inicioDaNoite(id));
  const per = +S.ui.rkPer || 1; const cmp = S.ui.rkCmp || 'data'; const fimAnt = anoAntes(fim, cmp);
  return { dias, fim, per, cmp, fimAnt, atual: juntarPeriodo(dias, fim, per), antes: juntarPeriodo(dias, fimAnt, per) };
}
const rotPeriodo = (fim, per) => per === 1 ? 'noite de ' + diaBR(fim) : diaBR(addDias(fim, -(per - 1))) + ' a ' + diaBR(fim);
function deltaRank(q, qa, temAnt) {
  if (!temAnt) return '';
  if (!qa) return '<span class="rk-d sobe">novo</span>';
  const d = q - qa; return `<span class="rk-d ${d > 0 ? 'sobe' : d < 0 ? 'desce' : 'igual'}">${d > 0 ? '+' + d : d < 0 ? '−' + Math.abs(d) : '='} vs ${qa}</span>`;
}
const pctTag = (a, b) => { if (!b) return ''; const p = Math.round((a - b) / b * 100); return ` <b style="color:var(${p >= 0 ? '--verde' : '--vermelho'})">${p >= 0 ? '+' : '−'}${Math.abs(p)}%</b>`; };
function chipUi(k, v, rot, def) { return `<button class="chip ${String(S.ui[k] == null ? def : S.ui[k]) === String(v) ? 'on' : ''}" data-a="rkOp" data-k="${k}" data-c="${v}">${rot}</button>`; }
const VISAO = { geral: ['Visão geral', 'tudo o que é vendido, em todas as categorias e canais (consumo interno e cortesias ficam fora)'], base: ['Base comparável', 'só hambúrguer e aperitivo, contados como nas anotações de 2024 a 2026 (no combo, cada hambúrguer e aperitivo de dentro)'] };
function chipsVisao() {
  const v = S.ui.rkVisao || 'geral';
  return `<div class="rk-ctl">${chipUi('rkVisao', 'geral', VISAO.geral[0], 'geral')}${chipUi('rkVisao', 'base', VISAO.base[0], 'geral')}</div>
    <div class="rk-mostra">${ic(v === 'base' ? 'compare_arrows' : 'storefront')}<span>Mostrando: <b>${VISAO[v][0]}</b>, ${VISAO[v][1]}.</span></div>`;
}
const kpiRk = (v, l, extra) => `<div class="kpi"><div class="v">${v}</div><div class="l">${l}${extra || ''}</div></div>`;
function telaRanking() {
  assinarRank(); const id = S.ui.noiteVer || noiteId(); guardarRank(id);
  const visao = S.ui.rkVisao || 'geral'; const x = rankContexto(); const { atual, antes, per, cmp, fim, fimAnt } = x; const anoA = fimAnt.slice(0, 4);
  const ctl = chipsVisao() + `<div class="rk-ctl">${chipUi('rkPer', 1, 'Noite', 1)}${chipUi('rkPer', 7, '7 dias', 1)}${chipUi('rkPer', 30, '30 dias', 1)}<span class="sep-v"></span>${chipUi('rkCmp', 'data', 'mesma data', 'data')}${chipUi('rkCmp', 'semana', 'mesmo dia da semana', 'data')}</div>`;
  const rodape = `<div class="linha" style="margin-top:12px"><button class="bt" data-a="rkMontar" ${S.ui.rkMontando ? 'disabled' : ''}>${ic('history')} ${S.ui.rkMontando ? 'Montando… ' + S.ui.rkMontando : 'Montar com as vendas já registradas'}</button><span class="sub">${(S.rank || []).filter(r => r.tipo !== 'hist').length} noites guardadas</span></div>`;
  let corpo, resumo;
  if (visao === 'base') {
    const a = juntarBase(x.dias, fim, per), b = juntarBase(x.dias, fimAnt, per);
    const linhas = []; if (per > 1) for (let i = 0; i < per; i++) { const dia = addDias(fim, -i); const da = anoAntes(dia, cmp); const ba = baseDia(dia, x.dias), bb = baseDia(da, x.dias); if (ba || bb) linhas.push({ dia, da, ba, bb }); }
    const mx = Math.max(1, ...linhas.map(l => Math.max(l.ba ? l.ba.q : 0, l.bb ? l.bb.q : 0)));
    corpo = ctl + `<div class="kpis">${kpiRk(a.q, `hambúrgueres e aperitivos · ${rotPeriodo(fim, per)}${a.noites > 1 ? ` · ${a.noites} noites` : ''}`)}${a.noites && a.split ? kpiRk(a.b, 'hambúrgueres') + kpiRk(a.a, 'aperitivos') : ''}${kpiRk(a.circ, 'do circuito (já dentro do total)')}${b.noites ? kpiRk(b.q, `${anoA} · ${rotPeriodo(fimAnt, per)}`, pctTag(a.q, b.q)) : ''}</div>
      ${!a.noites ? '<div class="vazio sub" style="padding:8px 0">Nenhuma noite registrada neste período.</div>' : ''}
      ${!b.noites ? `<p class="sub">Sem registro em ${anoA} (${rotPeriodo(fimAnt, per)}) para comparar${Object.keys(histNoites()).length ? '' : ': importe o histórico em Comparativo ano a ano'}.</p>` : ''}
      ${linhas.length ? `<div class="rk-leg"><span><i></i>${fim.slice(0, 4)}</span><span><i class="ant"></i>${anoA}</span></div><div class="rk">${linhas.map(l => `<div class="rk-l" style="cursor:default"><span class="rk-pos" style="width:auto;padding:0 6px;border-radius:8px;font-size:11px">${dsemDe(l.dia)}</span><span class="rk-mid"><span class="rk-nome">${diaBR(l.dia)}${l.bb ? ` <span class="sub">· ${anoA}: ${diaBR(l.da)} ${l.bb.q}</span>` : ''}</span><span class="rk-b" style="width:${l.ba ? Math.max(2, l.ba.q / mx * 100) : 0}%"></span><span class="rk-b ant" style="width:${l.bb ? Math.max(2, l.bb.q / mx * 100) : 0}%"></span></span><span class="rk-q"><b>${l.ba ? l.ba.q : '—'}</b>${l.ba && l.bb ? deltaRank(l.ba.q, l.bb.q, true) : ''}</span></div>`).join('')}</div>` : ''}
      <p class="sub" style="margin:10px 0 0">Em dia com anotação do histórico, vale a anotação de JP; nos outros, a contagem do sistema pelas vendas.</p>`;
    resumo = `${a.q} na base`;
  } else {
    const temAnt = antes.dias > 0;
    const lista = Object.values(atual.m).sort((a, b) => b.q - a.q || b.v - a.v || a.n.localeCompare(b.n));
    const max = Math.max(1, ...lista.map(p => Math.max(p.q, ((antes.m[p.n] || {}).q) || 0)));
    const mostra = S.ui.rkTodos ? lista : lista.slice(0, 10);
    const cats = Object.entries(atual.cats).sort((a, b) => b[1].v - a[1].v);
    const dentro = Object.values(atual.dentro).sort((a, b) => b.q - a.q); const adds = Object.values(atual.adds).sort((a, b) => b.q - a.q);
    corpo = ctl + `<div class="rk-sum"><div><b>${atual.q}</b> itens · <b>${R(atual.v)}</b> · ${atual.vendas} venda${atual.vendas === 1 ? '' : 's'} · ${rotPeriodo(fim, per)}</div>
      <div class="sub">${temAnt ? `${anoA} (${rotPeriodo(fimAnt, per)}): ${antes.q} itens · ${R(antes.v)}${pctTag(atual.q, antes.q)}` : `Sem vendas do sistema em ${anoA} (${rotPeriodo(fimAnt, per)}): a visão geral começa agora; para comparar com 2024 a 2026, use a Base comparável.`}</div></div>
      ${lista.length ? `<div class="rk-leg"><span><i></i>${per === 1 ? 'esta noite' : 'este período'}</span>${temAnt ? `<span><i class="ant"></i>${anoA}</span>` : ''}<span>toque no produto para o detalhe</span></div>
      <div class="rk">${mostra.map((p, i) => { const qa = (antes.m[p.n] || {}).q || 0;
        return `<button class="rk-l" data-a="rkProd" data-c="${esc(p.n)}"><span class="rk-pos">${i + 1}</span><span class="rk-mid"><span class="rk-nome">${esc(p.n)}</span><span class="rk-b" style="width:${Math.max(2, p.q / max * 100)}%"></span>${temAnt ? `<span class="rk-b ant" style="width:${qa ? Math.max(2, qa / max * 100) : 0}%"></span>` : ''}</span><span class="rk-q"><b>${p.q}</b>${deltaRank(p.q, qa, temAnt)}</span></button>`; }).join('')}</div>
      ${lista.length > 10 ? `<button class="bt" style="margin-top:8px" data-a="rkTodos">${S.ui.rkTodos ? 'Ver só os 10 primeiros' : `Ver todos os ${lista.length} produtos`}</button>` : ''}` : '<div class="vazio sub" style="padding:12px 0">Nenhuma venda neste período.</div>'}
      ${cats.length ? `<div class="secao-t">Por categoria</div><div class="rl">${cats.map(([k, c]) => linhaRel({ t: esc(k), s: Math.round(c.v / (atual.v || 1) * 100) + '% do valor', v: `<span><b>${c.q}</b>&nbsp;· ${R(c.v)}</span>` })).join('')}</div>` : ''}
      ${dentro.length ? `<div class="secao-t">Dentro dos combos (informação)</div><div class="rl">${dentro.map(d => linhaRel({ t: esc(d.n), s: `<span class="tag cinza">${ROT_PARTE[d.k] || d.k}</span>`, v: `<b>${d.q}</b>` })).join('')}</div><p class="sub" style="margin:6px 0 0">Já estão no valor dos combos: não somam de novo.</p>` : ''}
      ${adds.length ? `<div class="secao-t">Adicionais (informação)</div><div class="rl">${adds.map(d => linhaRel({ t: esc(d.n), v: `<span><b>${d.q}</b>${d.v ? '&nbsp;· ' + R(d.v) : ''}</span>` })).join('')}</div><p class="sub" style="margin:6px 0 0">Já estão no preço dos itens: não somam de novo.</p>` : ''}`;
    resumo = lista.length ? `1º ${esc(lista[0].n)}` : 'sem vendas';
  }
  corpo += `<div class="prod-info" style="margin-top:12px">${ic('radar')}<span><b>No radar</b>: calendário comercial, datas especiais, jogos e eventos. Por enquanto, escreva-os no Relatório escrito da noite, no fim desta aba: aparecem no gráfico deste dia em todos os anos.</span></div>` + rodape;
  return caixaRel('ranking', 'leaderboard', 'Ranking de vendas', resumo, corpo, 'nao-imprimir');
}
A.rkOp = d => { S.ui[d.k] = d.k === 'rkPer' ? +d.c : d.c; render(); };
A.rkTodos = () => { S.ui.rkTodos = !S.ui.rkTodos; render(); };
A.rkMontar = async () => {
  const ids = [noiteId()].concat((cfg().noites || []).map(x => x.id)).filter((y, i, a) => y && y !== 'sem-noite' && a.indexOf(y) === i);
  let k = 0, n = 0; S.ui.rkMontando = '0 de ' + ids.length; render();
  try {
    for (const id of ids) {
      const vs = await lerUmaVez('vendas', ['noiteId', id]).catch(() => []); k++;
      const d = rankDoc(id, vs); if (d.vendas) n++; if (d.vendas || id !== noiteId()) await DB.set('ranking', id, d);
      S.ui.rkMontando = k + ' de ' + ids.length; render();
    }
  } finally { S.ui.rkMontando = null; render(); }
  toast(n ? `Ranking montado: ${n} noite${n > 1 ? 's' : ''} com vendas` : 'Nenhuma venda registrada nas noites guardadas');
};
A.rkProd = d => {
  const nome = d.c;
  abrirModal({ render() {
    const x = rankContexto(); const p = x.atual.m[nome] || { q: 0, v: 0, c: {} }; const pa = x.antes.m[nome]; const temAnt = x.antes.dias > 0;
    const serie = []; for (let i = 13; i >= 0; i--) { const dia = addDias(x.fim, -i); const dd = x.dias[dia]; serie.push({ dia, q: dd && dd.m[nome] ? dd.m[nome].q : 0 }); }
    const mx = Math.max(1, ...serie.map(s => s.q)); const canal = { salao: 'Salão', whatsapp: 'WhatsApp', ifood: 'iFood' };
    return `<div class="entre"><h2 style="margin:0">${esc(nome)}</h2><button class="bt-ic" data-a="fecharModal">${ic('close')}</button></div>
      <p class="sub" style="margin:4px 0 10px">Visão geral · ${rotPeriodo(x.fim, x.per)}${p.cat ? ' · ' + esc(p.cat) : ''}</p>
      <div class="kpis"><div class="kpi"><div class="v">${p.q}</div><div class="l">vendidos</div></div><div class="kpi"><div class="v">${R(p.v)}</div><div class="l">pelo preço da conta</div></div>${temAnt ? `<div class="kpi"><div class="v">${pa ? pa.q : 0}</div><div class="l">${x.fimAnt.slice(0, 4)} · ${rotPeriodo(x.fimAnt, x.per)}</div></div>` : ''}</div>
      ${Object.keys(p.c).length ? `<div class="secao-t">Por canal</div>${Object.entries(p.c).sort((a, b) => b[1] - a[1]).map(([k, q]) => linhaDet(canal[k] || k, `<b>${q}</b>`)).join('')}` : ''}
      <div class="secao-t">Últimos 14 dias</div><div class="rk-serie">${serie.map(s => `<span class="${s.q ? '' : 'zero'}" style="height:${s.q ? Math.max(6, s.q / mx * 100) : 3}%" title="${diaBR(s.dia)}: ${s.q}"></span>`).join('')}</div>
      <div class="entre sub" style="font-size:12px"><span>${diaBR(serie[0].dia)}</span><span>${diaBR(x.fim)}</span></div>`; } });
};
// --- comparativo ano a ano (ETAPA 3B): importar o histórico, este dia em todos os anos, meses lado a lado, circuito por noite
function telaComparativo() {
  assinarRank(); assinarRelatos();
  const visao = S.ui.rkVisao || 'geral'; const h = histNoites(); const ds = Object.keys(h).sort(); const docs = (S.rank || []).filter(r => r.tipo === 'hist').sort((a, b) => (b.em || 0) - (a.em || 0));
  const imp = podeSensivel() ? `<label class="bt">${ic('upload_file')} Importar histórico<input type="file" accept=".json,application/json" data-ch="histArquivo" style="display:none"></label>` : '';
  const status = ds.length ? `Histórico: ${ds.length} noites, de ${diaBR(ds[0])}/${ds[0].slice(0, 4)} a ${diaBR(ds[ds.length - 1])}/${ds[ds.length - 1].slice(0, 4)} · importado ${dataBR(docs[0].em)} por ${esc(docs[0].por || '')}.`
    : `Histórico ainda não importado.${imp ? ' Toque em Importar histórico e escolha o arquivo historico-vendas.json (pasta Documentos\\Histórico de vendas).' : ' Só o sócio gestor importa.'}`;
  const corpo = chipsVisao() + `<div class="linha">${imp}<button class="bt" data-a="rkDiaAnos">${ic('stacked_line_chart')} Este dia em todos os anos</button></div><p class="sub" style="margin:8px 0 0">${status}</p>
    <div class="secao-t">Meses lado a lado</div>${tabelaMeses(visao)}
    <div class="secao-t">Circuito por noite (análise à parte)</div>${telaCircuito()}`;
  return caixaRel('comparativo', 'calendar_month', 'Comparativo ano a ano', ds.length ? `desde ${ds[0].slice(0, 4)}` : 'importar histórico', corpo, 'nao-imprimir');
}
CH.histArquivo = el => {
  const f = el.files && el.files[0]; if (!f) return; if (!podeSensivel()) { toast('Só o sócio gestor importa o histórico'); return; }
  const rd = new FileReader();
  rd.onload = async () => {
    try {
      const d = JSON.parse(rd.result); if (d.tipo !== 'st-historico-vendas' || !Array.isArray(d.noites)) throw new Error('não é o historico-vendas.json');
      const meses = {}; const mes = k => meses[k] = meses[k] || { noites: [], nfce: null };
      d.noites.forEach(n => { if (/^\d{4}-\d{2}-\d{2}$/.test(n.dia || '')) mes(n.dia.slice(0, 7)).noites.push({ dia: n.dia, q: +n.q || 0, circ: +n.circ || 0, nota: String(n.nota || '') }); });
      (d.meses || []).forEach(m => { if (/^\d{4}-\d{2}$/.test(m.mes || '')) mes(m.mes).nfce = (m.itens || []).map(i => ({ n: String(i.n || ''), cat: String(i.cat || ''), q: +i.q || 0, v: +i.v || 0 })); });
      const ops = Object.entries(meses).map(([k, x]) => ({ op: 'set', c: 'ranking', id: 'hist-' + k, data: { tipo: 'hist', mes: k, escopo: d.escopo || 'hamburguer+aperitivo', noites: x.noites, nfce: x.nfce, geradoEm: d.geradoEm || null, em: agora(), por: quem() } }));
      await DB.batch(ops);
      toast(`Histórico importado: ${d.noites.length} noites em ${ops.length} meses`);
    } catch (e) { toast('Arquivo não lido: ' + (e.message || e)); }
    el.value = ''; render();
  };
  rd.readAsText(f, 'utf-8');
};
// meses lado a lado por ano, pela soma real das noites
function mesesPorAno(visao) {
  const dias = rankDias(); const t = {}; const cel = dia => { const y = dia.slice(0, 4), m = +dia.slice(5, 7); return ((t[y] = t[y] || {})[m] = t[y][m] || { q: 0, v: 0, n: 0 }); };
  if (visao === 'base') new Set(Object.keys(histNoites()).concat(Object.keys(dias))).forEach(dia => { const b = baseDia(dia, dias); if (b && b.q) { const o = cel(dia); o.q += b.q; o.n++; } });
  else {
    Object.entries(dias).forEach(([dia, d]) => { if (d.q) { const o = cel(dia); o.q += d.q; o.v = r2(o.v + d.v); o.n++; } });
    // as NFC-e do mês (set a nov/2026, do fiscal) entram como referência: são emitidas em lote, não servem noite a noite
    (S.rank || []).filter(r => r.tipo === 'hist' && r.nfce && r.nfce.length).forEach(r => { const o = cel(r.mes + '-01'); o.nfv = r2(r.nfce.reduce((s, i) => s + i.v, 0)); o.nfq = r.nfce.reduce((s, i) => s + i.q, 0); });
  }
  return t;
}
function tabelaMeses(visao) {
  const t = mesesPorAno(visao); const anos = Object.keys(t).sort();
  if (!anos.length) return `<div class="vazio sub" style="padding:8px 0">${visao === 'base' ? 'Sem noites registradas: importe o histórico.' : 'Sem vendas do sistema guardadas ainda.'}</div>`;
  const meses = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter(m => anos.some(y => t[y][m]));
  const td = o => {
    if (!o || (!o.n && !o.nfv)) return '<td class="vz">—</td>';
    if (visao === 'base') return `<td><b>${o.q}</b><small>${o.n} noite${o.n === 1 ? '' : 's'}</small><small>média ${n1(o.q / o.n)}</small></td>`;
    return `<td>${o.n ? `<b>${R(o.v)}</b><small>${o.q} itens · ${o.n} noite${o.n === 1 ? '' : 's'}</small><small>média ${R(o.v / o.n)}</small>` : ''}${o.nfv ? `<small class="nf">NFC-e do mês: ${R(o.nfv)}</small>` : ''}</td>`;
  };
  const totAno = y => Object.values(t[y]).reduce((a, o) => ({ q: a.q + o.q, v: r2(a.v + o.v), n: a.n + o.n, nfv: r2((a.nfv || 0) + (o.nfv || 0)) }), { q: 0, v: 0, n: 0, nfv: 0 });
  return `<div class="rk-tab-w"><table class="rk-tab"><tr><th>Mês</th>${anos.map(y => `<th>${y}</th>`).join('')}</tr>
    ${meses.map(m => `<tr><th>${MESES_C[m - 1]}</th>${anos.map(y => td(t[y][m])).join('')}</tr>`).join('')}
    <tr class="tot"><th>Ano</th>${anos.map(y => td(totAno(y))).join('')}</tr></table></div>
    <p class="sub" style="margin:6px 0 0">${visao === 'base' ? 'Hambúrgueres e aperitivos: soma real das noites registradas; média por noite.' : 'Visão geral: valor e itens vendidos pelo sistema, soma das noites; média por noite. A NFC-e do mês é só referência (notas emitidas em lote).'} Role a tabela para o lado se não couber.</p>`;
}
// produtos do circuito por noite, à parte (já estão dentro do total da noite)
function telaCircuito() {
  const dias = rankDias(); const porAno = {};
  new Set(Object.keys(histNoites()).concat(Object.keys(dias))).forEach(dia => {
    const b = baseDia(dia, dias); const d = dias[dia]; const prods = d ? Object.values(d.circ).sort((a, c) => c.q - a.q) : []; const c = b ? b.circ : 0;
    if (c || prods.length) (porAno[dia.slice(0, 4)] = porAno[dia.slice(0, 4)] || []).push({ dia, c, q: b ? b.q : 0, prods });
  });
  const anos = Object.keys(porAno).sort(); if (!anos.length) return '<div class="vazio sub" style="padding:8px 0">Nenhuma noite com produto do circuito registrada.</div>';
  const ano = anos.includes(String(S.ui.rkCircAno)) ? String(S.ui.rkCircAno) : anos[anos.length - 1]; const l = porAno[ano].sort((a, b) => b.dia.localeCompare(a.dia));
  const tc = l.reduce((s, n) => s + n.c, 0), tq = l.reduce((s, n) => s + n.q, 0);
  return `<div class="rk-ctl">${anos.map(y => chipUi('rkCircAno', y, y, ano)).join('')}</div>
    <div class="kpis">${kpiRk(l.length, 'noites com circuito')}${kpiRk(tc, 'hambúrgueres e aperitivos do circuito')}${tq ? kpiRk(Math.round(tc / tq * 100) + '%', 'da base dessas noites') : ''}</div>
    <div class="rl">${l.map(n => linhaRel({ h: dsemDe(n.dia) + ' ' + diaBR(n.dia), t: `${n.c} do circuito${n.q ? ` de ${n.q}` : ''}`, s: n.prods.length ? n.prods.map(p => `${p.q}× ${esc(p.n)}`).join(' · ') : '', v: n.q ? Math.round(n.c / n.q * 100) + '%' : '' })).join('')}</div>
    <p class="sub" style="margin:6px 0 0">Os produtos do circuito já estão dentro do total da noite; aqui ficam à parte, como os combos. O número é da base comparável; embaixo, nas noites do sistema, os produtos do circuito vendidos (visão geral, com combo e sobremesa).</p>`;
}
// --- este dia em todos os anos (botão no painel Noite)
A.rkDiaAnos = () => abrirModal({ render() {
  assinarRelatos();
  const id = S.ui.noiteVer || noiteId(); const fim = diaComercial(inicioDaNoite(id)); const cmp = S.ui.rkCmp || 'data'; const dias = rankDias();
  const datas = Object.keys(histNoites()).concat(Object.keys(dias)).sort(); const a0 = +((datas[0] || fim).slice(0, 4)); const linhas = [];
  for (let dia = fim, k = 0; k < 20 && +dia.slice(0, 4) >= a0; k++, dia = anoAntes(dia, cmp)) linhas.push({ dia, b: baseDia(dia, dias), d: dias[dia], rel: relatosDoDia(dia) });
  const mx = Math.max(1, ...linhas.map(l => l.b ? l.b.q : 0));
  return `<div class="entre"><h2 style="margin:0">Este dia em todos os anos</h2><button class="bt-ic" data-a="fecharModal">${ic('close')}</button></div>
    <p class="sub" style="margin:4px 0 10px">Noite de ${dsemDe(fim)} ${diaBR(fim)}. Mostrando a <b>Base comparável</b> (hambúrguer e aperitivo, a única contada desde 2024); nos anos do sistema, a <b>Visão geral</b> vem embaixo.</p>
    <div class="rk-ctl">${chipUi('rkCmp', 'data', 'mesma data', 'data')}${chipUi('rkCmp', 'semana', 'mesmo dia da semana', 'data')}</div>
    <div class="rk-leg"><span><i></i>base comparável</span><span><i class="circ"></i>do circuito (dentro)</span></div>
    <div class="rk-anos">${linhas.map((l, i) => { const ant = linhas[i + 1] && linhas[i + 1].b; const q = l.b ? l.b.q : null;
      return `<div class="rk-ano"><div class="entre"><span><b>${l.dia.slice(0, 4)}</b> <span class="sub">${dsemDe(l.dia)} ${diaBR(l.dia)}</span></span><span><b class="rk-ano-q">${q == null ? '—' : q}</b>${q != null && ant ? deltaRank(q, ant.q, true) : ''}</span></div>
        <div class="rk-ano-bar">${q ? `<span class="b" style="width:${Math.max(3, q / mx * 100)}%">${l.b.circ ? `<span class="c" style="width:${Math.min(100, l.b.circ / q * 100)}%"></span>` : ''}</span>` : ''}</div>
        <div class="sub">${q == null ? 'sem registro nesta noite' : `${l.b.circ ? l.b.circ + ' do circuito · ' : ''}fonte: ${l.b.fonte}`}${l.d && l.d.q ? ` · Visão geral: ${l.d.q} itens, ${R(l.d.v)}, ${l.d.vendas} vendas` : ''}</div>
        ${l.b && l.b.nota ? `<div class="rk-nota">${ic('sticky_note_2')}<span><b>Anotação do histórico:</b> ${esc(l.b.nota)}</span></div>` : ''}
        ${l.rel.map(r => `<div class="rk-nota rel">${ic('edit_note')}<span><b>Relatório da noite:</b> ${esc(r.texto)}</span></div>`).join('')}</div>`; }).join('')}</div>`; } });
// --- relatório escrito da noite (ETAPA 3B): o time, o calendário comercial e as particularidades, guardado por noite
let relOff = null; S.relatos = undefined;
function assinarRelatos() { if (relOff) return; relOff = DB.listen('relatos', a => { S.relatos = a; renderDados(); }); }
const relatoDe = id => (S.relatos || []).find(r => r.id === id);
const relatosDoDia = dia => (S.relatos || []).filter(r => r.dia === dia && r.texto);
function telaRelato() {
  assinarRelatos(); const id = S.ui.noiteVer || noiteId(); const r = relatoDe(id); const k = 'relato:' + id; const val = F[k] != null ? F[k] : (r && r.texto) || '';
  const h = histNoites()[diaComercial(inicioDaNoite(id))];
  return `<section class="card relato"><h3>${ic('edit_note')} Como foi a noite</h3>
    <p class="sub">Breve: o time da noite, o calendário comercial (data especial, jogo, evento, clima) e as particularidades. Fica guardado nesta noite, aparece ao rever a noite e no gráfico deste dia em todos os anos, junto da anotação do histórico.</p>
    ${h && h.nota ? `<div class="rk-nota">${ic('sticky_note_2')}<span><b>Anotação do histórico:</b> ${esc(h.nota)}</span></div>` : ''}
    <textarea id="relato-noite" class="inp nao-imprimir" rows="5" data-f="${esc(k)}" data-ch="relato" data-id="${esc(id)}" placeholder="Ex.: time com Yuri na chapa e Eduardo no bar; véspera de feriado; chuva forte às 20h; mesa grande de aniversário.">${esc(val)}</textarea>
    <div class="so-imprimir resumo-txt">${esc(val) || '—'}</div>
    <p class="sub nao-imprimir" style="margin:6px 0 0">${r && r.em ? `Guardado ${dataBR(r.em)} às ${hora(r.em)} por ${esc(r.por || '')}.` : 'Salva sozinho ao sair da caixa de texto.'}</p></section>`;
}
CH.relato = async (el, d) => {
  const id = d.id; const texto = el.value.trim(); const r = relatoDe(id); if (r ? r.texto === texto : !texto) return;
  await DB.set('relatos', id, { noiteId: id, dia: diaComercial(inicioDaNoite(id)), texto, por: quem(), em: agora() });
  toast('Relatório da noite guardado');
};
// --- resumo da noite pela IA (JP, 25/11/2026): para ler em 30 segundos. Vai para a IA só o que é da operação
// (itens, valores, canais, horários, descontos, consumo, cancelamentos, compras de amanhã); nome e telefone de cliente não.
let resumoOff = null, resumoNoite = null; S.resumoIA = undefined;
function assinarResumo(id) { if (resumoNoite === id) return; resumoNoite = id; if (resumoOff) resumoOff(); S.resumoIA = undefined; resumoOff = DB.listenDoc('resumos', id, d => { S.resumoIA = d; renderDados(); }); }
function dadosDaNoite() {
  const vs = S.vendas; const ok = vs.filter(v => !v.cancelado); const itens = {}; const porHora = {};
  ok.forEach(v => { (v.itens || []).forEach(i => { itens[i.nome] = (itens[i.nome] || 0) + 1; }); const hh = hora(v.fechadaEm).slice(0, 2) + 'h'; porHora[hh] = (porHora[hh] || 0) + 1; });
  const formas = {}, canais = {}; ok.forEach(v => { (v.pagamentos || []).forEach(p => { formas[p.forma] = r2((formas[p.forma] || 0) + p.valor); }); canais[v.canal] = r2((canais[v.canal] || 0) + v.total); });
  const descs = descontosDaNoite(); const ci = consumoValidos();
  const atual = (S.ui.noiteVer || noiteId()) === noiteId(); const pc = producao('cozinha'), pb = producao('bar');
  return { noite: S.ui.noiteVer || noiteId(), inicio: dataBR(inicioDaNoite(S.ui.noiteVer || noiteId())), vendas: ok.length, canceladas: vs.length - ok.length, total: r2(ok.reduce((s, v) => s + v.total, 0)), dezPorCento: r2(ok.reduce((s, v) => s + (v.dez || 0), 0)),
    ticketMedio: ok.length ? r2(ok.reduce((s, v) => s + v.total, 0) / ok.length) : 0, porCanal: canais, porForma: formas, vendasPorHora: porHora,
    maisVendidos: Object.entries(itens).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([n, q]) => n + ' ×' + q),
    descontos: descs.map(x => (x.nome || '') + ' ' + (x.pct || '') + '% (' + R(x.valor || 0) + ')' + (x.motivo ? ' · ' + x.motivo : '')),
    consumoInterno: ci.map(c => c.qtd + '× ' + c.item + ' · ' + c.tipo + (c.motivo ? ' · ' + c.motivo : '')),
    producao: atual ? { cozinha: Object.assign({ total: pc.total }, pc.g), bar: Object.assign({ total: pb.total }, pb.g) } : null };
}
function telaResumoIA() {
  const id = S.ui.noiteVer || noiteId(); assinarResumo(id); const d = S.resumoIA;
  const corpo = `<div class="resumo-ia"><div class="linha">${d && d.texto ? `<button class="bt" data-a="copiar" data-c="${esc(d.texto)}">${ic('content_copy')} Copiar</button>` : ''}<button class="bt ${d && d.texto ? '' : 'pri'}" data-a="resumoIA" ${S.ui.resumindo ? 'disabled' : ''}>${ic('auto_awesome')} ${S.ui.resumindo ? 'Escrevendo…' : d && d.texto ? 'Refazer' : 'Gerar com a IA'}</button></div>
    ${d && d.texto ? `<div class="resumo-txt" style="margin-top:10px">${esc(d.texto)}</div><p class="sub" style="margin:6px 0 0">Gerado ${dataBR(d.em)} ${hora(d.em)} por ${esc(d.por || '')} · ${esc(d.modelo || 'IA')} · com os números do relatório desta noite.</p>` : `<p class="sub" style="margin:8px 0 0">Em 30 segundos: quanto vendeu e por onde, o que mais saiu, descontos, consumo, cancelamentos, o que chama atenção e uma sugestão para a próxima noite. Só com os números do relatório (sem nome nem telefone de cliente).</p>`}</div>`;
  return caixaRel('ia', 'auto_awesome', 'Resumo da noite (IA)', S.ui.resumindo ? 'escrevendo…' : d && d.texto ? 'pronto' : 'a gerar', corpo, 'nao-imprimir');
}
A.resumoIA = async () => {
  const dados = dadosDaNoite(); if (!dados.vendas && !dados.consumoInterno.length) { toast('Ainda não há vendas nesta noite'); return; }
  S.ui.resumindo = true; render();
  try {
    const txt = await iaPerguntar('texto', [IA_CASA + 'Escreva o resumo desta noite de operação para o dono, em português do Brasil, para ler em 30 segundos no celular. Até 8 tópicos curtos, cada um começando com "• ": total e por canal (salão, WhatsApp, iFood), ticket médio e horário de pico; o que mais saiu; descontos, consumo interno e cancelamentos (só se houver); o que chama atenção; e, por último, uma sugestão prática para a próxima noite. Use só os números abaixo, em reais com vírgula; não invente nada nem faça conta que os dados não permitam. Pule o tópico que estiver zerado ou vazio; se não houve venda, diga isso em uma linha e fale só do que houve. Dados da noite (JSON):\n' + JSON.stringify(dados)], false);
    await DB.set('resumos', dados.noite, { texto: txt, em: agora(), por: quem(), modelo: 'Gemini (Firebase AI Logic)', dados });
  } catch (e) { toast('A IA não conseguiu escrever agora: ' + (e.message || e)); }
  S.ui.resumindo = false; render();
};
// --- relatório: consumo interno e perdas (vai para o fiscal, aba Consumo interno da planilha de controle) ---
function inicioDaNoite(id) {
  const n = cfg().noite || {}; if (!id || id === n.id) return n.inicio || agora();
  const x = (cfg().noites || []).find(y => y.id === id); return (x && x.inicio) || agora();
}
function obsConsumo(c) { return [c.motivo, c.pedido ? 'pedido nº ' + c.pedido : '', c.livre ? 'item livre' : '', 'lançado por ' + c.por + ' às ' + hora(c.ts) + ' (sistema)'].filter(Boolean).join(' · '); }
// Na ordem das colunas da aba Consumo interno: data, item, quantidade, para quem, tipo, observação (separado por tabulação)
function consumoPlanilha(lista, id) { const d = dataBR(inicioDaNoite(id)); return lista.map(c => [d, c.item, c.qtd, paraQuem(c), c.tipo, obsConsumo(c)].map(x => String(x).replace(/[\t\r\n]+/g, ' ')).join('\t')).join('\n'); }
// No padrão do grupo do fiscal: CI | item | qtd | para quem | tipo | motivo
function consumoGrupo(lista) { return lista.map(c => ['CI', c.item, c.qtd, paraQuem(c), c.tipo, [c.motivo, c.pedido ? 'pedido ' + c.pedido : ''].filter(Boolean).join(', ') || '—'].join(' | ')).join('\n'); }
function telaRelConsumo() {
  const id = S.ui.noiteVer || noiteId(); const todos = S.consumo || []; const val = todos.filter(c => !c.apagado); const porTipo = contarPorTipo(val);
  // Descontos dados nas contas das mesas também vão ao fiscal (tipo Desconto), com a % e o valor pelo cardápio
  const dsc = descontosDaNoite(); const dData = dataBR(inicioDaNoite(id));
  const paraD = x => 'Cliente · ' + x.ref + (x.nomes && x.nomes.length ? ' (' + x.nomes.join(', ') + ')' : '');
  const obsD = x => [(x.fixo != null ? R(x.fixo) : pctTxt(x.pct)) + ' na conta, −' + R(x.valor) + ' pelo cardápio', x.motivo, 'autorizou ' + x.autorizou, 'pediu ' + x.pediu + (x.ts ? ' às ' + hora(x.ts) : '') + ' (sistema)'].filter(Boolean).join(' · ');
  const grupo = [consumoGrupo(val)].concat(dsc.map(x => ['CI', x.nome, 1, paraD(x), 'Desconto', (x.fixo != null ? R(x.fixo) : pctTxt(x.pct)) + (x.motivo ? ', ' + x.motivo : '')].join(' | '))).filter(Boolean).join('\n');
  const plan = [consumoPlanilha(val, id)].concat(dsc.map(x => [dData, x.nome, 1, paraD(x), 'Desconto', obsD(x)].map(y => String(y).replace(/[\t\r\n]+/g, ' ')).join('\t'))).filter(Boolean).join('\n');
  // ETAPA 3 (JP, 29/11/2026): a tabela de 8 colunas virou lista (hora · quantidade e item · tipo e para quem); o resto no toque
  const nItens = val.reduce((s, c) => s + (+c.qtd || 1), 0) + dsc.length;
  let h = `<div class="kpis">${CI_TIPOS.map(([t]) => { const n = (porTipo[t] || 0) + (t === 'Desconto' ? dsc.length : 0); return `<div class="kpi"${t === 'Desconto' && dsc.length ? ' style="border-color:var(--laranja)"' : ''}><div class="v">${n}</div><div class="l">${t}${t === 'Desconto' && dsc.length ? ` <span class="sub">(${dsc.length} nas contas · −${R(dsc.reduce((s, x) => s + (x.valor || 0), 0))})</span>` : ''}</div></div>`; }).join('')}<div class="kpi"><div class="v">${nItens}</div><div class="l">Itens no total (contagem, sem valor)</div></div></div>
    <div class="rl">${todos.map(c => linhaRel({ a: 'relCI', c: c.id, cls: c.apagado ? 'apagado' : '', h: hora(c.ts), t: `${c.qtd}× ${esc(c.item)}`,
      s: `<span class="tag ${c.apagado ? 'cinza' : 'ci-consumo'}">${c.apagado ? 'apagado' : esc(c.tipo)}</span> ${esc(paraQuem(c))}${c.livre ? ' <span class="tag cinza">livre</span>' : ''}` })).join('') || '<div class="vazio sub" style="padding:10px 0">Nada lançado nesta noite.</div>'}</div>
    <p class="sub" style="margin:8px 0 0">Não é venda: o fiscal valora pelo custo (R41).</p>`;
  // v22 (JP, 27/11/2026): a Planilha (CSV) da noite já leva tudo ao fiscal (consumo, descontos, compras e a orientação
  // dos cruzamentos); as cópias para o grupo saíram daqui. grupo e plan seguem calculados para quem ainda quiser colar.
  void grupo; void plan;
  if (dsc.length) h += `<p class="sub" style="margin:8px 0 0">${ic('sell')} Descontos nas contas das mesas: ${dsc.length} (−${R(dsc.reduce((s, x) => s + (x.valor || 0), 0))} pelo cardápio). Já contam no quadro Desconto acima e vão na Planilha (CSV) da noite como tipo Desconto; o detalhe está em Cancelamentos, descontos e pagamentos tirados.</p>`;
  return caixaRel('consumo', 'inventory_2', 'Consumo interno e perdas', `${nItens} ${nItens === 1 ? 'item' : 'itens'}`, h);
}
A.relCI = d => abrirModal({ render() {
  const c = (S.consumo || []).find(x => x.id === d.c); if (!c) return '<div class="vazio">Lançamento não encontrado.</div><button class="bt bloco" data-a="fecharModal">OK</button>';
  return `<div class="entre"><h2 style="margin:0">${c.qtd}× ${esc(c.item)}</h2><button class="bt-ic" data-a="fecharModal">${ic('close')}</button></div>
    <p class="sub" style="margin:4px 0 10px">Consumo interno e perdas · ${hora(c.ts)}${c.apagado ? ' · <b style="color:var(--vermelho)">apagado</b>' : ''}</p>
    ${linhaDet('Tipo', esc(c.tipo))}${linhaDet('Para quem', esc(paraQuem(c)))}${linhaDet('Motivo', esc(c.motivo || ''))}${linhaDet('Pedido', esc(c.pedido || ''))}${linhaDet('Item livre', c.livre ? 'sim' : '')}${linhaDet('Lançou', esc(c.por || ''))}
    ${c.apagado ? `<div class="secao-t">Apagado</div>${linhaDet('Pediu', esc(c.apagado.pediu || ''))}${linhaDet('Autorizou', esc(c.apagado.autorizou || ''))}${linhaDet('Motivo', esc(c.apagado.motivo || ''))}` : ''}
    <p class="sub" style="margin:12px 0 0">Vai ao fiscal na Planilha (CSV) da noite, aba Consumo interno, pelo custo (R41).</p>`; } });

// ================= antifraude: conferência do caixa da noite =================
function pagamentosDaNoite() {
  const out = [];
  S.vendas.forEach(v => (v.pagamentos || []).forEach((p, i) => out.push(Object.assign({ venda: v.id, ref: v.ref, canal: v.canal, i }, p))));
  return out.sort((a, b) => (a.ts || 0) - (b.ts || 0));
}
function chavePg(p) { return p.venda + ':' + p.i; }
function descontosDaNoite() { const out = []; S.vendas.forEach(v => (v.descontos || []).forEach(x => out.push(Object.assign({ ref: v.ref, nomes: v.nomes || [] }, x)))); return out.sort((a, b) => (a.ts || 0) - (b.ts || 0)); }
// helpers da conferência (fora da tela para a janela de cada garçom usar os mesmos)
function numConf(k) { const cf = S.conf || {}; return valBR((cf.valores || {})[k]); }
function inputConf(k, ph, st) { const cf = S.conf || {}; const fk = 'cv-' + noiteRel() + '-' + k.replace(/[^\w]/g, '_'); const v = F[fk] != null ? F[fk] : ((cf.valores || {})[k] || ''); return `<input id="${fk}" class="inp" style="${st}" inputmode="decimal" placeholder="${esc(ph)}" data-f="${fk}" data-ch="confV" data-k="${esc(k)}" value="${esc(v)}">`; }
const difConf = (real, sist) => real == null ? '<span class="tag cinza">a conferir</span>' : Math.abs(real - sist) < 0.01 ? '<span class="tag ok">bateu ✓</span>' : `<span class="tag" style="background:var(--vermelho-cl);color:var(--vermelho)">diferença ${R(real - sist)}</span>`;
// por garçom: o que cada um recebeu e o que acende alerta
function porGarcom() {
  const gs = {};
  const g = n => (gs[n] = gs[n] || { PIX: 0, 'Crédito': 0, 'Débito': 0, Voucher: 0, Dinheiro: 0, outros: 0, cancel: 0, cancelV: 0, semDez: 0, estornos: 0, tirados: 0, desc: 0, descV: 0 });
  pagamentosDaNoite().forEach(p => { if (!p.por || p.canal === 'ifood') return; const x = g(p.por); if (FORMAS_PG.includes(p.forma)) x[p.forma] = r2(x[p.forma] + p.valor); else x.outros = r2(x.outros + p.valor); });
  S.vendas.forEach(v => {
    (v.cancelados || []).forEach(c => { if (typeof c !== 'object') return; const x = g(c.pediu || v.por || '?'); x.cancel++; x.cancelV = r2(x.cancelV + (c.valor || 0)); });
    if (v.semDez) (v.garcons || [v.por]).forEach(n => { g(n).semDez++; });
    (v.estornos || []).forEach(e => { g(e.tiradoPor || '?').estornos++; });
    if (v.tiradosAntes) g(v.por || '?').tirados += v.tiradosAntes;
    (v.descontos || []).forEach(x => { const y = g(x.pediu || v.por || '?'); y.desc++; y.descV = r2(y.descV + (x.valor || 0)); });
  });
  Object.values(gs).forEach(x => {
    x.total = r2(x.PIX + x['Crédito'] + x['Débito'] + x.Voucher + x.Dinheiro + x.outros);
    x.alertas = [x.cancel ? `${x.cancel} cancelamento(s) ${R(x.cancelV)}` : '', x.desc ? `${x.desc} desconto(s) −${R(x.descV)}` : '', x.estornos ? `${x.estornos} pagamento(s) tirado(s)` : '', x.semDez ? `${x.semDez} mesa(s) sem 10%` : '', x.tirados ? `${x.tirados} item(ns) tirado(s) antes de enviar` : ''].filter(Boolean);
  });
  return gs;
}
// cancelamentos, descontos e pagamentos tirados numa lista só, por hora
function ocorrenciasDaNoite() {
  const out = [];
  descontosDaNoite().forEach(x => out.push({ tipo: 'Desconto', ts: x.ts, ref: x.ref, nome: x.nome, valor: -(x.valor || 0), pediu: x.pediu, autorizou: x.autorizou, motivo: x.motivo, extra: `${x.fixo != null ? R(x.fixo) : pctTxt(x.pct)} (de ${R(x.cheio)})` }));
  S.vendas.forEach(v => (v.cancelados || []).forEach(c => { if (typeof c === 'object') out.push({ tipo: 'Cancelamento', ts: c.ts, ref: v.ref, nome: c.nome, valor: c.valor || 0, pediu: c.pediu, autorizou: c.autorizou, motivo: c.motivo }); }));
  S.vendas.forEach(v => (v.estornos || []).forEach(e => out.push({ tipo: 'Pagamento tirado', ts: e.tiradoEm, ref: v.ref, nome: e.forma, valor: e.valor || 0, pediu: e.tiradoPor, autorizou: e.autorizou, motivo: e.motivo })));
  return out.sort((a, b) => (a.ts || 0) - (b.ts || 0)).map((o, i) => Object.assign(o, { k: String(i) }));
}
function telaConferencia() {
  const cf = S.conf || {}; const pgs = pagamentosDaNoite();
  const ehMaq = p => p.canal === 'salao' && (p.forma === 'Crédito' || p.forma === 'Débito');
  const pix = pgs.filter(p => /PIX/.test(p.forma));
  const soma = (arr) => r2(arr.reduce((s, p) => s + p.valor, 0));
  const sysCred = soma(pgs.filter(p => ehMaq(p) && p.forma === 'Crédito')), sysDeb = soma(pgs.filter(p => ehMaq(p) && p.forma === 'Débito')), sysVou = soma(pgs.filter(p => p.canal === 'salao' && p.forma === 'Voucher'));
  const gs = porGarcom(); const oc = ocorrenciasDaNoite();
  const ini = (cfg().noite || {}).inicio || 0;
  const trocaChave = (cfg().logLoja || []).filter(l => l.t >= ini && /chave PIX/.test(l.o));
  // ETAPA 3 (JP, 29/11/2026): as três partes da conferência viraram caixas; a tabela larga por garçom virou lista
  // (nome · total recebido · alertas), com o detalhe e o dinheiro entregue no toque
  let h = `<div class="rel-grupo"><span>${ic('verified_user')} Conferência do caixa</span><span>${cf.por ? 'por ' + esc(cf.por) + ' · ' + hora(cf.em) : 'antifraude'}</span></div>`;
  if (trocaChave.length) h += `<div class="card" style="background:var(--vermelho-cl);border-color:var(--vermelho)"><b>${ic('warning')} A chave PIX foi alterada durante a noite</b>${trocaChave.map(l => `<div class="sub">${hora(l.t)} · ${esc(l.quem)}: ${esc(l.o)}</div>`).join('')}</div>`;
  const ents = Object.entries(gs); const nAl = ents.reduce((s, [, x]) => s + x.alertas.length, 0);
  const listaG = ents.map(([n, x]) => { const din = x.Dinheiro ? difConf(numConf('din:' + n), x.Dinheiro) : '';
    return linhaRel({ a: 'relGarcom', c: n, h: '', t: esc(n), s: `${x.alertas.length ? `<span class="tag aviso">${x.alertas.length} alerta${x.alertas.length > 1 ? 's' : ''}</span>` : '<span class="tag ok">sem alerta</span>'}${x.Dinheiro ? ' dinheiro ' + din : ''}`, v: `<b>${R(x.total)}</b>` }); }).join('');
  h += caixaRel('garcons', 'badge', 'Por garçom', `${ents.length} ${ents.length === 1 ? 'pessoa' : 'pessoas'}${nAl ? ` · <span style="color:var(--laranja)">${nAl} alerta${nAl > 1 ? 's' : ''}</span>` : ''}`,
    `<p class="sub" style="margin:0 0 6px">Garante que tudo o que os garçons receberam chegou às contas da empresa. Toque no nome para ver PIX, crédito, débito e dinheiro e digitar o dinheiro entregue.</p><div class="rl">${listaG || '<div class="sub" style="padding:10px 0">Sem pagamentos ainda.</div>'}</div>`, nAl ? 'alerta' : '');
  // v22 (JP, 27/11/2026): "esses cruzamentos o fiscal vai fazer". O PIX de cada venda (hora, valor, código) e os totais de
  // crédito e débito da maquininha vão na Planilha (CSV) da noite, com a orientação ao fiscal; no fechamento ele aponta
  // a JP toda divergência. Aqui fica só o resumo.
  const semFoto = pix.filter(p => !p.comprovante && p.canal === 'salao').length;
  h += caixaRel('pix', 'fact_check', 'PIX e maquininha: o fiscal confere', `${pix.length} PIX · ${R(soma(pix))}${semFoto ? ` · <span style="color:var(--laranja)">${semFoto} sem foto</span>` : ''}`,
    `<div class="kpis" style="margin:0 0 8px"><div class="kpi"><div class="v">${pix.length}</div><div class="l">PIX · ${R(soma(pix))}</div></div><div class="kpi"><div class="v">${R(sysCred)}</div><div class="l">crédito na maquininha (sistema)</div></div><div class="kpi"><div class="v">${R(sysDeb)}</div><div class="l">débito na maquininha (sistema)</div></div>${sysVou ? `<div class="kpi"><div class="v">${R(sysVou)}</div><div class="l">voucher: vale-refeição e outros (sistema)</div></div>` : ''}</div>
    ${pix.length ? `<div class="rl">${pix.map(p => linhaRel({ h: p.ts ? hora(p.ts) : '', t: esc(p.ref), s: esc(p.por || '') + (p.canal !== 'salao' ? ' · ' + esc(p.canal) : ''), v: `<b>${R(p.valor)}</b>` + (p.comprovante ? ` <button class="tag ok" data-a="verComp" data-c="${esc(p.comprovante)}">${ic('receipt')} foto</button>` : p.canal === 'salao' ? ' <span class="tag aviso">sem foto</span>' : '') })).join('')}</div>` : ''}
    <p class="sub" style="margin:8px 0 0">Vão na <b>Planilha (CSV)</b> da noite: cada PIX com hora, valor e código, os totais da maquininha e o dinheiro de cada garçom, com a orientação para o fiscal conferir no extrato do Itaú e no relatório da maquininha. No fechamento, no Claude, ele aponta qualquer divergência.</p>`);
  if (oc.length) h += caixaRel('ocorr', 'gpp_maybe', 'Cancelamentos, descontos e pagamentos tirados', `<span style="color:var(--laranja)">${oc.length}</span>`,
    `<div class="rl">${oc.map(o => linhaRel({ a: 'relOcorr', c: o.k, h: o.ts ? hora(o.ts) : '', t: `${esc(o.ref)} · ${esc(o.nome || '')}`, s: `<span class="tag ${o.tipo === 'Desconto' ? 'desc' : 'aviso'}">${o.tipo}</span> autorizou ${esc(o.autorizou || '?')}`, v: `<b${o.valor < 0 ? ' style="color:var(--laranja)"' : ''}>${o.valor < 0 ? '−' + R(-o.valor) : R(o.valor)}</b>` })).join('')}</div>`, 'alerta');
  h += caixaRel('regras', 'rule', 'Regras do antifraude', '', `<div class="sub" style="line-height:1.6">
    • O garçom tira um item só antes de enviar. Depois, só gerente ou sócio cancela, com código e motivo.<br>
    • Pagamento registrado só sai com código do gerente; a mesa só fecha quando a soma é igual ao total, nem menos nem mais. No cartão e no PIX não há troco; no dinheiro, o troco fica registrado.<br>
    • Desconto no item (d100, d50, d5…) só com código de gerente ou sócio; aparece aqui com a %, o valor, quem pediu, quem autorizou e o motivo.<br>
    • O QR do PIX sai sempre do sistema, com a chave da casa e um código por cobrança; trocar a chave fica registrado e acende alerta aqui.<br>
    • A cozinha e o bar só produzem o que está na tela: nada sai sem estar lançado.<br>
    • No fim da noite: digitar o dinheiro entregue por cada garçom e baixar a Planilha (CSV) para o fiscal, que cruza PIX e maquininha e aponta as divergências no fechamento.</div>`);
  return h;
}
A.relGarcom = d => abrirModal({ render() {
  const x = porGarcom()[d.c]; if (!x) return '<div class="vazio">Sem pagamentos desta pessoa.</div><button class="bt bloco" data-a="fecharModal">OK</button>';
  const k = 'din:' + d.c;
  return `<div class="entre"><h2 style="margin:0">${esc(d.c)}</h2><button class="bt-ic" data-a="fecharModal">${ic('close')}</button></div>
    <p class="sub" style="margin:4px 0 10px">O que recebeu nesta noite (iFood não entra)</p>
    ${FORMAS_PG.map(f => linhaDet(f, R(x[f]))).join('')}${x.outros ? linhaDet('Outros', R(x.outros)) : ''}
    <div class="total-linha forte"><span>Total</span><span>${R(x.total)}</span></div>
    ${x.Dinheiro ? `<div class="secao-t">Dinheiro entregue ao gerente</div><div class="linha">${inputConf(k, 'R$ entregue', 'width:150px')} ${difConf(numConf(k), x.Dinheiro)}</div><p class="sub" style="margin:6px 0 0">No sistema: ${R(x.Dinheiro)}. Digite o que foi entregue; fica gravado com quem conferiu.</p>` : ''}
    <div class="secao-t">Alertas</div>${x.alertas.map(a => `<div style="margin:4px 0"><span class="tag aviso">${esc(a)}</span></div>`).join('') || '<span class="sub">nenhum</span>'}`; } });
A.relOcorr = d => abrirModal({ render() {
  const o = ocorrenciasDaNoite().find(y => y.k === d.c); if (!o) return '<div class="vazio">Não encontrado.</div><button class="bt bloco" data-a="fecharModal">OK</button>';
  return `<div class="entre"><h2 style="margin:0">${esc(o.tipo)}</h2><button class="bt-ic" data-a="fecharModal">${ic('close')}</button></div>
    <p class="sub" style="margin:4px 0 10px">${esc(o.ref)}${o.ts ? ' · ' + hora(o.ts) : ''}</p>
    ${linhaDet(o.tipo === 'Pagamento tirado' ? 'Forma' : 'Item', esc(o.nome || ''))}${o.extra ? linhaDet('Desconto', esc(o.extra)) : ''}${linhaDet('Valor', o.valor < 0 ? '−' + R(-o.valor) : R(o.valor))}
    ${linhaDet(o.tipo === 'Pagamento tirado' ? 'Tirou' : 'Pediu', esc(o.pediu || '?'))}${linhaDet('Autorizou', '<b>' + esc(o.autorizou || '?') + '</b>')}${linhaDet('Motivo', esc(o.motivo || ''))}`; } });
async function salvarConf(fn) {
  const id = S.ui.noiteVer || noiteId();
  await DB.mutate('conferencias', id, c => { c = c || { noiteId: id, valores: {}, pix: {} }; fn(c); c.por = quem(); c.em = agora(); return c; });
}
CH.confV = (el, d) => salvarConf(c => { c.valores = c.valores || {}; c.valores[d.k] = el.value; });
CH.confPix = (el, d) => salvarConf(c => { c.pix = c.pix || {}; c.pix[d.k] = el.checked ? { por: quem(), em: agora() } : null; if (!el.checked) delete c.pix[d.k]; });
let confOff = null, confNoite = null;
function assinarConf(id) { if (confNoite === id) return; confNoite = id; if (confOff) confOff(); confOff = DB.listenDoc('conferencias', id, d => { S.conf = d; renderDados(); }); }

// Caixa do próprio garçom (o que ele recebeu na noite)
function telaCaixa() {
  const eu = S.eu.nome; const pgs = pagamentosDaNoite().filter(p => p.por === eu);
  Object.values(S.mesas).forEach(m => (m.pagamentos || []).forEach(p => { if (p.por === eu) pgs.push(Object.assign({ ref: (m.label || rotuloMesa(m.id)) + ' (aberta)' }, p)); }));
  const formas = {}; pgs.forEach(p => { formas[p.forma] = r2((formas[p.forma] || 0) + p.valor); });
  return `<h2>Meu caixa</h2><p class="sub">O que você recebeu nesta noite. No fim, entregue o dinheiro ao gerente: ele confere com o sistema.</p>
    <div class="kpis">${Object.entries(formas).map(([k, v]) => `<div class="kpi"><div class="v">${R(v)}</div><div class="l">${esc(k)}</div></div>`).join('') || '<div class="sub">Nada recebido ainda.</div>'}</div>
    <div class="card" style="padding:4px 12px">${pgs.map(p => `<div class="total-linha"><span>${p.ts ? hora(p.ts) : ''} · ${esc(p.ref)} · ${esc(p.forma)}</span><b>${R(p.valor)}</b></div>`).join('')}</div>`;
}
CH.verNoite = el => { S.ui.noiteVer = el.value; assinarVendas(el.value); render(); };
A.imprimir = () => window.print();
// Planilha (CSV) da noite (v22, JP 27/11/2026): um arquivo leva tudo ao fiscal. Orientação dos cruzamentos no topo;
// vendas com o pagamento do jeito que a mesa passou; consumo interno e descontos; a produção da noite; a lista de
// compras (ETAPA 4) com o que o sistema precisa receber do fiscal; PIX um a um (com a foto do comprovante), maquininha e dinheiro por garçom para o fiscal cruzar.
A.csv = () => {
  const id = S.ui.noiteVer || noiteId(); const d = dataBR(inicioDaNoite(id)); const n2 = v => (+v || 0).toFixed(2).replace('.', ',');
  const pgs = pagamentosDaNoite(); const pix = pgs.filter(p => /PIX/.test(p.forma)); const maq = f => r2(pgs.filter(p => p.canal === 'salao' && p.forma === f).reduce((s, p) => s + p.valor, 0));
  const linhas = csvResumo(id, d, n2).concat([
    ['ORIENTAÇÃO AO FISCAL (Seu Trem · noite de ' + d + ')'],
    ['1. Confira cada PIX da seção "PIX da noite" no extrato do Itaú, pela hora e pelo valor. PIX que não aparece no extrato foi recebido fora da conta da casa.'],
    ['2. Confira o crédito, o débito e o voucher da seção "Maquininha" com o relatório da maquininha do dia. Voucher (vale-refeição e outros): a taxa e o dia em que o dinheiro cai são da operadora do vale.'],
    ['3. Confira o dinheiro de cada garçom com o que foi entregue ao gerente.'],
    ['4. Consumo interno, cortesias, bonificações, descontos e perdas: lançar na aba Consumo interno pelo custo (R41), nunca pelo preço do cardápio.'],
    ['5. PIX do salão: a foto do comprovante fica na base (Conferência do caixa); PIX sem foto merece atenção redobrada no extrato.'],
    ['6. No fechamento (no Claude), aponte a JP toda divergência encontrada, com valor e hora.'],
    ['7. Lista de compras: confira cada mercado contra a nota (previsto e gasto real) e atenda à seção "O que o sistema precisa receber do fiscal", no fim deste arquivo.'],
    [],
    ['VENDAS'], ['noite', 'hora', 'canal', 'marca', 'venda', 'pessoas', 'itens', 'subtotal', '10%', 'frete', 'total_nfce', 'como pagou', 'pagamentos (detalhe)', 'NFC-e lançada', 'nº da NFC-e']
  ]);
  const nts = (S.conf || {}).notas || {};
  S.vendas.forEach(v => linhas.push([v.noiteId, hora(v.fechadaEm), v.canal, v.marca, v.ref, (v.nomes || []).join(', '), itensAgrupados(v.itens).map(g => g.q + 'x ' + g.i.nome + ' ' + n2(g.i.preco) + (g.i.descPct ? ' (desconto ' + (g.i.descFixo != null ? 'R$ ' + n2(g.i.descFixo) : pctTxt(g.i.descPct)) + ' de ' + n2(g.i.cheio) + ')' : '')).join(' | '), n2(v.subtotal), n2(v.dez), n2(v.frete), n2(v.total), v.cancelado ? 'cancelada' : pagCurto(v), (v.pagamentos || []).map(p => p.forma + ' ' + n2(p.valor) + (p.ts ? ' ' + hora(p.ts) : '') + (p.por ? ' (' + p.por + ')' : '')).join(' | '), v.cancelado ? '' : nts[v.id] ? 'sim' : 'não', (nts[v.id] || {}).num || '']));
  const ci = (S.consumo || []).filter(c => !c.apagado); const dsc = descontosDaNoite();
  linhas.push([], ['CONSUMO INTERNO, CORTESIAS, BONIFICAÇÕES, DESCONTOS E PERDAS (não é venda; custo no fiscal)'], ['data', 'item', 'quantidade', 'para quem', 'tipo', 'observação']);
  ci.forEach(c => linhas.push([d, c.item, String(c.qtd), paraQuem(c), c.tipo, obsConsumo(c)]));
  dsc.forEach(x => linhas.push([d, x.nome, '1', 'Cliente · ' + x.ref + ((x.nomes || []).length ? ' (' + x.nomes.join(', ') + ')' : ''), 'Desconto', [(x.fixo != null ? 'R$ ' + n2(x.fixo) : pctTxt(x.pct)) + ' na conta, −R$ ' + n2(x.valor) + ' pelo cardápio', x.motivo, 'autorizou ' + x.autorizou, 'pediu ' + x.pediu + (x.ts ? ' às ' + hora(x.ts) : '')].filter(Boolean).join(' · ')]));
  if (!ci.length && !dsc.length) linhas.push(['nada lançado nesta noite']);
  // v26 (JP, 28/11/2026): a produção da noite (só da noite atual: os cards feitos de noites antigas são apagados na
  // Nova noite)
  if (id === noiteId()) {
    linhas.push([], ['PRODUÇÃO DA NOITE (o que foi marcado FEITO)'], ['setor', 'tipo', 'quantidade']);
    ['cozinha', 'bar'].forEach(s => { const p = producao(s); p.ordem.filter(k => p.g[k]).forEach(k => linhas.push([s, k, String(p.g[k])])); linhas.push([s, 'TOTAL', String(p.total)]); });
  }
  linhas.push([], ['PIX DA NOITE (conferir no extrato do Itaú)'], ['hora', 'venda', 'garçom', 'valor', 'código', 'QR do sistema', 'foto do comprovante']);
  pix.forEach(p => linhas.push([p.ts ? hora(p.ts) : '', p.ref, p.por || '', n2(p.valor), p.txid || '', p.qr ? 'sim' : '', p.comprovante ? 'sim (na base)' : p.canal === 'salao' ? 'não' : '']));
  linhas.push(['', '', 'TOTAL PIX', n2(pix.reduce((s, p) => s + p.valor, 0))]);
  linhas.push([], ['MAQUININHA (salão, conferir no relatório da maquininha)'], ['crédito no sistema', n2(maq('Crédito'))], ['débito no sistema', n2(maq('Débito'))], ['voucher no sistema (vale-refeição e outros)', n2(maq('Voucher'))]);
  const din = {}; pgs.forEach(p => { if (p.forma === 'Dinheiro' && p.por) din[p.por] = r2((din[p.por] || 0) + p.valor); });
  const cfv = ((S.conf || {}).valores) || {};
  linhas.push([], ['DINHEIRO POR GARÇOM'], ['garçom', 'no sistema', 'entregue (digitado na base)']);
  Object.entries(din).forEach(([k, v]) => linhas.push([k, n2(v), cfv['din:' + k] || 'não digitado']));
  if (!Object.keys(din).length) linhas.push(['nenhum pagamento em dinheiro']);
  linhas.push(...lcLinhasFiscal(inicioDaNoite(id)));
  linhas.push(...csvFecho(n2)); // v50: as seções novas vêm depois das que já existiam
  const csv = '﻿' + linhas.map(l => l.map(x => '"' + String(x == null ? '' : x).replace(/"/g, '""') + '"').join(';')).join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = 'Relatorio da noite ' + (S.ui.noiteVer || noiteId()) + '.csv'; a.click();
};
// ================= noite: FECHAR e INICIAR (Prompt 3A, item 1 · JP 30/11, 01 e 02/12/2026) =================
// A casa abre todo dia às 17:30 (cozinha até 23:00; sexta e sábado até 00:00) e fecha na terça. Tudo o que se lança
// pertence à noite da data do lançamento menos HORAS_RECUO. "Nova noite" virou dois botões: FECHAR NOITE (fim do
// expediente) e INICIAR NOITE (começo). Nenhum dos dois trava com mesa aberta: a virada lista as mesas abertas, os pedidos
// do WhatsApp e as vendas de hoje (iFood, mesas, WhatsApp) e pergunta quais ficam na noite de hoje (as de hoje já vêm
// marcadas); vendas, relatório e caixa seguem a escolha. Pedido da noite velha sai da trilha e fica no histórico da noite
// dele; o aguardando pagamento e o pago e não entregue aparecem antes de arquivar.
// Entre o FECHAR e o INICIAR não há noite aberta (config.noite = null): o link dos garçons vence e o que se lançar fica
// em 'sem-noite' até o INICIAR, que pergunta para onde vai.
const noiteAberta = () => !!(cfg().noite && cfg().noite.id);
const diaDaNoite = n => n ? (n.dia || (n.inicio ? diaComercial(n.inicio) : '')) : '';
const rotDia = dia => dia ? dsemDe(dia) + ', ' + diaBR(dia) : '';
function objNoite(id) { const n = cfg().noite; if (n && n.id && n.id === id) return n; return (cfg().noites || []).find(x => x.id === id) || null; }
const ehNoiteReal = id => !!id && id !== 'sem-noite' && !!objNoite(id);
function rotNoiteId(id) {
  const o = objNoite(id); if (!o) return id === 'sem-noite' ? 'Lançado sem noite aberta' : id;
  const dia = diaDaNoite(o); const rep = [cfg().noite].concat(cfg().noites || []).filter(x => x && x.id && diaDaNoite(x) === dia).length > 1;
  return 'Noite de ' + rotDia(dia) + (rep && o.inicio ? ' (' + hora(o.inicio) + ')' : '');
}
function noitePorDia(dia) { const n = cfg().noite; if (n && n.id && diaDaNoite(n) === dia) return n.id; const x = (cfg().noites || []).find(y => diaDaNoite(y) === dia); return x ? x.id : null; }
const ultimaNoite = () => ((cfg().noites || [])[0] || {}).id || null;
const noiteDoRelatorio = () => noiteAberta() ? noiteId() : (ultimaNoite() || 'sem-noite');
// o ranking de uma noite que já fechou se refaz quando uma venda entra nela depois (mesa ou pedido arquivado)
async function refazRank(ids) {
  for (const id of new Set(ids)) { if (!ehNoiteReal(id) || id === noiteId()) continue; try { const vs = await lerComPrazo('vendas', ['noiteId', id], 15000); if (vs) await DB.set('ranking', id, rankDoc(id, vs)); } catch (e) { console.warn('ranking', id, e); } }
}
function cartaoNoite() {
  const n = cfg().noite || {}; const hoje = diaComercial(agora());
  if (!noiteAberta()) {
    const u = (cfg().noites || [])[0];
    return `<h3>${ic('bedtime')} Noite</h3><div class="noite-dia fechada">Nenhuma noite aberta</div>
      <p class="sub">${u ? `A última foi a de ${rotDia(diaDaNoite(u))} (${hora(u.inicio)} a ${u.fim ? hora(u.fim) : '?'}). ` : ''}O que for lançado agora entra na noite que você iniciar.</p>
      <div class="linha"><button class="bt" disabled>${ic('nightlight')} Fechar noite</button><button class="bt pri" data-a="iniciarNoite">${ic('play_arrow')} Iniciar noite</button></div>`;
  }
  const dn = diaDaNoite(n); const velha = dn < hoje;
  return `<h3>${ic('dark_mode')} Noite</h3><div class="noite-dia${velha ? ' velha' : ''}">${rotDia(dn)}</div>
    <p class="sub">Aberta às ${hora(n.inicio)}${n.inicio && diaComercial(n.inicio) !== ymd(new Date(n.inicio)) ? ' (madrugada)' : ''}${n.por ? ' por ' + esc(n.por) : ''}. Tudo o que se lança até as ${String(HORAS_RECUO).padStart(2, '0')}:00 do dia seguinte fica nesta noite.</p>
    ${velha ? `<p class="sub" style="color:var(--laranja)"><b>Hoje é ${rotDia(hoje)}.</b> Ao iniciar a de hoje, você escolhe o que fica nela.</p>` : ''}
    <div class="linha"><button class="bt verm" data-a="fecharNoite">${ic('nightlight')} Fechar noite</button><button class="bt ${velha ? 'pri' : ''}" data-a="iniciarNoite" ${velha ? '' : 'disabled title="A noite de hoje já está aberta"'}>${ic('play_arrow')} Iniciar noite</button></div>
    <p class="sub" style="margin-top:8px">Fechar guarda o relatório e o ranking, vence o link dos garçons e tira da cozinha o que já foi feito. Mesas abertas não travam: a janela mostra cada uma.</p>`;
}
// faixa no alto da base: a noite aberta é de outro dia (esqueceram de virar) ou não há noite aberta
function faixaNoite() {
  const hoje = diaComercial(agora()); const n = cfg().noite;
  if (noiteAberta()) {
    const dn = diaDaNoite(n);
    // Parte 2.4: a noite aberta já tem vendas de um dia depois do dela (esqueceram de virar): avisa com a conta por dia
    const dd = vendasPorDiaAberta(); if (dd.some(([d]) => d > dn)) return `<div class="faixa-noite velha nao-imprimir">${ic('event_repeat')}<span><b>Vire a noite.</b> A noite de ${rotDia(dn)} já tem vendas de mais de um dia (${dd.map(([d, q]) => diaBR(d) + ': ' + q).join(' · ')}). Cada dia precisa da sua noite para o relatório e a projeção ficarem certos.</span><button class="bt" data-a="fecharNoite">Fechar a de ${diaBR(dn)}</button><button class="bt pri" data-a="iniciarNoite">${ic('play_arrow')} Iniciar a de hoje</button></div>`;
    if (dn >= hoje) return '';
    return `<div class="faixa-noite velha nao-imprimir">${ic('event_busy')}<span><b>A noite aberta é a de ${rotDia(dn)}.</b> Hoje é ${rotDia(hoje)}: o que se lança agora ainda cai na noite de ${diaBR(dn)}. Ao iniciar a de hoje, você escolhe o que fica nela.</span><button class="bt" data-a="fecharNoite">Fechar a de ${diaBR(dn)}</button><button class="bt pri" data-a="iniciarNoite">${ic('play_arrow')} Iniciar a de hoje</button></div>`;
  }
  return `<div class="faixa-noite nao-imprimir">${ic('bedtime')}<span><b>Nenhuma noite aberta.</b> O que for lançado agora entra na noite que você iniciar.</span><button class="bt pri" data-a="iniciarNoite">${ic('play_arrow')} Iniciar a noite de ${rotDia(hoje)}</button></div>`;
}
// vendas da noite aberta por dia comercial: [[dia, quantas]] (só com as vendas da noite aberta carregadas)
function vendasPorDiaAberta() { const n = cfg().noite; if (!n || !n.id || vendasNoite !== n.id) return []; const c = {}; (S.vendas || []).filter(v => !v.cancelado && v.noiteId === n.id).forEach(v => { const d = diaDaVenda(v); if (d) c[d] = (c[d] || 0) + 1; }); return Object.entries(c).sort((a, b) => a[0].localeCompare(b[0])); }
// selo da noite no alto da base (a data da noite sempre à vista)
function chipNoite() {
  if (!noiteAberta()) return `<button class="chip-noite fechada" data-a="aba" data-c="noite" title="Nenhuma noite aberta">${ic('bedtime')}<span class="cn-t">sem noite</span></button>`;
  const n = cfg().noite; const dn = diaDaNoite(n); const velha = dn < diaComercial(agora());
  return `<button class="chip-noite${velha ? ' velha' : ''}" data-a="aba" data-c="noite" title="Noite de ${rotDia(dn)}, aberta às ${hora(n.inicio)}">${ic('dark_mode')}<span class="cn-t">Noite ${rotDia(dn)}</span></button>`;
}
const ROT_COL = { frete: 'aguardando frete', pagamento: 'aguardando pagamento', preparo: 'em preparo', pronto: 'pronto', despachado: 'despachado', posvenda: 'pós-venda' };
// o que a virada precisa saber: mesas abertas, pedidos do WhatsApp fora da noite de hoje, vendas e consumo de hoje
// em outra noite (ou sem noite). modo: 'iniciar' | 'fechar' | 'resolver' (pedidos de outras noites, com a noite aberta)
async function dadosVirada(modo) {
  const O = noiteAberta() && modo !== 'resolver' ? clone(cfg().noite) : null;
  const hoje = diaComercial(agora());
  const N = modo === 'iniciar' ? { dia: hoje } : modo === 'resolver' ? clone(cfg().noite) : null;
  const dN = N ? diaDaNoite(N) : '';
  const deHoje = ts => !!dN && !!ts && diaComercial(ts) === dN;
  const M = { modo, O, N, dN, hoje, esc: {}, mesas: [], peds: [], silencio: [], vendas: [], consumo: [] };
  // mesas (iniciar e fechar): a principal leva as juntas (vinculo); cada comanda é uma linha
  if (modo !== 'resolver') Object.values(S.mesas).filter(m => !m.vinculo).sort((a, b) => (a.abertaEm || 0) - (b.abertaEm || 0)).forEach(m => {
    const ids = [m.id].concat(Object.values(S.mesas).filter(x => x.vinculo === m.id).map(x => x.id));
    const r = { id: m.id, ids, rot: m.label || rotuloMesa(m.id), abertaEm: m.abertaEm, noiteId: m.noiteId || '', total: subtotal(m.itens || []), nomes: m.nomes || [] };
    M.mesas.push(r); if (N) M.esc['m:' + m.id] = deHoje(m.abertaEm);
  });
  // pedidos do WhatsApp
  S.delivery.slice().sort((a, b) => (a.ts || 0) - (b.ts || 0)).forEach(d => {
    const col = colunaPedido(d); const final = ['fim', 'cancelado', 'mesa', 'despachado'].includes(d.status);
    if (modo === 'fechar') { if (final) M.silencio.push(d.id); else { M.peds.push(d); M.esc['p:' + d.id] = false; } return; }
    if (N && N.id && d.noiteId === N.id) return; // já é da noite aberta (resolver)
    if (modo === 'resolver' && final) return;
    if (final && !(deHoje(d.ts) && col)) { M.silencio.push(d.id); return; }
    M.peds.push(d); M.esc['p:' + d.id] = !!d.passa || deHoje(d.ts);
  });
  // vendas e consumo de hoje que estão na noite velha ou sem noite (só ao iniciar)
  if (modo === 'iniciar') {
    const ids = [O && O.id, 'sem-noite'].filter(Boolean); const ligadas = new Set(M.peds.map(d => 'w' + d.id).concat(M.peds.map(d => 'x' + d.id)));
    // com a conexão parada a leitura não volta: espera até 6 s e avisa na janela (a virada segue com o que está na tela)
    const ler = (c, f) => lerComPrazo(c, f).then(a => { if (!a) M.semLeitura = true; return a || []; });
    for (const id of ids) {
      (await ler('vendas', ['noiteId', id])).forEach(v => { if (id === 'sem-noite' || deHoje(v.fechadaEm)) { if (ligadas.has(v.id)) M.vendasPed = (M.vendasPed || []).concat(v); else { M.vendas.push(v); M.esc['v:' + v.id] = deHoje(v.fechadaEm); } } });
      (await ler('consumo', ['noiteId', id])).forEach(c => { if (id === 'sem-noite' || deHoje(c.ts)) M.consumo.push(c); });
    }
    M.vendas.sort((a, b) => (a.fechadaEm || 0) - (b.fechadaEm || 0));
  }
  return M;
}
// leitura única com prazo (null se a conexão não responder)
const lerComPrazo = (c, f, ms) => Promise.race([lerUmaVez(c, f).catch(() => null), new Promise(ok => setTimeout(() => ok(null), ms || 6000))]);
// para onde vai o que não fica na noite de hoje: a noite dele, se existir; senão a do dia do lançamento; senão a que fecha
function noiteDeArquivo(M, nid, ts) { if (ehNoiteReal(nid) && !(M.N && M.N.id === nid)) return nid; return noitePorDia(diaComercial(ts || agora())) || (M.O && M.O.id) || ultimaNoite() || 'sem-noite'; }
function consPedido(M, d) {
  const alvo = rotNoiteId(noiteDeArquivo(M, d.noiteId, d.ts)).replace('Noite de ', 'noite de ');
  if (['despachado', 'fim'].includes(d.status)) return { t: 'sai da trilha (a venda já está na ' + alvo + ')' };
  if (d.pg && d.pg.confirmado) return { t: 'PAGO E NÃO ENTREGUE: a venda entra na ' + alvo + ' e o pedido sai da trilha', alerta: true };
  return { t: 'NÃO PAGO: sai da trilha sem venda e fica registrado como não concluído na ' + alvo, alerta: true };
}
function htmlVirada(M) {
  const { modo, O, N } = M; const rN = N ? rotDia(M.dN) : '';
  const hojeTxt = modo === 'fechar' ? '' : `noite de ${rN}`;
  const lin = (k, on, titulo, sub, cons, tag) => `<label class="vr-l${on ? ' on' : ''}"><input type="checkbox" data-ch="vrSel" data-c="${esc(k)}" ${on ? 'checked' : ''}><span class="vr-tx"><b>${titulo}</b><small>${sub}</small>${cons && !on ? `<small class="${cons.alerta ? 'vr-cons' : ''}">${esc(cons.t)}</small>` : ''}</span>${tag || ''}</label>`;
  const quando = ts => ts ? hora(ts) + (diaComercial(ts) === M.hoje ? '' : ' de ' + rotDia(diaComercial(ts))) : '';
  const tagHoje = ts => ts && diaComercial(ts) === M.dN ? '<span class="tag ok">hoje</span>' : '';
  let h = '';
  if (modo === 'iniciar') {
    h += `<h2>${ic('play_arrow')} Iniciar a noite de ${rN}</h2><p class="sub">Tudo o que se lança até as ${String(HORAS_RECUO).padStart(2, '0')}:00 de amanhã fica nesta noite. Marque o que fica nela; as de hoje já vêm marcadas.</p>`;
    if (O) h += `<div class="vr-aviso">${ic('event_busy')}<span>A <b>noite de ${rotDia(diaDaNoite(O))}</b> (aberta às ${hora(O.inicio)}) ainda está aberta: ela fecha agora, com o relatório e o ranking guardados.</span></div>`;
    const u = (cfg().noites || [])[0]; if (!O && u && diaDaNoite(u) === M.dN) h += `<div class="vr-aviso">${ic('info')}<span>A noite de hoje já foi fechada às ${hora(u.fim)}. Você vai abrir outra noite com a mesma data.</span></div>`;
  } else if (modo === 'fechar') {
    h += `<h2>${ic('nightlight')} Fechar a noite de ${rotDia(diaDaNoite(O))}</h2><p class="sub">Aberta às ${hora(O.inicio)}${O.por ? ' por ' + esc(O.por) : ''}. Fechar guarda o relatório e o ranking, vence o link dos garçons e tira da cozinha o que já foi feito. A próxima começa no Iniciar noite.</p>`;
  } else {
    h += `<h2>${ic('history')} Pedidos de outras noites</h2><p class="sub">Estes pedidos são de noites que já viraram e não aparecem na trilha de hoje. Marque os que ficam na noite de ${rN}; os outros saem da trilha e ficam no histórico da noite deles.</p>`;
  }
  if (M.mesas.length) {
    h += `<div class="vr-sec"><h3>${ic('table_restaurant')} Mesas abertas (${M.mesas.length})</h3>`;
    if (modo === 'fechar') h += `<p class="sub">Seguem abertas. Quando fecharem, a venda entra nesta noite (ou, ao iniciar a próxima, você pode passá-las para ela).</p>` + M.mesas.map(r => `<div class="vr-l info"><span class="vr-tx"><b>${esc(r.rot)}</b><small>aberta às ${quando(r.abertaEm)} · ${R(r.total)}${r.nomes.length ? ' · ' + esc(r.nomes.join(', ')) : ''}</small></span></div>`).join('');
    else h += `<p class="sub">Marcadas ficam na ${hojeTxt}. Desmarcadas continuam abertas e, quando fecharem, a venda entra na ${rotNoiteId(M.O ? M.O.id : ultimaNoite() || 'sem-noite').replace('Noite de ', 'noite de ')}.</p>` + M.mesas.map(r => lin('m:' + r.id, M.esc['m:' + r.id], esc(r.rot), `aberta às ${quando(r.abertaEm)} · ${R(r.total)}${r.nomes.length ? ' · ' + esc(r.nomes.join(', ')) : ''}`, null, tagHoje(r.abertaEm))).join('');
    h += '</div>';
  }
  if (M.peds.length) {
    h += `<div class="vr-sec"><h3>${ic('chat')} Pedidos do WhatsApp (${M.peds.length})</h3><p class="sub">${modo === 'fechar' ? 'Marque o que segue aberto para a próxima noite; os outros saem da trilha agora e ficam no histórico desta noite.' : `Marcados ficam na trilha da ${hojeTxt}. Desmarcados saem da trilha e ficam no histórico da noite deles.`}</p>`;
    h += M.peds.map(d => lin('p:' + d.id, M.esc['p:' + d.id], `#${esc(String(d.num))} · ${esc((d.cliente || {}).nome || '')}`, `${quando(d.ts)} · ${ROT_COL[colunaPedido(d)] || d.status} · ${R(totalPedido(d))}${d.pg && d.pg.confirmado ? ' · pago' : ''}${modo === 'fechar' && M.esc['p:' + d.id] ? ' · segue aberto para a próxima noite' : ''}`, consPedido(M, d), tagHoje(d.ts))).join('') + '</div>';
  }
  if (M.vendas.length) {
    h += `<div class="vr-sec"><h3>${ic('receipt_long')} Vendas já registradas hoje fora da noite de hoje (${M.vendas.length})</h3><p class="sub">iFood, mesas fechadas e WhatsApp despachados. Marcadas vão para a ${hojeTxt}: vendas, relatório e caixa seguem a escolha.</p>`;
    h += M.vendas.map(v => lin('v:' + v.id, M.esc['v:' + v.id], `<span class="tag ${v.canal}">${v.canal === 'salao' ? 'salão' : esc(v.canal)}</span> ${esc(v.ref || '')}`, `fechada às ${quando(v.fechadaEm)} · ${R(v.total || 0)}${v.cancelado ? ' · cancelada' : ''} · hoje na ${esc(rotNoiteId(v.noiteId).replace('Noite de ', 'noite de '))}`, null, tagHoje(v.fechadaEm))).join('') + '</div>';
  }
  const info = [];
  if (M.consumo.length) { const n = M.consumo.filter(c => diaComercial(c.ts) === M.dN).length; if (n) info.push(`${n} lançamento${n > 1 ? 's' : ''} de consumo interno de hoje ${n > 1 ? 'vão' : 'vai'} junto`); }
  if (M.silencio.length) info.push(`${M.silencio.length} pedido${M.silencio.length > 1 ? 's' : ''} já despachado${M.silencio.length > 1 ? 's' : ''}, cancelado${M.silencio.length > 1 ? 's' : ''} ou levado${M.silencio.length > 1 ? 's' : ''} à mesa sa${M.silencio.length > 1 ? 'em' : 'i'} da trilha (a venda já está registrada)`);
  if (modo === 'iniciar') info.push('o que está na cozinha agora segue na fila; o que foi feito hoje conta na produção da noite de hoje');
  if (!M.mesas.length && !M.peds.length && !M.vendas.length) info.unshift('nada aberto nem lançado hoje: tudo limpo');
  if (M.semLeitura) h += `<div class="vr-aviso">${ic('wifi_off')}<span>Sem conexão agora: as vendas e o consumo de hoje não puderam ser lidos. Se houver venda de hoje na noite velha, ela fica lá; tente de novo quando a conexão voltar.</span></div>`;
  h += `<div class="vr-sec"><p class="sub">${info.map(x => '· ' + x).join('<br>')}</p></div>`;
  const rotOk = modo === 'iniciar' ? `${ic('play_arrow')} Iniciar a noite de ${rN}` : modo === 'fechar' ? `${ic('nightlight')} Fechar a noite` : `${ic('done')} Confirmar`;
  return h + `<div class="linha" style="margin-top:16px;justify-content:flex-end"><button class="bt" data-a="fecharModal">Cancelar</button><button class="bt ${modo === 'fechar' ? 'verm' : 'pri'}" data-a="vrOk">${rotOk}</button></div>`;
}
CH.vrSel = (el, d) => { if (MODAL && MODAL.virada) { MODAL.virada.esc[d.c] = el.checked; pintarModal(); } };
function modalVirada(M) {
  abrirModal({ largo: true, virada: M, render: () => htmlVirada(M),
    vrOk() { const tit = M.modo === 'iniciar' ? 'Iniciar a noite de ' + rotDia(M.dN) + '?' : M.modo === 'fechar' ? 'Fechar a noite de ' + rotDia(diaDaNoite(M.O)) + '?' : 'Confirmar os pedidos de outras noites?';
      pedirPIN(tit, ACESSO_TOTAL, p => executarVirada(M, p).catch(e => { console.error(e); toast('A virada não terminou: ' + msgErro(e)); })); } });
}
// a venda do pedido do WhatsApp (a mesma do Despachado), na noite pedida
function vendaDoPedido(p, nid) {
  return {
    id: 'w' + p.id, noiteId: nid, canal: 'whatsapp', marca: 'st', ref: 'Pedido ' + p.num + ' · ' + p.cliente.nome, cliente: p.cliente,
    itens: itensValidos(p.itens).map(i => ({ cod: i.cod, nome: i.nome, preco: precoItem(i), desc: descItem(i), pt: ptVenda(i) })),
    subtotal: subtotal(p.itens), dez: 0, frete: p.frete || 0, total: subtotal(p.itens),
    entrega: tipoEntrega((p.entrega || {}).tipo) || null,
    pagamentos: [{ forma: (p.pg && p.pg.forma) || (p.pagamento === 'pix' ? 'PIX' : 'Cartão'), valor: totalPedido(p), por: (p.pg && p.pg.por) || quem(), ts: (p.pg && p.pg.em) || agora(), txid: p.pagamento === 'pix' ? 'P' + p.num : null }],
    comprovante: !!(p.pg && p.pg.comprovante), infinitepay: (p.pg && p.pg.ip) || null, abertaEm: p.ts, fechadaEm: agora(), por: quem()
  };
}
async function executarVirada(M, pe) {
  const { modo, O } = M; const t = agora();
  const N = modo === 'iniciar' ? Object.assign(novaNoiteObj(), { dia: M.dN, por: pe.nome }) : modo === 'resolver' ? M.N : null;
  if (N && modo === 'iniciar') { N.id = M.dN + '-' + N.id.slice(-4); const u = (cfg().noites || [])[0]; N.seqIni = !O && u && u.seqFim != null ? u.seqFim : +cfg().seqPedido || 0; }
  const ops = []; const nids = new Set(); let nAr = 0, nFica = 0;
  await guardarPedidos(M, N); // v50: o relatório mostra a sequência inteira dos pedidos, mesmo os que saem da trilha
  // 1. mesas: a escolha vai para a mesa (e para as juntas); a venda sai na noite marcada quando a mesa fechar
  for (const r of M.mesas) {
    const alvo = N && M.esc['m:' + r.id] ? N.id : (ehNoiteReal(r.noiteId) ? r.noiteId : (O ? O.id : noiteDeArquivo(M, null, r.abertaEm)));
    if (alvo === N?.id) nFica++;
    for (const id of r.ids) await DB.mutate('mesas', id, m => { if (!m) return undefined; m.noiteId = alvo; return m; });
  }
  // 2. pedidos do WhatsApp: ficam (na noite de hoje ou abertos para a próxima) ou saem da trilha para o histórico da noite deles
  for (const d0 of M.peds) {
    const d = pedidoDe(d0.id) || d0; const fica = !!M.esc['p:' + d.id];
    if (fica) {
      nFica++;
      if (N) { await DB.mutate('delivery', d.id, x => { if (!x) return undefined; x.noiteId = N.id; delete x.passa; return x; }); (M.vendasPed || []).filter(v => v.id === 'w' + d.id || v.id === 'x' + d.id).forEach(v => ops.push({ op: 'update', c: 'vendas', id: v.id, data: { noiteId: N.id } })); }
      else await DB.mutate('delivery', d.id, x => { if (!x) return undefined; x.passa = true; return x; });
      continue;
    }
    nAr++; const alvo = noiteDeArquivo(M, d.noiteId, d.ts); const pago = d.pg && d.pg.confirmado;
    if (['despachado', 'fim'].includes(d.status)) { /* a venda já existe */ }
    else if (pago) { ops.push({ op: 'set', c: 'vendas', id: 'w' + d.id, data: Object.assign(vendaDoPedido(d, alvo), { semDespacho: true, obs: 'pago e não despachado: arquivado ao virar a noite (' + pe.nome + ')' }) }); nids.add(alvo); }
    else ops.push({ op: 'set', c: 'vendas', id: 'x' + d.id, data: { id: 'x' + d.id, noiteId: alvo, canal: 'whatsapp', marca: 'st', ref: 'Pedido ' + d.num + ' · ' + ((d.cliente || {}).nome || '') + ' (NÃO PAGO)', cancelado: true, naoPago: true, itens: [], cancelados: itensValidos(d.itens || []).map(i => ({ nome: i.nome, valor: precoItem(i), autorizou: pe.nome, pediu: quem(), motivo: 'não pago: arquivado ao virar a noite', ts: t })), subtotal: 0, dez: 0, frete: 0, total: 0, pagamentos: [], abertaEm: d.ts, fechadaEm: t, por: quem() } });
    ops.push({ op: 'del', c: 'delivery', id: d.id });
    S.cards.filter(c => c.refId === d.id).forEach(c => ops.push({ op: 'del', c: 'cards', id: c.id }));
  }
  M.silencio.forEach(id => ops.push({ op: 'del', c: 'delivery', id }));
  // 3. vendas e consumo de hoje (iniciar)
  M.vendas.forEach(v => { const alvo = M.esc['v:' + v.id] ? N.id : noiteDeArquivo(M, v.noiteId, v.fechadaEm); if (alvo !== v.noiteId) { ops.push({ op: 'update', c: 'vendas', id: v.id, data: { noiteId: alvo } }); nids.add(alvo); nids.add(v.noiteId); } });
  M.consumo.forEach(c => { const alvo = N && diaComercial(c.ts) === M.dN ? N.id : noiteDeArquivo(M, c.noiteId, c.ts); if (alvo !== c.noiteId) ops.push({ op: 'update', c: 'consumo', id: c.id, data: { noiteId: alvo } }); });
  // 4. cozinha: ao fechar, sai o que já foi feito; ao iniciar, sai o feito de outros dias e o resto passa para a noite nova
  const prod = O ? { cozinha: producao('cozinha').total, bar: producao('bar').total } : null;
  if (modo === 'fechar') S.cards.filter(c => c.status === 'feito').forEach(c => ops.push({ op: 'del', c: 'cards', id: c.id }));
  if (modo === 'iniciar') S.cards.forEach(c => { if (ops.some(o => o.c === 'cards' && o.id === c.id)) return; if (c.status === 'feito' && diaComercial(c.feitoEm || c.criadoEm || 0) !== M.dN) ops.push({ op: 'del', c: 'cards', id: c.id }); else if (c.noiteId !== N.id) ops.push({ op: 'update', c: 'cards', id: c.id, data: { noiteId: N.id } }); });
  if (ops.length) await DB.batch(ops);
  // 5. a noite que fecha: ranking (com as vendas já no lugar) e a lista das noites; a nova vira a atual
  if (O) { const vsO = await lerComPrazo('vendas', ['noiteId', O.id]); if (vsO) DB.set('ranking', O.id, rankDoc(O.id, vsO)).catch(e => console.warn('ranking', e)); } // sem leitura, o rankEmDia monta depois
  if (modo !== 'resolver') {
    const fim = { id: O && O.id, inicio: O && O.inicio, dia: O ? diaDaNoite(O) : '', fim: t, fechouPor: pe.nome, prod, seqIni: O && O.seqIni != null ? O.seqIni : null, seqFim: +cfg().seqPedido || 0 };
    await DB.mutate('config', 'main', c => { if (!c) return undefined; if (fim.id && c.noite && c.noite.id === fim.id) c.noites = [fim].concat((c.noites || []).filter(x => x.id !== fim.id)).slice(0, 60); c.noite = N || null; return c; });
  }
  S.ui.noiteVer = N ? N.id : (O ? O.id : S.ui.noiteVer); assinarVendas(S.ui.noiteVer); assinarConsumo(S.ui.noiteVer); salvarUI();
  refazRank([...nids].filter(id => id !== (O && O.id) && id !== (N && N.id)));
  const extra = (nFica ? ` · ${nFica} na noite de hoje` : '') + (nAr ? ` · ${nAr} pedido(s) arquivado(s)` : '');
  // v50: fechou a noite, abre a conferência do caixa (só aqui o sistema pergunta alguma coisa)
  // v54: o caixa se confere na Gestão (Relatórios); aqui sobra contar como foi a noite
  if (modo === 'fechar') { S.ui.aba = 'noite'; S.ui.relCx = { fecho: true }; salvarUI(); setTimeout(() => { const e = $('#relato-noite'); if (e) e.scrollIntoView({ block: 'center' }); }, 700); }
  toast(modo === 'iniciar' ? `Noite de ${rotDia(M.dN)} iniciada por ${pe.nome}${extra}. Mande o link novo aos garçons.` : modo === 'fechar' ? `Noite de ${rotDia(diaDaNoite(O))} fechada por ${pe.nome}${extra}.` : `Pedidos resolvidos${extra}.`);
  render();
}
A.iniciarNoite = async () => {
  const hoje = diaComercial(agora()); const n = cfg().noite;
  if (noiteAberta() && diaDaNoite(n) >= hoje) { toast('A noite de ' + rotDia(diaDaNoite(n)) + ' já está aberta desde ' + hora(n.inicio) + '.'); return; }
  toast('Conferindo o que já foi lançado hoje…'); modalVirada(await dadosVirada('iniciar'));
};
A.fecharNoite = async () => { if (!noiteAberta()) { toast('Nenhuma noite aberta.'); return; } modalVirada(await dadosVirada('fechar')); };
A.resolverPedidos = async () => { if (!noiteAberta()) return; modalVirada(await dadosVirada('resolver')); };
A.novaNoite = () => A.iniciarNoite(); // nome antigo (v30)

// ================= fechar o caixa (v50, prompt do fiscal de 13/12/2026) =================
// "O relatório da noite fecha o caixa sozinho." Uma caixa só, no alto do relatório, que abre sozinha ao Fechar noite:
// pedidos do WhatsApp em sequência (quanto entrou, em que conta, de quem), maquininha, gaveta, saídas e compras. Nada
// disso aparece durante o atendimento. Tudo grava na conferência da noite (conferencias/<noite>):
// wa = { número: recebido, conta, hora, pagador, motivo } · movs = saídas e compras · pedidos = registro guardado na virada.
const CONTAS_CX = ['Itaú', 'Nubank', 'InfinitePay'];
const MOT_DIF = ['Entrega', 'Gorjeta', 'Item a mais', 'Pagou a menos', 'Outro'];
const TIPOS_MOV = [['retirada', 'Retirada da gaveta'], ['compra', 'Dinheiro para compras'], ['gasto', 'Gasto do plantão'], ['estorno', 'Estorno ao cliente'], ['troco', 'Troco por PIX']];
const rotMov = t => (TIPOS_MOV.find(x => x[0] === t) || [0, t])[1];
const noiteRel = () => S.ui.noiteVer || noiteId();
const sinalR = v => (v > 0 ? '+' : '−') + ' ' + R(Math.abs(v));
// número digitado: 89 · 89,90 · 89.90 · 1.260,70 · 1.260
function valBR(v) {
  let t = String(v == null ? '' : v).replace(/[^\d.,-]/g, ''); if (!t) return null;
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.'); else if (/^-?\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  const n = parseFloat(t); return isNaN(n) ? null : r2(n);
}
// um pedido da trilha resumido: o que o relatório precisa, mesmo depois que ele sai da trilha
function resumoPed(d) {
  const pg = d.pg || {}, pago = !!pg.confirmado; let sit, motivo = '';
  if (d.status === 'cancelado') { sit = 'cancelado'; motivo = [d.motivoCancel, d.canceladoPor ? 'autorizou ' + d.canceladoPor : ''].filter(Boolean).join(' · '); }
  else if (d.status === 'mesa') { sit = 'virou mesa'; motivo = 'consumo no local' + (d.mesa ? ': ' + rotuloMesa(d.mesa) : ''); }
  else if (['despachado', 'fim'].includes(d.status)) { sit = 'despachado'; if (!pago) motivo = 'saiu sem o Pago marcado'; }
  else sit = pago ? 'pago, não despachado' : 'sem pagamento';
  return { num: +d.num, ts: d.ts || null, cliente: (d.cliente || {}).nome || '', itens: itensValidos(d.itens || []).map(i => i.nome).join(' | '), valor: subtotal(d.itens || []), frete: d.frete || 0, entrega: tipoEntrega((d.entrega || {}).tipo), freteFalta: freteFalta(d), sit, motivo, pagoEm: pago ? pg.em || null : null, pagoPor: pago ? pg.por || '' : '' };
}
// antes de qualquer pedido sair da trilha (virada), a noite dele guarda número, cliente, valor e situação
async function guardarPedidos(M, N) {
  const reg = {}; const ids = new Set(M.silencio.concat(M.peds.map(p => p.id)));
  S.delivery.filter(d => ids.has(d.id) && +d.num > 0).forEach(d => {
    const segue = !!M.esc['p:' + d.id]; if (segue && !ehNoiteReal(d.noiteId)) return;
    const nid = ehNoiteReal(d.noiteId) ? d.noiteId : noiteDeArquivo(M, d.noiteId, d.ts); if (nid === 'sem-noite' || (N && nid === N.id && segue)) return;
    const x = resumoPed(d); if (segue) { x.sit = 'seguiu aberto'; x.motivo = 'passou para a noite seguinte'; }
    (reg[nid] = reg[nid] || {})[x.num] = x;
  });
  for (const nid of Object.keys(reg)) await DB.mutate('conferencias', nid, c => { c = c || { noiteId: nid, valores: {}, pix: {} }; c.pedidos = Object.assign({}, c.pedidos, reg[nid]); return c; });
}
// todos os números da noite, em ordem: o registro guardado, as mesas que nasceram de um pedido, a trilha e as vendas
function pedidosDaNoite() {
  const id = noiteRel(), m = {};
  const poe = x => { if (!(x.num > 0)) return; const a = m[x.num] = m[x.num] || {}; Object.keys(x).forEach(k => { if (x[k] != null && (x[k] !== '' || a[k] == null)) a[k] = x[k]; }); };
  Object.values((S.conf || {}).pedidos || {}).forEach(poe);
  const daMesa = (log, ref, nomes, aberta) => (log || []).forEach(l => {
    const q = /recebeu o pedido #(\d+) do WhatsApp[^,]*(, já pago: R\$\s*([\d.,]+))?/.exec(l.o || ''); if (!q) return; const a = m[q[1]] || {};
    poe({ num: +q[1], ts: a.ts || l.t, cliente: a.cliente || (nomes || [])[0], sit: 'virou mesa', motivo: 'consumo no local: ' + ref + (aberta ? ' (ainda aberta)' : ''), pagoMesa: q[3] ? valBR(q[3]) : null });
  });
  S.vendas.filter(v => v.canal === 'salao').forEach(v => daMesa(v.log, v.ref, v.nomes));
  if (id === noiteId()) Object.values(S.mesas).forEach(x => daMesa(x.log, x.label || rotuloMesa(x.id), x.nomes, true));
  S.delivery.filter(d => d.noiteId === id).forEach(d => { const x = resumoPed(d); if (x.sit === 'virou mesa' && (m[x.num] || {}).motivo) x.motivo = ''; poe(x); });
  S.vendas.filter(v => v.canal === 'whatsapp').forEach(v => {
    const q = /^Pedido (\d+)\s*·?\s*(.*)$/.exec(v.ref || ''); if (!q) return; const num = +q[1], pg = (v.pagamentos || [])[0] || {};
    const cs = v.cancelados || [], c0 = cs[0] || {}, soma = r2(cs.reduce((s, c) => s + (c.valor || 0), 0));
    if (v.naoPago) poe({ num, ts: v.abertaEm, cliente: q[2].replace(' (NÃO PAGO)', ''), sit: 'sem pagamento', motivo: 'arquivado ao virar a noite', itens: cs.map(c => c.nome).join(' | '), valor: soma });
    else if (v.cancelado) poe({ num, ts: v.abertaEm, cliente: q[2].replace(' (CANCELADO)', ''), sit: 'cancelado', motivo: [c0.motivo, c0.autorizou ? 'autorizou ' + c0.autorizou : ''].filter(Boolean).join(' · '), itens: cs.map(c => c.nome).join(' | '), valor: soma });
    else poe({ num, ts: v.abertaEm, cliente: q[2], itens: (v.itens || []).map(i => i.nome).join(' | '), sit: v.semDespacho ? 'pago, não despachado' : 'despachado', motivo: v.semDespacho ? 'arquivado ao virar a noite' : '', valor: v.subtotal, frete: v.frete || 0, entrega: v.entrega || '', pagoEm: pg.ts, pagoPor: pg.por, venda: v.id });
  });
  // número pulado vira aviso: do primeiro ao último da noite (a faixa fica guardada na noite desde a v50)
  const ns = Object.keys(m).map(Number), o = objNoite(id) || {}, aberta = id === noiteId() && noiteAberta();
  const a = o.seqIni != null ? o.seqIni + 1 : ns.length ? Math.min(...ns) : null;
  const z = o.seqFim != null && a != null ? Math.max(o.seqFim, ...ns) : o.seqIni != null && aberta ? +cfg().seqPedido || 0 : ns.length ? Math.max(...ns) : null;
  if (a != null && z != null && z - a < 300) for (let n = a; n <= z; n++) if (!m[n]) m[n] = { num: n, sit: 'sem registro', motivo: 'o número foi gerado e o pedido não está nesta noite: procure a conversa no WhatsApp' };
  return Object.values(m).sort((x, y) => x.num - y.num).map(x => {
    const w = ((S.conf || {}).wa || {})[x.num] || {}; const semPg = ['cancelado', 'sem pagamento', 'sem registro', 'seguiu aberto'].includes(x.sit);
    const cobra = !semPg && (x.sit !== 'virou mesa' || !!x.pagoMesa || !!x.pagoEm);
    const totalC = x.sit === 'virou mesa' && x.pagoMesa ? x.pagoMesa : r2((x.valor || 0) + (x.frete || 0)); const rec = valBR(w.recebido);
    return Object.assign(x, { w, cobra, totalC, rec, dif: rec == null ? null : r2(rec - totalC) });
  });
}
const movsDaNoite = () => ((S.conf || {}).movs || []).filter(x => !x.apagado);
const somaPg = forma => r2(pagamentosDaNoite().filter(p => p.canal === 'salao' && p.forma === forma).reduce((s, p) => s + p.valor, 0));
// gaveta: tinha ao abrir + entrou em dinheiro − saiu + voltou das compras = deveria ter
function gavetaDaNoite() {
  const abriu = numConf('gav:abriu'), contado = numConf('gav:contado'), entrou = somaPg('Dinheiro');
  const ms = movsDaNoite().filter(x => x.conta === 'Gaveta'); const saiu = r2(ms.reduce((s, x) => s + (x.valor || 0), 0)), voltou = r2(ms.reduce((s, x) => s + (valBR(x.voltou) || 0), 0));
  const esperado = abriu == null ? null : r2(abriu + entrou - saiu + voltou);
  return { abriu, contado, entrou, saiu, voltou, esperado, dif: esperado == null || contado == null ? null : r2(contado - esperado), usa: !!(entrou || saiu || abriu != null || contado != null) };
}
const maquininha = () => ['Crédito', 'Débito', 'Voucher'].map(k => { const sis = somaPg(k), rede = numConf('maq:' + k); return { k, sis, rede, dif: rede == null ? null : r2(rede - sis) }; });
// o que ficou em aberto: a mesma lista na tela e no alto do CSV
function abertosDaNoite(ps) {
  const out = []; const nums = l => l.map(p => '#' + p.num).join(', '); const soma = l => R(r2(l.reduce((s, p) => s + p.totalC, 0)));
  const poe = (l, t, f) => { if (l.length) out.push(t + ': ' + (f ? f(l) : nums(l))); };
  if (noiteAberta() && noiteRel() === noiteId()) out.push('A noite ainda está aberta: os números podem mudar');
  poe(ps.filter(p => p.sit === 'pago, não despachado' && !p.venda), 'Pago e ainda fora das vendas (toque em Despachado ou feche a noite)', l => nums(l) + ' · ' + soma(l));
  poe(ps.filter(p => p.sit === 'sem registro'), 'Número sem pedido gravado');
  poe(ps.filter(p => p.sit === 'despachado' && !p.pagoEm), 'Despachado sem o Pago marcado');
  poe(ps.filter(p => p.cobra && p.entrega === 'moto' && p.freteFalta), 'Moto iFood sem o valor do frete');
  poe(ps.filter(p => p.cobra && p.rec == null), 'WhatsApp, falta dizer quanto entrou');
  poe(ps.filter(p => p.cobra && p.rec && !p.w.conta), 'WhatsApp, falta dizer em que conta caiu');
  poe(ps.filter(p => p.cobra && p.rec === 0), 'WhatsApp, o dinheiro não entrou', l => nums(l) + ' · ' + soma(l));
  poe(ps.filter(p => p.cobra && p.rec && Math.abs(p.dif) >= 0.01 && !p.w.motivo), 'WhatsApp, valor diferente sem motivo', l => l.map(p => '#' + p.num + ' (' + sinalR(p.dif) + ')').join(', '));
  maquininha().forEach(x => { if (x.rede == null) { if (x.sis) out.push('Maquininha, falta digitar o total da Rede: ' + x.k.toLowerCase()); } else if (Math.abs(x.dif) >= 0.01) out.push('Maquininha, ' + x.k.toLowerCase() + ': Rede ' + R(x.rede) + ', sistema ' + R(x.sis) + ', diferença ' + sinalR(x.dif)); });
  const g = gavetaDaNoite();
  if (g.usa) { if (g.abriu == null || g.contado == null) out.push('Gaveta, falta digitar: ' + [g.abriu == null ? 'quanto tinha ao abrir' : '', g.contado == null ? 'quanto ficou' : ''].filter(Boolean).join(' e ')); else if (Math.abs(g.dif) >= 0.01) out.push('Gaveta, diferença ' + sinalR(g.dif)); }
  poe(movsDaNoite().filter(x => x.tipo === 'compra' && (valBR(x.gastou) == null || !x.foto)), 'Compras, falta a notinha ou o valor gasto', l => l.map(x => (x.quem || '?') + ' ' + R(x.valor)).join(', '));
  const nl = notasLancadas(S.vendas); if (nl.total > nl.feitas) out.push('NFC-e por lançar: ' + (nl.total - nl.feitas) + ' de ' + nl.total);
  poe(pagamentosDaNoite().filter(p => /PIX/.test(p.forma) && p.canal === 'salao' && !p.comprovante), 'PIX do salão sem foto', l => l.map(p => p.ref + ' ' + R(p.valor)).join(', '));
  return out;
}
function campoWa(n, k, ph, extra) { const fk = 'wa-' + noiteRel() + '-' + n + '-' + k; const v = F[fk] != null ? F[fk] : ((((S.conf || {}).wa || {})[n] || {})[k] || ''); return `<input id="${fk}" class="inp" data-f="${fk}" data-ch="waV" data-n="${n}" data-k="${k}" autocomplete="off" placeholder="${esc(ph)}" value="${esc(v)}" ${extra || ''}>`; }
function campoMov(x, k, ph) { const fk = 'mv-' + x.id + '-' + k; return `<input id="${fk}" class="inp" style="width:110px" inputmode="decimal" data-f="${fk}" data-ch="movV" data-id="${x.id}" data-k="${k}" autocomplete="off" placeholder="${esc(ph)}" value="${esc(F[fk] != null ? F[fk] : (x[k] || ''))}">`; }
const difTag = d => d == null ? '<span class="tag cinza">a conferir</span>' : Math.abs(d) < 0.01 ? '<span class="tag ok">bateu ✓</span>' : `<span class="tag" style="background:var(--vermelho-cl);color:var(--vermelho)">${sinalR(d)}</span>`;
function htmlPedWa(p) {
  const cor = p.sit === 'despachado' ? 'ok' : p.sit === 'virou mesa' ? 'cinza' : 'aviso';
  let h = `<div class="fx-p"><div class="entre"><span style="min-width:0"><b>#${p.num}</b> ${esc(p.cliente || '')} <span class="tag ${cor}">${esc(p.sit)}</span></span><b>${p.valor != null || p.pagoMesa ? R(p.totalC) : '—'}</b></div>`;
  const sub = [p.motivo, p.entrega && p.sit !== 'virou mesa' ? rotEntrega(p.entrega) : '', p.frete ? 'itens ' + R(p.valor) + ' + frete ' + R(p.frete) : p.entrega === 'uber' && p.cobra ? 'frete pago pelo cliente' : ''].filter(Boolean).join(' · '); if (sub) h += `<div class="sub">${esc(sub)}</div>`;
  if (p.cobra) {
    h += `<div class="linha">${campoWa(p.num, 'recebido', 'Entrou R$', 'inputmode="decimal" style="width:130px"')}${p.rec == null ? `<button class="bt ton" data-a="waIgual" data-c="${p.num}" data-v="${p.totalC}">${ic('check')} ${R(p.totalC)}</button><button class="bt" data-a="waIgual" data-c="${p.num}" data-v="0">Não entrou</button>` : difTag(p.dif)}</div>`;
    if (p.rec && Math.abs(p.dif) >= 0.01) h += `<div class="chips"><span class="sub">Por quê?</span>${MOT_DIF.map(x => `<button class="chip ${p.w.motivo === x ? 'on' : ''}" data-a="waPoe" data-c="${p.num}" data-k="motivo" data-v="${x}">${x}</button>`).join('')}</div>`;
    if (p.rec) h += `<div class="chips"><span class="sub">Caiu em</span>${CONTAS_CX.map(x => `<button class="chip ${p.w.conta === x ? 'on' : ''}" data-a="waPoe" data-c="${p.num}" data-k="conta" data-v="${x}">${x}</button>`).join('')}</div><div class="linha">${campoWa(p.num, 'hora', 'Hora', 'style="width:130px"')}${campoWa(p.num, 'pagador', 'Quem pagou', 'style="flex:1 1 150px;min-width:0"')}</div>`;
  }
  return h + '</div>';
}
function telaFecho() {
  assinarFicha(); // o custo do consumo interno vai no CSV
  const ps = pedidosDaNoite(), ab = abertosDaNoite(ps), g = gavetaDaNoite(), mv = movsDaNoite();
  let h = ab.length ? `<div class="fx-ab"><b>Ficou em aberto</b>${ab.map(x => `<div>· ${esc(x)}</div>`).join('')}</div>` : `<div class="fx-ab ok">${ic('task_alt')} <b>Tudo conferido.</b> Baixe a Planilha (CSV) e mande ao fiscal.</div>`;
  h += `<div class="fx-t">${ic('chat')} Pedidos do WhatsApp, um a um</div>${ps.map(htmlPedWa).join('') || '<p class="sub">Nenhum pedido do WhatsApp nesta noite.</p>'}`;
  h += `<div class="fx-t">${ic('credit_card')} Maquininha</div><p class="sub" style="margin:0 0 4px">Digite o total do dia que a Rede mostra. Se sobra no crédito o que falta no débito, uma venda passou na função trocada.</p>`;
  h += maquininha().map(x => `<div class="fx-g"><span><b>${x.k}</b><br><span class="sub">no sistema: ${R(x.sis)}</span></span>${inputConf('maq:' + x.k, 'na Rede', 'width:100%')}${difTag(x.dif)}</div>`).join('');
  const l = (t, v) => `<div class="total-linha"><span>${t}</span><b>${v}</b></div>`;
  h += `<div class="fx-t">${ic('payments')} Gaveta</div><div class="fx-g"><b>Tinha ao abrir</b>${inputConf('gav:abriu', 'R$', 'width:100%')}<span></span></div>${l('Entrou em dinheiro', R(g.entrou))}${l('Saiu', '− ' + R(g.saiu))}${g.voltou ? l('Voltou das compras', R(g.voltou)) : ''}${l('Deveria ter', g.esperado == null ? '—' : R(g.esperado))}<div class="fx-g"><b>Ficou (contado)</b>${inputConf('gav:contado', 'R$', 'width:100%')}${difTag(g.dif)}</div>`;
  h += `<div class="entre" style="margin-top:18px"><div class="fx-t" style="margin:0">${ic('output')} Saídas e compras</div><button class="bt ton" data-a="movNovo">${ic('add')} Lançar</button></div><p class="sub" style="margin:4px 0 0">Retirada, gasto, estorno, troco por PIX e dinheiro para compras. Se quiser, lance durante a noite.</p>`;
  h += mv.map(x => `<div class="fx-p"><div class="entre"><span style="min-width:0"><b>${esc(rotMov(x.tipo))}</b> ${esc(x.quem || '')}<br><span class="sub">${hora(x.ts)} · ${esc(x.conta)}${x.motivo ? ' · ' + esc(x.motivo) : ''}</span></span><span class="linha" style="margin:0;flex-wrap:nowrap"><b>${R(x.valor)}</b><button class="bt-ic" data-a="movTira" data-id="${x.id}" title="Apagar">${ic('delete')}</button></span></div>
    <div class="linha">${x.tipo === 'compra' ? campoMov(x, 'gastou', 'Gastou') + campoMov(x, 'voltou', 'Voltou') : ''}${x.foto ? `<button class="tag ok" data-a="verComp" data-c="${esc(x.foto)}">${ic('receipt')} nota</button>` : `<label class="bt">${ic('photo_camera')} Foto da nota<input type="file" accept="image/*" data-ch="movFoto" data-id="${x.id}" style="display:none"></label>`}</div></div>`).join('');
  return caixaRel('fecho', 'point_of_sale', 'Fechar o caixa', ab.length ? `<span style="color:var(--laranja)">${ab.length} em aberto</span>` : '<span class="tag ok">conferido</span>', h, 'fecho');
}
const gravaWa = (n, k, v) => salvarConf(c => { c.wa = Object.assign({}, c.wa); c.wa[n] = Object.assign({}, c.wa[n], { [k]: v }); });
CH.waV = (el, d) => gravaWa(d.n, d.k, el.value.trim());
A.waIgual = d => { F['wa-' + noiteRel() + '-' + d.c + '-recebido'] = null; return gravaWa(d.c, 'recebido', brN(+d.v)); };
A.waPoe = d => { const a = (((S.conf || {}).wa || {})[d.c] || {})[d.k]; return gravaWa(d.c, d.k, a === d.v ? '' : d.v); };
CH.notaNum = (el, d) => { const num = soDig(el.value), p = quem(), t = agora(); return salvarConf(c => { c.notas = Object.assign({}, c.notas); if (!c.notas[d.id] && !num) return; c.notas[d.id] = Object.assign({ por: p, em: t }, c.notas[d.id], { num }); }); };
const mudaMov = (id, o) => salvarConf(c => { c.movs = (c.movs || []).map(x => x.id === id ? Object.assign({}, x, o) : x); });
CH.movV = (el, d) => mudaMov(d.id, { [d.k]: el.value.trim() });
async function fotoMov(x, arq) { const img = await reduzirFoto(arq); const cid = 'c' + uid(); await DB.set('comprovantes', cid, { id: cid, noiteId: noiteRel(), mesa: '', tipo: rotMov(x.tipo), ref: x.quem || rotMov(x.tipo), valor: x.valor, txid: '', por: quem(), ts: agora(), img }); return cid; }
CH.movFoto = async (el, d) => {
  const arq = el.files && el.files[0], x = movsDaNoite().find(y => y.id === d.id); if (!arq || !x) return;
  toast('Guardando a foto…'); try { await mudaMov(d.id, { foto: await fotoMov(x, arq) }); toast('Foto da nota guardada'); } catch (e) { toast('A foto não foi: ' + msgErro(e)); }
};
A.movTira = d => { const x = movsDaNoite().find(y => y.id === d.id); if (x && confirm('Apagar ' + rotMov(x.tipo) + ' de ' + R(x.valor) + '?')) return mudaMov(d.id, { apagado: { por: quem(), em: agora() } }); };
A.movNovo = () => {
  const N = { tipo: null, conta: null, arq: null }; F.mvValor = ''; F.mvQuem = ''; F.mvMotivo = '';
  abrirModal({ N,
    render() {
      const nomes = (cfg().pessoas || []).filter(x => x && x.nome).map(x => String(x.nome).split(' ').slice(0, 2).join(' ')).filter((n, i, a) => a.indexOf(n) === i);
      return `<div class="entre"><h2 style="margin:0">Lançar saída</h2><button class="bt-ic" data-a="fecharModal">${ic('close')}</button></div>
        <div class="chips" style="margin-top:10px">${TIPOS_MOV.map(([k, l]) => `<button class="chip ${N.tipo === k ? 'on' : ''}" data-a="mvTipo" data-c="${k}">${l}</button>`).join('')}</div>
        <div class="secao-t">Valor</div><input id="mvValor" class="inp" data-f="mvValor" inputmode="decimal" autocomplete="off" placeholder="R$" value="${esc(F.mvValor)}">
        <div class="secao-t">De onde saiu</div><div class="chips">${['Gaveta'].concat(CONTAS_CX).map(k => `<button class="chip ${N.conta === k ? 'on' : ''}" data-a="mvConta" data-c="${k}">${k}</button>`).join('')}</div>
        <div class="secao-t">Com quem ficou ou para quem foi</div><div class="chips">${nomes.map(n => `<button class="chip ${F.mvQuem === n ? 'on' : ''}" data-a="mvNome" data-c="${esc(n)}">${esc(n)}</button>`).join('')}</div><input id="mvQuem" class="inp" style="margin-top:8px" data-f="mvQuem" autocomplete="off" placeholder="Nome" value="${esc(F.mvQuem)}">
        <div class="secao-t">Motivo</div><input id="mvMotivo" class="inp" data-f="mvMotivo" autocomplete="off" placeholder="Ex.: gelo, troco da Mesa 2, pão" value="${esc(F.mvMotivo)}">
        <div class="entre" style="margin-top:14px"><label class="bt">${ic(N.arq ? 'check' : 'photo_camera')} ${N.arq ? 'Foto pronta' : 'Foto da nota'}<input type="file" accept="image/*" data-ch="mvArq" style="display:none"></label><button class="bt pri" data-a="mvOk">${ic('check')} Lançar</button></div>`;
    },
    mvTipo(d) { N.tipo = d.c; if (d.c === 'retirada') N.conta = 'Gaveta'; pintarModal(); }, mvConta(d) { N.conta = d.c; pintarModal(); }, mvNome(d) { F.mvQuem = F.mvQuem === d.c ? '' : d.c; pintarModal(); },
    async mvOk() {
      const v = valBR(F.mvValor); const falta = [!N.tipo && 'o tipo', !(v > 0) && 'o valor', !N.conta && 'de onde saiu'].filter(Boolean);
      if (falta.length) { toast('Falta ' + falta.join(', ')); return; } if (N.indo) return; N.indo = true;
      const x = { id: 'mv' + uid(), ts: agora(), por: quem(), tipo: N.tipo, valor: v, conta: N.conta, quem: String(F.mvQuem || '').trim(), motivo: String(F.mvMotivo || '').trim() };
      if (N.arq) { try { x.foto = await fotoMov(x, N.arq); } catch (e) { toast('A foto não foi: ' + msgErro(e)); } }
      fecharModal(); await salvarConf(c => { c.movs = (c.movs || []).filter(y => y.id !== x.id).concat(x); }); toast('Lançado: ' + rotMov(x.tipo) + ' · ' + R(v));
    }
  });
};
CH.mvArq = el => { if (MODAL && MODAL.N) { MODAL.N.arq = el.files && el.files[0]; pintarModal(); } };
// custo de um lançamento do consumo interno pela ficha técnica (só com a ficha completa)
function custoConsumo(c) { if (!c.cod) return null; try { const x = calcFicha(c.cod); return x && x.completa && x.custo > 0 ? x.custo : null; } catch (e) { return null; } }
// próximo dia útil depois do dia da noite (não conta feriado): quando a Rede costuma depositar
function proxDiaUtil(dia) { if (!dia) return ''; let d = addDias(dia, 1); while ([0, 6].includes(new Date(d + 'T12:00:00').getDay())) d = addDias(d, 1); return diaBR(d); }
function csvResumo(id, d, n2) {
  const ps = pedidosDaNoite(), soma = l => r2(l.reduce((s, x) => s + x, 0)), aberta = noiteAberta() && id === noiteId(), util = proxDiaUtil(diaDaNoite(objNoite(id)) || diaComercial(inicioDaNoite(id)));
  const L = [['RESUMO DA NOITE DE ' + d + (aberta ? ' (PARCIAL: a noite ainda está aberta)' : '')], ['baixado às ' + hora(agora()) + ' de ' + dataBR(agora())], [], ['total por canal', 'valor']];
  [['salao', 'salão'], ['ifood', 'iFood (preço do cardápio)'], ['whatsapp', 'WhatsApp (itens, sem frete)']].forEach(([k, t]) => L.push([t, n2(soma(S.vendas.filter(v => v.canal === k).map(v => v.total || 0)))]));
  L.push(['TOTAL', n2(soma(S.vendas.map(v => v.total || 0)))], [], ['total por forma de pagamento', 'valor']);
  const fs = {}; pagamentosDaNoite().forEach(p => { fs[p.forma] = r2((fs[p.forma] || 0) + p.valor); }); Object.entries(fs).forEach(([k, v]) => L.push([k, n2(v)]));
  L.push([], ['quanto deve cair', 'conta', 'valor', 'quando']);
  L.push(['PIX do salão', 'Itaú', n2(soma(pagamentosDaNoite().filter(p => p.canal === 'salao' && /PIX/.test(p.forma)).map(p => p.valor))), 'na hora do pagamento']);
  maquininha().forEach(x => { if (x.sis || x.rede) L.push([x.k + ' (Rede, ' + (x.rede != null ? 'total digitado' : 'total do sistema') + ')', 'Itaú', n2(x.rede != null ? x.rede : x.sis), x.k === 'Voucher' ? 'prazo e taxa da operadora do vale' : 'estimado para ' + util + ' (próximo dia útil, sem contar feriado), menos a taxa']); });
  CONTAS_CX.forEach(c => { const v = soma(ps.filter(p => p.cobra && p.w.conta === c && p.rec).map(p => p.rec)); if (v) L.push(['WhatsApp recebido', c, n2(v), 'na hora do pagamento']); });
  const sc = soma(ps.filter(p => p.cobra && (p.rec == null || (p.rec && !p.w.conta))).map(p => p.rec == null ? p.totalC : p.rec)); if (sc) L.push(['WhatsApp sem valor ou sem conta informada', 'a informar', n2(sc), '']);
  const vi = soma(S.vendas.filter(v => v.canal === 'ifood').map(v => v.total || 0)); if (vi) L.push(['iFood (preço do cardápio, antes das taxas)', 'repasse do iFood', n2(vi), 'no repasse semanal, quarta']);
  const g = gavetaDaNoite(); if (g.entrou) L.push(['Dinheiro', 'gaveta', n2(g.entrou), 'na hora']);
  const ab = abertosDaNoite(ps); return L.concat([[], ['FICOU EM ABERTO']], ab.length ? ab.map(x => [x]) : [['nada em aberto']], [[]]);
}
function csvFecho(n2) {
  const L = [], ou = v => v == null ? 'não digitado' : n2(v), tx = v => v == null ? '' : v, ps = pedidosDaNoite();
  L.push([], ['PEDIDOS DO WHATSAPP (todos os números da noite, em sequência)'], ['pedido', 'hora', 'cliente', 'situação', 'motivo', 'itens', 'valor dos itens', 'frete cobrado', 'total cobrado', 'valor recebido', 'diferença', 'motivo da diferença', 'conta em que caiu', 'hora do pagamento (extrato)', 'marcado Pago às', 'quem pagou', 'está nas vendas', 'entrega', 'quem cobra o frete']);
  ps.forEach(p => { const sv = p.valor == null; L.push([String(p.num), p.ts ? hora(p.ts) : '', tx(p.cliente), p.sit, tx(p.motivo), tx(p.itens), sv ? '' : n2(p.valor), sv ? '' : n2(p.frete), sv && !p.pagoMesa ? '' : n2(p.totalC), p.cobra ? (p.rec == null ? 'não informado' : n2(p.rec)) : '', p.dif == null ? '' : n2(p.dif), p.w.motivo || '', p.w.conta || (p.cobra ? 'não informada' : ''), p.w.hora || '', p.pagoEm ? hora(p.pagoEm) + (p.pagoPor ? ' (' + p.pagoPor + ')' : '') : '', p.w.pagador || '', p.venda ? 'sim' : p.sit === 'virou mesa' ? 'sim, na mesa' : 'não', p.entrega ? rotEntrega(p.entrega) : p.sit === 'sem registro' ? '' : 'não marcada', p.entrega === 'moto' ? (p.freteFalta ? 'a loja (valor não informado)' : 'a loja, junto do pedido') : p.entrega === 'uber' ? 'o cliente, por fora (Uber)' : p.entrega ? 'sem frete' : '']); });
  if (!ps.length) L.push(['nenhum pedido do WhatsApp nesta noite']);
  L.push([], ['CONFERÊNCIA DA MAQUININHA (total da Rede digitado ao fechar a noite)'], ['forma', 'no sistema', 'na Rede', 'diferença']); maquininha().forEach(x => L.push([x.k, n2(x.sis), ou(x.rede), x.dif == null ? '' : n2(x.dif)]));
  const g = gavetaDaNoite(); L.push([], ['GAVETA'], ['tinha ao abrir', ou(g.abriu)], ['entrou em dinheiro', n2(g.entrou)], ['saiu', n2(g.saiu)], ['voltou das compras', n2(g.voltou)], ['deveria ter', g.esperado == null ? '' : n2(g.esperado)], ['ficou (contado)', ou(g.contado)], ['diferença', g.dif == null ? '' : n2(g.dif)]);
  const mv = movsDaNoite(), sd = mv.filter(x => x.tipo !== 'compra'), cp = mv.filter(x => x.tipo === 'compra'), foto = x => x.foto ? 'sim (na base)' : 'não';
  L.push([], ['SAÍDAS DA NOITE (retirada, gasto, estorno e troco por PIX)'], ['hora', 'tipo', 'valor', 'conta', 'quem', 'motivo', 'foto da nota', 'lançou']); sd.forEach(x => L.push([hora(x.ts), rotMov(x.tipo), n2(x.valor), x.conta, x.quem || '', x.motivo || '', foto(x), x.por || ''])); if (!sd.length) L.push(['nenhuma saída lançada']);
  L.push([], ['DINHEIRO PARA COMPRAS'], ['hora', 'quem recebeu', 'quanto', 'conta', 'gastou', 'voltou', 'falta acertar', 'motivo', 'foto da nota', 'lançou']); cp.forEach(x => { const ga = valBR(x.gastou), vo = valBR(x.voltou); L.push([hora(x.ts), x.quem || '', n2(x.valor), x.conta, ga == null ? 'não informado' : n2(ga), vo == null ? '' : n2(vo), ga == null ? '' : n2(r2(x.valor - ga - (vo || 0)) || 0), x.motivo || '', foto(x), x.por || '']); }); if (!cp.length) L.push(['nenhum dinheiro para compras lançado']);
  const nts = (S.conf || {}).notas || {}, sn = S.vendas.filter(v => !v.cancelado && !nts[v.id]); L.push([], ['VENDAS SEM NFC-e LANÇADA'], ['hora', 'venda', 'canal', 'total']); sn.forEach(v => L.push([hora(v.fechadaEm), v.ref, v.canal, n2(v.total)])); if (!sn.length) L.push(['todas as vendas com nota']);
  const ci = (S.consumo || []).filter(c => !c.apagado); L.push([], ['CUSTO DO CONSUMO INTERNO PELA FICHA TÉCNICA'], ['item', 'quantidade', 'para quem', 'custo da unidade', 'custo total', 'custo estimado (a conferir)', 'de onde vem a estimativa', 'preço do cardápio']); ci.forEach(c => { const u = custoConsumo(c), e = estimaConsumo(c); L.push([c.item, String(c.qtd), paraQuem(c), u == null ? 'ficha incompleta' : n2(u), u == null ? '' : n2(u * (+c.qtd || 1)), e.v == null ? '' : n2(e.v), e.de, e.cheio == null ? '' : n2(e.cheio)]); }); if (!ci.length) L.push(['nada lançado nesta noite']);
  return L;
}
// ================= equipe e loja =================
// Enquanto ninguém é gestor (antes de JP assumir), vale o de antes: sócio faz o sensível. Depois, só o gestor.
const temGestor = () => (cfg().pessoas || []).some(p => p.papel === 'gestor');
const podeSensivel = () => ehGestor() || (!temGestor() && !!S.eu && SOCIOS.includes(S.eu.papel));
const ehJP = () => !!S.eu && /^joao paulo/.test(norm(S.eu.nome));
const avisoGestor = (o) => `<div class="card trava-gestor">${ic('lock')}<div><b>${esc(o)}: acesso do sócio gestor do sistema</b><div class="sub">Por segurança, só o sócio gestor (JP) vê e muda esta parte. Fale com ele.</div></div></div>`;
function telaEquipe() {
  const c = cfg(); const pode = podeSensivel(); const cods = S.ui.codigos || null;
  const chipsPapel = [['socio', 'Sócio'], ['gerente', 'Gerente'], ['cozinha', 'Chefe de chapa'], ['fritura', 'Chefe de fritura'], ['barista', 'Barista'], ['garcom', 'Gerente de mesas']].concat(ehGestor() ? [['gestor', 'Sócio gestor']] : []);
  const assumir = !temGestor() && ehJP() ? `<div class="card" style="border-color:var(--azul);background:var(--azul-cl);margin-bottom:12px"><b>${ic('shield_person')} Sócio gestor do sistema</b><p class="sub" style="margin:4px 0 8px">Relatórios, antifraude, equipe, códigos e dados da loja passam a ser só seus. Para criar outro gestor, só com o seu código.</p><button class="bt pri" data-a="assumirGestor">${ic('verified_user')} Assumir com o meu código</button></div>` : '';
  return `${assumir}<div class="grade" style="grid-template-columns:repeat(auto-fit,minmax(min(320px,100%),1fr))"><div class="card"><div class="entre"><h2 style="margin:0">Equipe</h2>${pode ? `<button class="bt ${cods ? 'ton' : ''}" data-a="verCodigos">${ic(cods ? 'visibility_off' : 'visibility')} ${cods ? 'Esconder códigos' : 'Ver códigos'}</button>` : ''}</div>
    <p class="sub">Cada pessoa tem um código de 4 números. Ele identifica quem fez cada mudança (não é senha de banco). ${pode ? 'Para trocar o código de alguém, toque na chave.' : 'Funções e códigos só o sócio gestor muda.'}</p>
    <table class="tab"><tr><th>Nome</th><th>Função</th><th class="n">${cods ? 'Código' : ''}</th></tr>${equipeOrdenada().map(p => `<tr><td style="min-width:84px;word-break:normal">${esc(p.nome)}</td><td style="width:100%">${pode && (p.papel !== 'gestor' || ehGestor()) ? `<select class="inp" style="min-height:34px;padding:4px 8px;width:100%;min-width:0" data-ch="papelPessoa" data-id="${p.id}">${PAPEIS.filter(([k]) => k !== 'gestor' || ehGestor() || p.papel === 'gestor').map(([k, l]) => `<option value="${k}" ${p.papel === k ? 'selected' : ''}>${l}</option>`).join('')}</select>` : `<span>${esc((PAPEIS.find(x => x[0] === p.papel) || [, p.papel])[1])}</span>`}</td><td class="n" style="white-space:nowrap">${cods ? `<b class="cod-ver">${esc(cods[p.id] || '—')}</b>` : ''}${pode && (p.papel !== 'gestor' || ehGestor()) ? `<button class="bt-ic" data-a="trocarCodigo" data-id="${p.id}" title="Alterar código">${ic('key')}</button><button class="bt-ic" data-a="tirarPessoa" data-id="${p.id}" title="Tirar da equipe">${ic('delete')}</button>` : ''}</td></tr>`).join('')}</table>
    ${pode ? `<div class="secao-t">Acrescentar</div>${campo('Nome', 'pNome', 'Nome')}${campo('Código (4 números)', 'pPin', '', 'numeric')}
    <div class="chips" style="margin-bottom:10px">${chipsPapel.map(([k, l]) => `<button class="chip ${(S.ui.pPapel || 'garcom') === k ? 'on' : ''}" data-a="pPapel" data-c="${k}">${l}</button>`).join('')}</div>
    <button class="bt pri" data-a="addPessoa">${ic('person_add')} Acrescentar</button>` : ''}</div>
    ${pode ? `<div class="card"><h2>Loja</h2>
    ${['lWa', 'lEnd', 'lPix', 'lPixNome', 'lPixCid', 'lTag', 'lMesas', 'lMin'].map(k => { if (F[k] == null) F[k] = { lWa: c.whatsapp, lEnd: c.endereco, lPix: (c.pix || {}).chave, lPixNome: (c.pix || {}).nome, lPixCid: (c.pix || {}).cidade, lTag: c.infiniteTag, lMesas: c.mesas, lMin: c.minPrato }[k]; return ''; }).join('')}
    ${campo('WhatsApp da casa', 'lWa', '31 9…', 'tel')}${campo('Endereço de retirada (Uber Flash)', 'lEnd', '')}${campo('Chave PIX', 'lPix', '')}${campo('Nome no PIX', 'lPixNome', '')}${campo('Cidade do PIX', 'lPixCid', '')}
    ${campo('InfiniteTag', 'lTag', 'seutrem')}${campo('Número de mesas', 'lMesas', '14', 'numeric')}${campo('Bebida com o prato entra em (min)', 'lMin', '15', 'numeric')}
    <button class="bt pri" data-a="salvarLoja">${ic('save')} Salvar</button>
    <p class="sub" style="margin-top:12px">Dados: ${DB.modo === 'nuvem' ? 'nuvem (Firebase)' : 'modo local (ensaio)'} · loja ${esc(LOJA)}</p></div>` : avisoGestor('Dados da loja (WhatsApp, PIX, mesas)')}</div>`; // v53: as freelas moram em Gestão > Funcionários
}
// JP assume o papel de gestor com o próprio código (só aparece enquanto não há gestor e só para ele)
A.assumirGestor = () => pedirPIN('Assumir sócio gestor do sistema', SOCIOS, async p => {
  if (temGestor()) { toast('Já existe um sócio gestor'); return; }
  if (p.id !== S.eu.id) { toast('Use o seu próprio código'); return; }
  await DB.mutate('config', 'main', c => { const x = (c.pessoas || []).find(y => y.id === p.id); if (!x || (c.pessoas || []).some(y => y.papel === 'gestor')) return undefined; x.papel = 'gestor'; c.logLoja = [{ t: agora(), quem: p.nome, o: p.nome + ' assumiu como sócio gestor do sistema' }].concat(c.logLoja || []).slice(0, 100); return c; });
  toast('Pronto: você é o sócio gestor do sistema');
});
// Ver os códigos da equipe (v22, JP 27/11/2026): o código nunca fica gravado (só a impressão SHA-256). Com o código do
// gestor, o navegador testa os 10 mil códigos possíveis contra a impressão de cada pessoa e mostra o de cada uma.
A.verCodigos = async () => {
  if (S.ui.codigos) { S.ui.codigos = null; render(); return; }
  pedirPIN('Ver os códigos da equipe', temGestor() ? ['gestor'] : SOCIOS, async p => {
    toast('Abrindo os códigos…');
    const alvo = {}; (cfg().pessoas || []).forEach(x => { if (x.h) alvo[x.h] = x.id; else if (x.pin != null) alvo['pin:' + x.pin] = x.id; });
    const out = {}; (cfg().pessoas || []).forEach(x => { if (x.pin != null) out[x.id] = String(x.pin); });
    for (let i = 0; i < 10000; i += 250) {
      const lote = []; for (let k = i; k < i + 250; k++) { const pin = String(k).padStart(4, '0'); lote.push(hashPin(pin).then(h => { if (alvo[h]) out[alvo[h]] = pin; })); }
      await Promise.all(lote);
    }
    S.ui.codigos = out; render();
    DB.mutate('config', 'main', c => { c.logLoja = [{ t: agora(), quem: p.nome, o: 'viu os códigos da equipe' }].concat(c.logLoja || []).slice(0, 100); return c; }).catch(() => {});
    clearTimeout(A._codT); A._codT = setTimeout(() => { S.ui.codigos = null; render(); }, 120000);
  });
};
A.pPapel = d => { S.ui.pPapel = d.c; render(); };
CH.papelPessoa = async (el, d) => {
  const novo = el.value;
  if (!podeSensivel()) { toast('Só o sócio gestor muda funções'); render(); return; }
  const alvo0 = (cfg().pessoas || []).find(p => p.id === d.id);
  if ((novo === 'gestor' || (alvo0 && alvo0.papel === 'gestor')) && !ehGestor()) { toast('Só o sócio gestor mexe nesse nível'); render(); return; }
  if (novo === 'gestor') { render(); return pedirPIN('Dar o nível de sócio gestor a ' + (alvo0 ? alvo0.nome : ''), ['gestor'], async g => { await DB.mutate('config', 'main', c => { const p = c.pessoas.find(x => x.id === d.id); if (!p) return undefined; c.logLoja = [{ t: agora(), quem: g.nome, o: p.nome + ': ' + p.papel + ' → gestor (autorizado por ' + g.nome + ')' }].concat(c.logLoja || []).slice(0, 100); p.papel = 'gestor'; return c; }); toast((alvo0 ? alvo0.nome : '') + ' agora é sócio gestor'); }); }
  if (alvo0 && alvo0.papel === 'gestor' && !(cfg().pessoas || []).some(p => p.id !== d.id && p.papel === 'gestor')) { toast('Precisa ficar pelo menos um sócio gestor'); render(); return; }
  const outrosTotais = (cfg().pessoas || []).filter(p => p.id !== d.id && ACESSO_TOTAL.includes(p.papel)).length;
  if (!ACESSO_TOTAL.includes(novo) && !outrosTotais) { toast('Precisa ficar pelo menos uma pessoa com acesso total'); render(); return; }
  await DB.mutate('config', 'main', c => { const p = c.pessoas.find(x => x.id === d.id); if (!p) return undefined; c.logLoja = [{ t: agora(), quem: quem(), o: p.nome + ': ' + p.papel + ' → ' + novo }].concat(c.logLoja || []).slice(0, 100); p.papel = novo; return c; });
  toast('Função alterada');
};
A.addPessoa = async () => {
  if (!F.pNome || !/^\d{4}$/.test(F.pPin || '')) { toast('Nome e código de 4 números'); return; }
  if (await pessoaPorPin(F.pPin)) { toast('Esse código já é de outra pessoa'); return; }
  if (!podeSensivel()) { toast('Só o sócio gestor acrescenta pessoas'); return; }
  const p = { id: uid(), nome: F.pNome.trim(), h: await hashPin(F.pPin), papel: S.ui.pPapel || 'garcom' };
  const grava = async (por) => { await DB.mutate('config', 'main', c => { c.pessoas.push(p); c.logLoja = [{ t: agora(), quem: por || quem(), o: p.nome + ' entrou na equipe como ' + p.papel }].concat(c.logLoja || []).slice(0, 100); return c; }); F.pNome = ''; F.pPin = ''; toast(p.nome + ' na equipe'); };
  if (p.papel === 'gestor') return pedirPIN('Criar outro sócio gestor: ' + p.nome, ['gestor'], g => grava(g.nome));
  return grava();
};
// Alterar o código de acesso de qualquer pessoa da equipe (JP, 25/11/2026): só com o código de um sócio.
// Primeiro o sócio autoriza; depois digita o código novo duas vezes. Grava só a impressão (SHA-256) e fica no log da loja.
A.trocarCodigo = d => {
  const alvo = (cfg().pessoas || []).find(p => p.id === d.id); if (!alvo) return;
  if (!podeSensivel() || (alvo.papel === 'gestor' && !ehGestor())) { toast('Só o sócio gestor troca códigos'); return; }
  pedirPIN('Alterar o código de ' + alvo.nome, temGestor() ? ['gestor'] : SOCIOS, socio => {
    F.novoPin = ''; F.novoPin2 = '';
    abrirModal({
      foco: 'novoPin',
      render: () => `<h2>Novo código de ${esc(alvo.nome)}</h2><p class="sub">Autorizado por ${esc(socio.nome)}. Escolha 4 números que ninguém da equipe use. O código antigo deixa de valer na hora; avise ${esc(alvo.nome)} do código novo.</p>
        <div class="campo"><label for="novoPin">Código novo (4 números)</label>${inputPin('novoPin', 'okNovo')}</div>
        <div class="campo"><label for="novoPin2">Repita o código novo</label>${inputPin('novoPin2', 'okNovo')}</div>
        <div class="linha"><button class="bt" data-a="fecharModal">Cancelar</button><button class="bt pri" data-a="okNovo">${ic('key')} Salvar código</button></div>`,
      async okNovo() {
        const n = String(F.novoPin || '').trim();
        if (!/^\d{4}$/.test(n)) { toast('O código tem 4 números'); return; }
        if (n !== String(F.novoPin2 || '').trim()) { toast('Os dois códigos não são iguais'); return; }
        const dono = await pessoaPorPin(n);
        if (dono && dono.id !== alvo.id) { toast('Esse código já é de outra pessoa'); return; }
        const h = await hashPin(n);
        await DB.mutate('config', 'main', c => {
          const p = (c.pessoas || []).find(x => x.id === alvo.id); if (!p) return undefined;
          p.h = h; delete p.pin;
          c.logLoja = [{ t: agora(), quem: socio.nome, o: 'código de acesso de ' + p.nome + ' alterado' }].concat(c.logLoja || []).slice(0, 100);
          return c;
        });
        F.novoPin = ''; F.novoPin2 = ''; fecharModal(); toast('Código de ' + alvo.nome + ' alterado por ' + socio.nome);
      }
    });
  });
};
A.tirarPessoa = d => { if (!podeSensivel()) { toast('Só o sócio gestor tira pessoas da equipe'); return; } const a0 = (cfg().pessoas || []).find(p => p.id === d.id); if (a0 && a0.papel === 'gestor' && !ehGestor()) return; if (d.id === (S.eu || {}).id) { toast('Você não pode se tirar'); return; } if (!confirm('Tirar da equipe?')) return; DB.mutate('config', 'main', c => { c.pessoas = c.pessoas.filter(p => p.id !== d.id); return c; }); };
A.salvarLoja = async () => {
  if (!podeSensivel()) { toast('Só o sócio gestor muda os dados da loja'); return; }
  await DB.mutate('config', 'main', c => {
    const novaChave = (F.lPix || '').trim();
    if (novaChave !== ((c.pix || {}).chave || '')) c.logLoja = [{ t: agora(), quem: quem(), o: 'chave PIX: ' + ((c.pix || {}).chave || '(vazia)') + ' → ' + novaChave }].concat(c.logLoja || []).slice(0, 100);
    c.whatsapp = F.lWa || ''; c.endereco = F.lEnd || ''; c.pix = { chave: novaChave, nome: F.lPixNome || 'SEU TREM', cidade: F.lPixCid || 'Belo Horizonte' };
    c.infiniteTag = (F.lTag || 'seutrem').replace(/^\$/, ''); c.mesas = Math.max(1, +F.lMesas || 14); c.minPrato = Math.max(1, +F.lMin || 15); return c;
  });
  toast('Loja salva');
};
// v52 (JP, 13/12/2026): "refinar a visualização do cardápio: mais didático, intuitivo, claro, visualmente mais envolvente e bonito". Era
// uma tabela, que no celular quebrava letra por letra. Agora é uma vitrine: as categorias no alto, com a cor e o ícone que o cliente
// já vê no link, e cada item num card com o que importa (nome, o que leva, como sai na cozinha, preço) e dois toques: ligado e esgotado.
function telaCardapio() {
  const ex = extrasAtuais(); const todos = C.fixos.map(p => ({ p, x: false })).concat(ex.map(p => ({ p: Object.assign({ desc: p.ingredientes || '', setor: 'bar' }, p), x: true })));
  const ordem = ORDEM_CATS.concat([...new Set(todos.map(y => y.p.cat))].filter(n => n && !ORDEM_CATS.includes(n)));
  const q = norm(F.cpQ || ''); const fl = S.ui.cpFiltro || ''; const bate = ({ p }) => (!q || norm([p.nome, p.ab, p.desc, p.cod].join(' ')).includes(q)) && (!fl || (fl === 'off' ? p.ativo === false : esgotado(p.cod)));
  const cats = ordem.map(n => ({ n, k: catK(n), l: todos.filter(y => y.p.cat === n), v: todos.filter(y => y.p.cat === n && bate(y)) })).filter(c => c.l.length);
  const sel = !q && !fl && cats.some(c => c.n === S.ui.cpCat) ? S.ui.cpCat : ''; const nOff = todos.filter(y => y.p.ativo === false).length, nEsg = todos.filter(y => esgotado(y.p.cod)).length;
  const ops = p => (p.grupos || []).map(g => `<span class="cp-op"><b>${esc(g.t)}</b> ${esc(g.ops.map(o => o.n + (o.mais ? ' +' + Rc(o.mais) : '')).join(', '))}</span>`).join('');
  const card = ({ p, x }) => { const k = catK(p.cat), off = p.ativo === false, es = esgotado(p.cod);
    return `<div class="cp-i${off ? ' off' : ''}${es ? ' esg' : ''}" style="--c:${k.cor};--b:${k.bg}"><button class="cp-ab" data-a="${x ? 'extraEditar' : 'fixoEditar'}" data-c="${p.cod}" title="Tocar para editar"><span class="cp-f">${p.foto ? `<img src="${esc(p.foto)}" alt="" loading="lazy">` : ic(icProd(p))}<i>${p.cod}</i></span>
      <span class="cp-tx"><b>${esc(p.nome)}</b>${p.desc ? `<span class="cp-d">${esc(p.desc)}</span>` : ''}${ops(p)}<span class="cp-tags">${p.ab ? `<span class="tag cinza">${p.setor === 'bar' ? 'bar' : 'TV'}: ${esc(p.ab)}</span>` : ''}${x && comboDe(p) ? `<span class="tag combo">combo: ${esc(ROT_COMBO[comboDe(p)] || comboDe(p))}</span>` : ''}${p.editado ? '<span class="tag aviso">editado</span>' : ''}${p.novo ? '<span class="tag ok">novo</span>' : ''}</span></span>
      <span class="cp-p"><b>${p.precoLivre ? 'R$ 17 a 30' : R(p.preco)}</b>${p.precoDelivery ? `<small>delivery ${R(p.precoDelivery)}</small>` : ''}${ic('edit')}</span></button>
      <div class="cp-pe"><label class="cp-sw"><input type="checkbox" data-ch="${x ? 'extraAtivo' : 'fixoAtivo'}" data-c="${p.cod}" ${off ? '' : 'checked'}><i></i><span>${off ? 'Fora do cardápio' : 'No cardápio'}</span></label>${off || p.tipo === 'adicional' ? '' : `<button class="cp-es ${es ? 'on' : ''}" data-a="esgotar" data-c="${p.cod}">${ic(es ? 'undo' : 'block')} ${es ? 'Esgotado hoje · voltou' : 'Esgotou hoje'}</button>`}</div></div>`; };
  const chip = (c, i, t, n, cor) => `<button class="cat-chip ${(sel || '') === c && !fl ? 'on' : ''}" style="--c:${cor}" data-a="cpCat" data-c="${esc(c)}">${ic(i)} ${esc(t)} <small>${n}</small></button>`;
  const vis = cats.filter(c => (!sel || c.n === sel) && c.v.length);
  return `<div class="cp2"><div class="cp-cab"><div><h2>${ic('menu_book')} Cardápio</h2><p class="sub">Toque num item para mudar nome, preço ou descrição. O que você muda chega na hora ao garçom, às telas da cozinha e ao link do WhatsApp.</p></div>
      <div class="linha"><button class="bt pri" data-a="fixoNovo">${ic('add')} Novo prato</button><button class="bt ton" data-a="extraNovo">${ic('add')} Nova bebida ou doce</button></div></div>
    <div class="cp-fixo"><div class="busca">${ic('search')}<input id="cpQ" data-f="cpQ" data-vivo placeholder="Procurar por nome, código ou ingrediente" autocomplete="off" value="${esc(F.cpQ || '')}"></div>
    <div class="cp-cats" data-rola="cpcats">${chip('', 'apps', 'Tudo', todos.length, '#3c4043')}${cats.map(c => chip(c.n, c.k.ic, c.k.chip || c.n, c.l.length, c.k.cor)).join('')}</div></div>
    ${nOff || nEsg ? `<div class="chips cp-fl">${nEsg ? `<button class="chip ${fl === 'esg' ? 'on' : ''}" data-a="cpFiltro" data-c="esg">${ic('block')} Esgotados hoje · ${nEsg}</button>` : ''}${nOff ? `<button class="chip ${fl === 'off' ? 'on' : ''}" data-a="cpFiltro" data-c="off">${ic('visibility_off')} Fora do cardápio · ${nOff}</button>` : ''}</div>` : ''}
    ${vis.map(c => `<section class="cp-sec"><div class="sec-t"><span class="sec-ic" style="background:${c.k.bg};color:${c.k.cor}">${ic(c.k.ic)}</span>${esc(c.k.titulo || c.n)}</div><div class="cp-g">${c.v.map(card).join('')}</div></section>`).join('') || '<div class="vazio">Nada encontrado.</div>'}
    <p class="sub cp-rod">${ic('info')} O que vem dentro de cada combo e as regras de preço (2 adicionais por R$ 10, Bitrem e CTB nos combos da mesa) seguem fixos: para mudar, peça ao Claude.</p></div>`;
}
A.cpCat = d => { S.ui.cpCat = d.c; S.ui.cpFiltro = ''; F.cpQ = ''; render(); };
A.cpFiltro = d => { S.ui.cpFiltro = S.ui.cpFiltro === d.c ? '' : d.c; render(); };
// --- edição do cardápio fixo (grava em config.fixosCfg; fica registrado no log da loja) ---
async function salvarFixos(fn, log) {
  await DB.mutate('config', 'main', c => {
    const fc = clone(c.fixosCfg || {}); fc.edit = fc.edit || {}; fc.novos = Array.isArray(fc.novos) ? fc.novos : [];
    const r = fn(fc); if (r === false) return undefined;
    c.fixosCfg = fc; c.logLoja = [{ t: agora(), quem: quem(), o: 'cardápio fixo: ' + log }].concat(c.logLoja || []).slice(0, 100); return c;
  });
}
CH.fixoAtivo = async (el, d) => {
  const cod = +d.c; const p = P[cod]; if (!p) return;
  await salvarFixos(fc => { const n = fc.novos.find(x => x.cod === cod); if (n) n.ativo = el.checked; else { fc.edit[cod] = Object.assign(fc.edit[cod] || {}, { ativo: el.checked }); } }, p.nome + (el.checked ? ' ligado' : ' desligado'));
};
A.fixoEditar = d => modalFixo(P[+d.c], null);
A.fixoNovo = () => modalFixo(null, 'Burguers');
// Glúten do prato (o pão brioche de trigo já entra sozinho em todo burguer)
const GL_OPS = [['isca', 'Isca empanada (só no fubá)'], ['onion', 'Onion rings dentro (sai na alergia)'], ['trigo', 'Tortilha de trigo'], ['oniprato', 'O prato é de onion rings']];
// Categorias em que se cria item novo, com o tipo que o sistema entende e a faixa de códigos
const CATS_NOVO = { 'Burguers': { tipo: 'burguer', setor: 'cozinha', chapa: 'burguer', de: 12 }, 'Aperitivos': { tipo: 'aperitivo', setor: 'cozinha', de: 29 }, 'Adicionais': { tipo: 'adicional', setor: 'cozinha', combina: true, de: 76 }, 'Acompanhamentos e sobremesas': { tipo: 'simples', setor: 'cozinha', de: 88 } };
function modalFixo(p, catNova) {
  const novo = !p; const base = p && C.FIXOS_BASE.find(b => b.cod === p.cod);
  let cat = p ? p.cat : catNova;
  const livre = c => { const usados = new Set(C.fixos.map(x => x.cod).concat(extrasAtuais().map(x => x.cod))); let n = CATS_NOVO[c].de; while (usados.has(n)) n++; return n; };
  const num = v => v == null || v === '' ? '' : String(v).replace('.', ',');
  Object.assign(F, { fxNome: p ? p.nome : '', fxAb: p ? p.ab || '' : '', fxCod: String(p ? p.cod : livre(cat)), fxPreco: p ? num(p.preco) : '', fxDel: p ? num(p.precoDelivery) : '', fxDesc: p ? p.desc || '' : '', fxSelo: p ? p.selo || '' : '', fxEco: p ? p.economia || '' : '' });
  let gl = new Set(String((p && p.gl) || '').split(' ').filter(k => GL_OPS.some(o => o[0] === k)));
  let setor = p ? p.setor : (CATS_NOVO[cat] || {}).setor || 'cozinha'; let combina = p ? !!p.combina : true;
  const tipo = () => p ? p.tipo : CATS_NOVO[cat].tipo;
  const temGl = () => setor === 'cozinha' && ['burguer', 'aperitivo', 'simples'].includes(tipo());
  // Leva da TV: a proteína do burguer e o tamanho das fritas da porção (v12)
  let prot = JSON.stringify((p && p.prot) || ['soja']); let fritas = (p && p.fritas) || '';
  const PROT_OPS = [['["soja"]', 'Soja'], ['["gb"]', 'Grão de bico'], ['["soja","gb"]', 'Soja + grão de bico'], ['[]', 'Sem proteína (recheio)']];
  abrirModal({
    foco: 'fxNome',
    render: () => `<div class="entre"><h2>${novo ? 'Novo item do cardápio' : 'Editar ' + esc(p.nome)}</h2><button class="bt-ic" data-a="fecharModal">${ic('close')}</button></div>
      ${novo ? `<div class="chips" style="margin:6px 0 12px">${Object.keys(CATS_NOVO).map(c => `<button class="chip ${cat === c ? 'on' : ''}" data-a="cat" data-c="${c}">${c}</button>`).join('')}</div>` : `<p class="sub" style="margin:2px 0 12px">${esc(p.cat)}${base ? ' · do cardápio A3' : ' · item novo'}</p>`}
      ${campo('Nome', 'fxNome', 'Ex.: Trem Vegano')}
      <div class="linha"><div style="flex:2">${campo('Abreviação na TV (caixa alta)', 'fxAb', 'Ex.: TV')}</div><div style="flex:1">${novo ? campo('Código', 'fxCod', '', 'numeric') : `<div class="campo"><label>Código</label><div class="inp" style="background:#f1f3f4">${p.cod}</div></div>`}</div></div>
      <div class="linha"><div style="flex:1">${campo('Preço (R$)', 'fxPreco', '35', 'decimal')}</div>${tipo() === 'adicional' ? '' : `<div style="flex:1">${campo('Preço no delivery (opcional)', 'fxDel', '', 'decimal')}</div>`}</div>
      ${tipo() === 'adicional' ? `<label class="sub" style="display:flex;gap:8px;align-items:center;margin:0 0 12px"><button class="chip ${combina ? 'on' : ''}" data-a="comb">${ic(combina ? 'check_box' : 'check_box_outline_blank')} Entra no combo de adicionais (2 por R$ 10 · 3 por R$ 12)</button></label>` : `<div class="campo"><label for="fxDesc">Descrição (aparece no link do WhatsApp e no garçom)</label><textarea id="fxDesc" class="inp" data-f="fxDesc" placeholder="Ingredientes, como vem">${esc(F.fxDesc)}</textarea></div>`}
      ${tipo() === 'simples' && novo ? `<div class="campo"><label>Sai de onde</label><div class="chips">${[['cozinha', 'Cozinha (TV)'], ['bar', 'Bar (garçom)']].map(([k, l]) => `<button class="chip ${setor === k ? 'on' : ''}" data-a="set" data-c="${k}">${l}</button>`).join('')}</div></div>` : ''}
      ${tipo() === 'burguer' ? `<div class="campo"><label>Proteína (conta na leva da TV)</label><div class="chips">${PROT_OPS.map(([k, l]) => `<button class="chip ${prot === k ? 'on' : ''}" data-a="prot" data-c='${k}'>${l}</button>`).join('')}</div></div>` : ''}
      ${temGl() && tipo() !== 'burguer' ? `<div class="campo"><label>Fritas que acompanham (contam na leva da TV)</label><div class="chips">${[['', 'Nenhuma'], ['P', 'Fritas P'], ['M', 'Fritas M'], ['G', 'Fritas G']].map(([k, l]) => `<button class="chip ${fritas === k ? 'on' : ''}" data-a="fri" data-c="${k}">${l}</button>`).join('')}</div></div>` : ''}
      ${temGl() ? `<div class="campo"><label>Glúten (o que muda no pedido sem glúten)${tipo() === 'burguer' ? ' · o pão brioche já entra sozinho' : ''}</label><div class="chips">${GL_OPS.map(([k, l]) => `<button class="chip ${gl.has(k) ? 'on verm' : ''}" data-a="gl" data-c="${k}">${ic(gl.has(k) ? 'check_box' : 'check_box_outline_blank')} ${l}</button>`).join('')}</div></div>` : ''}
      ${tipo() === 'adicional' ? '' : `<div class="linha"><div style="flex:1">${campo('Selo (opcional)', 'fxSelo', 'Ex.: Lançamento')}</div><div style="flex:2">${campo('Economia (combos, opcional)', 'fxEco', 'Ex.: Separado R$ 37 · economize R$ 9')}</div></div>`}
      <div class="linha">${novo ? '' : base ? (p.editado ? `<button class="bt txt" data-a="restaurar">${ic('restart_alt')} Voltar ao original</button>` : '') : `<button class="bt txt verm" data-a="tirar">${ic('delete')} Tirar da lista</button>`}<span style="flex:1"></span><button class="bt" data-a="fecharModal">Cancelar</button><button class="bt pri" data-a="ok">${ic('save')} Salvar</button></div>`,
    cat(d) { cat = d.c; setor = CATS_NOVO[cat].setor; F.fxCod = String(livre(cat)); pintarModal(); },
    set(d) { setor = d.c; pintarModal(); },
    gl(d) { if (gl.has(d.c)) gl.delete(d.c); else gl.add(d.c); pintarModal(); },
    comb() { combina = !combina; pintarModal(); },
    prot(d) { prot = d.c; pintarModal(); },
    fri(d) { fritas = d.c; pintarModal(); },
    async restaurar() {
      if (!confirm('Voltar ' + p.nome + ' ao original do cardápio A3?')) return;
      await salvarFixos(fc => { delete fc.edit[p.cod]; }, p.nome + ' voltou ao original');
      fecharModal(); toast(p.nome + ' voltou ao original');
    },
    async tirar() {
      if (!confirm('Tirar ' + p.nome + ' da lista? (Para pausar, é melhor desligar.)')) return;
      await salvarFixos(fc => { const i = fc.novos.findIndex(x => x.cod === p.cod); if (i < 0) return false; fc.novos.splice(i, 1); }, p.nome + ' tirado');
      fecharModal(); toast(p.nome + ' tirado da lista');
    },
    async ok() {
      const nome = (F.fxNome || '').trim(); const preco = r2(parseFloat(String(F.fxPreco || '').replace(',', '.')) || 0);
      const del = r2(parseFloat(String(F.fxDel || '').replace(',', '.')) || 0);
      if (!nome) { toast('Ponha o nome'); return; }
      if (!(preco > 0)) { toast('Ponha o preço'); return; }
      const campos = { nome, ab: (F.fxAb || '').trim().toUpperCase(), preco, precoDelivery: del || null, desc: (F.fxDesc || '').trim(), selo: (F.fxSelo || '').trim(), economia: (F.fxEco || '').trim() };
      if (temGl()) campos.gl = Array.from(gl).join(' ');
      if (tipo() === 'burguer') campos.prot = JSON.parse(prot);
      else if (temGl()) campos.fritas = fritas;
      if (tipo() === 'adicional') { campos.combina = combina; delete campos.desc; delete campos.precoDelivery; }
      if (novo) {
        const cod = parseInt(F.fxCod, 10);
        if (!(cod > 0)) { toast('Código inválido'); return; }
        if (P[cod] || C.fixos.some(x => x.cod === cod) || extrasAtuais().some(x => x.cod === cod)) { toast('O código ' + cod + ' já é de outro item'); return; }
        const k = CATS_NOVO[cat];
        const item = Object.assign({ cod, cat, tipo: k.tipo, setor: k.tipo === 'simples' ? setor : k.setor, ativo: true }, k.chapa ? { chapa: k.chapa } : {}, campos);
        await salvarFixos(fc => { fc.novos.push(item); }, 'novo ' + nome + ' (' + R(preco) + ')');
      } else if (base) {
        // Grava só o que ficou diferente do original do menu.js
        const dif = {}; Object.keys(campos).forEach(k => { const o = base[k] == null ? (k === 'gl' ? '' : k === 'precoDelivery' ? null : '') : base[k]; if (JSON.stringify(campos[k]) !== JSON.stringify(o)) dif[k] = campos[k]; });
        await salvarFixos(fc => { const a = fc.edit[p.cod] || {}; const ativoAntes = a.ativo; fc.edit[p.cod] = Object.assign(dif, ativoAntes === undefined ? {} : { ativo: ativoAntes }); if (!Object.keys(fc.edit[p.cod]).length) delete fc.edit[p.cod]; }, 'editou ' + nome + ' (' + R(preco) + ')');
      } else {
        await salvarFixos(fc => { const n = fc.novos.find(x => x.cod === p.cod); if (!n) return false; Object.assign(n, campos); }, 'editou ' + nome + ' (' + R(preco) + ')');
      }
      fecharModal(); toast(nome + ' salvo');
    }
  });
}
// --- edição das bebidas e sobremesas (grava em config.extras; fica registrado no log da loja) ---
// Opções em texto, uma por linha:  Sabor: Groselha=GRO, Pitanga=PIT   ·   Tamanho: 500 ml, 900 ml=900+15
function opsParaTexto(gs) { return (gs || []).map(g => g.t + ': ' + g.ops.map(o => o.n + (o.ab ? '=' + o.ab : '') + (o.mais ? '+' + String(o.mais).replace('.', ',') : '')).join(', ')).join('\n'); }
function textoParaOps(txt) {
  return String(txt || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(l => {
    const i = l.indexOf(':'); if (i < 1) return null;
    const ops = l.slice(i + 1).split(',').map(s => s.trim()).filter(Boolean).map(s => {
      const m = s.match(/^(.*?)(?:\s*\+\s*(\d+(?:[.,]\d+)?))?$/); let corpo = m[1].trim(); const mais = m[2] ? +m[2].replace(',', '.') : 0;
      const k = corpo.indexOf('='); const n = (k >= 0 ? corpo.slice(0, k) : corpo).trim(); const ab = k >= 0 ? corpo.slice(k + 1).trim().toUpperCase() : '';
      return { n, ab, mais };
    }).filter(o => o.n);
    return ops.length ? { t: l.slice(0, i).trim(), ops } : null;
  }).filter(Boolean);
}
async function salvarExtras(fn, log) {
  await DB.mutate('config', 'main', c => {
    const lista = Array.isArray(c.extras) ? aplicarAjustesExtras(c.extras, c.ajustesExtras) : clone(C.EXTRAS);
    const r = fn(lista); if (r === false) return undefined;
    c.extras = lista; c.ajustesExtras = idsAjustesExtras(); c.logLoja = [{ t: agora(), quem: quem(), o: 'cardápio: ' + log }].concat(c.logLoja || []).slice(0, 100); return c;
  });
}
CH.extraAtivo = async (el, d) => {
  const cod = +d.c; const p = extrasAtuais().find(x => x.cod === cod);
  if (el.checked && !(p.preco > 0)) { toast('Ponha o preço antes de ligar'); el.checked = false; return; }
  await salvarExtras(l => { const x = l.find(y => y.cod === cod); if (!x) return false; x.ativo = el.checked; }, p.nome + (el.checked ? ' ligado' : ' desligado'));
};
A.extraNovo = () => modalExtra(null);
A.extraEditar = d => modalExtra(extrasAtuais().find(x => x.cod === +d.c));
function modalExtra(p) {
  const novo = !p;
  const livres = () => { const usados = new Set(C.fixos.map(x => x.cod).concat(extrasAtuais().map(x => x.cod))); let c = 108; while (usados.has(c)) c++; return c; };
  Object.assign(F, { exNome: p ? p.nome : '', exAb: p ? p.ab || '' : '', exCod: String(p ? p.cod : livres()), exPreco: p ? String(p.preco).replace('.', ',') : '', exDel: p && p.precoDelivery ? String(p.precoDelivery).replace('.', ',') : '', exIng: p ? p.ingredientes || '' : '', exOps: p ? opsParaTexto(p.grupos) : '' });
  let cat = p ? p.cat : 'Bebidas'; F.exLiga = p ? p.ativo !== false : true;
  let comboX = p ? comboDe(p) : '';
  abrirModal({
    foco: 'exNome',
    render: () => `<div class="entre"><h2>${novo ? 'Novo item' : 'Editar ' + esc(p.nome)}</h2><button class="bt-ic" data-a="fecharModal">${ic('close')}</button></div>
      <div class="chips" style="margin:6px 0 12px">${['Bebidas', 'Sobremesas', 'Combos do bar'].map(c => `<button class="chip ${cat === c ? 'on' : ''}" data-a="cat" data-c="${c}">${c}</button>`).join('')}</div>
      ${campo('Nome', 'exNome', 'Ex.: Soda italiana')}
      <div class="linha"><div style="flex:2">${campo('Abreviação no bar (caixa alta)', 'exAb', 'Ex.: SODA')}</div><div style="flex:1">${campo('Código', 'exCod', '', 'numeric')}</div></div>
      <div class="linha"><div style="flex:1">${campo('Preço (R$)', 'exPreco', '16', 'decimal')}</div><div style="flex:1">${campo('Preço no delivery (opcional)', 'exDel', '', 'decimal')}</div></div>
      <div class="campo"><label for="exIng">Ingredientes e montagem</label><textarea id="exIng" class="inp" data-f="exIng" placeholder="Ex.: limão espremido, destilado, açúcar, sabor e água com gás">${esc(F.exIng)}</textarea></div>
      <div class="campo"><label for="exOps">Opções (uma por linha; Nome=ABREVIAÇÃO e +valor quando aumenta o preço)</label><textarea id="exOps" class="inp" data-f="exOps" placeholder="Sabor: Groselha=GRO, Pitanga=PIT, Mix=MIX&#10;Tamanho: 500 ml, 900 ml=900+15">${esc(F.exOps)}</textarea>
        <span class="sub">Ex.: Belorihills + Gin + Pitanga sai no bar como BELO GIN PIT. Cada linha vira uma pergunta por toque no link do WhatsApp e no garçom; com Mix, o cliente toca nos sabores.</span></div>
      ${cat === 'Bebidas' ? `<div class="campo"><label>Entra no combo do burguer como</label><div class="chips">${[['', 'Não entra'], ['sucoRefri', 'Suco ou refri'], ['soda', 'Soda italiana'], ['cerveja', 'Cerveja'], ['drink', 'Drink da casa']].map(([k, l]) => `<button class="chip ${comboX === k ? 'on' : ''}" data-a="cmb" data-c="${k}">${l}</button>`).join('')}</div><span class="sub">Aparece como opção por toque na bebida do combo, no link do WhatsApp e no garçom.</span></div>` : ''}
      <label class="sub" style="display:flex;gap:8px;align-items:center;margin:4px 0 12px"><input type="checkbox" class="ck" data-f="exLiga" ${F.exLiga ? 'checked' : ''}> Ativo (aparece no garçom e na página de pedido)</label>
      <div class="linha">${novo ? '' : `<button class="bt txt verm" data-a="tirar">${ic('delete')} Tirar da lista</button>`}<span style="flex:1"></span><button class="bt" data-a="fecharModal">Cancelar</button><button class="bt pri" data-a="ok">${ic('save')} Salvar</button></div>`,
    cat(d) { cat = d.c; pintarModal(); },
    cmb(d) { comboX = d.c; pintarModal(); },
    async tirar() {
      if (!confirm('Tirar ' + p.nome + ' da lista? (Para pausar, é melhor desligar.)')) return;
      await salvarExtras(l => { const i = l.findIndex(y => y.cod === p.cod); if (i < 0) return false; l.splice(i, 1); }, p.nome + ' tirado');
      fecharModal(); toast(p.nome + ' tirado da lista');
    },
    async ok() {
      const nome = (F.exNome || '').trim(); const cod = parseInt(F.exCod, 10); const preco = r2(parseFloat(String(F.exPreco || '').replace(',', '.')) || 0);
      const del = r2(parseFloat(String(F.exDel || '').replace(',', '.')) || 0);
      if (!nome) { toast('Ponha o nome'); return; }
      if (!(cod > 0)) { toast('Código inválido'); return; }
      if (C.fixos.some(x => x.cod === cod) || extrasAtuais().some(x => x.cod === cod && (!p || x.cod !== p.cod))) { toast('O código ' + cod + ' já é de outro item'); return; }
      const liga = !!F.exLiga;
      if (liga && !(preco > 0)) { toast('Ponha o preço (ou desligue o item)'); return; }
      const grupos = textoParaOps(F.exOps);
      const item = { cod, nome, ab: (F.exAb || '').trim().toUpperCase(), preco, cat, ingredientes: (F.exIng || '').trim(), setor: 'bar', tipo: grupos.length || cat === 'Bebidas' ? 'bebida' : 'simples', ativo: liga };
      if (del) item.precoDelivery = del; if (grupos.length) item.grupos = grupos;
      if (cat === 'Bebidas') item.combo = comboX;
      await salvarExtras(l => { const i = p ? l.findIndex(y => y.cod === p.cod) : -1; if (i >= 0) l[i] = item; else l.push(item); }, (novo ? 'novo ' : 'editou ') + nome + ' (' + R(preco) + ')');
      fecharModal(); toast(nome + ' salvo');
    }
  });
}
// ================= freelas da semana (JP, 04/12/2026) =================
// Em Equipe e loja: os freelas da semana (função, dia, horário combinado), a chegada e a saída marcadas na hora e o
// cálculo do que pagar a cada um: horas trabalhadas × valor da hora da função + deslocamento do dia. A refeição do dia
// só se conta (não vira dinheiro). Coleção `freelas`, um doc por semana (id = a segunda-feira, aaaa-mm-dd):
// { semana, linhas:[{id, nome, funcao, dia, pEnt, pSai, ent, sai, desloc, refeicao, vh, vd}], pagos:{nome: {em, por, valor}} }.
// O valor da hora e o do deslocamento ficam gravados na linha quando ela nasce: mudar os valores não mexe em semana passada.
const FREELA_FUNCOES = [['chapa', 'Chapa'], ['fritadeira', 'Fritadeira'], ['atendente', 'Atendente de mesa'], ['gmesas', 'Gerente de mesas'], ['ggeral', 'Gerente geral'], ['outro', 'Outra função'], ['socio', 'Sócio na casa']]; // v51: as funções do arquivo da escala
const FREELA_PADRAO = { chapa: 20, fritadeira: 16, atendente: 15, gmesas: 15, ggeral: 20, outro: 15, treino: 10, desloc: 25 };
// v38 (JP, 05/12/2026): "sem freela" por função em cada noite (semFreela[dia][funcao] = { por, em }: ninguém contratado
// para aquela função naquele dia) e extras de treino: gente chamada para treinar, a R$ 10/h + deslocamento + refeição,
// com nome, horário, função e uma caixa de texto (expectativas no começo, análise final no fim da noite). A linha extra
// tem extra: true e nota; o valor da hora é o do treino, qualquer que seja a função que a pessoa treina.
const FREELA_BASE = ['chapa', 'fritadeira', 'atendente'];
const DIAS_SEM = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
const freelaValores = () => Object.assign({}, FREELA_PADRAO, cfg().freelaValores || {});
const diaDe = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d); };
const segundaDe = dt => { const d = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate()); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return ymd(d); };
const somaDias = (s, n) => { const d = diaDe(s); d.setDate(d.getDate() + n); return ymd(d); };
const ddmm = s => s.slice(8, 10) + '/' + s.slice(5, 7);
const hhmmAgora = () => { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
const minDe = t => { const m = /^(\d{1,2}):(\d{2})$/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : null; };
// minutos entre entrada e saída; saída menor que a entrada = passou da meia-noite
const minutosFreela = (a, b) => { const x = minDe(a), y = minDe(b); if (x == null || y == null) return 0; let d = y - x; if (d < 0) d += 1440; return d; };
const txtHoras = m => Math.floor(m / 60) + 'h' + String(m % 60).padStart(2, '0');
function contaFreela(l) {
  const min = minutosFreela(l.ent, l.sai); const veio = !!l.ent;
  const horas = l.fixoC != null ? (veio && l.sai ? +l.fixoC || 0 : 0) : Math.round(min / 60 * l.vh * 100) / 100; const desl = veio && l.desloc !== false ? (+l.vd || 0) : 0;
  return { min, horas, desl, total: Math.round((horas + desl) * 100) / 100, prev: minutosFreela(l.pEnt, l.pSai), aberto: veio && !l.sai };
}
// v34 (JP, 04/12/2026): a grade da semana virou o calendário do mês, no estilo da folhinha (domingo a sábado, domingos
// e feriados em vermelho, fases da lua). O toque no dia abre a noite: quem vem, horário combinado, horário real e a soma
// do que pagar. Os dados seguem na coleção `freelas`, um doc por semana (segunda-feira): o mês ouve as semanas que toca.
let frOffs = {}; S.frDocs = {};
function assinarFreelas(ids) {
  Object.keys(frOffs).forEach(id => { if (!ids.includes(id)) { frOffs[id](); delete frOffs[id]; delete S.frDocs[id]; } });
  ids.forEach(id => { if (!frOffs[id]) frOffs[id] = DB.listenDoc('freelas', id, d => { S.frDocs[id] = d || { semana: id, linhas: [], pagos: {} }; renderDados(); }); });
}
const mesFreela = () => S.ui.frMes || diaComercial(agora()).slice(0, 7);
const semDoDia = dia => segundaDe(diaDe(dia));
const linhasDoDia = dia => (((S.frDocs[semDoDia(dia)] || {}).linhas) || []).filter(l => l.dia === dia);
// v51: os links da escala já enviados acompanham cada mudança (escPublicar)
const mudaFreelas = (sem, fn) => DB.mutate('freelas', sem, c => { c = c || { semana: sem, linhas: [], pagos: {} }; c.linhas = c.linhas || []; c.pagos = c.pagos || {}; return fn(c) === false ? undefined : c; }).then(r => { if (r && r.linhas) escPublicar(sem, r); return r; });
const mudaLinhaFr = (sem, lid, fn) => mudaFreelas(sem, c => { const l = c.linhas.find(x => x.id === lid); if (!l) return false; fn(l, c); });
function novaLinhaFr(c, funcao, dia, nome, extra) {
  const v = freelaValores(); const ant = c.linhas.filter(x => x.funcao === funcao && x.pEnt && !x.extra === !extra).slice(-1)[0] || {};
  return Object.assign({ id: uid().slice(0, 8), nome: nome || '', funcao, dia, pEnt: ant.pEnt || '', pSai: ant.pSai || '', ent: '', sai: '', desloc: true, refeicao: true, vh: extra ? v.treino : (v[funcao] || v.outro), vd: v.desloc }, extra ? { extra: true, nota: '' } : {});
}
// quem ainda não chegou segue os valores atuais; na chegada o valor fica gravado na linha
// v51: sócio não custa; quem tem valor próprio combinado (vhC, vdC, do arquivo da escala) segue o dele
const valFr = l => { if (l.socio || l.funcao === 'socio') return { vh: 0, vd: 0 }; if (l.ent) return { vh: +l.vh || 0, vd: +l.vd || 0 }; const v = freelaValores(); return { vh: l.vhC != null ? +l.vhC : l.extra ? v.treino : (v[l.funcao] || v.outro), vd: l.vdC != null ? +l.vdC : v.desloc }; };
const semDoDiaFr = dia => (((S.frDocs[semDoDia(dia)] || {}).semFreela) || {})[dia] || {};
// v55: fixoC = valor fechado do serviço (faxina, produção de blends), sem conta de horas; det = o que a equipe lê na escala
const prevFreela = l => { const p = minutosFreela(l.pEnt, l.pSai); const x = valFr(l); if (l.fixoC != null && !l.socio) return (+l.fixoC || 0) + (l.desloc !== false ? x.vd : 0); return p ? Math.round(p / 60 * x.vh * 100) / 100 + (l.desloc !== false ? x.vd : 0) : 0; };
// o que a noite custa: o real de quem já chegou, o previsto (combinado) de quem ainda não chegou
const somaNoite = ls => ls.reduce((a, l) => { const k = contaFreela(l); if (l.ent) a.real += k.total; else a.prev += prevFreela(l); return a; }, { real: 0, prev: 0 });

// ---- fases da lua (Meeus, Astronomical Algorithms, cap. 49), na hora do aparelho ----
function luaFase(k, q) {
  const T = k / 1236.85, rad = Math.PI / 180, s = Math.sin, c = Math.cos;
  let jde = 2451550.09766 + 29.530588861 * k + 0.00015437 * T * T - 0.00000015 * T ** 3 + 0.00000000073 * T ** 4;
  const E = 1 - 0.002516 * T - 0.0000074 * T * T;
  const M = (2.5534 + 29.1053567 * k - 0.0000014 * T * T) * rad;
  const Mp = (201.5643 + 385.81693528 * k + 0.0107582 * T * T + 0.00001238 * T ** 3) * rad;
  const Fa = (160.7108 + 390.67050284 * k - 0.0016118 * T * T) * rad;
  const Om = (124.7746 - 1.56375588 * k + 0.0020672 * T * T) * rad;
  if (q === 0 || q === 2) {
    const t = q === 0 ? [-0.40720, 0.17241, 0.01608, 0.01039, 0.00739, -0.00514, 0.00208] : [-0.40614, 0.17302, 0.01614, 0.01043, 0.00734, -0.00515, 0.00209];
    jde += t[0] * s(Mp) + t[1] * E * s(M) + t[2] * s(2 * Mp) + t[3] * s(2 * Fa) + t[4] * E * s(Mp - M) + t[5] * E * s(Mp + M) + t[6] * E * E * s(2 * M);
  } else {
    jde += -0.62801 * s(Mp) + 0.17172 * E * s(M) - 0.01183 * E * s(Mp + M) + 0.00862 * s(2 * Mp) + 0.00804 * s(2 * Fa) + 0.00454 * E * s(Mp - M) + 0.00204 * E * E * s(2 * M);
    const W = 0.00306 - 0.00038 * E * c(M) + 0.00026 * c(Mp) - 0.00002 * c(Mp - M) + 0.00002 * c(Mp + M) + 0.00002 * c(2 * Fa);
    jde += q === 1 ? W : -W;
  }
  jde += -0.00017 * s(Om);
  return new Date((jde - 2440587.5) * 86400000 - 69000);
}
const LUA_NOMES = ['Lua nova', 'Lua crescente', 'Lua cheia', 'Lua minguante'];
// as fases principais perto de uma data (uma lunação antes até duas depois)
function luasPerto(y, m) {
  const k0 = Math.floor((y + (m - 0.5) / 12 - 2000) * 12.3685) - 1; const out = [];
  for (let i = 0; i < 16; i++) { const k = k0 + Math.floor(i / 4), q = i % 4; const dt = luaFase(k + q / 4, q); out.push({ q, dt, dia: ymd(dt) }); }
  return out.sort((a, b) => a.dt - b.dt);
}
const luasDoMes = ym => { const [y, m] = ym.split('-').map(Number); return luasPerto(y, m).filter(x => x.dia.slice(0, 7) === ym); };
// fase em que a noite está (a última fase principal até as 21h do dia) e quanto da lua está iluminado
function luaDoDia(dia) {
  const [y, m] = dia.split('-').map(Number); const t = diaDe(dia).getTime() + 21 * 3600e3;
  const ls = luasPerto(y, m); const ult = ls.filter(x => x.dt.getTime() <= t).pop() || ls[0];
  const nova = ls.filter(x => x.q === 0 && x.dt.getTime() <= t).pop();
  const idade = nova ? (t - nova.dt.getTime()) / 86400e3 : 0;
  return { q: ult.q, desde: ult.dia, ilum: Math.round((1 - Math.cos(2 * Math.PI * idade / 29.530588861)) / 2 * 100) };
}
// desenho da lua como se vê no hemisfério sul (a crescente acende do lado esquerdo)
function luaSvg(q, tam) {
  const t = tam || 14, cl = '#fbbc04', es = '#5f6368';
  const meia = lado => `<path d="M7 1 A6 6 0 0 ${lado} 7 13 Z" fill="${cl}"/>`;
  const corpo = q === 0 ? `<circle cx="7" cy="7" r="6" fill="${es}"/>` : q === 2 ? `<circle cx="7" cy="7" r="6" fill="${cl}"/>` : `<circle cx="7" cy="7" r="6" fill="${es}"/>${meia(q === 1 ? 0 : 1)}`;
  return `<svg class="lua" width="${t}" height="${t}" viewBox="0 0 14 14" aria-label="${LUA_NOMES[q]}">${corpo}<circle cx="7" cy="7" r="6" fill="none" stroke="${es}" stroke-width="1"/></svg>`;
}
// ---- feriados (nacionais e os de Belo Horizonte) ----
function pascoa(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, mm = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * mm + 114; return new Date(y, Math.floor(n / 31) - 1, (n % 31) + 1);
}
function feriados(y) {
  const f = {}, p = pascoa(y); const rel = n => { const d = new Date(p); d.setDate(d.getDate() + n); return ymd(d); };
  [['01-01', 'Confraternização Universal'], ['04-21', 'Tiradentes'], ['05-01', 'Dia do Trabalho'], ['08-15', 'Assunção de Nossa Senhora (BH)'], ['09-07', 'Independência'], ['10-12', 'Nossa Senhora Aparecida'], ['11-02', 'Finados'], ['11-15', 'Proclamação da República'], ['11-20', 'Consciência Negra'], ['12-08', 'Imaculada Conceição (BH)'], ['12-25', 'Natal']].forEach(([d, n]) => { f[y + '-' + d] = n; });
  f[rel(-48)] = 'Carnaval (ponto facultativo)'; f[rel(-47)] = 'Carnaval'; f[rel(-2)] = 'Sexta-feira Santa'; f[ymd(p)] = 'Páscoa'; f[rel(60)] = 'Corpus Christi';
  return f;
}
const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const DIAS_DOM = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const hhmmDe = dt => String(dt.getHours()).padStart(2, '0') + ':' + String(dt.getMinutes()).padStart(2, '0');

function telaFreelas() {
  if (!ACESSO_TOTAL.includes((S.eu || {}).papel)) return '';
  const ym = mesFreela(); const [y, m] = ym.split('-').map(Number);
  const pri = new Date(y, m - 1, 1), nDias = new Date(y, m, 0).getDate(), vazio = pri.getDay();
  const dias = []; for (let i = 1; i <= nDias; i++) dias.push(ymd(new Date(y, m - 1, i)));
  const sems = [...new Set(dias.map(semDoDia))]; assinarFreelas([...new Set(sems.concat(ciclosDoMesFr(ym).flatMap(c => [semDoDia(c), semDoDia(somaDias(c, 5))])))]);
  const hoje = diaComercial(agora()); const fer = feriados(y); const luaDia = {}; luasDoMes(ym).forEach(x => { luaDia[x.dia] = x; });
  const v = freelaValores(); const pode = podeSensivel(); const mesHoje = hoje.slice(0, 7);
  let mesReal = 0, mesPrev = 0, noites = 0;
  let h = `<div class="card fr-card"><div class="entre" style="flex-wrap:wrap;gap:8px"><h2 style="margin:0">${ic('badge')} Freelas</h2><span class="linha" style="gap:6px;margin:0">${ym !== mesHoje ? `<button class="bt" data-a="frMes" data-c="0">Este mês</button>` : ''}</span></div>
    <p class="sub">Toque no dia para escalar os freelas da noite, o horário combinado e o real. A soma do que pagar sai sozinha.</p>
    <div class="ec-acoes"><button class="bt pri" data-a="frEnviar">${ic('share')} Enviar o calendário</button><label class="bt ton">${ic('upload_file')} Atualizar pelo arquivo<input type="file" accept=".json,.html,.txt,application/json" data-ch="frArq" style="display:none"></label><button class="bt" data-a="frColar">${ic('content_paste')} Colar escala</button></div>
    ${cfg().freelaArq ? `<p class="sub" style="margin:0 0 8px">Último arquivo: ${dataBR(cfg().freelaArq.em)} às ${hora(cfg().freelaArq.em)}, por ${esc(cfg().freelaArq.por || '')}.</p>` : ''}${painelCustoFr(ym)}
    <div class="fc"><div class="fc-cab"><button class="bt fc-nav" data-a="frMes" data-c="-1" title="Mês anterior">${ic('chevron_left')}</button><div class="fc-tit"><span>${MESES[m - 1]}</span><span>${y}</span></div><button class="bt fc-nav" data-a="frMes" data-c="1" title="Próximo mês">${ic('chevron_right')}</button></div>
    <div class="fc-grade">${['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'].map((n, i) => `<div class="fc-sem ${i === 0 ? 'ver' : ''}">${n}</div>`).join('')}`;
  for (let i = 0; i < vazio; i++) h += '<div class="fc-vazio"></div>';
  dias.forEach((s, i) => {
    const ls = linhasDoDia(s); const t = somaNoite(ls); const dw = (vazio + i) % 7; const lua = luaDia[s];
    const nF = ls.filter(l => !ehSocioFr(l)).length, ex = extraDia(s); if (nF) { noites++; mesReal += t.real; mesPrev += t.prev; }
    const nomes = ls.map(l => (l.nome || '').trim().split(' ')[0]).filter(Boolean); const semF = Object.keys(semDoDiaFr(s)).length;
    h += `<button class="fc-dia ${dw === 0 || fer[s] ? 'ver' : ''} ${s === hoje ? 'hoje' : ''} ${ls.length ? 'tem' : ''} ${ex.fechado ? 'fech' : ''} ${s < hoje ? 'passou' : ''}" data-a="frDia" data-c="${s}" title="${esc((ex.nota ? ex.nota + ' · ' : '') + (fer[s] ? fer[s] + ' · ' : '') + (lua ? LUA_NOMES[lua.q] + ' às ' + hhmmDe(lua.dt) : ''))}">
      <span class="fc-num">${i + 1}</span>${lua ? `<span class="fc-lua">${luaSvg(lua.q, 13)}</span>` : ''}
      ${ls.length ? `<span class="fc-info"><span class="fc-q">${ic('person')}${nF}</span><span class="fc-v">${t.real ? 'R$ ' + Math.round(t.real) : t.prev ? '≈' + Math.round(t.prev) : ''}</span></span>${nomes.length ? `<span class="fc-nomes">${esc(nomes.join(', '))}</span>` : ''}` : ex.fechado ? '<span class="fc-fx">fechado</span>' : ''}${semF ? `<span class="fc-semf" title="Funções sem freela nesta noite">${ic('do_not_disturb_on')}${semF}</span>` : ''}</button>`;
  });
  const resto = (7 - (vazio + nDias) % 7) % 7; for (let i = 0; i < resto; i++) h += '<div class="fc-vazio"></div>';
  h += `</div><div class="fc-leg">${ic('person')} freelas da noite · R$ já trabalhado · ≈ combinado · em vermelho: domingos e feriados</div></div>`;
  if (noites) h += `<div class="fc-mesTot"><span>${noites} noite${noites === 1 ? '' : 's'} com freela em ${MESES[m - 1].toLowerCase()}</span><b>${R(mesReal)}${mesPrev ? ` <small>+ ${R(mesPrev)} combinado</small>` : ''}</b></div>`;
  // a pagar: o pagamento continua por semana (segunda a domingo), como no grupo
  sems.forEach(sem => {
    const d = S.frDocs[sem]; if (!d) return; const linhas = d.linhas || []; const pagos = d.pagos || {};
    const porNome = {}; linhas.filter(l => l.ent && !ehSocioFr(l)).forEach(l => { const nm = (l.nome || '').trim() || '(sem nome)'; const p = porNome[nm] = porNome[nm] || { dias: 0, min: 0, desl: 0, total: 0, ref: 0, abertos: 0 }; const k = contaFreela(l); p.dias++; p.min += k.min; p.desl += k.desl; p.total += k.total; if (l.refeicao !== false) p.ref++; if (k.aberto) p.abertos++; });
    const gente = Object.keys(porNome).sort((a, b) => a.localeCompare(b, 'pt-BR')); if (!gente.length) return;
    const tot = gente.reduce((a, nm) => a + porNome[nm].total, 0); const falta = gente.filter(nm => !pagos[norm(nm)]).reduce((a, nm) => a + porNome[nm].total, 0);
    h += `<div class="secao-t">A pagar · semana ${ddmm(sem)} a ${ddmm(somaDias(sem, 6))}</div><table class="tab fr-tab"><tr><th>Freela</th><th class="n">Dias</th><th class="n">Horas</th><th class="n">Total</th><th></th></tr>${gente.map(nm => { const p = porNome[nm]; const pg = pagos[norm(nm)]; return `<tr class="${pg ? 'fr-pago' : ''}"><td>${esc(nm)}<div class="sub">${p.ref} refeiç${p.ref === 1 ? 'ão' : 'ões'}${p.desl ? ' · desloc. ' + R(p.desl) : ''}${p.abertos ? ' · ' + p.abertos + ' sem saída' : ''}</div></td><td class="n">${p.dias}</td><td class="n">${txtHoras(p.min)}</td><td class="n"><b>${R(p.total)}</b></td><td class="n">${pode ? `<button class="bt ${pg ? 'ton' : ''}" data-a="frPago" data-s="${sem}" data-c="${esc(nm)}" title="${pg ? 'Pago por ' + esc(pg.por) + ' em ' + dataBR(pg.em) : 'Marcar como pago'}">${ic(pg ? 'check_circle' : 'payments')} ${pg ? 'Pago' : 'Pagar'}</button>` : (pg ? 'Pago' : '')}</td></tr>`; }).join('')}
      <tr><td><b>Total da semana</b></td><td></td><td></td><td class="n"><b>${R(tot)}</b></td><td class="n sub">${falta > 0.004 ? 'falta ' + R(falta) : 'tudo pago'}</td></tr></table>`;
  });
  // rodapé: a dinâmica de pagamento e os ciclos da lua do mês
  const luas = luasDoMes(ym);
  h += `<div class="fc-rodape"><div class="fc-r-t">Dinâmica de pagamento atual</div>
    <div class="fr-valores"><span>Atendente <b>${R(v.atendente)}/h</b></span><span>Fritadeira <b>${R(v.fritadeira)}/h</b></span><span>Chapa <b>${R(v.chapa)}/h</b></span><span>+ <b>${R(v.desloc)}</b> de deslocamento por dia</span><span>+ 1 refeição</span><span>Extra de treino <b>${R(v.treino)}/h</b> + deslocamento + refeição</span>${pode ? `<button class="bt" data-a="frValores">${ic('edit')} Valores</button>` : ''}</div>
    <div class="fc-r-t">Ciclos da lua em ${MESES[m - 1].toLowerCase()}</div>
    <div class="fc-luas">${luas.map(x => `<span class="fc-l">${luaSvg(x.q, 18)}<span><b>${LUA_NOMES[x.q]}</b><small>${DIAS_DOM[x.dt.getDay()].slice(0, 3).toLowerCase()} ${ddmm(x.dia)} às ${hhmmDe(x.dt)}</small></span></span>`).join('')}</div>
    <p class="sub fc-r-txt">A lua dá uma volta completa em cerca de 29 dias e meio: nova, crescente, cheia e minguante, perto de 7 dias em cada fase. Na lua nova a noite é a mais escura; na cheia, a mais clara. Os horários são os de Brasília.</p></div>`;
  return h + '</div>';
}
// linha de um freela na noite (dentro da janela do dia)
function linhaFr(l, sem) {
  const k = contaFreela(l); const fn = (FREELA_FUNCOES.find(x => x[0] === l.funcao) || [, 'Freela'])[1]; const at = `data-id="${l.id}" data-s="${sem}"`;
  const notaK = 'frn_' + l.id, notaAb = (S.ui.frNota || {})[l.id], notaV = F[notaK] != null ? F[notaK] : (l.nota || '');
  return `<div class="fr-linha ${k.aberto ? 'aberto' : ''} ${l.extra ? 'fr-extra' : ''}">
    ${l.extra ? `<div class="fr-extra-t">${ic('school')} Extra · treino a ${R(valFr(l).vh)}/h</div>` : ''}
    <div class="fr-l1"><input class="inp fr-nome" list="frNomes" placeholder="${l.extra ? 'Nome de quem vem treinar' : 'Vaga aberta · nome do freela'}" value="${esc(l.nome)}" data-ch="frCampo" ${at} data-k="nome" autocomplete="off">
    <select class="inp fr-fn" data-ch="frCampo" ${at} data-k="funcao">${FREELA_FUNCOES.map(([kk, ll]) => `<option value="${kk}" ${l.funcao === kk ? 'selected' : ''}>${ll}</option>`).join('')}</select>
    <button class="bt fr-x" data-a="frTirar" ${at} title="Tirar este freela">${ic('close')}</button></div>
    <div class="fr-l2"><span class="fr-rot">Combinado</span><input class="inp" type="time" value="${esc(l.pEnt)}" data-ch="frCampo" ${at} data-k="pEnt"><span class="fr-rot">às</span><input class="inp" type="time" value="${esc(l.pSai)}" data-ch="frCampo" ${at} data-k="pSai"></div>
    <div class="fr-l2"><span class="fr-rot">Real</span>${l.ent ? `<input class="inp" type="time" value="${esc(l.ent)}" data-ch="frCampo" ${at} data-k="ent">` : `<button class="bt verde" data-a="frMarca" ${at} data-c="ent">${ic('login')} Chegou</button>`}
    ${l.ent ? `<span class="fr-rot">às</span>` + (l.sai ? `<input class="inp" type="time" value="${esc(l.sai)}" data-ch="frCampo" ${at} data-k="sai">` : `<button class="bt" data-a="frMarca" ${at} data-c="sai">${ic('logout')} Saiu</button>`) : ''}</div>
    <div class="fr-l3"><label class="fr-ck"><input type="checkbox" ${l.desloc !== false ? 'checked' : ''} data-ch="frCheck" ${at} data-k="desloc"> Deslocamento</label><label class="fr-ck"><input type="checkbox" ${l.refeicao !== false ? 'checked' : ''} data-ch="frCheck" ${at} data-k="refeicao"> Refeição</label>${ehSocioFr(l) ? '' : `<label class="fr-ck" title="Uber da volta pago pela casa: entra no custo da semana, não no que se paga à pessoa"><input type="checkbox" ${l.uber ? 'checked' : ''} data-ch="frUber" ${at}> Uber da casa${l.uber ? ' ' + R(l.uber) : ''}</label>`}
    <span class="fr-conta">${ehSocioFr(l) ? 'sócio: não entra no custo' : l.ent ? (k.aberto ? `trabalhando desde ${esc(l.ent)}` : `${l.fixoC != null ? 'valor fechado ' + R(k.horas) : txtHoras(k.min) + ' × ' + R(l.vh)}${k.desl ? ' + ' + R(k.desl) : ''} = <b>${R(k.total)}</b>`) : (l.fixoC != null ? `${esc(l.det || fn)} · valor fechado <b>${R(prevFreela(l))}</b>` : k.prev ? `combinado ${txtHoras(k.prev)} ≈ <b>${R(prevFreela(l))}</b>` : `${esc(fn)} · ${R(valFr(l).vh)}/h`)}</span></div>${l.obs ? `<div class="sub fr-obs">${ic('sticky_note_2')} ${esc(l.obs)}</div>` : ''}${l.extra ? `
    <button class="bt fr-nota-bt ${l.nota ? 'tem' : ''}" data-a="frNotaAbrir" data-id="${l.id}" aria-expanded="${!!notaAb}">${ic(notaAb ? 'expand_less' : 'edit_note')} Expectativas e análise${l.nota && !notaAb ? ' · escrito' : ''}</button>
    ${notaAb ? `<textarea id="${notaK}" class="inp fr-nota" rows="5" data-f="${notaK}" data-ch="frNota" ${at} placeholder="No começo da noite: o que espero desta pessoa (o que vai treinar, o que observar).&#10;No fim: a análise da noite (como foi, se volta, em que função).">${esc(notaV)}</textarea><div class="sub fr-nota-s">Guarda sozinho quando sai da caixa.</div>` : ''}` : ''}</div>`;
}
function janelaDia(dia) {
  const sem = semDoDia(dia); if (!frOffs[sem]) assinarFreelas(Object.keys(frOffs).concat(sem));
  const ls = linhasDoDia(dia); const t = somaNoite(ls); const fer = feriados(+dia.slice(0, 4))[dia]; const lua = luaDoDia(dia);
  const nomes = [...new Set((cfg().freelaNomes || []).concat(ls.map(l => l.nome)).filter(Boolean))];
  let h = `<div class="entre fd-cab"><h2 style="margin:0">${DIAS_DOM[diaDe(dia).getDay()]}, ${ddmm(dia)}</h2><button class="bt fr-x" data-a="fecharModal" title="Fechar">${ic('close')}</button></div>
    <div class="fd-info">${fer ? `<span class="fd-fer">${ic('event')} ${esc(fer)}</span>` : ''}<span>${luaSvg(lua.q, 16)} ${LUA_NOMES[lua.q]} desde ${ddmm(lua.desde)} · ${lua.ilum}% iluminada</span></div>
    <datalist id="frNomes">${nomes.map(n => `<option value="${esc(n)}">`).join('')}</datalist>`;
  const ex = extraDia(dia); if (ex.fechado || ex.nota) h += `<div class="fd-nota ${ex.fechado ? 'fech' : ''}">${ic(ex.fechado ? 'event_busy' : 'sticky_note_2')} ${esc(ex.nota || 'Casa fechada')}</div>`;
  const esc1 = ls.filter(l => !l.extra), ext = ls.filter(l => l.extra), semF = semDoDiaFr(dia);
  h += `<div class="fr-semf"><span class="fr-rot">Sem freela hoje</span>${FREELA_BASE.map(fn => { const on = !!semF[fn]; const nm = (FREELA_FUNCOES.find(x => x[0] === fn) || [])[1]; return `<button class="chip ${on ? 'on' : ''}" data-a="frSem" data-c="${dia}" data-k="${fn}" aria-pressed="${on}" title="${on ? 'Marcado por ' + esc(semF[fn].por || '') : 'Ninguém contratado para esta função nesta noite'}">${ic(on ? 'check_box' : 'check_box_outline_blank')} ${esc(nm)}</button>`; }).join('')}</div>`;
  h += esc1.length ? `<div class="fr-dia">${esc1.map(l => linhaFr(l, sem)).join('')}</div>` : `<div class="sub fr-vazio">Ninguém escalado nesta noite. Use <b>Noite padrão</b> (chapa, fritadeira e atendente) ou acrescente um a um${Object.keys(semF).length ? '; as funções marcadas como sem freela ficam de fora' : ''}.</div>`;
  h += `<div class="linha fr-add"><select class="inp" data-f="frFuncao">${FREELA_FUNCOES.map(([k, l]) => `<option value="${k}" ${(F.frFuncao || 'chapa') === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
    <button class="bt pri" data-a="frAdd" data-c="${dia}">${ic('person_add')} Freela</button><button class="bt" data-a="frPadrao" data-c="${dia}" title="Chapa, fritadeira e atendente">${ic('event_repeat')} Noite padrão</button></div>`;
  h += `<div class="secao-t fr-ext-t">${ic('school')} Extras de treino${ext.length ? ' · ' + ext.length : ''}</div>` + (ext.length ? `<div class="fr-dia">${ext.map(l => linhaFr(l, sem)).join('')}</div>` : `<div class="sub fr-vazio">Gente chamada para treinar: ${R(freelaValores().treino)}/h, deslocamento e refeição. Escolha a função acima e toque em Extra.</div>`) + `<div class="linha fr-add"><button class="bt" data-a="frExtra" data-c="${dia}">${ic('person_add')} Extra de treino</button></div>`;
  if (ls.length) h += `<div class="fd-total"><span>A pagar nesta noite</span><b>${R(t.real + t.prev)}</b>${t.prev && t.real ? `<small>${R(t.real)} já trabalhado + ${R(t.prev)} combinado</small>` : t.prev ? `<small>pelo horário combinado; acerta quando marcar a chegada e a saída</small>` : ''}</div>`;
  return h;
}
A.frMes = d => { const n = +d.c; if (!n) S.ui.frMes = null; else { const [y, m] = mesFreela().split('-').map(Number); const dt = new Date(y, m - 1 + n, 1); S.ui.frMes = dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0'); } render(); };
A.frDia = d => { const dia = d.c; abrirModal({ render: () => janelaDia(dia) }); };
A.frAdd = d => { const dia = d.c; const fn = F.frFuncao || 'chapa'; return mudaFreelas(semDoDia(dia), c => { c.linhas.push(novaLinhaFr(c, fn, dia)); }); };
A.frExtra = d => { const dia = d.c; const fn = F.frFuncao || 'chapa'; const id = uid().slice(0, 8); S.ui.frNota = Object.assign({}, S.ui.frNota, { [id]: true }); return mudaFreelas(semDoDia(dia), c => { c.linhas.push(Object.assign(novaLinhaFr(c, fn, dia, '', true), { id })); }); };
A.frNotaAbrir = d => { S.ui.frNota = Object.assign({}, S.ui.frNota, { [d.id]: !(S.ui.frNota || {})[d.id] }); pintarModal(); };
CH.frNota = (el, d) => { const val = el.value; return mudaLinhaFr(d.s, d.id, l => { l.nota = val; l.notaEm = agora(); l.notaPor = quem(); }); };
A.frSem = d => { const dia = d.c, fn = d.k, t = agora(), eu = quem(); return mudaFreelas(semDoDia(dia), c => { c.semFreela = c.semFreela || {}; const x = c.semFreela[dia] = c.semFreela[dia] || {}; if (x[fn]) delete x[fn]; else x[fn] = { por: eu, em: t }; if (!Object.keys(x).length) delete c.semFreela[dia]; }); };
A.frPadrao = d => { const dia = d.c; return mudaFreelas(semDoDia(dia), c => { let n = 0; const semF = ((c.semFreela || {})[dia]) || {}; FREELA_BASE.forEach(fn => { if (semF[fn] || c.linhas.some(l => l.dia === dia && l.funcao === fn && !l.extra)) return; const ant = c.linhas.filter(l => l.funcao === fn && l.nome).slice(-1)[0]; c.linhas.push(novaLinhaFr(c, fn, dia, ant ? ant.nome : '')); n++; }); if (!n) { toast('A noite padrão já está escalada'); return false; } c.linhas.sort((a, b) => a.dia < b.dia ? -1 : a.dia > b.dia ? 1 : 0); }); };
A.frTirar = d => { const l = ((S.frDocs[d.s] || {}).linhas || []).find(x => x.id === d.id); if (l && l.ent && !confirm('Este freela já tem chegada marcada. Tirar mesmo assim?')) return; return mudaFreelas(d.s, c => { c.linhas = c.linhas.filter(x => x.id !== d.id); }); };
A.frMarca = d => mudaLinhaFr(d.s, d.id, l => { if (d.c === 'ent') Object.assign(l, valFr(Object.assign({}, l, { ent: '' }))); l[d.c] = hhmmAgora(); l[d.c + 'Por'] = quem(); });
CH.frCampo = (el, d) => {
  const val = el.value.trim();
  return mudaLinhaFr(d.s, d.id, l => {
    if (d.k === 'funcao') { l.funcao = val; if (val === 'socio') l.socio = true; if (!l.ent) l.vh = l.extra ? freelaValores().treino : (freelaValores()[val] || freelaValores().outro); return; }
    l[d.k] = val;
  }).then(() => { if (d.k === 'nome' && val && !(cfg().freelaNomes || []).some(n => norm(n) === norm(val))) DB.mutate('config', 'main', c => { c.freelaNomes = (c.freelaNomes || []).concat(val).slice(-40); return c; }).catch(() => {}); });
};
CH.frUber = (el, d) => { const v = +freelaValores().uber || 42; return mudaLinhaFr(d.s, d.id, l => { if (el.checked) l.uber = v; else delete l.uber; }); };
CH.frCheck = (el, d) => mudaLinhaFr(d.s, d.id, l => { l[d.k] = el.checked; });
A.frPago = d => {
  if (!podeSensivel()) { toast('Só o sócio gestor marca o pagamento'); return; }
  const k = norm(d.c); const doc = S.frDocs[d.s] || {}; const ja = (doc.pagos || {})[k];
  if (ja && !confirm('Desmarcar o pagamento de ' + d.c + '?')) return;
  const total = (doc.linhas || []).filter(l => l.ent && !ehSocioFr(l) && (((l.nome || '').trim() || '(sem nome)') === d.c)).reduce((a, l) => a + contaFreela(l).total, 0);
  return mudaFreelas(d.s, c => { if (ja) delete c.pagos[k]; else c.pagos[k] = { em: agora(), por: quem(), valor: Math.round(total * 100) / 100 }; }).then(() => toast(ja ? 'Pagamento desmarcado' : d.c + ': pago ' + R(total)));
};
A.frValores = () => {
  if (!podeSensivel()) { toast('Só o sócio gestor muda os valores'); return; }
  const v = freelaValores(); v.uber = v.uber || 42; ['chapa', 'fritadeira', 'atendente', 'gmesas', 'ggeral', 'outro', 'treino', 'desloc', 'uber'].forEach(k => { F['frv_' + k] = String(v[k]).replace('.', ','); });
  abrirModal({
    render: () => `<h2>Valores dos freelas</h2><p class="sub">Valem para as linhas novas. As que já existem guardam o valor do dia em que foram criadas (menos as que ainda não começaram, se a função mudar).</p>
      ${campo('Chapa (R$ por hora)', 'frv_chapa', '20', 'decimal')}${campo('Fritadeira (R$ por hora)', 'frv_fritadeira', '16', 'decimal')}${campo('Atendente de mesa (R$ por hora)', 'frv_atendente', '15', 'decimal')}${campo('Gerente de mesas (R$ por hora)', 'frv_gmesas', '15', 'decimal')}${campo('Gerente geral (R$ por hora)', 'frv_ggeral', '20', 'decimal')}${campo('Outra função (R$ por hora)', 'frv_outro', '15', 'decimal')}${campo('Extra de treino (R$ por hora)', 'frv_treino', '10', 'decimal')}${campo('Deslocamento (R$ por dia)', 'frv_desloc', '25', 'decimal')}${campo('Uber da volta pago pela casa (R$)', 'frv_uber', '42', 'decimal')}
      <div class="linha"><button class="bt" data-a="fecharModal">Cancelar</button><button class="bt pri" data-a="okFrv">${ic('save')} Salvar</button></div>`,
    async okFrv() {
      const n = {}; for (const k of ['chapa', 'fritadeira', 'atendente', 'gmesas', 'ggeral', 'outro', 'treino', 'desloc', 'uber']) { const x = +String(F['frv_' + k] || '').replace(',', '.'); if (!(x >= 0)) { toast('Valor inválido'); return; } n[k] = Math.round(x * 100) / 100; }
      await DB.mutate('config', 'main', c => { c.freelaValores = n; c.logLoja = [{ t: agora(), quem: quem(), o: 'valores dos freelas: ' + Object.entries(n).map(([k, x]) => k + ' ' + x).join(', ') }].concat(c.logLoja || []).slice(0, 100); return c; });
      fecharModal(); toast('Valores salvos');
    }
  });
};

// ---- colar a escala do fim de semana (JP, 04/12/2026) ----
// JP cola o texto do grupo ("04/12 Sexta" e embaixo "Lele chapa 17:00 a 00:00", "Vaga aberta fritadeira: 17:00 a 01:00")
// e o sistema escala as noites com o horário combinado. Vaga aberta = linha sem nome, para preencher quando alguém topar.
// Colar de novo não duplica: a linha do mesmo nome (ou da mesma função ainda sem nome) só recebe o horário novo;
// chegada e saída já marcadas nunca se mexem.
const FR_FN_PALAVRAS = [['chapa', /^chap/], ['fritadeira', /^frit/], ['atendente', /^(atend|garc|mesa|salao)/], ['outro', /^(bar|barista|caixa|cozinha|auxiliar|aux|apoio|copa|lavagem|entrega)/]];
const FR_VAZIAS = /^(vaga|vagas|aberta|aberto|para|pra|de|da|do|na|no|e|-|–)$/;
const hhmmFr = (h, m) => String(Math.min(+h, 23)).padStart(2, '0') + ':' + m;
function frLerEscala(txt) {
  const hoje = diaComercial(agora()); const y0 = +hoje.slice(0, 4); const out = []; const sobras = []; let dia = null;
  String(txt || '').split(/\r?\n/).forEach(raw => {
    const s = raw.trim(); if (!s) return;
    const hr = /(\d{1,2})\s*[:h]\s*(\d{2})\s*(?:a|as|às|ate|até|-|–|—)\s*(\d{1,2})\s*[:h]\s*(\d{2})/i.exec(s);
    const dt = /(?:^|\D)(\d{1,2})\s*\/\s*(\d{1,2})(?:\s*\/\s*(\d{2,4}))?(?!\d)/.exec(hr ? s.slice(0, hr.index) : s);
    if (dt && !hr) {
      const d = +dt[1], m = +dt[2]; if (!(d >= 1 && d <= 31 && m >= 1 && m <= 12)) { sobras.push(s); return; }
      let y = dt[3] ? (+dt[3] < 100 ? 2000 + +dt[3] : +dt[3]) : null;
      if (!y) y = [y0 - 1, y0, y0 + 1].map(a => [a, Math.abs(new Date(a, m - 1, d) - diaDe(hoje))]).sort((a, b) => a[1] - b[1])[0][0];
      dia = ymd(new Date(y, m - 1, d)); return;
    }
    // v36: só o dia da semana ("Sexta", "Sábado-feira") abre a próxima noite com esse nome: a primeira a partir de hoje,
    // as seguintes depois da noite de cima
    const ds = !hr && /^(domingo|segunda|terca|quarta|quinta|sexta|sabado)\b/.exec(norm(s).replace(/[^a-z\s-]/g, ' ').trim());
    if (ds) {
      const alvo = DIAS_DOM.findIndex(x => norm(x) === ds[1]); let d0 = dia ? somaDias(dia, 1) : hoje;
      for (let i = 0; i < 7 && diaDe(d0).getDay() !== alvo; i++) d0 = somaDias(d0, 1);
      dia = d0; return;
    }
    if (!hr || !dia) { sobras.push(s); return; }
    let funcao = null; const nome = [];
    const vaga = /\bvaga/.test(norm(s));
    s.slice(0, hr.index).replace(/[:;,.()]/g, ' ').split(/\s+/).filter(Boolean).forEach(w => {
      const n = norm(w); const f = FR_FN_PALAVRAS.find(([, rx]) => rx.test(n));
      if (f) { if (!funcao || funcao === 'outro') funcao = f[0]; return; }
      if (FR_VAZIAS.test(n) || /^\d/.test(n)) return; if (!funcao || !vaga) nome.push(w);
    });
    out.push({ dia, funcao: funcao || 'outro', nome: vaga ? '' : nome.join(' '), pEnt: hhmmFr(hr[1], hr[2]), pSai: hhmmFr(hr[3], hr[4]) });
  });
  return { itens: out, sobras };
}
// junta a escala lida às linhas de uma semana; devolve quantas linhas nasceram e quantas mudaram
function frJuntarEscala(c, itens) {
  const usados = new Set(); let novos = 0, mudou = 0; const v = freelaValores();
  itens.forEach(it => {
    const doDia = c.linhas.filter(l => l.dia === it.dia && !usados.has(l.id));
    let l = (it.nome && doDia.find(x => norm(x.nome) === norm(it.nome))) || doDia.find(x => x.funcao === it.funcao && (!x.nome || !it.nome));
    if (l) { mudou++; if (!l.ent && l.funcao !== it.funcao) { l.funcao = it.funcao; l.vh = v[it.funcao] || v.outro; } if (it.nome && !l.nome) l.nome = it.nome; }
    else { l = novaLinhaFr(c, it.funcao, it.dia, it.nome); c.linhas.push(l); novos++; }
    l.pEnt = it.pEnt; l.pSai = it.pSai; usados.add(l.id);
  });
  c.linhas.sort((a, b) => a.dia < b.dia ? -1 : a.dia > b.dia ? 1 : 0);
  return { novos, mudou };
}
// v36: a IA da plataforma (Firebase AI Logic) lê o texto quando o jeito do grupo foge do padrão. Vai só a escala
// (primeiro nome dos freelas, função e horário), nada de cliente.
const horaIA = t => { const m = /(\d{1,2})\s*[:h]\s*(\d{2})/.exec(String(t || '')); return m ? hhmmFr(m[1], m[2]) : ''; };
async function iaLerEscala(txt) {
  const hoje = diaComercial(agora());
  const r = await iaPerguntar('texto', [IA_CASA + `Hoje é ${DIAS_DOM[diaDe(hoje).getDay()]}, ${hoje} (aaaa-mm-dd); a noite de hoje conta. O texto abaixo é a escala dos freelas das próximas noites, como foi mandada no grupo do WhatsApp. Responda só com JSON: uma lista de objetos {"dia":"aaaa-mm-dd","nome":"","funcao":"chapa|fritadeira|atendente|outro","entrada":"HH:MM","saida":"HH:MM"}, um por pessoa ou vaga em cada noite, na ordem do texto. Dia da semana sem data = a próxima data com esse nome a partir de hoje (e as seguintes depois da anterior). "Vaga aberta" ou linha sem nome de pessoa = nome vazio. Atendente de mesa, garçom e salão = atendente; fritura = fritadeira. Saída depois da meia-noite fica como está (00:00, 01:00). Não invente nada que não esteja no texto.\n\nTEXTO:\n${txt}`], true);
  const lista = Array.isArray(r) ? r : (r && (r.escala || r.itens || r.lista)) || [];
  return lista.map(x => ({ dia: String(x.dia || ''), funcao: FREELA_FUNCOES.some(f => f[0] === x.funcao) ? x.funcao : 'outro', nome: String(x.nome || '').trim(), pEnt: horaIA(x.entrada), pSai: horaIA(x.saida) }))
    .filter(x => /^\d{4}-\d{2}-\d{2}$/.test(x.dia) && x.pEnt && x.pSai);
}
// a escala que vale no modal: a da IA, se ela leu este mesmo texto; senão a leitura do próprio sistema
const frEscalaAtual = () => F.frIA && F.frIATxt === F.frTxt ? { itens: F.frIA, sobras: [], ia: true } : frLerEscala(F.frTxt);
A.frColar = () => {
  F.frTxt = ''; F.frIA = null; F.frIATxt = ''; F.frLendo = false;
  abrirModal({ foco: 'frTxt', largo: true,
    render() {
      const { itens, sobras, ia } = frEscalaAtual(); const fnNome = k => (FREELA_FUNCOES.find(x => x[0] === k) || [, 'Freela'])[1];
      let h = `<div class="entre"><h2>${ic('content_paste')} Colar a escala</h2><button class="bt-ic" data-a="fecharModal">${ic('close')}</button></div>
        <textarea id="frTxt" class="inp lc-area" data-f="frTxt" rows="9" placeholder="04/12 Sexta&#10;Lele chapa 17:00 a 00:00&#10;Débora fritadeira 17:00 a 01:00&#10;Vaga aberta para atendente de mesa: 18:00 a 00:00&#10;&#10;05/12 Sábado&#10;...">${esc(F.frTxt || '')}</textarea>
        <p class="sub" style="margin:6px 0 0">Uma linha com a data ou o dia da semana abre a noite; embaixo, uma pessoa por linha: nome, função e horário. "Vaga aberta" entra sem nome. Colar de novo só atualiza o horário combinado.</p>`;
      if (itens.length) {
        const dias = [...new Set(itens.map(i => i.dia))];
        h += `<div class="secao-t">${ia ? 'Lido pela IA · ' : ''}Como vai ficar · ${dias.length} noite${dias.length === 1 ? '' : 's'} · ${itens.length} escala${itens.length === 1 ? '' : 's'}</div><div class="lc-prev">` + dias.map(d => {
          const ja = linhasDoDia(d).length;
          return `<div class="lc-prev-b"><div class="entre"><b>${ic('event')} ${DIAS_DOM[diaDe(d).getDay()]}, ${ddmm(d)}</b>${ja ? `<span class="sub">já tem ${ja} na noite</span>` : ''}</div>${itens.filter(i => i.dia === d).map(i => { const p = prevFreela({ funcao: i.funcao, pEnt: i.pEnt, pSai: i.pSai }); return `<div class="lc-prev-l"><span>${i.nome ? `<b>${esc(i.nome)}</b>` : '<i>Vaga aberta</i>'} · ${esc(fnNome(i.funcao))}</span><span class="sub">${esc(i.pEnt)} às ${esc(i.pSai)} · ≈ ${R(p)}</span></div>`; }).join('')}</div>`;
        }).join('') + `</div>`;
      }
      if (sobras.length && F.frTxt) h += `<p class="sub" style="margin-top:8px">${ic('help')} Não entendi ${sobras.length === 1 ? 'esta linha' : 'estas linhas'} (fica${sobras.length === 1 ? '' : 'm'} de fora): ${sobras.map(x => `<i>${esc(x)}</i>`).join(' · ')}. Toque em <b>Ler com IA</b> para a IA ler o texto do jeito que está.</p>`;
      const txtOk = (F.frTxt || '').trim();
      return h + `<div class="linha lc-pe"><span style="flex:1"></span><button class="bt" data-a="fecharModal">Cancelar</button>${txtOk && !ia ? `<button class="bt ${itens.length && !sobras.length ? '' : 'ton'}" data-a="lerIA" ${F.frLendo ? 'disabled' : ''}>${ic('auto_awesome')} ${F.frLendo ? 'A IA está lendo…' : 'Ler com IA'}</button>` : ''}<button class="bt pri" data-a="gravar" ${itens.length ? '' : 'disabled'}>${ic('event_available')} Preencher o calendário</button></div>`;
    },
    campo() { pintarModal(); },
    async lerIA() {
      const txt = (F.frTxt || '').trim(); if (!txt || F.frLendo) return;
      F.frLendo = true; pintarModal();
      try { const itens = await iaLerEscala(txt); if (!itens.length) toast('A IA não achou escala nesse texto'); else { F.frIA = itens; F.frIATxt = F.frTxt; } }
      catch (e) { toast('A IA não respondeu: ' + (e && e.message || e)); }
      finally { F.frLendo = false; pintarModal(); }
    },
    async gravar() {
      const { itens } = frEscalaAtual(); if (!itens.length) { toast('Cole a escala primeiro'); return; }
      const porSem = {}; itens.forEach(i => { (porSem[semDoDia(i.dia)] = porSem[semDoDia(i.dia)] || []).push(i); });
      let novos = 0, mudou = 0;
      // a gravação pode rodar a função mais de uma vez (nova tentativa): conta só a última
      for (const sem of Object.keys(porSem)) { let r = { novos: 0, mudou: 0 }; await mudaFreelas(sem, c => { r = frJuntarEscala(c, porSem[sem]); }); novos += r.novos; mudou += r.mudou; }
      const nomes = [...new Set(itens.map(i => i.nome).filter(Boolean))].filter(n => !(cfg().freelaNomes || []).some(x => norm(x) === norm(n)));
      if (nomes.length) DB.mutate('config', 'main', c => { c.freelaNomes = (c.freelaNomes || []).concat(nomes).slice(-40); return c; }).catch(() => {});
      const m0 = itens[0].dia.slice(0, 7); if (m0 !== mesFreela()) S.ui.frMes = m0 === diaComercial(agora()).slice(0, 7) ? null : m0;
      F.frTxt = ''; fecharModal(); render();
      toast(`Escala no calendário: ${novos} nova${novos === 1 ? '' : 's'}${mudou ? `, ${mudou} atualizada${mudou === 1 ? '' : 's'}` : ''}`);
    }
  });
};
// ================= escala: custo da semana, arquivo e envio (v51, JP, 13/12/2026) =================
// 1) o custo dos freelas por semana (quarta a segunda), contra o teto, como na tela "Preencher escala" da pasta da equipe;
// 2) o arquivo salvo naquela tela (.json) atualiza o calendário: mostra antes o que muda, e a escala de lá manda no
//    horário combinado; chegada e saída já marcadas e freela posto à mão aqui nunca se mexem;
// 3) o calendário para copiar e colar nas conversas e o link de cada pessoa (?v=escala&k=...), que mostra só os dias
//    dela, sem valores. O link lê um documento próprio (escalas/<k>) e acompanha o calendário.
const ehSocioFr = l => !!l.socio || l.funcao === 'socio';
const nomeFr = l => (l.nome || '').trim();
const fnFr = k => (FREELA_FUNCOES.find(x => x[0] === k) || [, 'Freela'])[1];
// "Bia" e "Bia Souza" são a mesma pessoa; "Ana Lima" e "Ana Reis", não
function mesmaPessoa(a, b) { const x = norm(a || '').trim(), y = norm(b || '').trim(); if (!x || !y) return false; if (x === y) return true; const p = x.split(/\s+/), q = y.split(/\s+/); return p[0] === q[0] && (p.length === 1 || q.length === 1); }
const uberFr = l => l.uber ? +l.uber || 0 : 0;
// o que a linha custa à casa: o real de quem já saiu, o combinado de quem falta ou ainda está trabalhando; o Uber à parte
const custoFr = l => ehSocioFr(l) ? 0 : (l.ent && l.sai ? contaFreela(l).total : prevFreela(l) || contaFreela(l).total) + uberFr(l);
// ---- semana de trabalho: quarta a segunda (terça fecha) ----
const cicloFr = dia => somaDias(dia, -((diaDe(dia).getDay() + 4) % 7));
const diasCiclo = ini => [0, 1, 2, 3, 4, 5].map(i => somaDias(ini, i));
function ciclosDoMesFr(ym) { const [y, m] = ym.split('-').map(Number); const ult = ymd(new Date(y, m, 0)); const out = []; for (let c = cicloFr(ym + '-01'); c <= ult; c = somaDias(c, 7)) if (somaDias(c, 5) >= ym + '-01') out.push(c); return out; }
const extraDia = dia => (((S.frDocs[semDoDia(dia)] || {}).dias) || {})[dia] || {};
const regrasFr = () => cfg().freelaRegras || {};
function tetoFr(ini) {
  const t = cfg().freelaTeto || {}; if (t.ciclo && t.ciclo[ini] != null) return +t.ciclo[ini];
  if (!(+t.com > 0)) return null; const sem = +t.sem > 0 ? +t.sem : +t.com; const vi = regrasFr().viagens || []; let s = 0, n = 0;
  diasCiclo(ini).forEach(k => { if (extraDia(k).fechado) return; n++; s += (vi.some(v => k >= v.de && k <= v.ate) ? sem : +t.com) / 6; });
  return n ? Math.round(s) : 0;
}
function resumoCicloFr(ini) {
  const r = { ini, fim: somaDias(ini, 5), g: 0, real: 0, n: 0, min: 0, gente: new Set(), fat: 0 }; const fat = regrasFr().fat || {};
  diasCiclo(ini).forEach(k => { if (!extraDia(k).fechado) r.fat += (+fat[diaDe(k).getDay()] || 0) * ((regrasFr().especiais || []).includes(k) ? 1.3 : 1);
    linhasDoDia(k).filter(l => !ehSocioFr(l)).forEach(l => { const c = custoFr(l); r.g += c; if (l.ent && l.sai) r.real += c; r.n++; r.min += minutosFreela(l.ent && l.sai ? l.ent : l.pEnt, l.ent && l.sai ? l.sai : l.pSai); if (nomeFr(l)) r.gente.add(norm(nomeFr(l))); }); });
  r.teto = tetoFr(ini); r.cls = r.teto == null ? 'sem' : r.g > r.teto ? 'passou' : r.g > r.teto * 0.9 ? 'quase' : 'ok'; return r;
}
const reaisFr = v => 'R$ ' + String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
function painelCustoFr(ym) {
  const at = cicloFr(diaComercial(agora())); const cs = ciclosDoMesFr(ym).map(resumoCicloFr); const pode = podeSensivel();
  const foco = cs.find(c => c.ini === at) || cs.find(c => c.n) || cs[0]; if (!foco) return '';
  const barra = r => `<span class="ec-bar ${r.cls}"><i style="width:${r.teto ? Math.min(100, Math.round(r.g / r.teto * 100)) : r.g ? 100 : 0}%"></i></span>`;
  const frase = r => r.teto == null ? 'sem teto definido' : r.g > r.teto ? 'passou ' + reaisFr(r.g - r.teto) + ' do teto' : 'sobram ' + reaisFr(r.teto - r.g);
  return `<div class="ec"><button class="ec-foco ${foco.cls}" data-a="frTeto" data-c="${foco.ini}" ${pode ? '' : 'disabled'}>
      <span class="ec-t">${ic('savings')} ${foco.ini === at ? 'Freelas desta semana' : 'Semana de ' + ddmm(foco.ini)} · ${ddmm(foco.ini)} a ${ddmm(foco.fim)}</span>
      <span class="ec-v"><b>${reaisFr(foco.g)}</b>${foco.teto != null ? ` de ${reaisFr(foco.teto)}` : ''}</span>${barra(foco)}
      <span class="ec-s"><b>${frase(foco)}</b> · ${foco.n} turno${foco.n === 1 ? '' : 's'} · ${Math.round(foco.min / 60)} h · ${foco.gente.size} pessoa${foco.gente.size === 1 ? '' : 's'}${foco.real ? ` · ${reaisFr(foco.real)} já trabalhado` : ''}${foco.fat ? ` · ${Math.round(foco.g / foco.fat * 100)}% do faturamento estimado` : ''}</span></button>
    <div class="ec-sems">${cs.map(r => `<button class="ec-sem ${r.ini === foco.ini ? 'on' : ''}" data-a="frTeto" data-c="${r.ini}" ${pode ? '' : 'disabled'} title="${esc(frase(r))}"><span>${ddmm(r.ini)} a ${ddmm(r.fim)}${r.ini === at ? ' <i>agora</i>' : ''}</span>${barra(r)}<b>${r.g ? reaisFr(r.g) : '—'}</b></button>`).join('')}</div></div>`;
}
A.frTeto = d => {
  if (!podeSensivel()) { toast('Só o sócio gestor muda o teto'); return; }
  const ini = d.c, t = cfg().freelaTeto || {}; const s = v => v == null ? '' : String(v).replace('.', ',');
  F.ftCom = s(t.com); F.ftSem = s(t.sem); F.ftUma = s((t.ciclo || {})[ini]);
  abrirModal({ render: () => { const r = resumoCicloFr(ini);
      return `<div class="entre"><h2>${ic('savings')} Teto da semana</h2><button class="bt-ic" data-a="fecharModal">${ic('close')}</button></div>
      <p class="sub" style="margin-top:0">Semana de ${ddmm(ini)} a ${ddmm(r.fim)}: <b>${reaisFr(r.g)}</b> em ${r.n} turno${r.n === 1 ? '' : 's'}. O teto é um aviso: nada trava.</p>
      ${campo('Teto por semana (R$)', 'ftCom', '1000', 'decimal')}${campo('Teto quando o sócio viaja (R$, opcional)', 'ftSem', '1500', 'decimal')}${campo('Só nesta semana (R$, opcional)', 'ftUma', 'vazio = o de cima', 'decimal')}
      <div class="linha"><button class="bt" data-a="fecharModal">Cancelar</button><button class="bt pri" data-a="okTeto">${ic('save')} Salvar</button></div>`; },
    async okTeto() { const a = valBR(F.ftCom), b = valBR(F.ftSem), u = valBR(F.ftUma); fecharModal();
      await DB.mutate('config', 'main', c => { const x = Object.assign({}, c.freelaTeto || {}); const ci = Object.assign({}, x.ciclo || {}); if (u == null) delete ci[ini]; else ci[ini] = u; c.freelaTeto = { com: a || 0, sem: b || 0, ciclo: ci }; return c; }); toast('Teto salvo'); } });
};

// ---------- o arquivo da escala ----------
// { pessoas:[{id,nome,socio,fixo,valores,desl}], escala:{dia:{turnos:[{p,f,ini,fim,treino,carona,obs}],nota,fechado}}, cfg:{tetoCom,tetoSem,tetoCiclo}, regras?, salvoEm }
const ESC_FN = { chapa: 'chapa', fritadeira: 'fritadeira', garcom: 'atendente', atendente: 'atendente', gmesas: 'gmesas', ggeral: 'ggeral', gcasa: 'ggeral', socio: 'socio' };
const horaOk = h => /^\d{1,2}:\d{2}$/.test(h || '') ? String(h).padStart(5, '0') : '';
function escLerArquivo(txt) {
  let j = null; const t = String(txt || '').replace(/^﻿/, '').trim();
  try { j = JSON.parse(t); } catch (e) { const m = /__ESTADO\s*=\s*(\{[\s\S]*?\})\s*;?\s*(?:<\/script>|\n\s*window\.|$)/.exec(t); if (m) { try { j = JSON.parse(m[1]); } catch (e2) {} } }
  if (!j || !j.escala || !Array.isArray(j.pessoas)) throw new Error(/<html|<!doctype/i.test(t) ? 'Esta é a tela de preencher, sem os dados. Abra-a, toque em Salvar arquivo e mande o arquivo .json que ela salva.' : 'Não achei a escala neste arquivo. Mande o .json que a tela Preencher escala salva (Salvar arquivo).');
  const pes = {}; j.pessoas.forEach(p => { pes[p.id] = p; }); const rg = j.regras || {}; const itens = [], dias = {};
  Object.keys(j.escala).filter(k => /^\d{4}-\d{2}-\d{2}$/.test(k)).sort().forEach(dia => {
    const e = j.escala[dia] || {}; dias[dia] = { fechado: !!e.fechado, nota: String(e.nota || '').trim().slice(0, 160) }; if (e.fechado) return;
    (e.turnos || []).forEach(tn => {
      const p = pes[tn.p] || { nome: tn.p }; const pEnt = horaOk(tn.ini), pSai = horaOk(tn.fim); if (!pEnt || !pSai) return;
      const socio = !!p.socio; const fx = (p.valores || {})[tn.f] != null ? +p.valores[tn.f] : p.fixo != null ? +p.fixo : null;
      const ub = (rg.uber || {})[tn.p]; const fimMin = minDe(pSai) < 360 ? minDe(pSai) + 1440 : minDe(pSai);
      itens.push({ dia, nome: String(p.nome || '').trim(), funcao: socio && tn.f === 'socio' ? 'socio' : ESC_FN[tn.f] || 'outro', pEnt, pSai, extra: !socio && !!tn.treino, socio,
        vhC: socio || tn.treino ? null : fx != null ? fx : tn.f === 'gcasa' ? 0 : null, fixoC: !socio && tn.fx != null ? +tn.fx || 0 : null, det: String(tn.det || '').trim().slice(0, 60),
        vdC: socio ? null : tn.desl != null ? +tn.desl || 0 : p.desl === 0 ? 0 : tn.carona ? 10 : p.desl != null ? +p.desl : null,
        uber: socio ? 0 : tn.uber != null ? +tn.uber || 0 : ub && fimMin > (ub.apos || 1410) ? +ub.v || 0 : 0, obs: String(tn.obs || '').trim().slice(0, 200) });
    });
  });
  const c = j.cfg || null; const num = v => +v > 0 ? +v : 0;
  return { itens, dias, salvoEm: j.salvoEm || null, teto: c ? { com: num(c.tetoCom), sem: num(c.tetoSem), ciclo: Object.assign({}, c.tetoCiclo || {}) } : null,
    regras: rg.viagens || rg.fat ? { viagens: (rg.viagens || []).map(v => Array.isArray(v) ? { de: v[0], ate: v[1] } : v), fat: rg.fat || {}, especiais: rg.especiais || [] } : null };
}
// põe os itens de uma semana nas linhas dela; devolve o que nasceu, mudou e saiu
function escJuntar(c, itens, dias) {
  let novos = 0, mudou = 0, saiu = 0; const usados = new Set(); const poe = (l, k, v) => { if (v == null || v === '' || v === 0 && k === 'uber') delete l[k]; else l[k] = v; };
  itens.forEach(it => {
    const doDia = c.linhas.filter(l => l.dia === it.dia && !usados.has(l.id));
    let l = doDia.find(x => mesmaPessoa(x.nome, it.nome)) || doDia.find(x => !nomeFr(x) && !x.ent && x.funcao === it.funcao && !x.extra === !it.extra);
    if (!l) { l = novaLinhaFr(c, it.funcao, it.dia, it.nome, it.extra); c.linhas.push(l); novos++; }
    else { if (l.ent) { usados.add(l.id); return; } if (['funcao', 'pEnt', 'pSai'].some(k => l[k] !== it[k]) || !l.extra !== !it.extra) mudou++; }
    usados.add(l.id); if (l.ent) return;
    Object.assign(l, { nome: nomeFr(l) || it.nome, funcao: it.funcao, pEnt: it.pEnt, pSai: it.pSai, arq: true }); if (it.extra) { l.extra = true; l.nota = l.nota || ''; } else delete l.extra;
    poe(l, 'socio', it.socio || null); poe(l, 'vhC', it.vhC); if (it.vdC == null) delete l.vdC; else l.vdC = it.vdC; poe(l, 'uber', it.uber); poe(l, 'obs', it.obs); poe(l, 'det', it.det); if (it.fixoC == null) delete l.fixoC; else l.fixoC = it.fixoC;
  });
  const ds = Object.keys(dias); const n0 = c.linhas.length; c.linhas = c.linhas.filter(l => !(l.arq && !l.ent && ds.includes(l.dia) && !usados.has(l.id))); saiu = n0 - c.linhas.length;
  c.dias = Object.assign({}, c.dias || {}); ds.forEach(d => { const x = dias[d]; if (x.fechado || x.nota) c.dias[d] = x; else delete c.dias[d]; });
  c.linhas.sort((a, b) => a.dia < b.dia ? -1 : a.dia > b.dia ? 1 : 0); return { novos, mudou, saiu };
}
const frDocDe = async sem => S.frDocs[sem] || await DB.get('freelas', sem) || { semana: sem, linhas: [], pagos: {} };
CH.frArq = async el => {
  const f = el.files && el.files[0]; if (!f) return; el.value = ''; let L;
  try { L = escLerArquivo(await f.text()); } catch (e) { abrirModal({ render: () => `<h2>${ic('upload_file')} Não deu para ler</h2><p>${esc(e.message || e)}</p><div class="linha"><button class="bt pri" data-a="fecharModal">Entendi</button></div>` }); return; }
  const hoje = diaComercial(agora()); const ds = Object.keys(L.dias).sort(); const c0 = cicloFr(hoje); const M = { L, de: ds[0] > c0 ? ds[0] : c0, // desde a quarta desta semana: o custo da semana fica inteiro
     docs: {}, sit: '', nome: f.name };
  if (ds[ds.length - 1] < hoje) { toast('A escala deste arquivo termina em ' + ddmm(ds[ds.length - 1]) + ': não há nada daqui para a frente'); return; }
  abrirModal(Object.assign(M, { largo: true,
    render() {
      const its = L.itens.filter(i => i.dia >= this.de); const cs = [...new Set(its.map(i => cicloFr(i.dia)))]; const gente = [...new Set(its.map(i => i.nome))];
      const semCad = gente.filter(n => !(cfg().pessoas || []).some(p => mesmaPessoa(p.nome, n))); const custo = i => i.socio ? 0 : prevFreela(i) + (i.uber || 0);
      const vazias = Object.keys(L.dias).filter(d => d >= this.de && !L.dias[d].fechado && !its.some(i => i.dia === d)); const v0 = vazias.sort();
      return `<div class="entre"><h2>${ic('upload_file')} Atualizar pelo arquivo</h2><button class="bt-ic" data-a="fecharModal">${ic('close')}</button></div>
        <p class="sub" style="margin-top:0">${esc(this.nome)}${L.salvoEm ? ' · salvo em ' + dataBR(new Date(L.salvoEm).getTime()) + ' às ' + hora(new Date(L.salvoEm).getTime()) : ''}</p>
        <div class="campo"><label for="escDe">Atualizar a partir de</label><input id="escDe" class="inp" type="date" style="max-width:200px" min="${ds[0]}" max="${ds[ds.length - 1]}" value="${this.de}" data-ch="escDe"></div>
        <div class="ih-nums"><div><b>${new Set(its.map(i => i.dia)).size}</b><small>noites</small></div><div><b>${its.length}</b><small>turnos</small></div><div><b>${gente.length}</b><small>pessoas</small></div><div><b>${reaisFr(its.reduce((s, i) => s + custo(i), 0))}</b><small>em freelas</small></div></div>
        <div class="ec-sems" style="margin-top:10px">${cs.map(c => { const x = its.filter(i => cicloFr(i.dia) === c); const g = x.reduce((s, i) => s + custo(i), 0); return `<div class="ec-sem"><span>${ddmm(c)} a ${ddmm(somaDias(c, 5))}</span><span class="sub">${x.length} turnos</span><b>${reaisFr(g)}</b></div>`; }).join('') || '<div class="vazio">Nenhum turno a partir desta data.</div>'}</div>
        ${v0.length ? `<p class="sub">${ic('event_busy')} ${v0.length} noite${v0.length === 1 ? '' : 's'} aberta${v0.length === 1 ? '' : 's'} ainda sem ninguém: ${v0.slice(0, 8).map(ddmm).join(', ')}${v0.length > 8 ? '…' : ''}</p>` : ''}
        ${semCad.length ? `<p class="sub">${ic('person_add')} Ainda sem cadastro na Equipe: ${esc(semCad.join(', '))}. O calendário funciona assim mesmo.</p>` : ''}
        ${L.regras ? '' : `<p class="sub">${ic('info')} Este arquivo é de antes de 13/12: não traz as datas de viagem, e o teto sai igual em todas as semanas. Salve de novo na tela Preencher escala para vir completo.</p>`}
        <p class="sub">${ic('verified_user')} O arquivo manda no horário combinado dos dias dele. Chegada e saída já marcadas e freela posto à mão aqui ficam como estão.</p>
        <div class="linha"><span style="flex:1">${esc(this.sit)}</span><button class="bt" data-a="fecharModal">Cancelar</button><button class="bt pri" data-a="aplicar" ${this.indo || !its.length ? 'disabled' : ''}>${ic('event_available')} Atualizar o calendário</button></div>`;
    },
    async aplicar() {
      if (this.indo) return; this.indo = true; const de = this.de; const porSem = {};
      Object.keys(L.dias).filter(d => d >= de).forEach(d => { const s = semDoDia(d); (porSem[s] = porSem[s] || { itens: [], dias: {} }).dias[d] = L.dias[d]; });
      L.itens.filter(i => i.dia >= de).forEach(i => porSem[semDoDia(i.dia)].itens.push(i));
      const sems = Object.keys(porSem).sort(); const T = { novos: 0, mudou: 0, saiu: 0 };
      try {
        for (let i = 0; i < sems.length; i++) { this.sit = `Atualizando ${i + 1} de ${sems.length} semanas…`; pintarModal(); let r = { novos: 0, mudou: 0, saiu: 0 }; const x = porSem[sems[i]];
          await mudaFreelas(sems[i], c => { r = escJuntar(c, x.itens, x.dias); }); T.novos += r.novos; T.mudou += r.mudou; T.saiu += r.saiu; }
        const nomes = [...new Set(L.itens.filter(i => !i.socio).map(i => i.nome))];
        await DB.mutate('config', 'main', c => { const f = c.freelaNomes || []; c.freelaNomes = f.concat(nomes.filter(n => !f.some(x => norm(x) === norm(n)))).slice(-40);
          if (L.teto && L.teto.com) c.freelaTeto = L.teto; if (L.regras) c.freelaRegras = L.regras; c.freelaArq = { em: agora(), por: quem(), salvoEm: L.salvoEm || null }; return c; });
      } catch (e) { this.indo = false; this.sit = 'Parou no meio: ' + (e.message || e) + '. Toque de novo para terminar.'; pintarModal(); return; }
      fecharModal(); const m0 = de.slice(0, 7); S.ui.frMes = m0 === hoje.slice(0, 7) ? null : m0; render();
      toast(`Calendário atualizado: ${T.novos} novo${T.novos === 1 ? '' : 's'}, ${T.mudou} mudou${T.saiu ? ', ' + T.saiu + ' saiu' : ''}`);
    } }));
  CH.escDe = el2 => { if (MODAL && MODAL.L === L && el2.value) { MODAL.de = el2.value; pintarModal(); } };
};

// ---------- copiar o calendário e o link de cada pessoa ----------
const ESC_SEMANAS = 14; // quantas semanas para a frente o link e o texto alcançam
const linksFr = () => cfg().freelaLinks || [];
const urlEscala = k => BQ + 'v=escala&k=' + k + (PARAMS.get('local') ? '&local=1' : '');
const nomesDe = (nomes, l) => !nomes.length || nomes.some(n => mesmaPessoa(n, l.nome));
// o que vai ao link: dia, nome, função e horário combinado. Sem valor, sem observação
function escDaSemana(doc, nomes) {
  return { t: (doc.linhas || []).filter(l => nomeFr(l) && l.pEnt && nomesDe(nomes, l)).map(l => ({ d: l.dia, n: nomeFr(l), f: l.funcao, e: l.pEnt, s: l.pSai || '', tr: l.extra ? 1 : 0 })), x: Object.keys(doc.dias || {}).filter(d => doc.dias[d].fechado) };
}
const ESC_PEND = {}; let escTimer = null;
function escPublicar(sem, doc) { if (!doc || !linksFr().length) return; ESC_PEND[sem] = doc; clearTimeout(escTimer); escTimer = setTimeout(() => escEnviar().catch(e => console.warn('links da escala', e)), 400); }
async function escEnviar() {
  const ds = Object.assign({}, ESC_PEND); Object.keys(ds).forEach(k => delete ESC_PEND[k]);
  for (const lk of linksFr()) await escGravarLink(lk, ds);
}
function escGravarLink(lk, docs) {
  const t = agora(); const novo = {}; Object.keys(docs).forEach(s => { novo[s] = escDaSemana(docs[s], lk.nomes || []); });
  return DB.mutate('escalas', lk.k, x => { x = x || { nomes: lk.nomes || [], semanas: {} }; const a = JSON.stringify(x.semanas || {}); x.semanas = Object.assign({}, x.semanas, novo);
    if (x.em && JSON.stringify(x.semanas) === a) return undefined; x.nomes = lk.nomes || []; x.em = t; return x; });
}
const copiaTexto = (t, ok) => { try { navigator.clipboard.writeText(t).then(() => toast(ok), () => prompt('Copie:', t)); } catch (e) { prompt('Copie:', t); } };
function escTexto(docs, nomes, de, ate) {
  const ls = []; const fech = {}; Object.values(docs).forEach(d => { (d.linhas || []).forEach(l => { if (nomeFr(l) && l.pEnt && l.dia >= de && l.dia <= ate && nomesDe(nomes, l)) ls.push(l); }); Object.keys(d.dias || {}).forEach(k => { if (d.dias[k].fechado) fech[k] = 1; }); });
  const uma = nomes.length === 1; const cab = `📅 *Escala Seu Trem${uma ? ' · ' + nomes[0] : ''}*\n${ddmm(de)} a ${ddmm(ate)}`; if (!ls.length) return { txt: cab + '\n\nSem turno neste período.', n: 0 };
  const dias = [...new Set(ls.map(l => l.dia))].sort(); const h = l => l.pEnt + (l.pSai ? ' às ' + l.pSai : ''); const tr = l => l.extra ? ' (treino)' : '';
  return { n: ls.length, txt: cab + '\n\n' + (uma ? dias.map(d => ls.filter(l => l.dia === d).map(l => `*${DIAS_DOM[diaDe(d).getDay()].slice(0, 3)} ${ddmm(d)}* · ${h(l)} · ${fnFr(l.funcao)}${tr(l)}`).join('\n')).join('\n')
    : dias.map(d => `*${DIAS_DOM[diaDe(d).getDay()]}, ${ddmm(d)}*\n` + ls.filter(l => l.dia === d).sort((a, b) => a.pEnt.localeCompare(b.pEnt)).map(l => `• ${nomeFr(l)} · ${fnFr(l.funcao)}${tr(l)} · ${h(l)}`).join('\n')).join('\n\n')) };
}
A.frEnviar = async () => {
  const hoje = diaComercial(agora()); const s0 = semDoDia(hoje); const sems = []; for (let i = 0; i < ESC_SEMANAS; i++) sems.push(somaDias(s0, 7 * i));
  const M = { nomes: [], per: 'semana', docs: null, largo: true };
  abrirModal(Object.assign(M, {
    gente() { const out = (cfg().pessoas || []).map(p => p.nome); Object.values(this.docs || {}).forEach(d => (d.linhas || []).forEach(l => { const n = nomeFr(l); if (n && l.dia >= hoje && !out.some(x => mesmaPessoa(x, n))) out.push(n); })); return out; },
    faixa() { const c = cicloFr(diaDe(hoje).getDay() === 2 ? somaDias(hoje, 1) : hoje); if (this.per === 'semana') return [hoje, somaDias(c, 5)]; // na terça, a semana que começa amanhã
      if (this.per === 'prox') return [somaDias(c, 7), somaDias(c, 12)];
      if (this.per === 'mes') { const [y, m] = mesFreela().split('-').map(Number); const a = ymd(new Date(y, m - 1, 1)); return [a > hoje ? a : hoje, ymd(new Date(y, m, 0))]; } return [hoje, somaDias(s0, 7 * ESC_SEMANAS - 1)]; },
    link() { const ch = l => l.map(norm).sort().join('|'); return linksFr().find(x => ch(x.nomes || []) === ch(this.nomes)); },
    render() {
      const g = this.gente(); const [de, ate] = this.faixa(); const t = this.docs ? escTexto(this.docs, this.nomes, de, ate) : null; this.txt = t ? t.txt : ''; const lk = this.link(); const mes = MESES[+mesFreela().slice(5) - 1];
      const temT = n => Object.values(this.docs || {}).some(d => (d.linhas || []).some(l => l.dia >= hoje && mesmaPessoa(l.nome, n)));
      return `<div class="entre"><h2>${ic('share')} Enviar o calendário</h2><button class="bt-ic" data-a="fecharModal">${ic('close')}</button></div>
        <div class="secao-t" style="margin-top:0">1 · De quem</div><div class="chips"><button class="chip ${this.nomes.length ? '' : 'on'}" data-a="todos">${ic('groups')} Todo mundo</button>${g.map(n => `<button class="chip ${this.nomes.includes(n) ? 'on' : ''}" data-a="nome" data-c="${esc(n)}">${esc(n)}${this.docs && !temT(n) ? ' <small>sem turno</small>' : ''}</button>`).join('')}</div>
        <p class="sub" style="margin:6px 0 0">${this.nomes.length === 1 ? `${esc(this.nomes[0])} vê só os próprios dias.` : this.nomes.length ? 'O link e o texto mostram só estas pessoas.' : 'A escala da equipe inteira. Toque num nome para mandar só a dele.'} Valores e observações nunca vão.</p>
        <div class="secao-t">2 · Link do calendário</div><div class="linha ev-l"><button class="bt pri grande" data-a="copLink" ${this.docs ? '' : 'disabled'}>${ic('link')} Copiar o link${this.nomes.length === 1 ? ' de ' + esc(this.nomes[0].split(' ')[0]) : ''}</button>${lk ? `<button class="bt" data-a="abrir">${ic('open_in_new')} Ver</button><button class="bt txt verm" data-a="desligar">Desativar</button>` : ''}</div>
        <p class="sub" style="margin:6px 0 0">Abre no celular, sem código, e acompanha as mudanças da escala.</p>
        <div class="secao-t">3 · Ou o texto para colar na conversa</div><div class="chips">${[['semana', 'Esta semana'], ['prox', 'Próxima semana'], ['mes', mes], ['tudo', 'Tudo']].map(([k, r]) => `<button class="chip ${this.per === k ? 'on' : ''}" data-a="periodo" data-c="${k}">${r}</button>`).join('')}</div>
        <pre class="ev-txt">${t ? esc(t.txt) : 'Carregando a escala…'}</pre><div class="linha"><button class="bt ton" data-a="copTxt" ${t && t.n ? '' : 'disabled'}>${ic('content_copy')} Copiar o texto</button></div>`;
    },
    todos() { this.nomes = []; pintarModal(); },
    nome(d) { this.nomes = this.nomes.includes(d.c) ? this.nomes.filter(x => x !== d.c) : this.nomes.concat(d.c); pintarModal(); },
    periodo(d) { this.per = d.c; pintarModal(); },
    copTxt() { copiaTexto(this.txt, 'Escala copiada: é só colar na conversa'); },
    // copia já no toque (o iPhone só deixa assim) e grava o calendário da pessoa em seguida
    async copLink() { const ja = this.link(); const lk = ja || { k: uid() + uid(), nomes: this.nomes.slice(), em: agora(), por: quem() }; copiaTexto(urlEscala(lk.k), 'Link copiado: é só colar na conversa');
      await escGravarLink(lk, this.docs); if (!ja) await DB.mutate('config', 'main', c => { c.freelaLinks = (c.freelaLinks || []).concat([lk]).slice(-60); return c; }); if (MODAL === this) pintarModal(); },
    abrir() { const lk = this.link(); if (lk) A.abrirLink({ c: urlEscala(lk.k) }); },
    async desligar() { const lk = this.link(); if (!lk || !confirm('Desativar este link? Quem já recebeu deixa de ver a escala.')) return; await DB.mutate('config', 'main', c => { c.freelaLinks = (c.freelaLinks || []).filter(x => x.k !== lk.k); return c; }); await DB.del('escalas', lk.k); toast('Link desativado'); if (MODAL === this) pintarModal(); }
  }));
  const eu = MODAL; const ds = await Promise.all(sems.map(frDocDe)); const docs = {}; sems.forEach((s, i) => { docs[s] = ds[i]; }); eu.docs = docs; if (MODAL === eu) pintarModal();
  // os links já enviados ficam em dia (se alguma mudança não tinha chegado a eles)
  for (const lk of linksFr()) await escGravarLink(lk, docs).catch(() => {});
};

// ---------- a página do link (?v=escala&k=...) ----------
function iniciarEscala() { S.eu = { nome: 'link da escala', lista: true }; S.esc = undefined; DB.listenDoc('escalas', PARAMS.get('k') || 'sem-link', d => { S.esc = d; renderDados(); }); }
A.escMes = d => { const [y, m] = (S.ui.escMes || diaComercial(agora()).slice(0, 7)).split('-').map(Number); S.ui.escMes = ymd(new Date(y, m - 1 + +d.c, 1)).slice(0, 7); render(); };
function telaEscala() {
  if (S.esc === undefined) return '<div class="carregando">Carregando a escala…</div>';
  if (!S.esc) return `<div class="vazio" style="padding:60px 20px">${ic('link_off')}<br>Este link da escala não vale mais.<br>Peça um novo ao Seu Trem.</div>`;
  const hoje = diaComercial(agora()); const ns = S.esc.nomes || [], uma = ns.length === 1; const ts = [], fech = new Set();
  Object.values(S.esc.semanas || {}).forEach(s => { (s.t || []).forEach(x => ts.push(x)); (s.x || []).forEach(d => fech.add(d)); }); ts.sort((a, b) => a.d.localeCompare(b.d) || a.e.localeCompare(b.e));
  const prox = ts.filter(x => x.d >= hoje); const p = prox[0]; const ym = S.ui.escMes || (p && uma ? p.d.slice(0, 7) : hoje.slice(0, 7)); const [y, m] = ym.split('-').map(Number);
  const vazio = new Date(y, m - 1, 1).getDay(), nd = new Date(y, m, 0).getDate(); const h = x => `${x.e}${x.s ? ' às ' + x.s : ''}`; const ts2 = ts.filter(x => x.d.slice(0, 7) === ym);
  const quando = d => d === hoje ? 'Hoje' : d === somaDias(hoje, 1) ? 'Amanhã' : DIAS_DOM[diaDe(d).getDay()]; const curta = t => t.replace(/^0/, '').replace(/:00$/, 'h');
  let cal = ''; for (let i = 0; i < vazio; i++) cal += '<div class="es-d vz"></div>';
  for (let i = 1; i <= nd; i++) { const d = ym + '-' + String(i).padStart(2, '0'); const l = ts2.filter(x => x.d === d); const f = !l.length && (fech.has(d) || diaDe(d).getDay() === 2);
    cal += `<div class="es-d ${l.length ? 'tem' : ''} ${d === hoje ? 'hoje' : ''} ${d < hoje ? 'passou' : ''} ${f ? 'fech' : ''}"><b>${i}</b>${l.length ? (uma ? `<small>${curta(l[0].e)}${l[0].s ? '<br>' + curta(l[0].s) : ''}</small>` : `<small>${l.length} ${l.length === 1 ? 'pessoa' : 'pessoas'}</small>`) : f ? '<small>fechado</small>' : ''}</div>`; }
  const dias = [...new Set(ts2.filter(x => x.d >= hoje).map(x => x.d))];
  return `<div class="pag-estreita es"><div class="es-topo"><span class="logo">ST</span><div><b>Escala Seu Trem</b><small>${uma ? esc(ns[0]) : ns.length ? esc(ns.join(', ')) : 'Equipe'}</small></div></div>
    ${p ? `<div class="es-prox"><small>${uma ? 'Seu próximo turno' : 'Próxima noite'}</small><b>${quando(p.d)}, ${ddmm(p.d)}</b>${uma ? `<span>${ic('schedule')} ${h(p)}</span><span>${ic('badge')} ${esc(fnFr(p.f))}${p.tr ? ' · treino' : ''}</span>` : `<span>${ic('groups')} ${prox.filter(x => x.d === p.d).length} na escala</span>`}</div>` : '<div class="es-prox vz"><b>Nenhum turno marcado por enquanto</b></div>'}
    <div class="card"><div class="entre es-nav"><button class="bt-ic borda" data-a="escMes" data-c="-1" aria-label="Mês anterior">${ic('chevron_left')}</button><b>${MESES[m - 1]} ${y}</b><button class="bt-ic borda" data-a="escMes" data-c="1" aria-label="Próximo mês">${ic('chevron_right')}</button></div>
      <div class="es-cal">${['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map(x => `<span class="es-sem">${x}</span>`).join('')}${cal}</div></div>
    ${dias.length ? `<div class="card es-lista">${dias.map(d => `<div class="es-l"><div class="es-l-d"><b>${d.slice(8)}</b><small>${DIAS_DOM[diaDe(d).getDay()].slice(0, 3).toLowerCase()}</small></div><div>${ts2.filter(x => x.d === d).map(x => `<div>${uma ? '' : `<b>${esc(x.n)}</b> · `}${esc(fnFr(x.f))}${x.tr ? ' <span class="tag aviso">treino</span>' : ''}<small>${h(x)}</small></div>`).join('')}</div></div>`).join('')}</div>` : `<p class="sub" style="text-align:center">Sem turnos ${ym < hoje.slice(0, 7) ? 'a mostrar' : 'daqui para a frente'} em ${MESES[m - 1].toLowerCase()}.</p>`}
    <p class="sub es-pe">Atualizado em ${dataBR(S.esc.em)} às ${hora(S.esc.em)}. Esta página muda sozinha quando a escala muda. Não vai poder vir? Avise no WhatsApp.</p></div>`;
}
// ================= ficha técnica (JP, 23 e 24/11/2026) =================
// Em cada produto: ingredientes na ordem de montagem, com quantidade (g, ml ou un: dá o custo pelo preço do mercado) e
// quantidade de montagem (orienta a linha), embalagem do delivery e glúten. Insumos com o preço da compra; preparos da
// casa (maionese, bacon de shitake...) podem ter receita e rendimento, e o custo do grama sai deles. Mora na coleção
// "fichas" (documento "main"); enquanto ninguém editar, vale a lista inicial de fichas.js. Cada gravação guarda também um
// resumo calculado (resumo), que o script ft_build.ps1 do fiscal lê para refazer a planilha espelho e o CMV do ranking.
const FI = window.FICHA_INICIAL || { insumos: [], fichas: {}, partes: [] };
const TIPOS_INS = ['Ingrediente', 'Preparo da casa', 'Embalagem', 'Revenda'];
const GL_ORD = { nao: 0, conferir: 1, sim: 2 };
const GL_NOME = { nao: 'Não tem', conferir: 'A conferir', sim: 'Tem glúten' };
const piorGl = (a, b) => (GL_ORD[b] || 0) > (GL_ORD[a] || 0) ? b : a;
const numBR = v => { const n = parseFloat(String(v == null ? '' : v).replace(/\s/g, '').replace(',', '.')); return isFinite(n) ? n : 0; };
const nBR = (v, d) => String(r2(v)).replace('.', ',') + (d || '');
let FICHA_DB; // undefined = carregando · null = ainda não gravada (vale a inicial)
let fichaOff = null;
// Quando o script de terça do fiscal importa preços sozinho (R60), ele marca resumoPendente: a base de um gerente ou
// sócio recalcula o resumo da ficha (custo e CMV de cada produto) na primeira vez que abre.
let resumoRefeito = false;
// Produto novo no cardápio depois que a ficha já mora na nuvem: a ficha inicial dele (e os insumos que faltarem)
// entra por cima na leitura e vai para a nuvem na próxima gravação (FI.novas, em fichas.js).
function comNovas(d) {
  if (!d || !Array.isArray(d.insumos)) return d;
  const falta = (FI.novas || []).filter(c => !(d.fichas || {})[c] && FI.fichas[c]); if (!falta.length) return d;
  const out = clone(d); out.fichas = out.fichas || {};
  falta.forEach(c => { out.fichas[c] = clone(FI.fichas[c]); out.fichas[c].linhas.forEach(l => { const i = FI.insumos.find(x => x.id === l.ins); if (i && !out.insumos.some(x => x.id === i.id)) out.insumos.push(clone(i)); }); });
  return out;
}
function assinarFicha() { if (fichaOff) return; fichaOff = DB.listenDoc('fichas', 'main', d => { FICHA_DB = comNovas(d); renderDados();
  if (d && d.resumoPendente && !resumoRefeito && VIEW === 'base' && S.eu && ACESSO_TOTAL.includes(S.eu.papel)) { resumoRefeito = true; salvarFicha(f => { delete f.resumoPendente; }, 'resumo recalculado depois da importação do fiscal'); } }); }
function fichaAtual() { return FICHA_DB || { insumos: FI.insumos, fichas: FI.fichas }; }
function insMapa(fa) { const m = {}; ((fa || fichaAtual()).insumos || []).forEach(i => { m[i.id] = i; }); return m; }
// R$ por g, ml ou un (null = sem preço). Preparo com receita e rendimento: soma da receita ÷ rendimento.
function custoUn(ins, m, prof) {
  prof = prof || 0;
  if (ins.tipo === 'Preparo da casa' && (ins.receita || []).length && numBR(ins.rende) > 0 && prof < 4) {
    let t = 0, ok = true;
    ins.receita.forEach(l => { const s = m[l.ins]; const q = numBR(l.q); const c = s ? custoUn(s, m, prof + 1) : null; if (c == null || !(q > 0)) ok = false; else t += c * q; });
    return ok ? t / numBR(ins.rende) : null;
  }
  const q = numBR((ins.compra || {}).qtd), p = numBR((ins.compra || {}).preco);
  return q > 0 && p > 0 ? p / q : null;
}
// Glúten do insumo: o preparo com receita herda o pior dos ingredientes dela
function glIns(ins, m, prof) {
  if (ins.tipo === 'Preparo da casa' && (ins.receita || []).length && (prof || 0) < 4) {
    let g = 'nao'; ins.receita.forEach(l => { const s = m[l.ins]; g = piorGl(g, s ? glIns(s, m, (prof || 0) + 1) : 'conferir'); });
    return ins.gl === 'sim' ? 'sim' : g;
  }
  return ins.gl || 'conferir';
}
const precoPorTxt = (ins, cu) => cu == null ? '' : ins.un === 'un' ? R(cu) + ' a unidade' : R(cu * 1000) + (ins.un === 'ml' ? ' o litro' : ' o kg');
function calcFicha(cod, fa) {
  fa = fa || fichaAtual(); const m = insMapa(fa); const fx = (fa.fichas || {})[cod];
  const r = { linhas: [], custo: 0, custoDel: 0, completas: 0, total: 0, gl: 'nao', glIns: [] };
  ((fx && fx.linhas) || []).forEach(l => {
    const ins = m[l.ins]; const q = numBR(l.q); const cu = ins ? custoUn(ins, m) : null;
    const c = cu != null && q > 0 ? cu * q : null;
    r.total++; if (c != null) { r.completas++; if (l.onde !== 'delivery') r.custo += c; if (l.onde !== 'salao') r.custoDel += c; }
    const g = ins ? glIns(ins, m) : 'conferir';
    if (!ins || ins.tipo !== 'Embalagem') { r.gl = piorGl(r.gl, g); if (g !== 'nao' && ins && !r.glIns.some(x => x.id === ins.id)) r.glIns.push({ id: ins.id, nome: ins.nome, gl: g, troca: ins.troca || '' }); }
    r.linhas.push({ l, ins, q, cu, c, g });
  });
  r.vazia = !r.total; if (r.vazia) r.gl = 'conferir';
  // Troca "tirar" não vale quando o ingrediente é o próprio prato (porção de onion, adicional de onion)
  const comida = r.linhas.filter(x => !x.ins || x.ins.tipo !== 'Embalagem');
  if (comida.length === 1) r.glIns.forEach(x => { if (/^tirar/i.test(x.troca)) x.troca = ''; });
  r.completa = r.total > 0 && r.completas === r.total;
  // status: 'tem' (algum com glúten sem troca) · 'conf' (algo a conferir) · 'adapt' (todo glúten tem troca) · 'sem'
  const semTroca = r.glIns.some(x => x.gl === 'sim' && !x.troca);
  r.status = r.vazia ? 'conf' : semTroca ? 'tem' : r.glIns.some(x => x.gl === 'conferir') || r.linhas.some(x => !x.ins) ? 'conf' : r.gl === 'sim' ? 'adapt' : 'sem';
  r.adaptavel = r.status === 'adapt';
  r.custo = r2(r.custo); r.custoDel = r2(r.custoDel);
  return r;
}
function glTag(r) {
  if (r.vazia) return '<span class="tag cinza">sem ficha</span>';
  return { tem: '<span class="tag ifood">tem glúten</span>', adapt: '<span class="tag aviso">adaptável</span>', sem: '<span class="tag ok">sem glúten</span>' }[r.status] || '<span class="tag cinza">glúten a conferir</span>';
}
const glTexto = r => r.vazia ? 'sem ficha' : { tem: 'tem glúten', adapt: 'adaptável', sem: 'sem glúten' }[r.status] || 'a conferir';
function cmvTag(custo, preco) {
  if (!(preco > 0) || !(custo > 0)) return '';
  const p = custo / preco * 100; const cl = p <= 30 ? 'ok' : p <= 35 ? 'aviso' : 'ifood';
  return `<span class="tag ${cl}">${nBR(Math.round(p * 10) / 10, '%')}</span>`;
}
function produtosFicha() {
  const fixos = C.fixos.filter(p => !['comboBurguer', 'comboMesa', 'comboFixo'].includes(p.tipo));
  const ex = extrasAtuais().map(p => Object.assign({ extra: true }, p));
  const partes = (FI.partes || []).map(p => ({ cod: p.cod, nome: p.nome, cat: 'Partes de combo', preco: 0, parte: true }));
  return fixos.concat(ex).concat(partes);
}
// Combos: o custo é a soma das fichas das partes. Onde há escolha (qual burguer, qual doce), mostra do mais barato ao mais caro.
function slotsCombo(p) {
  const burg = C.fixos.filter(x => x.tipo === 'burguer' && x.marca !== 'ladob').map(x => x.cod);
  if (p.tipo === 'comboBurguer') { const beb = { sucoRefri: [91, 92], soda: [94], cerveja: [93], drink: [103, 104, 105, 106] }[p.bebida] || []; return [['Fritas', [81]], ['Doce', [83, 84]], ['Bebida', beb]]; }
  if (p.tipo === 'comboFixo') return (p.fixas || []).filter(x => x.ficha).map(x => [x.nome, [x.ficha]]);
  if (p.tipo === 'comboMesa') return (p.partes || []).map(x => x.t === 'burguer' ? ['Burguer', p.semPremium ? burg.filter(c => c !== 10 && c !== 11) : burg] : x.t === 'quesadilla' ? ['Quesadilla', ['p-quesa-bol', 'p-quesa-teri']] : x.t === 'espeto' ? ['Espeto', ['p-espeto']] : ['Sobremesa', ['p-sobremesa-fam']]);
  return [];
}
function calcCombo(p, fa) {
  let min = 0, max = 0, ok = true; const falta = [];
  slotsCombo(p).forEach(([nome, cods]) => {
    const v = cods.map(c => calcFicha(c, fa)).filter(r => r.completa).map(r => r.custo);
    if (!v.length) { ok = false; if (!falta.includes(nome)) falta.push(nome); return; }
    min += Math.min(...v); max += Math.max(...v);
  });
  return { min: r2(min), max: r2(max), completo: ok, falta };
}
function resumoFicha(fa) {
  const m = insMapa(fa); const nomeIns = id => (m[id] || {}).nome || id;
  return {
    geradoEm: agora(), loja: LOJA,
    produtos: produtosFicha().map(p => {
      const r = calcFicha(p.cod, fa); const preco = +p.preco || 0;
      return { cod: String(p.cod), nome: p.nome, cat: p.cat, preco, precoDelivery: +p.precoDelivery || 0, custo: r.custo, custoDel: r.custoDel, cmv: preco > 0 && r.completa ? r2(r.custo / preco * 100) : null,
        completa: r.completa, pesadas: r.completas, linhasTotal: r.total, gluten: glTexto(r), trocas: r.glIns.filter(x => x.gl === 'sim').map(x => x.nome + (x.troca ? ' → ' + x.troca : ' (sem troca)')).join('; '),
        linhas: r.linhas.map(x => ({ ins: nomeIns(x.l.ins), q: x.l.q === '' ? '' : numBR(x.l.q), un: (x.ins || {}).un || '', mont: x.l.mont || '', onde: x.l.onde || 'sempre', custo: x.c == null ? null : r2(x.c * 10000) / 10000, gluten: GL_NOME[x.g] })) };
    }),
    insumos: (fa.insumos || []).map(i => { const cu = custoUn(i, m); return { id: i.id, nome: i.nome, tipo: i.tipo, un: i.un, compraQtd: numBR((i.compra || {}).qtd), compraPreco: numBR((i.compra || {}).preco), precoUn: cu == null ? null : cu, gluten: GL_NOME[glIns(i, m)], troca: i.troca || '', receita: (i.receita || []).map(l => nomeIns(l.ins) + ' ' + l.q).join('; '), rende: numBR(i.rende) }; }),
    combos: C.fixos.filter(p => ['comboBurguer', 'comboMesa', 'comboFixo'].includes(p.tipo)).map(p => { const c = calcCombo(p, fa); return { cod: String(p.cod), nome: p.nome, preco: +p.preco || 0, min: c.min, max: c.max, completo: c.completo, falta: c.falta.join(', ') }; })
  };
}
async function salvarFicha(fn, log) {
  await DB.mutate('fichas', 'main', c => {
    const d = c && Array.isArray(c.insumos) ? comNovas(c) : clone({ insumos: FI.insumos, fichas: FI.fichas });
    const r = fn(d); if (r === false) return undefined;
    d.log = [{ t: agora(), quem: quem(), o: log }].concat(d.log || []).slice(0, 200);
    d.atualizadoEm = agora(); d.resumo = resumoFicha(d);
    return d;
  });
}
const slugIns = (nome, lista) => { let b = norm(nome).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'insumo'; let s = b, i = 2; while (lista.some(x => x.id === s)) s = b + '-' + (i++); return s; };
const insPorNome = (nome, lista) => lista.find(x => norm(x.nome) === norm(nome));
// O que a TV avisa hoje no pedido sem glúten (menu.js), para comparar com a ficha
const GL_CHAVE_INS = { 'pao-brioche': ['pao'], 'isca-shimeji': ['isca'], 'onion-rings': ['onion', 'oniprato'], tortilha: ['trigo'] };
function chavesAlerta(p) { return (p.tipo === 'burguer' ? ['pao'] : []).concat(String(p.gl || '').split(' ').filter(Boolean)); }
function alertaTV(p) { return chavesAlerta(p).map(k => k === 'pao' ? 'PÃO BRIOCHE TEM TRIGO' : TXT_GL[k]).filter(Boolean); }
function faltaNaTV(p, r) {
  if (p.setor === 'bar' || p.parte || p.tipo === 'adicional') return []; // adicional: a TV avisa dentro do item (ADICIONAL ONION TEM GLÚTEN)
  const ks = chavesAlerta(p);
  return r.glIns.filter(x => x.gl === 'sim' && !(GL_CHAVE_INS[x.id] || []).some(k => ks.includes(k))).map(x => x.nome);
}

function telaFicha() {
  assinarFicha();
  if (FICHA_DB === undefined) return '<div class="carregando">Carregando a ficha técnica…</div>';
  const vis = S.ui.fVis || 'produtos';
  const fa = fichaAtual(); const m = insMapa(fa);
  const prods = produtosFicha(); const calc = {}; prods.forEach(p => { calc[p.cod] = calcFicha(p.cod, fa); });
  const vendaveis = prods.filter(p => !p.parte);
  const completas = vendaveis.filter(p => calc[p.cod].completa);
  const comPreco = (fa.insumos || []).filter(i => custoUn(i, m) != null).length;
  const aConferir = (fa.insumos || []).filter(i => i.tipo !== 'Embalagem' && glIns(i, m) === 'conferir').length;
  const cmvs = completas.filter(p => p.preco > 0).map(p => calc[p.cod].custo / p.preco * 100);
  let h = `<div class="entre"><h2 style="margin:0">Ficha técnica</h2><div class="linha"><button class="bt" data-a="ftCsv">${ic('download')} Planilha (CSV)</button></div></div>
    <p class="sub">Cada produto com os ingredientes na ordem de montagem: a <b>quantidade</b> (g, ml ou unidade) dá o custo pelo preço do mercado, a <b>montagem</b> orienta a linha (ex.: 2 fatias). ${FICHA_DB ? 'Última mudança ' + dataBR(FICHA_DB.atualizadoEm) + ' ' + hora(FICHA_DB.atualizadoEm) + '.' : 'Esta é a lista inicial (burguers na ordem das fichas de montagem; gramaturas só as do cardápio). Ela se grava na primeira edição.'} O preço de compra dos insumos vem do fiscal, toda semana, pelo relatório importado.</p>${fiscalLinha()}
    <div class="kpis" style="margin-top:12px">
      <div class="kpi"><div class="v">${completas.length}/${vendaveis.length}</div><div class="l">produtos com ficha completa</div></div>
      <div class="kpi"><div class="v">${comPreco}/${(fa.insumos || []).length}</div><div class="l">insumos com preço</div></div>
      <div class="kpi"><div class="v">${cmvs.length ? nBR(Math.round(cmvs.reduce((s, x) => s + x, 0) / cmvs.length * 10) / 10, '%') : '—'}</div><div class="l">CMV médio (das completas)</div></div>
      <div class="kpi"><div class="v">${aConferir}</div><div class="l">insumos com glúten a conferir</div></div></div>
    <div class="chips" style="margin-bottom:14px">${[['produtos', 'Produtos'], ['insumos', 'Insumos e preparos'], ['combos', 'Combos'], ['gluten', 'Glúten']].map(([k, l]) => `<button class="chip ${vis === k ? 'on' : ''}" data-a="ftVis" data-c="${k}">${l}</button>`).join('')}</div>`;
  if (vis === 'insumos') return h + telaFichaInsumos(fa, m);
  if (vis === 'combos') return h + telaFichaCombos(fa);
  if (vis === 'gluten') return h + telaFichaGluten(prods, calc, fa, m);
  h += `<p class="sub">CMV = quanto do preço vai para os ingredientes (custo ÷ preço). Referência comum em restaurante: até 30% (verde); 30 a 35% (amarelo); acima, vermelho. O custo é o do salão; a embalagem entra só no custo do delivery.</p>`;
  const cats = []; prods.forEach(p => { let c = cats.find(x => x.n === p.cat); if (!c) cats.push(c = { n: p.cat, i: [] }); c.i.push(p); });
  // Cards por categoria; o toque abre a ficha do produto para ler, com o botão Editar (JP, 24/11/2026)
  h += cats.map(c => `<div class="secao-t">${esc(c.n)}</div><div class="ft-cards">${c.i.map(p => { const r = calc[p.cod];
    return `<button class="ft-card" data-a="ftVer" data-c="${esc(p.cod)}"><div class="entre" style="align-items:flex-start"><span>${p.parte ? '' : `<span class="cod">${p.cod}</span> `}<b>${esc(p.nome)}</b></span>${p.ab ? `<span class="tag cinza">${esc(p.ab)}</span>` : ''}</div>
      <div class="ft-num"><div><small>Custo agora</small><b>${r.completa ? R(r.custo) : r.completas ? R(r.custo) + '<small>parcial</small>' : '—'}</b></div><div><small>Preço</small><b>${p.preco > 0 ? R(p.preco) : '—'}</b></div><div><small>CMV</small><b>${r.completa && p.preco > 0 ? cmvTag(r.custo, p.preco) : '—'}</b></div></div>
      <div class="entre"><span class="sub">${r.vazia ? 'sem ficha' : r.completas + ' de ' + r.total + ' pesados e com preço'}</span>${glTag(r).replace('glúten a conferir', 'glúten?')}</div></button>`; }).join('')}</div>`).join('');
  return h + ultimasMudancasFicha();
}
// Ficha do produto para ler: montagem, custo de agora, CMV e glúten. O custo não se edita aqui: vem do preço das compras.
function modalFichaVer(p) {
  abrirModal({
    largo: true,
    render: () => {
      const r = calcFicha(p.cod); const pr = +p.preco || 0; const tv = alertaTV(p); const falta = faltaNaTV(p, r); const fx = (fichaAtual().fichas || {})[p.cod] || {};
      const qtd = x => x.l.q === '' || x.l.q == null ? '<span class="sub">a pesar</span>' : nBR(numBR(x.l.q)) + ' ' + esc((x.ins || {}).un || '');
      return `<div class="entre"><h2>${p.parte ? '' : `<span class="cod">${p.cod}</span> `}${esc(p.nome)}${p.ab ? ` <span class="tag cinza">${esc(p.ab)}</span>` : ''}</h2><button class="bt-ic" data-a="fecharModal">${ic('close')}</button></div>
      ${p.desc ? `<p class="sub">${esc(p.desc)}</p>` : ''}
      <div class="kpis" style="margin:10px 0">
        <div class="kpi"><div class="v">${r.completas ? R(r.custo) : '—'}</div><div class="l">custo agora (salão)${r.completa ? '' : ' · parcial'}</div></div>
        <div class="kpi"><div class="v">${r.completas ? R(r.custoDel) : '—'}</div><div class="l">custo no delivery (com embalagem)</div></div>
        <div class="kpi"><div class="v">${pr > 0 ? R(pr) : '—'}</div><div class="l">preço${p.precoDelivery ? ' · delivery ' + R(p.precoDelivery) : ''}</div></div>
        <div class="kpi"><div class="v">${r.completa && pr > 0 ? cmvTag(r.custo, pr) : '—'}</div><div class="l">CMV${r.completa && pr > 0 ? ' · sobra ' + R(pr - r.custo) : ''}</div></div></div>
      <p class="sub">Glúten: ${glTag(r)}${r.glIns.filter(x => x.gl === 'sim').length ? ' ' + esc(r.glIns.filter(x => x.gl === 'sim').map(x => x.nome + (x.troca ? ' → ' + x.troca : ' (sem troca)')).join('; ')) : ''}${r.glIns.some(x => x.gl === 'conferir') ? '<br>A conferir: ' + esc(r.glIns.filter(x => x.gl === 'conferir').map(x => x.nome).join(', ')) : ''}${p.setor !== 'bar' && tv.length ? `<br>Na TV, no pedido sem glúten: ${esc(tv.join(' · '))}` : ''}</p>
      ${falta.length ? `<p class="sub" style="color:var(--vermelho)">${ic('warning')} A ficha marca glúten em ${esc(falta.join(', '))} e a TV ainda não avisa.</p>` : ''}
      <div class="secao-t">Montagem, na ordem</div>
      ${r.linhas.length ? `<div style="overflow-x:auto"><table class="tab"><tr><th>#</th><th>Ingrediente</th><th>Quantidade</th><th>Montagem</th><th>Onde</th><th class="n">Custo agora</th></tr>
        ${r.linhas.map((x, i) => `<tr><td class="sub">${i + 1}</td><td><b>${esc((x.ins || {}).nome || x.l.ins)}</b>${x.g === 'sim' ? ' <span class="tag ifood">glúten</span>' : ''}</td><td>${qtd(x)}</td><td>${esc(x.l.mont || '')}</td><td class="sub">${x.l.onde === 'delivery' ? 'só delivery' : x.l.onde === 'salao' ? 'só salão' : 'sempre'}</td>
          <td class="n">${x.c != null ? R(x.c) : x.cu == null ? '<span class="sub">sem preço</span>' : '—'}</td></tr>`).join('')}</table></div>` : '<p class="sub">Ainda sem ingredientes. Toque em Editar para montar a ficha.</p>'}
      ${fx.obs ? `<div class="secao-t">Modo de preparo</div><p style="white-space:pre-wrap">${esc(fx.obs)}</p>` : ''}
      <p class="sub" style="margin-top:12px">${ic('info')} O custo de agora vem do preço das compras de cada insumo; não se edita na ficha. Próximo passo: o fiscal manter esses preços em dia pelas notas dos mercados.</p>
      <div class="linha" style="margin-top:8px"><span style="flex:1"></span><button class="bt" data-a="fecharModal">Fechar</button><button class="bt pri" data-a="editar">${ic('edit')} Editar ficha</button></div>`;
    },
    editar() { modalFicha(p); }
  });
}
function ultimasMudancasFicha() {
  const log = (FICHA_DB && FICHA_DB.log) || []; if (!log.length) return '';
  return `<div class="secao-t">Últimas mudanças</div><div class="card sub" style="line-height:1.7">${log.slice(0, 8).map(l => `${dataBR(l.t)} ${hora(l.t)} · ${esc(l.quem)} · ${esc(l.o)}`).join('<br>')}</div>`;
}
function telaFichaInsumos(fa, m) {
  const q = norm(F.ftBusca || '');
  const uso = {}; Object.entries(fa.fichas || {}).forEach(([cod, fx]) => (fx.linhas || []).forEach(l => { (uso[l.ins] = uso[l.ins] || new Set()).add(cod); }));
  (fa.insumos || []).forEach(i => (i.receita || []).forEach(l => { (uso[l.ins] = uso[l.ins] || new Set()).add('preparo ' + i.nome); }));
  let h = `<div class="entre"><div class="busca" style="flex:1;max-width:420px">${ic('search')}<input id="ftBusca" data-f="ftBusca" data-vivo placeholder="Procurar insumo" autocomplete="off" value="${esc(F.ftBusca || '')}"></div>
    <button class="bt pri" data-a="ftInsNovo">${ic('add')} Novo insumo</button></div>
    <p class="sub" style="margin:10px 0">Preço: o que se paga numa compra e a quantidade que vem (ex.: 1000 g por R$ 32,00). O sistema faz o preço do grama. Preparo da casa (maionese, bacon de shitake…): ou um preço estimado, ou a receita com o rendimento, e o custo sai sozinho.</p>`;
  TIPOS_INS.forEach(t => {
    const lista = (fa.insumos || []).filter(i => i.tipo === t && (!q || norm(i.nome).includes(q))).sort((a, b) => a.nome.localeCompare(b.nome));
    if (!lista.length) return;
    h += `<div class="secao-t">${t === 'Preparo da casa' ? 'Preparos da casa' : t === 'Revenda' ? 'Revenda (vende como compra)' : t + 's'}</div><div class="card" style="overflow-x:auto;padding:4px 8px"><table class="tab"><tr><th>Insumo</th><th>Un.</th><th class="n">Preço</th><th>Glúten</th><th>Usado em</th><th></th></tr>
      ${lista.map(i => { const cu = custoUn(i, m); const g = glIns(i, m); const n = uso[i.id] ? uso[i.id].size : 0; return `<tr><td><b>${esc(i.nome)}</b>${i.troca ? `<br><span class="sub">sem glúten: ${esc(i.troca)}</span>` : ''}${i.obs ? `<br><span class="sub">${esc(i.obs)}</span>` : ''}</td>
        <td>${esc(i.un)}</td><td class="n">${cu == null ? '<span class="sub">sem preço</span>' : precoPorTxt(i, cu)}${(i.receita || []).length ? '<br><span class="sub">pela receita</span>' : ''}</td>
        <td>${i.tipo === 'Embalagem' ? '' : g === 'sim' ? '<span class="tag ifood">tem</span>' : g === 'nao' ? '<span class="tag ok">não tem</span>' : '<span class="tag cinza">a conferir</span>'}</td>
        <td class="sub">${n ? n + (n === 1 ? ' ficha' : ' fichas') : '—'}</td><td class="n"><button class="bt-ic" data-a="ftInsEditar" data-c="${esc(i.id)}" title="Editar">${ic('edit')}</button></td></tr>`; }).join('')}</table></div>`;
  });
  return h;
}
function telaFichaCombos(fa) {
  const combos = C.fixos.filter(p => ['comboBurguer', 'comboMesa', 'comboFixo'].includes(p.tipo));
  return `<p class="sub">O custo do combo é a soma das fichas das partes. Onde há escolha (qual burguer, qual doce, qual bebida), aparece do mais barato ao mais caro. Nos combos do burguer, o preço é o acréscimo (+R$ 28…), e o custo é só do que vem junto: o burguer tem a ficha dele. Nos combos 41 e 42, o Bitrem e o CTB pagam acréscimo; o CMV aqui usa o preço base.</p>
    <div class="card" style="overflow-x:auto;padding:4px 8px;margin-top:10px"><table class="tab"><tr><th>Cód.</th><th>Combo</th><th>Partes</th><th class="n">Custo</th><th class="n">Preço</th><th class="n">CMV</th></tr>
    ${combos.map(p => { const c = calcCombo(p, fa); const fx = c.min === c.max ? R(c.min) : R(c.min) + ' a ' + R(c.max);
      return `<tr><td><span class="cod">${p.cod}</span></td><td><b>${esc(p.nome)}</b></td><td class="sub">${esc(slotsCombo(p).map(s => s[0]).join(' + '))}</td>
      <td class="n">${c.completo ? fx : `<span class="sub">falta a ficha de: ${esc(c.falta.join(', '))}</span>`}</td><td class="n">${p.tipo === 'comboBurguer' ? '+' : ''}${R(p.preco)}</td>
      <td class="n">${c.completo ? cmvTag(c.min, p.preco) + (c.max !== c.min ? ' a ' + cmvTag(c.max, p.preco) : '') : ''}</td></tr>`; }).join('')}</table></div>`;
}
function telaFichaGluten(prods, calc, fa, m) {
  const vend = prods.filter(p => !p.parte);
  const grupos = [['sem', 'Sem glúten', 'ok'], ['adapt', 'Adaptável (tem troca)', 'aviso'], ['tem', 'Tem glúten (sem troca)', 'ifood'], ['conf', 'A conferir', 'cinza']];
  const de = p => calc[p.cod].status;
  const diverg = vend.map(p => ({ p, f: faltaNaTV(p, calc[p.cod]) })).filter(x => x.f.length);
  let h = `<p class="sub">Vem dos ingredientes de cada ficha: um ingrediente com glúten basta para o prato ter glúten; se todos os que têm glúten têm troca (pão sem glúten, empanar só no fubá, tirar o onion), o prato é adaptável. Serve para os ícones do cardápio (tem, não tem, adaptável). Enquanto houver insumo "a conferir", o prato fica a conferir.</p>`;
  h += diverg.length ? `<div class="card" style="border-color:var(--vermelho);background:var(--vermelho-cl);margin:10px 0"><b>${ic('warning')} A ficha diz que tem glúten e a TV não avisa</b><div class="sub" style="margin-top:6px;line-height:1.7">${diverg.map(x => `<b>${x.p.cod} ${esc(x.p.nome)}</b>: ${esc(x.f.join(', '))}`).join('<br>')}</div><div class="sub" style="margin-top:6px">Hoje o aviso da TV vem do cardápio do sistema; peça ao Claude para incluir (ou para o alerta passar a vir da ficha).</div></div>`
    : `<div class="card" style="margin:10px 0"><span class="tag ok">confere</span> <span class="sub">Tudo o que a ficha marca com glúten na cozinha já tem aviso na TV.</span></div>`;
  h += `<div class="grade" style="grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr))">${grupos.map(([k, t, cl]) => { const l = vend.filter(p => de(p) === k); return `<div class="card"><h3><span class="tag ${cl}">${l.length}</span> ${t}</h3><div class="sub" style="line-height:1.7">${l.map(p => { const r = calc[p.cod];
      const tr = k === 'adapt' ? ' · ' + r.glIns.filter(x => x.gl === 'sim').map(x => x.troca).join('; ') : k === 'tem' ? ' · ' + r.glIns.filter(x => x.gl === 'sim' && !x.troca).map(x => x.nome).join(', ') : k === 'conf' && !r.vazia ? ' · ' + r.glIns.filter(x => x.gl === 'conferir').map(x => x.nome).slice(0, 4).join(', ') + (r.glIns.filter(x => x.gl === 'conferir').length > 4 ? '…' : '') : '';
      return `<b>${p.cod.toString().startsWith('p-') ? '' : p.cod + ' '}${esc(p.nome)}</b>${esc(tr)}`; }).join('<br>') || '—'}</div></div>`; }).join('')}</div>`;
  const conf = (fa.insumos || []).filter(i => i.tipo !== 'Embalagem' && glIns(i, m) === 'conferir');
  if (conf.length) h += `<div class="secao-t">Insumos a conferir (receita ou rótulo)</div><div class="card sub" style="line-height:1.7">${conf.map(i => `<b>${esc(i.nome)}</b>${i.obs ? ' · ' + esc(i.obs) : ''}`).join('<br>')}</div>`;
  return h;
}
A.ftVis = d => { S.ui.fVis = d.c; render(); };
A.ftEditar = d => { const p = produtosFicha().find(x => String(x.cod) === d.c); if (p) modalFicha(p); };
A.ftVer = d => { const p = produtosFicha().find(x => String(x.cod) === d.c); if (p) modalFichaVer(p); };
A.ftInsNovo = () => modalInsumo(null);
A.ftInsEditar = d => modalInsumo((fichaAtual().insumos || []).find(i => i.id === d.c));
A.ftCsv = () => {
  const r = resumoFicha(fichaAtual()); const num = v => v == null || v === '' ? '' : String(v).replace('.', ',');
  const L = [['Ficha técnica · Seu Trem · ' + dataBR(agora())], [], ['Código', 'Produto', 'Categoria', 'Preço', 'Custo (salão)', 'Custo (delivery)', 'CMV %', 'Completa', 'Glúten', 'Ingrediente', 'Quantidade', 'Un.', 'Montagem', 'Onde', 'Custo da linha']];
  r.produtos.forEach(p => { (p.linhas.length ? p.linhas : [{}]).forEach((l, i) => L.push(i ? ['', '', '', '', '', '', '', '', '', l.ins, num(l.q), l.un, l.mont, l.onde, num(l.custo)] : [p.cod, p.nome, p.cat, num(p.preco), num(p.custo), num(p.custoDel), num(p.cmv), p.completa ? 'sim' : 'não', p.gluten, l.ins || '', num(l.q), l.un || '', l.mont || '', l.onde || '', num(l.custo)])); });
  L.push([], ['Insumo', 'Tipo', 'Un.', 'Compra (qtd)', 'Compra (R$)', 'Preço por kg, L ou un', 'Glúten', 'Troca sem glúten']);
  r.insumos.forEach(i => L.push([i.nome, i.tipo, i.un, num(i.compraQtd), num(i.compraPreco), i.precoUn == null ? '' : num(r2(i.un === 'un' ? i.precoUn : i.precoUn * 1000)), i.gluten, i.troca]));
  const csv = '﻿' + L.map(l => l.map(x => '"' + String(x == null ? '' : x).replace(/"/g, '""') + '"').join(';')).join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = 'Ficha tecnica - Seu Trem ' + new Date().toISOString().slice(0, 10) + '.csv'; a.click();
};
// --- edição da ficha de um produto ---
function modalFicha(p) {
  const fa = fichaAtual(); const fx = (fa.fichas || {})[p.cod] || { linhas: [], obs: '' };
  const m0 = insMapa(fa);
  const M = { linhas: (fx.linhas || []).map(l => ({ nome: (m0[l.ins] || {}).nome || l.ins, q: l.q === '' || l.q == null ? '' : String(l.q).replace('.', ','), mont: l.mont || '', onde: l.onde || 'sempre' })), obs: fx.obs || '' };
  F.ftObs = M.obs;
  const listaIns = () => fichaAtual().insumos || [];
  const linhaCalc = l => { const m = insMapa(); const ins = insPorNome(l.nome, listaIns()); const cu = ins ? custoUn(ins, m) : null; const q = numBR(l.q); return { ins, cu, c: cu != null && q > 0 ? cu * q : null }; };
  const totais = () => { let s = 0, d = 0, ok = 0; M.linhas.forEach(l => { const x = linhaCalc(l); if (x.c != null) { ok++; if (l.onde !== 'delivery') s += x.c; if (l.onde !== 'salao') d += x.c; } });
    const pr = +p.preco || 0; const comp = M.linhas.length && ok === M.linhas.length;
    return `<b>Custo no salão: ${R(s)}</b>${comp ? '' : ` <span class="sub">(parcial: ${ok} de ${M.linhas.length} linhas com quantidade e preço)</span>`} · delivery ${R(d)}${pr > 0 && s > 0 ? ` · CMV ${cmvTag(s, pr)} de ${R(pr)} · sobra ${R(pr - s)}` : ''}`; };
  const custoTxt = l => { const x = linhaCalc(l); return x.c != null ? R(x.c) : x.ins ? (x.cu == null ? '<span class="sub">sem preço</span>' : '') : (l.nome ? '<span class="sub">insumo novo</span>' : ''); };
  const atualizar = () => { M.linhas.forEach((l, i) => { const e = document.getElementById('ftc-' + i); if (e) e.innerHTML = custoTxt(l); const u = document.getElementById('ftu-' + i); if (u) { const ins = insPorNome(l.nome, listaIns()); u.textContent = ins ? ins.un : ''; } }); const t = document.getElementById('ftTot'); if (t) t.innerHTML = totais(); };
  const r0 = calcFicha(p.cod); const tv = alertaTV(p); const falta = faltaNaTV(p, r0);
  abrirModal({
    largo: true,
    render: () => `<div class="entre"><h2>${p.parte ? '' : `<span class="cod">${p.cod}</span> `}${esc(p.nome)}</h2><button class="bt-ic" data-a="fecharModal">${ic('close')}</button></div>
      <p class="sub">${p.preco > 0 ? 'Preço ' + R(p.preco) + (p.precoDelivery ? ' · delivery ' + R(p.precoDelivery) : '') + ' · ' : ''}Glúten pela ficha: ${glTag(r0)}${r0.glIns.filter(x => x.gl === 'sim').length ? ' (' + esc(r0.glIns.filter(x => x.gl === 'sim').map(x => x.nome + (x.troca ? ' → ' + x.troca : '')).join('; ')) + ')' : ''}${p.setor === 'bar' ? '' : tv.length ? `<br>Na TV, no pedido sem glúten: ${esc(tv.join(' · '))}` : ''}</p>
      ${falta.length ? `<p class="sub" style="color:var(--vermelho)">${ic('warning')} A ficha marca glúten em ${esc(falta.join(', '))} e a TV ainda não avisa.</p>` : ''}
      <p class="sub">Uma linha por ingrediente, na ordem de montagem. <b>Quantidade</b> na unidade do insumo (g, ml ou un). <b>Montagem</b> é o que a linha lê (ex.: 2 fatias, na tampa). Ingrediente novo: escreva o nome; ele entra nos insumos ao salvar.</p>
      <datalist id="dl-ins">${listaIns().slice().sort((a, b) => a.nome.localeCompare(b.nome)).map(i => `<option value="${esc(i.nome)}">`).join('')}</datalist>
      <div style="overflow-x:auto"><table class="tab ft-linhas"><tr><th>#</th><th>Ingrediente</th><th>Qtd.</th><th></th><th>Montagem</th><th>Onde</th><th class="n">Custo</th><th></th></tr>
      ${M.linhas.map((l, i) => `<tr><td class="sub">${i + 1}</td>
        <td><input id="fl-${i}-nome" class="inp" list="dl-ins" data-f="fl-${i}-nome" value="${esc(l.nome)}" autocomplete="off" style="min-width:200px"></td>
        <td><input id="fl-${i}-q" class="inp" data-f="fl-${i}-q" inputmode="decimal" value="${esc(l.q)}" placeholder="?" style="width:78px"></td><td class="sub" id="ftu-${i}">${esc((insPorNome(l.nome, listaIns()) || {}).un || '')}</td>
        <td><input id="fl-${i}-mont" class="inp" data-f="fl-${i}-mont" value="${esc(l.mont)}" placeholder="Ex.: 2 fatias" style="min-width:150px"></td>
        <td><select id="fl-${i}-onde" class="inp" data-f="fl-${i}-onde" style="width:auto">${[['sempre', 'Sempre'], ['delivery', 'Só delivery'], ['salao', 'Só salão']].map(([k, t]) => `<option value="${k}" ${l.onde === k ? 'selected' : ''}>${t}</option>`).join('')}</select></td>
        <td class="n" id="ftc-${i}">${custoTxt(l)}</td>
        <td class="n" style="white-space:nowrap"><button class="bt-ic" data-a="sobe" data-i="${i}" title="Subir">${ic('arrow_upward')}</button><button class="bt-ic" data-a="desce" data-i="${i}" title="Descer">${ic('arrow_downward')}</button><button class="bt-ic" data-a="tira" data-i="${i}" title="Tirar">${ic('close')}</button></td></tr>`).join('')}</table></div>
      <button class="bt" style="margin:8px 0 12px" data-a="mais">${ic('add')} Ingrediente ou embalagem</button>
      <div class="card" id="ftTot" style="margin-bottom:12px">${totais()}</div>
      <div class="campo"><label for="ftObs">Modo de preparo e observações</label><textarea id="ftObs" class="inp" data-f="ftObs" placeholder="Ex.: proteína na chapa 2 min de cada lado; queijo derrete na chapa">${esc(F.ftObs || '')}</textarea></div>
      <div class="linha"><span style="flex:1"></span><button class="bt" data-a="fecharModal">Cancelar</button><button class="bt pri" data-a="ok">${ic('save')} Salvar</button></div>`,
    campo(k, v) { const mm = /^fl-(\d+)-(nome|q|mont|onde)$/.exec(k); if (!mm) return; const l = M.linhas[+mm[1]]; if (!l) return; l[mm[2]] = v; if (mm[2] !== 'mont') atualizar(); },
    mais() { M.linhas.push({ nome: '', q: '', mont: '', onde: 'sempre' }); pintarModal(); const e = document.getElementById('fl-' + (M.linhas.length - 1) + '-nome'); if (e) e.focus(); },
    tira(d) { M.linhas.splice(+d.i, 1); pintarModal(); },
    sobe(d) { const i = +d.i; if (i > 0) { [M.linhas[i - 1], M.linhas[i]] = [M.linhas[i], M.linhas[i - 1]]; pintarModal(); } },
    desce(d) { const i = +d.i; if (i < M.linhas.length - 1) { [M.linhas[i + 1], M.linhas[i]] = [M.linhas[i], M.linhas[i + 1]]; pintarModal(); } },
    async ok() {
      const linhas = M.linhas.filter(l => (l.nome || '').trim());
      const ruim = linhas.find(l => String(l.q).trim() && !(numBR(l.q) > 0)); if (ruim) { toast('Quantidade inválida em ' + ruim.nome); return; }
      const novos = [];
      await salvarFicha(d => {
        d.fichas = d.fichas || {};
        const out = linhas.map(l => {
          let ins = insPorNome(l.nome, d.insumos);
          if (!ins) { ins = { id: slugIns(l.nome, d.insumos), nome: l.nome.trim(), tipo: 'Ingrediente', un: 'g', gl: 'conferir', troca: '', obs: '', compra: { qtd: 1000, preco: 0 } }; d.insumos.push(ins); novos.push(ins.nome); }
          return { ins: ins.id, q: String(l.q).trim() ? numBR(l.q) : '', mont: (l.mont || '').trim(), onde: l.onde || 'sempre' };
        });
        d.fichas[p.cod] = { linhas: out, obs: (F.ftObs || '').trim() };
      }, 'ficha de ' + p.nome + ' (' + linhas.length + ' linhas)');
      modalFichaVer(p); toast('Ficha de ' + p.nome + ' salva' + (novos.length ? ' · insumo novo: ' + novos.join(', ') + ' (confira unidade, preço e glúten)' : ''));
    }
  });
}
// --- edição de um insumo (preço da compra, glúten, troca, receita do preparo) ---
function modalInsumo(ins) {
  const novo = !ins; const fa = fichaAtual();
  Object.assign(F, { inNome: ins ? ins.nome : '', inQtd: ins ? String(numBR((ins.compra || {}).qtd) || '').replace('.', ',') : '1000', inPreco: ins && numBR((ins.compra || {}).preco) ? String(numBR(ins.compra.preco)).replace('.', ',') : '', inTroca: ins ? ins.troca || '' : '', inObs: ins ? ins.obs || '' : '', inRende: ins && ins.rende ? String(ins.rende).replace('.', ',') : '' });
  const M = { tipo: ins ? ins.tipo : 'Ingrediente', un: ins ? ins.un : 'g', gl: ins ? ins.gl || 'conferir' : 'conferir', rec: ((ins && ins.receita) || []).map(l => ({ nome: (insMapa(fa)[l.ins] || {}).nome || l.ins, q: String(l.q).replace('.', ',') })) };
  const usoEm = ins ? produtosFicha().filter(p => (((fa.fichas || {})[p.cod] || {}).linhas || []).some(l => l.ins === ins.id)).map(p => p.nome) : [];
  const usoPrep = ins ? (fa.insumos || []).filter(i => (i.receita || []).some(l => l.ins === ins.id)).map(i => i.nome) : [];
  const precoTxt = () => { const q = numBR(F.inQtd), pr = numBR(F.inPreco); if (!(q > 0 && pr > 0)) return 'Preencha a quantidade e o preço da compra.'; const cu = pr / q; return '= ' + (M.un === 'un' ? R(cu) + ' a unidade' : R(cu * 1000) + (M.un === 'ml' ? ' o litro' : ' o kg') + ' · ' + R(cu) + ' por ' + M.un); };
  const recTxt = () => { const m = insMapa(); let t = 0, ok = M.rec.length > 0; M.rec.forEach(l => { const s = insPorNome(l.nome, fichaAtual().insumos || []); const c = s ? custoUn(s, m) : null; const q = numBR(l.q); if (c == null || !(q > 0)) ok = false; else t += c * q; });
    const rd = numBR(F.inRende); if (!M.rec.length) return 'Sem receita: vale o preço estimado acima.'; if (!ok) return 'Receita incompleta: falta quantidade ou preço de algum ingrediente (custo parcial ' + R(t) + ').'; return 'Receita custa ' + R(t) + (rd > 0 ? ' e rende ' + nBR(rd) + ' ' + M.un + ' = ' + (M.un === 'un' ? R(t / rd) + ' a unidade' : R(t / rd * 1000) + (M.un === 'ml' ? ' o litro' : ' o kg')) : ' · ponha o rendimento'); };
  const atualizar = () => { const a = document.getElementById('inPrecoTxt'); if (a) a.textContent = precoTxt(); const b = document.getElementById('inRecTxt'); if (b) b.textContent = recTxt(); };
  abrirModal({
    foco: novo ? 'inNome' : null, largo: true,
    render: () => `<div class="entre"><h2>${novo ? 'Novo insumo' : esc(ins.nome)}</h2><button class="bt-ic" data-a="fecharModal">${ic('close')}</button></div>
      ${campo('Nome', 'inNome', 'Ex.: Maionese da casa')}
      <div class="campo"><label>Tipo</label><div class="chips">${TIPOS_INS.map(t => `<button class="chip ${M.tipo === t ? 'on' : ''}" data-a="tipo" data-c="${t}">${t}</button>`).join('')}</div></div>
      <div class="campo"><label>Unidade em que entra na ficha</label><div class="chips">${[['g', 'gramas (g)'], ['ml', 'mililitros (ml)'], ['un', 'unidade (un)']].map(([k, t]) => `<button class="chip ${M.un === k ? 'on' : ''}" data-a="un" data-c="${k}">${t}</button>`).join('')}</div></div>
      <div class="linha"><div style="flex:1">${campo('Compra: quantidade que vem (' + M.un + ')', 'inQtd', M.un === 'un' ? '1' : '1000', 'decimal')}</div><div style="flex:1">${campo(M.tipo === 'Preparo da casa' ? 'Preço estimado dessa quantidade (R$)' : 'Preço pago (R$)', 'inPreco', '0,00', 'decimal')}</div></div>
      <p class="sub" id="inPrecoTxt" style="margin:-4px 0 12px">${precoTxt()}</p>
      ${M.tipo === 'Preparo da casa' ? `<div class="card" style="margin-bottom:12px"><b>Receita (opcional)</b><p class="sub">Ingredientes de uma leva e quanto ela rende. Com tudo preenchido, o custo do preparo sai da receita e o preço estimado deixa de valer.</p>
        <datalist id="dl-ins2">${(fichaAtual().insumos || []).filter(i => !ins || i.id !== ins.id).map(i => `<option value="${esc(i.nome)}">`).join('')}</datalist>
        ${M.rec.map((l, i) => `<div class="linha" style="margin-bottom:6px"><input id="rc-${i}-nome" class="inp" style="flex:2" list="dl-ins2" data-f="rc-${i}-nome" value="${esc(l.nome)}" placeholder="Ingrediente" autocomplete="off"><input id="rc-${i}-q" class="inp" style="width:90px" data-f="rc-${i}-q" inputmode="decimal" value="${esc(l.q)}" placeholder="Qtd."><button class="bt-ic" data-a="rcTira" data-i="${i}">${ic('close')}</button></div>`).join('')}
        <button class="bt" data-a="rcMais">${ic('add')} Ingrediente da receita</button>
        <div style="margin-top:10px">${campo('A leva rende (' + M.un + ')', 'inRende', 'Ex.: 1200', 'decimal')}</div><p class="sub" id="inRecTxt">${recTxt()}</p></div>` : ''}
      ${M.tipo === 'Embalagem' ? '' : `<div class="campo"><label>Tem glúten?</label><div class="chips">${[['nao', 'Não tem'], ['sim', 'Tem'], ['conferir', 'A conferir']].map(([k, t]) => `<button class="chip ${M.gl === k ? (k === 'sim' ? 'on verm' : 'on') : ''}" data-a="gl" data-c="${k}">${t}</button>`).join('')}</div></div>
      ${M.gl === 'sim' ? campo('Troca no pedido sem glúten (vazio = não tem troca)', 'inTroca', 'Ex.: pão sem glúten; empanar só no fubá; tirar') : ''}`}
      <div class="campo"><label for="inObs">Observação</label><input id="inObs" class="inp" data-f="inObs" value="${esc(F.inObs)}" placeholder="Ex.: fornecedor, marca, rótulo conferido em…"></div>
      ${usoEm.length || usoPrep.length ? `<p class="sub">Usado em: ${esc(usoEm.concat(usoPrep.map(x => 'preparo ' + x)).join(', '))}.</p>` : ''}
      <div class="linha">${novo || usoEm.length || usoPrep.length ? '' : `<button class="bt txt verm" data-a="tirar">${ic('delete')} Tirar</button>`}<span style="flex:1"></span><button class="bt" data-a="fecharModal">Cancelar</button><button class="bt pri" data-a="ok">${ic('save')} Salvar</button></div>`,
    campo(k, v) { const mm = /^rc-(\d+)-(nome|q)$/.exec(k); if (mm && M.rec[+mm[1]]) M.rec[+mm[1]][mm[2]] = v; atualizar(); },
    tipo(d) { M.tipo = d.c; pintarModal(); }, un(d) { M.un = d.c; if (d.c === 'un' && F.inQtd === '1000') F.inQtd = '1'; if (d.c !== 'un' && F.inQtd === '1') F.inQtd = '1000'; pintarModal(); }, gl(d) { M.gl = d.c; pintarModal(); },
    rcMais() { M.rec.push({ nome: '', q: '' }); pintarModal(); }, rcTira(d) { M.rec.splice(+d.i, 1); pintarModal(); },
    async tirar() { if (!confirm('Tirar ' + ins.nome + ' dos insumos?')) return; await salvarFicha(d => { const i = d.insumos.findIndex(x => x.id === ins.id); if (i < 0) return false; d.insumos.splice(i, 1); }, 'tirou o insumo ' + ins.nome); fecharModal(); toast(ins.nome + ' tirado'); },
    async ok() {
      const nome = (F.inNome || '').trim(); if (!nome) { toast('Ponha o nome'); return; }
      const outro = insPorNome(nome, fichaAtual().insumos || []); if (outro && (!ins || outro.id !== ins.id)) { toast('Já existe um insumo com esse nome'); return; }
      const rec = M.rec.filter(l => (l.nome || '').trim()); const semIns = rec.find(l => !insPorNome(l.nome, fichaAtual().insumos || [])); if (semIns) { toast('Cadastre primeiro o insumo ' + semIns.nome); return; }
      const antes = ins ? numBR((ins.compra || {}).preco) : 0; const depois = numBR(F.inPreco);
      await salvarFicha(d => {
        let x = ins ? d.insumos.find(y => y.id === ins.id) : null;
        if (!x) { x = { id: slugIns(nome, d.insumos) }; d.insumos.push(x); }
        Object.assign(x, { nome, tipo: M.tipo, un: M.un, gl: M.tipo === 'Embalagem' ? 'nao' : M.gl, troca: M.gl === 'sim' ? (F.inTroca || '').trim() : '', obs: (F.inObs || '').trim(), compra: { qtd: numBR(F.inQtd), preco: depois } });
        if (M.tipo === 'Preparo da casa' && rec.length) { x.receita = rec.map(l => ({ ins: insPorNome(l.nome, d.insumos).id, q: numBR(l.q) })); x.rende = numBR(F.inRende); } else { delete x.receita; delete x.rende; }
      }, (novo ? 'novo insumo ' : 'insumo ') + nome + (antes !== depois ? ' (preço ' + R(antes) + ' → ' + R(depois) + ')' : ''));
      fecharModal(); toast(nome + ' salvo');
    }
  });
}

// ================= ingrediente que acabou (JP, 10/12/2026) =================
// "No painel da cozinha, um botão para informar o ingrediente que acabou durante a noite; todos os produtos que levam o
// ingrediente ganham o aviso no link do WhatsApp: Fique à vontade para colocar qualquer outro ingrediente no lugar."
// Quem marca é a TV; a ficha técnica diz que produto leva o quê (direto ou dentro de um preparo da casa) e, onde o
// produto não tem ficha, vale o que o cardápio escreve. A lista de produtos é calculada na hora de marcar e vai para o
// config (config.faltas = { noite, lista }), que todas as telas e o link já recebem (R50, R70): o link não precisa da
// ficha (que pode mudar de casa, para o sistema financeiro, sem mexer aqui). O aviso vale só na noite em que foi marcado
// e sai quando a cozinha ou a base desfaz.
const FALTA_TXT = 'Fique à vontade para colocar qualquer outro ingrediente no lugar.';
function faltasHoje() { const f = cfg().faltas; return f && f.noite === noiteId() && Array.isArray(f.lista) ? f.lista : []; }
function faltasDoProd(cod) { return faltasHoje().filter(x => !x.prod && (x.cods || []).includes(+cod) || (x.cods || []).includes(String(cod))).map(x => x.nome); }
const listaNomes = l => l.length < 2 ? (l[0] || '') : l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1];
// No card do link vai a linha curta (a estética da grade); na janela do produto, o texto inteiro com o incentivo
// v52 (JP, 13/12/2026): também um item inteiro do cardápio pode esgotar na noite (x.prod = código). O link mostra e não deixa pôr na
// sacola; garçom e base veem o Cuidado no alto das mesas e na busca. O combo fechado que leva o item esgota junto.
function esgotado(cod) { const p = P[cod]; return faltasHoje().some(x => +x.prod === +cod || (p && (p.fixas || []).some(f => +f.cod === +x.prod))); }
function marcarEsgotado(cod) { const p = P[cod]; if (!p) return; const nid = noiteId(); const item = { id: uid().slice(0, 8), nome: p.nome, prod: +cod, cods: [+cod], ts: agora(), por: quem() };
  return DB.mutate('config', 'main', x => { if (!x) return undefined; const f = x.faltas && x.faltas.noite === nid ? x.faltas : { noite: nid, lista: [] }; if (f.lista.some(y => +y.prod === +cod)) return undefined; x.faltas = { noite: nid, lista: f.lista.concat([item]) }; return x; }).then(() => toast('Esgotado hoje: ' + p.nome)); }
A.esgotar = d => { const x = faltasHoje().find(y => +y.prod === +d.c); return x ? A.faltaDesfazer({ id: x.id }) : marcarEsgotado(+d.c); };
function avisoFaltaHtml(cod, cls) { if (esgotado(cod)) return `<div class="falta-av esg ${cls || ''}">${ic('block')}<span>Esgotado hoje</span></div>`; const l = faltasDoProd(cod); if (!l.length) return ''; const nm = esc(listaNomes(l.map(n => n.toLowerCase())));
  return cls === 'pc' ? `<div class="falta-av pc">${ic('swap_horiz')}<span>Sem ${nm} hoje · troque à vontade</span></div>` : `<div class="falta-av ${cls || ''}">${ic('info')}<span>Hoje acabou ${nm}. ${esc(FALTA_TXT)}</span></div>`; }
// Os produtos que levam o insumo (id da ficha) ou, sem ficha, que citam o nome no cardápio
function produtosComFalta(insId, nome) {
  const fa = fichaAtual(); const m = insMapa(fa); const fichas = fa.fichas || {};
  const usa = (id, prof) => id === insId || (prof < 4 && m[id] && (m[id].receita || []).some(l => usa(l.ins, prof + 1)));
  const afetado = cod => { const fx = fichas[cod]; return !!(insId && fx && (fx.linhas || []).some(l => usa(l.ins, 0))); };
  const temFicha = cod => { const fx = fichas[cod]; return !!(fx && (fx.linhas || []).length); };
  const chave = norm(nome).trim(); const cita = p => chave.length > 2 && norm([p.nome, p.desc, p.ingredientes].filter(Boolean).join(' ')).includes(chave);
  const pelaFicha = [], peloTexto = [], semFicha = [];
  C.itens.filter(p => p.tipo !== 'adicional' && p.ativo !== false).forEach(p => {
    if (['comboBurguer', 'comboMesa', 'comboFixo'].includes(p.tipo)) {
      // combo: entra quando uma parte sem escolha leva o insumo (todas as opções daquela parte levam)
      const sl = slotsCombo(p); if (sl.some(([, cods]) => cods.length && cods.every(afetado))) pelaFicha.push(p); return;
    }
    if (temFicha(p.cod)) { if (afetado(p.cod)) pelaFicha.push(p); return; }
    if (p.setor === 'cozinha') semFicha.push(p); if (cita(p)) peloTexto.push(p);
  });
  return { pelaFicha, peloTexto, semFicha };
}
function marcarFalta(nome, insId) {
  nome = String(nome || '').trim(); if (!nome) return;
  const r = produtosComFalta(insId, nome); const cods = r.pelaFicha.concat(r.peloTexto).map(p => p.cod);
  const nid = noiteId(); const item = { id: uid().slice(0, 8), nome: nome[0].toUpperCase() + nome.slice(1), ins: insId || null, cods, ts: agora(), por: quem() };
  return DB.mutate('config', 'main', x => { if (!x) return undefined; const f = x.faltas && x.faltas.noite === nid ? x.faltas : { noite: nid, lista: [] };
    if (f.lista.some(y => norm(y.nome) === norm(item.nome))) return undefined; x.faltas = { noite: nid, lista: f.lista.concat([item]) }; return x; })
    .then(() => toast(item.nome + ': aviso em ' + cods.length + ' produto' + (cods.length === 1 ? '' : 's') + ' do link'));
}
A.faltaDesfazer = d => { const nid = noiteId(); return DB.mutate('config', 'main', x => { if (!x || !x.faltas || x.faltas.noite !== nid) return undefined; x.faltas = { noite: nid, lista: (x.faltas.lista || []).filter(y => y.id !== d.id) }; return x; }).then(() => toast('Aviso desfeito: voltou para o link como antes')); };
// Faixa da base e do garçom: o que acabou e em quais produtos (a base desfaz; o garçom só vê, para avisar na hora de anotar)
function faixaFaltas() {
  const l = faltasHoje(); if (!l.length) return '';
  const pode = VIEW === 'base';
  return `<div class="faltas-faixa">${l.map(x => `<div class="ff-l">${ic('production_quantity_limits')}<span><b>Cuidado: ${esc(x.nome)} ${x.prod ? 'esgotado' : 'acabou'}</b><small>${x.prod ? 'Item do cardápio: não lançar' : (x.cods || []).length ? (x.cods || []).map(c => P[c] ? esc(P[c].ab || P[c].nome) : '').filter(Boolean).join(' · ') : 'nenhum produto do cardápio leva'} · ${hora(x.ts)}${x.por ? ' · ' + esc(x.por) : ''}</small></span>${pode ? `<button class="bt txt" data-a="faltaDesfazer" data-id="${esc(x.id)}">${ic('undo')} Desfazer</button>` : ''}</div>`).join('')}${l.some(x => !x.prod) ? `<div class="sub ff-pe">O link do WhatsApp mostra nesses produtos: “${esc(FALTA_TXT)}”</div>` : ''}</div>`;
}
// Botão da TV e a janela: escolher o insumo da ficha (ou escrever) e ver, antes de confirmar, os produtos que ganham o aviso
function botaoFalta() { const n = faltasHoje().length; return `<button class="bt-tv ${n ? 'falta-on' : ''}" data-a="faltaAbrir" title="Informar um ingrediente que acabou nesta noite">${ic('production_quantity_limits')} Acabou${n ? ` <span class="badge">${n}</span>` : ''}</button>`; }
A.faltaAbrir = () => {
  assinarFicha(); const E = { q: '', ins: null };
  abrirModal({ largo: true, E, foco: 'faltaQ', campo(k, v) { if (k === 'faltaQ') { E.q = v; pintarModal(); } }, render() {
    const ins = (fichaAtual().insumos || []).filter(i => i.tipo !== 'Embalagem' && i.tipo !== 'Revenda');
    const q = norm(E.q).trim(); const res = q && !E.ins ? ins.filter(i => norm(i.nome).includes(q)).slice(0, 8) : [];
    const nome = E.ins ? E.ins.nome : E.q.trim(); const r = nome && (E.ins || (q.length > 2 && !res.length && !(buscar(E.q).length && !E.ins))) ? produtosComFalta(E.ins && E.ins.id, nome) : null;
    const lista = faltasHoje();
    let h = `<div class="entre"><h2>${ic('production_quantity_limits')} O que acabou?</h2><button class="bt-ic" data-a="fecharModal">${ic('close')}</button></div>
      <p class="sub"><b>Item do cardápio:</b> fica esgotado no link do WhatsApp. <b>Ingrediente:</b> os produtos que levam ganham o aviso “${esc(FALTA_TXT)}” Vale só nesta noite; a base e o garçom veem no alto das mesas.</p>`;
    if (lista.length) h += `<div class="secao-t">Acabou nesta noite</div>${lista.map(x => `<div class="entre falta-l"><span><b>${esc(x.nome)}</b> <span class="sub">${x.prod ? 'item esgotado' : `${(x.cods || []).length} produto${(x.cods || []).length === 1 ? '' : 's'}`} · ${hora(x.ts)}</span></span><button class="bt" data-a="faltaDesfazer" data-id="${esc(x.id)}">${ic('undo')} Voltou</button></div>`).join('')}`;
    h += `<div class="secao-t">Procure o item ou o ingrediente</div>`;
    const prods = q && !E.ins ? buscar(E.q).filter(p => p.tipo !== 'adicional').slice(0, 5) : [];
    if (E.ins) h += `<div class="ci-item"><span class="tag cinza">ficha técnica</span><b style="flex:1">${esc(E.ins.nome)}</b><button class="bt-ic" data-a="faltaTira">${ic('close')}</button></div>`;
    else h += `<div class="busca">${ic('search')}<input id="faltaQ" data-f="faltaQ" placeholder="Ex.: brownie, X-Trem, rúcula, cream cheese" autocomplete="off" value="${esc(E.q)}"></div>
      ${prods.length ? `<div class="resultados">${prods.map(p => `<div class="res" data-a="faltaProd" data-c="${p.cod}"><span class="cod">${p.cod}</span><span class="nm">${esc(p.nome)} <span class="sub">item do cardápio</span></span><span class="tag ${esgotado(p.cod) ? 'verm' : 'cinza'}">${esgotado(p.cod) ? 'esgotado' : 'esgotar'}</span></div>`).join('')}</div>` : ''}
      ${res.length ? `<div class="resultados">${res.map(i => `<div class="res" data-a="faltaIns" data-c="${esc(i.id)}"><span class="nm">${esc(i.nome)} <span class="sub">${esc(i.tipo || '')}</span></span></div>`).join('')}</div>` : ''}`;
    if (r) {
      const pf = r.pelaFicha, pt = r.peloTexto; const nomes = l => l.map(p => esc(p.ab || p.nome)).join(' · ');
      h += `<div class="falta-prev">${pf.length + pt.length ? `<b>${pf.length + pt.length} produto${pf.length + pt.length === 1 ? '' : 's'} com o aviso</b>` : '<b>Nenhum produto achado</b>'}
        ${pf.length ? `<div class="sub">Pela ficha técnica: ${nomes(pf)}</div>` : ''}
        ${pt.length ? `<div class="sub">Pelo cardápio (estes ainda não têm ficha): ${nomes(pt)}</div>` : ''}
        ${!E.ins ? `<div class="sub aviso-ficha">${ic('warning')} “${esc(nome)}” não é um insumo da ficha: só os produtos que citam o nome no cardápio entram. Se for da ficha, escolha na lista.</div>` : ''}
        ${r.semFicha.length ? `<div class="sub aviso-ficha">${ic('warning')} Ficha incompleta: ${r.semFicha.length} produto${r.semFicha.length === 1 ? '' : 's'} sem ficha (${nomes(r.semFicha.slice(0, 8))}${r.semFicha.length > 8 ? '…' : ''}). Nesses, vale o que o cardápio escreve.</div>` : ''}</div>`;
    }
    h += `<div class="linha" style="margin-top:12px;justify-content:flex-end"><button class="bt" data-a="fecharModal">Fechar</button><button class="bt pri grande" data-a="faltaOk" ${r ? '' : 'disabled'}>${ic('campaign')} Avisar no link</button></div>`;
    return h; },
    faltaIns(dd) { E.ins = (fichaAtual().insumos || []).find(i => i.id === dd.c) || null; E.q = ''; pintarModal(); },
    async faltaProd(dd) { if (esgotado(+dd.c)) { toast('Já está esgotado'); return; } await marcarEsgotado(+dd.c); E.q = ''; F.faltaQ = ''; pintarModal(); },
    faltaTira() { E.ins = null; pintarModal(); },
    async faltaOk() { const nome = E.ins ? E.ins.nome : E.q.trim(); if (!nome) return; await marcarFalta(nome, E.ins && E.ins.id); E.ins = null; E.q = ''; pintarModal(); }
  });
};
// ================= lista de compras (JP, 25/11/2026; refeita na ETAPA 4, JP 29/11/2026) =================
// JP cola a lista na aba Noite e o sistema gera um link (?v=lista): organizada por quem compra, mercado e seção do
// mercado, com o valor estimado de cada seção, um checkpoint em cada item e as tarefas à parte. No link ele ajusta
// (arrasta de seção, soma, tira). Os preços vêm do fiscal (lojas/<loja>/precos/main, importados toda semana); a
// lista fica em lojas/<loja>/compras/<aaaa-mm-dd> e as seções que ele arrasta em lojas/<loja>/listacfg/secoes.
// Prompt 3A, item 2 (JP 30/11 e 01/12/2026): no mesmo documento listacfg/secoes ficam também o preço que JP corrigiu
// (meus: vale nas próximas listas até o fiscal importar uma nota mais nova), as categorias que ele criou (cats, com o
// mapa delas em mapaCat, fora do mapa que vai ao fiscal) e os nomes dos freelas já usados nas tarefas (freelas).
let PRECOS = undefined, precosOff = null, comprasOff = null, listaCfgOff = null, LC_MAPA = {}, LC_MAPA_CAT = {}, LC_MEUS = {}, LC_CATS = [], LC_FREELAS = [], LC_ROTA = {};
S.compras = [];
function assinarPrecos() { if (precosOff) return; precosOff = DB.listenDoc('precos', 'main', d => { PRECOS = d; PC_ALIAS = null; renderDados(); }); }
function assinarCompras() { if (comprasOff) return; comprasOff = DB.listen('compras', a => { S.compras = a; renderDados(); }); }
function assinarListaCfg() { if (listaCfgOff) return; listaCfgOff = DB.listenDoc('listacfg', 'secoes', d => { d = d || {}; LC_MAPA = d.mapa || {}; LC_MAPA_CAT = d.mapaCat || {}; LC_MEUS = d.meus || {}; LC_CATS = d.cats || []; LC_FREELAS = d.freelas || []; LC_ROTA = d.ceasa || {}; renderDados(); }); }
const pcDoc = id => S.compras.find(d => d.id === id) || null;
const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
function pcSomaDias(id, n) { const d = new Date(id + 'T12:00:00'); d.setDate(d.getDate() + n); return ymd(d); }
const pcRotuloDia = id => { const s = new Date(id + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit' }); return s.charAt(0).toUpperCase() + s.slice(1); };
const pcDM = s => s ? s.slice(8, 10) + '/' + s.slice(5, 7) : '';
const brN = v => { const [i, d] = (Math.round((+v || 0) * 100) / 100).toFixed(2).split('.'); return i.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + d; };
const RS = v => 'R$ ' + brN(v);
// Lista colada até as 18 h é a de hoje; depois disso, a de amanhã (a janela deixa trocar)
function lcDiaPadrao() { const d = new Date(agora()); if (d.getHours() >= 18) d.setDate(d.getDate() + 1); return ymd(d); }
const lcDiaOperacao = ts => ymd(new Date((ts || agora()) - 6 * 3600000));

// --- leitura de cada linha da lista ("2x Couve", "3kg proteína de soja", "15R$ alho torrado", "200(3)") ---
const PC_FORA = ['de', 'da', 'do', 'das', 'dos', 'e', 'com', 'o', 'a', 'os', 'as', 'p', 'para'];
function pcSing(w) { if (w.length <= 3 || /\d/.test(w)) return w; if (/[oa]es$/.test(w)) return w.slice(0, -3) + 'ao'; if (/[^s]s$/.test(w)) return w.slice(0, -1); return w; }
function pcTokens(s) { return norm(s).replace(/(\d)\s+(ml|g|kg|l)\b/g, '$1$2').replace(/[^a-z0-9.,°\s]/g, ' ').split(/\s+/).map(w => w.replace(/^[.,]+|[.,]+$/g, '')).filter(Boolean).map(pcSing).filter(w => !PC_FORA.includes(w)); }
function pcLimpa(s) { return String(s || '').replace(/[⁠​-‏‪-‮﻿]/g, '').replace(/\s+/g, ' ').trim(); }
function pcLer(txt) {
  let t = pcLimpa(txt), obs = '', m; const bar = t.indexOf('|'); if (bar >= 0) { obs = t.slice(bar + 1).trim(); t = t.slice(0, bar).trim(); }
  let qtd = 1, un = '', valorFixo = null, semQtd = false;
  if ((m = t.match(/(\d+(?:[.,]\d+)?)\s*r\$/i)) || (m = t.match(/r\$\s*(\d+(?:[.,]\d+)?)/i))) { valorFixo = numBR(m[1]); t = (t.slice(0, m.index) + ' ' + t.slice(m.index + m[0].length)).trim(); }
  if ((m = t.match(/^(\d+(?:[.,]\d+)?)\s*(kg|g|l|ml)\.?\s+(?:de\s+)?(.+)$/i))) { qtd = numBR(m[1]); un = m[2].toLowerCase(); t = m[3]; if (un === 'g') { qtd /= 1000; un = 'kg'; } if (un === 'ml') { qtd /= 1000; un = 'l'; } }
  else if ((m = t.match(/^(\d+(?:[.,]\d+)?)\s*x\s*(.+)$/i))) { qtd = numBR(m[1]); t = m[2]; }
  else if ((m = t.match(/^(.+?)\s*\((\d+(?:[.,]\d+)?)\)\s*$/))) { t = m[1]; qtd = numBR(m[2]); }
  else if ((m = t.match(/^(\d+)\s+(.+)$/))) { qtd = +m[1]; t = m[2]; }
  else if ((m = t.match(/^(.+?)\s+(\d+)\s*x$/i))) { t = m[1]; qtd = +m[2]; }
  // quantidade no fim (v16): "tomate 2kg", "grão de bico 1,5 kg", "h2o 3" (só até 2 dígitos: "coca 600" é o tamanho)
  else if ((m = t.match(/^(.+?)\s+(\d+(?:[.,]\d+)?)\s*kg\.?$/i))) { t = m[1]; qtd = numBR(m[2]); un = 'kg'; }
  else if ((m = t.match(/^(.+?\D)\s+(\d{1,2})$/))) { t = m[1]; qtd = +m[2]; }
  else semQtd = true;
  if ((m = t.match(/cada\s*\(([^)]+)\)/i))) { qtd = (qtd || 1) * m[1].split(/,|\s+e\s+/).map(s => s.trim()).filter(Boolean).length; semQtd = false; }
  // etapa 1.3 (JP, 29/11/2026): número é UNIDADE (latas, garrafas); só é fardo ou caixa se estiver escrito
  const emb = /\b(fardos?|caixas?|cxs?|engradados?|packs?)\b/i.test(t) && !/\bcaixas? (de )?papel\b/i.test(t);
  t = t.replace(/^(pac|pacs|pacote|pacotes|pct|pcts|fardo|fardos|caixas?|cxs?|un|und|unid|unidades?)\.?\s+(de\s+)?/i, '').replace(/\s+(fardos?|caixas?|cxs?)$/i, '').trim();
  return { nome: t, qtd: qtd > 0 ? qtd : 1, un, valorFixo, obs, semQtd, emb };
}
// --- catálogo do fiscal: qual item é, e quanto custa em cada mercado ---
// Jeitos curtos de escrever que o catálogo ainda não conhece
const PC_NOMES = { cereja: 'tomate cereja', poro: 'alho poro' };
const PC_ABREV = { ceb: 'cebola' };
// Palavra que muda o produto: "molho de tomate" não é tomate; o item do catálogo precisa ter a mesma palavra
const PC_CABECA = ['molho', 'extrato', 'polpa', 'suco', 'leite', 'creme', 'cobertura', 'geleia', 'doce', 'farinha', 'sache', 'pasta', 'caldo', 'vinagre', 'massa', 'pure', 'recheio', 'sorvete', 'cha', 'xarope', 'caixa', 'copo', 'saco', 'pano'];
let PC_ALIAS = null;
function pcAliases() {
  if (PC_ALIAS) return PC_ALIAS; const l = [];
  ((PRECOS && PRECOS.itens) || []).forEach(it => (it.apelidos || []).concat([it.nome]).forEach(a => { const tk = pcTokens(a); if (tk.length) l.push({ it, tk, len: a.length }); }));
  if (PRECOS) PC_ALIAS = l;
  return l;
}
function pcAchar(nome, obs) {
  let tk = pcTokens(nome).map(w => PC_ABREV[w] || w); if (!tk.length) return null;
  const curto = PC_NOMES[tk.join(' ')]; if (curto) tk = pcTokens(curto);
  // etapa 1.3: tamanho escrito na lista ("água litro", "coca 2l") precisa bater com o do catálogo (fardo de 500 ml não serve)
  const volL = pcVolume(tk.join(' '));
  const busca = t => { let best = null, bs = 0; pcAliases().forEach(a => { if (!a.tk.every(w => t.includes(w)) || (PC_CABECA.includes(t[0]) && !a.tk.includes(t[0]))) return; const vc = volL && pcVolume(a.it.nome); if (vc && vc !== volL) return; const s = a.tk.length * 10 + (a.tk[0] === t[0] ? 5 : 0) + a.len / 100; if (s > bs) { bs = s; best = a.it; } }); return best; };
  // a observação ajuda quando o nome sozinho não acha ("leite condensado | usa a cobertura de sorvete")
  return busca(tk) || (obs ? busca(tk.concat(pcTokens(obs))) : null);
}
function pcLocalCanon(nome) {
  const n = norm(pcLimpa(nome)); if (!n) return '';
  for (const l of ((PRECOS && PRECOS.locais) || [])) { if ((l.apelidos || []).concat([norm(l.nome)]).some(a => a === n || (a.length > 3 && n.includes(a)))) return l.nome; }
  return pcLimpa(nome);
}
// Quantidade na unidade do preço. Linha sem número: a quantidade habitual que o fiscal mandar; sem ela, 1 kg ou 1 un
// Volume em ml escrito num nome ("500 ml", "1,5l", "litro", "galão"): null se não tiver
function pcVolume(s) {
  const n = norm(s); let m;
  if ((m = n.match(/(\d+(?:[.,]\d+)?)\s*ml\b/))) return Math.round(numBR(m[1]));
  if ((m = n.match(/(\d+(?:[.,]\d+)?)\s*(l|lt|litros?)\b/))) return Math.round(numBR(m[1]) * 1000);
  if (/\blitro\b/.test(n)) return 1000;
  if (/\bgala?o\b/.test(n)) return 20000;
  return null;
}
// Quantas unidades avulsas cabem numa embalagem do catálogo (fardo, caixa): o fator do fiscal ou o "(12)" do nome
function pcFator(cat) {
  if (+cat.fator > 1) return +cat.fator;
  if (!/^(fardo|cx|caixa|pack)$/i.test(cat.un || '')) return 1;
  const m = String(cat.nome || '').match(/\((?:caixa |fardo |cx )?(\d{1,3})\)|\b(?:caixa|fardo|cx)\s*(?:de\s*)?(\d{1,3})\b/i);
  return m ? +(m[1] || m[2]) : 1;
}
function pcQtd(L, cat) {
  if (L.semQtd) return +cat.qtdHabitual > 0 ? +cat.qtdHabitual : 1;
  // etapa 1.3: preço por fardo/caixa e a lista em unidades: 6 latas de uma caixa de 12 = 0,5 caixa
  const fat = pcFator(cat); if (fat > 1 && !L.emb && L.un !== 'kg') return L.qtd / fat;
  if (cat.un === 'kg') return L.un === 'kg' ? L.qtd : L.qtd * (cat.peso || 1);
  if (L.un === 'kg' && cat.peso) return L.qtd / cat.peso;
  return L.qtd;
}
// Preço provável de uma linha num mercado: valor que JP digitou > valor escrito na lista > nota daquele mercado >
// nota de outro mercado (a mais nova) > estimativa do catálogo > nota parecida (sem catálogo) > sem preço
// Item 2.3 (Prompt 3A): por cima disso, a quantidade (i.qtd) e o valor por unidade (i.vu) que JP corrigiu no toque, e o
// "seu preço" (LC_MEUS), que vale até o fiscal importar, depois da correção, uma nota do mesmo dia ou mais nova.
// o.semMeu: o preço do fiscal puro (é a "Sugestão do fiscal" da janela do item)
function pcPrecoBase(it, local, L) {
  if (L.valorFixo != null) return { total: r2(L.valorFixo), un: L.qtd > 0 ? r2(L.valorFixo / L.qtd) : L.valorFixo, q: L.qtd, fonte: 'fixo', L };
  const cat = pcAchar(L.nome, L.obs);
  if (cat) {
    const q = pcQtd(L, cat); const ps = (cat.precos || []).slice().sort((a, b) => String(b.data).localeCompare(String(a.data)));
    const aqui = ps.find(p => p.local === local); const usado = aqui || ps[0];
    // Parte 2.3 (JP 09/12/2026): outra loja pelo menos 10% mais barata, com nota de até 30 dias; e onde costuma comprar
    const menor = ps.filter(p => pcDiasDe(p.data) <= 30).sort((a, b) => a.preco - b.preco)[0];
    const barato = menor && usado && menor.preco <= usado.preco * 0.9 && menor.local !== usado.local ? menor : null;
    if (usado) return { total: r2(usado.preco * q), un: usado.preco, q, cat, fonte: aqui ? 'nota' : 'outro', data: usado.data, onde: usado.local, barato, costuma: pcCostuma(cat), L };
    if (cat.est != null) return { total: r2(cat.est * q), un: cat.est, q, cat, fonte: 'est', L };
    const dc = lcDica(L); if (dc) return { total: r2(dc.p * lcQtdDica(L, dc)), un: dc.p, q: lcQtdDica(L, dc), cat, fonte: 'est', dica: dc, L };
    return { fonte: 'sem', cat, L };
  }
  const n = pcNotaParecida(L, local);
  if (n) return { total: r2(n.p * L.qtd), un: n.p, q: L.qtd, fonte: 'parecido', data: n.d, onde: n.l, parecido: n.n, L };
  const dc = lcDica(L); if (dc) return { total: r2(dc.p * lcQtdDica(L, dc)), un: dc.p, q: lcQtdDica(L, dc), fonte: 'est', dica: dc, L };
  return { fonte: 'sem', L };
}
function pcPreco(it, local, o) {
  const L = pcLer(it.txt);
  if (it.manual != null && it.manual !== '' && it.vu == null) return { total: r2(it.manual), fonte: 'voce', L }; // listas antigas: valor da linha inteira
  const r = pcPrecoBase(it, local, L); const qM = it.qtd != null && it.qtd !== '' && +it.qtd > 0 ? +it.qtd : null;
  const meu = !(o && o.semMeu) && LC_MEUS[pcChave(it.txt)];
  if (meu && +meu.p > 0 && r.fonte !== 'fixo') {
    const notaNova = r.data && (r.fonte === 'nota' || r.fonte === 'outro') && r.data >= meu.em && PRECOS && PRECOS.geradoEm > (meu.t || 0);
    if (!notaNova) { r.un = +meu.p; r.fonte = 'meu'; r.data = meu.em; r.onde = meu.l || r.onde; r.barato = null; if (r.q == null) r.q = L.qtd; if (!r.cat && meu.u) r.uM = meu.u; }
  }
  if (!(o && o.semVu) && it.vu != null && it.vu !== '' && +it.vu >= 0) { r.un = +it.vu; r.fonte = 'voce'; r.data = it.vuEm || null; r.barato = null; if (r.q == null) r.q = L.qtd; }
  if (qM != null) r.q = qM;
  if (r.un != null) r.total = r2(r.un * (r.q != null ? r.q : L.qtd));
  return r;
}
// Item 2.6 (JP 01/12/2026): fritas, o pacote ideal é o do BH, 1,7 kg por R$ 18 a 21 (sem nota do fiscal, vale o meio)
const LC_DICAS = [{ re: /\bfrita/, txt: 'pacote ideal do BH · 1,7 kg · R$ 18 a 21', local: 'BH', un: 'pct', kg: 1.7, p: 19.5 }];
const lcDica = L => LC_DICAS.find(x => x.re.test(norm(L.nome || ''))) || null;
const lcQtdDica = (L, dc) => L.un === 'kg' && dc.kg ? Math.max(1, Math.round(L.qtd / dc.kg)) : L.qtd;
// Sem catálogo: procura nas notas um item com as mesmas palavras (prefere o mesmo mercado e a nota mais nova)
function pcNotaParecida(L, local) {
  const tk = pcTokens(L.nome).filter(w => !/^\d/.test(w));
  if (!tk.length || !PRECOS || !PRECOS.notas) return null;
  const c = PRECOS.notas.filter(n => n.u !== 'kg' || L.un === 'kg').map(n => ({ n, ntk: pcTokens(n.n) })).filter(x => tk.every(w => x.ntk.includes(w)))
    .sort((a, b) => (b.n.l === local) - (a.n.l === local) || a.ntk.length - b.ntk.length || String(b.n.d).localeCompare(String(a.n.d)))[0];
  return c ? c.n : null;
}
function pcTotais(d) {
  const out = { total: 0, itens: 0, sem: 0, pegos: 0, locais: [] };
  ((d && d.locais) || []).forEach(l => { let t = 0, sem = 0; (l.itens || []).forEach(i => { const p = pcPreco(i, l.nome); if (p.total != null) t += p.total; else sem++; if (i.feito) out.pegos++; }); t = r2(t); out.total = r2(out.total + t); out.itens += (l.itens || []).length; out.sem += sem; out.locais.push({ l, total: t, sem }); });
  return out;
}
// Grava a lista com o previsto da hora (é o que o fiscal compara depois com o gasto real) e, em cada item, de onde
// veio o preço: é com isso que o relatório pede ao fiscal o que falta
async function pcSalvar(id, fn, log) {
  await DB.mutate('compras', id, c => {
    const d = c || { data: id, locais: [], tarefas: [] }; d.locais = d.locais || []; d.tarefas = d.tarefas || [];
    if (fn(d) === false) return undefined;
    d.atualizadoEm = agora(); d.por = quem(); if (log) d.log = [{ t: agora(), quem: quem(), o: log }].concat(d.log || []).slice(0, 100);
    // Sem os preços do fiscal carregados, não recalcula o previsto (senão gravaria tudo como "sem preço")
    if (!PRECOS) return d;
    let tot = 0; d.locais.forEach(l => { let t = 0; (l.itens || []).forEach(i => { const p = pcPreco(i, l.nome); i.fonte = p.fonte; i.prev = p.total == null ? null : p.total; i.precoDe = p.data || null; i.cat = p.cat ? p.cat.nome : null; i.semQtd = !!(p.L.semQtd && !(p.cat && +p.cat.qtdHabitual > 0) && p.fonte !== 'voce'); if (p.total != null) t += p.total; }); l.previsto = r2(t); tot += t; });
    d.previstoTotal = r2(tot); d.precosDe = PRECOS.geradoEm || null;
    return d;
  });
}
const LC_SEM = 'Mercado'; // lista sem mercado informado ("> Lista Yuri")
const lcNomeLoja = nome => nome === LC_SEM ? 'Mercado a escolher' : nome;
// Um bloco da lista é o par mercado + quem compra
function pcBloco(d, nome, quemC, id) {
  const canon = pcLocalCanon(nome) || LC_SEM; let l = d.locais.find(x => norm(x.nome) === norm(canon) && norm(x.quem || '') === norm(quemC || ''));
  if (!l) { l = { id: id || uid(), nome: canon, quem: quemC || '', itens: [] }; d.locais.push(l); }
  return l;
}
// --- seções de mercado: dentro de cada mercado, os itens na ordem em que se anda nele ---
// Vale, nesta ordem: o que JP arrastou antes para aquele item > a seção que o fiscal mandar > a leitura do nome
const PC_SECOES = [
  { id: 'horti', nome: 'Hortifrúti', ic: 'nutrition', re: /couve|alface|rucula|agriao|batata|cebol|tomate|alho|poro|pimentao|salsinha|\bsalsa\b|manjericao|hortela|limao|limoes|maracuja|goiaba|cogumelo|portobello|shimeji|cenoura|beterraba|abobora|abobrinha|berinjela|banana|laranja|abacaxi|morango|manga|\bmaca\b|pepino|gengibre|coentro|repolho|brocolis|chuchu|mandioca|inhame|quiabo|vagem|jilo|fruta|verdura|legume/ },
  { id: 'padaria', nome: 'Padaria e massas', ic: 'bakery_dining', re: /\bpao\b|\bpaes\b|tortil|rap ?10|massa|macarrao/ },
  { id: 'mercearia', nome: 'Mercearia', ic: 'shelves', re: /farinha|trigo|fuba|polvilho|acucar|oleo|azeite|vinagre|ervilha|milho|palmito|goiabada|enlatad|conserva|extrato|amido|maisena|fermento|\bcafe\b|leite (de )?(coco|aveia|amendoa|soja)|leite condensado|creme de leite|cobertura|biscoito|chocolate|cacau/ },
  { id: 'graos', nome: 'Grãos e temperos', ic: 'grain', re: /grao|feijao|arroz|lentilha|soja|\bpts\b|proteina|quinoa|aveia|chia|linhaca|gergelim|castanha|amendoim|nozes|coco ralado|tomate seco|alho torrado|mascavo|lemon pepper|paprica|pimenta|cominho|oregano|curry|acafrao|curcuma|tempero|\bsal\b|levedura|granel/ },
  { id: 'molhos', nome: 'Molhos e condimentos', ic: 'water_drop', re: /catchup|ketchup|heinz|barbecue|\bbbq\b|mostarda|maionese|sache|picle|pepino agridoce|sweet chili|geleia|molho|shoyu|cheddar|requeijao|cream cheese/ },
  { id: 'frios', nome: 'Frios e congelados', ic: 'ac_unit', re: /congelad|frita|onion|aneis de cebola|tofu|queijo|iogurte|manteiga|margarina|\bgelo\b|sorvete/ },
  { id: 'bebidas', nome: 'Bebidas', ic: 'local_drink', re: /coca|refri|guarana|\bagua\b|\bh2o\b|heineken|\bhein\b|cerveja|verace|pilsen|xarope|cachaca|jambu|vodka|\bgin\b|whisky|\brum\b|vinho|suco|tonica|energetico|kombucha|bebida/ },
  { id: 'embalagens', nome: 'Embalagens', ic: 'inventory_2', re: /caixa (de )?papel|copo|kraft|embalage|lacre|marmita|garrafas?( de suco| pet| vazias?)|troca de garrafa|trocar garrafa|sacola|saco plastico|guardanapo|canudo|talher|papel aluminio|filme|\bpote|tampa|etiqueta|bobina|descartav/ },
  { id: 'limpeza', nome: 'Limpeza', ic: 'cleaning_services', re: /desinfetante|sanitaria|alcool|\bpano|saco de lixo|\blixo\b|detergente|esponja|sabao|sabonete|papel toalha|papel higienico|\bluva|vassoura|\brodo\b|multiuso|limpeza|bucha/ },
  { id: 'outros', nome: 'Outros', ic: 'category', re: /$^/ }
];
const PC_SEC = {}; PC_SECOES.forEach(s => { PC_SEC[s.id] = s; });
// Ordem de checagem (a mais específica primeiro: "água sanitária" é limpeza, "óleo de soja" é mercearia, "batata congelada" é congelado)
const PC_CLASSIF = ['limpeza', 'embalagens', 'molhos', 'frios', 'bebidas', 'mercearia', 'graos', 'padaria', 'horti'];
const pcChave = txt => pcTokens(pcLer(txt).nome).join(' ');
// Categorias que JP criou (item 2.5) entram depois das fixas, antes de "Outros"
const lcSecInfo = id => PC_SEC[id] || LC_CATS.find(c => c.id === id) || null;
const lcTodasSecoes = () => PC_SECOES.filter(s => s.id !== 'outros').concat(LC_CATS.map(c => ({ id: c.id, nome: c.nome, ic: 'label' })), [PC_SEC.outros]);
function pcSecaoDe(txt) {
  const L = pcLer(txt); const k = pcChave(txt); const minha = LC_MAPA_CAT[k]; if (minha && lcSecInfo(minha)) return minha;
  const meu = LC_MAPA[k]; if (meu && PC_SEC[meu]) return meu;
  const cat = pcAchar(L.nome, L.obs); if (cat && PC_SEC[cat.secao]) return cat.secao;
  for (const alvo of (cat ? [norm(cat.nome), norm(L.nome)] : [norm(L.nome)])) for (const id of PC_CLASSIF) if (PC_SEC[id].re.test(alvo)) return id;
  return 'outros';
}
const pcSecao = i => (i.secao && lcSecInfo(i.secao)) ? i.secao : pcSecaoDe(i.txt);
function pcPorSecao(itens) { const g = {}; (itens || []).forEach(i => { const s = pcSecao(i); (g[s] = g[s] || []).push(i); }); return lcTodasSecoes().filter(s => g[s.id]).map(s => ({ s, itens: g[s.id] })); }
// JP mudou um item de seção: o sistema guarda para as próximas listas (categoria criada por ele fica em mapaCat, e a
// seção fixa deixa de valer para aquele item; seção fixa vai ao mapa que o fiscal recebe)
function lcAprender(txts, sec) {
  const ks = [].concat(txts).map(pcChave).filter(Boolean); if (!ks.length || !lcSecInfo(sec)) return; const minha = !PC_SEC[sec];
  ks.forEach(k => { if (minha) LC_MAPA_CAT[k] = sec; else { LC_MAPA[k] = sec; delete LC_MAPA_CAT[k]; } });
  return DB.mutate('listacfg', 'secoes', c => { c = c || {}; c.mapa = c.mapa || {}; c.mapaCat = c.mapaCat || {}; ks.forEach(k => { if (minha) c.mapaCat[k] = sec; else { c.mapa[k] = sec; delete c.mapaCat[k]; } }); c.em = agora(); return c; });
}

// --- ler o texto colado, no formato que JP escreve no WhatsApp ---
//   Lista compras Yuri  quem compra, com ou sem o ">" (o jeito de JP desde 04/12/2026)
//   Tarefas Yuri        daqui para baixo são tarefas do Yuri ("Tarefas do João" idem); "X" sozinho = nada ali
//   > Lista Yuri        quem compra (vale também para os mercados que vierem depois, até aparecer outro nome)
//   > Verdemar          mercado ("> Verdemar | João" ou "> Verdemar João" dizem quem vai)
//   - *Bebidas*         os itens abaixo vão para essa seção
//   - *TAREFAS*         daqui para baixo são tarefas
//   Leite *vidaveg*     o que está entre asteriscos é observação do item
// Sem nome nenhum, quem compra é o sócio gestor (JP). O que começa com verbo ("ligar pro gás") é tarefa.
const PC_VERBO = /^(ligar|levar|pagar|limpar|lavar|consertar|arrumar|organizar|agendar|marcar|falar|mandar|enviar|buscar|retirar|entregar|conferir|checar|verificar|resolver|fazer|preparar|montar|atualizar|imprimir|postar|gravar|chamar|cobrar|depositar|sacar|desligar|varrer|separar|descongelar|porcionar|cortar|higienizar|regar|instalar|testar|revisar|responder|avisar|lembrar|pedir|encomendar|reservar|renovar|cancelar|contar|anotar|definir|estudar|treinar|ensinar|tirar|colocar|trocar (o|a|os|as)|passar|ver)\b/;
const PC_LOJA_RE = /mercado|supermercado|sacolao|feira|ceasa|atacad|hortifruti|distribuidora|padaria|acougue|loja|embalage|emporio|armazem|drogaria|farmacia|verdemar|villefort|dahana|nova safra|carrefour|assai|\bepa\b|\bbh\b|\bhgp\b|fama|embol|tambasa|\bnacional\b/;
// Item 2.1 (JP 01/12/2026): a compra semanal do Ceasa (HGP, Fama, Nacional, Villefort, Tambasa, Nova Safra, Embol)
// fica na mesma lista, com selo, depois das compras do dia de quem vai
const LC_CEASA = /\b(ceasa|hgp|fama|nacional|villefort|tambasa|nova safra|embol)\b/;
const lcEhCeasa = nome => LC_CEASA.test(norm(nome || ''));
function pcEhLocal(nome) {
  const n = norm(String(nome || '').split('|')[0]); if (!n || n.length > 40) return false;
  if (((PRECOS && PRECOS.locais) || []).some(l => (l.apelidos || []).concat([norm(l.nome)]).some(a => a === n))) return true;
  return PC_LOJA_RE.test(n);
}
// Quem compra por padrão: o sócio gestor do sistema (JP)
function lcEu() { const g = (cfg().pessoas || []).find(p => p.papel === 'gestor'); const n = g && String(g.nome || '').trim().split(/\s+/)[0]; return n && n.length > 2 ? n : 'João'; }
function lcGente() {
  const eu = lcEu(); const g = { joao: eu, jp: eu, eu, minha: eu, meu: eu, yuri: 'Yuri' };
  (cfg().pessoas || []).forEach(p => { const n = String(p.nome || '').trim().split(/\s+/)[0]; const k = norm(n); if (k.length > 2 && !g[k]) g[k] = n; });
  return g;
}
function lcCabecalho(texto) {
  const [antes, ...depois] = String(texto).replace(/[*_~]/g, '').split('|'); const gente = lcGente();
  const nomePessoa = s => { const t = pcLimpa(s).replace(/[^\p{L}\s]/gu, '').trim(); return gente[norm(t)] || t; };
  let quemC = nomePessoa(depois.join(' ')); const resto = [];
  antes.split(/[\s,/:()–—-]+/).filter(Boolean).forEach(w => { const k = norm(w); if (gente[k]) { if (!quemC) quemC = gente[k]; } else if (!/^(listas?|compras?)$/.test(k)) resto.push(w); });
  while (resto.length && /^(de|do|da|no|na|para|pra)$/i.test(resto[0])) resto.shift();
  while (resto.length && /^(de|do|da|no|na|para|pra)$/i.test(resto[resto.length - 1])) resto.pop();
  let nome = resto.join(' ');
  // "Lista Fulano": nome que não é mercado conhecido é de quem compra
  if (!quemC && nome && /^lista\b/.test(norm(antes)) && !pcEhLocal(nome)) { quemC = nome; nome = ''; }
  return { nome, quem: quemC };
}
const LC_APELIDO_SEC = { bebidas: 'bebidas', hortifruti: 'horti', verduras: 'horti', legumes: 'horti', frutas: 'horti', padaria: 'padaria', massas: 'padaria', 'padaria e massas': 'padaria', mercearia: 'mercearia', graos: 'graos', granel: 'graos', temperos: 'graos', 'graos e temperos': 'graos', molhos: 'molhos', condimentos: 'molhos', 'molhos e condimentos': 'molhos', congelados: 'frios', refrigerados: 'frios', frios: 'frios', 'frios e congelados': 'frios', embalagens: 'embalagens', descartaveis: 'embalagens', limpeza: 'limpeza', outros: 'outros' };
// "Leite condensado *vidaveg*" → "Leite condensado | vidaveg"
function lcItemTexto(s) {
  const obs = []; let nome = String(s).replace(/\*([^*]+)\*/g, (m, x) => { obs.push(x.trim()); return ' '; }).replace(/[*~]/g, ' ');
  nome = pcLimpa(nome).replace(/\s*·\s*~?\s*R\$\s*[\d.,]+\s*$/i, '').replace(/\s*✓\s*$/, '').trim();
  if (!nome) return obs.join(' ');
  return obs.length ? `${nome}${nome.includes('|') ? ' ' : ' | '}${obs.join(' ')}` : nome;
}
// Vírgula e ponto e vírgula separam itens, menos dentro de parênteses ("uma garrafa de cada(a, b e c)") e no decimal (1,5kg)
function pcPedacos(s) { return String(s || '').split(/;|,\s+(?![^()]*\))/).map(x => x.trim()).filter(Boolean); }
// "lista compras yuri" → { lista: true, quem: 'Yuri' }; "tarefas do joao" → { tarefa: true, quem: <JP> }. Só vale nome
// conhecido (equipe, sócios e freelas já usados), para "Tarefas da cozinha" ou "Compras do mês" não virarem pessoa.
function lcPessoaDe(nt) {
  const m = String(nt || '').match(/^(?:(tarefas?)|listas?(?: de)?(?: compras?)?|compras?)\s*:?\s+(d[aoe]s?\s+|pr[oa]\s+|para\s+)?([\p{L} ]{2,30}?)\s*:?$/u);
  if (!m) return {};
  const k = norm(m[3]); const gente = lcGente(); const fr = (LC_FREELAS || []).find(x => norm(x) === k);
  const quem = gente[k] || fr || '';
  // tarefa sem nome conhecido só é cabeçalho com "da/do" e sem dois-pontos ("Tarefas da cozinha"); "tarefa: ligar pro gás" segue sendo tarefa
  if (m[1]) return quem || (m[2] && !nt.includes(':')) ? { tarefa: true, quem } : {};
  return { lista: true, quem };
}
function pcLerTexto(txt) {
  const out = { blocos: [], tarefas: [] }; let atual = null, quemAtual = '', modoT = false, quemT = '', sec = '';
  const bloco = (nome, quemC) => { let b = out.blocos.find(x => norm(x.nome) === norm(nome) && norm(x.quem) === norm(quemC)); if (!b) { b = { nome, quem: quemC, itens: [] }; out.blocos.push(b); } return b; };
  const tarefa = s => { let [t, ...q] = s.split('|'); t = t.replace(/^(t|tarefa)\s*:\s*/i, '').replace(/^\d{1,2}\s*[.)-]\s*/, '').replace(/^[-•]\s*/, '').replace(/[*~]/g, '').replace(/\s*✓\s*$/, '').trim(); const qm = pcLimpa(q.join(' ')) || quemT; if (t) out.tarefas.push(qm ? { txt: t, quem: lcGente()[norm(qm)] || qm } : { txt: t }); };
  String(txt || '').split(/\r?\n/).forEach(raw => {
    // linha copiada do WhatsApp: tira "[dia, hora] Nome:", o número da nota ("16 |") e os emojis
    let s = pcLimpa(raw).replace(/^\[\d{1,2}\/\d{1,2}\/\d{2,4},?\s+[\d:]+\]\s*[^:]{1,60}:\s*/, '').replace(/^\d{1,2}\s*\|\s*(?=[>*-])/, '');
    s = pcLimpa(s.replace(/[\p{Extended_Pictographic}\u{1F3FB}-\u{1F3FF}️⃣]/gu, ''));
    if (!s || /https?:\/\//i.test(s)) return;
    let m;
    if ((m = s.match(/^>+\s*(.*)$/))) {
      if (!m[1].trim()) return; sec = '';
      if (/^[*_~\s-]*tarefas?\b/.test(norm(m[1]))) { modoT = true; atual = null; quemT = lcCabecalho(m[1].replace(/tarefas?/i, '')).quem; return; }
      const c = lcCabecalho(m[1]); if (c.quem) quemAtual = c.quem; modoT = false;
      atual = bloco(pcLocalCanon(c.nome), quemAtual); return;
    }
    // título de grupo: "- *Bebidas*", "- TAREFAS", "*Hortifrúti*"
    const traco = /^[-•–]/.test(s); const negrito = /^[-•–\s]*([*_]).+\1\s*:?\s*(\|.*)?$/.test(s);
    const [tit, ...qt] = s.replace(/^[-•–\s]+/, '').replace(/[*_~]/g, '').split('|'); const nt = norm(tit).replace(/\s*:$/, '');
    if (/^tarefas?(\s+(do dia|de hoje|de amanha|pra fazer|para fazer|da equipe))?$/.test(nt)) { modoT = true; atual = atual || null; quemT = pcLimpa(qt.join(' ')); sec = ''; return; }
    // JP 04/12/2026: cabeçalhos por pessoa sem o ">" ("Lista compras Yuri", "Compras João", "Tarefas Yuri", "Tarefas do João")
    const pessoa = lcPessoaDe(nt);
    if (pessoa.tarefa) { modoT = true; atual = null; quemT = pessoa.quem; sec = ''; return; } // "Tarefas da cozinha": tarefas sem responsável
    if (pessoa.lista && pessoa.quem) { modoT = false; quemAtual = pessoa.quem; sec = ''; atual = bloco('', quemAtual); return; }
    if (pessoa.lista && /^lista/.test(nt) && !pcEhLocal(nt.replace(/^listas?( de)?( compras?)?\s+/, ''))) return; // "Lista do mês": título solto
    // marcador de lista vazia ("X", "-", "nada") embaixo de um cabeçalho: não é item nem tarefa
    if (/^(x+|-+|nada|nenhum[ao]?|sem (compras?|tarefas?|itens?))$/.test(nt)) return;
    if (LC_APELIDO_SEC[nt] && (traco || negrito || !modoT)) { sec = LC_APELIDO_SEC[nt]; modoT = false; return; }
    if (negrito && traco) { sec = ''; modoT = false; return; }
    if (negrito || /^(lista( de)?( compras)?|compras( de amanha| de hoje| do dia)?)\s*:?$/.test(nt)) return; // título solto
    if (!modoT && (m = s.match(/^([^:|]{2,40}):\s*(.*)$/)) && !/^(t|tarefa)$/i.test(m[1].trim()) && pcEhLocal(m[1])) { const c = lcCabecalho(m[1]); if (c.quem) quemAtual = c.quem; sec = ''; atual = bloco(pcLocalCanon(c.nome), quemAtual); if (!m[2]) return; s = m[2]; }
    if (modoT || /^(t|tarefa)\s*:/i.test(s)) { tarefa(s); return; }
    pcPedacos(s).forEach(p => {
      const lim = p.replace(/^\d{1,2}[.)]\s+/, '').replace(/^[-•–]\s*/, '').trim();
      if (PC_VERBO.test(norm(lim))) { tarefa(lim); return; }
      const item = lcItemTexto(lim.replace(/^comprar\s+/i, '')); if (!item) return;
      if (!atual) atual = bloco('', quemAtual);
      atual.itens.push(sec ? { txt: item, secao: sec } : { txt: item });
    });
  });
  return out;
}
// Junta os blocos lidos já com o nome do mercado e de quem compra (o padrão é JP; a prévia deixa trocar)
function lcMontar(texto, trocas) {
  const r = pcLerTexto(texto); const eu = lcEu(); const d = { locais: [], tarefas: r.tarefas };
  r.blocos.forEach(b => {
    if (!b.itens.length) return;
    const chave = norm(b.nome) + '|' + norm(b.quem); const quemC = (trocas && trocas[chave]) || b.quem || eu;
    const l = pcBloco(d, b.nome, quemC); l.chave = l.chave || chave; b.itens.forEach(i => l.itens.push(i));
  });
  return d;
}

// --- planilha da noite (CSV): a lista do dia da noite e a do dia seguinte, e o pedido ao fiscal ---
function lcLinhasFiscal(inicio) {
  const d0 = lcDiaOperacao(inicio), d1 = pcSomaDias(d0, 1); const n2 = v => (+v || 0).toFixed(2).replace('.', ',');
  const listas = S.compras.filter(x => (x.id === d0 || x.id === d1) && lcTem(x));
  const L = [[], ['LISTAS DE COMPRAS (estimado pelo sistema; confira com a nota)'], ['dia', 'mercado', 'quem compra', 'seção', 'item', 'estimado', 'de onde veio o preço', 'situação', 'gasto real do mercado']];
  listas.forEach(c => {
    (c.locais || []).filter(l => (l.itens || []).length).forEach(l => {
      pcPorSecao(l.itens).forEach(({ s, itens }) => itens.forEach(i => L.push([pcDM(c.id), l.nome, l.quem, s.nome, i.txt, i.prev == null ? 'sem preço' : n2(i.prev), (i.fonte || '') + (i.precoDe ? ' ' + pcDM(i.precoDe) : ''), i.feito ? 'pego' : i.falta ? 'não tinha' : 'em aberto', ''])));
      L.push([pcDM(c.id), l.nome, l.quem, '', 'TOTAL DO MERCADO', n2(l.previsto), '', '', l.real || 'não digitado']);
    });
    (c.tarefas || []).forEach(t => L.push([pcDM(c.id), '', t.quem || '', 'Tarefa', t.txt, '', '', t.feita ? 'feita' : 'em aberto', '']));
  });
  if (!listas.length) L.push(['nenhuma lista para ' + pcDM(d0) + ' ou ' + pcDM(d1)]);
  const semana = S.compras.filter(x => x.id >= pcSomaDias(d0, -7) && x.id <= d1);
  const pedido = CF.pedidoAoFiscal({ compras: semana, precos: PRECOS, insumos: fichaAtual().insumos, secoes: LC_MAPA });
  return L.concat([[], ['O QUE O SISTEMA PRECISA RECEBER DO FISCAL']], pedido.texto.map(t => [t]));
}

// --- o botão da aba Noite: colar a lista e gerar o link ---
function pcLinkLista(id, chave, o) {
  o = o || {}; let u = `${BQ}v=lista&d=${id}&k=${chave}`;
  if (o.s) u += '&s=' + o.s; if (o.p) u += '&p=' + encodeURIComponent(o.p);
  if (PARAMS.get('local')) u += '&local=1';
  return u;
}
const lcPessoas = d => { const g = []; ((d && d.locais) || []).forEach(l => { const q = pcLimpa(l.quem); if (q && (l.itens || []).length && !g.some(x => norm(x) === norm(q))) g.push(q); }); return g; };
const lcTem = d => !!d && ((d.locais || []).some(l => (l.itens || []).length) || !!(d.tarefas || []).length);
function telaCardLista() {
  assinarPrecos(); assinarCompras(); assinarListaCfg();
  const hoje = lcDiaOperacao(); const listas = S.compras.filter(d => d.id >= hoje && lcTem(d)).sort((a, b) => a.id.localeCompare(b.id)).slice(0, 3);
  const dias = PRECOS && PRECOS.geradoEm ? Math.floor((agora() - PRECOS.geradoEm) / 86400000) : null;
  return `<div class="card lc-card nao-imprimir"><div class="entre lc-card-t"><h3 style="margin:0">${ic('shopping_cart')} Lista de compras</h3><button class="bt pri" data-a="lcColar">${ic('content_paste')} Inserir a lista</button></div>
    ${listas.map(d => { const t = pcTotais(d); return `<div class="lc-ult"><div class="lc-ult-t"><b>${esc(pcRotuloDia(d.id))}</b><div class="sub">~${RS(t.total)} · ${t.pegos} de ${t.itens} pegos · ${(d.tarefas || []).filter(x => x.feita).length} de ${(d.tarefas || []).length} tarefas</div></div><div class="linha"><button class="bt" data-a="lcLink" data-c="${d.id}">${ic('link')} Link</button>${d.chave ? `<button class="bt ton" data-a="abrirLink" data-c="${esc(pcLinkLista(d.id, d.chave))}">${ic('open_in_new')} Abrir</button>` : ''}</div></div>`; }).join('')}
    <p class="sub" style="margin:8px 0 0">${PRECOS === undefined ? 'Carregando os preços do fiscal…' : !PRECOS ? 'Sem preços do fiscal ainda: importe o relatório dele na aba Ficha técnica.' : `Preços do fiscal de ${dataBR(PRECOS.geradoEm)}${dias > 8 ? ` · há ${dias} dias: importe o desta semana na aba Ficha técnica` : ''}.`}</p></div>`;
}
A.lcColar = (dd, txt) => {
  assinarPrecos(); assinarCompras(); assinarListaCfg();
  F.lcTxt = ''; F.lcBase = typeof txt === 'string' ? txt : ''; F.lcQuem = {}; F.lcDia = (dd && dd.c) || lcDiaPadrao(); // "Montar lista" das compras da semana (Parte 3.3) chega já escrita
  abrirModal({ foco: 'lcTxt', largo: true,
    render() {
      const org = lcMontar(F.lcTxt, F.lcQuem); const tt = pcTotais(org); const hoje = ymd(new Date(agora())); const ja = lcTem(pcDoc(F.lcDia));
      const gente = [...new Set([lcEu(), 'Yuri'].concat(lcPessoas(org)))];
      let h = `<div class="entre"><h2>${ic('content_paste')} Inserir a lista</h2><button class="bt-ic" data-a="fecharModal">${ic('close')}</button></div>
        <div class="chips" style="margin-bottom:10px">${[[hoje, 'Hoje'], [pcSomaDias(hoje, 1), 'Amanhã']].map(([d, r]) => `<button class="chip ${F.lcDia === d ? 'on' : ''}" data-a="dia" data-c="${d}">${r} · ${pcDM(d)}</button>`).join('')}</div>
        ${F.lcBase && !F.lcTxt ? `<div class="chips" style="margin-bottom:10px"><button class="chip" data-a="usarBase">${ic('auto_fix_high')} Preencher com a projeção da semana</button></div>` : ''}<textarea id="lcTxt" class="inp lc-area" data-f="lcTxt" rows="8" placeholder="Lista compras Yuri&#10;2x couve&#10;Batata inglesa&#10;Lista compras João&#10;Azeite&#10;Tarefas Yuri&#10;Couve crispy&#10;Tarefas João&#10;Responder mensagens">${esc(F.lcTxt || '')}</textarea>
        <p class="sub" style="margin:6px 0 0">&gt; Nome ou &gt; Mercado abrem um bloco. Sem nome, quem compra é ${esc(lcEu())}; o nome vale também para os mercados de baixo.</p>`;
      if (tt.itens || org.tarefas.length) {
        h += `<div class="secao-t">Como vai ficar · ${tt.itens} ite${tt.itens === 1 ? 'm' : 'ns'} · ~${RS(tt.total)}${tt.sem ? ' · ' + tt.sem + ' sem preço' : ''}</div>`;
        const eco = lcEconomia(org); if (eco.n) h += `<p class="sub lc-eco">${ic('savings')} Dá para economizar <b>~${RS(eco.v)}</b> trocando ${eco.n} ite${eco.n === 1 ? 'm' : 'ns'} de loja (${esc(eco.ex)}). É sugestão do fiscal: você decide.</p>`;
        h += `<div class="lc-prev">`;
        h += tt.locais.map(({ l, total }) => `<div class="lc-prev-b"><div class="entre"><b>${ic('storefront')} ${esc(lcNomeLoja(l.nome))}</b><b>~${RS(total)}</b></div>
          <div class="lc-prev-quem"><span class="sub">Quem compra</span>${gente.map(g => `<button class="chip ${norm(g) === norm(l.quem) ? 'on' : ''}" data-a="quemVai" data-k="${esc(l.chave)}" data-c="${esc(g)}">${esc(g)}</button>`).join('')}</div>
          ${lcGrupos(l).map(({ s, itens }) => { let t = 0; const ls = itens.map(i => { const p = pcPreco(i, l.nome); if (p.total != null) t += p.total; return `<div class="lc-prev-l"><span>${esc(i.txt.replace(/\s*\|\s*/, ' · '))}</span><span class="sub">${p.total != null ? '~' + RS(p.total) : 'sem preço'}</span></div>`; }).join(''); return `<div class="lc-prev-s"><span>${ic(s.ic)} ${s.nome}</span><span>${t ? '~' + RS(t) : '—'}</span></div>${ls}`; }).join('')}</div>`).join('');
        if (org.tarefas.length) h += `<div class="lc-prev-b"><b>${ic('task_alt')} Tarefas (${org.tarefas.length})</b>${org.tarefas.map((t, i) => `<div class="lc-prev-l"><span>${i + 1}. ${esc(t.txt)}</span><span class="sub">${esc(t.quem || '')}</span></div>`).join('')}</div>`;
        h += `</div>`;
      }
      return h + `<div class="linha lc-pe"><span style="flex:1"></span><button class="bt" data-a="fecharModal">Cancelar</button>${ja ? `<button class="bt" data-a="trocar">${ic('swap_horiz')} Trocar a lista</button><button class="bt pri" data-a="juntar">${ic('playlist_add')} Juntar à lista</button>` : `<button class="bt pri" data-a="gerar">${ic('link')} Gerar o link</button>`}</div>${ja ? `<p class="sub" style="text-align:right;margin:6px 0 0">Já existe uma lista de ${pcDM(F.lcDia)}: juntar soma os itens; trocar apaga a anterior. O link continua o mesmo.</p>` : ''}`;
    },
    campo() { pintarModal(); },
    usarBase() { F.lcTxt = F.lcBase; F.lcBase = ''; pintarModal(); },
    dia(dd) { F.lcDia = dd.c; pintarModal(); },
    quemVai(dd) { F.lcQuem[dd.k] = dd.c; pintarModal(); },
    gerar() { return this.gravar(false); },
    juntar() { return this.gravar(false); },
    trocar() { if (!confirm('Trocar a lista inteira desse dia por esta?')) return; return this.gravar(true); },
    async gravar(trocar) {
      if (PRECOS === undefined) { toast('Carregando os preços do fiscal: toque de novo em um instante'); return; }
      const org = lcMontar(F.lcTxt, F.lcQuem); const tt = pcTotais(org); if (!tt.itens && !org.tarefas.length) { toast('Cole a lista primeiro'); return; }
      const id = F.lcDia; const chave = uid() + uid();
      org.locais.forEach(l => { l.itens = l.itens.map(i => Object.assign({ id: uid() }, i)); }); org.tarefas = org.tarefas.map(t => Object.assign({ id: uid() }, t));
      await pcSalvar(id, d => {
        if (trocar) { d.locais = []; d.tarefas = []; }
        d.chave = d.chave || chave;
        // ao juntar, o que já estava na lista não entra de novo (o que se repete dentro do texto colado fica)
        org.locais.forEach(x => { const l = pcBloco(d, x.nome, x.quem, x.id); const ja = new Set(l.itens.map(y => norm(y.txt))); x.itens.forEach(i => { if (!ja.has(norm(i.txt))) l.itens.push(Object.assign({}, i)); }); });
        const jaT = new Set(d.tarefas.map(y => norm(y.txt))); org.tarefas.forEach(t => { if (!jaT.has(norm(t.txt))) d.tarefas.push(Object.assign({}, t)); });
      }, `${trocar ? 'trocou a lista' : 'inseriu a lista'} (${tt.itens} itens, ${org.tarefas.length} tarefas)`);
      F.lcTxt = ''; lcModalLink(id);
    }
  });
};
function lcModalLink(id) {
  F.lcEnvio = 'tudo';
  abrirModal({ largo: true,
    render() {
      const d = pcDoc(id); if (!d || !d.chave) return '<div class="carregando">Gerando o link…</div>';
      const gente = lcPessoas(d); const ops = [{ k: 'tudo', rot: 'Lista completa', ic: 'list_alt', o: {} }].concat(gente.map(g => ({ k: 'p:' + g, rot: g, ic: 'person', o: { p: g } })), (d.tarefas || []).length ? [{ k: 'tarefas', rot: 'Só tarefas', ic: 'task_alt', o: { s: 'tarefas' } }] : []);
      const op = ops.find(x => x.k === F.lcEnvio) || ops[0]; const link = pcLinkLista(id, d.chave, op.o); const tt = pcTotais(d); const dia = pcRotuloDia(id).toLowerCase();
      const porQuem = gente.map(g => { const t = pcTotais({ locais: d.locais.filter(l => norm(l.quem) === norm(g)) }); return { g, t }; });
      const msg = [`*Compras de ${dia}*`].concat(porQuem.filter(x => !op.o.p || norm(x.g) === norm(op.o.p)).filter(() => !op.o.s).map(x => `${x.g}: ${x.t.itens} ${x.t.itens === 1 ? 'item' : 'itens'} · ~${RS(x.t.total)}`), (d.tarefas || []).length && !op.o.p ? [`Tarefas: ${d.tarefas.length}`] : [], [`Abra no celular e vá marcando: ${link}`]).join('\n');
      return `<div class="entre"><h2>${ic('link')} Link da lista</h2><button class="bt-ic" data-a="fecharModal">${ic('close')}</button></div>
        <p class="sub" style="margin-top:0"><b>${esc(pcRotuloDia(id))}</b> · ${tt.itens} itens · ~${RS(tt.total)}${tt.sem ? ' · ' + tt.sem + ' sem preço' : ''} · ${(d.tarefas || []).length} tarefas</p>
        <div class="chips" style="margin:10px 0">${ops.map(x => `<button class="chip ${x.k === op.k ? 'on' : ''}" data-a="op" data-c="${esc(x.k)}">${ic(x.ic)} ${esc(x.rot)}</button>`).join('')}</div>
        <div class="copia">${esc(link)}</div>
        <div class="linha" style="margin-top:10px"><button class="bt pri" data-a="abrirLink" data-c="${esc(link)}">${ic('open_in_new')} Abrir a lista</button><button class="bt" data-a="copiar" data-c="${esc(link)}">${ic('content_copy')} Copiar</button><button class="bt verde" data-a="link" data-c="${esc('https://wa.me/?text=' + encodeURIComponent(msg))}">${ic('chat')} WhatsApp</button></div>
        <div class="pc-envio" style="margin-top:12px;justify-content:center"><div class="qr" data-qr="${esc(link)}"></div></div>
        <p class="sub" style="margin-bottom:0">${ic('lock')} Abre sem código, só para quem tem o link. Mandou para a pessoa errada? <button class="bt-link" data-a="trocarLink">Trocar o link</button></p>`;
    },
    op(dd) { F.lcEnvio = dd.c; pintarModal(); },
    async trocarLink() { if (!confirm('Trocar o link? Quem já recebeu um link desta lista não consegue mais abrir.')) return; const nova = uid() + uid(); await pcSalvar(id, x => { x.chave = nova; }, 'trocou o link da lista'); toast('Link novo gerado'); pintarModal(); }
  });
}
A.lcLink = async dd => { const d = pcDoc(dd.c); if (!d) return; if (!d.chave) { const nova = uid() + uid(); await pcSalvar(dd.c, x => { x.chave = x.chave || nova; }, 'criou o link da lista'); } lcModalLink(dd.c); };

// --- a página do link (?v=lista&d=<dia>&k=<chave>[&p=<pessoa>][&s=tarefas]): abre no celular sem código ---
// Prompt 3A, item 2 (JP 30/11 e 01/12/2026; esboço aprovado em 03/12): sem modo de edição, tudo se faz no toque (o modo
// Organizar antigo abria todas as seções vazias e confundia: saiu). Os itens vêm por quem vai (João primeiro, depois
// Yuri), mercado e seção; seção vazia não aparece; o Ceasa entra com selo depois das compras do dia de cada um. Toque no
// item: quantidade, valor por unidade, total, mover e remover. Organizar é uma caixa (Somar, Nova categoria, Mover
// vários itens, Ordem dos lugares). Check geral das tarefas, com Missões dos freelas.
S.listaDoc = undefined;
function iniciarLista() {
  const id = PARAMS.get('d') || ''; S.ui.pcDia = id; assinarPrecos(); assinarListaCfg();
  const p = PARAMS.get('p'); S.ui.lcVer = p ? 'p:' + p : 'tudo'; S.ui.lcTela = PARAMS.get('s') === 'tarefas' ? 'tarefas' : 'compras';
  S.eu = { nome: p || 'link da lista', lista: true };
  DB.listenDoc('compras', id || 'sem-dia', d => { S.listaDoc = d; S.compras = d ? [d] : []; renderDados(); });
}
const lcId = () => PARAMS.get('d');
// Quem marcou: a pessoa do filtro aberto; sem filtro, quem compra aquele bloco
const lcMarcador = l => (String(S.ui.lcVer || '').startsWith('p:') ? S.ui.lcVer.slice(2) : '') || (l && l.quem) || 'link da lista';
const lcAchar = (d, dd) => { const l = d && d.locais.find(x => x.id === dd.l); const k = l ? l.itens.findIndex(x => x.id === dd.i) : -1; return { l, k, i: k >= 0 ? l.itens[k] : null }; };
// no celular, o nome curto do mercado basta ("Supermercados BH" = "BH")
const lcCurto = n => String(n || '').replace(/^(Supermercados?|Comercial|Empório)\s+/i, '');
const lcMaiuscula = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
const lcHoje = () => ymd(new Date(agora()));
// unidade do preço: a do catálogo do fiscal, a da dica (fritas: pacote), a do seu preço ou a escrita na lista
const lcUn = p => p.dica ? p.dica.un : (p.cat && p.cat.un) || p.uM || (p.L && p.L.un) || 'un';
const lcQtdFmt = q => nBR(Math.round((+q || 0) * 1000) / 1000);
function lcFonte(p) {
  if (p.total == null) return 'sem preço';
  if (p.fonte === 'voce' || p.fonte === 'meu') return 'seu preço' + (p.data ? ' · ' + pcDM(p.data) : '');
  if (p.fonte === 'nota' || p.fonte === 'outro') return lcCurto(p.onde) + ' ' + pcDM(p.data);
  if (p.dica) return p.dica.txt;
  if (p.fonte === 'est') return 'estimativa do fiscal';
  if (p.fonte === 'parecido') return 'nota parecida · ' + lcCurto(p.onde) + ' ' + pcDM(p.data);
  return 'valor escrito na lista';
}
function lcFonteLonga(p) {
  if (p.fonte === 'nota' || p.fonte === 'outro') return `nota do ${esc(lcCurto(p.onde))} de ${pcDM(p.data)}`;
  if (p.dica) return esc(p.dica.txt);
  if (p.fonte === 'est') return 'estimativa do fiscal (ainda sem nota)';
  if (p.fonte === 'parecido') return `nota parecida (${esc(p.parecido || '')}) do ${esc(lcCurto(p.onde))} de ${pcDM(p.data)}`;
  if (p.fonte === 'fixo') return 'valor escrito na lista';
  return '';
}
// quantidade que aparece no chip do item: a corrigida no toque ou a escrita na lista
function lcQtdTxt(i, p) {
  if (i.qtd != null && i.qtd !== '') { const u = lcUn(p); return lcQtdFmt(i.qtd) + (u === 'un' ? 'x' : ' ' + u); }
  const L = p.L; return !L.semQtd && (L.qtd !== 1 || L.un) ? nBR(L.qtd) + (L.un ? ' ' + L.un : 'x') : '';
}
// pessoas: João (o sócio gestor) e Yuri sempre, depois quem mais aparecer na lista
function lcGenteLista(d) { const g = []; [lcEu(), 'Yuri'].concat(lcPessoas(d)).forEach(q => { if (q && !g.some(x => norm(x) === norm(q))) g.push(q); }); return g; }
const lcCor = q => !q ? '' : norm(q) === norm(lcEu()) ? 'p-joao' : norm(q) === 'yuri' ? 'p-yuri' : 'p-outro';
const lcSocio = q => [lcEu(), 'Yuri'].some(g => norm(g) === norm(q || ''));
// freela: marcado no toque, ou nome que não é sócio nem da equipe ("Lavar a coifa | Pedro" na lista colada)
const lcEquipe = q => (cfg().pessoas || []).some(p => norm(String(p.nome || '').trim().split(/\s+/)[0]) === norm(q || ''));
const lcEhFreela = t => !!t.quem && (!!t.freela || (!lcSocio(t.quem) && !lcEquipe(t.quem)));
function lcOrdemPessoas(blocos) { const ps = []; [lcEu(), 'Yuri'].concat(blocos.map(l => l.quem || '')).forEach(q => { if (blocos.some(l => norm(l.quem || '') === norm(q)) && !ps.some(x => norm(x) === norm(q))) ps.push(q); }); return ps; }
// dentro de cada pessoa: os lugares do dia na ordem dela, depois o Ceasa
const lcOrdenar = bs => bs.map((l, k) => ({ l, k })).sort((a, b) => (lcEhCeasa(a.l.nome) - lcEhCeasa(b.l.nome)) || ((a.l.ordem != null ? a.l.ordem : 1000 + a.k) - (b.l.ordem != null ? b.l.ordem : 1000 + b.k))).map(x => x.l);
const lcBlocosVisiveis = d => ((d && d.locais) || []).filter(l => (l.itens || []).length || l.extra);
// freelas e outras pessoas com tarefa (Missões)
function lcMissoesDe(tarefas) { const m = []; (tarefas || []).forEach(t => { if (!t.quem || lcSocio(t.quem)) return; let x = m.find(y => norm(y.nome) === norm(t.quem)); if (!x) m.push(x = { nome: t.quem, n: 0, feitas: 0 }); x.n++; if (t.feita) x.feitas++; }); return m; }

function lcLinhaItem(l, i) {
  const p = pcPreco(i, l.nome); const L = p.L; const sel = S.ui.lcSel; const q = lcQtdTxt(i, p); const u = lcUn(p);
  const roxo = p.fonte === 'voce' || p.fonte === 'meu'; const dc = !p.dica && lcDica(L);
  const sub = [`<span class="${roxo ? 'lc-roxo' : ''}">${esc(lcFonte(p))}</span>`];
  if (dc) sub.push(esc(dc.txt));
  if (p.costuma && norm(p.costuma) !== norm(l.nome) && norm(p.costuma) !== norm(p.onde || '')) sub.push(`costuma: ${esc(lcCurto(p.costuma))}`);
  if (p.barato) sub.push(`<span class="lc-barato">mais barato no ${esc(lcCurto(p.barato.local))}: ${RS(p.barato.preco)}${p.cat && p.cat.un !== 'un' ? '/' + esc(p.cat.un) : ''} (${pcDM(p.barato.data)})</span>`);
  if (i.feito) sub.push(`pegou: ${esc(i.feito.por)} ${hora(i.feito.em)}`); else if (i.falta) sub.push(`<span class="lc-nt">não tinha</span>`);
  const acao = sel ? 'lcSelItem' : 'lcItem'; const marcado = !!(sel && sel[i.id]);
  const ck = sel ? `<button class="lc-ck ${marcado ? 'on' : ''}" data-a="lcSelItem" data-l="${l.id}" data-i="${i.id}" aria-label="Escolher para mover" aria-pressed="${marcado}">${ic(marcado ? 'check_box' : 'check_box_outline_blank')}</button>`
    : `<button class="lc-ck" data-a="lcFeito" data-l="${l.id}" data-i="${i.id}" aria-label="Marcar como pego" aria-pressed="${!!i.feito}">${ic(i.feito ? 'check_circle' : 'radio_button_unchecked')}</button>`;
  const val = p.total != null ? `<b>~${RS(p.total)}</b>${p.un != null && ((p.q != null && Math.abs(p.q - 1) > 0.001) || u !== 'un') ? `<small>${brN(p.un)}/${esc(u)}</small>` : ''}` : `<small class="lc-por">${ic('edit')} pôr preço</small>`;
  // JP, 04/12/2026: o "Não tem" volta para a linha do item, para quem compra primeiro avisar o outro do que não achou
  const nt = !sel && !i.feito ? `<button class="lc-falta" data-a="lcFalta" data-l="${l.id}" data-i="${i.id}" aria-pressed="${!!i.falta}">${i.falta ? 'não tinha' : 'Não tem'}</button>` : '';
  return `<div class="lc-item ${nt ? 'com-nt' : ''} ${i.feito ? 'feito' : ''} ${i.falta ? 'falta' : ''} ${marcado ? 'sel' : ''}" data-i="${i.id}">${ck}
    <div class="lc-txt" data-a="${acao}" data-l="${l.id}" data-i="${i.id}"><div class="lc-nome"><b>${esc(lcMaiuscula(L.nome || i.txt))}</b>${q ? ` <span class="ls-q">${esc(q)}</span>` : ''}</div>${L.obs ? `<div class="lc-obs">${esc(L.obs)}</div>` : ''}<div class="sub">${sub.join(' · ')}</div></div>
    <div class="lc-val" data-a="${acao}" data-l="${l.id}" data-i="${i.id}">${val}</div>${nt}</div>`;
}
function lcBlocoHtml(l) {
  const t = pcTotais({ locais: [l] }); const grupos = lcGrupos(l); const fecha = S.ui.lcFecha || {};
  const rk = 'lcReal_' + l.id; const real = numBR(F[rk] != null ? F[rk] : l.real);
  let h = `<section class="lc-bloco ${lcEhCeasa(l.nome) ? 'ceasa' : ''}"><div class="lc-loja"><button class="lc-loja-n" data-a="lcQuemVai" data-l="${l.id}"><b>${ic('storefront')} ${esc(lcNomeLoja(l.nome))}</b><small>${t.pegos} de ${t.itens} pegos</small></button>
    <div class="lc-loja-d"><button class="lc-quem-chip ${lcCor(l.quem)}" data-a="lcQuemVai" data-l="${l.id}" aria-label="Quem vai">${ic('person')} ${esc(l.quem || 'quem vai?')}${ic('expand_more')}</button><b class="lc-loja-v">${t.itens && t.sem < t.itens ? '~' + RS(t.total) : '—'}</b></div></div>`;
  if (S.ui.lcSoma) {
    const sel = S.ui.lcSomaSel || {};
    h += grupos.map(({ s, itens }) => { const ts = pcTotais({ locais: [{ nome: l.nome, itens }] }); const k = l.id + '|' + s.id; const on = !!sel[k];
      return `<button class="lc-soma-l ${on ? 'on' : ''}" data-a="lcSomaSec" data-k="${esc(k)}" aria-pressed="${on}">${ic(on ? 'check_box' : 'check_box_outline_blank')}<span class="n">${esc(s.nome)}</span><span class="v">${ts.sem < itens.length ? '~' + RS(ts.total) : '—'}</span></button>`; }).join('') || '<div class="sub lc-vazio">Nenhum item.</div>';
    return h + '</section>';
  }
  h += grupos.map(({ s, itens }) => {
    const ts = pcTotais({ locais: [{ nome: l.nome, itens }] }); const pronta = itens.every(i => i.feito); const k = l.id + '|' + s.id;
    const fechada = fecha[k] != null ? fecha[k] : (pronta && !S.ui.lcSel);
    return `<div class="lc-sec ${pronta ? 'pronta' : ''} ${fechada ? 'fechada' : ''}"><button class="lc-sec-t" data-a="lcSecAbre" data-k="${esc(k)}" data-v="${fechada ? 0 : 1}" aria-expanded="${!fechada}">${ic(pronta ? 'task_alt' : s.ic)}<span class="n">${esc(s.nome)}${fechada ? ` · ${itens.length} ite${itens.length === 1 ? 'm' : 'ns'}` : ''}</span><span class="v">${ts.sem < itens.length ? '~' + RS(ts.total) : '—'}</span>${ic(fechada ? 'expand_more' : 'expand_less')}</button>
      ${fechada ? '' : `<div class="lc-lista">${itens.map(i => lcLinhaItem(l, i)).join('')}</div>${S.ui.lcSel || !lcSecInfo(s.id) ? '' : `<button class="lc-add" data-a="lcNovo" data-l="${l.id}" data-s="${s.id}">${ic('add')} item em ${esc(s.nome)}</button>`}`}</div>`;
  }).join('');
  if (!S.ui.lcSel) {
    const tem = new Set(grupos.map(g => g.s.id)); const outras = lcTodasSecoes().filter(s => !tem.has(s.id)).map(s => s.nome);
    h += `<button class="lc-outra" data-a="lcOutraSec" data-l="${l.id}">${ic('add_circle')} <em>${grupos.length ? 'outra seção' : 'pôr o primeiro item'}</em>${outras.length ? ` <span>(${esc(outras.slice(0, 3).join(', '))}${outras.length > 3 ? '…' : ''})</span>` : ''}</button>`;
  }
  // gasto real da notinha: aparece quando a compra começou (é o que o fiscal confere)
  if (t.pegos || l.real) h += `<div class="lc-real"><label for="${rk}">Gasto real neste mercado (da notinha)</label><div class="linha"><input id="${rk}" class="inp" inputmode="decimal" placeholder="R$" data-f="${rk}" data-ch="lcReal" data-l="${l.id}" value="${esc(F[rk] != null ? F[rk] : (l.real || ''))}">${real > 0 ? (Math.abs(real - t.total) < 0.01 ? '<span class="tag ok">bateu</span>' : `<span class="tag ${Math.abs(real - t.total) / real <= 0.1 ? 'ok' : 'aviso'}">${real > t.total ? '+' : '−'}${RS(Math.abs(real - t.total))} do estimado</span>`) : ''}</div></div>`;
  return h + '</section>';
}
function lcLinhaTarefa(t) {
  const chip = !t.quem ? `<span class="lc-resp vazio">quem faz?</span>` : lcEhFreela(t) ? `<span class="lc-resp p-freela">Freela · ${esc(t.quem)}</span>` : `<span class="lc-resp ${lcCor(t.quem)}">${esc(t.quem)}</span>`;
  return `<div class="lc-item lc-tar ${t.feita ? 'feito' : ''}"><button class="lc-ck" data-a="lcTarefa" data-i="${t.id}" aria-label="Marcar como feita" aria-pressed="${!!t.feita}">${ic(t.feita ? 'check_circle' : 'radio_button_unchecked')}</button>
    <div class="lc-txt" data-a="lcTarefaAbrir" data-i="${t.id}"><div class="lc-nome"><b>${esc(t.txt)}</b></div>${t.feita ? `<div class="sub">feita às ${hora(t.feita.em)}${t.feita.por && norm(t.feita.por) !== norm(t.quem || '') && t.feita.por !== 'link da lista' ? ' · ' + esc(t.feita.por) : ''}</div>` : ''}</div>
    <button class="lc-resp-bt" data-a="lcTarefaAbrir" data-i="${t.id}" aria-label="Quem faz">${chip}</button></div>`;
}
function telaListaPronta() {
  const id = lcId(), k = PARAMS.get('k'); const d = S.listaDoc;
  const topo = (t, sub) => `<div class="cli-topo ls-topo"><div class="n">${t}</div><div class="frase">${sub || esc(NOME_CURTO)}</div></div>`;
  if (d === undefined || PRECOS === undefined) return topo(`${ic('shopping_cart')} Lista do Seu Trem`) + '<div class="carregando">Abrindo a lista…</div>';
  if (!d || !d.chave || d.chave !== k) return topo(`${ic('link_off')} Lista do Seu Trem`) + `<div class="pag-estreita"><div class="card vazio">Este link não abre mais: a lista foi trocada ou o link está incompleto. Peça o link novo a quem fez a lista.</div></div>`;
  const gente = lcGenteLista(d); const ver = S.ui.lcVer || 'tudo';
  const pessoa = ver.startsWith('p:') ? ver.slice(2) : ''; const vp = pessoa && gente.some(g => norm(g) === norm(pessoa)) ? norm(pessoa) : '';
  const nomeVp = vp ? gente.find(g => norm(g) === vp) : '';
  const tela = S.ui.lcTela === 'tarefas' ? 'tarefas' : 'compras'; const todas = d.tarefas || [];
  const missoes = lcMissoesDe(todas); const missao = S.ui.lcMissao && missoes.some(m => norm(m.nome) === norm(S.ui.lcMissao)) ? S.ui.lcMissao : '';
  const blocos = lcBlocosVisiveis(d).filter(l => !vp || norm(l.quem || '') === vp);
  const tarefas = todas.filter(t => missao ? norm(t.quem || '') === norm(missao) : (!vp || norm(t.quem || '') === vp));
  const tt = pcTotais({ locais: blocos }); const tFeitas = tarefas.filter(t => t.feita).length; const tTodas = todas.filter(t => t.feita).length;
  const falta = blocos.flatMap(l => l.itens || []).filter(i => i.falta).length;
  let h = topo(`${ic('shopping_cart')} ${esc(pcRotuloDia(id))}`, `Compras e tarefas · ${esc(NOME_CURTO)}`) + `<div class="pag-estreita lc-pag ${S.ui.lcSoma || S.ui.lcSel ? 'com-fixo' : ''}">`;
  // resumo
  if (tela === 'tarefas') {
    const de = missao ? `missões de ${esc(missao)}` : nomeVp ? `tarefas de ${esc(nomeVp)}` : 'todas as tarefas';
    h += `<div class="card lc-resumo"><div class="entre"><div><div class="lc-tit">${ic('checklist')} Check geral de tarefas</div><div class="sub">${de} · ${tFeitas} de ${tarefas.length} feitas</div></div></div><div class="ls-barra"><i style="width:${tarefas.length ? Math.round(tFeitas / tarefas.length * 100) : 0}%"></i></div></div>`;
  } else {
    h += `<div class="card lc-resumo"><div class="entre"><div><div class="lc-total">~${RS(tt.total)}</div><div class="sub">estimado em ${tt.itens} ite${tt.itens === 1 ? 'm' : 'ns'}${tt.sem ? ' · ' + tt.sem + ' sem preço' : ''}</div></div><div class="lc-conta"><b>${tt.pegos}/${tt.itens}</b><div class="sub">pegos${falta ? ' · ' + falta + ' não tinha' : ''}</div></div></div><div class="ls-barra"><i style="width:${tt.itens ? Math.round(tt.pegos / tt.itens * 100) : 0}%"></i></div></div>`;
  }
  // painel: Tudo, João, Yuri lado a lado e Missões (item 2.7 e 2.9)
  h += `<div class="lc-painel"><div class="lc-filtro" data-rola="lcver"><button class="chip ${!vp && !missao ? 'on' : ''}" data-a="lcVer" data-c="tudo">${ic('list_alt')} Tudo</button>${gente.map(g => `<button class="chip ${vp === norm(g) && !missao ? 'on' : ''}" data-a="lcVer" data-c="p:${esc(g)}">${ic('person')} ${esc(g)}</button>`).join('')}<button class="chip lc-missoes ${missao ? 'on' : ''}" data-a="lcMissoes" aria-expanded="${!!S.ui.lcMissoesAberto}">${ic('flag')} ${missao ? esc(missao) : 'Missões'}</button></div>`;
  if (S.ui.lcMissoesAberto) h += `<div class="lc-pop"><div class="lc-pop-t">Missões · freelas com tarefa</div>${missoes.map(m => `<button class="lc-pop-l ${norm(m.nome) === norm(missao) ? 'on' : ''}" data-a="lcMissao" data-c="${esc(m.nome)}"><span>${esc(m.nome)}</span><small>${m.feitas}/${m.n}</small></button>`).join('') || '<div class="sub lc-pop-v">Nenhum freela com tarefa nesta lista. Toque numa tarefa para dar a um freela.</div>'}<button class="lc-pop-l" data-a="lcMissao" data-c=""><span>nenhum</span><small>tira o filtro</small></button></div>`;
  h += `</div>`;
  // etapa 1.4: quem é da equipe (aparelho já logado na base, na cozinha ou no garçom) volta ao sistema com um toque
  const volta = ['base', 'cozinha', 'garcom'].find(v => LS.get('st-eu-' + LOJA + '-' + v, null));
  const urlVolta = volta ? BQ + 'v=' + volta + (volta === 'garcom' ? '&t=' + encodeURIComponent((LS.get('st-eu-' + LOJA + '-garcom', {}) || {}).token || '') : '') : '';
  h += `<div class="lc-barra"><button class="bt ${tela === 'tarefas' ? 'pri' : ''}" data-a="lcTela" data-c="${tela === 'tarefas' ? 'compras' : 'tarefas'}">${ic(tela === 'tarefas' ? 'shopping_cart' : 'checklist')} ${tela === 'tarefas' ? 'Compras' : `Check geral ${tTodas}/${todas.length}`}</button>${urlVolta ? `<a class="bt" href="${esc(urlVolta)}">${ic('arrow_back')} ${volta === 'base' ? 'Voltar à base' : volta === 'cozinha' ? 'Voltar à cozinha' : 'Voltar ao sistema'}</a>` : ''}<button class="bt ${S.ui.lcSoma || S.ui.lcSel ? 'ton' : ''}" data-a="lcOrganizar">${ic('tune')} Organizar</button></div>`;
  const novaTarefa = `<div class="linha lc-nova"><input id="lcTarefaNova" class="inp" data-f="lcTarefaNova" data-enter="lcAddTarefa" placeholder="Nova tarefa${missao ? ' de ' + esc(missao) : nomeVp ? ' de ' + esc(nomeVp) : ''}" value="${esc(F.lcTarefaNova || '')}" autocomplete="off"><button class="bt" data-a="lcAddTarefa" title="Adicionar tarefa">${ic('add')}</button></div>`;
  if (tela === 'tarefas') {
    h += `<div class="card lc-tarefas">${tarefas.map(lcLinhaTarefa).join('') || `<div class="sub lc-vazio">${missao ? 'Nenhuma tarefa de ' + esc(missao) + '.' : 'Nenhuma tarefa.'}</div>`}${novaTarefa}</div>`;
    h += `<p class="sub lc-dica">Toque na tarefa para escolher quem faz: Yuri, João ou um freela (com o nome). Missões mostra só as tarefas de cada freela; “nenhum” tira o filtro.</p>`;
    return h + '</div>';
  }
  if (S.ui.lcSoma) h += `<div class="card lc-modo"><div class="entre"><b>${ic('functions')} Somar categorias</b><button class="bt" data-a="lcSomaSair">Sair</button></div><div class="sub">Marque as categorias para ver o estimado delas juntas (para uma compra pontual).</div></div>`;
  if (S.ui.lcSel) h += `<div class="card lc-modo"><div class="entre"><b>${ic('drive_file_move')} Mover vários itens</b><button class="bt" data-a="lcSelSair">Sair</button></div><div class="sub">Toque nos itens e depois em Mover para, embaixo.</div></div>`;
  // Yuri (10/12/2026) não achou onde pôr o preço do dia: a dica fica à vista no alto da lista
  if (!S.ui.lcSoma && !S.ui.lcSel && blocos.length) h += `<div class="lc-dica-preco">${ic('touch_app')}<span><b>Pagou outro preço?</b> Toque no <b>nome</b> ou no <b>valor</b> do item e escreva o preço do dia: ele acerta a conta e vai para o fiscal.</span></div>`;
  const pessoas = lcOrdemPessoas(blocos);
  h += pessoas.map(q => {
    const bs = lcOrdenar(blocos.filter(l => norm(l.quem || '') === norm(q))); const t = pcTotais({ locais: bs });
    const dia = bs.filter(l => !lcEhCeasa(l.nome)), ce = bs.filter(l => lcEhCeasa(l.nome));
    return `<div class="lc-quem ${lcCor(q)}"><span>${ic('person')} ${esc(q || 'Sem comprador')} <small>· ${bs.length} luga${bs.length === 1 ? 'r' : 'res'}</small></span><b>~${RS(t.total)}</b></div>${dia.map(l => lcBlocoHtml(l)).join('')}${ce.length ? `<div class="lc-ceasa">${ic('local_shipping')} Ceasa · semanal</div>${ce.map(l => lcBlocoHtml(l)).join('')}` : ''}`;
  }).join('');
  if (!blocos.length) h += `<div class="card vazio">Nenhum item aqui.</div>`;
  if (!S.ui.lcSoma && !S.ui.lcSel) h += `<button class="lc-extra" data-a="lcLocalExtra">${ic('add_business')} + local extra</button>`;
  // as obrigações de cada um: com João ou Yuri no filtro, as tarefas dele vêm junto
  if (!S.ui.lcSoma && !S.ui.lcSel) {
    if (vp) h += `<div class="lc-quem"><span>${ic('checklist')} Tarefas de ${esc(nomeVp)}</span><b>${tFeitas}/${tarefas.length}</b></div><div class="card lc-tarefas">${tarefas.map(lcLinhaTarefa).join('') || '<div class="sub lc-vazio">Nenhuma tarefa.</div>'}${novaTarefa}</div>`;
    else h += `<button class="card lc-ir-tarefas" data-a="lcTela" data-c="tarefas">${ic('checklist')}<span><b>Check geral de tarefas</b><small>${tTodas} de ${todas.length} feitas${missoes.length ? ' · ' + missoes.length + ' freela' + (missoes.length === 1 ? '' : 's') + ' com missão' : ''}</small></span>${ic('chevron_right')}</button>`;
    h += `<p class="sub lc-rodape">${ic('receipt_long')} Guarde cada notinha e mande a foto no grupo do fiscal: é ela que confirma o gasto e acerta o preço das próximas listas.${PRECOS && PRECOS.geradoEm ? ` Preços do fiscal de ${dataBR(PRECOS.geradoEm)}.` : ' O fiscal ainda não mandou preços.'}</p>`;
  }
  // barras fixas embaixo: a soma das categorias marcadas e o mover vários
  if (S.ui.lcSoma) {
    const sel = S.ui.lcSomaSel || {}; let n = 0, tot = 0;
    blocos.forEach(l => lcGrupos(l).forEach(({ s, itens }) => { if (sel[l.id + '|' + s.id]) { n++; tot += pcTotais({ locais: [{ nome: l.nome, itens }] }).total; } }));
    h += `<div class="lc-fixo"><span>${ic('functions')} ${n ? `${n} categori${n === 1 ? 'a' : 'as'}${n > 1 ? ' juntas' : ''}` : 'Marque as categorias'}</span><b>~${RS(tot)}</b></div>`;
  }
  if (S.ui.lcSel) { const n = Object.keys(S.ui.lcSel).length; h += `<div class="lc-fixo sel"><span>${n} ite${n === 1 ? 'm' : 'ns'}</span><button class="bt" data-a="lcSelSair">Cancelar</button><button class="bt pri" data-a="lcSelMover" ${n ? '' : 'disabled'}>${ic('drive_file_move')} Mover para…</button></div>`; }
  return h + '</div>';
}
// --- cliques da lista ---
const lcFechaPop = () => { S.ui.lcMissoesAberto = false; };
A.lcVer = dd => { S.ui.lcVer = dd.c; S.ui.lcMissao = ''; lcFechaPop(); render(); };
A.lcTela = dd => { S.ui.lcTela = dd.c; if (dd.c === 'compras') S.ui.lcMissao = ''; lcFechaPop(); window.scrollTo(0, 0); render(); };
A.lcMissoes = () => { S.ui.lcMissoesAberto = !S.ui.lcMissoesAberto; render(); };
A.lcMissao = dd => { S.ui.lcMissao = dd.c; lcFechaPop(); if (dd.c) { S.ui.lcTela = 'tarefas'; S.ui.lcVer = 'tudo'; } render(); };
A.lcSecAbre = dd => { S.ui.lcFecha = Object.assign({}, S.ui.lcFecha, { [dd.k]: dd.v === '1' }); render(); };
A.lcSomaSec = dd => { const s = Object.assign({}, S.ui.lcSomaSel); if (s[dd.k]) delete s[dd.k]; else s[dd.k] = 1; S.ui.lcSomaSel = s; render(); };
A.lcSomaSair = () => { S.ui.lcSoma = false; S.ui.lcSomaSel = {}; render(); };
A.lcSelItem = dd => { const s = Object.assign({}, S.ui.lcSel); if (s[dd.i]) delete s[dd.i]; else s[dd.i] = dd.l; S.ui.lcSel = s; render(); };
A.lcSelSair = () => { S.ui.lcSel = null; render(); };
A.lcFeito = dd => pcSalvar(lcId(), d => { const { l, i } = lcAchar(d, dd); if (!i) return false; i.feito = i.feito ? null : { por: lcMarcador(l), em: agora() }; if (i.feito) i.falta = null; });
A.lcFalta = dd => pcSalvar(lcId(), d => { const { l, i } = lcAchar(d, dd); if (!i) return false; i.falta = i.falta ? null : { por: lcMarcador(l), em: agora() }; if (i.falta) i.feito = null; });
CH.lcReal = (el, dd) => { const v = String(el.value).trim(); return pcSalvar(lcId(), d => { const l = d.locais.find(x => x.id === dd.l); if (!l) return false; l.real = v; }, 'gasto real ' + v); };
A.lcTira = dd => {
  const { k, i } = lcAchar(pcDoc(lcId()), dd); if (!i) return; const copia = clone(i); const id = lcId(); const nome = pcLer(i.txt).nome || i.txt;
  const p = pcSalvar(id, d => { const x = lcAchar(d, dd); if (!x.i) return false; x.l.itens.splice(x.k, 1); }, 'tirou ' + nome);
  toast('Tirado: ' + nome, () => pcSalvar(id, d => { const l = d.locais.find(y => y.id === dd.l); if (!l || l.itens.some(y => y.id === copia.id)) return false; l.itens.splice(Math.min(k, l.itens.length), 0, copia); }, 'devolveu ' + nome));
  return p;
};
// O seu preço (item 2.3): vale nas próximas listas até o fiscal importar uma nota mais nova. p null = volta ao do fiscal
function lcGuardarMeu(txt, p, u, local) {
  const k = pcChave(txt); if (!k) return;
  const v = p == null ? null : { p: r2(p), u: u || '', l: local || '', em: lcHoje(), t: agora(), por: lcMarcador(null) };
  if (v) LC_MEUS[k] = v; else { if (!LC_MEUS[k]) return; delete LC_MEUS[k]; }
  return DB.mutate('listacfg', 'secoes', c => { c = c || {}; c.meus = c.meus || {}; if (v) c.meus[k] = v; else delete c.meus[k]; c.em = agora(); return c; });
}
function lcGuardarFreela(nome) {
  if (!nome || LC_FREELAS.some(x => norm(x) === norm(nome))) return; LC_FREELAS = LC_FREELAS.concat([nome]);
  return DB.mutate('listacfg', 'secoes', c => { c = c || {}; c.freelas = c.freelas || []; if (!c.freelas.some(x => norm(x) === norm(nome))) c.freelas.push(nome); return c; });
}
async function lcNovaCat(nome) {
  const ja = lcTodasSecoes().find(s => norm(s.nome) === norm(nome)); if (ja) return ja.id;
  const id = 'c' + uid(); LC_CATS = LC_CATS.concat([{ id, nome }]);
  await DB.mutate('listacfg', 'secoes', c => { c = c || {}; c.cats = (c.cats || []).filter(x => x.id !== id).concat([{ id, nome, em: agora() }]); return c; });
  return id;
}
const lcFechar = `<button class="bt-ic" data-a="fecharModal" aria-label="Fechar">${ic('close')}</button>`;
function lcModalCategoria(depois) {
  F.lcCatNome = '';
  abrirModal({ foco: 'lcCatNome',
    render: () => `<div class="entre"><h2>${ic('create_new_folder')} Nova categoria</h2>${lcFechar}</div>
      <p class="sub" style="margin-top:0">Ex.: Pontuais, Festa de sábado. Ela vale em todas as listas; para pôr um item nela, toque no item e escolha em Mover para.</p>
      <div class="campo"><label for="lcCatNome">Nome da categoria</label><input id="lcCatNome" class="inp" data-f="lcCatNome" data-enter="ok" value="${esc(F.lcCatNome || '')}" autocomplete="off"></div>
      <div class="linha lc-pe"><span style="flex:1"></span><button class="bt" data-a="fecharModal">Cancelar</button><button class="bt pri" data-a="ok">${ic('save')} Criar</button></div>`,
    async ok() { const nome = pcLimpa(F.lcCatNome); if (!nome) { toast('Escreva o nome da categoria'); return; } const id = await lcNovaCat(nome); if (depois) depois(id); else { fecharModal(); toast('Categoria criada: ' + nome); } }
  });
}
// Item novo dentro de uma seção (item 2.4): Adicionar deixa a janela aberta para o próximo
function lcModalNovo(dd) {
  const id = lcId(); const sec = dd.s || ''; F.lnTxt = '';
  abrirModal({ foco: 'lnTxt',
    render() {
      const d = pcDoc(id); const l = (d && d.locais.find(x => x.id === dd.l)) || { nome: '', quem: '' }; const si = sec && lcSecInfo(sec);
      const prev = pcLimpa(F.lnTxt) ? pcPreco({ txt: lcItemTexto(F.lnTxt) }, l.nome) : null;
      return `<div class="entre"><h2>${ic('add')} Item${si ? ' em ' + esc(si.nome) : ''}</h2>${lcFechar}</div><p class="sub" style="margin-top:0">${esc(lcNomeLoja(l.nome || LC_SEM))}${l.quem ? ' · ' + esc(l.quem) : ''}</p>
        <div class="campo"><label for="lnTxt">Item e quantidade</label><input id="lnTxt" class="inp" data-f="lnTxt" data-enter="add" placeholder="Ex.: 2x couve | observação" value="${esc(F.lnTxt || '')}" autocomplete="off"></div>
        ${prev ? `<p class="sub">${prev.total != null ? `~${RS(prev.total)} · ${esc(lcFonte(prev))}` : 'O fiscal ainda não tem preço: depois toque no item para pôr o valor.'}</p>` : ''}
        <div class="linha lc-pe"><span style="flex:1"></span><button class="bt" data-a="fecharModal">Pronto</button><button class="bt pri" data-a="add">${ic('add')} Adicionar</button></div>`;
    },
    campo() { pintarModal(); },
    async add() {
      const txt = lcItemTexto(F.lnTxt || ''); if (!txt) { toast('Escreva o item'); return; } const novo = uid(); F.lnTxt = '';
      const aprender = sec && pcSecaoDe(txt) !== sec;
      await pcSalvar(id, d => { const l = d.locais.find(x => x.id === dd.l); if (!l || l.itens.some(x => x.id === novo)) return false; l.itens.push(Object.assign({ id: novo, txt }, sec ? { secao: sec } : {})); }, 'acrescentou ' + txt);
      if (aprender) lcAprender(txt, sec);
      toast('Acrescentado: ' + lcMaiuscula(pcLer(txt).nome || txt)); if (MODAL) { MODAL.foco = 'lnTxt'; pintarModal(); }
    }
  });
}
A.lcNovo = dd => lcModalNovo(dd);
A.lcOutraSec = dd => {
  const d0 = pcDoc(lcId()); const l = d0 && d0.locais.find(x => x.id === dd.l); if (!l) return; const tem = new Set(pcPorSecao(l.itens).map(g => g.s.id));
  abrirModal({
    render: () => `<div class="entre"><h2>${ic('add_circle')} Outra seção</h2>${lcFechar}</div><p class="sub" style="margin-top:0">${esc(lcNomeLoja(l.nome))}: em que seção vai o item novo?</p>
      <div class="lc-secs">${lcTodasSecoes().filter(s => !tem.has(s.id)).map(s => `<button class="lc-sec-op" data-a="vai" data-c="${s.id}">${ic(s.ic)} ${esc(s.nome)}</button>`).join('')}<button class="lc-sec-op nova" data-a="nova">${ic('add')} Nova categoria</button></div>`,
    vai(x) { lcModalNovo({ l: dd.l, s: x.c }); },
    nova() { lcModalCategoria(nid => lcModalNovo({ l: dd.l, s: nid })); }
  });
};
// Toque no nome do mercado (item 2.2): quem vai, João ou Yuri. A lista põe os lugares de um em sequência e depois os do outro
A.lcQuemVai = dd => {
  const id = lcId(); const d0 = pcDoc(id); const l0 = d0 && d0.locais.find(x => x.id === dd.l); if (!l0) return; const gente = lcGenteLista(d0);
  const nome = lcNomeLoja(l0.nome);
  abrirModal({
    render: () => `<div class="entre"><h2>${ic('storefront')} ${esc(nome)}</h2>${lcFechar}</div><p class="sub" style="margin-top:0">Quem vai ${l0.nome === LC_SEM ? 'comprar' : 'ao ' + esc(lcCurto(nome))} hoje?</p>
      <div class="lc-pessoas">${gente.map(g => `<button class="lc-pessoa ${lcCor(g)} ${norm(g) === norm(l0.quem || '') ? 'on' : ''}" data-a="vai" data-c="${esc(g)}">${ic('person')}<b>${esc(g)}</b></button>`).join('')}</div>
      <p class="sub">A lista se reorganiza sozinha: os lugares de ${esc(gente[0])} em sequência, depois os de ${esc(gente[1])}.</p>
      ${l0.nome !== LC_SEM ? `<p class="sub" style="margin-bottom:0"><a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(l0.nome + ' Belo Horizonte')}" target="_blank" rel="noopener">${ic('map')} Ver ${esc(lcCurto(nome))} no mapa</a></p>` : ''}`,
    async vai(x) {
      const q = x.c; fecharModal(); if (norm(q) === norm(l0.quem || '')) return;
      await pcSalvar(id, d => {
        const l = d.locais.find(y => y.id === dd.l); if (!l) return false;
        const outro = d.locais.find(y => y !== l && norm(y.nome) === norm(l.nome) && norm(y.quem || '') === norm(q));
        if (outro) { outro.itens = (outro.itens || []).concat(l.itens || []); if (l.real && !outro.real) outro.real = l.real; d.locais.splice(d.locais.indexOf(l), 1); } else { l.quem = q; delete l.ordem; }
      }, `${q} vai ao ${l0.nome}`);
    }
  });
};
// + local extra (item 2.4): loja nova ou compra extraordinária, fora das categorias
A.lcLocalExtra = () => {
  const id = lcId(); const d0 = pcDoc(id); if (!d0) return; const gente = lcGenteLista(d0);
  const vp = String(S.ui.lcVer || '').startsWith('p:') ? S.ui.lcVer.slice(2) : '';
  F.lxNome = ''; F.lxQuem = vp || gente[0];
  abrirModal({ foco: 'lxNome',
    render: () => `<div class="entre"><h2>${ic('add_business')} Local extra</h2>${lcFechar}</div><p class="sub" style="margin-top:0">Loja nova ou compra extraordinária. Depois é só pôr os itens.</p>
      <datalist id="dl-lc-lojas">${((PRECOS && PRECOS.locais) || []).map(x => `<option value="${esc(x.nome)}">`).join('')}</datalist>
      <div class="campo"><label for="lxNome">Nome do lugar</label><input id="lxNome" class="inp" list="dl-lc-lojas" data-f="lxNome" data-enter="ok" value="${esc(F.lxNome || '')}" autocomplete="off"></div>
      <div class="campo"><label>Quem vai</label><div class="chips">${gente.map(g => `<button class="chip ${norm(g) === norm(F.lxQuem) ? 'on' : ''}" data-a="quem" data-c="${esc(g)}">${ic('person')} ${esc(g)}</button>`).join('')}</div></div>
      <div class="linha lc-pe"><span style="flex:1"></span><button class="bt" data-a="fecharModal">Cancelar</button><button class="bt pri" data-a="ok">${ic('add')} Criar e pôr itens</button></div>`,
    quem(x) { F.lxQuem = x.c; pintarModal(); },
    async ok() {
      const nome = pcLimpa(F.lxNome); if (!nome) { toast('Escreva o nome do lugar'); return; } const q = F.lxQuem || ''; const novo = uid(); let bid = novo;
      await pcSalvar(id, d => { const l = pcBloco(d, nome, q, novo); l.extra = true; bid = l.id; }, 'local extra ' + nome);
      lcModalNovo({ l: bid, s: '' });
    }
  });
};
// Toque no item (item 2.3): quantidade e valor por unidade (o sistema sugere, JP corrige), total automático, mover,
// não tem e remover. O valor corrigido vale nas próximas listas até o fiscal trazer uma nota mais nova.
function lcModalItem(dd, manter) {
  const id = lcId(); const d0 = pcDoc(id); if (!d0) return; const a0 = lcAchar(d0, dd); if (!a0.i) return;
  const l0 = a0.l, i0 = a0.i; const p0 = pcPreco(i0, l0.nome);
  if (!manter) { F.liNome = i0.txt; F.liQ = lcQtdFmt(p0.q != null ? p0.q : p0.L.qtd); F.liVu = p0.un != null ? brN(p0.un) : ''; F.liSec = pcSecao(i0); F.liPara = l0.id; F.liLoja = ''; F.liTodas = false; F.liVerNome = false; }
  abrirModal({
    render() {
      const d = pcDoc(id) || d0; const x = lcAchar(d, dd); const l = x.l || l0, i = x.i || i0;
      const txt = lcItemTexto(F.liNome || '') || i.txt; const base = Object.assign({}, i, { txt, qtd: null, vu: null, manual: null });
      const fisc = pcPreco(base, l.nome, { semMeu: true }); const auto = pcPreco(base, l.nome); const u = lcUn(auto);
      const q = numBR(F.liQ); const vuTxt = String(F.liVu || '').trim(); const vu = vuTxt === '' ? null : numBR(vuTxt);
      const total = vu != null && q > 0 ? r2(vu * q) : null; const diferente = vu != null && (fisc.un == null || Math.abs(vu - fisc.un) >= 0.005);
      const si = lcSecInfo(pcSecao(i)); const L = pcLer(txt); const dc = lcDica(L);
      const presentes = new Set(pcPorSecao(l.itens).map(g => g.s.id).concat(LC_CATS.map(c => c.id), [F.liSec]));
      const secs = lcTodasSecoes().filter(s => F.liTodas || presentes.has(s.id));
      const lugares = lcOrdenar(lcBlocosVisiveis(d)); const repete = n => lugares.filter(y => norm(y.nome) === norm(n)).length > 1;
      return `<div class="entre"><h2 class="lc-it-nome">${esc(lcMaiuscula(L.nome || txt))}</h2>${lcFechar}</div>
        <p class="sub" style="margin-top:0">${esc(si ? si.nome : '')} · ${esc(lcCurto(lcNomeLoja(l.nome)))}${l.quem ? ' · ' + esc(l.quem) : ''}${L.obs ? ` · <span class="lc-obs">${esc(L.obs)}</span>` : ''} <button class="bt-link" data-a="verNome">${F.liVerNome ? 'fechar' : 'corrigir o nome'}</button></p>
        ${F.liVerNome ? `<div class="campo"><label for="liNome">Nome e observação</label><input id="liNome" class="inp" data-f="liNome" placeholder="Ex.: couve | bem verde" value="${esc(F.liNome || '')}" autocomplete="off"></div>` : ''}
        <div class="lc-rot">Quantidade</div>
        <div class="lc-qtd"><button class="lc-pm" data-a="menos" aria-label="Menos">${ic('remove')}</button><input id="liQ" class="inp" inputmode="decimal" data-f="liQ" value="${esc(F.liQ || '')}" aria-label="Quantidade"><button class="lc-pm" data-a="mais" aria-label="Mais">${ic('add')}</button><span class="lc-un">${esc(u === 'un' ? 'unidades' : u)}</span></div>
        <div class="lc-rot">Valor por unidade</div>
        <label class="lc-vu" for="liVu"><span>R$</span><input id="liVu" class="inp" inputmode="decimal" data-f="liVu" placeholder="${fisc.un != null ? brN(fisc.un) : '0,00'}" value="${esc(F.liVu || '')}"><small>toque para corrigir</small></label>
        <p class="sub lc-sug">${fisc.un != null ? `Sugestão do fiscal: <b class="lc-verde">R$ ${brN(fisc.un)}</b>${u !== 'un' ? '/' + esc(u) : ''} · ${lcFonteLonga(fisc)}` : 'O fiscal ainda não tem preço para este item: escreva o valor, e o pedido vai no relatório dele.'}${auto.fonte === 'meu' ? ` · seu preço de ${pcDM(auto.data)}: R$ ${brN(auto.un)}` : ''}${dc && !fisc.dica ? `<br>${ic('lightbulb')} ${esc(dc.txt)}` : ''}</p>
        <div class="lc-tot"><span>Total</span><b>${total != null ? RS(total) : '—'}</b></div>
        ${diferente ? `<div class="lc-roxo-aviso">${ic('push_pin')} O seu preço vale nas próximas listas até uma nota do fiscal trazer outro. Vazio volta para a sugestão do fiscal.</div>` : ''}
        <div class="lc-rot">Mover para</div>
        <div class="chips lc-chips">${secs.map(s => `<button class="chip ${F.liSec === s.id ? 'on' : ''}" data-a="sec" data-c="${s.id}">${esc(s.nome)}</button>`).join('')}${F.liTodas ? '' : `<button class="chip" data-a="todas">outra…</button>`}<button class="chip" data-a="novaCat">${ic('add')} categoria</button></div>
        <div class="chips lc-chips">${lugares.map(y => `<button class="chip ${F.liPara === y.id ? 'on' : ''}" data-a="para" data-c="${y.id}">${esc(lcCurto(lcNomeLoja(y.nome)))}${repete(y.nome) ? ' · ' + esc(y.quem || '') : ''}</button>`).join('')}<button class="chip ${F.liPara === 'novo' ? 'on' : ''}" data-a="para" data-c="novo">outro lugar…</button></div>
        ${F.liPara === 'novo' ? `<datalist id="dl-lc-lojas">${((PRECOS && PRECOS.locais) || []).map(y => `<option value="${esc(y.nome)}">`).join('')}</datalist><div class="campo"><label for="liLoja">Nome do lugar</label><input id="liLoja" class="inp" list="dl-lc-lojas" data-f="liLoja" value="${esc(F.liLoja || '')}" autocomplete="off"></div>` : ''}
        <div class="lc-acoes"><button class="bt lc-rem" data-a="remover">${ic('delete')} Remover</button><button class="bt" data-a="naoTem">${ic(i.falta ? 'undo' : 'block')} ${i.falta ? 'Tem sim' : 'Não tem'}</button><button class="bt pri" data-a="ok">${ic('check')} Salvar</button></div>`;
    },
    campo(k) { if (k === 'liQ' || k === 'liVu' || k === 'liNome') pintarModal(); },
    verNome() { F.liVerNome = !F.liVerNome; pintarModal(); },
    menos() { const st = /^(kg|l)$/.test(lcUn(pcPreco(Object.assign({}, i0, { qtd: null }), l0.nome))) ? 0.5 : 1; F.liQ = lcQtdFmt(Math.max(0, numBR(F.liQ) - st)); pintarModal(); },
    mais() { const st = /^(kg|l)$/.test(lcUn(pcPreco(Object.assign({}, i0, { qtd: null }), l0.nome))) ? 0.5 : 1; F.liQ = lcQtdFmt(numBR(F.liQ) + st); pintarModal(); },
    sec(x) { F.liSec = x.c; pintarModal(); },
    todas() { F.liTodas = true; pintarModal(); },
    para(x) { F.liPara = x.c; pintarModal(); },
    novaCat() { lcModalCategoria(nid => { F.liSec = nid; F.liTodas = true; lcModalItem(dd, true); }); },
    remover() { fecharModal(); return A.lcTira(dd); },
    naoTem() { fecharModal(); return A.lcFalta(dd); },
    async ok() {
      const txt = lcItemTexto(F.liNome || '') || i0.txt; const q = numBR(F.liQ); const vuTxt = String(F.liVu || '').trim(); const vu = vuTxt === '' ? null : numBR(vuTxt);
      if (!(q > 0)) { toast('A quantidade precisa ser maior que zero'); return; }
      const base = Object.assign({}, i0, { txt, qtd: null, vu: null, manual: null }); const auto = pcPreco(base, l0.nome);
      const autoQ = auto.q != null ? auto.q : auto.L.qtd; const mudouQ = Math.abs(q - autoQ) > 0.0001;
      const mudouVu = vu != null && (auto.un == null || Math.abs(vu - auto.un) >= 0.005); const u = lcUn(auto);
      const sec = F.liSec; const secAntes = pcSecao(i0); const para = F.liPara; const lojaNova = pcLimpa(F.liLoja);
      if (para === 'novo' && !lojaNova) { toast('Escreva o nome do lugar'); return; }
      const hoje = lcHoje(); const blocoNovo = uid(); const qq = Math.round(q * 1000) / 1000;
      await pcSalvar(id, d => {
        const x = lcAchar(d, dd); if (!x.i) return false; const it = x.i;
        it.txt = txt; delete it.manual;
        if (mudouQ) it.qtd = qq; else delete it.qtd;
        if (mudouVu) { it.vu = vu; it.vuEm = hoje; } else { delete it.vu; delete it.vuEm; }
        if (sec && sec !== secAntes) it.secao = sec;
        if (para && para !== x.l.id) { const alvo = para === 'novo' ? pcBloco(d, lojaNova, x.l.quem, blocoNovo) : d.locais.find(y => y.id === para); if (alvo && alvo !== x.l) { x.l.itens.splice(x.k, 1); alvo.itens.push(it); } }
      }, 'corrigiu ' + txt);
      if (mudouVu) lcGuardarMeu(txt, vu, u, l0.nome); else if (vu == null) lcGuardarMeu(txt, null);
      if (sec && sec !== secAntes) lcAprender(txt, sec);
      fecharModal();
    }
  });
}
A.lcItem = dd => lcModalItem(dd);
// Organizar (item 2.5 e 2.11): uma caixa, nunca um modo de edição da lista
A.lcOrganizar = () => abrirModal({
  render: () => `<div class="entre"><h2>${ic('tune')} Organizar</h2>${lcFechar}</div>
    <div class="lc-org"><button class="lc-org-bt ${S.ui.lcSoma ? 'on' : ''}" data-a="somar">${ic('functions')}<b>${S.ui.lcSoma ? 'Parar de somar' : 'Somar'}</b><small>categorias juntas</small></button><button class="lc-org-bt" data-a="cat">${ic('create_new_folder')}<b>Nova categoria</b><small>vale em todas as listas</small></button><button class="lc-org-bt ${S.ui.lcSel ? 'on' : ''}" data-a="mover">${ic('drive_file_move')}<b>Mover vários itens</b><small>de seção ou de lugar</small></button><button class="lc-org-bt" data-a="ordem">${ic('swap_vert')}<b>Ordem dos lugares</b><small>a sequência de cada um</small></button></div>`,
  somar() { fecharModal(); S.ui.lcSoma = !S.ui.lcSoma; S.ui.lcSomaSel = {}; S.ui.lcSel = null; S.ui.lcTela = 'compras'; render(); },
  cat() { lcModalCategoria(); },
  mover() { fecharModal(); S.ui.lcSel = S.ui.lcSel ? null : {}; S.ui.lcSoma = false; S.ui.lcTela = 'compras'; render(); },
  ordem() { lcModalOrdem(); }
});
A.lcSelMover = () => {
  const sel = S.ui.lcSel || {}; const ids = Object.keys(sel); if (!ids.length) return; const id = lcId(); const d0 = pcDoc(id); if (!d0) return;
  F.lmSec = ''; F.lmPara = '';
  abrirModal({
    render() {
      const d = pcDoc(id) || d0; const lugares = lcOrdenar(lcBlocosVisiveis(d)); const repete = n => lugares.filter(y => norm(y.nome) === norm(n)).length > 1;
      return `<div class="entre"><h2>${ic('drive_file_move')} Mover ${ids.length} ite${ids.length === 1 ? 'm' : 'ns'}</h2>${lcFechar}</div>
        <div class="lc-rot">Para a seção</div><div class="chips lc-chips"><button class="chip ${!F.lmSec ? 'on' : ''}" data-a="sec" data-c="">manter</button>${lcTodasSecoes().map(s => `<button class="chip ${F.lmSec === s.id ? 'on' : ''}" data-a="sec" data-c="${s.id}">${esc(s.nome)}</button>`).join('')}</div>
        <div class="lc-rot">Para o lugar</div><div class="chips lc-chips"><button class="chip ${!F.lmPara ? 'on' : ''}" data-a="para" data-c="">manter</button>${lugares.map(y => `<button class="chip ${F.lmPara === y.id ? 'on' : ''}" data-a="para" data-c="${y.id}">${esc(lcCurto(lcNomeLoja(y.nome)))}${repete(y.nome) ? ' · ' + esc(y.quem || '') : ''}</button>`).join('')}</div>
        <div class="linha lc-pe"><span style="flex:1"></span><button class="bt" data-a="fecharModal">Cancelar</button><button class="bt pri" data-a="ok">${ic('check')} Mover</button></div>`;
    },
    sec(x) { F.lmSec = x.c; pintarModal(); },
    para(x) { F.lmPara = x.c; pintarModal(); },
    async ok() {
      const sec = F.lmSec, para = F.lmPara; if (!sec && !para) { toast('Escolha a seção ou o lugar'); return; }
      const aprender = sec ? ids.map(iid => lcAchar(d0, { l: sel[iid], i: iid }).i).filter(i => i && pcSecao(i) !== sec).map(i => i.txt) : [];
      await pcSalvar(id, d => {
        const alvo = para ? d.locais.find(y => y.id === para) : null; if (para && !alvo) return false;
        ids.forEach(iid => { const x = lcAchar(d, { l: sel[iid], i: iid }); if (!x.i) return; if (sec) x.i.secao = sec; if (alvo && alvo !== x.l) { x.l.itens.splice(x.l.itens.indexOf(x.i), 1); alvo.itens.push(x.i); } });
      }, `moveu ${ids.length} itens`);
      if (aprender.length) lcAprender(aprender, sec);
      S.ui.lcSel = null; fecharModal(); render();
    }
  });
};
function lcModalOrdem() {
  const id = lcId();
  abrirModal({
    render() {
      const d = pcDoc(id); if (!d) return ''; const bs = lcBlocosVisiveis(d);
      return `<div class="entre"><h2>${ic('swap_vert')} Ordem dos lugares</h2>${lcFechar}</div><p class="sub" style="margin-top:0">A sequência em que cada um anda. O Ceasa fica sempre depois das compras do dia.</p>` + lcOrdemPessoas(bs).map(q => {
        const lista = lcOrdenar(bs.filter(l => norm(l.quem || '') === norm(q))); const mesmo = (a, b) => a && b && lcEhCeasa(a.nome) === lcEhCeasa(b.nome);
        return `<div class="lc-rot">${esc(q || 'Sem comprador')}</div>${lista.map((l, k) => `<div class="lc-ord"><span>${k + 1}. ${esc(lcNomeLoja(l.nome))}${lcEhCeasa(l.nome) ? ' <small class="lc-selo">Ceasa</small>' : ''}</span><button class="bt-ic" data-a="sobe" data-l="${l.id}" aria-label="Subir" ${mesmo(lista[k - 1], l) ? '' : 'disabled'}>${ic('arrow_upward')}</button><button class="bt-ic" data-a="desce" data-l="${l.id}" aria-label="Descer" ${mesmo(lista[k + 1], l) ? '' : 'disabled'}>${ic('arrow_downward')}</button></div>`).join('')}`;
      }).join('') + `<div class="linha lc-pe"><span style="flex:1"></span><button class="bt pri" data-a="fecharModal">Pronto</button></div>`;
    },
    sobe(x) { return this.mexe(x.l, -1); },
    desce(x) { return this.mexe(x.l, 1); },
    mexe(lid, dir) {
      const d = pcDoc(id); const l = d && d.locais.find(y => y.id === lid); if (!l) return;
      const lista = lcOrdenar(lcBlocosVisiveis(d).filter(y => norm(y.quem || '') === norm(l.quem || ''))); const k = lista.indexOf(l), j = k + dir;
      if (j < 0 || j >= lista.length) return; lista[k] = lista[j]; lista[j] = l; const ordem = lista.map(y => y.id);
      return pcSalvar(id, dd => { ordem.forEach((bid, n) => { const b = dd.locais.find(y => y.id === bid); if (b) b.ordem = n; }); });
    }
  });
}
// --- tarefas (item 2.8): ao tocar, quem faz (Yuri, João ou Freela, com o nome) ---
A.lcTarefa = dd => pcSalvar(lcId(), d => { const t = d.tarefas.find(x => x.id === dd.i); if (!t) return false; t.feita = t.feita ? null : { por: lcMarcador(t.quem ? { quem: t.quem } : null), em: agora() }; });
A.lcAddTarefa = () => {
  const s = pcLimpa(F.lcTarefaNova); if (!s) return; F.lcTarefaNova = ''; const [t, ...q] = s.split('|'); let qm = q.join(' ').trim(); let fr = false;
  if (!qm && S.ui.lcMissao) { qm = S.ui.lcMissao; fr = true; } else if (!qm && String(S.ui.lcVer || '').startsWith('p:')) qm = S.ui.lcVer.slice(2);
  const novo = uid();
  return pcSalvar(lcId(), d => { if (d.tarefas.some(x => x.id === novo)) return false; d.tarefas.push(Object.assign({ id: novo, txt: t.trim() }, qm ? { quem: qm } : {}, fr ? { freela: true } : {})); }, 'nova tarefa ' + s);
};
function lcTiraTarefa(tid) {
  const d0 = pcDoc(lcId()); const k = d0 ? d0.tarefas.findIndex(x => x.id === tid) : -1; if (k < 0) return; const copia = clone(d0.tarefas[k]); const id = lcId();
  const p = pcSalvar(id, d => { const j = d.tarefas.findIndex(x => x.id === tid); if (j < 0) return false; d.tarefas.splice(j, 1); }, 'tirou a tarefa ' + copia.txt);
  toast('Tarefa tirada: ' + copia.txt, () => pcSalvar(id, d => { if (d.tarefas.some(x => x.id === copia.id)) return false; d.tarefas.splice(Math.min(k, d.tarefas.length), 0, copia); }, 'devolveu a tarefa ' + copia.txt));
  return p;
}
A.lcTiraTarefa = dd => lcTiraTarefa(dd.i);
A.lcTarefaAbrir = dd => {
  const id = lcId(); const d0 = pcDoc(id); const t0 = d0 && (d0.tarefas || []).find(x => x.id === dd.i); if (!t0) return; const eu = lcEu();
  F.ltTxt = t0.txt; F.ltFreela = '';
  if (!t0.quem) F.ltQuem = ''; else if (norm(t0.quem) === norm(eu)) F.ltQuem = eu; else if (norm(t0.quem) === 'yuri') F.ltQuem = 'Yuri'; else { F.ltQuem = 'freela'; F.ltFreela = t0.quem; }
  abrirModal({
    render() {
      const d = pcDoc(id) || d0; const usados = []; LC_FREELAS.concat((d.tarefas || []).filter(t => t.quem && !lcSocio(t.quem)).map(t => t.quem)).forEach(n => { if (!usados.some(x => norm(x) === norm(n))) usados.push(n); });
      const op = (k, rot, ico) => `<button class="lc-pessoa ${k === 'freela' ? 'p-freela' : lcCor(k)} ${F.ltQuem === k ? 'on' : ''}" data-a="quem" data-c="${esc(k)}">${ic(ico)}<b>${esc(rot)}</b></button>`;
      return `<div class="entre"><h2>${ic('task_alt')} Tarefa</h2>${lcFechar}</div>
        <input id="ltTxt" class="inp lc-tit-inp" data-f="ltTxt" value="${esc(F.ltTxt || '')}" aria-label="Tarefa" autocomplete="off">
        <div class="lc-rot">Quem faz esta tarefa?</div>
        <div class="lc-pessoas tres">${op('Yuri', 'Yuri', 'person')}${op(eu, eu, 'person')}${op('freela', 'Freela', 'badge')}</div>
        ${F.ltQuem === 'freela' ? `<div class="lc-rot">Nome do freela</div><input id="ltFreela" class="inp" data-f="ltFreela" data-enter="ok" placeholder="Nome" value="${esc(F.ltFreela || '')}" autocomplete="off">${usados.length ? `<div class="chips lc-chips"><span class="sub">já usados:</span>${usados.map(n => `<button class="chip ${norm(n) === norm(F.ltFreela || '') ? 'on' : ''}" data-a="usado" data-c="${esc(n)}">${esc(n)}</button>`).join('')}</div>` : ''}` : ''}
        ${F.ltQuem ? `<p class="sub"><button class="bt-link" data-a="quem" data-c="">tirar o responsável</button></p>` : ''}
        <div class="lc-acoes"><button class="bt lc-rem" data-a="remover">${ic('delete')} Remover</button><span style="flex:1"></span><button class="bt pri" data-a="ok">${ic('check')} Salvar</button></div>`;
    },
    quem(x) { F.ltQuem = x.c; if (x.c === 'freela') this.foco = 'ltFreela'; pintarModal(); },
    usado(x) { F.ltFreela = x.c; pintarModal(); },
    remover() { fecharModal(); return lcTiraTarefa(dd.i); },
    async ok() {
      const txt = pcLimpa(F.ltTxt); if (!txt) { toast('Escreva a tarefa'); return; }
      const fr = F.ltQuem === 'freela'; const nome = fr ? pcLimpa(F.ltFreela) : F.ltQuem; if (fr && !nome) { toast('Escreva o nome do freela'); return; }
      await pcSalvar(id, d => { const t = d.tarefas.find(x => x.id === dd.i); if (!t) return false; t.txt = txt; if (nome) t.quem = nome; else delete t.quem; if (fr) t.freela = true; else delete t.freela; }, `tarefa ${txt}: ${nome || 'sem responsável'}`);
      if (fr) lcGuardarFreela(nome);
      fecharModal();
    }
  });
};


// ================= projeção e compras (v41, JP 09/12/2026) =================
// "Adicione a aba Projeção e compras no menu lateral; tudo que está em listas e tarefas vai para ela. A projeção semanal
// (sempre de quarta a segunda) diz quantas proteínas de soja e de grão de bico vamos precisar em cada dia e no ciclo,
// quanto de cada molho pronto, e vai ficando mais afiada com compras, ficha técnica e vendas." Versão 1: para cada dia do
// ciclo, a média das mesmas noites das últimas semanas (até 4; a mais recente pesa mais), tirada do ranking de cada noite
// (ranking/<noite>: produtos vendidos e as peças de dentro dos combos), mais a folga. As proteínas saem de P[cod].prot (a
// mesma régua da TV); a proteína em dobro vai para a proteína do dia na proporção; molhos e preparos saem da ficha técnica
// (linhas de "Preparo da casa": porções e, quando a ficha tem a gramatura, os gramas). Começo do mês, datas comerciais e
// campanhas ainda não entram na conta: a projeção mostra o previsto ao lado do real para aprender esses efeitos depois.
const PJ_FOLGA = 0.15; // folga sobre a média (sobra pouco, não falta)
const PJ_PESOS = [4, 3, 2, 1]; // da noite mais recente para a mais antiga
const PJ_PROT = { soja: 'Soja', gb: 'Grão de bico' };
let PJ_NOMES = null, PJ_NOMES_DE = null;
function pjCodPorNome(n) {
  if (PJ_NOMES_DE !== P) { PJ_NOMES = {}; Object.values(P).forEach(p => { if (p && p.nome && PJ_NOMES[norm(p.nome)] == null) PJ_NOMES[norm(p.nome)] = p.cod; }); PJ_NOMES_DE = P; }
  return PJ_NOMES[norm(n || '')];
}
const pjDsem = dia => { const [y, m, d] = dia.split('-').map(Number); return new Date(y, m - 1, d, 12).getDay(); };
// produtos de uma noite do ranking: { cod: quantidade }, cada peça do combo no seu produto; fritas de combo à parte
function pjProdutos(r) {
  const out = { c: {}, fritasCombo: 0 }; const L = x => Array.isArray(x) ? x : Object.values(x || {});
  const soma = (c, q) => { out.c[c] = (out.c[c] || 0) + q; };
  L(r.itens).forEach(i => { const c = pjCodPorNome(i.n); const pr = c != null ? P[c] : null; if (!pr || /^combo/.test(pr.tipo || '')) return; soma(c, +i.q || 0); });
  L(r.dentro).forEach(i => { const c = pjCodPorNome(i.n); if (c != null) soma(c, +i.q || 0); else if (i.k === 'fritas') out.fritasCombo += +i.q || 0; });
  L(r.adds).forEach(a => { const c = pjCodPorNome(a.n); if (c != null) soma(c, +a.q || 0); });
  return out;
}
// Parte 2.4: a noite que cobriu mais de um dia entra em cada dia pelas vendas dele (porDia, RK_VERSAO 4)
function pjPedacos(r) { const pd = r.porDia && Object.keys(r.porDia).length ? r.porDia : null; return pd ? Object.entries(pd).filter(([, x]) => (x.vendas || 0) > 0).map(([dia, x]) => ({ dia, r: x })) : [{ dia: r.dia, r }]; }
const pjDiasRank = () => (S.rank || []).filter(r => r.tipo !== 'hist' && r.dia && (r.vendas || 0) > 0).flatMap(pjPedacos);
// dias com vendas (de noites fechadas ou não), juntos por dia comercial: [{ dia, w, c, fritasCombo }], do mais recente ao mais antigo
function pjHistorico(ate) {
  const dias = {};
  pjDiasRank().filter(x => x.dia < ate).forEach(({ dia, r }) => {
    const p = pjProdutos(r); const o = dias[dia] = dias[dia] || { dia, w: pjDsem(dia), c: {}, fritasCombo: 0 };
    Object.entries(p.c).forEach(([c, q]) => { o.c[c] = (o.c[c] || 0) + q; }); o.fritasCombo += p.fritasCombo;
  });
  return Object.values(dias).sort((a, b) => b.dia.localeCompare(a.dia));
}
// o que um dia (produtos) pede: hambúrgueres, discos de soja e de grão de bico, fritas por tamanho, preparos da ficha
function pjNecessidade(prod) {
  const n = { burg: 0, soja: 0, gb: 0, dobro: 0, fritas: { P: prod.fritasCombo || 0, M: 0, G: 0 }, prep: {} };
  const fa = fichaAtual(); const m = insMapa(fa);
  Object.entries(prod.c).forEach(([c, q]) => {
    const p = P[c]; if (!p || !q) return;
    if (p.tipo === 'burguer') { n.burg += q; (p.prot || []).forEach(k => { if (k === 'soja' || k === 'gb') n[k] += q; }); }
    if (p.tipo === 'adicional' && p.disco) n.dobro += q * p.disco;
    if (p.fritas && n.fritas[p.fritas] != null) n.fritas[p.fritas] += q;
    const fx = (fa.fichas || {})[c];
    ((fx && fx.linhas) || []).forEach(l => {
      const ins = m[l.ins]; if (!ins || ins.tipo !== 'Preparo da casa' || /^prot-(soja|grao)$/.test(ins.id)) return;
      const o = n.prep[ins.id] = n.prep[ins.id] || { nome: ins.nome, un: ins.un || 'g', porc: 0, qtd: 0, semQtd: 0 };
      const ql = numBR(l.q); o.porc += q; if (ql > 0) o.qtd += ql * q; else o.semQtd += q;
    });
  });
  // proteína em dobro: o disco a mais é o do burguer pedido; sem saber qual, vai na proporção do dia
  if (n.dobro) { const t = n.soja + n.gb; const s = t ? n.dobro * n.soja / t : n.dobro / 2; n.soja += s; n.gb += n.dobro - s; }
  return n;
}
function pjSomaN(a, b, f) {
  a.burg += b.burg * f; a.soja += b.soja * f; a.gb += b.gb * f; ['P', 'M', 'G'].forEach(k => { a.fritas[k] += b.fritas[k] * f; });
  Object.entries(b.prep).forEach(([id, x]) => { const o = a.prep[id] = a.prep[id] || { nome: x.nome, un: x.un, porc: 0, qtd: 0, semQtd: 0 }; o.porc += x.porc * f; o.qtd += x.qtd * f; o.semQtd += x.semQtd * f; });
  return a;
}
const pjVazio = () => ({ burg: 0, soja: 0, gb: 0, fritas: { P: 0, M: 0, G: 0 }, prep: {} });
// o ciclo da casa: quarta a segunda; na terça (fechado) já mostra o ciclo que começa amanhã
function pjCiclo() { const hoje = diaComercial(agora()); const ini = pjDsem(hoje) === 2 ? addDias(hoje, 1) : quartaDe(hoje); return { hoje, ini, dias: [0, 1, 2, 3, 4, 5].map(k => addDias(ini, k)) }; }
// --- Parte 4 (JP 09 e 10/12/2026): a projeção aprende. Fatores medidos no previsto x real, calendário da casa ---
// listacfg/projecao: { datas: [{ dia, nome }] (datas comerciais), fechados: [{ dia, nome }], campanhas: [{ de, ate, nome }] }
// projecoes/<quarta do ciclo>: o previsto de cada dia, gravado pela base do sócio ou do gerente na primeira abertura do ciclo
const PJ_CAL_PADRAO = { datas: [{ dia: '2026-12-25', nome: 'Natal' }, { dia: '2026-12-31', nome: 'Réveillon' }, { dia: '2027-01-01', nome: 'Ano-novo' }], fechados: [{ dia: '2026-12-24', nome: 'Véspera de Natal' }, { dia: '2026-12-31', nome: 'Réveillon' }], campanhas: [] };
const PJ_FATORES = [{ k: 'comeco', nome: 'começo do mês' }, { k: 'fim', nome: 'fim do mês' }, { k: 'data', nome: 'datas comerciais' }, { k: 'campanha', nome: 'campanhas' }];
const PJ_FATOR_MIN = 3, PJ_FATOR_LIM = [0.7, 1.5];
let PJ_CAL = undefined, pjCalOff = null, PJ_EST = undefined, pjEstOff = null, pjProjOff = null, pjGravou = ''; S.proj = undefined;
function assinarProjecao() {
  if (!pjCalOff) pjCalOff = DB.listenDoc('listacfg', 'projecao', d => { PJ_CAL = d; renderDados(); });
  if (!pjEstOff) pjEstOff = DB.listenDoc('listacfg', 'estoque', d => { PJ_EST = d; renderDados(); });
  if (!pjProjOff) pjProjOff = DB.listen('projecoes', a => { S.proj = a; renderDados(); });
}
const pjCal = () => (PJ_CAL && (PJ_CAL.datas || PJ_CAL.fechados || PJ_CAL.campanhas)) ? { datas: PJ_CAL.datas || [], fechados: PJ_CAL.fechados || [], campanhas: PJ_CAL.campanhas || [] } : PJ_CAL_PADRAO;
const pjFechado = dia => pjCal().fechados.find(x => x.dia === dia) || null;
function pjContextos(dia) {
  const c = pjCal(); const d = +dia.slice(8, 10); const out = [];
  if (d <= 10) out.push('comeco'); if (d >= 21) out.push('fim');
  if (c.datas.some(x => x.dia === dia)) out.push('data');
  if (c.campanhas.some(x => x.de && dia >= x.de && dia <= (x.ate || x.de))) out.push('campanha');
  return out;
}
// real de um dia: hambúrgueres e discos (das noites guardadas, já divididas por dia)
function pjRealDia(dia) { const rs = pjDiasRank().filter(x => x.dia === dia); if (!rs.length) return null; const r = pjVazio(); rs.forEach(x => pjSomaN(r, pjNecessidade(pjProdutos(x.r)), 1)); return r; }
// cada fator = média de real ÷ previsto (sem fator) nos dias passados com aquele contexto; entra com 3 dias ou mais
function pjMedirFatores(hoje) {
  const amostra = {}; PJ_FATORES.forEach(f => { amostra[f.k] = []; });
  (S.proj || []).forEach(p => Object.entries(p.dias || {}).forEach(([dia, x]) => {
    if (dia >= hoje || x.fechado || pjFechado(dia)) return; const b = x.base || x; if (!(+b.burg > 0)) return;
    const r = pjRealDia(dia); if (!r) return; pjContextos(dia).forEach(k => amostra[k].push(r.burg / b.burg));
  }));
  const out = {}; PJ_FATORES.forEach(f => { const a = amostra[f.k]; const m = a.length ? a.reduce((s, v) => s + v, 0) / a.length : null; out[f.k] = { k: f.k, nome: f.nome, n: a.length, med: m, f: m != null && a.length >= PJ_FATOR_MIN ? Math.min(PJ_FATOR_LIM[1], Math.max(PJ_FATOR_LIM[0], m)) : null }; });
  return out;
}
const pjEscalaProd = (p, f) => { const o = { c: {}, fritasCombo: (p.fritasCombo || 0) * f }; Object.entries(p.c).forEach(([c, q]) => { o.c[c] = q * f; }); return o; };
const pjPct = f => (f >= 1 ? '+' : '−') + Math.round(Math.abs(f - 1) * 100) + '%';
function pjProjetar() {
  const cic = pjCiclo(); const hist = pjHistorico(cic.ini).filter(h => !pjFechado(h.dia)); const recentes = hist.slice(0, 6);
  const fat = pjMedirFatores(cic.hoje);
  const dias = cic.dias.map(dia => {
    const w = pjDsem(dia); const mesmos = hist.filter(h => h.w === w).slice(0, PJ_PESOS.length);
    const base = mesmos.length ? mesmos : recentes; const pesos = mesmos.length ? PJ_PESOS : base.map(() => 1);
    const tp = base.reduce((s, h, i) => s + pesos[i], 0) || 1;
    // os produtos da média (cada noite pesa o seu peso) e o que eles pedem
    let prodBase = { c: {}, fritasCombo: 0 }; base.forEach((h, i) => { const f = pesos[i] / tp; Object.entries(h.c).forEach(([c, q]) => { prodBase.c[c] = (prodBase.c[c] || 0) + q * f; }); prodBase.fritasCombo += (h.fritasCombo || 0) * f; });
    const fechado = pjFechado(dia); if (fechado) prodBase = { c: {}, fritasCombo: 0 };
    const ctx = fechado ? [] : pjContextos(dia); const usados = ctx.map(k => fat[k]).filter(x => x && x.f != null);
    const f = usados.reduce((s, x) => s * x.f, 1);
    const prod = pjEscalaProd(prodBase, f); const medBase = pjNecessidade(prodBase); const med = pjNecessidade(prod);
    const real = dia <= cic.hoje ? pjRealDia(dia) : null;
    const antes = hist.find(h => h.dia === addDias(dia, -7));
    return { dia, w, med, medBase, prod, fator: f, usados, ctx, fechado, base: base.map(h => h.dia), mesmoDia: !!mesmos.length, real, semPassada: antes ? pjNecessidade(antes) : null };
  });
  return { cic, hist, dias, fat };
}
// 4.1: o previsto do ciclo, gravado uma vez (DB.set, como o ranking) pela base de quem tem acesso total
function pjDocCiclo(pj, compras) {
  const r2c = o => { const x = {}; Object.entries(o).forEach(([c, q]) => { if (q > 0.004) x[c] = r2(q); }); return x; };
  const dias = {}; pj.dias.forEach(d => { dias[d.dia] = { soja: r2(d.med.soja), gb: r2(d.med.gb), burg: r2(d.med.burg), prod: r2c(d.prod.c), fritasCombo: r2(d.prod.fritasCombo || 0), base: { soja: r2(d.medBase.soja), gb: r2(d.medBase.gb), burg: r2(d.medBase.burg) }, fator: r2(d.fator), contextos: d.ctx, fechado: !!d.fechado }; });
  const cp = {}; (compras.linhas || []).forEach(x => { cp[x.ins.id] = { nome: x.ins.nome, q: r2(x.q), un: x.ins.un }; });
  return { ciclo: pj.cic.ini, em: agora(), por: quem(), versao: 1, dias, compras: cp, faltaGramatura: (compras.falta || []).map(x => x.ins.nome) };
}
function pjGuardarCiclo(pj, compras) {
  if (VIEW !== 'base' || !S.eu || !ACESSO_TOTAL.includes(S.eu.papel) || S.proj === undefined || FICHA_DB === undefined || PJ_CAL === undefined) return;
  // sem ao menos 3 dias de vendas na base, a média ainda não diz nada: espera para guardar
  if (pj.hist.length < 3 || PRECOS === undefined) return;
  const id = pj.cic.ini; if (pjGravou === id || S.proj.some(p => p.id === id)) return; pjGravou = id;
  Promise.resolve(DB.set('projecoes', id, pjDocCiclo(pj, compras))).catch(e => { pjGravou = ''; console.warn('projecoes', e); });
}

// --- Parte 3 (JP 09/12/2026): compras da semana a partir da projeção e da ficha técnica ---
// O insumo cru do ciclo de quarta a segunda: produtos projetados (média + folga) × linhas da ficha; preparo da casa com
// receita e rendimento vira os ingredientes dele; sem gramatura, aparece em porções e vai para o checklist da ficha (R67).
function pjCompras(dias) {
  const fa = fichaAtual(); const m = insMapa(fa); const need = {}, falta = {};
  const tot = { c: {}, fritasCombo: 0 }; dias.forEach(d => { Object.entries(d.prod.c).forEach(([c, q]) => { tot.c[c] = (tot.c[c] || 0) + q * (1 + PJ_FOLGA); }); tot.fritasCombo += (d.prod.fritasCombo || 0) * (1 + PJ_FOLGA); });
  const fritasP = Object.values(P).find(p => p && p.fritas === 'P' && p.tipo !== 'adicional'); if (fritasP && tot.fritasCombo) tot.c[fritasP.cod] = (tot.c[fritasP.cod] || 0) + tot.fritasCombo;
  const addFalta = (ins, porc, motivo, qtd) => { const o = falta[ins.id] = falta[ins.id] || { ins, porc: 0, qtd: 0, motivo }; o.porc += porc || 0; o.qtd += qtd || 0; };
  const expandir = (ins, q, prof) => {
    if (ins.tipo === 'Preparo da casa') {
      const rende = numBR(ins.rende);
      if ((ins.receita || []).length && rende > 0 && prof < 4) { ins.receita.forEach(l => { const s = m[l.ins]; const ql = numBR(l.q); if (s && ql > 0) expandir(s, q * ql / rende, prof + 1); }); return; }
      addFalta(ins, 0, 'falta a receita e o rendimento', q); return;
    }
    const o = need[ins.id] = need[ins.id] || { ins, q: 0 }; o.q += q;
  };
  Object.entries(tot.c).forEach(([c, q]) => {
    if (!(q > 0)) return; const fx = (fa.fichas || {})[c];
    ((fx && fx.linhas) || []).forEach(l => {
      if (l.onde === 'delivery') return; const ins = m[l.ins]; if (!ins || ins.tipo === 'Embalagem' || /^prot-(soja|grao)$/.test(ins.id)) return;
      const ql = numBR(l.q); if (ql > 0) expandir(ins, ql * q, 0); else addFalta(ins, q, 'porções, falta gramatura');
    });
  });
  // discos de soja e de grão de bico (com a proteína em dobro): gramas do disco pela ficha dos burguers
  const discos = { 'prot-soja': dias.reduce((s, d) => s + pjPrep(d.med.soja), 0), 'prot-grao': dias.reduce((s, d) => s + pjPrep(d.med.gb), 0) };
  Object.entries(discos).forEach(([id, n]) => {
    const ins = m[id]; if (!ins || !n) return; let g = 0;
    Object.values(fa.fichas || {}).some(fx => ((fx && fx.linhas) || []).some(l => { if (l.ins === id && numBR(l.q) > 0) { g = numBR(l.q); return true; } return false; }));
    if (g > 0) expandir(ins, g * n, 0); else addFalta(ins, n, 'discos, falta a gramatura do disco');
  });
  const est = (PJ_EST && PJ_EST.itens) || {};
  const linhas = Object.values(need).map(x => {
    const ins = x.ins; const fat = ins.un === 'g' || ins.un === 'ml' ? 1000 : 1; const un = ins.un === 'g' ? 'kg' : ins.un === 'ml' ? 'L' : 'un';
    const temE = est[ins.id] && est[ins.id].q !== '' && est[ins.id].q != null; const e = temE ? numBR(est[ins.id].q) * fat : 0;
    const comprar = Math.max(0, x.q - e); const cu = custoUn(ins, m);
    const cat = (ins.compraFonte && ((PRECOS && PRECOS.itens) || []).find(i => i.nome === ins.compraFonte.item)) || (PRECOS ? CF.catalogoAchar(ins.nome, PRECOS) : null);
    const ps = ((cat && cat.precos) || []).filter(p => pcDiasDe(p.data) <= 30).sort((a, b) => a.preco - b.preco);
    const loja = (ps[0] && ps.length > 1 && ps[0].preco <= ps[ps.length - 1].preco * 0.9 ? ps[0].local : null) || pcCostuma(cat) || (ins.compraFonte && ins.compraFonte.local) || '';
    return { ins, q: x.q, un, fat, est: temE ? numBR(est[ins.id].q) : null, estEm: temE ? est[ins.id].em : null, comprar, valor: cu != null ? r2(cu * comprar) : null, cat, loja };
  }).sort((a, b) => (b.valor || 0) - (a.valor || 0) || a.ins.nome.localeCompare(b.ins.nome));
  return { linhas, falta: Object.values(falta).sort((a, b) => b.porc - a.porc || b.qtd - a.qtd), total: r2(linhas.reduce((s, x) => s + (x.valor || 0), 0)), semPreco: linhas.filter(x => x.valor == null && x.comprar > 0).length };
}
const pjQtdUn = (q, un) => un === 'un' ? String(Math.ceil(q - 1e-9)) : nBR(Math.ceil(q * 100 - 1e-9) / 100);
// o texto da lista, no formato que a janela Inserir a lista lê (lcMontar): "> loja" e "1,5kg item"; Ceasa num bloco só
function pjTextoLista(cp) {
  const grupos = {}; cp.linhas.filter(x => x.comprar > 0.0001).forEach(x => {
    const g = !x.loja ? 'Mercado' : pcGrupoDe(x.loja) === 'Ceasa' ? 'Ceasa' : x.loja;
    // o nome do catálogo só quando a unidade bate (o catálogo vende água em fardo; a ficha conta garrafas)
    const mesmaUn = x.cat && ((x.un === 'kg' && x.cat.un === 'kg') || (x.un === 'un' && x.cat.un === 'un' && pcFator(x.cat) <= 1));
    const nome = (mesmaUn ? x.cat.nome : x.ins.nome).replace(/\s*\([^)]*\)\s*$/, '');
    const q = x.comprar / x.fat; (grupos[g] = grupos[g] || []).push(x.un === 'un' ? `${pjQtdUn(q, 'un')}x ${nome}` : `${pjQtdUn(q, x.un)}${x.un === 'L' ? 'l' : 'kg'} ${nome}`);
  });
  return Object.entries(grupos).map(([g, its]) => `> ${g}\n${its.join('\n')}`).join('\n');
}
function telaComprasSemana(pj) {
  const cp = pjCompras(pj.dias); pjGuardarCiclo(pj, cp);
  const linhas = cp.linhas.map(x => `<div class="pj-cp"><div class="pj-cp-n"><b>${esc(x.ins.nome)}</b><small>${x.loja ? 'sugestão: ' + esc(lcCurto(x.loja)) : 'sem loja no fiscal'}${x.valor != null ? ' · ~' + RS(x.valor) : ' · sem preço'}</small></div>
    <div class="pj-cp-q"><span>precisa <b>${pjQtdUn(x.q / x.fat, x.un)} ${x.un}</b></span><label>tem <input class="inp pj-est" inputmode="decimal" placeholder="0" data-f="pjEst_${esc(x.ins.id)}" data-ch="pjEstoque" data-i="${esc(x.ins.id)}" value="${esc(F['pjEst_' + x.ins.id] != null ? F['pjEst_' + x.ins.id] : (x.est != null ? nBR(x.est) : ''))}"> ${x.un}</label><span class="pj-cp-c">comprar <b>${pjQtdUn(x.comprar / x.fat, x.un)} ${x.un}</b></span></div></div>`).join('');
  const fl = cp.falta.map(x => `<span class="pj-falta">${esc(x.ins.nome)} <small>${x.porc >= 0.5 ? Math.ceil(x.porc) + (/disco/.test(x.motivo) ? ' discos' : ' porções') : pjQtdTxt({ qtd: x.qtd, un: x.ins.un || 'g' })} · ${esc(x.motivo)}</small></span>`).join('');
  const estEm = PJ_EST && PJ_EST.em ? ` Estoque informado em ${dataBR(PJ_EST.em)}.` : '';
  const ab = pjAberto('compras'); const comp = cp.linhas.filter(x => x.comprar > 0.0001); const lj = {}; comp.forEach(x => { const g = !x.loja ? 'a definir' : pcGrupoDe(x.loja) === 'Ceasa' ? 'Ceasa' : lcCurto(x.loja); lj[g] = (lj[g] || 0) + 1; });
  return `<section class="card pq" style="--c:#b06000;--cl:#fef7e0"><div class="pq-cab"><span class="pq-n">2</span><div><h2>O que comprar?</h2><div class="sub">Para a semana de ${diaBR(pj.cic.ini)} a ${diaBR(pj.cic.dias[5])}, pela projeção e pela ficha técnica</div></div></div>
    ${comp.length ? `<div class="pq-cp"><div class="pq-cp-v"><b>≈ ${RS(cp.total)}</b><small>${comp.length} insumo${comp.length === 1 ? '' : 's'} a comprar${cp.semPreco ? ` · ${cp.semPreco} sem preço` : ''}</small></div><button class="bt pri grande" data-a="pjMontarLista">${ic('playlist_add')} Montar a lista</button></div>
      <div class="pq-ljs">${Object.entries(lj).sort((x, y) => y[1] - x[1]).map(([k, n]) => `<span>${ic('storefront')} ${esc(k)} <b>${n}</b></span>`).join('')}</div>` : `<p class="sub">${linhas ? 'O estoque informado cobre a semana: nada a comprar.' : 'A ficha técnica ainda não tem gramatura nos insumos dos produtos projetados.'}</p>`}
    ${linhas ? pjBotao('compras', 'Digitar o que já tem e ver item por item', cp.linhas.length) : ''}
    ${ab && linhas ? `<p class="sub">Comprar = precisa − tem. Preço da última nota; a loja é a mais barata em 30 dias ou a de costume.${estEm}</p><div class="pj-cps">${linhas}</div>` : ''}
    ${ab && fl ? `<div class="pj-faltas"><div class="sub"><b>${ic('rule')} Falta gramatura ou receita na ficha</b> (vai para o checklist da ficha técnica, R67): por enquanto, em porções.</div>${fl}</div>` : ''}</section>`;
}
CH.pjEstoque = (el, dd) => {
  const v = String(el.value).trim(); const id = dd.i; delete F['pjEst_' + id];
  return DB.mutate('listacfg', 'estoque', c => { c = c || {}; c.itens = c.itens || {}; if (v === '') delete c.itens[id]; else c.itens[id] = { q: v, em: agora() }; c.em = agora(); c.por = quem(); return c; });
};
A.pjMontarLista = () => { const pj = pjProjetar(); const txt = pjTextoLista(pjCompras(pj.dias)); if (!txt) { toast('Nada a comprar'); return; } A.lcColar(null, txt); };

// 4.2: previsto x real, por dia e por semana
function telaPrevistoReal(pj) {
  const doc = (S.proj || []).find(p => p.id === pj.cic.ini);
  const err = (r, p) => p > 0 ? Math.round((r - p) / p * 100) : null;
  const tagE = e => e == null ? '—' : `<span class="tag ${Math.abs(e) <= 10 ? 'ok' : Math.abs(e) <= 25 ? 'aviso' : 'ifood'}">${e > 0 ? '+' : ''}${e}%</span>`;
  let sp = 0, sr = 0, temR = false;
  const linhas = pj.dias.map(d => {
    const pv = doc && doc.dias && doc.dias[d.dia] ? doc.dias[d.dia] : { burg: d.med.burg, soja: d.med.soja, gb: d.med.gb };
    const r = d.real; if (r && d.dia < pj.cic.hoje) { sp += +pv.burg || 0; sr += r.burg; temR = true; }
    return `<tr${d.fechado ? ' class="pj-fechado"' : ''}><td>${dsemDe(d.dia)} ${diaBR(d.dia)}${d.fechado ? ' <small>fechado</small>' : ''}</td><td>${Math.round(+pv.burg || 0)} <small>${Math.round(+pv.soja || 0)}·${Math.round(+pv.gb || 0)}</small></td><td>${r ? `${Math.round(r.burg)} <small>${Math.round(r.soja)}·${Math.round(r.gb)}</small>` : '—'}</td><td>${r && d.dia < pj.cic.hoje ? tagE(err(r.burg, +pv.burg)) : '—'}</td></tr>`;
  }).join('');
  const ciclos = (S.proj || []).filter(p => p.id < pj.cic.ini).sort((a, b) => b.id.localeCompare(a.id)).slice(0, 4).map(p => {
    let a = 0, b = 0; Object.entries(p.dias || {}).forEach(([dia, x]) => { const r = pjRealDia(dia); if (r && !x.fechado) { a += +x.burg || 0; b += r.burg; } });
    return `<tr><td>semana de ${diaBR(p.id)}</td><td>${Math.round(a)}</td><td>${Math.round(b)}</td><td>${tagE(err(b, a))}</td></tr>`;
  }).join('');
  return `<div class="card pj-card"><h3 style="margin-top:0">${ic('compare_arrows')} Previsto x real</h3>
    <p class="sub" style="margin-top:0">Hambúrgueres (e discos soja·grão de bico). ${doc ? `O previsto é o guardado em ${dataBR(doc.em)}.` : 'O previsto deste ciclo se guarda na primeira abertura da base do sócio ou do gerente.'}</p>
    <div class="rk-tab-w"><table class="rk-tab pj-tab"><thead><tr><th>Dia</th><th>Previsto</th><th>Real</th><th>Erro</th></tr></thead><tbody>${linhas}${temR ? `<tr class="pj-sem"><td>Semana até ontem</td><td>${Math.round(sp)}</td><td>${Math.round(sr)}</td><td>${tagE(err(sr, sp))}</td></tr>` : ''}${ciclos}</tbody></table></div></div>`;
}
// 4.3 e 4.4: fatores e calendário (datas comerciais, dias fechados e campanhas), editáveis aqui
function telaFatores(pj) {
  const c = pjCal(); const fat = Object.values(pj.fat);
  const chip = (tipo, k, t) => `<span class="chip pj-cal">${esc(t)}<button class="bt-ic" data-a="pjCalTira" data-t="${tipo}" data-k="${k}" aria-label="Tirar">${ic('close')}</button></span>`;
  const dm = s => s ? diaBR(s) : '';
  return `<div class="card pj-card"><h3 style="margin-top:0">${ic('tune')} Fatores e calendário</h3>
    <div class="pj-fats">${fat.map(f => `<div class="pj-fat ${f.f != null ? 'on' : ''}"><b>${esc(f.nome)}</b><span>${f.f != null ? `${pjPct(f.f)}, medido em ${f.n} dia${f.n === 1 ? '' : 's'}` : f.n ? `${f.n} de ${PJ_FATOR_MIN} dias medidos (ainda não entra)` : 'sem dias medidos'}</span></div>`).join('')}</div>
    <p class="sub">Cada fator = real ÷ previsto nos dias com aquele contexto; entra com ${PJ_FATOR_MIN} dias ou mais, entre ${pjPct(PJ_FATOR_LIM[0])} e ${pjPct(PJ_FATOR_LIM[1])}. Dia fechado tem projeção zero e não mede fator.</p>
    <div class="pj-cal-l"><span class="sub">Datas comerciais</span>${c.datas.map((x, k) => chip('datas', k, dm(x.dia) + ' ' + x.nome)).join('') || '<span class="sub">nenhuma</span>'}</div>
    <div class="pj-cal-l"><span class="sub">Casa fechada</span>${c.fechados.map((x, k) => chip('fechados', k, dm(x.dia) + ' ' + x.nome)).join('') || '<span class="sub">nenhum</span>'}</div>
    <div class="pj-cal-l"><span class="sub">Campanhas</span>${c.campanhas.map((x, k) => chip('campanhas', k, dm(x.de) + (x.ate && x.ate !== x.de ? ' a ' + dm(x.ate) : '') + ' ' + x.nome)).join('') || '<span class="sub">nenhuma</span>'}</div>
    <div class="linha pj-cal-add"><select class="inp" data-f="pjCalTipo">${[['datas', 'Data comercial'], ['fechados', 'Casa fechada'], ['campanhas', 'Campanha']].map(([v, r]) => `<option value="${v}" ${(F.pjCalTipo || 'datas') === v ? 'selected' : ''}>${r}</option>`).join('')}</select><input class="inp" data-f="pjCalTxt" data-enter="pjCalAdd" placeholder="25/12 Natal · campanha: 10/12 a 14/12 Nome" value="${esc(F.pjCalTxt || '')}" autocomplete="off"><button class="bt" data-a="pjCalAdd">${ic('add')} Pôr</button></div></div>`;
}
function pjDiaDoTexto(s) { const m = /^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?$/.exec(s || ''); if (!m) return null; const hoje = diaComercial(agora()); let y = m[3] ? (+m[3] < 100 ? 2000 + +m[3] : +m[3]) : +hoje.slice(0, 4); let d = `${y}-${String(m[2]).padStart(2, '0')}-${String(m[1]).padStart(2, '0')}`; if (!m[3] && d < addDias(hoje, -60)) d = `${y + 1}${d.slice(4)}`; return d; }
A.pjCalAdd = () => {
  const tipo = F.pjCalTipo || 'datas'; const t = String(F.pjCalTxt || '').trim(); const m = /^(\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)(?:\s*(?:a|até|-)\s*(\d{1,2}\/\d{1,2}(?:\/\d{2,4})?))?\s*(.*)$/.exec(t);
  const de = m && pjDiaDoTexto(m[1]); if (!de) { toast('Escreva a data assim: 25/12 Natal'); return; }
  const ate = (m[2] && pjDiaDoTexto(m[2])) || de; const nome = (m[3] || '').trim() || (tipo === 'fechados' ? 'Casa fechada' : tipo === 'campanhas' ? 'Campanha' : 'Data comercial');
  const base = clone(pjCal()); F.pjCalTxt = '';
  return DB.mutate('listacfg', 'projecao', c => { c = Object.assign({}, base, c && (c.datas || c.fechados || c.campanhas) ? c : {}); c[tipo] = (c[tipo] || []).concat([tipo === 'campanhas' ? { de, ate, nome } : { dia: de, nome }]); c.em = agora(); c.por = quem(); return c; });
};
A.pjCalTira = dd => { const base = clone(pjCal()); const k = +dd.k; return DB.mutate('listacfg', 'projecao', c => { c = Object.assign({}, base, c && (c.datas || c.fechados || c.campanhas) ? c : {}); c[dd.t] = (c[dd.t] || []).filter((x, i) => i !== k); c.em = agora(); c.por = quem(); return c; }); };
const pjPrep = v => Math.ceil(v * (1 + PJ_FOLGA) - 1e-9); // o que preparar: média + folga, para cima
const pjMed = v => nBR(Math.round(v * 10) / 10);
function pjQtdTxt(x, f) { const q = x.qtd * (f || 1); if (!q) return ''; return x.un === 'un' ? Math.ceil(q) + ' un' : q >= 1000 ? nBR(q / 1000) + (x.un === 'ml' ? ' L' : ' kg') : Math.ceil(q) + ' ' + x.un; }
// v51 (JP, 13/12/2026): "um painel muito extenso; preciso de algo mais direto, visualmente mais forte, mais didático".
// Agora são três perguntas (quanto preparar, o que comprar, a previsão acertou) e, no alto, a lista de compras e tarefas
// do próximo dia. O que é detalhe abre no toque e o aparelho lembra o que ficou aberto.
const pjAberto = k => { const o = S.ui.pjAb || {}; return o[k] != null ? o[k] : k === 'compras' && pjDsem(diaComercial(agora())) === 2; }; // terça: o estoque já vem aberto
const pjBotao = (k, rot, n) => `<button class="pq-mais" data-a="pjAbre" data-c="${k}" aria-expanded="${pjAberto(k)}">${ic(pjAberto(k) ? 'expand_less' : 'expand_more')} ${rot}${n ? ` <span class="badge cinza">${n}</span>` : ''}</button>`;
A.pjAbre = d => { S.ui.pjAb = Object.assign({}, S.ui.pjAb, { [d.c]: !pjAberto(d.c) }); salvarUI(); render(); };
function pjListaTopo() {
  const hoje = lcDiaOperacao(), am = pcSomaDias(hoje, 1);
  const um = (dia, rot, forte) => {
    const d = pcDoc(dia); const tem = lcTem(d); if (!tem && !forte) return '';
    if (!tem) return `<div class="pl forte vazia"><div class="pl-t">${ic('shopping_cart')}<div><small>${rot}</small><b>${esc(pcRotuloDia(dia))}</b><span>Ainda sem lista de compras e tarefas</span></div></div><div class="pl-b"><button class="bt pri grande" data-a="lcColar" data-c="${dia}">${ic('content_paste')} Inserir a lista</button></div></div>`;
    const t = pcTotais(d), ta = d.tarefas || [], tf = ta.filter(x => x.feita).length; const pct = t.itens ? Math.round(t.pegos / t.itens * 100) : 0;
    const ab = (s, i, r) => d.chave ? `<button class="bt ${forte ? 'pri grande' : 'ton'}" data-a="abrirLink" data-c="${esc(pcLinkLista(dia, d.chave, s ? { s } : {}))}">${ic(i)} ${r}</button>` : `<button class="bt pri" data-a="lcLink" data-c="${dia}">${ic(i)} ${r}</button>`;
    return `<div class="pl ${forte ? 'forte' : ''}"><div class="pl-t">${ic('shopping_cart')}<div><small>${rot}</small><b>${esc(pcRotuloDia(dia))}</b><span>${t.pegos} de ${t.itens} compras · ${tf} de ${ta.length} tarefas · ~${RS(t.total)}</span></div></div>
      <div class="pl-bar"><i style="width:${pct}%"></i></div><div class="pl-b">${ab('', 'checklist', 'Abrir a lista')}${ta.length ? ab('tarefas', 'task_alt', 'Tarefas') : ''}<button class="bt" data-a="lcLink" data-c="${dia}">${ic('link')} Link</button></div></div>`;
  };
  return `<div class="pl-g">${um(am, 'Próximo dia', true)}${um(hoje, 'Hoje')}</div>`;
}
// previsto x real da semana até ontem: { pv, re, e, n }
function pjAcerto(pj) {
  const doc = (S.proj || []).find(p => p.id === pj.cic.ini); let pv = 0, re = 0, n = 0;
  pj.dias.forEach(d => { if (!d.real || d.dia >= pj.cic.hoje) return; const x = doc && doc.dias && doc.dias[d.dia] ? doc.dias[d.dia] : d.med; pv += +x.burg || 0; re += d.real.burg; n++; });
  return { pv: Math.round(pv), re: Math.round(re), n, e: pv > 0 ? Math.round((re - pv) / pv * 100) : null };
}
function telaProjecao() {
  assinarRank(); assinarFicha(); assinarPrecos(); assinarCompras(); assinarListaCfg(); assinarProjecao();
  if (S.rank === undefined) return pjListaTopo() + '<div class="card"><div class="sub">Carregando as vendas das noites…</div></div>';
  const pj = pjProjetar(); const { cic, dias } = pj;
  // abre no dia de hoje; com a casa fechada ou fora do ciclo, na próxima noite aberta
  const prox = dias.find(d => d.dia >= cic.hoje && !d.fechado); const padrao = prox ? prox.dia : 'semana';
  const sel = S.ui.pjDia === 'semana' || cic.dias.includes(S.ui.pjDia) ? S.ui.pjDia : padrao;
  const tot = dias.reduce((a, d) => pjSomaN(a, d.med, 1), pjVazio()); const dS = dias.find(d => d.dia === sel); const alvo = dS ? dS.med : tot;
  const soma = k => dias.reduce((s, d) => s + pjPrep(d.med[k]), 0); const soja = dS ? pjPrep(alvo.soja) : soma('soja'), gb = dS ? pjPrep(alvo.gb) : soma('gb');
  const nomeD = d => dsemDe(d); const mx = Math.max(1, ...dias.map(d => pjPrep(d.med.soja) + pjPrep(d.med.gb)));
  const rotS = dS ? (dS.dia === cic.hoje ? 'Hoje, ' : '') + nomeD(sel) + ' ' + diaBR(sel) : 'Semana toda';
  // por que este número, numa frase
  const pq = !dS ? `A soma das seis noites, de ${diaBR(cic.ini)} a ${diaBR(cic.dias[5])}.` : dS.fechado ? `Casa fechada: ${esc(dS.fechado.nome)}.`
    : (dS.mesmoDia ? `A média ${dS.base.length === 1 ? 'da última noite igual' : 'das últimas ' + dS.base.length + ' noites iguais'} (${esc(nomeD(sel))})` : 'Ainda sem noite igual registrada: a média das últimas noites') + `, com ${Math.round(PJ_FOLGA * 100)}% de folga${dS.usados.length ? ' e ' + esc(dS.usados.map(x => pjPct(x.f) + ' de ' + x.nome).join(', ')) : ''}.`;
  const real = dS && dS.real ? `<div class="pq-real">${ic(dS.dia < cic.hoje ? 'check_circle' : 'schedule')} ${dS.dia < cic.hoje ? 'Vendeu' : 'Saiu até agora'}: <b>${Math.round(dS.real.soja)}</b> de soja e <b>${Math.round(dS.real.gb)}</b> de grão de bico</div>` : '';
  const barras = `<div class="pq-sem">${dias.map(d => { const s = pjPrep(d.med.soja), g = pjPrep(d.med.gb); const h = v => Math.round(v / mx * 960) / 10;
    return `<button class="pq-d ${sel === d.dia ? 'on' : ''} ${d.dia === cic.hoje ? 'hoje' : ''} ${d.dia < cic.hoje ? 'passou' : ''}" data-a="pjDia" data-c="${d.dia}" aria-pressed="${sel === d.dia}"><span class="pq-tot">${d.fechado ? 'fechado' : s + g}</span><span class="pq-col">${d.fechado ? '' : `<i class="gb" style="height:${h(g)}%"></i><i class="soja" style="height:${h(s)}%"></i>`}</span><b>${esc(nomeD(d.dia))}</b><small>${d.dia === cic.hoje ? 'hoje' : diaBR(d.dia)}</small></button>`; }).join('')}
    <button class="pq-d tudo ${sel === 'semana' ? 'on' : ''}" data-a="pjDia" data-c="semana" aria-pressed="${sel === 'semana'}"><span class="pq-tot">${soma('soja') + soma('gb')}</span><span class="pq-col">${ic('date_range')}</span><b>semana</b><small>toda</small></button></div>`;
  const preps = Object.values(alvo.prep).filter(x => x.porc >= 0.5).sort((x, y) => y.porc - x.porc); const mp = Math.max(1, ...preps.map(x => pjPrep(x.porc))); const ab = pjAberto('preps');
  const fr = alvo.fritas; const temFr = ['P', 'M', 'G'].filter(k => fr[k] >= 0.5);
  const c1 = `<section class="card pq" style="--c:#188038;--cl:#e6f4ea"><div class="pq-cab"><span class="pq-n">1</span><div><h2>Quanto preparar?</h2><div class="sub">Estimativa, em discos por dia. Toque num dia.</div></div><span class="tag aviso">estimativa</span></div>
    ${barras}
    <div class="pq-hero"><div class="pq-dia">${esc(rotS)}</div><div class="pq-disc soja"><b>${soja}</b><span>discos de soja</span></div><div class="pq-disc gb"><b>${gb}</b><span>discos de grão de bico</span></div><div class="pq-disc bg"><b>${Math.round(alvo.burg)}</b><span>hambúrgueres esperados</span></div></div>
    <p class="pq-pq">${ic('lightbulb')} <span>${pq}</span></p>${real}
    ${preps.length || temFr.length ? `<div class="pq-sub">Molhos e preparos</div>${temFr.length ? `<div class="pq-fr">${ic('fastfood')} Fritas: ${temFr.map(k => `<b>${pjPrep(fr[k])}</b> ${k}`).join(' · ')}</div>` : ''}<div class="pq-preps">${preps.slice(0, ab ? 99 : 5).map(x => `<div><span>${esc(x.nome)}</span><span class="pq-pb"><i style="width:${Math.max(4, Math.round(pjPrep(x.porc) / mp * 100))}%"></i></span><b>${pjPrep(x.porc)} <small>porções${x.qtd ? ' · ~' + pjQtdTxt(x, 1 + PJ_FOLGA) : ''}</small></b></div>`).join('')}</div>${preps.length > 5 ? pjBotao('preps', ab ? 'Ver menos' : 'Ver todos os preparos', ab ? 0 : preps.length) : ''}` : ''}</section>`;
  const ac = pjAcerto(pj); const cor = ac.e == null ? '' : Math.abs(ac.e) <= 10 ? 'ok' : Math.abs(ac.e) <= 25 ? 'meio' : 'longe';
  const c3 = `<section class="card pq" style="--c:#1a73e8;--cl:#e8f0fe"><div class="pq-cab"><span class="pq-n">3</span><div><h2>A previsão acertou?</h2><div class="sub">Hambúrgueres, da quarta até ontem</div></div></div>
    ${ac.e == null ? '<p class="sub">A semana está começando: a comparação aparece depois da primeira noite.</p>' : `<div class="pq-ac ${cor}"><div><b>${ac.pv}</b><small>previsto</small></div>${ic('arrow_forward')}<div><b>${ac.re}</b><small>vendido</small></div><span class="pq-sel">${ac.e > 0 ? '+' : ''}${ac.e}%</span><p>${cor === 'ok' ? 'Na mosca: pode confiar nos números da semana.' : ac.e > 0 ? 'Está saindo mais que o previsto: prepare um pouco acima.' : 'Está saindo menos que o previsto: segure o preparo para não sobrar.'}</p></div>`}
    ${pjBotao('real', 'Dia a dia e semanas anteriores')}${pjAberto('real') ? `<div class="pq-det">${telaPrevistoReal(pj)}</div>` : ''}</section>`;
  const rota = telaRotaCeasa(); // aprende a rota mesmo fechada
  return `<div class="pj-pag pq-pag">${pjListaTopo()}${c1}${telaComprasSemana(pj)}${c3}
    <div class="card pq-extra">${pjBotao('fatores', 'Datas especiais, casa fechada e campanhas')}${pjAberto('fatores') ? `<div class="pq-det">${telaFatores(pj)}</div>` : ''}${rota ? pjBotao('rota', 'Rota do Ceasa na última compra') + (pjAberto('rota') ? `<div class="pq-det">${rota}</div>` : '') : ''}${pjBotao('listas', 'Todas as listas e preços do fiscal')}${pjAberto('listas') ? `<div class="pq-det">${telaCardLista()}</div>` : ''}</div></div>`;
}
A.pjDia = d => { S.ui.pjDia = d.c; salvarUI(); render(); };
// --- onde comprar (Parte 2.3, JP 09/12/2026): pelo custo-benefício das notas do fiscal. É oferta: JP decide (R1) ---
function pcDiasDe(data) { return data ? Math.floor((agora() - new Date(String(data).slice(0, 10) + 'T12:00:00').getTime()) / 86400000) : 9999; }
function pcGrupoDe(local) { return ((((PRECOS && PRECOS.locais) || []).find(l => l.nome === local)) || {}).grupo || ''; }
// a loja de mais compras nos últimos 60 dias (o fiscal manda n60 por loja; sem ele, vale a nota mais nova)
function pcCostuma(cat, soCeasa) {
  const ps = ((cat && cat.precos) || []).filter(p => pcDiasDe(p.data) <= 60 && (!soCeasa || pcGrupoDe(p.local) === 'Ceasa'));
  if (!ps.length) return null;
  return ps.slice().sort((a, b) => ((+b.n60 || 1) - (+a.n60 || 1)) || String(b.data).localeCompare(String(a.data)))[0].local;
}
// quanto a lista economiza se cada item com loja mais barata (10% ou mais, nota de até 30 dias) for comprado lá
function lcEconomia(d) {
  let v = 0, n = 0; const onde = {};
  ((d && d.locais) || []).forEach(l => (l.itens || []).forEach(i => { const p = pcPreco(i, l.nome); if (!p.barato || p.un == null) return; const q = p.q != null ? p.q : 1; const e = (p.un - p.barato.preco) * q; if (e <= 0.009) return; v += e; n++; onde[p.barato.local] = (onde[p.barato.local] || 0) + 1; }));
  const ex = Object.entries(onde).sort((a, b) => b[1] - a[1]).map(([lj, k]) => k + ' no ' + lcCurto(lj)).join(', ');
  return { v: r2(v), n, ex };
}
// --- a lista do Ceasa na ordem da rota (Parte 2.2): itens por loja, "Parada 1 · <loja>", os sem loja no fim ---
const lcBlocoCeasa = l => lcEhCeasa(l.nome) || lcEhCeasa(l.quem);
function lcLojaDoItem(i) { const r = (LC_ROTA.lojas || {})[pcChave(i.txt)]; if (r) return r; const L = pcLer(i.txt); return pcCostuma(pcAchar(L.nome, L.obs), true); }
function lcPorLoja(itens) {
  const ordem = LC_ROTA.ordem || []; const g = {};
  (itens || []).forEach(i => { const lj = lcLojaDoItem(i) || ''; (g[lj] = g[lj] || []).push(i); });
  const pos = lj => { const k = ordem.indexOf(lj); return k < 0 ? 999 : k; };
  const lojas = Object.keys(g).filter(Boolean).sort((a, b) => pos(a) - pos(b) || a.localeCompare(b));
  const out = lojas.map((lj, k) => ({ s: { id: 'loja-' + norm(lj).replace(/[^a-z0-9]+/g, '-'), nome: `Parada ${k + 1} · ${lj}`, ic: 'storefront', loja: lj }, itens: g[lj] }));
  if (g['']) out.push({ s: { id: 'loja-a-definir', nome: 'A definir', ic: 'help', loja: '' }, itens: g[''] });
  return out;
}
const lcGrupos = l => lcBlocoCeasa(l) ? lcPorLoja(l.itens) : pcPorSecao(l.itens);

// Rota do Ceasa (JP 09/12/2026: "observe as compras de hoje para entender onde compro cada coisa no Ceasa"): pela hora
// em que cada item foi marcado na lista, o sistema separa as paradas (mais de 8 minutos sem marcar = outra loja).
// Parte 2.1 (10/12/2026): cada parada recebe a loja pela nota do fiscal (precos.notas: loja, hora h e grupo g), da
// janela de 10 min antes a 20 min depois da parada, confirmada por um item em comum; sem nota na janela, vale a loja em
// que o fiscal achou o item naquele dia; sem isso, a que o sistema já aprendeu. O que se aprende fica em listacfg/secoes
// (ceasa: { lojas: { <item>: <loja> }, ordem, dia, em }) e põe a próxima lista do Ceasa na ordem da rota.
const PJ_PARADA_MIN = 8;
const pjMinDia = t => { const d = new Date(t); return d.getHours() * 60 + d.getMinutes(); };
const pjMinH = h => { const m = /^(\d{1,2}):(\d{2})/.exec(h || ''); return m ? +m[1] * 60 + +m[2] : null; };
// lojas em que o fiscal achou o item no dia: [{ loja, h, g }]
function pjLojasDoItem(txt, dia) {
  const L = pcLer(txt); const cat = pcAchar(L.nome, L.obs); const out = []; const notas = (PRECOS && PRECOS.notas) || [];
  const add = (loja) => { if (!loja || out.some(x => x.loja === loja)) return; const n = notas.find(x => x.d === dia && x.l === loja && x.h); out.push({ loja, h: n ? n.h : '', g: (n && n.g) || pcGrupoDe(loja) }); };
  if (cat) (cat.precos || []).forEach(p => { if (String(p.data).slice(0, 10) === dia) add(p.local); });
  const tk = pcTokens(L.nome).filter(w => !/^\d/.test(w));
  if (tk.length) notas.forEach(n => { if (n.d === dia && tk.every(w => pcTokens(n.n).includes(w))) add(n.l); });
  return out;
}
function rotaCeasa() {
  const ehC = l => /ceasa/i.test((l.quem || '') + ' ' + (l.nome || ''));
  const docs = (S.compras || []).filter(d => (d.locais || []).some(l => ehC(l) && (l.itens || []).some(i => i.feito && i.feito.em))).sort((a, b) => b.id.localeCompare(a.id));
  if (!docs.length) return null;
  const d = docs[0]; const its = [];
  d.locais.filter(ehC).forEach(l => (l.itens || []).forEach(i => { if (i.feito && i.feito.em) its.push({ t: i.feito.em, txt: i.txt, ok: true }); else if (i.falta && i.falta.em) its.push({ t: i.falta.em, txt: i.txt, ok: false }); }));
  its.sort((a, b) => a.t - b.t); const par = [];
  its.forEach(i => { const ult = par[par.length - 1]; if (!ult || i.t - ult.fim > PJ_PARADA_MIN * 60000) par.push({ ini: i.t, fim: i.t, itens: [i] }); else { ult.fim = i.t; ult.itens.push(i); } });
  const aprendeu = {}; const ordem = [];
  par.forEach(p => {
    const a = pjMinDia(p.ini) - 10, b = pjMinDia(p.fim) + 20; const conta = {};
    p.itens.forEach(i => {
      const k = pcChave(i.txt); const ls = pjLojasDoItem(i.txt, d.id);
      const naJanela = ls.filter(x => { const m = pjMinH(x.h); return m != null && m >= a && m <= b; }).sort((x, y) => (y.g === 'Ceasa') - (x.g === 'Ceasa'))[0];
      const doDia = ls.slice().sort((x, y) => (y.g === 'Ceasa') - (x.g === 'Ceasa'))[0];
      i.loja = (naJanela || doDia || {}).loja || (LC_ROTA.lojas || {})[k] || '';
      i.de = naJanela ? 'nota' : doDia ? 'item' : i.loja ? 'aprendido' : '';
      if (i.loja && i.ok && i.de !== 'aprendido' && k) aprendeu[k] = i.loja;
      if (i.loja) conta[i.loja] = (conta[i.loja] || 0) + 1;
    });
    p.lojas = Object.entries(conta).sort((x, y) => y[1] - x[1]).map(x => x[0]);
    p.lojas.forEach(lj => { if (!ordem.includes(lj)) ordem.push(lj); });
  });
  return { dia: d.id, paradas: par, total: its.length, aprendeu, ordem };
}
// grava o que a rota ensinou (uma vez por lista, pela base de quem tem acesso total), do jeito do lcAprender
let pjRotaSig = '';
function pjAprenderRota(r) {
  if (VIEW !== 'base' || !S.eu || !ACESSO_TOTAL.includes(S.eu.papel) || !PRECOS || !r.ordem.length) return;
  const sig = r.dia + '|' + Object.entries(r.aprendeu).sort().map(x => x.join(':')).join(',') + '|' + r.ordem.join(',');
  const velho = LC_ROTA || {}; const muda = velho.dia !== r.dia || Object.entries(r.aprendeu).some(([k, v]) => (velho.lojas || {})[k] !== v) || r.ordem.join(',') !== (velho.ordem || []).slice(0, r.ordem.length).join(',');
  if (!muda || sig === pjRotaSig) return; pjRotaSig = sig;
  setTimeout(() => DB.mutate('listacfg', 'secoes', c => {
    c = c || {}; const ce = c.ceasa || {}; const ordem = r.ordem.concat((ce.ordem || []).filter(x => !r.ordem.includes(x)));
    c.ceasa = { lojas: Object.assign({}, ce.lojas || {}, r.aprendeu), ordem, dia: r.dia, em: agora() }; return c;
  }), 0);
}
function telaRotaCeasa() {
  const r = rotaCeasa(); if (!r) return '';
  pjAprenderRota(r);
  const hh = t => new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const comLoja = r.paradas.filter(p => p.lojas.length).length;
  return `<div class="card pj-card"><h3 style="margin-top:0">${ic('route')} Rota do Ceasa · ${esc(pcRotuloDia(r.dia))}</h3>
    <p class="sub" style="margin-top:0">${r.paradas.length} paradas, lidas pela hora em que cada item foi marcado na lista (mais de ${PJ_PARADA_MIN} min sem marcar = outra loja). A loja vem das notas do fiscal (hora e item em comum)${comLoja < r.paradas.length ? `; ${r.paradas.length - comLoja} parada${r.paradas.length - comLoja === 1 ? '' : 's'} ainda sem loja` : ''}. A próxima lista do Ceasa já vem nesta ordem.</p>
    <div class="pj-rota">${r.paradas.map((p, k) => { const varias = p.lojas.length > 1;
      return `<div class="pj-parada"><div class="pj-parada-t"><span class="pj-num">${k + 1}</span><b>Parada ${k + 1}${p.lojas.length ? ' · ' + esc(p.lojas.join(' + ')) : ' · loja a definir'}</b><span class="sub">${hh(p.ini)}${p.fim - p.ini > 60000 ? ' a ' + hh(p.fim) : ''} · ${p.itens.length} ${p.itens.length === 1 ? 'item' : 'itens'}</span></div><div class="pj-parada-i">${p.itens.map(i => `<span class="${i.ok ? '' : 'falta'}">${esc(i.txt)}${varias && i.loja ? ` <small>(${esc(i.loja)})</small>` : ''}${i.ok ? '' : ' (faltou)'}</span>`).join('')}</div></div>`; }).join('')}</div></div>`;
}// ================= IA: Firebase AI Logic, API Gemini Developer, plano gratuito (JP, 25/11/2026) =================
// Lê fotos (quadro de compras, print do iFood, prancheta de consumo interno, recado de substituição) e escreve o resumo
// da noite. Sem chave no site: o acesso passa pelo App Check (Fraud Defense, chave de site pública abaixo), que só
// libera o domínio do sistema e o localhost. Plano gratuito do Firebase (Spark): cota diária limitada; no gratuito o
// Google pode usar o que é enviado para melhorar os produtos dele, então nome e telefone de cliente nunca vão para a IA.
// Modelos (página de modelos do Firebase AI Logic, 25/11/2026): para foto, o gemini-3.8-flash (melhor com letra à mão),
// com o gemini-3.5-flash-lite de reserva; para texto, o contrário.
const IA_SDK = '12.12.0';
const IA_SITE_KEY = '6Lfk8zEuAAAAAIQxsuz5BppzQVSzk001DH5tD1bt';
// v22 (27/11/2026): o gemini-3.8-flash ficava pendurado sem responder (o print do iFood "lia e não acontecia nada").
// Testado da base: gemini-3.5-flash-lite lê o print em ~4 s e o gemini-3.5-flash em ~7 s, os dois certos. Cada modelo
// agora tem prazo (IA_PRAZO); passou, tenta o seguinte.
const IA_MODELOS = { foto: ['gemini-3.5-flash', 'gemini-3.5-flash-lite'], print: ['gemini-3.5-flash-lite', 'gemini-3.5-flash'], texto: ['gemini-3.5-flash-lite', 'gemini-3.5-flash'] };
const IA_PRAZO = 25000;
let IA = null;
async function iaPronta() {
  if (IA) return IA;
  if (!window.FIREBASE_CONFIG) throw new Error('a IA só funciona com a nuvem ligada');
  const b = `https://www.gstatic.com/firebasejs/${IA_SDK}/`;
  const [ap, ac, ai] = await Promise.all([import(b + 'firebase-app.js'), import(b + 'firebase-app-check.js'), import(b + 'firebase-ai.js')]);
  const app = ap.initializeApp(window.FIREBASE_CONFIG, 'seu-trem-ia');
  ac.initializeAppCheck(app, { provider: new ac.ReCaptchaEnterpriseProvider(IA_SITE_KEY), isTokenAutoRefreshEnabled: true });
  IA = { ai, inst: ai.getAI(app, { backend: new ai.GoogleAIBackend() }) };
  return IA;
}
// tipo: 'foto' ou 'texto' · partes: [texto, imagem…] · json: resposta em JSON
async function iaPerguntar(tipo, partes, json) {
  const { ai, inst } = await iaPronta(); let ultimo = null;
  for (const m of IA_MODELOS[tipo]) {
    try {
      const model = ai.getGenerativeModel(inst, Object.assign({ model: m }, json ? { generationConfig: { responseMimeType: 'application/json' } } : {}));
      const r = await Promise.race([model.generateContent(partes), new Promise((_, erro) => setTimeout(() => erro(new Error(m + ' passou de ' + IA_PRAZO / 1000 + ' s')), IA_PRAZO))]); const t = String(r.response.text() || '').trim();
      if (!json) return t;
      return JSON.parse(t.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, ''));
    } catch (e) { ultimo = e; console.warn('IA (' + m + '):', e); }
  }
  throw ultimo || new Error('IA sem resposta');
}
// Foto reduzida para no máximo 1800 px, em JPEG (mais rápida e cabe na cota)
async function iaImagem(arquivo) {
  const img = await new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = erro; i.src = URL.createObjectURL(arquivo); });
  const k = Math.min(1, 1800 / Math.max(img.width, img.height)); const cv = document.createElement('canvas'); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
  cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
  return { inlineData: { data: cv.toDataURL('image/jpeg', 0.85).split(',')[1], mimeType: 'image/jpeg' } };
}
const IA_CASA = 'Contexto: Seu Trem, restaurante 100% vegano em Belo Horizonte (burguers, aperitivos, quesadillas, bebidas). ';
// 1. Quadro de compras e tarefas da cozinha
async function iaLerQuadro(arquivo) {
  return iaPerguntar('foto', [IA_CASA + 'A foto é do quadro de compras e tarefas da cozinha, escrito à mão durante a noite. Transcreva com fidelidade, uma coisa por linha, sem inventar nada. Mantenha as quantidades como estão escritas (2x, 3kg, 200(3), 15R$). Quando um grupo de itens tiver o nome de um mercado ou local como título, escreva antes dele a linha "> Nome do local". O que for tarefa (algo a fazer, não a comprar) vai no fim, depois da linha "- TAREFAS", uma por linha. Ignore o título do quadro, desenhos e o que estiver riscado. Palavra que não der para ler: escreva [?]. Responda só com as linhas, sem comentário.', await iaImagem(arquivo)], false);
}
// 2. Print do pedido no Gestor de Pedidos do iFood: devolve no formato que lerIfood já entende
async function iaLerIfood(arquivo) {
  return iaPerguntar('print', [IA_CASA + 'A imagem é a captura de tela de um pedido no Gestor de Pedidos do iFood. Transcreva só o pedido, exatamente neste formato, sem comentário:\nlinha 1: o número do pedido (só os dígitos); se a loja for "Seu Trem Lado B", acrescente " Lado B"\nlinha 2: Feito às HH:MM\nlinha 3: Cliente: <primeiro nome do cliente como está na tela>\nlinha 4: Entrega prevista: HH:MM (a previsão de entrega ou o horário limite que aparece na tela; se não houver, escreva "Entrega prevista: -")\nlinha 5: Entrega: <uma destas três palavras: "solicitar" se a loja precisa pedir o entregador (botão ou aviso para solicitar/chamar entregador), "automatica" se o iFood já busca ou já designou o entregador sozinho, "retirada" se o cliente vai retirar na loja; "-" se não der para saber>\nlinha 6: Itens no pedido\nem seguida, cada item como "<quantidade>x <nome do item como está na tela>" e, logo abaixo dele, cada complemento ou adicional em uma linha começando com "- " e cada observação do item com "- Obs: "; bebida que vem como complemento do lanche (ex.: refrigerante) também numa linha "- " com o sabor e o tamanho como estão na tela (ex.: "- 1 Coca Cola Zero 200ml")\nlinha final: Subtotal\nNão inclua preços, taxas, endereço, telefone, CPF, sachês (catchup, mostarda, maionese) nem o pedido de talheres ou descartáveis.', await iaImagem(arquivo)], false);
}
// 3. Prancheta de consumo interno ou recado de substituição: devolve os lançamentos
async function iaLerConsumo(arquivo) {
  const r = await iaPerguntar('foto', [IA_CASA + 'A foto é da prancheta de consumo interno e perdas da cozinha ou de um recado de substituição de pedido, escritos à mão. Liste cada lançamento. Tipos possíveis: ' + CI_TIPOS.map(([t, s]) => t + ' (' + s + ')').join('; ') + '. Para quem: Sócio, Equipe, Freela ou Cliente (vazio se não der para saber). No recado de substituição, o que foi no lugar e o bônus prometido para o próximo pedido são Bonificação para Cliente, com o número do pedido. Não invente: o que não estiver escrito fica vazio. Responda em JSON: {"lancamentos":[{"item":"","qtd":1,"tipo":"","para":"","nome":"","motivo":"","pedido":""}]}', await iaImagem(arquivo)], true);
  return (r && Array.isArray(r.lancamentos) ? r.lancamentos : []).filter(x => x && x.item);
}

// ================= conversa com o fiscal, toda semana (JP, 25/11/2026) =================
// Ida (fiscal → sistema): o fiscal gera "Relatório do fiscal para o sistema - <data>.json" (relatorio_para_sistema.ps1,
// pasta _fonte do fiscal) e o sócio importa aqui. O que entra: os preços das compras por local (sobrescreve
// precos/main: é a régua do previsto das listas), o preço de compra dos insumos da ficha técnica (custo e CMV; cada
// troca aparece para conferir antes) e as taxas dos meios de pagamento (guardadas em config.fiscal).
// Volta (sistema → fiscal): "Relatório do sistema para o fiscal" da semana (aba Noite), com vendas, pagamentos,
// descontos, consumo interno, conferências do caixa, listas de compras e o resumo da ficha técnica.
// Os dois formatos estão descritos no dossiê do ST - Fiscal e controle financeiro e se refinam semana a semana.
// A lógica que casa os preços com os insumos e monta a semana mora em conversa-fiscal.js, o mesmo arquivo que o
// script de terça do fiscal usa (conversa_semanal.js): os dois lados fazem a mesma conta.
const CF = window.ConversaFiscal;
const FISCAL_TIPO = CF.FISCAL_TIPO, SISTEMA_TIPO = CF.SISTEMA_TIPO;
const insumoPeloFiscal = (ins, doc) => CF.insumoPeloFiscal(ins, doc);
function trocasInsumos(doc) {
  const fa = fichaAtual(); const m = insMapa(fa);
  return CF.trocasDoFiscal(fa.insumos, doc).map(x => Object.assign(x, { antes: custoUn(x.ins, m) }));
}
const porUn = (ins, cu) => cu == null ? '—' : ins.un === 'un' ? R(cu) + '/un' : R(cu * 1000) + (ins.un === 'ml' ? '/L' : '/kg');
A.fiscalImportar = () => {
  if (!S.eu || !SOCIOS.includes(S.eu.papel)) { toast('Importar o relatório do fiscal pede código de sócio'); return; }
  assinarFicha(); F.fiDoc = null; F.fiErro = ''; F.fiMarca = {};
  abrirModal({ largo: true, render() {
      const d = F.fiDoc; const fis = cfg().fiscal || {};
      let h = `<div class="entre"><h2>${ic('move_to_inbox')} Importar o relatório do fiscal</h2><button class="bt-ic" data-a="fecharModal">${ic('close')}</button></div>
        <p class="sub">Toda semana o fiscal gera o arquivo <b>Relatório do fiscal para o sistema - &lt;data&gt;.json</b> (pasta do fiscal, "Relatórios para o sistema"). Ele traz a régua dos preços das compras, o preço de compra dos insumos da ficha técnica e as taxas. ${fis.importadoEm ? `Última importação: ${dataBR(fis.importadoEm)} ${hora(fis.importadoEm)}, por ${esc(fis.por || '')}, relatório de ${dataBR(fis.geradoEm)}.` : 'Ainda não houve importação.'}</p>
        <label class="bt pri">${ic('upload_file')} Escolher o arquivo<input type="file" accept=".json,application/json" data-ch="fiscalArquivo" style="display:none"></label>${F.fiErro ? `<p class="sub" style="color:var(--vermelho)">${esc(F.fiErro)}</p>` : ''}`;
      if (!d) return h;
      const pr = d.precos || {}; const comNota = (pr.itens || []).filter(x => (x.precos || []).length).length; const tr = trocasInsumos(pr); const muda = tr.filter(x => x.compra && !x.igual);
      h += `<div class="kpis" style="margin-top:12px"><div class="kpi"><div class="v">${comNota}/${(pr.itens || []).length}</div><div class="l">itens com preço de nota</div></div><div class="kpi"><div class="v">${(pr.locais || []).length}</div><div class="l">locais</div></div><div class="kpi"><div class="v">${pcDM(pr.ultimaNota)}</div><div class="l">última nota lida</div></div><div class="kpi"><div class="v">${muda.length}</div><div class="l">insumos com preço novo</div></div></div>
        <p class="sub">Relatório gerado em ${dataBR(d.geradoEm)} ${hora(d.geradoEm)}${d.periodo ? ', semana de ' + pcDM(d.periodo.de) + ' a ' + pcDM(d.periodo.ate) : ''}. ${PRECOS && PRECOS.geradoEm ? 'Preços de agora na base: de ' + dataBR(PRECOS.geradoEm) + '.' : 'A base ainda não tem preços do fiscal.'}</p>
        <div class="secao-t">1 · Preços das compras <span class="tag ok">substitui</span></div><p class="sub" style="margin-top:0">A régua do previsto das listas de compras: último preço de cada item em cada local, índice das notas e a precisão do previsto.</p>
        <div class="secao-t">2 · Insumos da ficha técnica <span class="tag aviso">confira</span></div>
        ${tr.length ? `<div style="overflow-x:auto"><table class="tab"><tr><th></th><th>Insumo</th><th>Do fiscal</th><th class="n">Antes</th><th class="n">Agora</th></tr>${tr.map(x => { const k = x.ins.id; const pode = x.compra && !x.igual; const on = pode && F.fiMarca[k] !== false;
          return `<tr style="${pode ? '' : 'opacity:.6'}"><td>${pode ? `<input type="checkbox" data-ch="fiMarca" data-k="${esc(k)}" ${on ? 'checked' : ''}>` : ''}</td><td>${esc(x.ins.nome)}</td><td class="sub">${esc(x.cat.nome)}${x.p ? ' · ' + esc(x.p.local) + ' ' + pcDM(x.p.data) : ''}${x.sem ? ' · ' + esc(x.sem) : ''}</td><td class="n">${porUn(x.ins, x.antes)}</td><td class="n">${x.compra ? (x.igual ? '<span class="sub">igual</span>' : `<b>${porUn(x.ins, x.depois)}</b>${x.antes ? ` <span class="tag ${x.depois > x.antes * 1.05 ? 'ifood' : x.depois < x.antes * 0.95 ? 'ok' : 'cinza'}">${x.depois > x.antes ? '+' : ''}${nBR(Math.round((x.depois / x.antes - 1) * 1000) / 10, '%')}</span>` : ''}`) : '—'}</td></tr>`; }).join('')}</table></div>` : '<p class="sub">Nenhum insumo da ficha bate com o catálogo do fiscal ainda.</p>'}
        <p class="sub">Os preparos da casa seguem pela receita. Insumo que o fiscal não acha fica como está: o catálogo do fiscal cresce a cada fechamento.</p>
        ${d.taxas ? `<div class="secao-t">3 · Taxas <span class="tag ok">substitui</span></div><p class="sub" style="margin-top:0">${Object.entries(d.taxas).map(([k, v]) => esc(k) + ' ' + (typeof v === 'number' ? nBR(v, '%') : esc(JSON.stringify(v)))).join(' · ')}</p>` : ''}
        ${(d.avisos || []).length ? `<div class="secao-t">Recados do fiscal</div><ul class="sub">${d.avisos.map(a => `<li>${esc(a)}</li>`).join('')}</ul>` : ''}
        <div class="linha" style="margin-top:12px"><span style="flex:1"></span><button class="bt" data-a="fecharModal">Cancelar</button><button class="bt pri" data-a="ok">${ic('download_done')} Importar</button></div>`;
      return h; },
    async ok() {
      const d = F.fiDoc; if (!d) return; const pr = d.precos || {}; const tr = trocasInsumos(pr).filter(x => x.compra && !x.igual && F.fiMarca[x.ins.id] !== false);
      const loja = LOJA; const precos = Object.assign({}, pr, { importadoEm: agora(), importadoPor: quem() });
      await DB.set('precos', 'main', precos);
      if (tr.length) await salvarFicha(fa => { tr.forEach(x => { const i = fa.insumos.find(y => y.id === x.ins.id); if (i) CF.aplicarTroca(i, x, agora()); }); }, 'importou do fiscal o preço de ' + tr.length + ' insumo(s)');
      await DB.mutate('config', 'main', c => { if (!c) return undefined; c.fiscal = { importadoEm: agora(), por: quem(), geradoEm: d.geradoEm || null, periodo: d.periodo || null, taxas: d.taxas || (c.fiscal || {}).taxas || null, itens: (pr.itens || []).length, insumos: tr.length };
        c.logLoja = [{ t: agora(), quem: quem(), o: `importou o relatório do fiscal de ${dataBR(d.geradoEm)} (preços das compras e ${tr.length} insumo(s))` }].concat(c.logLoja || []).slice(0, 100); return c; });
      fecharModal(); toast('Relatório do fiscal importado na loja ' + loja);
    } });
};
CH.fiscalArquivo = el => { const f = el.files && el.files[0]; if (!f) return; const rd = new FileReader();
  rd.onload = () => { try { const d = JSON.parse(rd.result); if (d.tipo !== FISCAL_TIPO || !d.precos) throw new Error('não é um relatório do fiscal para o sistema'); F.fiDoc = d; F.fiErro = ''; } catch (e) { F.fiDoc = null; F.fiErro = 'Arquivo não lido: ' + e.message; } pintarModal(); };
  rd.readAsText(f, 'utf-8'); };
CH.fiMarca = (el, dd) => { F.fiMarca[dd.k] = el.checked; };
function fiscalLinha() {
  const fis = cfg().fiscal || {}; const dias = fis.importadoEm ? Math.floor((agora() - fis.importadoEm) / 86400000) : null;
  return `<div class="fis-linha ${dias == null || dias > 8 ? 'velho' : ''}">${ic('sync_alt')} <span>${fis.importadoEm ? `Fiscal importado em ${dataBR(fis.importadoEm)}${dias > 8 ? ` · há ${dias} dias: importe o desta semana` : ''}` : 'O relatório do fiscal ainda não foi importado'}</span><button class="bt" data-a="fiscalImportar">${ic('move_to_inbox')} Importar relatório do fiscal</button></div>`;
}
// --- volta: o relatório da semana para o fiscal ---
function lerUmaVez(c, filtro) { return new Promise(ok => { let off = null, feito = false; off = DB.listen(c, a => { if (feito) return; feito = true; ok(a); setTimeout(() => { if (off) off(); }, 0); }, filtro); }); }
const semanaPassada = () => CF.semanaPassada(agora());
A.fiscalExportar = () => {
  const s = semanaPassada(); F.feDe = F.feDe || s.de; F.feAte = F.feAte || s.ate;
  abrirModal({ render: () => `<div class="entre"><h2>${ic('outbox')} Relatório do sistema para o fiscal</h2><button class="bt-ic" data-a="fecharModal">${ic('close')}</button></div>
      <p class="sub">Toda terça, a semana de quarta a segunda: vendas com itens e pagamentos, descontos, 10%, cancelamentos, consumo interno e perdas, conferências do caixa, as listas de compras (previsto, gasto real, o que faltou), o resumo da ficha técnica e o pedido do que o sistema precisa receber do fiscal. Salve o arquivo na pasta do fiscal, em "Relatórios do sistema".</p>
      <div class="linha"><div class="campo" style="flex:1"><label for="feDe">De (dia da operação)</label><input id="feDe" class="inp" type="date" data-f="feDe" value="${esc(F.feDe)}"></div><div class="campo" style="flex:1"><label for="feAte">Até</label><input id="feAte" class="inp" type="date" data-f="feAte" value="${esc(F.feAte)}"></div></div>
      <div class="linha"><span style="flex:1"></span><button class="bt" data-a="fecharModal">Cancelar</button><button class="bt pri" data-a="ok">${ic('download')} Gerar o arquivo</button></div>`,
    async ok() { if (!F.feDe || !F.feAte || F.feDe > F.feAte) { toast('Confira as datas'); return; } toast('Juntando a semana…'); const d = await relatorioParaFiscal(F.feDe, F.feAte);
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(d, null, 1)], { type: 'application/json' })); a.download = `Relatório do sistema para o fiscal - ${F.feDe} a ${F.feAte}.json`; a.click();
      await DB.mutate('config', 'main', c => { if (!c) return undefined; c.fiscalEnvio = { em: agora(), por: quem(), de: F.feDe, ate: F.feAte }; c.logLoja = [{ t: agora(), quem: quem(), o: `gerou o relatório do sistema para o fiscal (${pcDM(F.feDe)} a ${pcDM(F.feAte)})` }].concat(c.logLoja || []).slice(0, 100); return c; });
      fecharModal(); toast(`${d.resumo.vendas} vendas, ${d.resumo.noites} noites: arquivo baixado`); } });
};
// Junta os dados da semana na base e monta o relatório com a mesma função do script de terça (conversa-fiscal.js)
async function relatorioParaFiscal(de, ate) {
  const noites = CF.noitesDoPeriodo(cfg(), de, ate);
  const vendas = [], consumo = [], conferencias = [];
  for (const n of noites) {
    (await lerUmaVez('vendas', ['noiteId', n.id])).forEach(v => vendas.push(v));
    (await lerUmaVez('consumo', ['noiteId', n.id])).forEach(x => consumo.push(x));
    const cf = await DB.get('conferencias', n.id); if (cf) conferencias.push(cf);
  }
  const compras = (await lerUmaVez('compras')).filter(x => x.id >= de && x.id <= pcSomaDias(ate, 1));
  const fichas = await DB.get('fichas', 'main');
  // ETAPA 4: com os preços e as seções que JP ajustou, o arquivo diz ao fiscal o que falta mandar
  const precos = await DB.get('precos', 'main'); const sec = await DB.get('listacfg', 'secoes');
  const projecao = await DB.get("projecoes", de);
  return CF.montarRelatorioSistema({ loja: LOJA, de, ate, noites, vendas, consumo, conferencias, compras, fichas, projecao, insumos: fichaAtual().insumos, precos, secoes: (sec && sec.mapa) || {}, geradoEm: agora(), geradoPor: quem() });
}

// ================= telas =================
const TELAS = {};
TELAS.lista = telaListaPronta;
TELAS.escala = telaEscala; // v51: a escala de cada pessoa, pelo link
TELAS.inicio = () => telaPortal(); // v53: as duas caixas, Operação e Gestão

// ================= jornada da noite (v20, JP 26/11/2026; v43, JP 10/12/2026: trilha viva) =================
// A noite em 5 etapas que recomeçam no dia seguinte (o mesmo desenho de ciclo dos fluxos de trabalho).
const JORNADA = [
  { ic: 'power_settings_new', cor: '#1a73e8', t: 'Ligar a casa', s: 'o sistema acordado antes do primeiro cliente', pq: 'Uma noite nova por dia comercial: é ela que separa o relatório, o caixa e a projeção de cada dia.', itens: [
    ['base', 'Chegar e abrir a base no computador'],
    ['noite', 'Iniciar a noite de hoje (link novo dos garçons, TV limpa)'],
    ['versao', 'Todos os aparelhos na versão do dia: se aparecer "Saiu uma versão nova", tocar Atualizar'],
    ['coz', 'Abrir o painel da cozinha no computador e no celular da cozinha'],
    ['garcom', 'Abrir o painel do garçom nos celulares e cadastrar os garçons e freelas do dia'],
    ['wabiz', 'Deixar o computador logado no WhatsApp Business da casa (31 99309-6150): a conta e o delivery saem dele'],
    ['ifood', 'Abrir o gestor do iFood no computador'],
    ['pixwa', 'Conferir a chave PIX e o WhatsApp da casa em Equipe e loja']] },
  { ic: 'storefront', cor: '#188038', t: 'Preparar o salão', s: 'o que se toca com a mão', pq: 'O material físico pronto deixa a equipe livre para atender: ninguém procura prancheta com cliente esperando.', itens: [
    ['prRua', 'Prancheta das mesas da rua'], ['prDentro', 'Prancheta das mesas de dentro'], ['prDeliv', 'Prancheta do controle do delivery'],
    ['prCoz', 'Pranchetas da chapa e da fritura (em breve, tablets ligados à tela de preparo)'],
    ['plaq', 'Plaquinha com o QR da conta em todas as mesas'],
    ['maq', 'Maquininha carregada'], ['troco', 'Troco no caixa'],
    ['compras', 'Compras do dia conferidas: o que não tinha está avisado na lista']] },
  { ic: 'science', cor: '#9334e6', t: 'Produzir no tamanho certo', s: 'a projeção diz quanto, o teste diz que funciona', pq: 'Preparar pela média das últimas semanas (+15%) é o que faz sobrar pouco e não faltar.', itens: [
    ['proj', 'Conferir a projeção de hoje e preparar a soja e o grão de bico'],
    ['teste', 'Modo de teste: abrir 3 mesas e ver todas as telas funcionando (garçom, cozinha, bebidas)'],
    ['som', 'Som do bip ligado e tela sempre acesa na TV da cozinha'],
    ['abertura', 'Abertura do front ou do back, conforme a função do dia: conferir o material físico e executar']] },
  { ic: 'room_service', cor: '#e8710a', t: 'Servir e registrar', s: 'nada se produz nem se cobra fora do sistema', pq: 'Tudo o que sai, sai pela tela: assim o relatório da noite serve para as notas, o caixa e o ranking.', itens: [
    ['leva', 'Cozinha na ordem da tela: ADICIONAR o que chega, marcar item a item e espiar a Próxima leva (o que ainda não coube na TV)'],
    ['segurar', 'Drink agora, comida depois: "segurar" no prato e "Liberar agora" quando a mesa pedir'],
    ['pixfoto', 'Todo PIX da mesa com a foto do comprovante (botão embaixo do QR)'],
    ['divide', 'Conta dividida pelo Receber: a parte da vez já vem pronta; duas formas, cada uma com o seu valor'],
    ['consumo', 'Consumo interno e perdas sempre em dia (prancheta ou na hora, quando alguém avisar)']] },
  { ic: 'dark_mode', cor: '#202124', t: 'Fechar e aprender', s: 'o fechamento de hoje é a projeção de amanhã', pq: 'Cada noite fechada vira o ranking do dia, e é dele que sai quanto preparar na próxima semana.', itens: [
    ['mesas', 'Todas as mesas e comandas fechadas'],
    ['virar', 'Nenhuma venda de outro dia nesta noite (sem o aviso "Vire a noite")'],
    ['relat', 'Escrever como foi a noite, na aba Noite'],
    ['caixa', 'Fechar o caixa: PIX no extrato, maquininha e dinheiro de cada garçom'],
    ['notas', 'Lançar as notas e exportar a conversa do fiscal para o fechamento'],
    ['areas', 'Conferir o fechamento das áreas (material físico) e executar'],
    ['carregar', 'Celulares e maquininha para carregar'],
    ['fim', 'Encerrar o expediente']] }
];
// v53 (JP, 16/12/2026): a Jornada deixou de ser uma lista para marcar e virou um padrão da casa, em Gestão > Fluxos de trabalho.
// Aqui fica só a leitura: as 5 etapas, o porquê de cada uma e os passos.
function textoJornada() {
  return JORNADA.map((e, i) => `<div class="card ge-jor" style="--c:${e.cor}"><h3>${ic(e.ic)} ${i + 1} · ${esc(e.t)}</h3><p class="sub">${esc(e.s)}</p><p>${esc(e.pq)}</p><ul class="ge-l">${e.itens.map(x => `<li>${esc(x[1])}</li>`).join('')}</ul></div>`).join('');
}

TELAS.base = () => {
  if (S.cfg === undefined) return '<div class="carregando">Carregando…</div>';
  if (!S.cfg) return telaConfigInicial();
  // No celular, a base completa é só para o sócio (JP, 23/11/2026)
  if (!MUNDO) return telaPortal(); // v53: primeiro as duas caixas
  if (MUNDO === 'gestao') return telaGestao();
  const volta = `<button class="bt txt" data-a="mundo" data-c="">${ic('arrow_back')} Voltar</button>`;
  if (!S.eu) return telaLogin('Operação', CELULAR ? SOCIOS : ACESSO_TOTAL, (CELULAR ? '<p class="sub" style="color:var(--azul-esc)">No celular, a base completa abre só com código de sócio.</p>' : '') + volta);
  if (CELULAR && !SOCIOS.includes(S.eu.papel)) return `<div class="pag-estreita" style="padding-top:48px"><div class="card plano" style="text-align:center"><h1>${ic('smartphone')} Base no celular: só sócio</h1><p class="sub">Use a base no computador ou o app do garçom pelo link da noite.</p><button class="bt" data-a="sair">${ic('logout')} Trocar de pessoa</button> ${volta}</div></div>`;
  assinarFicha(); if (FICHA_DB && FICHA_DB.resumoPendente && !resumoRefeito && ACESSO_TOTAL.includes(S.eu.papel)) { resumoRefeito = true; salvarFicha(f => { delete f.resumoPendente; }, 'resumo recalculado depois da importação do fiscal'); }
  rankEmDia(); // ETAPA 3B: nenhuma noite sem registro (monta, uma vez por sessão, as noites fechadas sem ranking)
  if (S.ui.aba === 'bebidas') S.ui.aba = 'areas'; // a aba Bebidas virou Áreas (v24)
  // v53: na Operação só o que se usa com a loja aberta; projeção, cardápio, ficha, equipe e a Jornada moram na Gestão (17-z)
  const aba = ['mesas', 'cozinha', 'areas', 'whatsapp', 'ifood', 'noite'].includes(S.ui.aba) ? S.ui.aba : 'mesas'; S.ui.aba = aba;
  const nPg = pedidosDaTrilha().filter(d => ['frete', 'pagamento'].includes(colunaPedido(d))).length;
  const abas = [['mesas', 'table_restaurant', 'Mesas ao vivo'], ['cozinha', 'skillet', 'Cozinha'], ['areas', 'dashboard', 'Áreas', filaDe('bar').length + despachoLista().length], ['whatsapp', 'chat', 'WhatsApp do dia', nPg], ['ifood', 'delivery_dining', 'iFood'], ['noite', 'dark_mode', 'Noite']];
  let corpo;
  if (aba !== 'noite') assinarConsumo(noiteId());
  if (aba === 'mesas') corpo = S.ui.mesa ? `<div class="pag-estreita" style="padding:0">${S.ui.mesa === CI_ID ? telaConsumo() : telaMesa(S.ui.mesa)}</div>` : `<div class="entre"><h2>Mesas ao vivo</h2><button class="bt" data-a="faltaAbrir">${ic('production_quantity_limits')} Acabou um item</button></div>` + telaSlots();
  else if (aba === 'cozinha') { const fc = faixaContas(); return topoBase(abas, aba) + (fc ? `<div class="pag" style="padding-bottom:0">${fc}</div>` : '') + `<div class="tv" style="min-height:0">${telaFilaCozinha(true)}</div>`; }
  // Bebidas na base (JP, 24/11/2026): a mesma fila do bar do app do garçom, para o sócio ver e ajudar a preparar
  // Áreas (v24): bebidas (a mesma fila do app do garçom), frituras e despachante, cada um no seu painel
  else if (aba === 'areas') corpo = telaAreas();
  else if (aba === 'whatsapp') corpo = telaWhatsApp();
  else if (aba === 'ifood') corpo = `<div class="pag-estreita" style="padding:0;max-width:760px">${telaIfood()}</div>`;
  else if (aba === 'noite') { S.ui.noiteVer = noiteDoRelatorio(); // na Operação, sempre a noite de agora (as antigas se veem em Gestão > Relatórios)
    assinarVendas(S.ui.noiteVer); assinarConf(S.ui.noiteVer); assinarConsumo(S.ui.noiteVer); corpo = telaNoite(); }
  return topoBase(abas, aba) + `<div class="pag">${faixaNoite()}${faixaContas()}${corpo}</div>`;
};
// v39 (JP, 05/12/2026): "prefiro um menu com 3 listrinhas no canto superior; ao clicar abre uma aba lateral com todas as
// categorias, para ampliar a tela sem perder os menus". Vale na base do computador e do celular, em todas as abas.
function topoBase(abas, aba) {
  const atual = abas.find(x => x[0] === aba) || abas[0]; const somaB = abas.reduce((s, x) => s + (x[3] || 0), 0);
  const lat = S.ui.menuLat ? `<div class="menu-fundo" data-a="menuLat"></div><aside class="menu-lat" role="navigation" aria-label="Menu da base">
      <div class="ml-topo"><span class="logo">ST</span><b>${esc(NOME_CURTO)}</b><span class="esp" style="flex:1"></span><button class="bt-ic" data-a="menuLat" aria-label="Fechar o menu">${ic('close')}</button></div>
      ${abas.map(([k, i, l, b]) => `<button class="ml-item ${k === aba ? 'on' : ''}" data-a="aba" data-c="${k}">${ic(i)}<span>${l}</span>${b ? `<span class="badge">${b}</span>` : ''}</button>`).join('')}
      <div class="ml-grupo">App do Seu Trem</div><button class="ml-item" data-a="mundo" data-c="">${ic('apps')}<span>Operação ou Gestão</span></button>
      <div class="ml-pe">${ic('account_circle')} ${esc(S.eu.nome)}</div></aside>` : '';
  return `<div class="topo"><button class="bt-ic menu-bt" data-a="menuLat" aria-label="Abrir o menu" title="Menu">${ic('menu')}${somaB && !S.ui.menuLat ? `<span class="badge">${somaB}</span>` : ''}</button><button class="marca marca-bt" data-a="mundo" data-c="" title="Operação ou Gestão" aria-label="Voltar às duas caixas"><span class="logo">ST</span><b class="longo">Operação</b></button>
    <div class="aba-atual">${ic(atual[1])} <span>${atual[2]}</span></div>
    <span class="esp"></span>${chipNoite()}${pilulaRede()}${MODO_TESTE ? '' : `<button class="bt bt-teste" data-a="modoTeste" title="Modo de teste (código de sócio)">${ic('science')}<span>Modo de teste</span></button>`}<span class="quem">${ic('account_circle')} <span class="longo">${esc(S.eu.nome)}</span> <button class="bt-ic" data-a="sair" title="Trocar de pessoa">${ic('logout')}</button></span></div>${lat}`;
}
A.menuLat = () => { S.ui.menuLat = !S.ui.menuLat; render(); };

TELAS.garcom = () => {
  if (S.cfg === undefined) return '<div class="carregando">Carregando…</div>';
  if (!S.cfg) return '<div class="vazio">O sistema ainda não foi configurado na base.</div>';
  const n = cfg().noite || {};
  if (PARAMS.get('t') !== n.token) return `<div class="pag-estreita" style="padding-top:60px"><div class="card plano" style="text-align:center"><h1>${ic('link_off')} Link vencido</h1><p>Este link é de outra noite. Peça o link novo na base.</p></div></div>`;
  if (!S.eu) return telaLogin('App do garçom', ['garcom'].concat(ACESSO_TOTAL));
  const aba = S.ui.aba || 'mesas';
  const nb = filaDe('bar').length;
  if (aba === 'caixa') assinarVendas(noiteId());
  assinarConsumo(noiteId());
  let corpo = aba === 'bebidas' ? telaBebidas() : aba === 'estudo' ? telaEstudo() : aba === 'caixa' ? telaCaixa() : (S.ui.mesa ? (S.ui.mesa === CI_ID ? telaConsumo() : telaMesa(S.ui.mesa)) : `<div class="entre"><h2>Mesas</h2><span class="sub">${esc(S.eu.nome)}</span></div>` + telaSlots());
  return `<div class="topo"><div class="marca"><span class="logo">ST</span><b>${esc(NOME_CURTO)}</b></div><span class="esp"></span>${pilulaRede()}<span class="quem">${esc(S.eu.nome)}<button class="bt-ic" data-a="sair">${ic('logout')}</button></span></div>
    <div class="pag com-nav">${corpo}</div>
    <nav class="nav-inf">${[['mesas', 'table_restaurant', 'Mesas'], ['bebidas', 'local_bar', 'Bebidas', nb], ['caixa', 'payments', 'Meu caixa'], ['estudo', 'school', 'Estudo']].map(([k, i, l, b]) => `<button class="${k === aba ? 'on' : ''}" data-a="aba" data-c="${k}"><span class="ms">${i}</span>${l}${b ? `<span class="badge">${b}</span>` : ''}</button>`).join('')}</nav>`;
};

TELAS.cozinha = () => {
  if (S.cfg === undefined) return '<div class="carregando">Carregando…</div>';
  if (!S.cfg) return '<div class="vazio">O sistema ainda não foi configurado na base.</div>';
  // v24: painel de uma área só, para o tablet de cada estação (?v=cozinha&painel=bebidas|frituras|despacho)
  let painel = AREAS.find(([a]) => a === PARAMS.get('painel'));
  // v27: o barista entra por qualquer link da cozinha e vê só o painel de bebidas (bebidas e sobremesas)
  if (!S.eu) return telaLogin(painel ? painel[2] : 'Chapa (painel da cozinha)', PAPEIS_COZINHA.concat(ACESSO_TOTAL, ['barista'], painel && painel[0] === 'bebidas' ? ['garcom'] : []));
  if (S.eu.papel === 'barista') painel = AREAS.find(([a]) => a === 'bebidas');
  if (painel) return telaEstacao(painel[0]); // v52: cada tablet com a tela da sua estação (parte 09-z)
  return `<div class="tv" data-ajusta>${telaFilaCozinha(false)}</div>`;
};

// ================= Ciclo do dono (Gestão, v54, JP 16/12/2026) =================
// Terça planeja, quarta a segunda executa. As tarefas de cada dia vêm do banco da Gestão (gestao/conteudo/ciclo, escritas em
// ..\gestao\gestao-conteudo.json); o que JP marca e o plano que ele escreve na terça ficam em gestao/marcas/<terça do ciclo>,
// que só a conta Google dele lê e grava. O plano da terça aparece no alto de todos os outros dias: é o mapa do foco.
const CI_DIAS = ['ter', 'qua', 'qui', 'sex', 'sab', 'dom', 'seg'];
const CI_NOME = { ter: 'Terça', qua: 'Quarta', qui: 'Quinta', sex: 'Sexta', sab: 'Sábado', dom: 'Domingo', seg: 'Segunda' };
const ciTerca = dia => somaDias(dia, -((diaDe(dia).getDay() + 5) % 7));
const ciHoje = () => diaComercial(agora());
const ciRef = p => G.fb.db.ref(G.fb.banco, 'gestao/marcas/' + p);
function ciOuvir(t) {
  if (!G.fb || G.estado !== 'dentro') return; G.ci = G.ci || {};
  [t, somaDias(t, -7)].forEach(k => { if (G.ci[k] !== undefined) return; G.ci[k] = null; let primeira = true;
    const off = G.fb.db.onValue(ciRef(k), s => { G.ci[k] = s.val() || {}; primeira = false; render(); }, () => { if (primeira) toast('O ciclo não abriu. Recarregue a página.'); });
    G.off.push(() => { off(); G.ci = {}; }); });
}
const ciDoc = t => (G.ci || {})[t] || {};
// as tarefas de um dia: as dele e as de todo dia (na terça, só as dela)
function ciBlocos(c, d) { const dele = ((c.dias || {})[d] || {}).blocos || []; return d === 'ter' ? dele : dele.concat(c.todo || []); }
function ciConta(c, t, d) { const f = ciDoc(t).f || {}; let n = 0, ok = 0; ciBlocos(c, d).forEach(b => b.itens.forEach(i => { n++; if (f[d + '_' + i[0]]) ok++; })); return { n, ok }; }
A.ciDia = d => { S.ui.ciDia = d.c; window.scrollTo(0, 0); render(); };
A.ciSem = d => { S.ui.ciSem = d.c === '0' ? 0 : (S.ui.ciSem || 0) + +d.c; S.ui.ciDia = null; render(); };
A.ciOk = d => { const t = ciAtual(), k = d.k; const on = !(ciDoc(t).f || {})[k]; return G.fb.db.set(ciRef(t + '/f/' + k), on ? agora() : null).catch(e => toast('Não gravou (' + (e.code || e.message) + ')')); };
CH.ciPlano = (el, d) => { const t = d.t, v = el.value.trim(); if (v === ((ciDoc(t).p || {})[d.k] || '')) return; return G.fb.db.set(ciRef(t + '/p/' + d.k), v ? v.slice(0, 2000) : null).then(() => { delete F['ci:' + t + ':' + d.k]; toast('Plano guardado'); }, e => toast('Não gravou (' + (e.code || e.message) + ')')); };
const ciAtual = () => somaDias(ciTerca(ciHoje()), 7 * (S.ui.ciSem || 0));
const ciNTerca = t => Math.ceil(+t.slice(8) / 7); // a terça é a 1ª, 2ª… do mês
function telaCiclo() {
  if (G.estado !== 'dentro') return gPedeGoogle(); const c = G.cont && G.cont.ciclo; if (!c) return '<div class="vazio">O ciclo ainda não foi escrito.</div>';
  const t = ciAtual(); ciOuvir(t); const hoje = ciHoje(); const agoraD = CI_DIAS[(diaDe(hoje).getDay() + 5) % 7]; const d = S.ui.ciDia || (S.ui.ciSem ? 'ter' : agoraD);
  const doc = ciDoc(t), f = doc.f || {}, p = doc.p || {}; const n = ciNTerca(t); const x = (c.dias || {})[d] || {};
  const chips = `<div class="ci-dias">${CI_DIAS.map((k, i) => { const q = ciConta(c, t, k); const dia = somaDias(t, i); return `<button class="${k === d ? 'on' : ''} ${dia === hoje ? 'hoje' : ''} ${q.ok === q.n && q.n ? 'ok' : ''}" data-a="ciDia" data-c="${k}"><b>${CI_NOME[k].slice(0, 3)}</b><span>${ddmm(dia)}</span><small>${q.ok === q.n && q.n ? ic('check') : q.ok + '/' + q.n}</small></button>`; }).join('')}</div>`;
  const campoP = q => { const fk = 'ci:' + t + ':' + q[0]; const v = F[fk] != null ? F[fk] : p[q[0]] || ''; const ant = (ciDoc(somaDias(t, -7)).p || {})[q[0]];
    return `<div class="ci-campo"><label for="ci-${q[0]}">${esc(q[1])}</label><textarea id="ci-${q[0]}" class="inp" rows="${q[3] || 2}" data-f="${fk}" data-ch="ciPlano" data-t="${t}" data-k="${q[0]}" placeholder="${esc(q[2] || '')}">${esc(v)}</textarea>${ant && d === 'ter' ? `<small>${ic('history')} Ciclo passado: ${esc(ant)}</small>` : ''}</div>`; };
  const bloco = b => { const its = b.itens, ok = its.filter(i => f[d + '_' + i[0]]).length; const cs = d === 'ter' ? (c.plano || []).filter(q => q[4] === b.id) : [];
    return `<section class="card ci-b" style="--c:${esc(b.cor || '#1a73e8')}"><div class="ci-bt"><span class="ge-ic">${ic(b.ic || 'label')}</span><div><h3>${esc(b.t)}</h3><small>${esc(b.h || '')}</small></div><span class="tag ${ok === its.length ? 'ok' : 'cinza'}">${ok} de ${its.length}</span></div>
      ${its.map(i => { const k = d + '_' + i[0]; return `<div class="ci-i ${f[k] ? 'ok' : ''}"><button data-a="ciOk" data-k="${k}" aria-pressed="${!!f[k]}"><span class="ms">${f[k] ? 'check_circle' : 'radio_button_unchecked'}</span><span>${esc(i[1])}</span></button>${i[2] && GE_AREA[i[2]] ? `<button class="bt txt" data-a="gArea" data-c="${i[2]}" title="Abrir ${esc(GE_AREA[i[2]].t)}">${ic(GE_AREA[i[2]].ic)}<span class="longo">${esc(GE_AREA[i[2]].t)}</span></button>` : ''}</div>`; }).join('')}
      ${cs.length ? `<div class="ci-plano">${cs.map(campoP).join('')}</div>` : ''}</section>`; };
  // de quarta a segunda, o plano da terça primeiro
  const escritos = (c.plano || []).filter(q => p[q[0]]);
  const mapa = d === 'ter' ? '' : `<section class="card ci-mapa"><h3>${ic('explore')} O plano deste ciclo</h3>${escritos.length ? `<div class="ci-mg">${escritos.map(q => `<div><small>${esc(q[1])}</small><p>${esc(p[q[0]])}</p></div>`).join('')}</div>` : '<p class="sub" style="margin:0">A terça deste ciclo ainda não tem plano escrito. Abra a terça e escreva o que decidiu: ele aparece aqui até segunda.</p>'}<button class="bt ton" data-a="ciDia" data-c="ter" style="margin-top:10px">${ic('edit_note')} ${escritos.length ? 'Mudar o plano' : 'Escrever o plano'}</button></section>`;
  const vez = (l, i) => (l || [])[Math.min(i, (l || []).length) - 1];
  const ritmo = d !== 'ter' ? '' : `<div class="ci-ritmo"><div class="card"><small>${n}ª terça do mês · estudo da vez</small><p>${esc(vez(c.estudo, n) || '')}</p></div><div class="card"><small>Evento do mês</small><p>${esc(vez(c.evento, n) || '')}</p></div><div class="card"><small>Lançamento do trimestre · mês ${(+t.slice(5, 7) - 1) % 3 + 1} de 3</small><p>${esc((c.lancamento || [])[(+t.slice(5, 7) - 1) % 3] || '')}</p></div></div>`;
  return `<div class="ci"><div class="entre ci-cab"><div><h2>${CI_NOME[d]}</h2><p class="sub">${esc(x.s || c.s || '')}</p></div><div class="linha" style="margin:0"><button class="bt-ic borda" data-a="ciSem" data-c="-1" aria-label="Ciclo anterior">${ic('chevron_left')}</button><span class="sub">${ddmm(t)} a ${ddmm(somaDias(t, 6))}</span><button class="bt-ic borda" data-a="ciSem" data-c="1" aria-label="Próximo ciclo">${ic('chevron_right')}</button>${S.ui.ciSem ? `<button class="bt" data-a="ciSem" data-c="0">Hoje</button>` : ''}</div></div>
    ${chips}${mapa}${ritmo}<div class="ci-g">${ciBlocos(c, d).map(bloco).join('')}</div>
    ${d === 'ter' ? `<p class="sub">O que você escreve aqui é guardado ao sair da caixa e acompanha você até segunda.</p>` : ''}</div>`;
}
// no início da Gestão: o dia de hoje num cartão
function cartaoCiclo() {
  const c = G.estado === 'dentro' && G.cont && G.cont.ciclo; if (!c) return ''; const t = ciTerca(ciHoje()); ciOuvir(t); const d = CI_DIAS[(diaDe(ciHoje()).getDay() + 5) % 7]; const q = ciConta(c, t, d);
  const f = ciDoc(t).f || {}; const prox = ciBlocos(c, d).flatMap(b => b.itens).find(i => !f[d + '_' + i[0]]);
  return `<button class="ci-hoje" data-a="gArea" data-c="ciclo"><span class="ge-ic g">${ic('event_repeat')}</span><span class="ge-t"><b>Hoje, ${CI_NOME[d].toLowerCase()}: ${q.ok} de ${q.n} feitos</b><small>${prox ? 'A seguir: ' + esc(prox[1]) : 'Tudo feito. Descanse.'}</small></span>${ic('arrow_forward')}</button>`;
}
// ================= o app do Seu Trem: Operação e Gestão (v53, JP 16/12/2026) =================
// "Depois da abertura vão aparecer duas caixas: operação e gestão." Operação é o que se usa com a loja aberta. Gestão é o
// que conduz o negócio e só abre para JP: o código do sócio gestor a cada entrada e, por trás, a conta Google dele.
// Este arquivo é público (GitHub): nenhum número, nome ou texto interno da empresa entra aqui. O conteúdo da Gestão mora no
// Firebase do financeiro (financeiro-continuo, nós /gestao e /fin), que pelas regras só a conta Google de JP lê.
// O conteúdo se edita em ..\gestao\gestao-conteudo.json e sobe com ..\gestao\gestao-subir.js.
const GE_CFG = { apiKey: 'AIzaSyAJcRXyCULv4MJVh27gAHLH4wT5BUN7K4s', authDomain: 'financeiro-continuo.firebaseapp.com', databaseURL: 'https://financeiro-continuo-default-rtdb.firebaseio.com', projectId: 'financeiro-continuo', messagingSenderId: '13998400673', appId: '1:13998400673:web:ceb5961d6b1bf0b1dfbce0' };
const GE_OCIOSO = 15 * 60000; // sem toque por 15 min, a Gestão se fecha sozinha (o computador da loja é de todos)
const GESTAO = [
  ['Condução', '#202124', [['ciclo', 'event_repeat', 'Ciclo do dono', 'O plano da terça e o foco de cada dia']]],
  ['Dinheiro', '#188038', [['financeiro', 'account_balance', 'Financeiro', 'Caixa, lucro, vendas e decisões'], ['relatorios', 'summarize', 'Relatórios', 'Cada noite: caixa, vendas, notas e ranking'], ['projecao', 'insights', 'Projeção e compras', 'Quanto preparar e o que comprar'], ['ficha', 'receipt_long', 'Ficha técnica', 'Custo, CMV e montagem de cada prato']]],
  ['Pessoas e padrões', '#9334e6', [['fluxos', 'school', 'Fluxos de trabalho', 'Padrões da casa e treinamento por função'], ['funcionarios', 'badge', 'Funcionários', 'Escala, calendário e trilhas'], ['equipe', 'group', 'Equipe e loja', 'Cadastro, códigos e dados da loja']]],
  ['Atrair e encantar', '#e8710a', [['canais', 'hub', 'Canais de aquisição', 'iFood, WhatsApp e salão'], ['anuncios', 'campaign', 'Anúncios', 'Instagram e campanhas'], ['cardapio', 'menu_book', 'Cardápios', 'Preços, itens e artes'], ['circuito', 'map', 'Circuito gastronômico vegano', 'As casas, a rota e os embaixadores'], ['club', 'loyalty', 'Club e avaliações', 'Benefícios e reputação'], ['eventos', 'celebration', 'Eventos e lançamentos', 'Datas, experiências e novidades'], ['ladob', 'lunch_dining', 'Lado B', 'A segunda marca da casa']]],
  ['Casa e expansão', '#1a73e8', [['equipamentos', 'construction', 'Equipamentos e sistemas', 'Uso, limpeza e manutenção'], ['sanitario', 'health_and_safety', 'Sanitário', 'Higiene, documentos e melhorias'], ['marca', 'verified', 'Registro de marca', 'O nome e a logo protegidos'], ['franquias', 'storefront', 'Franquias', 'O modelo pronto para replicar']]]
];
const GE_AREA = {}; GESTAO.forEach(([g, cor, l]) => l.forEach(([k, i, t, s]) => { GE_AREA[k] = { k, ic: i, t, s, cor, g }; }));

// ---------- em que lado a pessoa está (vale enquanto o app está aberto; recarregar não volta para as caixas) ----------
let MUNDO = (() => { const p = PARAMS.get('ir'); let s = ''; try { s = sessionStorage.getItem('st-mundo') || ''; } catch (e) {} return s || (p === 'op' || p === 'gestao' ? p : ''); })();
let GE_ABERTA = false, GE_TOQUE = 0, GE_SEM_GOOGLE = false;
function mudaMundo(m) { MUNDO = m; try { sessionStorage.setItem('st-mundo', m); } catch (e) {} }
function fecharGestao() {
  if (!GE_ABERTA && !G.off.length) return;
  GE_ABERTA = false; GE_SEM_GOOGLE = false; F.pinG = ''; S.ui.codigos = null; S.ui.g = null; S.ui.menuLat = false;
  G.off.splice(0).forEach(f => f()); G.cont = undefined; G.fin = undefined; G.finCb = null; if (G.estado === 'dentro') G.estado = 'conta';
  if (MODAL) fecharModal();
  S.eu = carregarEu(); // volta a pessoa que estava na Operação deste aparelho
}
A.mundo = d => {
  if (VIEW !== 'base') { location.href = BQ + 'v=base&ir=' + (d.c || 'op'); return; }
  fecharGestao(); S.ui.menuLat = false; S.ui.mesa = null; mudaMundo(d.c || ''); window.scrollTo(0, 0);
  if (d.c === 'gestao') gPreparar();
  render();
};
['pointerdown', 'keydown'].forEach(ev => document.addEventListener(ev, () => { GE_TOQUE = agora(); }, true));
function gOcioso() { if (GE_ABERTA && agora() - GE_TOQUE > GE_OCIOSO) { fecharGestao(); toast('Gestão fechada por falta de uso'); render(); } }
setInterval(gOcioso, 20000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) gOcioso(); });

function telaPortal() {
  const cx = (k, i, t, s, pe) => `<button class="pt-cx ${k}" data-a="mundo" data-c="${k}"><span class="pt-ic">${ic(i)}</span><b>${t}</b><span class="pt-s">${s}</span><span class="pt-pe">${pe}</span></button>`;
  return `<div class="portal"><img class="pt-logo" src="img/icone-192.png" alt=""><h1>${esc(NOME_CURTO)}</h1><p class="sub">Para onde vamos?</p>
    <div class="pt-duas">${cx('op', 'room_service', 'Operação', 'A noite do restaurante: mesas, cozinha, bar, WhatsApp, iFood e a equipe', `${ic('arrow_forward')} Entrar`)}
    ${cx('gestao', 'monitoring', 'Gestão', 'O negócio: financeiro, pessoas, padrões, canais e expansão', `${ic('lock')} Só com autorização do JP`)}</div>
    ${VIEW === 'inicio' ? `<div class="linha pt-mais"><a class="bt txt" href="${BQ}v=cozinha">${ic('tv')} Painel da cozinha</a><a class="bt txt" href="${BQ}v=pedido">${ic('shopping_bag')} Página de pedido</a></div>` : ''}</div>`;
}

// ---------- a conta Google e o banco da Gestão ----------
// estado: '' (carregando), 'entrar', 'conta' (logado, sem ler), 'dentro' (lendo), 'negado', 'erro'
const G = { estado: '', u: null, cont: undefined, fin: undefined, finCb: null, off: [], fb: null, msg: '' };
let gPrep = null;
function gPreparar() {
  if (gPrep) return gPrep;
  gPrep = (async () => {
    const b = 'https://www.gstatic.com/firebasejs/10.12.2/';
    const [ap, db, au] = await Promise.all([import(b + 'firebase-app.js'), import(b + 'firebase-database.js'), import(b + 'firebase-auth.js')]);
    const app = ap.initializeApp(GE_CFG, 'gestao');
    // No celular a conta fica guardada; no computador ela vale só enquanto o navegador estiver aberto
    const auth = au.initializeAuth(app, { persistence: CELULAR ? [au.indexedDBLocalPersistence, au.browserLocalPersistence] : au.browserSessionPersistence, popupRedirectResolver: au.browserPopupRedirectResolver });
    auth.languageCode = 'pt-BR'; G.fb = { db, au, auth, banco: db.getDatabase(app) };
    au.onAuthStateChanged(auth, u => { G.u = u; if (u) { G.estado = 'conta'; if (GE_ABERTA) gLer(); } else { G.off.splice(0).forEach(f => f()); G.cont = undefined; G.fin = undefined; if (G.estado !== 'negado') G.estado = 'entrar'; } render(); });
  })().catch(e => { console.warn('gestão', e); gPrep = null; G.estado = 'erro'; G.msg = 'Sem conexão com o banco da Gestão.'; render(); });
  return gPrep;
}
function gLer() {
  if (!GE_ABERTA || !G.fb || !G.u || G.off.length) return;
  const { db, banco } = G.fb;
  G.off.push(db.onValue(db.ref(banco, 'gestao/conteudo'), s => { G.cont = s.val() || null; G.estado = 'dentro'; G.msg = ''; render(); },
    () => { const m = (G.u && G.u.email) || 'Esta conta'; G.off.splice(0); G.estado = 'negado'; G.msg = m + ' não tem acesso à Gestão.'; G.fb.au.signOut(G.fb.auth); render(); }));
}
function gLerFin() {
  if (G.finOn || !G.fb || G.estado !== 'dentro') return; G.finOn = true;
  const { db, banco } = G.fb; const off = db.onValue(db.ref(banco, 'fin/atual'), s => { G.fin = s.val(); if (G.finCb) G.finCb(G.fin); }, () => toast('O financeiro não abriu. Recarregue a página.'));
  G.off.push(() => { off(); G.finOn = false; });
}
// O painel financeiro (financeiro/index.html, a mesma fonte do financeiro-continuo.web.app) recebe os números por aqui
window.__gestaoFin = cb => { if (!GE_ABERTA) return false; G.finCb = cb; if (G.fin) cb(G.fin); return true; };
A.gGoogle = async () => {
  if (!G.fb) { gPreparar(); return; }
  const { au, auth } = G.fb; const p = new au.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' }); G.msg = '';
  try { await au.signInWithPopup(auth, p); }
  catch (e) { if (/popup-closed|cancelled-popup/.test(e.code || '')) return; G.msg = /popup-blocked/.test(e.code || '') ? 'O navegador segurou a janela do Google. Toque de novo e permita pop-ups.' : /unauthorized-domain/.test(e.code || '') ? 'Este endereço ainda não está autorizado no Firebase do financeiro.' : 'Não entrou (' + (e.code || e.message) + ').'; render(); }
};
A.gSemGoogle = () => { GE_SEM_GOOGLE = true; render(); };
A.gSairGoogle = async () => { if (G.fb) await G.fb.au.signOut(G.fb.auth); fecharGestao(); mudaMundo(''); toast('Conta Google desligada deste aparelho'); render(); };
A.gEntrar = async () => {
  const p = await pessoaPorPin(F.pinG, temGestor() ? ['gestor'] : SOCIOS); F.pinG = '';
  if (!p) { toast('Só o código do sócio gestor abre a Gestão'); render(); return; }
  GE_ABERTA = true; GE_TOQUE = agora(); S.eu = p; S.ui.g = null; if (G.u) gLer(); render();
};
function telaPortaoGestao() {
  gPreparar();
  const corpo = !GE_ABERTA ? `<p class="sub">Código do sócio gestor</p>${inputPin('pinG', 'gEntrar', 'text-align:center;font-size:28px;letter-spacing:.4em;max-width:220px;margin:12px auto')}<div><button class="bt pri grande" data-a="gEntrar">Abrir a Gestão</button></div>`
    : `<p class="sub">Falta a sua conta Google: é ela que abre os números e os textos guardados no banco.</p>${G.msg ? `<p class="falta-av" style="margin:10px 0">${esc(G.msg)}</p>` : ''}
      ${G.estado === 'conta' || G.estado === '' ? '<p class="sub">Abrindo…</p>' : `<div><button class="bt pri grande" data-a="gGoogle">${ic('login')} Entrar com Google</button></div>`}
      <div style="margin-top:10px"><button class="bt txt" data-a="gSemGoogle">Seguir sem o Google (só cardápio, ficha, projeção, escala e equipe)</button></div>`;
  return `<div class="pag-estreita" style="padding-top:48px"><div class="card plano" style="text-align:center"><div class="pt-ic ge" style="margin:0 auto 12px">${ic('monitoring')}</div><h1>Gestão</h1>${corpo}
    <div style="margin-top:14px"><button class="bt txt" data-a="mundo" data-c="">${ic('arrow_back')} Voltar</button></div></div></div>`;
}

// ---------- telas da Gestão ----------
A.gArea = d => { S.ui.g = d.c || null; S.ui.menuLat = false; S.ui.gMais = false; window.scrollTo(0, 0); render(); };
A.gMais = () => { S.ui.gMais = !S.ui.gMais; render(); };
function telaGestao() {
  if (!GE_ABERTA || (G.estado !== 'dentro' && !GE_SEM_GOOGLE)) return telaPortaoGestao();
  const a = GE_AREA[S.ui.g]; if (a && a.k === 'financeiro') gLerFin();
  return topoGestao(a) + `<div class="pag" ${a ? `data-area="${a.k}"` : ''}>${a ? corpoGestao(a) : telaGestaoInicio()}</div>`;
}
function topoGestao(a) {
  const it = (k, i, t, on) => `<button class="ml-item ${on ? 'on' : ''}" data-a="gArea" data-c="${k}">${ic(i)}<span>${t}</span></button>`;
  const lat = S.ui.menuLat ? `<div class="menu-fundo" data-a="menuLat"></div><aside class="menu-lat" role="navigation" aria-label="Menu da gestão">
      <div class="ml-topo"><span class="logo">ST</span><b>Gestão</b><span style="flex:1"></span><button class="bt-ic" data-a="menuLat" aria-label="Fechar o menu">${ic('close')}</button></div>
      ${it('', 'apps', 'Todas as áreas', !a)}${GESTAO.map(([g, , l]) => `<div class="ml-grupo">${g}</div>${l.map(([k, i, t]) => it(k, i, t, a && a.k === k)).join('')}`).join('')}
      <div class="ml-grupo">Sair</div><button class="ml-item" data-a="mundo" data-c="op">${ic('room_service')}<span>Ir para a Operação</span></button><button class="ml-item" data-a="mundo" data-c="">${ic('lock')}<span>Fechar a Gestão</span></button>${G.u ? `<button class="ml-item" data-a="gSairGoogle">${ic('logout')}<span>Desligar a conta Google daqui</span></button>` : ''}</aside>` : '';
  return `<div class="topo ge"><button class="bt-ic menu-bt" data-a="menuLat" aria-label="Abrir o menu" title="Menu">${ic('menu')}</button>
    ${a ? `<button class="bt-ic" data-a="gArea" data-c="" aria-label="Todas as áreas" title="Todas as áreas">${ic('arrow_back')}</button>` : `<div class="marca"><span class="logo">ST</span></div>`}
    <div class="aba-atual">${ic(a ? a.ic : 'monitoring')} <span>${a ? a.t : 'Gestão'}</span></div><span class="esp"></span>${pilulaRede()}
    <button class="bt" data-a="mundo" data-c="" title="Fechar a Gestão e voltar às duas caixas">${ic('lock')}<span class="longo"> Fechar</span></button></div>${lat}`;
}
const gCont = k => (G.cont && G.cont.areas && G.cont.areas[k]) || null;
function telaGestaoInicio() {
  return `<div class="ge-ini"><h1>Gestão do Seu Trem</h1>${cartaoCiclo()}${GESTAO.map(([g, cor, l]) => `<h3 class="ge-g" style="--c:${cor}">${g}</h3>
    <div class="ge-grade">${l.map(([k, i, t, s]) => `<button class="ge-cx" style="--c:${cor}" data-a="gArea" data-c="${k}"><span class="ge-ic">${ic(i)}</span><span class="ge-t"><b>${t}</b><small>${s}</small></span></button>`).join('')}</div>`).join('')}</div>`;
}
function corpoGestao(a) {
  const k = a.k;
  const estreita = h => `<div class="pag-estreita" style="padding:0;max-width:980px">${h}</div>`;
  if (k === 'financeiro') return GE_SEM_GOOGLE && G.estado !== 'dentro' ? gPedeGoogle() : '<div class="carregando">Abrindo os números…</div>';
  if (k === 'ciclo') return telaCiclo();
  if (k === 'fluxos') return estreita(telaFluxos());
  // áreas que já têm ferramenta viva no sistema: a ferramenta na frente e o registro da pasta num toque
  const viva = { relatorios: telaRelatorios, projecao: () => estreita(telaProjecao()), ficha: telaFicha, equipe: telaEquipe, funcionarios: telaFreelas, cardapio: telaCardapio }[k];
  if (!viva) return estreita(gIntro(a));
  const c = gCont(k); if (!c) return viva();
  return `<button class="ge-mais" data-a="gMais">${ic('folder_open')}<span><b>O que temos registrado</b><small>${esc(c.resumo || '')}</small></span>${ic(S.ui.gMais ? 'expand_less' : 'expand_more')}</button>${S.ui.gMais ? `<div style="margin-bottom:16px">${estreita(gIntro(a, true))}</div>` : ''}${viva()}`;
}
const gPedeGoogle = () => `<div class="card plano pag-estreita" style="text-align:center"><p>Esta área fica guardada no banco que só a sua conta Google lê.</p><button class="bt pri" data-a="gGoogle">${ic('login')} Entrar com Google</button>${G.msg ? `<p class="sub">${esc(G.msg)}</p>` : ''}</div>`;
// Uma área apresentada de maneira simples: para que serve, onde estamos, o que vem agora, materiais
function gIntro(a, curta) {
  if (G.estado !== 'dentro') return gPedeGoogle();
  const c = gCont(a.k); if (!c) return `<div class="vazio">Nada registrado nesta área ainda.</div>`;
  const li = l => `<ul class="ge-l">${l.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
  return `${curta ? '' : `<div class="card ge-topo" style="--c:${a.cor}"><span class="ge-ic g">${ic(a.ic)}</span><div><h2>${esc(a.t)}</h2><p>${esc(c.resumo || '')}</p></div></div>`}
    ${(c.numeros || []).length ? `<div class="ge-nums">${c.numeros.map(n => `<div class="card"><b>${esc(n.v)}</b><span>${esc(n.r)}</span>${n.obs ? `<small>${esc(n.obs)}</small>` : ''}</div>`).join('')}</div>` : ''}
    <div class="ge-blocos">${(c.blocos || []).map(b => `<div class="card"><h3>${ic(b.ic || 'label')} ${esc(b.t)}</h3>${b.x ? `<p>${esc(b.x)}</p>` : ''}${b.l ? li(b.l) : ''}</div>`).join('')}
    ${(c.passos || []).length ? `<div class="card ge-passos"><h3>${ic('flag')} O que vem agora</h3>${li(c.passos)}</div>` : ''}</div>
    ${(c.links || []).length ? `<div class="linha" style="margin:12px 0">${c.links.filter(l => /^https:\/\//.test(l.u)).map(l => `<a class="bt ton" href="${esc(l.u)}" target="_blank" rel="noopener">${ic('open_in_new')} ${esc(l.t)}</a>`).join('')}</div>` : ''}
    ${(c.materiais || []).length ? `<div class="card"><h3>${ic('download')} Materiais</h3>${gMateriais(c.materiais)}</div>` : ''}
    <p class="sub">Registro de ${esc((c.em || G.cont.atualizado || '').split('-').reverse().join('/'))}, vindo do dossiê da pasta.</p>`;
}

// ---------- Fluxos de trabalho: funções e padrões, cada um com a sua lista de materiais ----------
function telaFluxos() {
  const fx = (G.cont && G.cont.fluxos) || null; if (G.estado !== 'dentro') return gPedeGoogle(); if (!fx) return '<div class="vazio">Nada registrado ainda.</div>';
  const lista = (l, tipo) => `<div class="ge-grade">${(l || []).map((f, i) => { const n = (f.materiais || []).filter(m => m.arq).length; return `<button class="ge-cx" style="--c:${esc(f.cor || '#5f6368')}" data-a="gFluxo" data-c="${tipo}" data-i="${i}"><span class="ge-ic">${ic(f.ic || 'description')}</span><span class="ge-t"><b>${esc(f.t)}</b><small>${esc(f.s || '')}</small><em>${n ? n + (n > 1 ? ' materiais' : ' material') : 'materiais a criar'}</em></span></button>`; }).join('')}</div>`;
  return `<div class="card ge-topo" style="--c:#9334e6"><span class="ge-ic g">${ic('school')}</span><div><h2>Fluxos de trabalho</h2><p>${esc(fx.resumo || '')}</p></div></div>
    <h3 class="ge-g" style="--c:#9334e6">Treinamento por função</h3>${lista(fx.funcoes, 'funcoes')}
    <h3 class="ge-g" style="--c:#9334e6">Padrões da casa</h3>${lista(fx.padroes, 'padroes')}`;
}
A.gFluxo = d => {
  const f = (((G.cont || {}).fluxos || {})[d.c] || [])[+d.i]; if (!f) return;
  abrirModal({ largo: true, render: () => `<div class="entre"><h2 style="margin:0">${esc(f.t)}</h2><button class="bt-ic" data-a="fecharModal" aria-label="Fechar">${ic('close')}</button></div><p class="sub">${esc(f.s || '')}</p>
    <h3>${ic('download')} Materiais para baixar</h3>${gMateriais(f.materiais || [])}
    ${(f.etapas || []).length ? `<h3 style="margin-top:18px">${ic('replay')} O ciclo</h3><ol class="ge-ciclo">${f.etapas.map(e => `<li>${esc(e)}</li>`).join('')}</ol><p class="sub">${ic('replay')} Terminou, recomeça na etapa 1.</p>` : ''}
    ${f.texto === 'jornada' ? `<h3 style="margin-top:18px">${ic('route')} O caminho da noite</h3>${textoJornada()}` : ''}` });
};
function gMateriais(l) {
  const arq = (G.cont && G.cont.arquivos) || {};
  if (!l.length) return '<p class="sub">Nenhum material ainda.</p>';
  return `<div class="ge-mats">${l.map(m => { const x = m.arq && arq[m.arq]; return x ? `<button class="ge-mat" data-a="gBaixar" data-c="${esc(m.arq)}">${ic(/\.pdf$/i.test(x.nome) ? 'picture_as_pdf' : 'description')}<span><b>${esc(m.t)}</b><small>${esc([m.o, x.nome.split('.').pop().toUpperCase(), x.kb > 1023 ? (x.kb / 1024).toFixed(1).replace('.', ',') + ' MB' : x.kb + ' KB'].filter(Boolean).join(' · '))}</small></span>${ic('download')}</button>` : `<div class="ge-mat falta">${ic('hourglass_empty')}<span><b>${esc(m.t)}</b><small>${esc(m.o || 'ainda por criar')}</small></span></div>`; }).join('')}</div>`;
}
A.gBaixar = async d => {
  const x = ((G.cont || {}).arquivos || {})[d.c]; if (!x || !G.fb) return; toast('Baixando ' + x.nome + '…');
  const s = await G.fb.db.get(G.fb.db.ref(G.fb.banco, 'gestao/arquivos/' + d.c)); const b64 = s.val(); if (!b64) { toast('Arquivo não encontrado no banco'); return; }
  const bin = atob(b64), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  const tipo = { pdf: 'application/pdf', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', txt: 'text/plain;charset=utf-8' }[x.nome.split('.').pop().toLowerCase()] || 'application/octet-stream';
  const url = URL.createObjectURL(new Blob([u8], { type: tipo })); const a = document.createElement('a'); a.href = url; a.download = x.nome; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
};

// ---------- o painel financeiro dentro do app ----------
// Vive fora do #app: a tela se redesenha a cada mudança e o painel não pode recarregar junto.
function quadroFin() {
  const quer = VIEW === 'base' && MUNDO === 'gestao' && GE_ABERTA && S.ui.g === 'financeiro' && G.estado === 'dentro'; let q = $('#quadro-fin');
  if (!quer) { if (q) { q.remove(); G.finCb = null; } return; }
  if (!q) { q = document.createElement('div'); q.id = 'quadro-fin'; q.innerHTML = '<iframe src="financeiro/index.html?dentro=1" title="Financeiro"></iframe>'; document.body.appendChild(q);
    // o toque dentro do painel também conta como uso
    q.firstChild.addEventListener('load', () => { try { ['pointerdown', 'keydown', 'scroll'].forEach(ev => q.firstChild.contentWindow.addEventListener(ev, () => { GE_TOQUE = agora(); }, true)); } catch (e) {} }); }
  const t = $('.topo'); q.style.top = (t ? Math.round(t.getBoundingClientRect().bottom) : 56) + 'px';
}
window.addEventListener('resize', () => { if ($('#quadro-fin')) quadroFin(); });
// --- página da mesa (cliente) ---
TELAS.mesa = () => {
  const id = PARAMS.get('m'), k = PARAMS.get('k');
  const m = S.mesaCli; const casa = cfg().whatsapp || WA_CASA;
  const rot = m ? (m.label || rotuloMesa(id)) : (/^\d+$/.test(id || '') ? 'Mesa ' + id : 'Sua mesa');
  const topo = `<div class="cli-topo"><div class="n">${esc(NOME_CURTO)} · ${esc(rot)}</div><div class="frase">${esc(FRASE)}</div></div>`;
  if (S.mesaCli === undefined || S.cfg === undefined) return topo + '<div class="carregando">Carregando…</div>';
  if (!m || String(m.abertaEm) !== k) return topo + `<div class="pag-estreita"><div class="card vazio">Este QR é de uma conta que já fechou. Peça um novo ao garçom.<br><br><a class="bt verde" href="${wa(casa, 'Olá!')}">${ic('chat')} Falar com o Seu Trem</a></div></div>`;
  const tot = subtotal(m.itens), dez = r2(tot * 0.1);
  if (S.ui.feitoCli) return topo + `<div class="pag-estreita"><div class="card" style="text-align:center"><h2>${ic('check_circle')} Pronto, ${esc(S.ui.feitoCli)}!</h2><p>Mande a mensagem que abriu no WhatsApp: a conta chega em seguida na sua conversa com o Seu Trem, com o PIX copia e cola e a chave.</p>
    <a class="bt verde grande bloco" href="${esc(wa(casa, msgContaCli(m, S.ui.feitoCli)))}">${ic('chat')} Abrir a conversa com o Seu Trem</a></div></div>`;
  return topo + `<div class="pag-estreita"><div class="card"><h2>Sua conta no WhatsApp</h2>
    ${(cn => cn.pago ? `<div class="total-linha"><span>Total com 10%</span><span>${R(cn.com)}</span></div><div class="total-linha"><span>Já recebido</span><span>− ${R(cn.pago)}</span></div><div class="total-linha"><span>Falta com 10%</span><b>${R(cn.falta)}</b></div><div class="total-linha"><span>Falta sem os 10% (opcional)</span><span>${R(cn.faltaSem)}</span></div>`
      : `<div class="total-linha"><span>Total com 10%</span><b>${R(tot + dez)}</b></div><div class="total-linha"><span>Sem os 10% (opcional)</span><span>${R(tot)}</span></div>`)(contaNum(m))}
    <p class="sub">Deixe seu nome e WhatsApp: a conta, com o PIX, chega na sua conversa com a casa.</p>
    ${campo('Seu nome', 'cliNome', '')}${campo('Seu WhatsApp (com DDD)', 'cliTel', '31 9…', 'tel', 'tel')}
    <label class="sub" style="display:flex;gap:8px;align-items:flex-start;margin-bottom:14px"><input type="checkbox" data-f="cliLgpd" ${F.cliLgpd ? 'checked' : ''} style="margin-top:3px"> ${esc(LGPD)}</label>
    <button class="bt verde grande bloco" data-a="cliEntrar">${ic('chat')} Receber a conta no WhatsApp</button></div></div>`;
};
// v21: o cliente só abre a conversa (com a mesa e um código no texto, para o computador achar); a conta vem da casa
function msgContaCli(m, nome) { return `Oi, quero a conta, estou na ${m.label || rotuloMesa(m.id)}`; }
A.cliEntrar = async () => {
  const id = PARAMS.get('m'); const nome = (F.cliNome || '').trim(); const tel = soDig(F.cliTel);
  if (!nome || tel.length < 10) { toast('Nome e WhatsApp com DDD'); return; }
  if (!F.cliLgpd) { toast('Marque a autorização para seguir'); return; }
  const t = agora();
  try { await DB.mutate('mesas', id, m => { if (!m) return undefined; m.clientes = (m.clientes || []).filter(c => soDig(c.tel) !== tel).concat({ nome, tel, ts: t, pediuEm: t }); m.log = (m.log || []).concat({ t, quem: nome, o: 'entrou pelo QR da conta e pediu a conta no WhatsApp (' + tel + '): na fila do computador' }); return m; }); }
  catch (e) { console.warn(e); toast('A conexão caiu por um instante. Toque de novo no botão verde.'); return; }
  DB.mutate('clientes', telWa(tel), x => { x = x || { nome, tel: telWa(tel), pedidos: 0, visitas: 0, criadoEm: agora() }; x.nome = nome; x.lgpd = true; x.lgpdEm = agora(); return x; }).catch(e => console.warn(e));
  S.ui.feitoCli = nome; render();
  location.href = wa(cfg().whatsapp || WA_CASA, msgContaCli(S.mesaCli, nome));
};
// --- plaquinha da mesa: a conta na tela (v26 pedia pelo WhatsApp; v38 mostra a conta e o PDF) ---
// v38 (JP, 05/12/2026): "invés de ir para o WhatsApp, prefiro que a pessoa tenha acesso ao PDF da conta: basta apontar
// para o QR e ela vê a conta dela; só precisa dizer em que mesa está." O mesmo QR impresso (?v=conta) agora mostra a conta
// da mesa na tela (itens, 10%, total, o que já foi pago e o que falta, a divisão por pessoas) e abre o PDF da conta.
// Mesa juntada a outra (vinculo) mostra a conta da principal. A conta é só para conferir: o pagamento é com o atendente.
let pqOff = null, pqId = ''; const PQ = { m: undefined };
function pqOuvir(id) {
  if (pqOff) { try { pqOff(); } catch (e) {} pqOff = null; }
  pqId = id; PQ.m = undefined; if (!id) return;
  pqOff = DB.listenDoc('mesas', id, m => {
    if (m && m.vinculo && m.vinculo !== id) { pqOuvir(m.vinculo); return; }
    S.mesas[id] = m || undefined; if (!m) delete S.mesas[id]; PQ.m = m || null; renderDados();
  });
}
TELAS.conta = () => {
  const topo = `<div class="cli-topo"><div class="n">${esc(NOME_CURTO)}</div><div class="frase">${esc(FRASE)}</div></div>`;
  if (S.cfg === undefined) return topo + '<div class="carregando">Carregando…</div>';
  // v47: QR mostrado pelo atendente (?v=conta&m=<mesa>&k=<abertura>): abre direto na mesa, sem escolher o número
  const direto = PARAMS.get('m') || '', kAb = PARAMS.get('k') || '';
  if (direto && (PQ.m === null || (PQ.m && kAb && pqId === direto && String(PQ.m.abertaEm) !== kAb))) return topo + `<div class="pag-estreita"><div class="card vazio">Este QR é de uma conta que já fechou. Peça um novo ao atendente.</div></div>`;
  const n = cfg().mesas || 14; const sel = direto || F.pqMesa || '';
  const mesas = []; for (let i = 1; i <= n; i++) mesas.push(String(i));
  const escolha = direto ? '' : `<div class="card"><h2 style="margin-top:0">${ic('receipt_long')} Sua conta</h2>
    <p class="sub" style="margin-top:0">Em qual mesa vocês estão?</p>
    <div class="chips mesas-chips">${mesas.map(x => `<button class="chip ${sel === x ? 'on' : ''}" data-a="pqMesa" data-c="${x}">${x}</button>`).join('')}</div>
    ${sel ? '' : '<p class="sub" style="margin-bottom:0">Toque no número da mesa e a conta aparece aqui, para conferir. O pagamento é com o atendente, na maquininha ou no PIX.</p>'}</div>`;
  if (!sel) return topo + `<div class="pag-estreita">${escolha}</div>`;
  const m = PQ.m;
  if (m === undefined) return topo + `<div class="pag-estreita">${escolha}<div class="carregando">Buscando a conta${direto ? '' : ' da Mesa ' + esc(sel)}…</div></div>`;
  if (!m) return topo + `<div class="pag-estreita">${escolha}<div class="card vazio">A Mesa ${esc(sel)} não tem conta aberta agora. Confira o número da mesa ou chame o atendente.</div></div>`;
  // v39 (JP, 06/12/2026): conta detalhada (pratos e bebidas separados), divisão em partes iguais ou personalizada (fica só
  // no celular do cliente) e o aviso de que o garçom já vem com a maquininha.
  const val = itensValidos(m.itens); const cn = contaMesa(m); const nD = S.ui.pqN || nDivMesa(m); const dv = divConta(m, nD);
  const rot = m.label || rotuloMesa(pqId); const pers = pqPers(m), modo = S.ui.pqModo === 'pers' ? 'pers' : 'iguais';
  let h = `<div class="pq-aviso">${ic('point_of_sale')}<span><b>Em breve o garçom vai chegar com a maquininha.</b><br>Enquanto isso, confira a conta e escolha como dividir.</span></div>
    <div class="card pq-conta"><div class="entre"><h2 style="margin:0">${ic('receipt_long')} ${esc(rot)}</h2>${direto ? '' : `<button class="bt" data-a="pqTrocar">${ic('swap_horiz')} Outra mesa</button>`}</div>
    ${(m.nomes || []).length ? `<p class="sub" style="margin:4px 0 0">${esc(m.nomes.join(', '))}</p>` : ''}
    ${m.comandas ? `<p class="sub">${ic('info')} Esta mesa tem contas separadas por pessoa: aqui aparece só o que está na conta da mesa. Peça ao atendente a sua parte.</p>` : ''}
    <div class="pq-itens">${val.length ? htmlBlocosConta(val) : '<div class="sub">Nada lançado ainda.</div>'}</div>
    ${linhasConta(cn, pqId)}
    <div class="total-linha forte"><span>Total${cn.temDez ? ' com 10%' : ''}</span><span>${R(cn.com)}</span></div>
    ${cn.pago ? `<div class="total-linha"><span>Já pago</span><span>− ${R(cn.pago)}</span></div><div class="falta-conta"><span>FALTA</span><b>${R(cn.falta)}</b>${cn.temDez ? `<small>sem 10%: ${R(cn.faltaSem)}</small>` : ''}</div>` : ''}
    ${cn.temDez ? `<p class="sub" style="margin:6px 0 0">${esc(AVISO_10)}</p>` : ''}</div>`;
  if (cn.falta > 0) h += `<div class="card pq-div"><h3 style="margin:0 0 8px">${ic('call_split')} Dividir a conta</h3>
    <div class="desc-tipo"><button class="chip ${modo === 'iguais' ? 'on' : ''}" data-a="pqModo" data-c="iguais">Partes iguais</button><button class="chip ${modo === 'pers' ? 'on' : ''}" data-a="pqModo" data-c="pers">Cada um paga um valor</button></div>
    ${modo === 'iguais' ? `<div class="entre" style="margin:12px 0 8px;gap:8px;flex-wrap:nowrap"><span>Quantas pessoas?</span><span class="linha" style="flex:none;flex-wrap:nowrap"><button class="bt-ic borda" data-a="pqN" data-c="-1" aria-label="Menos pessoas">${ic('remove')}</button><b style="font-size:22px;min-width:28px;text-align:center">${nD}</b><button class="bt-ic borda" data-a="pqN" data-c="1" aria-label="Mais pessoas">${ic('add')}</button></span></div>
      <div class="pq-cada"><b>${R(nD > 1 ? r2(cn.falta / nD) : cn.falta)}</b><span>${nD > 1 ? 'para cada um' : 'uma pessoa paga tudo'}${cn.temDez ? ` · ${R(nD > 1 ? r2(cn.faltaSem / nD) : cn.faltaSem)} sem os 10%` : ''}</span></div>${cn.pago ? `<p class="sub" style="margin:6px 0 0">Dividindo o que falta (${R(cn.falta)}).</p>` : ''}`
    : `<p class="sub" style="margin:10px 0 6px">Escreva quanto cada um vai pagar${cn.pago ? ' do que falta' : ''}. Fica só no seu celular.</p>
      <div class="pq-pers">${pers.map((p, i) => `<div class="pq-p"><input id="pqNome${i}" class="inp" data-pq="nome" data-i="${i}" autocomplete="off" placeholder="Pessoa ${i + 1}" value="${esc(p.nome || '')}"><span class="desc-pre">R$</span><input id="pqV${i}" class="inp pq-v" data-pq="v" data-i="${i}" inputmode="decimal" enterkeyhint="done" autocomplete="off" placeholder="0,00" value="${esc(p.v || '')}"><button class="bt-ic" data-a="pqTiraP" data-i="${i}" aria-label="Tirar esta pessoa">${ic('close')}</button></div>`).join('')}</div>
      <div class="linha" style="margin-top:8px"><button class="bt" data-a="pqAddP">${ic('person_add')} Mais uma pessoa</button><button class="bt ton" data-a="pqResto">${ic('balance')} Dividir o resto nos vazios</button></div>
      <div class="pq-soma" id="pqSoma">${pqSomaHtml(cn.falta, pers)}</div>`}</div>`;
  h += `<div class="card"><button class="bt pri grande bloco" data-a="pqPdf">${ic('picture_as_pdf')} Ver a conta em PDF</button>
    <p class="sub" style="margin-bottom:0;text-align:center">O PDF sai com a divisão escolhida. A conta é para conferir: o pagamento é com o garçom, na maquininha ou no PIX.</p></div>`;
  return topo + `<div class="pag-estreita">${h}</div>`;
};
// Divisão personalizada da plaquinha: só no aparelho do cliente (localStorage, por mesa e abertura)
const pqChave = m => 'st-pq-' + pqId + '-' + (m && m.abertaEm);
function pqPers(m) { if (!S.ui.pqPers || S.ui.pqPersK !== pqChave(m)) { S.ui.pqPersK = pqChave(m); S.ui.pqPers = LS.get(pqChave(m), null) || [{ nome: '', v: '' }, { nome: '', v: '' }]; } return S.ui.pqPers; }
function pqGuardar() { if (PQ.m) LS.set(pqChave(PQ.m), S.ui.pqPers || []); }
const pqNum = v => { let s = String(v || '').replace(/[^\d.,]/g, ''); if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.'); const x = parseFloat(s); return x > 0 ? r2(x) : 0; };
function pqSomaHtml(alvo, pers) {
  const soma = r2(pers.reduce((s, p) => s + pqNum(p.v), 0)), dif = r2(alvo - soma);
  return `<div class="total-linha"><span>Soma das partes</span><b>${R(soma)}</b></div><div class="total-linha ${Math.abs(dif) < 0.01 ? 'ok' : 'falta'}"><span>${Math.abs(dif) < 0.01 ? 'Fechou a conta' : dif > 0 ? 'Ainda falta dividir' : 'Passou da conta'}</span><b>${Math.abs(dif) < 0.01 ? ic('check_circle') : R(Math.abs(dif))}</b></div>`;
}
document.addEventListener('input', e => {
  const el = e.target; if (!el.dataset || !el.dataset.pq || !S.ui.pqPers) return; const p = S.ui.pqPers[+el.dataset.i]; if (!p) return;
  p[el.dataset.pq] = el.value; ultTecla = agora(); pqGuardar(); const s = $('#pqSoma'); if (s && PQ.m) s.innerHTML = pqSomaHtml(contaMesa(PQ.m).falta, S.ui.pqPers);
});
A.pqModo = d => { S.ui.pqModo = d.c; render(); };
A.pqAddP = () => { if (!PQ.m) return; pqPers(PQ.m).push({ nome: '', v: '' }); pqGuardar(); SUJO = true; render(); };
A.pqTiraP = d => { if (!PQ.m) return; const l = pqPers(PQ.m); l.splice(+d.i, 1); if (!l.length) l.push({ nome: '', v: '' }); pqGuardar(); SUJO = true; render(); };
A.pqResto = () => {
  if (!PQ.m) return; const l = pqPers(PQ.m); const alvo = contaMesa(PQ.m).falta; const vaz = l.filter(p => !pqNum(p.v));
  const resto = r2(alvo - l.reduce((s, p) => s + pqNum(p.v), 0));
  if (!vaz.length) { toast(resto > 0.009 ? 'Toque em Mais uma pessoa para dividir o resto' : 'Não há resto para dividir'); return; }
  if (resto <= 0.009) { toast('Não há resto para dividir'); return; }
  const cada = Math.floor(resto / vaz.length * 100) / 100; vaz.forEach((p, i) => { p.v = String(i === vaz.length - 1 ? r2(resto - cada * (vaz.length - 1)) : cada).replace('.', ','); });
  pqGuardar(); SUJO = true; render();
};
A.pqMesa = d => {
  F.pqMesa = d.c; S.ui.pqN = 0; pqOuvir(d.c); render();
  // um registro só no histórico da mesa (não vai para Contas para enviar)
  const t = agora(); DB.mutate('mesas', d.c, m => { if (!m || m.vinculo) return undefined; if ((m.log || []).some(l => /viu a conta pela plaquinha/.test(l.o) && t - l.t < 300000)) return undefined; m.log = (m.log || []).concat({ t, quem: 'cliente', o: 'viu a conta pela plaquinha da mesa' }); return m; }).catch(() => {});
};
A.pqTrocar = () => { F.pqMesa = ''; pqOuvir(''); render(); };
A.pqN = d => { const m = PQ.m; if (!m) return; S.ui.pqN = Math.max(1, Math.min(40, (S.ui.pqN || nDivMesa(m)) + (+d.c))); render(); };
A.pqPdf = () => {
  if (!PQ.m || !pqId) return; const pers = S.ui.pqModo === 'pers' ? pqPers(PQ.m).filter(p => pqNum(p.v) > 0).map((p, i) => ({ nome: (p.nome || '').trim() || 'Pessoa ' + (i + 1), v: pqNum(p.v) })) : null;
  return pdfConta(pqId, '', S.ui.pqN || nDivMesa(PQ.m), { abrir: true, pers: pers && pers.length ? pers : null });
};
// --- página de pedido (delivery do WhatsApp) ---
let CARRINHO = LS.get('st-carrinho', []);
function salvarCarrinho() { LS.set('st-carrinho', CARRINHO); }
// Visual da página de pedido: categorias com ícone e cor (estética Google, R43; vitrine inspirada nos apps de delivery)
const CATS_PEDIDO = {
  'Circuito 2026': { ic: 'emoji_events', cor: '#b06000', bg: '#fef7e0', titulo: 'Circuito 2026 · lançamento' },
  'Burguers': { ic: 'lunch_dining', cor: '#c5221f', bg: '#fce8e6', sub: 'Todos no pão brioche artesanal. Versão sem trigo: pão sem glúten +R$ 5.' },
  'Combo do burguer': { ic: 'fastfood', cor: '#9334e6', bg: '#f3e8fd', titulo: 'Complete com o combo', sub: 'Só na compra de um burguer: escolha o burguer e leve junto fritas + brownie ou alfajor + bebida.' },
  'Aperitivos': { ic: 'tapas', cor: '#188038', bg: '#e6f4ea', titulo: 'Aperitivos para começar ou dividir' },
  'Combos da mesa': { ic: 'dinner_dining', cor: '#1a73e8', bg: '#e8f0fe', titulo: 'Combos para dividir' },
  'Acompanhamentos e sobremesas': { ic: 'icecream', cor: '#d01884', bg: '#fde7f3', titulo: 'Acompanhamentos e doces' },
  'Sobremesas': { ic: 'cake', cor: '#d01884', bg: '#fde7f3', titulo: 'Sobremesas da casa' },
  'Bebidas': { ic: 'local_bar', cor: '#007b83', bg: '#e4f7fb' },
  'Combos do bar': { ic: 'liquor', cor: '#007b83', bg: '#e4f7fb', titulo: 'Combos do bar', sub: 'Para a mesa: sai mais em conta que separado.' },
  // Etapa 4.3 (JP, 29/11/2026): os exclusivos do iFood entram no link, rumo a ter aqui tudo o que tem lá, mais barato
  'Lado B': { ic: 'star', cor: '#6a1b9a', bg: '#f3e5f5', titulo: 'Seu Trem Lado B' },
  'Só no iFood': { ic: 'local_fire_department', cor: '#c5221f', bg: '#fce8e6', titulo: 'Desafio Seu Trem', chip: 'Desafio' }
};
// Etapa 4.4 (R50): categoria criada na base que não está aqui entra no fim, com o visual padrão
const ORDEM_CATS = ['Circuito 2026', 'Burguers', 'Só no iFood', 'Lado B', 'Combo do burguer', 'Aperitivos', 'Combos da mesa', 'Acompanhamentos e sobremesas', 'Sobremesas', 'Bebidas', 'Combos do bar'];
const CAT_FORA_LINK = new Set(['Adicionais', 'Tabacaria']); // Tabacaria (payol): só no salão (JP, 07/12/2026)
const catK = n => CATS_PEDIDO[n] || { ic: 'restaurant_menu', cor: '#3c4043', bg: '#f1f3f4' };
// Glúten no link (etapa 4.4): o que a ficha técnica diz (resumo em fichas/main); sem ficha, o que o cardápio marca
let GL_LINK = null;
function glLink(p) {
  const r = GL_LINK && GL_LINK[String(p.cod)];
  if (r === 'tem glúten' || r === 'adaptável' || r === 'sem glúten') return r;
  const g = String(p.gl || '');
  if (/trigo|oniprato/.test(g)) return 'tem glúten';
  if (p.tipo === 'burguer' || /isca|onion|pao/.test(g)) return 'adaptável';
  return '';
}
function glLinkHtml(p, longo) {
  const r = glLink(p); if (!r) return '';
  const t = { 'tem glúten': ['gl-tem', 'Contém glúten'], 'adaptável': ['gl-adapt', longo ? 'Tem glúten, mas dá para fazer sem: avise na observação do pedido' : 'Dá para fazer sem glúten'], 'sem glúten': ['gl-sem', 'Sem glúten'] }[r];
  return `<span class="gl-link ${t[0]}">${ic('grain')} ${esc(t[1])}</span>`;
}
function icProd(p) {
  if (!p) return 'restaurant';
  if (p.tipo === 'burguer') return 'lunch_dining';
  if (p.tipo === 'comboBurguer') return 'fastfood';
  if (p.chapa === 'quesadilla') return 'local_pizza';
  if (p.espeto) return 'kebab_dining';
  if ([21, 24, 51].includes(p.cod)) return 'eco';
  if ([22, 23, 25, 81, 82].includes(p.cod)) return 'fastfood';
  if (p.cod === 83) return 'cake'; if (p.cod === 84) return 'cookie'; if (p.cod === 53 || p.cod === 58) return 'icecream'; if (p.cod === 55) return 'star';
  if (p.cod === 41 || p.cod === 42) return 'dinner_dining'; if (p.cod === 43) return 'groups'; if (p.cod === 50) return 'emoji_events';
  if (p.cod === 89) return 'cookie';
  if (p.cat === 'Sobremesas') return 'cake';
  if (p.cod === 108) return 'sports_bar';
  if (p.cat === 'Combos do bar') return 'liquor';
  const ic1 = { 91: 'local_drink', 92: 'water_full', 93: 'sports_bar', 94: 'glass_cup', 95: 'local_bar', 96: 'water_full', 97: 'water_drop', 98: 'water_drop', 99: 'local_drink', 100: 'sports_bar', 101: 'sports_bar', 102: 'sports_bar', 107: 'liquor' }[p.cod];
  return ic1 || (p.cat === 'Bebidas' ? 'local_bar' : 'restaurant');
}
function inclusoCombo(c) {
  const beb = { sucoRefri: ['local_drink', 'Suco ou refri'], soda: ['glass_cup', 'Soda italiana'], cerveja: ['sports_bar', 'Cerveja'], drink: ['local_bar', 'Drink da casa'] }[c.bebida];
  return [['fastfood', 'Fritas'], ['cake', 'Brownie ou alfajor'], beb];
}
function htmlInclusos(lista, grande) { return `<div class="inclusos ${grande ? 'g' : ''}">` + lista.map(([i, t]) => `<span class="incl">${ic(i)}<small>${esc(t)}</small></span>`).join('<span class="mais">+</span>') + '</div>'; }
function inclusosDe(p) {
  if (p.tipo === 'comboBurguer') return [['lunch_dining', 'Burguer']].concat(inclusoCombo(p));
  if (p.cod === 41) return [['lunch_dining', 'Burguer'], ['local_pizza', 'Quesadilla']];
  if (p.cod === 42) return [['lunch_dining', 'Burguer'], ['local_pizza', 'Quesadilla'], ['kebab_dining', 'Espeto']];
  if (p.cod === 43) return [['lunch_dining', '2 burguers'], ['local_pizza', '2 quesadillas'], ['kebab_dining', '2 espetos'], ['icecream', 'Sobremesa']];
  if (p.cod === 50) return [['eco', 'Filezinhos'], ['lunch_dining', 'Burguer'], ['icecream', 'Sobremesa']];
  if (p.cod === 55) return [['local_pizza', 'Quesadilla'], ['lunch_dining', 'Burguer'], ['icecream', 'Sobremesa']];
  return null;
}
function precoCard(p) {
  if (p.precoLivre) return 'R$ 17 a 30';
  if (p.tipo === 'comboBurguer') return '+ ' + R(p.preco) + ' no burguer';
  if (p.cod === 41 || p.cod === 42) return 'a partir de ' + R(p.preco);
  if (p.grupos && p.grupos.some(g => g.ops.some(o => o.mais))) return 'a partir de ' + R(p.preco);
  return R(p.preco);
}
function cardProduto(p) {
  const k = catK(p.cat); const inc = inclusosDe(p);
  const n = CARRINHO.filter(i => i.cod === p.cod).length;
  return `<button class="pc${esgotado(p.cod) ? ' esg' : ''}" data-a="cliProd" data-c="${p.cod}">
    <div class="pc-img${p.foto ? ' foto' : ''}" style="background:${k.bg};color:${k.cor}">${p.foto ? `<img src="${esc(p.foto)}" alt="" loading="lazy">` : ic(icProd(p))}${p.selo ? `<span class="selo">${esc(p.selo)}</span>` : ''}${n ? `<span class="qtd">${n}</span>` : ''}</div>
    <div class="pc-corpo"><div class="pc-nome">${esc(p.nome)}</div>
    ${inc ? htmlInclusos(inc) : (p.desc ? `<div class="pc-desc">${esc(p.desc)}</div>` : '')}
    ${p.economia ? `<div class="pc-eco">${esc(p.economia.split('·').pop().trim())}</div>` : ''}
    ${p.tipo === 'comboBurguer' ? `<div class="so-burguer">${ic('info')} Só na compra de um burguer</div>` : ''}
    ${glLinkHtml(p)}${avisoFaltaHtml(p.cod, 'pc')}
    <div class="pc-pe"><b>${precoCard(p)}</b><span class="pc-add">${ic('add')}</span></div></div></button>`;
}
function topoPedido(compacto) {
  if (compacto) return `<div class="cli-topo"><div class="n">${esc(NOME_CURTO)}</div></div>`;
  return `<div class="hero"><div class="hero-in"><div class="hero-logo">ST</div><div><div class="hero-n">${esc(NOME_CURTO)}</div><div class="hero-s">Plant-based · um trem feito procê desde 2020</div></div></div>
    <div class="hero-chips"><span>${ic('hail')} Retirada pelo Uber Flash</span><span>${ic('two_wheeler')} Entrega por moto</span><span>${ic('payments')} PIX ou cartão</span><span>${ic('eco')} 100% vegano</span></div></div>`;
}
// Cardápio original na página de pedido (JP, 24/11/2026): prévia do verso no alto; o toque abre o cardápio completo
// (frente e verso, o mesmo PDF do WhatsApp) para ler com calma e voltar ao pedido.
const CARDAPIO_IMG = { previa: 'img/cardapio-verso.jpg', completo: 'img/cardapio-completo.jpg', pdf: 'img/cardapio-seu-trem.pdf' };
const MSG_DUVIDA = 'Ei Trem, tô olhando o cardápio e me bateu uma dúvida: ';
const waCasa = () => cfg().whatsapp || '31993096150';
function previaCardapio() {
  return `<div class="cp">
    <button class="cp-img" data-a="verCardapio" aria-label="Abrir o cardápio completo"><img src="${CARDAPIO_IMG.previa}" alt="Cardápio Seu Trem"><span class="cp-selo">${ic('menu_book')} Toque para ver o cardápio completo</span></button>
    <p class="cp-txt">Se preferir, leia o cardápio original e depois volte para selecionar seu pedido: fica mais gostoso de ler.</p>
    <a class="bt verde bloco cp-wa" href="${wa(waCasa(), MSG_DUVIDA)}" target="_blank" rel="noopener">${ic('chat')} Qualquer dúvida toque aqui</a></div>`;
}
// Aviso do link (etapa 4.5, JP 29/11/2026): o cliente entender que aqui sai mais em conta que no iFood, sem atacar o
// iFood. Texto APROVADO por JP em 30/11/2026. Os 30% da entrega são
// estimativa de JP; a diferença de preço vem do cardápio (iFood x salão, prints de 30/11). A frase fala só do
// cardápio da casa porque Desafio e 76 a 79 não saem mais baratos que no iFood (JP aprovou o ajuste em 30/11).
const AVISO_LINK = {
  t: 'Pedindo por aqui, sai mais em conta',
  txt: 'Os pratos do cardápio da casa saem mais em conta por aqui. No iFood, o preço carrega as taxas do aplicativo, e ainda entram a taxa de serviço e a entrega deles.',
  dica: 'Quando a gente avisar que o seu pedido está pronto, chame um Uber Flash para buscar: pelas nossas contas, costuma sair uns 30% mais barato que a entrega do iFood.'
};
const avisoLink = () => `<div class="aviso-link"><div class="al-t">${ic('savings')} ${esc(AVISO_LINK.t)}</div><p>${esc(AVISO_LINK.txt)}</p><p class="al-dica">${ic('hail')} ${esc(AVISO_LINK.dica)}</p></div>`;
function telaCardapioCompleto() {
  return `<div class="cc-topo"><button class="bt pri" data-a="fecharCardapio">${ic('arrow_back')} Voltar para o pedido</button><span class="esp"></span><a class="bt txt" href="${CARDAPIO_IMG.pdf}" target="_blank" rel="noopener">${ic('picture_as_pdf')} PDF</a></div>
    <div class="cc"><p class="sub" style="text-align:center;margin:10px 16px">Afaste dois dedos na tela para ampliar.</p><img src="${CARDAPIO_IMG.completo}" alt="Cardápio Seu Trem completo, frente e verso">
    <div style="padding:16px"><button class="bt verde grande bloco" data-a="fecharCardapio">${ic('shopping_bag')} Voltar e fazer o pedido</button>
    <a class="bt bloco" style="margin-top:10px" href="${wa(waCasa(), MSG_DUVIDA)}" target="_blank" rel="noopener">${ic('chat')} Qualquer dúvida toque aqui</a></div></div>`;
}
A.verCardapio = () => { S.ui.rolPedido = window.scrollY; S.ui.verCardapio = true; try { history.pushState({ cardapio: 1 }, ''); } catch (e) {} window.scrollTo(0, 0); render(); };
A.fecharCardapio = () => { if (history.state && history.state.cardapio) { history.back(); return; } fecharCardapio(); };
function fecharCardapio() { if (!S.ui.verCardapio) return; S.ui.verCardapio = false; pintar(); window.scrollTo(0, S.ui.rolPedido || 0); }
window.addEventListener('popstate', () => { if (VIEW === 'pedido') fecharCardapio(); });
TELAS.pedido = () => {
  if (S.cfg === undefined) return '<div class="carregando">Carregando…</div>';
  if (S.ui.pedidoFeito) return topoPedido(true) + telaPedidoFeito();
  if (S.ui.checkout) return topoPedido(true) + telaCheckout();
  if (S.ui.verCardapio) return telaCardapioCompleto();
  // O brownie e o alfajor de R$ 10 só aparecem quando a sacola já tem uma sobremesa montada
  const comSob = temSobremesaMontada(CARRINHO);
  const lista = C.itens.filter(p => p.tipo !== 'adicional' && !CAT_FORA_LINK.has(p.cat) && !p.soSalao && p.ativo !== false && !(p.tipo === 'comboMesa' && p.partes.length === 1) && (comSob || !ADD_SOBREMESA[p.cod]));
  const q = norm(F.buscaCli || '');
  const filtra = p => !q || norm(p.nome + ' ' + (p.desc || '')).includes(q);
  const ordem = ORDEM_CATS.concat([...new Set(lista.map(p => p.cat))].filter(n => n && !ORDEM_CATS.includes(n)));
  const cats = ordem.map(n => ({ n, i: lista.filter(p => p.cat === n && filtra(p)) })).filter(c => c.i.length);
  const tot = subtotal(CARRINHO);
  let h = topoPedido(false);
  h += `<div class="pag-estreita pedido" style="padding-bottom:0">${avisoLink()}${previaCardapio()}</div>`;
  h += `<div class="cats-nav" data-rola="cats">${cats.map(c => `<button class="cat-chip" data-a="irCat" data-c="${esc(c.n)}">${ic(catK(c.n).ic)} ${esc(catK(c.n).chip || c.n)}</button>`).join('')}</div>`;
  h += `<div class="pag-estreita pedido" style="padding-bottom:110px">
    <div class="busca" style="margin:4px 0 14px">${ic('search')}<input id="buscaCli" data-f="buscaCli" data-vivo placeholder="Buscar no cardápio" value="${esc(F.buscaCli || '')}" autocomplete="off"></div>`;
  if (!q) h += `<div class="sec-t">Destaques da casa</div><div class="destaques" data-rola="destaques">${[P[50], P[30], P[43]].map(p => { const k = CATS_PEDIDO[p.cat]; return `<button class="dq${p.foto ? ' com-foto' : ''}" data-a="cliProd" data-c="${p.cod}" style="background:${k.bg}">${p.foto ? `<div class="dq-foto"><img src="${esc(p.foto)}" alt=""></div>` : `<div class="dq-ic" style="color:${k.cor}">${ic(icProd(p))}</div>`}${p.selo ? `<span class="selo-in">${esc(p.selo)}</span>` : ''}<b class="dq-n">${esc(p.cod === 30 ? 'Combo do burguer' : p.nome)}</b>${p.cod === 30 ? `<div class="so-burguer">${ic('info')} Só na compra de um burguer</div>` : ''}${htmlInclusos(inclusosDe(p))}${p.economia ? `<div class="pc-eco">${esc(p.economia)}</div>` : ''}<div class="dq-p">${precoCard(p)}</div></button>`; }).join('')}</div>`;
  cats.forEach(c => {
    const k = catK(c.n);
    h += `<div class="sec" id="cat-${norm(c.n).replace(/\W+/g, '-')}"><div class="sec-t"><span class="sec-ic" style="background:${k.bg};color:${k.cor}">${ic(k.ic)}</span>${esc(k.titulo || c.n)}</div>${k.sub ? `<div class="sec-sub">${esc(k.sub)}</div>` : ''}<div class="grade-p">${c.i.map(cardProduto).join('')}</div></div>`;
  });
  if (!cats.length) h += '<div class="vazio">Nada encontrado.</div>';
  h += `<p class="sub" style="text-align:center;margin-top:28px">${esc(FRASE)}</p></div>`;
  if (CARRINHO.length) h += `<div class="carrinho-bar"><button class="bt-sacola" data-a="irCheckout"><span class="sac-n">${CARRINHO.length}</span><span>Ver sacola</span><b>${R(tot)}</b></button></div>`;
  return h;
};
A.irCat = d => { const el = document.getElementById('cat-' + norm(d.c).replace(/\W+/g, '-')); if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 64, behavior: 'smooth' }); };
A.cliProd = d => { if (esgotado(+d.c)) { toast(P[+d.c].nome + ': esgotado hoje'); return; } const p = trocaAddSobremesa(P[+d.c], CARRINHO); modalItem(p, it => { CARRINHO.push(it); salvarCarrinho(); toast(it.nome + ' na sacola'); render(); }, { botao: 'Pôr na sacola', cliente: true }); };
A.irCheckout = () => { S.ui.checkout = true; window.scrollTo(0, 0); render(); };
A.voltarCardapio = () => { S.ui.checkout = false; render(); };
A.tirarCarrinho = d => { CARRINHO.splice(+d.i, 1); salvarCarrinho(); render(); };
A.repetirItem = d => { const it = clone(CARRINHO[+d.i]); it.uid = uid(); CARRINHO.splice(+d.i + 1, 0, it); salvarCarrinho(); render(); };
function opcao(a, v, atual, i, t, s) { return `<button class="opcao ${atual === v ? 'on' : ''}" data-a="${a}" data-c="${v}">${ic(i)}<span><b>${t}</b><small>${s}</small></span>${ic(atual === v ? 'radio_button_checked' : 'radio_button_unchecked')}</button>`; }
function telaCheckout() {
  if (conferirAddsSobremesa(CARRINHO)) { salvarCarrinho(); toast('Sem sobremesa montada na sacola: o brownie ou o alfajor extra voltou ao preço avulso'); }
  const tot = subtotal(CARRINHO);
  if (F.pNomeC == null) { const u = LS.get('st-cliente', {}); F.pNomeC = u.nome || ''; F.pTelC = u.tel || ''; }
  const tem = re => CARRINHO.some(i => (i.partes || []).some(p => re.test(p.nome)));
  const sug = [].concat(tem(/fritas|onion/i) ? [] : [P[81]], tem(/suco|refri|cerveja|soda|drink|pilsen|água|agua/i) ? [] : [P[91], P[92]], tem(/brownie|alfajor|sobremesa/i) ? (temSobremesaMontada(CARRINHO) && !CARRINHO.some(i => ADD_SOBREMESA[i.cod]) ? [P[88], P[89]] : []) : [P[83], P[84]]).filter(ativo).slice(0, 4);
  return `<div class="pag-estreita pedido" style="padding-bottom:40px"><button class="bt txt" data-a="voltarCardapio">${ic('arrow_back')} Voltar ao cardápio</button>
    <div class="etapa"><div class="etapa-t"><span class="etapa-n">1</span> Sua sacola</div>
      <div class="itens">${CARRINHO.map((it, i) => { const p = P[it.cod] || {}; const k = CATS_PEDIDO[p.cat] || {}; return `<div class="item"><span class="it-ic" style="background:${k.bg};color:${k.cor}">${ic(icProd(p))}</span><div class="corpo"><div class="nm">${esc(it.nome)}</div>${descItem(it).map(l => `<div class="troca">${esc(l)}</div>`).join('')}</div><div class="pr">${R(precoItem(it))}<div class="qtd-bt"><button class="bt-ic" data-a="tirarCarrinho" data-i="${i}" title="Tirar">${ic('remove_circle_outline')}</button><button class="bt-ic" data-a="repetirItem" data-i="${i}" title="Mais um igual">${ic('add_circle_outline')}</button></div></div></div>`; }).join('') || '<div class="vazio">Sua sacola está vazia.</div>'}</div>
      ${sug.length && CARRINHO.length ? `<div class="sub" style="margin:14px 0 8px">Peça também</div><div class="sugs" data-rola="sugs">${sug.map(p => `<button class="sug" data-a="cliProd" data-c="${p.cod}"><span class="sug-ic" style="background:${catK(p.cat).bg};color:${catK(p.cat).cor}">${ic(icProd(p))}</span><span class="sug-n">${esc(p.nome.replace(' (acompanha)', ''))}</span><b>${R(p.preco)}</b></button>`).join('')}</div>` : ''}</div>
    <div class="etapa"><div class="etapa-t"><span class="etapa-n">2</span> Você</div>${campo('Nome', 'pNomeC', '')}${campo('WhatsApp (com DDD)', 'pTelC', '31 9…', 'tel', 'tel')}
      <div style="margin-top:4px">${campo('Observação para a cozinha (opcional)', 'pObs', 'ex.: sem cebola')}</div></div>
    <div class="etapa"><div class="total-linha forte"><span>Itens</span><span>${R(tot)}</span></div>
      <div class="fim-wa">${ic('chat')}<span>Pagamento e entrega (Uber Flash ou moto) a gente combina com você no WhatsApp, com o frete certinho.</span></div>
      <label class="sub" style="display:flex;gap:8px;align-items:flex-start;margin:12px 0 14px"><input type="checkbox" data-f="pLgpd" ${F.pLgpd ? 'checked' : ''} style="margin-top:3px"> ${esc(LGPD)}</label>
      <button class="bt verde grande bloco bt-fim" data-a="finalizarPedido" ${CARRINHO.length ? '' : 'disabled'}>${ic('send')} Clique aqui para escolher a forma de pagamento e a forma de entrega</button></div></div>`;
}
A.cliEnt = d => { F.entrega = d.c; render(); };
A.cliPg = d => { F.pgto = d.c; render(); };
A.finalizarPedido = async (d, el) => {
  const nome = (F.pNomeC || '').trim(), tel = soDig(F.pTelC);
  if (!nome || tel.length < 10) { toast('Nome e WhatsApp com DDD'); return; }
  if (!F.pLgpd) { toast('Marque a autorização para seguir'); return; }
  // v52: acabou enquanto a pessoa montava a sacola
  const acabou = CARRINHO.filter(i => esgotado(i.cod)); if (acabou.length) { toast('Esgotou agora: ' + [...new Set(acabou.map(i => i.nome))].join(', ') + '. Tire da sacola para seguir'); return; }
  el.disabled = true;
  try {
    LS.set('st-cliente', { nome, tel });
    // etapa 1.2 (30/11/2026): se uma tentativa parou no meio (número e cliente já gravados, pedido não), o novo toque
    // reaproveita o mesmo número e não conta o pedido duas vezes para o cliente
    const fp = S.ui.finPend && S.ui.finPend.tel === tel ? S.ui.finPend : (S.ui.finPend = { tel });
    if (!fp.num) { const c = await DB.mutate('config', 'main', x => { x.seqPedido = (x.seqPedido || 0) + 1; return x; }); fp.num = c.seqPedido; }
    const num = fp.num;
    if (!fp.nPedido) { const cl = await DB.mutate('clientes', telWa(tel), x => { x = x || { nome, tel: telWa(tel), pedidos: 0, visitas: 0, criadoEm: agora() }; x.nome = nome; x.pedidos = (x.pedidos || 0) + 1; x.lgpd = true; x.ultimo = agora(); return x; }); fp.nPedido = cl.pedidos; }
    const nPedido = fp.nPedido; const id = fp.id || (fp.id = 'p' + num + '-' + uid().slice(0, 4)); const t = agora();
    const itens = CARRINHO.map(i => Object.assign({}, i, { enviado: true }));
    if (F.pObs) { const alvo = itens.find(i => temSetor(i, 'cozinha')) || itens[0]; const pt = alvo.partes.find(x => x.setor === 'cozinha') || alvo.partes[0]; pt.obs = [pt.obs, F.pObs].filter(Boolean).join(', '); }
    // v22 (JP, 27/11/2026): o pedido vai para a cozinha como "aguardando pagamento"; entrega, frete e pagamento se
    // combinam no WhatsApp. Quando a base confirma o pagamento, o card fica verde e o tempo de preparo começa.
    const ped = { id, num, ts: t, noiteId: noiteId(), cliente: { nome, tel }, nPedido, itens, entrega: { tipo: null }, frete: 0, pagamento: null, status: 'pagamento', pg: { confirmado: false }, obs: F.pObs || '' };
    const base = { origem: 'whatsapp', ref: nome.split(' ')[0] + ' · #' + num, refId: id, nPedido, status: 'aguardando', pgPendente: false, entrega: null, criadoEm: t, inicio: t, ordem: t, por: 'cliente' };
    const ops = [];
    ['cozinha', 'bar'].forEach(s => { const g = itens.filter(i => temSetor(i, s)); if (g.length) { const cd = cardNovo(s, g, base); ops.push({ op: 'set', c: 'cards', id: cd.id, data: cd }); } });
    ops.push({ op: 'set', c: 'delivery', id, data: ped });
    await DB.batch(ops);
    S.ui.finPend = null;
    CARRINHO = []; salvarCarrinho(); S.ui.pedidoFeito = ped; S.ui.checkout = false; render(); window.scrollTo(0, 0);
    location.href = wa(cfg().whatsapp || WA_CASA, MSG_FIM_PEDIDO);
  } catch (e) { el.disabled = false; console.warn(e); toast(/permission/i.test((e && (e.code || e.message)) || '') ? 'A conexão com a gente caiu por um instante. Toque de novo no botão verde: sua sacola continua aqui.' : 'Não deu para finalizar agora (' + (e.message || e) + '). Toque de novo; se continuar, chame a gente no WhatsApp.'); }
};
function msgPedidoCliente(p) {
  let s = `Olá! Fiz o pedido ${p.num} pelo site.\n\n`;
  p.itens.forEach(it => { s += `• ${it.nome}: ${R(precoItem(it))}\n`; descItem(it).forEach(l => { s += `   ${l}\n`; }); });
  s += `\nItens: ${R(subtotal(p.itens))}\n`;
  s += p.entrega.tipo === 'moto' ? `Entrega em: ${[p.entrega.rua, p.entrega.numero, p.entrega.compl, p.entrega.bairro].filter(Boolean).join(', ')}\nAguardo o frete e o total.` : 'Retirada: eu chamo o Uber Flash.';
  s += `\nPagamento: ${p.pagamento === 'pix' ? 'PIX' : 'cartão'}`;
  if (p.entrega.tipo !== 'moto') s += p.pagamento === 'pix' ? '\nSegue o comprovante do PIX:' : '\nSegue o comprovante do cartão:';
  return s;
}
function telaPedidoFeito() {
  const p = S.ui.pedidoFeito; const tot = subtotal(p.itens); const casa = cfg().whatsapp || WA_CASA;
  let h = `<div class="pag-estreita"><div class="card"><h2>${ic('check_circle')} Pedido ${p.num} recebido!</h2>`;
  // v22: pagamento e entrega se combinam no WhatsApp
  if (!p.pagamento) {
    if (p.nPedido > 1) h += `<p class="sub">Que bom te ver de novo: é o seu ${ordinal(p.nPedido)} pedido com a gente.</p>`;
    return h + `<p>Itens: <b style="font-size:20px">${R(tot)}</b></p><p>Agora é só combinar com a gente no WhatsApp a forma de pagamento e a entrega. Assim que o pagamento for confirmado, a cozinha começa o seu pedido.</p>
      <a class="bt verde grande bloco" href="${esc(wa(casa, MSG_FIM_PEDIDO))}">${ic('chat')} Escolher pagamento e entrega no WhatsApp</a>
      <button class="bt txt bloco" style="margin-top:10px" data-a="novoPedido">Fazer outro pedido</button></div></div>`;
  }
  if (p.nPedido > 1) h += `<p class="sub">Que bom te ver de novo: é o seu ${ordinal(p.nPedido)} pedido com a gente.</p>`;
  if (p.entrega.tipo === 'moto') {
    h += `<p>Agora a gente calcula o frete para <b>${esc(p.entrega.bairro)}</b> e te manda o total no WhatsApp.</p><a class="bt verde grande bloco" href="${wa(casa, msgPedidoCliente(p))}" target="_blank">${ic('chat')} Abrir o WhatsApp</a>`;
  } else if (p.pagamento === 'pix') {
    const pix = pixCopiaCola(tot, 'P' + p.num);
    h += `<p>Total: <b style="font-size:22px">${R(tot)}</b></p><p>Pague no PIX e mande o comprovante no WhatsApp. ${p.nPedido > 1 ? 'Seu pedido já vai para a produção.' : 'Assim que o pagamento for confirmado, começamos.'}</p>
      ${pix ? `<div class="qr" data-qr="${esc(pix)}"></div><div class="sub">PIX copia e cola:</div><div class="copia">${esc(pix)}</div><button class="bt bloco" style="margin:8px 0" data-a="copiar" data-c="${esc(pix)}">${ic('content_copy')} Copiar o código PIX</button>` : `<p>Chave PIX: <b>${esc((cfg().pix || {}).chave || '')}</b></p>`}
      <a class="bt verde grande bloco" href="${wa(casa, msgPedidoCliente(p))}" target="_blank">${ic('send')} Mandar pedido e comprovante no WhatsApp</a>`;
  } else {
    h += `<p>Total: <b style="font-size:22px">${R(tot)}</b></p>`;
    h += p.pg.link ? `<p>Pague com cartão no link seguro da InfinitePay. Depois, mande o comprovante no WhatsApp.</p><a class="bt pri grande bloco" href="${esc(p.pg.link)}">${ic('credit_card')} Pagar com cartão</a>`
      : `<p>O link do cartão vem pelo WhatsApp em instantes.</p><a class="bt verde grande bloco" href="${wa(casa, msgPedidoCliente(p))}" target="_blank">${ic('chat')} Abrir o WhatsApp</a>`;
  }
  return h + `<button class="bt txt bloco" style="margin-top:10px" data-a="novoPedido">Fazer outro pedido</button></div></div>`;
}
A.novoPedido = () => { S.ui.pedidoFeito = null; render(); };

// --- volta da InfinitePay ---
TELAS.pago = () => {
  const topo = `<div class="cli-topo"><div class="n">${esc(NOME_CURTO)}</div><div class="frase">${esc(FRASE)}</div></div>`;
  const r = S.ui.pago;
  if (!r) return topo + '<div class="carregando">Conferindo o pagamento…</div>';
  const casa = cfg().whatsapp; const rec = PARAMS.get('receipt_url') || '';
  const txt = `Olá! Paguei o pedido ${r.num || ''} no ${PARAMS.get('capture_method') === 'pix' ? 'PIX' : 'cartão'} pela InfinitePay. Comprovante: ${rec}`;
  return topo + `<div class="pag-estreita"><div class="card" style="text-align:center">${r.paid ? `<h2>${ic('check_circle')} Pagamento confirmado!</h2><p>Para fechar, mande o comprovante no WhatsApp (é a nossa dupla conferência).</p>` : `<h2>Ainda não confirmamos o pagamento</h2><p class="sub">Se você pagou, mande o comprovante no WhatsApp que a gente confere.</p>`}
    <a class="bt verde grande bloco" href="${wa(casa, txt)}">${ic('send')} Mandar o comprovante no WhatsApp</a>${rec ? `<p><a href="${esc(rec)}" target="_blank">Ver comprovante</a></p>` : ''}</div></div>`;
};
async function iniciarPago() {
  const id = PARAMS.get('id'); const q = { order_nsu: PARAMS.get('order_nsu') || id, transaction_nsu: PARAMS.get('transaction_nsu'), slug: PARAMS.get('slug') };
  let res = { paid: false };
  try { res = await checarIP(q); } catch (e) {}
  const ped = await DB.get('delivery', id);
  if (ped) {
    const ip = { paid: !!res.paid, amount: res.amount || null, paid_amount: res.paid_amount || null, capture_method: res.capture_method || PARAMS.get('capture_method') || null, receipt_url: PARAMS.get('receipt_url') || null, slug: q.slug, transaction_nsu: q.transaction_nsu, em: agora() };
    const forma = ip.capture_method === 'pix' ? 'PIX (InfinitePay)' : 'Cartão (InfinitePay)';
    await DB.update('delivery', id, { pg: Object.assign({}, ped.pg, { ip, forma }) });
  }
  S.ui.pago = { paid: !!res.paid, num: ped ? ped.num : '' }; render();
}

// ================= abertura do dia (ETAPA 5, JP 29/11/2026) =================
// A imagem oficial de JP (img/abertura.jpg, gerada por ..\abertura\gerar-imagens.ps1) com 5 estrelas vazadas que se
// preenchem em 3 s, como as bolinhas da abertura do app do Circuito. Só na primeira abertura do dia em cada aparelho
// (dia de operação: vira às 6 h, para não voltar no meio da noite) e só nas telas da equipe. Um toque pula.
const AB_TELAS = ['inicio', 'base', 'garcom', 'cozinha', 'lista']; // mesa, conta, pedido e pago são do cliente
const AB_ARTE = 'img/abertura.jpg';
const AB_ESTRELA = 'M0 1219L9.5 1248L39.5 1249L16 1267L24.8 1295L0 1277.5L-24.8 1295L-16 1267L-39.5 1249L-9.5 1248Z';
function abertura() {
  const dia = diaComercial(agora());
  if (!AB_TELAS.includes(VIEW) || document.hidden || LS.get('st-abertura') === dia) return;
  const faixa = (y, h, cls) => `<svg y="${y}" width="900" height="${h}" viewBox="0 ${y} 900 ${h}"><g class="${cls}"><image href="${AB_ARTE}" width="900" height="1600"/></g></svg>`;
  const el = document.createElement('div'); el.className = 'abertura';
  el.innerHTML = `<svg class="ab-arte" viewBox="0 0 900 1600" role="img" aria-label="Sistema Seu Trem Veg Ltda. 100% vegano, desde 2020, BH, MG. Uma sociedade de Yuri Ruggio e João Clemente.">${faixa(0, 300, 'ab-topo')}${faixa(340, 840, 'ab-logo')}${faixa(1360, 240, 'ab-pe')}<g class="ab-estrelas">${[237, 343.5, 450, 556.5, 663].map(x => `<path transform="translate(${x} 0)" d="${AB_ESTRELA}"/>`).join('')}</g></svg>`;
  document.body.appendChild(el);
  let saiu = false;
  const sair = () => { if (saiu) return; saiu = true; el.classList.add('sai'); setTimeout(() => el.remove(), 650); };
  el.addEventListener('click', sair);
  // O relógio dos 3 s só começa com a imagem na tela; se ela não vier em 4 s, a abertura sai e o dia não conta
  const desiste = setTimeout(sair, 4000), im = new Image();
  im.onerror = sair;
  im.onload = () => {
    if (saiu) return; clearTimeout(desiste); LS.set('st-abertura', dia); el.classList.add('vai');
    el.querySelectorAll('.ab-estrelas path').forEach((p, i) => setTimeout(() => p.classList.add('on'), 300 + i * 460));
    setTimeout(sair, 3000);
  };
  im.src = AB_ARTE;
}
// Aparelho que ficou com a tela aberta de um dia para o outro: a volta é a primeira abertura do dia
document.addEventListener('visibilitychange', () => { if (!document.hidden && !$('.abertura')) abertura(); });

// ================= versão nova (v40, JP 08/12/2026) =================
// O atalho da tela de início do iPhone não precisa ser trocado a cada versão: ele abre sempre o mesmo link. Mas o iPhone
// guarda a página aberta na memória e pode seguir na versão velha. A cada 5 min (e ao voltar para o app) a tela confere
// se saiu versão nova e mostra a faixa "Atualizar". A TV da cozinha se atualiza sozinha, sem janela aberta nem gravação
// pendente.
const VERSAO = (() => { const s = document.querySelector('script[src*="app.js"]'); const m = s && /[?&]v=(\d+)/.exec(s.src); return m ? +m[1] : 0; })();
let VERSAO_NOVA = 0;
async function conferirVersao() {
  if (!VERSAO || !/^https?:$/.test(location.protocol) || document.hidden) return;
  try {
    const r = await fetch(location.pathname + '?versao=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return;
    const m = /app\.js\?v=(\d+)/.exec(await r.text()); const v = m ? +m[1] : 0;
    if (v > VERSAO && v !== VERSAO_NOVA) { VERSAO_NOVA = v; avisarVersao(); }
  } catch (e) {}
}
function avisarVersao() {
  if (VIEW === 'cozinha') { const tenta = () => { if (MODAL || REDE.pend) { setTimeout(tenta, 30000); return; } location.reload(); }; setTimeout(tenta, 5000); return; }
  if ($('.versao-nova')) return;
  const el = document.createElement('div'); el.className = 'versao-nova';
  el.innerHTML = `<span class="ms">system_update</span><span class="vn-t">Saiu uma versão nova do sistema</span><button class="bt pri">Atualizar</button>`;
  el.querySelector('button').addEventListener('click', () => location.reload());
  document.body.appendChild(el);
}

// ================= início =================
async function iniciar() {
  abertura(); // por cima do "Carregando…", enquanto o banco conecta
  try { DB = window.FIREBASE_CONFIG ? await dbNuvem(window.FIREBASE_CONFIG) : dbLocal(); DB.aoEstado = aoEstadoRede; if (MODO_TESTE) window.__st = { DB, S, G, congelar: v => DB.teste && DB.teste.congelar(v), reconectar: () => DB.reconectar('teste', true) }; }
  catch (e) { console.error(e); $('#app').innerHTML = `<div class="vazio">Não consegui conectar à nuvem (${esc(e.code || e.message)}). Confira a internet e recarregue.</div>`; return; }
  document.body.classList.toggle('tv', VIEW === 'cozinha');
  document.body.classList.toggle('teste', MODO_TESTE); document.documentElement.classList.toggle('teste', MODO_TESTE);
  if (MODO_TESTE) { try { await chegadaTeste(); } catch (e) { toast('Modo de teste: ' + (e.message || e)); } }
  if (VIEW === 'base') { assinar(['config', 'mesas', 'cards', 'delivery', 'fretes']); }
  else if (VIEW === 'garcom') { assinar(['config', 'mesas', 'cards']); }
  else if (VIEW === 'cozinha') { assinar(['config', 'cards']); }
  else if (VIEW === 'mesa') { assinar(['config']); DB.listenDoc('mesas', PARAMS.get('m'), m => { S.mesaCli = m; renderDados(); }); }
  else if (VIEW === 'pedido' || VIEW === 'conta') {
    assinar(['config']); if (VIEW === 'conta' && PARAMS.get('m')) pqOuvir(PARAMS.get('m'));
    // etapa 4.4: o glúten de cada produto vem do resumo da ficha técnica (se a leitura falhar, vale o do cardápio)
    if (VIEW === 'pedido') { try { DB.listenDoc('fichas', 'main', d => { const m = {}; (((d && d.resumo) || {}).produtos || []).forEach(x => { m[x.cod] = x.gluten; }); GL_LINK = m; renderDados(); }); } catch (e) { console.warn('glúten', e); } }
  }
  else if (VIEW === 'pago') { assinar(['config']); iniciarPago(); }
  else if (VIEW === 'lista') { iniciarLista(); }
  else if (VIEW === 'escala') { iniciarEscala(); }
  // Relógios no lugar, a cada 15 s, só nas telas da equipe; nada se redesenha por tempo (ver tique)
  if (['base', 'garcom', 'cozinha'].includes(VIEW)) setInterval(tique, 15000);
  if (AB_TELAS.includes(VIEW)) { setTimeout(conferirVersao, 20000); setInterval(conferirVersao, 300000); document.addEventListener('visibilitychange', conferirVersao); }
  render();
}
function tentarEu() {
  if (S.cfg && S.eu) { const p = (cfg().pessoas || []).find(x => x.id === S.eu.id); S.eu = p || null; } // v22: função nova vale na hora
  if (!S.eu && S.cfg) { S.eu = carregarEu(); if (S.eu && VIEW === 'cozinha') telaLigada(); }
}
iniciar();
})();