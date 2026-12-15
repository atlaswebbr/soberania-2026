// =====================================================================
//  SOBERANIA 2026 — CAMADA DE INTERFACE (ui.js) v9.0 "Planalto"
// ---------------------------------------------------------------------
//  Reconstruído do zero sobre o contrato real de dados.js v3.0:
//    • estados = ARRAY | demais catálogos = OBJETO (normalizados aqui)
//    •零 sequências de escape: quebras de linha usam NL
//    • Camada defensiva: qualquer ausência do motor degrada, não quebra
//    • Adaptador mobile dentro da IIFE, com hooks ativos
// =====================================================================
window.SOBERANIA_UI = true;
(function () {
'use strict';

/* ==================================================================
   0) FUNDAÇÃO
================================================================== */
var SB = window.SB || (window.SB = {});
var NL = String.fromCharCode(10);
var $ = function (s, r) { return (r || document).querySelector(s); };
var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
var num = function (v, d) { return (typeof v === 'number' && isFinite(v)) ? v : (d || 0); };
var r1 = function (v) { return Math.round(num(v) * 10) / 10; };
var r0 = function (v) { return Math.round(num(v)); };
var esc = function (v) {
  if (v === null || v === undefined) return '';
  return String(v).replace(/[&<>"']/g, function (c) {
    return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
  });
};
var nf = function (v, d) {
  return new Intl.NumberFormat('pt-BR', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }).format(num(v));
};
var F = {
  int: function (v) { return nf(v, 0); }, d1: function (v) { return nf(v, 1); },
  d2: function (v) { return nf(v, 2); }, d3: function (v) { return nf(v, 3); },
  bi: function (v) { return 'R$ ' + nf(v, 0) + ' bi'; }, bi1: function (v) { return 'R$ ' + nf(v, 1) + ' bi'; },
  pct: function (v, d) { return nf(v, d == null ? 1 : d) + '%'; },
  sinal: function (v) { return (num(v) > 0 ? '+' : num(v) < 0 ? '−' : '±') + nf(Math.abs(num(v)), 1); },
  sinalBi: function (v) { return (num(v) >= 0 ? '+' : '−') + 'R$ ' + nf(Math.abs(num(v)), 1) + ' bi'; }
};
var MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
var dataExt = function (m, a) { return MESES[((num(m, 1) - 1) % 12 + 12) % 12] + ' de ' + num(a, 2026); };
var COR = { otimo: '#00c94a', bom: '#3f9142', medio: '#d4a017', baixo: '#dc6a2e', critico: '#b91c1c', perigo: '#f87171', ok: '#6ee7b7', amarelo: 'var(--br-yellow)', neutro: 'var(--text-muted)' };

function corValor(v, inv) { var x = clamp(num(v), 0, 100); if (inv) x = 100 - x; return x < 20 ? COR.critico : x < 40 ? COR.baixo : x < 60 ? COR.medio : x < 80 ? COR.bom : COR.otimo; }
function nivelMapa(p) { return p < 0.2 ? 'nivel-critico' : p < 0.4 ? 'nivel-baixo' : p < 0.6 ? 'nivel-medio' : p < 0.8 ? 'nivel-bom' : 'nivel-otimo'; }
function satCls(v) { return v >= 60 ? 'sat-high' : v >= 40 ? 'sat-mid' : 'sat-low'; }
function barra(p, cor) { return '<div class="bar"><i class="' + (cor || '') + '" style="width:' + clamp(num(p), 0, 100) + '%"></i></div>'; }
function barraCor(p, inv) { var c = corValor(p, inv); return barra(p, (c === COR.critico || c === COR.baixo) ? 'bar-bad' : c === COR.medio ? 'bar-warn' : 'bar-good'); }
function tag(t, k) { return '<b class="tag tag--' + (k || 'mid') + '">' + esc(t) + '</b>'; }
function pill(t, k) { return '<span class="mod-pill mod-pill--' + (k || 'neu') + '">' + esc(t) + '</span>'; }
function kpi(l, v) { return '<div class="insp-kpi"><span>' + esc(l) + '</span><b>' + v + '</b></div>'; }
function vazio(m) { return '<div class="prov-card"><p class="muted">' + esc(m) + '</p></div>'; }
function lStat(l, v, c) { return '<div class="stat-row"><span class="label">' + esc(l) + '</span><span class="value"' + (c ? ' style="color:' + c + '"' : '') + '>' + v + '</span></div>'; }
function lBar(l, p, v, inv) { return '<div class="bar-row"><span>' + esc(l) + '</span>' + barraCor(p, inv) + '<b>' + (v != null ? v : r0(p) + '%') + '</b></div>'; }
function toast(m, k, ms) { if (SB.toast) SB.toast(m, k || 'info', ms); else if (window.console) console.log('[SB]', m); }
function setTxt(id, v) { var e = document.getElementById(id); if (e) e.textContent = v; }
function setCor(id, c) { var e = document.getElementById(id); if (e) e.style.color = c; }
function setHtml(sel, h) { var e = $(sel); if (e) e.innerHTML = h; }

/** Normaliza catálogo: aceita ARRAY ou OBJETO e devolve [{id,...}] */
function toList(v) {
  if (!v) return [];
  if (Array.isArray(v)) return v.map(function (x, i) { return (x && x.id) ? x : Object.assign({ id: 'i' + i }, x || {}); });
  return Object.keys(v).map(function (k) { return Object.assign({ id: k }, v[k] || {}); });
}
function M() { return window.Motor || null; }
function DB() { return window.DADOS_BRASIL || (window.SOBERANIA_DB && window.SOBERANIA_DB.DADOS_BRASIL) || {}; }
/** Chamada defensiva ao motor: nunca lança, sempre devolve algo utilizável */
function call(nome, args, fallback) {
  var m = M();
  if (!m || typeof m[nome] !== 'function') return fallback;
  try { var r = m[nome].apply(m, args || []); return r === undefined ? fallback : r; }
  catch (e) { if (window.console) console.warn('[SB] ' + nome + ' falhou:', e.message); return fallback; }
}
function pronto() { return !!(window.Estado && (window.Estado.presidente || window.Estado.perfil)); }

/** Vista normalizada do estado — cobre shape plano (v8) e aninhado (v3) */
function st() {
  var R = window.Estado || {}, Ec = R.economia || {}, Df = R.defesa || R.defesaInicial || {};
  var p = function (k, alt, d) {
    if (R[k] != null) return R[k];
    var kk = alt || k;
    if (Ec[kk] != null) return Ec[kk];
    return d;
  };
  var orc = R.orcamento || Ec.orcamento || {};
  return {
    R: R, eco: Ec, def: Df,
    turno: num(p('turno', null, 1), 1), mes: num(p('mes', null, 1), 1), ano: num(p('ano', null, 2026), 2026),
    fase: R.fase || 'mandato', seed: R.seed || '—', cenario: R.cenario || 'posse2026', dificuldade: R.dificuldade || 'realista',
    presidente: R.presidente || (R.perfil && R.perfil.presidente) || {}, partido: R.partido || R.partidoJogador || {},
    ideologia: R.ideologia || { econ: 0, soc: 0 },
    pib: num(p('pib', null, 7600)), pibPC: num(p('pibPerCapita', 'pibPerCapita', 37400)), pibPCusd: num(p('pibPerCapitaUSD', null, 6800)),
    cresc: num(p('crescimentoPib', 'pibCrescimentoAnual', 2.4)),
    inflacao: num(p('inflacao', null, 4.5)), meta: num(p('metaInflacao', null, 3)), selic: num(p('selic', null, 11.25)),
    desemprego: num(p('desemprego', null, 7.8)), cambio: num(p('cambio', null, 5.5)),
    tesouro: num(p('tesouro', 'tesouroNacional', 150)), divida: num(p('divida', 'dividaPublica', 5800)),
    dividaPib: num(p('dividaPibPct', null, 76.3)), dividaLiq: num(p('dividaLiquidaPct', null, 58.1)),
    reservas: num(p('reservas', 'reservasInternacionais', 355)), risco: num(p('riscoPais', null, 250)),
    rating: R.rating || Ec.rating || { sp: 'BB', moodys: 'Ba1', fitch: 'BB', outlook: 'estável' },
    cp: num(p('capitalPolitico', null, 100)), cpMes: num(p('cpPorMes', null, 12)),
    rp: num(p('pontosPesquisa', null, 60)), rpMes: num(p('pesquisaPorMes', null, 6)),
    intel: num(p('inteligencia', null, 20)), intelMes: num(p('inteligenciaPorMes', null, 2)),
    aprovacao: num(p('aprovacao', null, 52)), congresso: num(p('congressoApoio', 'apoioCongresso', 48)),
    fidelidade: num(p('fidelidadeBase', null, 62)), desgaste: num(p('desgastePolitico', null, 8)),
    estabilidade: num(p('estabilidade', null, 62)), democracia: num(p('indiceDemocratico', null, 72)),
    polarizacao: num(p('polarizacao', null, 58)), soft: num(p('softPower', null, 54)),
    reputacao: num(p('reputacao', null, 61)), influencia: num(p('influenciaRegional', null, 72)),
    autonomia: num(p('autonomiaEstrategica', null, 58)), confianca: num(p('confiancaMercados', null, 55)),
    sancoes: num(p('sancoesSofridas', null, 0)), riscoImp: num(p('riscoImpeachment', null, 6)),
    riscoCPI: num(p('riscoCPI', null, 12)), cpiAtiva: !!R.cpiAtiva, atritoSTF: num(p('atritoSTF', null, 30)),
    apoioMil: num(p('apoioMilitar', null, 58)), apoioMkt: num(p('apoioMercado', null, 52)),
    escandalos: num(p('escandalosAtivos', null, 0)), direitos: num(p('direitosHumanos', null, 62)),
    idh: num(p('idh', null, 0.72)), gini: num(p('gini', null, 0.52)), pobreza: num(p('pobreza', null, 24)),
    extrema: num(p('extremaPobreza', null, 6)), felicidade: num(p('felicidade', null, 6.2)),
    coesao: num(p('coesaoSocial', null, 58)), natalidade: num(p('natalidade', null, 13.2)),
    mortalidade: num(p('mortalidade', null, 6.8)), vida: num(p('expectativaVida', null, 76)),
    popTotal: num(p('populacaoTotal', null, 212.6)), informal: num(p('informalidade', null, 38)),
    alfab: num(p('alfabetizacao', null, 93)), ideb: num(p('ideb', null, 5.8)), evasao: num(p('evasaoEscolar', null, 5.9)),
    qualif: num(p('qualificacaoMedia', null, 48)), leitos: num(p('leitosPorMil', null, 2.1)),
    cobertura: num(p('coberturaAtencaoBasica', null, 72)), fila: num(p('filaCirurgias', null, 1.3)),
    alcance: num(p('alcanceDigital', null, 58)), fome: num(p('insegurancaAlimentar', null, 12)),
    homic: num(p('homicidios100mil', null, 22)), letal: num(p('letalidadePolicial', null, 6200)),
    presos: num(p('populacaoCarceraria', null, 830)), sensacao: num(p('sensacaoSeguranca', null, 44)),
    superlot: num(p('superlotacaoPrisional', null, 168)), crimeMed: num(p('criminalidadeMedia', null, 55)),
    desmat: num(p('desmatamentoKm2', null, 9800)), complexTrib: num(p('complexidadeTributaria', null, 74)),
    carga: num(p('cargaTributaria', null, 32.4)), eci: num(p('eci', null, 0.42)),
    m2: num(p('m2', null, 4900)), credito: num(p('creditoPib', 'creditoPibPct', 56)),
    inad: num(p('inadimplencia', null, 4.1)), expect: num(p('expectativaInflacao', 'expectativasInflacao', 4.9)),
    credBC: num(p('credibilidadeBC', null, 62)), juroReal: num(p('juroReal', null, 6.5)),
    compulsorio: num(p('compulsorio', null, 18)), intervencao: num(p('intervencaoCambio', null, 0)),
    regime: p('regimeCambio', null, 'flutuante'), autoBC: p('autonomiaBC', null, 'plena'),
    conting: num(p('contingenciamentoPct', null, 0)),
    receita: num(p('receitaMensal', null, 196)), despesa: num(p('despesaMensal', null, 252)),
    primario: num(p('resultadoPrimario', 'resultadoPrimarioMes', -12)), nominal: num(p('resultadoNominal', 'resultadoNominalMes', -56)),
    exp: num(p('exportacoes', 'exportacoesMes', 28)), imp: num(p('importacoes', 'importacoesMes', 22)),
    saldoCom: num(p('saldoComercial', null, 6)), tc: num(p('transacoesCorrentes', null, -1.2)),
    emendasVol: num(p('emendasVolume', null, 4.2)), emendasExec: num(p('emendasExecucaoPct', null, 68)),
    emendasTransp: num(p('emendasTransparencia', null, 46)),
    slotsMax: num(p('slotsPesquisaMax', null, 3)),
    orc: { saude: num(orc.saude, 18), educacao: num(orc.educacao, 15), defesa: num(orc.defesa, 9.5), seguranca: num(orc.seguranca, 5.5), infra: num(orc.infraestrutura, 8.5), ciencia: num(orc.ciencia, 4) },
    fiscal: R.fiscal || { receitas: {}, despesas: {}, despesasPrimarias: 0 },
    impostos: R.impostoDetalhado || Ec.impostosDetalhados || {},
    estados: toList(R.estados), populacao: R.populacao || {}, mercadorias: toList(R.mercadorias),
    partidos: toList((R.congresso && R.congresso.partidos) || R.partidos), congressoObj: R.congresso || {},
    paises: toList(R.paises), blocos: toList(R.blocos), acordos: toList(R.acordos), crises: toList(R.crises),
    movimentos: toList(R.movimentos), faccoes: toList(R.faccoes), estatais: toList(R.estatais),
    megaprojetos: toList(R.megaprojetos), missoes: toList(R.missoesAtivas),
    leisAtivas: R.leisAtivas || (R.leis && R.leis.vigentes) || [], leisTram: R.leisTramitando || [],
    leisRej: R.leisRejeitadas || (R.leis && R.leis.rejeitadas) || [], mps: R.mpsAtivas || [],
    focosFeitos: R.focosConcluidos || (R.focos && R.focos.concluidos) || [], focoAtual: R.focoAtual || (R.focos && R.focos.ativo),
    focoProg: num(R.focoProgresso, 0), techs: R.tecnologiasDesbloqueadas || (R.tecnologias && R.tecnologias.ativas) || [],
    pesquisas: R.pesquisasAtivas || (R.tecnologias && R.tecnologias.emPesquisa) || [],
    gabinete: R.gabinete || R.ministerios || {}, stf: R.stfMinistros || (R.judiciario && R.judiciario.stfMinistros) || [],
    obras: R.obras || { fila: [], andamento: [], concluidas: [] }, producaoMil: R.producaoMilitar || [],
    opsEsp: R.operacoesEspionagem || (R.operacoes && R.operacoes.espionagem) || [],
    opsAbin: R.operacoesAtivasAbin || (R.operacoes && R.operacoes.abin) || [],
    logs: R.logs || R.diario || [], manchetes: R.manchetes || [], hist: R.historico || {},
    alertas: R.alertasPreditivos || R.alertas || [], proj: R.projecoes || null, causal: R.causalMap || {},
    narrativa: R.narrativaAtiva || [], confiancaInst: R.confiancaInstituicoes || {},
    campanha: R.campanha || {}, conquistas: R.conquistas || [], vitorias: R.vitorias || [],
    guerra: R.guerra || null, fim: R.fimDeJogo || null, regras: R.regras || {},
    nivelAlerta: R.nivelAlerta || (R.defesa && R.defesa.nivelAlerta) || 'normal',
    diretrizExt: R.diretrizExterna || 'multilateral', politicaMig: R.politicaMigratoria || 'regular',
    diretrizSeg: R.diretrizSeguranca || 'integrada', confInst: R.confiancaInstituicoes || {}
  };
}

/* ==================================================================
   1) SOM — feedback audível discreto, com mute único no topo
================================================================== */
var Snd = {
  on: true, ctx: null, btn: null,
  init: function () {
    if ((SB.settings || {}).sound === false) this.on = false;
    var host = $('.hud-actions') || $('.topbar-actions') || $('.hud-right') || $('.topbar') || document.body;
    if (!host || document.getElementById('sb-sound')) return;
    var b = document.createElement('button');
    b.id = 'sb-sound'; b.type = 'button'; b.className = 'btn-icon';
    b.title = 'Som da interface'; b.setAttribute('aria-label', 'Alternar som');
    b.style.cssText = 'min-width:40px;min-height:40px;border-radius:10px;border:1px solid var(--border,rgba(255,255,255,.14));background:rgba(255,223,0,.08);color:var(--br-yellow,#ffdf00);cursor:pointer;font-size:15px;line-height:1;';
    b.addEventListener('click', function () { Snd.on = !Snd.on; Snd.sync(); if (Snd.on) Snd.play('ok'); });
    host.appendChild(b); this.btn = b; this.sync();
  },
  sync: function () { if (this.btn) { this.btn.textContent = this.on ? '🔊' : '🔇'; this.btn.style.opacity = this.on ? '1' : '.55'; } },
  play: function (kind) {
    if (!this.on) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      if (!this.ctx) this.ctx = new AC();
      if (this.ctx.state === 'suspended') this.ctx.resume();
      var t = this.ctx.currentTime, o = this.ctx.createOscillator(), g = this.ctx.createGain();
      var map = { tick: [520, 0.035, 0.05], ok: [720, 0.05, 0.11], warn: [300, 0.06, 0.16], bad: [150, 0.07, 0.24], turn: [420, 0.05, 0.2], win: [880, 0.06, 0.3] };
      var cfg = map[kind] || map.tick;
      o.type = kind === 'bad' ? 'sawtooth' : 'triangle'; o.frequency.setValueAtTime(cfg[0], t);
      if (kind === 'turn') o.frequency.exponentialRampToValueAtTime(cfg[0] * 1.5, t + cfg[2]);
      if (kind === 'win') o.frequency.exponentialRampToValueAtTime(cfg[0] * 2, t + cfg[2]);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(cfg[1], t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + cfg[2]);
      o.connect(g); g.connect(this.ctx.destination); o.start(t); o.stop(t + cfg[2] + 0.02);
    } catch (e) {}
  }
};

/* ==================================================================
   2) ESTADO DA INTERFACE
================================================================== */
var UI = { aba: 'tab-mapa', uf: null, provincia: null, cadeia: null, lei: null, pais: null, chart: 'pib', painel: 'geral', dirty: {}, auto: null, vel: 'normal', save: null, bloqueia: false, boot: false, kpi: null };
window.SoberaniaUI = UI;
function sujo() { UI.dirty.all = true; }

/* ==================================================================
   3) data-sb
================================================================== */
function mapaSB() {
  var s = st(); if (!pronto()) return {};
  var energia = s.estados.reduce(function (a, e) { return a + num(e.energiaProd); }, 0);
  var alim = s.mercadorias.filter(function (m) { return m.id === 'alimentos'; })[0] || {};
  var miner = s.mercadorias.filter(function (m) { return m.id === 'minerio_petroleo'; })[0] || {};
  var mods = call('modificadoresAtivos', [], (s.R.modificadores || []));
  return {
    'eco.pib': F.bi(s.pib), 'eco.pib.t': F.sinal(s.cresc) + '% a.a.',
    'eco.pibpc': 'R$ ' + F.int(s.pibPC), 'eco.pibpc.t': 'US$ ' + F.int(s.pibPCusd),
    'eco.ipca': F.d1(s.inflacao) + '%', 'eco.ipca.t': 'meta ' + F.d1(s.meta) + '% ±1,5',
    'eco.desemp': F.d1(s.desemprego) + '%', 'eco.desemp.t': F.d1(s.popTotal * s.desemprego / 100 * 0.52) + ' mi pessoas',
    'eco.selic': F.d2(s.selic) + '%', 'eco.selic.t': 'juro real ' + F.d2(s.juroReal) + '%',
    'eco.fx': 'R$ ' + F.d2(s.cambio), 'eco.fx.t': s.regime,
    'eco.reservas': 'US$ ' + F.int(s.reservas) + ' bi', 'eco.reservas.t': F.d1(s.reservas / Math.max(1, s.imp)) + ' meses de import.',
    'eco.risco': F.int(s.risco) + ' pts', 'eco.risco.t': 'rating ' + (s.rating.sp || 'BB'),
    'eco.juroreal': F.d2(s.juroReal) + '%', 'eco.m2': 'R$ ' + F.int(s.m2) + ' bi',
    'eco.credito': F.int(s.credito) + '%', 'eco.inadimplencia': F.d1(s.inad) + '%',
    'eco.expectativa': F.d1(s.expect) + '%', 'eco.credibilidade': F.int(s.credBC), 'eco.carga': F.d1(s.carga) + '%',
    'eco.exp': 'US$ ' + F.d1(s.exp) + ' bi/mês', 'eco.imp': 'US$ ' + F.d1(s.imp) + ' bi/mês',
    'eco.saldo': 'US$ ' + F.d1(s.saldoCom) + ' bi', 'eco.tc': 'US$ ' + F.d1(s.tc) + ' bi',
    'eco.divida': F.bi(s.divida), 'eco.dividapib': F.d1(s.dividaPib) + '%', 'eco.dividaliquida': F.d1(s.dividaLiq) + '%',
    'eco.prazo': '4,1 anos', 'eco.prefixada': '22%', 'eco.moedaest': '19%', 'eco.eci': F.d2(s.eci),
    'orc.receitas': F.sinalBi(s.receita), 'orc.despesas': F.sinalBi(-s.despesa),
    'orc.primario': F.sinalBi(s.primario), 'orc.nominal': F.sinalBi(s.nominal), 'orc.contingencia': F.int(s.conting) + '%',
    'soc.pop': F.d1(s.popTotal) + ' mi', 'soc.idh': F.d2(s.idh), 'soc.gini': F.d3(s.gini),
    'soc.pobreza': F.d1(s.pobreza) + '%', 'soc.extrema': F.d1(s.extrema) + '%',
    'soc.felicidade': F.d1(s.felicidade) + '/10', 'soc.coesao': F.int(s.coesao) + '/100',
    'soc.natalidade': F.d1(s.natalidade) + '‰', 'soc.mortalidade': F.d1(s.mortalidade) + '‰', 'soc.vida': F.d1(s.vida) + ' anos',
    'soc.migracao': '+' + F.int(42 + (s.pobreza - 24) * -1.2) + ' mil/ano',
    'soc.pea': F.int(s.popTotal * 0.52) + ' mi', 'soc.informal': F.d1(s.informal) + '%',
    'soc.alfab': F.d1(s.alfab) + '%', 'soc.ideb': F.d1(s.ideb), 'soc.medio': '68%', 'soc.univ': '8,9 mi',
    'soc.evasao': F.d1(s.evasao) + '%', 'soc.qualif': F.int(s.qualif) + '/100',
    'soc.leitos': F.d2(s.leitos), 'soc.medicos': '2,4', 'soc.cobertura': F.int(s.cobertura) + '%', 'soc.fila': F.d1(s.fila) + ' mi',
    'soc.alcance': F.int(s.alcance) + '%',
    'soc.fakenews': s.polarizacao > 70 ? 'Muito alta' : s.polarizacao > 55 ? 'Alta' : s.polarizacao > 40 ? 'Média' : 'Baixa',
    'soc.engajamento': s.aprovacao > 60 ? 'Alto' : s.aprovacao > 42 ? 'Médio' : 'Baixo',
    'seg.homicidios': F.int(s.homic * s.popTotal / 100) + ' mil', 'seg.taxa': F.d1(s.homic),
    'seg.carga': '18 mil/ano', 'seg.presos': F.int(s.presos) + ' mil', 'seg.letalidade': F.d1(s.letal / 1000) + ' mil',
    'seg.sensacao': F.int(s.sensacao) + '/100',
    'pol.apoio': F.d1(s.congresso) + '%', 'pol.fidelidade': F.int(s.fidelidade) + '%',
    'pol.custo': F.int(Math.max(0, 40 - s.congresso * 0.3)) + ' CP', 'pol.impeach': F.int(s.riscoImp) + '%',
    'pol.stf': F.int(s.atritoSTF), 'pol.militares': F.int(s.apoioMil),
    'pol.emendas': 'R$ ' + F.d1(s.emendasVol) + ' bi', 'pol.emendas.exec': F.int(s.emendasExec) + '% executado',
    'pol.emendas.transp': s.emendasTransp > 70 ? 'Alta' : s.emendasTransp > 40 ? 'Média' : 'Baixa',
    'pol.cpi': F.int(s.riscoCPI) + '%', 'pol.investigacoes': F.int(s.escandalos), 'pol.escandalos': F.int(s.escandalos),
    'pol.democracia': F.int(s.democracia) + '/100', 'pol.apoio_militar': F.int(s.apoioMil), 'pol.apoio_mercado': F.int(s.apoioMkt),
    'tech.pontos': F.int(s.rp), 'tech.taxa': '+' + F.d1(s.rpMes),
    'tech.slots': s.pesquisas.length + ' / ' + s.slotsMax, 'tech.bonus': '+' + F.int(s.techs.length * 3) + '%',
    'mil.prontidao': F.int(s.def.prontidaoGeral) + '%', 'mil.moral': F.int(s.def.moral || 60),
    'mil.efetivo': F.int(num(s.def.efetivoTotal, 372000) / 1000) + ' mil', 'mil.reserva': F.d1(num(s.def.reservaMobilizavel, 1300000) / 1e6) + ' mi',
    'mil.orcamento': 'R$ ' + F.d1(s.orc.defesa) + ' bi/mês', 'mil.pib': F.d2(num(s.def.orcamentoPibPct, 1.1)) + '%',
    'mil.satisfacao': F.int((s.populacao.militares || {}).satisfacao || 55), 'mil.poder': F.int(num(s.def.poderMilitarGlobal, 21)) + 'º mundial',
    'mil.recruta': F.int(num(s.def.recrutamentoMes, 2400)), 'mil.evasao': F.d1(num(s.def.evasaoQuadros, 3)) + '%',
    'mil.salarios': F.int(num(s.def.defasagemSalarial, -18)) + '%', 'mil.oficiais': F.int(num(s.def.oficiaisSuperiores, 11200)),
    'intel.recursos': F.int(s.intel), 'intel.agentes': F.int(48 + s.intel * 0.4),
    'intel.ciber': F.int(s.techs.indexOf('tech_ciber_ofensiva') !== -1 ? 62 : 33),
    'intel.contra': F.int(num(s.def.contraespionagem, 41)), 'intel.interna': F.int(num(s.def.contraespionagem, 41)),
    'diplo.soft': F.int(s.soft), 'diplo.reputacao': F.int(s.reputacao), 'diplo.influencia': F.int(s.influencia),
    'diplo.confianca': F.int(s.confianca), 'diplo.autonomia': F.int(s.autonomia), 'diplo.sancoes': F.int(s.sancoes),
    'campanha.turnos': F.int(s.turno), 'campanha.leis': F.int(s.campanha.leisAprovadas), 'campanha.travadas': F.int(s.campanha.leisTravadas),
    'campanha.crises': F.int(s.campanha.crisesSuperadas), 'campanha.focos': F.int(s.focosFeitos.length),
    'campanha.obras': F.int(s.campanha.obrasEntregues), 'campanha.escandalos': F.int(s.campanha.escandalos),
    'campanha.conquistas': s.conquistas.length + ' / ' + toList(DB().conquistas).length,
    'res.energia': F.int(energia), 'res.combustivel': F.d1(3.1), 'res.alimentos': num(alim.saldo) >= 0 ? 'superavit' : 'deficit',
    'res.minerais': F.int(clamp(72 + num(miner.saldo) * 0.1, 20, 100)) + '% autossuf.', 'res.modifiers': F.int((mods || []).length)
  };
}
function aplicarDataSB() {
  var m = mapaSB();
  Object.keys(m).forEach(function (k) {
    if (SB.set) SB.set(k, m[k]);
    else $$('[data-sb="' + k + '"]').forEach(function (e) { e.textContent = m[k]; });
  });
}

/* ==================================================================
   4) HUD
================================================================== */
function delta(id, v, suf, inv) {
  var e = document.getElementById(id); if (!e) return;
  var x = num(v), bom = inv ? x < 0 : x > 0;
  e.textContent = (x > 0 ? '▲ ' : x < 0 ? '▼ ' : '▬ ') + F.d1(Math.abs(x)) + (suf || '');
  e.className = 'kpi-delta ' + (Math.abs(x) < 0.05 ? '' : bom ? 'up' : 'down');
}
function renderHUD() {
  if (!pronto()) return;
  var s = st(), H = s.hist;
  var ult = function (k) { var a = H[k]; return (a && a.length > 1) ? a[a.length - 1] - a[a.length - 2] : 0; };
  setTxt('hud-pres-name', s.presidente.nome || 'Presidente');
  setTxt('hud-date', dataExt(s.mes, s.ano) + ' • Turno ' + s.turno + (s.fase === 'campanha' ? ' • CAMPANHA' : ''));
  var badge = document.getElementById('hud-party-badge');
  if (badge) { badge.textContent = s.partido.sigla || 'PNB'; badge.style.background = s.partido.cor || '#009c3b'; }
  document.documentElement.style.setProperty('--party-color', s.partido.cor || '#009c3b');
  setTxt('kpi-approval', F.d1(s.aprovacao) + '%'); setCor('kpi-approval', s.aprovacao < 30 ? COR.perigo : s.aprovacao > 60 ? COR.ok : COR.amarelo);
  setTxt('kpi-gdp', F.bi(s.pib));
  setTxt('kpi-inflation', F.d1(s.inflacao) + '%'); setCor('kpi-inflation', s.inflacao > 6.5 ? COR.perigo : s.inflacao > 4.5 ? COR.amarelo : COR.ok);
  setTxt('kpi-selic', F.d2(s.selic) + '%');
  setTxt('kpi-budget', F.bi1(s.tesouro)); setCor('kpi-budget', s.tesouro < 20 ? COR.perigo : s.tesouro < 60 ? COR.amarelo : COR.ok);
  setTxt('kpi-debt', F.d1(s.dividaPib) + '%');
  setTxt('kpi-fx', 'R$ ' + F.d2(s.cambio));
  setTxt('kpi-unemployment', F.d1(s.desemprego) + '%');
  setTxt('kpi-congress', F.int(s.congresso) + '%'); setCor('kpi-congress', s.congresso < 40 ? COR.perigo : s.congresso < 55 ? COR.amarelo : COR.ok);
  setTxt('kpi-cp', F.int(s.cp)); setTxt('kpi-rp', F.int(s.rp)); setTxt('kpi-intel', F.int(s.intel));
  delta('kpi-approval-d', ult('aprovacao'), ' p.p.'); delta('kpi-gdp-d', s.cresc, '%');
  delta('kpi-inflation-d', ult('inflacao'), ' p.p.', true); delta('kpi-selic-d', ult('selic'), '', true);
  delta('kpi-budget-d', ult('caixa'), ' bi'); delta('kpi-debt-d', ult('divida'), ' p.p.', true);
  delta('kpi-fx-d', ult('cambio') * 10, '%', true); delta('kpi-unemployment-d', ult('desemprego'), ' p.p.', true);
  delta('kpi-congress-d', ult('apoioCongresso'), ' p.p.'); delta('kpi-cp-d', s.cpMes, '/mês');
  delta('kpi-rp-d', s.rpMes, '/mês'); delta('kpi-intel-d', s.intelMes, '/mês');
  var pend = eventosPendentes().length;
  setTxt('alerts-count', String(s.alertas.filter(function (a) { return a.nivel === 'critico' || a.nivel === 'grave'; }).length));
  setTxt('eventos-pendentes', String(pend)); setTxt('drawer-count-pend', String(pend));
  var bell = document.getElementById('btn-alerts'); if (bell) bell.classList.toggle('btn-icon--alert', pend > 0);
  var evb = document.getElementById('btn-abrir-eventos'); if (evb) evb.classList.toggle('tab-btn--alert', pend > 0);
  var sv = document.getElementById('save-status');
  if (sv && UI.save) { sv.textContent = '💾 ' + UI.save; sv.className = 'save-status saved'; }
  setTxt('sb-autosave-time', UI.save || '—');
  var crise = s.estados.filter(function (e) { return num(e.aprovacaoLocal, e.aprovacao) < 32 || num(e.criminalidade) > 70 || num(e.balancoEnergia, 100) < 75; });
  setTxt('ufs-em-crise', String(crise.length));
  var bt = document.getElementById('btn-next-turn');
  if (bt) {
    bt.disabled = !!UI.bloqueia || !!s.fim;
    bt.textContent = s.fim ? 'MANDATO ENCERRADO' : UI.bloqueia ? 'DECIDA O EVENTO ⚠' : (s.fase === 'campanha' ? 'AVANÇAR (CAMPANHA) ⏭' : 'AVANÇAR MÊS ⏭');
  }
  if (window.SoberaniaMobile && window.SoberaniaMobile.ativo) window.SoberaniaMobile.syncBadge();
  aplicarDataSB();
}
function eventosPendentes() {
  var l = call('listaEventosPendentes', [], null);
  if (Array.isArray(l)) return l;
  return toList(st().R.eventosPendentes);
}

