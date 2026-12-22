'use strict';
/* Painel de Estudos — HTML/CSS/JS puro. Dados em data/*.json (extraídos de docs/*.md). */

const D = {};
const FILES = ['concursos', 'disciplinas', 'prioridades', 'plano', 'legislacao', 'bancas', 'lacunas', 'questoes', 'recursos'];
const $ = (s, r = document) => r.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const isoDia = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fmtData = d => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
const fmtISO = iso => { const [y, m, d] = iso.split('-'); return `${d}/${m}/${y}`; };
const emBranco = (v) => v === undefined || v === null || v === '';

/* ---------- acesso aos dados ---------- */
const cargos = () => D.concursos.cargos.filter(c => !c.oculto || Store.get().mostrarDelegado);
const cargoPorId = id => D.concursos.cargos.find(c => c.id === id);
const discPorId = id => D.disciplinas.disciplinas.find(d => d.id === id);
const NOMES_ESPECIAIS = { revisao: 'Revisão ativa', simulado: 'Mini-simulado' };
const discNome = id => (discPorId(id) && discPorId(id).nome) || NOMES_ESPECIAIS[id] || id;
function foco() {
  const f = Store.get().foco;
  return f === 'geral' || cargos().some(c => c.id === f) ? f : 'geral';
}
const nomeFoco = f => f === 'geral' ? 'Visão geral (todos os concursos)' : (cargoPorId(f) || {}).nome || f;

/* ---------- navegação ---------- */
const ROTAS = {
  visao: viewVisao, editais: viewEditais, prioridades: viewPrioridades, plano: viewPlano, legislacao: viewLegislacao,
  bancas: viewBancas, materiais: viewMateriais, simulado: viewSimulado, erros: viewErros, banco: viewBanco, progresso: viewProgresso
};
const estado = { param: '', semana: 0, edFiltro: 'todas', edSoFoco: true, sim: null, erroStatus: 'pendentes', erroDisc: '', banco: { cargo: '', disc: '', dif: '', fmt: '' } };

