/* Seu Trem · conversa semanal entre o fiscal e o sistema de atendimento (R60, JP 25/11/2026)
   Lógica comum à base (navegador) e ao script de terça do fiscal (Node: conversa_semanal.js), para os dois lados
   fazerem exatamente a mesma conta:
   - catalogoAchar / insumoPeloFiscal: o preço de compra de um insumo da ficha técnica pela última nota do fiscal;
   - montarRelatorioSistema: o "Relatório do sistema para o fiscal" da semana.
   Formatos: dossiê do ST - Fiscal e controle financeiro e Documentos\Conversa fiscal e sistema - formato dos relatórios semanais.txt */
(function (raiz) {
  'use strict';
  const FISCAL_TIPO = 'seu-trem/fiscal-para-sistema', SISTEMA_TIPO = 'seu-trem/sistema-para-fiscal';
  const r2 = v => Math.round((+v || 0) * 100) / 100;
  const numBR = v => { const n = parseFloat(String(v == null ? '' : v).replace(/\s/g, '').replace(',', '.')); return isFinite(n) ? n : 0; };
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  const FORA = ['de', 'da', 'do', 'das', 'dos', 'e', 'com', 'o', 'a', 'os', 'as', 'p', 'para'];
  function sing(w) { if (w.length <= 3 || /\d/.test(w)) return w; if (/[oa]es$/.test(w)) return w.slice(0, -3) + 'ao'; if (/[^s]s$/.test(w)) return w.slice(0, -1); return w; }
  function tokens(s) { return norm(s).replace(/(\d)\s+(ml|g|kg|l)\b/g, '$1$2').replace(/[^a-z0-9.,°\s]/g, ' ').split(/\s+/).map(w => w.replace(/^[.,]+|[.,]+$/g, '')).filter(Boolean).map(sing).filter(w => !FORA.includes(w)); }
  const pesoNome = nome => { const m = norm(nome).match(/(\d+(?:[.,]\d+)?)\s*(kg|g|ml|l)\b/); if (!m) return null; let q = numBR(m[1]); if (m[2] === 'kg' || m[2] === 'l') q *= 1000; return { q, u: (m[2] === 'kg' || m[2] === 'g') ? 'g' : 'ml' }; };
  const qtdPacote = nome => { const m = norm(nome).match(/\((?:pacote |pct |cx |caixa |fardo )?(\d+)(?: un)?\)/); return m ? +m[1] : null; };

  // O item do catálogo do fiscal com as palavras do nome (o mesmo critério da lista de compras)
  function catalogoAchar(nome, doc) {
    const tk = tokens(nome); if (!tk.length) return null; let best = null, bs = 0; const nn = norm(nome);
    // com gás e sem gás não se trocam (10/12/2026: a água sem gás pegou o preço da com gás)
    const oposto = it => { const ni = norm(it.nome); return (nn.includes('sem gas') && ni.includes('com gas')) || (nn.includes('com gas') && ni.includes('sem gas')); };
    ((doc && doc.itens) || []).filter(it => !oposto(it)).forEach(it => (it.apelidos || []).concat([it.nome]).forEach(a => { const at = tokens(a); if (!at.length || !at.every(w => tk.includes(w))) return; const s = at.length * 10 + (at[0] === tk[0] ? 5 : 0); if (s > bs) { bs = s; best = it; } }));
    return best;
  }
  // Preço de compra de um insumo pela última nota do item, na unidade do insumo (g, ml ou un).
  // Volta null (preparo da casa ou sem item no catálogo), { cat, sem: motivo } ou { cat, p, compra: { qtd, preco } }.
  function insumoPeloFiscal(ins, doc) {
    if (ins.tipo === 'Preparo da casa') return null;
    const cat = (ins.catalogo && ((doc.itens || []).find(x => x.nome === ins.catalogo))) || catalogoAchar(ins.nome, doc);
    if (!cat) return null;
    const txtCat = norm(cat.nome + ' ' + (cat.apelidos || []).join(' ')); const txtIns = norm(ins.nome);
    const marca = ['com gas', 'sem gluten', 'zero', 'diet', 'integral'].find(f => txtIns.includes(f) && !txtCat.includes(f));
    if (marca && !ins.catalogo) return { cat, sem: 'produto diferente (' + marca + ')' };
    const tI = pesoNome(ins.nome), tC = pesoNome(cat.nome);
    if (tI && tC && tI.u === tC.u && tI.q !== tC.q && !ins.catalogo) return { cat, sem: 'tamanho diferente' };
    const ps = (cat.precos || []).slice().sort((a, b) => String(b.data).localeCompare(String(a.data)));
    if (!ps.length) return { cat, sem: 'sem nota ainda' };
    const p = ps[0]; let compra = null; const pac = qtdPacote(cat.nome) || 1; const embSemQtd = /pacote|\bpct\b|caixa|\bcx\b|fardo|bandeja/.test(norm(cat.nome)) && !qtdPacote(cat.nome);
    if (ins.un === 'g' && cat.un === 'kg') compra = { qtd: 1000, preco: p.preco };
    else if (ins.un === 'g' && cat.peso > 0) compra = { qtd: Math.round(cat.peso * 1000), preco: p.preco };
    else if ((ins.un === 'g' || ins.un === 'ml') && tC && tC.u === ins.un) compra = { qtd: tC.q * pac, preco: p.preco };
    else if (ins.un === 'un' && cat.un === 'un' && !tC && !embSemQtd) compra = { qtd: 1, preco: p.preco };
    else if (ins.un === 'un' && qtdPacote(cat.nome)) compra = { qtd: qtdPacote(cat.nome), preco: p.preco };
    if (!compra) return { cat, sem: embSemQtd || (ins.un === 'un' && tC) ? 'embalagem sem a quantidade de unidades' : 'unidade diferente (' + cat.un + ' x ' + ins.un + ')' };
    return { cat, p, compra: { qtd: compra.qtd, preco: r2(compra.preco) } };
  }
  // Insumos que mudam de preço com um relatório do fiscal (só os de compra direta; preparo da casa vai pela receita)
  function trocasDoFiscal(insumos, doc) {
    return (insumos || []).map(ins => { const r = insumoPeloFiscal(ins, doc); if (!r) return null;
      const q0 = numBR((ins.compra || {}).qtd), p0 = numBR((ins.compra || {}).preco);
      const antes = q0 > 0 && p0 > 0 ? p0 / q0 : null; const depois = r.compra ? r.compra.preco / r.compra.qtd : null;
      const igual = !!r.compra && q0 === r.compra.qtd && Math.abs(p0 - r.compra.preco) < 0.005;
      return Object.assign({ ins, antes, depois, igual }, r); }).filter(Boolean);
  }
  function aplicarTroca(ins, x, quando) { ins.compra = { qtd: x.compra.qtd, preco: x.compra.preco }; ins.compraFonte = { item: x.cat.nome, local: x.p.local, data: x.p.data, nota: x.p.nota || '', importadoEm: quando }; }

  // --- a semana do sistema para o fiscal ---
  const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const diaOperacao = ts => ymd(new Date(ts - 6 * 3600000)); // a noite que passa da meia-noite conta no dia em que começou
  function somaDias(id, n) { const d = new Date(id + 'T12:00:00'); d.setDate(d.getDate() + n); return ymd(d); }
  // A semana de quarta a segunda que acabou (o Seu Trem fecha na terça)
  function semanaPassada(agora) { const d = new Date((agora || Date.now()) - 6 * 3600000); const dow = d.getDay(); const ate = new Date(d); ate.setDate(d.getDate() - ((dow + 6) % 7 || 7)); const de = new Date(ate); de.setDate(ate.getDate() - 5); return { de: ymd(de), ate: ymd(ate) }; }
  function noitesDoPeriodo(cfg, de, ate) {
    const c = cfg || {}; return [{ id: (c.noite || {}).id, inicio: (c.noite || {}).inicio }].concat(c.noites || []).filter(n => n.id && n.inicio).filter(n => { const d = diaOperacao(n.inicio); return d >= de && d <= ate; });
  }
  // --- o que o sistema precisa receber do fiscal (ETAPA 4, JP 29/11/2026) ---
  // Vai no relatório da semana (JSON) e na planilha da noite (CSV). A primeira parte é fixa; a segunda sai das listas:
  // cada item gravado leva de onde veio o preço (fonte, precoDe, cat, semQtd).
  const PEDIDO_FIXO = [
    'PARA OS PREÇOS DAS LISTAS DE COMPRAS (toda terça, a semana de quarta a segunda; compra grande no meio da semana: mandar de novo)',
    '1. Cada nota item por item (aba Itens das compras): nome, mercado, data, quantidade, unidade (kg, un, pacote, caixa, fardo), preço unitário e total. É o que vira o preço da semana de cada item em cada mercado.',
    '2. Quantidade habitual de cada item por compra, em precos.itens[].qtdHabitual (na unidade do preço). Sem ela, item escrito sem número conta como 1 kg ou 1 unidade e o estimado sai errado.',
    '3. Quantas unidades vêm em cada embalagem, no nome do item do catálogo, como "(pacote 6)": pão, tortilla, tomate cereja, sachês, copos.',
    '4. Cada nome do jeito que o João escreve na lista ligado ao item do catálogo (apelidos); marca preferida ou substituto quando isso mudar o preço.',
    '5. A seção do mercado de cada item, em precos.itens[].secao (horti, padaria, mercearia, graos, molhos, frios, bebidas, embalagens, limpeza, outros). As que o João ajustou vão em secoesAprendidas.',
    '6. O gasto real de cada lista, por data, mercado e quem comprou; o que veio na nota fora da lista e o que ficou sem comprar.',
    'ALÉM DAS LISTAS, O SISTEMA PRECISA',
    '7. Preço de compra dos insumos da ficha técnica que ainda não têm nota (custo e CMV).',
    '8. Taxas confirmadas sempre que mudarem: crédito, débito, vale-refeição e alimentação, link da InfinitePay e iFood.',
    '9. NFC-e emitidas em cada noite (quantidade e valor), para comparar com as vendas do sistema.',
    '10. iFood por semana e por loja: pedidos, valor recebido e taxas, para a margem real do canal.',
    '11. Preço fora do normal ou item em falta no mercado: um recado em avisos.'
  ];
  const diasEntre = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 86400000);
  // o: { compras, precos (precos/main), insumos (ficha técnica), secoes (mapa que JP ajustou) }
  function pedidoAoFiscal(o) {
    const itens = [], semReal = [];
    (o.compras || []).forEach(c => (c.locais || []).forEach(l => {
      (l.itens || []).forEach(i => itens.push({ dia: c.id, mercado: l.nome, quem: l.quem || '', item: String(i.txt || '').split('|')[0].trim(), fonte: i.fonte || null, precoDe: i.precoDe || null, catalogo: i.cat || null, semQuantidade: !!i.semQtd }));
      if ((l.itens || []).length && !numBR(l.real)) semReal.push({ dia: c.id, mercado: l.nome, quem: l.quem || '', previsto: r2(l.previsto || 0) });
    }));
    const unicos = filtro => { const visto = {}; return itens.filter(filtro).reverse().filter(x => { const k = norm(x.item); if (visto[k]) return false; visto[k] = 1; return true; }).reverse(); };
    const semPreco = unicos(x => x.fonte === 'sem'), notaParecida = unicos(x => x.fonte === 'parecido'), soEstimativa = unicos(x => x.fonte === 'est');
    const precoVelho = unicos(x => (x.fonte === 'nota' || x.fonte === 'outro') && x.precoDe && diasEntre(x.precoDe, x.dia) > 14);
    const semQuantidade = unicos(x => x.semQuantidade);
    const insumosSemPreco = !o.precos ? [] : (o.insumos || []).map(ins => { if (ins.tipo === 'Preparo da casa') return null; const r = insumoPeloFiscal(ins, o.precos); return !r ? { insumo: ins.nome, motivo: 'fora do catálogo' } : r.sem ? { insumo: ins.nome, motivo: r.sem } : null; }).filter(Boolean);
    const texto = PEDIDO_FIXO.slice();
    const comCat = x => x.item + (x.catalogo && norm(x.catalogo) !== norm(x.item) ? ' = ' + x.catalogo : '');
    const junta = (titulo, l, fmt) => { if (l.length) texto.push(titulo + ' (' + l.length + '): ' + l.map(fmt).join('; ')); };
    if (semPreco.length + notaParecida.length + soEstimativa.length + precoVelho.length + semQuantidade.length + semReal.length + insumosSemPreco.length) texto.push('O QUE FALTA AGORA');
    junta('Sem preço nenhum', semPreco, x => x.item + ' [' + x.mercado + ']');
    junta('Preço de nota parecida, confirmar o apelido', notaParecida, x => x.item);
    junta('Só estimativa, falta a primeira nota', soEstimativa, comCat);
    junta('Preço com mais de 14 dias', precoVelho, x => x.item + ' (' + x.precoDe.slice(8, 10) + '/' + x.precoDe.slice(5, 7) + ')');
    junta('Sem quantidade habitual', semQuantidade, comCat);
    junta('Listas sem gasto real', semReal, x => x.dia.slice(8, 10) + '/' + x.dia.slice(5, 7) + ' ' + x.mercado + (x.quem ? ' (' + x.quem + ')' : '') + ' estimado R$ ' + x.previsto.toFixed(2).replace('.', ','));
    junta('Insumos da ficha técnica sem preço de compra', insumosSemPreco, x => x.insumo + ' (' + x.motivo + ')');
    junta('Seções que o João ajustou (item = seção)', Object.entries(o.secoes || {}), x => x[0] + ' = ' + x[1]);
    return { texto, semPreco, notaParecida, soEstimativa, precoVelho, semQuantidade, listasSemGastoReal: semReal, insumosSemPreco };
  }

  // dados: { loja, de, ate, noites, vendas, consumo, conferencias, compras, fichas, insumos, precos, secoes, geradoEm, geradoPor }
  function montarRelatorioSistema(o) {
    const vendas = o.vendas || [], consumo = o.consumo || [], compras = (o.compras || []).map(x => { const y = JSON.parse(JSON.stringify(x)); delete y.chave; return y; });
    const ok = vendas.filter(v => !v.cancelado); const formas = {}, canais = {};
    ok.forEach(v => { (v.pagamentos || []).forEach(p => { formas[p.forma] = r2((formas[p.forma] || 0) + p.valor); }); canais[v.canal] = r2((canais[v.canal] || 0) + (v.total || 0)); });
    const descontos = []; ok.forEach(v => (v.itens || []).forEach(i => { if (i.descPct) descontos.push({ noiteId: v.noiteId, venda: v.ref, item: i.nome, pct: i.descPct, cheio: i.cheio, preco: i.preco, valor: r2((i.cheio || 0) - (i.preco || 0)) }); }));
    const listas = compras.reduce((a, x) => { (x.locais || []).forEach(l => { a.previsto = r2(a.previsto + (l.previsto || 0)); a.real = r2(a.real + numBR(l.real)); (l.itens || []).forEach(i => { if (i.falta) a.faltas.push({ dia: x.id, local: l.nome, item: i.txt }); }); }); return a; }, { previsto: 0, real: 0, faltas: [] });
    const fr = o.fichas && o.fichas.resumo;
    return { tipo: SISTEMA_TIPO, versao: 1, loja: o.loja, geradoEm: o.geradoEm || Date.now(), geradoPor: o.geradoPor || '', periodo: { de: o.de, ate: o.ate },
      resumo: { noites: (o.noites || []).length, vendas: ok.length, canceladas: vendas.length - ok.length, total: r2(ok.reduce((s, v) => s + (v.total || 0), 0)), dez: r2(ok.reduce((s, v) => s + (v.dez || 0), 0)), frete: r2(ok.reduce((s, v) => s + (v.frete || 0), 0)), porForma: formas, porCanal: canais,
        descontos: { n: descontos.length, valor: r2(descontos.reduce((s, x) => s + x.valor, 0)) }, consumo: consumo.filter(x => !x.apagado).length, listas: { dias: compras.length, previsto: listas.previsto, real: listas.real, naoTinha: listas.faltas.length } },
      pedidoAoFiscal: pedidoAoFiscal({ compras, precos: o.precos, insumos: o.insumos || (o.fichas || {}).insumos, secoes: o.secoes }), secoesAprendidas: o.secoes || {},
      noites: (o.noites || []).map(n => ({ id: n.id, inicio: n.inicio, dia: diaOperacao(n.inicio) })), vendas, descontos, consumo, conferencias: o.conferencias || [], compras, faltasNasCompras: listas.faltas,
      // Parte 3.4 (JP 09/12/2026): o previsto da semana (por dia e o insumo cru a comprar), para o fiscal comparar com o que se comprou
      projecao: o.projecao ? { ciclo: o.projecao.ciclo || o.projecao.id, guardadoEm: o.projecao.em, dias: o.projecao.dias || {}, compras: o.projecao.compras || {}, faltaGramatura: o.projecao.faltaGramatura || [] } : null,
      fichaTecnica: fr ? { geradoEm: fr.geradoEm, produtos: (fr.produtos || []).map(p => ({ cod: p.cod, nome: p.nome, preco: p.preco, custo: p.custo, cmv: p.cmv, completa: p.completa })) } : null };
  }

  const API = { FISCAL_TIPO, SISTEMA_TIPO, norm, tokens, pesoNome, qtdPacote, catalogoAchar, insumoPeloFiscal, trocasDoFiscal, aplicarTroca, ymd, diaOperacao, somaDias, semanaPassada, noitesDoPeriodo, montarRelatorioSistema, pedidoAoFiscal };
  if (typeof module === 'object' && module.exports) module.exports = API; else raiz.ConversaFiscal = API;
})(typeof window !== 'undefined' ? window : globalThis);