/* ==================================================================
   5) TICKER / TELEMETRIA / DRAWERS
================================================================== */
function renderTicker() {
  var s = st(), el = document.getElementById('ticker-content'); if (!el) return;
  var it = [];
  s.manchetes.forEach(function (m) { it.push('<span>▸ ' + esc(m.texto || m) + '</span>'); });
  if (!it.length) {
    it.push('<span>▸ ' + esc(dataExt(s.mes, s.ano)) + ' — Planalto divulga balanço do mês.</span>');
    it.push('<span>▸ Dólar R$ ' + F.d2(s.cambio) + ' • Selic ' + F.d2(s.selic) + '% • Aprovação ' + F.d1(s.aprovacao) + '%</span>');
    it.push('<span>▸ Base governista em ' + F.int(s.congresso) + '% do Congresso</span>');
  }
  toList(s.R.commodities).slice(0, 6).forEach(function (c) { it.push('<span>' + esc(c.nome) + ' ' + F.d2(num(c.precoAtual, c.base)) + ' ' + esc(c.unidade || '') + '</span>'); });
  el.innerHTML = it.join('');
}
function renderTelemetria() {
  var bar = document.getElementById('telemetry-alerts'); if (!bar) return;
  var a = st().alertas;
  bar.innerHTML = a.length ? a.slice(0, 7).map(function (x, i) {
    return '<span class="tel-alert tel-alert--' + esc(x.nivel || 'aviso') + '" data-alerta="' + i + '" title="Ver projeções">' + esc(x.texto || x.rotulo || '') + '</span>';
  }).join('') : '';
}
function renderDrawers() {
  var s = st(), pend = document.getElementById('drawer-pendentes');
  if (pend) {
    var evs = eventosPendentes();
    pend.innerHTML = evs.length ? evs.map(function (e) {
      var k = e.severidade === 'critica' ? 'critico' : e.severidade === 'grave' ? 'grave' : 'aviso';
      return '<div class="alert-item ' + k + '"><div class="al-text"><b style="display:block;font-family:var(--font-display);color:var(--text-main);font-size:.86rem">' + esc(e.titulo) + '</b><span style="font-size:.72rem;color:var(--text-muted)">' + esc(String(e.desc || '').slice(0, 120)) + '…</span></div><div class="al-actions"><button class="btn-mini btn-mini--xs" data-abrir-evento="' + esc(e.id) + '">Decidir</button></div></div>';
    }).join('') : '<p class="muted">Nenhum assunto pendente. Bom sinal — por enquanto.</p>';
  }
  var tel = document.getElementById('drawer-telemetria'), p = s.proj;
  if (tel && p) {
    var last = function (a) { return (a && a.length) ? a[a.length - 1] : 0; };
    var row = function (l, v, c) { return '<div class="tel-item"><span>' + esc(l) + '</span><b' + (c ? ' style="color:' + c + '"' : '') + '>' + v + '</b></div>'; };
    tel.innerHTML = row('Caixa projetado', F.sinalBi(last(p.caixa)), last(p.caixa) < 0 ? COR.perigo : COR.ok) +
      row('Inflação projetada', F.d1(last(p.inflacao)) + '%', last(p.inflacao) > 6 ? COR.perigo : COR.ok) +
      row('Dívida/PIB projetada', F.d1(last(p.dividaPib)) + '%') + row('Aprovação projetada', F.d1(last(p.aprovacao)) + '%') +
      row('Desemprego projetado', F.d1(last(p.desemprego)) + '%') + row('Risco de greve', F.int(p.riscoGreve) + '%') +
      row('Risco de CPI', F.int(p.riscoCPI) + '%') + row('Reeleição hoje', F.int(p.probReeleicao) + '%');
  }
  var arq = document.getElementById('drawer-arquivo');
  if (arq) arq.innerHTML = s.logs.length ? s.logs.slice(0, 40).map(function (l) {
    return '<div class="alert-item"><div class="al-text"><span style="font-family:var(--font-mono);font-size:.62rem;color:var(--text-dim)">' + esc(l.data || '') + '</span><span style="display:block;font-size:.76rem">' + esc(l.texto || l) + '</span></div></div>';
  }).join('') : '<p class="muted">Histórico vazio.</p>';
  var gab = document.getElementById('drawer-gabinete-body');
  if (gab) gab.innerHTML = gradeMinisterios(true);
}

/* ==================================================================
   6) MAPA + INSPETOR
================================================================== */
function valorLente(e, lente) {
  var s = st();
  switch (lente) {
    case 'pib': return num(e.pibBi) * (s.pib / 7600);
    case 'acesso': return num(e.acessoMercado, num(e.acesso) * 100);
    case 'energia': return num(e.balancoEnergia, 100);
    case 'criminalidade': return num(e.criminalidade);
    case 'idh': return num(e.idh, 0.7) * 100;
    case 'desemprego': return clamp(s.desemprego * (1 + (50 - num(e.qualificacao, 50)) / 120), 1, 40);
    case 'investimento': return num(e.investimentoFederal);
    case 'partido': return null;
    default: return num(e.aprovacaoLocal, num(e.aprovacao, e.lealdade));
  }
}
function renderMapa(lente) {
  var s = st(); if (!s.estados.length) return;
  var sel = document.getElementById('map-filter');
  lente = lente || (sel ? sel.value : 'aprovacao');
  var inv = lente === 'criminalidade' || lente === 'desemprego';
  var vals = s.estados.map(function (e) { return valorLente(e, lente); }).filter(function (v) { return v !== null && isFinite(v); });
  var mn = vals.length ? Math.min.apply(null, vals) : 0, mx = vals.length ? Math.max.apply(null, vals) : 1;
  s.estados.forEach(function (e) {
    var path = document.getElementById('BR-' + e.uf); if (!path) return;
    path.classList.remove('nivel-critico', 'nivel-baixo', 'nivel-medio', 'nivel-bom', 'nivel-otimo');
    path.style.fill = '';
    if (lente === 'partido') {
      var sg = (e.governador || {}).partido || '—';
      var pt = s.partidos.filter(function (x) { return (x.sigla || x.id) === sg; })[0];
      path.style.fill = (pt && pt.cor) || '#3b4a63';
    } else {
      var v = num(valorLente(e, lente)), pc = mx === mn ? 0.5 : (v - mn) / (mx - mn);
      if (inv) pc = 1 - pc;
      path.classList.add(nivelMapa(pc));
    }
    path.classList.toggle('em-crise', num(e.aprovacaoLocal, e.aprovacao) < 30 || num(e.criminalidade) > 72 || num(e.balancoEnergia, 100) < 70);
    var t = path.querySelector('title');
    var txt = e.nome + ' — ' + (lente === 'partido' ? ((e.governador || {}).partido || '—') : F.d1(valorLente(e, lente)));
    if (t) t.textContent = txt; else path.setAttribute('aria-label', txt);
  });
  var tit = document.getElementById('map-legend-title');
  if (tit) tit.textContent = ({ aprovacao: 'Aprovação por UF', pib: 'PIB estadual (R$ bi)', acesso: 'Acesso ao mercado (%)', energia: 'Balanço energético (%)', criminalidade: 'Criminalidade (invertido)', idh: 'IDH × 100', desemprego: 'Desemprego estimado (invertido)', partido: 'Partido do governador', investimento: 'Investimento federal (R$ bi)' })[lente] || lente;
  camadas();
}
function pontoUF(uf) {
  var l = document.querySelector('.uf-label[data-uf="' + uf + '"]');
  if (!l) return null;
  return { x: parseFloat(l.getAttribute('x')) || 0, y: parseFloat(l.getAttribute('y')) || 0 };
}
function camadas() {
  var s = st();
  var cap = document.getElementById('uf-capitals');
  if (cap && cap.style.display !== 'none') cap.innerHTML = s.estados.map(function (e) {
    var p = pontoUF(e.uf); if (!p) return '';
    return '<circle cx="' + p.x + '" cy="' + (p.y + 11) + '" r="1.9"><title>' + esc(e.capital || e.nome) + '</title></circle>';
  }).join('');
  var prj = document.getElementById('uf-projects');
  if (prj && prj.style.display !== 'none') {
    var por = {};
    (s.obras.andamento || []).concat(s.obras.fila || []).forEach(function (o) { por[o.uf] = (por[o.uf] || 0) + 1; });
    prj.innerHTML = Object.keys(por).map(function (uf) {
      var p = pontoUF(uf); if (!p) return '';
      return '<g><circle cx="' + (p.x - 13) + '" cy="' + (p.y - 9) + '" r="6" fill="rgba(46,92,240,.85)" stroke="#fff" stroke-width=".8"/><text x="' + (p.x - 13) + '" y="' + (p.y - 6.6) + '" font-size="7" text-anchor="middle" fill="#fff">' + por[uf] + '</text></g>';
    }).join('');
  }
  var mil = document.getElementById('uf-military');
  if (mil && mil.style.display !== 'none') mil.innerHTML = s.missoes.map(function (m, i) { return '<text x="' + (40 + i * 30) + '" y="740" font-size="12" fill="#fca5a5">✪</text>'; }).join('') + (s.guerra ? '<text x="320" y="740" font-size="13" fill="#f87171" text-anchor="middle">⚔ EM GUERRA</text>' : '');
  var cr = document.getElementById('uf-crime');
  if (cr && cr.style.display !== 'none') cr.innerHTML = s.estados.filter(function (e) { return num(e.criminalidade) > 60; }).map(function (e) {
    var p = pontoUF(e.uf); if (!p) return '';
    return '<circle cx="' + (p.x + 13) + '" cy="' + (p.y - 9) + '" r="' + (3 + num(e.criminalidade) / 22).toFixed(1) + '" fill="rgba(220,38,38,.42)" stroke="rgba(220,38,38,.8)" stroke-width=".8"><title>Crime ' + F.int(e.criminalidade) + '</title></circle>';
  }).join('');
}
function corFaccao(id) { return ({ cv: '#7f1d1d', pcc: '#1e3a8a', milicias: '#4b5563', garimpo: '#166534', narcoguerrilha: '#3f3f46' })[id] || '#4b5563'; }
function corPartido(sig) { var p = st().partidos.filter(function (x) { return (x.sigla || x.id) === sig; })[0]; return p ? p.cor : null; }

function renderInspector(uf) {
  var body = document.getElementById('inspector-body'), empty = document.getElementById('inspector-empty');
  if (!body) return;
  if (!uf) { body.hidden = true; if (empty) empty.style.display = ''; return; }
  if (empty) empty.style.display = 'none'; body.hidden = false;
  var s = st(), e = s.estados.filter(function (x) { return x.uf === uf; })[0]; if (!e) return;
  var D = DB(), resumo = call('resumoUF', [uf], null) || {};
  setTxt('insp-flag', e.uf); setTxt('insp-nome', e.nome);
  setTxt('insp-meta', e.regiao + ' • ' + F.d2(e.populacao) + ' mi hab. • ' + F.int(e.municipios || 0) + ' municípios • ' + F.int(e.deputados || 8) + ' dep.');
  var pibUF = num(e.pibBi) * (s.pib / 7600);
  var vals = {
    'uf.pib': F.bi(pibUF), 'uf.pibpc': 'R$ ' + F.int((pibUF * 1e9) / Math.max(1, num(e.populacao) * 1e6)),
    'uf.aprovacao': F.d1(num(e.aprovacaoLocal, e.aprovacao)) + '%', 'uf.idh': F.d2(num(e.idh, 0.7)),
    'uf.desemprego': F.d1(clamp(s.desemprego * (1 + (50 - num(e.qualificacao, 50)) / 120), 1, 40)) + '%',
    'uf.pobreza': F.d1(num(e.pobreza, 20)) + '%', 'uf.acesso': F.d2(num(e.acessoMercado, num(e.acesso) * 100) / 100),
    'uf.lealdade': F.d1(e.lealdade) + '%', 'uf.bancada': F.int(e.deputados || 8) + ' dep.',
    'uf.alianca': F.int(Math.round((e.deputados || 8) * s.congresso / 100)),
    'uf.assembleia': 'Base ' + F.int(clamp(num(e.lealdade) * 0.9, 5, 95)) + '%',
    'uf.homicidios': F.d1(num(e.homicidios100mil, 20)), 'uf.efetivo': F.int(num(e.populacao) * 1800),
    'uf.prisoes': F.int(s.superlot) + '%', 'uf.apreensoes': F.d1(num(e.criminalidade) * 0.18) + ' t',
    'uf.energia.prod': F.d1(e.energiaProd) + ' TWh', 'uf.energia.cons': F.d1(e.energiaCons) + ' TWh'
  };
  Object.keys(vals).forEach(function (k) { if (SB.set) SB.set(k, vals[k]); else $$('[data-sb="' + k + '"]').forEach(function (el) { el.textContent = vals[k]; }); });
  var b = num(e.balancoEnergia, 100), se = document.getElementById('insp-energia-status');
  if (se) { se.textContent = b >= 105 ? 'SUPERAVIT' : b >= 90 ? 'EQUILÍBRIO' : 'DEFICIT'; se.className = 'eb-result ' + (b >= 105 ? '' : b >= 90 ? 'equilibrio' : 'deficit'); }
  var re = document.getElementById('insp-risco-energia');
  if (re) { var rr = clamp(120 - b, 0, 100); re.style.width = rr + '%'; var sp = re.parentNode && re.parentNode.querySelector('span'); if (sp) sp.textContent = F.int(rr) + '%'; }
  if (e.setores) setHtml('#insp-setores', lBar('Agropecuária', e.setores.agro) + lBar('Indústria', e.setores.industria) + lBar('Serviços', e.setores.servicos));
  var agreg = {};
  (e.provincias || []).forEach(function (p) { Object.keys(p.recursos || {}).forEach(function (k) { agreg[k] = (agreg[k] || 0) + num(p.recursos[k]); }); });
  var cat = D.recursosNaturais || {};
  var icones = { 'Agropecuária': '🌾', 'Mineração': '⛏️', 'Energia': '⚡', 'Indústria': '🏭', 'Serviços': '🏬', 'Logística': '🚚', 'Conhecimento': '🔬', 'Setor público': '🏛️', 'Segurança': '🛡️' };
  setHtml('#insp-recursos', Object.keys(agreg).sort(function (a, c) { return agreg[c] - agreg[a]; }).slice(0, 8).map(function (k) {
    var i = cat[k] || {};
    return '<span class="res-chip" title="' + esc(i.nome || k) + ': ' + F.int(agreg[k]) + ' pts">' + (icones[i.tipo] || '📦') + ' ' + esc(i.nome || k) + '</span>';
  }).join('') || '<span class="muted">Sem vocações mapeadas.</span>');
  setHtml('#insp-mods', (e.mods || []).map(function (id) {
    var m = (D.modificadoresUF || {})[id] || { nome: id, tipo: 'neu', desc: '' };
    return '<li class="mod-pill mod-pill--' + (m.tipo === 'pos' ? 'pos' : m.tipo === 'neg' ? 'neg' : 'neu') + '" title="' + esc(m.desc) + '">' + esc(m.nome) + '</li>';
  }).join('') || '<li class="muted">Nenhum modificador.</li>');
  var infra = num(e.infraMedia, (e.provincias || []).reduce(function (a, p) { return a + num(p.infra); }, 0) / Math.max(1, (e.provincias || []).length));
  var porto = (e.provincias || []).some(function (p) { return (p.recursos || {}).portos; });
  var ferro = (e.provincias || []).some(function (p) { return (p.recursos || {}).logistica; });
  setHtml('#insp-logistica', lBar('Rodovias', clamp(infra * 1.05, 0, 100)) + lBar('Ferrovias', clamp(ferro ? infra * 0.55 : infra * 0.28, 0, 100)) +
    lBar('Portos', porto ? clamp(infra * 1.1, 0, 100) : 8) + lBar('Aeroportos', clamp(infra * 0.8, 0, 100)) +
    lBar('Telecom / Fibra', clamp(infra * 1.18, 0, 100)) + lBar('Saneamento', clamp(infra * 0.62, 0, 100)));
  var obras = resumo.obras || (s.obras.andamento || []).filter(function (o) { return o.uf === uf; });
  setHtml('#insp-obras-andamento', obras.length ? obras.map(function (o) {
    return '<li class="proj-item"><span>' + esc(o.nome) + '</span>' + barra(o.progresso) + '<b>' + F.int(o.progresso) + '%</b></li>';
  }).join('') : '<li class="muted">Nenhuma obra em andamento nesta UF.</li>');
  setHtml('#insp-fila-obras', obras.length ? obras.map(function (o) { return '<li class="proj-item"><span>' + esc(o.nome) + '</span>' + barra(o.progresso) + '<b>' + F.bi1(o.custo) + '</b></li>'; }).join('') : '<li class="muted">Nenhuma obra na fila.</li>');
  var met = call('metodoAtivo', ['energia'], { id: 'hidro_termo' }) || { id: 'hidro_termo' };
  var hidro = met.id === 'hidro_termo' ? 58 : met.id === 'solar_eolica' ? 38 : met.id === 'hidrogenio_verde' ? 30 : 46;
  var eol = met.id === 'solar_eolica' ? 30 : 18, sol = met.id === 'hidrogenio_verde' ? 34 : (met.id === 'solar_eolica' ? 20 : 12);
  var gas = clamp(100 - hidro - eol - sol - 4, 2, 40);
  setHtml('#insp-matriz', lBar('Hídrica', hidro) + lBar('Eólica', eol) + lBar('Solar', sol) + lBar('Gás natural', gas) + lBar('Óleo / carvão', clamp(100 - hidro - eol - sol - gas, 0, 20), null, true));
  var gov = e.governador || { nome: '—', partido: '—', alinhamento: 'independente', relacao: 50 };
  setTxt('insp-gov-nome', gov.nome);
  setTxt('insp-gov-partido', gov.partido + ' • ' + gov.alinhamento + (e.governadorAliado ? ' • ALIADO' : ''));
  setTxt('insp-gov-rel-v', F.int(gov.relacao));
  var rb = $('#insp-gov-rel'); if (rb) { rb.style.width = clamp(num(gov.relacao), 0, 100) + '%'; rb.className = num(gov.relacao) > 60 ? 'bar-good' : num(gov.relacao) > 40 ? 'bar-warn' : 'bar-bad'; }
  var av = $('#insp-gov-avatar');
  if (av) { av.textContent = String(gov.nome || 'GOV').split(' ').slice(0, 2).map(function (x) { return x[0]; }).join('').toUpperCase(); av.style.background = 'radial-gradient(circle at 35% 30%, ' + (corPartido(gov.partido) || '#ffdf00') + ', #4a3b00)'; }
  var itens = [];
  if (num(e.acessoMercado, num(e.acesso) * 100) < 55) itens.push(['Gargalo logístico trava escoamento', 'Alta']);
  if (b < 85) itens.push(['Déficit energético regional', 'Alta']);
  if (num(e.criminalidade) > 60) itens.push(['Pressão por operações de segurança', 'Alta']);
  if (num(e.pobreza, 25) > 35) itens.push(['Demanda por programas sociais', 'Média']);
  if (num(e.aprovacaoLocal, e.aprovacao) < 40) itens.push(['Governador cobra repasses federais', 'Média']);
  if (!itens.length) itens.push(['Sem pressões relevantes no momento', 'Baixa']);
  setHtml('#insp-demandas', itens.map(function (i) { return '<li><span>' + esc(i[0]) + '</span>' + tag(i[1], i[1] === 'Alta' ? 'crit' : i[1] === 'Média' ? 'warn' : 'good') + '</li>'; }).join(''));
  var fac = resumo.faccoes || s.faccoes.filter(function (f) { return (f.ufsBase || []).indexOf(uf) !== -1; });
  var controle = clamp(100 - fac.reduce(function (a, f) { return a + num(f.forca); }, 0), 5, 100);
  setHtml('#insp-faccoes', fac.map(function (f) {
    return '<li class="faction-row"><span class="fc-badge" style="background:' + corFaccao(f.id) + '">' + esc(f.sigla) + '</span><span>' + esc(f.nome) + '</span>' + barra(f.forca, 'bar-bad') + '<b>' + F.int(f.forca) + '%</b></li>';
  }).join('') + '<li class="faction-row"><span class="fc-badge" style="background:#374151">—</span><span>Controle estatal</span>' + barra(controle, 'bar-good') + '<b>' + F.int(controle) + '%</b></li>');
  provinciasObras(e);
  setTxt('minimap-value', e.regiao); setTxt('minimap-title', e.uf);
  $$('.uf-path').forEach(function (p) { p.classList.toggle('is-selected', p.getAttribute('data-uf') === uf || p.id === 'BR-' + uf); });
}
function provinciasObras(e) {
  var panel = $('[data-insp-panel="obras"]'); if (!panel) return;
  var box = document.getElementById('insp-prov-list');
  if (!box) {
    box = document.createElement('div'); box.id = 'insp-prov-list'; box.className = 'insp-section';
    var g = panel.querySelector('#insp-build-grid');
    if (g && g.parentNode) g.parentNode.insertBefore(box, g); else panel.appendChild(box);
  }
  var cat = DB().recursosNaturais || {};
  box.innerHTML = '<h4>Províncias estratégicas — escolha o local da obra</h4><div class="pops-grid">' +
    (e.provincias || []).map(function (p) {
      var rec = Object.keys(p.recursos || {}).map(function (k) { var i = cat[k] || {}; return '<span class="res-chip" title="' + esc(i.nome || k) + '">' + esc(i.nome || k) + ' ' + p.recursos[k] + '</span>'; }).join('');
      var sel = UI.provincia === p.id;
      return '<div class="pop-card' + (sel ? ' selected' : '') + '" data-prov="' + esc(p.id) + '" style="cursor:pointer;' + (sel ? 'border-color:var(--br-yellow);box-shadow:0 0 16px rgba(255,223,0,.2)' : '') + '">' +
        '<div class="pc-head"><span class="pc-icon">📍</span><div><b>' + esc(p.nome) + '</b><small>' + esc(p.id) + ' • ' + esc(p.terreno) + '</small></div></div>' +
        '<div class="pc-stats"><div><span>População</span><b>' + F.d2(p.pop) + ' mi</b></div><div><span>Infra</span><b>' + F.int(p.infra) + '/100</b></div>' +
        '<div><span>Slots civis</span><b style="color:' + (p.slotsCivis > 0 ? COR.ok : COR.perigo) + '">' + F.int(p.slotsCivis) + '</b></div>' +
        '<div><span>Slots milit.</span><b style="color:' + (p.slotsMilit > 0 ? COR.perigo : COR.neutro) + '">' + F.int(p.slotsMilit) + '</b></div></div>' +
        '<div style="margin-top:4px">' + barra(p.infra) + '</div><div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:8px">' + rec + '</div></div>';
    }).join('') + '</div>';
  gradeObras();
}
function gradeObras() {
  var g = $('#insp-build-grid'); if (!g) return;
  var s = st(), cat = DB().construcoes || {};
  var disp = (UI.provincia ? call('listaConstrucoesDisponiveis', [UI.provincia], []) : []) || [];
  g.innerHTML = Object.keys(cat).map(function (id) {
    var c = cat[id], d = disp.filter(function (x) { return x.id === id; })[0] || { custo: c.custo, meses: c.meses, liberada: !c.reqTech, terrenoOk: true, slotOk: true, desc: c.desc };
    var lock = !d.liberada || !d.terrenoOk || !d.slotOk || !UI.provincia;
    var pobre = s.tesouro < num(d.custo) * 0.15;
    var dica = esc(d.desc || c.desc || '') + (d.liberada ? '' : NL + 'Requer tecnologia: ' + esc(c.reqTech)) + (d.terrenoOk ? '' : NL + 'Terreno incompatível') + (UI.provincia ? '' : NL + 'Selecione uma província');
    return '<button class="build-card' + (lock ? ' locked' : '') + '" data-build="' + id + '" ' + (lock ? 'disabled' : '') + ' title="' + dica + '">' +
      '<span class="bc-icon">' + (c.icon || '🏗️') + '</span><b>' + esc(c.nome) + '</b><small>' + F.bi1(d.custo) + ' • ' + F.int(d.meses) + ' m • ' + esc(c.slot) + (pobre && !lock ? ' • ⚠ caixa' : '') + '</small></button>';
  }).join('');
}

/* ==================================================================
   7) GRÁFICOS — Canvas 2D puro
================================================================== */
var Chart = {
  prep: function (cv, h) {
    if (!cv) return null;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = cv.clientWidth || cv.width || 600, hh = h || cv.clientHeight || 220;
    cv.width = w * dpr; cv.height = hh * dpr; cv.style.height = hh + 'px';
    var c = cv.getContext('2d'); if (!c) return null;
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, hh);
    return { c: c, w: w, h: hh };
  },
  linha: function (cv, series, o) {
    o = o || {}; var p = this.prep(cv, o.altura); if (!p) return;
    var c = p.c, w = p.w, h = p.h, pad = { l: 48, r: 12, t: 14, b: 22 };
    var all = series.reduce(function (a, s) { return a.concat(s.dados || []); }, []);
    if (!all.length) { c.fillStyle = '#64748b'; c.font = '12px Inter, sans-serif'; c.fillText('Sem histórico suficiente.', pad.l, h / 2); return; }
    var mn = o.min != null ? o.min : Math.min.apply(null, all), mx = o.max != null ? o.max : Math.max.apply(null, all);
    if (mx === mn) { mx += 1; mn -= 1; }
    var sp = mx - mn; mn -= sp * 0.12; mx += sp * 0.12;
    var n = Math.max.apply(null, series.map(function (s) { return (s.dados || []).length; }));
    var X = function (i) { return pad.l + (n <= 1 ? 0 : (i / (n - 1)) * (w - pad.l - pad.r)); };
    var Y = function (v) { return h - pad.b - ((v - mn) / (mx - mn)) * (h - pad.t - pad.b); };
    c.strokeStyle = 'rgba(255,255,255,.06)'; c.lineWidth = 1; c.fillStyle = '#64748b';
    c.font = '10px JetBrains Mono, monospace'; c.textAlign = 'right';
    for (var g = 0; g <= 4; g++) { var v = mn + ((mx - mn) * g) / 4, y = Y(v); c.beginPath(); c.moveTo(pad.l, y); c.lineTo(w - pad.r, y); c.stroke(); c.fillText(o.formato ? o.formato(v) : F.d1(v), pad.l - 6, y + 3); }
    c.textAlign = 'center';
    for (var i = 0; i < n; i += Math.max(1, Math.floor(n / 6))) c.fillText('T' + (i + 1), X(i), h - 6);
    if (mn < 0 && mx > 0) { c.strokeStyle = 'rgba(255,255,255,.22)'; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(pad.l, Y(0)); c.lineTo(w - pad.r, Y(0)); c.stroke(); c.setLineDash([]); }
    series.forEach(function (s) {
      var d = s.dados || []; if (!d.length) return;
      var cor = s.cor || '#ffdf00';
      if (s.area !== false) {
        var gr = c.createLinearGradient(0, pad.t, 0, h - pad.b);
        gr.addColorStop(0, cor + '44'); gr.addColorStop(1, cor + '00'); c.fillStyle = gr;
        c.beginPath(); c.moveTo(X(0), Y(d[0]));
        d.forEach(function (v, i2) { c.lineTo(X(i2), Y(v)); });
        c.lineTo(X(d.length - 1), h - pad.b); c.lineTo(X(0), h - pad.b); c.closePath(); c.fill();
      }
      c.strokeStyle = cor; c.lineWidth = 2; c.lineJoin = 'round'; c.shadowColor = cor + '88'; c.shadowBlur = 8;
      c.beginPath(); d.forEach(function (v, i2) { if (i2 === 0) c.moveTo(X(i2), Y(v)); else c.lineTo(X(i2), Y(v)); });
      c.stroke(); c.shadowBlur = 0; c.fillStyle = cor;
      c.beginPath(); c.arc(X(d.length - 1), Y(d[d.length - 1]), 3.4, 0, Math.PI * 2); c.fill();
    });
    if (series.length > 1) {
      var lx = pad.l; c.textAlign = 'left'; c.font = '10px Inter, sans-serif';
      series.forEach(function (s) { c.fillStyle = s.cor || '#ffdf00'; c.fillRect(lx, 3, 9, 3); c.fillStyle = '#8b9bb4'; c.fillText(s.nome || '', lx + 13, 8); lx += 20 + c.measureText(s.nome || '').width; });
    }
  },
  barras: function (cv, rot, vals, o) {
    o = o || {}; var p = this.prep(cv, o.altura); if (!p) return;
    var c = p.c, w = p.w, h = p.h, pad = { l: 8, r: 8, t: 10, b: 26 };
    var mx = Math.max.apply(null, vals.concat([1])), mn = Math.min.apply(null, vals.concat([0])), sp = (mx - mn) || 1;
    var bw = (w - pad.l - pad.r) / Math.max(1, vals.length);
    vals.forEach(function (v, i) {
      var alt = Math.abs(v - Math.max(0, mn)) / sp * (h - pad.t - pad.b);
      var y0 = mn < 0 ? pad.t + (mx / sp) * (h - pad.t - pad.b) : h - pad.b, y = v >= 0 ? y0 - alt : y0;
      var cor = o.cor ? o.cor(v, i) : (v >= 0 ? '#00c94a' : '#dc2626');
      var gr = c.createLinearGradient(0, y, 0, y + alt); gr.addColorStop(0, cor); gr.addColorStop(1, cor + '55');
      c.fillStyle = gr; c.fillRect(pad.l + i * bw + bw * 0.18, y, bw * 0.64, Math.max(2, alt));
      c.fillStyle = '#8b9bb4'; c.font = '9px Inter, sans-serif'; c.textAlign = 'center';
      c.fillText(String(rot[i] || '').slice(0, 6), pad.l + i * bw + bw / 2, h - 8);
    });
  },
  donut: function (cv, dados) {
    var p = this.prep(cv, Math.min(cv.clientWidth || 200, 220)); if (!p) return;
    var c = p.c, cx = p.w / 2, cy = p.h / 2, R = Math.min(p.w, p.h) / 2 - 8, r = R * 0.58;
    var tot = dados.reduce(function (a, d) { return a + num(d.valor); }, 0) || 1, a0 = -Math.PI / 2;
    dados.forEach(function (d) {
      var a1 = a0 + (num(d.valor) / tot) * Math.PI * 2;
      c.beginPath(); c.arc(cx, cy, R, a0, a1); c.arc(cx, cy, r, a1, a0, true); c.closePath();
      c.fillStyle = d.cor; c.fill(); c.strokeStyle = 'rgba(5,8,14,.85)'; c.lineWidth = 2; c.stroke(); a0 = a1;
    });
    c.fillStyle = '#f1f5f9'; c.font = '700 17px Rajdhani, sans-serif'; c.textAlign = 'center';
    c.fillText((dados[0] && dados[0].centro) || '', cx, cy + 2);
    c.fillStyle = '#8b9bb4'; c.font = '9px Inter, sans-serif'; c.fillText((dados[0] && dados[0].centroSub) || 'total', cx, cy + 16);
  },
  gauge: function (cv, v, mx, kind) {
    var p = this.prep(cv, 96); if (!p) return;
    var c = p.c, cx = p.w / 2, cy = p.h - 12, R = Math.min(p.w / 2 - 8, p.h - 20);
    var pc = clamp(num(v) / (num(mx) || 100), 0, 1);
    c.lineWidth = 11; c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.07)';
    c.beginPath(); c.arc(cx, cy, R, Math.PI, 0); c.stroke();
    var cor = pc < 0.3 ? '#dc2626' : pc < 0.55 ? '#e6a23c' : '#00c94a';
    var gr = c.createLinearGradient(cx - R, 0, cx + R, 0);
    gr.addColorStop(0, '#dc2626'); gr.addColorStop(0.5, '#e6a23c'); gr.addColorStop(1, '#00c94a');
    c.strokeStyle = (kind === 'risco' || kind === 'atrito' || kind === 'insatisfacao') ? cor : gr;
    c.beginPath(); c.arc(cx, cy, R, Math.PI, Math.PI + Math.PI * pc); c.stroke();
    var ang = Math.PI + Math.PI * pc;
    c.strokeStyle = '#ffdf00'; c.lineWidth = 2; c.beginPath(); c.moveTo(cx, cy);
    c.lineTo(cx + Math.cos(ang) * (R - 8), cy + Math.sin(ang) * (R - 8)); c.stroke();
    c.fillStyle = '#ffdf00'; c.beginPath(); c.arc(cx, cy, 3.5, 0, Math.PI * 2); c.fill();
  },
  piramide: function (cv) {
    var s = st(), p = this.prep(cv, 210); if (!p) return;
    var c = p.c, w = p.w, h = p.h;
    var fx = ['0-9', '10-19', '20-29', '30-39', '40-49', '50-59', '60-69', '70-79', '80+'];
    var hm = [7.6, 8.1, 8.6, 7.9, 6.8, 5.4, 3.7, 2.0, 0.8], ml = [7.3, 7.8, 8.4, 8.0, 7.1, 5.9, 4.4, 2.7, 1.5];
    var esc2 = s.popTotal / 100, pad = { l: 34, r: 34, t: 8, b: 18 }, rowH = (h - pad.t - pad.b) / fx.length, meio = w / 2;
    c.font = '9px JetBrains Mono, monospace'; c.textAlign = 'center';
    fx.forEach(function (f, i) {
      var y = h - pad.b - (i + 1) * rowH;
      c.fillStyle = '#64748b'; c.fillText(f, 16, y + rowH / 2 + 3);
      var wh = (hm[i] / 9) * (meio - pad.l), wm = (ml[i] / 9) * (meio - pad.r);
      c.fillStyle = '#2e5cf0'; c.fillRect(meio - 2 - wh, y + 2, wh, rowH - 4);
      c.fillStyle = '#dc2626'; c.fillRect(meio + 2, y + 2, wm, rowH - 4);
      c.fillStyle = '#8b9bb4'; c.font = '8px JetBrains Mono, monospace';
      c.textAlign = 'right'; c.fillText(F.d1(hm[i] * esc2), meio - 5 - wh, y + rowH / 2 + 3);
      c.textAlign = 'left'; c.fillText(F.d1(ml[i] * esc2), meio + 5 + wm, y + rowH / 2 + 3);
      c.textAlign = 'center'; c.font = '9px JetBrains Mono, monospace';
    });
    c.fillStyle = '#2e5cf0'; c.fillRect(meio - 46, 2, 8, 8);
    c.fillStyle = '#8b9bb4'; c.textAlign = 'left'; c.font = '9px Inter, sans-serif'; c.fillText('Homens', meio - 34, 9);
    c.fillStyle = '#dc2626'; c.fillRect(meio + 14, 2, 8, 8); c.fillStyle = '#8b9bb4'; c.fillText('Mulheres', meio + 26, 9);
  }
};
function renderGraficos() {
  var s = st(), H = s.hist;
  var mets = {
    pib: { d: H.pib || [], c: '#00c94a', r: 'PIB (R$ bi)', f: function (v) { return F.int(v); } },
    inflacao: { d: H.inflacao || [], c: '#e6a23c', r: 'IPCA (%)', f: function (v) { return F.d1(v) + '%'; } },
    desemprego: { d: H.desemprego || [], c: '#f87171', r: 'Desemprego (%)', f: function (v) { return F.d1(v) + '%'; } },
    divida: { d: H.divida || [], c: '#8b5cf6', r: 'Dívida/PIB (%)', f: function (v) { return F.d1(v) + '%'; } },
    cambio: { d: H.cambio || [], c: '#3b82f6', r: 'R$/US$', f: function (v) { return F.d2(v); } },
    aprovacao: { d: H.aprovacao || [], c: '#ffdf00', r: 'Aprovação (%)', f: function (v) { return F.int(v) + '%'; } }
  };
  var m = mets[UI.chart] || mets.pib;
  Chart.linha($('#chart-economia'), [{ nome: m.r, dados: m.d, cor: m.c }], { formato: m.f, altura: 280 });
  var fn = $('#chart-footnote'); if (fn) fn.textContent = 'Série: ' + m.r + ' • ' + (m.d.length || 0) + ' meses registrados';
  var agro = clamp(7 + (s.estados.reduce(function (a, e) { return a + num((e.setores || {}).agro); }, 0) / Math.max(1, s.estados.length) - 15) * 0.12, 4, 14);
  var dn = $('#chart-pib-setores');
  if (dn) Chart.donut(dn, [{ valor: agro, cor: '#3f9142' }, { valor: 21, cor: '#2e5cf0' }, { valor: 6, cor: '#d4a017' },
    { valor: clamp(54 - (agro - 7), 30, 70), cor: '#8b5cf6' }, { valor: 5, cor: '#0891b2' },
    { valor: 7, cor: '#dc2626', centro: F.int(s.pib), centroSub: 'R$ bi' }]);
  var rr = Object.keys(s.fiscal.receitas || {});
  Chart.barras($('#chart-orcamento'), rr.length ? rr : ['—'], rr.length ? rr.map(function (k) { return s.fiscal.receitas[k]; }) : [0], { altura: 170, cor: function (v) { return v >= 0 ? '#10b981' : '#dc2626'; } });
  var base = (H.pib || []).length ? H.pib : [s.pib];
  Chart.linha($('#chart-comercio'), [
    { nome: 'Exportações', dados: base.map(function (_, i) { return s.exp * (0.85 + i * 0.01); }), cor: '#00c94a' },
    { nome: 'Importações', dados: base.map(function (_, i) { return s.imp * (0.88 + i * 0.008); }), cor: '#f87171' }
  ], { altura: 190, formato: function (v) { return 'US$' + F.int(v); } });
  Chart.linha($('#chart-divida'), [{ nome: 'Dívida/PIB', dados: H.divida || [], cor: '#8b5cf6' }], { altura: 200, formato: function (v) { return F.int(v) + '%'; } });
  Chart.linha($('#chart-populacao'), [{ nome: 'População (mi)', dados: base.map(function (_, i) { return s.popTotal - (base.length - i) * 0.009; }), cor: '#3b82f6' }], { altura: 200, formato: function (v) { return F.d1(v); } });
  Chart.linha($('#chart-crime'), [{ nome: 'Homicídios/100 mil', dados: (H.aprovacao || []).map(function (_, i) { return clamp(s.homic + (H.aprovacao.length - i) * 0.08, 5, 60); }), cor: '#dc2626' }], { altura: 200, formato: function (v) { return F.d1(v); } });
  Chart.piramide($('#chart-piramide'));
  [['#gauge-congresso', s.congresso, 100, 'apoio'], ['#gauge-fidelidade', s.fidelidade, 100, 'apoio'],
   ['#gauge-custo', Math.max(0, 40 - s.congresso * 0.3), 60, 'risco'], ['#gauge-risco-impeach', s.riscoImp, 100, 'risco'],
   ['#gauge-stf', s.atritoSTF, 100, 'atrito'], ['#gauge-militares', 100 - s.apoioMil, 100, 'insatisfacao']
  ].forEach(function (g) { Chart.gauge($(g[0]), g[1], g[2], g[3]); });
  var ck = $('#chart-kpi');
  if (ck && ck.offsetParent !== null && UI.kpi) {
    var mh = { aprovacao: H.aprovacao, pib: H.pib, inflacao: H.inflacao, selic: H.selic, tesouro: H.caixa, divida: H.divida, cambio: H.cambio, desemprego: H.desemprego, congresso: H.apoioCongresso };
    Chart.linha(ck, [{ nome: UI.kpi, dados: mh[UI.kpi] || H.aprovacao || [], cor: '#ffdf00' }], { altura: 170 });
  }
}