function rotaAtual() {
  const m = location.hash.match(/^#\/([a-z]+)(?:\/([a-z0-9-]+))?/);
  estado.param = m && m[2] ? m[2] : '';
  return m && ROTAS[m[1]] ? m[1] : 'visao';
}

function render() {
  const r = rotaAtual();
  document.querySelectorAll('#nav a').forEach(a => a.setAttribute('aria-current', a.getAttribute('href') === '#/' + r ? 'page' : 'false'));
  const app = $('#app');
  app.innerHTML = ROTAS[r]();
  if (r === 'legislacao') filtrarLegislacao('');
  if (r === 'materiais' && estado.param) {
    const el = document.getElementById('mat-' + estado.param);
    if (el) { el.open = true; el.scrollIntoView(); }
  }
}

function montarFoco() {
  const sel = $('#foco');
  const f = foco();
  sel.innerHTML = `<option value="geral">Visão geral (todos)</option>` +
    cargos().map(c => `<option value="${esc(c.id)}">${esc(c.nome)}</option>`).join('');
  sel.value = f;
  $('#chk-delegado').checked = Store.get().mostrarDelegado;
}

/* ---------- componentes ---------- */
const chip = (t, cls = '') => `<span class="chip ${cls}">${esc(t)}</span>`;
const nivelCls = n => ({ 'ALTA': 'alta', 'MÉDIA': 'media', 'BAIXA': 'baixa' }[n] || '');

function celulaCargo(d, cid, extra = '') {
  const c = d.cargos[cid];
  if (!c) return `<td class="vazio ${extra}" title="Não consta">—</td>`;
  return `<td class="${extra}" title="${esc(c.p ? 'Profundidade: ' + c.p : '')}">${esc(c.t)}${c.p ? `<small>${esc(c.p)}</small>` : ''}</td>`;
}

/* ---------- Materiais: teoria e vídeos ---------- */
const ytURL = q => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q);
const ROTULO_TIPO = { lei: 'Legislação oficial', oficial: 'Fonte oficial', apoio: 'Material de apoio', busca: 'Busca' };
const ext = (url, texto) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(texto)}</a>`;
function recursosHTML(id) {
  const r = D.recursos.disciplinas[id];
  if (!r) return '';
  const teoria = r.teoria.map(k => D.recursos.fontes[k]).filter(Boolean)
    .map(s => `<li>${ext(s.url, s.titulo)} ${chip(ROTULO_TIPO[s.tipo] || s.tipo)}</li>`).join('');
  const videos = r.topicos.map(t => `<li>${esc(t.t)} — ${ext(ytURL(t.q), '▶ aulas')} · ${ext(ytURL(t.q + ' questões comentadas'), 'questões comentadas')}</li>`).join('');
  return `<div class="recursos"><h4>Teoria e legislação</h4>${teoria ? `<ul>${teoria}</ul>` : '<p class="fonte">Sem fonte oficial cadastrada; use as buscas de vídeo abaixo.</p>'}
    <h4>Vídeos (busca no YouTube por tópico)</h4><ul>${videos}</ul></div>`;
}
const linkMateriais = id => `<a href="#/materiais/${esc(id)}">Materiais de estudo</a>`;

function viewMateriais() {
  const f = foco();
  const vis = cargos().map(c => c.id);
  const alvo = f === 'geral' ? vis : [f];
  const discs = D.disciplinas.disciplinas.filter(d => alvo.some(c => d.cargos[c]));
  const provas = D.recursos.provasAnteriores.filter(p => p.cargos.some(c => alvo.includes(c)));
  return `
    <h2>Materiais de estudo</h2>
    <p class="sub">Foco: <strong>${esc(nomeFoco(f))}</strong>. Teoria na fonte oficial e vídeos por tópico.</p>
    <p class="aviso-caixa">${esc(D.recursos.aviso)}</p>
    <h3>Provas e gabaritos anteriores</h3>
    <p>${esc(D.recursos.provasObservacao)}</p>
    <ul>${provas.map(p => `<li>${ext(p.url, p.titulo)} ${chip(p.banca)}</li>`).join('')}</ul>
    <h3>Por disciplina</h3>
    ${discs.map(d => `<details class="card mat" id="mat-${esc(d.id)}"><summary><strong>${esc(d.nome)}</strong></summary>${recursosHTML(d.id)}</details>`).join('')}
    <p class="fonte">Os vídeos são buscas no YouTube: o painel não garante a qualidade nem a permanência de um vídeo específico.</p>`;
}

/* ---------- Visão geral ---------- */
function viewVisao() {
  const f = foco();
  const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  const vis = cargos().map(c => c.id);
  let provas = D.concursos.provas.filter(p => p.cargos.some(id => vis.includes(id)));
  if (f.startsWith('pcto')) provas = provas.filter(p => p.cargos.includes(f));
  const contagem = provas.map(p => {
    const dias = Math.round((new Date(p.data + 'T00:00:00') - hoje) / 864e5);
    const txt = dias > 0 ? `faltam <strong>${dias}</strong> dias` : dias === 0 ? '<strong>é hoje</strong>' : 'já realizada';
    return `<div class="card contagem"><h3>${esc(p.rotulo)}</h3><p class="grande">${fmtISO(p.data)}</p><p>${txt}</p></div>`;
  }).join('');

  const cards = D.concursos.concursos.map(c => `
    <article class="card">
      <h3>${esc(c.nome)} ${chip(c.status === 'confirmado' ? 'Edital publicado' : 'Sem edital', c.status === 'confirmado' ? 'ok' : 'aviso')}</h3>
      <dl>
        <dt>Banca</dt><dd>${esc(c.banca)}</dd>
        <dt>Último edital</dt><dd>${esc(c.ultimoEdital)}</dd>
        <dt>Formato</dt><dd>${esc(c.formato.descricao)}</dd>
        ${c.id === 'pcto' ? '' : `<dt>Estrutura</dt><dd>${esc(c.estrutura)}</dd>`}
        <dt>Situação (21/12/2026)</dt><dd>${esc(c.situacao)}</dd>
      </dl>
    </article>`).join('');

  const linhasCargos = cargos().filter(c => c.concurso === 'pcto').map(c => `
    <tr><td>${esc(c.nome)}</td><td>${esc(c.vagas)}</td><td>${c.prova ? fmtISO(c.prova) : '—'}</td><td>${emBranco(c.itens) ? '—' : esc(c.itens)}</td><td>${esc(c.detalhes)}</td></tr>`).join('');

  const lacunas = D.lacunas.lacunas.map(l => `<li><strong>${esc(l.titulo)}</strong>${l.enderecada ? ' ' + chip('endereçada aqui', 'ok') : ''}<br>${esc(l.texto)}</li>`).join('');

  return `
    <h2>Visão geral</h2>
    <p class="sub">Foco atual: <strong>${esc(nomeFoco(f))}</strong>. Situação dos concursos em ${fmtISO(D.concursos.dataReferencia)}.</p>
    <div class="grade">${contagem}</div>
    <h3>Concursos</h3>
    <div class="grade g2">${cards}</div>
    <h3>PC-TO — cargos dos editais nº 1/2026</h3>
    <div class="rolagem"><table><thead><tr><th>Cargo</th><th>Vagas</th><th>Prova</th><th>Questões</th><th>Detalhes</th></tr></thead><tbody>${linhasCargos}</tbody></table></div>
    <h3>O que ainda é incerto (lacunas da pesquisa)</h3>
    <ol class="lista">${lacunas}</ol>
    <p class="fonte">Fonte: docs/fase_1_diagnostico.md, docs/fase_2_editais.md e docs/fase_7_8_9_estrategia.md (Relatório 9).</p>`;
}

/* ---------- Editais ---------- */
function viewEditais() {
  const f = foco();
  const cols = cargos();
  const cl = D.disciplinas.classificacoes;
  let linhas = D.disciplinas.disciplinas.filter(d => cols.some(c => d.cargos[c.id]));
  if (f !== 'geral' && estado.edSoFoco) linhas = linhas.filter(d => d.cargos[f]);
  if (estado.edFiltro !== 'todas') linhas = linhas.filter(d => d.classificacao === estado.edFiltro);
  const cab = cols.map(c => `<th class="${c.id === f ? 'col-foco' : ''}" scope="col">${esc(c.nome.replace(/^PC-TO — |^PRF — |^INSS — /, ''))}<small>${esc(c.concurso === 'pcto' ? 'PC-TO' : c.concurso === 'inss-tecnico' ? 'INSS' : 'PRF')}</small></th>`).join('');
  const corpo = linhas.map(d => `
    <tr class="clicavel" data-action="detalhe" data-id="${esc(d.id)}" tabindex="0">
      <th scope="row">${esc(d.nome)}</th>
      <td>${chip(d.classificacao === 'universal' ? 'Universal' : d.classificacao === 'federal' ? 'Federal' : d.classificacao === 'policial' ? 'Policial' : 'Exclusiva', 'c-' + d.classificacao)}</td>
      ${cols.map(c => celulaCargo(d, c.id, c.id === f ? 'col-foco' : '')).join('')}
    </tr>
    <tr class="detalhe" id="det-${esc(d.id)}" hidden><td colspan="${cols.length + 2}">
      <p>${esc(d.resumo)}</p>
      ${d.legislacao ? `<p><strong>Legislação:</strong> ${esc(d.legislacao)}</p>` : ''}
      ${recursosHTML(d.id)}
    </td></tr>`).join('');
  return `
    <h2>Editais — disciplina × concurso</h2>
    <p class="sub">Quantidade de itens/questões e profundidade por edital. Clique numa linha para ver legislação e observações. "~" indica aproximação dos relatórios.</p>
    <div class="filtros">
      <label>Classificação
        <select data-change="edFiltro">
          <option value="todas">Todas</option>
          ${Object.entries(cl).map(([k, v]) => `<option value="${k}" ${estado.edFiltro === k ? 'selected' : ''}>${esc(v)}</option>`).join('')}
        </select>
      </label>
      ${f !== 'geral' ? `<label class="chk"><input type="checkbox" data-change="edSoFoco" ${estado.edSoFoco ? 'checked' : ''}> Só disciplinas do foco</label>` : ''}
    </div>
    <div class="rolagem"><table class="matriz"><thead><tr><th scope="col">Disciplina</th><th scope="col">Tipo</th>${cab}</tr></thead><tbody>${corpo || '<tr><td colspan="9">Nenhuma disciplina para este filtro.</td></tr>'}</tbody></table></div>
    <p class="fonte">Fonte: ${esc(D.disciplinas.fonte)}</p>`;
}

/* ---------- Prioridades ---------- */
function viewPrioridades() {
  const f = foco();
  const vis = cargos().map(c => c.id);
  const aj = f !== 'geral' ? (D.prioridades.ajustesPorFoco[f] || null) : null;
  const total = f !== 'geral' ? (cargoPorId(f) || {}).itens : null;
  const itens = D.prioridades.itens.map(it => {
    const relevante = f === 'geral'
      ? it.disciplinas.some(id => vis.some(c => (discPorId(id) || { cargos: {} }).cargos[c]))
      : it.disciplinas.some(id => (discPorId(id) || { cargos: {} }).cargos[f]);
    const nivel = (aj && aj.nivel && aj.nivel[it.id]) || it.nivel;
    return { it, relevante, nivel, elevada: nivel !== it.nivel };
  }).filter(x => x.relevante);

  const grupo = nv => {
    const lista = itens.filter(x => x.nivel === nv);
    if (!lista.length) return '';
    return `<section><h3>${chip('Prioridade ' + nv, nivelCls(nv))}</h3><div class="grade g2">${lista.map(({ it, elevada }) => {
      const pesos = it.disciplinas.map(id => {
        const d = discPorId(id); if (!d) return '';
        const c = f === 'geral' ? null : d.cargos[f];
        if (f !== 'geral') return c ? `<li>${esc(d.nome)}: <strong>${esc(c.t)}</strong></li>` : '';
        const partes = vis.filter(v => d.cargos[v]).map(v => `${esc((cargoPorId(v) || {}).nome.replace(/^PC-TO — |^PRF — |^INSS — /, ''))}: ${esc(d.cargos[v].t)}`);
        return partes.length ? `<li>${esc(d.nome)} — ${partes.join(' · ')}</li>` : '';
      }).join('');
      return `<article class="card"><h4>${esc(it.titulo)} ${elevada ? chip('elevada pelo foco', 'aviso') : ''}</h4><p>${esc(it.justificativa)}</p>${pesos ? `<ul class="pesos">${pesos}</ul>` : ''}<p>${it.disciplinas.filter(id => D.recursos.disciplinas[id]).slice(0, 3).map(id => `<a href="#/materiais/${esc(id)}">Materiais: ${esc(discNome(id))}</a>`).join(' · ')}</p></article>`;
    }).join('')}</div></section>`;
  };
  return `
    <h2>Matriz de prioridades</h2>
    <p class="sub">Foco: <strong>${esc(nomeFoco(f))}</strong>${total ? ` — prova com ${total} itens` : ''}.</p>
    <p class="aviso-caixa">${esc(D.prioridades.aviso)}</p>
    ${aj ? `<p class="destaque">${esc(aj.nota)} <small>(${esc(aj.fonte)})</small></p>` : ''}
    ${grupo('ALTA')}${grupo('MÉDIA')}${grupo('BAIXA')}
    <details><summary>Critérios utilizados</summary><ul>${D.prioridades.criterios.map(c => `<li>${esc(c)}</li>`).join('')}</ul></details>
    <p class="fonte">Fonte: ${esc(D.prioridades.fonte)}</p>`;
}

/* ---------- Plano semanal ---------- */
const semanaDoMes = d => Math.min(Math.ceil(d.getDate() / 7), 4);
function resolverBloco(b, data) {
  if (!b.alternancia) return b;
  const s = semanaDoMes(data);
  const op = b.alternancia.find(o => o.semanas.includes(s)) || b.alternancia[0];
  return Object.assign({}, b, op);
}
function viewPlano() {
  const f = foco();
  const P = D.plano;
  const seg = new Date(); seg.setHours(0, 0, 0, 0);
  seg.setDate(seg.getDate() - ((seg.getDay() + 6) % 7) + estado.semana * 7);
  const ck = Store.get().checklist;
  let feitoSemana = 0;
  const dias = P.dias.map((dia, i) => {
    const data = new Date(seg); data.setDate(seg.getDate() + i);
    const iso = isoDia(data);
    if (dia.descanso) return `<article class="card dia descanso"><h4>${esc(dia.dia)} <small>${fmtData(data)}</small></h4><p>${esc(dia.foco)}</p></article>`;
    const blocos = dia.blocos.map((b0, bi) => {
      const b = resolverBloco(b0, data);
      const key = `${iso}|${bi}`;
      const feito = !!ck[key];
      if (feito) feitoSemana += b.min;
      const link = b.disc === 'simulado' ? ' <a href="#/simulado">abrir</a>' : b.disc === 'revisao' ? ' <a href="#/erros">caderno</a>' : D.recursos.disciplinas[b.disc] ? ` <a href="#/materiais/${esc(b.disc)}">materiais</a>` : '';
      return `<li><label class="chk"><input type="checkbox" data-change="check" data-key="${esc(key)}" data-disc="${esc(b.disc)}" data-min="${b.min}" ${feito ? 'checked' : ''}>
        <span><strong>${esc(b.rotulo)}</strong><small> ${b.min} min · ${esc(discNome(b.disc))}</small>${link}</span></label></li>`;
    }).join('');
    return `<article class="card dia"><h4>${esc(dia.dia)} <small>${fmtData(data)}</small></h4><p class="foco-dia">${esc(dia.foco)}</p><ul class="blocos">${blocos}</ul></article>`;
  }).join('');
  const horas = feitoSemana / 60;

  const porDisc = {};
  Object.values(ck).forEach(v => { porDisc[v.disc] = (porDisc[v.disc] || 0) + v.min; });
  const linhasHoras = Object.entries(porDisc).sort((a, b) => b[1] - a[1]).map(([d, m]) => `<tr><td>${esc(discNome(d))}</td><td>${(m / 60).toFixed(1).replace('.', ',')} h</td></tr>`).join('');

  const ref = P.reforcos[f] || P.reforcos.geral;
  return `
    <h2>Plano semanal — ${P.horasSemana} horas</h2>
    <p class="sub">${esc(P.disponibilidade)}. Foco: <strong>${esc(nomeFoco(f))}</strong>.</p>
    <p class="aviso-caixa">${esc(P.regra)}</p>
    <div class="semana-nav">
      <button data-action="semana" data-d="-1">‹ Semana anterior</button>
      <strong>${fmtData(seg)} a ${fmtData(new Date(seg.getFullYear(), seg.getMonth(), seg.getDate() + 6))}${estado.semana === 0 ? ' (esta semana)' : ''}</strong>
      <button data-action="semana" data-d="1">Próxima ›</button>
      ${estado.semana !== 0 ? '<button data-action="semana" data-d="0">Hoje</button>' : ''}
    </div>
    <p>Concluído na semana: <strong>${horas.toFixed(1).replace('.', ',')} h</strong> de ${P.horasSemana} h</p>
    <progress max="${P.horasSemana * 60}" value="${feitoSemana}"></progress>
    <div class="grade g3">${dias}</div>
    <p class="fonte">${esc(P.alternancia)}</p>
    <section class="card"><h3>${esc(ref.titulo)}</h3><ul>${ref.itens.map(i => `<li>${esc(i)}</li>`).join('')}</ul></section>
    ${linhasHoras ? `<h3>Horas concluídas por disciplina (acumulado)</h3><div class="rolagem"><table><tbody>${linhasHoras}</tbody></table></div>` : ''}
    <p class="fonte">Fonte: ${esc(P.fonte)}</p>`;
}

/* ---------- Base legal ---------- */
function viewLegislacao() {
  const L = D.legislacao;
  const areas = L.areas.map(a => `
    <section class="area-leg"><h3>${esc(a.area)}</h3>
    <ul class="normas">${a.normas.map(n => `
      <li class="norma"><strong>${esc(n.norma)}</strong> — ${esc(n.descricao)}
        ${n.alerta ? `<div class="alerta ${esc(n.alerta.tipo)}">${chip(n.alerta.tipo === 'revogada' ? 'Atenção: revogação/consolidação' : 'Atenção: atualizada', n.alerta.tipo === 'revogada' ? 'baixa' : 'aviso')} ${esc(n.alerta.texto)}</div>` : ''}
      </li>`).join('')}</ul></section>`).join('');
  return `
    <h2>Base teórica e legislativa</h2>
    <p class="sub">Verificação legislativa de ${fmtISO(L.dataVerificacao)}. ${esc(L.regra)}</p>
    <label class="busca">Buscar norma <input type="search" id="busca-leg" placeholder="ex.: 14.133, CONTRAN, LOAS"></label>
    ${areas}
    <p class="fonte">Fonte: ${esc(L.fonte)}</p>`;
}
function filtrarLegislacao(q) {
  const t = q.trim().toLowerCase();
  document.querySelectorAll('.norma').forEach(li => { li.hidden = t !== '' && !li.textContent.toLowerCase().includes(t); });
  document.querySelectorAll('.area-leg').forEach(s => { s.hidden = !s.querySelector('.norma:not([hidden])'); });
}

/* ---------- Bancas ---------- */
function viewBancas() {
  const B = D.bancas;
  const bancas = B.bancas.map(b => `
    <article class="card"><h3>${esc(b.nome)}</h3><p>${esc(b.resumo)}</p>
      <h4>Modelos de prova</h4><ul>${b.modelos.map(m => `<li><strong>${esc(m.nome)}</strong> (${esc(m.uso)}): ${esc(m.regra)}</li>`).join('')}</ul>
      <h4>Padrões de construção e distratores</h4><ul>${b.distratores.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
      ${b.porOrgao.length ? `<h4>Por concurso</h4><ul>${b.porOrgao.map(o => `<li><strong>${esc(o.orgao)}:</strong> ${esc(o.texto)}</li>`).join('')}</ul>` : ''}
      ${b.limitacao ? `<p class="aviso-caixa">${esc(b.limitacao)}</p>` : ''}
    </article>`).join('');
  return `
    <h2>Análise das bancas</h2>
    <p class="sub">${esc(B.notaMetodologica)}</p>
    <div class="grade g2">${bancas}</div>
    <h3>Critérios de dificuldade</h3>
    <div class="rolagem"><table><thead><tr><th>Nível</th><th>Critério</th></tr></thead><tbody>${B.dificuldade.map(d => `<tr><td>${esc(d.nivel)}</td><td>${esc(d.criterio)}</td></tr>`).join('')}</tbody></table></div>
    <p class="fonte">Fonte: ${esc(B.fonte)}</p>`;
}

/* ---------- Questões ---------- */
const QS = () => D.questoes.questoes;
const qPorId = id => QS().find(q => q.id === id);
const FMT_NOME = { CE: 'Certo/Errado', ME: 'Múltipla escolha A–E' };

function metaQuestao(q) {
  return `<div class="meta">${chip(q.id)} ${chip(discNome(q.disciplina))} ${chip(q.assunto)} ${chip(q.dificuldade, 'dif-' + q.dificuldade)} ${chip(q.raciocinio)} ${chip(FMT_NOME[q.formato])}</div>`;
}
function gabaritoHTML(q) {
  const P = D.questoes.padrao;
  return `<div class="gab">${q.atencao ? `<p class="aviso-caixa"><strong>Conferir na lei seca:</strong> ${esc(q.atencao)}</p>` : ''}<p><strong>Gabarito: ${esc(q.gabarito)}</strong>${q.formato === 'ME' ? ' — ' + esc(q.alternativas[q.gabarito]) : q.gabarito === 'C' ? ' (Certo)' : ' (Errado)'}</p>
    <p>${esc(q.comentario)}</p>
    <p class="fonte">Base: ${esc(q.base)} · ${esc(P.banca)} · ${esc(P.situacaoValidacao)}</p>
    <p>${D.recursos.disciplinas[q.disciplina] ? `<a href="#/materiais/${esc(q.disciplina)}">Estudar este assunto</a>` : ''}</p></div>`;
}
function filtrarQuestoes(f) {
  return QS().filter(q => (!f.cargo || q.cargos.includes(f.cargo)) && (!f.disc || q.disciplina === f.disc) && (!f.dif || q.dificuldade === f.dif) && (!f.fmt || q.formato === f.fmt));
}
const discComQuestao = () => [...new Set(QS().map(q => q.disciplina))].sort((a, b) => discNome(a).localeCompare(discNome(b), 'pt-BR'));
function opcoes(lista, atual, vazio) {
  return `<option value="">${esc(vazio)}</option>` + lista.map(([v, t]) => `<option value="${esc(v)}" ${v === atual ? 'selected' : ''}>${esc(t)}</option>`).join('');
}

function viewBanco() {
  const b = estado.banco;
  const lista = filtrarQuestoes(b);
  return `
    <h2>Banco de questões inéditas</h2>
    <p class="aviso-caixa">${esc(D.questoes.aviso)} Todas são autorais (sem reprodução de bancos protegidos) e seguem os metadados da Fase 4.</p>
    <div class="filtros">
      <label>Cargo <select data-change="banco" data-k="cargo">${opcoes(cargos().map(c => [c.id, c.nome]), b.cargo, 'Todos')}</select></label>
      <label>Disciplina <select data-change="banco" data-k="disc">${opcoes(discComQuestao().map(d => [d, discNome(d)]), b.disc, 'Todas')}</select></label>
      <label>Dificuldade <select data-change="banco" data-k="dif">${opcoes(['Fácil', 'Média', 'Difícil'].map(x => [x, x]), b.dif, 'Todas')}</select></label>
      <label>Formato <select data-change="banco" data-k="fmt">${opcoes(Object.entries(FMT_NOME), b.fmt, 'Todos')}</select></label>
    </div>
    <p>${lista.length} de ${QS().length} questões.</p>
    ${lista.map(q => `<article class="card questao">${metaQuestao(q)}<p class="enun">${esc(q.enunciado)}</p>
      ${q.formato === 'ME' ? `<ol class="alts" type="A">${Object.entries(q.alternativas).map(([k, t]) => `<li><b>${k})</b> ${esc(t)}</li>`).join('')}</ol>` : ''}
      <details><summary>Ver gabarito e comentário</summary>${gabaritoHTML(q)}</details></article>`).join('')}`;
}

/* ---------- Simulado ---------- */
function viewSimulado() {
  const s = estado.sim;
  if (!s) return configSimulado();
  if (s.fim) return resultadoSimulado();
  return provaSimulado();
}
function configSimulado(cfg = {}) {
  const f = foco();
  const cargo = cfg.cargo || (f === 'geral' ? 'pcto-oficial' : f);
  const disponiveis = filtrarQuestoes({ cargo, disc: cfg.disc || '', dif: cfg.dif || '' }).length;
  const discs = [...new Set(QS().filter(q => q.cargos.includes(cargo)).map(q => q.disciplina))];
  const c = cargoPorId(cargo) || {};
  const conc = D.concursos.concursos.find(x => x.id === c.concurso) || { formato: { descricao: '' } };
  return `
    <h2>Simulado</h2>
    <p class="sub">Correção: Certo/Errado vale +1, −1 e 0 (branco); múltipla escolha A–E vale +1 e 0, sem penalidade — como nos editais (Fase 3).</p>
    <form class="card form" data-form="sim">
      <label>Cargo <select name="cargo" data-change="simCfg">${cargos().map(x => `<option value="${esc(x.id)}" ${x.id === cargo ? 'selected' : ''}>${esc(x.nome)}</option>`).join('')}</select></label>
      <p class="fonte">Formato do concurso: ${esc(conc.formato.descricao)}</p>
      <label>Disciplina <select name="disc" data-change="simCfg">${opcoes(discs.map(d => [d, discNome(d)]), cfg.disc || '', 'Todas')}</select></label>
      <label>Dificuldade <select name="dif" data-change="simCfg">${opcoes(['Fácil', 'Média'].concat(QS().some(q => q.dificuldade === 'Difícil') ? ['Difícil'] : []).map(x => [x, x]), cfg.dif || '', 'Todas')}</select></label>
      <label>Quantidade (máx. ${disponiveis}) <input type="number" name="n" min="1" max="${Math.max(disponiveis, 1)}" value="${Math.min(disponiveis, cfg.n || 10) || 1}"></label>
      <button type="submit" ${disponiveis ? '' : 'disabled'}>Iniciar simulado</button>
      ${disponiveis ? '' : '<p class="alerta">Nenhuma questão disponível para esta combinação.</p>'}
    </form>
    <p class="fonte">O banco é pequeno (${QS().length} questões) e ampliável em data/questoes.json.</p>`;
}
function provaSimulado() {
  const s = estado.sim;
  const itens = s.questoes.map((q, i) => {
    const r = s.resp[i] || '';
    const ctrl = q.formato === 'CE'
      ? ['C', 'E'].map(v => `<label class="op"><input type="radio" name="q${i}" value="${v}" data-change="resp" data-i="${i}" ${r === v ? 'checked' : ''}> ${v === 'C' ? 'Certo' : 'Errado'}</label>`).join('')
      : Object.entries(q.alternativas).map(([k, t]) => `<label class="op bloco"><input type="radio" name="q${i}" value="${k}" data-change="resp" data-i="${i}" ${r === k ? 'checked' : ''}> <b>${k})</b> ${esc(t)}</label>`).join('');
    return `<article class="card questao"><div class="meta">${chip('Questão ' + (i + 1))} ${chip(discNome(q.disciplina))} ${chip(FMT_NOME[q.formato])}</div>
      <p class="enun">${esc(q.enunciado)}</p><div class="ops">${ctrl}</div>
      <button class="link" data-action="limpar" data-i="${i}">Deixar em branco</button></article>`;
  }).join('');
  const resp = s.resp.filter(Boolean).length;
  return `<h2>Simulado em andamento</h2><p class="sub">${esc(nomeCargo(s.cargo))} · ${s.questoes.length} questões · respondidas: <strong>${resp}</strong></p>
    ${itens}
    <div class="acoes"><button data-action="finalizar">Finalizar e corrigir</button> <button class="sec" data-action="cancelar">Cancelar</button></div>`;
}
const nomeCargo = id => (cargoPorId(id) || {}).nome || id;
function embaralhar(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function iniciarSimulado(cfg) {
  const lista = embaralhar(filtrarQuestoes({ cargo: cfg.cargo, disc: cfg.disc, dif: cfg.dif })).slice(0, cfg.n);
  if (!lista.length) return;
  estado.sim = { cargo: cfg.cargo, questoes: lista, resp: new Array(lista.length).fill(''), fim: false };
}
function corrigir(s) {
  let acertos = 0, erros = 0, brancos = 0, pontos = 0;
  const porDisc = {};
  s.questoes.forEach((q, i) => {
    const r = s.resp[i];
    const d = porDisc[q.disciplina] = porDisc[q.disciplina] || { a: 0, t: 0 };
    d.t += 1;
    if (!r) { brancos++; return; }
    if (r === q.gabarito) { acertos++; pontos += 1; d.a += 1; }
    else { erros++; pontos += q.formato === 'CE' ? -1 : 0; Store.addErro(q.id); }
  });
  s.res = { acertos, erros, brancos, pontos, porDisc };
  Store.addSimulado({ data: new Date().toISOString(), cargo: s.cargo, n: s.questoes.length, acertos, erros, brancos, pontos, porDisc });
}
function resultadoSimulado() {
  const s = estado.sim, r = s.res;
  const linhas = Object.entries(r.porDisc).map(([d, v]) => `<tr><td>${esc(discNome(d))}</td><td>${v.a} / ${v.t}</td><td>${Math.round(100 * v.a / v.t)}%</td></tr>`).join('');
  const revisao = s.questoes.map((q, i) => {
    const resp = s.resp[i];
    const st = !resp ? 'branco' : resp === q.gabarito ? 'certa' : 'errada';
    return `<article class="card questao ${st}">${metaQuestao(q)}<p class="enun">${esc(q.enunciado)}</p>
      ${q.formato === 'ME' ? `<ol class="alts" type="A">${Object.entries(q.alternativas).map(([k, t]) => `<li><b>${k})</b> ${esc(t)}</li>`).join('')}</ol>` : ''}
      <p>Sua resposta: <strong>${resp ? esc(resp) : 'em branco'}</strong> — ${st === 'certa' ? 'acertou' : st === 'errada' ? 'errou (adicionada ao caderno de erros)' : 'sem resposta'}</p>${gabaritoHTML(q)}</article>`;
  }).join('');
  return `<h2>Resultado do simulado</h2>
    <div class="grade"><div class="card contagem"><h3>Pontuação</h3><p class="grande">${String(r.pontos).replace('.', ',')}</p><p>de ${s.questoes.length} possíveis</p></div>
    <div class="card contagem"><h3>Acertos</h3><p class="grande">${r.acertos}</p></div>
    <div class="card contagem"><h3>Erros</h3><p class="grande">${r.erros}</p></div>
    <div class="card contagem"><h3>Em branco</h3><p class="grande">${r.brancos}</p></div></div>
    <h3>Aproveitamento por disciplina</h3>
    <div class="rolagem"><table><thead><tr><th>Disciplina</th><th>Acertos</th><th>%</th></tr></thead><tbody>${linhas}</tbody></table></div>
    <div class="acoes"><button data-action="novo">Novo simulado</button> <a class="btn sec" href="#/erros">Ver caderno de erros</a></div>
    <h3>Revisão</h3>${revisao}`;
}

/* ---------- Caderno de erros ---------- */
function viewErros() {
  const E = Store.get().erros;
  let ids = Object.keys(E).filter(id => qPorId(id));
  const total = ids.length;
  if (estado.erroStatus === 'pendentes') ids = ids.filter(id => !E[id].revisada);
  if (estado.erroStatus === 'revisadas') ids = ids.filter(id => E[id].revisada);
  if (estado.erroDisc) ids = ids.filter(id => qPorId(id).disciplina === estado.erroDisc);
  ids.sort((a, b) => (E[b].ultima || '').localeCompare(E[a].ultima || ''));
  const discs = [...new Set(Object.keys(E).filter(id => qPorId(id)).map(id => qPorId(id).disciplina))];
  const porDisc = {};
  Object.keys(E).filter(id => qPorId(id) && !E[id].revisada).forEach(id => { const d = qPorId(id).disciplina; porDisc[d] = (porDisc[d] || 0) + 1; });
  const resumo = Object.entries(porDisc).sort((a, b) => b[1] - a[1]).map(([d, n]) => `${chip(discNome(d) + ': ' + n)}`).join(' ');
  return `
    <h2>Caderno de erros</h2>
    <p class="sub">Questões erradas nos simulados entram aqui automaticamente. Revise e marque como revisada.</p>
    ${resumo ? `<p>Pendentes por disciplina: ${resumo}</p>` : ''}
    <div class="filtros">
      <label>Status <select data-change="erroStatus">${[['pendentes', 'Pendentes'], ['revisadas', 'Revisadas'], ['todas', 'Todas']].map(([v, t]) => `<option value="${v}" ${estado.erroStatus === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <label>Disciplina <select data-change="erroDisc">${opcoes(discs.map(d => [d, discNome(d)]), estado.erroDisc, 'Todas')}</select></label>
    </div>
    <p>${ids.length} de ${total} registros.</p>
    ${ids.length ? ids.map(id => { const q = qPorId(id), e = E[id]; return `<article class="card questao">${metaQuestao(q)}
      <p class="enun">${esc(q.enunciado)}</p>
      ${q.formato === 'ME' ? `<ol class="alts" type="A">${Object.entries(q.alternativas).map(([k, t]) => `<li><b>${k})</b> ${esc(t)}</li>`).join('')}</ol>` : ''}
      <p class="fonte">Errada ${e.vezes}× · último erro em ${e.ultima ? fmtISO(e.ultima.slice(0, 10)) : '—'} ${e.revisada ? chip('revisada', 'ok') : chip('pendente', 'aviso')}</p>
      <details><summary>Ver gabarito e comentário</summary>${gabaritoHTML(q)}</details>
      <div class="acoes">${e.revisada ? `<button class="sec" data-action="reabrir" data-id="${esc(id)}">Reabrir</button>` : `<button data-action="revisar" data-id="${esc(id)}">Marcar como revisada</button>`}
      <button class="sec" data-action="remover" data-id="${esc(id)}">Remover</button></div></article>`; }).join('') : '<p class="vazio-msg">Nada por aqui. Faça um simulado para começar.</p>'}`;
}

