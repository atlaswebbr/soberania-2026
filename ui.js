```javascript
// =====================================================================
//  SOBERANIA 2026 — CAMADA DE INTERFACE (ui.js) v8.0 "Itamaraty"
// ---------------------------------------------------------------------
//  Responsabilidades:
//    • Ler window.Estado (motor.js) e pintar todo o DOM de index.html
//    • Renderizar sob demanda (só a aba visível é redesenhada)
//    • Gráficos 100% em Canvas 2D / SVG (zero dependências externas)
//    • Modais de evento, votação, dossiês, KPI, fim de jogo, conquistas
//    • Substituir os hooks SB_* definidos por motor.js
//
//  Contrato:
//    - motor.js expõe window.Motor + window.Estado
//    - dados.js  expõe window.DADOS_BRASIL / window.SB_DATA / window.CONST
//    - index.html expõe window.SB (toast, modal, drawer, fmt, set, settings)
//    - Este arquivo define window.SOBERANIA_UI = true ANTES do script
//      inline do index.html executar, assumindo o controle da interface.
// =====================================================================

window.SOBERANIA_UI = true;

(function () {
  'use strict';

  /* ===================================================================
     0) APOIO — utilitários locais
  =================================================================== */
  const SB = window.SB || (window.SB = {});
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const num = (v, d) => (typeof v === 'number' && isFinite(v) ? v : (d || 0));
  const r1 = v => Math.round(num(v) * 10) / 10;
  const r0 = v => Math.round(num(v));

  function esc(v) {
    if (v === null || v === undefined) return '';
    return String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function html(strings) { return strings.join(''); }

  const F = {
    int: v => new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 }).format(num(v)),
    d1: v => new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(num(v)),
    d2: v => new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(num(v)),
    bi: v => 'R$ ' + F.int(v) + ' bi',
    bi1: v => 'R$ ' + F.d1(v) + ' bi',
    pct: (v, d) => (d === 2 ? F.d2(v) : d === 0 ? F.int(v) : F.d1(v)) + '%',
    sinal: v => (num(v) > 0 ? '+' : num(v) < 0 ? '−' : '±') + F.d1(Math.abs(num(v))),
    sinalBi: v => (num(v) >= 0 ? '+' : '−') + 'R$ ' + F.d1(Math.abs(num(v))) + ' bi'
  };

  const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
  const dataExtenso = (m, a) => MESES[((m - 1) % 12 + 12) % 12] + ' de ' + a;

  const COR = {
    otimo: '#00c94a', bom: '#3f9142', medio: '#d4a017', baixo: '#dc6a2e', critico: '#b91c1c',
    verde: 'var(--br-green-hover)', amarelo: 'var(--br-yellow)', azul: 'var(--br-blue-bright)',
    perigo: '#f87171', ok: '#6ee7b7', neutro: 'var(--text-muted)'
  };

  /** Cor por valor 0–100 (0 = péssimo) */
  function corValor(v, invertido) {
    let x = clamp(num(v), 0, 100);
    if (invertido) x = 100 - x;
    if (x < 20) return COR.critico;
    if (x < 40) return COR.baixo;
    if (x < 60) return COR.medio;
    if (x < 80) return COR.bom;
    return COR.otimo;
  }
  function nivelMapa(pct) {
    if (pct < 0.2) return 'nivel-critico';
    if (pct < 0.4) return 'nivel-baixo';
    if (pct < 0.6) return 'nivel-medio';
    if (pct < 0.8) return 'nivel-bom';
    return 'nivel-otimo';
  }
  function classeSat(v) { return v >= 60 ? 'sat-high' : v >= 40 ? 'sat-mid' : 'sat-low'; }
  function barra(pct, cor, cls) {
    return '<div class="bar ' + (cls || '') + '"><i class="' + (cor || '') + '" style="width:' + clamp(num(pct), 0, 100) + '%"></i></div>';
  }
  function barraCor(pct, invertido) {
    const c = corValor(pct, invertido);
    const cls = c === COR.critico || c === COR.baixo ? 'bar-bad' : c === COR.medio ? 'bar-warn' : 'bar-good';
    return '<div class="bar"><i class="' + cls + '" style="width:' + clamp(num(pct), 0, 100) + '%"></i></div>';
  }
  function tag(texto, tipo) { return '<b class="tag tag--' + (tipo || 'mid') + '">' + esc(texto) + '</b>'; }
  function pill(texto, tipo) { return '<span class="mod-pill mod-pill--' + (tipo || 'neu') + '">' + esc(texto) + '</span>'; }
  function kpi(rotulo, valor) { return '<div class="insp-kpi"><span>' + esc(rotulo) + '</span><b>' + valor + '</b></div>'; }
  function vazio(msg) { return '<div class="prov-card"><p class="muted">' + esc(msg) + '</p></div>'; }
  function linhaStat(rotulo, valor, cor) {
    return '<div class="stat-row"><span class="label">' + esc(rotulo) + '</span><span class="value"' + (cor ? ' style="color:' + cor + '"' : '') + '>' + valor + '</span></div>';
  }
  function linhaBarra(rotulo, pct, valor, invertido) {
    return '<div class="bar-row"><span>' + esc(rotulo) + '</span>' + barraCor(pct, invertido) + '<b>' + (valor != null ? valor : r0(pct) + '%') + '</b></div>';
  }

  function toast(msg, tipo, ms) {
    if (SB.toast) SB.toast(msg, tipo || 'info', ms);
    else if (typeof console !== 'undefined') console.log('[SB]', msg);
  }

  function E() { return window.Estado || {}; }
  function M() { return window.Motor || null; }
  function DADOS() { return window.DADOS_BRASIL || (window.SOBERANIA_DB && window.SOBERANIA_DB.DADOS_BRASIL) || {}; }
  function DBREF() { return window.SOBERANIA_DB_REF || null; }
  function motorPronto() { return !!(window.Motor && window.Estado && window.Estado.presidente); }

  /* ===================================================================
     1) ESTADO DA INTERFACE
  =================================================================== */
  const UI = {
    aba: 'tab-mapa',
    subs: { economia: 'econ-visao', sociedade: 'soc-visao', congresso: 'con-plenario', defesa: 'def-visao', diplo: 'dip-mundo' },
    uf: null,
    painelInspetor: 'geral',
    provinciaAlvo: null,
    cadeia: null,
    lei: null,
    pais: null,
    estadal: null,
    chartMetric: 'pib',
    dirty: {},
    autoTimer: null,
    velocidade: 'normal',
    ultimoSave: null,
    eventoBloqueante: false,
    jaInicializado: false
  };
  window.SoberaniaUI = UI;

  function marcarSujo(...abas) {
    if (!abas.length) { UI.dirty = { all: true }; return; }
    abas.forEach(a => { UI.dirty[a] = true; });
  }

  /* ===================================================================
     2) MAPEAMENTO data-sb  ->  valores do Estado
  =================================================================== */
  function mapaSB() {
    const E = window.Estado;
    if (!E || !E.presidente) return {};
    const D = E.defesa || {};
    const pop = E.populacao || {};
    const popTotal = Object.keys(pop).reduce((s, k) => s + num(pop[k].popNacional), 0) || 1;
    const energiaProd = (E.estados || []).reduce((s, e) => s + num(e.energiaProd), 0);
    const alimentos = (E.mercadorias || []).filter(m => m.id === 'alimentos')[0] || {};
    const mineral = (E.mercadorias || []).filter(m => m.id === 'minerio_petroleo')[0] || {};

    return {
      /* ---- Economia ---- */
      'eco.pib': F.bi(E.pib), 'eco.pib.t': F.sinal(E.crescimentoPib) + '% a.a.',
      'eco.pibpc': 'R$ ' + F.int(E.pibPerCapita || 0), 'eco.pibpc.t': 'US$ ' + F.int(E.pibPerCapitaUSD || 0),
      'eco.ipca': F.d1(E.inflacao) + '%', 'eco.ipca.t': 'meta ' + F.d1(E.metaInflacao || 3) + '% ±1,5',
      'eco.desemp': F.d1(E.desemprego) + '%', 'eco.desemp.t': F.d1((E.populacaoTotal || 212) * E.desemprego / 100 * 0.52) + ' mi pessoas',
      'eco.selic': F.d2(E.selic) + '%', 'eco.selic.t': 'juro real ' + F.d2(E.juroReal || 0) + '%',
      'eco.fx': 'R$ ' + F.d2(E.cambio), 'eco.fx.t': (E.regimeCambio || 'flutuante'),
      'eco.reservas': 'US$ ' + F.int(E.reservas) + ' bi', 'eco.reservas.t': F.d1(num(E.reservas) / Math.max(1, num(E.importacoes, 22))) + ' meses de import.',
      'eco.risco': F.int(E.riscoPais) + ' pts', 'eco.risco.t': 'rating ' + ((E.rating || {}).sp || 'BB'),
      'eco.juroreal': F.d2(E.juroReal || 0) + '%', 'eco.m2': 'R$ ' + F.int(E.m2) + ' bi',
      'eco.credito': F.int(E.creditoPib) + '%', 'eco.inadimplencia': F.d1(E.inadimplencia) + '%',
      'eco.expectativa': F.d1(E.expectativaInflacao) + '%', 'eco.credibilidade': F.int(E.credibilidadeBC),
      'eco.carga': F.d1(E.cargaTributaria) + '%',
      'eco.exp': 'US$ ' + F.d1(E.exportacoes) + ' bi/mês', 'eco.imp': 'US$ ' + F.d1(E.importacoes) + ' bi/mês',
      'eco.saldo': 'US$ ' + F.d1(E.saldoComercial) + ' bi', 'eco.tc': 'US$ ' + F.d1(E.transacoesCorrentes) + ' bi',
      'eco.divida': F.bi(E.divida), 'eco.dividapib': F.d1(E.dividaPibPct || 0) + '%',
      'eco.dividaliquida': F.d1(E.dividaLiquidaPct || 0) + '%', 'eco.prazo': F.d1(4.1) + ' anos',
      'eco.prefixada': F.int(22) + '%', 'eco.moedaest': F.int(E.dividaMoedaEstrangeiraPct || 19) + '%',
      'eco.eci': F.d2(E.eci || 0),
      /* ---- Orçamento ---- */
      'orc.receitas': F.sinalBi(E.receitaMensal), 'orc.despesas': F.sinalBi(-num(E.despesaMensal)),
      'orc.primario': F.sinalBi(E.resultadoPrimario), 'orc.nominal': F.sinalBi(E.resultadoNominal),
      'orc.contingencia': F.int(E.contingenciamentoPct) + '%',
      /* ---- Sociedade ---- */
      'soc.pop': F.d1(E.populacaoTotal) + ' mi', 'soc.idh': F.d2(E.idh), 'soc.gini': F.d3 ? F.d3(E.gini) : (Math.round(num(E.gini) * 1000) / 1000).toFixed(3),
      'soc.pobreza': F.d1(E.pobreza) + '%', 'soc.extrema': F.d1(E.extremaPobreza) + '%',
      'soc.felicidade': F.d1(E.felicidade) + '/10', 'soc.coesao': F.int(E.coesaoSocial) + '/100',
      'soc.natalidade': F.d1(E.natalidade) + '‰', 'soc.mortalidade': F.d1(E.mortalidade) + '‰',
      'soc.vida': F.d1(E.expectativaVida) + ' anos',
      'soc.migracao': '+' + F.int(42 + (E.pobreza - 24) * -1.2) + ' mil/ano',
      'soc.pea': F.int((E.populacaoTotal || 212) * 0.52) + ' mi', 'soc.informal': F.d1(E.informalidade) + '%',
      'soc.alfab': F.d1(E.alfabetizacao) + '%', 'soc.ideb': F.d1(E.ideb),
      'soc.medio': F.int(68) + '%', 'soc.univ': F.d1(8.9) + ' mi', 'soc.evasao': F.d1(E.evasaoEscolar) + '%',
      'soc.qualif': F.int(E.qualificacaoMedia) + '/100',
      'soc.leitos': F.d2(E.leitosPorMil), 'soc.medicos': F.d1(2.4), 'soc.cobertura': F.int(E.coberturaAtencaoBasica) + '%',
      'soc.fila': F.d1(E.filaCirurgias) + ' mi',
      'soc.alcance': F.int(E.alcanceDigital || 58) + '%',
      'soc.fakenews': (E.polarizacao > 70 ? 'Muito alta' : E.polarizacao > 55 ? 'Alta' : E.polarizacao > 40 ? 'Média' : 'Baixa'),
      'soc.engajamento': (E.aprovacao > 60 ? 'Alto' : E.aprovacao > 42 ? 'Médio' : 'Baixo'),
      /* ---- Segurança ---- */
      'seg.homicidios': F.int(Math.round(num(E.homicidios100mil) * (E.populacaoTotal || 212) / 100 * 1000) / 1000) + ' mil',
      'seg.taxa': F.d1(E.homicidios100mil),
      'seg.carga': F.int(18) + ' mil/ano', 'seg.presos': F.int(E.populacaoCarceraria) + ' mil',
      'seg.letalidade': F.d1(num(E.letalidadePolicial) / 1000) + ' mil', 'seg.sensacao': F.int(E.sensacaoSeguranca) + '/100',
      /* ---- Política ---- */
      'pol.apoio': F.d1(E.congressoApoio) + '%', 'pol.fidelidade': F.int(E.fidelidadeBase) + '%',
      'pol.custo': F.int(Math.max(0, 40 - num(E.congressoApoio) * 0.3)) + ' CP',
      'pol.impeach': F.int(E.riscoImpeachment) + '%', 'pol.stf': F.int(E.atritoSTF),
      'pol.militares': F.int(E.apoioMilitar),
      'pol.emendas': 'R$ ' + F.d1(E.emendasVolume) + ' bi', 'pol.emendas.exec': F.int(E.emendasExecucaoPct) + '% executado',
      'pol.emendas.transp': (E.emendasTransparencia > 70 ? 'Alta' : E.emendasTransparencia > 40 ? 'Média' : 'Baixa'),
      'pol.cpi': F.int(E.riscoCPI) + '%', 'pol.investigacoes': F.int(E.escandalosAtivos),
      'pol.escandalos': F.int(E.escandalosAtivos), 'pol.democracia': F.int(E.indiceDemocratico) + '/100',
      'pol.apoio_militar': F.int(E.apoioMilitar), 'pol.apoio_mercado': F.int(E.apoioMercado),
      /* ---- Tecnologia ---- */
      'tech.pontos': F.int(E.pontosPesquisa), 'tech.taxa': '+' + F.d1(E.pesquisaPorMes),
      'tech.slots': (E.pesquisasAtivas || []).length + ' / ' + (E.slotsPesquisaMax || 3),
      'tech.bonus': '+' + F.int((E.tecnologiasDesbloqueadas || []).length * 3) + '%',
      /* ---- Defesa ---- */
      'mil.prontidao': F.int(D.prontidaoGeral) + '%', 'mil.moral': F.int(D.moral || 60),
      'mil.efetivo': F.int((D.efetivoTotal || 372000) / 1000) + ' mil', 'mil.reserva': F.d1((D.reservaMobilizavel || 1300000) / 1e6) + ' mi',
      'mil.orcamento': 'R$ ' + F.d1(E.orcamento.defesa) + ' bi/mês', 'mil.pib': F.d2(D.orcamentoPibPct || 1.1) + '%',
      'mil.satisfacao': F.int(pop.militares ? pop.militares.satisfacao : 55),
      'mil.poder': F.int(D.poderMilitarGlobal || 21) + 'º mundial',
      'mil.recruta': F.int(D.recrutamentoMes || 2400), 'mil.evasao': F.d1(D.evasaoQuadros || 3) + '%',
      'mil.salarios': F.int(D.defasagemSalarial || -18) + '%', 'mil.oficiais': F.int(D.oficiaisSuperiores || 11200),
      /* ---- Inteligência ---- */
      'intel.recursos': F.int(E.inteligencia), 'intel.agentes': F.int(48 + (E.inteligencia || 0) * 0.4),
      'intel.ciber': F.int(E.tecnologiasDesbloqueadas && E.tecnologiasDesbloqueadas.indexOf('tech_ciber_ofensiva') !== -1 ? 62 : 33),
      'intel.contra': F.int(D.contraespionagem || 41), 'intel.interna': F.int(D.contraespionagem || 41),
      /* ---- Diplomacia ---- */
      'diplo.soft': F.int(E.softPower), 'diplo.reputacao': F.int(E.reputacao),
      'diplo.influencia': F.int(E.influenciaRegional), 'diplo.confianca': F.int(E.confiancaMercados),
      'diplo.autonomia': F.int(E.autonomiaEstrategica), 'diplo.sancoes': F.int(E.sancoesSofridas),
      /* ---- Campanha ---- */
      'campanha.turnos': F.int(E.turno), 'campanha.leis': F.int((E.campanha || {}).leisAprovadas),
      'campanha.travadas': F.int((E.campanha || {}).leisTravadas), 'campanha.crises': F.int((E.campanha || {}).crisesSuperadas),
      'campanha.focos': F.int((E.focosConcluidos || []).length), 'campanha.obras': F.int((E.campanha || {}).obrasEntregues),
      'campanha.escandalos': F.int((E.campanha || {}).escandalos),
      'campanha.conquistas': F.int((E.conquistas || []).length) + ' / 24',
      /* ---- Barra de status (recursos) ---- */
      'res.energia': F.int(energiaProd * 1000 / 1000),
      'res.combustivel': F.d1(3.1 * (1 + num(E._bonusCombustivel) / 100)),
      'res.alimentos': (num(alimentos.saldo) >= 0 ? 'superavit' : 'deficit'),
      'res.minerais': F.int(clamp(72 + num(mineral.saldo) * 0.1, 20, 100)) + '% autossuf.',
      'res.modifiers': F.int(((M() && M().modificadoresAtivos) ? M().modificadoresAtivos().length : (E.modificadores || []).length))
    };
  }

  function aplicarDataSB() {
    const mapa = mapaSB();
    Object.keys(mapa).forEach(k => {
      if (SB.set) SB.set(k, mapa[k]);
      else $$('[data-sb="' + k + '"]').forEach(el => { el.textContent = mapa[k]; });
    });
  }

  /* ===================================================================
     3) HUD / TOPBAR
  =================================================================== */
  function deltaKpi(id, valor, sufixo, invertido) {
    const el = document.getElementById(id);
    if (!el) return;
    const v = num(valor);
    el.textContent = (v > 0 ? '▲ ' : v < 0 ? '▼ ' : '▬ ') + F.d1(Math.abs(v)) + (sufixo || '');
    const bom = invertido ? v < 0 : v > 0;
    el.className = 'kpi-delta ' + (Math.abs(v) < 0.05 ? '' : bom ? 'up' : 'down');
  }

  function renderHUD() {
    const E = window.Estado;
    if (!E || !E.presidente) return;
    const H = E.historico || {};
    const ult = k => (H[k] && H[k].length > 1 ? H[k][H[k].length - 1] - H[k][H[k].length - 2] : 0);

    const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    const setCor = (id, cor) => { const el = document.getElementById(id); if (el) el.style.color = cor; };

    setTxt('hud-pres-name', E.presidente.nome || 'Presidente');
    setTxt('hud-date', dataExtenso(E.mes, E.ano) + ' • Turno ' + E.turno + (E.fase === 'campanha' ? ' • CAMPANHA' : ''));
    const badge = document.getElementById('hud-party-badge');
    if (badge) {
      badge.textContent = (E.partido || {}).sigla || 'PNB';
      badge.style.background = (E.partido || {}).cor || 'var(--br-green)';
    }
    document.documentElement.style.setProperty('--party-color', (E.partido || {}).cor || '#009c3b');

    setTxt('kpi-approval', F.d1(E.aprovacao) + '%');
    setCor('kpi-approval', E.aprovacao < 30 ? COR.perigo : E.aprovacao > 60 ? COR.ok : COR.amarelo);
    setTxt('kpi-gdp', F.bi(E.pib));
    setTxt('kpi-inflation', F.d1(E.inflacao) + '%');
    setCor('kpi-inflation', E.inflacao > 6.5 ? COR.perigo : E.inflacao > 4.5 ? COR.amarelo : COR.ok);
    setTxt('kpi-selic', F.d2(E.selic) + '%');
    setTxt('kpi-budget', F.bi1(E.tesouro));
    setCor('kpi-budget', E.tesouro < 20 ? COR.perigo : E.tesouro < 60 ? COR.amarelo : COR.ok);
    setTxt('kpi-debt', F.d1(E.dividaPibPct || (E.divida / Math.max(1, E.pib)) * 100) + '%');
    setTxt('kpi-fx', 'R$ ' + F.d2(E.cambio));
    setTxt('kpi-unemployment', F.d1(E.desemprego) + '%');
    setTxt('kpi-congress', F.int(E.congressoApoio) + '%');
    setCor('kpi-congress', E.congressoApoio < 40 ? COR.perigo : E.congressoApoio < 55 ? COR.amarelo : COR.ok);
    setTxt('kpi-cp', F.int(E.capitalPolitico));
    setTxt('kpi-rp', F.int(E.pontosPesquisa));
    setTxt('kpi-intel', F.int(E.inteligencia));

    deltaKpi('kpi-approval-d', ult('aprovacao'), ' p.p.');
    deltaKpi('kpi-gdp-d', E.crescimentoPib, '%');
    deltaKpi('kpi-inflation-d', ult('inflacao'), ' p.p.', true);
    deltaKpi('kpi-selic-d', ult('selic'), '', true);
    deltaKpi('kpi-budget-d', ult('caixa'), ' bi');
    deltaKpi('kpi-debt-d', ult('divida'), ' p.p.', true);
    deltaKpi('kpi-fx-d', ult('cambio') * 10, '%', true);
    deltaKpi('kpi-unemployment-d', ult('desemprego'), ' p.p.', true);
    deltaKpi('kpi-congress-d', ult('apoioCongresso'), ' p.p.');
    deltaKpi('kpi-cp-d', E.cpPorMes || 0, '/mês');
    deltaKpi('kpi-rp-d', E.pesquisaPorMes || 0, '/mês');
    deltaKpi('kpi-intel-d', E.inteligenciaPorMes || 0, '/mês');

    // contadores
    const eventos = (M() ? M().listaEventosPendentes() : []);
    const pend = eventos.length;
    setTxt('alerts-count', String((E.alertasPreditivos || []).filter(a => a.nivel === 'critico' || a.nivel === 'grave').length));
    setTxt('eventos-pendentes', String(pend));
    setTxt('drawer-count-pend', String(pend));
    const bell = document.getElementById('btn-alerts');
    if (bell) bell.classList.toggle('btn-icon--alert', pend > 0);
    const evBtn = document.getElementById('btn-abrir-eventos');
    if (evBtn) evBtn.classList.toggle('tab-btn--alert', pend > 0);

    // status do save
    const st = document.getElementById('save-status');
    if (st && UI.ultimoSave) {
      st.textContent = '💾 ' + UI.ultimoSave;
      st.className = 'save-status saved';
    }
    setTxt('sb-autosave-time', UI.ultimoSave || '—');

    // UFs em crise
    const emCrise = (E.estados || []).filter(e => num(e.aprovacaoLocal) < 32 || num(e.criminalidade) > 70 || num(e.balancoEnergia) < 75);
    setTxt('ufs-em-crise', String(emCrise.length));

    // aviso de fim de mandato
    const btnTurno = document.getElementById('btn-next-turn');
    if (btnTurno) {
      btnTurno.disabled = !!UI.eventoBloqueante || !!E.fimDeJogo;
      btnTurno.textContent = E.fimDeJogo ? 'MANDATO ENCERRADO' : UI.eventoBloqueante ? 'DECIDA O EVENTO ⚠' : (E.fase === 'campanha' ? 'AVANÇAR (CAMPANHA) ⏭' : 'AVANÇAR MÊS ⏭');
    }
    aplicarDataSB();
  }

  /* ===================================================================
     4) TICKER + TELEMETRIA + DRAWERS
  =================================================================== */
  function renderTicker() {
    const E = window.Estado;
    const el = document.getElementById('ticker-content');
    if (!el) return;
    const itens = [];
    (E.manchetes || []).forEach(m => itens.push('<span>▸ ' + esc(m.texto) + '</span>'));
    if (!itens.length) {
      itens.push('<span>▸ ' + esc((M() ? M().dataExtenso() : dataExtenso(E.mes, E.ano))) + ' — Planalto divulga balanço do mês.</span>');
      itens.push('<span>▸ Dólar a R$ ' + F.d2(E.cambio) + ' • Selic ' + F.d2(E.selic) + '% • Aprovação ' + F.d1(E.aprovacao) + '%</span>');
      itens.push('<span>▸ Congresso: base governista em ' + F.int(E.congressoApoio) + '%</span>');
    }
    (E.commodities || []).slice(0, 6).forEach(c => {
      itens.push('<span>' + esc(c.nome) + ' ' + F.d2(c.precoAtual) + ' ' + esc(c.unidade || '') + '</span>');
    });
    el.innerHTML = itens.join('');
  }

  function renderTelemetria() {
    const E = window.Estado;
    const bar = document.getElementById('telemetry-alerts');
    if (!bar) return;
    const alertas = E.alertasPreditivos || [];
    if (!alertas.length) { bar.innerHTML = ''; return; }
    bar.innerHTML = alertas.slice(0, 7).map((a, i) =>
      '<span class="tel-alert tel-alert--' + esc(a.nivel || 'aviso') + '" data-alerta="' + i + '" title="Clique para projeções">' + esc(a.texto) + '</span>'
    ).join('');
  }

  function renderDrawerAlertas() {
    const E = window.Estado;
    const pend = document.getElementById('drawer-pendentes');
    if (pend) {
      const evs = M() ? M().listaEventosPendentes() : [];
      pend.innerHTML = evs.length ? evs.map(ev =>
        '<div class="alert-item ' + esc(ev.severidade === 'critica' ? 'critico' : ev.severidade === 'grave' ? 'grave' : 'aviso') + '">' +
        '<div class="al-text"><b style="display:block;font-family:var(--font-display);color:var(--text-main);font-size:.86rem;">' + esc(ev.titulo) + '</b>' +
        '<span style="font-size:.72rem;color:var(--text-muted);">' + esc((ev.desc || '').slice(0, 120)) + '…</span></div>' +
        '<div class="al-actions"><button class="btn-mini btn-mini--xs" data-abrir-evento="' + esc(ev.id) + '">Decidir</button></div></div>'
      ).join('') : '<p class="muted">Nenhum assunto pendente. Bom sinal — por enquanto.</p>';
    }
    const tel = document.getElementById('drawer-telemetria');
    if (tel && E.projecoes) {
      const p = E.projecoes;
      const item = (r, v, cor) => '<div class="tel-item"><span>' + esc(r) + '</span><b' + (cor ? ' style="color:' + cor + '"' : '') + '>' + v + '</b></div>';
      tel.innerHTML =
        item('Caixa projetado (' + p.meses + ' meses)', F.sinalBi(p.caixa[p.caixa.length - 1]), p.caixa[p.caixa.length - 1] < 0 ? COR.perigo : COR.ok) +
        item('Inflação projetada', F.d1(p.inflacao[p.inflacao.length - 1]) + '%', p.inflacao[p.inflacao.length - 1] > 6 ? COR.perigo : COR.ok) +
        item('Dívida/PIB projetada', F.d1(p.dividaPib[p.dividaPib.length - 1]) + '%', p.dividaPib[p.dividaPib.length - 1] > 85 ? COR.perigo : '') +
        item('Aprovação projetada', F.d1(p.aprovacao[p.aprovacao.length - 1]) + '%') +
        item('Desemprego projetado', F.d1(p.desemprego[p.desemprego.length - 1]) + '%') +
        item('Câmbio projetado', 'R$ ' + F.d2(p.cambio[p.cambio.length - 1])) +
        item('Risco de greve geral', F.int(p.riscoGreve) + '%', p.riscoGreve > 45 ? COR.perigo : '') +
        item('Risco de CPI', F.int(p.riscoCPI) + '%', p.riscoCPI > 50 ? COR.perigo : '') +
        item('Risco de racionamento', F.int(p.riscoRacionamento) + '%', p.riscoRacionamento > 30 ? COR.perigo : '') +
        item('Probabilidade de reeleição hoje', F.int(p.probReeleicao) + '%', p.probReeleicao > 50 ? COR.ok : COR.amarelo);
    }
    const arq = document.getElementById('drawer-arquivo');
    if (arq) {
      const logs = (E.logs || []).slice(0, 40);
      arq.innerHTML = logs.length ? logs.map(l =>
        '<div class="alert-item"><div class="al-text"><span style="font-family:var(--font-mono);font-size:.62rem;color:var(--text-dim);">' +
        esc(l.data || '') + '</span><span style="display:block;font-size:.76rem;">' + esc(l.texto) + '</span></div></div>'
      ).join('') : '<p class="muted">Histórico vazio.</p>';
    }
  }

  function renderDrawerGabinete() {
    const body = document.getElementById('drawer-gabinete-body');
    if (!body) return;
    const E = window.Estado;
    const D = DADOS();
    const pastas = Object.keys(E.gabinete || {});
    if (!pastas.length) { body.innerHTML = vazio('Nenhum ministério criado.'); return; }
    const cands = listaParaLista(D.candidatosMinistros);
    body.innerHTML = pastas.map(p => {
      const cid = E.gabinete[p];
      const c = cands.filter(x => x.id === cid)[0];
      const nomePasta = (D.esplanada && D.esplanada[p] && D.esplanada[p].nome) ? D.esplanada[p].nome : p.toUpperCase();
      const icon = (D.esplanada && D.esplanada[p] && D.esplanada[p].icon) || '🗂️';
      return '<div class="minister-row" style="display:block;">' +
        '<div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline;">' +
        '<b style="font-family:var(--font-display);color:var(--br-yellow);font-size:.88rem;">' + icon + ' ' + esc(nomePasta) + '</b>' +
        (c ? '<span class="tag tag--good">Comp. ' + c.competencia + '</span>' : '<span class="tag tag--warn">VAGO</span>') + '</div>' +
        '<div style="font-size:.8rem;margin-top:3px;color:var(--text-soft);">' + (c ? esc(c.nome) + ' <small style="color:var(--text-dim)">· ' + esc(c.perfil) + '</small>' : '<i class="muted">Sem titular — capacidade reduzida</i>') + '</div>' +
        (c ? '<div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap;">' +
          '<span class="mod-pill mod-pill--neu">Lealdade ' + c.lealdade + '</span>' +
          '<span class="mod-pill mod-pill--pos">+' + c.votosBonus + ' votos</span>' +
          '<span class="mod-pill ' + (c.riscoEscandalo > 20 ? 'mod-pill--neg' : 'mod-pill--neu') + '">Risco escândalo ' + c.riscoEscandalo + '</span></div>' : '') +
        '<div style="margin-top:8px;"><button class="btn-mini btn-mini--xs" data-trocar="' + esc(p) + '">Trocar titular</button></div>' +
        '</div>';
    }).join('');
  }

  function listaParaLista(v) {
    if (Array.isArray(v)) return v.map((x, i) => (x && x.id ? x : Object.assign({ id: 'i' + i }, x)));
    return Object.keys(v || {}).map(k => Object.assign({ id: k }, v[k]));
  }

  /* ===================================================================
     5) MAPA + INSPETOR DE ESTADO
  =================================================================== */
  function valorLente(est, lente) {
    const E = window.Estado;
    switch (lente) {
      case 'pib': return num(est.pibBi) * (num(E.pib) / 7600);
      case 'acesso': return num(est.acessoMercado);
      case 'energia': return num(est.balancoEnergia);
      case 'criminalidade': return num(est.criminalidade);
      case 'idh': return num(est.idh || 0.7) * 100;
      case 'desemprego': return clamp(num(E.desemprego) * (1 + (50 - num(est.qualificacao)) / 120), 1, 40);
      case 'investimento': return num(est.investimentoFederal);
      case 'partido': return null;
      case 'aprovacao': default: return num(est.aprovacaoLocal != null ? est.aprovacaoLocal : est.lealdade);
    }
  }

  function renderMapa(lente) {
    const E = window.Estado;
    if (!E.estados) return;
    const sel = document.getElementById('map-filter');
    lente = lente || (sel ? sel.value : 'aprovacao');
    const invertido = lente === 'criminalidade' || lente === 'desemprego';
    const valores = E.estados.map(e => valorLente(e, lente)).filter(v => v !== null && isFinite(v));
    const min = valores.length ? Math.min.apply(null, valores) : 0;
    const max = valores.length ? Math.max.apply(null, valores) : 1;

    E.estados.forEach(est => {
      const path = document.getElementById('BR-' + est.uf);
      if (!path) return;
      path.classList.remove('nivel-critico', 'nivel-baixo', 'nivel-medio', 'nivel-bom', 'nivel-otimo');
      path.style.fill = '';
      if (lente === 'partido') {
        const sigla = (est.governador || {}).partido || '—';
        const p = ((E.congresso && E.congresso.partidos) || []).filter(x => x.sigla === sigla)[0];
        path.style.fill = (p && p.cor) || '#3b4a63';
        path.setAttribute('data-nivel', 'partido');
      } else {
        const v = num(valorLente(est, lente));
        let pct = max === min ? 0.5 : (v - min) / (max - min);
        if (invertido) pct = 1 - pct;
        path.classList.add(nivelMapa(pct));
        path.setAttribute('data-nivel', nivelMapa(pct).replace('nivel-', ''));
      }
      path.classList.toggle('em-crise', num(est.aprovacaoLocal) < 30 || num(est.criminalidade) > 72 || num(est.balancoEnergia) < 70);
      const t = path.querySelector('title');
      const texto = est.nome + ' — ' + (lente === 'partido' ? ((est.governador || {}).partido || '—') : F.d1(valorLente(est, lente)));
      if (t) t.textContent = texto; else path.setAttribute('aria-label', texto);
    });

    // legenda
    const tit = document.getElementById('map-legend-title');
    if (tit) {
      const nomes = { aprovacao: 'Aprovação por UF', pib: 'PIB estadual (R$ bi)', acesso: 'Acesso ao mercado (%)', energia: 'Balanço energético (%)', criminalidade: 'Criminalidade (invertido)', idh: 'IDH × 100', desemprego: 'Desemprego estimado (invertido)', partido: 'Partido do governador', investimento: 'Investimento federal recente (R$ bi)' };
      tit.textContent = nomes[lente] || lente;
    }
    renderCamadasDinamicas();
  }

  function renderCamadasDinamicas() {
    const E = window.Estado;
    const cap = document.getElementById('uf-capitals');
    if (cap && cap.style.display !== 'none') {
      cap.innerHTML = (E.estados || []).map(est => {
        const lbl = document.querySelector('.uf-label[data-uf="' + est.uf + '"]');
        if (!lbl) return '';
        const x = parseFloat(lbl.getAttribute('x')) || 0;
        const y = parseFloat(lbl.getAttribute('y')) || 0;
        return '<circle cx="' + (x) + '" cy="' + (y + 11) + '" r="1.9"><title>' + esc(est.capital || est.nome) + '</title></circle>';
      }).join('');
    }
    const prj = document.getElementById('uf-projects');
    if (prj && prj.style.display !== 'none') {
      const porUF = {};
      ((E.obras || {}).andamento || []).concat((E.obras || {}).fila || []).forEach(o => { porUF[o.uf] = (porUF[o.uf] || 0) + 1; });
      prj.innerHTML = Object.keys(porUF).map(uf => {
        const lbl = document.querySelector('.uf-label[data-uf="' + uf + '"]');
        if (!lbl) return '';
        const x = parseFloat(lbl.getAttribute('x')) || 0, y = parseFloat(lbl.getAttribute('y')) || 0;
        return '<g><circle cx="' + (x - 13) + '" cy="' + (y - 9) + '" r="6" fill="rgba(46,92,240,.85)" stroke="#fff" stroke-width=".8"/>' +
          '<text x="' + (x - 13) + '" y="' + (y - 6.6) + '" font-size="7" text-anchor="middle" fill="#fff" font-family="JetBrains Mono, monospace">' + porUF[uf] + '</text></g>';
      }).join('');
    }
    const mil = document.getElementById('uf-military');
    if (mil && mil.style.display !== 'none') {
      mil.innerHTML = (E.missoesAtivas || []).map((m, i) => {
        return '<text x="' + (40 + i * 30) + '" y="740" font-size="12" fill="#fca5a5">✪</text>';
      }).join('') + ((E.guerra) ? '<text x="320" y="740" font-size="13" fill="#f87171" text-anchor="middle">⚔ EM GUERRA</text>' : '');
    }
    const crime = document.getElementById('uf-crime');
    if (crime && crime.style.display !== 'none') {
      const E2 = window.Estado;
      crime.innerHTML = (E2.estados || []).filter(e => num(e.criminalidade) > 60).map(est => {
        const lbl = document.querySelector('.uf-label[data-uf="' + est.uf + '"]');
        if (!lbl) return '';
        const x = parseFloat(lbl.getAttribute('x')) || 0, y = parseFloat(lbl.getAttribute('y')) || 0;
        return '<circle cx="' + (x + 13) + '" cy="' + (y - 9) + '" r="' + (3 + num(est.criminalidade) / 22).toFixed(1) + '" fill="rgba(220,38,38,.42)" stroke="rgba(220,38,38,.8)" stroke-width=".8"><title>Crime ' + F.int(est.criminalidade) + '</title></circle>';
      }).join('');
    }
  }

  function renderInspector(uf) {
    const E = window.Estado;
    const body = document.getElementById('inspector-body');
    const empty = document.getElementById('inspector-empty');
    if (!body) return;
    if (!uf) { if (body) body.hidden = true; if (empty) empty.style.display = ''; return; }
    if (empty) empty.style.display = 'none';
    body.hidden = false;

    const est = (E.estados || []).filter(e => e.uf === uf)[0];
    if (!est) return;
    const resumo = (M() && M().resumoUF) ? M().resumoUF(uf) : null;
    const D = DADOS();

    const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    setTxt('insp-flag', est.uf);
    setTxt('insp-nome', est.nome);
    setTxt('insp-meta', esc(est.regiao) + ' • ' + F.d2(est.populacao) + ' mi hab. • ' + F.int(est.municipios || 0) + ' municípios • ' + F.int(est.deputados || 8) + ' dep.');

    // ---- Painel GERAL ----
    const pibUF = num(est.pibBi) * (num(E.pib) / 7600);
    if (SB.set) {
      SB.set('uf.pib', F.bi(pibUF));
      SB.set('uf.pibpc', 'R$ ' + F.int((pibUF * 1e9) / Math.max(1, num(est.populacao) * 1e6)));
      SB.set('uf.aprovacao', F.d1(est.aprovacaoLocal) + '%');
      SB.set('uf.idh', F.d2(est.idh || 0.7));
      SB.set('uf.desemprego', F.d1(clamp(num(E.desemprego) * (1 + (50 - num(est.qualificacao)) / 120), 1, 40)) + '%');
      SB.set('uf.pobreza', F.d1(est.pobreza || 20) + '%');
      SB.set('uf.acesso', F.d2(num(est.acessoMercado) / 100));
      SB.set('uf.lealdade', F.d1(est.lealdade) + '%');
      SB.set('uf.bancada', F.int(est.deputados || 8) + ' dep.');
      SB.set('uf.alianca', F.int(Math.round((est.deputados || 8) * num(E.congressoApoio) / 100)));
      SB.set('uf.assembleia', 'Base ' + F.int(clamp(num(est.lealdade) * 0.9, 5, 95)) + '%');
      SB.set('uf.homicidios', F.d1(num(est.homicidios100mil || 20) * (0.7 + num(E.homicidios100mil) / 60)));
      SB.set('uf.efetivo', F.int(num(est.populacao) * 1800));
      SB.set('uf.prisoes', F.int(E.superlotacaoPrisional) + '%');
      SB.set('uf.apreensoes', F.d1(num(est.criminalidade) * 0.18) + ' t');
      SB.set('uf.energia.prod', F.d1(est.energiaProd) + ' TWh');
      SB.set('uf.energia.cons', F.d1(est.energiaCons) + ' TWh');
    }
    const statEnergia = document.getElementById('insp-energia-status');
    if (statEnergia) {
      const b = num(est.balancoEnergia);
      statEnergia.textContent = b >= 105 ? 'SUPERAVIT' : b >= 90 ? 'EQUILÍBRIO' : 'DEFICIT';
      statEnergia.className = 'eb-result ' + (b >= 105 ? '' : b >= 90 ? 'equilibrio' : 'deficit');
    }
    const riscoEner = document.getElementById('insp-risco-energia');
    if (riscoEner) {
      const rr = clamp(120 - num(est.balancoEnergia), 0, 100);
      riscoEner.style.width = rr + '%';
      if (riscoEner.parentNode) { const s = riscoEner.parentNode.querySelector('span'); if (s) s.textContent = F.int(rr) + '%'; }
    }
    // setores
    const sec = $('#insp-setores');
    if (sec && est.setores) {
      sec.innerHTML = linhaBarra('Agropecuária', est.setores.agro) + linhaBarra('Indústria', est.setores.industria) + linhaBarra('Serviços', est.setores.servicos);
    }
    // recursos
    const rec = $('#insp-recursos');
    if (rec) {
      const agreg = {};
      (est.provincias || []).forEach(p => Object.keys(p.recursos || {}).forEach(k => { agreg[k] = (agreg[k] || 0) + num(p.recursos[k]); }));
      const cat = (D.recursosNaturais || {});
      rec.innerHTML = Object.keys(agreg).sort((a, b) => agreg[b] - agreg[a]).slice(0, 8).map(k => {
        const info = cat[k] || {};
        const icones = { Agropecuária: '🌾', Mineração: '⛏️', Energia: '⚡', Indústria: '🏭', Serviços: '🏬', Logística: '🚚', Conhecimento: '🔬', 'Setor público': '🏛️', Segurança: '🛡️' };
        return '<span class="res-chip" title="' + esc(info.nome || k) + ': ' + F.int(agreg[k]) + ' pts de potencial">' + (icones[info.tipo] || '📦') + ' ' + esc(info.nome || k) + '</span>';
      }).join('') || '<span class="muted">Sem vocações mapeadas.</span>';
    }
    // mods
    const mods = $('#insp-mods');
    if (mods) {
      const lista = (est.mods || []).map(id => Object.assign({ id: id }, (D.modificadoresUF || {})[id] || { nome: id, tipo: 'neu', desc: '', efeitos: {} }));
      mods.innerHTML = lista.map(m => '<li class="mod-pill mod-pill--' + (m.tipo === 'pos' ? 'pos' : m.tipo === 'neg' ? 'neg' : 'neu') + '" title="' + esc(m.desc || '') + '">' + esc(m.nome || m.id) + '</li>').join('') || '<li class="muted">Nenhum modificador.</li>';
    }
    // logística
    const log = $('#insp-logistica');
    if (log) {
      const infraMedia = num(est.infraMedia || ((est.provincias || []).reduce((s, p) => s + num(p.infra), 0) / Math.max(1, (est.provincias || []).length)));
      const acesso = num(est.acessoMercado);
      const temPorto = (est.provincias || []).some(p => (p.recursos || {}).portos);
      const temFerro = (est.provincias || []).some(p => (p.recursos || {}).logistica);
      log.innerHTML =
        linhaBarra('Rodovias', clamp(infraMedia * 1.05, 0, 100)) +
        linhaBarra('Ferrovias', clamp(temFerro ? infraMedia * 0.55 : infraMedia * 0.28, 0, 100)) +
        linhaBarra('Portos', temPorto ? clamp(infraMedia * 1.1, 0, 100) : 8) +
        linhaBarra('Aeroportos', clamp(infraMedia * 0.8, 0, 100)) +
        linhaBarra('Telecom / Fibra', clamp(infraMedia * 1.18, 0, 100)) +
        linhaBarra('Saneamento', clamp(infraMedia * 0.62, 0, 100));
    }
    const obrasAnd = $('#insp-obras-andamento');
    if (obrasAnd) {
      const lista = resumo ? resumo.obras : [];
      obrasAnd.innerHTML = lista.length ? lista.map(o =>
        '<li class="proj-item"><span>' + esc(o.nome) + '</span>' + barra(o.progresso) + '<b>' + F.int(o.progresso) + '% • ' + F.int(o.mesesRestantes) + ' m</b></li>'
      ).join('') : '<li class="muted">Nenhuma obra em andamento nesta UF.</li>';
    }
    // matriz energética
    const matriz = $('#insp-matriz');
    if (matriz) {
      const met = (M() && M().metodoAtivo) ? M().metodoAtivo('energia') : { id: 'hidro_termo' };
      const hidro = met.id === 'hidro_termo' ? 58 : met.id === 'solar_eolica' ? 38 : met.id === 'hidrogenio_verde' ? 30 : 46;
      const eol = met.id === 'solar_eolica' ? 30 : 18;
      const sol = met.id === 'hidrogenio_verde' ? 34 : (met.id === 'solar_eolica' ? 20 : 12);
      const gas = clamp(100 - hidro - eol - sol - 4, 2, 40);
      matriz.innerHTML = linhaBarra('Hídrica', hidro) + linhaBarra('Eólica', eol) + linhaBarra('Solar', sol) + linhaBarra('Gás natural', gas) + linhaBarra('Óleo / carvão', clamp(100 - hidro - eol - sol - gas, 0, 20), null, true);
    }
    // política
    const gov = est.governador || { nome: '—', partido: '—', alinhamento: 'independente', relacao: 50 };
    setTxt('insp-gov-nome', gov.nome);
    setTxt('insp-gov-partido', esc(gov.partido) + ' • ' + esc(gov.alinhamento) + (est.governadorAliado ? ' • ALIADO' : ''));
    setTxt('insp-gov-rel-v', F.int(gov.relacao));
    const relBar = $('#insp-gov-rel');
    if (relBar) { relBar.style.width = clamp(num(gov.relacao), 0, 100) + '%'; relBar.className = num(gov.relacao) > 60 ? 'bar-good' : num(gov.relacao) > 40 ? 'bar-warn' : 'bar-bad'; }
    const av = $('#insp-gov-avatar');
    if (av) { av.textContent = (gov.nome || 'GOV').split(' ').slice(0, 2).map(p => p[0]).join('').toUpperCase(); av.style.background = 'radial-gradient(circle at 35% 30%, ' + (corPartido(gov.partido) || '#ffdf00') + ', #4a3b00)'; }
    const dem = $('#insp-demandas');
    if (dem) {
      const itens = [];
      if (num(est.acessoMercado) < 55) itens.push(['Gargalo logístico trava escoamento', 'Alta']);
      if (num(est.balancoEnergia) < 85) itens.push(['Déficit energético regional', 'Alta']);
      if (num(est.criminalidade) > 60) itens.push(['Pressão por operações de segurança', 'Alta']);
      if (num(est.pobreza || 25) > 35) itens.push(['Demanda por programas sociais', 'Média']);
      if (num(est.aprovacaoLocal) < 40) itens.push(['Governador cobra repasses federais', 'Média']);
      if (!itens.length) itens.push(['Sem pressões relevantes no momento', 'Baixa']);
      dem.innerHTML = itens.map(i => '<li><span>' + esc(i[0]) + '</span>' + tag(i[1], i[1] === 'Alta' ? 'crit' : i[1] === 'Média' ? 'warn' : 'good') + '</li>').join('');
    }
    // segurança / facções
    const fac = $('#insp-faccoes');
    if (fac) {
      const lista = resumo ? resumo.faccoes : [];
      const controleEstado = clamp(100 - lista.reduce((s, f) => s + f.forca, 0), 5, 100);
      fac.innerHTML = lista.map(f =>
        '<li class="faction-row"><span class="fc-badge" style="background:' + corFaccao(f.id) + '">' + esc(f.sigla) + '</span><span>' + esc(f.nome) + '</span>' + barra(f.forca, 'bar-bad') + '<b>' + F.int(f.forca) + '%</b></li>'
      ).join('') + '<li class="faction-row"><span class="fc-badge" style="background:#374151">—</span><span>Áreas sob controle estatal</span>' + barra(controleEstado, 'bar-good') + '<b>' + F.int(controleEstado) + '%</b></li>';
    }
    // obras: províncias + fila
    renderProvinciasObras(est);
    const fila = $('#insp-fila-obras');
    if (fila) {
      const lista = resumo ? resumo.obras : [];
      fila.innerHTML = lista.length ? lista.map(o =>
        '<li class="proj-item"><span>' + esc(o.nome) + '</span>' + barra(o.progresso) + '<b>' + F.bi1(o.custo) + '</b></li>').join('')
        : '<li class="muted">Nenhuma obra na fila.</li>';
    }
    const mv = document.getElementById('minimap-value');
    if (mv) mv.textContent = est.regiao;
    const mt = document.getElementById('minimap-title');
    if (mt) mt.textContent = est.uf;

    // destaca path
    $$('.uf-path').forEach(p => p.classList.toggle('is-selected', p.getAttribute('data-uf') === uf));
  }

  function corFaccao(id) {
    const E = window.Estado;
    const f = (E.faccoes || []).filter(x => x.id === id)[0];
    return ({ cv: '#7f1d1d', pcc: '#1e3a8a', milicias: '#4b5563', garimpo: '#166534', narcoguerrilha: '#3f3f46' })[id] || '#4b5563';
  }
  function corPartido(sigla) {
    const E = window.Estado;
    const p = ((E.congresso || {}).partidos || []).filter(x => x.sigla === sigla)[0];
    return p ? p.cor : null;
  }

  function renderProvinciasObras(est) {
    const panel = $('[data-insp-panel="obras"]');
    if (!panel) return;
    let box = document.getElementById('insp-prov-list');
    if (!box) {
      box = document.createElement('div');
      box.id = 'insp-prov-list';
      box.className = 'insp-section';
      const grid = panel.querySelector('#insp-build-grid');
      if (grid && grid.parentNode) grid.parentNode.insertBefore(box, grid);
      else panel.appendChild(box);
    }
    box.innerHTML = '<h4>Províncias estratégicas — escolha o local da obra</h4>' +
      '<div class="pops-grid">' + (est.provincias || []).map(p => {
        const rec = Object.keys(p.recursos || {}).map(k => {
          const info = (DADOS().recursosNaturais || {})[k] || {};
          return '<span class="res-chip" title="' + esc(info.nome || k) + ': ' + p.recursos[k] + '">' + esc(info.nome || k) + ' ' + p.recursos[k] + '</span>';
        }).join('');
        const sel = UI.provinciaAlvo === p.id;
        return '<div class="pop-card' + (sel ? ' selected' : '') + '" data-prov="' + esc(p.id) + '" style="cursor:pointer;' + (sel ? 'border-color:var(--br-yellow);box-shadow:0 0 16px rgba(255,223,0,.2);' : '') + '">' +
          '<div class="pc-head"><span class="pc-icon">📍</span><div><b>' + esc(p.nome) + '</b><small>' + esc(p.id) + ' • ' + esc(p.terreno) + '</small></div></div>' +
          '<div class="pc-stats">' +
          '<div><span>População</span><b>' + F.d2(p.pop) + ' mi</b></div>' +
          '<div><span>Infra</span><b>' + F.int(p.infra) + '/100</b></div>' +
          '<div><span>Slots civis</span><b style="color:' + (p.slotsCivis > 0 ? COR.ok : COR.perigo) + '">' + F.int(p.slotsCivis) + '</b></div>' +
          '<div><span>Slots militares</span><b style="color:' + (p.slotsMilit > 0 ? COR.perigo : COR.neutro) + '">' + F.int(p.slotsMilit) + '</b></div>' +
          '</div>' +
          '<div style="margin-top:4px;">' + barra(p.infra) + '</div>' +
          '<div class="mc-pautas" style="display:flex;flex-wrap:wrap;gap:4px;margin-top:8px;">' + rec + '</div>' +
          '</div>';
      }).join('') + '</div>';
    renderBuildGrid();
  }

  function renderBuildGrid() {
    const grid = $('#insp-build-grid');
    if (!grid) return;
    const E = window.Estado;
    const D = DADOS();
    const cat = D.construcoes || {};
    const ids = Object.keys(cat);
    const disp = (UI.provinciaAlvo && M() && M().listaConstrucoesDisponiveis) ? M().listaConstrucoesDisponiveis(UI.provinciaAlvo) : [];
    grid.innerHTML = ids.map(id => {
      const c = cat[id];
      const d = disp.filter(x => x.id === id)[0] || { custo: c.custo, meses: c.meses, liberada: !c.reqTech, terrenoOk: true, slotOk: true, desc: c.desc };
      const bloqueado = !d.liberada || !d.terrenoOk || !d.slotOk || !UI.provinciaAlvo;
      const semCaixa = num(E.tesouro) < num(d.custo) * 0.15;
      return '<button class="build-card' + (bloqueado ? ' locked' : '') + '" data-build="' + id + '" ' + (bloqueado ? 'disabled' : '') + ' ' +
        'title="' + esc(d.desc || c.desc || '') + (d.liberada ? '' : '\nRequer tecnologia: ' + esc(c.reqTech)) + (d.terrenoOk ? '' : '\nTerreno incompatível') + (UI.provinciaAlvo ? '' : '\nSelecione uma província') + '">' +
        '<span class="bc-icon">' + (c.icon || '🏗️') + '</span><b>' + esc(c.nome) + '</b>' +
        '<small>' + F.bi1(d.custo) + ' • ' + F.int(d.meses) + ' m • ' + esc(c.slot) + (semCaixa && !bloqueado ? ' • ⚠ caixa' : '') + '</small></button>';
    }).join('');
  }

  /* ===================================================================
     6) GRÁFICOS (Canvas 2D puro)
  =================================================================== */
  const Chart = {
    preparar(canvas, altura) {
      if (!canvas) return null;
      const dpr = window.devicePixelRatio || 1;
      const w = canvas.clientWidth || canvas.width || 600;
      const h = altura || canvas.clientHeight || canvas.height || 220;
      canvas.width = w * dpr; canvas.height = h * dpr;
      canvas.style.height = h + 'px';
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      return { ctx: ctx, w: w, h: h };
    },
    linha(canvas, series, opts) {
      const p = this.preparar(canvas, opts && opts.altura);
      if (!p) return;
      const ctx = p.ctx, w = p.w, h = p.h;
      const pad = { l: 46, r: 12, t: 14, b: 22 };
      const todas = series.reduce((a, s) => a.concat(s.dados || []), []);
      if (!todas.length) { ctx.fillStyle = '#64748b'; ctx.font = '12px Inter'; ctx.fillText('Sem histórico suficiente.', pad.l, h / 2); return; }
      let min = opts && opts.min != null ? opts.min : Math.min.apply(null, todas);
      let max = opts && opts.max != null ? opts.max : Math.max.apply(null, todas);
      if (max === min) { max += 1; min -= 1; }
      const span = max - min; min -= span * 0.12; max += span * 0.12;
      const n = Math.max.apply(null, series.map(s => (s.dados || []).length));
      const X = i => pad.l + (n <= 1 ? 0 : (i / (n - 1)) * (w - pad.l - pad.r));
      const Y = v => h - pad.b - ((v - min) / (max - min)) * (h - pad.t - pad.b);

      // grade
      ctx.strokeStyle = 'rgba(255,255,255,.06)'; ctx.lineWidth = 1;
      ctx.fillStyle = '#64748b'; ctx.font = '10px JetBrains Mono, monospace'; ctx.textAlign = 'right';
      for (let g = 0; g <= 4; g++) {
        const v = min + ((max - min) * g) / 4;
        const y = Y(v);
        ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(w - pad.r, y); ctx.stroke();
        ctx.fillText((opts && opts.formato ? opts.formato(v) : F.d1(v)), pad.l - 6, y + 3);
      }
      ctx.textAlign = 'center';
      for (let i = 0; i < n; i += Math.max(1, Math.floor(n / 6))) {
        ctx.fillText('T' + (i + 1), X(i), h - 6);
      }
      // zero
      if (min < 0 && max > 0) {
        ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.moveTo(pad.l, Y(0)); ctx.lineTo(w - pad.r, Y(0)); ctx.stroke(); ctx.setLineDash([]);
      }
      series.forEach(s => {
        const d = s.dados || [];
        if (!d.length) return;
        // área
        if (s.area !== false) {
          const grad = ctx.createLinearGradient(0, pad.t, 0, h - pad.b);
          grad.addColorStop(0, (s.cor || '#ffdf00') + '44');
          grad.addColorStop(1, (s.cor || '#ffdf00') + '00');
          ctx.fillStyle = grad;
          ctx.beginPath(); ctx.moveTo(X(0), Y(d[0]));
          d.forEach((v, i) => ctx.lineTo(X(i), Y(v)));
          ctx.lineTo(X(d.length - 1), h - pad.b); ctx.lineTo(X(0), h - pad.b); ctx.closePath(); ctx.fill();
        }
        ctx.strokeStyle = s.cor || '#ffdf00'; ctx.lineWidth = 2; ctx.lineJoin = 'round';
        ctx.shadowColor = (s.cor || '#ffdf00') + '88'; ctx.shadowBlur = 8;
        ctx.beginPath();
        d.forEach((v, i) => { if (i === 0) ctx.moveTo(X(i), Y(v)); else ctx.lineTo(X(i), Y(v)); });
        ctx.stroke(); ctx.shadowBlur = 0;
        // último ponto
        ctx.fillStyle = s.cor || '#ffdf00';
        ctx.beginPath(); ctx.arc(X(d.length - 1), Y(d[d.length - 1]), 3.4, 0, Math.PI * 2); ctx.fill();
      });
      // legenda
      if (series.length > 1) {
        let lx = pad.l;
        ctx.textAlign = 'left'; ctx.font = '10px Inter';
        series.forEach(s => {
          ctx.fillStyle = s.cor || '#ffdf00'; ctx.fillRect(lx, 3, 9, 3);
          ctx.fillStyle = '#8b9bb4'; ctx.fillText(s.nome || '', lx + 13, 8);
          lx += 20 + ctx.measureText(s.nome || '').width;
        });
      }
    },
    barras(canvas, rotulos, valores, opts) {
      const p = this.preparar(canvas, opts && opts.altura);
      if (!p) return;
      const ctx = p.ctx, w = p.w, h = p.h;
      const pad = { l: 8, r: 8, t: 10, b: 26 };
      const max = Math.max.apply(null, valores.concat([1]));
      const min = Math.min.apply(null, valores.concat([0]));
      const span = (max - min) || 1;
      const bw = (w - pad.l - pad.r) / valores.length;
      valores.forEach((v, i) => {
        const alt = Math.abs(v - Math.max(0, min)) / span * (h - pad.t - pad.b);
        const y0 = min < 0 ? pad.t + (max / span) * (h - pad.t - pad.b) : h - pad.b;
        const y = v >= 0 ? y0 - alt : y0;
        const grad = ctx.createLinearGradient(0, y, 0, y + alt);
        const cor = (opts && opts.cor) ? opts.cor(v, i) : (v >= 0 ? '#00c94a' : '#dc2626');
        grad.addColorStop(0, cor); grad.addColorStop(1, cor + '55');
        ctx.fillStyle = grad;
        ctx.fillRect(pad.l + i * bw + bw * 0.18, y, bw * 0.64, Math.max(2, alt));
        ctx.fillStyle = '#8b9bb4'; ctx.font = '9px Inter'; ctx.textAlign = 'center';
        ctx.fillText(String(rotulos[i] || '').slice(0, 6), pad.l + i * bw + bw / 2, h - 8);
      });
    },
    donut(canvas, dados) {
      const p = this.preparar(canvas, Math.min(canvas.clientWidth || 200, 220));
      if (!p) return;
      const ctx = p.ctx, w = p.w, h = p.h;
      const cx = w / 2, cy = h / 2, R = Math.min(w, h) / 2 - 8, r = R * 0.58;
      const total = dados.reduce((s, d) => s + num(d.valor), 0) || 1;
      let a0 = -Math.PI / 2;
      dados.forEach(d => {
        const a1 = a0 + (num(d.valor) / total) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(cx, cy, R, a0, a1); ctx.arc(cx, cy, r, a1, a0, true); ctx.closePath();
        ctx.fillStyle = d.cor; ctx.fill();
        ctx.strokeStyle = 'rgba(5,8,14,.85)'; ctx.lineWidth = 2; ctx.stroke();
        a0 = a1;
      });
      ctx.fillStyle = '#f1f5f9'; ctx.font = '700 17px Rajdhani'; ctx.textAlign = 'center';
      ctx.fillText((dados[0] && dados[0].centro) || '', cx, cy + 2);
      ctx.fillStyle = '#8b9bb4'; ctx.font = '9px Inter';
      ctx.fillText((dados[0] && dados[0].centroSub) || 'total', cx, cy + 16);
    },
    gauge(canvas, valor, max, rotulo) {
      const p = this.preparar(canvas, 96);
      if (!p) return;
      const ctx = p.ctx, w = p.w, h = p.h;
      const cx = w / 2, cy = h - 12, R = Math.min(w / 2 - 8, h - 20);
      const pct = clamp(num(valor) / (num(max) || 100), 0, 1);
      ctx.lineWidth = 11; ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(255,255,255,.07)';
      ctx.beginPath(); ctx.arc(cx, cy, R, Math.PI, 0); ctx.stroke();
      const cor = pct < 0.3 ? '#dc2626' : pct < 0.55 ? '#e6a23c' : '#00c94a';
      const grad = ctx.createLinearGradient(cx - R, 0, cx + R, 0);
      grad.addColorStop(0, '#dc2626'); grad.addColorStop(0.5, '#e6a23c'); grad.addColorStop(1, '#00c94a');
      ctx.strokeStyle = (rotulo === 'risco' || rotulo === 'atrito' || rotulo === 'insatisfacao') ? cor : grad;
      ctx.beginPath(); ctx.arc(cx, cy, R, Math.PI, Math.PI + Math.PI * pct); ctx.stroke();
      // ponteiro
      const ang = Math.PI + Math.PI * pct;
      ctx.strokeStyle = '#ffdf00'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ang) * (R - 8), cy + Math.sin(ang) * (R - 8)); ctx.stroke();
      ctx.fillStyle = '#ffdf00'; ctx.beginPath(); ctx.arc(cx, cy, 3.5, 0, Math.PI * 2); ctx.fill();
    },
    piramide(canvas) {
      const E = window.Estado;
      const p = this.preparar(canvas, 210);
      if (!p) return;
      const ctx = p.ctx, w = p.w, h = p.h;
      const faixas = ['0-9', '10-19', '20-29', '30-39', '40-49', '50-59', '60-69', '70-79', '80+'];
      const homens = [7.6, 8.1, 8.6, 7.9, 6.8, 5.4, 3.7, 2.0, 0.8];
      const mulheres = [7.3, 7.8, 8.4, 8.0, 7.1, 5.9, 4.4, 2.7, 1.5];
      const escala = (E.populacaoTotal || 212.6) / 100;
      const pad = { l: 34, r: 34, t: 8, b: 18 };
      const maxV = 9;
      const rowH = (h - pad.t - pad.b) / faixas.length;
      const meio = w / 2;
      ctx.font = '9px JetBrains Mono, monospace'; ctx.textAlign = 'center';
      faixas.forEach((f, i) => {
        const y = h - pad.b - (i + 1) * rowH;
        ctx.fillStyle = '#64748b'; ctx.fillText(f, 16, y + rowH / 2 + 3);
        const wh = (homens[i] / maxV) * (meio - pad.l);
        const wm = (mulheres[i] / maxV) * (meio - pad.r);
        ctx.fillStyle = '#2e5cf0'; ctx.fillRect(meio - 2 - wh, y + 2, wh, rowH - 4);
        ctx.fillStyle = '#dc2626'; ctx.fillRect(meio + 2, y + 2, wm, rowH - 4);
        ctx.fillStyle = '#8b9bb4'; ctx.font = '8px JetBrains Mono, monospace';
        ctx.textAlign = 'right'; ctx.fillText(F.d1(homens[i] * escala), meio - 5 - wh, y + rowH / 2 + 3);
        ctx.textAlign = 'left'; ctx.fillText(F.d1(mulheres[i] * escala), meio + 5 + wm, y + rowH / 2 + 3);
        ctx.textAlign = 'center'; ctx.font = '9px JetBrains Mono, monospace';
      });
      ctx.fillStyle = '#2e5cf0'; ctx.fillRect(meio - 46, 2, 8, 8);
      ctx.fillStyle = '#8b9bb4'; ctx.textAlign = 'left'; ctx.font = '9px Inter'; ctx.fillText('Homens', meio - 34, 9);
      ctx.fillStyle = '#dc2626'; ctx.fillRect(meio + 14, 2, 8, 8);
      ctx.fillStyle = '#8b9bb4'; ctx.fillText('Mulheres', meio + 26, 9);
    }
  };

  function renderGraficos() {
    const E = window.Estado;
    const H = E.historico || {};
    const metricas = {
      pib: { dados: H.pib || [], cor: '#00c94a', rotulo: 'PIB (R$ bi)', formato: v => F.int(v) },
      inflacao: { dados: H.inflacao || [], cor: '#e6a23c', rotulo: 'IPCA (%)', formato: v => F.d1(v) + '%' },
      desemprego: { dados: H.desemprego || [], cor: '#f87171', rotulo: 'Desemprego (%)', formato: v => F.d1(v) + '%' },
      divida: { dados: H.divida || [], cor: '#8b5cf6', rotulo: 'Dívida/PIB (%)', formato: v => F.d1(v) + '%' },
      cambio: { dados: H.cambio || [], cor: '#3b82f6', rotulo: 'R$/US$', formato: v => F.d2(v) },
      aprovacao: { dados: H.aprovacao || [], cor: '#ffdf00', rotulo: 'Aprovação (%)', formato: v => F.int(v) + '%' }
    };
    const m = metricas[UI.chartMetric] || metricas.pib;
    Chart.linha($('#chart-economia'), [{ nome: m.rotulo, dados: m.dados, cor: m.cor }], { formato: m.formato, altura: 280 });
    const fn = $('#chart-footnote');
    if (fn) fn.textContent = 'Série: ' + m.rotulo + ' • últimos ' + (m.dados.length || 0) + ' meses • passe o mouse para detalhes';

    // donut PIB
    const sec = { agro: 7, industria: 21, extrativa: 6, servicos: 54, construcao: 5, publica: 7 };
    const estados = E.estados || [];
    const agroReal = clamp(7 + (estados.reduce((s, e) => s + num((e.setores || {}).agro), 0) / Math.max(1, estados.length) - 15) * 0.12, 4, 14);
    Chart.donut($('#chart-pib-setores'), [
      { valor: agroReal, cor: '#3f9142' },
      { valor: sec.industria, cor: '#2e5cf0' },
      { valor: sec.extrativa, cor: '#d4a017' },
      { valor: clamp(sec.servicos - (agroReal - 7), 30, 70), cor: '#8b5cf6' },
      { valor: sec.construcao, cor: '#0891b2' },
      { valor: sec.publica, cor: '#dc2626', centro: F.int(E.pib) + '', centroSub: 'R$ bi' }
    ]);

    // orçamento
    const f = E.fiscal || {};
    const rotulosR = Object.keys(f.receitas || {});
    Chart.barras($('#chart-orcamento'), rotulosR.length ? rotulosR : ['—'], rotulosR.length ? rotulosR.map(k => f.receitas[k]) : [0], {
      altura: 170,
      cor: v => v >= 0 ? '#10b981' : '#dc2626'
    });

    // comércio
    Chart.linha($('#chart-comercio'), [
      { nome: 'Exportações', dados: (H.pib || []).map((_, i) => num(E.exportacoes) * (0.85 + i * 0.01)), cor: '#00c94a' },
      { nome: 'Importações', dados: (H.pib || []).map((_, i) => num(E.importacoes) * (0.88 + i * 0.008)), cor: '#f87171' }
    ], { altura: 190, formato: v => 'US$' + F.int(v) });

    // dívida
    Chart.linha($('#chart-divida'), [{ nome: 'Dívida/PIB', dados: H.divida || [], cor: '#8b5cf6' }], { altura: 200, formato: v => F.int(v) + '%' });

    // população
    Chart.linha($('#chart-populacao'), [{ nome: 'População (mi)', dados: (H.pib || []).map((_, i) => num(E.populacaoTotal) - (H.pib.length - i) * 0.009), cor: '#3b82f6' }], { altura: 200, formato: v => F.d1(v) });

    // crime
    Chart.linha($('#chart-crime'), [{ nome: 'Homicídios/100 mil', dados: (H.aprovacao || []).map((_, i) => clamp(num(E.homicidios100mil) + (H.aprovacao.length - i) * 0.08, 5, 60)), cor: '#dc2626' }], { altura: 200, formato: v => F.d1(v) });

    // pirâmide
    Chart.piramide($('#chart-piramide'));

    // gauges
    const gauges = [
      ['#gauge-congresso', E.congressoApoio, 100, 'apoio'],
      ['#gauge-fidelidade', E.fidelidadeBase, 100, 'apoio'],
      ['#gauge-custo', Math.max(0, 40 - num(E.congressoApoio) * 0.3), 60, 'risco'],
      ['#gauge-risco-impeach', E.riscoImpeachment, 100, 'risco'],
      ['#gauge-stf', E.atritoSTF, 100, 'atrito'],
      ['#gauge-militares', 100 - num(E.apoioMilitar), 100, 'insatisfacao']
    ];
    gauges.forEach(g => Chart.gauge($(g[0]), g[1], g[2], g[3]));

    // KPI modal chart
    const ck = $('#chart-kpi');
    if (ck && ck.offsetParent !== null && UI._kpiMetric) {
      const mapaH = { aprovacao: H.aprovacao, pib: H.pib, inflacao: H.inflacao, selic: H.selic, tesouro: H.caixa, divida: H.divida, cambio: H.cambio, desemprego: H.desemprego, congresso: H.apoioCongresso, cp: null, pesquisa: null, inteligencia: null };
      const dados = mapaH[UI._kpiMetric] || H.aprovacao || [];
      Chart.linha(ck, [{ nome: UI._kpiMetric, dados: dados, cor: '#ffdf00' }], { altura: 170 });
    }
  }

  /* ===================================================================
     7) HEMICICLO DO CONGRESSO
  =================================================================== */
  function hemiciclo(containerId, legendaId, partidos, total, rotulos) {
    const box = document.getElementById(containerId);
    if (!box) return;
    const lista = (partidos || []).filter(p => num(p.cadeiras) > 0).sort((a, b) => a.eixo - b.eixo);
    const totalCadeiras = lista.reduce((s, p) => s + p.cadeiras, 0) || 1;
    const fileiras = total > 200 ? 8 : total > 100 ? 6 : 4;
    const W = 640, H = 340, cx = W / 2, cy = H - 18;
    const rInterno = total > 200 ? 78 : 62;
    const rExterno = total > 200 ? 300 : 250;

    // distribuição de assentos por fileira (proporcional ao comprimento do arco)
    const pesos = [];
    let somaPesos = 0;
    for (let f = 0; f < fileiras; f++) { const r = rInterno + (f * (rExterno - rInterno)) / (fileiras - 1); pesos.push(r); somaPesos += r; }
    const porFileira = pesos.map(p => Math.max(1, Math.round((p / somaPesos) * totalCadeiras)));
    let diff = totalCadeiras - porFileira.reduce((a, b) => a + b, 0);
    porFileira[fileiras - 1] += diff;

    const seats = [];
    const filaPartido = [];
    let idxGlobal = 0;
    // fila de partidos ordenada
    const fila = [];
    lista.forEach(p => { for (let i = 0; i < p.cadeiras; i++) fila.push(p); });
    while (fila.length < totalCadeiras) fila.push({ cor: '#3b4a63', sigla: '—' });
    fila.length = totalCadeiras;

    for (let f = 0; f < fileiras; f++) {
      const r = rInterno + (f * (rExterno - rInterno)) / (fileiras - 1);
      const qtd = porFileira[f];
      for (let i = 0; i < qtd; i++) {
        const t = qtd === 1 ? 0.5 : i / (qtd - 1);
        const ang = Math.PI + t * Math.PI;
        seats.push({ x: cx + Math.cos(ang) * r, y: cy + Math.sin(ang) * r, p: fila[idxGlobal++] });
      }
    }

    const raio = total > 200 ? 6.2 : 7.4;
    const svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" role="img">' +
      seats.map(s => '<circle cx="' + s.x.toFixed(1) + '" cy="' + s.y.toFixed(1) + '" r="' + raio + '" fill="' + esc(s.p.cor || '#3b4a63') + '" opacity="' + (s.p.alinhamento === 'oposicao' ? '0.95' : s.p.alinhamento === 'governo' ? '1' : '0.72') + '"><title>' + esc(s.p.sigla || '') + ' — ' + esc(s.p.alinhamento || '') + '</title></circle>').join('') +
      '<text x="' + cx + '" y="' + (cy - 6) + '" text-anchor="middle" fill="#ffdf00" font-family="Rajdhani" font-size="34" font-weight="700">' + totalCadeiras + '</text>' +
      '<text x="' + cx + '" y="' + (cy + 14) + '" text-anchor="middle" fill="#8b9bb4" font-family="Inter" font-size="12">' + esc(rotulos || 'cadeiras') + '</text>' +
      '</svg>';
    box.innerHTML = svg;

    const leg = document.getElementById(legendaId);
    if (leg) {
      leg.innerHTML = lista.map(p =>
        '<span title="' + esc(p.nome || '') + '"><i style="background:' + esc(p.cor || '#3b4a63') + '"></i>' + esc(p.sigla || '?') + ' ' + p.cadeiras + '</span>'
      ).join('');
    }
  }

  function renderCongressoPlenario() {
    const E = window.Estado;
    const partidos = ((E.congresso || {}).partidos || []);
    const eixoJogador = num(E.ideologia ? E.ideologia.econ : 0);
    const comEixo = partidos.map(p => Object.assign({}, p, {
      cadeiras: p.deputados || 0,
      eixo: num(p.ideologiaEcon)
    }));
    hemiciclo('hemicycle-camara', 'legenda-camara', comEixo, E.congresso.deputados || 513, 'deputados federais');

    const comEixoSen = partidos.map(p => Object.assign({}, p, { cadeiras: p.senadores || 0, eixo: num(p.ideologiaEcon) }));
    hemiciclo('hemicycle-senado', 'legenda-senado', comEixoSen, E.congresso.senadores || 81, 'senadores');

    // resumo de votos
    const gov = partidos.filter(p => p.alinhamento === 'governo').reduce((s, p) => s + num(p.deputados), 0);
    const opp = partidos.filter(p => p.alinhamento === 'oposicao').reduce((s, p) => s + num(p.deputados), 0);
    const ind = (E.congresso.deputados || 513) - gov - opp;
    const govS = partidos.filter(p => p.alinhamento === 'governo').reduce((s, p) => s + num(p.senadores), 0);
    const oppS = partidos.filter(p => p.alinhamento === 'oposicao').reduce((s, p) => s + num(p.senadores), 0);
    const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = F.int(v); };
    setTxt('camara-gov', gov); setTxt('camara-ind', ind); setTxt('camara-opp', opp);
    setTxt('senado-gov', govS); setTxt('senado-ind', (E.congresso.senadores || 81) - govS - oppS); setTxt('senado-opp', oppS);
    const q1 = document.getElementById('camara-quorum');
    if (q1) q1.textContent = (E.congresso.deputados || 513) + ' cadeiras • quórum PEC ' + Math.ceil((E.congresso.deputados || 513) * 0.6);
    const q2 = document.getElementById('senado-quorum');
    if (q2) q2.textContent = (E.congresso.senadores || 81) + ' cadeiras • quórum ' + Math.ceil((E.congresso.senadores || 81) * 0.51);
  }

  /* ===================================================================
     8) ECONOMIA — subpainéis
  =================================================================== */
  function renderEconomia() {
    const E = window.Estado;
    const D = DADOS();

    /* ---- Orçamento (tabelas) ---- */
    const tbR = $('#tabela-receitas tbody');
    if (tbR && E.fiscal && E.fiscal.receitas) {
      const nomes = { ir: 'Imposto de Renda (PF/PJ)', contrib: 'Contribuições sociais', producao: 'Impostos sobre produção', 'icms-etc': 'Impostos sobre produção', dividendos: 'Dividendos de estatais', royalties: 'Royalties & participações', concessoes: 'Concessões e outorgas', outras: 'Outras receitas', novosTributos: 'Novos tributos (carbono, digital, fortunas)' };
      const total = Object.keys(E.fiscal.receitas).reduce((s, k) => s + num(E.fiscal.receitas[k]), 0) || 1;
      tbR.innerHTML = Object.keys(E.fiscal.receitas).map(k => {
        const v = num(E.fiscal.receitas[k]);
        return '<tr><td>' + esc(nomes[k] || k) + '</td><td>' + F.bi1(v) + '</td><td>' + F.d1((v / total) * 100) + '%</td><td class="trend ' + (v > 0 ? 'trend--up' : 'trend--down') + '">' + (v > 0 ? '▲' : '▼') + '</td></tr>';
      }).join('');
    }
    const tbD = $('#tabela-despesas tbody');
    if (tbD && E.fiscal && E.fiscal.despesas) {
      const nomes = { previdencia: 'Previdência (RGPS/RPPS)', pessoal: 'Pessoal e encargos', saude: 'Saúde (SUS)', educacao: 'Educação', juros: 'Juros da dívida', transferencias: 'Transferências a Estados/Mun.', investimento: 'Investimentos (PAC)', defesa: 'Defesa nacional', social: 'Programas sociais', outras: 'Segurança, ciência e demais' };
      const bloqueavel = { previdencia: ['Não', 'crit'], pessoal: ['Parcial', 'warn'], saude: ['Mínimo const.', 'crit'], educacao: ['Mínimo const.', 'crit'], juros: ['Não', 'crit'], transferencias: ['Parcial', 'warn'], investimento: ['Sim', 'good'], defesa: ['Sim', 'good'], social: ['Parcial', 'warn'], outras: ['Parcial', 'warn'] };
      tbD.innerHTML = Object.keys(E.fiscal.despesas).map(k => {
        const v = num(E.fiscal.despesas[k]);
        const b = bloqueavel[k] || ['—', 'mid'];
        return '<tr><td>' + esc(nomes[k] || k) + '</td><td>' + F.bi1(v) + '</td><td>' + F.d1((v / Math.max(1, num(E.despesaMensal))) * 100) + '%</td><td>' + tag(b[0], b[1]) + '</td></tr>';
      }).join('');
    }
    const headR = $('#tabela-receitas') && $('#tabela-receitas').parentNode.querySelector('.money--pos');
    if (headR) headR.textContent = F.sinalBi(E.receitaMensal);
    const headD = $('#tabela-despesas') && $('#tabela-despesas').parentNode.querySelector('.money--neg');
    if (headD) headD.textContent = F.sinalBi(-num(E.despesaMensal));

    const slC = $('#slider-contingencia');
    if (slC && document.activeElement !== slC) slC.value = num(E.contingenciamentoPct);
    const lblC = $('#lbl-contingencia');
    if (lblC) lblC.textContent = F.int(E.contingenciamentoPct) + '% das despesas discricionárias bloqueadas (−' + F.bi1(num(E.fiscal.despesasPrimarias) * num(E.contingenciamentoPct) / 100) + ' bi/mês)';

    const fw = $('#fiscal-warning');
    if (fw) {
      let msg = '';
      if (num(E.tesouro) < 30) msg = 'Caixa abaixo de R$ 30 bi: contingencie despesas ou emita títulos antes do fim do mês.';
      else if (num(E.resultadoNominal) < -60) msg = 'Déficit nominal de ' + F.bi1(Math.abs(num(E.resultadoNominal))) + '/mês — trajetória de dívida insustentável em 12 meses.';
      else if (num(E.dividaPibPct) > 85) msg = 'Dívida/PIB em ' + F.d1(E.dividaPibPct) + '%: agências sinalizam rebaixamento.';
      fw.hidden = !msg;
      const t = $('#fiscal-warning-text'); if (t) t.textContent = msg;
    }

    /* ---- Tributação ---- */
    const defs = D.impostosDefinicoes || {};
    $$('#tax-list .tax-row').forEach(row => {
      const id = row.getAttribute('data-tax');
      const def = defs[id];
      if (!def) return;
      const atual = num(E.impostoDetalhado[id], def.base);
      const input = row.querySelector('input[type=range]');
      if (input) {
        input.min = def.min; input.max = def.max; input.step = def.step || 0.5;
        if (document.activeElement !== input) input.value = atual;
      }
      const lab = row.querySelector('label');
      if (lab) {
        const unidade = def.unidade === '%' ? '%' : ' ' + def.unidade;
        lab.innerHTML = esc(def.nome) + ' <span class="val">' + F.d2(atual) + esc(unidade) + '</span>' + (def.requerLei ? ' <span class="hint-inline">(exige lei)</span>' : '');
      }
      const meta = row.querySelector('.tax-meta');
      if (meta) {
        const delta = atual - def.base;
        const rec = num(def.arrecadacaoBase) * (1 + delta / Math.max(1, def.base) * num(def.elasticidade, 0.5));
        meta.innerHTML = '<span>Arrecadação: ' + F.bi1(rec) + '/mês</span><span>' + (delta > 0.01 ? '▲ +' + F.bi1(rec - num(def.arrecadacaoBase)) : delta < -0.01 ? '▼ −' + F.bi1(num(def.arrecadacaoBase) - rec) : 'neutro') + ' vs. vigente</span>';
      }
      row.classList.toggle('changed', Math.abs(atual - def.base) > 0.001);
    });
    atualizarSimuladorTributario();

    /* ---- Política monetária ---- */
    const syncRange = (id, val) => { const el = document.getElementById(id); if (el && document.activeElement !== el) el.value = val; };
    syncRange('slider-selic', E.selic);
    syncRange('slider-meta-inflacao', E.metaInflacao || 3);
    syncRange('slider-compulsorio', E.compulsorio);
    syncRange('slider-intervencao', E.intervencaoCambio);
    const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    setTxt('lbl-selic-slider', F.d2(E.selic) + '%');
    setTxt('lbl-meta-inflacao', F.d1(E.metaInflacao) + '%');
    setTxt('lbl-compulsorio', F.int(E.compulsorio) + '%');
    setTxt('lbl-intervencao', E.intervencaoCambio > 0 ? 'Vendendo dólares' : E.intervencaoCambio < 0 ? 'Comprando dólares' : 'Neutra');
    $$('input[name="regime-cambio"]').forEach(r => { r.checked = r.value === E.regimeCambio; const card = r.closest('.radio-card'); if (card) card.classList.toggle('selected', r.checked); });
    $$('input[name="bc-auto"]').forEach(r => { r.checked = r.value === E.autonomiaBC; const card = r.closest('.radio-card'); if (card) card.classList.toggle('selected', r.checked); });
    const copom = $('#copom-countdown');
    if (copom) {
      const prox = 3 - (E.turno % 3);
      const alvo = clamp(num(E.metaInflacao) + 4.5 + (num(E.inflacao) - num(E.metaInflacao)) * 0.85, 2, 22);
      copom.textContent = 'em ' + prox + ' turno(s) • decisão esperada: ' + (alvo > E.selic ? '+' : '') + F.d2(alvo - num(E.selic)) + ' p.p. (alvo ' + F.d2(alvo) + '%)';
    }

    /* ---- Cadeias produtivas ---- */
    renderCadeias();

    /* ---- Comércio exterior ---- */
    const lp = $('#lista-parceiros');
    if (lp) {
      const paises = (E.paises || []).slice().sort((a, b) => num(b.comercioMes) - num(a.comercioMes)).slice(0, 7);
      const maxC = Math.max.apply(null, paises.map(p => num(p.comercioMes)).concat([1]));
      lp.innerHTML = paises.map(p =>
        '<li class="partner-row" data-pais-row="' + esc(p.id) + '" style="cursor:pointer"><span class="flag">' + esc(p.bandeira || '🏳️') + '</span><span>' + esc(p.nome) + '</span>' +
        barra((num(p.comercioMes) / maxC) * 100) + '<b>US$ ' + F.d1(p.comercioMes) + ' bi</b>' +
        '<button class="btn-mini btn-mini--xs" data-diplo="' + esc(p.id) + '">Ver</button></li>').join('');
    }
    const pe = $('#pauta-export');
    if (pe) {
      const agr = clamp(34 * (num(E.exportacoes) / 28), 20, 48);
      pe.innerHTML = linhaBarra('Soja & derivados', agr) + linhaBarra('Minério de ferro', 22) + linhaBarra('Petróleo cru', 18) +
        linhaBarra('Carnes', 11) + linhaBarra('Manufaturados', clamp(9 + num(E.eci) * 4, 3, 25)) + linhaBarra('Serviços', clamp(6 + num(E.eci) * 3, 2, 20));
    }

    /* ---- Dívida ---- */
    const rg = $('#rating-grid');
    if (rg && E.rating) {
      rg.innerHTML = ['sp', 'moodys', 'fitch'].map(k =>
        '<div class="rating-card"><span>' + ({ sp: 'S&P', moodys: "Moody's", fitch: 'Fitch' })[k] + '</span><b>' + esc(E.rating[k]) + '</b><i class="trend ' + (E.rating.outlook === 'positiva' ? 'trend--up' : E.rating.outlook === 'negativa' ? 'trend--down' : '') + '">' + esc(E.rating.outlook) + '</i></div>').join('');
    }
    const proj = $('#proj-divida');
    if (proj && E.projecoes) {
      const fim = E.projecoes.dividaPib[E.projecoes.dividaPib.length - 1];
      proj.innerHTML = 'Em ' + E.projecoes.meses + ' meses: <b style="color:' + (fim > num(E.dividaPibPct) ? COR.perigo : COR.ok) + '">' + F.d1(fim) + '% do PIB</b> — ' +
        (fim > num(E.dividaPibPct) ? 'trajetória de alta (' + F.sinal(fim - num(E.dividaPibPct)) + ' p.p.). Corrija o primário.' : 'trajetória de queda (' + F.sinal(fim - num(E.dividaPibPct)) + ' p.p.).');
    }

    /* ---- Estatais ---- */
    const sg = $('#state-owned-grid');
    if (sg) {
      sg.innerHTML = (E.estatais || []).map(s =>
        '<div class="estatal-card" data-estatal="' + esc(s.id) + '">' +
        '<div class="ec-head"><b>' + esc(s.nome) + '</b><span class="ec-setor">' + esc(s.setor || '') + '</span></div>' +
        '<div class="ec-stats">' +
        '<div><span style="display:block;font-size:.62rem;color:var(--text-dim)">Controle público</span><b>' + F.int(s.controlePublico) + '%</b></div>' +
        '<div><span style="display:block;font-size:.62rem;color:var(--text-dim)">Lucro anual</span><b style="color:' + (num(s.lucroAnual) >= 0 ? COR.ok : COR.perigo) + '">' + F.bi1(s.lucroAnual) + '</b></div>' +
        '<div><span style="display:block;font-size:.62rem;color:var(--text-dim)">Eficiência</span><b>' + F.int(s.eficiencia) + '%</b></div>' +
        '<div><span style="display:block;font-size:.62rem;color:var(--text-dim)">Risco governança</span><b style="color:' + (num(s.riscoGovernanca) > 35 ? COR.perigo : '') + '">' + F.int(s.riscoGovernanca || s.riscoGovernance) + '%</b></div>' +
        '</div>' + barra(s.eficiencia) +
        '<p class="muted" style="font-size:.72rem;margin-top:7px;">' + esc(s.desc || '') + '</p>' +
        '<div class="ec-actions">' +
        '<button class="btn-mini btn-mini--xs" data-estatal-acao="aportar" data-estatal-id="' + esc(s.id) + '">Aportar</button>' +
        (num(s.controlePublico) > 0 ? '<button class="btn-mini btn-mini--xs btn-mini--danger" data-estatal-acao="privatizar" data-estatal-id="' + esc(s.id) + '">Privatizar</button>' : '<span class="tag tag--good">Privatizada</span>') +
        '</div></div>').join('') || vazio('Sem estatais no portfólio.');
    }
  }

  function atualizarSimuladorTributario() {
    const E = window.Estado;
    const D = DADOS();
    const defs = D.impostosDefinicoes || {};
    let dReceita = 0, dInfl = 0, dPib = 0, dApr = 0, dGini = 0, custoCP = 0, alterados = 0;
    Object.keys(defs).forEach(k => {
      const def = defs[k];
      const atual = num(E.impostoDetalhado[k], def.base);
      const delta = atual - def.base;
      if (Math.abs(delta) < 1e-6) return;
      alterados++;
      const deltaPct = delta / Math.max(0.01, def.base);
      dReceita += num(def.arrecadacaoBase) * deltaPct * num(def.elasticidade, 0.5) * 12;
      dInfl += (def.regressivo ? deltaPct * 1.6 : deltaPct * 0.5) * (k === 'consumo' || k === 'combustivel' ? 1.4 : 0.5);
      dPib -= deltaPct * (k === 'irpj' || k === 'dividendos' || k === 'fortunas' ? 0.9 : 0.35);
      dGini += (def.regressivo ? deltaPct * 0.012 : -deltaPct * 0.008);
      Object.keys(def.impactos || {}).forEach(g => {
        const p = (E.populacao || {})[g];
        if (p) dApr += delta * num(def.impactos[g]) * 0.02 * (num(p.popNacional) / 100);
      });
      if (def.requerLei) custoCP += 20;
    });
    const set = (id, v) => { const el = document.getElementById(id); if (el) el.innerHTML = v; };
    set('sim-receita', '<span style="color:' + (dReceita >= 0 ? COR.ok : COR.perigo) + '">' + F.sinalBi(dReceita) + '/ano</span>');
    set('sim-inflacao', '<span style="color:' + (dInfl <= 0 ? COR.ok : COR.perigo) + '">' + F.sinal(dInfl) + ' p.p.</span>');
    set('sim-pib', '<span style="color:' + (dPib >= 0 ? COR.ok : COR.perigo) + '">' + F.sinal(dPib) + ' p.p.</span>');
    set('sim-aprovacao', '<span style="color:' + (dApr >= 0 ? COR.ok : COR.perigo) + '">' + F.sinal(dApr) + ' p.p.</span>');
    set('sim-gini', '<span style="color:' + (dGini <= 0 ? COR.ok : COR.perigo) + '">' + (dGini >= 0 ? '+' : '−') + Math.abs(dGini).toFixed(3) + '</span>');
    set('sim-cp', custoCP + ' CP');
    const chance = alterados === 0 ? null : clamp(48 + num(E.congressoApoio) * 0.5 - custoCP * 0.4 - Math.abs(dApr) * 3, 3, 96);
    set('sim-chance', chance === null ? '—' : '<span style="color:' + (chance > 55 ? COR.ok : COR.amarelo) + '">' + F.int(chance) + '%</span>');
  }

  function renderCadeias() {
    const E = window.Estado;
    const D = DADOS();
    const cont = $('#cadeias-container');
    if (!cont) return;
    const ordenar = ($('#chain-sort') || {}).value || 'saldo';
    const lista = (E.mercadorias || []).slice();
    if (ordenar === 'saldo') lista.sort((a, b) => num(a.saldo) - num(b.saldo));
    else if (ordenar === 'demanda') lista.sort((a, b) => num(b.demanda) - num(a.demanda));
    else if (ordenar === 'estrategica') lista.sort((a, b) => (b.estrategico ? 1 : 0) - (a.estrategico ? 1 : 0));
    cont.innerHTML = lista.map(m => {
      const escassez = num(m.saldo) < 0;
      const corPreco = num(m.precoAtual) > 115 ? COR.perigo : num(m.precoAtual) < 92 ? COR.ok : COR.amarelo;
      const sel = UI.cadeia === m.id;
      return '<div class="chain-card prov-card' + (sel ? ' selected' : '') + '" data-cadeia="' + esc(m.id) + '" style="cursor:pointer;border-left:3px solid ' + (escassez ? COR.perigo : COR.bom) + '">' +
        '<h4>' + esc(m.icon || '📦') + ' ' + esc(m.nome) + '</h4>' +
        '<div class="stat-row"><span class="label">Preço</span><span class="value" style="color:' + corPreco + '">R$ ' + F.d1(m.precoAtual) + '</span></div>' +
        '<div class="stat-row"><span class="label">Oferta / Demanda</span><span class="value">' + F.int(m.oferta) + ' / ' + F.int(m.demanda) + '</span></div>' +
        '<div class="stat-row"><span class="label">Saldo</span><span class="value" style="color:' + (escassez ? COR.perigo : COR.ok) + '">' + F.sinal(m.saldo) + '</span></div>' +
        barra(clamp((num(m.oferta) / Math.max(1, num(m.demanda))) * 60, 2, 100), escassez ? 'bar-bad' : 'bar-good') +
        '<div style="display:flex;gap:5px;margin-top:7px;flex-wrap:wrap;">' +
        '<span class="tag tag--mid">' + esc(m.categoria) + '</span>' +
        '<span class="tag ' + (num(m.importadoPct) > 50 ? 'tag--crit' : num(m.importadoPct) > 25 ? 'tag--warn' : 'tag--good') + '">' + F.int(m.importadoPct) + '% importado</span>' +
        (m.estrategico ? '<span class="tag tag--warn">estratégico</span>' : '') + '</div></div>';
    }).join('');
    renderCadeiaDetalhe();
  }

  function renderCadeiaDetalhe() {
    const box = $('#cadeia-detalhe');
    if (!box) return;
    const E = window.Estado;
    const m = (E.mercadorias || []).filter(x => x.id === UI.cadeia)[0];
    if (!m) { box.innerHTML = '<p class="muted">Selecione uma cadeia produtiva para ver insumos, transformação, demanda interna, exportação, empregos e gargalos.</p>'; return; }
    const D = DADOS();
    // UFs produtoras
    const produtoras = [];
    (E.estados || []).forEach(est => {
      (est.provincias || []).forEach(p => {
        Object.keys(p.recursos || {}).forEach(k => {
          const info = (D.recursosNaturais || {})[k] || {};
          if (info.cadeia === m.cadeia || k === m.id) produtoras.push({ uf: est.uf, prov: p.nome, valor: num(p.recursos[k]) });
        });
      });
    });
    produtoras.sort((a, b) => b.valor - a.valor);
    const empregos = num(m.oferta) * num(m.empregoPorUnidade) * 100;
    const metodoSetor = ({ alimentos: 'agro', minerio_petroleo: 'extrativa', energia: 'energia', aco_cimento: 'industria', quimicos: 'industria', bens_consumo: 'industria', alta_tech: 'industria', material_belico: 'defesa' })[m.id];
    const metAtivo = metodoSetor ? (M() && M().metodoAtivo ? M().metodoAtivo(metodoSetor) : null) : null;
    const metodos = metodoSetor ? listaParaLista((D.metodosProducao || {})[metodoSetor]) : [];

    box.innerHTML =
      '<div class="cd-head"><span>' + esc(m.icon || '📦') + '</span><div><b>' + esc(m.nome) + '</b>' +
      '<div style="font-size:.72rem;color:var(--text-muted);font-family:var(--font-mono);">' + esc(m.categoria) + ' • cadeia ' + esc(m.cadeia || '—') + '</div></div></div>' +
      '<p class="muted" style="font-size:.8rem;margin-bottom:10px;">' + esc(m.desc || '') + '</p>' +
      '<div class="insp-kpis">' +
      kpi('Preço corrente', 'R$ ' + F.d1(m.precoAtual)) +
      kpi('Oferta', F.int(m.oferta)) + kpi('Demanda', F.int(m.demanda)) +
      kpi('Saldo', '<span style="color:' + (num(m.saldo) < 0 ? COR.perigo : COR.ok) + '">' + F.sinal(m.saldo) + '</span>') +
      kpi('Importado', F.int(m.importadoPct) + '%') +
      kpi('Empregos gerados', '~' + F.int(empregos) + ' mil') +
      '</div>' +
      '<div class="insp-section"><h4>Principais polos produtores</h4><div class="bar-list">' +
      (produtoras.slice(0, 6).map(p => linhaBarra(p.prov + ' (' + p.uf + ')', clamp(p.valor / 2, 2, 100), F.int(p.valor) + ' pts')).join('') || '<span class="muted">Sem produção mapeada.</span>') +
      '</div></div>' +
      '<div class="insp-section"><h4>Método de produção (' + esc(metodoSetor || '—') + ')</h4>' +
      (metAtivo ? '<div class="stat-row"><span class="label">Ativo</span><span class="value" style="color:var(--br-yellow)">' + esc(metAtivo.nome) + '</span></div>' +
        '<p class="muted" style="font-size:.75rem;margin:4px 0 8px;">' + esc(metAtivo.desc || '') + '</p>' : '<p class="muted">Nenhum método configurado.</p>') +
      '<div class="tech-list">' + metodos.map(mt => {
        const ativo = metAtivo && mt.id === metAtivo.id;
        const liberado = !mt.reqTech || (E.tecnologiasDesbloqueadas || []).indexOf(mt.reqTech) !== -1;
        return '<div class="tech-item ' + (ativo ? 'researched' : liberado ? '' : 'locked') + '">' +
          '<div><b>' + esc(mt.nome) + '</b><small>' + esc(mt.desc || '') + '</small></div>' +
          '<span class="ti-cost">' + (mt.reqQualificacao ? 'Qual. ' + mt.reqQualificacao : '') + '</span>' +
          (ativo ? '<span class="tag tag--good">ATIVO</span>' : '<button class="btn-mini btn-mini--xs" data-metodo="' + esc(metodoSetor) + ':' + esc(mt.id) + '" ' + (liberado ? '' : 'disabled') + '>Ativar (10 CP)</button>') +
          '</div>';
      }).join('') + '</div></div>' +
      '<div class="insp-section"><h4>Gargalos</h4>' +
      (num(m.importadoPct) > 50 ? '<p class="muted" style="font-size:.78rem">⚠ Dependência externa de ' + F.int(m.importadoPct) + '% — vulnerável a câmbio, sanções e logística global.</p>' : '<p class="muted" style="font-size:.78rem">Cadeia com dependência externa controlada.</p>') +
      (num(m.saldo) < 0 ? '<p class="muted" style="font-size:.78rem;color:#fca5a5">⚠ Demanda supera a oferta: pressão de preços e racionamento setorial.</p>' : '') +
      '</div>';
  }

  /* ===================================================================
     9) SOCIEDADE
  =================================================================== */
  function renderSociedade() {
    const E = window.Estado;
    const D = DADOS();

    // POPs
    const grid = $('#pops-grid');
    if (grid) {
      grid.innerHTML = Object.keys(E.populacao || {}).map(k => {
        const p = E.populacao[k];
        const cor = corValor(p.satisfacao);
        return '<div class="pop-card" style="--pop-color:' + esc(p.cor || cor) + '">' +
          '<div class="pc-head"><span class="pc-icon">' + esc(p.icon || '👥') + '</span><div><b>' + esc(p.nome) + '</b><small>' + F.int(p.popNacional) + '% da população • poder político ×' + F.d1(p.poderPolitico || 1) + '</small></div></div>' +
          '<div class="pc-stats">' +
          '<div><span>Satisfação</span><b class="' + classeSat(p.satisfacao) + '">' + F.int(p.satisfacao) + '%</b></div>' +
          '<div><span>Radicalização</span><b style="color:' + (num(p.radicalizacao) > 45 ? COR.perigo : '') + '">' + F.int(p.radicalizacao) + '%</b></div>' +
          '<div><span>Renda média</span><b>R$ ' + F.int(p.rendaAtual) + '</b></div>' +
          '<div><span>Padrão de vida</span><b>' + F.int(p.padraoVida) + '/100</b></div>' +
          '</div>' +
          '<div style="display:flex;flex-direction:column;gap:5px;">' +
          '<div class="bar-row" style="grid-template-columns:64px 1fr 34px;"><span>Satisf.</span>' + barraCor(p.satisfacao) + '<b>' + F.int(p.satisfacao) + '</b></div>' +
          '<div class="bar-row" style="grid-template-columns:64px 1fr 34px;"><span>Radical.</span>' + barra(p.radicalizacao, num(p.radicalizacao) > 45 ? 'bar-bad' : 'bar-warn') + '<b>' + F.int(p.radicalizacao) + '</b></div>' +
          '</div>' +
          '<div class="pc-demand">“' + esc(p.demanda || '') + '” — grupo de interesse: ' + esc(p.grupoInteresse || '—') + '</div>' +
          '<div class="pc-actions"><button class="btn-mini btn-mini--xs" data-pop="' + esc(k) + '">Políticas para este grupo</button></div>' +
          '</div>';
      }).join('');
    }

    // Movimentos
    const mg = $('#movements-grid');
    if (mg) {
      mg.innerHTML = (E.movimentos || []).length ? (E.movimentos || []).map(m => {
        const rad = num(m.radicalizacao);
        return '<div class="move-card' + (rad > 60 ? ' radical' : '') + '">' +
          '<div class="mc-head"><b>' + esc(m.nome) + '</b><span class="mc-sigla">' + esc(m.sigla || '—') + '</span></div>' +
          '<div class="mc-bars">' +
          '<div class="bar-row" style="grid-template-columns:74px 1fr 34px;"><span>Tamanho</span>' + barra(m.tamanho, 'bar-purple') + '<b>' + F.int(m.tamanho) + '</b></div>' +
          '<div class="bar-row" style="grid-template-columns:74px 1fr 34px;"><span>Radicaliz.</span>' + barra(rad, rad > 60 ? 'bar-bad' : rad > 35 ? 'bar-warn' : 'bar-good') + '<b>' + F.int(rad) + '</b></div>' +
          '<div class="bar-row" style="grid-template-columns:74px 1fr 34px;"><span>Mobiliz.</span>' + barra(num(m.probMobilizacao) * 100, 'bar-warn') + '<b>' + F.int(num(m.probMobilizacao) * 100) + '%</b></div>' +
          '</div>' +
          '<div class="mc-pautas">' + (m.pautas || []).map(x => '<span>' + esc(x) + '</span>').join('') + '</div>' +
          '<div class="mc-actions"><button class="btn-mini btn-mini--xs" data-movimento="' + esc(m.id) + '">Negociar</button>' +
          '<button class="btn-mini btn-mini--xs btn-mini--danger" data-movimento-reprimir="' + esc(m.id) + '">Reprimir</button></div></div>';
      }).join('') : vazio('Nenhum movimento organizado no momento.');
    }

    // Narrativas
    const nl = $('#narrative-list');
    if (nl) {
      nl.innerHTML = (E.narrativaAtiva || []).slice().sort((a, b) => num(b.peso) - num(a.peso)).slice(0, 6).map(n =>
        '<div class="nar-row"><span class="nar-tag nar-tag--' + (n.tipo === 'pos' ? 'pos' : n.tipo === 'neg' ? 'neg' : 'neu') + '">' + esc(n.tipo === 'pos' ? 'Favorável' : n.tipo === 'neg' ? 'Negativa' : 'Neutra') + '</span>' +
        '<b>“' + esc(n.nome) + '”</b>' + barra(n.peso, n.tipo === 'neg' ? 'bar-bad' : n.tipo === 'pos' ? 'bar-good' : '') + '<b>' + F.int(n.peso) + '%</b></div>').join('') || '<p class="muted">Sem narrativas dominantes.</p>';
    }
    // Confiança nas instituições
    const ci = $('#soc-midia .bar-list');
    if (ci && E.confiancaInstituicoes) {
      const c = E.confiancaInstituicoes;
      ci.innerHTML = linhaBarra('Forças Armadas', c.forcasArmadas, F.int(c.forcasArmadas)) +
        linhaBarra('STF', c.stf, F.int(c.stf)) + linhaBarra('Congresso', c.congresso, F.int(c.congresso)) +
        linhaBarra('Imprensa', c.imprensa, F.int(c.imprensa)) + linhaBarra('Presidência', c.presidencia, F.int(c.presidencia));
    }
    // medidores
    setMeter('#meter-fome', num(E.insegurancaAlimentar), F.d1(E.insegurancaAlimentar) + '% dos domicílios');
    setMeter('#meter-polarizacao', num(E.polarizacao), F.int(E.polarizacao) + '/100 — ' + (E.polarizacao > 70 ? 'extremo' : E.polarizacao > 55 ? 'alto' : E.polarizacao > 40 ? 'moderado' : 'baixo'));
    setMeter('#meter-epidemia', clamp(12 + (num(E.pobreza) - 24) * 0.6, 0, 100), 'Risco de surto: ' + F.int(clamp(12 + (num(E.pobreza) - 24) * 0.6, 0, 100)) + '%');
    setMeter('#meter-fundeb', clamp(80 + (num(E.orcamento.educacao) - 15) * 2, 0, 100), 'Aderência: ' + F.int(clamp(80 + (num(E.orcamento.educacao) - 15) * 2, 0, 100)) + '%');

    // recorte de aprovação por região
    const ar = $('#aprovacao-recorte');
    if (ar) {
      const regioes = ['Norte', 'Nordeste', 'Centro-Oeste', 'Sudeste', 'Sul'];
      const linhas = regioes.map(rg => {
        const ufs = (E.estados || []).filter(e => e.regiao === rg);
        const popT = ufs.reduce((s, e) => s + num(e.populacao), 0) || 1;
        const media = ufs.reduce((s, e) => s + num(e.aprovacaoLocal) * num(e.populacao), 0) / popT;
        return linhaBarra(rg, media, F.int(media) + '%');
      });
      const homens = clamp(num(E.aprovacao) - 3, 0, 100), mulheres = clamp(num(E.aprovacao) + 3, 0, 100);
      const jovens = clamp(num(E.aprovacao) + num(E.aprovacaoJovemBonus || 0) + 4, 0, 100);
      const idosos = clamp(num(E.aprovacao) - 8, 0, 100);
      ar.innerHTML = linhas.join('') + linhaBarra('Homens', homens) + linhaBarra('Mulheres', mulheres) + linhaBarra('16–29 anos', jovens) + linhaBarra('60+ anos', idosos);
    }

    // segurança pública
    const fs = $('#faccoes-nacionais');
    if (fs) {
      fs.innerHTML = (E.faccoes || []).map(f =>
        '<li class="faction-row"><span class="fc-badge" style="background:' + corFaccao(f.id) + '">' + esc(f.sigla) + '</span><span>' + esc(f.nome) + '</span>' + barra(f.forca, 'bar-bad') + '<b>Força ' + F.int(f.forca) + '</b></li>').join('');
    }
    setMeter('#meter-complexidade', num(E.complexidadeTributaria), 'Complexidade: ' + F.int(E.complexidadeTributaria) + '/100');
    syncSlider('#slider-saude', E.orcamento.saude, '#lbl-inv-saude', v => F.bi1(v));
    syncSlider('#slider-educacao', E.orcamento.educacao, '#lbl-inv-educacao', v => F.bi1(v));
    syncSlider('#slider-seguranca', E.orcamento.seguranca, '#lbl-orc-seguranca', v => F.bi1(v) + '/mês');
    syncSlider('#slider-defesa', E.orcamento.defesa, '#lbl-orc-defesa', v => F.bi1(v));
    syncSlider('#slider-intel', 420, '#lbl-orc-intel', v => F.bi1(v / 100) + '/mês');
    syncSlider('#slider-emendas', E.emendasExecucaoPct, '#lbl-emendas', v => F.int(v) + '% — liberação alta compra apoio e derruba caixa');
    setMeter('#meter-transparencia', num(E.emendasTransparencia), 'Transparência: ' + F.int(E.emendasTransparencia) + '/100');
    setMeter('#meter-estabilidade', num(E.estabilidade), F.int(E.estabilidade) + '/100 — abaixo de 30 há risco de ruptura');
    setMeter('#meter-prisoes', clamp(num(E.superlotacaoPrisional), 0, 250), 'Ocupação: ' + F.int(E.superlotacaoPrisional) + '% da capacidade');
    setMeter('#meter-nuclear', num((E.defesa || {}).dominioCicloNuclearPct || 22), 'Domínio do ciclo: ' + F.int((E.defesa || {}).dominioCicloNuclearPct || 22) + '%');
    $$('input[name="seg"]').forEach(r => { const card = r.closest('.radio-card'); if (card) card.classList.toggle('selected', r.checked); });
    $$('input[name="mig"]').forEach(r => { const card = r.closest('.radio-card'); if (card) card.classList.toggle('selected', r.checked); });
    $$('input[name="diretriz-externa"], input[name="diplo"]').forEach(r => { const card = r.closest('.radio-card'); if (card) card.classList.toggle('selected', r.checked); });
    $$('input[name="postura"]').forEach(r => { const card = r.closest('.radio-card'); if (card) card.classList.toggle('selected', r.checked); });
    $$('input[name="alerta"]').forEach(r => { const card = r.closest('.radio-card'); if (card) card.classList.toggle('selected', r.value === (E.nivelAlerta || 'normal')); });
    $$('input[name="recruta"]').forEach(r => { const card = r.closest('.radio-card'); if (card) card.classList.toggle('selected', r.checked); });
  }

  function setMeter(sel, valor, texto) {
    const el = $(sel);
    if (!el) return;
    el.style.width = clamp(num(valor), 0, 250) + '%';
    const span = el.parentNode ? el.parentNode.querySelector('span') : null;
    if (span && texto) span.textContent = texto;
  }
  function syncSlider(sel, valor, lblSel, fmt) {
    const el = $(sel);
    if (el && document.activeElement !== el) el.value = num(valor);
    const l = $(lblSel);
    if (l && fmt) l.textContent = fmt(num(valor));
  }

  /* ===================================================================
     10) CONGRESSO
  =================================================================== */
  function renderCongresso() {
    const E = window.Estado;
    const D = DADOS();
    renderCongressoPlenario();

    // Partidos
    const tb = $('#tbody-partidos');
    if (tb) {
      const filtro = ($('#partido-filtro') || {}).value || 'todos';
      const busca = (($('#pais-busca') || {}).value || '').toLowerCase();
      let lista = (E.congresso.partidos || []).slice();
      if (filtro !== 'todos') lista = lista.filter(p => p.alinhamento === filtro);
      lista.sort((a, b) => num(b.deputados) - num(a.deputados));
      tb.innerHTML = lista.length ? lista.map(p => {
        const dist = Math.abs(num(E.ideologia.econ) - num(p.ideologiaEcon)) + Math.abs(num(E.ideologia.soc) - num(p.ideologiaSoc));
        const chance = clamp(52 - dist * 8 * (1 - num(p.pragmatismo, 0.5)) + (E.emendasExecucaoPct * 0.06 * num(p.pragmatismo, 0.5)) - num(E.desgastePolitico) * 0.4 + (p.alinhamento === 'governo' ? 26 : p.alinhamento === 'oposicao' ? -24 : 0), 3, 97);
        return '<tr' + (p.doJogador ? ' style="background:rgba(0,156,59,.10)"' : '') + '>' +
          '<td><span style="display:inline-block;width:9px;height:9px;border-radius:2px;background:' + esc(p.cor) + ';margin-right:6px;"></span><b>' + esc(p.sigla) + '</b> <small style="color:var(--text-dim)">' + esc(p.nome) + '</small>' + (p.doJogador ? ' <span class="tag tag--good">SEU PARTIDO</span>' : '') + '</td>' +
          '<td><small>' + esc(p.espectro) + '</small></td>' +
          '<td>' + F.int(p.deputados) + '</td><td>' + F.int(p.senadores) + '</td>' +
          '<td>' + tag(p.alinhamento, p.alinhamento === 'governo' ? 'good' : p.alinhamento === 'oposicao' ? 'crit' : 'warn') + '</td>' +
          '<td>' + F.int(p.fidelidade) + '%</td>' +
          '<td><small>' + esc(p.exigencia || '—') + '</small></td>' +
          '<td><div style="display:flex;gap:4px;flex-wrap:wrap;">' +
          '<button class="btn-mini btn-mini--xs" data-partido-negociar="' + esc(p.sigla) + '">Negociar (' + F.int(chance) + '%)</button>' +
          '<button class="btn-mini btn-mini--xs" data-partido-oferecer="' + esc(p.sigla) + '">Oferecer pasta</button>' +
          '</div></td></tr>';
      }).join('') : '<tr><td colspan="8" class="muted">Nenhum partido neste filtro.</td></tr>';
    }

    // Bancadas temáticas (atualiza números)
    $$('.bancada-card').forEach(card => {
      const id = card.getAttribute('data-bancada');
      const bt = listaParaLista(D.congresso && D.congresso.bancadasTematicas).concat(listaParaLista(D.bancadasTematicas)).filter(x => x.id === id)[0];
      if (!bt) return;
      const stats = card.querySelector('.bc-stats');
      if (stats) stats.innerHTML = '<span>Membros: <b>' + F.int(bt.membros) + '</b></span><span>Poder: <b>' + esc(bt.poder) + '</b></span>';
      const p = card.querySelector('p.muted');
      if (p) p.textContent = 'Pautas: ' + (bt.pautas || []).join(', ') + '.';
    });

    // Leis
    const ll = $('#law-list');
    if (ll) {
      const filtro = ($('#lei-filtro') || {}).value || 'todas';
      const pauta = (M() && M().pautaDisponivel) ? M().pautaDisponivel() : [];
      let lista = pauta.slice();
      if (filtro === 'governo') lista = lista.filter(l => l.vigente || l.tramitando);
      else if (filtro === 'travada') lista = lista.filter(l => l.rejeitada);
      else if (filtro === 'urgencia') lista = lista.filter(l => num(l.custoCP) >= 35);
      else if (filtro === 'parlamentar') lista = lista.filter(l => !l.vigente && !l.tramitando);
      ll.innerHTML = lista.length ? lista.map(l => {
        const tram = (E.leisTramitando || []).filter(t => t.id === l.id)[0];
        const cls = l.vigente ? 'vigente' : tram ? 'tramitando' : l.rejeitada ? 'rejeitada' : '';
        return '<div class="law-card ' + cls + (UI.lei === l.id ? ' selected' : '') + '" data-lei="' + esc(l.id) + '">' +
          '<div class="lc-head"><b>' + esc(l.nome) + '</b>' + tag(l.tipo, l.tipo === 'PEC' ? 'crit' : l.tipo === 'Complementar' ? 'warn' : 'mid') + '</div>' +
          '<div class="lc-meta">' + tag('Quórum ' + F.int(num(l.quorum) * 100) + '%', 'mid') + tag(l.custoCP + ' CP', 'warn') +
          tag('Apoio est. ' + F.int(l.apoioEstimado) + '%', num(l.apoioEstimado) >= num(l.quorum) * 100 ? 'good' : 'crit') +
          (l.comissao ? tag(l.comissao, 'mid') : '') + (tram ? tag('tramitando ' + F.int(tram.mesAtual) + '/' + F.int(tram.prazo || 4) + ' m', 'warn') : '') +
          (l.vigente ? tag('EM VIGOR', 'good') : '') + (l.rejeitada ? tag('REJEITADA', 'crit') : '') + '</div>' +
          '<p>' + esc(l.desc) + '</p>' +
          '<div class="lc-foot"><span style="font-size:.68rem;color:var(--text-dim);font-family:var(--font-mono)">eixo econ ' + F.d1(l.eixoEcon) + ' • soc ' + F.d1(l.eixoSoc) + '</span>' +
          (l.vigente ? '' : '<div style="display:flex;gap:5px;flex-wrap:wrap;"><button class="btn-mini btn-mini--xs" data-lei-votar="' + esc(l.id) + '">Votar agora</button>' +
            '<button class="btn-mini btn-mini--xs" data-lei-emenda="' + esc(l.id) + '">Comprar votos (emendas)</button>' +
            (l.tipo !== 'PEC' ? '<button class="btn-mini btn-mini--xs btn-mini--danger" data-lei-mp="' + esc(l.id) + '">Editar MP</button>' : '') + '</div>') +
          '</div></div>';
      }).join('') : vazio('Nenhum projeto neste filtro.');
    }
    renderLeiDetalhe();

    // Ministérios
    const mg = $('#ministry-grid');
    if (mg) {
      const esp = D.esplanada || {};
      const pastas = Object.keys(E.gabinete || {});
      mg.innerHTML = pastas.map(p => {
        const info = esp[p] || { nome: p, icon: '🗂️' };
        const cid = E.gabinete[p];
        const c = listaParaLista(D.candidatosMinistros).filter(x => x.id === cid)[0];
        return '<div class="ministry-card' + (c ? '' : ' vaga') + '">' +
          '<div class="mk-head"><span class="mk-icon">' + esc(info.icon || '🗂️') + '</span><b>' + esc(info.nome || p) + '</b></div>' +
          (c ? '<div class="mk-holder">' + esc(c.nome) + '</div><div class="mk-perfil">' + esc(c.perfil) + '</div>' +
            '<div class="mk-bars">' +
            '<div><span>Competência</span>' + barra(c.competencia, 'bar-good') + '<b>' + c.competencia + '</b></div>' +
            '<div><span>Lealdade</span>' + barra(c.lealdade, 'bar-warn') + '<b>' + c.lealdade + '</b></div>' +
            '<div><span>Risco ético</span>' + barra(c.riscoEscandalo, 'bar-bad') + '<b>' + c.riscoEscandalo + '</b></div>' +
            '</div><div class="mk-stats" style="font-size:.68rem;color:var(--text-muted);">' + esc(c.desc || '') + '</div>'
            : '<div class="mk-holder muted">Pasta vaga</div><div class="mk-perfil">Sem titular: eficiência reduzida e perda de articulação.</div>') +
          '<div class="mk-actions"><button class="btn-mini btn-mini--xs" data-trocar="' + esc(p) + '">' + (c ? 'Substituir' : 'Nomear') + '</button></div></div>';
      }).join('') || vazio('Esplanada vazia.');
    }

    // Equipe econômica (lista lateral)
    const cab = $('#cabinet-list');
    if (cab) {
      const mapa = { 'cab-fazenda': 'fazenda', 'cab-bc': null, 'cab-casa': 'casa_civil', 'cab-mre': 'mre', 'cab-md': 'defesa', 'cab-mj': 'justica', 'cab-gsi': 'gsi' };
      $$('.cab-row', cab).forEach(row => {
        const btn = row.querySelector('[data-trocar]');
        const pasta = btn ? btn.getAttribute('data-trocar') : null;
        const chave = Object.keys(mapa).filter(k => mapa[k] === pasta)[0];
        const alvo = chave ? document.getElementById(chave) : null;
        if (!alvo) return;
        if (pasta === null) { alvo.textContent = 'Autonomia: ' + (E.autonomiaBC || 'plena'); return; }
        const c = listaParaLista(D.candidatosMinistros).filter(x => x.id === E.gabinete[pasta])[0];
        alvo.textContent = c ? c.nome : '— vago —';
        const sk = row.querySelector('.cab-skill');
        if (sk) sk.textContent = c ? 'Competência ' + c.competencia + ' • +' + c.votosBonus + ' votos' : 'Sem titular';
      });
    }

    // STF
    const stf = $('#stf-grid');
    if (stf) {
      const J = (D.judiciario || {});
      const mins = E.stfMinistros || J.stfMinistros || [];
      stf.innerHTML = mins.map(m =>
        '<div class="stf-seat' + (m.vacante ? ' stf-seat--vacant' : '') + '"><b>' + esc(m.nome) + '</b><span>' + esc(m.perfil) + '</span>' +
        '<i class="rel ' + (m.relacao > 62 ? 'rel--good' : m.relacao > 45 ? 'rel--mid' : 'rel--bad') + '">' + (m.vacante ? '—' : F.int(m.relacao)) + '</i></div>').join('');
    }
    const proc = $('#processos-stf');
    if (proc && D.judiciario && D.judiciario.processos) {
      proc.innerHTML = Object.keys(D.judiciario.processos).map(k => {
        const p = D.judiciario.processos[k];
        return '<li><span>' + esc(p.nome) + '</span>' + tag(p.risco > 0.5 ? 'Liminar provável' : p.risco > 0.3 ? 'Em pauta' : 'Distribuída', p.risco > 0.5 ? 'crit' : p.risco > 0.3 ? 'warn' : 'mid') + '</li>';
      }).join('');
    }

    // Riscos legislativos
    const rl = $('#riscos-legislativos');
    if (rl) {
      rl.innerHTML =
        '<li><span>CPI em instalação</span>' + tag(E.cpiAtiva ? 'INSTALADA' : F.int(E.riscoCPI) + '%', E.cpiAtiva ? 'crit' : num(E.riscoCPI) > 50 ? 'warn' : 'good') + '</li>' +
        '<li><span>MPs ativas (trancam a pauta)</span>' + tag((E.mpsAtivas || []).length + ' MPs', (E.mpsAtivas || []).length > 2 ? 'crit' : 'mid') + '</li>' +
        '<li><span>Projetos em tramitação</span>' + tag((E.leisTramitando || []).length + ' projetos', 'mid') + '</li>' +
        '<li><span>Leis rejeitadas no mandato</span>' + tag((E.leisRejeitadas || []).length + '', (E.leisRejeitadas || []).length > 3 ? 'warn' : 'good') + '</li>' +
        '<li><span>Risco de impeachment</span>' + tag(F.int(E.riscoImpeachment) + '%', num(E.riscoImpeachment) > 40 ? 'crit' : num(E.riscoImpeachment) > 20 ? 'warn' : 'good') + '</li>';
    }
  }

  function renderLeiDetalhe() {
    const box = $('#law-detail');
    if (!box) return;
    const E = window.Estado;
    const D = DADOS();
    const leis = listaParaLista(D.leis);
    const l = leis.filter(x => x.id === UI.lei)[0];
    if (!l) { box.innerHTML = '<p class="muted">Selecione um projeto para ver relator, comissão, votos previstos, custo fiscal, emendas e opções de negociação.</p>'; return; }
    const sim = (M() && M().simularVotoLei) ? M().simularVotoLei(l.id, 0) : null;
    box.innerHTML =
      '<div style="border-bottom:1px solid var(--border);padding-bottom:9px;margin-bottom:10px;">' +
      '<b style="font-family:var(--font-display);font-size:1.1rem;color:var(--br-yellow);">' + esc(l.nome) + '</b>' +
      '<div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:6px;">' + tag(l.tipo, 'mid') + tag('Comissão: ' + (l.comissao || '—'), 'mid') + tag((l.meses || 4) + ' meses', 'mid') + tag('Custo ' + l.custoCP + ' CP', 'warn') + '</div></div>' +
      '<p class="muted" style="font-size:.82rem;">' + esc(l.desc) + '</p>' +
      (sim ? '<div class="insp-section"><h4>Mapa de votos previsto</h4>' +
        '<div class="ld-votes">' + sim.detalhesBancadas.map(b =>
          '<div class="ld-vote-row ' + (b.apoia ? 'pro' : 'con') + '"><span>' + esc(b.nome) + '</span><span>' + F.int(b.cadeiras) + ' cad.</span><b style="color:' + (b.apoia ? COR.ok : COR.perigo) + '">' + (b.apoia ? 'SIM' : 'NÃO') + '</b></div>'
        ).join('') + '</div>' +
        '<div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap;">' +
        tag('Votos SIM: ' + sim.votosSim + '/' + sim.totalCadeiras, sim.aprovada ? 'good' : 'crit') +
        tag('Percentual: ' + F.d1(num(sim.pctSim) * 100) + '%', 'mid') +
        tag('Quórum: ' + F.int(num(sim.quorum) * 100) + '%', 'warn') +
        tag(sim.aprovada ? 'APROVARIA HOJE' : 'Emendas necessárias: ~R$ ' + F.d1(num(sim.emendasNecessarias) * 1.5) + ' bi', sim.aprovada ? 'good' : 'crit') +
        '</div></div>' : '') +
      '<div class="insp-section"><h4>Impacto nos estratos sociais</h4>' +
      Object.keys(l.impactoGrupos || {}).map(g => {
        const v = num(l.impactoGrupos[g]);
        const grp = (E.populacao || {})[g] || { nome: g };
        return '<div class="bar-row"><span>' + esc(grp.nome || g) + '</span>' + barra(Math.abs(v) * 3, v > 0 ? 'bar-good' : 'bar-bad') + '<b style="color:' + (v > 0 ? COR.ok : COR.perigo) + '">' + F.sinal(v) + '</b></div>';
      }).join('') + '</div>' +
      '<div class="insp-section"><h4>Efeitos técnicos</h4><div style="display:flex;gap:5px;flex-wrap:wrap;">' +
      Object.keys(l.efeito || {}).map(k => pill(k + ': ' + (typeof l.efeito[k] === 'object' ? JSON.stringify(l.efeito[k]) : l.efeito[k]), 'neu')).join('') +
      '</div></div>' +
      '<div class="insp-actions">' +
      (E.leisAtivas.indexOf(l.id) !== -1 ? '<span class="tag tag--good">Lei em vigor</span>' :
        '<button class="btn-mini" data-lei-propor="' + esc(l.id) + '">📜 Enviar ao Congresso (' + l.custoCP + ' CP)</button>' +
        '<button class="btn-mini" data-lei-votar="' + esc(l.id) + '">⚡ Forçar votação imediata</button>' +
        (l.tipo !== 'PEC' ? '<button class="btn-mini btn-mini--danger" data-lei-mp="' + esc(l.id) + '">📄 Editar como Medida Provisória</button>' : '')) +
      '</div>';
  }

  /* ===================================================================
     11) FOCOS & TECNOLOGIA
  =================================================================== */
  function renderFocos() {
    const E = window.Estado;
    const D = DADOS();
    const arvore = (M() && M().arvoreFocos) ? M().arvoreFocos() : [];
    const filtro = ($('#focus-branch') || {}).value || 'todas';

    // foco ativo
    const faEmpty = $('#fa-empty'), faBody = $('#fa-body');
    if (E.focoAtual) {
      const f = arvore.filter(x => x.id === E.focoAtual)[0] || {};
      if (faEmpty) faEmpty.style.display = 'none';
      if (faBody) faBody.hidden = false;
      const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
      setTxt('fa-branch', f.ramo || '—');
      setTxt('fa-nome', f.nome || E.focoAtual);
      setTxt('fa-desc', f.desc || '');
      const pct = f.progresso != null ? f.progresso : 0;
      setTxt('fa-percent', F.int(pct) + '%');
      setTxt('fa-turnos', F.int(E.focoProgresso || 0) + ' / ' + F.int(f.tempo || 3) + ' meses');
      const ring = $('.fa-ring');
      if (ring) ring.style.setProperty('--pct', String(clamp(pct, 0, 100)));
    } else {
      if (faEmpty) { faEmpty.style.display = ''; faEmpty.textContent = 'Nenhum foco em andamento. Escolha um nó na árvore abaixo.'; }
      if (faBody) faBody.hidden = true;
    }

    // árvore agrupada por ramo
    const tree = $('#focus-tree');
    if (tree) {
      const ramos = {};
      arvore.forEach(f => {
        const r = filtro === 'todas' ? f.ramo : (f.ramoSlug === filtro ? f.ramo : null);
        if (!r) return;
        ramos[r] = ramos[r] || [];
        ramos[r].push(f);
      });
      const ordem = ['Economia', 'Infraestrutura', 'Social', 'Tecnologia', 'Defesa', 'Diplomacia', 'Institucional'];
      tree.innerHTML = Object.keys(ramos).sort((a, b) => ordem.indexOf(a) - ordem.indexOf(b)).map(r =>
        '<div class="focus-branch"><h4>' + esc(r) + ' <span style="color:var(--text-dim);font-size:.68rem;">(' + ramos[r].length + ' focos)</span></h4>' +
        '<div class="focus-nodes">' + ramos[r].map(f => {
          const cls = f.concluido ? 'done' : f.ativo ? 'active' : f.disponivel ? 'available' : 'locked';
          const reqTxt = (f.req || []).map(rq => {
            const alvo = arvore.filter(x => x.id === rq)[0] || ((D.tecnologias || {})[rq] || { nome: rq });
            return alvo.nome || rq;
          }).join(', ');
          return '<div class="focus-node ' + cls + '" data-foco="' + esc(f.id) + '" title="' + esc(reqTxt ? 'Requer: ' + reqTxt : 'Sem pré-requisitos') + '">' +
            '<b>' + esc(f.nome) + '</b><small>' + esc(f.desc) + '</small>' +
            '<div class="fn-meta"><span>⏱ ' + F.int(f.tempo) + ' m</span><span>🎯 ' + F.int(f.custoCP) + ' CP</span></div>' +
            (f.ativo ? '<div class="fn-bar">' + barra(f.progresso, 'bar-warn') + '</div>' : '') +
            (f.concluido ? '' : f.disponivel ? '<div style="margin-top:7px;"><button class="btn-mini btn-mini--xs" data-foco-iniciar="' + esc(f.id) + '">Iniciar foco</button></div>' : '<div style="margin-top:7px;font-size:.66rem;color:var(--text-dim);">🔒 ' + esc(reqTxt) + '</div>') +
            '</div>';
        }).join('') + '</div></div>'
      ).join('') || '<p class="muted">Nenhum foco neste ramo.</p>';
    }

    // pesquisa
    const th = $$('.th-item');
    if (th.length >= 4) {
      th[0].querySelector('b').textContent = F.int(E.pontosPesquisa);
      th[1].querySelector('b').textContent = '+' + F.d1(E.pesquisaPorMes);
      th[2].querySelector('b').textContent = (E.pesquisasAtivas || []).length + ' / ' + (E.slotsPesquisaMax || 3);
      const minCT = (M() && M().getMinistro) ? M().getMinistro('ciencia_tecnologia') : null;
      th[3].querySelector('b').textContent = minCT ? '+' + F.int((minCT.competencia - 70) * 0.6 + (E.tecnologiasDesbloqueadas || []).length * 3) + '%' : '+' + F.int((E.tecnologiasDesbloqueadas || []).length * 3) + '%';
    }
    const slots = $('#tech-slots');
    if (slots) {
      const ativas = E.pesquisasAtivas || [];
      let h = '';
      for (let i = 0; i < (E.slotsPesquisaMax || 3); i++) {
        const p = ativas[i];
        h += p ? '<div class="tech-slot"><b>' + esc(p.nome) + '</b><small>' + F.int(p.progresso) + ' / ' + F.int(p.custo) + ' pts (' + F.int((num(p.progresso) / Math.max(1, num(p.custo))) * 100) + '%)</small>' +
          '<div class="bar" style="margin-top:5px;"><i style="width:' + clamp((num(p.progresso) / Math.max(1, num(p.custo))) * 100, 0, 100) + '%"></i></div>' +
          '<div style="margin-top:6px;"><button class="btn-mini btn-mini--xs btn-mini--danger" data-tech-cancelar="' + esc(p.id) + '">Cancelar</button></div></div>'
          : '<div class="tech-slot tech-slot--empty">Slot ' + (i + 1) + ' — vazio</div>';
      }
      slots.innerHTML = h;
    }
    const tc = $('#tech-categories');
    if (tc) {
      const techs = (M() && M().arvoreTecnologias) ? M().arvoreTecnologias() : [];
      const cats = {};
      techs.forEach(t => { cats[t.categoria] = cats[t.categoria] || []; cats[t.categoria].push(t); });
      tc.innerHTML = Object.keys(cats).map(c =>
        '<div class="tech-cat"><h4>' + esc(c) + ' <span style="color:var(--text-dim);font-size:.66rem;">(' + cats[c].filter(t => t.pesquisada).length + '/' + cats[c].length + ')</span></h4>' +
        '<div class="tech-list">' + cats[c].map(t => {
          const reqTxt = (t.req || []).map(rq => ((D.tecnologias || {})[rq] || { nome: rq }).nome).join(', ');
          return '<div class="tech-item ' + (t.pesquisada ? 'researched' : t.emPesquisa ? 'researching' : t.disponivel ? '' : 'locked') + '" title="' + esc(reqTxt ? 'Requer: ' + reqTxt : '') + '">' +
            '<div><b>' + esc(t.nome) + '</b><small>' + esc(t.desc) + '</small></div>' +
            '<span class="ti-cost">' + F.int(t.custo) + ' pts</span>' +
            (t.pesquisada ? '<span class="tag tag--good">✔</span>' :
              t.emPesquisa ? '<span class="tag tag--warn">' + t.progresso + '%</span>' :
                t.disponivel ? '<button class="btn-mini btn-mini--xs" data-tech="' + esc(t.id) + '">Pesquisar</button>' : '<span class="tag">🔒</span>') +
            '</div>';
        }).join('') + '</div></div>').join('') || vazio('Nenhuma tecnologia catalogada.');
    }

    // megaprojetos
    const mp = $('#megaproject-list');
    if (mp) {
      mp.innerHTML = (E.megaprojetos || []).map(p =>
        '<div class="mp-card' + (p.concluido ? ' concluido' : '') + '"><b>' + esc(p.nome) + '</b><span>' + esc(p.tipo) + ' • ' + F.int(p.progresso) + '% • ' + (p.concluido ? 'concluído' : F.int(p.mesesRestantes) + ' meses restantes') + '</span>' +
        '<div class="bar"><i class="' + (p.progresso > 80 ? 'bar-good' : p.progresso > 40 ? 'bar-warn' : 'bar-bad') + '" style="width:' + clamp(num(p.progresso), 0, 100) + '%"></i></div>' +
        '<div style="font-size:.68rem;color:var(--text-dim);font-family:var(--font-mono);margin-top:5px;">Aportado R$ ' + F.d1(p.aportado) + ' de R$ ' + F.d1(p.custoTotal) + ' bi' + (p.reqTech ? ' • requer ' + esc(((D.tecnologias || {})[p.reqTech] || {}).nome || p.reqTech) : '') + '</div>' +
        '<div class="mp-actions">' + (p.concluido ? '<span class="tag tag--good">CONCLUÍDO</span>' :
          p.ativo ? '<button class="btn-mini btn-mini--xs" data-mp-pausar="' + esc(p.id) + '">Pausar</button><button class="btn-mini btn-mini--xs" data-mp="' + esc(p.id) + '">Aportar R$ 3 bi</button>'
            : '<button class="btn-mini btn-mini--xs" data-mp-iniciar="' + esc(p.id) + '">Ativar</button><button class="btn-mini btn-mini--xs" data-mp="' + esc(p.id) + '">Aportar</button>') +
        '</div></div>').join('') || vazio('Nenhum megaprojeto catalogado.');
    }

    // conquistas
    const ag = $('#achievement-grid');
    if (ag) {
      const conquistas = listaParaLista(D.conquistas);
      ag.innerHTML = conquistas.map(c => {
        const got = (E.conquistas || []).indexOf(c.id) !== -1;
        return '<div class="ach ' + (got ? 'ach--unlocked' : 'ach--locked') + '" data-ach="' + esc(c.id) + '" title="' + esc(c.desc) + '">' + esc(c.icon || '🏆') +
          '<b>' + esc(c.nome) + '</b><small>' + esc(c.desc) + '</small></div>';
      }).join('');
    }
  }

  /* ===================================================================
     12) DEFESA
  =================================================================== */
  function renderDefesa() {
    const E = window.Estado;
    const D = DADOS();
    const d = E.defesa || {};

    // ramos
    $$('.branch-card').forEach(card => {
      const ramo = card.getAttribute('data-branch');
      const f = (d.forcas || []).filter(x => x.id === ramo)[0];
      if (!f) return;
      const stats = card.querySelector('.br-stats');
      if (stats) {
        const extra = ramo === 'marinha' ? ['Navios', F.int(f.navios)] : ramo === 'aeronautica' ? ['Aeronaves', F.int(f.aeronaves)] : ['Brigadas', F.int(f.brigadas)];
        stats.innerHTML = '<span>Efetivo <b>' + esc(f.efetivo) + '</b></span><span>Prontidão <b>' + F.int(f.prontidao) + '%</b></span>' +
          '<span>Moral <b>' + F.int(f.moral) + '</b></span><span>' + extra[0] + ' <b>' + extra[1] + '</b></span>';
      }
      const bars = card.querySelector('.bar-list');
      if (bars) {
        const eq = F.int(f.equipamento);
        bars.innerHTML = linhaBarra('Equipamento', eq) + linhaBarra('Treinamento', clamp(num(f.prontidao) + 6, 0, 100)) + linhaBarra('Logística', clamp(num(f.prontidao) - 12, 0, 100));
      }
    });

    // unidades (tabela)
    const tbU = $('#tbody-unidades');
    if (tbU) {
      const unidades = [];
      (d.forcas || []).forEach(f => {
        (f.unidades || []).forEach(u => unidades.push(Object.assign({ ramo: f.nome }, u)));
      });
      const bases = [
        { n: '1ª Brigada de Infantaria de Selva', r: 'Exército', b: 'Boa Vista (RR)', e: 4200, m: 'Fronteira norte' },
        { n: '2º Grupamento de Engenharia', r: 'Exército', b: 'Manaus (AM)', e: 3100, m: 'Obras e logística' },
        { n: 'Comando Militar do Planalto', r: 'Exército', b: 'Brasília (DF)', e: 5400, m: 'GLO / segurança institucional' },
        { n: 'Divisão Anfíbia (Fuzileiros)', r: 'Marinha', b: 'Rio de Janeiro (RJ)', e: 2800, m: 'Pronta para emprego' },
        { n: 'Força de Submarinos', r: 'Marinha', b: 'Itaguaí (RJ)', e: 1200, m: 'PROSUB' },
        { n: '1º Grupo de Aviação de Caça', r: 'FAB', b: 'Anápolis (GO)', e: 900, m: 'Gripen — alerta de defesa aérea' },
        { n: '1º/14º GAV (P-3AM)', r: 'FAB', b: 'Canoas (RS)', e: 620, m: 'Patrulha marítima' },
        { n: 'Esquadrão de Reconhecimento (RQ-450)', r: 'FAB', b: 'Santa Maria (RS)', e: 340, m: 'VANTs' }
      ];
      const pront = num(d.prontidaoGeral);
      tbU.innerHTML = bases.map((u, i) => {
        const p = clamp(pront + ((i % 3) - 1) * 6, 5, 100);
        return '<tr><td>' + esc(u.n) + '</td><td><small>' + esc(u.r) + '</small></td><td><small>' + esc(u.b) + '</small></td>' +
          '<td>' + F.int(u.e) + '</td><td><span style="color:' + corValor(p) + '">' + F.int(p) + '%</span></td><td><small>' + esc(u.m) + '</small></td>' +
          '<td><div style="display:flex;gap:4px;"><button class="btn-mini btn-mini--xs" data-unidade-reforcar="' + i + '">Reforçar</button><button class="btn-mini btn-mini--xs" data-unidade-mover="' + i + '">Realocar</button></div></td></tr>';
      }).join('');
    }

    // equipamentos
    const tbE = $('#tabela-equipamentos');
    if (tbE && tbE.tBodies[0]) {
      const eqs = d.equipamentos || [];
      tbE.tBodies[0].innerHTML = eqs.map(e =>
        '<tr><td>' + esc(e.nome) + '</td><td>' + F.int(e.qtd) + '</td>' +
        '<td>' + tag(F.int(e.operacionais) + ' ativos', num(e.operacionais) / Math.max(1, num(e.qtd)) > 0.75 ? 'good' : num(e.operacionais) / Math.max(1, num(e.qtd)) > 0.5 ? 'mid' : 'warn') + '</td>' +
        '<td>' + esc(e.origem || '—') + '</td>' +
        '<td><div style="display:flex;gap:4px;"><button class="btn-mini btn-mini--xs" data-equip-produzir="' + esc(e.id) + '">＋ 10 un (' + F.bi1(num(e.custoUnit) * 10) + ' bi)</button></div></td></tr>').join('');
    }

    // fila de produção
    const pq = $('#prod-queue');
    if (pq) {
      const prods = E.producaoMilitar || [];
      pq.innerHTML = (prods.length ? prods.map(p =>
        '<div class="pq-item"><b>' + esc(p.nome) + '</b><span>Lote de ' + F.int(p.quantidade) + ' un. • R$ ' + F.bi1(p.custoTotal) + '</span>' +
        '<div class="bar"><i style="width:' + clamp(100 - (num(p.mesesRestantes) / 12) * 100, 3, 100) + '%"></i></div>' +
        '<small>' + F.int(p.mesesRestantes) + ' meses restantes</small></div>').join('') : '') +
        '<div class="pq-empty">Capacidade da indústria de defesa operando a ' + F.int(clamp(soma(d.industria || [], i => num(i.capacidade)) / Math.max(1, (d.industria || []).length), 0, 100)) + '% — encomendas geram emprego e reduzem dependência externa.</div>';
    }

    // doutrinas
    const dt = $('#doctrine-tree');
    if (dt) {
      const avancadas = listaParaLista(D.doutrinasAvancadas);
      const ativas = d.doutrinasAvancadas || [];
      dt.innerHTML = avancadas.map(doc => {
        const feita = ativas.indexOf(doc.id) !== -1;
        const ativo = d.doutrinaAtiva === doc.id;
        const lib = !doc.reqTech || (E.tecnologiasDesbloqueadas || []).indexOf(doc.reqTech) !== -1;
        return '<div class="doc-node' + (feita ? ' researched' : '') + '"><div><b>' + esc(doc.nome) + (ativo ? ' <span class="tag tag--good">ATIVA</span>' : '') + '</b><span>' + esc(doc.desc) + ' • ' + F.int(doc.custo) + ' CP • ' + F.int(doc.meses) + ' meses' + (doc.reqTech ? ' • requer ' + esc(((D.tecnologias || {})[doc.reqTech] || {}).nome || doc.reqTech) : '') + '</span></div>' +
          (feita ? (ativo ? '<span class="tag tag--good">EM USO</span>' : '<button class="btn-mini btn-mini--xs" data-doc-ativar="' + esc(doc.id) + '">Ativar</button>') :
            '<button class="btn-mini btn-mini--xs' + (doc.id === 'nuclear' ? ' btn-mini--danger' : '') + '" data-doc="' + esc(doc.id) + '" ' + (lib ? '' : 'disabled') + '>Pesquisar</button>') + '</div>';
      }).join('') +
        '<div class="insp-section"><h4>Doutrinas básicas</h4><div class="tech-list">' +
        (d.doutrinas || []).map(b =>
          '<div class="tech-item ' + (d.doutrinaAtiva === b.id ? 'researched' : '') + '"><div><b>' + esc(b.nome) + '</b><small>' + esc(b.desc) + '</small></div><span></span>' +
          (d.doutrinaAtiva === b.id ? '<span class="tag tag--good">ATIVA</span>' : '<button class="btn-mini btn-mini--xs" data-doutrina="' + esc(b.id) + '">Adotar (15 CP)</button>') + '</div>').join('') +
        '</div></div>';
    }

    // missões
    const ml = $('#mission-list');
    if (ml) {
      const ativas = E.missoesAtivas || [];
      const catalogo = listaParaLista(D.missoesMilitares);
      ml.innerHTML = (ativas.length ? ativas.map(m =>
        '<div class="mission-card"><b>' + esc(m.nome) + '</b><span>' + esc(m.desc || '') + '</span>' +
        barra(clamp(100 - num(m.mesesRestantes || 0) * 8, 10, 100), 'bar-good') +
        '<small>Efetivo: ' + F.int(m.efetivo) + ' • Custo: ' + F.bi1(m.custoMensal) + '/mês</small>' +
        '<div style="margin-top:7px;"><button class="btn-mini btn-mini--xs btn-mini--danger" data-missao-encerrar="' + esc(m.id) + '">Encerrar</button></div></div>').join('') :
        '<div class="mission-empty">Nenhuma operação em curso.</div>') +
        '<div class="insp-section" style="grid-column:1/-1;"><h4>Missões disponíveis</h4><div class="op-grid">' +
        catalogo.filter(c => !ativas.some(a => a.id === c.id)).map(c =>
          '<button class="op-card" data-missao="' + esc(c.id) + '"><b>' + esc(c.nome) + '</b><small>' + esc(c.desc || '') + ' • ' + F.int(c.efetivo) + ' efetivo • ' + F.bi1(c.custoMensal) + '/mês</small></button>').join('') +
        '</div></div>';
    }

    // teatros
    const tl = $('#theater-list');
    if (tl) {
      tl.innerHTML = (d.teatros || []).map(t =>
        '<div class="theater-card"><b>' + esc(t.nome) + '</b><span>Postura atual: ' + esc(t.postura) + '</span>' +
        barra(t.tensao, num(t.tensao) > 60 ? 'bar-bad' : num(t.tensao) > 35 ? 'bar-warn' : 'bar-good') +
        '<small>Tensão: ' + F.int(t.tensao) + '/100</small>' +
        '<div style="display:flex;gap:5px;margin-top:7px;flex-wrap:wrap;">' +
        '<button class="btn-mini btn-mini--xs" data-teatro-postura="' + esc(t.id) + ':Reforçada">Reforçar</button>' +
        '<button class="btn-mini btn-mini--xs" data-teatro-postura="' + esc(t.id) + ':Vigilância Padrão">Padrão</button>' +
        '<button class="btn-mini btn-mini--xs" data-teatro-postura="' + esc(t.id) + ':Mobilização">Mobilizar</button>' +
        '</div></div>').join('');
    }

    // status de guerra
    const ws = $('#war-status');
    if (ws) {
      if (E.guerra) {
        ws.className = 'war-status em-guerra';
        ws.innerHTML = '⚔ <b>EM GUERRA:</b> ' + esc(E.guerra.nome) + '<small>Placar ' + F.int(E.guerra.score) + '/100 • ' + F.int(E.guerra.meses) + ' meses • baixas BR ' + F.int(E.guerra.baixasBR) + ' • inimigo ' + F.int(E.guerra.baixasInimigo) + '</small>' +
          '<div class="bar" style="margin-top:8px;"><i class="' + (num(E.guerra.score) > 50 ? 'bar-good' : 'bar-bad') + '" style="width:' + clamp(num(E.guerra.score), 0, 100) + '%"></i></div>' +
          '<div style="display:flex;gap:6px;margin-top:9px;flex-wrap:wrap;"><button class="btn-mini btn-mini--xs" data-guerra-reforcar="1">Reforçar frente (R$ 10 bi)</button>' +
          '<button class="btn-mini btn-mini--xs btn-mini--danger" data-guerra-paz="1">Pedir paz</button></div>';
      } else {
        ws.className = 'war-status';
        ws.innerHTML = '🕊 O Brasil não está em guerra. <small>Declarações exigem apoio ≥ 55% no Congresso e prontidão ≥ 35%, e geram sanções imediatas.</small>';
      }
    }

    // ameaças
    const threats = $('#threat-list');
    if (threats) {
      const crimeMed = num(E.criminalidadeMedia);
      threats.innerHTML =
        linhaAmeaca('🇻🇪', 'Instabilidade na fronteira norte', tensaoTeatro(d, 'norte')) +
        linhaAmeaca('🛰️', 'Ciberataques a infraestrutura crítica', clamp(70 - num(d.contraespionagem || 41), 5, 95)) +
        linhaAmeaca('🌊', 'Amazônia Azul — pesca ilegal e espionagem', tensaoTeatro(d, 'atlantico')) +
        linhaAmeaca('🌳', 'Garimpo e crime ambiental na Amazônia', clamp(num(E.desmatamentoKm2) / 200, 5, 95)) +
        linhaAmeaca('☠️', 'Crime organizado urbano', crimeMed) +
        linhaAmeaca('🇺🇸', 'Pressão de grandes potências', clamp(60 - num(E.softPower) * 0.4, 5, 95));
    }

    // controle territorial
    const ct = $('#controle-territorial');
    if (ct) {
      const ufs = (E.estados || []).slice().sort((a, b) => num(a.controleTerritorial) - num(b.controleTerritorial)).slice(0, 6);
      ct.innerHTML = ufs.map(e => linhaBarra(e.uf + ' — domínio criminoso', 100 - num(e.controleTerritorial), F.int(100 - num(e.controleTerritorial)) + '%', true)).join('');
    }
    // operações internas
    const ops = $('#op-internas');
    if (ops) {
      const acoes = listaParaLista(D.acoesSeguranca).filter(a => ['glo', 'forca-nacional', 'inteligencia', 'asfixia', 'fronteira', 'ocupacao', 'social'].indexOf(a.id) !== -1);
      ops.innerHTML = acoes.map(a =>
        '<button class="op-card' + (a.id === 'ocupacao' ? ' op-card--danger' : '') + '" data-acao-seg="' + esc(a.id) + '"><b>' + esc(a.nome) + '</b><small>' + esc(a.desc) +
        ' • ' + (a.custoCP ? a.custoCP + ' CP' : '') + (a.custoCaixa ? ' • ' + F.bi1(a.custoCaixa) : '') + (a.custoIntel ? ' • ' + a.custoIntel + ' Intel' : '') + '</small></button>').join('');
    }
    // indústria
    const ind = $$('.ind-card');
    if (ind.length && d.industria) {
      d.industria.forEach((i, idx) => {
        const card = ind[idx];
        if (!card) return;
        card.querySelector('b').textContent = i.nome;
        card.querySelector('span').textContent = i.segmento + ' • capacidade ' + F.int(i.capacidade) + '%';
        const bar = card.querySelector('.bar i');
        if (bar) { bar.style.width = clamp(num(i.capacidade), 0, 100) + '%'; bar.className = num(i.capacidade) > 65 ? 'bar-good' : num(i.capacidade) > 45 ? '' : 'bar-warn'; }
      });
    }
    const wmd = $('#wmd-status');
    if (wmd) wmd.textContent = d.statusNuclear || 'signatário do TNP — programa civil';
  }

  function tensaoTeatro(d, id) {
    const t = ((d || {}).teatros || []).filter(x => x.id === id)[0];
    return t ? num(t.tensao) : 15;
  }
  function linhaAmeaca(flag, texto, valor) {
    return '<li class="threat-row"><span class="flag">' + flag + '</span><span>' + esc(texto) + '</span>' +
      tag(valor > 65 ? 'Alta' : valor > 40 ? 'Média-alta' : valor > 22 ? 'Média' : 'Latente', valor > 65 ? 'crit' : valor > 40 ? 'warn' : 'mid') + '</li>';
  }

  /* ===================================================================
     13) DIPLOMACIA
  =================================================================== */
  function renderDiplomacia() {
    const E = window.Estado;
    const D = DADOS();

    const cl = $('#country-list');
    if (cl) {
      const busca = (($('#pais-busca') || {}).value || '').toLowerCase();
      const filtro = ($('#pais-filtro') || {}).value || 'todos';
      let lista = (E.paises || []).slice();
      if (busca) lista = lista.filter(p => (p.nome || '').toLowerCase().indexOf(busca) !== -1 || (p.id || '').toLowerCase().indexOf(busca) !== -1);
      if (filtro === 'america') lista = lista.filter(p => (p.regiao || '').indexOf('América') !== -1);
      else if (filtro === 'potencias') lista = lista.filter(p => num(p.poderMilitar) > 50 || num(p.pibTri) > 2);
      else if (filtro === 'brics') lista = lista.filter(p => (p.blocos || []).indexOf('BRICS') !== -1);
      else if (filtro === 'hostil') lista = lista.filter(p => num(p.relacao) < 40);
      else if (filtro === 'aliados') lista = lista.filter(p => num(p.relacao) >= 70);
      lista.sort((a, b) => num(b.relacao) - num(a.relacao));
      cl.innerHTML = lista.length ? lista.map(p =>
        '<div class="country-row' + (UI.pais === p.id ? ' selected' : '') + '" data-pais="' + esc(p.id) + '">' +
        '<span class="flag">' + esc(p.bandeira || '🏳️') + '</span>' +
        '<div><b>' + esc(p.nome) + '</b><small>' + esc(p.regiao || '') + ' • ' + esc(p.ideologia || '') + '</small></div>' +
        barra(p.relacao) +
        '<span class="tag ' + (num(p.relacao) > 70 ? 'tag--good' : num(p.relacao) > 45 ? 'tag--mid' : num(p.relacao) > 25 ? 'tag--warn' : 'tag--crit') + '">' + F.int(p.relacao) + '/100</span>' +
        '<button class="btn-mini btn-mini--xs" data-pais-abrir="' + esc(p.id) + '">Dossiê</button></div>').join('') : vazio('Nenhum país corresponde ao filtro.');
    }

    const cd = $('#country-dossier');
    if (cd) {
      const p = (E.paises || []).filter(x => x.id === UI.pais)[0];
      if (!p) cd.innerHTML = '<p class="muted">Selecione um país para abrir o dossiê: relação, comércio, ideologia do governo, capacidades militares, tratados e ações diplomáticas disponíveis.</p>';
      else {
        const acordos = (E.acordos || []).filter(a => a.pais === p.id);
        cd.innerHTML =
          '<div class="cd-hero"><span class="cd-flag">' + esc(p.bandeira || '🏳️') + '</span><div><b>' + esc(p.nome) + '</b>' +
          '<small>' + esc(p.regiao || '') + ' • ' + esc(p.ideologia || '') + '</small></div></div>' +
          '<div class="insp-kpis">' +
          kpi('Relação bilateral', '<span style="color:' + corValor(p.relacao) + '">' + F.int(p.relacao) + '/100</span>') +
          kpi('PIB', 'US$ ' + F.d1(p.pibTri) + ' tri') +
          kpi('Poder militar', F.int(p.poderMilitar) + '/100') +
          kpi('Comércio mensal', 'US$ ' + F.d1(p.comercioMes) + ' bi') +
          kpi('Saldo', '<span style="color:' + (num(p.saldo) >= 0 ? COR.ok : COR.perigo) + '">US$ ' + F.d1(p.saldo) + ' bi</span>') +
          kpi('Blocos', (p.blocos || []).join(', ') || '—') +
          '</div>' +
          '<div class="insp-section"><h4>Interesses e dependências</h4>' +
          '<p class="muted" style="font-size:.79rem;">' + esc(p.interesses || '—') + '</p>' +
          '<p class="muted" style="font-size:.79rem;"><b style="color:var(--text-soft)">Dependência:</b> ' + esc(p.dependencia || '—') + '</p>' +
          '<p class="muted" style="font-size:.79rem;">' + esc(p.desc || '') + '</p></div>' +
          '<div class="insp-section"><h4>Acordos vigentes</h4>' +
          (acordos.length ? '<div style="display:flex;gap:5px;flex-wrap:wrap;">' + acordos.map(a => pill(a.titulo || a.tipo, 'pos')).join('') + '</div>' : '<p class="muted">Nenhum acordo ativo.</p>') + '</div>' +
          '<div class="cd-actions">' +
          '<button class="btn-mini" data-diplo-acao-pais="melhorar:' + esc(p.id) + '">🤝 Melhorar relação (15 CP)</button>' +
          '<button class="btn-mini" data-diplo-acao-pais="acordo:' + esc(p.id) + '">📦 Assinar acordo</button>' +
          '<button class="btn-mini" data-diplo-acao-pais="espionar:' + esc(p.id) + '">🕵 Operação de inteligência</button>' +
          '<button class="btn-mini btn-mini--danger" data-diplo-acao-pais="sancoes:' + esc(p.id) + '">🚫 Impor sanções</button>' +
          '<button class="btn-mini btn-mini--danger" data-diplo-acao-pais="guerra:' + esc(p.id) + '">⚔ Declarar guerra</button>' +
          '</div>';
      }
    }

    // vizinhos
    $$('.nb-card').forEach(card => {
      const btn = card.querySelector('[data-diplo]');
      if (!btn) return;
      const iso = btn.getAttribute('data-diplo');
      const p = (E.paises || []).filter(x => x.id === iso)[0];
      if (!p) return;
      const bar = card.querySelector('.bar i');
      if (bar) { bar.style.width = clamp(num(p.relacao), 0, 100) + '%'; bar.className = num(p.relacao) > 65 ? 'bar-good' : num(p.relacao) > 45 ? '' : num(p.relacao) > 28 ? 'bar-warn' : 'bar-bad'; }
      const st = card.querySelector('.nb-status');
      if (st) {
        const r = num(p.relacao);
        st.textContent = r > 70 ? 'Aliado estável' : r > 50 ? 'Cordiais' : r > 35 ? 'Tensão moderada' : 'Alta tensão';
        st.className = 'nb-status ' + (r > 70 ? 'nb-good' : r > 50 ? 'nb-mid' : r > 35 ? 'nb-warn' : 'nb-crit');
      }
      const sm = card.querySelector('small');
      if (sm) sm.textContent = 'Relação ' + F.int(p.relacao) + ' • Comércio US$ ' + F.d1(p.comercioMes) + ' bi';
      card.setAttribute('data-pais-card', iso);
    });

    // blocos
    $$('.bloco-card').forEach(card => {
      const id = card.getAttribute('data-bloco');
      const b = (E.blocos || []).filter(x => x.id === id || x.id === id.replace('_acordo', ''))[0];
      if (!b) return;
      const stats = card.querySelector('.bl-stats');
      if (stats) {
        const itens = [];
        if (b.status) itens.push('Status: <b>' + esc(b.status) + '</b>');
        if (b.coesao != null) itens.push('Coesão: <b>' + F.int(b.coesao) + '</b>');
        if (b.progresso != null) itens.push('Progresso: <b>' + F.int(b.progresso) + '%</b>');
        if (b.progressoRatificacao != null) itens.push('Ratificação: <b>' + F.int(b.progressoRatificacao) + '%</b>');
        if (b.apoioReforma != null) itens.push('Apoio à reforma: <b>' + F.int(b.apoioReforma) + '%</b>');
        if (b.atrito != null) itens.push('Atrito: <b>' + esc(b.atrito) + '</b>');
        stats.innerHTML = itens.map(i => '<span>' + i + '</span>').join('');
      }
    });

    // acordos
    const tbA = $('#tbody-acordos');
    if (tbA) {
      const lista = E.acordos || [];
      tbA.innerHTML = lista.length ? lista.map((a, i) => {
        const t = listaParaLista(D.acordosTemplate).filter(x => x.id === a.tipo)[0] || { nome: a.tipo };
        const p = (E.paises || []).filter(x => x.id === a.pais)[0] || { nome: a.nome || a.pais, bandeira: '🏳️' };
        return '<tr><td>' + esc(a.titulo || t.nome || a.tipo) + '</td><td>' + esc(p.bandeira || '') + ' ' + esc(p.nome || a.pais) + '</td>' +
          '<td><small>' + esc(a.tipo) + '</small></td><td><small>' + esc(Object.keys(a.beneficios || {}).map(k => k + ' ' + a.beneficios[k]).join(', ') || '—') + '</small></td>' +
          '<td><small>turno ' + F.int(a.assinatura) + '</small></td>' +
          '<td><button class="btn-mini btn-mini--xs btn-mini--danger" data-acordo-romper="' + i + '">Denunciar</button></td></tr>';
      }).join('') : '<tr><td colspan="6" class="muted">Nenhum acordo assinado. Use a aba Mundo → dossiê do país para negociar.</td></tr>';
    }

    // crises
    const crl = $('#crisis-list');
    if (crl) {
      crl.innerHTML = (E.crises || []).map(c =>
        '<div class="crisis-card"><b>' + esc(c.nome) + '</b><span>' + esc((c.atores || []).join(' × ') || 'Global') + '</span>' +
        barra(c.tensao, num(c.tensao) > 70 ? 'bar-bad' : num(c.tensao) > 45 ? 'bar-warn' : 'bar-good') +
        '<small>Tensão ' + F.int(c.tensao) + '/100 • escalada ' + F.int(num(c.escalada) * 100) + '%' + (c.deflagrada ? ' • <b style="color:#fca5a5">CRÍTICA</b>' : '') + '</small>' +
        '<div class="crisis-actions">' + (c.opcoes || []).map(o => '<button class="btn-mini btn-mini--xs" data-crise-acao="' + esc(c.id) + ':' + esc(o) + '">' + esc(rotuloCrise(o)) + '</button>').join('') + '</div></div>'
      ).join('') || vazio('Nenhuma crise internacional ativa.');
    }

    // espionagem
    const oe = $('#op-espionagem');
    if (oe) {
      const ops = listaParaLista(D.operacoesEspionagem);
      oe.innerHTML = ops.map(o =>
        '<button class="op-card' + (o.id === 'golpe' ? ' op-card--danger' : '') + '" data-op-esp="' + esc(o.id) + '"><b>' + esc(o.nome) + '</b><small>' + esc(o.desc) +
        ' • ' + F.int(o.custoIntel) + ' Intel • ' + F.int(o.meses) + ' meses • sucesso ' + F.int(num(o.sucesso) * 100) + '%</small></button>').join('');
    }
    const lo = $('#lista-operacoes');
    if (lo) {
      const ativas = (E.operacoesEspionagem || []).concat((E.operacoesAtivasAbin || []).map(o => Object.assign({ alvoNome: 'interno' }, o)));
      lo.innerHTML = ativas.length ? ativas.map(o =>
        '<li class="proj-item"><span>' + esc(o.nome) + (o.alvoNome ? ' → ' + esc(o.alvoNome) : '') + '</span>' +
        barra(clamp((1 - (num(o.mesesRestantes || o.restantes || 1) / 6)) * 100, 5, 100)) +
        '<b>' + F.int(o.mesesRestantes != null ? o.mesesRestantes : o.restantes) + ' m</b></li>').join('') : '<li class="muted">Nenhuma operação ativa.</li>';
    }

    // posicionamento externo
    $$('input[name="diplo"]').forEach(r => {
      r.checked = r.value === (E.diretrizExterna || 'multilateral');
      const card = r.closest('.radio-card'); if (card) card.classList.toggle('selected', r.checked);
    });
    $$('input[name="alerta"]').forEach(r => {
      r.checked = r.value === (E.nivelAlerta || 'normal');
      const card = r.closest('.radio-card'); if (card) card.classList.toggle('selected', r.checked);
    });
  }

  function rotuloCrise(o) {
    const mapa = {
      mediar: '🕊 Mediar', 'reforcar': '🪖 Reforçar fronteira', 'ignorar': '🙈 Ignorar',
      'alinhado-eua': '🇺🇸 Alinhar aos EUA', 'alinhado-china': '🇨🇳 Alinhar à China', neutro: '⚖ Neutro',
      aproveitar: '📈 Aproveitar janela', sancoes: '🚫 Sanções', 'liderar-missao': '🎖 Liderar missão',
      contribuir: '🤝 Contribuir', condenar: '📢 Condenar', 'neutro': '⚖ Neutro'
    };
    return mapa[o] || o;
  }

  /* ===================================================================
     14) DIÁRIO
  =================================================================== */
  function renderDiario() {
    const E = window.Estado;
    const ul = $('#gov-log');
    if (!ul) return;
    const filtro = ($('#diario-filtro') || {}).value || 'todos';
    const busca = (($('#diario-busca') || {}).value || '').toLowerCase();
    let logs = (E.logs || []).slice();
    if (filtro !== 'todos') logs = logs.filter(l => (l.categoria || 'geral') === filtro);
    if (busca) logs = logs.filter(l => String(l.texto).toLowerCase().indexOf(busca) !== -1);
    ul.innerHTML = logs.length ? logs.slice(0, 120).map(l =>
      '<li class="cat-' + esc(l.categoria || 'geral') + '" data-cat="' + esc(l.categoria || 'geral') + '">' +
      '<span class="log-date">' + esc(l.data || dataExtenso(l.mes, l.ano)) + ' • turno ' + F.int(l.turno) + ' • ' + esc(l.categoria || 'geral') + '</span>' +
      esc(l.texto) + '</li>').join('') : '<li class="muted">Nenhum registro para este filtro.</li>';

    const hl = $('#headline-list');
    if (hl) {
      const tags = { economia: 'hl-tag--econ', politica: 'hl-tag--pol', seguranca: 'hl-tag--seg', social: 'hl-tag--soc', international: 'hl-tag--int' };
      const nomes = { economia: 'Economia', politica: 'Política', seguranca: 'Segurança', social: 'Sociedade', international: 'Internacional' };
      const lista = E.manchetes || [];
      hl.innerHTML = lista.length ? lista.map(m => {
        const chave = String(m.tag || '').replace('_pos', '').replace('_neg', '');
        return '<article class="headline"><span class="hl-tag ' + (tags[chave] || 'hl-tag--pol') + '">' + esc(nomes[chave] || 'Geral') + '</span>' +
          '<h4>' + esc(m.texto) + '</h4><p class="muted">' + esc(dataExtenso(E.mes, E.ano)) + ' • redação de Brasília</p></article>';
      }).join('') : '<p class="muted">Sem manchetes neste mês.</p>';
    }

    // timeline
    const tl = $('#timeline-mandato');
    if (tl) {
      $$('.tl-item', tl).forEach((item, i) => {
        const alvos = [1, 22, 34, 58];
        item.classList.remove('tl-item--now', 'tl-item--past');
        if (E.turno > alvos[i]) item.classList.add('tl-item--past');
        else if (E.turno >= alvos[i] - 2) item.classList.add('tl-item--now');
      });
    }
  }

  /* ===================================================================
     15) MODAIS
  =================================================================== */
  function abrirModalEvento(ev) {
    const wrap = document.getElementById('modal-evento');
    const card = document.getElementById('evento-card-content');
    if (!wrap || !card) return;
    const severidade = ev.severidade || 'atencao';
    card.className = 'evento-card sev-' + severidade;
    card.setAttribute('data-sev', severidade);
    $('#evento-tag', card).textContent = (severidade === 'critica' ? 'CRISE CRÍTICA' : severidade === 'grave' ? 'URGENTE' : severidade === 'info' ? 'INFORMATIVO' : 'DECISÃO');
    $('#evento-titulo', card).textContent = ev.titulo || 'Evento';
    $('#evento-data', card).textContent = (M() ? M().dataExtenso() : '') + ' • turno ' + (E().turno || 1) + ' • ' + (ev.categoria || 'geral');
    $('#evento-body', card).innerHTML = '<p>' + esc(ev.desc || '') + '</p>';

    // preview de efeitos da 1ª opção
    const prev = $('#evento-preview', card);
    if (prev) {
      const op0 = (ev.opcoes || [])[0] || {};
      const ef = op0.efeito || {};
      prev.innerHTML = Object.keys(ef).slice(0, 8).map(k => pill(k + ': ' + (typeof ef[k] === 'object' ? JSON.stringify(ef[k]) : ef[k]), typeof ef[k] === 'number' && ef[k] < 0 ? 'neg' : 'pos')).join('');
    }
    const opts = $('#evento-options', card);
    if (opts) {
      opts.innerHTML = (ev.opcoes || []).map((o, i) => {
        const chips = Object.keys(o.efeito || {}).slice(0, 5).map(k => {
          const v = o.efeito[k];
          return '<small>' + esc(k) + ': ' + (typeof v === 'object' ? JSON.stringify(v) : v) + '</small>';
        }).join(' ');
        return '<button class="evento-option" data-evento-opcao="' + i + '" data-evento-id="' + esc(ev.id) + '">' + esc(o.texto) + chips + '</button>';
      }).join('');
    }
    const foot = $('#evento-foot', card);
    if (foot) foot.innerHTML = ev.pausarJogo ? '<span class="muted" style="color:#fca5a5">⚠ Evento crítico: o jogo está pausado até uma decisão.</span>' : '<span class="muted">Você pode decidir depois — o assunto fica na Central de Alertas (tecla N).</span>';
    wrap.style.display = 'flex';
    UI.eventoBloqueante = !!ev.pausarJogo;
    renderHUD();
  }

  function fecharModalEvento() {
    const wrap = document.getElementById('modal-evento');
    if (wrap) wrap.style.display = 'none';
    UI.eventoBloqueante = false;
    renderHUD();
  }

  function checarEventos() {
    const E = window.Estado;
    const lista = (M() && M().listaEventosPendentes) ? M().listaEventosPendentes() : [];
    if (!lista.length) { fecharModalEvento(); return; }
    const critico = lista.filter(e => e.pausarJogo)[0] || lista[0];
    abrirModalEvento(critico);
  }

  function abrirKPI(metrica) {
    const E = window.Estado;
    UI._kpiMetric = metrica;
    const dados = (M() && M().recalcularIndicadoresDerivados && E.causalMap) ? E.causalMap[metrica] : null;
    const kpiEl = $('.kpi[data-metric="' + metrica + '"]');
    const rotulo = kpiEl ? (kpiEl.querySelector('span') || {}).textContent : metrica;
    const valorAtual = kpiEl ? (kpiEl.querySelector('strong') || {}).textContent : '—';

    $('#kpi-modal-title').textContent = (dados && dados.titulo) || ('Decomposição — ' + rotulo);
    $('#kpi-modal-value').textContent = (dados && dados.valor) || valorAtual || '—';
    $('#kpi-modal-delta').textContent = (dados && dados.resumo) || '';

    const corpo = $('#kpi-modal-body');
    if (dados && dados.fatores && dados.fatores.length) {
      corpo.innerHTML = dados.fatores.map(f =>
        '<div class="kpi-factor" data-metric-link="' + esc(f.link || '') + '" ' + (f.link ? 'title="Clique para inspecionar ' + esc(f.link) + '"' : '') + '>' +
        '<div class="kf-head"><span>' + esc(f.nome) + '</span><b>' + esc(f.impacto) + '</b></div>' +
        '<small>' + esc(f.detalhe || '') + '</small></div>').join('');
    } else {
      corpo.innerHTML = '<p class="muted">Sem decomposição disponível para este indicador.</p>';
    }
    if (SB.openModal) SB.openModal('modal-kpi');
    setTimeout(() => renderGraficos(), 60);
  }

  function abrirModalGenerico(titulo, corpoHtml, rodapeHtml) {
    $('#modal-generico-titulo').textContent = titulo;
    $('#modal-generico-corpo').innerHTML = corpoHtml;
    const rod = $('#modal-generico-rodape');
    if (rod) rod.innerHTML = rodapeHtml || '<button class="btn-secondary" data-close-modal="modal-generico">FECHAR</button>';
    if (SB.openModal) SB.openModal('modal-generico');
  }

  function abrirTrocaMinistro(pasta) {
    const E = window.Estado;
    const D = DADOS();
    const cands = listaParaLista(D.candidatosMinistros).filter(c => c.pasta === pasta);
    const info = (D.esplanada || {})[pasta] || { nome: pasta };
    if (!cands.length) { toast('Nenhum candidato disponível para esta pasta.', 'aviso'); return; }
    const corpo =
      '<p class="muted" style="margin-bottom:12px;">Pasta: <b style="color:var(--br-yellow)">' + esc(info.nome || pasta) + '</b> — custo de 15 CP por nomeação. Competência alta melhora resultados; votos altos compram Congresso; risco de escândalo alto corrói a estabilidade.</p>' +
      '<div class="ministry-grid">' + cands.map(c =>
        '<div class="ministry-card" style="cursor:pointer" data-nomear="' + esc(pasta) + ':' + esc(c.id) + '">' +
        '<div class="mk-head"><span class="mk-icon">👤</span><b>' + esc(c.perfil) + '</b></div>' +
        '<div class="mk-holder">' + esc(c.nome) + '</div>' +
        '<div class="mk-bars">' +
        '<div><span>Competência</span>' + barra(c.competencia, 'bar-good') + '<b>' + c.competencia + '</b></div>' +
        '<div><span>Lealdade</span>' + barra(c.lealdade, 'bar-warn') + '<b>' + c.lealdade + '</b></div>' +
        '<div><span>Votos</span>' + barra(clamp(num(c.votosBonus) * 4, 0, 100), 'bar-purple') + '<b>+' + c.votosBonus + '</b></div>' +
        '<div><span>Risco ético</span>' + barra(c.riscoEscandalo, 'bar-bad') + '<b>' + c.riscoEscandalo + '</b></div>' +
        '</div><p class="muted" style="font-size:.74rem;margin-top:6px;">' + esc(c.desc) + '</p></div>').join('') + '</div>' +
      '<div class="insp-actions"><button class="btn-mini btn-mini--danger" data-nomear="' + esc(pasta) + ':null">🚪 Deixar a pasta vaga (perde votos)</button></div>';
    abrirModalGenerico('Nomeação Ministerial', corpo);
  }

  function abrirVotacao(leiId, comEmendas) {
    const E = window.Estado;
    const D = DADOS();
    const leis = listaParaLista(D.leis);
    const l = leis.filter(x => x.id === leiId)[0];
    if (!l) { toast('Projeto não encontrado.', 'erro'); return; }
    const emendas = comEmendas || 0;
    const sim = (M() && M().simularVotoLei) ? M().simularVotoLei(leiId, emendas) : null;
    if (!sim) { toast('Não foi possível simular a votação.', 'erro'); return; }

    const corpo =
      '<div style="text-align:center;margin-bottom:14px;">' +
      '<div style="font-family:var(--font-display);font-size:2.6rem;color:' + (sim.aprovada ? COR.ok : COR.perigo) + ';line-height:1;">' + (sim.aprovada ? 'APROVADA' : 'REJEITADA') + '</div>' +
      '<div style="font-family:var(--font-mono);font-size:.9rem;color:var(--text-muted);margin-top:6px;">' + sim.votosSim + ' votos SIM de ' + sim.totalCadeiras + ' (' + F.d1(num(sim.pctSim) * 100) + '%) • quórum exigido ' + F.int(num(sim.quorum) * 100) + '%</div>' +
      '</div>' +
      '<div class="ld-votes">' + sim.detalhesBancadas.map(b =>
        '<div class="ld-vote-row ' + (b.apoia ? 'pro' : 'con') + '"><span>' + esc(b.nome) + ' <small style="color:var(--text-dim)">(' + F.int(b.cadeiras) + ' cad.)</small></span>' +
        '<span style="font-family:var(--font-mono);font-size:.68rem;">id ' + b.scoreIdeologia + ' • grp ' + b.scoreGrupos + ' • art ' + b.scoreArticulacao + ' • pop ' + b.scorePopular + '</span>' +
        '<b style="color:' + (b.apoia ? COR.ok : COR.perigo) + '">' + (b.apoia ? 'SIM' : 'NÃO') + '</b></div>').join('') + '</div>' +
      '<div class="insp-section"><h4>Custo da votação</h4>' +
      linhaStat('Capital Político', '−' + F.int(l.custoCP) + ' CP', COR.perigo) +
      linhaStat('Emendas liberadas', emendas > 0 ? '−' + F.bi1(emendas * 1.5) : 'nenhuma', COR.perigo) +
      (sim.aprovada ? linhaStat('Resultado', 'Lei sancionada e efeitos aplicados', COR.ok) : linhaStat('Resultado', 'Rejeição: +6 de desgaste político', COR.perigo)) +
      '</div>' +
      (!sim.aprovada ? '<div class="insp-actions">' +
        '<button class="btn-mini" data-votar-emenda="' + esc(leiId) + ':' + (emendas + 2) + '">💰 Liberar +R$ 2 bi em emendas e revotar</button>' +
        '<button class="btn-mini" data-votar-emenda="' + esc(leiId) + ':' + (emendas + 5) + '">💰 Liberar +R$ 5 bi em emendas e revotar</button>' +
        '</div>' : '');

    abrirModalGenerico('Votação: ' + l.nome, corpo,
      '<button class="btn-ghost" data-close-modal="modal-generico">FECHAR</button>' +
      '<button class="btn-primary" data-votar-confirmar="' + esc(leiId) + ':' + emendas + '">' + (sim.aprovada ? 'SANCIONAR LEI' : 'REGISTRAR DERROTA') + '</button>');
  }

  function abrirDossiePop(grupoId) {
    const E = window.Estado;
    const p = (E.populacao || {})[grupoId];
    if (!p) return;
    const D = DADOS();
    const demandas = (D.demandasEstratos || {})[grupoId] || [];
    abrirModalGenerico(p.nome,
      '<div class="insp-kpis">' +
      kpi('Parcela da população', F.int(p.popNacional) + '%') +
      kpi('Renda média', 'R$ ' + F.int(p.rendaAtual)) +
      kpi('Renda base', 'R$ ' + F.int(p.rendaBase)) +
      kpi('Padrão de vida', F.int(p.padraoVida) + '/100') +
      kpi('Satisfação', '<span style="color:' + corValor(p.satisfacao) + '">' + F.int(p.satisfacao) + '%</span>') +
      kpi('Radicalização', '<span style="color:' + (num(p.radicalizacao) > 45 ? COR.perigo : '') + '">' + F.int(p.radicalizacao) + '%</span>') +
      kpi('Poder político', '×' + F.d1(p.poderPolitico || 1)) +
      kpi('Qualificação', esc(p.qualificacao || '—')) +
      '</div>' +
      '<div class="insp-section"><h4>Demanda central</h4><p class="muted">“' + esc(p.demanda) + '”</p></div>' +
      '<div class="insp-section"><h4>Grupo de interesse</h4><p class="muted">' + esc(p.grupoInteresse || '—') + '</p></div>' +
      '<div class="insp-section"><h4>Demandas estruturais</h4>' +
      (demandas.length ? demandas.map(d => {
        const atendida = (M() && M().demandaAtendida) ? M().demandaAtendida(d.gatilho || {}) : false;
        return '<div class="stat-row"><span class="label">' + esc(d.nome) + '</span><span class="value" style="color:' + (atendida ? COR.ok : COR.perigo) + '">' + (atendida ? 'ATENDIDA' : 'PENDENTE') + '</span></div>';
      }).join('') : '<p class="muted">Sem demandas catalogadas.</p>') + '</div>' +
      '<div class="insp-section"><h4>Sensibilidades</h4>' +
      linhaStat('Sensibilidade à inflação', '×' + F.d2(p.sensibilidadeInflacao || 1)) +
      linhaStat('Sensibilidade ao desemprego', '×' + F.d2(p.sensibilidadeDesemprego || 1)) +
      linhaStat('Elasticidade-renda', '×' + F.d2(p.elasticidadeRenda || 1)) +
      linhaStat('Tendência de voto', F.d1(p.votoTendencia || 0)) + '</div>');
  }

  function abrirDossieMovimento(id) {
    const E = window.Estado;
    const m = (E.movimentos || []).filter(x => x.id === id)[0];
    if (!m) return;
    abrirModalGenerico(m.nome,
      '<div class="insp-kpis">' + kpi('Tamanho', F.int(m.tamanho) + '/100') + kpi('Radicalização', F.int(m.radicalizacao) + '%') +
      kpi('Chance de mobilização', F.int(num(m.probMobilizacao) * 100) + '%') + kpi('Capacidade de greve', F.int(num(m.capacidadeGreve) * 100) + '%') +
      kpi('Alinhamento', esc(m.alinhamento || '—')) + kpi('Sigla', esc(m.sigla || '—')) + '</div>' +
      '<div class="insp-section"><h4>Pautas</h4><div style="display:flex;gap:6px;flex-wrap:wrap;">' + (m.pautas || []).map(p => pill(p, 'neu')).join('') + '</div></div>' +
      '<p class="muted" style="margin-top:12px;">' + esc(m.desc || '') + '</p>' +
      '<div class="insp-actions">' +
      '<button class="btn-mini" data-movimento-negociar="' + esc(m.id) + '">🤝 Abrir mesa de negociação (−12 CP)</button>' +
      '<button class="btn-mini" data-movimento-atender="' + esc(m.id) + '">💰 Atender pauta principal (−R$ 6 bi)</button>' +
      '<button class="btn-mini btn-mini--danger" data-movimento-reprimir2="' + esc(m.id) + '">🚔 Repreender com força policial</button>' +
      '</div>');
  }

  function abrirDossiePais(iso) {
    UI.pais = iso;
    renderDiplomacia();
    trocarSubPorId('dip-mundo');
    toast('Dossiê de ' + ((E().paises || []).filter(p => p.id === iso)[0] || {}).nome + ' aberto na aba Diplomacia.', 'info');
  }

  function abrirAcordos(iso) {
    const E = window.Estado;
    const D = DADOS();
    const p = (E.paises || []).filter(x => x.id === iso)[0];
    if (!p) { toast('Selecione um país primeiro.', 'aviso'); return; }
    const templates = listaParaLista(D.acordosTemplate);
    abrirModalGenerico('Acordos com ' + p.nome,
      '<p class="muted" style="margin-bottom:12px;">Relação atual: <b style="color:var(--br-yellow)">' + F.int(p.relacao) + '/100</b>. Cada acordo consome Capital Político e produz efeitos permanentes.</p>' +
      '<div class="tech-list">' + templates.map(t => {
        const tem = (E.acordos || []).some(a => a.pais === iso && a.tipo === t.id);
        const ok = num(p.relacao) >= num((t.requisitos || {}).relacaoMin);
        return '<div class="tech-item ' + (tem ? 'researched' : ok ? '' : 'locked') + '">' +
          '<div><b>' + esc(t.nome) + '</b><small>' + esc(t.desc) + ' • relação mínima ' + ((t.requisitos || {}).relacaoMin || 0) + '</small></div>' +
          '<span class="ti-cost">' + F.int(t.custoCP) + ' CP</span>' +
          (tem ? '<span class="tag tag--good">VIGENTE</span>' : '<button class="btn-mini btn-mini--xs" data-assinar-acordo="' + esc(iso) + ':' + esc(t.id) + '" ' + (ok ? '' : 'disabled') + '>Assinar</button>') +
          '</div>';
      }).join('') + '</div>');
  }

  function abrirFimDeJogo(fim) {
    const E = window.Estado;
    const wrap = document.getElementById('modal-fimdejogo');
    if (!wrap) return;
    const vitoria = ['reeleicao', 'vitoria_multipla', 'vitoria_guerra'].indexOf(fim.tipo) !== -1 || (E.vitorias || []).length > 0;
    wrap.className = 'modal-overlay ' + (vitoria ? 'vitoria' : 'derrota');
    const icones = {
      reeleicao: '🗳️', vitoria_multipla: '🏆', vitoria_guerra: '🎖️', impeachment: '⚖️', calote: '💸',
      ruptura: '🚨', derrota_guerra: '🏳️', renuncia: '🚪', colapso_social: '🔥', morte: '🕯️',
      derrota_eleitoral: '📉', segundo_turno: '🗳️', fim_mandato: '🏛️'
    };
    $('#gameover-emblem').textContent = icones[fim.tipo] || (vitoria ? '🏆' : '🏛️');
    $('#gameover-title').textContent = fim.titulo || (vitoria ? 'VITÓRIA' : 'FIM DO MANDATO');
    $('#gameover-subtitle').textContent = fim.motivo || '';
    $('#gameover-stats').innerHTML = [
      ['Turnos jogados', F.int(E.turno)], ['Aprovação final', F.d1(E.aprovacao) + '%'],
      ['PIB', F.bi(E.pib)], ['PIB per capita', 'US$ ' + F.int(E.pibPerCapitaUSD)],
      ['Dívida/PIB', F.d1(E.dividaPibPct) + '%'], ['Inflação', F.d1(E.inflacao) + '%'],
      ['Desemprego', F.d1(E.desemprego) + '%'], ['Pobreza', F.d1(E.pobreza) + '%'],
      ['Leis aprovadas', F.int((E.campanha || {}).leisAprovadas)], ['Focos concluídos', F.int((E.focosConcluidos || []).length)],
      ['Tecnologias', F.int((E.tecnologiasDesbloqueadas || []).length)], ['Obras entregues', F.int((E.campanha || {}).obrasEntregues)],
      ['Crises superadas', F.int((E.campanha || {}).crisesSuperadas)], ['Conquistas', F.int((E.conquistas || []).length) + '/24']
    ].map(x => '<div class="gs"><span>' + esc(x[0]) + '</span><b>' + x[1] + '</b></div>').join('');
    const D = DADOS();
    const vit = (E.vitorias || []).map(v => {
      const c = (D.condicoesVitoria || {})[v];
      return c ? '<span class="mod-pill mod-pill--pos">' + esc(c.icon + ' ' + c.nome) + '</span>' : '';
    }).join('');
    $('#gameover-verdict').innerHTML =
      '<b style="color:var(--br-yellow);font-family:var(--font-display);letter-spacing:.5px;">VEREDITO HISTÓRICO</b>' +
      '<p style="margin-top:6px;">' + esc(vereditoHistorico(E, fim)) + '</p>' +
      (vit ? '<div class="mod-list" style="margin-top:10px;">' + vit + '</div>' : '') +
      '<p class="muted" style="margin-top:10px;font-size:.74rem;">Semente ' + esc(E.seed) + ' • cenário ' + esc(E.cenario) + ' • dificuldade ' + esc(E.dificuldade) + '</p>';
    if (SB.openModal) SB.openModal('modal-fimdejogo');
  }

  function vereditoHistorico(E, fim) {
    const partes = [];
    partes.push('O governo ' + (E.presidente || {}).nome + ' (' + ((E.partido || {}).sigla || '') + ') encerrou-se em ' + (fim.data || '') + ' com ' + F.int(E.turno) + ' meses de mandato.');
    if (num(E.aprovacao) >= 60) partes.push('Saiu com alta popularidade, sustentada por emprego e renda em recuperação.');
    else if (num(E.aprovacao) >= 45) partes.push('Terminou com aprovação moderada, suficiente para disputar a sucessão.');
    else if (num(E.aprovacao) >= 30) partes.push('Encerrou desgastado, com a base social erosionada pela inflação e pela insegurança.');
    else partes.push('Terminou em profunda impopularidade, com protestos e desconfiança generalizada.');
    if (num(E.dividaPibPct) < 70) partes.push('Do ponto de vista fiscal, deixou a dívida em trajetória sustentável.');
    else if (num(E.dividaPibPct) > 90) partes.push('Deixou uma herança fiscal pesada, com dívida acima de 90% do PIB.');
    if (num(E.pobreza) < 15) partes.push('Reduziu a pobreza de forma estrutural — marca registrada da gestão.');
    if (num(E.desmatamentoKm2) < 8000) partes.push('Ficará lembrado também pela agenda ambiental e pela queda do desmatamento.');
    if ((E.vitorias || []).length >= 2) partes.push('Historiadores registram múltiplas vitórias estratégicas no mesmo mandato — feito raro.');
    if (fim.tipo === 'impeachment') partes.push('O desfecho, porém, foi a cassação do mandato pelo Congresso Nacional.');
    if (fim.tipo === 'calote') partes.push('O desfecho foi a moratória: o país perdeu o acesso aos mercados por anos.');
    if (fim.tipo === 'ruptura') partes.push('O desfecho foi a ruptura da ordem constitucional.');
    return partes.join(' ');
  }

  function abrirConquista(c) {
    const wrap = document.getElementById('modal-achievement');
    if (!wrap) return;
    $('#ach-icon').textContent = c.icon || '🏆';
    $('#ach-title').textContent = c.nome || 'Conquista desbloqueada';
    $('#ach-desc').textContent = c.desc || '';
    wrap.style.display = 'block';
    clearTimeout(UI._achTimer);
    UI._achTimer = setTimeout(() => { wrap.style.display = 'none'; }, 5200);
  }

  /* ===================================================================
     16) RENDERIZAÇÃO PRINCIPAL
  =================================================================== */
  function renderTudo() {
    if (!motorPronto()) return;
    try {
      renderHUD();
      renderTicker();
      renderTelemetria();
      renderDrawerAlertas();
      renderGabineteDrawer();
      renderMapa();
      if (UI.uf) renderInspector(UI.uf);
      renderAbaAtual(true);
      if (M() && M().recalcularIndicadoresDerivados) M().recalcularIndicadoresDerivados();
    } catch (erro) {
      if (typeof console !== 'undefined') console.error('[SOBERANIA UI] falha ao renderizar:', erro);
      toast('Falha na renderização de um painel (detalhes no console).', 'erro', 6000);
    }
  }

  function renderAbaAtual(forcar) {
    if (!motorPronto()) return;
    const aba = UI.aba;
    if (!forcar && !UI.dirty[aba] && !UI.dirty.all) return;
    UI.dirty = {};
    switch (aba) {
      case 'tab-mapa': renderMapa(); if (UI.uf) renderInspector(UI.uf); break;
      case 'tab-economia': renderEconomia(); renderGraficos(); break;
      case 'tab-sociedade': renderSociedade(); renderGraficos(); break;
      case 'tab-congresso': renderCongresso(); break;
      case 'tab-focos': renderFocos(); break;
      case 'tab-defesa': renderDefesa(); break;
      case 'tab-diplo': renderDiplomacia(); break;
      case 'tab-diario': renderDiario(); break;
    }
  }

  function trocarSubPorId(subId) {
    const btn = $('.subnav-btn[data-sub="' + subId + '"]');
    if (btn) btn.click();
  }

  /* ===================================================================
     17) AÇÕES — ponte entre DOM e Motor
  =================================================================== */
  function agir(fn, args, opts) {
    if (!M()) { toast('Motor não carregado.', 'erro'); return null; }
    let res;
    try { res = fn.apply(M(), args || []); }
    catch (e) {
      if (typeof console !== 'undefined') console.error('[SOBERANIA]', e);
      toast('Erro ao executar a ação: ' + (e.message || e), 'erro', 6000);
      return null;
    }
    if (res && res.msg) toast(res.msg, res.sucesso ? 'sucesso' : (opts && opts.silencioso ? 'info' : 'aviso'), res.sucesso ? 3600 : 5200);
    if (res && res.sucesso !== false) {
      marcarSujo();
      renderTudo();
      salvarSilencioso();
    } else if (res) {
      renderHUD();
    }
    return res;
  }

  function salvarSilencioso() {
    if (!M() || !M().salvar) return;
    const s = (SB.settings || {}).autosave !== false;
    if (!s) return;
    try {
      M().salvar(true);
      const d = new Date();
      UI.ultimoSave = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
      const st = document.getElementById('save-status');
      if (st) { st.textContent = '💾 salvo ' + UI.ultimoSave; st.className = 'save-status saved'; }
      const sbt = document.getElementById('sb-autosave-time');
      if (sbt) sbt.textContent = UI.ultimoSave;
    } catch (e) {}
  }

  function avancarTurno() {
    if (!M()) return;
    const E = window.Estado;
    if (E.fimDeJogo) { toast('A campanha terminou. Reinicie para jogar novamente.', 'aviso'); return; }
    if (UI.eventoBloqueante) { toast('Há um evento crítico aguardando decisão.', 'aviso'); checarEventos(); return; }

    const btn = document.getElementById('btn-next-turn');
    if (btn) { btn.classList.add('btn-turn--busy'); btn.disabled = true; }
    const st = document.getElementById('save-status');
    if (st) { st.textContent = '⏳ simulando…'; st.className = 'save-status saving'; }

    // microtask para o navegador pintar o estado "simulando"
    setTimeout(() => {
      const antes = { aprovacao: num(E.aprovacao), caixa: num(E.tesouro), infl: num(E.inflacao) };
      try { M().avancarTurno(); } catch (e) {
        if (typeof console !== 'undefined') console.error('[SOBERANIA] erro no turno:', e);
        toast('Erro na simulação do turno (veja o console).', 'erro', 7000);
      }
      if (btn) { btn.classList.remove('btn-turn--busy'); btn.disabled = false; }
      marcarSujo();
      renderTudo();
      salvarSilencioso();
      checarEventos();
      // resumo rápido do turno
      const dApr = num(E.aprovacao) - antes.aprovacao;
      const dCaixa = num(E.tesouro) - antes.caixa;
      if (Math.abs(dCaixa) > 8) toast('Caixa ' + (dCaixa >= 0 ? '+' : '−') + 'R$ ' + F.d1(Math.abs(dCaixa)) + ' bi neste mês.', dCaixa >= 0 ? 'sucesso' : 'aviso', 3200);
      if (dApr <= -3) toast('Aprovação caiu ' + F.d1(Math.abs(dApr)) + ' p.p. neste mês.', 'aviso', 3600);
      if (E.fimDeJogo) abrirFimDeJogo(E.fimDeJogo);
    }, 20);
  }

  function aplicarVelocidade(modo) {
    UI.velocidade = modo;
    if (M() && window.SB_setSpeed && M().E) window.Estado.velocidade = modo;
    clearInterval(UI.autoTimer);
    UI.autoTimer = null;
    const auto = (SB.settings || {}).autoadvance;
    if (modo === 'fast') {
      UI.autoTimer = setInterval(() => { if (!UI.eventoBloqueante && !E().fimDeJogo) avancarTurno(); }, 1100);
      toast('Simulação acelerada: turnos automáticos a cada 1,1 s.', 'info', 2600);
    } else if (modo === 'normal' && auto) {
      UI.autoTimer = setInterval(() => { if (!UI.eventoBloqueante && !E().fimDeJogo) avancarTurno(); }, 5200);
    } else if (modo === 'pause') {
      toast('Simulação pausada.', 'info', 1800);
    }
  }

  /* ===================================================================
     18) HOOKS GLOBAIS (sobrescrevem os defaults do motor.js)
  =================================================================== */
  window.SB_iniciarCampanha = function (perfil) {
    if (!M()) { toast('motor.js não carregado — impossível iniciar a campanha.', 'erro', 8000); return null; }
    try { M().iniciar(perfil); } catch (e) {
      if (typeof console !== 'undefined') console.error('[SOBERANIA] erro ao iniciar:', e);
      toast('Erro ao inicializar a campanha: ' + (e.message || e), 'erro', 8000);
      return null;
    }
    const setup = document.getElementById('screen-setup');
    const game = document.getElementById('screen-game');
    if (setup) setup.classList.remove('active');
    if (game) game.classList.add('active');
    window.scrollTo(0, 0);
    UI.uf = null; UI.cadeia = null; UI.lei = null; UI.pais = null;
    marcarSujo();
    renderTudo();
    salvarSilencioso();
    checarEventos();
    toast('Posse realizada. Bom mandato, Presidente ' + ((window.Estado.presidente || {}).nome || '') + '.', 'sucesso', 5200);
    if (!(window.Estado.regras || {}).ironman && SB.iniciarTutorial) setTimeout(() => SB.iniciarTutorial(), 900);
    return window.Estado;
  };

  window.SB_avancarTurno = avancarTurno;
  window.SB_setSpeed = aplicarVelocidade;
  window.SB_salvar = function () {
    if (!M() || !M().salvar) return false;
    const ok = M().salvar(false);
    if (ok) {
      const d = new Date();
      UI.ultimoSave = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
      toast('Mandato salvo neste navegador (' + UI.ultimoSave + ').', 'sucesso', 2800);
      const st = document.getElementById('save-status');
      if (st) { st.textContent = '💾 salvo ' + UI.ultimoSave; st.className = 'save-status saved'; }
    } else toast('Não foi possível salvar (armazenamento bloqueado?).', 'erro');
    return ok;
  };
  window.SB_carregarSave = function () {
    if (!M() || !M().carregar) return false;
    const ok = M().carregar();
    if (!ok) { toast('Save inválido ou inexistente.', 'erro'); return false; }
    const setup = document.getElementById('screen-setup');
    const game = document.getElementById('screen-game');
    if (setup) setup.classList.remove('active');
    if (game) game.classList.add('active');
    marcarSujo();
    renderTudo();
    checarEventos();
    toast('Mandato restaurado: ' + dataExtenso(window.Estado.mes, window.Estado.ano) + ' • turno ' + window.Estado.turno + '.', 'sucesso', 4200);
    if (window.Estado.fimDeJogo) abrirFimDeJogo(window.Estado.fimDeJogo);
    return true;
  };
  window.SB_inspecionarMetrica = function (metrica) {
    if (M() && M().recalcularIndicadoresDerivados) { try { M().recalcularIndicadoresDerivados(); } catch (e) {} }
    abrirKPI(metrica);
    return (window.Estado.causalMap || {})[metrica] || null;
  };
  window.SB_selecionarUF = function (uf) {
    UI.uf = uf;
    UI.provinciaAlvo = null;
    renderInspector(uf);
    return (M() && M().resumoUF) ? M().resumoUF(uf) : null;
  };
  window.SB_renderModifiers = function () {
    const lista = (M() && M().modificadoresAtivos) ? M().modificadoresAtivos() : [];
    if (!lista.length) return '<p class="muted">Nenhum modificador ativo.</p>';
    const grupos = {};
    lista.forEach(m => { grupos[m.origem || '—'] = grupos[m.origem || '—'] || []; grupos[m.origem || '—'].push(m); });
    return Object.keys(grupos).map(g =>
      '<div class="insp-section"><h4>' + esc(g) + ' (' + grupos[g].length + ')</h4><div class="mod-list">' +
      grupos[g].map(m => {
        const efeitos = Object.keys(m.efeitos || {}).slice(0, 5).map(k => k + ' ' + m.efeitos[k]).join(' • ');
        return '<span class="mod-pill mod-pill--neu" title="' + esc(efeitos) + '">' + esc(m.nome) + (m.turnos > 0 ? ' ⏳' + m.turnos : '') + '</span>';
      }).join('') + '</div></div>').join('');
  };
  // compatibilidade com ui.js v7 (código legado que possa existir)
  window.atualizarTUDO = renderTudo;
  window.iniciarTelaJogo = function () { window.SB_iniciarCampanha(window.SB && window.SB.perfilSetup ? window.SB.perfilSetup : {}); };
  window.renderizarMapa = renderMapa;
  window.construirProv = function (provId, tipo) {
    const res = M() ? (tipo === 'civil' || tipo === 'militar' || tipo === 'infra' || tipo === 'energia' ? M().construirProvincia(provId, tipo) : M().construir(provId, tipo)) : { sucesso: false, msg: 'Motor ausente.' };
    toast(res.msg, res.sucesso ? 'sucesso' : 'aviso');
    if (res.sucesso) { marcarSujo(); renderTudo(); salvarSilencioso(); }
  };

  /* ===================================================================
     19) ROTEADOR DE CLIQUES (delegação global)
  =================================================================== */
  function bindRouter() {
    document.addEventListener('click', function (ev) {
      const alvo = ev.target;
      if (!alvo || !alvo.closest) return;
      const btn = alvo.closest('button, [data-tab], [data-sub], .law-card, .chain-card, .country-row, .pop-card, .focus-node, .tel-alert, [data-prov], [data-pais-row], [data-estatal]');
      if (!btn) return;
      const E = window.Estado;

      /* ---- abas / sub-abas / painéis do inspetor ---- */
      const tab = btn.closest('.tab-btn[data-tab]');
      if (tab) { UI.aba = tab.getAttribute('data-tab'); setTimeout(() => renderAbaAtual(false), 30); return; }
      const sub = btn.closest('.subnav-btn[data-sub]');
      if (sub) {
        const id = sub.getAttribute('data-sub');
        const raiz = id.split('-')[0];
        UI.subs[{ econ: 'economia', soc: 'sociedade', con: 'congresso', def: 'defesa', dip: 'diplo' }[raiz] || raiz] = id;
        setTimeout(() => { renderAbaAtual(true); }, 30);
        return;
      }
      const inspTab = btn.closest('.insp-tab[data-insp]');
      if (inspTab) { UI.painelInspetor = inspTab.getAttribute('data-insp'); return; }

      /* ---- telemetria ---- */
      const tel = btn.closest('.tel-alert');
      if (tel) {
        const idx = parseInt(tel.getAttribute('data-alerta'), 10);
        const a = (E.alertasPreditivos || [])[idx];
        if (!a) return;
        if (a.metrica) abrirKPI(a.metrica);
        else abrirModalGenerico('Alerta', '<p>' + esc(a.texto) + '</p>' + (E.projecoes ? '<div class="insp-section"><h4>Projeções (' + E.projecoes.meses + ' meses)</h4>' +
          linhaStat('Caixa projetado', F.sinalBi(E.projecoes.caixa[E.projecoes.caixa.length - 1])) +
          linhaStat('Inflação projetada', F.d1(E.projecoes.inflacao[E.projecoes.inflacao.length - 1]) + '%') +
          linhaStat('Dívida/PIB projetada', F.d1(E.projecoes.dividaPib[E.projecoes.dividaPib.length - 1]) + '%') +
          linhaStat('Aprovação projetada', F.d1(E.projecoes.aprovacao[E.projecoes.aprovacao.length - 1]) + '%') + '</div>' : ''));
        return;
      }

      /* ---- KPI ---- */
      const kpiEl = btn.closest('.kpi-inspect');
      if (kpiEl) { abrirKPI(kpiEl.getAttribute('data-metric')); return; }

      /* ---- mapa: província ---- */
      const prov = btn.closest('[data-prov]');
      if (prov) {
        UI.provinciaAlvo = prov.getAttribute('data-prov');
        renderInspector(UI.uf);
        toast('Província selecionada: ' + UI.provinciaAlvo + '. Agora escolha a construção.', 'info', 2600);
        return;
      }

      /* ---- construção ---- */
      const build = btn.closest('[data-build]');
      if (build) {
        if (!UI.provinciaAlvo) { toast('Selecione antes uma província na aba Obras.', 'aviso'); return; }
        const tipo = build.getAttribute('data-build');
        const D = DADOS();
        const c = (D.construcoes || {})[tipo] || {};
        const disp = (M() && M().listaConstrucoesDisponiveis) ? M().listaConstrucoesDisponiveis(UI.provinciaAlvo).filter(x => x.id === tipo)[0] : null;
        const custo = disp ? disp.custo : c.custo;
        if (SB.confirm) {
          SB.confirm({
            title: 'Autorizar obra', okText: 'AUTORIZAR',
            text: c.nome + ' em ' + UI.provinciaAlvo + '. Entrada de 15% agora; o restante é desembolsado mês a mês durante a execução.',
            consequences: [
              { texto: 'Custo total: ' + F.bi1(custo), tipo: 'neg' },
              { texto: 'Prazo: ' + F.int(c.meses) + ' meses', tipo: 'neu' },
              { texto: Object.keys(c.efeitos || {}).map(k => k + ' ' + c.efeitos[k]).join(' • ') || 'sem efeitos', tipo: 'pos' }
            ],
            onOk: () => { agir(M().construir, [UI.provinciaAlvo, tipo]); }
          });
        } else agir(M().construir, [UI.provinciaAlvo, tipo]);
        return;
      }

      /* ---- ações de UF ---- */
      const ufAcao = btn.closest('[data-uf-action]');
      if (ufAcao && UI.uf) { agir(M().acaoUF, [UI.uf, ufAcao.getAttribute('data-uf-action')]); return; }

      /* ---- cadeias ---- */
      const cadeia = btn.closest('[data-cadeia]');
      if (cadeia) { UI.cadeia = cadeia.getAttribute('data-cadeia'); renderCadeias(); return; }
      const metodo = btn.closest('[data-metodo]');
      if (metodo) {
        const [setor, mid] = metodo.getAttribute('data-metodo').split(':');
        agir(M().trocarMetodoProducao, [setor, mid]);
        return;
      }
      const sortChain = btn.closest('#chain-sort');
      if (sortChain) return;

      /* ---- leis ---- */
      const leiCard = btn.closest('.law-card');
      const leiAcao = btn.closest('[data-lei-votar], [data-lei-emenda], [data-lei-mp], [data-lei-propor], [data-lei], [data-votar-emenda], [data-votar-confirmar], [data-lei-nova]');
      if (leiAcao) {
        if (leiAcao.hasAttribute('data-votar-confirmar')) {
          const [id, em] = leiAcao.getAttribute('data-votar-confirmar').split(':');
          if (SB.closeModal) SB.closeModal('modal-generico');
          agir(M().votarLei, [id, parseInt(em, 10) || 0]);
          return;
        }
        if (leiAcao.hasAttribute('data-votar-emenda')) {
          const [id, em] = leiAcao.getAttribute('data-votar-emenda').split(':');
          abrirVotacao(id, parseInt(em, 10) || 0);
          return;
        }
        if (leiAcao.hasAttribute('data-lei-votar')) { abrirVotacao(leiAcao.getAttribute('data-lei-votar'), 0); return; }
        if (leiAcao.hasAttribute('data-lei-emenda')) { abrirVotacao(leiAcao.getAttribute('data-lei-emenda'), 2); return; }
        if (leiAcao.hasAttribute('data-lei-mp')) { agir(M().editarMP, [leiAcao.getAttribute('data-lei-mp')]); return; }
        if (leiAcao.hasAttribute('data-lei-propor')) { agir(M().proporLei, [leiAcao.getAttribute('data-lei-propor')]); return; }
        const id = leiAcao.getAttribute('data-lei');
        if (id) { UI.lei = id; renderCongresso(); return; }
      }
      if (leiCard && !leiAcao) { UI.lei = leiCard.getAttribute('data-lei'); renderCongresso(); return; }

      /* ---- gabinete / ministros ---- */
      const trocar = btn.closest('[data-trocar]');
      if (trocar) { abrirTrocaMinistro(trocar.getAttribute('data-trocar')); return; }
      const nomear = btn.closest('[data-nomear]');
      if (nomear) {
        const [pasta, cid] = nomear.getAttribute('data-nomear').split(':');
        if (SB.closeModal) SB.closeModal('modal-generico');
        agir(M().nomearMinistro, [pasta, cid === 'null' ? null : cid]);
        renderDrawerGabinete();
        return;
      }
      const reforma = btn.closest('#btn-reforma-ministerial');
      if (reforma) { agir(M().reformaMinisterial, []); renderDrawerGabinete(); return; }

      /* ---- partidos / articulação ---- */
      const pNeg = btn.closest('[data-partido-negociar]');
      if (pNeg) { agir(M().negociarInstrumento, ['negociacao_direta']); return; }
      const pOf = btn.closest('[data-partido-oferecer]');
      if (pOf) {
        const sigla = pOf.getAttribute('data-partido-oferecer');
        abrirModalGenerico('Oferecer espaço a ' + sigla,
          '<p class="muted" style="margin-bottom:12px;">Escolha o instrumento de articulação. Quanto maior o ganho de apoio, maior o custo fiscal e o risco de escândalo.</p>' +
          '<div class="op-grid">' + listaParaLista((DADOS().congresso || {}).instrumentosArticulacao).map(i =>
            '<button class="op-card" data-instrumento="' + esc(i.id) + '"><b>' + esc(i.nome) + '</b><small>' + esc(i.desc) +
            ' • +' + F.int(i.ganhoApoio) + ' apoio • ' + (i.custoCaixa ? F.bi1(i.custoCaixa) : '') + (i.custoCP ? ' • ' + i.custoCP + ' CP' : '') +
            ' • risco ' + F.int(i.riscoEscandalo) + '</small></button>').join('') + '</div>');
        return;
      }
      const inst = btn.closest('[data-instrumento]');
      if (inst) { if (SB.closeModal) SB.closeModal('modal-generico'); agir(M().negociarInstrumento, [inst.getAttribute('data-instrumento')]); return; }
      const negBancada = btn.closest('[data-negociar]');
      if (negBancada) { agir(M().negociarInstrumento, ['negociacao_direta']); return; }

      /* ---- focos ---- */
      const focoBtn = btn.closest('[data-foco-iniciar]');
      if (focoBtn) { agir(M().iniciarFoco, [focoBtn.getAttribute('data-foco-iniciar')]); return; }
      const focoNode = btn.closest('.focus-node');
      if (focoNode && !focoBtn) {
        const id = focoNode.getAttribute('data-foco');
        const f = ((DADOS().focosNacionais) || {})[id] || {};
        abrirModalGenerico(f.nome || id,
          '<p class="muted">' + esc(f.desc || '') + '</p>' +
          '<div class="insp-kpis">' + kpi('Ramo', esc(f.ramo || '—')) + kpi('Duração', F.int(f.tempo) + ' meses') + kpi('Custo', F.int(f.custoCP) + ' CP') + '</div>' +
          '<div class="insp-section"><h4>Efeitos ao concluir</h4><div class="mod-list">' +
          Object.keys(f.efeito || {}).map(k => pill(k + ': ' + (typeof f.efeito[k] === 'object' ? JSON.stringify(f.efeito[k]) : f.efeito[k]), 'pos')).join('') + '</div></div>' +
          '<div class="insp-section"><h4>Pré-requisitos</h4><div class="mod-list">' +
          ((f.req || []).length ? (f.req || []).map(r => pill(((DADOS().focosNacionais || {})[r] || { nome: r }).nome, (window.Estado.focosConcluidos || []).indexOf(r) !== -1 ? 'pos' : 'neg')).join('') : '<span class="muted">Nenhum.</span>') + '</div></div>' +
          '<div class="insp-actions"><button class="btn-mini" data-foco-iniciar="' + esc(id) + '">🎯 Iniciar foco nacional</button></div>');
        return;
      }
      const faCancel = btn.closest('#fa-cancel');
      if (faCancel) { agir(M().cancelarFoco, []); return; }
      const faBoost = btn.closest('#fa-boost');
      if (faBoost) { agir(M().acelerarFoco, []); return; }
      const focoAuto = btn.closest('#btn-focus-auto');
      if (focoAuto) {
        const disp = (M() && M().arvoreFocos ? M().arvoreFocos() : []).filter(f => f.disponivel && !f.ativo);
        if (!disp.length) { toast('Nenhum foco disponível no momento.', 'aviso'); return; }
        const melhor = disp.sort((a, b) => num(a.custoCP) - num(b.custoCP))[0];
        agir(M().iniciarFoco, [melhor.id]);
        return;
      }

      /* ---- tecnologia ---- */
      const tech = btn.closest('[data-tech]');
      if (tech) { agir(M().iniciarPesquisa, [tech.getAttribute('data-tech')]); return; }
      const techC = btn.closest('[data-tech-cancelar]');
      if (techC) { agir(M().cancelarPesquisa, [techC.getAttribute('data-tech-cancelar')]); return; }

      /* ---- megaprojetos ---- */
      const mpAportar = btn.closest('[data-mp]');
      if (mpAportar) { agir(M().aportarMegaprojeto, [mpAportar.getAttribute('data-mp'), 3]); return; }
      const mpIniciar = btn.closest('[data-mp-iniciar]');
      if (mpIniciar) { agir(M().ativarMegaprojeto, [mpIniciar.getAttribute('data-mp-iniciar')]); return; }
      const mpPausar = btn.closest('[data-mp-pausar]');
      if (mpPausar) {
        const id = mpPausar.getAttribute('data-mp-pausar');
        const mp = (window.Estado.megaprojetos || []).filter(m => m.id === id)[0];
        if (mp) { mp.ativo = false; toast('Megaprojeto pausado.', 'info'); marcarSujo(); renderTudo(); }
        return;
      }

      /* ---- economia: ações ---- */
      const pacote = btn.closest('#btn-enviar-pacote-tributario');
      if (pacote) {
        const D2 = DADOS();
        const alterados = Object.keys(E.impostoDetalhado || {}).filter(k => Math.abs(num(E.impostoDetalhado[k]) - num(((D2.impostosDefinicoes || {})[k] || {}).base)) > 0.001);
        if (!alterados.length) { toast('Nenhuma alíquota alterada em relação à legislação vigente.', 'aviso'); return; }
        const leiId = alterados.some(k => ['dividendos', 'fortunas', 'consumo', 'carbono', 'digital'].indexOf(k) !== -1) ? 'lei_reforma_tributaria' : null;
        if (leiId) {
          const res = agir(M().proporLei, [leiId]);
          if (res && res.sucesso) abrirVotacao(leiId, 0);
        } else toast('Alterações infralegais aplicadas diretamente pelo Executivo.', 'sucesso');
        return;
      }
      const resetImp = btn.closest('#btn-reset-impostos');
      if (resetImp) {
        const D2 = DADOS();
        Object.keys(D2.impostosDefinicoes || {}).forEach(k => { E.impostoDetalhado[k] = D2.impostosDefinicoes[k].base; });
        toast('Alíquotas restauradas aos valores vigentes.', 'info');
        marcarSujo(); renderTudo();
        return;
      }
      const copom = btn.closest('#btn-copom-extra');
      if (copom) {
        if (num(E.capitalPolitico) < 8) { toast('Capital Político insuficiente (8 CP).', 'aviso'); return; }
        E.capitalPolitico -= 8;
        const alvo = clamp(num(E.metaInflacao) + 4 + (num(E.inflacao) - num(E.metaInflacao)) * 0.7, 2, 22);
        E.selic = Math.round(alvo * 4) / 4;
        E.selicDefinidaPeloJogador = true;
        E.credibilidadeBC = clamp(num(E.credibilidadeBC) - 2, 0, 100);
        toast('Reunião extraordinária do Copom: Selic ajustada para ' + F.d2(E.selic) + '%.', 'sucesso');
        marcarSujo(); renderTudo(); salvarSilencioso();
        return;
      }
      const indicarBC = btn.closest('#btn-indicar-bc');
      if (indicarBC) {
        abrirModalGenerico('Indicação ao Banco Central',
          '<p class="muted" style="margin-bottom:12px;">A indicação precisa ser aprovada pelo Senado. O perfil escolhido altera a credibilidade da autoridade monetária.</p>' +
          '<div class="op-grid">' +
          '<button class="op-card" data-bc-perfil="ortodoxo"><b>Ortodoxo</b><small>+12 credibilidade, −8 aprovação, risco-país −25</small></button>' +
          '<button class="op-card" data-bc-perfil="desenvolvimentista"><b>Desenvolvimentista</b><small>+6 aprovação, −10 credibilidade, risco-país +20</small></button>' +
          '<button class="op-card" data-bc-perfil="tecnico"><b>Técnico de carreira</b><small>+5 credibilidade, efeito neutro no resto</small></button>' +
          '</div>');
        return;
      }
      const bcPerfil = btn.closest('[data-bc-perfil]');
      if (bcPerfil) {
        const p = bcPerfil.getAttribute('data-bc-perfil');
        if (SB.closeModal) SB.closeModal('modal-generico');
        if (p === 'ortodoxo') { E.credibilidadeBC = clamp(num(E.credibilidadeBC) + 12, 0, 100); E.aprovacao = clamp(num(E.aprovacao) - 8, 3, 98); E.riscoPais = Math.max(60, num(E.riscoPais) - 25); }
        else if (p === 'desenvolvimentista') { E.aprovacao = clamp(num(E.aprovacao) + 6, 3, 98); E.credibilidadeBC = clamp(num(E.credibilidadeBC) - 10, 0, 100); E.riscoPais = num(E.riscoPais) + 20; }
        else { E.credibilidadeBC = clamp(num(E.credibilidadeBC) + 5, 0, 100); }
        if (M() && M().log) M().log('BANCO CENTRAL: novo presidente indicado (' + p + '). Sabatina aprovada pelo Senado.', 'economia');
        toast('Presidente do BC indicado: perfil ' + p + '.', 'sucesso');
        marcarSujo(); renderTudo(); salvarSilencioso();
        return;
      }
      const emissao = btn.closest('#btn-emissao-externa');
      if (emissao) { agir(M().emitirDividaExterna, [8]); return; }
      const recompra = btn.closest('#btn-recompra');
      if (recompra) { agir(M().recomprarDivida, [20]); return; }
      const calote = btn.closest('#btn-calote');
      if (calote) {
        if (SB.confirm) SB.confirm({
          title: 'Moratória', danger: true, okText: 'DECRETAR CALOTE',
          text: 'Suspender o pagamento da dívida pública. Consequências extremas e irreversíveis.',
          consequences: [{ texto: 'Rating → CCC', tipo: 'neg' }, { texto: 'Risco-país +400', tipo: 'neg' }, { texto: 'Fuga de capitais', tipo: 'neg' }, { texto: 'Fim de jogo provável', tipo: 'neg' }],
          onOk: () => {
            E.riscoPais = clamp(num(E.riscoPais) + 400, 0, 2000);
            E.rating = { sp: 'CCC', moodys: 'Caa1', fitch: 'CCC', outlook: 'negativa', indice: 3 };
            E.investimentoEstrangeiro = 0.4;
            E.aprovacao = clamp(num(E.aprovacao) - 18, 3, 98);
            E.estabilidade = clamp(num(E.estabilidade) - 25, 0, 100);
            if (M() && M().log) M().log('CALOTE SOBERANO: o Brasil suspendeu o pagamento da dívida. Mercados fechados.', 'crise');
            toast('Moratória decretada. Boa sorte.', 'crise', 8000);
            marcarSujo(); renderTudo(); salvarSilencioso();
          }
        });
        return;
      }
      const estatalAcao = btn.closest('[data-estatal-acao]');
      if (estatalAcao) {
        const id = estatalAcao.getAttribute('data-estatal-id');
        const acao = estatalAcao.getAttribute('data-estatal-acao');
        if (acao === 'privatizar') {
          if (SB.confirm) SB.confirm({
            title: 'Privatizar estatal', danger: true, okText: 'PRIVATIZAR',
            text: 'Vender o controle da empresa. Gera caixa imediato, mas custa apoio político e sindical.',
            onOk: () => agir(M().privatizarEstatal, [id])
          });
        } else abrirModalGenerico('Aporte em estatal',
          '<p class="muted" style="margin-bottom:10px;">Quanto deseja aportar? Cada R$ 1 bi eleva ~0,6 p.p. de eficiência e reduz risco de governança.</p>' +
          '<div class="op-grid">' + [2, 5, 10, 20].map(v => '<button class="op-card" data-aportar="' + id + ':' + v + '"><b>R$ ' + v + ' bi</b><small>eficiência +' + F.d1(v * 0.6) + ' p.p.</small></button>').join('') + '</div>');
        return;
      }
      const aportar = btn.closest('[data-aportar]');
      if (aportar) {
        const [id, v] = aportar.getAttribute('data-aportar').split(':');
        if (SB.closeModal) SB.closeModal('modal-generico');
        agir(M().aportarEstatal, [id, parseFloat(v)]);
        return;
      }
      const abrirAcordosBtn = btn.closest('#btn-abrir-acordos');
      if (abrirAcordosBtn) { abrirAcordos(UI.pais || 'USA'); return; }

      /* ---- estatais (card) ---- */
      const estCard = btn.closest('[data-estatal]');
      if (estCard && !estatalAcao) {
        const id = estCard.getAttribute('data-estatal');
        const s = (E.estatais || []).filter(x => x.id === id)[0];
        if (s) abrirModalGenerico(s.nome,
          '<p class="muted">' + esc(s.desc || '') + '</p>' +
          '<div class="insp-kpis">' + kpi('Setor', esc(s.setor)) + kpi('Controle público', F.int(s.controlePublico) + '%') +
          kpi('Lucro anual', F.bi1(s.lucroAnual)) + kpi('Eficiência', F.int(s.eficiencia) + '%') +
          kpi('Risco de governança', F.int(s.riscoGovernanca || s.riscoGovernance) + '%') + kpi('Empregados', F.int(s.empregados)) +
          kpi('Dividendos ao Tesouro', F.bi1(s.dividendosAoTesouro)) + '</div>');
        return;
      }

      /* ---- sociedade ---- */
      const pop = btn.closest('[data-pop]');
      if (pop) { abrirDossiePop(pop.getAttribute('data-pop')); return; }
      const mov = btn.closest('[data-movimento]');
      if (mov) { abrirDossieMovimento(mov.getAttribute('data-movimento')); return; }
      const movNeg = btn.closest('[data-movimento-negociar]');
      if (movNeg) {
        const id = movNeg.getAttribute('data-movimento-negociar');
        if (SB.closeModal) SB.closeModal('modal-generico');
        if (num(E.capitalPolitico) < 12) { toast('São necessários 12 CP para abrir negociação.', 'aviso'); return; }
        E.capitalPolitico -= 12;
        const m = (E.movimentos || []).filter(x => x.id === id)[0];
        if (m) { m.radicalizacao = clamp(num(m.radicalizacao) - 18, 0, 100); m.tamanho = clamp(num(m.tamanho) - 4, 2, 100); }
        if (M() && M().log) M().log('NEGOCIAÇÃO: mesa de diálogo aberta com ' + (m ? m.nome : id) + '. Radicalização reduzida.', 'social');
        toast('Negociação concluída: radicalização −18.', 'sucesso');
        marcarSujo(); renderTudo(); salvarSilencioso();
        return;
      }
      const movAt = btn.closest('[data-movimento-atender]');
      if (movAt) {
        const id = movAt.getAttribute('data-movimento-atender');
        if (SB.closeModal) SB.closeModal('modal-generico');
        if (num(E.tesouro) < 6) { toast('Caixa insuficiente (R$ 6 bi).', 'aviso'); return; }
        E.tesouro = r1(num(E.tesouro) - 6);
        const m = (E.movimentos || []).filter(x => x.id === id)[0];
        if (m) { m.radicalizacao = clamp(num(m.radicalizacao) - 30, 0, 100); m.tamanho = clamp(num(m.tamanho) - 8, 2, 100); }
        E.aprovacao = clamp(num(E.aprovacao) + 2, 3, 98);
        toast('Pauta atendida com R$ 6 bi. Radicalização −30.', 'sucesso');
        marcarSujo(); renderTudo(); salvarSilencioso();
        return;
      }
      const movRep = btn.closest('[data-movimento-reprimir], [data-movimento-reprimir2]');
      if (movRep) {
        const id = (movRep.getAttribute('data-movimento-reprimir') || movRep.getAttribute('data-movimento-reprimir2'));
        if (SB.closeModal) SB.closeModal('modal-generico');
        const m = (E.movimentos || []).filter(x => x.id === id)[0];
        if (m) { m.tamanho = clamp(num(m.tamanho) - 12, 2, 100); m.radicalizacao = clamp(num(m.radicalizacao) + 22, 0, 100); }
        E.aprovacao = clamp(num(E.aprovacao) - 4, 3, 98);
        E.indiceDemocratico = clamp(num(E.indiceDemocratico) - 5, 0, 100);
        E.direitosHumanos = clamp(num(E.direitosHumanos || 60) - 8, 0, 100);
        if (M() && M().log) M().log('REPRESSÃO: ação policial contra ' + (m ? m.nome : id) + '. Críticas de entidades de direitos humanos.', 'crise');
        toast('Repressão executada: −tamanho, +radicalização, −índice democrático.', 'aviso', 5200);
        marcarSujo(); renderTudo(); salvarSilencioso();
        return;
      }
      const prog = btn.closest('[data-programa]');
      if (prog) { agir(M().executarPrograma, [prog.getAttribute('data-programa')]); return; }
      const camp = btn.closest('[data-camp]');
      if (camp) {
        const id = camp.getAttribute('data-camp');
        if (id === 'censura' && SB.confirm) {
          SB.confirm({
            title: 'Pressionar veículos', danger: true, okText: 'EXECUTAR',
            text: 'Medida autoritária. Reduz ruído, mas destrói o índice democrático e pode gerar reação do STF.',
            consequences: [{ texto: '−12 índice democrático', tipo: 'neg' }, { texto: '−8 estabilidade', tipo: 'neg' }, { texto: '−6 soft power', tipo: 'neg' }],
            onOk: () => agir(M().executarCampanha, [id])
          });
          return;
        }
        agir(M().executarCampanha, [id]);
        return;
      }
      const novaPesq = btn.closest('#btn-nova-pesquisa');
      if (novaPesq) {
        if (num(E.tesouro) < 0.03) { toast('Caixa insuficiente.', 'aviso'); return; }
        E.tesouro = r1(num(E.tesouro) - 0.03);
        const grupos = Object.keys(E.populacao || {}).map(k => E.populacao[k]);
        const foco = grupos.slice().sort((a, b) => num(a.satisfacao) - num(b.satisfacao))[0];
        abrirModalGenerico('Pesquisa qualitativa',
          '<p class="muted" style="margin-bottom:10px;">Instituto contratado ouviu 12 mil pessoas nas 27 UFs. Principais achados:</p>' +
          '<div class="insp-kpis">' + kpi('Grupo mais insatisfeito', esc((foco || {}).nome || '—')) +
          kpi('Principal reclamação', esc((foco || {}).demanda || '—')) +
          kpi('Avaliação ótima/boa', F.int(clamp(num(E.aprovacao) + 4, 0, 100)) + '%') +
          kpi('Avaliação ruim/péssima', F.int(clamp(100 - num(E.aprovacao) - 12, 0, 100)) + '%') + '</div>' +
          '<div class="insp-section"><h4>Temas mais citados</h4><div class="mod-list">' +
          (E.narrativaAtiva || []).slice().sort((a, b) => num(b.peso) - num(a.peso)).slice(0, 5).map(n => pill(n.nome + ' (' + F.int(n.peso) + '%)', n.tipo === 'neg' ? 'neg' : n.tipo === 'pos' ? 'pos' : 'neu')).join('') +
          '</div></div>');
        return;
      }
      const acaoSeg = btn.closest('[data-acao-seg]');
      if (acaoSeg) { agir(M().executarAcaoSeguranca, [acaoSeg.getAttribute('data-acao-seg')]); return; }

      /* ---- defesa ---- */
      const doc = btn.closest('[data-doc]');
      if (doc) { agir(M().pesquisarDoutrinaAvancada, [doc.getAttribute('data-doc')]); return; }
      const docAtivar = btn.closest('[data-doc-ativar]');
      if (docAtivar) { agir(M().mudarDoutrina, [docAtivar.getAttribute('data-doc-ativar')]); return; }
      const doutrina = btn.closest('[data-doutrina]');
      if (doutrina) { agir(M().mudarDoutrina, [doutrina.getAttribute('data-doutrina')]); return; }
      const teatroP = btn.closest('[data-teatro-postura]');
      if (teatroP) { const [tid, post] = teatroP.getAttribute('data-teatro-postura').split(':'); agir(M().mudarPosturaTeatro, [tid, post]); return; }
      const teatro = btn.closest('[data-teatro]');
      if (teatro) { agir(M().mudarPosturaTeatro, [teatro.getAttribute('data-teatro'), 'Reforçada']); return; }
      const missao = btn.closest('[data-missao]');
      if (missao) {
        const id = missao.getAttribute('data-missao');
        if (id === 'nova') {
          abrirModalGenerico('Planejar nova operação',
            '<div class="op-grid">' + listaParaLista(DADOS().missoesMilitares).map(m =>
              '<button class="op-card" data-missao-lancar="' + esc(m.id) + '"><b>' + esc(m.nome) + '</b><small>' + esc(m.desc) + ' • ' + F.int(m.efetivo) + ' efetivo • ' + F.bi1(m.custoMensal) + '/mês</small></button>').join('') + '</div>');
          return;
        }
        if (id === 'onu') { agir(M().lancarMissao, ['missao_onu']); return; }
        agir(M().lancarMissao, [id]);
        return;
      }
      const missaoL = btn.closest('[data-missao-lancar]');
      if (missaoL) { if (SB.closeModal) SB.closeModal('modal-generico'); agir(M().lancarMissao, [missaoL.getAttribute('data-missao-lancar')]); return; }
      const missaoE = btn.closest('[data-missao-encerrar]');
      if (missaoE) { agir(M().encerrarMissao, [missaoE.getAttribute('data-missao-encerrar')]); return; }
      const equip = btn.closest('[data-equip-produzir]');
      if (equip) { agir(M().produzirEquipamento, [equip.getAttribute('data-equip-produzir'), 10]); return; }
      const eqLegado = btn.closest('[data-equip]');
      if (eqLegado && !equip) { agir(M().produzirEquipamento, [eqLegado.getAttribute('data-equip'), 10]); return; }
      const milAcao = btn.closest('[data-mil]');
      if (milAcao) {
        const a = milAcao.getAttribute('data-mil');
        if (a === 'mobilizar') {
          E.defesa.reservaMobilizavel = num(E.defesa.reservaMobilizavel) + 120000;
          E.defesa.prontidaoGeral = clamp(num(E.defesa.prontidaoGeral) + 5, 3, 100);
          E.desemprego = clamp(num(E.desemprego) - 0.3, 2.5, 30);
          toast('Reservistas mobilizados: +120 mil na reserva, +5 prontidão.', 'sucesso');
          marcarSujo(); renderTudo();
        } else if (a === 'servico') {
          E.defesa.recrutamentoMes = num(E.defesa.recrutamentoMes) + 1200;
          E.tesouro = r1(num(E.tesouro) - 1.5);
          toast('Serviço militar ampliado: +1.200 recrutas/mês.', 'sucesso');
          marcarSujo(); renderTudo();
        } else if (a === 'reajuste') {
          if (num(E.tesouro) < 4) { toast('Caixa insuficiente (R$ 4 bi).', 'aviso'); return; }
          E.tesouro = r1(num(E.tesouro) - 4);
          E.defesa.defasagemSalarial = 0;
          E.apoioMilitar = clamp(num(E.apoioMilitar) + 12, 0, 100);
          if (E.populacao.militares) E.populacao.militares.satisfacao = clamp(num(E.populacao.militares.satisfacao) + 14, 0, 100);
          if (E.populacao.servidores) E.populacao.servidores.satisfacao = clamp(num(E.populacao.servidores.satisfacao) - 4, 0, 100);
          toast('Reajuste concedido: +12 apoio militar, −4 satisfação dos demais servidores.', 'sucesso');
          marcarSujo(); renderTudo();
        } else if (a === 'academia') {
          if (num(E.tesouro) < 2) { toast('Caixa insuficiente.', 'aviso'); return; }
          E.tesouro = r1(num(E.tesouro) - 2);
          E.defesa.oficiaisSuperiores = num(E.defesa.oficiaisSuperiores) + 400;
          E.defesa.prontidaoGeral = clamp(num(E.defesa.prontidaoGeral) + 3, 3, 100);
          toast('Academias expandidas: +400 oficiais formados por ano.', 'sucesso');
          marcarSujo(); renderTudo();
        } else if (a === 'glo') {
          agir(M().executarAcaoSeguranca, ['glo']);
        } else if (a === 'estado-sitio') {
          if (SB.confirm) SB.confirm({
            title: 'Estado de sítio', danger: true, okText: 'DECRETAR',
            text: 'Medida extrema prevista na Constituição. Requer autorização do Congresso e gera forte reação institucional.',
            consequences: [{ texto: '−25 índice democrático', tipo: 'neg' }, { texto: '−18 estabilidade', tipo: 'neg' }, { texto: 'Risco de ruptura', tipo: 'neg' }, { texto: '+repressão', tipo: 'pos' }],
            onOk: () => {
              E.indiceDemocratico = clamp(num(E.indiceDemocratico) - 25, 0, 100);
              E.estabilidade = clamp(num(E.estabilidade) - 18, 0, 100);
              E.polarizacao = clamp(num(E.polarizacao) + 20, 0, 100);
              (E.movimentos || []).forEach(m => { m.radicalizacao = clamp(num(m.radicalizacao) + 18, 0, 100); });
              E.softPower = clamp(num(E.softPower) - 15, 0, 100);
              if (M() && M().log) M().log('ESTADO DE SÍTIO DECRETADO. Reação imediata do STF, da OAB e da comunidade internacional.', 'crise');
              toast('Estado de sítio decretado. O mundo observa.', 'crise', 8000);
              marcarSujo(); renderTudo();
            }
          });
        }
        return;
      }
      const milDetalhe = btn.closest('[data-mil-acao]');
      if (milDetalhe) {
        const ramo = milDetalhe.getAttribute('data-mil-acao');
        const f = (E.defesa.forcas || []).filter(x => x.id === ramo)[0];
        if (f) abrirModalGenerico(f.nome,
          '<div class="insp-kpis">' + kpi('Efetivo', esc(f.efetivo)) + kpi('Prontidão', F.int(f.prontidao) + '%') +
          kpi('Equipamento', F.int(f.equipamento) + '%') + kpi('Moral', F.int(f.moral)) +
          kpi('Reservas', F.int(f.reservas || 0)) + '</div>' +
          '<div class="insp-section"><h4>Sistemas principais</h4><div class="tech-list">' +
          (E.defesa.equipamentos || []).filter(e => e.ramo === ramo).map(e =>
            '<div class="tech-item"><div><b>' + esc(e.nome) + '</b><small>' + esc(e.desc || '') + '</small></div><span class="ti-cost">' + F.int(e.qtd) + ' un.</span>' +
            tag(F.int(e.operacionais) + ' op.', num(e.operacionais) / Math.max(1, num(e.qtd)) > 0.7 ? 'good' : 'warn') + '</div>').join('') + '</div></div>');
        return;
      }
      const compra = btn.closest('[data-compra]');
      if (compra) {
        const tipo = compra.getAttribute('data-compra');
        if (tipo === 'importar') { E.defesa.dependenciaExternaPct = clamp(num(E.defesa.dependenciaExternaPct) + 4, 5, 100); E.tesouro = r1(num(E.tesouro) - 6); E.defesa.prontidaoGeral = clamp(num(E.defesa.prontidaoGeral) + 6, 3, 100); toast('Compra externa: +6 prontidão imediata, +4% de dependência.', 'sucesso'); }
        else if (tipo === 'nacional') { E.defesa.dependenciaExternaPct = clamp(num(E.defesa.dependenciaExternaPct) - 5, 5, 100); E.tesouro = r1(num(E.tesouro) - 8); E.desemprego = clamp(num(E.desemprego) - 0.2, 2.5, 30); toast('Encomenda nacional: −5% dependência, +emprego industrial.', 'sucesso'); }
        else { E.defesa.dependenciaExternaPct = clamp(num(E.defesa.dependenciaExternaPct) - 9, 5, 100); E.tesouro = r1(num(E.tesouro) - 12); E.pontosPesquisa += 40; toast('Transferência de tecnologia negociada: −9% dependência, +40 pts de pesquisa.', 'sucesso'); }
        marcarSujo(); renderTudo(); salvarSilencioso();
        return;
      }
      const ind = btn.closest('[data-ind]');
      if (ind) {
        const a = ind.getAttribute('data-ind');
        if (a === 'investir') { E.tesouro = r1(num(E.tesouro) - 5); (E.defesa.industria || []).forEach(i => { i.capacidade = clamp(num(i.capacidade) + 3, 5, 100); }); E.defesa.dependenciaExternaPct = clamp(num(E.defesa.dependenciaExternaPct) - 3, 5, 100); toast('BID fortalecida: capacidade +3% em todas as plantas.', 'sucesso'); }
        else if (a === 'exportar') { E.tesouro = r1(num(E.tesouro) + 3); E.softPower = clamp(num(E.softPower) + 2, 0, 100); toast('Exportação de defesa: +R$ 3 bi e +2 soft power.', 'sucesso'); }
        else { E.pontosPesquisa += 25; E.defesa.dependenciaExternaPct = clamp(num(E.defesa.dependenciaExternaPct) - 6, 5, 100); toast('Joint-ventures firmadas: +25 pts de pesquisa, −6% dependência.', 'sucesso'); }
        marcarSujo(); renderTudo(); salvarSilencioso();
        return;
      }
      const guerraR = btn.closest('[data-guerra-reforcar]');
      if (guerraR) {
        if (num(E.tesouro) < 10) { toast('Caixa insuficiente para reforçar a frente.', 'aviso'); return; }
        E.tesouro = r1(num(E.tesouro) - 10);
        E.guerra.score = clamp(num(E.guerra.score) + 8, 0, 100);
        E.guerra.fadigaInimigo = num(E.guerra.fadigaInimigo || 1) * 0.94;
        toast('Frente reforçada: placar +8.', 'sucesso');
        marcarSujo(); renderTudo();
        return;
      }
      const guerraP = btn.closest('[data-guerra-paz]');
      if (guerraP) { agir(M().pedirPaz, []); return; }

      /* ---- diplomacia ---- */
      const paisRow = btn.closest('[data-pais]');
      const paisAbrir = btn.closest('[data-pais-abrir], [data-diplo], [data-pais-row]');
      if (paisAbrir) {
        const iso = paisAbrir.getAttribute('data-pais-abrir') || paisAbrir.getAttribute('data-diplo') || paisAbrir.getAttribute('data-pais-row');
        if (paisAbrir.hasAttribute('data-diplo') && !paisAbrir.hasAttribute('data-pais-abrir')) { abrirDossiePais(iso); return; }
        UI.pais = iso; renderDiplomacia(); return;
      }
      if (paisRow && !paisAbrir) { UI.pais = paisRow.getAttribute('data-pais'); renderDiplomacia(); return; }
      const diploAcaoPais = btn.closest('[data-diplo-acao-pais]');
      if (diploAcaoPais) {
        const [acao, iso] = diploAcaoPais.getAttribute('data-diplo-acao-pais').split(':');
        if (acao === 'melhorar') agir(M().melhorarRelacao, [iso]);
        else if (acao === 'acordo') abrirAcordos(iso);
        else if (acao === 'espionar') {
          abrirModalGenerico('Operação de inteligência',
            '<div class="op-grid">' + listaParaLista(DADOS().operacoesEspionagem).map(o =>
              '<button class="op-card' + (o.id === 'golpe' ? ' op-card--danger' : '') + '" data-esp-lancar="' + esc(iso) + ':' + esc(o.id) + '"><b>' + esc(o.nome) + '</b><small>' + esc(o.desc) + ' • ' + F.int(o.custoIntel) + ' Intel • sucesso ' + F.int(num(o.sucesso) * 100) + '%</small></button>').join('') + '</div>');
        } else if (acao === 'sancoes') agir(M().imporSancao, [iso]);
        else if (acao === 'guerra') {
          if (SB.confirm) SB.confirm({
            title: 'Declarar guerra', danger: true, okText: 'DECLARAR GUERRA',
            text: 'Exige apoio ≥ 55% no Congresso e prontidão ≥ 35%. Sanções internacionais são imediatas e o custo mensal é de R$ 6–18 bi.',
            consequences: [{ texto: 'Sanções +2', tipo: 'neg' }, { texto: '−14 soft power', tipo: 'neg' }, { texto: '−18 reputação', tipo: 'neg' }, { texto: '+6 aprovação (rally)', tipo: 'pos' }],
            onOk: () => agir(M().declararGuerra, [iso])
          });
        }
        return;
      }
      const espLancar = btn.closest('[data-esp-lancar]');
      if (espLancar) { const [iso, op] = espLancar.getAttribute('data-esp-lancar').split(':'); if (SB.closeModal) SB.closeModal('modal-generico'); agir(M().iniciarOperacaoEspionagem, [op, iso]); return; }
      const opEsp = btn.closest('[data-op-esp]');
      if (opEsp) { agir(M().iniciarOperacaoEspionagem, [opEsp.getAttribute('data-op-esp'), UI.pais || null]); return; }
      const assinar = btn.closest('[data-assinar-acordo]');
      if (assinar) { const [iso, tipo] = assinar.getAttribute('data-assinar-acordo').split(':'); if (SB.closeModal) SB.closeModal('modal-generico'); agir(M().assinarAcordo, [iso, tipo]); return; }
      const romper = btn.closest('[data-acordo-romper]');
      if (romper) {
        const i = parseInt(romper.getAttribute('data-acordo-romper'), 10);
        const a = (E.acordos || [])[i];
        if (a) {
          E.acordos.splice(i, 1);
          const p = (E.paises || []).filter(x => x.id === a.pais)[0];
          if (p) p.relacao = clamp(num(p.relacao) - 18, 0, 100);
          E.reputacao = clamp(num(E.reputacao) - 5, 0, 100);
          if (M() && M().log) M().log('DIPLOMACIA: acordo "' + (a.titulo || a.tipo) + '" com ' + (a.nome || a.pais) + ' denunciado unilateralmente.', 'diplomacia');
          toast('Acordo denunciado. Relação bilateral −18.', 'aviso');
          marcarSujo(); renderTudo();
        }
        return;
      }
      const acordoTipo = btn.closest('[data-acordo]');
      if (acordoTipo) { abrirAcordos(UI.pais || 'USA'); return; }
      const blocoAcao = btn.closest('[data-bloco-acao]');
      if (blocoAcao) {
        const id = blocoAcao.getAttribute('data-bloco-acao');
        const b = (E.blocos || []).filter(x => x.id === id || x.id === id.replace('_acordo', ''))[0] || {};
        abrirModalGenerico(b.nome || id,
          '<p class="muted">' + esc(b.desc || '') + '</p>' +
          '<div class="insp-kpis">' + kpi('Status', esc(b.status || '—')) + kpi('Coesão', F.int(b.coesao || 0) + '%') +
          (b.progresso != null ? kpi('Progresso de acessão', F.int(b.progresso) + '%') : '') +
          (b.progressoRatificacao != null ? kpi('Ratificação', F.int(b.progressoRatificacao) + '%') : '') +
          (b.apoioReforma != null ? kpi('Apoio à reforma', F.int(b.apoioReforma) + '%') : '') + '</div>' +
          '<div class="insp-section"><h4>Benefícios</h4><div class="mod-list">' + Object.keys(b.beneficios || {}).map(k => pill(k + ' ' + b.beneficios[k], 'pos')).join('') + '</div></div>' +
          '<div class="insp-section"><h4>Tensões</h4><div class="mod-list">' + (b.tensoes || []).map(t => pill(t, 'neg')).join('') + '</div></div>' +
          '<div class="insp-actions"><button class="btn-mini" data-bloco-investir="' + esc(id) + '">💰 Investir capital político no bloco (−12 CP)</button></div>');
        return;
      }
      const blocoInv = btn.closest('[data-bloco-investir]');
      if (blocoInv) {
        const id = blocoInv.getAttribute('data-bloco-investir');
        if (SB.closeModal) SB.closeModal('modal-generico');
        if (num(E.capitalPolitico) < 12) { toast('São necessários 12 CP.', 'aviso'); return; }
        E.capitalPolitico -= 12;
        const b = (E.blocos || []).filter(x => x.id === id)[0];
        if (b) {
          if (b.progresso != null) b.progresso = clamp(num(b.progresso) + 8, 0, 100);
          if (b.progressoRatificacao != null) b.progressoRatificacao = clamp(num(b.progressoRatificacao) + 6, 0, 100);
          if (b.apoioReforma != null) b.apoioReforma = clamp(num(b.apoioReforma) + 7, 0, 100);
          if (b.coesao != null) b.coesao = clamp(num(b.coesao) + 5, 0, 100);
        }
        E.softPower = clamp(num(E.softPower) + 2, 0, 100);
        toast('Diplomacia intensificada no bloco: progresso +.', 'sucesso');
        marcarSujo(); renderTudo(); salvarSilencioso();
        return;
      }
      const criseAcao = btn.closest('[data-crise-acao]');
      if (criseAcao) {
        const [cid, op] = criseAcao.getAttribute('data-crise-acao').split(':');
        const c = (E.crises || []).filter(x => x.id === cid)[0];
        if (!c) return;
        if (op === 'mediar') {
          if (num(E.capitalPolitico) < 12) { toast('São necessários 12 CP.', 'aviso'); return; }
          E.capitalPolitico -= 12;
          c.tensao = clamp(num(c.tensao) - 22, 0, 100);
          E.softPower = clamp(num(E.softPower) + 6, 0, 100);
          E.reputacao = clamp(num(E.reputacao) + 5, 0, 100);
          toast('Mediação brasileira aceita: tensão −22, +6 soft power.', 'sucesso');
        } else if (op === 'reforcar') {
          E.tesouro = r1(num(E.tesouro) - 4);
          c.tensao = clamp(num(c.tensao) - 10, 0, 100);
          (E.defesa.teatros || []).forEach(t => { if (t.id === 'norte') t.tensao = clamp(num(t.tensao) - 12, 0, 100); });
          toast('Fronteira reforçada: −4 bi de caixa, tensão −10.', 'sucesso');
        } else if (op === 'ignorar') {
          c.tensao = clamp(num(c.tensao) + 8, 0, 100);
          E.reputacao = clamp(num(E.reputacao) - 4, 0, 100);
          toast('Omissão registrada: tensão +8, reputação −4.', 'aviso');
        } else if (op === 'aproveitar') {
          E.exportacoes = clamp(num(E.exportacoes) * 1.04, 5, 90);
          c.tensao = clamp(num(c.tensao) - 6, 0, 100);
          toast('Janela comercial aproveitada: exportações +4%.', 'sucesso');
        } else if (op === 'neutro' || op === 'alinhado-eua' || op === 'alinhado-china') {
          if (op === 'alinhado-eua') { const p = (E.paises || []).filter(x => x.id === 'USA')[0]; if (p) p.relacao = clamp(num(p.relacao) + 12, 0, 100); const c2 = (E.paises || []).filter(x => x.id === 'CHN')[0]; if (c2) c2.relacao = clamp(num(c2.relacao) - 10, 0, 100); }
          if (op === 'alinhado-china') { const p = (E.paises || []).filter(x => x.id === 'CHN')[0]; if (p) p.relacao = clamp(num(p.relacao) + 12, 0, 100); const c2 = (E.paises || []).filter(x => x.id === 'USA')[0]; if (c2) c2.relacao = clamp(num(c2.relacao) - 10, 0, 100); }
          c.tensao = clamp(num(c.tensao) - 4, 0, 100);
          toast('Posicionamento diplomático registrado.', 'info');
        } else if (op === 'sancoes' || op === 'condenar') {
          c.tensao = clamp(num(c.tensao) - 6, 0, 100);
          E.softPower = clamp(num(E.softPower) + 2, 0, 100);
          toast('Posição firme registrada no fórum internacional.', 'info');
        } else if (op === 'liderar-missao' || op === 'contribuir') {
          E.tesouro = r1(num(E.tesouro) - 2);
          E.softPower = clamp(num(E.softPower) + (op === 'liderar-missao' ? 9 : 4), 0, 100);
          c.tensao = clamp(num(c.tensao) - 12, 0, 100);
          toast('Brasil ' + (op === 'liderar-missao' ? 'lidera' : 'integra') + ' missão humanitária: +' + (op === 'liderar-missao' ? 9 : 4) + ' soft power.', 'sucesso');
        }
        if (M() && M().log) M().log('DIPLOMACIA: ação "' + op + '" na crise "' + c.nome + '".', 'diplomacia');
        marcarSujo(); renderTudo(); salvarSilencioso();
        return;
      }
      const diploGeral = btn.closest('[data-diplo-acao]');
      if (diploGeral) {
        const a = diploGeral.getAttribute('data-diplo-acao');
        if (a === 'ultimato') {
          if (!UI.pais) { toast('Selecione um país no dossiê.', 'aviso'); return; }
          const p = (E.paises || []).filter(x => x.id === UI.pais)[0];
          if (p) { p.relacao = clamp(num(p.relacao) - 14, 0, 100); E.reputacao = clamp(num(E.reputacao) + 3, 0, 100); toast('Ultimato enviado a ' + p.nome + ': relação −14, reputação +3.', 'aviso'); }
        } else if (a === 'sancoes') { if (UI.pais) agir(M().imporSancao, [UI.pais]); else toast('Selecione um país.', 'aviso'); }
        else if (a === 'romper') { if (UI.pais) agir(M().romperRelacoes, [UI.pais]); else toast('Selecione um país.', 'aviso'); }
        else if (a === 'guerra') {
          if (!UI.pais) { toast('Selecione um país no dossiê.', 'aviso'); return; }
          if (SB.confirm) SB.confirm({
            title: 'Declarar guerra', danger: true, okText: 'DECLARAR',
            text: 'A decisão mais grave de um mandatário. Exige Congresso e prontidão militar.',
            consequences: [{ texto: 'Sanções +2', tipo: 'neg' }, { texto: 'Custo R$ 6–18 bi/mês', tipo: 'neg' }, { texto: 'Risco de derrota', tipo: 'neg' }],
            onOk: () => agir(M().declararGuerra, [UI.pais])
          });
        }
        marcarSujo(); renderTudo(); salvarSilencioso();
        return;
      }
      const abinOp = btn.closest('[data-op]');
      if (abinOp && !abinOp.closest('#op-espionagem')) {
        const id = abinOp.getAttribute('data-op');
        if (listaParaLista(DADOS().operacoesAbin).some(o => o.id === id)) { agir(M().iniciarOperacaoAbin, [id]); return; }
        agir(M().executarAcaoSeguranca, [id]);
        return;
      }

      /* ---- eventos ---- */
      const evOp = btn.closest('[data-evento-opcao]');
      if (evOp) {
        const idx = parseInt(evOp.getAttribute('data-evento-opcao'), 10);
        const id = evOp.getAttribute('data-evento-id');
        agir(M().resolverEvento, [idx, id], { silencioso: true });
        fecharModalEvento();
        checarEventos();
        return;
      }
      const abrirEv = btn.closest('[data-abrir-evento]');
      if (abrirEv) {
        const id = abrirEv.getAttribute('data-abrir-evento');
        const ev = (M() ? M().listaEventosPendentes() : []).filter(e => e.id === id)[0];
        if (ev) abrirModalEvento(ev);
        if (SB.closeDrawers) SB.closeDrawers();
        return;
      }

      /* ---- conquistas ---- */
      const ach = btn.closest('[data-ach]');
      if (ach) {
        const id = ach.getAttribute('data-ach');
        const c = (listaParaLista(DADOS().conquistas)).filter(x => x.id === id)[0] || {};
        const got = (E.conquistas || []).indexOf(id) !== -1;
        abrirModalGenerico((c.icon || '🏆') + ' ' + (c.nome || id),
          '<p class="muted">' + esc(c.desc || '') + '</p>' +
          '<div style="margin-top:12px;">' + (got ? '<span class="tag tag--good">DESBLOQUEADA</span>' : '<span class="tag tag--warn">BLOQUEADA</span>') + '</div>' +
          '<div class="insp-section"><h4>Condição</h4><div class="mod-list">' + Object.keys(c.cond || {}).map(k => pill(k + ': ' + c.cond[k], 'neu')).join('') + '</div></div>');
        return;
      }

      /* ---- diário ---- */
      const expDiario = btn.closest('#btn-exportar-diario');
      if (expDiario) {
        const texto = (E.logs || []).map(l => '[' + (l.data || '') + '] (' + (l.categoria || '') + ') ' + l.texto).join('\n');
        const blob = new Blob([texto], { type: 'text/plain;charset=utf-8' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'diario-oficial-soberania2026.txt';
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
        toast('Diário exportado em .txt', 'sucesso');
        return;
      }

      /* ---- gráficos ---- */
      const cs = btn.closest('.cs-btn[data-chart]');
      if (cs) {
        $$('.cs-btn').forEach(b => b.classList.toggle('active', b === cs));
        UI.chartMetric = cs.getAttribute('data-chart');
        renderGraficos();
        return;
      }

      /* ---- STF / controle ---- */
      const stfInd = btn.closest('#btn-indicar-stf');
      if (stfInd) {
        const J = (DADOS().judiciario || {});
        abrirModalGenerico('Indicação ao STF',
          '<p class="muted" style="margin-bottom:12px;">A indicação passa por sabatina no Senado. O perfil do ministro influencia decisões futuras e a relação entre os Poderes.</p>' +
          '<div class="op-grid">' + Object.keys(J.perfilIndicacao || {}).map(p => {
            const ef = J.perfilIndicacao[p];
            return '<button class="op-card" data-stf-perfil="' + esc(p) + '"><b>' + esc(p) + '</b><small>' + Object.keys(ef.efeitos || {}).map(k => k + ' ' + (ef.efeitos[k] > 0 ? '+' : '') + ef.efeitos[k]).join(' • ') + '</small></button>';
          }).join('') + '</div>');
        return;
      }
      const stfPerfil = btn.closest('[data-stf-perfil]');
      if (stfPerfil) { if (SB.closeModal) SB.closeModal('modal-generico'); agir(M().indicarMinistroSTF, [stfPerfil.getAttribute('data-stf-perfil')]); return; }
      const atrito = btn.closest('#btn-atrito-stf');
      if (atrito) {
        if (SB.confirm) SB.confirm({
          title: 'Atrito institucional', danger: true, okText: 'PROSSEGUIR',
          text: 'Confrontar publicamente o Supremo. Gera apoio na base radicalizada e forte desgaste institucional.',
          consequences: [{ texto: '+atrito STF', tipo: 'neg' }, { texto: '−estabilidade', tipo: 'neg' }, { texto: '−índice democrático', tipo: 'neg' }, { texto: '+polarização', tipo: 'pos' }],
          onOk: () => {
            E.atritoSTF = clamp(num(E.atritoSTF) + 20, 0, 100);
            E.estabilidade = clamp(num(E.estabilidade) - 10, 0, 100);
            E.indiceDemocratico = clamp(num(E.indiceDemocratico) - 8, 0, 100);
            E.polarizacao = clamp(num(E.polarizacao) + 12, 0, 100);
            E.confiancaInstituicoes.stf = clamp(num(E.confiancaInstituicoes.stf) - 8, 5, 95);
            if (M() && M().log) M().log('CRISE INSTITUCIONAL: ataque público ao STF eleva a tensão entre os Poderes.', 'crise');
            toast('Atrito com o STF elevado. O país observa.', 'crise', 6000);
            marcarSujo(); renderTudo();
          }
        });
        return;
      }
      const novaLei = btn.closest('#btn-nova-lei');
      if (novaLei) {
        const pauta = (M() && M().pautaDisponivel) ? M().pautaDisponivel() : [];
        abrirModalGenerico('Propor novo projeto',
          '<p class="muted" style="margin-bottom:10px;">Projetos disponíveis para envio imediato ao Congresso:</p>' +
          '<div class="tech-list">' + pauta.filter(l => !l.vigente).map(l =>
            '<div class="tech-item"><div><b>' + esc(l.nome) + '</b><small>' + esc(l.desc) + '</small></div><span class="ti-cost">' + F.int(l.custoCP) + ' CP</span>' +
            '<button class="btn-mini btn-mini--xs" data-lei-propor2="' + esc(l.id) + '">Enviar</button></div>').join('') + '</div>');
        return;
      }
      const propor2 = btn.closest('[data-lei-propor2]');
      if (propor2) { if (SB.closeModal) SB.closeModal('modal-generico'); agir(M().proporLei, [propor2.getAttribute('data-lei-propor2')]); return; }

      /* ---- legislativo rápido ---- */
      const legis = btn.closest('[data-legis]');
      if (legis) {
        const a = legis.getAttribute('data-legis');
        if (a === 'mp') {
          const pend = (M() && M().pautaDisponivel ? M().pautaDisponivel() : []).filter(l => l.tipo !== 'PEC' && !l.vigente);
          abrirModalGenerico('Editar Medida Provisória',
            '<p class="muted" style="margin-bottom:10px;">MPs têm efeito imediato mas caducam em 120 dias se não votadas. Máximo de 3 simultâneas.</p>' +
            '<div class="tech-list">' + pend.map(l => '<div class="tech-item"><div><b>' + esc(l.nome) + '</b><small>' + esc(l.desc) + '</small></div><span class="ti-cost">' + esc(l.tipo) + '</span>' +
              '<button class="btn-mini btn-mini--xs" data-mp-editar="' + esc(l.id) + '">Editar MP</button></div>').join('') + '</div>');
        } else if (a === 'decreto') {
          E.capitalPolitico = clamp(num(E.capitalPolitico) - 6, 0, 250);
          E.eficienciaDecreto = num(E.eficienciaDecreto || 0) + 1;
          if (M() && M().log) M().log('DECRETO presidencial editado para regulamentar política existente (−6 CP).', 'politica');
          toast('Decreto editado. Efeito limitado, sem precisar do Congresso.', 'sucesso');
          marcarSujo(); renderTudo();
        } else if (a === 'urgencia') {
          const tram = E.leisTramitando || [];
          if (!tram.length) { toast('Nenhum projeto em tramitação para acelerar.', 'aviso'); return; }
          if (num(E.capitalPolitico) < 12) { toast('São necessários 12 CP.', 'aviso'); return; }
          E.capitalPolitico -= 12;
          tram.forEach(t => { t.mesAtual = num(t.mesAtual) + 2; });
          toast('Regime de urgência aprovado: tramitação acelerada em 2 meses.', 'sucesso');
          marcarSujo(); renderTudo();
        } else if (a === 'veto-derrubado') {
          E.desgastePolitico += 4;
          E.congressoApoio = clamp(num(E.congressoApoio) - 3, 2, 98);
          toast('Veto presidencial derrubado em sessão conjunta: +4 desgaste.', 'aviso');
          marcarSujo(); renderTudo();
        }
        return;
      }
      const mpEditar = btn.closest('[data-mp-editar]');
      if (mpEditar) { if (SB.closeModal) SB.closeModal('modal-generico'); agir(M().editarMP, [mpEditar.getAttribute('data-mp-editar')]); return; }

      /* ---- mandato / info ---- */
      const mandato = btn.closest('#btn-mandato-info');
      if (mandato) {
        const res = (M() && M().resumoCampanha) ? M().resumoCampanha() : {};
        abrirModalGenerico('Mandato Presidencial',
          '<div class="insp-kpis">' +
          kpi('Presidente', esc((E.presidente || {}).nome)) + kpi('Idade', F.int((E.presidente || {}).idade)) +
          kpi('Estado de origem', esc((E.presidente || {}).estadoNatal)) + kpi('Formação', esc((E.presidente || {}).formacao)) +
          kpi('Traço', esc(((DADOS().tracosPresidenciais || {})[(E.presidente || {}).traco] || {}).nome || E.traco)) +
          kpi('Vice', esc((E.presidente || {}).vice || '—')) +
          kpi('Partido', esc((E.partido || {}).sigla) + ' • ' + F.int((E.partido || {}).cadeiras) + ' dep.') +
          kpi('Início', 'Janeiro de 2026') + kpi('Data atual', esc(M() ? M().dataExtenso() : '')) +
          kpi('Turno', F.int(E.turno) + ' / 48') + kpi('Fase', esc(E.fase)) +
          kpi('Cenário', esc(((DADOS().cenarios || {})[E.cenario] || {}).nome || E.cenario)) +
          kpi('Dificuldade', esc(((DADOS().dificuldades || {})[E.dificuldade] || {}).nome || E.dificuldade)) +
          kpi('Semente', esc(E.seed)) +
          '</div>' +
          '<div class="insp-section"><h4>Formação presidencial</h4><p class="muted">' + esc((((DADOS().formacoesPresidenciais || {})[E.formacao] || {}).bonus) || '') + '</p></div>' +
          '<div class="insp-section"><h4>Vitórias alcançadas</h4><div class="mod-list">' +
          ((E.vitorias || []).length ? (E.vitorias || []).map(v => pill(((DADOS().condicoesVitoria || {})[v] || { nome: v }).nome, 'pos')).join('') : '<span class="muted">Nenhuma ainda.</span>') + '</div></div>' +
          '<div class="insp-section"><h4>Conquistas</h4><div class="mod-list">' +
          ((E.conquistas || []).length ? (E.conquistas || []).map(c => pill(((listaParaLista(DADOS().conquistas).filter(x => x.id === c)[0]) || { nome: c }).nome, 'pos')).join('') : '<span class="muted">Nenhuma ainda.</span>') + '</div></div>');
        return;
      }

      /* ---- misc: criar estatal / marco legal ---- */
      const criarEstatal = btn.closest('#btn-criar-estatal');
      if (criarEstatal) {
        if (num(E.tesouro) < 12) { toast('Criar uma estatal exige R$ 12 bi de capitalização.', 'aviso'); return; }
        E.tesouro = r1(num(E.tesouro) - 12);
        const nome = prompt('Nome da nova estatal:', 'Empresa Brasil de ' + ['Tecnologia', 'Logística', 'Energia', 'Fármacos'][Math.floor(Math.random() * 4)]) || 'Nova Estatal';
        E.estatais.push({ id: 'est_' + Date.now(), nome: nome, setor: 'Novo', controlePublico: 100, lucroAnual: 0, eficiencia: 45, riscoGovernanca: 40, empregados: 800, dividendosAoTesouro: 0, desc: 'Criada durante o mandato de ' + (E.presidente || {}).nome + '.', acoes: { aportar: { custo: 5 } } });
        if (M() && M().log) M().log('ESTATAL CRIADA: ' + nome + ' instituída com R$ 12 bi de capitalização.', 'economia');
        toast(nome + ' criada.', 'sucesso');
        marcarSujo(); renderTudo();
        return;
      }
      const marcoLegal = btn.closest('#btn-marco-legal');
      if (marcoLegal) {
        (E.estatais || []).forEach(s => { s.riscoGovernanca = clamp(num(s.riscoGovernanca || s.riscoGovernance || 20) - 12, 0, 100); s.eficiencia = clamp(num(s.eficiencia) + 6, 5, 99); });
        if (num(E.capitalPolitico) < 15) { toast('São necessários 15 CP.', 'aviso'); return; }
        E.capitalPolitico -= 15;
        toast('Marco legal das estatais atualizado: −12 risco de governança, +6 eficiência.', 'sucesso');
        marcarSujo(); renderTudo();
        return;
      }
      const criarMin = btn.closest('#btn-criar-ministerio');
      if (criarMin) {
        const nome = prompt('Nome do novo ministério:', 'Ministério do Empreendedorismo');
        if (!nome) return;
        const id = 'm_' + String(nome).toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 24);
        E.gabinete[id] = null;
        E._ministeriosCustom = E._ministeriosCustom || {};
        E._ministeriosCustom[id] = { nome: nome, icon: '🗂️', peso: 0.5 };
        if (DADOS().esplanada) DADOS().esplanada[id] = { nome: nome, icon: '🗂️', peso: 0.5 };
        if (M() && M().log) M().log('NOVO MINISTÉRIO criado: ' + nome + ' (custo administrativo permanente).', 'politica');
        toast(nome + ' criado. Nomeie um titular.', 'sucesso');
        marcarSujo(); renderTudo();
        return;
      }
      const novaPesquisaBtn = btn.closest('#btn-nova-lei');
      if (novaPesquisaBtn) return;

      /* ---- unidades militares ---- */
      const unRef = btn.closest('[data-unidade-reforcar]');
      if (unRef) {
        if (num(E.tesouro) < 2) { toast('Caixa insuficiente (R$ 2 bi).', 'aviso'); return; }
        E.tesouro = r1(num(E.tesouro) - 2);
        E.defesa.prontidaoGeral = clamp(num(E.defesa.prontidaoGeral) + 1.5, 3, 100);
        toast('Unidade reforçada: +1,5 prontidão geral.', 'sucesso');
        marcarSujo(); renderTudo();
        return;
      }
      const unMov = btn.closest('[data-unidade-mover]');
      if (unMov) {
        E.defesa.prontidaoGeral = clamp(num(E.defesa.prontidaoGeral) - 2, 3, 100);
        (E.defesa.teatros || []).forEach(t => { t.tensao = clamp(num(t.tensao) - 3, 0, 100); });
        toast('Unidade realocada: −2 prontidão temporária, −3 tensão nos teatros.', 'info');
        marcarSujo(); renderTudo();
        return;
      }

      /* ---- mapa: crise ---- */
      const mapaCrise = btn.closest('#btn-mapa-crise');
      if (mapaCrise) {
        const lista = (E.estados || []).filter(e => num(e.aprovacaoLocal) < 32 || num(e.criminalidade) > 70 || num(e.balancoEnergia) < 75);
        abrirModalGenerico('UFs em situação crítica',
          lista.length ? '<div class="tech-list">' + lista.map(e =>
            '<div class="tech-item"><div><b>' + esc(e.nome) + ' (' + esc(e.uf) + ')</b><small>Aprovação ' + F.int(e.aprovacaoLocal) + '% • crime ' + F.int(e.criminalidade) + '% • energia ' + F.int(e.balancoEnergia) + '%</small></div>' +
            '<button class="btn-mini btn-mini--xs" data-ir-uf="' + esc(e.uf) + '">Inspecionar</button></div>').join('') + '</div>'
            : '<p class="muted">Nenhuma UF em estado crítico. Excelente notícia.</p>');
        return;
      }
      const irUf = btn.closest('[data-ir-uf]');
      if (irUf) {
        if (SB.closeModal) SB.closeModal('modal-generico');
        const uf = irUf.getAttribute('data-ir-uf');
        if (SB.trocarAba) SB.trocarAba('tab-mapa');
        UI.aba = 'tab-mapa';
        const path = document.getElementById('BR-' + uf);
        if (path) path.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        else window.SB_selecionarUF(uf);
        return;
      }
    });

    /* ---- mudanças (change) ---- */
    document.addEventListener('change', function (ev) {
      const t = ev.target;
      if (!t) return;
      const E = window.Estado;
      if (!motorPronto()) return;

      if (t.id === 'map-filter') { renderMapa(t.value); return; }
      if (t.id === 'chain-sort') { renderCadeias(); return; }
      if (t.id === 'partido-filtro' || t.id === 'lei-filtro') { renderCongresso(); return; }
      if (t.id === 'pais-filtro') { renderDiplomacia(); return; }
      if (t.id === 'focus-branch') { renderFocos(); return; }
      if (t.id === 'estrato-sort') {
        const crit = t.value;
        const keys = Object.keys(E.populacao || {});
        keys.sort((a, b) => {
          if (crit === 'tamanho') return num(E.populacao[b].popNacional) - num(E.populacao[a].popNacional);
          if (crit === 'satisfacao') return num(E.populacao[a].satisfacao) - num(E.populacao[b].satisfacao);
          if (crit === 'renda') return num(E.populacao[b].rendaAtual) - num(E.populacao[a].rendaAtual);
          return num(E.populacao[b].radicalizacao) - num(E.populacao[a].radicalizacao);
        });
        const novo = {};
        keys.forEach(k => { novo[k] = E.populacao[k]; });
        E.populacao = novo;
        renderSociedade();
        return;
      }
      if (t.name === 'regime-cambio') { agir(M().definirRegimeCambio, [t.value]); return; }
      if (t.name === 'bc-auto') { agir(M().definirAutonomiaBC, [t.value]); return; }
      if (t.name === 'postura') {
        E.defesa.posturaEstrategica = t.value;
        const mult = t.value === 'defensiva' ? -0.1 : t.value === 'expansiva' ? 0.25 : 0;
        E.orcamento.defesa = clamp(num(E.orcamento.defesa) * (1 + mult), 2, 60);
        E.defesa.prontidaoGeral = clamp(num(E.defesa.prontidaoGeral) + (t.value === 'expansiva' ? 8 : t.value === 'defensiva' ? -6 : 0), 3, 100);
        toast('Postura estratégica: ' + t.value + '.', 'info');
        marcarSujo(); renderTudo();
        return;
      }
      if (t.name === 'alerta') {
        E.nivelAlerta = t.value;
        const custos = { normal: 0, vigilancia: 0.6, prontidao: 1.8, mobilizacao: 4.2 };
        E.orcamento.defesa = clamp(num(E.orcamento.defesa) + num(custos[t.value]), 2, 80);
        if (M() && M().log) M().log('ALERTA: nível das Forças Armadas elevado para "' + t.value + '".', 'defesa');
        toast('Nível de alerta: ' + t.value + ' (custo mensal ajustado).', 'aviso');
        marcarSujo(); renderTudo();
        return;
      }
      if (t.name === 'mig') {
        E.politicaMigratoria = t.value;
        if (t.value === 'aberta') { E.softPower = clamp(num(E.softPower) + 3, 0, 100); E.polarizacao = clamp(num(E.polarizacao) + 4, 0, 100); }
        if (t.value === 'restritiva') { E.softPower = clamp(num(E.softPower) - 5, 0, 100); E.aprovacao = clamp(num(E.aprovacao) + 2, 3, 98); }
        toast('Política migratória: ' + t.value + '.', 'info');
        marcarSujo(); renderTudo();
        return;
      }
      if (t.name === 'seg') {
        E.diretrizSeguranca = t.value;
        if (t.value === 'repressiva') { (E.estados || []).forEach(e => { e.criminalidade = clamp(num(e.criminalidade) - 4, 3, 99); }); E.direitosHumanos = clamp(num(E.direitosHumanos || 60) - 8, 0, 100); }
        if (t.value === 'social') { E.pobreza = clamp(num(E.pobreza) - 0.6, 1, 65); }
        toast('Diretriz de segurança: ' + t.value + '.', 'info');
        marcarSujo(); renderTudo();
        return;
      }
      if (t.name === 'recruta') {
        E.defesa.modeloRecrutamento = t.value;
        if (t.value === 'profissional') { E.defesa.prontidaoGeral = clamp(num(E.defesa.prontidaoGeral) + 6, 3, 100); E.orcamento.defesa = clamp(num(E.orcamento.defesa) + 2, 2, 80); }
        if (t.value === 'massa') { E.defesa.efetivoTotal = num(E.defesa.efetivoTotal) + 90000; E.desemprego = clamp(num(E.desemprego) - 0.5, 2.5, 30); }
        toast('Modelo de recrutamento: ' + t.value + '.', 'info');
        marcarSujo(); renderTudo();
        return;
      }
      if (t.name === 'diplo') {
        E.diretrizExterna = t.value;
        if (M() && M().log) M().log('POLÍTICA EXTERNA: diretriz alterada para "' + t.value + '".', 'diplomacia');
        toast('Diretriz externa: ' + t.value + '. As relações bilaterais vão se ajustar ao longo dos meses.', 'info');
        marcarSujo(); renderTudo();
        return;
      }
      if (t.id === 'diario-filtro' || t.id === 'diario-busca') { renderDiario(); return; }
    });

    /* ---- inputs contínuos ---- */
    document.addEventListener('input', function (ev) {
      const t = ev.target;
      if (!t || !motorPronto()) return;
      const E = window.Estado;
      const setTexto = (sel, txt) => { const el = $(sel); if (el) el.textContent = txt; };

      if (t.id === 'pais-busca') { renderDiplomacia(); return; }
      if (t.id === 'diario-busca') { renderDiario(); return; }

      if (t.id === 'slider-selic') { setTexto('#lbl-selic-slider', F.d2(t.value) + '%'); return; }
      if (t.id === 'slider-meta-inflacao') { setTexto('#lbl-meta-inflacao', F.d1(t.value) + '%'); return; }
      if (t.id === 'slider-compulsorio') { setTexto('#lbl-compulsorio', F.int(t.value) + '%'); return; }
      if (t.id === 'slider-intervencao') { const v = parseInt(t.value, 10); setTexto('#lbl-intervencao', v > 0 ? 'Vendendo dólares' : v < 0 ? 'Comprando dólares' : 'Neutra'); return; }
      if (t.id === 'slider-saude') { setTexto('#lbl-inv-saude', F.bi1(t.value)); return; }
      if (t.id === 'slider-educacao') { setTexto('#lbl-inv-educacao', F.bi1(t.value)); return; }
      if (t.id === 'slider-seguranca') { setTexto('#lbl-orc-seguranca', F.bi1(t.value) + '/mês'); return; }
      if (t.id === 'slider-defesa') { setTexto('#lbl-orc-defesa', F.bi1(t.value)); return; }
      if (t.id === 'slider-intel') { setTexto('#lbl-orc-intel', F.bi1(num(t.value) / 100) + '/mês'); return; }
      if (t.id === 'slider-emendas') { setTexto('#lbl-emendas', F.int(t.value) + '% — liberação alta compra apoio e derruba caixa'); return; }
      if (t.id === 'slider-contingencia') { setTexto('#lbl-contingencia', F.int(t.value) + '% das despesas discricionárias bloqueadas'); return; }

      const taxRow = t.closest ? t.closest('.tax-row') : null;
      if (taxRow && t.type === 'range') {
        const id = taxRow.getAttribute('data-tax');
        const def = (DADOS().impostosDefinicoes || {})[id] || {};
        const val = parseFloat(t.value);
        const lab = taxRow.querySelector('.val');
        if (lab) lab.textContent = F.d2(val) + (def.unidade === '%' ? '%' : ' ' + (def.unidade || ''));
        atualizarSimuladorTributarioLocal(id, val);
        return;
      }
    });

    /* ---- commit (change) de sliders econômicos ---- */
    document.addEventListener('change', function (ev) {
      const t = ev.target;
      if (!t || t.type !== 'range' || !motorPronto()) return;
      const E = window.Estado;
      const v = parseFloat(t.value);

      if (t.id === 'slider-selic') { agir(M().definirSelic, [v]); return; }
      if (t.id === 'slider-meta-inflacao') { agir(M().definirMetaInflacao, [v]); return; }
      if (t.id === 'slider-compulsorio') { agir(M().definirCompulsorio, [v]); return; }
      if (t.id === 'slider-intervencao') { agir(M().definirIntervencaoCambio, [v]); return; }
      if (t.id === 'slider-contingencia') { agir(M().definirContingenciamento, [v]); return; }
      if (t.id === 'slider-saude') { agir(M().definirOrcamento, ['saude', v]); return; }
      if (t.id === 'slider-educacao') { agir(M().definirOrcamento, ['educacao', v]); return; }
      if (t.id === 'slider-seguranca') { agir(M().definirOrcamento, ['seguranca', v]); return; }
      if (t.id === 'slider-defesa') { agir(M().definirOrcamento, ['defesa', v]); return; }
      if (t.id === 'slider-emendas') {
        E.emendasExecucaoPct = clamp(v, 0, 100);
        E.emendasTransparencia = clamp(100 - v * 0.75, 0, 100);
        toast('Execução de emendas ajustada para ' + F.int(v) + '%.', 'info', 2200);
        marcarSujo(); renderTudo(); salvarSilencioso();
        return;
      }
      if (t.id === 'slider-intel') {
        E.inteligencia = clamp(num(E.inteligencia) + (v - 420) * 0.02, 0, 200);
        E.tesouro = r1(num(E.tesouro) - (v - 420) * 0.002);
        toast('Orçamento sigiloso ajustado: ' + F.bi1(v / 100) + '/mês.', 'info', 2200);
        marcarSujo(); renderTudo();
        return;
      }
      const taxRow = t.closest ? t.closest('.tax-row') : null;
      if (taxRow) {
        const id = taxRow.getAttribute('data-tax');
        if (Math.abs(num(E.impostoDetalhado[id]) - v) > 0.0001) agir(M().definirImposto, [id, v], { silencioso: false });
        return;
      }
    });
  }

  /** Simulador instantâneo enquanto o usuário arrasta o slider de imposto */
  function atualizarSimuladorTributarioLocal(idAlterado, valor) {
    const E = window.Estado;
    if (!E) return;
    const backup = num(E.impostoDetalhado[idAlterado]);
    E.impostoDetalhado[idAlterado] = valor;
    atualizarSimuladorTributario();
    E.impostoDetalhado[idAlterado] = backup;
  }

  /* ===================================================================
     20) LISTENERS DOS EVENTOS DO MOTOR
  =================================================================== */
  function bindMotorEvents() {
    document.addEventListener('soberania:turno', function () {
      marcarSujo();
      renderTudo();
    });
    document.addEventListener('soberania:nova-campanha', function () { marcarSujo(); renderTudo(); });
    document.addEventListener('soberania:carregado', function () { marcarSujo(); renderTudo(); checarEventos(); });
    document.addEventListener('soberania:evento', function (ev) {
      const evento = ev.detail && ev.detail.evento;
      if (evento && (evento.pausarJogo || (evento.severidade === 'critica'))) abrirModalEvento(evento);
      else if (evento) toast('Novo assunto na Central de Alertas: ' + (evento.titulo || ''), 'aviso', 4200);
      renderDrawerAlertas();
      renderHUD();
    });
    document.addEventListener('soberania:conquista', function (ev) {
      const c = ev.detail && ev.detail.conquista;
      if (c) { abrirConquista(c); toast('Conquista: ' + (c.nome || ''), 'conquista', 5200); }
    });
    document.addEventListener('soberania:fimdejogo', function (ev) {
      const fim = ev.detail && ev.detail.fim;
      if (fim) setTimeout(() => abrirFimDeJogo(fim), 500);
    });
    document.addEventListener('soberania:lei', function (ev) {
      const l = ev.detail && ev.detail.lei;
      if (l) toast('Lei sancionada: ' + (l.nome || ''), 'sucesso', 5200);
    });
    document.addEventListener('soberania:foco', function (ev) {
      const f = ev.detail && ev.detail.foco;
      if (f) toast('Foco nacional concluído: ' + (f.nome || ''), 'conquista', 5200);
    });
    document.addEventListener('soberania:guerra', function () { toast('⚔ O Brasil está em guerra.', 'crise', 8000); });
    document.addEventListener('soberania:velocidade', function (ev) { if (ev.detail) aplicarVelocidade(ev.detail.modo); });
  }

  /* ===================================================================
     21) TOOLTIPS NATIVOS ENRIQUECIDOS
  =================================================================== */
  function bindTooltips() {
    const tip = document.getElementById('sb-tooltip');
    if (!tip) return;
    let alvo = null;
    document.addEventListener('mouseover', function (e) {
      if ((SB.settings || {}).tooltips === false) return;
      const el = e.target.closest ? e.target.closest('[title]') : null;
      if (!el || el === alvo) return;
      const txt = el.getAttribute('title');
      if (!txt || txt.length < 12) return;
      alvo = el;
      el.setAttribute('data-title', txt);
      el.removeAttribute('title');
      const partes = txt.split('\n');
      tip.innerHTML = '<b>' + esc(partes[0]) + '</b>' + (partes.slice(1).map(p => '<small>' + esc(p) + '</small>').join(''));
      tip.style.display = 'block';
      posicionar(tip, e);
    });
    document.addEventListener('mousemove', function (e) { if (tip.style.display === 'block') posicionar(tip, e); });
    document.addEventListener('mouseout', function (e) {
      const el = e.target.closest ? e.target.closest('[data-title]') : null;
      if (el) { el.setAttribute('title', el.getAttribute('data-title')); el.removeAttribute('data-title'); }
      if (alvo && (!e.relatedTarget || !alvo.contains(e.relatedTarget))) { tip.style.display = 'none'; alvo = null; }
    });
    function posicionar(el, e) {
      const w = el.offsetWidth || 220, h = el.offsetHeight || 60;
      let x = e.clientX + 16, y = e.clientY + 18;
      if (x + w > window.innerWidth - 10) x = e.clientX - w - 12;
      if (y + h > window.innerHeight - 10) y = e.clientY - h - 12;
      el.style.left = Math.max(8, x) + 'px';
      el.style.top = Math.max(8, y) + 'px';
    }
  }

  /* ===================================================================
     22) INICIALIZAÇÃO
  =================================================================== */
  function boot() {
    if (UI.jaInicializado) return;
    UI.jaInicializado = true;

    bindRouter();
    bindMotorEvents();
    bindTooltips();

    // botão de avançar (garantia, caso o inline não esteja presente)
    const btnNext = document.getElementById('btn-next-turn');
    if (btnNext && !btnNext.__sbBound) {
      btnNext.__sbBound = true;
      btnNext.addEventListener('click', function (e) {
        e.stopImmediatePropagation();
        avancarTurno();
      });
    }

    // save existente?
    const btnLoad = document.getElementById('btn-load-save');
    if (btnLoad && M() && M().haSave && M().haSave()) {
      const info = M().infoSave ? M().infoSave() : null;
      btnLoad.style.display = '';
      btnLoad.textContent = info ? ('CONTINUAR MANDATO — ' + (info.data || '') + ' (turno ' + (info.turno || '?') + ')') : 'CONTINUAR MANDATO SALVO';
    }

    // velocidade inicial
    const vel = (SB.settings || {}).velocidade;
    const mapa = ['btn-speed-pause', 'btn-speed-play', 'btn-speed-fast'];
    if (mapa[vel]) { const b = document.getElementById(mapa[vel]); if (b) b.click(); }

    // se já havia estado carregado (hot reload), renderiza
    if (motorPronto()) {
      const game = document.getElementById('screen-game');
      const setup = document.getElementById('screen-setup');
      if (game && setup && !game.classList.contains('active') && window.Estado.turno > 0) {
        // mantém no setup: o jogador decide continuar ou recomeçar
      }
      marcarSujo();
      renderTudo();
    }

    // redesenha gráficos ao redimensionar
    let tResize = null;
    window.addEventListener('resize', function () {
      clearTimeout(tResize);
      tResize = setTimeout(function () { if (motorPronto()) { renderGraficos(); renderCongressoPlenario(); } }, 220);
    });

    // atalho extra: salvar com Ctrl+S
    document.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (window.SB_salvar) window.SB_salvar();
      }
    });

    // aviso ao sair sem salvar
    window.addEventListener('beforeunload', function (e) {
      if (motorPronto() && !(window.Estado.regras || {}).ironman) {
        try { M().salvar(true); } catch (err) {}
      }
    });

    if (typeof console !== 'undefined' && console.info) {
      console.info('%c[SOBERANIA 2026] ui.js v8.0 carregado ✔', 'color:#ffdf00;font-weight:bold');
      console.info('%cDica de desenvolvedor: SoberaniaUI, Motor.debug.novaCampanha() e Motor.debug.simular(48)', 'color:#8b9bb4');
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  // API pública para depuração
  window.SoberaniaRender = {
    tudo: renderTudo, hud: renderHUD, mapa: renderMapa, inspetor: renderInspector,
    economia: renderEconomia, sociedade: renderSociedade, congresso: renderCongresso,
    focos: renderFocos, defesa: renderDefesa, diplomacia: renderDiplomacia, diario: renderDiario,
    graficos: renderGraficos, turno: avancarTurno, abrirEvento: abrirModalEvento,
    abrirKPI: abrirKPI, abrirFimDeJogo: abrirFimDeJogo, Chart: Chart, UI: UI
  };

})();

Vou entregar o módulo mobile como um bloco para adicionar ao `ui.js` existente. Ele detecta touch automaticamente e não interfere no desktop.

**Onde colar:** dentro da IIFE do `ui.js`, logo antes da função `boot()` (seção 22). Depois adiciono a chamada `Mobile.init()` dentro do `boot()`.

```javascript
/* =====================================================================
   24) MOBILE ADAPTER — touch, bottom nav, pinch-zoom, swipe
   Só ativa quando (pointer: coarse) ou largura <= 900px.
   No desktop, Mobile.init() retorna imediatamente sem tocar em nada.
===================================================================== */
const Mobile = {
  ativo: false,
  bottomNav: null,
  moreSheet: null,
  moreAberto: false,
  mapa: { scale: 1, tx: 0, ty: 0, alvo: null, ultimoToque: null, pincaDist: 0, arrastando: false },
  swipe: { alvo: null, startY: 0, ativo: false },

  /* ---- Detecção ---- */
  detectar() {
    const touch = window.matchMedia('(pointer: coarse)').matches;
    const estreito = window.innerWidth <= 900;
    return touch || estreito;
  },

  init() {
    if (!this.detectar()) return;
    this.ativo = true;
    document.documentElement.classList.add('is-mobile');
    this.injetarBottomNav();
    this.injetarMoreSheet();
    this.configurarMapaTouch();
    this.configurarSwipeModal();
    this.configurarTapTooltip();
    this.ajustarChartsMobile();
    this.bindOrientacao();
    this.bindResize();
    // Reaplica estado da aba ativa
    this.sincronizarBottomNav();
  },

  /* ---- Bottom Navigation ---- */
  injetarBottomNav() {
    if (document.querySelector('.mobile-bottomnav')) return;
    const nav = document.createElement('nav');
    nav.className = 'mobile-bottomnav';
    nav.setAttribute('role', 'navigation');
    nav.setAttribute('aria-label', 'Navegação principal');

    const itens = [
      { id: 'tab-mapa', icon: '🗺️', label: 'Mapa' },
      { id: 'tab-economia', icon: '📊', label: 'Economia' },
      { id: 'tab-congresso', icon: '🏛️', label: 'Congresso' },
      { id: 'tab-defesa', icon: '🛡️', label: 'Defesa' },
      { id: 'mais', icon: '⋯', label: 'Mais' }
    ];

    itens.forEach(item => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('data-mbn', item.id);
      btn.innerHTML =
        '<span class="mbn-icon">' + item.icon + '</span>' +
        '<span class="mbn-label">' + item.label + '</span>' +
        (item.id === 'tab-congresso' ? '<span class="mbn-badge" id="mbn-badge-eventos"></span>' : '');
      btn.addEventListener('click', () => this.aoClicarNav(item.id));
      nav.appendChild(btn);
    });

    document.body.appendChild(nav);
    this.bottomNav = nav;
    this.atualizarBadge();
  },

  aoClicarNav(id) {
    if (id === 'mais') {
      this.toggleMoreSheet();
      return;
    }
    this.fecharMoreSheet();
    if (SB.trocarAba) SB.trocarAba(id);
    UI.aba = id;
    this.sincronizarBottomNav();
    renderAbaAtual(true);
    // Scroll para o topo ao trocar de aba
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  sincronizarBottomNav() {
    if (!this.bottomNav) return;
    const abaAtual = UI.aba || 'tab-mapa';
    const principais = ['tab-mapa', 'tab-economia', 'tab-congresso', 'tab-defesa'];
    $$('.mobile-bottomnav button').forEach(btn => {
      const id = btn.getAttribute('data-mbn');
      const ativo = id === abaAtual || (id === 'mais' && principais.indexOf(abaAtual) === -1);
      btn.classList.toggle('active', ativo);
    });
  },

  atualizarBadge() {
    const badge = document.getElementById('mbn-badge-eventos');
    if (!badge) return;
    const E = window.Estado;
    if (!E || !motorPronto()) { badge.textContent = ''; return; }
    const pend = (M() && M().listaEventosPendentes) ? M().listaEventosPendentes().length : 0;
    badge.textContent = pend > 0 ? String(pend) : '';
  },

  /* ---- More Sheet (abas secundárias) ---- */
  injetarMoreSheet() {
    if (document.querySelector('.mobile-moresheet')) return;
    const sheet = document.createElement('div');
    sheet.className = 'mobile-moresheet';
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-label', 'Mais seções');

    const secundarias = [
      { id: 'tab-sociedade', icon: '👥', label: 'Sociedade' },
      { id: 'tab-focos', icon: '🎯', label: 'Focos & Tech' },
      { id: 'tab-diplo', icon: '🌎', label: 'Diplomacia' },
      { id: 'tab-diario', icon: '📰', label: 'Diário' },
      { id: 'acao-config', icon: '⚙️', label: 'Configurações' },
      { id: 'acao-salvar', icon: '💾', label: 'Salvar' },
      { id: 'acao-ajuda', icon: '❔', label: 'Ajuda' },
      { id: 'acao-reiniciar', icon: '↺', label: 'Reiniciar' }
    ];

    const grid = document.createElement('div');
    grid.className = 'mobile-moresheet-grid';
    secundarias.forEach(item => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('data-mbn', item.id);
      btn.innerHTML = '<span class="mbn-icon">' + item.icon + '</span><span>' + item.label + '</span>';
      btn.addEventListener('click', () => this.aoClicarMore(item.id));
      grid.appendChild(btn);
    });
    sheet.appendChild(grid);

    // Scrim para fechar ao tocar fora
    const scrim = document.createElement('div');
    scrim.className = 'mobile-moresheet-scrim';
    scrim.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:99;opacity:0;pointer-events:none;transition:opacity .25s;';
    scrim.addEventListener('click', () => this.fecharMoreSheet());

    document.body.appendChild(scrim);
    document.body.appendChild(sheet);
    this.moreSheet = sheet;
    this.moreScrim = scrim;
  },

  aoClicarMore(id) {
    this.fecharMoreSheet();
    if (id.indexOf('acao-') === 0) {
      const acao = id.replace('acao-', '');
      if (acao === 'config') { const b = document.getElementById('btn-settings'); if (b) b.click(); }
      else if (acao === 'salvar') { if (window.SB_salvar) window.SB_salvar(); }
      else if (acao === 'ajuda') { if (SB.openModal) SB.openModal('modal-ajuda'); }
      else if (acao === 'reiniciar') { const b = document.getElementById('btn-reset-save'); if (b) b.click(); }
      return;
    }
    if (SB.trocarAba) SB.trocarAba(id);
    UI.aba = id;
    this.sincronizarBottomNav();
    renderAbaAtual(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  toggleMoreSheet() {
    if (this.moreAberto) this.fecharMoreSheet();
    else this.abrirMoreSheet();
  },
  abrirMoreSheet() {
    if (!this.moreSheet) return;
    this.moreAberto = true;
    this.moreSheet.classList.add('open');
    this.moreScrim.style.opacity = '1';
    this.moreScrim.style.pointerEvents = 'auto';
    // Marca a aba ativa se for secundária
    const principais = ['tab-mapa', 'tab-economia', 'tab-congresso', 'tab-defesa'];
    $$('.mobile-moresheet-grid button').forEach(btn => {
      const id = btn.getAttribute('data-mbn');
      btn.classList.toggle('active', id === UI.aba && principais.indexOf(id) === -1);
    });
  },
  fecharMoreSheet() {
    if (!this.moreSheet) return;
    this.moreAberto = false;
    this.moreSheet.classList.remove('open');
    this.moreScrim.style.opacity = '0';
    this.moreScrim.style.pointerEvents = 'none';
  },

  /* ---- Mapa: pinch-zoom + pan + tap ---- */
  configurarMapaTouch() {
    const wrapper = document.getElementById('brazil-map-container');
    const svg = document.getElementById('brazil-map-svg');
    if (!wrapper || !svg) return;
    this.mapa.alvo = svg;
    this.mapa.wrapper = wrapper;

    // Estado inicial
    this.aplicarTransformMapa();

    let dedos = [];
    let distInicial = 0;
    let scaleInicial = 1;
    let centroInicial = { x: 0, y: 0 };
    let panStart = { x: 0, y: 0, tx: 0, ty: 0 };
    let movendo = false;
    let toqueUnicoInicio = 0;
    let toqueUnicoPos = { x: 0, y: 0 };

    const distancia = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const centro = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
    const rect = () => wrapper.getBoundingClientRect();

    const onTouchStart = (e) => {
      dedos = Array.from(e.touches).map(t => {
        const r = rect();
        return { x: t.clientX - r.left, y: t.clientY - r.top };
      });
      if (dedos.length === 1) {
        movendo = true;
        panStart = { x: dedos[0].x, y: dedos[0].y, tx: this.mapa.tx, ty: this.mapa.ty };
        toqueUnicoInicio = Date.now();
        toqueUnicoPos = { x: dedos[0].x, y: dedos[0].y };
      } else if (dedos.length === 2) {
        movendo = false;
        distInicial = distancia(dedos[0], dedos[1]);
        scaleInicial = this.mapa.scale;
        centroInicial = centro(dedos[0], dedos[1]);
      }
    };

    const onTouchMove = (e) => {
      e.preventDefault(); // impede scroll da página durante o gesto
      const r = rect();
      dedos = Array.from(e.touches).map(t => ({ x: t.clientX - r.left, y: t.clientY - r.top }));

      if (dedos.length === 1 && movendo) {
        const dx = dedos[0].x - panStart.x;
        const dy = dedos[0].y - panStart.y;
        this.mapa.tx = panStart.tx + dx;
        this.mapa.ty = panStart.ty + dy;
        this.limitarPan();
        this.aplicarTransformMapa();
      } else if (dedos.length === 2) {
        const distAtual = distancia(dedos[0], dedos[1]);
        const centroAtual = centro(dedos[0], dedos[1]);
        const fator = distAtual / (distInicial || 1);
        const novoScale = clamp(scaleInicial * fator, 0.6, 5);

        // Zoom em direção ao centro da pinça
        const wr = wrapper.getBoundingClientRect();
        const cx = centroInicial.x;
        const cy = centroInicial.y;
        const escalaDelta = novoScale / this.mapa.scale;
        this.mapa.tx = cx - (cx - this.mapa.tx) * escalaDelta;
        this.mapa.ty = cy - (cy - this.mapa.ty) * escalaDelta;
        this.mapa.scale = novoScale;

        // Pan adicional se o centro se moveu
        this.mapa.tx += centroAtual.x - cx;
        this.mapa.ty += centroAtual.y - cy;
        centroInicial = centroAtual;

        this.limitarPan();
        this.aplicarTransformMapa();
      }
    };

    const onTouchEnd = (e) => {
      if (e.touches.length === 0) {
        // Detecta tap simples (não foi arrasto nem pinça)
        if (movendo && Date.now() - toqueUnicoInicio < 280) {
          const dx = Math.abs(dedos[0] ? dedos[0].x - toqueUnicoPos.x : 0);
          const dy = Math.abs(dedos[0] ? dedos[0].y - toqueUnicoPos.y : 0);
          if (dx < 12 && dy < 12) {
            // Foi um tap — o click handler do path já dispara via evento sintético
          }
        }
        movendo = false;
        dedos = [];
      } else if (e.touches.length === 1) {
        // Voltou de 2 dedos para 1: reinicia pan
        const r = rect();
        dedos = [{ x: e.touches[0].clientX - r.left, y: e.touches[0].clientY - r.top }];
        movendo = true;
        panStart = { x: dedos[0].x, y: dedos[0].y, tx: this.mapa.tx, ty: this.mapa.ty };
      }
    };

    wrapper.addEventListener('touchstart', onTouchStart, { passive: true });
    wrapper.addEventListener('touchmove', onTouchMove, { passive: false });
    wrapper.addEventListener('touchend', onTouchEnd, { passive: true });
    wrapper.addEventListener('touchcancel', onTouchEnd, { passive: true });

    // Double-tap para zoom rápido
    let ultimoTap = 0;
    wrapper.addEventListener('touchend', (e) => {
      const agora = Date.now();
      if (agora - ultimoTap < 320 && e.changedTouches.length === 1) {
        const r = rect();
        const t = e.changedTouches[0];
        const cx = t.clientX - r.left;
        const cy = t.clientY - r.top;
        this.zoomEmDirecaoA(cx, cy, this.mapa.scale > 2 ? 1 : 2.2);
        e.preventDefault();
      }
      ultimoTap = agora;
    }, { passive: false });

    // Tap em UF: mostra tooltip fixo (substitui hover)
    $$('.uf-path').forEach(path => {
      path.addEventListener('touchstart', (e) => {
        // Não interfere no pan do wrapper
      }, { passive: true });
    });
  },

  limitarPan() {
    const w = this.mapa.wrapper.clientWidth;
    const h = this.mapa.wrapper.clientHeight;
    const limite = 200 * this.mapa.scale;
    this.mapa.tx = clamp(this.mapa.tx, -w * this.mapa.scale + limite, w - limite);
    this.mapa.ty = clamp(this.mapa.ty, -h * this.mapa.scale + limite, h - limite);
  },

  aplicarTransformMapa() {
    if (!this.mapa.alvo) return;
    const { scale, tx, ty } = this.mapa;
    this.mapa.alvo.style.transform = 'translate(' + tx + 'px, ' + ty + 'px) scale(' + scale + ')';
    this.mapa.alvo.style.transformOrigin = '0 0';
  },

  zoomEmDirecaoA(cx, cy, novoScale) {
    const escalaDelta = novoScale / this.mapa.scale;
    this.mapa.tx = cx - (cx - this.mapa.tx) * escalaDelta;
    this.mapa.ty = cy - (cy - this.mapa.ty) * escalaDelta;
    this.mapa.scale = novoScale;
    this.limitarPan();
    this.aplicarTransformMapa();
  },

  resetarMapa() {
    this.mapa.scale = 1;
    this.mapa.tx = 0;
    this.mapa.ty = 0;
    this.aplicarTransformMapa();
  },

  /* ---- Swipe down para fechar modal ---- */
  configurarSwipeModal() {
    let startY = 0;
    let ativo = false;
    let alvo = null;
    const THRESHOLD = 110;

    const aoIniciar = (e) => {
      const modal = e.target.closest ? e.target.closest('.modal-card, .evento-card') : null;
      if (!modal) return;
      // Só ativa swipe se o toque for no header ou área não-scrollável
      const body = modal.querySelector('.modal-body, .evento-body');
      if (body && body.contains(e.target) && body.scrollTop > 0) return;
      ativo = true;
      alvo = modal;
      startY = e.touches[0].clientY;
      alvo.style.transition = 'transform .08s linear';
    };

    const aoMover = (e) => {
      if (!ativo || !alvo) return;
      const dy = e.touches[0].clientY - startY;
      if (dy < 0) {
        alvo.style.transform = '';
        return;
      }
      alvo.style.transform = 'translateY(' + dy + 'px)';
      alvo.style.opacity = String(clamp(1 - dy / 400, 0.3, 1));
    };

    const aoFinalizar = (e) => {
      if (!ativo || !alvo) return;
      const dy = (e.changedTouches[0].clientY - startY);
      alvo.style.transition = '';
      if (dy > THRESHOLD) {
        // Fecha
        alvo.style.transform = '';
        alvo.style.opacity = '';
        const overlay = alvo.closest('.modal-overlay') || document.getElementById('modal-evento');
        if (overlay) {
          if (overlay.id === 'modal-evento') fecharModalEvento();
          else if (SB.closeModal) SB.closeModal(overlay.id);
        }
      } else {
        alvo.style.transform = '';
        alvo.style.opacity = '';
      }
      ativo = false;
      alvo = null;
    };

    document.addEventListener('touchstart', aoIniciar, { passive: true });
    document.addEventListener('touchmove', aoMover, { passive: true });
    document.addEventListener('touchend', aoFinalizar, { passive: true });
    document.addEventListener('touchcancel', aoFinalizar, { passive: true });
  },

  /* ---- Tooltip via tap (substitui hover) ---- */
  configurarTapTooltip() {
    const tip = document.getElementById('sb-tooltip');
    if (!tip) return;
    let alvoAtual = null;

    document.addEventListener('touchstart', (e) => {
      const el = e.target.closest ? e.target.closest('[title], [data-title]') : null;
      if (!el) {
        if (alvoAtual) { tip.style.display = 'none'; alvoAtual = null; }
        return;
      }
      const txt = el.getAttribute('title') || el.getAttribute('data-title');
      if (!txt || txt.length < 8) return;
      e.preventDefault();
      alvoAtual = el;
      if (el.hasAttribute('title')) {
        el.setAttribute('data-title', txt);
        el.removeAttribute('title');
      }
      const partes = txt.split('\n');
      tip.innerHTML = '<b>' + esc(partes[0]) + '</b>' + partes.slice(1).map(p => '<small>' + esc(p) + '</small>').join('');
      tip.style.display = 'block';
      const t = e.touches[0];
      const w = tip.offsetWidth || 220;
      const h = tip.offsetHeight || 60;
      let x = t.clientX - w / 2;
      let y = t.clientY + 24;
      x = clamp(x, 8, window.innerWidth - w - 8);
      if (y + h > window.innerHeight - 8) y = t.clientY - h - 16;
      tip.style.left = x + 'px';
      tip.style.top = y + 'px';
      // Some após 2.5s
      clearTimeout(this._tipTimer);
      this._tipTimer = setTimeout(() => { tip.style.display = 'none'; alvoAtual = null; }, 2500);
    }, { passive: false });
  },

  /* ---- Charts: reduz complexidade no mobile ---- */
  ajustarChartsMobile() {
    // Override do Chart.linha para limitar pontos em telas pequenas
    const linhaOriginal = Chart.linha;
    Chart.linha = function (canvas, series, opts) {
      if (!Mobile.ativo) return linhaOriginal.call(this, canvas, series, opts);
      // Downsampling: mantém no máximo 24 pontos
      const MAX = 24;
      const seriesReduzidas = series.map(s => {
        const d = s.dados || [];
        if (d.length <= MAX) return s;
        const passo = d.length / MAX;
        const amostra = [];
        for (let i = 0; i < MAX; i++) amostra.push(d[Math.floor(i * passo)]);
        amostra.push(d[d.length - 1]);
        return Object.assign({}, s, { dados: amostra });
      });
      return linhaOriginal.call(this, canvas, seriesReduzidas, opts);
    };

    // Hemiciclo: reduz densidade de assentos no mobile
    const hemicicloOriginal = window.hemicicloFn;
    // (hemiciclo é função local, então ajustamos via flag)
    Mobile._hemicicloDenso = false;
  },

  /* ---- Orientação e resize ---- */
  bindOrientacao() {
    const aoMudar = () => {
      // Re-renderiza charts e hemiciclo na nova orientação
      if (motorPronto()) {
        setTimeout(() => {
          renderGraficos();
          if (UI.aba === 'tab-congresso') renderCongressoPlenario();
          if (UI.aba === 'tab-mapa') { renderMapa(); this.resetarMapa(); }
        }, 250);
      }
    };
    window.addEventListener('orientationchange', aoMudar);
  },

  bindResize() {
    let t = null;
    window.addEventListener('resize', () => {
      clearTimeout(t);
      t = setTimeout(() => {
        // Se saiu do mobile, desativa (útil em janela redimensionável)
        const aindaMobile = this.detectar();
        if (!aindaMobile && this.ativo) {
          this.ativo = false;
          document.documentElement.classList.remove('is-mobile');
          if (this.bottomNav) this.bottomNav.style.display = 'none';
          if (this.moreSheet) this.moreSheet.style.display = 'none';
        } else if (aindaMobile && !this.ativo) {
          this.init();
        }
        if (this.ativo) this.limitarPan();
      }, 300);
    });
  },

  /* ---- Helpers públicos ---- */
  /** Called by renderHUD to update badge */
  syncBadge() {
    if (this.ativo) this.atualizarBadge();
  },
  /** Called when tab changes externally */
  syncTab() {
    if (this.ativo) this.sincronizarBottomNav();
  },
  /** Reset map view (used by zoom-reset button) */
  reset() {
    if (this.ativo) this.resetarMapa();
  }
};

// Expõe para debug
window.SoberaniaMobile = Mobile;
```

**Agora, dentro da função `boot()` existente (seção 22), adicione esta linha no final, antes do `console.info`:**

```javascript
    // Inicializa adaptador mobile (no-op em desktop)
    Mobile.init();
```

**E dentro de `renderHUD()`, adicione no final da função (antes do `aplicarDataSB()`):**

```javascript
    // Sincroniza badge do bottom nav no mobile
    if (window.SoberaniaMobile && window.SoberaniaMobile.ativo) window.SoberaniaMobile.syncBadge();
```

**E dentro do handler de clique de `.tab-btn` no `bindRouter()`, adicione após `renderAbaAtual(false)`:**

```javascript
      if (window.SoberaniaMobile) window.SoberaniaMobile.syncTab();
```