/* ==================================================================
   8) HEMICICLO
================================================================== */
function hemiciclo(boxId, legId, partidos, total, rotulo) {
  var box = document.getElementById(boxId); if (!box) return;
  var lista = partidos.filter(function (p) { return num(p.cadeiras) > 0; }).sort(function (a, b) { return a.eixo - b.eixo; });
  var tot = lista.reduce(function (a, p) { return a + p.cadeiras; }, 0) || 1;
  var rows = total > 200 ? 8 : total > 100 ? 6 : 4, W = 640, Hh = 340, cx = W / 2, cy = Hh - 18;
  var ri = total > 200 ? 78 : 62, ro = total > 200 ? 300 : 250, pesos = [], soma = 0, f;
  for (f = 0; f < rows; f++) { var r = ri + (f * (ro - ri)) / (rows - 1); pesos.push(r); soma += r; }
  var por = pesos.map(function (p) { return Math.max(1, Math.round((p / soma) * tot)); });
  por[rows - 1] += tot - por.reduce(function (a, b) { return a + b; }, 0);
  var fila = []; lista.forEach(function (p) { for (var i = 0; i < p.cadeiras; i++) fila.push(p); });
  while (fila.length < tot) fila.push({ cor: '#3b4a63', sigla: '—' });
  fila.length = tot;
  var seats = [], idx = 0;
  for (f = 0; f < rows; f++) {
    var rr = ri + (f * (ro - ri)) / (rows - 1), q = por[f];
    for (var i = 0; i < q; i++) {
      var t = q === 1 ? 0.5 : i / (q - 1), ang = Math.PI + t * Math.PI;
      seats.push({ x: cx + Math.cos(ang) * rr, y: cy + Math.sin(ang) * rr, p: fila[idx++] });
    }
  }
  var raio = total > 200 ? 6.2 : 7.4;
  box.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + Hh + '" preserveAspectRatio="xMidYMid meet" role="img">' +
    seats.map(function (s) { return '<circle cx="' + s.x.toFixed(1) + '" cy="' + s.y.toFixed(1) + '" r="' + raio + '" fill="' + esc(s.p.cor || '#3b4a63') + '" opacity="' + (s.p.alinhamento === 'oposicao' ? '0.95' : s.p.alinhamento === 'governo' ? '1' : '0.72') + '"><title>' + esc(s.p.sigla || '') + '</title></circle>'; }).join('') +
    '<text x="' + cx + '" y="' + (cy - 6) + '" text-anchor="middle" fill="#ffdf00" font-family="Rajdhani, sans-serif" font-size="34" font-weight="700">' + tot + '</text>' +
    '<text x="' + cx + '" y="' + (cy + 14) + '" text-anchor="middle" fill="#8b9bb4" font-size="12">' + esc(rotulo) + '</text></svg>';
  var leg = document.getElementById(legId);
  if (leg) leg.innerHTML = lista.map(function (p) { return '<span title="' + esc(p.nome || '') + '"><i style="background:' + esc(p.cor || '#3b4a63') + '"></i>' + esc(p.sigla || p.id) + ' ' + p.cadeiras + '</span>'; }).join('');
}
function plenario() {
  var s = st(), C = s.congressoObj;
  var dep = num(C.deputados, 513), sen = num(C.senadores, 81);
  hemiciclo('hemicycle-camara', 'legenda-camara', s.partidos.map(function (p) { return Object.assign({}, p, { cadeiras: num(p.deputados), eixo: num(p.ideologiaEcon) }); }), dep, 'deputados federais');
  hemiciclo('hemicycle-senado', 'legenda-senado', s.partidos.map(function (p) { return Object.assign({}, p, { cadeiras: num(p.senadores), eixo: num(p.ideologiaEcon) }); }), sen, 'senadores');
  var soma = function (al, k) { return s.partidos.filter(function (p) { return p.alinhamento === al; }).reduce(function (a, p) { return a + num(p[k]); }, 0); };
  var g = soma('governo', 'deputados'), o = soma('oposicao', 'deputados');
  var gs = soma('governo', 'senadores'), os = soma('oposicao', 'senadores');
  setTxt('camara-gov', F.int(g)); setTxt('camara-ind', F.int(dep - g - o)); setTxt('camara-opp', F.int(o));
  setTxt('senado-gov', F.int(gs)); setTxt('senado-ind', F.int(sen - gs - os)); setTxt('senado-opp', F.int(os));
  setTxt('camara-quorum', dep + ' cadeiras • quórum PEC ' + Math.ceil(dep * 0.6));
  setTxt('senado-quorum', sen + ' cadeiras • quórum ' + Math.ceil(sen * 0.51));
}

/* ==================================================================
   9) ECONOMIA
================================================================== */
function renderEconomia() {
  var s = st(), D = DB();
  var nomesR = { ir: 'Imposto de Renda (PF/PJ)', contrib: 'Contribuições sociais', producao: 'Impostos sobre produção', 'icms-etc': 'Impostos sobre produção', dividendos: 'Dividendos de estatais', royalties: 'Royalties & participações', concessoes: 'Concessões e outorgas', outras: 'Outras receitas', novosTributos: 'Novos tributos' };
  var tbR = $('#tabela-receitas tbody');
  if (tbR) {
    var rec = s.fiscal.receitas || {};
    if (!Object.keys(rec).length) toList(D.receitasRubricas).forEach(function (r) { rec[r.id] = num(r.base); });
    var tot = Object.keys(rec).reduce(function (a, k) { return a + num(rec[k]); }, 0) || 1;
    tbR.innerHTML = Object.keys(rec).map(function (k) {
      var v = num(rec[k]);
      return '<tr><td>' + esc(nomesR[k] || k) + '</td><td>' + F.bi1(v) + '</td><td>' + F.d1(v / tot * 100) + '%</td><td class="trend ' + (v > 0 ? 'trend--up' : 'trend--down') + '">' + (v > 0 ? '▲' : '▼') + '</td></tr>';
    }).join('');
  }
  var nomesD = { previdencia: 'Previdência (RGPS/RPPS)', pessoal: 'Pessoal e encargos', saude: 'Saúde (SUS)', educacao: 'Educação', juros: 'Juros da dívida', transferencias: 'Transferências a Estados/Mun.', investimento: 'Investimentos (PAC)', defesa: 'Defesa nacional', social: 'Programas sociais', outras: 'Segurança, ciência e demais' };
  var bloqueavel = { previdencia: ['Não', 'crit'], pessoal: ['Parcial', 'warn'], saude: ['Mínimo const.', 'crit'], educacao: ['Mínimo const.', 'crit'], juros: ['Não', 'crit'], transferencias: ['Parcial', 'warn'], investimento: ['Sim', 'good'], defesa: ['Sim', 'good'], social: ['Parcial', 'warn'], outras: ['Parcial', 'warn'] };
  var tbD = $('#tabela-despesas tbody');
  if (tbD) {
    var des = s.fiscal.despesas || {};
    if (!Object.keys(des).length) toList(D.despesasRubricas).forEach(function (r) { des[r.id] = num(r.base); });
    tbD.innerHTML = Object.keys(des).map(function (k) {
      var v = num(des[k]), b = bloqueavel[k] || ['—', 'mid'];
      return '<tr><td>' + esc(nomesD[k] || k) + '</td><td>' + F.bi1(v) + '</td><td>' + F.d1(v / Math.max(1, s.despesa) * 100) + '%</td><td>' + tag(b[0], b[1]) + '</td></tr>';
    }).join('');
  }
  var hr = $('#tabela-receitas'); if (hr) { var e1 = hr.parentNode.querySelector('.money--pos'); if (e1) e1.textContent = F.sinalBi(s.receita); }
  var hd = $('#tabela-despesas'); if (hd) { var e2 = hd.parentNode.querySelector('.money--neg'); if (e2) e2.textContent = F.sinalBi(-s.despesa); }
  syncRange('#slider-contingencia', s.conting);
  var lc = $('#lbl-contingencia'); if (lc) lc.textContent = F.int(s.conting) + '% das despesas discricionárias bloqueadas';
  var fw = $('#fiscal-warning');
  if (fw) {
    var msg = '';
    if (s.tesouro < 30) msg = 'Caixa abaixo de R$ 30 bi: contingencie despesas ou emita títulos antes do fim do mês.';
    else if (s.nominal < -60) msg = 'Déficit nominal de ' + F.bi1(Math.abs(s.nominal)) + '/mês — trajetória insustentável em 12 meses.';
    else if (s.dividaPib > 85) msg = 'Dívida/PIB em ' + F.d1(s.dividaPib) + '%: agências sinalizam rebaixamento.';
    fw.hidden = !msg; var ft = $('#fiscal-warning-text'); if (ft) ft.textContent = msg;
  }
  var defs = D.impostosDefinicoes || {};
  $$('#tax-list .tax-row').forEach(function (row) {
    var id = row.getAttribute('data-tax'), def = defs[id]; if (!def) return;
    var atual = num(s.impostos[id], def.base), inp = row.querySelector('input[type=range]');
    if (inp) { inp.min = def.min; inp.max = def.max; inp.step = def.step || 0.5; if (document.activeElement !== inp) inp.value = atual; }
    var lab = row.querySelector('label');
    if (lab) lab.innerHTML = esc(def.nome) + ' <span class="val">' + F.d2(atual) + (def.unidade === '%' ? '%' : ' ' + def.unidade) + '</span>' + (def.requerLei ? ' <span class="hint-inline">(exige lei)</span>' : '');
    var meta = row.querySelector('.tax-meta');
    if (meta) {
      var dl = atual - def.base, rc = num(def.arrecadacaoBase) * (1 + dl / Math.max(1, def.base) * num(def.elasticidade, 0.5));
      meta.innerHTML = '<span>Arrecadação: ' + F.bi1(rc) + '/mês</span><span>' + (dl > 0.01 ? '▲ +' + F.bi1(rc - num(def.arrecadacaoBase)) : dl < -0.01 ? '▼ −' + F.bi1(num(def.arrecadacaoBase) - rc) : 'neutro') + ' vs. vigente</span>';
    }
    row.classList.toggle('changed', Math.abs(atual - def.base) > 0.001);
  });
  simulador();
  syncRange('#slider-selic', s.selic); syncRange('#slider-meta-inflacao', s.meta);
  syncRange('#slider-compulsorio', s.compulsorio); syncRange('#slider-intervencao', s.intervencao);
  setTxt('lbl-selic-slider', F.d2(s.selic) + '%'); setTxt('lbl-meta-inflacao', F.d1(s.meta) + '%');
  setTxt('lbl-compulsorio', F.int(s.compulsorio) + '%');
  setTxt('lbl-intervencao', s.intervencao > 0 ? 'Vendendo dólares' : s.intervencao < 0 ? 'Comprando dólares' : 'Neutra');
  radioSync('regime-cambio', s.regime); radioSync('bc-auto', s.autoBC);
  var cp = $('#copom-countdown');
  if (cp) {
    var prox = 3 - (s.turno % 3), alvo = clamp(s.meta + 4.5 + (s.inflacao - s.meta) * 0.85, 2, 22);
    cp.textContent = 'em ' + prox + ' turno(s) • decisão esperada: ' + (alvo > s.selic ? '+' : '') + F.d2(alvo - s.selic) + ' p.p.';
  }
  renderCadeias();
  var lp = $('#lista-parceiros');
  if (lp) {
    var ps = s.paises.slice().sort(function (a, b) { return num(b.comercioMes) - num(a.comercioMes); }).slice(0, 7);
    var mxc = Math.max.apply(null, ps.map(function (p) { return num(p.comercioMes); }).concat([1]));
    lp.innerHTML = ps.map(function (p) {
      return '<li class="partner-row" data-pais-row="' + esc(p.id) + '" style="cursor:pointer"><span class="flag">' + esc(p.bandeira || '🏳️') + '</span><span>' + esc(p.nome) + '</span>' + barra(num(p.comercioMes) / mxc * 100) + '<b>US$ ' + F.d1(p.comercioMes) + ' bi</b><button class="btn-mini btn-mini--xs" data-diplo="' + esc(p.id) + '">Ver</button></li>';
    }).join('');
  }
  var pe = $('#pauta-export');
  if (pe) pe.innerHTML = lBar('Soja & derivados', clamp(34 * (s.exp / 28), 20, 48)) + lBar('Minério de ferro', 22) + lBar('Petróleo cru', 18) + lBar('Carnes', 11) + lBar('Manufaturados', clamp(9 + s.eci * 4, 3, 25)) + lBar('Serviços', clamp(6 + s.eci * 3, 2, 20));
  var rg = $('#rating-grid');
  if (rg) rg.innerHTML = ['sp', 'moodys', 'fitch'].map(function (k) {
    var o = s.rating.outlook;
    return '<div class="rating-card"><span>' + ({ sp: 'S&P', moodys: "Moody's", fitch: 'Fitch' })[k] + '</span><b>' + esc(s.rating[k]) + '</b><i class="trend ' + (o === 'positiva' ? 'trend--up' : o === 'negativa' ? 'trend--down' : '') + '">' + esc(o) + '</i></div>';
  }).join('');
  var pj = $('#proj-divida');
  if (pj && s.proj && s.proj.dividaPib && s.proj.dividaPib.length) {
    var fim = s.proj.dividaPib[s.proj.dividaPib.length - 1];
    pj.innerHTML = 'Projeção: <b style="color:' + (fim > s.dividaPib ? COR.perigo : COR.ok) + '">' + F.d1(fim) + '% do PIB</b> — ' + (fim > s.dividaPib ? 'trajetória de alta. Corrija o primário.' : 'trajetória de queda.');
  }
  var sg = $('#state-owned-grid');
  if (sg) sg.innerHTML = s.estatais.length ? s.estatais.map(function (x) {
    var rg2 = num(x.riscoGovernanca, x.riscoGovernance);
    return '<div class="estatal-card" data-estatal="' + esc(x.id) + '"><div class="ec-head"><b>' + esc(x.nome) + '</b><span class="ec-setor">' + esc(x.setor || '') + '</span></div>' +
      '<div class="ec-stats"><div><span style="display:block;font-size:.62rem;color:var(--text-dim)">Controle</span><b>' + F.int(x.controlePublico) + '%</b></div>' +
      '<div><span style="display:block;font-size:.62rem;color:var(--text-dim)">Lucro anual</span><b style="color:' + (num(x.lucroAnual) >= 0 ? COR.ok : COR.perigo) + '">' + F.bi1(x.lucroAnual) + '</b></div>' +
      '<div><span style="display:block;font-size:.62rem;color:var(--text-dim)">Eficiência</span><b>' + F.int(x.eficiencia) + '%</b></div>' +
      '<div><span style="display:block;font-size:.62rem;color:var(--text-dim)">Risco</span><b style="color:' + (rg2 > 35 ? COR.perigo : '') + '">' + F.int(rg2) + '%</b></div></div>' + barra(x.eficiencia) +
      '<p class="muted" style="font-size:.72rem;margin-top:7px">' + esc(x.desc || '') + '</p><div class="ec-actions">' +
      '<button class="btn-mini btn-mini--xs" data-estatal-acao="aportar" data-estatal-id="' + esc(x.id) + '">Aportar</button>' +
      (num(x.controlePublico) > 0 ? '<button class="btn-mini btn-mini--xs btn-mini--danger" data-estatal-acao="privatizar" data-estatal-id="' + esc(x.id) + '">Privatizar</button>' : '<span class="tag tag--good">Privatizada</span>') + '</div></div>';
  }).join('') : vazio('Sem estatais no portfólio.');
}
function syncRange(sel, v) { var e = $(sel); if (e && document.activeElement !== e) e.value = num(v); }
function radioSync(name, val) { $$('input[name="' + name + '"]').forEach(function (r) { r.checked = r.value === val; var c = r.closest('.radio-card'); if (c) c.classList.toggle('selected', r.checked); }); }
function simulador(idTmp, valTmp) {
  var s = st(), defs = DB().impostosDefinicoes || {}, backup = null;
  if (idTmp != null) { backup = s.impostos[idTmp]; s.impostos[idTmp] = valTmp; }
  var dR = 0, dI = 0, dP = 0, dA = 0, dG = 0, cp = 0, alt = 0;
  Object.keys(defs).forEach(function (k) {
    var d = defs[k], at = num(s.impostos[k], d.base), dl = at - d.base;
    if (Math.abs(dl) < 1e-6) return;
    alt++; var dp = dl / Math.max(0.01, d.base);
    dR += num(d.arrecadacaoBase) * dp * num(d.elasticidade, 0.5) * 12;
    dI += (d.regressivo ? dp * 1.6 : dp * 0.5) * ((k === 'consumo' || k === 'combustivel') ? 1.4 : 0.5);
    dP -= dp * ((k === 'irpj' || k === 'dividendos' || k === 'fortunas') ? 0.9 : 0.35);
    dG += d.regressivo ? dp * 0.012 : -dp * 0.008;
    Object.keys(d.impactos || {}).forEach(function (g) { var p = s.populacao[g]; if (p) dA += dl * num(d.impactos[g]) * 0.02 * (num(p.popNacional) / 100); });
    if (d.requerLei) cp += 20;
  });
  var set = function (id, h) { var e = document.getElementById(id); if (e) e.innerHTML = h; };
  var cor = function (v, inv) { return (inv ? v <= 0 : v >= 0) ? COR.ok : COR.perigo; };
  set('sim-receita', '<span style="color:' + cor(dR) + '">' + F.sinalBi(dR) + '/ano</span>');
  set('sim-inflacao', '<span style="color:' + cor(dI, true) + '">' + F.sinal(dI) + ' p.p.</span>');
  set('sim-pib', '<span style="color:' + cor(dP) + '">' + F.sinal(dP) + ' p.p.</span>');
  set('sim-aprovacao', '<span style="color:' + cor(dA) + '">' + F.sinal(dA) + ' p.p.</span>');
  set('sim-gini', '<span style="color:' + cor(dG, true) + '">' + (dG >= 0 ? '+' : '−') + Math.abs(dG).toFixed(3) + '</span>');
  set('sim-cp', cp + ' CP');
  var ch = alt === 0 ? null : clamp(48 + s.congresso * 0.5 - cp * 0.4 - Math.abs(dA) * 3, 3, 96);
  set('sim-chance', ch === null ? '—' : '<span style="color:' + (ch > 55 ? COR.ok : COR.amarelo) + '">' + F.int(ch) + '%</span>');
  if (idTmp != null) s.impostos[idTmp] = backup;
}
function renderCadeias() {
  var s = st(), cont = $('#cadeias-container'); if (!cont) return;
  var ord = ($('#chain-sort') || {}).value || 'saldo';
  var l = s.mercadorias.slice();
  if (!l.length) l = toList(DB().mercadorias).map(function (m) { return Object.assign({ precoAtual: m.precoBase, oferta: m.ofertaBase, demanda: m.demandaBase, saldo: num(m.ofertaBase) - num(m.demandaBase) }, m); });
  if (ord === 'saldo') l.sort(function (a, b) { return num(a.saldo) - num(b.saldo); });
  else if (ord === 'demanda') l.sort(function (a, b) { return num(b.demanda) - num(a.demanda); });
  else if (ord === 'estrategica') l.sort(function (a, b) { return (b.estrategico ? 1 : 0) - (a.estrategico ? 1 : 0); });
  cont.innerHTML = l.map(function (m) {
    var esc2 = num(m.saldo) < 0, cp = num(m.precoAtual, 100) > 115 ? COR.perigo : num(m.precoAtual, 100) < 92 ? COR.ok : COR.amarelo;
    return '<div class="chain-card prov-card' + (UI.cadeia === m.id ? ' selected' : '') + '" data-cadeia="' + esc(m.id) + '" style="cursor:pointer;border-left:3px solid ' + (esc2 ? COR.perigo : COR.bom) + '">' +
      '<h4>' + esc(m.icon || '📦') + ' ' + esc(m.nome) + '</h4>' +
      lStat('Preço', '<span style="color:' + cp + '">R$ ' + F.d1(num(m.precoAtual, 100)) + '</span>') +
      lStat('Oferta / Demanda', F.int(m.oferta) + ' / ' + F.int(m.demanda)) +
      lStat('Saldo', '<span style="color:' + (esc2 ? COR.perigo : COR.ok) + '">' + F.sinal(m.saldo) + '</span>') +
      barra(clamp(num(m.oferta) / Math.max(1, num(m.demanda)) * 60, 2, 100), esc2 ? 'bar-bad' : 'bar-good') +
      '<div style="display:flex;gap:5px;margin-top:7px;flex-wrap:wrap">' + tag(m.categoria, 'mid') +
      tag(F.int(m.importadoPct) + '% importado', num(m.importadoPct) > 50 ? 'crit' : num(m.importadoPct) > 25 ? 'warn' : 'good') +
      (m.estrategico ? tag('estratégico', 'warn') : '') + '</div></div>';
  }).join('');
  detalheCadeia();
}
function detalheCadeia() {
  var box = $('#cadeia-detalhe'); if (!box) return;
  var s = st(), D = DB();
  var m = s.mercadorias.filter(function (x) { return x.id === UI.cadeia; })[0] || toList(D.mercadorias).filter(function (x) { return x.id === UI.cadeia; })[0];
  if (!m) { box.innerHTML = '<p class="muted">Selecione uma cadeia produtiva para ver polos produtores, método de produção, empregos e gargalos.</p>'; return; }
  var polos = [];
  s.estados.forEach(function (e) {
    (e.provincias || []).forEach(function (p) {
      Object.keys(p.recursos || {}).forEach(function (k) {
        var i = (D.recursosNaturais || {})[k] || {};
        if (i.cadeia === m.cadeia || i.cadeia === m.id || k === m.id) polos.push({ uf: e.uf, prov: p.nome, v: num(p.recursos[k]) });
      });
    });
  });
  polos.sort(function (a, b) { return b.v - a.v; });
  var setor = ({ alimentos: 'agro', minerio_petroleo: 'extrativa', energia: 'energia', aco_cimento: 'industria', quimicos: 'industria', bens_consumo: 'servicos', alta_tech: 'industria', material_belico: 'defesa' })[m.id];
  var ativo = setor ? call('metodoAtivo', [setor], null) : null;
  var metodos = setor ? toList((D.metodosProducao || {})[setor]) : [];
  box.innerHTML = '<div class="cd-head"><span>' + esc(m.icon || '📦') + '</span><div><b>' + esc(m.nome) + '</b><div style="font-size:.72rem;color:var(--text-muted);font-family:var(--font-mono)">' + esc(m.categoria) + ' • cadeia ' + esc(m.cadeia || '—') + '</div></div></div>' +
    '<p class="muted" style="font-size:.8rem;margin-bottom:10px">' + esc(m.desc || '') + '</p>' +
    '<div class="insp-kpis">' + kpi('Preço', 'R$ ' + F.d1(num(m.precoAtual, m.precoBase))) + kpi('Oferta', F.int(num(m.oferta, m.ofertaBase))) +
    kpi('Demanda', F.int(num(m.demanda, m.demandaBase))) + kpi('Importado', F.int(m.importadoPct) + '%') +
    kpi('Empregos', '~' + F.int(num(m.oferta, m.ofertaBase) * num(m.empregoPorUnidade) * 100) + ' mil') + '</div>' +
    '<div class="insp-section"><h4>Polos produtores</h4><div class="bar-list">' +
    (polos.slice(0, 6).map(function (p) { return lBar(p.prov + ' (' + p.uf + ')', clamp(p.v / 2, 2, 100), F.int(p.v) + ' pts'); }).join('') || '<span class="muted">Sem produção mapeada.</span>') + '</div></div>' +
    '<div class="insp-section"><h4>Método de produção (' + esc(setor || '—') + ')</h4>' +
    (ativo ? '<div class="stat-row"><span class="label">Ativo</span><span class="value" style="color:var(--br-yellow)">' + esc(ativo.nome) + '</span></div>' : '') +
    '<div class="tech-list">' + metodos.map(function (mt) {
      var on = ativo && mt.id === ativo.id, lib = !mt.reqTech || s.techs.indexOf(mt.reqTech) !== -1;
      return '<div class="tech-item ' + (on ? 'researched' : lib ? '' : 'locked') + '"><div><b>' + esc(mt.nome) + '</b><small>' + esc(mt.desc || '') + '</small></div>' +
        '<span class="ti-cost">' + (mt.reqQualificacao ? 'Qual. ' + mt.reqQualificacao : '') + '</span>' +
        (on ? tag('ATIVO', 'good') : '<button class="btn-mini btn-mini--xs" data-metodo="' + esc(setor) + ':' + esc(mt.id) + '" ' + (lib ? '' : 'disabled') + '>Ativar (10 CP)</button>') + '</div>';
    }).join('') + '</div></div>' +
    '<div class="insp-section"><h4>Gargalos</h4>' +
    (num(m.importadoPct) > 50 ? '<p class="muted" style="font-size:.78rem">⚠ Dependência externa de ' + F.int(m.importadoPct) + '% — vulnerável a câmbio e sanções.</p>' : '<p class="muted" style="font-size:.78rem">Dependência externa controlada.</p>') +
    (num(m.saldo) < 0 ? '<p class="muted" style="font-size:.78rem;color:#fca5a5">⚠ Demanda supera a oferta: pressão de preços.</p>' : '') + '</div>';
}