/* ---------- Progresso ---------- */
function viewProgresso() {
  const S = Store.get().simulados;
  const acum = {};
  S.forEach(x => Object.entries(x.porDisc).forEach(([d, v]) => { const a = acum[d] = acum[d] || { a: 0, t: 0 }; a.a += v.a; a.t += v.t; }));
  const linhasDisc = Object.entries(acum).sort((a, b) => (a[1].a / a[1].t) - (b[1].a / b[1].t)).map(([d, v]) => `<tr><td>${esc(discNome(d))}</td><td>${v.a} / ${v.t}</td><td>${Math.round(100 * v.a / v.t)}%</td></tr>`).join('');
  const hist = S.slice().reverse().map(x => `<tr><td>${esc(x.data.slice(0, 10).split('-').reverse().join('/'))}</td><td>${esc(nomeCargo(x.cargo))}</td><td>${x.n}</td><td>${x.acertos}</td><td>${x.erros}</td><td>${x.brancos}</td><td>${esc(String(x.pontos))}</td></tr>`).join('');
  const horas = Object.values(Store.get().checklist).reduce((t, v) => t + v.min, 0) / 60;
  return `
    <h2>Progresso</h2>
    <p class="sub">Registros apenas neste navegador. Exporte um arquivo para backup ou para levar a outro dispositivo.</p>
    <div class="grade"><div class="card contagem"><h3>Simulados feitos</h3><p class="grande">${S.length}</p></div>
    <div class="card contagem"><h3>Horas concluídas no plano</h3><p class="grande">${horas.toFixed(1).replace('.', ',')}</p></div>
    <div class="card contagem"><h3>Erros pendentes</h3><p class="grande">${Object.values(Store.get().erros).filter(e => !e.revisada).length}</p></div></div>
    <h3>Aproveitamento acumulado por disciplina (do menor para o maior)</h3>
    ${linhasDisc ? `<div class="rolagem"><table><thead><tr><th>Disciplina</th><th>Acertos</th><th>%</th></tr></thead><tbody>${linhasDisc}</tbody></table></div>` : '<p class="vazio-msg">Ainda sem simulados.</p>'}
    <h3>Histórico</h3>
    ${hist ? `<div class="rolagem"><table><thead><tr><th>Data</th><th>Cargo</th><th>Questões</th><th>Acertos</th><th>Erros</th><th>Branco</th><th>Pontos</th></tr></thead><tbody>${hist}</tbody></table></div>` : '<p class="vazio-msg">Nenhum simulado registrado.</p>'}
    <h3>Backup</h3>
    <div class="acoes"><button data-action="exportar">Exportar progresso (JSON)</button>
    <label class="btn sec">Importar progresso <input type="file" id="imp" accept="application/json" hidden></label>
    <button class="sec perigo" data-action="limpar-tudo">Apagar todos os dados locais</button></div>`;
}

