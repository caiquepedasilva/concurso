'use strict';
/* Persistência local (localStorage) do progresso. Nada sai do navegador. */
const Store = (() => {
  const KEY = 'concurso.v1';
  const base = () => ({ foco: 'geral', mostrarDelegado: false, checklist: {}, simulados: [], erros: {} });
  let s = base();

  function sanitize(o) {
    const r = base();
    if (!o || typeof o !== 'object') return r;
    if (typeof o.foco === 'string') r.foco = o.foco.slice(0, 40);
    r.mostrarDelegado = o.mostrarDelegado === true;
    if (o.checklist && typeof o.checklist === 'object') {
      for (const [k, v] of Object.entries(o.checklist)) {
        if (v && typeof v.disc === 'string' && Number.isFinite(v.min)) r.checklist[String(k).slice(0, 40)] = { disc: v.disc.slice(0, 40), min: Math.max(0, Math.min(600, v.min)) };
      }
    }
    if (Array.isArray(o.simulados)) {
      r.simulados = o.simulados.slice(-100).map(x => ({
        data: String(x.data || '').slice(0, 30), cargo: String(x.cargo || '').slice(0, 40),
        n: +x.n || 0, acertos: +x.acertos || 0, erros: +x.erros || 0, brancos: +x.brancos || 0, pontos: +x.pontos || 0,
        porDisc: (x.porDisc && typeof x.porDisc === 'object') ? Object.fromEntries(Object.entries(x.porDisc).slice(0, 60).map(([d, v]) => [String(d).slice(0, 40), { a: +v.a || 0, t: +v.t || 0 }])) : {}
      }));
    }
    if (o.erros && typeof o.erros === 'object') {
      for (const [id, v] of Object.entries(o.erros)) {
        if (/^[A-Z0-9-]{3,40}$/.test(id)) r.erros[id] = { vezes: Math.max(1, +v.vezes || 1), ultima: String(v.ultima || '').slice(0, 30), revisada: v.revisada === true };
      }
    }
    return r;
  }

  function load() {
    try { s = sanitize(JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { s = base(); }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* armazenamento indisponível */ }
  }
  load();

  return {
    get: () => s,
    set(patch) { Object.assign(s, patch); save(); },
    toggleCheck(key, disc, min) {
      if (s.checklist[key]) delete s.checklist[key]; else s.checklist[key] = { disc, min };
      save();
    },
    addSimulado(rec) { s.simulados.push(rec); s.simulados = s.simulados.slice(-100); save(); },
    addErro(id) {
      const e = s.erros[id] || { vezes: 0, ultima: '', revisada: false };
      e.vezes += 1; e.ultima = new Date().toISOString(); e.revisada = false;
      s.erros[id] = e; save();
    },
    setRevisada(id, v) { if (s.erros[id]) { s.erros[id].revisada = v; save(); } },
    delErro(id) { delete s.erros[id]; save(); },
    exportar() { return JSON.stringify(s, null, 1); },
    importar(texto) { s = sanitize(JSON.parse(texto)); save(); },
    limpar() { s = base(); save(); }
  };
})();