/* ==================================================================
   10) SOCIEDADE
================================================================== */
function meter(sel, v, txt) {
  var e = $(sel); if (!e) return;
  e.style.width = clamp(num(v), 0, 250) + '%';
  var sp = e.parentNode && e.parentNode.querySelector('span'); if (sp && txt) sp.textContent = txt;
}
function renderSociedade() {
  var s = st(), D = DB();
  var pops = Object.keys(s.populacao).length ? s.populacao : (D.populacao || {});
  var grid = $('#pops-grid');
  if (grid) grid.innerHTML = Object.keys(pops).map(function (k) {
    var p = pops[k];
    return '<div class="pop-card" style="--pop-color:' + esc(p.cor || corValor(p.satisfacao)) + '">' +
      '<div class="pc-head"><span class="pc-icon">' + esc(p.icon || '👥') + '</span><div><b>' + esc(p.nome) + '</b><small>' + F.int(p.popNacional) + '% da população • poder ×' + F.d1(num(p.poderPolitico, 1)) + '</small></div></div>' +
      '<div class="pc-stats"><div><span>Satisfação</span><b class="' + satCls(p.satisfacao) + '">' + F.int(p.satisfacao) + '%</b></div>' +
      '<div><span>Radicalização</span><b style="color:' + (num(p.radicalizacao) > 45 ? COR.perigo : '') + '">' + F.int(p.radicalizacao) + '%</b></div>' +
      '<div><span>Renda</span><b>R$ ' + F.int(num(p.rendaAtual, p.rendaBase)) + '</b></div>' +
      '<div><span>Padrão de vida</span><b>' + F.int(num(p.padraoVida, 50)) + '/100</b></div></div>' +
      '<div style="display:flex;flex-direction:column;gap:5px">' +
      '<div class="bar-row" style="grid-template-columns:64px 1fr 34px"><span>Satisf.</span>' + barraCor(p.satisfacao) + '<b>' + F.int(p.satisfacao) + '</b></div>' +
      '<div class="bar-row" style="grid-template-columns:64px 1fr 34px"><span>Radical.</span>' + barra(p.radicalizacao, num(p.radicalizacao) > 45 ? 'bar-bad' : 'bar-warn') + '<b>' + F.int(p.radicalizacao) + '</b></div></div>' +
      '<div class="pc-demand">“' + esc(p.demanda || '') + '” — ' + esc(p.grupoInteresse || '—') + '</div>' +
      '<div class="pc-actions"><button class="btn-mini btn-mini--xs" data-pop="' + esc(k) + '">Dossiê do grupo</button></div></div>';
  }).join('');
  var movs = s.movimentos.length ? s.movimentos : toList(D.movimentosSociais);
  var mg = $('#movements-grid');
  if (mg) mg.innerHTML = movs.length ? movs.map(function (m) {
    var rad = num(m.radicalizacao);
    return '<div class="move-card' + (rad > 60 ? ' radical' : '') + '"><div class="mc-head"><b>' + esc(m.nome) + '</b><span class="mc-sigla">' + esc(m.sigla || '—') + '</span></div><div class="mc-bars">' +
      '<div class="bar-row" style="grid-template-columns:74px 1fr 34px"><span>Tamanho</span>' + barra(m.tamanho, 'bar-purple') + '<b>' + F.int(m.tamanho) + '</b></div>' +
      '<div class="bar-row" style="grid-template-columns:74px 1fr 34px"><span>Radicaliz.</span>' + barra(rad, rad > 60 ? 'bar-bad' : rad > 35 ? 'bar-warn' : 'bar-good') + '<b>' + F.int(rad) + '</b></div>' +
      '<div class="bar-row" style="grid-template-columns:74px 1fr 34px"><span>Mobiliz.</span>' + barra(num(m.probMobilizacao, m.capacidadeGreve) * 100, 'bar-warn') + '<b>' + F.int(num(m.probMobilizacao, m.capacidadeGreve) * 100) + '%</b></div></div>' +
      '<div class="mc-pautas">' + (m.pautas || []).map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') + '</div>' +
      '<div class="mc-actions"><button class="btn-mini btn-mini--xs" data-movimento="' + esc(m.id) + '">Negociar</button><button class="btn-mini btn-mini--xs btn-mini--danger" data-movimento-reprimir="' + esc(m.id) + '">Reprimir</button></div></div>';
  }).join('') : vazio('Nenhum movimento organizado no momento.');
  var nar = s.narrativa.length ? s.narrativa : toList(D.narrativas).map(function (n) { return Object.assign({ peso: n.pesoInicial }, n); });
  setHtml('#narrative-list', nar.slice().sort(function (a, b) { return num(b.peso) - num(a.peso); }).slice(0, 6).map(function (n) {
    return '<div class="nar-row"><span class="nar-tag nar-tag--' + (n.tipo === 'pos' ? 'pos' : n.tipo === 'neg' ? 'neg' : 'neu') + '">' + esc(n.tipo === 'pos' ? 'Favorável' : n.tipo === 'neg' ? 'Negativa' : 'Neutra') + '</span><b>“' + esc(n.nome) + '”</b>' + barra(n.peso, n.tipo === 'neg' ? 'bar-bad' : n.tipo === 'pos' ? 'bar-good' : '') + '<b>' + F.int(n.peso) + '%</b></div>';
  }).join('') || '<p class="muted">Sem narrativas dominantes.</p>');
  var ci = s.confInst;
  if (Object.keys(ci).length) setHtml('#soc-midia .bar-list', lBar('Forças Armadas', ci.forcasArmadas, F.int(ci.forcasArmadas)) + lBar('STF', ci.stf, F.int(ci.stf)) + lBar('Congresso', ci.congresso, F.int(ci.congresso)) + lBar('Imprensa', ci.imprensa, F.int(ci.imprensa)) + lBar('Presidência', ci.presidencia, F.int(ci.presidencia)));
  meter('#meter-fome', s.fome, F.d1(s.fome) + '% dos domicílios');
  meter('#meter-polarizacao', s.polarizacao, F.int(s.polarizacao) + '/100 — ' + (s.polarizacao > 70 ? 'extremo' : s.polarizacao > 55 ? 'alto' : s.polarizacao > 40 ? 'moderado' : 'baixo'));
  meter('#meter-epidemia', clamp(12 + (s.pobreza - 24) * 0.6, 0, 100), 'Risco de surto: ' + F.int(clamp(12 + (s.pobreza - 24) * 0.6, 0, 100)) + '%');
  meter('#meter-fundeb', clamp(80 + (s.orc.educacao - 15) * 2, 0, 100), 'Aderência: ' + F.int(clamp(80 + (s.orc.educacao - 15) * 2, 0, 100)) + '%');
  var ar = $('#aprovacao-recorte');
  if (ar) {
    var regs = ['Norte', 'Nordeste', 'Centro-Oeste', 'Sudeste', 'Sul'];
    var lin = regs.map(function (rg) {
      var ufs = s.estados.filter(function (e) { return e.regiao === rg; });
      var pt = ufs.reduce(function (a, e) { return a + num(e.populacao); }, 0) || 1;
      var md = ufs.reduce(function (a, e) { return a + num(e.aprovacaoLocal, e.aprovacao) * num(e.populacao); }, 0) / pt;
      return lBar(rg, md, F.int(md) + '%');
    });
    ar.innerHTML = lin.join('') + lBar('Homens', clamp(s.aprovacao - 3, 0, 100)) + lBar('Mulheres', clamp(s.aprovacao + 3, 0, 100)) +
      lBar('16–29 anos', clamp(s.aprovacao + 4, 0, 100)) + lBar('60+ anos', clamp(s.aprovacao - 8, 0, 100));
  }
  var facs = s.faccoes.length ? s.faccoes : toList(DB().faccoes);
  setHtml('#faccoes-nacionais', facs.map(function (f) {
    return '<li class="faction-row"><span class="fc-badge" style="background:' + corFaccao(f.id) + '">' + esc(f.sigla) + '</span><span>' + esc(f.nome) + '</span>' + barra(f.forca, 'bar-bad') + '<b>Força ' + F.int(f.forca) + '</b></li>';
  }).join(''));
  meter('#meter-complexidade', s.complexTrib, 'Complexidade: ' + F.int(s.complexTrib) + '/100');
  syncRange('#slider-saude', s.orc.saude); syncRange('#slider-educacao', s.orc.educacao);
  syncRange('#slider-seguranca', s.orc.seguranca); syncRange('#slider-defesa', s.orc.defesa);
  syncRange('#slider-intel', 420); syncRange('#slider-emendas', s.emendasExec);
  setTxt('lbl-inv-saude', F.bi1(s.orc.saude)); setTxt('lbl-inv-educacao', F.bi1(s.orc.educacao));
  setTxt('lbl-orc-seguranca', F.bi1(s.orc.seguranca) + '/mês'); setTxt('lbl-orc-defesa', F.bi1(s.orc.defesa));
  setTxt('lbl-emendas', F.int(s.emendasExec) + '% — liberação alta compra apoio e derruba caixa');
  meter('#meter-transparencia', s.emendasTransp, 'Transparência: ' + F.int(s.emendasTransp) + '/100');
  meter('#meter-estabilidade', s.estabilidade, F.int(s.estabilidade) + '/100 — abaixo de 30 há risco de ruptura');
  meter('#meter-prisoes', s.superlot, 'Ocupação: ' + F.int(s.superlot) + '% da capacidade');
  meter('#meter-nuclear', num(s.def.dominioCicloNuclearPct, 22), 'Domínio do ciclo: ' + F.int(num(s.def.dominioCicloNuclearPct, 22)) + '%');
  ['seg', 'mig', 'postura', 'recruta'].forEach(function (n) { $$('input[name="' + n + '"]').forEach(function (r) { var c = r.closest('.radio-card'); if (c) c.classList.toggle('selected', r.checked); }); });
  radioSync('diplo', s.diretrizExt); radioSync('alerta', s.nivelAlerta);
  var progs = toList(DB().programasSociais);
  var pg = $('#programas-grid') || $('#programas-sociais');
  if (pg) pg.innerHTML = progs.map(function (p) {
    return '<button class="op-card" data-programa="' + esc(p.id) + '"><b>' + esc(p.nome) + '</b><small>' + esc(p.desc) + ' • ' + F.bi1(p.custoMensal) + '/mês</small></button>';
  }).join('');
  var camps = toList(DB().campanhasComunicacao);
  var cg = $('#campanhas-grid') || $('#campanhas-comunicacao');
  if (cg) cg.innerHTML = camps.map(function (c) {
    return '<button class="op-card' + (c.id === 'censura' ? ' op-card--danger' : '') + '" data-camp="' + esc(c.id) + '"><b>' + esc(c.nome) + '</b><small>' + esc(c.desc) + ' • ' + F.int(c.custoCP) + ' CP</small></button>';
  }).join('');
}

/* ==================================================================
   11) CONGRESSO
================================================================== */
function gradeMinisterios(compacto) {
  var s = st(), D = DB(), esp = D.esplanada || {}, cands = toList(D.candidatosMinistros);
  var pastas = Object.keys(s.gabinete);
  if (!pastas.length) pastas = Object.keys(esp).slice(0, 12);
  if (!pastas.length) return vazio('Esplanada vazia.');
  return pastas.map(function (p) {
    var info = esp[p] || { nome: p, icon: '🗂️' }, cid = s.gabinete[p];
    var c = cands.filter(function (x) { return x.id === cid; })[0];
    if (compacto) return '<div class="minister-row" style="display:block"><div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline">' +
      '<b style="font-family:var(--font-display);color:var(--br-yellow);font-size:.88rem">' + esc(info.icon || '🗂️') + ' ' + esc(info.nome) + '</b>' +
      (c ? tag('Comp. ' + c.competencia, 'good') : tag('VAGO', 'warn')) + '</div>' +
      '<div style="font-size:.8rem;margin-top:3px;color:var(--text-soft)">' + (c ? esc(c.nome) + ' <small style="color:var(--text-dim)">· ' + esc(c.perfil) + '</small>' : '<i class="muted">Sem titular</i>') + '</div>' +
      '<div style="margin-top:8px"><button class="btn-mini btn-mini--xs" data-trocar="' + esc(p) + '">Trocar titular</button></div></div>';
    return '<div class="ministry-card' + (c ? '' : ' vaga') + '"><div class="mk-head"><span class="mk-icon">' + esc(info.icon || '🗂️') + '</span><b>' + esc(info.nome) + '</b></div>' +
      (c ? '<div class="mk-holder">' + esc(c.nome) + '</div><div class="mk-perfil">' + esc(c.perfil) + '</div><div class="mk-bars">' +
        '<div><span>Competência</span>' + barra(c.competencia, 'bar-good') + '<b>' + c.competencia + '</b></div>' +
        '<div><span>Lealdade</span>' + barra(c.lealdade, 'bar-warn') + '<b>' + c.lealdade + '</b></div>' +
        '<div><span>Risco ético</span>' + barra(c.riscoEscandalo, 'bar-bad') + '<b>' + c.riscoEscandalo + '</b></div></div>' +
        '<div style="font-size:.68rem;color:var(--text-muted)">' + esc(c.desc || '') + '</div>'
        : '<div class="mk-holder muted">Pasta vaga</div><div class="mk-perfil">Sem titular: eficiência reduzida.</div>') +
      '<div class="mk-actions"><button class="btn-mini btn-mini--xs" data-trocar="' + esc(p) + '">' + (c ? 'Substituir' : 'Nomear') + '</button></div></div>';
  }).join('');
}
function renderCongresso() {
  var s = st(), D = DB();
  plenario();
  var tb = $('#tbody-partidos');
  if (tb) {
    var filtro = ($('#partido-filtro') || {}).value || 'todos';
    var l = s.partidos.slice();
    if (filtro !== 'todos') l = l.filter(function (p) { return p.alinhamento === filtro; });
    l.sort(function (a, b) { return num(b.deputados) - num(a.deputados); });
    tb.innerHTML = l.length ? l.map(function (p) {
      var dist = Math.abs(num(s.ideologia.econ) - num(p.ideologiaEcon)) + Math.abs(num(s.ideologia.soc) - num(p.ideologiaSoc));
      var ch = clamp(52 - dist * 8 * (1 - num(p.pragmatismo, 0.5)) + s.emendasExec * 0.06 * num(p.pragmatismo, 0.5) - s.desgaste * 0.4 + (p.alinhamento === 'governo' ? 26 : p.alinhamento === 'oposicao' ? -24 : 0), 3, 97);
      var meu = (p.sigla || p.id) === (s.partido.sigla || 'PNB');
      return '<tr' + (meu ? ' style="background:rgba(0,156,59,.10)"' : '') + '><td><span style="display:inline-block;width:9px;height:9px;border-radius:2px;background:' + esc(p.cor) + ';margin-right:6px"></span><b>' + esc(p.sigla || p.id) + '</b> <small style="color:var(--text-dim)">' + esc(p.nome) + '</small>' + (meu ? ' ' + tag('SEU PARTIDO', 'good') : '') + '</td>' +
        '<td><small>' + esc(p.espectro) + '</small></td><td>' + F.int(p.deputados) + '</td><td>' + F.int(p.senadores) + '</td>' +
        '<td>' + tag(p.alinhamento, p.alinhamento === 'governo' ? 'good' : p.alinhamento === 'oposicao' ? 'crit' : 'warn') + '</td>' +
        '<td>' + F.int(p.fidelidade) + '%</td><td><small>' + esc(p.exigencia || '—') + '</small></td>' +
        '<td><div style="display:flex;gap:4px;flex-wrap:wrap"><button class="btn-mini btn-mini--xs" data-partido-negociar="' + esc(p.sigla || p.id) + '">Negociar (' + F.int(ch) + '%)</button>' +
        '<button class="btn-mini btn-mini--xs" data-partido-oferecer="' + esc(p.sigla || p.id) + '">Oferecer pasta</button></div></td></tr>';
    }).join('') : '<tr><td colspan="8" class="muted">Nenhum partido neste filtro.</td></tr>';
  }
  $$('.bancada-card').forEach(function (card) {
    var id = card.getAttribute('data-bancada');
    var bt = toList((D.congresso && D.congresso.bancadasTematicas) || D.bancadasTematicas).filter(function (x) { return x.id === id; })[0];
    if (!bt) return;
    var stt = card.querySelector('.bc-stats');
    if (stt) stt.innerHTML = '<span>Membros: <b>' + F.int(bt.membros) + '</b></span><span>Poder: <b>' + esc(bt.poder) + '</b></span>';
    var p = card.querySelector('p.muted'); if (p) p.textContent = 'Pautas: ' + (bt.pautas || []).join(', ') + '.';
    if (!card.querySelector('[data-negociar]')) {
      var acts = card.querySelector('.bc-actions') || card;
      var b = document.createElement('button'); b.className = 'btn-mini btn-mini--xs'; b.setAttribute('data-negociar', id); b.textContent = 'Articular';
      acts.appendChild(b);
    }
  });
  var ll = $('#law-list');
  if (ll) {
    var filtro2 = ($('#lei-filtro') || {}).value || 'todas';
    var pauta = call('pautaDisponivel', [], null);
    if (!Array.isArray(pauta)) pauta = toList(D.leis).map(function (x) {
      return Object.assign({ vigente: s.leisAtivas.indexOf(x.id) !== -1, rejeitada: s.leisRej.indexOf(x.id) !== -1, tramitando: s.leisTram.some(function (t) { return t.id === x.id; }), apoioEstimado: clamp(40 + s.congresso * 0.5, 5, 95) }, x);
    });
    var l2 = pauta.slice();
    if (filtro2 === 'governo') l2 = l2.filter(function (x) { return x.vigente || x.tramitando; });
    else if (filtro2 === 'travada') l2 = l2.filter(function (x) { return x.rejeitada; });
    else if (filtro2 === 'urgencia') l2 = l2.filter(function (x) { return num(x.custoCP) >= 35; });
    else if (filtro2 === 'parlamentar') l2 = l2.filter(function (x) { return !x.vigente && !x.tramitando; });
    ll.innerHTML = l2.length ? l2.map(function (x) {
      var tram = s.leisTram.filter(function (t) { return t.id === x.id; })[0];
      var cls = x.vigente ? 'vigente' : tram ? 'tramitando' : x.rejeitada ? 'rejeitada' : '';
      return '<div class="law-card ' + cls + (UI.lei === x.id ? ' selected' : '') + '" data-lei="' + esc(x.id) + '">' +
        '<div class="lc-head"><b>' + esc(x.nome) + '</b>' + tag(x.tipo, x.tipo === 'PEC' ? 'crit' : x.tipo === 'Complementar' ? 'warn' : 'mid') + '</div>' +
        '<div class="lc-meta">' + tag('Quórum ' + F.int(num(x.quorum, 0.5) * 100) + '%', 'mid') + tag(x.custoCP + ' CP', 'warn') +
        tag('Apoio ' + F.int(x.apoioEstimado) + '%', num(x.apoioEstimado) >= num(x.quorum, 0.5) * 100 ? 'good' : 'crit') +
        (x.comissao ? tag(x.comissao, 'mid') : '') + (tram ? tag('tramitando', 'warn') : '') +
        (x.vigente ? tag('EM VIGOR', 'good') : '') + (x.rejeitada ? tag('REJEITADA', 'crit') : '') + '</div>' +
        '<p>' + esc(x.desc) + '</p><div class="lc-foot"><span style="font-size:.68rem;color:var(--text-dim);font-family:var(--font-mono)">econ ' + F.d1(x.eixoEcon) + ' • soc ' + F.d1(x.eixoSoc) + '</span>' +
        (x.vigente ? '' : '<div style="display:flex;gap:5px;flex-wrap:wrap"><button class="btn-mini btn-mini--xs" data-lei-votar="' + esc(x.id) + '">Votar agora</button>' +
          '<button class="btn-mini btn-mini--xs" data-lei-emenda="' + esc(x.id) + '">Comprar votos</button>' +
          (x.tipo !== 'PEC' ? '<button class="btn-mini btn-mini--xs btn-mini--danger" data-lei-mp="' + esc(x.id) + '">Editar MP</button>' : '') + '</div>') + '</div></div>';
    }).join('') : vazio('Nenhum projeto neste filtro.');
  }
  detalheLei();
  setHtml('#ministry-grid', gradeMinisterios(false));
  var cab = $('#cabinet-list');
  if (cab) {
    var mapa = { 'cab-fazenda': 'fazenda', 'cab-bc': null, 'cab-casa': 'casa_civil', 'cab-mre': 'mre', 'cab-md': 'defesa', 'cab-mj': 'justica', 'cab-gsi': 'gsi' };
    $$('.cab-row', cab).forEach(function (row) {
      var btn = row.querySelector('[data-trocar]'), pasta = btn ? btn.getAttribute('data-trocar') : null;
      var chave = Object.keys(mapa).filter(function (k) { return mapa[k] === pasta; })[0];
      var alvo = chave ? document.getElementById(chave) : null; if (!alvo) return;
      if (pasta === null) { alvo.textContent = 'Autonomia: ' + s.autoBC; return; }
      var c = toList(DB().candidatosMinistros).filter(function (x) { return x.id === s.gabinete[pasta]; })[0];
      alvo.textContent = c ? c.nome : '— vago —';
      var sk = row.querySelector('.cab-skill'); if (sk) sk.textContent = c ? 'Competência ' + c.competencia + ' • +' + c.votosBonus + ' votos' : 'Sem titular';
    });
  }
  var stf = $('#stf-grid');
  if (stf) {
    var mins = s.stf.length ? s.stf : ((DB().judiciario || {}).stfMinistros || []);
    stf.innerHTML = mins.map(function (m) {
      return '<div class="stf-seat' + (m.vacante ? ' stf-seat--vacant' : '') + '"><b>' + esc(m.nome) + '</b><span>' + esc(m.perfil) + '</span><i class="rel ' + (m.relacao > 62 ? 'rel--good' : m.relacao > 45 ? 'rel--mid' : 'rel--bad') + '">' + (m.vacante ? '—' : F.int(m.relacao)) + '</i></div>';
    }).join('');
  }
  var proc = $('#processos-stf'), jp = (DB().judiciario || {}).processos || {};
  if (proc) proc.innerHTML = Object.keys(jp).map(function (k) {
    var p = jp[k];
    return '<li><span>' + esc(p.nome) + '</span>' + tag(p.risco > 0.5 ? 'Liminar provável' : p.risco > 0.3 ? 'Em pauta' : 'Distribuída', p.risco > 0.5 ? 'crit' : p.risco > 0.3 ? 'warn' : 'mid') + '</li>';
  }).join('');
  setHtml('#riscos-legislativos',
    '<li><span>CPI em instalação</span>' + tag(s.cpiAtiva ? 'INSTALADA' : F.int(s.riscoCPI) + '%', s.cpiAtiva ? 'crit' : s.riscoCPI > 50 ? 'warn' : 'good') + '</li>' +
    '<li><span>MPs ativas</span>' + tag(s.mps.length + ' MPs', s.mps.length > 2 ? 'crit' : 'mid') + '</li>' +
    '<li><span>Projetos em tramitação</span>' + tag(s.leisTram.length + ' projetos', 'mid') + '</li>' +
    '<li><span>Leis rejeitadas</span>' + tag(String(s.leisRej.length), s.leisRej.length > 3 ? 'warn' : 'good') + '</li>' +
    '<li><span>Risco de impeachment</span>' + tag(F.int(s.riscoImp) + '%', s.riscoImp > 40 ? 'crit' : s.riscoImp > 20 ? 'warn' : 'good') + '</li>');
}
function detalheLei() {
  var box = $('#law-detail'); if (!box) return;
  var s = st(), l = toList(DB().leis).filter(function (x) { return x.id === UI.lei; })[0];
  if (!l) { box.innerHTML = '<p class="muted">Selecione um projeto para ver comissão, votos previstos, impacto social e opções de negociação.</p>'; return; }
  var sim = call('simularVotoLei', [l.id, 0], null);
  box.innerHTML = '<div style="border-bottom:1px solid var(--border);padding-bottom:9px;margin-bottom:10px"><b style="font-family:var(--font-display);font-size:1.1rem;color:var(--br-yellow)">' + esc(l.nome) + '</b>' +
    '<div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:6px">' + tag(l.tipo, 'mid') + tag('Comissão: ' + (l.comissao || '—'), 'mid') + tag((l.meses || 4) + ' meses', 'mid') + tag(l.custoCP + ' CP', 'warn') + '</div></div>' +
    '<p class="muted" style="font-size:.82rem">' + esc(l.desc) + '</p>' +
    (sim ? '<div class="insp-section"><h4>Mapa de votos previsto</h4><div class="ld-votes">' + (sim.detalhesBancadas || []).map(function (b) {
      return '<div class="ld-vote-row ' + (b.apoia ? 'pro' : 'con') + '"><span>' + esc(b.nome) + '</span><span>' + F.int(b.cadeiras) + ' cad.</span><b style="color:' + (b.apoia ? COR.ok : COR.perigo) + '">' + (b.apoia ? 'SIM' : 'NÃO') + '</b></div>';
    }).join('') + '</div><div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap">' +
      tag('SIM: ' + sim.votosSim + '/' + sim.totalCadeiras, sim.aprovada ? 'good' : 'crit') +
      tag('Quórum ' + F.int(num(sim.quorum) * 100) + '%', 'warn') +
      tag(sim.aprovada ? 'APROVARIA HOJE' : 'Emendas necessárias', sim.aprovada ? 'good' : 'crit') + '</div></div>' : '') +
    '<div class="insp-section"><h4>Impacto nos estratos</h4>' + Object.keys(l.impactoGrupos || {}).map(function (g) {
      var v = num(l.impactoGrupos[g]), grp = s.populacao[g] || { nome: g };
      return '<div class="bar-row"><span>' + esc(grp.nome || g) + '</span>' + barra(Math.abs(v) * 3, v > 0 ? 'bar-good' : 'bar-bad') + '<b style="color:' + (v > 0 ? COR.ok : COR.perigo) + '">' + F.sinal(v) + '</b></div>';
    }).join('') + '</div>' +
    '<div class="insp-section"><h4>Efeitos técnicos</h4><div style="display:flex;gap:5px;flex-wrap:wrap">' +
    Object.keys(l.efeito || {}).map(function (k) { var v = l.efeito[k]; return pill(k + ': ' + (typeof v === 'object' ? JSON.stringify(v) : v), 'neu'); }).join('') + '</div></div>' +
    '<div class="insp-actions">' + (s.leisAtivas.indexOf(l.id) !== -1 ? tag('Lei em vigor', 'good') :
      '<button class="btn-mini" data-lei-propor="' + esc(l.id) + '">📜 Enviar ao Congresso (' + l.custoCP + ' CP)</button>' +
      '<button class="btn-mini" data-lei-votar="' + esc(l.id) + '">⚡ Forçar votação</button>' +
      (l.tipo !== 'PEC' ? '<button class="btn-mini btn-mini--danger" data-lei-mp="' + esc(l.id) + '">📄 Medida Provisória</button>' : '')) + '</div>';
}

/* ==================================================================
   12) FOCOS & TECNOLOGIA
================================================================== */
function renderFocos() {
  var s = st(), D = DB();
  var arv = call('arvoreFocos', [], null);
  if (!Array.isArray(arv)) arv = toList(D.focosNacionais).map(function (f) {
    return Object.assign({ concluido: s.focosFeitos.indexOf(f.id) !== -1, ativo: s.focoAtual === f.id, progresso: s.focoAtual === f.id ? (s.focoProg / Math.max(1, f.tempo) * 100) : 0, disponivel: (f.req || []).every(function (r) { return s.focosFeitos.indexOf(r) !== -1 || s.techs.indexOf(r) !== -1; }), ramoSlug: String(f.ramo || '').toLowerCase() }, f);
  });
  var filtro = ($('#focus-branch') || {}).value || 'todas';
  var faE = $('#fa-empty'), faB = $('#fa-body');
  if (s.focoAtual) {
    var f = arv.filter(function (x) { return x.id === s.focoAtual; })[0] || {};
    if (faE) faE.style.display = 'none'; if (faB) faB.hidden = false;
    setTxt('fa-branch', f.ramo || '—'); setTxt('fa-nome', f.nome || s.focoAtual); setTxt('fa-desc', f.desc || '');
    var pc = num(f.progresso, s.focoProg / Math.max(1, num(f.tempo, 3)) * 100);
    setTxt('fa-percent', F.int(pc) + '%'); setTxt('fa-turnos', F.int(s.focoProg) + ' / ' + F.int(num(f.tempo, 3)) + ' meses');
    var ring = $('.fa-ring'); if (ring) ring.style.setProperty('--pct', String(clamp(pc, 0, 100)));
  } else {
    if (faE) { faE.style.display = ''; faE.textContent = 'Nenhum foco em andamento. Escolha um nó na árvore abaixo.'; }
    if (faB) faB.hidden = true;
  }
  var tree = $('#focus-tree');
  if (tree) {
    var ramos = {};
    arv.forEach(function (f) {
      var r = filtro === 'todas' ? f.ramo : (String(f.ramoSlug || '').indexOf(filtro) === 0 ? f.ramo : null);
      if (!r) return; (ramos[r] = ramos[r] || []).push(f);
    });
    var ordem = ['Economia', 'Infraestrutura', 'Social', 'Tecnologia', 'Defesa', 'Diplomacia', 'Institucional'];
    tree.innerHTML = Object.keys(ramos).sort(function (a, b) { return ordem.indexOf(a) - ordem.indexOf(b); }).map(function (r) {
      return '<div class="focus-branch"><h4>' + esc(r) + ' <span style="color:var(--text-dim);font-size:.68rem">(' + ramos[r].length + ')</span></h4><div class="focus-nodes">' +
        ramos[r].map(function (f) {
          var cls = f.concluido ? 'done' : f.ativo ? 'active' : f.disponivel ? 'available' : 'locked';
          var reqTxt = (f.req || []).map(function (rq) { var a = arv.filter(function (x) { return x.id === rq; })[0] || (D.tecnologias || {})[rq] || { nome: rq }; return a.nome || rq; }).join(', ');
          return '<div class="focus-node ' + cls + '" data-foco="' + esc(f.id) + '" title="' + esc(reqTxt ? 'Requer: ' + reqTxt : 'Sem pré-requisitos') + '">' +
            '<b>' + esc(f.nome) + '</b><small>' + esc(f.desc) + '</small><div class="fn-meta"><span>⏱ ' + F.int(f.tempo) + ' m</span><span>🎯 ' + F.int(f.custoCP) + ' CP</span></div>' +
            (f.ativo ? '<div class="fn-bar">' + barra(f.progresso, 'bar-warn') + '</div>' : '') +
            (f.concluido ? '' : f.disponivel ? '<div style="margin-top:7px"><button class="btn-mini btn-mini--xs" data-foco-iniciar="' + esc(f.id) + '">Iniciar foco</button></div>' : '<div style="margin-top:7px;font-size:.66rem;color:var(--text-dim)">🔒 ' + esc(reqTxt) + '</div>') + '</div>';
        }).join('') + '</div></div>';
    }).join('') || '<p class="muted">Nenhum foco neste ramo.</p>';
  }
  var th = $$('.th-item');
  if (th.length >= 4) {
    th[0].querySelector('b').textContent = F.int(s.rp);
    th[1].querySelector('b').textContent = '+' + F.d1(s.rpMes);
    th[2].querySelector('b').textContent = s.pesquisas.length + ' / ' + s.slotsMax;
    th[3].querySelector('b').textContent = '+' + F.int(s.techs.length * 3) + '%';
  }
  var slots = $('#tech-slots');
  if (slots) {
    var h = '';
    for (var i = 0; i < s.slotsMax; i++) {
      var p = s.pesquisas[i];
      h += p ? '<div class="tech-slot"><b>' + esc(p.nome || p.id) + '</b><small>' + F.int(p.progresso) + ' / ' + F.int(p.custo) + ' pts</small>' +
        '<div class="bar" style="margin-top:5px"><i style="width:' + clamp(num(p.progresso) / Math.max(1, num(p.custo)) * 100, 0, 100) + '%"></i></div>' +
        '<div style="margin-top:6px"><button class="btn-mini btn-mini--xs btn-mini--danger" data-tech-cancelar="' + esc(p.id) + '">Cancelar</button></div></div>'
        : '<div class="tech-slot tech-slot--empty">Slot ' + (i + 1) + ' — vazio</div>';
    }
    slots.innerHTML = h;
  }
  var tc = $('#tech-categories');
  if (tc) {
    var techs = call('arvoreTecnologias', [], null);
    if (!Array.isArray(techs)) techs = toList(D.tecnologias).map(function (t) {
      var em = s.pesquisas.filter(function (x) { return x.id === t.id; })[0];
      return Object.assign({ pesquisada: s.techs.indexOf(t.id) !== -1, emPesquisa: !!em, progresso: em ? r0(num(em.progresso) / Math.max(1, num(t.custo)) * 100) : 0, disponivel: (t.req || []).every(function (r) { return s.techs.indexOf(r) !== -1; }) }, t);
    });
    var cats = {};
    techs.forEach(function (t) { (cats[t.categoria] = cats[t.categoria] || []).push(t); });
    tc.innerHTML = Object.keys(cats).map(function (c) {
      return '<div class="tech-cat"><h4>' + esc(c) + ' <span style="color:var(--text-dim);font-size:.66rem">(' + cats[c].filter(function (t) { return t.pesquisada; }).length + '/' + cats[c].length + ')</span></h4><div class="tech-list">' +
        cats[c].map(function (t) {
          return '<div class="tech-item ' + (t.pesquisada ? 'researched' : t.emPesquisa ? 'researching' : t.disponivel ? '' : 'locked') + '"><div><b>' + esc(t.nome) + '</b><small>' + esc(t.desc) + '</small></div>' +
            '<span class="ti-cost">' + F.int(t.custo) + ' pts</span>' +
            (t.pesquisada ? tag('✔', 'good') : t.emPesquisa ? tag(t.progresso + '%', 'warn') : t.disponivel ? '<button class="btn-mini btn-mini--xs" data-tech="' + esc(t.id) + '">Pesquisar</button>' : tag('🔒', 'mid')) + '</div>';
        }).join('') + '</div></div>';
    }).join('') || vazio('Nenhuma tecnologia catalogada.');
  }
  var mp = $('#megaproject-list');
  if (mp) {
    var lista = s.megaprojetos.length ? s.megaprojetos : toList(D.megaprojetos).map(function (x) { return Object.assign({ progresso: num(x.progressoInicial) * 100, aportado: 0, ativo: false }, x); });
    mp.innerHTML = lista.map(function (p) {
      var pc = num(p.progresso, num(p.progressoInicial) * 100);
      return '<div class="mp-card' + (p.concluido || pc >= 100 ? ' concluido' : '') + '"><b>' + esc(p.nome) + '</b><span>' + esc(p.tipo) + ' • ' + F.int(pc) + '%</span>' +
        '<div class="bar"><i class="' + (pc > 80 ? 'bar-good' : pc > 40 ? 'bar-warn' : 'bar-bad') + '" style="width:' + clamp(pc, 0, 100) + '%"></i></div>' +
        '<div style="font-size:.68rem;color:var(--text-dim);font-family:var(--font-mono);margin-top:5px">R$ ' + F.d1(p.aportado) + ' de R$ ' + F.d1(p.custoTotal) + ' bi' + (p.reqTech ? ' • requer ' + esc(((DB().tecnologias || {})[p.reqTech] || {}).nome || p.reqTech) : '') + '</div>' +
        '<div class="mp-actions">' + (pc >= 100 ? tag('CONCLUÍDO', 'good') :
          (p.ativo ? '<button class="btn-mini btn-mini--xs" data-mp-pausar="' + esc(p.id) + '">Pausar</button>' : '<button class="btn-mini btn-mini--xs" data-mp-iniciar="' + esc(p.id) + '">Ativar</button>') +
          '<button class="btn-mini btn-mini--xs" data-mp="' + esc(p.id) + '">Aportar R$ 3 bi</button>') + '</div></div>';
    }).join('') || vazio('Nenhum megaprojeto catalogado.');
  }
  var ag = $('#achievement-grid');
  if (ag) ag.innerHTML = toList(D.conquistas).map(function (c) {
    var got = s.conquistas.indexOf(c.id) !== -1;
    return '<div class="ach ' + (got ? 'ach--unlocked' : 'ach--locked') + '" data-ach="' + esc(c.id) + '" title="' + esc(c.desc) + '">' + esc(c.icon || '🏆') + '<b>' + esc(c.nome) + '</b><small>' + esc(c.desc) + '</small></div>';
  }).join('');
}