/* ---------- eventos ---------- */
const app = () => $('#app');

document.addEventListener('click', ev => {
  const el = ev.target.closest('[data-action]');
  if (!el || !app().contains(el)) return;
  const a = el.dataset.action;
  if (a === 'detalhe') { const r = document.getElementById('det-' + el.dataset.id); if (r) r.hidden = !r.hidden; return; }
  if (a === 'semana') { const d = +el.dataset.d; estado.semana = d === 0 ? 0 : estado.semana + d; return render(); }
  if (a === 'limpar') { estado.sim.resp[+el.dataset.i] = ''; return render(); }
  if (a === 'finalizar') { estado.sim.fim = true; corrigir(estado.sim); return render(); }
  if (a === 'cancelar') { if (confirm('Cancelar o simulado? As respostas serão descartadas.')) { estado.sim = null; render(); } return; }
  if (a === 'novo') { estado.sim = null; return render(); }
  if (a === 'revisar') { Store.setRevisada(el.dataset.id, true); return render(); }
  if (a === 'reabrir') { Store.setRevisada(el.dataset.id, false); return render(); }
  if (a === 'remover') { Store.delErro(el.dataset.id); return render(); }
  if (a === 'exportar') {
    const url = URL.createObjectURL(new Blob([Store.exportar()], { type: 'application/json' }));
    const l = document.createElement('a'); l.href = url; l.download = `progresso-concurso-${isoDia(new Date())}.json`; l.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000); return;
  }
  if (a === 'limpar-tudo') { if (confirm('Apagar todo o progresso salvo neste navegador? Isso não pode ser desfeito.')) { Store.limpar(); estado.sim = null; montarFoco(); render(); } }
});
document.addEventListener('keydown', ev => {
  if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches('tr[data-action="detalhe"]')) { ev.preventDefault(); ev.target.click(); }
});

