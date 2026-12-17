// O que a página, o PDF e as agendas têm em comum: todos os dias, os ciclos, as contas e os eventos.
if (typeof require !== 'undefined') { Object.assign(globalThis, require('./semana.js'), require('./ciclos.js')); }
const AG = (() => {
  const S = SEMANA, LINK = 'https://jpauloclemente.github.io/dashboards/escala/';
  S.dias = S.dias.concat(CICLOS_DIAS.filter(d => d.d > S.fim));
  const P = k => S.pessoas[k], F = k => S.funcoes[k];
  const DS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'], MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const dt = d => { const [a, m, x] = d.split('-').map(Number); return new Date(a, m - 1, x); }, br = d => d.slice(8) + '/' + d.slice(5, 7), sem = d => DS[dt(d).getDay()];
  const R = v => 'R$ ' + v.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+,)/g, '.'), inteiro = n => n % 1 ? R(n) : 'R$ ' + n;
  const ORDEM = ['lele', 'alexia', 'mila', 'sol', 'noite', 'victor', 'yuri'];
  // ciclos de quarta a segunda
  const C = []; S.dias.forEach((d, i) => { const x = dt(d.d); x.setDate(x.getDate() - (x.getDay() + 4) % 7); const q = +x; let c = C[C.length - 1]; if (!c || c.q !== q) C.push(c = { q, n: C.length, dias: [] }); c.dias.push(i); d.c = c.n; });
  C.forEach(c => { const a = S.dias[c.dias[0]].d, b = S.dias[c.dias[c.dias.length - 1]].d, ma = MES[+a.slice(5, 7) - 1], mb = MES[+b.slice(5, 7) - 1]; c.ini = a; c.fim = b; c.t = ma === mb ? `${+a.slice(8)} a ${+b.slice(8)} ${mb}` : `${+a.slice(8)} ${ma} a ${+b.slice(8)} ${mb}`; });
  const cicloDe = hoje => { const c = C.find(x => x.fim >= hoje); return c ? c.n : C.length - 1; };
  const hz = t => t.quando || (t.ini ? `${t.ini} às ${t.fim}${t.fech ? ' + fechamento' : ''}` : '');
  const fnome = t => t.det && !P(t.p).socio ? t.det[0].toUpperCase() + t.det.slice(1) : F(t.f).n;
  const ida = t => t.carona && !P(t.p).semDesl ? 10 : contaTurno(t).ida;
  const meus = (p, c) => S.dias.flatMap((d, i) => c != null && d.c !== c ? [] : d.turnos.filter(t => t.p === p).map(t => ({ d, i, t })));
  const total = (p, c) => meus(p, c).reduce((a, x) => { const r = contaTurno(x.t); return r ? a + r.base + ida(x.t) : a; }, 0);
  const time = (d, p) => d.turnos.filter(t => t.p !== p);
  function txtConta(t) { const r = contaTurno(t); if (!r) return ''; if (r.tipo === 'fixo') return `${R(r.base)} pela faxina`; if (r.tipo === 'un') return `${t.qtd} blends × ${R(F(t.f).un)} = ${R(r.base)}`; return `${String(r.horas).replace('.', ',')} h × ${inteiro(r.hora)} = ${R(r.base)}`; }
  const txtVolta = t => P(t.p).semDesl ? '' : t.carona ? 'Volta de carona · R$ 10 de deslocamento' : `Ida ${R(S.valores.ida)} · volta de Uber por nossa conta`;
  const linkDia = (d, p) => `${LINK}?dia=${d}&p=${p}`;
  // um lembrete por dia de trabalho, com o link que abre direto a escala daquele dia
  function evento(d, t) {
    const n = d.d.replace(/-/g, ''), prox = x => { const y = dt(x); y.setDate(y.getDate() + 1); return y.getFullYear() + String(y.getMonth() + 1).padStart(2, '0') + String(y.getDate()).padStart(2, '0'); };
    let a, b; if (t.quando) { a = n; b = prox(d.d); } else { const h0 = t.ini || t.ag || '17:00', w = dt(d.d).getDay(), h1 = t.fim || t.agf || (w === 5 || w === 6 ? '00:00' : '23:00'); a = n + 'T' + h0.replace(':', '') + '00'; b = (h1 < '08:00' ? prox(d.d) : n) + 'T' + h1.replace(':', '') + '00'; }
    const r = contaTurno(t), tx = ['👉 CONFIRA A ESCALA DE HOJE, toque no link:', linkDia(d.d, t.p), '', `${sem(d.d)}, ${br(d.d)} · ${P(t.p).nome}`, `${fnome(t)}${t.treino ? ' (treino)' : ''}${hz(t) ? ': ' + hz(t) : ''}`];
    if (t.conf) tx.push(t.conf); if (t.extra) tx.push(t.extra);
    if (r) { tx.push(`Valor: ${txtConta(t)}${t.fech ? ' + fechamento a ' + inteiro(r.hora) + '/h' : ''}`); if (txtVolta(t)) tx.push(txtVolta(t)); tx.push('1 refeição no dia'); }
    const g = time(d, t.p); if (g.length) tx.push('', 'Com você:', ...g.map(x => `- ${P(x.p).nome}: ${fnome(x)}${hz(x) ? ', ' + hz(x) : ''}`));
    return { a, b, ti: `Seu Trem hoje: ${fnome(t)}${t.ini ? ', ' + t.ini : ''} · confira a escala`, tx: tx.join('\n') };
  }
  const gUrl = (d, t) => { const e = evento(d, t); return 'https://calendar.google.com/calendar/render?action=TEMPLATE&ctz=America/Sao_Paulo&text=' + encodeURIComponent(e.ti) + '&dates=' + e.a + '/' + e.b + '&details=' + encodeURIComponent(e.tx) + '&location=' + encodeURIComponent('Seu Trem'); };
  function ics(p) {
    const es = x => x.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1'), z = x => x.toISOString().replace(/[-:]|\.\d+/g, ''), u = x => z(new Date(`${x.slice(0, 4)}-${x.slice(4, 6)}-${x.slice(6, 8)}T${x.slice(9, 11)}:${x.slice(11, 13)}:00-03:00`));
    const dob = l => { const e = new TextEncoder(); let o = '', n = 0; for (const c of l) { const k = e.encode(c).length; if (n + k > 73) { o += '\r\n '; n = 1; } o += c; n += k; } return o; };
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Seu Trem//Escala//PT', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', `X-WR-CALNAME:Seu Trem · escala de ${P(p).nome}`, 'X-WR-TIMEZONE:America/Sao_Paulo', 'REFRESH-INTERVAL;VALUE=DURATION:PT6H', 'X-PUBLISHED-TTL:PT6H',
      ...meus(p).flatMap(({ d, t }) => { const e = evento(d, t), h = e.a.includes('T'); return ['BEGIN:VEVENT', `UID:${p}-${d.d}-${t.f}@seutrem`, 'DTSTAMP:' + z(new Date()), h ? 'DTSTART:' + u(e.a) : 'DTSTART;VALUE=DATE:' + e.a, h ? 'DTEND:' + u(e.b) : 'DTEND;VALUE=DATE:' + e.b, 'SUMMARY:' + es(e.ti), 'DESCRIPTION:' + es(e.tx), 'URL:' + linkDia(d.d, p), 'LOCATION:Seu Trem', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Confira a escala do Seu Trem de hoje', h ? 'TRIGGER:-PT4H' : 'TRIGGER:PT9H', 'END:VALARM', 'END:VEVENT'].map(dob); }), 'END:VCALENDAR'].join('\r\n') + '\r\n';
  }
  return { S, C, P, F, DS, LINK, ORDEM, dt, br, sem, R, inteiro, cicloDe, hz, fnome, ida, meus, total, time, txtConta, txtVolta, linkDia, evento, gUrl, ics };
})();
if (typeof module !== 'undefined') module.exports = AG;