/* ==================================================================
   13) DEFESA
================================================================== */
function tensao(d, id) { var t = toList(d.teatros).filter(function (x) { return x.id === id; })[0]; return t ? num(t.tensao) : 15; }
function ameaca(flag, txt, v) { return '<li class="threat-row"><span class="flag">' + flag + '</span><span>' + esc(txt) + '</span>' + tag(v > 65 ? 'Alta' : v > 40 ? 'Média-alta' : v > 22 ? 'Média' : 'Latente', v > 65 ? 'crit' : v > 40 ? 'warn' : 'mid') + '</li>'; }
function renderDefesa() {
  var s = st(), D = DB(), d = Object.keys(s.def).length ? s.def : (D.defesaInicial || {});
  var forcas = toList(d.forcas);
  $$('.branch-card').forEach(function (card) {
    var ramo = card.getAttribute('data-branch'), f = forcas.filter(function (x) { return x.id === ramo; })[0]; if (!f) return;
    var stt = card.querySelector('.br-stats');
    if (stt) {
      var extra = ramo === 'marinha' ? ['Navios', F.int(f.navios)] : ramo === 'aeronautica' ? ['Aeronaves', F.int(f.aeronaves)] : ['Brigadas', F.int(f.brigadas)];
      stt.innerHTML = '<span>Efetivo <b>' + esc(f.efetivo) + '</b></span><span>Prontidão <b>' + F.int(f.prontidao) + '%</b></span><span>Moral <b>' + F.int(f.moral) + '</b></span><span>' + extra[0] + ' <b>' + extra[1] + '</b></span>';
    }
    var bl = card.querySelector('.bar-list');
    if (bl) bl.innerHTML = lBar('Equipamento', num(f.equipamento)) + lBar('Treinamento', clamp(num(f.prontidao) + 6, 0, 100)) + lBar('Logística', clamp(num(f.prontidao) - 12, 0, 100));
    if (!card.querySelector('[data-mil-acao]')) {
      var b = document.createElement('button'); b.className = 'btn-mini btn-mini--xs'; b.setAttribute('data-mil-acao', ramo); b.textContent = 'Detalhes da força';
      (card.querySelector('.br-actions') || card).appendChild(b);
    }
  });
  var tbU = $('#tbody-unidades');
  if (tbU) {
    var bases = [
      { n: '1ª Brigada de Infantaria de Selva', r: 'Exército', b: 'Boa Vista (RR)', e: 4200, m: 'Fronteira norte' },
      { n: '2º Grupamento de Engenharia', r: 'Exército', b: 'Manaus (AM)', e: 3100, m: 'Obras e logística' },
      { n: 'Comando Militar do Planalto', r: 'Exército', b: 'Brasília (DF)', e: 5400, m: 'GLO institucional' },
      { n: 'Divisão Anfíbia (Fuzileiros)', r: 'Marinha', b: 'Rio de Janeiro (RJ)', e: 2800, m: 'Pronta para emprego' },
      { n: 'Força de Submarinos', r: 'Marinha', b: 'Itaguaí (RJ)', e: 1200, m: 'PROSUB' },
      { n: '1º Grupo de Aviação de Caça', r: 'FAB', b: 'Anápolis (GO)', e: 900, m: 'Alerta de defesa aérea' },
      { n: '1º/14º GAV (P-3AM)', r: 'FAB', b: 'Canoas (RS)', e: 620, m: 'Patrulha marítima' },
      { n: 'Esquadrão RQ-450', r: 'FAB', b: 'Santa Maria (RS)', e: 340, m: 'VANTs' }
    ];
    var pr = num(d.prontidaoGeral, 62);
    tbU.innerHTML = bases.map(function (u, i) {
      var p = clamp(pr + ((i % 3) - 1) * 6, 5, 100);
      return '<tr><td>' + esc(u.n) + '</td><td><small>' + esc(u.r) + '</small></td><td><small>' + esc(u.b) + '</small></td><td>' + F.int(u.e) + '</td>' +
        '<td><span style="color:' + corValor(p) + '">' + F.int(p) + '%</span></td><td><small>' + esc(u.m) + '</small></td>' +
        '<td><div style="display:flex;gap:4px"><button class="btn-mini btn-mini--xs" data-unidade-reforcar="' + i + '">Reforçar</button><button class="btn-mini btn-mini--xs" data-unidade-mover="' + i + '">Realocar</button></div></td></tr>';
    }).join('');
  }
  var tbE = $('#tabela-equipamentos');
  var eqs = toList(d.equipamentos || D.equipamentosMilitares);
  if (tbE && tbE.tBodies[0]) tbE.tBodies[0].innerHTML = eqs.map(function (e) {
    var ratio = num(e.operacionais) / Math.max(1, num(e.qtd));
    return '<tr><td>' + esc(e.nome) + '</td><td>' + F.int(e.qtd) + '</td><td>' + tag(F.int(e.operacionais) + ' ativos', ratio > 0.75 ? 'good' : ratio > 0.5 ? 'mid' : 'warn') + '</td>' +
      '<td>' + esc(e.origem || '—') + '</td><td><button class="btn-mini btn-mini--xs" data-equip-produzir="' + esc(e.id) + '">＋10 un (' + F.bi1(num(e.custoUnit) * 10) + ' bi)</button></td></tr>';
  }).join('');
  var pq = $('#prod-queue');
  if (pq) {
    var ind = toList(d.industria || D.industriaDefesa);
    var cap = ind.reduce(function (a, i) { return a + num(i.capacidade); }, 0) / Math.max(1, ind.length);
    pq.innerHTML = s.producaoMil.map(function (p) {
      return '<div class="pq-item"><b>' + esc(p.nome) + '</b><span>Lote de ' + F.int(p.quantidade) + ' un. • ' + F.bi1(p.custoTotal) + '</span><div class="bar"><i style="width:' + clamp(100 - num(p.mesesRestantes) / 12 * 100, 3, 100) + '%"></i></div><small>' + F.int(p.mesesRestantes) + ' meses restantes</small></div>';
    }).join('') + '<div class="pq-empty">Indústria de defesa operando a ' + F.int(clamp(cap, 0, 100)) + '% da capacidade.</div>';
  }
  var dt = $('#doctrine-tree');
  if (dt) {
    var avanc = toList(D.doutrinasAvancadas), feitas = d.doutrinasAvancadas || [];
    dt.innerHTML = avanc.map(function (doc) {
      var feita = feitas.indexOf(doc.id) !== -1, on = d.doutrinaAtiva === doc.id;
      var lib = !doc.reqTech || s.techs.indexOf(doc.reqTech) !== -1;
      return '<div class="doc-node' + (feita ? ' researched' : '') + '"><div><b>' + esc(doc.nome) + (on ? ' ' + tag('ATIVA', 'good') : '') + '</b><span>' + esc(doc.desc) + ' • ' + F.int(doc.custo) + ' CP • ' + F.int(doc.meses) + ' meses</span></div>' +
        (feita ? (on ? tag('EM USO', 'good') : '<button class="btn-mini btn-mini--xs" data-doc-ativar="' + esc(doc.id) + '">Ativar</button>')
          : '<button class="btn-mini btn-mini--xs' + (doc.id === 'nuclear' ? ' btn-mini--danger' : '') + '" data-doc="' + esc(doc.id) + '" ' + (lib ? '' : 'disabled') + '>Pesquisar</button>') + '</div>';
    }).join('') + '<div class="insp-section"><h4>Doutrinas básicas</h4><div class="tech-list">' +
      toList(d.doutrinas).map(function (b) {
        return '<div class="tech-item ' + (d.doutrinaAtiva === b.id ? 'researched' : '') + '"><div><b>' + esc(b.nome) + '</b><small>' + esc(b.desc) + '</small></div><span></span>' +
          (d.doutrinaAtiva === b.id ? tag('ATIVA', 'good') : '<button class="btn-mini btn-mini--xs" data-doutrina="' + esc(b.id) + '">Adotar (15 CP)</button>') + '</div>';
      }).join('') + '</div></div>';
  }
  var ml = $('#mission-list');
  if (ml) {
    var cat = toList(D.missoesMilitares), ativas = s.missoes;
    ml.innerHTML = (ativas.length ? ativas.map(function (m) {
      return '<div class="mission-card"><b>' + esc(m.nome) + '</b><span>' + esc(m.desc || '') + '</span>' + barra(clamp(100 - num(m.mesesRestantes) * 8, 10, 100), 'bar-good') +
        '<small>Efetivo ' + F.int(m.efetivo) + ' • ' + F.bi1(m.custoMensal) + '/mês</small><div style="margin-top:7px"><button class="btn-mini btn-mini--xs btn-mini--danger" data-missao-encerrar="' + esc(m.id) + '">Encerrar</button></div></div>';
    }).join('') : '<div class="mission-empty">Nenhuma operação em curso.</div>') +
      '<div class="insp-section" style="grid-column:1/-1"><h4>Missões disponíveis</h4><div class="op-grid">' +
      cat.filter(function (c) { return !ativas.some(function (a) { return a.id === c.id; }); }).map(function (c) {
        return '<button class="op-card" data-missao="' + esc(c.id) + '"><b>' + esc(c.nome) + '</b><small>' + esc(c.desc || '') + ' • ' + F.int(c.efetivo) + ' efetivo • ' + F.bi1(c.custoMensal) + '/mês</small></button>';
      }).join('') + '</div></div>';
  }
  var tl = $('#theater-list');
  if (tl) tl.innerHTML = toList(d.teatros).map(function (t) {
    return '<div class="theater-card"><b>' + esc(t.nome) + '</b><span>Postura: ' + esc(t.postura) + '</span>' + barra(t.tensao, num(t.tensao) > 60 ? 'bar-bad' : num(t.tensao) > 35 ? 'bar-warn' : 'bar-good') +
      '<small>Tensão ' + F.int(t.tensao) + '/100</small><div style="display:flex;gap:5px;margin-top:7px;flex-wrap:wrap">' +
      '<button class="btn-mini btn-mini--xs" data-teatro-postura="' + esc(t.id) + ':Reforçada">Reforçar</button>' +
      '<button class="btn-mini btn-mini--xs" data-teatro-postura="' + esc(t.id) + ':Vigilância Padrão">Padrão</button>' +
      '<button class="btn-mini btn-mini--xs" data-teatro-postura="' + esc(t.id) + ':Mobilização">Mobilizar</button></div></div>';
  }).join('');
  var ws = $('#war-status');
  if (ws) {
    if (s.guerra) {
      ws.className = 'war-status em-guerra';
      ws.innerHTML = '⚔ <b>EM GUERRA:</b> ' + esc(s.guerra.nome) + '<small>Placar ' + F.int(s.guerra.score) + '/100 • ' + F.int(s.guerra.meses) + ' meses</small>' +
        '<div class="bar" style="margin-top:8px"><i class="' + (num(s.guerra.score) > 50 ? 'bar-good' : 'bar-bad') + '" style="width:' + clamp(num(s.guerra.score), 0, 100) + '%"></i></div>' +
        '<div style="display:flex;gap:6px;margin-top:9px;flex-wrap:wrap"><button class="btn-mini btn-mini--xs" data-guerra-reforcar="1">Reforçar frente (R$ 10 bi)</button><button class="btn-mini btn-mini--xs btn-mini--danger" data-guerra-paz="1">Pedir paz</button></div>';
    } else {
      ws.className = 'war-status';
      ws.innerHTML = '🕊 O Brasil não está em guerra. <small>Declarações exigem apoio ≥ 55% no Congresso e prontidão ≥ 35%.</small>';
    }
  }
  setHtml('#threat-list', ameaca('🇻🇪', 'Instabilidade na fronteira norte', tensao(d, 'norte')) +
    ameaca('🛰️', 'Ciberataques a infraestrutura crítica', clamp(70 - num(d.contraespionagem, 41), 5, 95)) +
    ameaca('🌊', 'Amazônia Azul — pesca ilegal', tensao(d, 'atlantico')) +
    ameaca('🌳', 'Garimpo e crime ambiental', clamp(s.desmat / 200, 5, 95)) +
    ameaca('☠️', 'Crime organizado urbano', s.crimeMed) +
    ameaca('🇺🇸', 'Pressão de grandes potências', clamp(60 - s.soft * 0.4, 5, 95)));
  var ct = $('#controle-territorial');
  if (ct) ct.innerHTML = s.estados.slice().sort(function (a, b) { return num(a.controleTerritorial, 100) - num(b.controleTerritorial, 100); }).slice(0, 6)
    .map(function (e) { var v = 100 - num(e.controleTerritorial, 100 - num(e.criminalidade) * 0.4); return lBar(e.uf + ' — domínio criminoso', v, F.int(v) + '%', true); }).join('');
  var ops = $('#op-internas');
  if (ops) ops.innerHTML = toList(D.acoesSeguranca).map(function (a) {
    return '<button class="op-card' + (a.id === 'ocupacao' ? ' op-card--danger' : '') + '" data-acao-seg="' + esc(a.id) + '"><b>' + esc(a.nome || a.name) + '</b><small>' + esc(a.desc) +
      (a.custoCP ? ' • ' + a.custoCP + ' CP' : '') + (a.custoCaixa ? ' • ' + F.bi1(a.custoCaixa) : '') + (a.custoIntel ? ' • ' + a.custoIntel + ' Intel' : '') + '</small></button>';
  }).join('');
  var ind2 = $$('.ind-card'), indL = toList(d.industria || D.industriaDefesa);
  indL.forEach(function (i, idx) {
    var card = ind2[idx]; if (!card) return;
    var b = card.querySelector('b'), sp = card.querySelector('span'), bar = card.querySelector('.bar i');
    if (b) b.textContent = i.nome; if (sp) sp.textContent = i.segmento + ' • capacidade ' + F.int(i.capacidade) + '%';
    if (bar) { bar.style.width = clamp(num(i.capacidade), 0, 100) + '%'; bar.className = num(i.capacidade) > 65 ? 'bar-good' : num(i.capacidade) > 45 ? '' : 'bar-warn'; }
  });
  setTxt('wmd-status', d.statusNuclear || 'signatário do TNP — programa civil');
  radioSync('alerta', s.nivelAlerta);
}

/* ==================================================================
   14) DIPLOMACIA
================================================================== */
var ROT_CRISE = { mediar: '🕊 Mediar', reforcar: '🪖 Reforçar fronteira', ignorar: '🙈 Ignorar', 'alinhado-eua': '🇺🇸 Alinhar aos EUA', 'alinhado-china': '🇨🇳 Alinhar à China', aproveitar: '📈 Aproveitar janela', sancoes: '🚫 Sanções', 'liderar-missao': '🎖 Liderar missão', contribuir: '🤝 Contribuir', condenar: '📢 Condenar', neutro: '⚖ Neutro' };
function renderDiplomacia() {
  var s = st(), D = DB();
  var paises = s.paises.length ? s.paises : toList(D.paisesDetalhados);
  var cl = $('#country-list');
  if (cl) {
    var busca = (($('#pais-busca') || {}).value || '').toLowerCase(), filtro = ($('#pais-filtro') || {}).value || 'todos';
    var l = paises.slice();
    if (busca) l = l.filter(function (p) { return String(p.nome || '').toLowerCase().indexOf(busca) !== -1 || String(p.id).toLowerCase().indexOf(busca) !== -1; });
    if (filtro === 'america') l = l.filter(function (p) { return String(p.regiao || '').indexOf('América') !== -1; });
    else if (filtro === 'potencias') l = l.filter(function (p) { return num(p.poderMilitar) > 50 || num(p.pibTri) > 2; });
    else if (filtro === 'brics') l = l.filter(function (p) { return (p.blocos || []).indexOf('BRICS') !== -1; });
    else if (filtro === 'hostil') l = l.filter(function (p) { return num(p.relacao) < 40; });
    else if (filtro === 'aliados') l = l.filter(function (p) { return num(p.relacao) >= 70; });
    l.sort(function (a, b) { return num(b.relacao) - num(a.relacao); });
    cl.innerHTML = l.length ? l.map(function (p) {
      var r = num(p.relacao);
      return '<div class="country-row' + (UI.pais === p.id ? ' selected' : '') + '" data-pais="' + esc(p.id) + '"><span class="flag">' + esc(p.bandeira || '🏳️') + '</span>' +
        '<div><b>' + esc(p.nome) + '</b><small>' + esc(p.regiao || '') + ' • ' + esc(p.ideologia || '') + '</small></div>' + barra(r) +
        '<span class="tag ' + (r > 70 ? 'tag--good' : r > 45 ? 'tag--mid' : r > 25 ? 'tag--warn' : 'tag--crit') + '">' + F.int(r) + '/100</span>' +
        '<button class="btn-mini btn-mini--xs" data-pais-abrir="' + esc(p.id) + '">Dossiê</button></div>';
    }).join('') : vazio('Nenhum país corresponde ao filtro.');
  }
  var cd = $('#country-dossier');
  if (cd) {
    var p = paises.filter(function (x) { return x.id === UI.pais; })[0];
    if (!p) cd.innerHTML = '<p class="muted">Selecione um país para abrir o dossiê: relação, comércio, capacidades, tratados e ações diplomáticas.</p>';
    else {
      var ac = s.acordos.filter(function (a) { return a.pais === p.id; });
      cd.innerHTML = '<div class="cd-hero"><span class="cd-flag">' + esc(p.bandeira || '🏳️') + '</span><div><b>' + esc(p.nome) + '</b><small>' + esc(p.regiao || '') + ' • ' + esc(p.ideologia || '') + '</small></div></div>' +
        '<div class="insp-kpis">' + kpi('Relação', '<span style="color:' + corValor(p.relacao) + '">' + F.int(p.relacao) + '/100</span>') +
        kpi('PIB', 'US$ ' + F.d1(p.pibTri) + ' tri') + kpi('Poder militar', F.int(p.poderMilitar) + '/100') +
        kpi('Comércio/mês', 'US$ ' + F.d1(p.comercioMes) + ' bi') + kpi('Saldo', '<span style="color:' + (num(p.saldo) >= 0 ? COR.ok : COR.perigo) + '">US$ ' + F.d1(p.saldo) + ' bi</span>') +
        kpi('Blocos', (p.blocos || []).join(', ') || '—') + '</div>' +
        '<div class="insp-section"><h4>Interesses e dependências</h4><p class="muted" style="font-size:.79rem">' + esc(p.interesses || '—') + '</p>' +
        '<p class="muted" style="font-size:.79rem"><b style="color:var(--text-soft)">Dependência:</b> ' + esc(p.dependencia || '—') + '</p>' +
        '<p class="muted" style="font-size:.79rem">' + esc(p.desc || '') + '</p></div>' +
        '<div class="insp-section"><h4>Acordos vigentes</h4>' + (ac.length ? '<div style="display:flex;gap:5px;flex-wrap:wrap">' + ac.map(function (a) { return pill(a.titulo || a.tipo, 'pos'); }).join('') + '</div>' : '<p class="muted">Nenhum acordo ativo.</p>') + '</div>' +
        '<div class="cd-actions"><button class="btn-mini" data-diplo-acao-pais="melhorar:' + esc(p.id) + '">🤝 Melhorar relação (15 CP)</button>' +
        '<button class="btn-mini" data-diplo-acao-pais="acordo:' + esc(p.id) + '">📦 Assinar acordo</button>' +
        '<button class="btn-mini" data-diplo-acao-pais="espionar:' + esc(p.id) + '">🕵 Inteligência</button>' +
        '<button class="btn-mini btn-mini--danger" data-diplo-acao-pais="sancoes:' + esc(p.id) + '">🚫 Sanções</button>' +
        '<button class="btn-mini btn-mini--danger" data-diplo-acao-pais="guerra:' + esc(p.id) + '">⚔ Declarar guerra</button></div>';
    }
  }
  $$('.nb-card').forEach(function (card) {
    var btn = card.querySelector('[data-diplo]'); if (!btn) return;
    var p = paises.filter(function (x) { return x.id === btn.getAttribute('data-diplo'); })[0]; if (!p) return;
    var r = num(p.relacao), bar = card.querySelector('.bar i');
    if (bar) { bar.style.width = clamp(r, 0, 100) + '%'; bar.className = r > 65 ? 'bar-good' : r > 45 ? '' : r > 28 ? 'bar-warn' : 'bar-bad'; }
    var stt = card.querySelector('.nb-status');
    if (stt) { stt.textContent = r > 70 ? 'Aliado estável' : r > 50 ? 'Cordiais' : r > 35 ? 'Tensão moderada' : 'Alta tensão'; stt.className = 'nb-status ' + (r > 70 ? 'nb-good' : r > 50 ? 'nb-mid' : r > 35 ? 'nb-warn' : 'nb-crit'); }
    var sm = card.querySelector('small'); if (sm) sm.textContent = 'Relação ' + F.int(r) + ' • US$ ' + F.d1(p.comercioMes) + ' bi';
  });
  var blocos = s.blocos.length ? s.blocos : toList(DB().blocos);
  $$('.bloco-card').forEach(function (card) {
    var id = card.getAttribute('data-bloco');
    var b = blocos.filter(function (x) { return x.id === id || x.id === String(id).replace('_acordo', ''); })[0]; if (!b) return;
    var stt = card.querySelector('.bl-stats'); if (!stt) return;
    var it = [];
    if (b.status) it.push('Status: <b>' + esc(b.status) + '</b>');
    if (b.coesao != null) it.push('Coesão: <b>' + F.int(b.coesao) + '</b>');
    if (b.progresso != null) it.push('Progresso: <b>' + F.int(b.progresso) + '%</b>');
    if (b.progressoRatificacao != null) it.push('Ratificação: <b>' + F.int(b.progressoRatificacao) + '%</b>');
    if (b.apoioReforma != null) it.push('Apoio à reforma: <b>' + F.int(b.apoioReforma) + '%</b>');
    stt.innerHTML = it.map(function (x) { return '<span>' + x + '</span>'; }).join('');
    if (!card.querySelector('[data-bloco-acao]')) {
      var btn2 = document.createElement('button'); btn2.className = 'btn-mini btn-mini--xs'; btn2.setAttribute('data-bloco-acao', b.id); btn2.textContent = 'Abrir dossiê';
      (card.querySelector('.bl-actions') || card).appendChild(btn2);
    }
  });
  var tbA = $('#tbody-acordos');
  if (tbA) tbA.innerHTML = s.acordos.length ? s.acordos.map(function (a, i) {
    var t = toList(D.acordosTemplate).filter(function (x) { return x.id === a.tipo; })[0] || { nome: a.tipo };
    var p = paises.filter(function (x) { return x.id === a.pais; })[0] || { nome: a.nome || a.pais, bandeira: '🏳️' };
    return '<tr><td>' + esc(a.titulo || t.nome) + '</td><td>' + esc(p.bandeira || '') + ' ' + esc(p.nome) + '</td><td><small>' + esc(a.tipo) + '</small></td>' +
      '<td><small>' + esc(Object.keys(a.beneficios || {}).map(function (k) { return k + ' ' + a.beneficios[k]; }).join(', ') || '—') + '</small></td>' +
      '<td><small>turno ' + F.int(a.assinatura) + '</small></td><td><button class="btn-mini btn-mini--xs btn-mini--danger" data-acordo-romper="' + i + '">Denunciar</button></td></tr>';
  }).join('') : '<tr><td colspan="6" class="muted">Nenhum acordo assinado. Use o dossiê do país para negociar.</td></tr>';
  var crises = s.crises.length ? s.crises : toList(D.crisesInternacionais).map(function (c) { return Object.assign({ escalada: c.escalada }, c); });
  setHtml('#crisis-list', crises.length ? crises.map(function (c) {
    return '<div class="crisis-card"><b>' + esc(c.nome) + '</b><span>' + esc((c.atores || []).join(' × ') || 'Global') + '</span>' +
      barra(c.tensao, num(c.tensao) > 70 ? 'bar-bad' : num(c.tensao) > 45 ? 'bar-warn' : 'bar-good') +
      '<small>Tensão ' + F.int(c.tensao) + '/100 • escalada ' + F.int(num(c.escalada) * 100) + '%</small>' +
      '<div class="crisis-actions">' + (c.opcoes || []).map(function (o) { return '<button class="btn-mini btn-mini--xs" data-crise-acao="' + esc(c.id) + ':' + esc(o) + '">' + esc(ROT_CRISE[o] || o) + '</button>'; }).join('') + '</div></div>';
  }).join('') : vazio('Nenhuma crise internacional ativa.'));
  setHtml('#op-espionagem', toList(D.operacoesEspionagem).map(function (o) {
    return '<button class="op-card' + (o.id === 'golpe' ? ' op-card--danger' : '') + '" data-op-esp="' + esc(o.id) + '"><b>' + esc(o.nome) + '</b><small>' + esc(o.desc) + ' • ' + F.int(o.custoIntel) + ' Intel • sucesso ' + F.int(num(o.sucesso) * 100) + '%</small></button>';
  }).join(''));
  var ativas = s.opsEsp.concat(s.opsAbin);
  setHtml('#lista-operacoes', ativas.length ? ativas.map(function (o) {
    var rest = num(o.mesesRestantes, o.restantes);
    return '<li class="proj-item"><span>' + esc(o.nome || o.id) + '</span>' + barra(clamp((1 - rest / 6) * 100, 5, 100)) + '<b>' + F.int(rest) + ' m</b></li>';
  }).join('') : '<li class="muted">Nenhuma operação ativa.</li>');
  var abin = $('#op-abin') || $('#operacoes-abin');
  if (abin) abin.innerHTML = toList(D.operacoesAbin).map(function (o) {
    return '<button class="op-card" data-op="' + esc(o.id) + '"><b>' + esc(o.nome) + '</b><small>' + esc(o.desc) + ' • ' + F.int(o.custoCP) + ' CP</small></button>';
  }).join('');
  radioSync('diplo', s.diretrizExt);
}

/* ==================================================================
   15) DIÁRIO
================================================================== */
function renderDiario() {
  var s = st(), ul = $('#gov-log'); if (!ul) return;
  var filtro = ($('#diario-filtro') || {}).value || 'todos', busca = (($('#diario-busca') || {}).value || '').toLowerCase();
  var logs = s.logs.slice();
  if (filtro !== 'todos') logs = logs.filter(function (l) { return (l.categoria || 'geral') === filtro; });
  if (busca) logs = logs.filter(function (l) { return String(l.texto || l).toLowerCase().indexOf(busca) !== -1; });
  ul.innerHTML = logs.length ? logs.slice(0, 120).map(function (l) {
    return '<li class="cat-' + esc(l.categoria || 'geral') + '"><span class="log-date">' + esc(l.data || dataExt(l.mes, l.ano)) + ' • turno ' + F.int(l.turno) + ' • ' + esc(l.categoria || 'geral') + '</span>' + esc(l.texto || l) + '</li>';
  }).join('') : '<li class="muted">Nenhum registro para este filtro.</li>';
  var tags = { economia: 'hl-tag--econ', politica: 'hl-tag--pol', seguranca: 'hl-tag--seg', social: 'hl-tag--soc', international: 'hl-tag--int' };
  var nomes = { economia: 'Economia', politica: 'Política', seguranca: 'Segurança', social: 'Sociedade', international: 'Internacional' };
  setHtml('#headline-list', s.manchetes.length ? s.manchetes.map(function (m) {
    var ch = String(m.tag || '').replace('_pos', '').replace('_neg', '');
    return '<article class="headline"><span class="hl-tag ' + (tags[ch] || 'hl-tag--pol') + '">' + esc(nomes[ch] || 'Geral') + '</span><h4>' + esc(m.texto || m) + '</h4><p class="muted">' + esc(dataExt(s.mes, s.ano)) + ' • redação de Brasília</p></article>';
  }).join('') : '<p class="muted">Sem manchetes neste mês.</p>');
  var tl = $('#timeline-mandato');
  if (tl) $$('.tl-item', tl).forEach(function (item, i) {
    var alvos = [1, 22, 34, 58];
    item.classList.remove('tl-item--now', 'tl-item--past');
    if (s.turno > alvos[i]) item.classList.add('tl-item--past');
    else if (s.turno >= alvos[i] - 2) item.classList.add('tl-item--now');
  });
}