document.addEventListener('change', ev => {
  const t = ev.target;
  if (t.id === 'foco') { Store.set({ foco: t.value }); return render(); }
  if (t.id === 'chk-delegado') { Store.set({ mostrarDelegado: t.checked }); montarFoco(); return render(); }
  if (t.id === 'imp') {
    const f = t.files[0]; if (!f) return;
    if (f.size > 2e6) return alert('Arquivo grande demais.');
    f.text().then(txt => { try { Store.importar(txt); montarFoco(); render(); alert('Progresso importado.'); } catch (e) { alert('Arquivo inválido.'); } });
    return;
  }
  if (!app().contains(t)) return;
  const k = t.dataset.change;
  if (!k) return;
  if (k === 'edFiltro') estado.edFiltro = t.value;
  else if (k === 'edSoFoco') estado.edSoFoco = t.checked;
  else if (k === 'banco') estado.banco[t.dataset.k] = t.value;
  else if (k === 'erroStatus') estado.erroStatus = t.value;
  else if (k === 'erroDisc') estado.erroDisc = t.value;
  else if (k === 'check') { Store.toggleCheck(t.dataset.key, t.dataset.disc, +t.dataset.min); }
  else if (k === 'resp') { estado.sim.resp[+t.dataset.i] = t.value; const s = $('.sub'); if (s) s.innerHTML = s.innerHTML.replace(/respondidas: <strong>\d+<\/strong>/, `respondidas: <strong>${estado.sim.resp.filter(Boolean).length}</strong>`); return; }
  else if (k === 'simCfg') {
    const fd = new FormData(t.form);
    const cfg = { cargo: fd.get('cargo'), disc: fd.get('disc'), dif: fd.get('dif'), n: +fd.get('n') };
    if (t.name === 'cargo') cfg.disc = '';
    app().innerHTML = configSimulado(cfg); return;
  }
  render();
});

document.addEventListener('submit', ev => {
  if (ev.target.dataset.form !== 'sim') return;
  ev.preventDefault();
  const fd = new FormData(ev.target);
  iniciarSimulado({ cargo: fd.get('cargo'), disc: fd.get('disc'), dif: fd.get('dif'), n: Math.max(1, +fd.get('n') || 1) });
  render(); window.scrollTo(0, 0);
});

document.addEventListener('input', ev => { if (ev.target.id === 'busca-leg') filtrarLegislacao(ev.target.value); });
window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });

/* ---------- inicialização ---------- */
Promise.all(FILES.map(f => fetch(`data/${f}.json`).then(r => { if (!r.ok) throw new Error(f + ': ' + r.status); return r.json(); })))
  .then(res => { FILES.forEach((f, i) => { D[f] = res[i]; }); montarFoco(); render(); })
  .catch(err => {
    $('#app').innerHTML = `<div class="card"><h2>Não foi possível carregar os dados</h2><p>${esc(err.message)}</p><p>Se abriu o arquivo direto (file://), use um servidor local, por exemplo <code>python -m http.server</code> na pasta do projeto, ou acesse pelo GitHub Pages.</p></div>`;
  });