/* ==================================================================
   16) MODAIS
================================================================== */
function abrirEvento(ev) {
  var wrap = document.getElementById('modal-evento'), card = document.getElementById('evento-card-content');
  if (!wrap || !card) return;
  var sev = ev.severidade || 'atencao';
  card.className = 'evento-card sev-' + sev; card.setAttribute('data-sev', sev);
  var t;
  t = $('#evento-tag', card); if (t) t.textContent = sev === 'critica' ? 'CRISE CRÍTICA' : sev === 'grave' ? 'URGENTE' : sev === 'info' ? 'INFORMATIVO' : 'DECISÃO';
  t = $('#evento-titulo', card); if (t) t.textContent = ev.titulo || 'Evento';
  t = $('#evento-data', card); if (t) t.textContent = dataExt(st().mes, st().ano) + ' • turno ' + st().turno + ' • ' + (ev.categoria || 'geral');
  t = $('#evento-body', card); if (t) t.innerHTML = '<p>' + esc(ev.desc || '') + '</p>';
  var prev = $('#evento-preview', card);
  if (prev) {
    var ef = ((ev.opcoes || [])[0] || {}).efeito || {};
    prev.innerHTML = Object.keys(ef).slice(0, 8).map(function (k) { var v = ef[k]; return pill(k + ': ' + (typeof v === 'object' ? JSON.stringify(v) : v), typeof v === 'number' && v < 0 ? 'neg' : 'pos'); }).join('');
  }
  var opts = $('#evento-options', card);
  if (opts) opts.innerHTML = (ev.opcoes || []).map(function (o, i) {
    var chips = Object.keys(o.efeito || {}).slice(0, 5).map(function (k) { var v = o.efeito[k]; return '<small>' + esc(k) + ': ' + (typeof v === 'object' ? JSON.stringify(v) : v) + '</small>'; }).join(' ');
    return '<button class="evento-option" data-evento-opcao="' + i + '" data-evento-id="' + esc(ev.id) + '">' + esc(o.texto) + chips + '</button>';
  }).join('');
  var foot = $('#evento-foot', card);
  if (foot) foot.innerHTML = ev.pausarJogo ? '<span class="muted" style="color:#fca5a5">⚠ Evento crítico: o jogo está pausado até uma decisão.</span>' : '<span class="muted">Você pode decidir depois — o assunto fica na Central de Alertas.</span>';
  wrap.style.display = 'flex';
  UI.bloqueia = !!ev.pausarJogo;
  Snd.play(ev.severidade === 'critica' ? 'bad' : 'warn');
  renderHUD();
}
function fecharEvento() { var w = document.getElementById('modal-evento'); if (w) w.style.display = 'none'; UI.bloqueia = false; renderHUD(); }
function checarEventos() {
  var l = eventosPendentes();
  if (!l.length) { fecharEvento(); return; }
  abrirEvento(l.filter(function (e) { return e.pausarJogo; })[0] || l[0]);
}
function generico(titulo, corpo, rodape) {
  setTxt('modal-generico-titulo', titulo);
  setHtml('#modal-generico-corpo', corpo);
  var r = $('#modal-generico-rodape');
  if (r) r.innerHTML = rodape || '<button class="btn-secondary" data-close-modal="modal-generico">FECHAR</button>';
  if (SB.openModal) SB.openModal('modal-generico'); else { var m = document.getElementById('modal-generico'); if (m) m.style.display = 'flex'; }
}
function abrirKPI(metrica) {
  var s = st(); UI.kpi = metrica;
  call('recalcularIndicadoresDerivados', [], null);
  var d = s.causal[metrica] || null;
  var el = $('.kpi[data-metric="' + metrica + '"]');
  var rot = el ? (el.querySelector('span') || {}).textContent : metrica;
  var val = el ? (el.querySelector('strong') || {}).textContent : '—';
  setTxt('kpi-modal-title', (d && d.titulo) || ('Decomposição — ' + rot));
  setTxt('kpi-modal-value', (d && d.valor) || val || '—');
  setTxt('kpi-modal-delta', (d && d.resumo) || 'Série histórica e fatores de pressão');
  setHtml('#kpi-modal-body', (d && d.fatores && d.fatores.length) ? d.fatores.map(function (f) {
    return '<div class="kpi-factor"><div class="kf-head"><span>' + esc(f.nome) + '</span><b>' + esc(f.impacto) + '</b></div><small>' + esc(f.detalhe || '') + '</small></div>';
  }).join('') : '<p class="muted">Sem decomposição disponível — o gráfico abaixo mostra a série registrada.</p>');
  if (SB.openModal) SB.openModal('modal-kpi');
  setTimeout(renderGraficos, 60);
}
function trocaMinistro(pasta) {
  var D = DB(), cands = toList(D.candidatosMinistros).filter(function (c) { return c.pasta === pasta; });
  var info = (D.esplanada || {})[pasta] || { nome: pasta };
  if (!cands.length) { toast('Nenhum candidato disponível para esta pasta.', 'aviso'); return; }
  generico('Nomeação Ministerial', '<p class="muted" style="margin-bottom:12px">Pasta: <b style="color:var(--br-yellow)">' + esc(info.nome) + '</b> — custo de 15 CP por nomeação.</p><div class="ministry-grid">' +
    cands.map(function (c) {
      return '<div class="ministry-card" style="cursor:pointer" data-nomear="' + esc(pasta) + ':' + esc(c.id) + '"><div class="mk-head"><span class="mk-icon">👤</span><b>' + esc(c.perfil) + '</b></div>' +
        '<div class="mk-holder">' + esc(c.nome) + '</div><div class="mk-bars">' +
        '<div><span>Competência</span>' + barra(c.competencia, 'bar-good') + '<b>' + c.competencia + '</b></div>' +
        '<div><span>Lealdade</span>' + barra(c.lealdade, 'bar-warn') + '<b>' + c.lealdade + '</b></div>' +
        '<div><span>Votos</span>' + barra(clamp(num(c.votosBonus) * 4, 0, 100), 'bar-purple') + '<b>+' + c.votosBonus + '</b></div>' +
        '<div><span>Risco ético</span>' + barra(c.riscoEscandalo, 'bar-bad') + '<b>' + c.riscoEscandalo + '</b></div></div>' +
        '<p class="muted" style="font-size:.74rem;margin-top:6px">' + esc(c.desc) + '</p></div>';
    }).join('') + '</div><div class="insp-actions"><button class="btn-mini btn-mini--danger" data-nomear="' + esc(pasta) + ':null">🚪 Deixar a pasta vaga</button></div>');
}
function votacao(leiId, emendas) {
  var D = DB(), l = toList(D.leis).filter(function (x) { return x.id === leiId; })[0];
  if (!l) { toast('Projeto não encontrado.', 'erro'); return; }
  emendas = emendas || 0;
  var sim = call('simularVotoLei', [leiId, emendas], null);
  if (!sim) {
    var s = st(), apo = clamp(s.congresso + emendas * 4, 0, 100), q = num(l.quorum, 0.5) * 100;
    sim = { aprovada: apo >= q, votosSim: Math.round(apo / 100 * 513), totalCadeiras: 513, pctSim: apo / 100, quorum: num(l.quorum, 0.5), detalhesBancadas: [] };
  }
  generico('Votação: ' + l.nome,
    '<div style="text-align:center;margin-bottom:14px"><div style="font-family:var(--font-display);font-size:2.6rem;color:' + (sim.aprovada ? COR.ok : COR.perigo) + ';line-height:1">' + (sim.aprovada ? 'APROVADA' : 'REJEITADA') + '</div>' +
    '<div style="font-family:var(--font-mono);font-size:.9rem;color:var(--text-muted);margin-top:6px">' + sim.votosSim + ' votos SIM de ' + sim.totalCadeiras + ' (' + F.d1(num(sim.pctSim) * 100) + '%) • quórum ' + F.int(num(sim.quorum) * 100) + '%</div></div>' +
    '<div class="ld-votes">' + (sim.detalhesBancadas || []).map(function (b) {
      return '<div class="ld-vote-row ' + (b.apoia ? 'pro' : 'con') + '"><span>' + esc(b.nome) + ' <small style="color:var(--text-dim)">(' + F.int(b.cadeiras) + ' cad.)</small></span><b style="color:' + (b.apoia ? COR.ok : COR.perigo) + '">' + (b.apoia ? 'SIM' : 'NÃO') + '</b></div>';
    }).join('') + '</div><div class="insp-section"><h4>Custo da votação</h4>' +
    lStat('Capital Político', '−' + F.int(l.custoCP) + ' CP', COR.perigo) +
    lStat('Emendas liberadas', emendas > 0 ? '−' + F.bi1(emendas * 1.5) : 'nenhuma', COR.perigo) + '</div>' +
    (!sim.aprovada ? '<div class="insp-actions"><button class="btn-mini" data-votar-emenda="' + esc(leiId) + ':' + (emendas + 2) + '">💰 +R$ 2 bi em emendas e revotar</button>' +
      '<button class="btn-mini" data-votar-emenda="' + esc(leiId) + ':' + (emendas + 5) + '">💰 +R$ 5 bi em emendas e revotar</button></div>' : ''),
    '<button class="btn-ghost" data-close-modal="modal-generico">FECHAR</button><button class="btn-primary" data-votar-confirmar="' + esc(leiId) + ':' + emendas + '">' + (sim.aprovada ? 'SANCIONAR LEI' : 'REGISTRAR DERROTA') + '</button>');
}
function dossiePop(id) {
  var s = st(), p = s.populacao[id] || (DB().populacao || {})[id]; if (!p) return;
  var dem = (DB().demandasEstratos || {})[id] || [];
  generico(p.nome, '<div class="insp-kpis">' + kpi('População', F.int(p.popNacional) + '%') + kpi('Renda média', 'R$ ' + F.int(num(p.rendaAtual, p.rendaBase))) +
    kpi('Satisfação', '<span style="color:' + corValor(p.satisfacao) + '">' + F.int(p.satisfacao) + '%</span>') +
    kpi('Radicalização', F.int(p.radicalizacao) + '%') + kpi('Poder político', '×' + F.d1(num(p.poderPolitico, 1))) +
    kpi('Qualificação', esc(p.qualificacao || '—')) + '</div>' +
    '<div class="insp-section"><h4>Demanda central</h4><p class="muted">“' + esc(p.demanda) + '”</p></div>' +
    '<div class="insp-section"><h4>Grupo de interesse</h4><p class="muted">' + esc(p.grupoInteresse || '—') + '</p></div>' +
    '<div class="insp-section"><h4>Demandas estruturais</h4>' + (dem.length ? dem.map(function (d) {
      var ok = call('demandaAtendida', [d.gatilho || {}], false);
      return '<div class="stat-row"><span class="label">' + esc(d.nome) + '</span><span class="value" style="color:' + (ok ? COR.ok : COR.perigo) + '">' + (ok ? 'ATENDIDA' : 'PENDENTE') + '</span></div>';
    }).join('') : '<p class="muted">Sem demandas catalogadas.</p>') + '</div>');
}
function dossieMov(id) {
  var s = st(), m = (s.movimentos.length ? s.movimentos : toList(DB().movimentosSociais)).filter(function (x) { return x.id === id; })[0];
  if (!m) return;
  generico(m.nome, '<div class="insp-kpis">' + kpi('Tamanho', F.int(m.tamanho) + '/100') + kpi('Radicalização', F.int(m.radicalizacao) + '%') +
    kpi('Mobilização', F.int(num(m.probMobilizacao, m.capacidadeGreve) * 100) + '%') + kpi('Alinhamento', esc(m.alinhamento || '—')) + '</div>' +
    '<div class="insp-section"><h4>Pautas</h4><div style="display:flex;gap:6px;flex-wrap:wrap">' + (m.pautas || []).map(function (p) { return pill(p, 'neu'); }).join('') + '</div></div>' +
    '<p class="muted" style="margin-top:12px">' + esc(m.desc || '') + '</p><div class="insp-actions">' +
    '<button class="btn-mini" data-movimento-negociar="' + esc(m.id) + '">🤝 Mesa de negociação (−12 CP)</button>' +
    '<button class="btn-mini" data-movimento-atender="' + esc(m.id) + '">💰 Atender pauta (−R$ 6 bi)</button>' +
    '<button class="btn-mini btn-mini--danger" data-movimento-reprimir2="' + esc(m.id) + '">🚔 Reprimir</button></div>');
}
function acordos(iso) {
  var s = st(), D = DB();
  var p = (s.paises.length ? s.paises : toList(D.paisesDetalhados)).filter(function (x) { return x.id === iso; })[0];
  if (!p) { toast('Selecione um país primeiro.', 'aviso'); return; }
  generico('Acordos com ' + p.nome, '<p class="muted" style="margin-bottom:12px">Relação atual: <b style="color:var(--br-yellow)">' + F.int(p.relacao) + '/100</b>.</p><div class="tech-list">' +
    toList(D.acordosTemplate).map(function (t) {
      var tem = s.acordos.some(function (a) { return a.pais === iso && a.tipo === t.id; });
      var ok = num(p.relacao) >= num((t.requisitos || {}).relacaoMin);
      return '<div class="tech-item ' + (tem ? 'researched' : ok ? '' : 'locked') + '"><div><b>' + esc(t.nome) + '</b><small>' + esc(t.desc) + ' • relação mínima ' + ((t.requisitos || {}).relacaoMin || 0) + '</small></div>' +
        '<span class="ti-cost">' + F.int(t.custoCP) + ' CP</span>' +
        (tem ? tag('VIGENTE', 'good') : '<button class="btn-mini btn-mini--xs" data-assinar-acordo="' + esc(iso) + ':' + esc(t.id) + '" ' + (ok ? '' : 'disabled') + '>Assinar</button>') + '</div>';
    }).join('') + '</div>');
}
function veredito(s, fim) {
  var p = ['O governo ' + (s.presidente.nome || '—') + ' (' + (s.partido.sigla || '') + ') encerrou-se em ' + (fim.data || dataExt(s.mes, s.ano)) + ' com ' + F.int(s.turno) + ' meses de mandato.'];
  if (s.aprovacao >= 60) p.push('Saiu com alta popularidade, sustentada por emprego e renda em recuperação.');
  else if (s.aprovacao >= 45) p.push('Terminou com aprovação moderada, suficiente para disputar a sucessão.');
  else if (s.aprovacao >= 30) p.push('Encerrou desgastado, com a base social erosionada.');
  else p.push('Terminou em profunda impopularidade, com protestos e desconfiança generalizada.');
  if (s.dividaPib < 70) p.push('Do ponto de vista fiscal, deixou a dívida em trajetória sustentável.');
  else if (s.dividaPib > 90) p.push('Deixou uma herança fiscal pesada, com dívida acima de 90% do PIB.');
  if (s.pobreza < 15) p.push('Reduziu a pobreza de forma estrutural — marca registrada da gestão.');
  if (s.desmat < 8000) p.push('Ficará lembrado também pela queda do desmatamento.');
  if (fim.tipo === 'impeachment') p.push('O desfecho, porém, foi a cassação do mandato pelo Congresso Nacional.');
  if (fim.tipo === 'calote') p.push('O desfecho foi a moratória: o país perdeu acesso aos mercados por anos.');
  if (fim.tipo === 'ruptura') p.push('O desfecho foi a ruptura da ordem constitucional.');
  return p.join(' ');
}
function fimDeJogo(fim) {
  var s = st(), wrap = document.getElementById('modal-fimdejogo'); if (!wrap) return;
  var vit = ['reeleicao', 'eleicao', 'vitoria_multipla', 'vitoria_guerra'].indexOf(fim.tipo) !== -1 || s.vitorias.length > 0;
  wrap.className = 'modal-overlay ' + (vit ? 'vitoria' : 'derrota');
  var ic = { reeleicao: '🗳️', eleicao: '🗳️', vitoria_multipla: '🏆', vitoria_guerra: '🎖️', impeachment: '⚖️', calote: '💸', ruptura: '🚨', derrota_guerra: '🏳️', renuncia: '🚪', colapso_social: '🔥', morte: '🕯️', fim_mandato: '🏛️', sucessao: '🤝' };
  setTxt('gameover-emblem', ic[fim.tipo] || (vit ? '🏆' : '🏛️'));
  setTxt('gameover-title', fim.titulo || (vit ? 'VITÓRIA' : 'FIM DO MANDATO'));
  setTxt('gameover-subtitle', fim.motivo || '');
  setHtml('#gameover-stats', [['Turnos', F.int(s.turno)], ['Aprovação', F.d1(s.aprovacao) + '%'], ['PIB', F.bi(s.pib)],
    ['PIB per capita', 'US$ ' + F.int(s.pibPCusd)], ['Dívida/PIB', F.d1(s.dividaPib) + '%'], ['Inflação', F.d1(s.inflacao) + '%'],
    ['Desemprego', F.d1(s.desemprego) + '%'], ['Pobreza', F.d1(s.pobreza) + '%'], ['Leis aprovadas', F.int(s.campanha.leisAprovadas)],
    ['Focos concluídos', F.int(s.focosFeitos.length)], ['Tecnologias', F.int(s.techs.length)], ['Conquistas', s.conquistas.length]
  ].map(function (x) { return '<div class="gs"><span>' + esc(x[0]) + '</span><b>' + x[1] + '</b></div>'; }).join(''));
  var D = DB(), vs = s.vitorias.map(function (v) { var c = (D.condicoesVitoria || {})[v]; return c ? pill(c.icon + ' ' + c.nome, 'pos') : ''; }).join('');
  setHtml('#gameover-verdict', '<b style="color:var(--br-yellow);font-family:var(--font-display)">VEREDITO HISTÓRICO</b><p style="margin-top:6px">' + esc(veredito(s, fim)) + '</p>' +
    (vs ? '<div class="mod-list" style="margin-top:10px">' + vs + '</div>' : '') +
    '<p class="muted" style="margin-top:10px;font-size:.74rem">Semente ' + esc(s.seed) + ' • ' + esc(s.cenario) + ' • ' + esc(s.dificuldade) + '</p>');
  if (SB.openModal) SB.openModal('modal-fimdejogo');
  Snd.play(vit ? 'win' : 'bad');
}
function conquista(c) {
  var w = document.getElementById('modal-achievement'); if (!w) return;
  setTxt('ach-icon', c.icon || '🏆'); setTxt('ach-title', c.nome || 'Conquista desbloqueada'); setTxt('ach-desc', c.desc || '');
  w.style.display = 'block'; clearTimeout(UI._achT);
  UI._achT = setTimeout(function () { w.style.display = 'none'; }, 5200);
  Snd.play('win');
}

/* ==================================================================
   17) RENDER PRINCIPAL
================================================================== */
function renderTudo() {
  if (!pronto()) return;
  try {
    renderHUD(); renderTicker(); renderTelemetria(); renderDrawers(); renderMapa();
    if (UI.uf) renderInspector(UI.uf);
    renderAba(true);
  } catch (e) {
    if (window.console) console.error('[SOBERANIA UI] render:', e);
    toast('Falha ao renderizar um painel (detalhes no console).', 'erro', 6000);
  }
}
function renderAba(forcar) {
  if (!pronto()) return;
  if (!forcar && !UI.dirty[UI.aba] && !UI.dirty.all) return;
  UI.dirty = {};
  var fn = { 'tab-mapa': function () { renderMapa(); if (UI.uf) renderInspector(UI.uf); },
    'tab-economia': function () { renderEconomia(); renderGraficos(); },
    'tab-sociedade': function () { renderSociedade(); renderGraficos(); },
    'tab-congresso': renderCongresso, 'tab-focos': renderFocos, 'tab-defesa': renderDefesa,
    'tab-diplo': renderDiplomacia, 'tab-diario': renderDiario }[UI.aba];
  if (fn) try { fn(); } catch (e) { if (window.console) console.error('[SOBERANIA UI] aba ' + UI.aba, e); }
}
function irSub(id) { var b = $('.subnav-btn[data-sub="' + id + '"]'); if (b) b.click(); }

/* ==================================================================
   18) AÇÕES
================================================================== */
function agir(nome, args, opts) {
  if (!M()) { toast('Motor não carregado.', 'erro'); return null; }
  if (typeof M()[nome] !== 'function') { toast('Ação indisponível nesta versão do motor: ' + nome, 'aviso'); return null; }
  var res;
  try { res = M()[nome].apply(M(), args || []); }
  catch (e) { if (window.console) console.error('[SOBERANIA]', e); toast('Erro na ação: ' + (e.message || e), 'erro', 6000); return null; }
  if (res && res.msg) toast(res.msg, res.sucesso ? 'sucesso' : 'aviso', res.sucesso ? 3600 : 5200);
  Snd.play(res && res.sucesso === false ? 'warn' : 'ok');
  if (!res || res.sucesso !== false) { sujo(); renderTudo(); salvar(true); } else renderHUD();
  return res;
}
function salvar(silencioso) {
  if (!M() || typeof M().salvar !== 'function') return;
  if (silencioso && (SB.settings || {}).autosave === false) return;
  try {
    M().salvar(!!silencioso);
    var d = new Date();
    UI.save = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    var e = document.getElementById('save-status');
    if (e) { e.textContent = '💾 salvo ' + UI.save; e.className = 'save-status saved'; }
    setTxt('sb-autosave-time', UI.save);
    if (!silencioso) toast('Mandato salvo neste navegador (' + UI.save + ').', 'sucesso', 2600);
  } catch (e) { if (!silencioso) toast('Não foi possível salvar (armazenamento bloqueado?).', 'erro'); }
}
function avancar() {
  var s = st();
  if (!M()) return;
  if (s.fim) { toast('A campanha terminou. Reinicie para jogar novamente.', 'aviso'); return; }
  if (UI.bloqueia) { toast('Há um evento crítico aguardando decisão.', 'aviso'); checarEventos(); return; }
  var btn = document.getElementById('btn-next-turn');
  if (btn) { btn.classList.add('btn-turn--busy'); btn.disabled = true; }
  var sv = document.getElementById('save-status');
  if (sv) { sv.textContent = '⏳ simulando…'; sv.className = 'save-status saving'; }
  Snd.play('turn');
  setTimeout(function () {
    var antes = { ap: s.aprovacao, cx: s.tesouro };
    call('avancarTurno', [], null);
    if (btn) { btn.classList.remove('btn-turn--busy'); btn.disabled = false; }
    sujo(); renderTudo(); salvar(true); checarEventos();
    var s2 = st(), dA = s2.aprovacao - antes.ap, dC = s2.tesouro - antes.cx;
    if (Math.abs(dC) > 8) toast('Caixa ' + (dC >= 0 ? '+' : '−') + 'R$ ' + F.d1(Math.abs(dC)) + ' bi neste mês.', dC >= 0 ? 'sucesso' : 'aviso', 3200);
    if (dA <= -3) toast('Aprovação caiu ' + F.d1(Math.abs(dA)) + ' p.p. neste mês.', 'aviso', 3600);
    if (s2.fim) fimDeJogo(s2.fim);
  }, 20);
}
function velocidade(modo) {
  UI.vel = modo;
  if (window.Estado) window.Estado.velocidade = modo;
  clearInterval(UI.auto); UI.auto = null;
  if (modo === 'fast') { UI.auto = setInterval(function () { if (!UI.bloqueia && !st().fim) avancar(); }, 1100); toast('Simulação acelerada.', 'info', 2200); }
  else if (modo === 'normal' && (SB.settings || {}).autoadvance) { UI.auto = setInterval(function () { if (!UI.bloqueia && !st().fim) avancar(); }, 5200); }
  else if (modo === 'pause') toast('Simulação pausada.', 'info', 1600);
}
function confirmar(cfg) {
  if (SB.confirm) return SB.confirm(cfg);
  if (window.confirm(cfg.title + NL + NL + cfg.text)) cfg.onOk();
}

/* ==================================================================
   19) HOOKS GLOBAIS
================================================================== */
window.SB_iniciarCampanha = function (perfil) {
  if (!M()) { toast('motor.js não carregado — impossível iniciar.', 'erro', 8000); return null; }
  try { M().iniciar(perfil); }
  catch (e) { if (window.console) console.error('[SOBERANIA] iniciar:', e); toast('Erro ao iniciar a campanha: ' + (e.message || e), 'erro', 8000); return null; }
  var setup = document.getElementById('screen-setup'), game = document.getElementById('screen-game');
  if (setup) setup.classList.remove('active');
  if (game) game.classList.add('active');
  window.scrollTo(0, 0);
  UI.uf = null; UI.provincia = null; UI.cadeia = null; UI.lei = null; UI.pais = null;
  sujo(); renderTudo(); salvar(true); checarEventos();
  Snd.play('win');
  toast('Posse realizada. Bom mandato, Presidente ' + (st().presidente.nome || '') + '.', 'sucesso', 5000);
  if (!st().regras.ironman && SB.iniciarTutorial) setTimeout(SB.iniciarTutorial, 900);
  return window.Estado;
};
window.SB_avancarTurno = avancar;
window.SB_setSpeed = velocidade;
window.SB_salvar = function () { salvar(false); return true; };
window.SB_carregarSave = function () {
  if (!M() || typeof M().carregar !== 'function') return false;
  var ok = false; try { ok = M().carregar(); } catch (e) { ok = false; }
  if (!ok) { toast('Save inválido ou inexistente.', 'erro'); return false; }
  var setup = document.getElementById('screen-setup'), game = document.getElementById('screen-game');
  if (setup) setup.classList.remove('active');
  if (game) game.classList.add('active');
  sujo(); renderTudo(); checarEventos();
  toast('Mandato restaurado: ' + dataExt(st().mes, st().ano) + ' • turno ' + st().turno, 'sucesso', 4000);
  if (st().fim) fimDeJogo(st().fim);
  return true;
};
window.SB_inspecionarMetrica = function (m) { abrirKPI(m); return st().causal[m] || null; };
window.SB_selecionarUF = function (uf) { UI.uf = uf; UI.provincia = null; renderInspector(uf); return call('resumoUF', [uf], null); };
window.SB_renderModifiers = function () {
  var l = call('modificadoresAtivos', [], st().R.modificadores || []);
  if (!l.length) return '<p class="muted">Nenhum modificador ativo.</p>';
  var g = {};
  l.forEach(function (m) { var k = m.origem || '—'; (g[k] = g[k] || []).push(m); });
  return Object.keys(g).map(function (k) {
    return '<div class="insp-section"><h4>' + esc(k) + ' (' + g[k].length + ')</h4><div class="mod-list">' +
      g[k].map(function (m) { return pill(m.nome + (m.turnos > 0 ? ' ⏳' + m.turnos : ''), 'neu'); }).join('') + '</div></div>';
  }).join('');
};
window.atualizarTUDO = renderTudo;
window.renderizarMapa = renderMapa;
window.iniciarTelaJogo = function () { window.SB_iniciarCampanha((SB && SB.perfilSetup) || {}); };
window.construirProv = function (p, t) { agir(t === 'civil' || t === 'militar' ? 'construirProvincia' : 'construir', [p, t]); };

/* ==================================================================
   20) ROTEADOR — tabela única de despacho
================================================================== */
var ROTAS = [
  ['.tab-btn[data-tab]', function (el) { UI.aba = el.getAttribute('data-tab'); setTimeout(function () { renderAba(false); }, 20); if (window.SoberaniaMobile) window.SoberaniaMobile.syncTab(); }],
  ['.subnav-btn[data-sub]', function (el) { setTimeout(function () { renderAba(true); }, 20); }],
  ['.insp-tab[data-insp]', function (el) { UI.painel = el.getAttribute('data-insp'); }],
  ['.cs-btn[data-chart]', function (el) { $$('.cs-btn').forEach(function (b) { b.classList.toggle('active', b === el); }); UI.chart = el.getAttribute('data-chart'); renderGraficos(); }],
  ['.tel-alert', function (el) {
    var a = st().alertas[parseInt(el.getAttribute('data-alerta'), 10)]; if (!a) return;
    if (a.metrica) abrirKPI(a.metrica);
    else generico('Alerta', '<p>' + esc(a.texto || '') + '</p>');
  }],
  ['.kpi-inspect', function (el) { abrirKPI(el.getAttribute('data-metric')); }],
  ['[data-prov]', function (el) { UI.provincia = el.getAttribute('data-prov'); renderInspector(UI.uf); toast('Província selecionada: ' + UI.provincia, 'info', 2400); }],
  ['[data-build]', function (el) {
    if (!UI.provincia) { toast('Selecione antes uma província na aba Obras.', 'aviso'); return; }
    var id = el.getAttribute('data-build'), c = (DB().construcoes || {})[id] || {};
    var d = (call('listaConstrucoesDisponiveis', [UI.provincia], []) || []).filter(function (x) { return x.id === id; })[0];
    var custo = d ? d.custo : c.custo;
    confirmar({ title: 'Autorizar obra', okText: 'AUTORIZAR', text: c.nome + ' em ' + UI.provincia + '. Entrada de 15% agora; o restante mês a mês.',
      consequences: [{ texto: 'Custo total: ' + F.bi1(custo), tipo: 'neg' }, { texto: 'Prazo: ' + F.int(c.meses) + ' meses', tipo: 'neu' }],
      onOk: function () { agir('construir', [UI.provincia, id]); } });
  }],
  ['[data-uf-action]', function (el) { if (UI.uf) agir('acaoUF', [UI.uf, el.getAttribute('data-uf-action')]); }],
  ['[data-cadeia]', function (el) { UI.cadeia = el.getAttribute('data-cadeia'); renderCadeias(); }],
  ['[data-metodo]', function (el) { var p = el.getAttribute('data-metodo').split(':'); agir('trocarMetodoProducao', [p[0], p[1]]); }],
  ['[data-votar-confirmar]', function (el) { var p = el.getAttribute('data-votar-confirmar').split(':'); if (SB.closeModal) SB.closeModal('modal-generico'); agir('votarLei', [p[0], parseInt(p[1], 10) || 0]); }],
  ['[data-votar-emenda]', function (el) { var p = el.getAttribute('data-votar-emenda').split(':'); votacao(p[0], parseInt(p[1], 10) || 0); }],
  ['[data-lei-votar]', function (el) { votacao(el.getAttribute('data-lei-votar'), 0); }],
  ['[data-lei-emenda]', function (el) { votacao(el.getAttribute('data-lei-emenda'), 2); }],
  ['[data-lei-mp]', function (el) { agir('editarMP', [el.getAttribute('data-lei-mp')]); }],
  ['[data-lei-propor]', function (el) { agir('proporLei', [el.getAttribute('data-lei-propor')]); }],
  ['[data-lei-propor2]', function (el) { if (SB.closeModal) SB.closeModal('modal-generico'); agir('proporLei', [el.getAttribute('data-lei-propor2')]); }],
  ['[data-lei]', function (el) { UI.lei = el.getAttribute('data-lei'); renderCongresso(); }],
  ['.law-card', function (el) { UI.lei = el.getAttribute('data-lei'); renderCongresso(); }],
  ['[data-trocar]', function (el) { trocaMinistro(el.getAttribute('data-trocar')); }],
  ['[data-nomear]', function (el) { var p = el.getAttribute('data-nomear').split(':'); if (SB.closeModal) SB.closeModal('modal-generico'); agir('nomearMinistro', [p[0], p[1] === 'null' ? null : p[1]]); renderDrawers(); }],
  ['[data-partido-negociar]', function () { agir('negociarInstrumento', ['negociacao_direta']); }],
  ['[data-negociar]', function () { agir('negociarInstrumento', ['negociacao_direta']); }],
  ['[data-partido-oferecer]', function (el) {
    generico('Oferecer espaço a ' + el.getAttribute('data-partido-oferecer'), '<p class="muted" style="margin-bottom:12px">Quanto maior o ganho de apoio, maior o custo fiscal e o risco de escândalo.</p><div class="op-grid">' +
      toList((DB().congresso || {}).instrumentosArticulacao).map(function (i) {
        return '<button class="op-card" data-instrumento="' + esc(i.id) + '"><b>' + esc(i.nome) + '</b><small>' + esc(i.desc) + ' • +' + F.int(i.ganhoApoio) + ' apoio' + (i.custoCaixa ? ' • ' + F.bi1(i.custoCaixa) : '') + (i.custoCP ? ' • ' + i.custoCP + ' CP' : '') + '</small></button>';
      }).join('') + '</div>');
  }],
  ['[data-instrumento]', function (el) { if (SB.closeModal) SB.closeModal('modal-generico'); agir('negociarInstrumento', [el.getAttribute('data-instrumento')]); }],
  ['[data-foco-iniciar]', function (el) { if (SB.closeModal) SB.closeModal('modal-generico'); agir('iniciarFoco', [el.getAttribute('data-foco-iniciar')]); }],
  ['.focus-node', function (el) {
    var id = el.getAttribute('data-foco'), f = (DB().focosNacionais || {})[id] || {};
    generico(f.nome || id, '<p class="muted">' + esc(f.desc || '') + '</p><div class="insp-kpis">' + kpi('Ramo', esc(f.ramo || '—')) + kpi('Duração', F.int(f.tempo) + ' meses') + kpi('Custo', F.int(f.custoCP) + ' CP') + '</div>' +
      '<div class="insp-section"><h4>Efeitos</h4><div class="mod-list">' + Object.keys(f.efeito || {}).map(function (k) { var v = f.efeito[k]; return pill(k + ': ' + (typeof v === 'object' ? JSON.stringify(v) : v), 'pos'); }).join('') + '</div></div>' +
      '<div class="insp-actions"><button class="btn-mini" data-foco-iniciar="' + esc(id) + '">🎯 Iniciar foco nacional</button></div>');
  }],
  ['[data-tech]', function (el) { agir('iniciarPesquisa', [el.getAttribute('data-tech')]); }],
  ['[data-tech-cancelar]', function (el) { agir('cancelarPesquisa', [el.getAttribute('data-tech-cancelar')]); }],
  ['[data-mp-iniciar]', function (el) { agir('ativarMegaprojeto', [el.getAttribute('data-mp-iniciar')]); }],
  ['[data-mp-pausar]', function (el) { var m = st().megaprojetos.filter(function (x) { return x.id === el.getAttribute('data-mp-pausar'); })[0]; if (m) { m.ativo = false; toast('Megaprojeto pausado.', 'info'); sujo(); renderTudo(); } }],
  ['[data-mp]', function (el) { agir('aportarMegaprojeto', [el.getAttribute('data-mp'), 3]); }],
  ['[data-estatal-acao]', function (el) {
    var id = el.getAttribute('data-estatal-id');
    if (el.getAttribute('data-estatal-acao') === 'privatizar') confirmar({ title: 'Privatizar estatal', danger: true, okText: 'PRIVATIZAR', text: 'Vender o controle gera caixa imediato, mas custa apoio político e sindical.', onOk: function () { agir('privatizarEstatal', [id]); } });
    else generico('Aporte em estatal', '<p class="muted" style="margin-bottom:10px">Cada R$ 1 bi eleva ~0,6 p.p. de eficiência.</p><div class="op-grid">' +
      [2, 5, 10, 20].map(function (v) { return '<button class="op-card" data-aportar="' + id + ':' + v + '"><b>R$ ' + v + ' bi</b><small>eficiência +' + F.d1(v * 0.6) + ' p.p.</small></button>'; }).join('') + '</div>');
  }],
  ['[data-aportar]', function (el) { var p = el.getAttribute('data-aportar').split(':'); if (SB.closeModal) SB.closeModal('modal-generico'); agir('aportarEstatal', [p[0], parseFloat(p[1])]); }],
  ['[data-estatal]', function (el) {
    var x = st().estatais.filter(function (y) { return y.id === el.getAttribute('data-estatal'); })[0]; if (!x) return;
    generico(x.nome, '<p class="muted">' + esc(x.desc || '') + '</p><div class="insp-kpis">' + kpi('Setor', esc(x.setor)) + kpi('Controle público', F.int(x.controlePublico) + '%') + kpi('Lucro anual', F.bi1(x.lucroAnual)) + kpi('Eficiência', F.int(x.eficiencia) + '%') + kpi('Empregados', F.int(x.empregados)) + '</div>');
  }],
  ['[data-pop]', function (el) { dossiePop(el.getAttribute('data-pop')); }],
  ['[data-movimento]', function (el) { dossieMov(el.getAttribute('data-movimento')); }],
  ['[data-movimento-negociar]', function (el) {
    if (SB.closeModal) SB.closeModal('modal-generico');
    var s = st(); if (s.cp < 12) { toast('São necessários 12 CP.', 'aviso'); return; }
    var m = s.movimentos.filter(function (x) { return x.id === el.getAttribute('data-movimento-negociar'); })[0];
    if (m) { m.radicalizacao = clamp(num(m.radicalizacao) - 18, 0, 100); m.tamanho = clamp(num(m.tamanho) - 4, 2, 100); }
    if (window.Estado) window.Estado.capitalPolitico = s.cp - 12;
    call('log', ['NEGOCIAÇÃO: mesa de diálogo aberta. Radicalização reduzida.', 'social'], null);
    toast('Negociação concluída: radicalização −18.', 'sucesso'); sujo(); renderTudo(); salvar(true);
  }],
  ['[data-movimento-atender]', function (el) {
    if (SB.closeModal) SB.closeModal('modal-generico');
    var s = st(); if (s.tesouro < 6) { toast('Caixa insuficiente (R$ 6 bi).', 'aviso'); return; }
    var m = s.movimentos.filter(function (x) { return x.id === el.getAttribute('data-movimento-atender'); })[0];
    if (m) { m.radicalizacao = clamp(num(m.radicalizacao) - 30, 0, 100); m.tamanho = clamp(num(m.tamanho) - 8, 2, 100); }
    if (window.Estado) { window.Estado.tesouro = r1(s.tesouro - 6); window.Estado.aprovacao = clamp(s.aprovacao + 2, 3, 98); }
    toast('Pauta atendida com R$ 6 bi. Radicalização −30.', 'sucesso'); sujo(); renderTudo(); salvar(true);
  }],
  ['[data-movimento-reprimir]', function (el) { reprimir(el.getAttribute('data-movimento-reprimir')); }],
  ['[data-movimento-reprimir2]', function (el) { if (SB.closeModal) SB.closeModal('modal-generico'); reprimir(el.getAttribute('data-movimento-reprimir2')); }],
  ['[data-programa]', function (el) { agir('executarPrograma', [el.getAttribute('data-programa')]); }],
  ['[data-camp]', function (el) {
    var id = el.getAttribute('data-camp');
    if (id === 'censura') confirmar({ title: 'Pressionar veículos', danger: true, okText: 'EXECUTAR', text: 'Medida autoritária: destrói o índice democrático e pode gerar reação do STF.', onOk: function () { agir('executarCampanha', [id]); } });
    else agir('executarCampanha', [id]);
  }],
  ['[data-acao-seg]', function (el) { agir('executarAcaoSeguranca', [el.getAttribute('data-acao-seg')]); }],
  ['[data-doc]', function (el) { agir('pesquisarDoutrinaAvancada', [el.getAttribute('data-doc')]); }],
  ['[data-doc-ativar]', function (el) { agir('mudarDoutrina', [el.getAttribute('data-doc-ativar')]); }],
  ['[data-doutrina]', function (el) { agir('mudarDoutrina', [el.getAttribute('data-doutrina')]); }],
  ['[data-teatro-postura]', function (el) { var p = el.getAttribute('data-teatro-postura').split(':'); agir('mudarPosturaTeatro', [p[0], p[1]]); }],
  ['[data-teatro]', function (el) { agir('mudarPosturaTeatro', [el.getAttribute('data-teatro'), 'Reforçada']); }],
  ['[data-missao-lancar]', function (el) { if (SB.closeModal) SB.closeModal('modal-generico'); agir('lancarMissao', [el.getAttribute('data-missao-lancar')]); }],
  ['[data-missao-encerrar]', function (el) { agir('encerrarMissao', [el.getAttribute('data-missao-encerrar')]); }],
  ['[data-missao]', function (el) {
    var id = el.getAttribute('data-missao');
    if (id === 'nova') generico('Planejar nova operação', '<div class="op-grid">' + toList(DB().missoesMilitares).map(function (m) {
      return '<button class="op-card" data-missao-lancar="' + esc(m.id) + '"><b>' + esc(m.nome) + '</b><small>' + esc(m.desc) + ' • ' + F.int(m.efetivo) + ' efetivo</small></button>';
    }).join('') + '</div>');
    else agir('lancarMissao', [id === 'onu' ? 'missao_onu' : id]);
  }],
  ['[data-equip-produzir]', function (el) { agir('produzirEquipamento', [el.getAttribute('data-equip-produzir'), 10]); }],
  ['[data-equip]', function (el) { agir('produzirEquipamento', [el.getAttribute('data-equip'), 10]); }],
  ['[data-mil-acao]', function (el) {
    var f = toList(st().def.forcas).filter(function (x) { return x.id === el.getAttribute('data-mil-acao'); })[0]; if (!f) return;
    generico(f.nome, '<div class="insp-kpis">' + kpi('Efetivo', esc(f.efetivo)) + kpi('Prontidão', F.int(f.prontidao) + '%') + kpi('Equipamento', F.int(f.equipamento) + '%') + kpi('Moral', F.int(f.moral)) + kpi('Reservas', F.int(f.reservas || 0)) + '</div>');
  }],
  ['[data-mil]', function (el) { acaoMilitar(el.getAttribute('data-mil')); }],
  ['[data-compra]', function (el) {
    var s = st(), t = el.getAttribute('data-compra'), d = s.def;
    if (t === 'importar') { d.dependenciaExternaPct = clamp(num(d.dependenciaExternaPct, 63) + 4, 5, 100); d.prontidaoGeral = clamp(num(d.prontidaoGeral) + 6, 3, 100); if (window.Estado) window.Estado.tesouro = r1(s.tesouro - 6); toast('Compra externa: +6 prontidão, +4% dependência.', 'sucesso'); }
    else if (t === 'nacional') { d.dependenciaExternaPct = clamp(num(d.dependenciaExternaPct, 63) - 5, 5, 100); if (window.Estado) window.Estado.tesouro = r1(s.tesouro - 8); toast('Encomenda nacional: −5% dependência.', 'sucesso'); }
    else { d.dependenciaExternaPct = clamp(num(d.dependenciaExternaPct, 63) - 9, 5, 100); if (window.Estado) { window.Estado.tesouro = r1(s.tesouro - 12); window.Estado.pontosPesquisa = s.rp + 40; } toast('Transferência de tecnologia: −9% dependência, +40 pts.', 'sucesso'); }
    sujo(); renderTudo(); salvar(true);
  }],
  ['[data-ind]', function (el) {
    var s = st(), a = el.getAttribute('data-ind');
    if (a === 'investir') { if (window.Estado) window.Estado.tesouro = r1(s.tesouro - 5); toList(s.def.industria).forEach(function (i) { i.capacidade = clamp(num(i.capacidade) + 3, 5, 100); }); toast('BID fortalecida: capacidade +3%.', 'sucesso'); }
    else if (a === 'exportar') { if (window.Estado) { window.Estado.tesouro = r1(s.tesouro + 3); window.Estado.softPower = clamp(s.soft + 2, 0, 100); } toast('Exportação de defesa: +R$ 3 bi.', 'sucesso'); }
    else { if (window.Estado) window.Estado.pontosPesquisa = s.rp + 25; toast('Joint-ventures: +25 pts de pesquisa.', 'sucesso'); }
    sujo(); renderTudo(); salvar(true);
  }],
  ['[data-guerra-reforcar]', function () {
    var s = st(); if (s.tesouro < 10) { toast('Caixa insuficiente.', 'aviso'); return; }
    if (window.Estado) window.Estado.tesouro = r1(s.tesouro - 10);
    if (s.guerra) s.guerra.score = clamp(num(s.guerra.score) + 8, 0, 100);
    toast('Frente reforçada: placar +8.', 'sucesso'); sujo(); renderTudo();
  }],
  ['[data-guerra-paz]', function () { agir('pedirPaz', []); }],
  ['[data-pais-abrir]', function (el) { UI.pais = el.getAttribute('data-pais-abrir'); renderDiplomacia(); }],
  ['[data-diplo]', function (el) { UI.pais = el.getAttribute('data-diplo'); renderDiplomacia(); irSub('dip-mundo'); }],
  ['[data-pais-row]', function (el) { UI.pais = el.getAttribute('data-pais-row'); renderDiplomacia(); }],
  ['[data-pais]', function (el) { UI.pais = el.getAttribute('data-pais'); renderDiplomacia(); }],
  ['[data-diplo-acao-pais]', function (el) { acaoPais(el.getAttribute('data-diplo-acao-pais')); }],
  ['[data-esp-lancar]', function (el) { var p = el.getAttribute('data-esp-lancar').split(':'); if (SB.closeModal) SB.closeModal('modal-generico'); agir('iniciarOperacaoEspionagem', [p[1], p[0]]); }],
  ['[data-op-esp]', function (el) { agir('iniciarOperacaoEspionagem', [el.getAttribute('data-op-esp'), UI.pais || null]); }],
  ['[data-op]', function (el) { agir('iniciarOperacaoAbin', [el.getAttribute('data-op')]); }],
  ['[data-assinar-acordo]', function (el) { var p = el.getAttribute('data-assinar-acordo').split(':'); if (SB.closeModal) SB.closeModal('modal-generico'); agir('assinarAcordo', [p[0], p[1]]); }],
  ['[data-acordo-romper]', function (el) {
    var s = st(), i = parseInt(el.getAttribute('data-acordo-romper'), 10), a = s.acordos[i]; if (!a) return;
    s.acordos.splice(i, 1);
    var p = s.paises.filter(function (x) { return x.id === a.pais; })[0];
    if (p) p.relacao = clamp(num(p.relacao) - 18, 0, 100);
    toast('Acordo denunciado. Relação bilateral −18.', 'aviso'); sujo(); renderTudo();
  }],
  ['[data-acordo]', function () { acordos(UI.pais || 'USA'); }],
  ['[data-bloco-acao]', function (el) {
    var id = el.getAttribute('data-bloco-acao'), s = st();
    var b = (s.blocos.length ? s.blocos : toList(DB().blocos)).filter(function (x) { return x.id === id; })[0] || {};
    generico(b.nome || id, '<p class="muted">' + esc(b.desc || '') + '</p><div class="insp-kpis">' + kpi('Status', esc(b.status || '—')) + kpi('Coesão', F.int(b.coesao || 0) + '%') + '</div>' +
      '<div class="insp-section"><h4>Benefícios</h4><div class="mod-list">' + Object.keys(b.beneficios || {}).map(function (k) { return pill(k + ' ' + b.beneficios[k], 'pos'); }).join('') + '</div></div>' +
      '<div class="insp-section"><h4>Tensões</h4><div class="mod-list">' + (b.tensoes || []).map(function (t) { return pill(t, 'neg'); }).join('') + '</div></div>' +
      '<div class="insp-actions"><button class="btn-mini" data-bloco-investir="' + esc(id) + '">💰 Investir capital político (−12 CP)</button></div>');
  }],
  ['[data-bloco-investir]', function (el) {
    if (SB.closeModal) SB.closeModal('modal-generico');
    var s = st(); if (s.cp < 12) { toast('São necessários 12 CP.', 'aviso'); return; }
    if (window.Estado) { window.Estado.capitalPolitico = s.cp - 12; window.Estado.softPower = clamp(s.soft + 2, 0, 100); }
    var b = s.blocos.filter(function (x) { return x.id === el.getAttribute('data-bloco-investir'); })[0];
    if (b) ['progresso', 'progressoRatificacao', 'apoioReforma', 'coesao'].forEach(function (k) { if (b[k] != null) b[k] = clamp(num(b[k]) + 6, 0, 100); });
    toast('Diplomacia intensificada no bloco.', 'sucesso'); sujo(); renderTudo(); salvar(true);
  }],
  ['[data-crise-acao]', function (el) { acaoCrise(el.getAttribute('data-crise-acao')); }],
  ['[data-diplo-acao]', function (el) {
    var a = el.getAttribute('data-diplo-acao');
    if (!UI.pais) { toast('Selecione um país no dossiê.', 'aviso'); return; }
    if (a === 'sancoes') agir('imporSancao', [UI.pais]);
    else if (a === 'romper') agir('romperRelacoes', [UI.pais]);
    else if (a === 'guerra') confirmar({ title: 'Declarar guerra', danger: true, okText: 'DECLARAR', text: 'Exige Congresso e prontidão militar. Sanções imediatas.', onOk: function () { agir('declararGuerra', [UI.pais]); } });
    else if (a === 'ultimato') { var p = st().paises.filter(function (x) { return x.id === UI.pais; })[0]; if (p) { p.relacao = clamp(num(p.relacao) - 14, 0, 100); toast('Ultimato enviado a ' + p.nome, 'aviso'); sujo(); renderTudo(); } }
  }],
  ['[data-evento-opcao]', function (el) {
    var i = parseInt(el.getAttribute('data-evento-opcao'), 10), id = el.getAttribute('data-evento-id');
    agir('resolverEvento', [i, id]); fecharEvento(); checarEventos();
  }],
  ['[data-abrir-evento]', function (el) {
    var ev = eventosPendentes().filter(function (e) { return e.id === el.getAttribute('data-abrir-evento'); })[0];
    if (ev) abrirEvento(ev);
    if (SB.closeDrawers) SB.closeDrawers();
  }],
  ['[data-ach]', function (el) {
    var id = el.getAttribute('data-ach'), c = toList(DB().conquistas).filter(function (x) { return x.id === id; })[0] || {};
    var got = st().conquistas.indexOf(id) !== -1;
    generico((c.icon || '🏆') + ' ' + (c.nome || id), '<p class="muted">' + esc(c.desc || '') + '</p><div style="margin-top:12px">' + (got ? tag('DESBLOQUEADA', 'good') : tag('BLOQUEADA', 'warn')) + '</div>' +
      '<div class="insp-section"><h4>Condição</h4><div class="mod-list">' + Object.keys(c.cond || {}).map(function (k) { return pill(k + ': ' + c.cond[k], 'neu'); }).join('') + '</div></div>');
  }],
  ['[data-stf-perfil]', function (el) { if (SB.closeModal) SB.closeModal('modal-generico'); agir('indicarMinistroSTF', [el.getAttribute('data-stf-perfil')]); }],
  ['[data-bc-perfil]', function (el) {
    if (SB.closeModal) SB.closeModal('modal-generico');
    var s = st(), p = el.getAttribute('data-bc-perfil'), E = window.Estado; if (!E) return;
    if (p === 'ortodoxo') { E.credibilidadeBC = clamp(s.credBC + 12, 0, 100); E.aprovacao = clamp(s.aprovacao - 8, 3, 98); E.riscoPais = Math.max(60, s.risco - 25); }
    else if (p === 'desenvolvimentista') { E.aprovacao = clamp(s.aprovacao + 6, 3, 98); E.credibilidadeBC = clamp(s.credBC - 10, 0, 100); E.riscoPais = s.risco + 20; }
    else E.credibilidadeBC = clamp(s.credBC + 5, 0, 100);
    call('log', ['BANCO CENTRAL: novo presidente indicado (' + p + ').', 'economia'], null);
    toast('Presidente do BC indicado: ' + p + '.', 'sucesso'); sujo(); renderTudo(); salvar(true);
  }],
  ['[data-mp-editar]', function (el) { if (SB.closeModal) SB.closeModal('modal-generico'); agir('editarMP', [el.getAttribute('data-mp-editar')]); }],
  ['[data-legis]', function (el) { acaoLegis(el.getAttribute('data-legis')); }],
  ['[data-unidade-reforcar]', function () {
    var s = st(); if (s.tesouro < 2) { toast('Caixa insuficiente (R$ 2 bi).', 'aviso'); return; }
    if (window.Estado) window.Estado.tesouro = r1(s.tesouro - 2);
    s.def.prontidaoGeral = clamp(num(s.def.prontidaoGeral) + 1.5, 3, 100);
    toast('Unidade reforçada: +1,5 prontidão.', 'sucesso'); sujo(); renderTudo();
  }],
  ['[data-unidade-mover]', function () {
    var s = st(); s.def.prontidaoGeral = clamp(num(s.def.prontidaoGeral) - 2, 3, 100);
    toList(s.def.teatros).forEach(function (t) { t.tensao = clamp(num(t.tensao) - 3, 0, 100); });
    toast('Unidade realocada: −2 prontidão, −3 tensão.', 'info'); sujo(); renderTudo();
  }],
  ['[data-ir-uf]', function (el) {
    if (SB.closeModal) SB.closeModal('modal-generico');
    var uf = el.getAttribute('data-ir-uf');
    if (SB.trocarAba) SB.trocarAba('tab-mapa');
    UI.aba = 'tab-mapa'; UI.uf = uf; renderInspector(uf);
    var p = document.getElementById('BR-' + uf); if (p) p.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  }]
];
function reprimir(id) {
  var s = st(), m = s.movimentos.filter(function (x) { return x.id === id; })[0], E = window.Estado;
  if (m) { m.tamanho = clamp(num(m.tamanho) - 12, 2, 100); m.radicalizacao = clamp(num(m.radicalizacao) + 22, 0, 100); }
  if (E) { E.aprovacao = clamp(s.aprovacao - 4, 3, 98); E.indiceDemocratico = clamp(s.democracia - 5, 0, 100); E.direitosHumanos = clamp(s.direitos - 8, 0, 100); }
  call('log', ['REPRESSÃO: ação policial contra movimento social. Críticas de entidades de direitos humanos.', 'crise'], null);
  Snd.play('bad');
  toast('Repressão executada: −tamanho, +radicalização, −índice democrático.', 'aviso', 5000);
  sujo(); renderTudo(); salvar(true);
}
function acaoMilitar(a) {
  var s = st(), E = window.Estado, d = s.def; if (!E) return;
  if (a === 'mobilizar') { d.reservaMobilizavel = num(d.reservaMobilizavel, 1300000) + 120000; d.prontidaoGeral = clamp(num(d.prontidaoGeral) + 5, 3, 100); E.desemprego = clamp(s.desemprego - 0.3, 2.5, 30); toast('Reservistas mobilizados: +120 mil, +5 prontidão.', 'sucesso'); }
  else if (a === 'servico') { d.recrutamentoMes = num(d.recrutamentoMes, 2400) + 1200; E.tesouro = r1(s.tesouro - 1.5); toast('Serviço militar ampliado: +1.200 recrutas/mês.', 'sucesso'); }
  else if (a === 'reajuste') {
    if (s.tesouro < 4) { toast('Caixa insuficiente (R$ 4 bi).', 'aviso'); return; }
    E.tesouro = r1(s.tesouro - 4); d.defasagemSalarial = 0; E.apoioMilitar = clamp(s.apoioMil + 12, 0, 100);
    if (s.populacao.militares) s.populacao.militares.satisfacao = clamp(num(s.populacao.militares.satisfacao) + 14, 0, 100);
    toast('Reajuste concedido: +12 apoio militar.', 'sucesso');
  } else if (a === 'academia') {
    if (s.tesouro < 2) { toast('Caixa insuficiente.', 'aviso'); return; }
    E.tesouro = r1(s.tesouro - 2); d.oficiaisSuperiores = num(d.oficiaisSuperiores, 11200) + 400;
    d.prontidaoGeral = clamp(num(d.prontidaoGeral) + 3, 3, 100); toast('Academias expandidas: +400 oficiais/ano.', 'sucesso');
  } else if (a === 'glo') { agir('executarAcaoSeguranca', ['glo']); return; }
  else if (a === 'estado-sitio') {
    confirmar({ title: 'Estado de sítio', danger: true, okText: 'DECRETAR', text: 'Medida extrema prevista na Constituição. Gera forte reação institucional.',
      onOk: function () {
        E.indiceDemocratico = clamp(s.democracia - 25, 0, 100); E.estabilidade = clamp(s.estabilidade - 18, 0, 100);
        E.polarizacao = clamp(s.polarizacao + 20, 0, 100); E.softPower = clamp(s.soft - 15, 0, 100);
        s.movimentos.forEach(function (m) { m.radicalizacao = clamp(num(m.radicalizacao) + 18, 0, 100); });
        call('log', ['ESTADO DE SÍTIO DECRETADO. Reação imediata do STF e da comunidade internacional.', 'crise'], null);
        Snd.play('bad'); toast('Estado de sítio decretado. O mundo observa.', 'crise', 8000); sujo(); renderTudo();
      } });
    return;
  }
  sujo(); renderTudo(); salvar(true);
}
function acaoPais(str) {
  var p = str.split(':'), a = p[0], iso = p[1];
  if (a === 'melhorar') agir('melhorarRelacao', [iso]);
  else if (a === 'acordo') acordos(iso);
  else if (a === 'espionar') generico('Operação de inteligência', '<div class="op-grid">' + toList(DB().operacoesEspionagem).map(function (o) {
    return '<button class="op-card' + (o.id === 'golpe' ? ' op-card--danger' : '') + '" data-esp-lancar="' + esc(iso) + ':' + esc(o.id) + '"><b>' + esc(o.nome) + '</b><small>' + esc(o.desc) + ' • ' + F.int(o.custoIntel) + ' Intel • sucesso ' + F.int(num(o.sucesso) * 100) + '%</small></button>';
  }).join('') + '</div>');
  else if (a === 'sancoes') agir('imporSancao', [iso]);
  else if (a === 'guerra') confirmar({ title: 'Declarar guerra', danger: true, okText: 'DECLARAR GUERRA', text: 'Exige apoio ≥ 55% no Congresso e prontidão ≥ 35%. Sanções internacionais imediatas, custo de R$ 6–18 bi/mês.', onOk: function () { agir('declararGuerra', [iso]); } });
}
function acaoCrise(str) {
  var p = str.split(':'), cid = p[0], op = p[1], s = st(), E = window.Estado;
  var c = s.crises.filter(function (x) { return x.id === cid; })[0]; if (!c || !E) return;
  var T = function (v) { c.tensao = clamp(num(c.tensao) + v, 0, 100); };
  if (op === 'mediar') { if (s.cp < 12) { toast('São necessários 12 CP.', 'aviso'); return; } E.capitalPolitico = s.cp - 12; T(-22); E.softPower = clamp(s.soft + 6, 0, 100); E.reputacao = clamp(s.reputacao + 5, 0, 100); toast('Mediação aceita: tensão −22, +6 soft power.', 'sucesso'); }
  else if (op === 'reforcar') { E.tesouro = r1(s.tesouro - 4); T(-10); toast('Fronteira reforçada: −R$ 4 bi, tensão −10.', 'sucesso'); }
  else if (op === 'ignorar') { T(8); E.reputacao = clamp(s.reputacao - 4, 0, 100); toast('Omissão registrada: tensão +8.', 'aviso'); }
  else if (op === 'aproveitar') { E.exportacoes = clamp(s.exp * 1.04, 5, 90); T(-6); toast('Janela comercial aproveitada: exportações +4%.', 'sucesso'); }
  else if (op === 'liderar-missao' || op === 'contribuir') { E.tesouro = r1(s.tesouro - 2); E.softPower = clamp(s.soft + (op === 'liderar-missao' ? 9 : 4), 0, 100); T(-12); toast('Brasil ' + (op === 'liderar-missao' ? 'lidera' : 'integra') + ' missão humanitária.', 'sucesso'); }
  else if (op === 'sancoes' || op === 'condenar') { T(-6); E.softPower = clamp(s.soft + 2, 0, 100); toast('Posição firme registrada no fórum internacional.', 'info'); }
  else {
    if (op === 'alinhado-eua' || op === 'alinhado-china') {
      var alvo = op === 'alinhado-eua' ? 'USA' : 'CHN', outro = op === 'alinhado-eua' ? 'CHN' : 'USA';
      s.paises.forEach(function (x) { if (x.id === alvo) x.relacao = clamp(num(x.relacao) + 12, 0, 100); if (x.id === outro) x.relacao = clamp(num(x.relacao) - 10, 0, 100); });
    }
    T(-4); toast('Posicionamento diplomático registrado.', 'info');
  }
  call('log', ['DIPLOMACIA: ação "' + op + '" na crise "' + c.nome + '".', 'diplomacia'], null);
  sujo(); renderTudo(); salvar(true);
}
function acaoLegis(a) {
  var s = st(), E = window.Estado; if (!E) return;
  if (a === 'mp') {
    var pauta = call('pautaDisponivel', [], toList(DB().leis));
    generico('Editar Medida Provisória', '<p class="muted" style="margin-bottom:10px">MPs têm efeito imediato mas caducam em 120 dias. Máximo de 3 simultâneas.</p><div class="tech-list">' +
      pauta.filter(function (l) { return l.tipo !== 'PEC' && !l.vigente; }).map(function (l) {
        return '<div class="tech-item"><div><b>' + esc(l.nome) + '</b><small>' + esc(l.desc) + '</small></div><span class="ti-cost">' + esc(l.tipo) + '</span><button class="btn-mini btn-mini--xs" data-mp-editar="' + esc(l.id) + '">Editar MP</button></div>';
      }).join('') + '</div>');
  } else if (a === 'decreto') { E.capitalPolitico = clamp(s.cp - 6, 0, 250); toast('Decreto editado. Efeito limitado, sem Congresso.', 'sucesso'); sujo(); renderTudo(); }
  else if (a === 'urgencia') {
    if (!s.leisTram.length) { toast('Nenhum projeto em tramitação.', 'aviso'); return; }
    if (s.cp < 12) { toast('São necessários 12 CP.', 'aviso'); return; }
    E.capitalPolitico = s.cp - 12; s.leisTram.forEach(function (t) { t.mesAtual = num(t.mesAtual) + 2; });
    toast('Urgência aprovada: tramitação acelerada em 2 meses.', 'sucesso'); sujo(); renderTudo();
  } else if (a === 'veto-derrubado') { E.desgastePolitico = s.desgaste + 4; E.congressoApoio = clamp(s.congresso - 3, 2, 98); toast('Veto derrubado em sessão conjunta: +4 desgaste.', 'aviso'); sujo(); renderTudo(); }
}
var BOTOES = {
  'btn-next-turn': avancar,
  'btn-abrir-eventos': function () { checarEventos(); },
  'btn-mapa-crise': function () {
    var l = st().estados.filter(function (e) { return num(e.aprovacaoLocal, e.aprovacao) < 32 || num(e.criminalidade) > 70 || num(e.balancoEnergia, 100) < 75; });
    generico('UFs em situação crítica', l.length ? '<div class="tech-list">' + l.map(function (e) {
      return '<div class="tech-item"><div><b>' + esc(e.nome) + ' (' + esc(e.uf) + ')</b><small>Aprovação ' + F.int(num(e.aprovacaoLocal, e.aprovacao)) + '% • crime ' + F.int(e.criminalidade) + '%</small></div><button class="btn-mini btn-mini--xs" data-ir-uf="' + esc(e.uf) + '">Inspecionar</button></div>';
    }).join('') + '</div>' : '<p class="muted">Nenhuma UF em estado crítico. Excelente notícia.</p>');
  },
  'btn-reforma-ministerial': function () { agir('reformaMinisterial', []); renderDrawers(); },
  'btn-focus-auto': function () {
    var arv = call('arvoreFocos', [], []);
    var disp = (arv || []).filter(function (f) { return f.disponivel && !f.ativo; });
    if (!disp.length) { toast('Nenhum foco disponível no momento.', 'aviso'); return; }
    agir('iniciarFoco', [disp.sort(function (a, b) { return num(a.custoCP) - num(b.custoCP); })[0].id]);
  },
  'fa-cancel': function () { agir('cancelarFoco', []); },
  'fa-boost': function () { agir('acelerarFoco', []); },
  'btn-enviar-pacote-tributario': function () {
    var s = st(), defs = DB().impostosDefinicoes || {};
    var alt = Object.keys(s.impostos).filter(function (k) { return Math.abs(num(s.impostos[k]) - num((defs[k] || {}).base)) > 0.001; });
    if (!alt.length) { toast('Nenhuma alíquota alterada em relação à legislação vigente.', 'aviso'); return; }
    var leiId = alt.some(function (k) { return ['dividendos', 'fortunas', 'consumo', 'carbono', 'digital'].indexOf(k) !== -1; }) ? 'lei_reforma_tributaria' : null;
    if (leiId) { var r = agir('proporLei', [leiId]); if (r && r.sucesso) votacao(leiId, 0); }
    else toast('Alterações infralegais aplicadas pelo Executivo.', 'sucesso');
  },
  'btn-reset-impostos': function () {
    var defs = DB().impostosDefinicoes || {}, E = window.Estado; if (!E) return;
    E.impostoDetalhado = E.impostoDetalhado || {};
    Object.keys(defs).forEach(function (k) { E.impostoDetalhado[k] = defs[k].base; });
    toast('Alíquotas restauradas aos valores vigentes.', 'info'); sujo(); renderTudo();
  },
  'btn-copom-extra': function () {
    var s = st(), E = window.Estado; if (!E) return;
    if (s.cp < 8) { toast('Capital Político insuficiente (8 CP).', 'aviso'); return; }
    E.capitalPolitico = s.cp - 8;
    E.selic = Math.round(clamp(s.meta + 4 + (s.inflacao - s.meta) * 0.7, 2, 22) * 4) / 4;
    E.credibilidadeBC = clamp(s.credBC - 2, 0, 100);
    toast('Copom extraordinário: Selic ajustada para ' + F.d2(E.selic) + '%.', 'sucesso'); sujo(); renderTudo(); salvar(true);
  },
  'btn-indicar-bc': function () {
    generico('Indicação ao Banco Central', '<p class="muted" style="margin-bottom:12px">A indicação precisa ser aprovada pelo Senado.</p><div class="op-grid">' +
      '<button class="op-card" data-bc-perfil="ortodoxo"><b>Ortodoxo</b><small>+12 credibilidade, −8 aprovação, risco-país −25</small></button>' +
      '<button class="op-card" data-bc-perfil="desenvolvimentista"><b>Desenvolvimentista</b><small>+6 aprovação, −10 credibilidade, risco-país +20</small></button>' +
      '<button class="op-card" data-bc-perfil="tecnico"><b>Técnico de carreira</b><small>+5 credibilidade, efeito neutro</small></button></div>');
  },
  'btn-emissao-externa': function () { agir('emitirDividaExterna', [8]); },
  'btn-recompra': function () { agir('recomprarDivida', [20]); },
  'btn-calote': function () {
    confirmar({ title: 'Moratória', danger: true, okText: 'DECRETAR CALOTE', text: 'Suspender o pagamento da dívida. Consequências extremas e irreversíveis.',
      consequences: [{ texto: 'Rating → CCC', tipo: 'neg' }, { texto: 'Risco-país +400', tipo: 'neg' }, { texto: 'Fuga de capitais', tipo: 'neg' }],
      onOk: function () {
        var s = st(), E = window.Estado; if (!E) return;
        E.riscoPais = clamp(s.risco + 400, 0, 2000);
        E.rating = { sp: 'CCC', moodys: 'Caa1', fitch: 'CCC', outlook: 'negativa' };
        E.aprovacao = clamp(s.aprovacao - 18, 3, 98); E.estabilidade = clamp(s.estabilidade - 25, 0, 100);
        call('log', ['CALOTE SOBERANO: o Brasil suspendeu o pagamento da dívida.', 'crise'], null);
        Snd.play('bad'); toast('Moratória decretada. Boa sorte.', 'crise', 8000); sujo(); renderTudo(); salvar(true);
      } });
  },
  'btn-abrir-acordos': function () { acordos(UI.pais || 'USA'); },
  'btn-nova-pesquisa': function () {
    var s = st(), E = window.Estado; if (!E) return;
    if (s.tesouro < 0.03) { toast('Caixa insuficiente.', 'aviso'); return; }
    E.tesouro = r1(s.tesouro - 0.03);
    var gs = Object.keys(s.populacao).map(function (k) { return s.populacao[k]; });
    var f = gs.sort(function (a, b) { return num(a.satisfacao) - num(b.satisfacao); })[0] || {};
    generico('Pesquisa qualitativa', '<p class="muted" style="margin-bottom:10px">Instituto contratado ouviu 12 mil pessoas nas 27 UFs.</p><div class="insp-kpis">' +
      kpi('Grupo mais insatisfeito', esc(f.nome || '—')) + kpi('Principal reclamação', esc(f.demanda || '—')) +
      kpi('Ótima/boa', F.int(clamp(s.aprovacao + 4, 0, 100)) + '%') + kpi('Ruim/péssima', F.int(clamp(100 - s.aprovacao - 12, 0, 100)) + '%') + '</div>');
    sujo(); renderTudo();
  },
  'btn-nova-lei': function () {
    var pauta = call('pautaDisponivel', [], toList(DB().leis));
    generico('Propor novo projeto', '<p class="muted" style="margin-bottom:10px">Projetos disponíveis para envio imediato:</p><div class="tech-list">' +
      pauta.filter(function (l) { return !l.vigente; }).map(function (l) {
        return '<div class="tech-item"><div><b>' + esc(l.nome) + '</b><small>' + esc(l.desc) + '</small></div><span class="ti-cost">' + F.int(l.custoCP) + ' CP</span><button class="btn-mini btn-mini--xs" data-lei-propor2="' + esc(l.id) + '">Enviar</button></div>';
      }).join('') + '</div>');
  },
  'btn-indicar-stf': function () {
    var J = DB().judiciario || {};
    generico('Indicação ao STF', '<p class="muted" style="margin-bottom:12px">A indicação passa por sabatina no Senado.</p><div class="op-grid">' +
      Object.keys(J.perfilIndicacao || {}).map(function (p) {
        var ef = J.perfilIndicacao[p];
        return '<button class="op-card" data-stf-perfil="' + esc(p) + '"><b>' + esc(p) + '</b><small>' + Object.keys(ef.efeitos || {}).map(function (k) { return k + ' ' + (ef.efeitos[k] > 0 ? '+' : '') + ef.efeitos[k]; }).join(' • ') + '</small></button>';
      }).join('') + '</div>');
  },
  'btn-atrito-stf': function () {
    confirmar({ title: 'Atrito institucional', danger: true, okText: 'PROSSEGUIR', text: 'Confrontar publicamente o Supremo gera apoio na base radicalizada e forte desgaste institucional.',
      onOk: function () {
        var s = st(), E = window.Estado; if (!E) return;
        E.atritoSTF = clamp(s.atritoSTF + 20, 0, 100); E.estabilidade = clamp(s.estabilidade - 10, 0, 100);
        E.indiceDemocratico = clamp(s.democracia - 8, 0, 100); E.polarizacao = clamp(s.polarizacao + 12, 0, 100);
        call('log', ['CRISE INSTITUCIONAL: ataque público ao STF eleva a tensão entre os Poderes.', 'crise'], null);
        Snd.play('bad'); toast('Atrito com o STF elevado. O país observa.', 'crise', 6000); sujo(); renderTudo();
      } });
  },
  'btn-mandato-info': function () {
    var s = st(), D = DB();
    generico('Mandato Presidencial', '<div class="insp-kpis">' + kpi('Presidente', esc(s.presidente.nome)) + kpi('Idade', F.int(s.presidente.idade)) +
      kpi('Origem', esc(s.presidente.estadoNatal || s.presidente.uf)) + kpi('Formação', esc(s.presidente.formacao)) +
      kpi('Traço', esc(((D.tracosPresidenciais || {})[s.presidente.traco] || {}).nome || s.presidente.traco)) +
      kpi('Partido', esc(s.partido.sigla) + ' • ' + F.int(num(s.partido.deputados, s.partido.cadeiras)) + ' dep.') +
      kpi('Início', 'Janeiro de 2026') + kpi('Data atual', dataExt(s.mes, s.ano)) + kpi('Turno', F.int(s.turno) + ' / 48') +
      kpi('Cenário', esc(((D.cenarios || {})[s.cenario] || {}).nome || s.cenario)) +
      kpi('Dificuldade', esc(((D.dificuldades || {})[s.dificuldade] || {}).nome || s.dificuldade)) + kpi('Semente', esc(s.seed)) + '</div>' +
      '<div class="insp-section"><h4>Vitórias alcançadas</h4><div class="mod-list">' + (s.vitorias.length ? s.vitorias.map(function (v) { return pill(((D.condicoesVitoria || {})[v] || { nome: v }).nome, 'pos'); }).join('') : '<span class="muted">Nenhuma ainda.</span>') + '</div></div>' +
      '<div class="insp-section"><h4>Conquistas</h4><div class="mod-list">' + (s.conquistas.length ? s.conquistas.map(function (c) { var x = toList(D.conquistas).filter(function (y) { return y.id === c; })[0] || { nome: c }; return pill(x.nome, 'pos'); }).join('') : '<span class="muted">Nenhuma ainda.</span>') + '</div></div>');
  },
  'btn-criar-estatal': function () {
    var s = st(), E = window.Estado; if (!E) return;
    if (s.tesouro < 12) { toast('Criar estatal exige R$ 12 bi de capitalização.', 'aviso'); return; }
    var nome = window.prompt('Nome da nova estatal:', 'Empresa Brasil de Tecnologia'); if (!nome) return;
    E.tesouro = r1(s.tesouro - 12);
    E.estatais = E.estatais || [];
    E.estatais.push({ id: 'est_' + Date.now(), nome: nome, setor: 'Novo', controlePublico: 100, lucroAnual: 0, eficiencia: 45, riscoGovernanca: 40, empregados: 800, dividendosAoTesouro: 0, desc: 'Criada durante o mandato atual.' });
    toast(nome + ' criada.', 'sucesso'); sujo(); renderTudo();
  },
  'btn-marco-legal': function () {
    var s = st(), E = window.Estado; if (!E) return;
    if (s.cp < 15) { toast('São necessários 15 CP.', 'aviso'); return; }
    s.estatais.forEach(function (x) { x.riscoGovernanca = clamp(num(x.riscoGovernanca, x.riscoGovernance) - 12, 0, 100); x.eficiencia = clamp(num(x.eficiencia) + 6, 5, 99); });
    E.capitalPolitico = s.cp - 15;
    toast('Marco legal atualizado: −12 risco, +6 eficiência.', 'sucesso'); sujo(); renderTudo();
  },
  'btn-criar-ministerio': function () {
    var nome = window.prompt('Nome do novo ministério:', 'Ministério do Empreendedorismo'); if (!nome) return;
    var E = window.Estado; if (!E) return;
    var id = 'm_' + String(nome).toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 24);
    E.gabinete = E.gabinete || {}; E.gabinete[id] = null;
    var D = DB(); if (D.esplanada && !Object.isFrozen(D.esplanada)) D.esplanada[id] = { nome: nome, icon: '🗂️', peso: 0.5 };
    E._ministeriosCustom = E._ministeriosCustom || {}; E._ministeriosCustom[id] = { nome: nome, icon: '🗂️', peso: 0.5 };
    toast(nome + ' criado. Nomeie um titular.', 'sucesso'); sujo(); renderTudo();
  },
  'btn-exportar-diario': function () {
    var txt = st().logs.map(function (l) { return '[' + (l.data || '') + '] (' + (l.categoria || '') + ') ' + (l.texto || l); }).join(NL);
    var blob = new Blob([txt], { type: 'text/plain;charset=utf-8' }), url = URL.createObjectURL(blob);
    var a = document.createElement('a'); a.href = url; a.download = 'diario-oficial-soberania2026.txt'; a.click();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    toast('Diário exportado em .txt', 'sucesso');
  },
  'btn-load-save': function () { window.SB_carregarSave(); },
  'btn-speed-pause': function () { velocidade('pause'); },
  'btn-speed-play': function () { velocidade('normal'); },
  'btn-speed-fast': function () { velocidade('fast'); }
};
function bindRouter() {
  document.addEventListener('click', function (ev) {
    var t = ev.target; if (!t || !t.closest) return;
    var cm = t.closest('[data-close-modal]');
    if (cm) { if (SB.closeModal) SB.closeModal(cm.getAttribute('data-close-modal')); else { var m = document.getElementById(cm.getAttribute('data-close-modal')); if (m) m.style.display = 'none'; } return; }
    var i;
    for (i = 0; i < ROTAS.length; i++) {
      var el = t.closest(ROTAS[i][0]);
      if (el && !el.disabled) { try { ROTAS[i][1](el, ev); } catch (e) { if (window.console) console.error('[SB rota]', e); } return; }
    }
    var btn = t.closest('button[id]');
    if (btn && BOTOES[btn.id]) { BOTOES[btn.id](); return; }
    var uf = t.closest('.uf-path');
    if (uf) { var sig = uf.getAttribute('data-uf') || String(uf.id || '').replace('BR-', ''); if (sig) { UI.uf = sig; UI.provincia = null; renderInspector(sig); Snd.play('tick'); } }
  });
  document.addEventListener('change', function (ev) {
    var t = ev.target; if (!t || !pronto()) return;
    var s = st(), E = window.Estado;
    if (t.id === 'map-filter') return renderMapa(t.value);
    if (t.id === 'chain-sort') return renderCadeias();
    if (t.id === 'partido-filtro' || t.id === 'lei-filtro') return renderCongresso();
    if (t.id === 'pais-filtro') return renderDiplomacia();
    if (t.id === 'focus-branch') return renderFocos();
    if (t.id === 'diario-filtro') return renderDiario();
    if (t.id === 'estrato-sort' && E) {
      var crit = t.value, keys = Object.keys(E.populacao || {});
      keys.sort(function (a, b) {
        var A = E.populacao[a], B = E.populacao[b];
        if (crit === 'tamanho') return num(B.popNacional) - num(A.popNacional);
        if (crit === 'satisfacao') return num(A.satisfacao) - num(B.satisfacao);
        if (crit === 'renda') return num(B.rendaAtual, B.rendaBase) - num(A.rendaAtual, A.rendaBase);
        return num(B.radicalizacao) - num(A.radicalizacao);
      });
      var novo = {}; keys.forEach(function (k) { novo[k] = E.populacao[k]; }); E.populacao = novo;
      return renderSociedade();
    }
    if (t.name === 'regime-cambio') return agir('definirRegimeCambio', [t.value]);
    if (t.name === 'bc-auto') return agir('definirAutonomiaBC', [t.value]);
    if (t.name === 'postura' && E) { s.def.posturaEstrategica = t.value; var m = t.value === 'defensiva' ? -0.1 : t.value === 'expansiva' ? 0.25 : 0; s.orc.defesa = clamp(s.orc.defesa * (1 + m), 2, 60); s.def.prontidaoGeral = clamp(num(s.def.prontidaoGeral) + (t.value === 'expansiva' ? 8 : t.value === 'defensiva' ? -6 : 0), 3, 100); toast('Postura estratégica: ' + t.value, 'info'); sujo(); return renderTudo(); }
    if (t.name === 'alerta' && E) { E.nivelAlerta = t.value; var custos = { normal: 0, vigilancia: 0.6, prontidao: 1.8, mobilizacao: 4.2 }; s.orc.defesa = clamp(s.orc.defesa + num(custos[t.value]), 2, 80); toast('Nível de alerta: ' + t.value, 'aviso'); sujo(); return renderTudo(); }
    if (t.name === 'mig' && E) { E.politicaMigratoria = t.value; if (t.value === 'aberta') { E.softPower = clamp(s.soft + 3, 0, 100); E.polarizacao = clamp(s.polarizacao + 4, 0, 100); } if (t.value === 'restritiva') { E.softPower = clamp(s.soft - 5, 0, 100); E.aprovacao = clamp(s.aprovacao + 2, 3, 98); } toast('Política migratória: ' + t.value, 'info'); sujo(); return renderTudo(); }
    if (t.name === 'seg' && E) { E.diretrizSeguranca = t.value; if (t.value === 'repressiva') { s.estados.forEach(function (e) { e.criminalidade = clamp(num(e.criminalidade) - 4, 3, 99); }); E.direitosHumanos = clamp(s.direitos - 8, 0, 100); } if (t.value === 'social') E.pobreza = clamp(s.pobreza - 0.6, 1, 65); toast('Diretriz de segurança: ' + t.value, 'info'); sujo(); return renderTudo(); }
    if (t.name === 'recruta' && E) { s.def.modeloRecrutamento = t.value; if (t.value === 'profissional') { s.def.prontidaoGeral = clamp(num(s.def.prontidaoGeral) + 6, 3, 100); s.orc.defesa = clamp(s.orc.defesa + 2, 2, 80); } if (t.value === 'massa') { s.def.efetivoTotal = num(s.def.efetivoTotal, 372000) + 90000; E.desemprego = clamp(s.desemprego - 0.5, 2.5, 30); } toast('Recrutamento: ' + t.value, 'info'); sujo(); return renderTudo(); }
    if (t.name === 'diplo' && E) { E.diretrizExterna = t.value; call('log', ['POLÍTICA EXTERNA: diretriz alterada para "' + t.value + '".', 'diplomacia'], null); toast('Diretriz externa: ' + t.value, 'info'); sujo(); return renderTudo(); }
    if (t.type === 'range') {
      var v = parseFloat(t.value);
      var mapa = { 'slider-selic': ['definirSelic', [v]], 'slider-meta-inflacao': ['definirMetaInflacao', [v]], 'slider-compulsorio': ['definirCompulsorio', [v]], 'slider-intervencao': ['definirIntervencaoCambio', [v]], 'slider-contingencia': ['definirContingenciamento', [v]], 'slider-saude': ['definirOrcamento', ['saude', v]], 'slider-educacao': ['definirOrcamento', ['educacao', v]], 'slider-seguranca': ['definirOrcamento', ['seguranca', v]], 'slider-defesa': ['definirOrcamento', ['defesa', v]] };
      if (mapa[t.id]) return agir(mapa[t.id][0], mapa[t.id][1]);
      if (t.id === 'slider-emendas' && E) { E.emendasExecucaoPct = clamp(v, 0, 100); E.emendasTransparencia = clamp(100 - v * 0.75, 0, 100); toast('Execução de emendas: ' + F.int(v) + '%', 'info', 2200); sujo(); renderTudo(); return salvar(true); }
      if (t.id === 'slider-intel' && E) { E.inteligencia = clamp(s.intel + (v - 420) * 0.02, 0, 200); E.tesouro = r1(s.tesouro - (v - 420) * 0.002); sujo(); return renderTudo(); }
      var row = t.closest('.tax-row');
      if (row) return agir('definirImposto', [row.getAttribute('data-tax'), v]);
    }
  });
  document.addEventListener('input', function (ev) {
    var t = ev.target; if (!t || !pronto()) return;
    if (t.id === 'pais-busca') return renderDiplomacia();
    if (t.id === 'diario-busca') return renderDiario();
    var lbl = { 'slider-selic': ['#lbl-selic-slider', function (v) { return F.d2(v) + '%'; }], 'slider-meta-inflacao': ['#lbl-meta-inflacao', function (v) { return F.d1(v) + '%'; }],
      'slider-compulsorio': ['#lbl-compulsorio', function (v) { return F.int(v) + '%'; }], 'slider-saude': ['#lbl-inv-saude', F.bi1], 'slider-educacao': ['#lbl-inv-educacao', F.bi1],
      'slider-seguranca': ['#lbl-orc-seguranca', function (v) { return F.bi1(v) + '/mês'; }], 'slider-defesa': ['#lbl-orc-defesa', F.bi1],
      'slider-intel': ['#lbl-orc-intel', function (v) { return F.bi1(num(v) / 100) + '/mês'; }],
      'slider-emendas': ['#lbl-emendas', function (v) { return F.int(v) + '% — liberação alta compra apoio e derruba caixa'; }],
      'slider-contingencia': ['#lbl-contingencia', function (v) { return F.int(v) + '% das despesas bloqueadas'; }] }[t.id];
    if (lbl) { var e = $(lbl[0]); if (e) e.textContent = lbl[1](parseFloat(t.value)); return; }
    if (t.id === 'slider-intervencao') { var v2 = parseInt(t.value, 10), e2 = $('#lbl-intervencao'); if (e2) e2.textContent = v2 > 0 ? 'Vendendo dólares' : v2 < 0 ? 'Comprando dólares' : 'Neutra'; return; }
    var row = t.closest ? t.closest('.tax-row') : null;
    if (row && t.type === 'range') {
      var id = row.getAttribute('data-tax'), def = (DB().impostosDefinicoes || {})[id] || {}, val = parseFloat(t.value);
      var lab = row.querySelector('.val'); if (lab) lab.textContent = F.d2(val) + (def.unidade === '%' ? '%' : ' ' + (def.unidade || ''));
      simulador(id, val);
    }
  });
}

/* ==================================================================
   21) EVENTOS DO MOTOR
================================================================== */
function bindMotor() {
  var on = function (nome, fn) { document.addEventListener('soberania:' + nome, fn); };
  on('turno', function () { sujo(); renderTudo(); });
  on('nova-campanha', function () { sujo(); renderTudo(); });
  on('carregado', function () { sujo(); renderTudo(); checarEventos(); });
  on('evento', function (e) {
    var ev = e.detail && e.detail.evento;
    if (ev && (ev.pausarJogo || ev.severidade === 'critica')) abrirEvento(ev);
    else if (ev) toast('Novo assunto na Central de Alertas: ' + (ev.titulo || ''), 'aviso', 4200);
    renderDrawers(); renderHUD();
  });
  on('conquista', function (e) { var c = e.detail && e.detail.conquista; if (c) conquista(c); });
  on('fimdejogo', function (e) { var f = e.detail && e.detail.fim; if (f) setTimeout(function () { fimDeJogo(f); }, 400); });
  on('lei', function (e) { var l = e.detail && e.detail.lei; if (l) { toast('Lei sancionada: ' + (l.nome || ''), 'sucesso', 5000); Snd.play('ok'); } });
  on('foco', function (e) { var f = e.detail && e.detail.foco; if (f) { toast('Foco concluído: ' + (f.nome || ''), 'conquista', 5000); Snd.play('win'); } });
  on('guerra', function () { toast('⚔ O Brasil está em guerra.', 'crise', 8000); Snd.play('bad'); });
  on('velocidade', function (e) { if (e.detail) velocidade(e.detail.modo); });
}

/* ==================================================================
   22) TOOLTIPS
================================================================== */
function bindTooltips() {
  var tip = document.getElementById('sb-tooltip'); if (!tip) return;
  var alvo = null;
  var pos = function (e) {
    var w = tip.offsetWidth || 220, h = tip.offsetHeight || 60, x = e.clientX + 16, y = e.clientY + 18;
    if (x + w > window.innerWidth - 10) x = e.clientX - w - 12;
    if (y + h > window.innerHeight - 10) y = e.clientY - h - 12;
    tip.style.left = Math.max(8, x) + 'px'; tip.style.top = Math.max(8, y) + 'px';
  };
  document.addEventListener('mouseover', function (e) {
    if ((SB.settings || {}).tooltips === false) return;
    var el = e.target.closest ? e.target.closest('[title]') : null;
    if (!el || el === alvo) return;
    var txt = el.getAttribute('title'); if (!txt || txt.length < 12) return;
    alvo = el; el.setAttribute('data-title', txt); el.removeAttribute('title');
    var p = txt.split(NL);
    tip.innerHTML = '<b>' + esc(p[0]) + '</b>' + p.slice(1).map(function (x) { return '<small>' + esc(x) + '</small>'; }).join('');
    tip.style.display = 'block'; pos(e);
  });
  document.addEventListener('mousemove', function (e) { if (tip.style.display === 'block') pos(e); });
  document.addEventListener('mouseout', function (e) {
    var el = e.target.closest ? e.target.closest('[data-title]') : null;
    if (el) { el.setAttribute('title', el.getAttribute('data-title')); el.removeAttribute('data-title'); }
    if (alvo && (!e.relatedTarget || !alvo.contains(e.relatedTarget))) { tip.style.display = 'none'; alvo = null; }
  });
}

/* ==================================================================
   23) ADAPTADOR MOBILE
================================================================== */
var Mobile = {
  ativo: false, nav: null, sheet: null, scrim: null, aberto: false,
  mapa: { scale: 1, tx: 0, ty: 0, alvo: null, wrap: null }, _tipT: null,
  detectar: function () { return window.matchMedia('(pointer: coarse)').matches || window.innerWidth <= 900; },
  init: function () {
    if (!this.detectar()) return;
    this.ativo = true;
    document.documentElement.classList.add('is-mobile');
    this.bottomNav(); this.moreSheet(); this.mapaTouch(); this.swipe(); this.tapTip(); this.charts(); this.orient(); this.resize();
    this.syncTab();
  },
  bottomNav: function () {
    if (document.querySelector('.mobile-bottomnav')) return;
    var nav = document.createElement('nav');
    nav.className = 'mobile-bottomnav'; nav.setAttribute('role', 'navigation'); nav.setAttribute('aria-label', 'Navegação principal');
    [{ id: 'tab-mapa', i: '🗺️', l: 'Mapa' }, { id: 'tab-economia', i: '📊', l: 'Economia' }, { id: 'tab-congresso', i: '🏛️', l: 'Congresso' },
     { id: 'tab-defesa', i: '🛡️', l: 'Defesa' }, { id: 'mais', i: '⋯', l: 'Mais' }].forEach(function (it) {
      var b = document.createElement('button');
      b.type = 'button'; b.setAttribute('data-mbn', it.id);
      b.innerHTML = '<span class="mbn-icon">' + it.i + '</span><span class="mbn-label">' + it.l + '</span>' + (it.id === 'tab-congresso' ? '<span class="mbn-badge" id="mbn-badge-eventos"></span>' : '');
      b.addEventListener('click', function () { Mobile.clicarNav(it.id); });
      nav.appendChild(b);
    });
    document.body.appendChild(nav); this.nav = nav; this.badge();
  },
  clicarNav: function (id) {
    if (id === 'mais') return this.aberto ? this.fecharSheet() : this.abrirSheet();
    this.fecharSheet();
    if (SB.trocarAba) SB.trocarAba(id);
    UI.aba = id; this.syncTab(); renderAba(true); Snd.play('tick');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },
  syncTab: function () {
    if (!this.nav) return;
    var principais = ['tab-mapa', 'tab-economia', 'tab-congresso', 'tab-defesa'];
    $$('button', this.nav).forEach(function (b) {
      var id = b.getAttribute('data-mbn');
      b.classList.toggle('active', id === UI.aba || (id === 'mais' && principais.indexOf(UI.aba) === -1));
    });
  },
  badge: function () {
    var b = document.getElementById('mbn-badge-eventos'); if (!b) return;
    var n = pronto() ? eventosPendentes().length : 0;
    b.textContent = n > 0 ? String(n) : '';
  },
  moreSheet: function () {
    if (document.querySelector('.mobile-moresheet')) return;
    var sheet = document.createElement('div');
    sheet.className = 'mobile-moresheet'; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-label', 'Mais seções');
    var grid = document.createElement('div'); grid.className = 'mobile-moresheet-grid';
    [{ id: 'tab-sociedade', i: '👥', l: 'Sociedade' }, { id: 'tab-focos', i: '🎯', l: 'Focos & Tech' }, { id: 'tab-diplo', i: '🌎', l: 'Diplomacia' },
     { id: 'tab-diario', i: '📰', l: 'Diário' }, { id: 'acao-config', i: '⚙️', l: 'Configurações' }, { id: 'acao-salvar', i: '💾', l: 'Salvar' },
     { id: 'acao-ajuda', i: '❔', l: 'Ajuda' }, { id: 'acao-reiniciar', i: '↺', l: 'Reiniciar' }].forEach(function (it) {
      var b = document.createElement('button'); b.type = 'button'; b.setAttribute('data-mbn', it.id);
      b.innerHTML = '<span class="mbn-icon">' + it.i + '</span><span>' + it.l + '</span>';
      b.addEventListener('click', function () { Mobile.clicarMore(it.id); });
      grid.appendChild(b);
    });
    sheet.appendChild(grid);
    var scrim = document.createElement('div');
    scrim.className = 'mobile-moresheet-scrim';
    scrim.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:99;opacity:0;pointer-events:none;transition:opacity .25s';
    scrim.addEventListener('click', function () { Mobile.fecharSheet(); });
    document.body.appendChild(scrim); document.body.appendChild(sheet);
    this.sheet = sheet; this.scrim = scrim;
  },
  clicarMore: function (id) {
    this.fecharSheet();
    if (id.indexOf('acao-') === 0) {
      var a = id.replace('acao-', ''), b;
      if (a === 'config') { b = document.getElementById('btn-settings'); if (b) b.click(); }
      else if (a === 'salvar') salvar(false);
      else if (a === 'ajuda') { if (SB.openModal) SB.openModal('modal-ajuda'); }
      else if (a === 'reiniciar') { b = document.getElementById('btn-reset-save'); if (b) b.click(); }
      return;
    }
    if (SB.trocarAba) SB.trocarAba(id);
    UI.aba = id; this.syncTab(); renderAba(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },
  abrirSheet: function () {
    if (!this.sheet) return;
    this.aberto = true; this.sheet.classList.add('open');
    this.scrim.style.opacity = '1'; this.scrim.style.pointerEvents = 'auto';
    var principais = ['tab-mapa', 'tab-economia', 'tab-congresso', 'tab-defesa'];
    $$('.mobile-moresheet-grid button').forEach(function (b) {
      var id = b.getAttribute('data-mbn');
      b.classList.toggle('active', id === UI.aba && principais.indexOf(id) === -1);
    });
  },
  fecharSheet: function () {
    if (!this.sheet) return;
    this.aberto = false; this.sheet.classList.remove('open');
    this.scrim.style.opacity = '0'; this.scrim.style.pointerEvents = 'none';
  },
  mapaTouch: function () {
    var wrap = document.getElementById('brazil-map-container'), svg = document.getElementById('brazil-map-svg');
    if (!wrap || !svg) return;
    this.mapa.alvo = svg; this.mapa.wrap = wrap; this.aplicar();
    var dedos = [], d0 = 0, s0 = 1, c0 = { x: 0, y: 0 }, pan = { x: 0, y: 0, tx: 0, ty: 0 }, mov = false, ultimo = 0;
    var dist = function (a, b) { return Math.hypot(a.x - b.x, a.y - b.y); };
    var cen = function (a, b) { return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
    var pts = function (e) { var r = wrap.getBoundingClientRect(); return Array.prototype.map.call(e.touches, function (t) { return { x: t.clientX - r.left, y: t.clientY - r.top }; }); };
    wrap.addEventListener('touchstart', function (e) {
      dedos = pts(e);
      if (dedos.length === 1) { mov = true; pan = { x: dedos[0].x, y: dedos[0].y, tx: Mobile.mapa.tx, ty: Mobile.mapa.ty }; }
      else if (dedos.length === 2) { mov = false; d0 = dist(dedos[0], dedos[1]); s0 = Mobile.mapa.scale; c0 = cen(dedos[0], dedos[1]); }
    }, { passive: true });
    wrap.addEventListener('touchmove', function (e) {
      e.preventDefault(); dedos = pts(e);
      if (dedos.length === 1 && mov) {
        Mobile.mapa.tx = pan.tx + (dedos[0].x - pan.x); Mobile.mapa.ty = pan.ty + (dedos[0].y - pan.y);
        Mobile.limitar(); Mobile.aplicar();
      } else if (dedos.length === 2) {
        var ca = cen(dedos[0], dedos[1]), ns = clamp(s0 * (dist(dedos[0], dedos[1]) / (d0 || 1)), 0.6, 5);
        var k = ns / Mobile.mapa.scale;
        Mobile.mapa.tx = c0.x - (c0.x - Mobile.mapa.tx) * k; Mobile.mapa.ty = c0.y - (c0.y - Mobile.mapa.ty) * k;
        Mobile.mapa.scale = ns;
        Mobile.mapa.tx += ca.x - c0.x; Mobile.mapa.ty += ca.y - c0.y; c0 = ca;
        Mobile.limitar(); Mobile.aplicar();
      }
    }, { passive: false });
    var fim = function (e) {
      if (!e.touches.length) { mov = false; dedos = []; }
      else if (e.touches.length === 1) { dedos = pts(e); mov = true; pan = { x: dedos[0].x, y: dedos[0].y, tx: Mobile.mapa.tx, ty: Mobile.mapa.ty }; }
    };
    wrap.addEventListener('touchend', function (e) {
      fim(e);
      var agora = Date.now();
      if (agora - ultimo < 320 && e.changedTouches.length === 1) {
        var r = wrap.getBoundingClientRect(), t = e.changedTouches[0];
        Mobile.zoom(t.clientX - r.left, t.clientY - r.top, Mobile.mapa.scale > 2 ? 1 : 2.2);
        e.preventDefault();
      }
      ultimo = agora;
    }, { passive: false });
    wrap.addEventListener('touchcancel', fim, { passive: true });
  },
  limitar: function () {
    var w = this.mapa.wrap.clientWidth, h = this.mapa.wrap.clientHeight, lim = 200 * this.mapa.scale;
    this.mapa.tx = clamp(this.mapa.tx, -w * this.mapa.scale + lim, w - lim);
    this.mapa.ty = clamp(this.mapa.ty, -h * this.mapa.scale + lim, h - lim);
  },
  aplicar: function () {
    if (!this.mapa.alvo) return;
    this.mapa.alvo.style.transform = 'translate(' + this.mapa.tx + 'px, ' + this.mapa.ty + 'px) scale(' + this.mapa.scale + ')';
    this.mapa.alvo.style.transformOrigin = '0 0';
  },
  zoom: function (cx, cy, ns) {
    var k = ns / this.mapa.scale;
    this.mapa.tx = cx - (cx - this.mapa.tx) * k; this.mapa.ty = cy - (cy - this.mapa.ty) * k;
    this.mapa.scale = ns; this.limitar(); this.aplicar();
  },
  reset: function () { this.mapa.scale = 1; this.mapa.tx = 0; this.mapa.ty = 0; this.aplicar(); },
  swipe: function () {
    var y0 = 0, on = false, alvo = null, TH = 110;
    document.addEventListener('touchstart', function (e) {
      var m = e.target.closest ? e.target.closest('.modal-card, .evento-card') : null; if (!m) return;
      var body = m.querySelector('.modal-body, .evento-body');
      if (body && body.contains(e.target) && body.scrollTop > 0) return;
      on = true; alvo = m; y0 = e.touches[0].clientY; alvo.style.transition = 'transform .08s linear';
    }, { passive: true });
    document.addEventListener('touchmove', function (e) {
      if (!on || !alvo) return;
      var dy = e.touches[0].clientY - y0;
      if (dy < 0) { alvo.style.transform = ''; return; }
      alvo.style.transform = 'translateY(' + dy + 'px)'; alvo.style.opacity = String(clamp(1 - dy / 400, 0.3, 1));
    }, { passive: true });
    var end = function (e) {
      if (!on || !alvo) return;
      var dy = e.changedTouches[0].clientY - y0;
      alvo.style.transition = ''; alvo.style.transform = ''; alvo.style.opacity = '';
      if (dy > TH) {
        var ov = alvo.closest('.modal-overlay') || document.getElementById('modal-evento');
        if (ov) { if (ov.id === 'modal-evento') fecharEvento(); else if (SB.closeModal) SB.closeModal(ov.id); }
      }
      on = false; alvo = null;
    };
    document.addEventListener('touchend', end, { passive: true });
    document.addEventListener('touchcancel', end, { passive: true });
  },
  tapTip: function () {
    var tip = document.getElementById('sb-tooltip'); if (!tip) return;
    var atual = null;
    document.addEventListener('touchstart', function (e) {
      var el = e.target.closest ? e.target.closest('[title], [data-title]') : null;
      if (!el) { if (atual) { tip.style.display = 'none'; atual = null; } return; }
      var txt = el.getAttribute('title') || el.getAttribute('data-title');
      if (!txt || txt.length < 8) return;
      e.preventDefault(); atual = el;
      if (el.hasAttribute('title')) { el.setAttribute('data-title', txt); el.removeAttribute('title'); }
      var p = txt.split(NL);
      tip.innerHTML = '<b>' + esc(p[0]) + '</b>' + p.slice(1).map(function (x) { return '<small>' + esc(x) + '</small>'; }).join('');
      tip.style.display = 'block';
      var t = e.touches[0], w = tip.offsetWidth || 220, h = tip.offsetHeight || 60;
      var x = clamp(t.clientX - w / 2, 8, window.innerWidth - w - 8), y = t.clientY + 24;
      if (y + h > window.innerHeight - 8) y = t.clientY - h - 16;
      tip.style.left = x + 'px'; tip.style.top = y + 'px';
      clearTimeout(Mobile._tipT);
      Mobile._tipT = setTimeout(function () { tip.style.display = 'none'; atual = null; }, 2500);
    }, { passive: false });
  },
  charts: function () {
    var orig = Chart.linha;
    Chart.linha = function (cv, series, o) {
      if (!Mobile.ativo) return orig.call(this, cv, series, o);
      var MAX = 24;
      var red = series.map(function (s) {
        var d = s.dados || []; if (d.length <= MAX) return s;
        var passo = d.length / MAX, am = [];
        for (var i = 0; i < MAX; i++) am.push(d[Math.floor(i * passo)]);
        am.push(d[d.length - 1]);
        return Object.assign({}, s, { dados: am });
      });
      return orig.call(this, cv, red, o);
    };
  },
  orient: function () {
    window.addEventListener('orientationchange', function () {
      if (!pronto()) return;
      setTimeout(function () {
        renderGraficos();
        if (UI.aba === 'tab-congresso') plenario();
        if (UI.aba === 'tab-mapa') { renderMapa(); Mobile.reset(); }
      }, 250);
    });
  },
  resize: function () {
    var t = null;
    window.addEventListener('resize', function () {
      clearTimeout(t);
      t = setTimeout(function () {
        var m = Mobile.detectar();
        if (!m && Mobile.ativo) {
          Mobile.ativo = false; document.documentElement.classList.remove('is-mobile');
          if (Mobile.nav) Mobile.nav.style.display = 'none';
          if (Mobile.sheet) Mobile.sheet.style.display = 'none';
        } else if (m && !Mobile.ativo) {
          if (Mobile.nav) Mobile.nav.style.display = '';
          if (Mobile.sheet) Mobile.sheet.style.display = '';
          Mobile.init();
        }
        if (Mobile.ativo) Mobile.limitar();
      }, 300);
    });
  },
  syncBadge: function () { if (this.ativo) this.badge(); }
};
window.SoberaniaMobile = Mobile;

/* ==================================================================
   24) BOOT
================================================================== */
function boot() {
  if (UI.boot) return;
  UI.boot = true;
  bindRouter(); bindMotor(); bindTooltips(); Snd.init();
  var bn = document.getElementById('btn-next-turn');
  if (bn && !bn.__sb) { bn.__sb = true; bn.addEventListener('click', function (e) { e.stopImmediatePropagation(); avancar(); }); }
  var bl = document.getElementById('btn-load-save');
  if (bl && call('haSave', [], false)) {
    var info = call('infoSave', [], null);
    bl.style.display = '';
    bl.textContent = info ? ('CONTINUAR MANDATO — ' + (info.data || '') + ' (turno ' + (info.turno || '?') + ')') : 'CONTINUAR MANDATO SALVO';
  }
  var vel = (SB.settings || {}).velocidade, ids = ['btn-speed-pause', 'btn-speed-play', 'btn-speed-fast'];
  if (ids[vel]) { var b = document.getElementById(ids[vel]); if (b) b.click(); }
  if (pronto()) { sujo(); renderTudo(); }
  var tr = null;
  window.addEventListener('resize', function () {
    clearTimeout(tr);
    tr = setTimeout(function () { if (pronto()) { renderGraficos(); plenario(); } }, 220);
  });
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && String(e.key).toLowerCase() === 's') { e.preventDefault(); salvar(false); }
  });
  window.addEventListener('beforeunload', function () {
    if (pronto() && !st().regras.ironman) { try { M().salvar(true); } catch (e) {} }
  });
  Mobile.init();
  if (window.console && console.info) {
    console.info('%c[SOBERANIA 2026] ui.js v9.0 carregado ✔', 'color:#ffdf00;font-weight:bold');
    console.info('%cSoberaniaUI • SoberaniaMobile • SoberaniaRender • Motor.debug', 'color:#8b9bb4');
  }
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

window.SoberaniaRender = {
  tudo: renderTudo, hud: renderHUD, mapa: renderMapa, inspetor: renderInspector, economia: renderEconomia,
  sociedade: renderSociedade, congresso: renderCongresso, focos: renderFocos, defesa: renderDefesa,
  diplomacia: renderDiplomacia, diario: renderDiario, graficos: renderGraficos, turno: avancar,
  abrirEvento: abrirEvento, abrirKPI: abrirKPI, abrirFimDeJogo: fimDeJogo, Chart: Chart, UI: UI, st: st, Snd: Snd
};
})();
