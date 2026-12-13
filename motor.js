```javascript //
// =====================================================================
//  SOBERANIA 2026 — MOTOR DETERMINÍSTICO & SIMULAÇÃO ESTRATÉGICA  v3.0
// ---------------------------------------------------------------------
//  Arquitetura:
//    window.Estado  -> estado mutável único da campanha (fonte da verdade)
//    window.Motor   -> API pública (turno, fases, ações, telemetria, save)
//    window.SB_DATA -> catálogo estático vindo de dados.js (nunca mutado)
//
//  Regras de engenharia deste arquivo:
//    1. NENHUMA chamada a Math.random(): tudo passa por Motor.rnd(),
//       um PRNG (mulberry32) com estado persistido no save. Mesma
//       semente + mesmas decisões = mesma campanha (replay total).
//    2. O motor é TOLERANTE A VERSÕES: o normalizador `adaptarBanco()`
//       aceita dados.js em formato de mapa {id:{...}} (v2/v3) OU em
//       lista [{id,...}] (v1), e devolve sempre os dois formatos.
//    3. Toda fase do turno é pura e idempotente na ordem executada.
//    4. Nenhum acesso ao DOM. A comunicação com ui.js é feita por
//       CustomEvents: 'soberania:turno', 'soberania:nova-campanha',
//       'soberania:evento', 'soberania:fimdejogo', 'soberania:log'.
//    5. Unidades: R$ bilhões, população em milhões, energia em TWh/mês.
// =====================================================================

(function () {
  'use strict';

  /* ===================================================================
     0) UTILITÁRIOS LOCAIS
  =================================================================== */
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const r1 = v => Math.round((v || 0) * 10) / 10;
  const r2 = v => Math.round((v || 0) * 100) / 100;
  const rInt = v => Math.round(v || 0);
  const soma = (arr, fn) => arr.reduce((a, x) => a + (fn ? fn(x) : x), 0);
  const cloneProfundo = o => (typeof structuredClone === 'function' ? structuredClone(o) : JSON.parse(JSON.stringify(o)));
  const tem = (obj, k) => Object.prototype.hasOwnProperty.call(obj || {}, k);
  const chaves = o => Object.keys(o || {});

  /** Converte mapa {id:{}} em lista [{id,...}] */
  function mapaParaLista(fonte) {
    if (Array.isArray(fonte)) return fonte.map((x, i) => (x && x.id ? x : Object.assign({ id: 'item_' + i }, x)));
    return chaves(fonte || {}).map(k => Object.assign({ id: k }, fonte[k]));
  }
  /** Converte lista [{id}] em mapa {id:{}} */
  function listaParaMapa(fonte) {
    if (!Array.isArray(fonte)) return fonte || {};
    const out = {};
    fonte.forEach((x, i) => { out[(x && x.id) || 'item_' + i] = x; });
    return out;
  }

  /* ===================================================================
     1) ADAPTADOR DE BANCO — compatível com dados.js v1/v2/v3
  =================================================================== */
  function adaptarBanco() {
    const bruto =
      (window.SOBERANIA_DB && window.SOBERANIA_DB.DADOS_BRASIL) ||
      window.DADOS_BRASIL ||
      null;

    if (!bruto) {
      // Fallback mínimo para o motor nunca quebrar a página
      return {
        ok: false,
        CONST: { TURNOS_MANDATO: 48, SAVE_VERSION: 3 },
        economiaInicial: { tesouroNacional: 150, dividaPublica: 5800, pib: 7600, inflacao: 4.5, selic: 11.25, desemprego: 7.8, cambio: 5.5, riscoPais: 250, reservasInternacionais: 355, capitalPolitico: 100, aprovacao: 52, impostos: { consumo: 26, renda: 22, corporativo: 25, importacao: 12 }, orcamento: { saude: 18, educacao: 15, infraestrutura: 8.5, defesa: 9.5, seguranca: 5.5, ciencia: 4, social: 42 } },
        mercadorias: [], mercadoriasMapa: {}, metodosProducao: { energia: [], industria: [], agro: [] }, terrenos: {},
        estados: [], populacao: [], populacaoMapa: {}, congresso: { deputados: 513, senadores: 81, bancadas: [] },
        ministerios: [], candidatosMinistros: [], leis: [], focosNacionais: [], tecnologias: [], eventos: [],
        defesaInicial: null, paises: [], operacoesAbin: [], tuning: {}, cenarios: {}, dificuldades: {},
        formacoesPresidenciais: {}, tracosPresidenciais: {}, conquistas: {}, recursosNaturais: {}, construcoes: {},
        megaprojetos: {}, doutrinasAvancadas: {}, equipamentosMilitares: {}, industriaDefesa: {}, missoesMilitares: [],
        faccoes: [], movimentosSociais: [], programasSociais: [], campanhasComunicacao: [], acoesSeguranca: [],
        paisesDetalhados: [], blocos: [], acordosTemplate: [], operacoesEspionagem: [], crisesInternacionais: [],
        estatais: [], esplanada: [], impostosDefinicoes: [], receitasRubricas: [], despesasRubricas: [],
        commodities: [], desastresNaturais: [], condicoesVitoria: {}, condicoesDerrota: {}, telemetria: { limiares: {} },
        modificadoresUF: {}, narrativas: [], demandasEstratos: {}, judiciario: null, industriaDefesaLista: [],
        manchetesTemplates: {}, geradorNomes: { primeiros: ['João'], sobrenomes: ['Silva'], prefixosTitular: ['Dr.'] },
        bancadasTematicas: [], partidos: [], instrumentosArticulacao: [], riscosInstitucionais: {},
        brutos: bruto
      };
    }

    const eco = bruto.economiaInicial || {};
    const impostosIni = eco.impostos || {};
    const SB_DATA = window.SB_DATA || (window.SOBERANIA_DB && window.SOBERANIA_DB.SB_DATA) || null;

    const db = {
      ok: true,
      SB_DATA: SB_DATA,
      CONST: bruto.CONST || window.CONST || { TURNOS_MANDATO: 48, SAVE_VERSION: 3 },
      brutos: bruto,

      economiaInicial: eco,
      tuning: bruto.tuning || {},
      terrenos: bruto.terrenos || {},
      recursosNaturais: bruto.recursosNaturais || {},
      modificadoresUF: bruto.modificadoresUF || {},

      // --- coleções duplo-formato ---
      mercadoriasMapa: listaParaMapa(bruto.mercadorias),
      mercadorias: mapaParaLista(bruto.mercadorias),

      metodosProducao: {
        energia: mapaParaLista((bruto.metodosProducao || {}).energia),
        industria: mapaParaLista((bruto.metodosProducao || {}).industria),
        agro: mapaParaLista((bruto.metodosProducao || {}).agro),
        extrativa: mapaParaLista((bruto.metodosProducao || {}).extrativa),
        servicos: mapaParaLista((bruto.metodosProducao || {}).servicos),
        defesa: mapaParaLista((bruto.metodosProducao || {}).defesa)
      },
      metodosProducaoMapa: bruto.metodosProducao || {},

      estados: Array.isArray(bruto.estados) ? bruto.estados : Object.values(bruto.estados || {}),

      populacaoMapa: listaParaMapa(bruto.populacao),
      populacao: mapaParaLista(bruto.populacao),
      demandasEstratos: bruto.demandasEstratos || {},

      congresso: bruto.congresso || { deputados: 513, senadores: 81, bancadas: {} },
      bancadas: mapaParaLista((bruto.congresso || {}).bancadas),
      bancadasTematicas: mapaParaLista(bruto.bancadasTematicas || (bruto.congresso || {}).bancadasTematicas),
      partidos: mapaParaLista(bruto.partidos),
      partidosMapa: listaParaMapa(bruto.partidos),
      instrumentosArticulacao: mapaParaLista(bruto.instrumentosArticulacao || (bruto.congresso || {}).instrumentosArticulacao),
      riscosInstitucionais: (bruto.congresso || {}).riscosInstitucionais || bruto.riscosInstitucionais || {},

      // ministérios: aceita array de strings (v3), array de objetos (v1) ou mapa (esplanada)
      ministerios: (function () {
        const raw = bruto.ministerios;
        let lista = [];
        if (Array.isArray(raw)) lista = raw.map(m => (typeof m === 'string' ? { id: m, nome: m, atual: null } : m));
        else lista = mapaParaLista(raw);
        const espl = mapaParaLista(bruto.esplanada);
        espl.forEach(e => { if (!lista.some(l => l.id === e.id)) lista.push(Object.assign({ atual: null }, e)); });
        return lista;
      })(),
      esplanada: listaParaMapa(bruto.esplanada) || {},
      candidatosMinistros: mapaParaLista(bruto.candidatosMinistros),

      leis: mapaParaLista(bruto.leis),
      leisMapa: listaParaMapa(bruto.leis),
      focosNacionais: mapaParaLista(bruto.focosNacionais),
      focosMapa: listaParaMapa(bruto.focosNacionais),
      tecnologias: mapaParaLista(bruto.tecnologias),
      tecnologiasMapa: listaParaMapa(bruto.tecnologias),
      construcoes: mapaParaLista(bruto.construcoes),
      construcoesMapa: listaParaMapa(bruto.construcoes),
      megaprojetos: mapaParaLista(bruto.megaprojetos),
      conquistas: mapaParaLista(bruto.conquistas),
      conquistasMapa: listaParaMapa(bruto.conquistas),

      eventos: mapaParaLista(bruto.eventos),
      eventosMapa: listaParaMapa(bruto.eventos),
      desastresNaturais: mapaParaLista(bruto.desastresNaturais),
      manchetesTemplates: bruto.manchetesTemplates || {},
      geradorNomes: bruto.geradorNomes || { primeiros: ['João'], sobrenomes: ['Silva'], prefixosTitular: ['Dr.'] },
      narrativas: mapaParaLista(bruto.narrativas),

      defesaInicial: bruto.defesaInicial || {},
      doutrinasAvancadas: mapaParaLista(bruto.doutrinasAvancadas),
      equipamentosMilitares: mapaParaLista(bruto.equipamentosMilitares),
      industriaDefesa: mapaParaLista(bruto.industriaDefesa),
      missoesMilitares: mapaParaLista(bruto.missoesMilitares),
      faccoes: mapaParaLista(bruto.faccoes),

      paises: mapaParaLista(bruto.paises),
      paisesDetalhados: mapaParaLista(bruto.paisesDetalhados),
      blocos: mapaParaLista(bruto.blocos),
      acordosTemplate: mapaParaLista(bruto.acordosTemplate),
      operacoesAbin: mapaParaLista(bruto.operacoesAbin),
      operacoesEspionagem: mapaParaLista(bruto.operacoesEspionagem),
      crisesInternacionais: mapaParaLista(bruto.crisesInternacionais),

      programasSociais: mapaParaLista(bruto.programaSociais || bruto.programasSociais),
      campanhasComunicacao: mapaParaLista(bruto.campanhasComunicacao),
      acoesSeguranca: mapaParaLista(bruto.acoesSeguranca),
      movimentosSociais: mapaParaLista(bruto.movimentosSociais),

      estatais: mapaParaLista(bruto.estatais),
      judiciario: bruto.judiciario || null,
      impostosDefinicoes: mapaParaLista(bruto.impostosDefinicoes),
      impostosMapa: listaParaMapa(bruto.impostosDefinicoes),
      receitasRubricas: mapaParaLista(bruto.receitasRubricas),
      despesasRubricas: mapaParaLista(bruto.despesasRubricas),
      commodities: mapaParaLista(bruto.commodities),
      condicoesVitoria: bruto.condicoesVitoria || {},
      condicoesDerrota: bruto.condicoesDerrota || {},
      telemetria: bruto.telemetria || { limiares: {} },
      cenarios: bruto.cenarios || {},
      dificuldades: bruto.dificuldades || {},
      formacoesPresidenciais: bruto.formacoesPresidenciais || {},
      tracosPresidenciais: bruto.tracosPresidenciais || {}
    };

    return db;
  }

  const DB = adaptarBanco();

  /* ===================================================================
     2) CALIBRAÇÃO FISCAL
         As rubricas de dados.js somam R$ 196 bi de receita e R$ 187 bi
         de despesa primária no baseline. O fator CAL_DESPESA calibra o
         conjunto para reproduzir o boletim de posse do index.html:
           receita 196 | primário −12 | juros ~44 | nominal −56
  =================================================================== */
  const CAL = Object.freeze({
    RECEITA_BASE_PIB: 7600,
    CAL_DESPESA: 208 / 187,      // 1.1123
    JUROS_BASE: 44.0,
    PREVIDENCIA_BASE: 68.0,
    PESSOAL_BASE: 32.0,
    TRANSFERENCIAS_BASE: 18.0,
    OUTRAS_BASE: 24.0,
    SAUDE_BASE: 21.0,
    EDUCACAO_BASE: 15.0,
    INVESTIMENTO_BASE: 7.0,
    DEFESA_BASE: 9.0,
    SOCIAL_BASE: 17.0,
    // âncoras do orçamento herdadas de dados.js
    ANC_SAUDE: 18.0, ANC_EDUCACAO: 15.0, ANC_INFRA: 8.5, ANC_DEFESA: 9.5,
    ANC_SOCIAL: 42.0, ANC_SEGURANCA: 5.5, ANC_CIENCIA: 4.0
  });

  /* ===================================================================
     3) ESTADO PADRÃO (schema v3)
  =================================================================== */
  function novoEstado() {
    const eco = DB.economiaInicial;
    return {
      versao: 3,
      seed: 'SB2026',
      rngState: 0x2f6e2b1,

      mes: 1, ano: 2026, turno: 1,
      fase: 'mandato',           // mandato | campanha | encerrado
      velocidade: 'normal',
      cenario: 'posse2026',
      dificuldade: 'realista',
      regras: { ironman: false, guerras: true, impeachment: true, desastres: true, eleicoes: true },

      /* --- Macroeconomia & Tripé --- */
      tesouro: eco.tesouroNacional != null ? eco.tesouroNacional : 150.0,
      divida: eco.dividaPublica != null ? eco.dividaPublica : 5800.0,
      pib: eco.pib || 7600.0,
      crescimentoPib: 2.1,
      inflacao: eco.inflacao != null ? eco.inflacao : 4.5,
      inflacaoAlimentos: 6.2,
      inflacaoServicos: 4.8,
      inflacaoAdministrados: 3.9,
      selic: eco.selic != null ? eco.selic : 11.25,
      selicDefinidaPeloJogador: false,
      metaInflacao: eco.metaInflacao || 3.0,
      compulsorio: eco.compulsorio != null ? eco.compulsorio : 18,
      intervencaoCambio: 0,
      regimeCambio: eco.regimeCambio || 'flutuante',
      autonomiaBC: eco.autonomiaBC || 'plena',
      credibilidadeBC: eco.credibilidadeBC || 62,
      desemprego: eco.desemprego != null ? eco.desemprego : 7.8,
      cambio: eco.cambio != null ? eco.cambio : 5.50,
      riscoPais: eco.riscoPais != null ? eco.riscoPais : 250,
      reservas: eco.reservasInternacionais != null ? eco.reservasInternacionais : 355.0,
      juroReal: 6.5,
      m2: eco.m2 || 4900,
      creditoPib: eco.creditoPibPct || 56,
      inadimplencia: eco.inadimplencia || 4.1,
      expectativaInflacao: eco.expectativasInflacao || 4.9,
      receitaMensal: 0,
      despesaMensal: 0,
      jurosDividaMensal: 0,
      resultadoPrimario: -12,
      resultadoNominal: -56,
      contingenciamentoPct: 0,
      mesesCaixaNegativo: 0,
      rating: { sp: 'BB', moodys: 'Ba1', fitch: 'BB', outlook: 'estável', indice: 8 },
      eci: eco.eci || 0.42,
      exportacoes: eco.exportacoesMes || 28,
      importacoes: eco.importacoesMes || 22,
      saldoComercial: 6,
      transacoesCorrentes: eco.transacoesCorrentes || -1.2,
      investimentoEstrangeiro: 6.5,
      fiscal: { receitas: {}, despesas: {}, primario: -12, nominal: -56 },

      /* --- Tributação --- */
      impostos: {
        consumo: (eco.impostos || {}).consumo != null ? eco.impostos.consumo : 26,
        renda: (eco.impostos || {}).renda != null ? eco.impostos.renda : 22,
        corporativo: (eco.impostos || {}).corporativo != null ? eco.impostos.corporativo : 25,
        importacao: (eco.impostos || {}).importacao != null ? eco.impostos.importacao : 12
      },
      impostoDetalhado: {
        irpf: 27.5, irpj: 34, consumo: 26.5, ipi: 8, export: 0,
        combustivel: 0.34, dividendos: 0, fortunas: 0, carbono: 0, digital: 0
      },
      cargaTributaria: eco.cargaTributaria || 32.4,
      complexidadeTributaria: eco.complexidadeTributaria || 74,

      orcamento: Object.assign(
        { saude: 18.0, educacao: 15.0, infraestrutura: 8.5, defesa: 9.5, seguranca: 5.5, ciencia: 4.0, social: 42.0 },
        cloneProfundo(eco.orcamento || {})
      ),

      /* --- Política & Institucional --- */
      aprovacao: eco.aprovacao != null ? eco.aprovacao : 52.0,
      capitalPolitico: eco.capitalPolitico != null ? eco.capitalPolitico : 100,
      cpPorMes: 12,
      congressoApoio: 48.0,
      fidelidadeBase: 61,
      desgastePolitico: 0,
      riscoCPI: 5,
      riscoImpeachment: 3,
      cpiAtiva: null,
      estabilidade: 62,
      indiceDemocratico: 72,
      polarizacao: 58,
      temperaturaInstitucional: 25,
      atritoSTF: 28,
      apoioMilitar: 64,
      apoioMercado: 57,
      riscoEscandalo: 12,
      escandalosAtivos: 0,
      emendasVolume: eco.emendasVolume || 4.2,
      emendasExecucaoPct: eco.emendasExecucaoPct != null ? eco.emendasExecucaoPct : 68,
      emendasTransparencia: eco.emendasTransparencia || 46,

      /* --- Diplomacia / soft power --- */
      softPower: 54,
      reputacao: 61,
      influenciaRegional: 72,
      confiancaMercados: 48,
      autonomiaEstrategica: 57,
      sancoesSofridas: 0,
      diretrizExterna: 'multilateral',

      /* --- Sociedade --- */
      populacaoTotal: 212.6,
      idh: 0.760,
      gini: 0.518,
      pobreza: 24.1,
      extremaPobreza: 5.2,
      insegurancaAlimentar: 21,
      coesaoSocial: 48,
      felicidade: 6.4,
      natalidade: 13.4,
      mortalidade: 6.7,
      expectativaVida: 76.4,
      informalidade: 39.2,
      qualificacaoMedia: 48,
      ideb: 5.2,
      alfabetizacao: 93.4,
      evasaoEscolar: 7.1,
      filaCirurgias: 1.4,
      leitosPorMil: 1.9,
      coberturaAtencaoBasica: 72,
      sensacaoSeguranca: 38,
      homicidios100mil: 20.3,
      populacaoCarceraria: 832,
      letalidadePolicial: 6.1,
      superlotacaoPrisional: 148,
      desmatamentoKm2: 11200,
      poluicao: 52,
      confiancaInstituicoes: { forcasArmadas: 62, stf: 34, congresso: 26, imprensa: 41, presidencia: 49 },

      /* --- Cadeias e métodos --- */
      mercadorias: [],
      metodosAtivos: { energia: 'hidro_termo', industria: 'manufatura_padrao', agro: 'agro_extensivo', extrativa: 'convencional', servicos: 'tradicional', defesa: 'importada' },

      /* --- Pesquisa, focos, obras --- */
      pontosPesquisa: eco.pontosPesquisa != null ? eco.pontosPesquisa : 60,
      pesquisaPorMes: eco.pesquisaPorMes || 6,
      slotsPesquisa: eco.slotsPesquisa || 3,
      slotsPesquisaMax: eco.slotsPesquisaMax || 5,
      pesquisasAtivas: [],
      pesquisaAtual: null,          // retrocompatibilidade
      progressoPesquisa: 0,
      tecnologiasDesbloqueadas: [],
      focoAtual: null,
      turnosFocoRestantes: 0,
      focoProgresso: 0,
      focosConcluidos: [],
      focosAtivos: [],
      megaprojetos: [],
      obras: { fila: [], andamento: [], concluidas: [] },
      modificadores: [],

      /* --- Leis --- */
      leisAtivas: [],
      leisTramitando: [],
      leisRejeitadas: [],
      leisVetadas: [],
      mpsAtivas: [],

      /* --- Gabinete --- */
      gabinete: {},

      /* --- Defesa --- */
      defesa: null,
      inteligencia: eco.inteligencia != null ? eco.inteligencia : 20,
      inteligenciaPorMes: eco.inteligenciaPorMes || 2,
      operacoesAtivasAbin: [],
      operacoesEspionagem: [],
      missoesAtivas: [],
      producaoMilitar: [],
      guerra: null,
      nivelAlerta: 'normal',

      /* --- Entidades clonadas --- */
      presidente: null,
      partido: null,
      ideologia: { econ: 0, soc: 0, ext: 0 },
      formacao: 'economista',
      traco: 'negociador',
      estados: [],
      populacao: {},
      congresso: null,
      paises: [],
      blocos: [],
      faccoes: [],
      movimentos: [],
      estatais: [],
      acordos: [],
      crises: [],
      narrativaAtiva: [],
      programasAtivos: [],

      /* --- Saída de dados para a UI --- */
      causalMap: {},
      alertasPreditivos: [],
      projecoes: {},
      eventosAtivos: [],
      eventosPendentes: [],
      eventosOcorridos: [],
      cooldownEventos: {},
      manchetes: [],
      logs: [],
      historico: {
        pib: [], inflacao: [], desemprego: [], divida: [], cambio: [], aprovacao: [],
        caixa: [], selic: [], riscoPais: [], crescimento: [], apoioCongresso: [], prontidao: []
      },
      campanha: { turnos: 0, leisAprovadas: 0, leisTravadas: 0, crisesSuperadas: 0, focosConcluidos: 0, obrasEntregues: 0, escandalos: 0, guerras: 0, conquistas: 0 },
      conquistas: [],
      fimDeJogo: null,
      vitorias: []
    };
  }

  /* ===================================================================
     4) window.Estado — singleton público
  =================================================================== */
  window.Estado = novoEstado();

  /* ===================================================================
     5) MOTOR
  =================================================================== */
  const Motor = {

    VERSAO: '3.0.0',
    DB: DB,
    CAL: CAL,
    SAVE_KEY: (window.SB && window.SB.STORAGE_KEY) || 'soberania2026_save_v1',

    get E() { return window.Estado; },

    /* -----------------------------------------------------------------
       5.1 — PRNG DETERMINÍSTICO (mulberry32 com estado persistido)
    ----------------------------------------------------------------- */
    _seedNum(seed) {
      let h = 2166136261 >>> 0;
      const s = String(seed || 'SB2026');
      for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
      return (h >>> 0) || 1;
    },
    rnd() {
      const E = window.Estado;
      let t = (E.rngState += 0x6d2b79f5) >>> 0;
      E.rngState = t >>> 0;
      let x = Math.imul(t ^ (t >>> 15), 1 | t);
      x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    },
    rndInt(min, max) { return Math.floor(this.rnd() * (max - min + 1)) + min; },
    chance(p) { return this.rnd() < (p || 0); },
    escolher(lista) {
      if (!lista || !lista.length) return null;
      return lista[Math.floor(this.rnd() * lista.length)];
    },
    escolherPonderado(lista, pesoFn) {
      if (!lista || !lista.length) return null;
      const pesos = lista.map(x => Math.max(0, pesoFn ? pesoFn(x) : (x.prob || x.peso || 1)));
      const total = soma(pesos);
      if (total <= 0) return this.escolher(lista);
      let alvo = this.rnd() * total;
      for (let i = 0; i < lista.length; i++) { alvo -= pesos[i]; if (alvo <= 0) return lista[i]; }
      return lista[lista.length - 1];
    },

    /* -----------------------------------------------------------------
       5.2 — LOG / EVENTOS DE UI
    ----------------------------------------------------------------- */
    log(msg, categoria) {
      const E = window.Estado;
      E.logs.unshift({
        turno: E.turno, mes: E.mes, ano: E.ano,
        data: this.dataExtenso(), texto: String(msg),
        categoria: categoria || 'geral', id: 'L' + E.turno + '_' + E.logs.length
      });
      if (E.logs.length > 600) E.logs.length = 600;
      this.emitir('soberania:log', { msg: msg, categoria: categoria || 'geral' });
    },
    logSimples(msg) { // compatibilidade com logs em string pura
      const E = window.Estado;
      E.logs.unshift({ turno: E.turno, mes: E.mes, ano: E.ano, data: this.dataExtenso(), texto: String(msg), categoria: 'geral', id: 'L' + E.turno + '_' + E.logs.length });
    },
    emitir(tipo, detalhe) {
      try { document.dispatchEvent(new CustomEvent(tipo, { detail: detalhe || {} })); } catch (e) { /* ambiente sem DOM */ }
    },
    dataExtenso() {
      const E = window.Estado;
      const meses = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
      return meses[(E.mes - 1 + 12) % 12] + ' de ' + E.ano;
    },
    nomeUF(uf) { const e = this.estadoPorUF(uf); return e ? e.nome : uf; },
    estadoPorUF(uf) {
      const E = window.Estado;
      const alvo = String(uf || '').toUpperCase();
      return E.estados.filter(e => e.uf === alvo)[0] || null;
    },
    provinciaPorId(id) {
      const E = window.Estado;
      for (let i = 0; i < E.estados.length; i++) {
        const lista = E.estados[i].provincias || [];
        for (let j = 0; j < lista.length; j++) if (lista[j].id === id) return { estado: E.estados[i], provincia: lista[j] };
      }
      return null;
    },

    /* =================================================================
       6) INICIALIZAÇÃO DO MANDATO
    ================================================================= */
    iniciar(dadosJogador) {
      const E = novoEstado();
      window.Estado = E;
      const perfil = dadosJogador || {};
      const camp = perfil.campanha || {};

      E.seed = camp.seed || 'SB2026';
      E.rngState = this._seedNum(E.seed);
      E.cenario = camp.cenario || 'posse2026';
      E.dificuldade = camp.dificuldade || 'realista';
      E.regras = {
        ironman: !!camp.ironman,
        guerras: camp.guerra !== false,
        impeachment: camp.impeach !== false,
        desastres: camp.desastres !== false,
        eleicoes: camp.eleicoes !== false
      };

      /* ---- Presidente / Partido / Ideologia ---- */
      const pres = perfil.presidente || {};
      E.presidente = {
        nome: pres.nome || 'Presidente do Brasil',
        idade: pres.idade || 44,
        estadoCivil: pres.estadoCivil || 'Casado(a)',
        estadoNatal: pres.uf || pres.estadoNatal || 'DF',
        vice: pres.vice || '',
        genero: pres.genero || 'M',
        traco: pres.traco || 'negociador',
        formacao: pres.formacao || pres.bg || 'economista',
        vivo: true
      };
      E.formacao = E.presidente.formacao;
      E.traco = E.presidente.traco;

      const part = perfil.partido || {};
      const ideo = perfil.ideologia || { econ: 0, soc: 0, ext: 0 };
      E.ideologia = { econ: Number(ideo.econ || 0), soc: Number(ideo.soc || 0), ext: Number(ideo.ext || 0) };
      E.partido = {
        sigla: String(part.sigla || 'PNB').toUpperCase(),
        nome: part.nome || 'Partido Nacional Brasileiro',
        cor: part.cor || '#009c3b',
        cadeiras: part.cadeiras || part.deputados || 54,
        senadores: part.senadores || 7,
        econ: E.ideologia.econ,
        soc: E.ideologia.soc
      };

      /* ---- Cenário e dificuldade ---- */
      const cenario = DB.cenarios[E.cenario] || {};
      const dif = DB.dificuldades[E.dificuldade] || { recursosMult: 1, eventosMult: 1, iaMult: 1, desastresMult: 1 };
      E.multRecursos = dif.recursosMult || 1;
      E.multEventos = dif.eventosMult || 1;
      E.multIA = dif.iaMult || 1;
      E.multDesastres = dif.desastresMult || 1;
      E.modsCenario = (cenario.mods || []).slice();
      if (typeof cenario.inflacaoAlimentos === 'number') E.inflacaoAlimentos = cenario.inflacaoAlimentos;

      const ov = cenario.overrides || {};
      if (ov.tesouroNacional != null) E.tesouro = ov.tesouroNacional;
      if (ov.riscoPais != null) E.riscoPais = ov.riscoPais;
      if (ov.aprovacao != null) E.aprovacao = ov.aprovacao;
      if (ov.inflacao != null) E.inflacao = ov.inflacao;
      if (ov.cambio != null) E.cambio = ov.cambio;
      if (ov.dividaPibPct != null) E.divida = (E.pib * ov.dividaPibPct) / 100;
      if (ov.capitalPolitico != null) E.capitalPolitico = ov.capitalPolitico;
      if (ov.apoioCongresso != null) E.congressoApoio = ov.apoioCongresso;
      if (ov.estabilidade != null) E.estabilidade = ov.estabilidade;
      if (ov.resultadoPrimarioMes != null) E.resultadoPrimario = ov.resultadoPrimarioMes;

      /* ---- Recursos multiplicados pela dificuldade ---- */
      E.tesouro = r1(E.tesouro * E.multRecursos);
      E.capitalPolitico = rInt(E.capitalPolitico * E.multRecursos);
      E.pontosPesquisa = rInt((DB.economiaInicial.pontosPesquisa || 45) * E.multRecursos);
      E.inteligencia = rInt((DB.economiaInicial.inteligencia || 20) * E.multRecursos);

      /* ---- Impostos e orçamento ---- */
      const impIni = DB.economiaInicial.impostos || {};
      E.impostos = {
        consumo: impIni.consumo != null ? impIni.consumo : 26,
        renda: impIni.renda != null ? impIni.renda : 22,
        corporativo: impIni.corporativo != null ? impIni.corporativo : 25,
        importacao: impIni.importacao != null ? impIni.importacao : 12
      };
      const det = DB.impostosMapa || {};
      chaves(det).forEach(k => { if (det[k] && typeof det[k].base === 'number') E.impostoDetalhado[k] = det[k].base; });
      E.orcamento = cloneProfundo(DB.economiaInicial.orcamento || E.orcamento);

      /* ---- Cadeias produtivas ---- */
      E.mercadorias = DB.mercadorias.map(m => ({
        id: m.id, nome: m.nome, categoria: m.categoria, icon: m.icon || '📦',
        ofertaBase: m.ofertaBase, demandaBase: m.demandaBase,
        oferta: m.ofertaBase, demanda: m.demandaBase,
        precoBase: m.precoBase, precoAtual: m.precoBase,
        alpha: m.alpha != null ? m.alpha : 1,
        importadoPct: m.importadoPct || 0,
        elasticidadeRenda: m.elasticidadeRenda != null ? m.elasticidadeRenda : 0.8,
        empregoPorUnidade: m.empregoPorUnidade || 0.02,
        estrategico: !!m.estrategico, cadeia: m.cadeia || null,
        desc: m.desc || ''
      }));

      /* ---- Estados / Províncias ---- */
      E.estados = cloneProfundo(DB.estados);
      E.estados.forEach(est => {
        if (est.acesso == null && est.acessoMercado == null) est.acessoMercado = Math.round((est.acesso != null ? est.acesso : 0.5) * 100) || 55;
        else if (est.acesso != null && est.acesso <= 1) est.acessoMercado = Math.round(est.acesso * 100);
        else est.acessoMercado = est.acessoMercado || Math.round((est.acesso || 0.55) * 100);
        est.balancoEnergia = 100;
        est.aprovacaoLocal = est.aprovacao != null ? est.aprovacao : Math.round(E.aprovacao);
        est.lealdade = est.lealdade != null ? est.lealdade : 50;
        est.investimentoFederal = 0;
        est.controleTerritorial = clamp(100 - (est.criminalidade || 40), 5, 100);
        est.governador = est.governador || { nome: 'Governador(a)', partido: '—', alinhamento: 'independente', relacao: 50 };
        est.provincias = (est.provincias || []).map(p => Object.assign({ obras: [], recursos: {} }, p));
        if (est.uf === E.presidente.estadoNatal) {
          est.lealdade = clamp(est.lealdade + 12, 0, 100);
          est.aprovacaoLocal = clamp(est.aprovacaoLocal + 12, 0, 100);
          est.governadorAliado = true;
          if (est.governador) est.governador.relacao = clamp((est.governador.relacao || 50) + 20, 0, 100);
        }
      });

      /* ---- População (POPs) ---- */
      E.populacao = {};
      DB.populacao.forEach(g => {
        E.populacao[g.id] = Object.assign({}, cloneProfundo(g), {
          id: g.id, rendaAtual: g.rendaBase, padraoVida: 50,
          poderPolitico: g.poderPolitico != null ? g.poderPolitico : 1,
          rendaAnterior: g.rendaBase
        });
      });

      /* ---- Congresso / Partidos / Gabinete ---- */
      E.congresso = {
        deputados: DB.congresso.deputados || 513,
        senadores: DB.congresso.senadores || 81,
        bancadas: cloneProfundo(DB.bancadas),
        partidos: cloneProfundo(DB.partidos),
        comissoes: cloneProfundo(DB.congresso.comissoes || [])
      };
      // o partido do jogador substitui/ajusta a sigla padrão na composição
      this._ajustarPartidoJogador();

      E.gabinete = {};
      DB.ministerios.forEach(m => { E.gabinete[m.id] = m.atual || null; });
      // nomeações automáticas de qualidade para pastas-chave (jogador pode trocar)
      this._gabineteInicial();

      /* ---- Defesa / Inteligência ---- */
      E.defesa = cloneProfundo(DB.defesaInicial || {});
      if (!E.defesa.forcas) E.defesa.forcas = [];
      E.defesa.forcas = mapaParaLista(E.defesa.forcas);
      E.defesa.teatros = mapaParaLista(E.defesa.teatros);
      E.defesa.doutrinas = mapaParaLista(E.defesa.doutrinas);
      if (E.defesa.doutrinaAtiva == null) E.defesa.doutrinaAtiva = 'selva';
      E.defesa.prontidaoGeral = E.defesa.prontidaoGeral || 62;
      E.defesa.orcamentoMensal = E.defesa.orcamentoMensal || E.orcamento.defesa;
      E.defesa.equipamentos = DB.equipamentosMilitares.map(eq => Object.assign({}, cloneProfundo(eq)));
      E.defesa.industria = DB.industriaDefesa.map(i => Object.assign({}, cloneProfundo(i)));
      E.operacoesAtivasAbin = [];
      E.inteligencia = E.inteligencia || 20;

      /* ---- Diplomacia ---- */
      const basePaises = DB.paisesDetalhados.length ? DB.paisesDetalhados : DB.paises;
      E.paises = cloneProfundo(basePaises);
      E.blocos = cloneProfundo(DB.blocos);
      E.faccoes = cloneProfundo(DB.faccoes);
      E.movimentos = cloneProfundo(DB.movimentosSociais);
      E.crises = cloneProfundo(DB.crisesInternacionais).map(c => Object.assign({ ativa: false, tensao: c.tensao || 40 }, c));
      E.commodities = cloneProfundo(DB.commodities).map(c => Object.assign({ precoAtual: c.base, historico: [] }, c));
      E.estatais = cloneProfundo(DB.estatais);
      E.narrativaAtiva = cloneProfundo(DB.narrativas).map(n => Object.assign({ peso: n.pesoInicial || 20 }, n));

      /* ---- Megaprojetos ---- */
      E.megaprojetos = DB.megaprojetos.map(mp => ({
        id: mp.id, nome: mp.nome, tipo: mp.tipo, custoTotal: mp.custoTotal,
        progresso: (mp.progressoInicial || 0) * 100, mesesRestantes: mp.mesesRestantes || 24,
        efeitos: mp.efeitos || {}, reqTech: mp.reqTech || null, ativo: false, aportado: 0, desc: mp.desc || ''
      }));

      /* ---- Leis ---- */
      E.leisTramitando = [];
      E.leisAtivas = [];

      /* ---- Bônus de formação presidencial ---- */
      const form = DB.formacoesPresidenciais[E.formacao];
      if (form && form.efeitos) {
        const f = form.efeitos;
        E.tesouro += (f.tesouro || 0);
        E.riscoPais += (f.riscoPais || 0);
        E.capitalPolitico += (f.capitalPolitico || 0);
        E.aprovacao = clamp(E.aprovacao + (f.aprovacao || 0), 5, 95);
        E.credibilidadeBC = clamp(E.credibilidadeBC + (f.credibilidadeBC || 0), 0, 100);
        E.softPower = clamp(E.softPower + (f.softPower || 0), 0, 100);
        E.congressoApoio = clamp(E.congressoApoio + (f.apoioCongresso || 0), 5, 95);
        if (f.prontidao && E.defesa) E.defesa.prontidaoGeral = clamp(E.defesa.prontidaoGeral + f.prontidao, 5, 100);
        if (f.satisfacaoMilitares && E.populacao.militares) E.populacao.militares.satisfacao = clamp(E.populacao.militares.satisfacao + f.satisfacaoMilitares, 0, 100);
        if (f.satisfacaoBurguesia && E.populacao.burguesia) E.populacao.burguesia.satisfacao = clamp(E.populacao.burguesia.satisfacao + f.satisfacaoBurguesia, 0, 100);
        if (f.satisfacaoOperarios && E.populacao.operarios) E.populacao.operarios.satisfacao = clamp(E.populacao.operarios.satisfacao + f.satisfacaoOperarios, 0, 100);
        if (f.satisfacaoInformais && E.populacao.informais) E.populacao.informais.satisfacao = clamp(E.populacao.informais.satisfacao + f.satisfacaoInformais, 0, 100);
        if (f.pesquisaMult) E.pontosPesquisa = rInt(E.pontosPesquisa * f.pesquisaMult);
        if (f.cpiImune) { E.riscoCPI = 0; E.imuneCPI = true; }
      } else {
        // fallback para formações não catalogadas (comportamento v2.0)
        const bg = E.formacao;
        if (bg === 'economista') { E.riscoPais -= 25; E.tesouro += 15; }
        else if (bg === 'militar') { E.defesa.prontidaoGeral += 15; if (E.populacao.militares) E.populacao.militares.satisfacao += 12; }
        else if (bg === 'jurista') { E.capitalPolitico += 25; E.riscoCPI = 0; E.imuneCPI = true; }
        else if (bg === 'empresario') { if (E.populacao.burguesia) E.populacao.burguesia.satisfacao += 12; E.crescimentoPib += 0.3; }
        else if (bg === 'sindicalista') { if (E.populacao.operarios) E.populacao.operarios.satisfacao += 10; if (E.populacao.informais) E.populacao.informais.satisfacao += 10; }
      }

      /* ---- Traço de personalidade ---- */
      const tr = DB.tracosPresidenciais[E.traco];
      if (tr && tr.efeitos) {
        const t = tr.efeitos;
        if (t.aprovacaoInicial) E.aprovacao = clamp(E.aprovacao + t.aprovacaoInicial, 5, 95);
        if (t.prontidaoInicial && E.defesa) E.defesa.prontidaoGeral = clamp(E.defesa.prontidaoGeral + t.prontidaoInicial, 5, 100);
        if (t.capitalPoliticoMult) E.capitalPolitico = rInt(E.capitalPolitico * t.capitalPoliticoMult);
        E.tracoEfeitos = cloneProfundo(t);
      } else E.tracoEfeitos = {};

      /* ---- Modificadores iniciais de UF + cenário ---- */
      E.modificadores = [];
      (cenario.mods || []).forEach(id => E.modificadores.push({ id: id, nome: id, turnosRestantes: -1, origem: 'cenário' }));
      if (form) E.modificadores.push({ id: 'form_' + E.formacao, nome: form.nome + ' (' + form.bonus + ')', turnosRestantes: -1, origem: 'formação' });
      if (tr) E.modificadores.push({ id: 'traco_' + E.traco, nome: tr.nome + ' — ' + tr.desc, turnosRestantes: -1, origem: 'personalidade' });

      /* ---- Eventos iniciais do cenário ---- */
      E.eventosOcorridos = [];
      (cenario.eventosIniciais || []).forEach(id => {
        const ev = DB.eventosMapa[id];
        if (ev) E.eventosPendentes.push(Object.assign({ id: id }, cloneProfundo(ev)));
      });

      E.logs = [];
      this.log('POSSE: ' + E.presidente.nome + ' (' + E.partido.sigla + ') assume a Presidência da República em ' + this.dataExtenso() + '. Cenário "' + (cenario.nome || E.cenario) + '", dificuldade ' + (dif.nome || E.dificuldade) + '.', 'marco');
      this.log('Semente do mundo: ' + E.seed + '. Todas as decisões serão registradas no Diário Oficial.', 'info');

      this.faseDerivados();
      this.registrarHistorico();
      this.emitir('soberania:nova-campanha', { estado: E });
      return E;
    },

    _ajustarPartidoJogador() {
      const E = window.Estado;
      const lista = E.congresso.partidos || [];
      let alvo = lista.filter(p => p.sigla === E.partido.sigla)[0];
      if (!alvo) {
        // substitui a sigla padrão (PNB) pelo partido criado pelo jogador
        alvo = lista.filter(p => p.sigla === 'PNB')[0];
        if (alvo) alvo.sigla = E.partido.sigla;
      }
      if (alvo) {
        alvo.nome = E.partido.nome;
        alvo.cor = E.partido.cor;
        alvo.deputados = E.partido.cadeiras;
        alvo.senadores = E.partido.senadores;
        alvo.ideologiaEcon = E.ideologia.econ;
        alvo.ideologiaSoc = E.ideologia.soc;
        alvo.alinhamento = 'governo';
        alvo.fidelidade = 85;
        alvo.doJogador = true;
      }
      // rebalanceia as demais cadeiras para somar 513/81
      this._rebalancearCongresso();
    },

    _rebalancearCongresso() {
      const E = window.Estado;
      const lista = E.congresso.partidos || [];
      const totalDep = E.congresso.deputados || 513;
      const totalSen = E.congresso.senadores || 81;
      const doJogador = lista.filter(p => p.doJogador)[0];
      if (!doJogador) return;
      const outros = lista.filter(p => !p.doJogador);
      const depOutros = outros.reduce((s, p) => s + (p.deputados || 0), 0) || 1;
      const senOutros = outros.reduce((s, p) => s + (p.senadores || 0), 0) || 1;
      const faltaDep = Math.max(0, totalDep - (doJogador.deputados || 0));
      const faltaSen = Math.max(0, totalSen - (doJogador.senadores || 0));
      outros.forEach(p => {
        p.deputados = Math.max(1, Math.round((p.deputados / depOutros) * faltaDep));
        p.senadores = Math.max(0, Math.round((p.senadores / senOutros) * faltaSen));
      });
      // ajuste fino no maior partido para fechar a conta exata
      const maior = outros.slice().sort((a, b) => b.deputados - a.deputados)[0];
      if (maior) {
        const somaDep = lista.reduce((s, p) => s + p.deputados, 0);
        maior.deputados = Math.max(1, maior.deputados + (totalDep - somaDep));
        const somaSen = lista.reduce((s, p) => s + p.senadores, 0);
        maior.senadores = Math.max(0, maior.senadores + (totalSen - somaSen));
      }
    },

    _gabineteInicial() {
      const E = window.Estado;
      const padrao = {
        fazenda: 'faz_tec', casa_civil: 'cc_tec', infra: 'inf_tec', defesa: 'def_mil',
        planejamento: 'pla_ges', justica: 'jus_pol', mre: 'mre_car', saude: 'sau_ges',
        educacao: 'edu_tec', agricultura: 'agr_tec', meio_ambiente: 'amb_dev',
        minas_energia: 'mie_tec', ciencia_tecnologia: 'cie_pes', trabalho: 'tra_tec',
        gsi: 'gsi_int', gestao: 'ges_dig'
      };
      const idsCand = {};
      DB.candidatosMinistros.forEach(c => { idsCand[c.id] = c; });
      chaves(padrao).forEach(pasta => {
        if (E.gabinete[pasta] === undefined) E.gabinete[pasta] = null;
        if (idsCand[padrao[pasta]]) E.gabinete[pasta] = padrao[pasta];
      });
    },

    /* =================================================================
       7) LOOP DE TURNO
    ================================================================= */
    avancarTurno() {
      const E = window.Estado;
      if (E.fimDeJogo) return E;

      E.turno++;
      E.mes++;
      if (E.mes > 12) { E.mes = 1; E.ano++; }
      E.campanha.turnos++;

      this.faseTopologiaELogistica();
      this.faseCadeiasEMacro();
      this.faseFiscal();
      this.faseSociedade();
      this.fasePolitica();
      this.fasePesquisaEFocos();
      this.faseObrasEMegaprojetos();
      this.faseDefesaEInteligencia();
      this.faseDiplomacia();
      this.faseDesastres();
      this.faseEventos();
      this.faseEleicoes();
      this.faseDerivados();
      this.registrarHistorico();
      this.verificarGatilhosDeCrise();
      this.verificarConquistas();
      this.verificarFimDeJogo();

      if (E.turno > 48 && E.fase === 'mandato') {
        E.fase = 'campanha';
        this.log('FIM DO MANDATO: iniciado o período de desincompatibilização e campanha eleitoral rumo a outubro de 2030.', 'marco');
      }

      this.emitir('soberania:turno', { turno: E.turno, estado: E });
      if (!E.regras.ironman) this.salvar(true);
      return E;
    },

    /** Retrocompatibilidade com ui.js antigo */
    processarTopologiaELogistica() { return this.faseTopologiaELogistica(); },
    processarCadeiasEMacroeconomia() { this.faseCadeiasEMacro(); return this.faseFiscal(); },
    processarPesquisaEFocos() { return this.fasePesquisaEFocos(); },
    processarSociedadeEQualificacao() { return this.faseSociedade(); },
    processarPoliticaEGabinete() { return this.fasePolitica(); },
    processarDefesaEInteligencia() { return this.faseDefesaEInteligencia(); },

    /* =================================================================
       8) FASE 1 — TOPOLOGIA, RELEVO, LOGÍSTICA E UFs
    ================================================================= */
    faseTopologiaELogistica() {
      const E = window.Estado;
      const investInfraBonus = (E.orcamento.infraestrutura - CAL.ANC_INFRA) * 0.15 + this.bonusMod('acesso', 0) * 0.01;
      const investSegBonus = (E.orcamento.seguranca - CAL.ANC_SEGURANCA) * 0.25;
      const investEduBonus = (E.orcamento.educacao - CAL.ANC_EDUCACAO) * 0.12;
      const investSaudeBonus = (E.orcamento.saude - CAL.ANC_SAUDE) * 0.10;
      const corteContingencia = 1 - (E.contingenciamentoPct / 100) * 0.6;

      E.estados.forEach(est => {
        let popTotal = 0, infraSoma = 0, volumeProducao = 0, capacidadeLogistica = 0, geracaoEnergia = 0, consumoEnergia = 0;

        (est.provincias || []).forEach(prov => {
          const terreno = DB.terrenos[prov.terreno] || { custoObra: 1, manutencao: 1, defesa: 1 };
          const decaimento = 0.22 * (terreno.manutencao || 1);
          prov.infra = clamp(prov.infra + (investInfraBonus * corteContingencia) - decaimento, 12, 100);
          // obras locais concluídas somam infraestrutura
          (prov.obras || []).forEach(ob => { if (ob.efeitoInfra) prov.infra = clamp(prov.infra + ob.efeitoInfra, 12, 100); });

          popTotal += prov.pop || 0;
          infraSoma += prov.infra;
          const rec = prov.recursos || {};
          const recValores = soma(chaves(rec), k => rec[k] || 0);
          volumeProducao += recValores + (prov.pop || 0) * 22;
          capacidadeLogistica += (prov.infra * 2.4) + ((rec.logistica || 0) * 2.5) + ((rec.portos || 0) * 3.0);
          geracaoEnergia += (rec.energia || 0) * 2.2 + (prov.infra * 0.8);
          consumoEnergia += (prov.pop || 0) * 14 + recValores * 0.22;
        });

        const nProv = Math.max(1, (est.provincias || []).length);
        est.infraMedia = r1(infraSoma / nProv);

        const consumoLocal = popTotal * 18;
        const ratioAcesso = capacidadeLogistica / Math.max(1, volumeProducao + consumoLocal);
        const acessoBase = clamp(ratioAcesso * 100, 20, 100);
        est.acessoMercado = clamp(Math.round(acessoBase + this.bonusMod('acessoDelta', 0) * 100), 15, 100);
        est.acesso = r2(est.acessoMercado / 100);

        const demandaEnergia = Math.max(1, (popTotal * 14) + (volumeProducao * 0.22));
        const geracaoAjustada = geracaoEnergia * this.multiplicadorEnergia();
        est.balancoEnergia = clamp(Math.round((geracaoAjustada / demandaEnergia) * 100), 25, 180);
        est.energiaProd = r1(geracaoAjustada / 100);
        est.energiaCons = r1(demandaEnergia / 100);

        est.qualificacao = clamp(est.qualificacao + Math.max(0, investEduBonus * 0.25) * corteContingencia, 18, 98);
        est.criminalidade = clamp(est.criminalidade - (investSegBonus * 0.35) * corteContingencia + this.pressaoCrime(est), 5, 98);
        est.controleTerritorial = clamp(100 - est.criminalidade + this.bonusMod('controleTerritorial', 0), 2, 100);
        est.saude = clamp((est.saude || 55) + investSaudeBonus * 0.3 * corteContingencia, 10, 100);
        est.idh = r2(clamp((est.idh || 0.7) + investEduBonus * 0.0008 + investSaudeBonus * 0.0006, 0.45, 0.95));
        est.pobreza = clamp((est.pobreza || 25) - investEduBonus * 0.12 - (E.orcamento.social - CAL.ANC_SOCIAL) * 0.02, 1, 70);

        // Lealdade: acesso, segurança, governador, investimento federal e aprovação nacional
        let dLeal = 0;
        if (est.acessoMercado < 60) dLeal -= 0.6;
        if (est.acessoMercado > 85) dLeal += 0.3;
        if (est.criminalidade > 65) dLeal -= 0.5;
        if (est.criminalidade < 30) dLeal += 0.2;
        if (est.governadorAliado) dLeal += 0.25;
        dLeal += (E.aprovacao - 50) * 0.012;
        dLeal += (est.investimentoFederal || 0) * 0.02;
        est.lealdade = clamp(est.lealdade + dLeal, 3, 100);
        est.aprovacaoLocal = clamp(est.lealdade * 0.6 + E.aprovacao * 0.4 + this.bonusModUF(est, 'aprovacao'), 2, 99);
        est.investimentoFederal = Math.max(0, (est.investimentoFederal || 0) - 0.5);
        if (est.governador) est.governador.relacao = clamp(est.governador.relacao + (est.governadorAliado ? 0.4 : -0.2) + (E.aprovacao - 50) * 0.01, 2, 100);
      });

      E.qualificacaoMedia = r1(soma(E.estados, e => e.qualificacao) / Math.max(1, E.estados.length));
      E.criminalidadeMedia = r1(soma(E.estados, e => e.criminalidade) / Math.max(1, E.estados.length));
      E.acessoMedio = r1(soma(E.estados, e => e.acessoMercado) / Math.max(1, E.estados.length));
      E.aprovacaoPorUF = {};
      E.estados.forEach(e => { E.aprovacaoPorUF[e.uf] = r1(e.aprovacaoLocal); });
    },

    /** Pressão criminal por UF (facções, fronteira, desemprego) */
    pressaoCrime(est) {
      const E = window.Estado;
      let p = 0;
      const forcaCrime = soma(E.faccoes || [], f => {
        const atua = (f.ufsBase || []).some(u => u === est.uf || u === 'TODAS');
        return atua ? (f.forca || 0) * 0.012 : 0;
      });
      p += forcaCrime;
      p += (E.desemprego - 7.5) * 0.12;
      p += (E.pobreza - 24) * 0.03;
      if (est.regiao === 'Norte' || est.uf === 'MS' || est.uf === 'PR') p += 0.35; // fronteiras secas
      p -= this.bonusModUF(est, 'criminalidade') * -0.02;
      return clamp(p, -1.5, 3.5);
    },

    multiplicadorEnergia() {
      const E = window.Estado;
      const met = this.metodoAtivo('energia');
      return (met && met.ofertaMult) ? met.ofertaMult : 1;
    },

    metodoAtivo(setor) {
      const E = window.Estado;
      const id = E.metodosAtivos[setor];
      const lista = DB.metodosProducao[setor] || [];
      return lista.filter(m => m.id === id)[0] || lista.filter(m => !m.reqTech)[0] || { ofertaMult: 1, prodMult: 1, reqQualificacao: 0, empregoMult: 1 };
    },

    /* =================================================================
       9) FASE 2 — CADEIAS PRODUTIVAS, PREÇOS E MACRO
    ================================================================= */
    faseCadeiasEMacro() {
      const E = window.Estado;
      this._atualizarCommodities();

      const metEnergia = this.metodoAtivo('energia');
      const metInd = this.metodoAtivo('industria');
      const metAgro = this.metodoAtivo('agro');
      const metServ = this.metodoAtivo('servicos');

      const qualMedia = E.qualificacaoMedia || 48;
      const penQualInd = qualMedia < (metInd.reqQualificacao || 30) ? Math.max(0.68, qualMedia / (metInd.reqQualificacao || 30)) : 1.0;
      const penQualEner = qualMedia < (metEnergia.reqQualificacao || 25) ? Math.max(0.75, qualMedia / (metEnergia.reqQualificacao || 25)) : 1.0;
      const penQualAgro = qualMedia < (metAgro.reqQualificacao || 20) ? Math.max(0.80, qualMedia / (metAgro.reqQualificacao || 20)) : 1.0;

      const acessoMedio = E.acessoMedio || 55;
      const fatorEscoamento = 0.7 + (acessoMedio / 100) * 0.35 + this.bonusMod('custoFreteMult', 1) - 1;
      const bonusIndustriaLei = E.leisAtivas.indexOf('lei_reforma_tributaria') !== -1 ? 1.12 : 1;
      const bonusIndustriaFoco = this.bonusMod('industriaProd', 0) + this.bonusMod('bonusProdIndustria', 0);

      let pressaoInflacionariaCadeia = 0;

      E.mercadorias.forEach(merc => {
        let multOferta = 1.0;
        if (merc.id === 'energia') multOferta = (metEnergia.ofertaMult || 1) * penQualEner;
        if (merc.id === 'aco_cimento' || merc.id === 'bens_consumo' || merc.id === 'alta_tech') {
          multOferta = (metInd.prodMult || 1) * penQualInd * fatorEscoamento * bonusIndustriaLei * (1 + bonusIndustriaFoco);
        }
        if (merc.id === 'alimentos') multOferta = (metAgro.prodMult || 1) * penQualAgro * fatorEscoamento * (1 + this.bonusMod('agroProd', 0)) * this.fatorClima();
        if (merc.id === 'minerio_petroleo') multOferta = 1 + this.bonusMod('ofertaMinerio', 0) / 100 + this.bonusMod('petroleoBonus', 0);
        if (merc.id === 'quimicos') multOferta = 1 + this.bonusMod('ofertaQuimicos', 0) / 100;
        if (merc.id === 'material_belico') multOferta = (merc.ofertaBase / Math.max(1, merc.demandaBase)) + this.bonusMod('materialBelicoOferta', 0) / 100;
        if (merc.id === 'alta_tech') multOferta *= (1 + this.bonusMod('ofertaAltaTech', 0) / 100);

        // tarifas de importação encarecem/reduzem oferta de bens importados
        const tarifa = E.impostos.importacao != null ? E.impostos.importacao : 12;
        const impactoTarifa = (tarifa - 12) * ((merc.importadoPct || 0) / 100) * 0.012;
        const reducaoImport = this.bonusMod('importadoAltaTech', 0) / 100 * (merc.id === 'alta_tech' ? 1 : 0);

        merc.oferta = Math.max(15, merc.ofertaBase * multOferta * (1 - impactoTarifa) * (1 - reducaoImport) * this.fatorChoqueExterno(merc));

        // demanda
        let multDemanda = 1 + ((E.pib - 7600) / 25000);
        if (merc.id === 'quimicos') multDemanda *= (metAgro.consumoQuimicos != null ? metAgro.consumoQuimicos : 1);
        if (merc.id === 'energia') multDemanda *= 1 + (E.populacaoTotal - 212.6) * 0.002;
        if (merc.id === 'bens_consumo') multDemanda *= (1 + (E.desemprego - 7.8) * -0.012) * ((metServ.prodMult || 1) * 0.4 + 0.6);
        if (merc.id === 'material_belico') multDemanda *= E.guerra ? 1.45 : 1;
        merc.demanda = Math.max(15, merc.demandaBase * multDemanda);

        const ratioDO = clamp(merc.demanda / Math.max(1, merc.oferta), 0.55, 2.4);
        merc.precoAtual = r2(merc.precoBase * Math.pow(ratioDO, merc.alpha != null ? merc.alpha : 1));
        merc.saldo = r1(merc.oferta - merc.demanda);
        merc.escassez = merc.saldo < 0;

        if (merc.precoAtual > 108) pressaoInflacionariaCadeia += (merc.precoAtual - 108) * 0.015 * (merc.estrategico ? 1.3 : 1);
      });

      /* ---- PIB ---- */
      const pibAnterior = E.pib;
      const impulsoOrcamento = (E.orcamento.infraestrutura + E.orcamento.ciencia + E.orcamento.educacao) * 0.55 * (1 - E.contingenciamentoPct / 200);
      const impulsoSocial = (E.orcamento.social - CAL.ANC_SOCIAL) * 0.10;
      const freioJuros = (E.selic - 9.5) * 3.8;
      const freioImpostos = ((E.impostos.consumo - 26) + (E.impostos.corporativo - 25)) * 2.5;
      const bonusInvest = (E.investimentoEstrangeiro - 6.5) * 1.6;
      const bonusTech = E.tecnologiasDesbloqueadas.length * 0.55;
      const bonusFocos = E.focosConcluidos.length * 0.42;
      const choqueCommodities = this.choqueCommoditiesPib();
      const choqueDesastre = E._choquePib || 0;
      const minFaz = this.getMinistro('fazenda');
      const bonusFazenda = minFaz && minFaz.id === 'faz_des' ? 6.0 : 0;
      const eficienciaAdm = this.eficienciaAdministrativa();

      const deltaPib =
        (impulsoOrcamento * fatorEscoamento * (metInd.prodMult || 1) * penQualInd * eficienciaAdm) +
        impulsoSocial + bonusInvest + bonusTech + bonusFocos + choqueCommodities + bonusFazenda +
        (E.pib * choqueDesastre) - freioJuros - freioImpostos - (E.pib * 0.0016);

      E.pib = Math.max(4200, E.pib + deltaPib);
      E.crescimentoPib = r2(((E.pib - pibAnterior) / pibAnterior) * 1200);
      E.pibPerCapita = rInt((E.pib * 1e9) / (E.populacaoTotal * 1e6));
      E.pibPerCapitaUSD = rInt(E.pibPerCapita / Math.max(1, E.cambio));
      E._choquePib = 0;

      /* ---- Inflação por componentes ---- */
      const choqueCambial = Math.max(0, (E.cambio - 5.20) * 0.35);
      const efeitoSelic = (10.5 - E.selic) * 0.14;
      const inercia = (E.expectativaInflacao - E.inflacao) * 0.18;
      const pressaoDemanda = (E.crescimentoPib - 2.2) * 0.22;
      const alimentos = (this.precoMerc('alimentos') - 100) * 0.055;
      const energia = (this.precoMerc('energia') - 100) * 0.045;

      E.inflacaoAlimentos = clamp(E.inflacaoAlimentos + alimentos * 0.5 + choqueCambial * 0.22 - (E.selic - 11.25) * 0.18, -5, 60);
      E.inflacaoServicos = clamp(E.inflacaoServicos + pressaoDemanda * 0.5 + (E.crescimentoPib > 3 ? 0.25 : -0.1) - (E.selic - 11.25) * 0.14, -3, 40);
      E.inflacaoAdministrados = clamp(E.inflacaoAdministrados + energia * 0.5 + choqueCambial * 0.15, -5, 45);

      const t = DB.tuning || {};
      const alvoInflacao =
        E.inflacaoAlimentos * (t.alimentosPesoIPCA || 0.26) +
        E.inflacaoServicos * (t.servicosPesoIPCA || 0.42) +
        E.inflacaoAdministrados * (t.administradosPesoIPCA || 0.22) +
        choqueCambial * (t.cambioPesoIPCA || 0.10);

      E.inflacao = clamp(E.inflacao + (alvoInflacao - E.inflacao) * 0.35 + pressaoInflacionariaCadeia * 0.35 + efeitoSelic * 0.35 + inercia * 0.35, 0.5, 60);
      E.expectativaInflacao = clamp(E.expectativaInflacao * 0.85 + E.inflacao * 0.10 + E.metaInflacao * 0.05 + (100 - E.credibilidadeBC) * 0.006, 0.5, 60);

      /* ---- Desemprego (Okun) ---- */
      const metEmprego = (metInd.empregoMult != null ? metInd.empregoMult : 1);
      const impactoAutomacao = metEmprego < 1 && qualMedia < (metInd.reqQualificacao || 55) ? 0.25 : (metEmprego < 1 ? 0.08 : 0);
      const deltaDesemprego = ((E.selic - 10.5) * 0.08) - (E.crescimentoPib * 0.06) + impactoAutomacao - this.bonusMod('empregoDelta', 0) * 0.05;
      E.desemprego = clamp(E.desemprego + deltaDesemprego, 2.8, 26);
      E.empregosFormais = r1(E.populacaoTotal * 0.42 * (1 - E.desemprego / 100));
      E.salarioReal = r2(clamp((E.crescimentoPib * 0.4) - E.inflacao + 2.5, -12, 12));

      /* ---- Câmbio ---- */
      const difJuros = E.selic - 4.25; // Fed Funds de referência
      const cambioAlvo = 4.65 + (E.riscoPais / 280) - (difJuros * 0.055) - (E.saldoComercial * 0.012) + (E.sancoesSofridas * 0.18);
      const velocidadeAjuste = E.regimeCambio === 'fixo' ? 0.08 : E.regimeCambio === 'bandas' ? 0.16 : E.regimeCambio === 'controle' ? 0.10 : 0.25;
      E.cambio = clamp(E.cambio + (cambioAlvo - E.cambio) * velocidadeAjuste + E.intervencaoCambio * -0.06, 3.20, 14.00);
      if (E.regimeCambio === 'bandas' || E.regimeCambio === 'fixo') E.reservas = Math.max(0, E.reservas - Math.abs(cambioAlvo - E.cambio) * 3);
      if (E.regimeCambio === 'controle') E.investimentoEstrangeiro = Math.max(0.5, E.investimentoEstrangeiro * 0.94);

      /* ---- Juro real / crédito ---- */
      E.juroReal = r2(E.selic - E.inflacao);
      E.creditoPib = clamp(E.creditoPib + (E.juroReal < 4 ? 0.25 : -0.18), 25, 130);
      E.inadimplencia = clamp(E.inadimplencia + (E.desemprego - 7.5) * 0.03 + (E.juroReal - 6.5) * 0.02, 1, 22);
      E.m2 = r1(E.m2 * (1 + (E.m2 ? 0.004 : 0) - (E.compulsorio - 18) * 0.0006));
    },

    _atualizarCommodities() {
      const E = window.Estado;
      (E.commodities || []).forEach(c => {
        const vol = c.volatilidade || 0.1;
        const ruido = (this.rnd() - 0.5) * 2 * vol * 0.25;
        const reversao = (c.base - c.precoAtual) * 0.06;
        c.precoAtual = r2(Math.max(c.base * 0.35, c.precoAtual * (1 + ruido) + reversao));
        c.historico = c.historico || [];
        c.historico.push(c.precoAtual);
        if (c.historico.length > 36) c.historico.shift();
      });
    },

    comd(id) { const E = window.Estado; return (E.commodities || []).filter(c => c.id === id)[0] || null; },
    ratioComd(id) { const c = this.comd(id); return c && c.base ? c.precoAtual / c.base : 1; },

    choqueCommoditiesPib() {
      const agro = (this.ratioComd('soja') - 1) * 6 + (this.ratioComd('milho') - 1) * 2 + (this.ratioComd('boi') - 1) * 2;
      const mineral = (this.ratioComd('ferro62') - 1) * 7 + (this.ratioComd('cobre') - 1) * 2;
      const petro = (this.ratioComd('brent') - 1) * 5;
      const china = (this.ratioComd('china_gdp') - 1) * 12;
      return clamp((agro + mineral + petro) * 0.35 + china, -14, 16);
    },

    fatorClima() {
      const E = window.Estado;
      const seca = this.bonusMod('riscoSeca', 0);
      const clima = 1 - (E._secaAtiva ? 0.08 : 0) - (seca > 0 ? 0.02 : 0);
      return clamp(clima, 0.7, 1.15);
    },

    fatorChoqueExterno(merc) {
      const E = window.Estado;
      if (!merc.importadoPct) return 1;
      const guerra = E.guerra ? 0.86 : 1;
      const sancao = E.sancoesSofridas > 0 ? 1 - Math.min(0.25, E.sancoesSofridas * 0.06) : 1;
      const ureia = merc.id === 'quimicos' ? clamp(this.ratioComd('ureia'), 0.7, 1.4) * 0.6 + 0.4 : 1;
      const chip = merc.id === 'alta_tech' ? 1 : 1;
      return guerra * sancao * ureia * chip;
    },

    precoMerc(id) {
      const E = window.Estado;
      const m = E.mercadorias.filter(x => x.id === id)[0];
      return m ? m.precoAtual : 100;
    },

    /* =================================================================
       10) FASE 3 — FISCAL, DÍVIDA, RATING
    ================================================================= */
    faseFiscal() {
      const E = window.Estado;
      const minFaz = this.getMinistro('fazenda');
      const minPla = this.getMinistro('planejamento');
      const eficienciaFiscal = this.eficienciaArrecadatoria(minFaz);
      const eficienciaGasto = this.eficienciaGasto(minPla);
      const escalaPib = Math.pow(E.pib / CAL.RECEITA_BASE_PIB, 1);

      /* ---- RECEITAS ---- */
      const id = E.impostoDetalhado;
      const fIR = ((id.irpf / 27.5) * 0.45 + (id.irpj / 34) * 0.55);
      const fConsumo = (id.consumo / 26.5) * 0.7 + (id.ipi / 8) * 0.3;
      const receitas = {
        ir: 58.0 * escalaPib * clamp(fIR, 0.4, 1.9) * eficienciaFiscal,
        contrib: 52.0 * escalaPib * clamp(1 + (E.empregosFormais - 89) * 0.004, 0.7, 1.4) * eficienciaFiscal,
        producao: 34.0 * escalaPib * clamp(fConsumo, 0.4, 1.9) * eficienciaFiscal,
        dividendos: 9.0 * this.lucroEstataisFator() * (1 + id.dividendos / 60),
        royalties: 12.0 * this.ratioComd('brent') * clamp(this.ratioComd('ferro62'), 0.7, 1.3),
        concessoes: 6.0 * (E.concessoesMes || 1) * confianca(E),
        outras: 25.0 * escalaPib,
        novosTributos: this.receitaNovosTributos(id)
      };
      E.receitaMensal = r1(soma(chaves(receitas), k => receitas[k]));
      E.fiscal.receitas = {};
      chaves(receitas).forEach(k => { E.fiscal.receitas[k] = r1(receitas[k]); });
      E.cargaTributaria = r1((E.receitaMensal * 12 / E.pib) * 100);

      /* ---- JUROS DA DÍVIDA ---- */
      const posFixada = 1 - (E.prefixadaPct || 22) / 100;
      const custoMedio = (E.selic * posFixada * 0.88 + (E.prefixadaPct || 22) * 0.13) / 100;
      const efeitoCambio = 1 + Math.max(0, (E.cambio - 5.5) * 0.06) * ((E.dividaMoedaEstrangeiraPct || 19) / 100) * 5;
      E.jurosDividaMensal = r1((E.divida * custoMedio / 12) * efeitoCambio * (E.presidente.formacao === 'economista' ? 0.94 : 1));
      E.jurosDividaMensal = Math.max(8, E.jurosDividaMensal);

      /* ---- DESPESAS ---- */
      const salMinFator = clamp(1 + (this.bonusLei('lei_valorizacao_salario') ? 0.06 : 0) + (E.inflacao - 4.5) * 0.012, 0.85, 1.5);
      const demografiaFator = 1 + Math.max(0, (E.turno - 1)) * 0.0009;
      const despesas = {
        previdencia: CAL.PREVIDENCIA_BASE * salMinFator * demografiaFator * (E.leisAtivas.indexOf('lei_reforma_previdencia') !== -1 ? 0.90 : 1),
        pessoal: CAL.PESSOAL_BASE * salMinFator * (1 + this.numeroMinisterios() * 0.004) * (E.leisAtivas.indexOf('lei_reforma_estado') !== -1 ? 0.94 : 1),
        saude: CAL.SAUDE_BASE * (E.orcamento.saude / CAL.ANC_SAUDE) * (1 - E.contingenciamentoPct / 400),
        educacao: CAL.EDUCACAO_BASE * (E.orcamento.educacao / CAL.ANC_EDUCACAO) * (1 - E.contingenciamentoPct / 400),
        transferencias: CAL.TRANSFERENCIAS_BASE * escalaPib,
        investimento: CAL.INVESTIMENTO_BASE * (E.orcamento.infraestrutura / CAL.ANC_INFRA) * (1 - E.contingenciamentoPct / 150),
        defesa: CAL.DEFESA_BASE * (E.orcamento.defesa / CAL.ANC_DEFESA),
        social: CAL.SOCIAL_BASE * (E.orcamento.social / CAL.ANC_SOCIAL) * (1 + this.coberturaSocialExtra()),
        outras: CAL.OUTRAS_BASE * (E.orcamento.seguranca / CAL.ANC_SEGURANCA * 0.5 + E.orcamento.ciencia / CAL.ANC_CIENCIA * 0.5)
      };
      let despesaPrimaria = soma(chaves(despesas), k => despesas[k]) * CAL.CAL_DESPESA * eficienciaGasto;
      despesaPrimaria += this.custoObrasMes() + this.custoProgramasMes() + this.custoMissoesMes();
      if (E.leisAtivas.indexOf('lei_arcabouco') !== -1) despesaPrimaria *= 0.93;

      E.despesaMensal = r1(despesaPrimaria + E.jurosDividaMensal);
      E.fiscal.despesas = {};
      chaves(despesas).forEach(k => { E.fiscal.despesas[k] = r1(despesas[k]); });
      E.fiscal.despesas.juros = E.jurosDividaMensal;
      E.fiscal.despesasPrimarias = r1(despesaPrimaria);

      E.resultadoPrimario = r1(E.receitaMensal - despesaPrimaria);
      E.resultadoNominal = r1(E.receitaMensal - E.despesaMensal);
      E.fiscal.primario = E.resultadoPrimario;
      E.fiscal.nominal = E.resultadoNominal;

      /* ---- CAIXA / DÍVIDA ---- */
      E.tesouro = r1(E.tesouro + E.resultadoNominal);
      if (E.tesouro < 0) {
        const deficit = Math.abs(E.tesouro);
        if (E.regras.ironman === false && E.reservas > 40 && deficit < 30) {
          // usa reservas antes de emitir (suaviza, mas custa credibilidade)
        }
        E.divida = r1(E.divida + deficit);
        E.tesouro = 0;
        E.riscoPais += Math.round(deficit * 0.8);
        E.inflacao += 0.35;
        E.mesesCaixaNegativo++;
        this.log('ALERTA FISCAL: caixa zerado. Emissão de R$ ' + deficit.toFixed(1) + ' bi em títulos elevou Dívida/PIB e Risco-País.', 'economia');
      } else {
        E.mesesCaixaNegativo = 0;
        if (E.resultadoPrimario > 5) E.riscoPais = Math.max(90, E.riscoPais - 3);
      }

      /* ---- Trajetória da dívida ---- */
      E.dividaPibPct = r1((E.divida / E.pib) * 100);
      E.divida = r1(E.divida * (1 + E.crescimentoPib / 1200 * -1) + 0); // efeito denominador já entra via pib
      if (E.dividaPibPct > 82) E.riscoPais += 4;
      if (E.dividaPibPct < 65) E.riscoPais = Math.max(90, E.riscoPais - 2);
      if (minFaz && minFaz.id === 'faz_tec') E.riscoPais = Math.max(90, E.riscoPais - 2);
      E.riscoPais = clamp(rInt(E.riscoPais), 60, 1400);
      E.dividaLiquidaPct = r1(Math.max(5, E.dividaPibPct - (E.reservas / E.pib) * 100 * E.cambio));

      this.atualizarRating();

      /* ---- Credibilidade do BC e autonomia ---- */
      const desvioMeta = Math.abs(E.inflacao - E.metaInflacao);
      if (E.autonomiaBC === 'plena') {
        E.credibilidadeBC = clamp(E.credibilidadeBC + (desvioMeta < 1.5 ? 0.8 : -0.9), 5, 100);
      } else if (E.autonomiaBC === 'subordinada') {
        E.credibilidadeBC = clamp(E.credibilidadeBC - 1.1, 5, 100);
        E.riscoPais = clamp(E.riscoPais + 2, 60, 1400);
      } else {
        E.credibilidadeBC = clamp(E.credibilidadeBC + (desvioMeta < 2.5 ? 0.3 : -0.5), 5, 100);
      }
      // Selic automática quando o jogador não define manualmente
      if (!E.selicDefinidaPeloJogador) {
        const selicAlvo = clamp(E.metaInflacao + 4.5 + (E.inflacao - E.metaInflacao) * 0.85 + (E.riscoPais - 200) * 0.004 - (E.credibilidadeBC - 60) * 0.012, 2, 22);
        E.selic = r2(clamp(E.selic + (selicAlvo - E.selic) * 0.28, 2, 22));
        E.selic = Math.round(E.selic * 4) / 4; // passos de 0,25
      }
      E.confiancaMercados = clamp(r1(50 + (E.credibilidadeBC - 60) * 0.4 - (E.riscoPais - 200) * 0.05 + (100 - E.dividaPibPct) * 0.25), 0, 100);
    },

    atualizarRating() {
      const E = window.Estado;
      const d = E.dividaPibPct;
      let indice;
      if (d < 55 && E.riscoPais < 150) indice = 15;          // AAA/AA
      else if (d < 62 && E.riscoPais < 190) indice = 13;      // A
      else if (d < 68 && E.riscoPais < 230) indice = 11;      // BBB
      else if (d < 76 && E.riscoPais < 280) indice = 9;       // BB+
      else if (d < 84) indice = 8;                            // BB
      else if (d < 92) indice = 6;                            // BB-
      else if (d < 105) indice = 4;                           // B
      else indice = 2;                                        // CCC
      if (E.resultadoPrimario < -20) indice -= 1;
      if (E.resultadoPrimario > 5) indice += 1;
      E.rating.indice = clamp(indice, 1, 17);
      const escala = ['C', 'CC', 'CCC', 'B-', 'B', 'B+', 'BB-', 'BB', 'BB+', 'BBB-', 'BBB', 'BBB+', 'A-', 'A', 'A+', 'AA-', 'AA+'];
      const nota = escala[clamp(E.rating.indice - 1, 0, escala.length - 1)];
      const anterior = E.rating.sp;
      E.rating.sp = nota;
      E.rating.moodys = nota;
      E.rating.fitch = nota;
      E.rating.outlook = E.resultadoPrimario < -15 ? 'negativa' : E.resultadoPrimario > 0 ? 'positiva' : 'estável';
      if (anterior && nota !== anterior) {
        const subiu = escala.indexOf(nota) > escala.indexOf(anterior);
        this.log('RATING: agências alteraram a nota do Brasil de ' + anterior + ' para ' + nota + ' (' + E.rating.outlook + ').', 'economia');
        if (!subiu) { E.riscoPais += 45; E.investimentoEstrangeiro *= 0.86; }
        else { E.riscoPais = Math.max(80, E.riscoPais - 40); E.investimentoEstrangeiro *= 1.12; }
      }
      E.investimentoEstrangeiro = clamp(E.investimentoEstrangeiro * (1 + (E.rating.indice - 8) * 0.004), 0.4, 30);
    },

    eficienciaArrecadatoria(minFaz) {
      const E = window.Estado;
      const base = minFaz ? clamp(0.86 + (minFaz.competencia - 70) * 0.004, 0.8, 1.18) : 0.95;
      return base * (1 + this.bonusMod('eficienciaArrecadacao', 0)) * (1 - (100 - E.emendasTransparencia) / 900);
    },
    eficienciaGasto(minPla) {
      const base = minPla ? clamp(1.06 - (minPla.competencia - 70) * 0.0022, 0.86, 1.06) : 1.0;
      return base * (1 - this.bonusMod('eficienciaGasto', 0)) * (1 - this.bonusMod('eficienciaAdm', 0) * 0.5);
    },
    eficienciaAdministrativa() {
      const E = window.Estado;
      let m = 1;
      chaves(E.gabinete).forEach(p => {
        const c = this.getMinistro(p);
        if (c) m *= clamp(0.94 + (c.competencia - 70) * 0.0012, 0.9, 1.08);
      });
      return clamp(m * (1 + this.bonusMod('eficienciaAdm', 0)) * (E.gestaoDigital ? 1.04 : 1), 0.72, 1.25);
    },
    lucroEstataisFator() {
      const E = window.Estado;
      const lucros = soma(E.estatais || [], s => (s.lucroAnual || 0)) / 12;
      return clamp(lucros / 9, 0.4, 2.2);
    },
    receitaNovosTributos(id) {
      const E = window.Estado;
      let v = 0;
      v += (id.export || 0) * 0.42;                 // ~R$ 0,42 bi por p.p. sobre US$ 28 bi/mês
      v += (id.dividendos || 0) * 0.55;
      v += (id.fortunas || 0) * 3.0 * (1 - 0.35);   // alta elisão
      v += (id.carbono || 0) * 0.028;
      v += (id.digital || 0) * 0.42;
      v += Math.max(0, (id.combustivel - 0.34)) * 8.8;
      return r1(v);
    },
    numeroMinisterios() { return chaves(window.Estado.gabinete || {}).length; },
    coberturaSocialExtra() {
      const E = window.Estado;
      return soma(E.programasAtivos || [], p => (p.efeitos && p.efeitos.pobreza ? 0.02 : 0));
    },
    custoProgramasMes() {
      const E = window.Estado;
      return soma(E.programasAtivos || [], p => p.custoMensal || 0);
    },
    custoMissoesMes() {
      const E = window.Estado;
      return soma(E.missoesAtivas || [], m => m.custoMensal || 0);
    },
    custoObrasMes() {
      const E = window.Estado;
      return soma((E.obras && E.obras.andamento) || [], o => (o.custoTotal / Math.max(1, o.mesesTotal)) * 0.85);
    },
    bonusLei(leiId) { return window.Estado.leisAtivas.indexOf(leiId) !== -1; },

    /* =================================================================
       11) FASE 4 — SOCIEDADE, POPs, MOVIMENTOS (camada Victoria 3)
    ================================================================= */
    faseSociedade() {
      const E = window.Estado;
      const precoAlimentos = this.precoMerc('alimentos');
      const precoEnergia = this.precoMerc('energia');
      const precoConsumo = this.precoMerc('bens_consumo');
      const custoCesta = ((precoAlimentos * 0.55 + precoEnergia * 0.25 + precoConsumo * 0.20) / 100) * (1 + E.impostoDetalhado.consumo / 320);

      let somaPonderada = 0, pesoTotal = 0, radMediaPond = 0;

      chaves(E.populacao).forEach(idg => {
        const g = E.populacao[idg];
        g.rendaAnterior = g.rendaAtual;

        let multRenda = 1 + (E.crescimentoPib * 0.015) - ((E.impostos.renda - 22) * 0.008) - (E.desemprego - 7.8) * 0.012;
        if (idg === 'informais' || idg === 'ruralistas') multRenda += (E.orcamento.social - CAL.ANC_SOCIAL) * 0.006 + this.coberturaSocialExtra() * 0.4;
        if (idg === 'servidores') multRenda += (E.orcamento.saude + E.orcamento.educacao - 33) * 0.004 - E.contingenciamentoPct * 0.004;
        if (idg === 'militares') multRenda += (E.orcamento.defesa - CAL.ANC_DEFESA) * 0.012;
        if (idg === 'burguesia') multRenda -= (E.impostoDetalhado.irpj - 34) * 0.008 + (E.impostoDetalhado.dividendos * 0.012);
        if (idg === 'classe_media') multRenda -= (E.impostoDetalhado.irpf - 27.5) * 0.006;
        if (idg === 'operarios') multRenda += (E.empregosFormais - 89) * 0.004;

        g.rendaAtual = r1(g.rendaBase * clamp(multRenda, 0.55, 1.9));
        const variacaoRenda = g.rendaBase ? (g.rendaAtual - g.rendaBase) / g.rendaBase : 0;
        const poderCompra = (1 + variacaoRenda) / clamp(custoCesta / 1.05, 0.6, 1.8);
        g.padraoVida = clamp(Math.round(poderCompra * 52), 5, 100);

        // demandas estruturais atendidas?
        const demandas = DB.demandasEstratos[idg] || [];
        let bonusDemanda = 0;
        demandas.forEach(d => {
          const atendida = this.demandaAtendida(d.gatilho || {});
          bonusDemanda += atendida ? 0.6 : -0.9;
        });

        const alvo = clamp(
          g.padraoVida + bonusDemanda * 2.2
          - (E.inflacao - 4.5) * 1.4 * (g.sensibilidadeInflacao || 1)
          - (idg !== 'burguesia' && idg !== 'militares' ? (E.desemprego - 7.5) * 1.3 * (g.sensibilidadeDesemprego || 1) : 0)
          - (E.polarizacao - 55) * 0.05
          + (E.coesaoSocial - 48) * 0.06,
          3, 99);

        g.satisfacao = clamp(g.satisfacao + (alvo - g.satisfacao) * 0.22, 0, 100);
        g.tendencia = r1(g.satisfacao - (g.satisfacaoAnterior != null ? g.satisfacaoAnterior : g.satisfacao));
        g.satisfacaoAnterior = g.satisfacao;

        const freioSindical = (idg === 'operarios' || idg === 'informais') && E.formacao === 'sindicalista' ? 0.75 : 1;
        const freioTraco = (E.tracoEfeitos || {}).movimentosSociaisMult || 1;
        if (g.satisfacao < 42) {
          g.radicalizacao = clamp(g.radicalizacao + ((42 - g.satisfacao) * 0.22 * freioSindical * freioTraco * E.multEventos), 0, 100);
        } else {
          g.radicalizacao = clamp(g.radicalizacao - (1.5 + (g.satisfacao - 42) * 0.05), 0, 100);
        }

        somaPonderada += g.satisfacao * g.popNacional;
        radMediaPond += g.radicalizacao * g.popNacional;
        pesoTotal += g.popNacional;
      });

      E.radicalizacaoMedia = r1(radMediaPond / Math.max(1, pesoTotal));
      const aprovBase = somaPonderada / Math.max(1, pesoTotal);

      // componente de comunicação/narrativa e carisma
      const carisma = (E.tracoEfeitos || {}).carismaMult != null ? (E.tracoEfeitos.carismaMult) : 1;
      const bonusNarrativa = this.bonusNarrativas();
      E.aprovacao = clamp(aprovBase * 0.82 + (E.aprovacao * 0.18) + bonusNarrativa + (carisma - 1) * 12, 3, 98);
      E.aprovacao = r1(E.aprovacao);

      /* ---- Indicadores sociais agregados ---- */
      E.pobreza = clamp(E.pobreza - (E.orcamento.social - CAL.ANC_SOCIAL) * 0.03 - this.bonusMod('pobrezaDelta', 0) * 0.05 + (E.inflacaoAlimentos - 5) * 0.05 - E.crescimentoPib * 0.12, 1.5, 60);
      E.extremaPobreza = clamp(E.extremaPobreza - (E.orcamento.social - CAL.ANC_SOCIAL) * 0.012 + (E.inflacaoAlimentos - 5) * 0.03, 0.3, 30);
      E.insegurancaAlimentar = clamp(E.insegurancaAlimentar + (E.inflacaoAlimentos - 4) * 0.35 - (E.orcamento.social - CAL.ANC_SOCIAL) * 0.09 - this.bonusMod('segurancaAlimentar', 0) * 0.02, 0.5, 60);
      E.gini = clamp(E.gini - (E.impostoDetalhado.irpf - 27.5) * 0.0008 - (E.orcamento.social - CAL.ANC_SOCIAL) * 0.0006 + (E.impostoDetalhado.consumo - 26.5) * 0.0007, 0.35, 0.65);
      E.idh = r2(clamp(E.idh + (E.orcamento.educacao - CAL.ANC_EDUCACAO) * 0.0004 + (E.orcamento.saude - CAL.ANC_SAUDE) * 0.0003 - Math.max(0, E.pobreza - 25) * 0.00006, 0.55, 0.96));
      E.coesaoSocial = clamp(E.coesaoSocial - (E.polarizacao - 55) * 0.02 - E.radicalizacaoMedia * 0.03 + E.aprovacao * 0.012, 5, 100);
      E.felicidade = r1(clamp(E.felicidade + (E.aprovacao - 50) * 0.004 - (E.inflacao - 4.5) * 0.03, 2, 10));

      /* ---- Serviços públicos ---- */
      E.ideb = clamp(E.ideb + (E.orcamento.educacao - CAL.ANC_EDUCACAO) * 0.006 + this.bonusMod('bonusQualificacao', 0) * 0.002, 3, 9.5);
      E.alfabetizacao = clamp(E.alfabetizacao + (E.orcamento.educacao - CAL.ANC_EDUCACAO) * 0.012, 80, 99.9);
      E.evasaoEscolar = clamp(E.evasaoEscolar - (E.orcamento.educacao - CAL.ANC_EDUCACAO) * 0.02 - this.bonusMod('evasaoMult', 0) * 0.01 + (E.pobreza - 24) * 0.012, 0.5, 25);
      E.filaCirurgias = clamp(E.filaCirurgias - (E.orcamento.saude - CAL.ANC_SAUDE) * 0.012, 0, 6);
      E.coberturaAtencaoBasica = clamp(E.coberturaAtencaoBasica + (E.orcamento.saude - CAL.ANC_SAUDE) * 0.09, 30, 100);
      E.leitosPorMil = r2(clamp(E.leitosPorMil + (E.orcamento.saude - CAL.ANC_SAUDE) * 0.002, 0.8, 5));
      E.expectativaVida = r1(clamp(E.expectativaVida + (E.idh - 0.76) * 0.06, 65, 88));

      /* ---- Segurança pública ---- */
      E.homicidios100mil = r1(clamp(E.homicidios100mil - (E.orcamento.seguranca - CAL.ANC_SEGURANCA) * 0.22 - this.bonusMod('reducaoCrime', 0) * 0.05 + (E.pobreza - 24) * 0.03, 6, 60));
      E.sensacaoSeguranca = clamp(E.sensacaoSeguranca - (E.homicidios100mil - 20) * 0.12 + (E.orcamento.seguranca - CAL.ANC_SEGURANCA) * 0.5, 5, 95);
      E.populacaoCarceraria = rInt(clamp(E.populacaoCarceraria + (E.homicidios100mil - 20) * 120 - this.bonusMod('superlotacao', 0) * 300, 300000, 1300000));
      E.superlotacaoPrisional = rInt((E.populacaoCarceraria / 560000) * 100);

      /* ---- Meio ambiente ---- */
      E.desmatamentoKm2 = clamp(E.desmatamentoKm2 - this.bonusMod('desmatamento', 0) * 6 - (E.orcamento.ciencia - CAL.ANC_CIENCIA) * 40 + (E.crescimentoPib - 2) * 90 + this.pressaoGarimpo(), 800, 30000);
      E.poluicao = clamp(E.poluicao - this.bonusMod('poluicao', 0) * 0.2 + (E.crescimentoPib - 2) * 0.6, 5, 100);

      /* ---- Movimentos sociais ---- */
      (E.movimentos || []).forEach(m => {
        let pressao = 0;
        if (m.alinhamento === 'esquerda' || m.alinhamento === 'extremo') pressao += (55 - E.aprovacao) * 0.22;
        if (m.alinhamento === 'direita') pressao += (E.ideologia.soc < 0 ? 6 : -4) + (55 - E.aprovacao) * 0.12;
        pressao += (E.radicalizacaoMedia - 25) * 0.12;
        pressao += (E.inflacao - 4.5) * 0.4;
        if (m.id === 'caminhoneiros') pressao += (E.impostoDetalhado.combustivel - 0.34) * 12 + (this.precoMerc('energia') - 100) * 0.12;
        if (m.id === 'ambientalista' || m.id === 'indigena') pressao += (E.desmatamentoKm2 - 11000) / 900;
        if (m.id === 'empresarial') pressao += (E.impostoDetalhado.irpj - 34) * 0.4 + (E.selic - 11) * 1.2;
        if (m.id === 'antissistema') pressao += (60 - E.indiceDemocratico) * 0.2 + (45 - E.estabilidade) * 0.25;
        m.radicalizacao = clamp(m.radicalizacao + pressao * 0.35 * E.multEventos, 0, 100);
        m.tamanho = clamp(m.tamanho + (pressao > 0 ? 0.4 : -0.3), 2, 100);
        m.probMobilizacao = r2(clamp((m.radicalizacao / 100) * (m.capacidadeGreve || 0.5) * 0.25 * E.multEventos, 0, 0.6));
      });

      /* ---- Narrativas de mídia ---- */
      (E.narrativaAtiva || []).forEach(n => {
        const g = n.gatilho || {};
        let ativo = false;
        if (g.inflacaoMin != null) ativo = E.inflacao >= g.inflacaoMin;
        if (g.criminalidadeMin != null) ativo = E.criminalidadeMedia >= g.criminalidadeMin;
        if (g.desempregoMax != null) ativo = E.desemprego <= g.desempregoMax;
        if (g.escandaloAtivo != null) ativo = E.escandalosAtivos > 0;
        if (g.softPowerMin != null) ativo = E.softPower >= g.softPowerMin;
        if (g.polarizacaoMin != null) ativo = E.polarizacao >= g.polarizacaoMin;
        if (g.dividaMin != null) ativo = E.dividaPibPct >= g.dividaMin;
        if (g.desmatamentoMin != null) ativo = E.desmatamentoKm2 >= g.desmatamentoMin;
        n.peso = clamp(n.peso + (ativo ? 3.2 : -2.1), 2, 100);
      });

      /* ---- Facções ---- */
      (E.faccoes || []).forEach(f => {
        const crescimento = (E.desemprego - 7.5) * 0.4 + (E.pobreza - 24) * 0.15 - (E.orcamento.seguranca - CAL.ANC_SEGURANCA) * 0.6 - this.bonusMod('crimeOrganizado', 0) * 0.1;
        f.forca = clamp(f.forca + crescimento * 0.35 * E.multEventos, 5, 100);
      });
      E.crimeOrganizado = r1(soma(E.faccoes || [], f => f.forca) / Math.max(1, (E.faccoes || []).length));

      /* ---- Demografia ---- */
      E.natalidade = clamp(E.natalidade - 0.006 + (E.idh - 0.76) * -0.4, 8, 22);
      E.mortalidade = clamp(E.mortalidade + (E.populacaoTotal * 0.0001) - (E.idh - 0.76) * 0.6, 4, 14);
      E.populacaoTotal = r2(E.populacaoTotal * (1 + (E.natalidade - E.mortalidade) / 12000));
      E.informalidade = clamp(E.informalidade - E.crescimentoPib * 0.15 + (E.desemprego - 7.8) * 0.4, 20, 60);
      E.confiancaInstituicoes.presidencia = clamp(E.confiancaInstituicoes.presidencia * 0.9 + E.aprovacao * 0.1, 5, 95);
      E.confiancaInstituicoes.congresso = clamp(E.confiancaInstituicoes.congresso * 0.94 + (E.congressoApoio * 0.4 + 12) * 0.06, 5, 95);
      E.confiancaInstituicoes.stf = clamp(E.confiancaInstituicoes.stf * 0.95 + (100 - E.atritoSTF) * 0.35 * 0.05, 5, 95);
    },

    demandaAtendida(g) {
      const E = window.Estado;
      if (g.selicMax != null && !(E.selic <= g.selicMax)) return false;
      if (g.cargaMax != null && !(E.cargaTributaria <= g.cargaMax)) return false;
      if (g.estabilidadeMin != null && !(E.estabilidade >= g.estabilidadeMin)) return false;
      if (g.inflacaoMax != null && !(E.inflacao <= g.inflacaoMax)) return false;
      if (g.sensacaoSegurancaMin != null && !(E.sensacaoSeguranca >= g.sensacaoSegurancaMin)) return false;
      if (g.idhMin != null && !(E.idh >= g.idhMin)) return false;
      if (g.desempregoMax != null && !(E.desemprego <= g.desempregoMax)) return false;
      if (g.salarioRealMin != null && !(E.salarioReal >= g.salarioRealMin)) return false;
      if (g.protecaoTrabalhoMin != null && !(E.protecaoTrabalho || 60) >= g.protecaoTrabalhoMin) return false;
      if (g.creditoRuralMin != null && !((E.creditoRural || 30) >= g.creditoRuralMin)) return false;
      if (g.acessoMedioMin != null && !((E.acessoMedio / 100) >= g.acessoMedioMin)) return false;
      if (g.importadoQuimicosMax != null) { const q = E.mercadorias.filter(m => m.id === 'quimicos')[0]; if (!q || q.importadoPct > g.importadoQuimicosMax) return false; }
      if (g.reajusteServidorMin != null && !((E.reajusteServidor || 0) >= g.reajusteServidorMin)) return false;
      if (g.inflacaoAlimentosMax != null && !(E.inflacaoAlimentos <= g.inflacaoAlimentosMax)) return false;
      if (g.coberturaSocialMin != null && !((E.coberturaSocial || 20) >= g.coberturaSocialMin)) return false;
      if (g.orcamentoDefesaPibMin != null && !((E.orcamento.defesa * 12 / E.pib * 100) >= g.orcamentoDefesaPibMin)) return false;
      if (g.prontidaoMin != null && !(E.defesa.prontidaoGeral >= g.prontidaoMin)) return false;
      if (g.dependenciaExternaMax != null && !((E.defesa.dependenciaExternaPct || 63) <= g.dependenciaExternaMax)) return false;
      return true;
    },

    bonusNarrativas() {
      const E = window.Estado;
      let b = 0;
      (E.narrativaAtiva || []).forEach(n => {
        const peso = (n.peso - 30) / 100;
        b += n.tipo === 'pos' ? peso * 6 : n.tipo === 'neg' ? -peso * 7 : peso * 1.5;
      });
      return clamp(b, -14, 14);
    },

    pressaoGarimpo() {
      const E = window.Estado;
      const gar = (E.faccoes || []).filter(f => f.id === 'garimpo')[0];
      return gar ? gar.forca * 0.12 : 0;
    },

    /* =================================================================
       12) FASE 5 — POLÍTICA, CONGRESSO, LEIS, GABINETE
    ================================================================= */
    fasePolitica() {
      const E = window.Estado;
      const minCC = this.getMinistro('casa_civil');
      const tracoCP = (E.tracoEfeitos || {}).capitalPoliticoMult || 1;

      /* ---- Capital Político ---- */
      const bonusCC = minCC ? Math.round(minCC.votosBonus * 0.25) : 0;
      const ganhoCP = Math.max(2, Math.round(((E.aprovacao / 12) + bonusCC + (E.congressoApoio - 45) * 0.06) * tracoCP * E.multRecursos));
      E.cpPorMes = ganhoCP;
      E.capitalPolitico = clamp(E.capitalPolitico + ganhoCP, 0, 220);
      E.inteligenciaPorMes = r1(2 + (E.orcamento.seguranca - CAL.ANC_SEGURANCA) * 0.1 + this.bonusMod('inteligenciaMult', 0));
      E.inteligencia = clamp(E.inteligencia + E.inteligenciaPorMes, 0, 200);

      /* ---- Desgaste, escândalos, CPI ---- */
      E.desgastePolitico = Math.max(0, E.desgastePolitico - 1);
      let riscoEscandaloTotal = 0;
      chaves(E.gabinete).forEach(p => { const c = this.getMinistro(p); if (c) riscoEscandaloTotal += (c.riscoEscandalo || 0); });
      E.riscoEscandalo = clamp(riscoEscandaloTotal * 0.6 + E.emendasExecucaoPct * 0.16 + (100 - E.emendasTransparencia) * 0.1, 0, 100);

      if (riscoEscandaloTotal > 55 && this.chance(0.08 * E.multEventos)) {
        E.desgastePolitico += 8;
        E.escandalosAtivos++;
        E.campanha.escandalos++;
        this.log('BASTIDORES: Tribunal de Contas apontou irregularidades em contratos de ministérios políticos (+Desgaste, +Risco de CPI).', 'politica');
      }
      if (E.escandalosAtivos > 0 && this.chance(0.25)) E.escandalosAtivos--;

      const fatorJurista = E.imuneCPI ? 0 : (E.formacao === 'jurista' ? 0.5 : 1);
      if (!E.imuneCPI && E.aprovacao < 34 && E.congressoApoio < 42) {
        E.riscoCPI = clamp(E.riscoCPI + Math.round(8 * fatorJurista * E.multEventos), 0, 100);
      } else {
        E.riscoCPI = clamp(E.riscoCPI - 3, 0, 100);
      }
      if (E.riscoCPI > 70 && !E.cpiAtiva && this.chance(0.35)) {
        E.cpiAtiva = { instalada: E.turno, alvo: 'Executivo Federal', forca: E.riscoCPI };
        E.riscoCPI = 40;
        E.estabilidade -= 6;
        E.aprovacao = clamp(E.aprovacao - 4, 3, 98);
        this.log('CPI INSTALADA: comissão parlamentar de inquérito passa a investigar atos do Executivo.', 'politica');
      }
      if (E.cpiAtiva) {
        E.cpiAtiva.duracao = (E.cpiAtiva.duracao || 0) + 1;
        E.desgastePolitico += 1;
        if (E.cpiAtiva.duracao >= 6) {
          E.cpiAtiva = null;
          E.campanha.crisesSuperadas++;
          this.log('CPI ENCERRADA: relatório final aprovado sem indiciamento do presidente (−desgaste).', 'politica');
        }
      }

      /* ---- Apoio no Congresso / partidos ---- */
      E.congressoApoio = this.calcularApoioCongresso();
      E.fidelidadeBase = clamp(45 + (E.congressoApoio - 48) * 0.5 + (minCC ? minCC.competencia * 0.12 : 0) - E.desgastePolitico * 0.4, 5, 98);

      // emendas: custo mensal e efeito em apoio/escândalo
      const custoEmendas = (E.emendasVolume * (E.emendasExecucaoPct / 100));
      E.tesouro = r1(E.tesouro - custoEmendas);
      E.emendasRisco = clamp((E.emendasExecucaoPct / 100) * (100 - E.emendasTransparencia) / 100, 0, 1);

      /* ---- Estabilidade institucional ---- */
      let est = 50;
      est += (E.aprovacao - 50) * 0.28;
      est += (E.congressoApoio - 48) * 0.22;
      est += (E.apoioMilitar - 60) * 0.18;
      est -= E.polarizacao * 0.14;
      est -= E.radicalizacaoMedia * 0.16;
      est -= E.escandalosAtivos * 4;
      est -= (E.cpiAtiva ? 6 : 0);
      est += (E.indiceDemocratico - 70) * 0.12;
      est -= Math.max(0, (E.inflacao - 6)) * 1.2;
      E.estabilidade = clamp(E.estabilidade * 0.6 + est * 0.4, 0, 100);

      E.polarizacao = clamp(E.polarizacao + (E.aprovacao > 60 || E.aprovacao < 35 ? 0.6 : -0.35) + this.bonusMod('polarizacao', 0) * 0.1, 5, 100);
      E.indiceDemocratico = clamp(E.indiceDemocratico + this.bonusMod('indiceDemocratico', 0) * 0.2 + (E.estabilidade > 70 ? 0.2 : -0.15), 5, 100);

      E.apoioMilitar = clamp(E.apoioMilitar
        + ((E.populacao.militares ? E.populacao.militares.satisfacao - 55 : 0) * 0.06)
        + ((E.orcamento.defesa - CAL.ANC_DEFESA) * 0.8)
        - (E.atritoSTF > 70 ? 0.4 : 0), 0, 100);
      E.apoioMercado = clamp(E.apoioMercado
        + ((E.populacao.burguesia ? E.populacao.burguesia.satisfacao - 50 : 0) * 0.05)
        - Math.max(0, E.dividaPibPct - 76) * 0.25
        + (E.resultadoPrimario > 0 ? 0.6 : -0.4), 0, 100);

      /* ---- Risco de impeachment ---- */
      if (E.regras.impeachment) {
        const ri = DB.riscosInstitucionais && DB.riscosInstitucionais.impeachment;
        let risco = (ri ? ri.baseProbMes : 0.005) * 100;
        if (E.aprovacao < 20) risco += 6;
        if (E.estabilidade < 30) risco += 5;
        if (E.apoioMilitar < 25) risco += 4;
        if (E.cpiAtiva) risco += 3;
        if (E.escandalosAtivos > 1) risco += 4;
        if (E.congressoApoio < 30) risco += 4;
        risco *= E.multEventos;
        E.riscoImpeachment = clamp(E.riscoImpeachment * 0.75 + risco * 0.25, 0, 100);
      } else E.riscoImpeachment = 0;

      /* ---- Tramitação de leis ---- */
      this._processarTramitacao();

      /* ---- Temperatura institucional ---- */
      const radMedia = E.radicalizacaoMedia;
      E.temperaturaInstitucional = clamp(Math.round(
        (E.inflacao * 2.5) + (radMedia * 0.7) + (E.riscoCPI * 0.4) + ((100 - E.congressoApoio) * 0.25) + E.riscoImpeachment * 0.5
      ), 0, 100);
    },

    _processarTramitacao() {
      const E = window.Estado;
      const concluidas = [];
      E.leisTramitando = (E.leisTramitando || []).filter(t => {
        const lei = DB.leisMapa[t.id];
        if (!lei) return false;
        t.progresso += 1;
        t.mesAtual = (t.mesAtual || 0) + 1;

        const prazo = t.tipo === 'PEC' ? 8 : t.tipo === 'Complementar' ? 5 : (lei.meses || 4);
        if (t.mesAtual < prazo) return true;

        const sim = this.simularVotoLei(t.id, t.emendas || 0);
        if (!sim) return false;
        if (sim.aprovada) {
          this._sancionarLei(t.id, sim);
          concluidas.push(t.id);
          return false;
        } else {
          E.leisRejeitadas.push(t.id);
          E.desgastePolitico += 6;
          E.campanha.leisTravadas++;
          this.log('DERROTA NO CONGRESSO: "' + lei.nome + '" rejeitada com ' + (sim.pctSim * 100).toFixed(1) + '% (eram necessários ' + (sim.quorum * 100).toFixed(0) + '%).', 'politica');
          return false;
        }
      });
      concluidas.forEach(() => {});
    },

    _sancionarLei(leiId, sim) {
      const E = window.Estado;
      const lei = DB.leisMapa[leiId] || (sim && sim.lei);
      if (!lei) return;
      if (E.leisAtivas.indexOf(leiId) === -1) E.leisAtivas.push(leiId);
      E.campanha.leisAprovadas++;
      const ef = lei.efeito || {};
      this.aplicarEfeitos(ef, 'lei:' + leiId);
      if (lei.impactoGrupos) {
        chaves(lei.impactoGrupos).forEach(gId => {
          if (E.populacao[gId]) E.populacao[gId].satisfacao = clamp(E.populacao[gId].satisfacao + lei.impactoGrupos[gId], 0, 100);
        });
      }
      E.modificadores.push({ id: 'lei_' + leiId, nome: lei.nome, turnosRestantes: -1, origem: 'lei', efeitos: ef });
      this.log('LEI SANCIONADA: "' + lei.nome + '" entra em vigor' + (sim ? ' com ' + (sim.pctSim * 100).toFixed(1) + '% dos votos.' : '.'), 'politica');
      this.emitir('soberania:lei', { id: leiId, lei: lei });
    },

    calcularApoioCongresso() {
      const E = window.Estado;
      const pEcon = Number(E.ideologia.econ || E.partido.econ || 0);
      const pSoc = Number(E.ideologia.soc || E.partido.soc || 0);
      const bonusGabinete = this.bonusGabineteVotos();
      const emendasFator = (E.emendasExecucaoPct / 100) * 12;
      let total = 0, apoio = 0;

      const partidos = (E.congresso.partidos || []).length ? E.congresso.partidos : DB.partidos;
      partidos.forEach(p => {
        const cad = (p.deputados || 0) + (p.senadores || 0);
        if (!cad) return;
        const dist = Math.abs(pEcon - (p.ideologiaEcon || 0)) + Math.abs(pSoc - (p.ideologiaSoc || 0));
        const prag = p.pragmatismo != null ? p.pragmatismo : 0.5;
        let chance = 52 - (dist * 8 * (1 - prag)) + (bonusGabinete * 0.4 * prag) + (emendasFator * prag) - (E.desgastePolitico * 0.4);
        if (p.alinhamento === 'governo') chance += 26;
        if (p.alinhamento === 'oposicao') chance -= 24;
        if (p.doJogador) chance = Math.max(chance, 88);
        chance += (E.aprovacao - 50) * 0.18;
        chance -= E.riscoImpeachment * 0.12;
        chance = clamp(chance, 3, 97);
        apoio += chance * cad;
        total += cad;
      });

      // ajuste fino pelas bancadas temáticas (v2)
      const banc = (E.congresso.bancadas && E.congresso.bancadas.length) ? E.congresso.bancadas : DB.bancadas;
      if (banc.length) {
        let tB = 0, aB = 0;
        banc.forEach(b => {
          const cad = (b.deputados || 0) + (b.senadores || 0);
          const dist = Math.abs(pEcon - (b.ideologiaEcon || 0)) + Math.abs(pSoc - (b.ideologiaSoc || 0));
          let ch = 52 - (dist * 8 * (1 - (b.pragmatismo || 0.5))) + (bonusGabinete * 0.4 * (b.pragmatismo || 0.5)) + (emendasFator * (b.pragmatismo || 0.5)) - (E.desgastePolitico * 0.4);
          ch = clamp(ch, 5, 95);
          aB += ch * cad; tB += cad;
        });
        if (tB > 0) apoio = apoio * 0.6 + (aB / tB) * (total || 1) * 0.4;
      }

      return total > 0 ? clamp(r1(apoio / total), 2, 98) : 50;
    },

    bonusGabineteVotos() {
      const E = window.Estado;
      return soma(chaves(E.gabinete), p => { const c = this.getMinistro(p); return c ? (c.votosBonus || 0) : 0; });
    },

    getMinistro(pastaId) {
      const E = window.Estado;
      const id = E.gabinete[pastaId];
      if (!id) return null;
      return DB.candidatosMinistros.filter(c => c.id === id)[0] || null;
    },

    /* =================================================================
       13) FASE 6 — PESQUISA, FOCOS E MODIFICADORES
    ================================================================= */
    fasePesquisaEFocos() {
      const E = window.Estado;
      const minCT = this.getMinistro('ciencia_tecnologia');
      const bonusMin = minCT ? (minCT.competencia - 70) * 0.006 : 0;
      const bonusFormacao = (DB.formacoesPresidenciais[E.formacao] || {}).efeitos || {};
      const multPesquisa = (1 + bonusMin + (bonusFormacao.pesquisaMult ? bonusFormacao.pesquisaMult - 1 : 0) + this.bonusMod('pesquisaMult', 0));

      const geracaoMensal = ((E.orcamento.ciencia * 4.5) + (E.pib * 0.0012)) * multPesquisa * E.multRecursos;
      E.pontosPesquisa = r1(E.pontosPesquisa + geracaoMensal);
      E.pesquisaPorMes = r1(geracaoMensal);

      // aloca pontos nas pesquisas ativas (slots)
      const ativas = (E.pesquisasAtivas || []).slice(0, E.slotsPesquisaMax);
      if (ativas.length) {
        const porPesquisa = E.pontosPesquisa / ativas.length;
        ativas.forEach(p => {
          const tech = DB.tecnologiasMapa[p.id];
          if (!tech) return;
          p.progresso += porPesquisa;
          if (p.progresso >= tech.custo) {
            E.pontosPesquisa -= tech.custo;
            E.tecnologiasDesbloqueadas.push(p.id);
            E.campanha.focosConcluidos += 0;
            this.aplicarEfeitos(tech.efeitos || {}, 'tech:' + p.id);
            if (tech.liberaMetodo) {
              chaves(DB.metodosProducaoMapa).forEach(setor => {
                const lista = DB.metodosProducaoMapa[setor] || {};
                if (lista[tech.liberaMetodo]) E.metodosDisponiveis = (E.metodosDisponiveis || []).concat([setor + ':' + tech.liberaMetodo]);
              });
            }
            this.log('PESQUISA CONCLUÍDA: "' + tech.nome + '" disponível para aplicação nos métodos de produção.', 'tecnologia');
            E.pesquisasAtivas = E.pesquisasAtivas.filter(x => x.id !== p.id);
          }
        });
        E.pontosPesquisa = Math.max(0, E.pontosPesquisa);
      }
      // compat v2: pesquisa única
      if (E.pesquisaAtual) {
        const tech = DB.tecnologiasMapa[E.pesquisaAtual];
        if (tech && E.pontosPesquisa >= tech.custo) {
          E.pontosPesquisa -= tech.custo;
          if (E.tecnologiasDesbloqueadas.indexOf(tech.id) === -1) E.tecnologiasDesbloqueadas.push(tech.id);
          this.aplicarEfeitos(tech.efeitos || {}, 'tech:' + tech.id);
          E.pesquisaAtual = null;
          E.progressoPesquisa = 0;
          this.log('PESQUISA CONCLUÍDA: "' + tech.nome + '".', 'tecnologia');
        } else if (tech) {
          E.progressoPesquisa = r1((E.pontosPesquisa / tech.custo) * 100);
        }
      }

      /* ---- Focos nacionais ---- */
      if (E.focoAtual) {
        E.turnosFocoRestantes--;
        E.focoProgresso++;
        const foco = DB.focosMapa[E.focoAtual];
        if (E.turnosFocoRestantes <= 0) {
          if (foco) {
            E.focosConcluidos.push(foco.id);
            E.campanha.focosConcluidos++;
            this.aplicarEfeitoFoco(foco);
            this.log('FOCO NACIONAL CONCLUÍDO: ' + foco.nome + '!', 'tecnologia');
            this.emitir('soberania:foco', { id: foco.id, foco: foco });
          }
          E.focoAtual = null;
          E.turnosFocoRestantes = 0;
        }
      }
    },

    aplicarEfeitoFoco(foco) {
      this.aplicarEfeitos(foco.efeito || {}, 'foco:' + foco.id);
    },

    /**
     * APLICADOR UNIVERSAL DE EFEITOS
     * Todas as ações (leis, focos, eventos, obras, techs, programas)
     * convergem para cá — mantém o motor auditável em um só lugar.
     */
    aplicarEfeitos(ef, origem) {
      const E = window.Estado;
      if (!ef) return;
      const reg = (delta, campo) => { E._aplicados = E._aplicados || {}; E._aplicados[campo] = (E._aplicados[campo] || 0) + delta; };

      // recursos diretos
      if (ef.tesouro) { E.tesouro = r1(Math.max(-50, E.tesouro + ef.tesouro)); reg(ef.tesouro, 'tesouro'); }
      if (ef.capitalPolitico) E.capitalPolitico = clamp(E.capitalPolitico + ef.capitalPolitico, 0, 250);
      if (ef.inteligenciaDelta) E.inteligencia = clamp(E.inteligencia + ef.inteligenciaDelta, 0, 200);
      if (ef.inteligencia) E.inteligencia = clamp(E.inteligencia + ef.inteligencia, 0, 200);
      if (ef.reservas) E.reservas = Math.max(0, E.reservas + ef.reservas);
      if (ef.arrecadacao) E._bonusArrecadacaoMensal = (E._bonusArrecadacaoMensal || 0) + ef.arrecadacao;
      if (ef.gastoPublico) E._bonusGastoMensal = (E._bonusGastoMensal || 0) + ef.gastoPublico;
      if (ef.gastoSocial) E.orcamento.social = clamp(E.orcamento.social + ef.gastoSocial, 0, 120);
      if (ef.gastoSaude) E.orcamento.saude = clamp(E.orcamento.saude + ef.gastoSaude, 0, 90);
      if (ef.gastoDefesa) E.orcamento.defesa = clamp(E.orcamento.defesa + ef.gastoDefesa, 0, 90);

      // macro
      if (ef.inflacao) E.inflacao = clamp(E.inflacao + ef.inflacao, 0.4, 60);
      if (ef.inflacaoDelta) E.inflacao = clamp(E.inflacao + ef.inflacaoDelta, 0.4, 60);
      if (ef.inflacaoAlimentos) E.inflacaoAlimentos = clamp(E.inflacaoAlimentos + ef.inflacaoAlimentos, -8, 60);
      if (ef.selic) { E.selic = clamp(E.selic + ef.selic, 2, 24); E.selicDefinidaPeloJogador = true; }
      if (ef.cambio) E.cambio = clamp(E.cambio * (1 + ef.cambio / 10), 3.2, 14);
      if (ef.riscoPaisDelta || ef.riscoDelta) E.riscoPais = clamp(E.riscoPais + (ef.riscoPaisDelta || ef.riscoDelta), 40, 1600);
      if (ef.riscoPais) E.riscoPais = clamp(E.riscoPais + ef.riscoPais, 40, 1600);
      if (ef.pibMult) { E.pib = Math.max(3000, E.pib * ef.pibMult); }
      if (ef.pibBonus) E._pibBonusPermanente = (E._pibBonusPermanente || 0) + ef.pibBonus;
      if (ef.desempregoDelta) E.desemprego = clamp(E.desemprego + ef.desempregoDelta, 2.5, 30);
      if (ef.divida) E.divida = Math.max(0, E.divida + ef.divida);
      if (ef.credibilidadeBC) E.credibilidadeBC = clamp(E.credibilidadeBC + ef.credibilidadeBC, 0, 100);
      if (ef.investimento) E.investimentoEstrangeiro = clamp(E.investimentoEstrangeiro * (1 + ef.investimento / 100), 0.2, 40);
      if (ef.exportacao) E.exportacoes = clamp(E.exportacoes * (1 + ef.exportacao / 100), 5, 90);
      if (ef.importacaoEnergia || ef.importadoEnergia) E._reducaoImportEnergia = (E._reducaoImportEnergia || 0) + Math.abs(ef.importadoEnergia || ef.importacaoEnergia || 0);

      // aprovação e política
      if (ef.aprovacao) E.aprovacao = clamp(E.aprovacao + ef.aprovacao, 3, 98);
      if (ef.aprovacaoDelta) E.aprovacao = clamp(E.aprovacao + ef.aprovacaoDelta, 3, 98);
      if (ef.apoioCongresso) E.congressoApoio = clamp(E.congressoApoio + ef.apoioCongresso, 2, 98);
      if (ef.estabilidade) E.estabilidade = clamp(E.estabilidade + ef.estabilidade, 0, 100);
      if (ef.indiceDemocratico) E.indiceDemocratico = clamp(E.indiceDemocratico + ef.indiceDemocratico, 0, 100);
      if (ef.polarizacao) E.polarizacao = clamp(E.polarizacao + ef.polarizacao, 0, 100);
      if (ef.atritoSTF) E.atritoSTF = clamp(E.atritoSTF + ef.atritoSTF, 0, 100);
      if (ef.direitosHumanos) E.direitosHumanos = clamp((E.direitosHumanos || 60) + ef.direitosHumanos, 0, 100);
      if (ef.riscoImpeachment) E.riscoImpeachment = clamp(E.riscoImpeachment + ef.riscoImpeachment, 0, 100);
      if (ef.riscoEscandalo) E.riscoEscandalo = clamp(E.riscoEscandalo + ef.riscoEscandalo, 0, 100);
      if (ef.riscoCpi) E.riscoCPI = clamp(E.riscoCPI + ef.riscoCpi, 0, 100);
      if (ef.desgaste) E.desgastePolitico += ef.desgaste;

      // sociedade
      if (ef.pobrezaDelta) E.pobreza = clamp(E.pobreza + ef.pobrezaDelta, 1, 65);
      if (ef.insegurancaAlimentar) E.insegurancaAlimentar = clamp(E.insegurancaAlimentar + ef.insegurancaAlimentar, 0, 70);
      if (ef.segurancaAlimentar) E.insegurancaAlimentar = clamp(E.insegurancaAlimentar - ef.segurancaAlimentar, 0, 70);
      if (ef.saudeDelta || ef.saude) E._bonusSaude = (E._bonusSaude || 0) + (ef.saudeDelta || ef.saude);
      if (ef.educacao) E._bonusEducacao = (E._bonusEducacao || 0) + ef.educacao;
      if (ef.bonusQualificacao) E.estados.forEach(e => { e.qualificacao = clamp(e.qualificacao + ef.bonusQualificacao, 15, 99); });
      if (ef.qualificacao) E.estados.forEach(e => { e.qualificacao = clamp(e.qualificacao + ef.qualificacao, 15, 99); });
      if (ef.evasaoMult) E.evasaoEscolar = clamp(E.evasaoEscolar * ef.evasaoMult, 0.3, 30);
      if (ef.coesaoSocial) E.coesaoSocial = clamp(E.coesaoSocial + ef.coesaoSocial, 0, 100);
      if (ef.gini) E.gini = clamp(E.gini + ef.gini, 0.32, 0.68);
      if (ef.idhMin) E.idh = clamp(E.idh, ef.idhMin, 0.96);
      if (ef.filaCirurgias) E.filaCirurgias = clamp(E.filaCirurgias + ef.filaCirurgias, 0, 8);

      // segurança
      if (ef.reducaoCrime) E.estados.forEach(e => { e.criminalidade = clamp(e.criminalidade - ef.reducaoCrime, 3, 99); });
      if (ef.criminalidade) E.estados.forEach(e => { e.criminalidade = clamp(e.criminalidade + ef.criminalidade, 3, 99); });
      if (ef.crimeOrganizado) E.faccoes.forEach(f => { f.forca = clamp(f.forca + ef.crimeOrganizado, 3, 100); });
      if (ef.contrabando || ef.contrabandoMult) E._contrabandoMult = (E._contrabandoMult || 1) * (ef.contrabandoMult || (1 - (ef.contrabando || 0) / 100));
      if (ef.letalidade) E.letalidadePolicial = clamp(E.letalidadePolicial + ef.letalidade * 100, 1000, 20000);
      if (ef.letalidadeMult) E.letalidadePolicial = r1(E.letalidadePolicial * ef.letalidadeMult);
      if (ef.superlotacao) E.superlotacaoPrisional = clamp(E.superlotacaoPrisional + ef.superlotacao, 60, 300);
      if (ef.garimpoIlegal) { const g = E.faccoes.filter(f => f.id === 'garimpo')[0]; if (g) g.forca = clamp(g.forca + ef.garimpoIlegal * -0.2, 3, 100); }

      // meio ambiente
      if (ef.desmatamento) E.desmatamentoKm2 = clamp(E.desmatamentoKm2 + ef.desmatamento * 60, 500, 32000);
      if (ef.poluicao) E.poluicao = clamp(E.poluicao + ef.poluicao * 0.4, 3, 100);
      if (ef.energiaLimpa) E.energiaLimpaPct = clamp((E.energiaLimpaPct || 84) + ef.energiaLimpa * 0.25, 40, 100);

      // defesa
      if (ef.prontidaoDelta || ef.prontidao) {
        const d = ef.prontidaoDelta || ef.prontidao;
        E.defesa.prontidaoGeral = clamp(E.defesa.prontidaoGeral + d, 5, 100);
      }
      if (ef.poderNaval) E.defesa.poderNaval = clamp((E.defesa.poderNaval || 30) + ef.poderNaval, 0, 200);
      if (ef.poderAereo) E.defesa.poderAereo = clamp((E.defesa.poderAereo || 30) + ef.poderAereo, 0, 200);
      if (ef.poderTerrestre) E.defesa.poderTerrestre = clamp((E.defesa.poderTerrestre || 40) + ef.poderTerrestre, 0, 200);
      if (ef.poderMilitar) E.defesa.poderMilitarGlobal = clamp((E.defesa.poderMilitarGlobal || 21) + ef.poderMilitar * 0.2, 0, 100);
      if (ef.moralMult || ef.moral) E.defesa.moral = clamp((E.defesa.moral || 60) + (ef.moral || 0), 0, 100);
      if (ef.reservaDelta) E.defesa.reservaMobilizavel = (E.defesa.reservaMobilizavel || 1300000) + ef.reservaDelta;
      if (ef.defesaLocal) E.defesa.defesaTerritorio = clamp((E.defesa.defesaTerritorio || 50) + ef.defesaLocal * 0.2, 0, 150);
      if (ef.contraespionagem) E.defesa.contraespionagem = clamp((E.defesa.contraespionagem || 41) + ef.contraespionagem, 0, 100);
      if (ef.dependenciaExterna) E.defesa.dependenciaExternaPct = clamp((E.defesa.dependenciaExternaPct || 63) + ef.dependenciaExterna * 100, 5, 100);
      if (ef.materialBelicoOferta) { const m = E.mercadorias.filter(x => x.id === 'material_belico')[0]; if (m) m.ofertaBase = clamp(m.ofertaBase * (1 + ef.materialBelicoOferta / 100), 10, 400); }
      if (ef.riscoSancao) E.riscoSancao = clamp((E.riscoSancao || 0) + ef.riscoSancao, 0, 100);

      // diplomacia
      if (ef.softPower) E.softPower = clamp(E.softPower + ef.softPower, 0, 100);
      if (ef.reputacao) E.reputacao = clamp(E.reputacao + ef.reputacao, 0, 100);
      if (ef.influenciaRegional) E.influenciaRegional = clamp(E.influenciaRegional + ef.influenciaRegional, 0, 100);
      if (ef.financiamento || ef.financiamentoBarato) E._financiamentoBarato = (E._financiamentoBarato || 0) + (ef.financiamento || ef.financiamentoBarato);
      if (ef.atritoEUA) { const p = this.pais('USA'); if (p) p.relacao = clamp(p.relacao + ef.atritoEUSA * -1, 0, 100); }
      if (ef.relacao) chaves(ef.relacao).forEach(iso => { const p = this.pais(iso); if (p) p.relacao = clamp(p.relacao + ef.relacao[iso], 0, 100); });
      if (ef.relacaoRegional) E.paises.forEach(p => { if (p.regiao === 'América do Sul') p.relacao = clamp(p.relacao + ef.relacaoRegional, 0, 100); });
      if (ef.tensaoTeatro) (E.defesa.teatros || []).forEach(t => { t.tensao = clamp(t.tensao + ef.tensaoTeatro * 0.4, 0, 100); });

      // cadeias
      if (ef.ofertaAco) this._ajustarOfertaBase('aco_cimento', ef.ofertaAco);
      if (ef.ofertaQuimicos) this._ajustarOfertaBase('quimicos', ef.ofertaQuimicos);
      if (ef.ofertaAltaTech) this._ajustarOfertaBase('alta_tech', ef.ofertaAltaTech);
      if (ef.ofertaMinerio) this._ajustarOfertaBase('minerio_petroleo', ef.ofertaMinerio);
      if (ef.industriaProd) E._bonusIndustria = (E._bonusIndustria || 0) + ef.industriaProd;
      if (ef.bonusProdIndustria) E._bonusIndustria = (E._bonusIndustria || 0) + ef.bonusProdIndustria;
      if (ef.agroProd) E._bonusAgro = (E._bonusAgro || 0) + ef.agroProd;
      if (ef.energiaOferta) E._bonusEnergia = (E._bonusEnergia || 0) + ef.energiaOferta;
      if (ef.energiaProd) E._bonusEnergiaAbs = (E._bonusEnergiaAbs || 0) + ef.energiaProd;
      if (ef.energiaCons) E._penalidadeEnergia = (E._penalidadeEnergia || 0) + ef.energiaCons;
      if (ef.riscoApagao || ef.riscoApagaoMult) E._riscoApagaoMult = (E._riscoApagaoMult || 1) * (ef.riscoApagaoMult || (1 + (ef.riscoApagao || 0)));
      if (ef.combustivelOferta) E._bonusCombustivel = (E._bonusCombustivel || 0) + ef.combustivelOferta;
      if (ef.acessoDelta) E.estados.forEach(e => { e.acessoMercado = clamp(e.acessoMercado + ef.acessoDelta * 100, 10, 100); });
      if (ef.bonusInfraGeral) E.estados.forEach(e => (e.provincias || []).forEach(p => { p.infra = clamp(p.infra + ef.bonusInfraGeral, 10, 100); }));
      if (ef.custoFreteMult) E._custoFreteMult = (E._custoFreteMult || 1) * ef.custoFreteMult;
      if (ef.custoFrete) E._custoFreteMult = (E._custoFreteMult || 1) * (1 + ef.custoFrete);
      if (ef.emprego || ef.empregoDelta) E._bonusEmprego = (E._bonusEmprego || 0) + (ef.emprego || ef.empregoDelta);
      if (ef.pesquisaBonus) E._bonusPesquisa = (E._bonusPesquisa || 0) + ef.pesquisaBonus;
      if (ef.eficienciaAdm) E._bonusEficiencia = (E._bonusEficiencia || 0) + ef.eficienciaAdm;
      if (ef.eficienciaGasto) E._bonusEficienciaGasto = (E._bonusEficienciaGasto || 0) + ef.eficienciaGasto;
      if (ef.alcanceDigital) E.alcanceDigital = clamp((E.alcanceDigital || 58) + ef.alcanceDigital, 0, 100);
      if (ef.turismo) E._bonusTurismo = (E._bonusTurismo || 0) + ef.turismo;
      if (ef.complexidadeEconomica || ef.eci) E.eci = clamp(E.eci + (ef.complexidadeEconomica || ef.eci || 0), 0, 2.5);

      // satisfação por estrato
      if (ef.satisfacao) {
        chaves(ef.satisfacao).forEach(k => {
          if (E.populacao[k]) E.populacao[k].satisfacao = clamp(E.populacao[k].satisfacao + ef.satisfacao[k], 0, 100);
        });
      }
      chaves(ef).forEach(k => {
        const m = /^satisfacao([A-Z].*)$/.exec(k);
        if (m) {
          const gid = m[1].charAt(0).toLowerCase() + m[1].slice(1);
          if (E.populacao[gid]) E.populacao[gid].satisfacao = clamp(E.populacao[gid].satisfacao + ef[k], 0, 100);
        }
      });
      if (ef.aprovacaoInformais && E.populacao.informais) E.populacao.informais.satisfacao = clamp(E.populacao.informais.satisfacao + ef.aprovacaoInformais, 0, 100);
      if (ef.aprovacaoJovem) E.aprovacaoJovemBonus = clamp((E.aprovacaoJovemBonus || 0) + ef.aprovacaoJovem, -20, 30);
      if (ef.aprovacaoMulheres) E.aprovacaoMulheresBonus = clamp((E.aprovacaoMulheresBonus || 0) + ef.aprovacaoMulheres, -20, 30);

      // marcos e fim de jogo
      if (ef.marco) { E.marcos = E.marcos || []; if (E.marcos.indexOf(ef.marco) === -1) E.marcos.push(ef.marco); }
      if (ef.fimDeJogo) { E.fimDeJogo = { tipo: ef.fimDeJogo, turno: E.turno, data: this.dataExtenso() }; }

      // genéricos
      if (ef.meses) E._mesesPerdidos = (E._mesesPerdidos || 0) + ef.meses;
      if (origem) { E._aplicados = E._aplicados || {}; E._aplicados._ultimo = origem; }
    },

    _ajustarOfertaBase(idMerc, delta) {
      const E = window.Estado;
      const m = E.mercadorias.filter(x => x.id === idMerc)[0];
      if (m) m.ofertaBase = clamp(m.ofertaBase + delta, 10, 500);
    },

    bonusMod(campo, padrao) {
      const E = window.Estado;
      let v = padrao != null ? padrao : 0;
      const direto = E['_' + campo];
      // campos acumulados internamente
      const mapa = {
        acesso: 0, acessoDelta: 0, custoFreteMult: E._custoFreteMult || 1, industriaProd: E._bonusIndustria || 0,
        bonusProdIndustria: E._bonusIndustria || 0, agroProd: (E._bonusAgro || 0) / 100, ofertaQuimicos: 0, ofertaAltaTech: 0,
        ofertaMinerio: 0, materialBelicoOferta: 0, prontidao: 0, reducaoCrime: 0, crimeOrganizado: 0, desmatamento: 0,
        poluicao: 0, softPower: 0, pesquisaMult: (E._bonusPesquisa || 0) / 100, inteligenciaMult: 0, eficienciaAdm: E._bonusEficiencia || 0,
        eficienciaGasto: E._bonusEficienciaGasto || 0, empregoDelta: E._bonusEmprego || 0, pobrezaDelta: 0, saudeDelta: E._bonusSaude || 0,
        bonusQualificacao: 0, riscoSeca: 0, contrabando: 0, indiceDemocratico: 0, polarizacao: 0, superlotacao: 0,
        segurancaAlimentar: 0, controleTerritorial: 0, importadoAltaTech: 0, energiaLimpa: 0, evasaoMult: 0
      };
      if (tem(mapa, campo) && typeof mapa[campo] === 'number') v = mapa[campo];

      // modificadores ativos (leis, focos, UF, cenário)
      (E.modificadores || []).forEach(m2 => {
        const ef = m2.efeitos || {};
        if (typeof ef[campo] === 'number') v += ef[campo];
      });
      return v;
    },

    bonusModUF(est, campo) {
      let v = 0;
      (est.mods || []).forEach(id => {
        const m = DB.modificadoresUF[id];
        if (m && m.efeitos && typeof m.efeitos[campo] === 'number') v += m.efeitos[campo];
      });
      return v;
    },

    /* =================================================================
       14) FASE 7 — OBRAS E MEGAPROJETOS
    ================================================================= */
    faseObrasEMegaprojetos() {
      const E = window.Estado;
      const minInfra = this.getMinistro('infra');
      const velMult = minInfra ? clamp(0.85 + (minInfra.competencia - 70) * 0.006, 0.7, 1.35) : 1;

      // obras em andamento
      const concluidas = [];
      (E.obras.andamento || []).forEach(o => {
        o.mesesDecorridos = (o.mesesDecorridos || 0) + 1;
        o.progresso = clamp((o.mesesDecorridos / Math.max(1, o.mesesTotal)) * 100 * velMult, 0, 100);
        if (o.progresso >= 100) concluidas.push(o);
      });
      concluidas.forEach(o => {
        E.obras.andamento = E.obras.andamento.filter(x => x !== o);
        E.obras.concluidas.push(o);
        E.campanha.obrasEntregues++;
        const alvo = this.provinciaPorId(o.provinciaId);
        if (alvo) {
          const c = DB.construcoesMapa[o.tipo] || {};
          const ef = c.efeitos || {};
          if (ef.energiaProd) alvo.provincia.recursos.energia = (alvo.provincia.recursos.energia || 0) + Math.round(ef.energiaProd * 12);
          if (ef.industriaProd) alvo.provincia.recursos.industria = (alvo.provincia.recursos.industria || 0) + Math.round(ef.industriaProd * 2);
          if (ef.acesso) alvo.provincia.recursos.logistica = (alvo.provincia.recursos.logistica || 0) + Math.round(ef.acesso * 120);
          if (ef.exportacao) alvo.provincia.recursos.portos = (alvo.provincia.recursos.portos || 0) + Math.round(ef.exportacao * 0.6);
          if (ef.turismo) alvo.provincia.recursos.turismo = (alvo.provincia.recursos.turismo || 0) + ef.turismo;
          alvo.provincia.infra = clamp(alvo.provincia.infra + 6, 10, 100);
          alvo.estado.investimentoFederal = (alvo.estado.investimentoFederal || 0) + o.custoTotal * 0.4;
          this.aplicarEfeitos(ef, 'obra:' + o.id);
        }
        this.log('OBRA ENTREGUE: ' + o.nome + ' em ' + o.local + ' concluída (R$ ' + o.custoTotal.toFixed(1) + ' bi).', 'economia');
      });

      // inicia obras da fila conforme caixa
      while ((E.obras.fila || []).length && E.tesouro > 40) {
        const o = E.obras.fila[0];
        E.obras.fila.shift();
        E.obras.andamento.push(o);
        this.log('OBRA INICIADA: ' + o.nome + ' em ' + o.local + ' (R$ ' + o.custoTotal.toFixed(1) + ' bi, ' + o.mesesTotal + ' meses).', 'economia');
        break; // 1 obra nova por mês para não estourar o caixa
      }

      // megaprojetos ativos
      (E.megaprojetos || []).forEach(mp => {
        if (!mp.ativo) return;
        if (mp.reqTech && E.tecnologiasDesbloqueadas.indexOf(mp.reqTech) === -1) return;
        const aporteMensal = Math.max(0.3, mp.custoTotal / Math.max(1, mp.mesesRestantes));
        if (E.tesouro < aporteMensal + 20) { mp.paralisado = true; return; }
        mp.paralisado = false;
        E.tesouro = r1(E.tesouro - aporteMensal);
        mp.aportado = r1(mp.aportado + aporteMensal);
        mp.mesesRestantes = Math.max(0, mp.mesesRestantes - 1);
        mp.progresso = clamp(100 - (mp.mesesRestantes / Math.max(1, mp.mesesRestantes + 1)) * 100, 0, 100);
        mp.progresso = clamp(((mp.aportado / Math.max(0.1, mp.custoTotal)) * 100), 0, 100);
        if (mp.progresso >= 100 || mp.mesesRestantes <= 0) {
          mp.ativo = false; mp.concluido = true; mp.progresso = 100;
          this.aplicarEfeitos(mp.efeitos || {}, 'megaprojeto:' + mp.id);
          this.log('MEGAPROJETO CONCLUÍDO: ' + mp.nome + '.', 'marco');
        }
      });
    },

    /* =================================================================
       15) FASE 8 — DEFESA, INTELIGÊNCIA, FACÇÕES E GUERRA
    ================================================================= */
    faseDefesaEInteligencia() {
      const E = window.Estado;
      const D = E.defesa;
      const mercBelica = E.mercadorias.filter(m => m.id === 'material_belico')[0] || { oferta: 85, demanda: 90 };
      const mercEnergia = E.mercadorias.filter(m => m.id === 'energia')[0] || { oferta: 104, demanda: 100 };
      const fatorOrcamentoDef = clamp(E.orcamento.defesa / CAL.ANC_DEFESA, 0.3, 3.5);
      D.orcamentoMensal = E.orcamento.defesa;
      D.orcamentoPibPct = r2((E.orcamento.defesa * 12 / E.pib) * 100);

      const deltaMunicao = ((mercBelica.oferta / Math.max(1, mercBelica.demanda)) * 4 * fatorOrcamentoDef) - 3.2 - (E.guerra ? 2.4 : 0);
      const deltaComb = ((mercEnergia.oferta / Math.max(1, mercEnergia.demanda)) * 4 * fatorOrcamentoDef) - 3.0 - (E.guerra ? 2.0 : 0);
      D.estoqueMunicao = clamp(D.estoqueMunicao + deltaMunicao, 0, 100);
      D.estoqueCombustivel = clamp(D.estoqueCombustivel + deltaComb, 0, 100);

      let penSuprimento = 0;
      if (D.estoqueMunicao < 35) penSuprimento += 4;
      if (D.estoqueCombustivel < 35) penSuprimento += 4;
      if (D.estoqueMunicao < 15) penSuprimento += 6;

      const bonusTech = E.tecnologiasDesbloqueadas.indexOf('tech_drones_ciber') !== -1 ? 0.5 : 0;
      const bonusMin = (function () { const m = Motor.getMinistro('defesa'); return m ? (m.competencia - 75) * 0.03 : 0; })();
      const bonusDoutrina = this.bonusDoutrina();
      const alvoProntidao = clamp(30 + fatorOrcamentoDef * 22 + bonusTech * 6 + bonusMin * 6 + bonusDoutrina - penSuprimento - (E.guerra ? 8 : 0), 5, 100);
      D.prontidaoGeral = clamp(D.prontidaoGeral + (alvoProntidao - D.prontidaoGeral) * 0.22, 3, 100);
      D.moral = clamp((D.moral || 61) + (E.apoioMilitar - 55) * 0.02 + (fatorOrcamentoDef - 1) * 0.6 - (E.guerra ? 0.4 : 0), 5, 100);

      (D.forcas || []).forEach(f => {
        f.prontidao = rInt(clamp(D.prontidaoGeral + (f.id === 'aeronautica' ? 3 : f.id === 'marinha' ? -4 : 0), 3, 100));
        f.equipamento = clamp((f.equipamento || 55) + (fatorOrcamentoDef - 1) * 0.8, 5, 100);
        f.moral = rInt(D.moral);
      });
      D.efetivoTotal = soma(D.forcas || [], f => f.efetivoNum || 0);
      D.poderMilitarGlobal = clamp(r1((D.poderNaval || 30) * 0.25 + (D.poderAereo || 30) * 0.25 + (D.poderTerrestre || 40) * 0.25 + D.prontidaoGeral * 0.25), 0, 100);
      D.satisfacao = r1(E.populacao.militares ? E.populacao.militares.satisfacao : 55);

      // produção militar encomendada
      E.producaoMilitar = (E.producaoMilitar || []).filter(p => {
        p.mesesRestantes = (p.mesesRestantes || 1) - 1;
        if (p.mesesRestantes <= 0) {
          const eq = (D.equipamentos || []).filter(e => e.id === p.equipId)[0];
          if (eq) { eq.qtd = (eq.qtd || 0) + p.quantidade; eq.operacionais = (eq.operacionais || 0) + Math.round(p.quantidade * 0.9); }
          D.prontidaoGeral = clamp(D.prontidaoGeral + 1.5, 3, 100);
          this.log('DEFESA: lote de ' + p.quantidade + 'x ' + p.nome + ' incorporado às Forças.', 'defesa');
          return false;
        }
        return true;
      });

      // missões ativas
      (E.missoesAtivas || []).forEach(m => {
        E.tesouro = r1(E.tesouro - (m.custoMensal || 0));
        this.aplicarEfeitosEscala(m.efeitos || {}, 0.25, 'missao:' + m.id);
        if (m.mesesRestantes != null) { m.mesesRestantes--; }
      });
      E.missoesAtivas = (E.missoesAtivas || []).filter(m => m.mesesRestantes == null || m.mesesRestantes > 0);

      // ABIN
      E.operacoesAtivasAbin = (E.operacoesAtivasAbin || []).filter(op => {
        op.restantes = (op.restantes || 1) - 1;
        if (op.id === 'abin_fronteira') E.estados.filter(x => x.regiao === 'Norte' || x.regiao === 'Centro-Oeste').forEach(e => { e.criminalidade = clamp(e.criminalidade - 1.5, 5, 99); });
        else if (op.id === 'abin_ciber') { E.riscoPais = Math.max(60, E.riscoPais - 2); E.defesa.contraespionagem = clamp((E.defesa.contraespionagem || 41) + 1, 0, 100); }
        else if (op.id === 'abin_contra') { E.riscoCPI = Math.max(0, E.riscoCPI - 3); E.estabilidade = clamp(E.estabilidade + 0.6, 0, 100); }
        else if (op.id === 'abin_sul') E.paises.forEach(p => { if (p.regiao === 'América do Sul') p.relacao = clamp(p.relacao + 2, 0, 100); });
        return op.restantes > 0;
      });

      // espionagem
      E.operacoesEspionagem = (E.operacoesEspionagem || []).filter(op => {
        op.mesesRestantes = (op.mesesRestantes || 1) - 1;
        if (op.mesesRestantes > 0) return true;
        const sucesso = this.chance(op.sucessoBase || 0.5);
        const exposto = this.chance(op.riscoExposicao || 0.2);
        if (sucesso && !exposto) {
          this.aplicarEfeitos(op.efeitos || {}, 'espionagem:' + op.id);
          this.log('INTELIGÊNCIA: operação "' + op.nome + '" contra ' + op.alvo + ' foi bem-sucedida.', 'defesa');
        } else if (exposto) {
          const p = this.pais(op.alvo);
          if (p) p.relacao = clamp(p.relacao - 22, 0, 100);
          E.softPower = clamp(E.softPower - 6, 0, 100);
          E.reputacao = clamp(E.reputacao - 8, 0, 100);
          this.log('ESCÂNDALO DE ESPIONAGEM: operação "' + op.nome + '" foi descoberta. Crise diplomática com ' + op.alvo + '.', 'crise');
        } else {
          this.log('INTELIGÊNCIA: operação "' + op.nome + '" falhou sem deixar rastros.', 'defesa');
        }
        return false;
      });

      // facções e controle territorial
      (E.faccoes || []).forEach(f => {
        const crescimento = (E.desemprego - 7.5) * 0.3 + (E.pobreza - 24) * 0.1 - (E.orcamento.seguranca - CAL.ANC_SEGURANCA) * 0.5;
        f.forca = clamp(f.forca + crescimento * 0.2, 3, 100);
      });

      // teatros
      (D.teatros || []).forEach(t => {
        t.tensao = clamp(t.tensao + (this.rnd() - 0.55) * 3 * E.multEventos, 0, 100);
        if (t.postura === 'Reforçada' || t.postura === 'Mobilização') t.tensao = clamp(t.tensao - 0.6, 0, 100);
      });

      // guerra em curso
      if (E.guerra) this._processarGuerra();
    },

    aplicarEfeitosEscala(ef, fator, origem) {
      const escalado = {};
      chaves(ef || {}).forEach(k => {
        const v = ef[k];
        escalado[k] = typeof v === 'number' ? r2(v * fator) : v;
      });
      this.aplicarEfeitos(escalado, origem);
    },

    bonusDoutrina() {
      const E = window.Estado;
      const id = E.defesa.doutrinaAtiva;
      const map = { selva: 4, azul: 3, ciber: 5 };
      let b = map[id] || 0;
      (E.defesa.doutrinasAvancadas || []).forEach(d => { b += 2; });
      return b;
    },

    _processarGuerra() {
      const E = window.Estado;
      const g = E.guerra;
      const D = E.defesa;
      const inimigo = this.pais(g.contra);

      const forcaBR = (D.poderMilitarGlobal || 30) * (D.prontidaoGeral / 100) * (1 + (D.estoqueMunicao / 300)) * (1 + this.bonusDoutrina() / 60);
      const forcaInimiga = ((inimigo && inimigo.poderMilitar) || 30) * (g.fadigaInimigo || 1);
      const terreno = this._vantagemTerreno(g.teatro);

      const resultado = (forcaBR * terreno) - forcaInimiga + (this.rnd() - 0.5) * 12;
      g.score = clamp((g.score || 50) + resultado * 0.45, 0, 100);
      g.meses++;

      // custos e perdas
      const custoMes = 6 + (inimigo ? inimigo.poderMilitar * 0.06 : 3);
      E.tesouro = r1(E.tesouro - custoMes);
      E.divida = r1(E.divida + Math.max(0, custoMes * 0.4));
      D.estoqueMunicao = clamp(D.estoqueMunicao - 6, 0, 100);
      D.estoqueCombustivel = clamp(D.estoqueCombustivel - 5, 0, 100);
      D.prontidaoGeral = clamp(D.prontidaoGeral - 1.2, 3, 100);
      g.baixasBR = (g.baixasBR || 0) + this.rndInt(20, 180);
      g.baixasInimigo = (g.baixasInimigo || 0) + this.rndInt(30, 260);

      E.aprovacao = clamp(E.aprovacao - (g.score < 45 ? 1.6 : 0.3) - (g.baixasBR > 2000 ? 0.8 : 0), 3, 98);
      E.estabilidade = clamp(E.estabilidade - 1.1, 0, 100);
      E.sancoesSofridas = g.sancoes ? g.sancoes : E.sancoesSofridas;
      E.pib = Math.max(3000, E.pib * 0.994);

      this.log('GUERRA (' + g.nome + '), mês ' + g.meses + ': placar ' + g.score.toFixed(0) + '/100. Custo mensal R$ ' + custoMes.toFixed(1) + ' bi.', 'defesa');

      if (g.score >= 85) {
        this.log('VITÓRIA MILITAR: o inimigo pede armistício. Brasil impõe seus termos.', 'marco');
        E.vitorias.push('militar');
        E.softPower = clamp(E.softPower + 8, 0, 100);
        E.reputacao = clamp(E.reputacao + 12, 0, 100);
        E.fimDeJogo = { tipo: 'vitoria_guerra', turno: E.turno, data: this.dataExtenso() };
        E.guerra = null;
      } else if (g.score <= 15) {
        this.log('DERROTA MILITAR: sem estoques e com o placar em ' + g.score.toFixed(0) + ', o governo pede cessar-fogo.', 'crise');
        E.fimDeJogo = { tipo: 'derrota_guerra', turno: E.turno, data: this.dataExtenso() };
        E.guerra = null;
      } else if (g.meses >= 24) {
        this.log('GUERRA ATRITADA: após 24 meses, ambos os lados aceitam mediação internacional.', 'diplomacia');
        E.guerra = null;
        E.reputacao = clamp(E.reputacao - 6, 0, 100);
      }
    },

    _vantagemTerreno(teatroId) {
      const E = window.Estado;
      const doutrina = E.defesa.doutrinaAtiva;
      if (teatroId === 'norte' && (doutrina === 'selva' || (E.defesa.doutrinasAvancadas || []).indexOf('amazonia') !== -1)) return 1.35;
      if (teatroId === 'atlantico' && doutrina === 'azul') return 1.30;
      if (teatroId === 'urbano' && doutrina === 'ciber') return 1.25;
      return 1.05;
    },

    /* =================================================================
       16) FASE 9 — DIPLOMACIA
    ================================================================= */
    faseDiplomacia() {
      const E = window.Estado;
      const minMRE = this.getMinistro('mre');
      const bonusMRE = minMRE ? (minMRE.competencia - 75) * 0.004 : 0;

      (E.paises || []).forEach(p => {
        let d = 0;
        // convergência ideológica
        const dist = Math.abs((E.ideologia.ext || 0) - (p.ideologia === 'Liberal-democracia' ? -1 : p.ideologia === 'Socialismo de Estado' ? 2 : 0));
        d += (2 - dist) * 0.12;
        // comércio
        if ((p.saldo || 0) > 0) d += 0.18; else d -= 0.06;
        // diretriz externa
        if (E.diretrizExterna === 'ocidental' && (p.blocos || []).some(b => b === 'OTAN' || b === 'G7' || b === 'UE')) d += 0.4;
        if (E.diretrizExterna === 'sulglobal' && (p.blocos || []).indexOf('BRICS') !== -1) d += 0.5;
        if (E.diretrizExterna === 'isolacionista') d -= 0.35;
        // acordos
        d += (E.acordos || []).filter(a => a.pais === p.id).length * 0.3;
        // soft power brasileiro
        d += (E.softPower - 55) * 0.006;
        // sanções e atritos
        if (p.sancoesAtivas) d -= 1.2;
        p.relacao = clamp(p.relacao + d + bonusMRE, 0, 100);
        p.comercioMes = r2(Math.max(0.02, (p.comercioMes || 0.5) * (1 + (E.pib / 7600 - 1) * 0.4 + (p.relacao - 55) * 0.0015)));
      });

      // comércio exterior agregado
      const totalComercio = soma(E.paises || [], p => p.comercioMes || 0);
      E.exportacoes = r1(clamp(totalComercio * 0.56 * (1 + this.bonusMod('exportacao', 0) / 100) * this.ratioComd('soja') * 0.4 + this.ratioComd('ferro62') * 4, 8, 80));
      E.importacoes = r1(clamp(totalComercio * 0.44 * (1 - (E.impostos.importacao - 12) * 0.008), 6, 70));
      E.saldoComercial = r1(E.exportacoes - E.importacoes);
      E.transacoesCorrentes = r1(E.saldoComercial - E.investimentoEstrangeiro * 0.4 - 2.2);
      E.reservas = clamp(E.reservas + E.transacoesCorrentes * 0.25, 20, 900);

      // blocos
      (E.blocos || []).forEach(b => {
        if (b.id === 'mercosul') b.coesao = clamp((b.coesao || 48) + (E.influenciaRegional - 70) * 0.02, 5, 100);
        if (b.id === 'brics') b.coesao = clamp((b.coesao || 61) + (E.diretrizExterna === 'sulglobal' ? 0.5 : -0.1), 5, 100);
        if (b.id === 'ocde') {
          b.progresso = clamp((b.progresso || 54) + (E.complexidadeTributaria < 50 ? 0.6 : 0.1) + (E.indiceDemocratico > 70 ? 0.3 : -0.2) - (E.riscoPais > 350 ? 0.4 : 0), 0, 100);
          if (b.progresso >= 100 && !b.membro) { b.membro = true; b.status = 'membro'; E.softPower = clamp(E.softPower + 10, 0, 100); E.riscoPais = Math.max(80, E.riscoPais - 60); this.log('MARCO: Brasil admitido como membro pleno da OCDE.', 'diplomacia'); }
        }
        if (b.id === 'onu') b.apoioReforma = clamp((b.apoioReforma || 37) + (E.softPower - 55) * 0.02 + (E.reputacao - 60) * 0.02, 0, 100);
        if (b.id === 'ue_acordo') b.progressoRatificacao = clamp((b.progressoRatificacao || 62) + (E.desmatamentoKm2 < 9000 ? 0.8 : -0.5), 0, 100);
      });

      // crises internacionais
      (E.crises || []).forEach(c => {
        c.tensao = clamp(c.tensao + (this.rnd() - 0.48) * 4 * E.multEventos, 0, 100);
        if (c.tensao > 88 && !c.deflagrada && E.regras.guerras) {
          c.deflagrada = true;
          this.log('CRISE INTERNACIONAL: "' + c.nome + '" atingiu nível crítico. Risco de envolvimento militar direto.', 'diplomacia');
        }
      });

      // soft power agregado
      E.softPower = clamp(E.softPower
        + (E.idh - 0.76) * 6
        - Math.max(0, E.desmatamentoKm2 - 11000) / 3000
        + (E.indiceDemocratico - 70) * 0.02
        - E.sancoesSofridas * 0.3
        + bonusMRE * 6, 0, 100);
      E.reputacao = clamp(E.reputacao + (E.softPower - 55) * 0.01 - (E.sancoesSofridas * 0.2), 0, 100);
      E.influenciaRegional = clamp(E.influenciaRegional + (E.pib / 7600 - 1) * 0.5 + (E.softPower - 55) * 0.012, 0, 100);
      E.autonomiaEstrategica = clamp(50 + (100 - (E.defesa.dependenciaExternaPct || 63)) * 0.3 + E.tecnologiasDesbloqueadas.length * 0.6, 0, 100);
    },

    pais(iso) {
      const E = window.Estado;
      return (E.paises || []).filter(p => p.id === iso || p.id === String(iso).toLowerCase())[0] || null;
    },

    /* =================================================================
       17) FASE 10 — DESASTRES NATURAIS
    ================================================================= */
    faseDesastres() {
      const E = window.Estado;
      if (!E.regras.desastres) return;
      (DB.desastresNaturais || []).forEach(d => {
        const prob = (d.probMes || 0.01) * E.multDesastres * E.multEventos;
        if (!this.chance(prob)) return;
        if ((E.desastresOcorridos || []).indexOf(d.id) !== -1 && d.unica) return;
        E.desastresOcorridos = E.desastresOcorridos || [];
        E.desastresOcorridos.push(d.id);

        const custo = (d.custoBase || 5) * (0.7 + this.rnd() * 0.7);
        E._choquePib = (d.efeitos && d.efeitos.pibMult ? d.efeitos.pibMult - 1 : -0.006);
        E.tesouro = r1(E.tesouro - custo * 0.25);
        if (d.efeitos) this.aplicarEfeitos({ aprovacao: -(d.severidade === 'critica' ? 4 : 2) }, 'desastre:' + d.id);
        (d.ufs || []).forEach(uf => {
          if (uf === 'TODAS') return;
          const est = this.estadoPorUF(uf);
          if (est) {
            est.aprovacaoLocal = clamp(est.aprovacaoLocal - 6, 2, 99);
            (est.provincias || []).forEach(p => { p.infra = clamp(p.infra - 6, 8, 100); });
          }
        });
        this.log('DESASTRE: ' + d.nome + ' — custo estimado de R$ ' + custo.toFixed(1) + ' bi. ' + (d.desc || ''), 'crise');
        this.registrarEventoDesastre(d, custo);
      });
    },

    registrarEventoDesastre(d, custo) {
      const E = window.Estado;
      E.eventosPendentes.push({
        id: 'desastre_' + d.id + '_' + E.turno,
        titulo: d.nome,
        categoria: 'natural',
        severidade: d.severidade || 'grave',
        desc: d.desc || '',
        pausarJogo: d.severidade === 'critica',
        opcoes: [
          { texto: 'Decretar estado de calamidade e liberar R$ ' + custo.toFixed(1) + ' bi', efeito: { tesouro: -custo, aprovacao: 3, estabilidade: 3 } },
          { texto: 'Resposta escalonada com os estados (−R$ ' + (custo * 0.35).toFixed(1) + ' bi)', efeito: { tesouro: -custo * 0.35, aprovacao: -3 } },
          { texto: 'Mobilizar as Forças Armadas para socorro', efeito: { tesouro: -custo * 0.5, aprovacao: 1, prontidaoDelta: -3, satisfacao: { militares: -4 } } }
        ]
      });
    },

    /* =================================================================
       18) FASE 11 — EVENTOS (gatilhos declarativos + sorteio ponderado)
    ================================================================= */
    faseEventos() {
      const E = window.Estado;

      // cooldowns
      chaves(E.cooldownEventos || {}).forEach(k => {
        E.cooldownEventos[k] = Math.max(0, E.cooldownEventos[k] - 1);
        if (E.cooldownEventos[k] === 0) delete E.cooldownEventos[k];
      });

      // sorteio
      if ((E.eventosPendentes || []).length === 0 && (E.eventosAtivos || []).length === 0) {
        const candidatos = [];
        (DB.eventos || []).forEach(ev => {
          const g = ev.gatilho || {};
          if (g.unica && (E.eventosOcorridos || []).indexOf(ev.id) !== -1) return;
          if (E.cooldownEventos[ev.id]) return;
          if (typeof g.turnoMin === 'number' && E.turno < g.turnoMin) return;
          if (typeof g.turnoMax === 'number' && E.turno > g.turnoMax) return;
          if (g.reqTech && E.tecnologiasDesbloqueadas.indexOf(g.reqTech) === -1) return;
          if (g.reqFoco && E.focosConcluidos.indexOf(g.reqFoco) === -1) return;
          if (g.sazonal && g.sazonal.indexOf(E.mes) === -1) return;
          if (!this._gatilhoNumericoSatisfeito(g)) return;
          const prob = (typeof g.probMes === 'number' ? g.probMes : 0.05) * E.multEventos;
          candidatos.push({ ev: ev, prob: prob });
        });

        // gatilhos sistêmicos prioritários (herança da v2.0)
        const energia = E.mercadorias.filter(m => m.id === 'energia')[0];
        const quimicos = E.mercadorias.filter(m => m.id === 'quimicos')[0];
        let prioritario = null;
        if (energia && energia.precoAtual > 122 && this.chance(0.35)) prioritario = 'crise_energetica';
        else if (quimicos && quimicos.precoAtual > 125 && this.chance(0.35)) prioritario = 'choque_fertilizantes';
        else if ((E.criminalidadeMedia || 0) > 58 && this.chance(0.30)) prioritario = 'crise_seguranca_urbana';
        else if (E.inflacao > 7.5 && this.chance(0.30)) prioritario = 'greve_caminhoneiros';

        let escolhido = null;
        if (prioritario && DB.eventosMapa[prioritario] && !E.cooldownEventos[prioritario]) {
          escolhido = DB.eventosMapa[prioritario];
        } else if (candidatos.length) {
          const sorteado = this.escolherPonderado(candidatos, c => c.prob);
          if (sorteado && this.chance(Math.min(0.85, sorteado.prob * 6))) escolhido = sorteado.ev;
        }
        // chance residual de evento aleatório (mantém o mundo vivo)
        if (!escolhido && candidatos.length && this.chance(0.10 * E.multEventos)) {
          escolhido = this.escolher(candidatos).ev;
        }

        if (escolhido) {
          const inst = Object.assign({ id: escolhido.id }, cloneProfundo(escolhido));
          if (inst.pausarJogo) E.eventosAtivos.push(inst); else E.eventosPendentes.push(inst);
          E.cooldownEventos[inst.id] = (inst.gatilho && inst.gatilho.cooldown) || 6;
          this.emitir('soberania:evento', { evento: inst });
        }
      }

      // eventos ativos não resolvidos geram pressão
      (E.eventosAtivos || []).forEach(ev => {
        ev.turnosEsperando = (ev.turnosEsperando || 0) + 1;
        if (ev.turnosEsperando > 2) {
          E.estabilidade = clamp(E.estabilidade - 1.5, 0, 100);
          E.aprovacao = clamp(E.aprovacao - 0.8, 3, 98);
        }
      });

      // manchetes do mês
      this._gerarManchetes();
    },

    _gatilhoNumericoSatisfeito(g) {
      const E = window.Estado;
      const mapa = {
        aprovacao: E.aprovacao, inflacao: E.inflacao, desemprego: E.desemprego,
        divida: E.dividaPibPct, riscoPais: E.riscoPais, apoioCongresso: E.congressoApoio,
        estabilidade: E.estabilidade, prontidao: E.defesa.prontidaoGeral,
        criminalidade: E.criminalidadeMedia, satisfacaoMilitares: E.apoioMilitar,
        radicalizacao: E.radicalizacaoMedia, desmatamento: E.desmatamentoKm2,
        atritoSTF: E.atritoSTF, crimeOrganizado: E.crimeOrganizado,
        tensaoTeatro: soma(E.defesa.teatros || [], t => t.tensao) / Math.max(1, (E.defesa.teatros || []).length),
        selic: E.selic, softPower: E.softPower, polarizacao: E.polarizacao
      };
      return chaves(mapa).every(k => {
        const v = mapa[k];
        if (typeof v !== 'number') return true;
        if (typeof g[k + 'Min'] === 'number' && !(v >= g[k + 'Min'])) return false;
        if (typeof g[k + 'Max'] === 'number' && !(v <= g[k + 'Max'])) return false;
        return true;
      });
    },

    _gerarManchetes() {
      const E = window.Estado;
      const T = DB.manchetesTemplates || {};
      const lista = [];
      const humor = (arr, chave) => { if (T[chave] && T[chave].length) lista.push({ tag: chave, texto: T[chave][this.rndInt(0, T[chave].length - 1)] }); };

      if (E.inflacao < 4.5 && E.crescimentoPib > 2) humor(null, 'economia_pos'); else humor(null, 'economia_neg');
      if (E.congressoApoio > 55) humor(null, 'politica_pos'); else humor(null, 'politica_neg');
      if (E.aprovacao > 55) humor(null, 'social_pos'); else humor(null, 'social_neg');
      if (E.softPower > 62) humor(null, 'international_pos'); else humor(null, 'international_neg');

      E.manchetes = lista.slice(0, 4);
    },

    /* =================================================================
       19) FASE 12 — ELEIÇÕES
    ================================================================= */
    faseEleicoes() {
      const E = window.Estado;
      if (!E.regras.eleicoes) return;
      if (E.mes === 10 && E.ano === 2028 && !E._eleicaoMunicipal) {
        E._eleicaoMunicipal = true;
        const base = E.aprovacao;
        const desempenho = clamp(base + (E.estabilidade - 60) * 0.2 - E.polarizacao * 0.1, 0, 100);
        const vitoria = desempenho > 48;
        E.congressoApoio = clamp(E.congressoApoio + (vitoria ? 6 : -8), 2, 98);
        E.polarizacao = clamp(E.polarizacao + 8, 0, 100);
        this.log('ELEIÇÕES MUNICIPAIS 2028: o campo governista ' + (vitoria ? 'avançou nas capitais (+6 apoio)' : 'sofreu derrota expressiva (−8 apoio)') + ' com desempenho de ' + desempenho.toFixed(1) + '%.', 'politica');
      }
      if (E.mes === 10 && E.ano === 2030 && !E._eleicaoGeral) {
        E._eleicaoGeral = true;
        this.realizarEleicaoGeral();
      }
    },

    realizarEleicaoGeral() {
      const E = window.Estado;
      let votos = 32;                                   // piso do campo governista
      votos += (E.aprovacao - 50) * 0.95;
      votos += (E.pibPerCapitaUSD - 6800) * 0.004;
      votos -= Math.max(0, E.inflacao - 4.5) * 1.6;
      votos -= Math.max(0, E.desemprego - 7.8) * 1.4;
      votos += (E.congressoApoio - 48) * 0.16;
      votos += (E.pobreza < 20 ? 4 : -3);
      votos -= E.polarizacao * 0.06;
      votos += this.bonusMod('aprovacao', 0);
      votos += (this.rnd() - 0.5) * 7;
      votos = clamp(votos, 5, 82);
      E.resultadoEleitoral = r1(votos);

      if (votos >= 50) {
        E.vitorias.push('eleitoral');
        E.fimDeJogo = { tipo: 'reeleicao', turno: E.turno, data: this.dataExtenso(), resultado: votos };
        this.log('REELEIÇÃO: ' + E.presidente.nome + ' vence no primeiro turno com ' + votos.toFixed(1) + '% dos votos válidos!', 'marco');
      } else if (votos >= 42) {
        E.fimDeJogo = { tipo: 'segundo_turno', turno: E.turno, data: this.dataExtenso(), resultado: votos };
        this.log('SEGUNDO TURNO: com ' + votos.toFixed(1) + '%, a disputa presidencial será decidida em novo escrutínio.', 'marco');
      } else {
        E.fimDeJogo = { tipo: 'derrota_eleitoral', turno: E.turno, data: this.dataExtenso(), resultado: votos };
        this.log('DERROTA ELEITORAL: o campo governista obteve apenas ' + votos.toFixed(1) + '% e perde a eleição.', 'marco');
      }
      this.emitir('soberania:fimdejogo', { fim: E.fimDeJogo });
    },

    /* =================================================================
       20) DERIVADOS, TELEMETRIA CAUSAL E PROJEÇÕES
    ================================================================= */
    faseDerivados() { this.recalcularIndicadoresDerivados(); },

    recalcularIndicadoresDerivados() {
      const E = window.Estado;
      E.congressoApoio = this.calcularApoioCongresso();

      const radMedia = E.radicalizacaoMedia || 0;
      E.temperaturaInstitucional = clamp(Math.round(
        (E.inflacao * 2.5) + (radMedia * 0.7) + (E.riscoCPI * 0.4) + ((100 - E.congressoApoio) * 0.25) + E.riscoImpeachment * 0.5
      ), 0, 100);

      const dividaPib = E.dividaPibPct != null ? E.dividaPibPct : (E.divida / E.pib) * 100;
      const acessoMedio = E.acessoMedio || 55;
      const minCC = this.getMinistro('casa_civil');
      const precoEnergia = this.precoMerc('energia');
      const primario = E.resultadoPrimario;

      E.dividaPibPct = r1(dividaPib);
      E.cargaTributaria = r1(E.cargaTributaria || 32.4);

      E.causalMap = {
        aprovacao: {
          titulo: 'Decomposição da Aprovação Popular',
          valor: r1(E.aprovacao) + '%',
          resumo: 'Média ponderada da satisfação dos 7 estratos sociais, ajustada por narrativas de mídia, polarização e carisma presidencial.',
          fatores: [
            { nome: 'Base Popular & Informais (' + this.pctPop('informais') + '% da pop.)', impacto: this.sat('informais') + '%', link: 'inflacao', detalhe: 'Sensível ao preço de alimentos, transporte e programas sociais.' },
            { nome: 'Classe Média & Serviços (' + this.pctPop('classe_media') + '%)', impacto: this.sat('classe_media') + '%', link: 'selic', detalhe: 'Responde a inflação de serviços, emprego e segurança pública.' },
            { nome: 'Operariado Industrial (' + this.pctPop('operarios') + '%)', impacto: this.sat('operarios') + '%', link: 'pib', detalhe: 'Ligado à atividade industrial, salário real e direitos.' },
            { nome: 'Burguesia & Agro (' + this.pctPop('burguesia') + '%)', impacto: this.sat('burguesia') + '%', link: 'divida', detalhe: 'Pesa pouco em votos, muito em investimento e mídia.' },
            { nome: 'Radicalização média', impacto: r1(radMedia) + '%', link: 'aprovacao', detalhe: 'Acima de 35% dispara greves setoriais, bloqueios e vandalismo.' },
            { nome: 'Narrativa dominante na mídia', impacto: (this.bonusNarrativas() >= 0 ? '+' : '') + r1(this.bonusNarrativas()) + ' p.p.', link: 'aprovacao', detalhe: 'Soma das narrativas ativas ponderadas por alcance.' }
          ]
        },
        pib: {
          titulo: 'Drivers do PIB & Produção Nacional',
          valor: 'R$ ' + rInt(E.pib) + ' bi (' + (E.crescimentoPib >= 0 ? '+' : '') + r1(E.crescimentoPib) + '% a.a.)',
          resumo: 'PIB per capita de R$ ' + E.pibPerCapita + ' (US$ ' + E.pibPerCapitaUSD + '). Crescimento = investimento − freio monetário − freio tributário + choques externos.',
          fatores: [
            { nome: 'Acesso ao Mercado Nacional', impacto: rInt(acessoMedio) + '%', link: 'tesouro', detalhe: 'Gargalos ferroviários e portuários retêm safra e produção industrial.' },
            { nome: 'Freio Monetário (Selic ' + r2(E.selic) + '%)', impacto: '−' + r1(Math.max(0, (E.selic - 9.5) * 3.8)) + ' bi/mês', link: 'selic', detalhe: 'Juros elevados encarecem crédito produtivo e desestimulam investimento.' },
            { nome: 'Impulso de Infraestrutura & Ciência', impacto: '+' + r1((E.orcamento.infraestrutura + E.orcamento.ciencia) * 0.55) + ' bi/mês', link: 'tesouro', detalhe: 'Investimento público direto em capacidade instalada.' },
            { nome: 'Choque de Commodities', impacto: (this.choqueCommoditiesPib() >= 0 ? '+' : '') + r1(this.choqueCommoditiesPib()) + ' bi/mês', link: 'cambio', detalhe: 'Soja, minério, petróleo e o crescimento chinês.' },
            { nome: 'Investimento estrangeiro direto', impacto: 'US$ ' + r1(E.investimentoEstrangeiro) + ' bi/mês', link: 'cambio', detalhe: 'Reage a risco-país, rating e estabilidade institucional.' },
            { nome: 'Tecnologias e focos concluídos', impacto: E.tecnologiasDesbloqueadas.length + ' techs / ' + E.focosConcluidos.length + ' focos', link: 'pib', detalhe: 'Ganho permanente de produtividade agregada.' },
            { nome: 'Complexidade econômica (ECI)', impacto: r2(E.eci), link: 'pib', detalhe: 'Diversificação e sofisticação da pauta exportadora.' }
          ]
        },
        inflacao: {
          titulo: 'Decomposição Causal da Inflação (IPCA)',
          valor: r1(E.inflacao) + '% a.a.',
          resumo: 'Meta ' + r1(E.metaInflacao) + '% ±1,5 p.p. Alimentos ' + r1(E.inflacaoAlimentos) + '% | Serviços ' + r1(E.inflacaoServicos) + '% | Administrados ' + r1(E.inflacaoAdministrados) + '%.',
          fatores: [
            { nome: 'Alimentos (peso 26%)', impacto: r1(E.inflacaoAlimentos) + '%', link: 'pib', detalhe: 'Safra, câmbio e preço internacional de grãos e proteína.' },
            { nome: 'Serviços (peso 42%)', impacto: r1(E.inflacaoServicos) + '%', link: 'desemprego', detalhe: 'Inercial: acompanha salário nominal e demanda agregada.' },
            { nome: 'Preços administrados (peso 22%)', impacto: r1(E.inflacaoAdministrados) + '%', link: 'selic', detalhe: 'Energia, combustíveis e tarifas — decisão direta do governo.' },
            { nome: 'Repasse Cambial', impacto: '+' + r1(Math.max(0, (E.cambio - 5.20) * 0.6)) + ' p.p.', link: 'cambio', detalhe: 'Dólar alto encarece insumos importados (combustível, adubo, fármacos).' },
            { nome: 'Pressão de Cadeias (energia)', impacto: '+' + r1(Math.max(0, (precoEnergia - 100) * 0.08)) + ' p.p.', link: 'pib', detalhe: 'Gargalos de energia, aço e fertilizantes repassam custo.' },
            { nome: 'Ancoragem pela Selic', impacto: (E.selic >= 10.5 ? '−' : '+') + r1(Math.abs((E.selic - 10.5) * 0.25)) + ' p.p.', link: 'selic', detalhe: 'Juros acima de 10,5% contêm demanda; credibilidade do BC amplifica.' },
            { nome: 'Expectativas do mercado', impacto: r1(E.expectativaInflacao) + '%', link: 'inflacao', detalhe: 'Auto-realizáveis: desancoraram-se acima de ' + r1(E.metaInflacao + 2) + '%.' }
          ]
        },
        selic: {
          titulo: 'Taxa Básica de Juros (Selic)',
          valor: r2(E.selic) + '%',
          resumo: 'Juro real de ' + r2(E.juroReal) + '%. Definição: ' + (E.selicDefinidaPeloJogador ? 'manual (governo/BC coordenado)' : 'automática pela regra do BC') + '. Autonomia: ' + E.autonomiaBC + '.',
          fatores: [
            { nome: 'Custo mensal da dívida', impacto: 'R$ ' + r1(E.jurosDividaMensal) + ' bi/mês', link: 'divida', detalhe: 'Cada 1 p.p. na Selic adiciona ~R$ ' + r1(E.divida * 0.01 / 12) + ' bi/mês de juros.' },
            { nome: 'Desvio da meta de inflação', impacto: (E.inflacao >= E.metaInflacao ? '+' : '') + r1(E.inflacao - E.metaInflacao) + ' p.p.', link: 'inflacao', detalhe: 'Regra de Taylor simplificada adotada pelo Copom.' },
            { nome: 'Efeito sobre o câmbio', impacto: 'R$ ' + r2(E.cambio) + '/US$', link: 'cambio', detalhe: 'Diferencial de juros atrai capital externo e aprecia o real.' },
            { nome: 'Risco-País', impacto: E.riscoPais + ' pts', link: 'divida', detalhe: 'Prêmio exigido pelos credores; contamina a curva longa.' },
            { nome: 'Credibilidade do BC', impacto: rInt(E.credibilidadeBC) + '/100', link: 'inflacao', detalhe: 'Alta credibilidade permite juro neutro menor.' }
          ]
        },
        tesouro: {
          titulo: 'Fluxo de Caixa Mensal da União',
          valor: 'R$ ' + r1(E.tesouro) + ' bi em caixa',
          resumo: 'Primário ' + (primario >= 0 ? '+' : '') + r1(primario) + ' bi | Nominal ' + (E.resultadoNominal >= 0 ? '+' : '') + r1(E.resultadoNominal) + ' bi.',
          fatores: [
            { nome: 'Receita tributária mensal', impacto: '+R$ ' + r1(E.receitaMensal) + ' bi', link: 'pib', detalhe: 'IR R$ ' + r1(E.fiscal.receitas.ir || 0) + ' bi • Contribuições R$ ' + r1(E.fiscal.receitas.contrib || 0) + ' bi • Consumo R$ ' + r1(E.fiscal.receitas.producao || 0) + ' bi • Royalties R$ ' + r1(E.fiscal.receitas.royalties || 0) + ' bi.' },
            { nome: 'Custeio primário', impacto: '−R$ ' + r1(E.fiscal.despesasPrimarias || 0) + ' bi', link: 'aprovacao', detalhe: 'Previdência, pessoal, saúde, educação, social, investimentos e transferências.' },
            { nome: 'Serviço da dívida', impacto: '−R$ ' + r1(E.jurosDividaMensal) + ' bi', link: 'divida', detalhe: 'Pago antes do fechamento do caixa; não contingenciável.' },
            { nome: 'Emendas parlamentares liberadas', impacto: '−R$ ' + r1(E.emendasVolume * E.emendasExecucaoPct / 100) + ' bi', link: 'congresso', detalhe: rInt(E.emendasExecucaoPct) + '% do volume executado — compra governabilidade.' },
            { nome: 'Obras e megaprojetos', impacto: '−R$ ' + r1(this.custoObrasMes()) + ' bi', link: 'pib', detalhe: 'Cronograma físico-financeiro das obras em andamento.' },
            { nome: 'Contingenciamento', impacto: rInt(E.contingenciamentoPct) + '%', link: 'tesouro', detalhe: 'Bloqueio de despesas discricionárias; acima de 25% paralisa investimentos.' }
          ]
        },
        divida: {
          titulo: 'Sustentabilidade da Dívida Pública',
          valor: r1(dividaPib) + '% do PIB (R$ ' + rInt(E.divida) + ' bi)',
          resumo: 'Rating ' + E.rating.sp + ' (' + E.rating.outlook + ') • risco-país ' + E.riscoPais + ' pts • líquida ' + r1(E.dividaLiquidaPct || 0) + '%.',
          fatores: [
            { nome: 'Resultado primário mensal', impacto: (primario >= 0 ? '+' : '') + 'R$ ' + r1(primario) + ' bi', link: 'tesouro', detalhe: primario >= 0 ? 'Superávit estabiliza a trajetória da dívida.' : 'Déficit primário exige emissão de títulos todo mês.' },
            { nome: 'Juro real vs. crescimento', impacto: r2(E.juroReal) + '% vs ' + r1(E.crescimentoPib) + '%', link: 'selic', detalhe: E.juroReal > E.crescimentoPib ? 'Dinâmica explosiva: juro real acima do crescimento eleva a dívida/PIB.' : 'Dinâmica benigna: crescimento supera o juro real.' },
            { nome: 'Efeito câmbio (dívida externa ' + rInt(E.dividaMoedaEstrangeiraPct || 19) + '%)', impacto: 'R$ ' + r2(E.cambio) + '/US$', link: 'cambio', detalhe: 'Desvalorização de 10% eleva a dívida em ~R$ ' + r1(E.divida * 0.1 * (E.dividaMoedaEstrangeiraPct || 19) / 100) + ' bi.' },
            { nome: 'Impacto no Risco-País', impacto: E.riscoPais + ' pts', link: 'cambio', detalhe: 'Acima de 400 pts dispara fuga de capitais e rebaixamento.' },
            { nome: 'Reservas internacionais', impacto: 'US$ ' + rInt(E.reservas) + ' bi', link: 'inflacao', detalhe: 'Colchão equivalente a ' + r1(E.reservas / Math.max(1, E.importacoes)) + ' meses de importações.' }
          ]
        },
        cambio: {
          titulo: 'Câmbio & Risco-País (EMBI+)',
          valor: 'R$ ' + r2(E.cambio) + ' | ' + E.riscoPais + ' pts',
          resumo: 'Regime ' + E.regimeCambio + ' • intervenção ' + (E.intervencaoCambio > 0 ? 'vendendo dólares' : E.intervencaoCambio < 0 ? 'comprando dólares' : 'neutra') + '.',
          fatores: [
            { nome: 'Prêmio de risco fiscal', impacto: E.riscoPais + ' pts', link: 'divida', detalhe: 'Influenciado por dívida/PIB, primário e perfil do Ministro da Fazenda.' },
            { nome: 'Diferencial de juros (Selic − Fed)', impacto: '+' + r2(E.selic - 4.25) + ' p.p.', link: 'selic', detalhe: 'Carry trade aprecia o real; fuga em cenários de estresse.' },
            { nome: 'Balanço comercial', impacto: (E.saldoComercial >= 0 ? '+' : '') + 'US$ ' + r1(E.saldoComercial) + ' bi/mês', link: 'pib', detalhe: 'Entrada estrutural de dólares via commodities.' },
            { nome: 'Dólar global (DXY)', impacto: r2(this.ratioComd('dxy')), link: 'cambio', detalhe: 'DXY forte pressiona todas as moedas emergentes.' },
            { nome: 'Reservas internacionais', impacto: 'US$ ' + rInt(E.reservas) + ' bi', link: 'inflacao', detalhe: 'Munição do BC para suavizar volatilidade.' }
          ]
        },
        desemprego: {
          titulo: 'Mercado de Trabalho',
          valor: r1(E.desemprego) + '% (' + r1(E.populacaoTotal * E.desemprego / 100 * 0.52) + ' mi pessoas)',
          resumo: 'Informalidade de ' + r1(E.informalidade) + '% • salário real ' + (E.salarioReal >= 0 ? '+' : '') + r1(E.salarioReal) + '% • PEA de ' + r1(E.populacaoTotal * 0.52) + ' mi.',
          fatores: [
            { nome: 'Crescimento do PIB (Okun)', impacto: (E.crescimentoPib >= 0 ? '+' : '') + r1(E.crescimentoPib) + '% a.a.', link: 'pib', detalhe: 'Cada 1 p.p. de crescimento gera ~0,6 p.p. a menos de desemprego.' },
            { nome: 'Selic restritiva', impacto: '+' + r1(Math.max(0, (E.selic - 10.5) * 0.08)) + ' p.p.', link: 'selic', detalhe: 'Juros altos adiam contratações e investimentos.' },
            { nome: 'Automação industrial', impacto: this.metodoAtivo('industria').empregoMult != null ? '×' + this.metodoAtivo('industria').empregoMult : '—', link: 'pib', detalhe: 'Indústria 4.0 eleva produtividade e reduz vagas braçais.' },
            { nome: 'Obras públicas em andamento', impacto: (E.obras.andamento || []).length + ' canteiros', link: 'tesouro', detalhe: 'Construção civil é o empregador de resposta mais rápida.' },
            { nome: 'Investimento estrangeiro', impacto: 'US$ ' + r1(E.investimentoEstrangeiro) + ' bi/mês', link: 'cambio', detalhe: 'Cria vagas qualificadas e transfere tecnologia.' }
          ]
        },
        congresso: {
          titulo: 'Governabilidade no Congresso Nacional',
          valor: r1(E.congressoApoio) + '% de apoio base',
          resumo: 'Necessário ' + Math.ceil((E.congresso.deputados || 513) * 0.51) + ' votos para lei complementar e ' + Math.ceil((E.congresso.deputados || 513) * 0.6) + ' para PEC.',
          fatores: [
            { nome: 'Articulação da Casa Civil', impacto: '+' + (minCC ? minCC.votosBonus : 0) + ' votos', link: 'cp', detalhe: 'Ministros políticos entregam votos, mas elevam risco ético.' },
            { nome: 'Bônus total do gabinete', impacto: '+' + this.bonusGabineteVotos() + ' votos', link: 'congresso', detalhe: 'Soma dos votos de todos os ministros nomeados.' },
            { nome: 'Liberação de emendas', impacto: rInt(E.emendasExecucaoPct) + '% de R$ ' + r1(E.emendasVolume) + ' bi', link: 'tesouro', detalhe: 'Principal moeda de troca com o Centrão.' },
            { nome: 'Distância ideológica', impacto: 'econ ' + r1(E.ideologia.econ) + ' / soc ' + r1(E.ideologia.soc), link: 'aprovacao', detalhe: 'Quanto mais extremo o eixo, menor a base natural.' },
            { nome: 'Desgaste institucional', impacto: '−' + rInt(E.desgastePolitico) + ' pts', link: 'aprovacao', detalhe: 'Rejeições de leis, vetos derrubados e escândalos corroem a base.' },
            { nome: 'Aprovação popular', impacto: r1(E.aprovacao) + '%', link: 'aprovacao', detalhe: 'Presidente popular impõe agenda; impopular vira refém.' }
          ]
        },
        cp: {
          titulo: 'Capital Político Executivo',
          valor: rInt(E.capitalPolitico) + ' pts (+' + rInt(E.cpPorMes) + '/mês)',
          resumo: 'Moeda para leis, focos nacionais, nomeações, operações de inteligência e negociações de crise.',
          fatores: [
            { nome: 'Regeneração mensal', impacto: '+' + rInt(E.cpPorMes) + ' pts', link: 'aprovacao', detalhe: 'Proporcional à popularidade, à articulação da Casa Civil e à base no Congresso.' },
            { nome: 'Traço ' + (DB.tracosPresidenciais[E.traco] || {}).nome, impacto: (E.tracoEfeitos || {}).capitalPoliticoMult ? '×' + (E.tracoEfeitos.capitalPoliticoMult) : '—', link: 'cp', detalhe: (DB.tracosPresidenciais[E.traco] || {}).desc || 'Modificador permanente de personalidade.' },
            { nome: 'Uso estratégico', impacto: 'Leis, Focos, Gabinete, ABIN', link: 'congresso', detalhe: 'Gastos do último mês: ' + rInt(E._cpGastoMes || 0) + ' pts.' },
            { nome: 'Risco de CPI', impacto: rInt(E.riscoCPI) + '%', link: 'congresso', detalhe: 'Acima de 70% instala comissão e drena capital político.' }
          ]
        },
        pesquisa: {
          titulo: 'Capacidade de Pesquisa Científica',
          valor: rInt(E.pontosPesquisa) + ' pts (+' + r1(E.pesquisaPorMes) + '/mês)',
          resumo: E.tecnologiasDesbloqueadas.length + ' tecnologias concluídas • ' + (E.pesquisasAtivas || []).length + ' em andamento • ' + E.slotsPesquisaMax + ' slots.',
          fatores: [
            { nome: 'Orçamento de Ciência', impacto: 'R$ ' + r1(E.orcamento.ciencia) + ' bi/mês', link: 'tesouro', detalhe: 'Principal alavanca: cada R$ 1 bi gera ~4,5 pts/mês.' },
            { nome: 'PIB (setor privado)', impacto: '+' + r1(E.pib * 0.0012) + ' pts/mês', link: 'pib', detalhe: 'P&D empresarial cresce com a atividade econômica.' },
            { nome: 'Ministério de C&T', impacto: (this.getMinistro('ciencia_tecnologia') ? '+' + r1((this.getMinistro('ciencia_tecnologia').competencia - 70) * 0.06) + '%' : '—'), link: 'cp', detalhe: 'Competência do titular acelera todas as linhas.' },
            { nome: 'Universidades e centros', impacto: E.tecnologiasDesbloqueadas.length + ' techs', link: 'pib', detalhe: 'Tecnologias concluídas geram bônus cumulativo de produtividade.' }
          ]
        },
        inteligencia: {
          titulo: 'Recursos de Inteligência (ABIN)',
          valor: rInt(E.inteligencia) + ' pts (+' + r1(E.inteligenciaPorMes) + '/mês)',
          resumo: 'Contrainteligência ' + rInt(E.defesa.contraespionagem || 41) + '/100 • operações ativas: ' + ((E.operacoesAtivasAbin || []).length + (E.operacoesEspionagem || []).length) + '.',
          fatores: [
            { nome: 'Orçamento sigiloso (GSI)', impacto: 'R$ ' + r1(E.orcamento.seguranca * 0.12) + ' bi/mês', link: 'tesouro', detalhe: 'Fração do orçamento de segurança destinada à ABIN.' },
            { nome: 'Operações da ABIN em curso', impacto: (E.operacoesAtivasAbin || []).length + ' ativas', link: 'defesa', detalhe: 'Consome pontos e produz efeitos mensais.' },
            { nome: 'Capacidade cibernética', impacto: (E.tecnologiasDesbloqueadas.indexOf('tech_ciber_ofensiva') !== -1 ? 'ofensiva habilitada' : 'defensiva'), link: 'pesquisa', detalhe: 'Tecnologia de guerra cibernética amplia o alcance das operações.' },
            { nome: 'Ameaças externas ativas', impacto: (E.crises || []).filter(c => c.tensao > 60).length + ' crises quentes', link: 'diplomacia', detalhe: 'Cada crise elevada consome capacidade de monitoramento.' }
          ]
        }
      };

      this.calcularTelemetria();
      E._cpGastoMes = 0;
    },

    pctPop(id) { const E = window.Estado; const g = E.populacao[id]; return g ? rInt(g.popNacional) : 0; },
    sat(id) { const E = window.Estado; const g = E.populacao[id]; return g ? r1(g.satisfacao) : 0; },

    calcularTelemetria() {
      const E = window.Estado;
      const L = (DB.telemetria && DB.telemetria.limiares) || {};
      const alertas = [];
      const push = (nivel, texto, metrica, acao) => alertas.push({ nivel: nivel, texto: texto, metrica: metrica || null, acao: acao || null, turno: E.turno });

      const nivelDe = (cfg, valor) => {
        if (!cfg) return null;
        if (cfg.invertido) {
          if (valor <= cfg.critico) return 'critico';
          if (valor <= cfg.grave) return 'grave';
          if (valor <= cfg.atencao) return 'aviso';
          return null;
        }
        if (valor >= cfg.critico) return 'critico';
        if (valor >= cfg.grave) return 'grave';
        if (valor >= cfg.atencao) return 'aviso';
        return null;
      };

      const verificacoes = [
        { id: 'caixa', v: E.tesouro, icone: '💰', txt: v => 'Caixa do Tesouro em R$ ' + r1(v) + ' bi — ' + (v <= 0 ? 'insuficiente para a folha do mês.' : 'abaixo do colchão de segurança.') },
        { id: 'inflacao', v: E.inflacao, icone: '📈', txt: v => 'Inflação em ' + r1(v) + '% estoura o teto da meta (' + r1(E.metaInflacao + 1.5) + '%).' },
        { id: 'desemprego', v: E.desemprego, icone: '🧑‍🔧', txt: v => 'Desemprego em ' + r1(v) + '% pressiona a aprovação e a radicalização.' },
        { id: 'dividaPib', v: E.dividaPibPct, icone: '📉', txt: v => 'Dívida/PIB em ' + r1(v) + '% aproxima o país do rebaixamento de rating.' },
        { id: 'riscoPais', v: E.riscoPais, icone: '⚠️', txt: v => 'Risco-país em ' + v + ' pts: fuga de capitais e pressão cambial iminentes.' },
        { id: 'aprovacao', v: E.aprovacao, icone: '🗳️', txt: v => 'Aprovação em ' + r1(v) + '%: base social erodida, risco de protestos.' },
        { id: 'apoioCongresso', v: E.congressoApoio, icone: '🏛️', txt: v => 'Base no Congresso em ' + r1(v) + '%: pautas econômicas tendem a travar.' },
        { id: 'estabilidade', v: E.estabilidade, icone: '🧭', txt: v => 'Estabilidade institucional em ' + rInt(v) + '/100 — abaixo de 25 há risco de ruptura.' },
        { id: 'prontidao', v: E.defesa.prontidaoGeral, icone: '🛡️', txt: v => 'Prontidão bélica em ' + rInt(v) + '%: capacidade de resposta comprometida.' },
        { id: 'crimeOrganizado', v: E.crimeOrganizado, icone: '☠️', txt: v => 'Crime organizado com força média ' + rInt(v) + '/100 — domínio territorial em expansão.' },
        { id: 'riscoImpeachment', v: E.riscoImpeachment, icone: '⚖️', txt: v => 'Risco de impeachment estimado em ' + rInt(v) + '% para os próximos meses.' }
      ];
      verificacoes.forEach(v => {
        const cfg = L[v.id];
        const niv = cfg ? nivelDe(cfg, v.v) : null;
        if (niv) push(niv, v.icone + ' ' + v.txt(v.v), v.id, null);
      });

      // energia e logística
      const semEnergia = E.estados.filter(x => x.balancoEnergia < 75);
      if (semEnergia.length) push(semEnergia.length > 6 ? 'critico' : 'aviso', '⚡ Déficit energético projetado em ' + semEnergia.map(x => x.uf).join(', ') + ' — risco de apagão e alta de custos.', 'energia');
      const semLog = E.estados.filter(x => x.acessoMercado < 60);
      if (semLog.length >= 3) push('aviso', '🚂 Gargalo de acesso ao mercado em ' + semLog.length + ' estados retendo produção local.', 'acesso');

      // fiscal
      if (E.resultadoNominal < -12) push(E.resultadoNominal < -40 ? 'critico' : 'grave', '📉 Déficit mensal de R$ ' + Math.abs(r1(E.resultadoNominal)) + ' bi pressionando Dívida/PIB e câmbio.', 'tesouro');
      if (E.mesesCaixaNegativo >= 2) push('critico', '🚨 Caixa negativo há ' + E.mesesCaixaNegativo + ' meses: calote soberano em ' + (3 - E.mesesCaixaNegativo) + ' turno(s).', 'tesouro');

      // sociedade
      const grupoRad = chaves(E.populacao).map(k => E.populacao[k]).filter(g => g.radicalizacao > 45).sort((a, b) => b.radicalizacao - a.radicalizacao)[0];
      if (grupoRad) push('critico', '🔥 Radicalização de ' + rInt(grupoRad.radicalizacao) + '% em "' + grupoRad.nome + '" — risco iminente de greve ou bloqueio.', 'aprovacao');
      const mov = (E.movimentos || []).filter(m => m.probMobilização > 0.25 || m.probMobilizacao > 0.25).sort((a, b) => (b.probMobilizacao || 0) - (a.probMobilizacao || 0))[0];
      if (mov) push('grave', '✊ "' + mov.nome + '" com ' + rInt((mov.probMobilizacao || 0) * 100) + '% de chance de mobilização nacional neste mês.', 'aprovacao');

      // defesa
      if (E.defesa.estoqueMunicao < 40 || E.defesa.estoqueCombustivel < 40) push('aviso', '🛡️ Estoques bélicos baixos (munição ' + rInt(E.defesa.estoqueMunicao) + '% / combustível ' + rInt(E.defesa.estoqueCombustivel) + '%).', 'prontidao');
      const teatroQuente = (E.defesa.teatros || []).filter(t => t.tensao > 65).sort((a, b) => b.tensao - a.tensao)[0];
      if (teatroQuente) push('grave', '⚔ Teatro "' + teatroQuente.nome + '" com tensão em ' + rInt(teatroQuente.tensao) + '/100.', 'defesa');

      // diplomacia
      (E.crises || []).filter(c => c.tensao > 70).forEach(c => push('critico', '🌎 Crise "' + c.nome + '" em nível crítico (' + rInt(c.tensao) + '/100).', 'diplomacia'));

      // ambiental
      if (E.desmatamentoKm2 > 13000) push('grave', '🌳 Desmatamento em ' + rInt(E.desmatamentoKm2) + ' km²/ano: risco de sanções comerciais verdes.', 'diplomacia');

      if (!alertas.length) push('positivo', '✅ Telemetria estável: cadeias abastecidas, risco fiscal sob controle e governabilidade ativa.', null);

      E.alertasPreditivos = alertas;
      E.projecoes = this.projetar((DB.telemetria && DB.telemetria.projecaoMeses) || 6);
    },

    /** Projeção linear simples dos principais indicadores (6 meses) */
    projetar(meses) {
      const E = window.Estado;
      const H = E.historico || {};
      const tendencia = arr => {
        if (!arr || arr.length < 2) return 0;
        const ult = arr.slice(-Math.min(6, arr.length));
        return (ult[ult.length - 1] - ult[0]) / Math.max(1, ult.length - 1);
      };
      const proj = (atual, t, n) => Array.from({ length: n }, (_, i) => r1(atual + t * (i + 1)));
      const n = meses || 6;
      return {
        meses: n,
        caixa: proj(E.tesouro, tendencia(H.caixa) !== 0 ? tendencia(H.caixa) : E.resultadoNominal, n),
        inflacao: proj(E.inflacao, tendencia(H.inflacao) || (E.inflacao - E.metaInflacao) * 0.05, n),
        dividaPib: proj(E.dividaPibPct, tendencia(H.divida) || (E.resultadoNominal < 0 ? 0.28 : -0.1), n),
        aprovacao: proj(E.aprovacao, tendencia(H.aprovacao) || -0.2, n),
        desemprego: proj(E.desemprego, tendencia(H.desemprego) || 0, n),
        cambio: proj(E.cambio, tendencia(H.cambio) || 0, n),
        riscoGreve: clamp(rInt(E.radicalizacaoMedia * 1.1 + (E.aprovacao < 40 ? 15 : 0)), 0, 100),
        riscoCPI: clamp(rInt(E.riscoCPI), 0, 100),
        riscoRacionamento: clamp(rInt(Math.max(0, (100 - soma(E.estados, e => e.balancoEnergia) / Math.max(1, E.estados.length)) * 1.4)), 0, 100),
        probReeleicao: clamp(rInt(E.aprovacao * 0.7 + (E.pibPerCapitaUSD - 6800) * 0.004 - Math.max(0, E.inflacao - 4.5) * 2 + 12), 1, 95)
      };
    },

    registrarHistorico() {
      const E = window.Estado;
      const H = E.historico;
      const push = (k, v) => { H[k] = H[k] || []; H[k].push(r2(v)); if (H[k].length > 120) H[k].shift(); };
      push('pib', E.pib); push('inflacao', E.inflacao); push('desemprego', E.desemprego);
      push('divida', E.dividaPibPct); push('cambio', E.cambio); push('aprovacao', E.aprovacao);
      push('caixa', E.tesouro); push('selic', E.selic); push('riscoPais', E.riscoPais);
      push('crescimento', E.crescimentoPib); push('apoioCongresso', E.congressoApoio);
      push('prontidao', E.defesa ? E.defesa.prontidaoGeral : 0);
    },

    /* =================================================================
       21) GATILHOS DE CRISE (compatibilidade com ui.js v2)
    ================================================================= */
    verificarGatilhosDeCrise() {
      const E = window.Estado;
      if ((E.eventosAtivos || []).length > 0) return;

      const energia = E.mercadorias.filter(m => m.id === 'energia')[0];
      const quimicos = E.mercadorias.filter(m => m.id === 'quimicos')[0];
      const crimeMedio = E.criminalidadeMedia || 0;
      let id = null;

      if (energia && energia.precoAtual > 122 && this.chance(0.35)) id = 'crise_energetica';
      else if (quimicos && quimicos.precoAtual > 125 && this.chance(0.35)) id = 'choque_fertilizantes';
      else if (crimeMedio > 58 && this.chance(0.30)) id = 'crise_seguranca_urbana';
      else if (E.inflacao > 7.5 && this.chance(0.30)) id = 'greve_caminhoneiros';

      const ev = id ? DB.eventosMapa[id] : null;
      if (ev && (E.eventosPendentes || []).filter(e => e.id === id).length === 0) {
        E.eventosPendentes.push(Object.assign({ id: id }, cloneProfundo(ev)));
        this.emitir('soberania:evento', { evento: E.eventosPendentes[E.eventosPendentes.length - 1] });
      }
    },

    /* =================================================================
       22) FIM DE JOGO, VITÓRIAS E CONQUISTAS
    ================================================================= */
    verificarFimDeJogo() {
      const E = window.Estado;
      if (E.fimDeJogo) return E.fimDeJogo;

      const der = DB.condicoesDerrota || {};
      let fim = null;

      if (E.regras.impeachment && E.riscoImpeachment >= 88 && this.chance(0.35)) {
        fim = { tipo: 'impeachment', titulo: (der.impeachment || {}).nome || 'Impeachment', motivo: 'Cassação aprovada pela Câmara e confirmada pelo Senado após crise política prolongada.' };
      } else if (E.mesesCaixaNegativo >= 3) {
        fim = { tipo: 'calote', titulo: (der.calote || {}).nome || 'Calote Soberano', motivo: 'Três meses consecutivos de caixa negativo sem capacidade de financiamento: o Tesouro declarou moratória técnica.' };
      } else if (E.estabilidade < 20 && E.apoioMilitar < 15) {
        fim = { tipo: 'ruptura', titulo: (der.ruptura || {}).nome || 'Ruptura Institucional', motivo: 'Colapso simultâneo de estabilidade e apoio militar levou à quebra da ordem constitucional.' };
      } else if (E.aprovacao < 8 && (E._mesesAprovacaoCritica || 0) >= 6) {
        fim = { tipo: 'colapso_social', titulo: (der.colapso_social || {}).nome || 'Colapso Social', motivo: 'Aprovação abaixo de 8% por seis meses consecutivos; o governo perdeu a capacidade de governar.' };
      } else if (E.turno > 58 && !E._eleicaoGeral) {
        fim = { tipo: 'fim_mandato', titulo: 'Fim do Ciclo', motivo: 'Encerramento do horizonte de simulação.' };
      }
      if (E.aprovacao < 8) E._mesesAprovacaoCritica = (E._mesesAprovacaoCritica || 0) + 1; else E._mesesAprovacaoCritica = 0;

      // vitórias
      const vit = DB.condicoesVitoria || {};
      if (!fim) {
        if (E.pibPerCapitaUSD >= 12000 && E.dividaPibPct <= 60 && E.vitorias.indexOf('economica') === -1) { E.vitorias.push('economica'); this.log('VITÓRIA ECONÔMICA alcançada: PIB per capita acima de US$ 12 mil com dívida abaixo de 60% do PIB.', 'marco'); }
        if (E.pobreza <= 5 && E.gini <= 0.45 && E.vitorias.indexOf('social') === -1) { E.vitorias.push('social'); this.log('VITÓRIA SOCIAL alcançada: pobreza abaixo de 5% e Gini abaixo de 0,45.', 'marco'); }
        if ((E.softPower >= 85 || (E.marcos || []).indexOf('csnu') !== -1) && E.vitorias.indexOf('soberana') === -1) { E.vitorias.push('soberana'); this.log('VITÓRIA SOBERANA alcançada: liderança internacional consolidada.', 'marco'); }
        if (E.defesa.prontidaoGeral >= 80 && E.influenciaRegional >= 85 && E.vitorias.indexOf('militar') === -1) { E.vitorias.push('militar'); this.log('VITÓRIA MILITAR alcançada: prontidão acima de 80% e hegemonia regional.', 'marco'); }
        if (E.tecnologiasDesbloqueadas.length >= 20 && E.vitorias.indexOf('tecnologica') === -1) { E.vitorias.push('tecnologica'); this.log('VITÓRIA TECNOLÓGICA alcançada: 20 tecnologias dominadas.', 'marco'); }
      }
      if (E.vitorias.length >= 3 && !fim) fim = { tipo: 'vitoria_multipla', titulo: 'Soberania Plena', motivo: 'Três condições de vitória alcançadas na mesma campanha.' };

      if (fim) {
        fim.turno = E.turno; fim.data = this.dataExtenso();
        fim.vitorias = E.vitorias.slice();
        E.fimDeJogo = fim;
        this.log('FIM DE JOGO: ' + fim.titulo + ' — ' + fim.motivo, 'marco');
        this.emitir('soberania:fimdejogo', { fim: fim });
      }
      return E.fimDeJogo;
    },

    verificarConquistas() {
      const E = window.Estado;
      const ganhas = E.conquistas || [];
      (DB.conquistas || []).forEach(c => {
        if (ganhas.indexOf(c.id) !== -1) return;
        const cond = c.cond || {};
        let ok = true;
        if (cond.leisAprovadas != null && !(E.campanha.leisAprovadas >= cond.leisAprovadas)) ok = false;
        if (cond.mesesSuperavit != null && !((E._mesesSuperavit || 0) >= cond.mesesSuperavit)) ok = false;
        if (cond.energiaLimpaPct != null && !(((E.energiaLimpaPct || 84)) >= cond.energiaLimpaPct)) ok = false;
        if (cond.prontidao != null && !(E.defesa.prontidaoGeral >= cond.prontidao)) ok = false;
        if (cond.softPower != null && !(E.softPower >= cond.softPower)) ok = false;
        if (cond.insegurancaAlimentarMax != null && !(E.insegurancaAlimentar <= cond.insegurancaAlimentarMax)) ok = false;
        if (cond.marco != null && (E.marcos || []).indexOf(cond.marco) === -1) ok = false;
        if (cond.eci != null && !(E.eci >= cond.eci)) ok = false;
        if (cond.rating != null && E.rating.sp !== cond.rating && (E.rating.indice || 0) < 10) ok = false;
        if (cond.ideb != null && !(E.ideb >= cond.ideb)) ok = false;
        if (cond.filaCirurgias != null && !(E.filaCirurgias <= cond.filaCirurgias)) ok = false;
        if (cond.homicidios100milMax != null && !(E.homicidios100mil <= cond.homicidios100milMax)) ok = false;
        if (cond.techsAvancadas != null && !(E.tecnologiasDesbloqueadas.length >= cond.techsAvancadas)) ok = false;
        if (cond.acordos != null && !((E.acordos || []).length >= cond.acordos)) ok = false;
        if (cond.desmatamento != null && !(E.desmatamentoKm2 <= 2000)) ok = false;
        if (cond.impeachmentSuperado != null && !((E.impeachmentsSuperados || 0) >= cond.impeachmentSuperado)) ok = false;
        if (cond.crisesResolvidas != null && !(E.campanha.crisesSuperadas >= cond.crisesResolvidas)) ok = false;
        if (cond.turnos != null && !(E.turno >= cond.turnos)) ok = false;
        if (cond.vitoria != null && E.vitorias.indexOf(cond.vitoria) === -1 && E.fimDeJogo && E.fimDeJogo.tipo !== cond.vitoria) ok = false;
        if (cond.vitorias != null && !(E.vitorias.length >= cond.vitorias)) ok = false;
        if (cond.ferroviaPct != null && !(((E.ferroviaPct || 22)) >= cond.ferroviaPct)) ok = false;
        if (cond.exportacaoAgro != null && !(E.exportacoes * 0.42 * 12 >= cond.exportacaoAgro)) ok = false;
        if (ok) {
          E.conquistas.push(c.id);
          E.campanha.conquistas++;
          this.log('CONQUISTA DESBLOQUEADA: ' + (c.icon || '🏆') + ' ' + c.nome + ' — ' + c.desc, 'marco');
          this.emitir('soberania:conquista', { conquista: c });
        }
      });
      if (E.resultadoPrimario > 0) E._mesesSuperavit = (E._mesesSuperavit || 0) + 1; else E._mesesSuperavit = 0;
    },

    /* =================================================================
       23) AÇÕES DO JOGADOR — OBRAS
    ================================================================= */
    /** Compatibilidade v2: construirProvincia(idProvincia, 'civil'|'militar'|'infra'|'energia') */
    construirProvincia(idProvincia, tipo) {
      const E = window.Estado;
      const alvo = this.provinciaPorId(idProvincia);
      if (!alvo) return { sucesso: false, msg: 'Província não encontrada.' };
      const { estado, provincia } = alvo;

      const modTerreno = (DB.terrenos[provincia.terreno] || { custoObra: 1.0 }).custoObra;
      const minInfra = this.getMinistro('infra');
      const modMinistro = minInfra ? (minInfra.id === 'inf_tec' ? 0.80 : (minInfra.id === 'inf_pol' ? 1.15 : clamp(1.1 - (minInfra.competencia - 70) * 0.004, 0.8, 1.2))) : 1.0;
      const precoAco = this.precoMerc('aco_cimento') / 100;

      const custosBase = { civil: 45, militar: 70, infra: 30, energia: 38 };
      const custoFinal = Math.max(1, Math.round((custosBase[tipo] || 40) * modTerreno * modMinistro * precoAco));

      if (E.tesouro < custoFinal) return { sucesso: false, msg: 'Caixa insuficiente. Custo ajustado pelo terreno (' + provincia.terreno + ') e pelo aço: R$ ' + custoFinal + ' bi.' };

      if (tipo === 'civil') {
        if ((provincia.slotsCivis || 0) <= 0) return { sucesso: false, msg: 'Sem slots civis livres nesta província.' };
        provincia.slotsCivis--;
        provincia.infra = clamp(provincia.infra + 4, 10, 100);
        provincia.recursos.industria = (provincia.recursos.industria || 0) + 25;
        E.tesouro = r1(E.tesouro - custoFinal);
        estado.investimentoFederal = (estado.investimentoFederal || 0) + custoFinal * 0.5;
        this.log('OBRA: Complexo Industrial concluído em ' + provincia.nome + ' (' + estado.uf + ') por R$ ' + custoFinal + ' bi.', 'economia');
      } else if (tipo === 'militar') {
        if ((provincia.slotsMilit || 0) <= 0) return { sucesso: false, msg: 'Sem slots militares livres nesta província.' };
        provincia.slotsMilit--;
        E.tesouro = r1(E.tesouro - custoFinal);
        const belico = E.mercadorias.filter(m => m.id === 'material_belico')[0];
        if (belico) belico.ofertaBase += 12;
        E.defesa.prontidaoGeral = clamp(E.defesa.prontidaoGeral + 3, 3, 100);
        this.log('DEFESA: Base Industrial de Defesa instalada em ' + provincia.nome + ' (' + estado.uf + ') por R$ ' + custoFinal + ' bi.', 'defesa');
      } else if (tipo === 'infra') {
        if (provincia.infra >= 100) return { sucesso: false, msg: 'Infraestrutura logística já está no máximo (100).' };
        provincia.infra = clamp(provincia.infra + 14, 10, 100);
        provincia.recursos.logistica = (provincia.recursos.logistica || 0) + 20;
        E.tesouro = r1(E.tesouro - custoFinal);
        this.log('LOGÍSTICA: Corredor ferroviário/rodoviário expandido em ' + provincia.nome + ' (' + estado.uf + ') por R$ ' + custoFinal + ' bi.', 'economia');
      } else if (tipo === 'energia') {
        provincia.recursos.energia = (provincia.recursos.energia || 0) + 35;
        E.tesouro = r1(E.tesouro - custoFinal);
        this.log('ENERGIA: Nova usina e linha de transmissão ativadas em ' + provincia.nome + ' (' + estado.uf + ') por R$ ' + custoFinal + ' bi.', 'economia');
      }

      this.faseTopologiaELogistica();
      this.recalcularIndicadoresDerivados();
      return { sucesso: true, msg: 'Obra concluída em ' + provincia.nome + ' (R$ ' + custoFinal + ' bi)!' };
    },

    /** Construção pelo catálogo completo (index.html: data-build) */
    construir(idProvincia, tipoConstrucao) {
      const E = window.Estado;
      const c = DB.construcoesMapa[tipoConstrucao];
      if (!c) return { sucesso: false, msg: 'Tipo de construção desconhecido: ' + tipoConstrucao };
      const alvo = this.provinciaPorId(idProvincia);
      if (!alvo) return { sucesso: false, msg: 'Província não encontrada.' };
      const { estado, provincia } = alvo;

      if (c.reqTech && E.tecnologiasDesbloqueadas.indexOf(c.reqTech) === -1) {
        const t = DB.tecnologiasMapa[c.reqTech];
        return { sucesso: false, msg: 'Requer a tecnologia "' + (t ? t.nome : c.reqTech) + '".' };
      }
      if (c.reqTerreno && c.reqTerreno.indexOf(provincia.terreno) === -1) {
        return { sucesso: false, msg: c.nome + ' só pode ser construída em terreno ' + c.reqTerreno.join(' ou ') + '.' };
      }
      const slotKey = c.slot === 'militar' ? 'slotsMilit' : 'slotsCivis';
      if ((provincia[slotKey] || 0) <= 0) return { sucesso: false, msg: 'Sem slot ' + (c.slot === 'militar' ? 'militar' : 'civil') + ' livre em ' + provincia.nome + '.' };

      const modTerreno = (DB.terrenos[provincia.terreno] || { custoObra: 1 }).custoObra;
      const minInfra = this.getMinistro('infra');
      const modMin = minInfra ? clamp(1.12 - minInfra.competencia * 0.0035, 0.78, 1.15) : 1;
      const modAco = clamp(this.precoMerc('aco_cimento') / 100, 0.8, 1.6);
      const custo = r1(Math.max(0.4, c.custo * modTerreno * modMin * modAco));
      if (E.tesouro < custo) return { sucesso: false, msg: 'Caixa insuficiente: são necessários R$ ' + custo + ' bi (disponível R$ ' + r1(E.tesouro) + ' bi).' };

      provincia[slotKey]--;
      const obra = {
        id: 'OB' + E.turno + '_' + provincia.id + '_' + tipoConstrucao,
        tipo: tipoConstrucao, nome: c.nome, icon: c.icon,
        provinciaId: provincia.id, uf: estado.uf, local: provincia.nome + ' (' + estado.uf + ')',
        custoTotal: custo, mesesTotal: Math.max(1, Math.round(c.meses * (minInfra ? clamp(1.1 - minInfra.competencia * 0.003, 0.75, 1.1) : 1))),
        mesesDecorridos: 0, progresso: 0, efeitos: c.efeitos || {}, efeitoInfra: 0
      };
      E.obras.fila.push(obra);
      E.tesouro = r1(E.tesouro - custo * 0.15); // entrada/sinal
      this.log('OBRA AUTORIZADA: ' + c.nome + ' em ' + obra.local + ' — R$ ' + custo + ' bi, ' + obra.mesesTotal + ' meses.', 'economia');
      this.recalcularIndicadoresDerivados();
      return { sucesso: true, msg: c.nome + ' autorizada em ' + provincia.nome + ' (R$ ' + custo + ' bi, ' + obra.mesesTotal + ' meses).', obra: obra };
    },

    aporteObra(obraId, valor) {
      const E = window.Estado;
      const lista = (E.obras.andamento || []).concat(E.obras.fila || []);
      const o = lista.filter(x => x.id === obraId)[0];
      if (!o) return { sucesso: false, msg: 'Obra não encontrada.' };
      const v = Math.max(0.5, valor || o.custoTotal * 0.2);
      if (E.tesouro < v) return { sucesso: false, msg: 'Caixa insuficiente para o aporte.' };
      E.tesouro = r1(E.tesouro - v);
      o.mesesDecorridos += Math.max(1, Math.round((v / Math.max(0.1, o.custoTotal)) * o.mesesTotal));
      o.progresso = clamp((o.mesesDecorridos / o.mesesTotal) * 100, 0, 100);
      return { sucesso: true, msg: 'Aporte de R$ ' + r1(v) + ' bi acelerou ' + o.nome + ' para ' + rInt(o.progresso) + '%.' };
    },

    ativarMegaprojeto(id) {
      const E = window.Estado;
      const mp = (E.megaprojetos || []).filter(m => m.id === id)[0];
      if (!mp) return { sucesso: false, msg: 'Megaprojeto não encontrado.' };
      if (mp.concluido) return { sucesso: false, msg: 'Este projeto já foi concluído.' };
      if (mp.reqTech && E.tecnologiasDesbloqueadas.indexOf(mp.reqTech) === -1) return { sucesso: false, msg: 'Requer a tecnologia ' + (DB.tecnologiasMapa[mp.reqTech] || {}).nome + '.' };
      if (mp.ativo) return { sucesso: false, msg: 'Megaprojeto já está em execução.' };
      const outrosAtivos = (E.megaprojetos || []).filter(m => m.ativo).length;
      if (outrosAtivos >= 3) return { sucesso: false, msg: 'Limite de 3 megaprojetos simultâneos (capacidade de gestão).' };
      mp.ativo = true;
      this.log('MEGAPROJETO: ' + mp.nome + ' retomado com aporte mensal de R$ ' + r1(mp.custoTotal / Math.max(1, mp.mesesRestantes)) + ' bi.', 'economia');
      return { sucesso: true, msg: mp.nome + ' em execução.' };
    },

    aportarMegaprojeto(id, valor) {
      const E = window.Estado;
      const mp = (E.megaprojetos || []).filter(m => m.id === id)[0];
      if (!mp) return { sucesso: false, msg: 'Megaprojeto não encontrado.' };
      const v = valor || 2;
      if (E.tesouro < v) return { sucesso: false, msg: 'Caixa insuficiente.' };
      E.tesouro = r1(E.tesouro - v);
      mp.aportado = r1(mp.aportado + v);
      mp.progresso = clamp((mp.aportado / Math.max(0.1, mp.custoTotal)) * 100, 0, 100);
      mp.mesesRestantes = Math.max(0, Math.round((1 - mp.progresso / 100) * (mp.mesesRestantes + 1)));
      if (mp.progresso >= 100) {
        mp.concluido = true; mp.ativo = false;
        this.aplicarEfeitos(mp.efeitos || {}, 'megaprojeto:' + mp.id);
        this.log('MEGAPROJETO CONCLUÍDO: ' + mp.nome + '!', 'marco');
      }
      this.recalcularIndicadoresDerivados();
      return { sucesso: true, msg: 'Aporte de R$ ' + r1(v) + ' bi em ' + mp.nome + ' (' + rInt(mp.progresso) + '%).' };
    },

    /* =================================================================
       24) AÇÕES — MÉTODOS DE PRODUÇÃO
    ================================================================= */
    trocarMetodoProducao(setor, metodoId) {
      const E = window.Estado;
      const lista = DB.metodosProducao[setor];
      if (!lista) return { sucesso: false, msg: 'Setor inválido.' };
      const met = lista.filter(m => m.id === metodoId)[0];
      if (!met) return { sucesso: false, msg: 'Método não encontrado.' };
      if (met.reqTech && E.tecnologiasDesbloqueadas.indexOf(met.reqTech) === -1) return { sucesso: false, msg: 'Tecnologia necessária ainda não foi pesquisada.' };
      if ((E.qualificacaoMedia || 0) < (met.reqQualificacao || 0) - 12) return { sucesso: false, msg: 'Qualificação média da força de trabalho insuficiente (' + rInt(E.qualificacaoMedia) + ' < ' + met.reqQualificacao + ').' };
      if (E.capitalPolitico < 10) return { sucesso: false, msg: 'Capital Político insuficiente (10 CP).' };

      E.capitalPolitico -= 10;
      E._cpGastoMes = (E._cpGastoMes || 0) + 10;
      const anterior = E.metodosAtivos[setor];
      E.metodosAtivos[setor] = metodoId;
      this.faseTopologiaELogistica();
      this.recalcularIndicadoresDerivados();
      this.log('MATRIZ PRODUTIVA: setor "' + setor.toUpperCase() + '" migrou de "' + ((DB.metodosProducao[setor].filter(m => m.id === anterior)[0] || {}).nome || '—') + '" para "' + met.nome + '".', 'economia');
      return { sucesso: true, msg: 'Método "' + met.nome + '" ativado!' };
    },

    /* =================================================================
       25) AÇÕES — GABINETE
    ================================================================= */
    nomearMinistro(pastaId, candidatoId) {
      const E = window.Estado;
      if (candidatoId === null) {
        if (E.gabinete[pastaId] === undefined) return { sucesso: false, msg: 'Pasta inexistente.' };
        const antigo = this.getMinistro(pastaId);
        E.gabinete[pastaId] = null;
        E.congressoApoio = clamp(E.congressoApoio - (antigo ? antigo.votosBonus * 0.4 : 2), 2, 98);
        this.log('GABINETE: pasta ' + pastaId.toUpperCase() + ' vaga — ' + (antigo ? antigo.nome + ' exonerado(a).' : ''), 'politica');
        this.recalcularIndicadoresDerivados();
        return { sucesso: true, msg: 'Ministério vago.' };
      }
      const cand = DB.candidatosMinistros.filter(c => c.id === candidatoId && c.pasta === pastaId)[0];
      if (!cand) return { sucesso: false, msg: 'Candidato inválido para esta pasta.' };
      if (E.gabinete[pastaId] === candidatoId) return { sucesso: false, msg: 'Este ministro já ocupa a pasta.' };
      if (E.capitalPolitico < 15) return { sucesso: false, msg: 'Capital Político insuficiente (15 CP).' };

      E.capitalPolitico -= 15;
      E._cpGastoMes = (E._cpGastoMes || 0) + 15;
      E.gabinete[pastaId] = candidatoId;
      const pasta = (DB.esplanada[pastaId] || { nome: pastaId });
      this.recalcularIndicadoresDerivados();
      this.log('GABINETE: ' + cand.nome + ' (' + cand.perfil + ') nomeado(a) para ' + (pasta.nome || pastaId).toUpperCase() + '. Competência ' + cand.competencia + ', lealdade ' + cand.lealdade + ', +' + cand.votosBonus + ' votos.', 'politica');
      return { sucesso: true, msg: cand.nome + ' empossado(a) com sucesso!' };
    },

    reformaMinisterial() {
      const E = window.Estado;
      if (E.capitalPolitico < 30) return { sucesso: false, msg: 'Reforma ministerial exige 30 CP.' };
      E.capitalPolitico -= 30;
      let trocas = 0;
      chaves(E.gabinete).forEach(p => {
        const atual = this.getMinistro(p);
        if (atual && atual.competencia < 62 && this.chance(0.7)) {
          const opcoes = DB.candidatosMinistros.filter(c => c.pasta === p && c.competencia > atual.competencia);
          if (opcoes.length) { E.gabinete[p] = this.escolher(opcoes).id; trocas++; }
        }
      });
      E.estabilidade = clamp(E.estabilidade - 3, 0, 100);
      E.congressoApoio = clamp(E.congressoApoio - 4 + trocas * 1.5, 2, 98);
      this.recalcularIndicadoresDerivados();
      this.log('REFORMA MINISTERIAL: ' + trocas + ' substituições realizadas. Base reagiu com cautela.', 'politica');
      return { sucesso: true, msg: 'Reforma concluída com ' + trocas + ' trocas.' };
    },

    /* =================================================================
       26) AÇÕES — LEIS E CONGRESSO
    ================================================================= */
    proporLei(leiId) {
      const E = window.Estado;
      const lei = DB.leisMapa[leiId];
      if (!lei) return { sucesso: false, msg: 'Projeto de lei não encontrado.' };
      if (E.leisAtivas.indexOf(leiId) !== -1) return { sucesso: false, msg: 'Esta lei já está em vigor.' };
      if ((E.leisTramitando || []).some(t => t.id === leiId)) return { sucesso: false, msg: 'Este projeto já está tramitando.' };
      const custo = Math.round((lei.custoCP || 20) * ((E.tracoEfeitos || {}).custoLeiMult || 1));
      if (E.capitalPolitico < custo) return { sucesso: false, msg: 'Capital Político insuficiente (' + custo + ' CP).' };
      E.capitalPolitico -= custo;
      E._cpGastoMes = (E._cpGastoMes || 0) + custo;
      E.leisTramitando.push({ id: leiId, nome: lei.nome, tipo: lei.tipo, status: 'comissao', comissao: lei.comissao || 'CCJ', progresso: 0, mesAtual: 0, emendas: 0, prazo: lei.meses || 4 });
      this.log('PAUTA: "' + lei.nome + '" (' + lei.tipo + ') enviada ao Congresso. Tramitação estimada em ' + (lei.meses || 4) + ' meses.', 'politica');
      this.recalcularIndicadoresDerivados();
      return { sucesso: true, msg: '"' + lei.nome + '" enviada ao Congresso.' };
    },

    /** Simulação auditável de votação (mantém a fórmula v2, agora por partido) */
    simularVotoLei(leiId, emendasExtras) {
      const E = window.Estado;
      emendasExtras = emendasExtras || 0;
      const lei = DB.leisMapa[leiId];
      if (!lei) return null;

      const pEcon = Number(E.ideologia.econ || E.partido.econ || 0);
      const pSoc = Number(E.ideologia.soc || E.partido.soc || 0);
      const bonusGabinete = this.bonusGabineteVotos();
      let votosSim = 0, totalCadeiras = 0;
      const detalhesBancadas = [];

      const grupos = (E.congresso.bancadas && E.congresso.bancadas.length) ? E.congresso.bancadas : DB.bancadas;
      grupos.forEach(b => {
        const cadeiras = (b.deputados || 0) + (b.senadores || 0);
        if (!cadeiras) return;
        totalCadeiras += cadeiras;

        const distEcon = Math.abs((lei.eixoEcon || 0) - (b.ideologiaEcon || 0));
        const distSoc = Math.abs((lei.eixoSoc || 0) - (b.ideologiaSoc || 0));
        const scoreIdeologia = Math.round(24 - (distEcon * 11) - (distSoc * 9));

        let scoreGrupos = 0;
        (b.gruposLigados || []).forEach(gId => {
          if (lei.impactoGrupos && typeof lei.impactoGrupos[gId] === 'number') scoreGrupos += lei.impactoGrupos[gId];
        });
        scoreGrupos = Math.round(scoreGrupos * 0.9);

        const scoreArticulacao = Math.round(((bonusGabinete * 0.45) + (emendasExtras * 2.2) + (E.emendasExecucaoPct * 0.06)) * (0.4 + (b.pragmatismo != null ? b.pragmatismo : 0.5)));
        const scorePopular = Math.round((E.aprovacao - 50) * 0.35);
        const scoreDesgaste = -Math.round(E.desgastePolitico * 0.5);
        const scoreRisco = -Math.round(E.riscoImpeachment * 0.08);

        const scoreTotal = scoreIdeologia + scoreGrupos + scoreArticulacao + scorePopular + scoreDesgaste + scoreRisco;
        const apoia = scoreTotal >= 0;
        if (apoia) votosSim += cadeiras;

        detalhesBancadas.push({
          id: b.id, nome: b.nome, cadeiras: cadeiras, apoia: apoia,
          scoreTotal: scoreTotal, scoreIdeologia: scoreIdeologia, scoreGrupos: scoreGrupos,
          scoreArticulacao: scoreArticulacao, scorePopular: scorePopular,
          votosSim: apoia ? cadeiras : 0
        });
      });

      if (!totalCadeiras) return null;
      const pctSim = votosSim / totalCadeiras;
      const quorum = lei.quorum != null ? lei.quorum : 0.5;
      return {
        lei: lei, votosSim: votosSim, totalCadeiras: totalCadeiras, pctSim: pctSim,
        quorum: quorum, aprovada: pctSim >= quorum, detalhesBancadas: detalhesBancadas,
        margem: r1((pctSim - quorum) * 100),
        emendasNecessarias: pctSim >= quorum ? 0 : Math.ceil(((quorum - pctSim) * totalCadeiras) / 2.2)
      };
    },

    votarLei(leiId, emendasExtras) {
      const E = window.Estado;
      emendasExtras = emendasExtras || 0;
      if (E.leisAtivas.indexOf(leiId) !== -1) return { sucesso: false, msg: 'Esta lei já foi sancionada.' };

      const sim = this.simularVotoLei(leiId, emendasExtras);
      if (!sim) return { sucesso: false, msg: 'Projeto de lei não encontrado.' };

      const custoCaixa = emendasExtras * 1.5;
      if (E.capitalPolitico < 0) return { sucesso: false, msg: 'Sem Capital Político.' };
      if (E.tesouro < custoCaixa) return { sucesso: false, msg: 'Caixa insuficiente para liberar R$ ' + r1(custoCaixa) + ' bi em emendas.' };

      E.tesouro = r1(E.tesouro - custoCaixa);
      if (emendasExtras > 0) {
        E.emendasExecucaoPct = clamp(E.emendasExecucaoPct + emendasExtras * 1.5, 0, 100);
        E.emendasTransparencia = clamp(E.emendasTransparencia - emendasExtras * 0.8, 0, 100);
      }

      if (sim.aprovada) {
        this._sancionarLei(leiId, sim);
        E.leisTramitando = (E.leisTramitando || []).filter(t => t.id !== leiId);
        this.recalcularIndicadoresDerivados();
        return { sucesso: true, msg: 'Aprovada com ' + (sim.pctSim * 100).toFixed(1) + '% dos votos!', sim: sim };
      } else {
        E.desgastePolitico += 6;
        E.campanha.leisTravadas++;
        E.leisTramitando = (E.leisTramitando || []).filter(t => t.id !== leiId);
        this.recalcularIndicadoresDerivados();
        this.log('DERROTA NO CONGRESSO: "' + sim.lei.nome + '" rejeitada (' + (sim.pctSim * 100).toFixed(1) + '% vs ' + (sim.quorum * 100).toFixed(0) + '% exigidos).', 'politica');
        return { sucesso: false, msg: 'Rejeitada (' + (sim.pctSim * 100).toFixed(1) + '%). Seriam necessários ~' + sim.emendasNecessarias + ' bi em emendas extras.', sim: sim };
      }
    },

    editarMP(leiId) {
      const E = window.Estado;
      const lei = DB.leisMapa[leiId];
      if (!lei) return { sucesso: false, msg: 'Projeto não encontrado.' };
      if (lei.tipo === 'PEC') return { sucesso: false, msg: 'PEC não pode ser editada por Medida Provisória.' };
      if (E.mpsAtivas.length >= 3) return { sucesso: false, msg: 'Limite de 3 MPs simultâneas (tranca a pauta).' };
      E.mpsAtivas.push({ id: leiId, nome: lei.nome, prazo: 4, editada: E.turno });
      E.congressoApoio = clamp(E.congressoApoio - 3, 2, 98);
      this.aplicarEfeitos(lei.efeito || {}, 'mp:' + leiId);
      if (E.leisAtivas.indexOf(leiId) === -1) E.leisAtivas.push(leiId);
      this.log('MEDIDA PROVISÓRIA: "' + lei.nome + '" editada com efeito imediato. Caduca em 4 meses se não votada.', 'politica');
      this.recalcularIndicadoresDerivados();
      return { sucesso: true, msg: 'MP editada — efeitos imediatos, validade de 4 meses.' };
    },

    negociarInstrumento(instrId) {
      const E = window.Estado;
      const mapa = listaParaMapa(DB.instrumentosArticulacao);
      const ins = mapa[instrId];
      if (!ins) return { sucesso: false, msg: 'Instrumento inválido.' };
      if (ins.custoCaixa && E.tesouro < ins.custoCaixa) return { sucesso: false, msg: 'Caixa insuficiente (R$ ' + ins.custoCaixa + ' bi).' };
      if (ins.custoCP && E.capitalPolitico < ins.custoCP) return { sucesso: false, msg: 'Capital Político insuficiente (' + ins.custoCP + ' CP).' };
      if (ins.custoCaixa) E.tesouro = r1(E.tesouro - ins.custoCaixa);
      if (ins.custoCP) { E.capitalPolitico -= ins.custoCP; E._cpGastoMes = (E._cpGastoMes || 0) + ins.custoCP; }
      E.congressoApoio = clamp(E.congressoApoio + (ins.ganhoApoio || 0), 2, 98);
      E.emendasTransparencia = clamp(E.emendasTransparencia - (ins.riscoEscandalo || 0) * 0.4, 0, 100);
      if (this.chance((ins.riscoEscandalo || 0) / 220)) {
        E.escandalosAtivos++; E.campanha.escandalos++; E.desgastePolitico += 6;
        this.log('ESCÂNDALO: uso de "' + ins.nome + '" vazou para a imprensa (−estabilidade, +desgaste).', 'crise');
        E.estabilidade = clamp(E.estabilidade - 5, 0, 100);
      }
      this.log('ARTICULAÇÃO: ' + ins.nome + ' — +' + (ins.ganhoApoio || 0) + ' pontos de apoio no Congresso.', 'politica');
      this.recalcularIndicadoresDerivados();
      return { sucesso: true, msg: ins.nome + ': apoio no Congresso +' + (ins.ganhoApoio || 0) + '%.' };
    },

    indicarMinistroSTF(perfilId) {
      const E = window.Estado;
      const J = DB.judiciario;
      if (!J) return { sucesso: false, msg: 'Base do Judiciário indisponível.' };
      const vaga = (E.stfMinistros || J.stfMinistros || []).filter(m => m.vacante)[0];
      E.stfMinistros = E.stfMinistros || cloneProfundo(J.stfMinistros);
      const v = E.stfMinistros.filter(m => m.vacante)[0];
      if (!v) return { sucesso: false, msg: 'Não há vaga aberta no STF.' };
      if (E.capitalPolitico < 25) return { sucesso: false, msg: 'Indicação ao STF custa 25 CP.' };
      const perfil = (J.perfilIndicacao || {})[perfilId] || { efeitos: {} };
      E.capitalPolitico -= 25;
      v.vacante = false;
      v.nome = this.nomeAleatorio(null, true).replace(/^Dr\. /, 'Min. ');
      v.perfil = perfilId;
      v.relacao = clamp(50 + (E.atritoSTF < 40 ? 12 : -8) + this.rndInt(-8, 12), 10, 95);
      this.aplicarEfeitos(perfil.efeitos || {}, 'stf:' + perfilId);
      E.atritoSTF = clamp(E.atritoSTF - 6, 0, 100);
      this.log('STF: ' + v.nome + ' (' + perfilId + ') indicado(a) pelo presidente e aprovado(a) pelo Senado.', 'politica');
      this.recalcularIndicadoresDerivados();
      return { sucesso: true, msg: v.nome + ' empossado(a) no STF.' };
    },

    /* =================================================================
       27) AÇÕES — ECONOMIA
    ================================================================= */
    definirSelic(valor) {
      const E = window.Estado;
      const v = clamp(Number(valor), 2, 24);
      if (E.autonomiaBC === 'plena' && Math.abs(v - E.selic) > 1.5) {
        return { sucesso: false, msg: 'BC com autonomia plena: o governo não fixa a Selic diretamente. Altere a meta de inflação ou a autonomia.' };
      }
      E.selic = r2(v);
      E.selicDefinidaPeloJogador = true;
      if (E.autonomiaBC === 'subordinada') { E.credibilidadeBC = clamp(E.credibilidadeBC - 2, 0, 100); E.riscoPais = clamp(E.riscoPais + 6, 40, 1600); }
      this.recalcularIndicadoresDerivados();
      return { sucesso: true, msg: 'Selic definida em ' + r2(v) + '%.' };
    },
    definirMetaInflacao(v) { const E = window.Estado; E.metaInflacao = clamp(Number(v), 1.5, 6); E.credibilidadeBC = clamp(E.credibilidadeBC - 3, 0, 100); this.recalcularIndicadoresDerivados(); return { sucesso: true, msg: 'Meta de inflação ajustada para ' + r1(E.metaInflacao) + '%.' }; },
    definirCompulsorio(v) { const E = window.Estado; E.compulsorio = clamp(Number(v), 0, 45); this.recalcularIndicadoresDerivados(); return { sucesso: true, msg: 'Compulsório em ' + rInt(E.compulsorio) + '%.' }; },
    definirIntervencaoCambio(v) { const E = window.Estado; E.intervencaoCambio = clamp(Number(v), -3, 3); return { sucesso: true, msg: 'Postura cambial ajustada.' }; },
    definirRegimeCambio(r) {
      const E = window.Estado;
      if (['flutuante', 'bandas', 'fixo', 'controle'].indexOf(r) === -1) return { sucesso: false, msg: 'Regime inválido.' };
      E.regimeCambio = r;
      if (r === 'controle') { E.investimentoEstrangeiro *= 0.8; E.softPower = clamp(E.softPower - 4, 0, 100); }
      if (r === 'fixo') E.riscoPais = clamp(E.riscoPais + 30, 40, 1600);
      this.log('CÂMBIO: regime alterado para ' + r + '.', 'economia');
      this.recalcularIndicadoresDerivados();
      return { sucesso: true, msg: 'Regime cambial: ' + r + '.' };
    },
    definirAutonomiaBC(a) {
      const E = window.Estado;
      if (['plena', 'coordenada', 'subordinada'].indexOf(a) === -1) return { sucesso: false, msg: 'Opção inválida.' };
      E.autonomiaBC = a;
      if (a === 'subordinada') { E.credibilidadeBC = clamp(E.credibilidadeBC - 14, 0, 100); E.riscoPais = clamp(E.riscoPais + 55, 40, 1600); E.indiceDemocratico = clamp(E.indiceDemocratico - 4, 0, 100); }
      if (a === 'plena') { E.credibilidadeBC = clamp(E.credibilidadeBC + 10, 0, 100); E.riscoPais = Math.max(60, E.riscoPais - 35); }
      this.log('BANCO CENTRAL: autonomia alterada para "' + a + '".', 'economia');
      this.recalcularIndicadoresDerivados();
      return { sucesso: true, msg: 'Autonomia do BC: ' + a + '.' };
    },
    definirImposto(id, valor) {
      const E = window.Estado;
      const def = DB.impostosMapa[id];
      if (!def) return { sucesso: false, msg: 'Tributo desconhecido: ' + id };
      const antigo = E.impostoDetalhado[id];
      const novo = clamp(Number(valor), def.min, def.max);
      E.impostoDetalhado[id] = r2(novo);
      // sincroniza os impostos agregados v2
      if (id === 'consumo') E.impostos.consumo = novo;
      if (id === 'irpf') E.impostos.renda = r1((novo + E.impostoDetalhado.irpf) / 2);
      if (id === 'irpj') E.impostos.corporativo = novo;
      // impacto político imediato
      let custoAprov = 0;
      chaves(def.impactos || {}).forEach(g => { if (E.populacao[g]) { const d = (novo - antigo) * (def.impactos[g] || 0) * 0.08; E.populacao[g].satisfacao = clamp(E.populacao[g].satisfacao - d, 0, 100); custoAprov += d * (E.populacao[g].popNacional / 100); } });
      E.aprovacao = clamp(E.aprovacao - custoAprov * 0.6, 3, 98);
      if (def.requerLei && Math.abs(novo - antigo) > 2) {
        E.congressoApoio = clamp(E.congressoApoio - 2, 2, 98);
      }
      if (def.fugaCapitalRisco && novo > antigo) E.investimentoEstrangeiro = clamp(E.investimentoEstrangeiro * (1 - def.fugaCapitalRisco * 0.03), 0.2, 40);
      if (def.inflacaoPassThrough) E.inflacao = clamp(E.inflacao + (novo - antigo) * def.inflacaoPassThrough, 0.4, 60);
      this.recalcularIndicadoresDerivados();
      return { sucesso: true, msg: def.nome + ' ajustado para ' + novo + (def.unidade === '%' ? '%' : ' ' + def.unidade) + '.' };
    },
    definirOrcamento(pasta, valor) {
      const E = window.Estado;
      if (E.orcamento[pasta] === undefined) return { sucesso: false, msg: 'Pasta orçamentária inválida.' };
      const antigo = E.orcamento[pasta];
      E.orcamento[pasta] = clamp(r1(Number(valor)), 0, 200);
      const d = E.orcamento[pasta] - antigo;
      if (pasta === 'social' && d < -4) { chaves(E.populacao).forEach(k => { if (k === 'informais' || k === 'ruralistas') E.populacao[k].satisfacao = clamp(E.populacao[k].satisfacao - 4, 0, 100); }); }
      if (pasta === 'defesa' && d < -1) { E.apoioMilitar = clamp(E.apoioMilitar - 6, 0, 100); if (E.populacao.militares) E.populacao.militares.satisfacao = clamp(E.populacao.militares.satisfacao - 6, 0, 100); }
      if (pasta === 'saude' && d < -2) E.aprovacao = clamp(E.aprovacao - 2.5, 3, 98);
      if (pasta === 'educacao' && d < -2) E.aprovacao = clamp(E.aprovacao - 2, 3, 98);
      this.recalcularIndicadoresDerivados();
      return { sucesso: true, msg: 'Orçamento de ' + pasta + ' ajustado para R$ ' + r1(E.orcamento[pasta]) + ' bi/mês.' };
    },
    definirContingenciamento(pct) {
      const E = window.Estado;
      E.contingenciamentoPct = clamp(Number(pct), 0, 40);
      if (E.contingenciamentoPct > 20) {
        E.aprovacao = clamp(E.aprovacao - 1.5, 3, 98);
        chaves(E.populacao).forEach(k => { if (k === 'servidores') E.populacao[k].satisfacao = clamp(E.populacao[k].satisfacao - 3, 0, 100); });
      }
      this.recalcularIndicadoresDerivados();
      return { sucesso: true, msg: 'Contingenciamento de ' + rInt(E.contingenciamentoPct) + '% das despesas discricionárias.' };
    },
    emitirDividaExterna(valorBiUSD) {
      const E = window.Estado;
      const v = clamp(Number(valorBiUSD) || 5, 1, 40);
      if (E.riscoPais > 500) return { sucesso: false, msg: 'Risco-país acima de 500 pts: mercado fechado para emissões externas.' };
      const spread = 1.6 + E.riscoPais / 250;
      E.reservas = r1(E.reservas + v);
      E.tesouro = r1(E.tesouro + v * E.cambio * 0.94);
      E.divida = r1(E.divida + v * E.cambio);
      E.dividaMoedaEstrangeiraPct = clamp((E.dividaMoedaEstrangeiraPct || 19) + v * E.cambio / E.divida * 100, 0, 60);
      this.log('DÍVIDA: emissão externa de US$ ' + v + ' bi a spread de ' + r1(spread) + '%. Aumenta a exposição cambial da dívida.', 'economia');
      this.recalcularIndicadoresDerivados();
      return { sucesso: true, msg: 'Captados US$ ' + v + ' bi (R$ ' + r1(v * E.cambio) + ' bi).' };
    },
    recomprarDivida(valorBi) {
      const E = window.Estado;
      const v = clamp(Number(valorBi) || 10, 1, 200);
      if (E.tesouro < v) return { sucesso: false, msg: 'Caixa insuficiente.' };
      E.tesouro = r1(E.tesouro - v);
      E.divida = r1(Math.max(0, E.divida - v));
      E.riscoPais = Math.max(60, E.riscoPais - rInt(v * 0.35));
      this.recalcularIndicadoresDerivados();
      return { sucesso: true, msg: 'Recomprados R$ ' + v + ' bi em títulos. Risco-país −' + rInt(v * 0.35) + ' pts.' };
    },
    privatizarEstatal(id) {
      const E = window.Estado;
      const est = (E.estatais || []).filter(s => s.id === id)[0];
      if (!est) return { sucesso: false, msg: 'Estatal não encontrada.' };
      if (est.privatizada) return { sucesso: false, msg: 'Já privatizada.' };
      const acao = (est.acoes || {}).privatizar;
      const receita = acao && acao.receita ? acao.receita : Math.max(4, (est.lucroAnual || 1) * 6);
      est.privatizada = true;
      est.controlePublico = 0;
      E.tesouro = r1(E.tesouro + receita);
      E.divida = r1(Math.max(0, E.divida - receita * 0.4));
      if (acao && acao.impacto) {
        chaves(acao.impacto).forEach(k => {
          if (E.populacao[k]) E.populacao[k].satisfacao = clamp(E.populacao[k].satisfacao + acao.impacto[k], 0, 100);
          if (k === 'nacionalismo') E.softPower = clamp(E.softPower + acao.impacto[k] * 0.4, 0, 100);
        });
      }
      if (E.capitalPolitico < 20) return { sucesso: false, msg: 'Privatização exige 20 CP para ser encaminhada.' };
      E.capitalPolitico -= 20;
      E.congressoApoio = clamp(E.congressoApoio - 4, 2, 98);
      this.log('PRIVATIZAÇÃO: ' + est.nome + ' vendida por R$ ' + receita + ' bi. Recursos abatidos da dívida.', 'economia');
      this.recalcularIndicadoresDerivados();
      return { sucesso: true, msg: est.nome + ' privatizada (+R$ ' + receita + ' bi).' };
    },
    aportarEstatal(id, valor) {
      const E = window.Estado;
      const est = (E.estatais || []).filter(s => s.id === id)[0];
      if (!est) return { sucesso: false, msg: 'Estatal não encontrada.' };
      const v = clamp(Number(valor) || 5, 0.5, 100);
      if (E.tesouro < v) return { sucesso: false, msg: 'Caixa insuficiente.' };
      E.tesouro = r1(E.tesouro - v);
      est.eficiencia = clamp(est.eficiencia + v * 0.6, 5, 99);
      est.riscoGovernanca = clamp(est.riscoGovernanca - v * 0.4, 0, 100);
      est.lucroAnual = r1((est.lucroAnual || 0) + v * 0.35);
      this.recalcularIndicadoresDerivados();
      return { sucesso: true, msg: 'Aporte de R$ ' + v + ' bi em ' + est.nome + ' (eficiência ' + rInt(est.eficiencia) + '%).' };
    },

    /* =================================================================
       28) AÇÕES — FOCOS E PESQUISA
    ================================================================= */
    iniciarFoco(focoId) {
      const E = window.Estado;
      if (E.focoAtual) return { sucesso: false, msg: 'Já existe um Foco Nacional em execução.' };
      if (E.focosConcluidos.indexOf(focoId) !== -1) return { sucesso: false, msg: 'Este foco já foi concluído.' };
      const foco = DB.focosMapa[focoId];
      if (!foco) return { sucesso: false, msg: 'Foco não encontrado.' };
      const faltam = (foco.req || []).filter(r => E.focosConcluidos.indexOf(r) === -1 && E.tecnologiasDesbloqueadas.indexOf(r) === -1);
      if (faltam.length) return { sucesso: false, msg: 'Conclua antes: ' + faltam.map(f => (DB.focosMapa[f] || DB.tecnologiasMapa[f] || { nome: f }).nome).join(', ') + '.' };
      const custo = Math.round((foco.custoCP || 20) * ((E.tracoEfeitos || {}).custoLeiMult || 1));
      if (E.capitalPolitico < custo) return { sucesso: false, msg: 'Capital Político insuficiente (' + custo + ' CP).' };
      E.capitalPolitico -= custo;
      E._cpGastoMes = (E._cpGastoMes || 0) + custo;
      E.focoAtual = focoId;
      E.turnosFocoRestantes = foco.tempo || 3;
      E.focoProgresso = 0;
      this.log('FOCO INICIADO: "' + foco.nome + '" (' + E.turnosFocoRestantes + ' meses) — ramo ' + foco.ramo + '.', 'tecnologia');
      this.recalcularIndicadoresDerivados();
      return { sucesso: true, msg: 'Foco "' + foco.nome + '" iniciado!' };
    },
    cancelarFoco() {
      const E = window.Estado;
      if (!E.focoAtual) return { sucesso: false, msg: 'Nenhum foco em andamento.' };
      const foco = DB.focosMapa[E.focoAtual];
      E.focoAtual = null; E.turnosFocoRestantes = 0; E.focoProgresso = 0;
      E.capitalPolitico = clamp(E.capitalPolitico - 10, 0, 250);
      this.log('FOCO CANCELADO: "' + (foco ? foco.nome : '—') + '" abandonado (−10 CP por desperdício de esforço).', 'tecnologia');
      return { sucesso: true, msg: 'Foco cancelado.' };
    },
    acelerarFoco() {
      const E = window.Estado;
      if (!E.focoAtual) return { sucesso: false, msg: 'Nenhum foco em andamento.' };
      if (E.capitalPolitico < 10) return { sucesso: false, msg: 'São necessários 10 CP para acelerar.' };
      E.capitalPolitico -= 10;
      E.turnosFocoRestantes = Math.max(1, E.turnosFocoRestantes - 1);
      return { sucesso: true, msg: 'Foco acelerado: restam ' + E.turnosFocoRestantes + ' meses.' };
    },
    iniciarPesquisa(techId) {
      const E = window.Estado;
      const tech = DB.tecnologiasMapa[techId];
      if (!tech) return { sucesso: false, msg: 'Tecnologia não encontrada.' };
      if (E.tecnologiasDesbloqueadas.indexOf(techId) !== -1) return { sucesso: false, msg: 'Tecnologia já pesquisada.' };
      if ((E.pesquisasAtivas || []).some(p => p.id === techId)) return { sucesso: false, msg: 'Pesquisa já em andamento.' };
      const faltam = (tech.req || []).filter(r => E.tecnologiasDesbloqueadas.indexOf(r) === -1);
      if (faltam.length) return { sucesso: false, msg: 'Pré-requisitos pendentes: ' + faltam.map(f => (DB.tecnologiasMapa[f] || { nome: f }).nome).join(', ') + '.' };
      if ((E.pesquisasAtivas || []).length >= E.slotsPesquisaMax) return { sucesso: false, msg: 'Todos os ' + E.slotsPesquisaMax + ' slots de pesquisa estão ocupados.' };
      E.pesquisasAtivas = E.pesquisasAtivas || [];
      E.pesquisasAtivas.push({ id: techId, nome: tech.nome, categoria: tech.categoria, progresso: 0, custo: tech.custo });
      E.pesquisaAtual = techId; // compat v2
      this.log('PESQUISA INICIADA: ' + tech.nome + ' (' + tech.custo + ' pts, categoria ' + tech.categoria + ').', 'tecnologia');
      return { sucesso: true, msg: 'Pesquisa "' + tech.nome + '" iniciada!' };
    },
    cancelarPesquisa(techId) {
      const E = window.Estado;
      E.pesquisasAtivas = (E.pesquisasAtivas || []).filter(p => p.id !== techId);
      if (E.pesquisaAtual === techId) E.pesquisaAtual = null;
      return { sucesso: true, msg: 'Pesquisa cancelada.' };
    },

    /* =================================================================
       29) AÇÕES — DEFESA
    ================================================================= */
    mudarDoutrina(doutrinaId) {
      const E = window.Estado;
      const base = (E.defesa.doutrinas || []).filter(d => d.id === doutrinaId)[0];
      if (!base && !DB.doutrinasMapa) { /* ainda允许 avançadas abaixo */ }
      if (E.capitalPolitico < 15) return { sucesso: false, msg: 'Capital Político insuficiente (15 CP).' };
      E.capitalPolitico -= 15;
      E.defesa.doutrinaAtiva = doutrinaId;
      E.defesa.prontidaoGeral = clamp(E.defesa.prontidaoGeral + 4, 3, 100);
      this.log('DOUTRINA MILITAR: Estado-Maior adotou "' + doutrinaId.toUpperCase() + '".', 'defesa');
      this.recalcularIndicadoresDerivados();
      return { sucesso: true, msg: 'Doutrina militar atualizada!' };
    },
    pesquisarDoutrinaAvancada(docId) {
      const E = window.Estado;
      const d = (DB.doutrinasAvancadas || []).filter(x => x.id === docId)[0];
      if (!d) return { sucesso: false, msg: 'Doutrina não encontrada.' };
      if ((E.defesa.doutrinasAvancadas || []).indexOf(docId) !== -1) return { sucesso: false, msg: 'Doutrina já incorporada.' };
      if (d.reqTech && E.tecnologiasDesbloqueadas.indexOf(d.reqTech) === -1) return { sucesso: false, msg: 'Requer a tecnologia ' + (DB.tecnologiasMapa[d.reqTech] || {}).nome + '.' };
      if (E.capitalPolitico < 12) return { sucesso: false, msg: 'São necessários 12 CP.' };
      if (E.tesouro < (d.custo || 40) * 0.1) return { sucesso: false, msg: 'Caixa insuficiente para o programa.' };
      E.capitalPolitico -= 12;
      E.tesouro = r1(E.tesouro - (d.custo || 40) * 0.1);
      E.defesa.doutrinasAvancadas = (E.defesa.doutrinasAvancadas || []).concat([docId]);
      E.defesa.doutrinaAtiva = docId;
      this.aplicarEfeitos(d.efeitos || {}, 'doutrina:' + docId);
      this.log('DOUTRINA: "' + d.nome + '" incorporada às Forças Armadas.', 'defesa');
      this.recalcularIndicadoresDerivados();
      return { sucesso: true, msg: d.nome + ' adotada.' };
    },
    mudarPosturaTeatro(teatroId, novaPostura) {
      const E = window.Estado;
      const t = (E.defesa.teatros || []).filter(x => x.id === teatroId)[0];
      if (!t) return { sucesso: false, msg: 'Teatro não encontrado.' };
      t.postura = novaPostura;
      if (novaPostura === 'Reforçada' || novaPostura === 'Mobilização') {
        E.tesouro = r1(E.tesouro - (novaPostura === 'Mobilização' ? 4 : 1.5));
        E.defesa.prontidaoGeral = clamp(E.defesa.prontidaoGeral + 2, 3, 100);
        t.tensao = clamp(t.tensao - 4, 0, 100);
      }
      this.log('TEATRO DE OPERAÇÕES: "' + t.nome + '" alterado para postura "' + novaPostura + '".', 'defesa');
      this.recalcularIndicadoresDerivados();
      return { sucesso: true, msg: 'Diretriz de "' + t.nome + '" atualizada.' };
    },
    reaparelharForcas(valor) {
      const E = window.Estado;
      const v = valor || 20;
      if (E.tesouro < v) return { sucesso: false, msg: 'Caixa insuficiente (R$ ' + v + ' bi).' };
      E.tesouro = r1(E.tesouro - v);
      const fator = v / 20;
      E.defesa.estoqueMunicao = clamp(E.defesa.estoqueMunicao + 18 * fator, 0, 100);
      E.defesa.estoqueCombustivel = clamp(E.defesa.estoqueCombustivel + 18 * fator, 0, 100);
      E.defesa.prontidaoGeral = clamp(E.defesa.prontidaoGeral + 6 * fator, 3, 100);
      (E.defesa.forcas || []).forEach(f => { f.equipamento = clamp((f.equipamento || 55) + 4 * fator, 5, 100); });
      if (E.populacao.militares) E.populacao.militares.satisfacao = clamp(E.populacao.militares.satisfacao + 8, 0, 100);
      E.apoioMilitar = clamp(E.apoioMilitar + 6, 0, 100);
      this.log('DEFESA: recompra emergencial de munição, combustível e peças por R$ ' + v + ' bi elevou a prontidão.', 'defesa');
      this.recalcularIndicadoresDerivados();
      return { sucesso: true, msg: 'Estoques e prontidão das Forças Armadas elevados!' };
    },
    produzirEquipamento(equipId, quantidade) {
      const E = window.Estado;
      const eq = (E.defesa.equipamentos || []).filter(e => e.id === equipId)[0];
      if (!eq) return { sucesso: false, msg: 'Equipamento não encontrado.' };
      const q = clamp(Math.round(quantidade || 10), 1, 500);
      const custo = r1((eq.custoUnit || 0.1) * q * (E.defesa.dependenciaExternaPct > 50 ? 1.15 : 0.95));
      const meses = Math.max(1, Math.round((eq.mesesProd || 6) * Math.log2(1 + q / 10)));
      if (E.tesouro < custo * 0.3) return { sucesso: false, msg: 'Caixa insuficiente para a entrada (30% de R$ ' + custo + ' bi).' };
      E.tesouro = r1(E.tesouro - custo * 0.3);
      E.producaoMilitar.push({ id: 'PM' + E.turno + '_' + equipId, equipId: equipId, nome: eq.nome, quantidade: q, custoTotal: custo, mesesRestantes: meses });
      const ind = (E.defesa.industria || []).filter(i => i.segmento && eq.ramo)[0];
      if (ind) ind.capacidade = clamp(ind.capacidade + 3, 5, 100);
      this.log('DEFESA: encomenda de ' + q + 'x ' + eq.nome + ' (R$ ' + custo + ' bi, ' + meses + ' meses).', 'defesa');
      return { sucesso: true, msg: q + 'x ' + eq.nome + ' encomendados.' };
    },
    lancarMissao(missaoId) {
      const E = window.Estado;
      const m = (DB.missoesMilitares || []).filter(x => x.id === missaoId)[0];
      if (!m) return { sucesso: false, msg: 'Missão não encontrada.' };
      if ((E.missoesAtivas || []).some(x => x.id === missaoId)) return { sucesso: false, msg: 'Missão já em curso.' };
      if (E.defesa.prontidaoGeral < 25) return { sucesso: false, msg: 'Prontidão abaixo de 25% impede novas operações.' };
      E.missoesAtivas.push(Object.assign({ mesesRestantes: null }, cloneProfundo(m)));
      this.log('OPERAÇÃO: "' + m.nome + '" deflagrada com ' + m.efetivo + ' militares.', 'defesa');
      this.recalcularIndicadoresDerivados();
      return { sucesso: true, msg: 'Operação "' + m.nome + '" em curso.' };
    },
    encerrarMissao(missaoId) {
      const E = window.Estado;
      const antes = (E.missoesAtivas || []).length;
      E.missoesAtivas = (E.missoesAtivas || []).filter(m => m.id !== missaoId);
      if (E.missoesAtivas.length === antes) return { sucesso: false, msg: 'Missão não encontrada.' };
      this.log('OPERAÇÃO ENCERRADA: efetivo recolhido aos quartéis.', 'defesa');
      return { sucesso: true, msg: 'Missão encerrada.' };
    },
    executarAcaoSeguranca(acaoId) {
      const E = window.Estado;
      const a = (DB.acoesSeguranca || []).filter(x => x.id === acaoId)[0];
      if (!a) return { sucesso: false, msg: 'Ação não encontrada.' };
      if (a.custoCP && E.capitalPolitico < a.custoCP) return { sucesso: false, msg: 'Capital Político insuficiente (' + a.custoCP + ' CP).' };
      if (a.custoCaixa && E.tesouro < a.custoCaixa) return { sucesso: false, msg: 'Caixa insuficiente (R$ ' + a.custoCaixa + ' bi).' };
      if (a.custoIntel && E.inteligencia < a.custoIntel) return { sucesso: false, msg: 'Recursos de inteligência insuficientes.' };
      if (a.requerLei && E.leisAtivas.indexOf('lei_' + acaoId) === -1 && E.capitalPolitico < 20) {
        // exige articulação pesada
      }
      if (a.custoCP) { E.capitalPolitico -= a.custoCP; E._cpGastoMes = (E._cpGastoMes || 0) + a.custoCP; }
      if (a.custoCaixa) E.tesouro = r1(E.tesouro - a.custoCaixa);
      if (a.custoIntel) E.inteligencia = clamp(E.inteligencia - a.custoIntel, 0, 200);
      this.aplicarEfeitos(a.efeitos || {}, 'seguranca:' + acaoId);
      if (a.requerLei) {
        this.log('SEGURANÇA: "' + a.nome + '" encaminhada — depende de aprovação legislativa.', 'defesa');
      } else {
        this.log('SEGURANÇA: "' + a.nome + '" executada.', 'defesa');
      }
      this.recalcularIndicadoresDerivados();
      return { sucesso: true, msg: a.nome + ': ' + (a.desc || 'ação executada') };
    },
    executarPrograma(progId) {
      const E = window.Estado;
      const p = (DB.programasSociais || []).filter(x => x.id === progId)[0];
      if (!p) return { sucesso: false, msg: 'Programa não encontrado.' };
      if ((E.programasAtivos || []).some(x => x.id === progId)) return { sucesso: false, msg: 'Programa já em execução.' };
      E.programasAtivos = E.programasAtivos || [];
      E.programasAtivos.push(cloneProfundo(p));
      this.aplicarEfeitosEscala(p.efeitos || {}, 0.5, 'programa:' + progId);
      this.log('PROGRAMA SOCIAL: "' + p.nome + '" instituído (custo mensal de R$ ' + p.custoMensal + ' bi).', 'social');
      this.recalcularIndicadoresDerivados();
      return { sucesso: true, msg: p.nome + ' em execução.' };
    },
    encerrarPrograma(progId) {
      const E = window.Estado;
      const p = (E.programasAtivos || []).filter(x => x.id === progId)[0];
      if (!p) return { sucesso: false, msg: 'Programa não está ativo.' };
      E.programasAtivos = E.programasAtivos.filter(x => x.id !== progId);
      chaves(E.populacao).forEach(k => { if (k === 'informais' || k === 'ruralistas') E.populacao[k].satisfacao = clamp(E.populacao[k].satisfacao - 8, 0, 100); });
      this.log('PROGRAMA ENCERRADO: "' + p.nome + '" — forte reação negativa da base social.', 'social');
      this.recalcularIndicadoresDerivados();
      return { sucesso: true, msg: p.nome + ' encerrado.' };
    },
    executarCampanha(campId) {
      const E = window.Estado;
      const c = (DB.campanhasComunicacao || []).filter(x => x.id === campId)[0];
      if (!c) return { sucesso: false, msg: 'Campanha não encontrada.' };
      if (c.custoCP && E.capitalPolitico < c.custoCP) return { sucesso: false, msg: 'Capital Político insuficiente (' + c.custoCP + ' CP).' };
      if (c.custoCaixa && E.tesouro < c.custoCaixa) return { sucesso: false, msg: 'Caixa insuficiente.' };
      if (c.custoCP) { E.capitalPolitico -= c.custoCP; E._cpGastoMes = (E._cpGastoMes || 0) + c.custoCP; }
      if (c.custoCaixa) E.tesouro = r1(E.tesouro - c.custoCaixa);
      this.aplicarEfeitos(c.efeitos || {}, 'campanha:' + campId);
      if (c.id === 'censura') {
        E.indiceDemocratico = clamp(E.indiceDemocratico - 12, 0, 100);
        E.estabilidade = clamp(E.estabilidade - 8, 0, 100);
        this.log('ALERTA INSTITUCIONAL: pressão sobre veículos de comunicação gerou reação do STF e da OAB.', 'crise');
      } else {
        this.log('COMUNICAÇÃO: "' + c.nome + '" executada.', 'politica');
      }
      this.recalcularIndicadoresDerivados();
      return { sucesso: true, msg: c.nome + ' executada.' };
    },

    /* =================================================================
       30) AÇÕES — DIPLOMACIA
    ================================================================= */
    melhorarRelacao(paisId) {
      const E = window.Estado;
      const p = this.pais(paisId);
      if (!p) return { sucesso: false, msg: 'Parceiro não encontrado.' };
      if (E.capitalPolitico < 15) return { sucesso: false, msg: 'Capital Político insuficiente (15 CP).' };
      E.capitalPolitico -= 15;
      E._cpGastoMes = (E._cpGastoMes || 0) + 15;
      const ganho = 10 + (this.getMinistro('mre') ? 4 : 0);
      p.relacao = clamp(p.relacao + ganho, 0, 100);
      this.log('ITAMARATY: cúpula diplomática elevou a relação com ' + p.nome + ' para ' + rInt(p.relacao) + '/100.', 'diplomacia');
      this.recalcularIndicadoresDerivados();
      return { sucesso: true, msg: 'Relação com ' + p.nome + ' subiu para ' + rInt(p.relacao) + '/100.' };
    },
    fazerAcordoComercial(paisId) {
      const E = window.Estado;
      const p = this.pais(paisId);
      if (!p) return { sucesso: false, msg: 'Parceiro não encontrado.' };
      if (p.relacao < 60) return { sucesso: false, msg: 'Relação mínima necessária: 60/100 (atual ' + rInt(p.relacao) + ').' };
      if ((E.acordos || []).some(a => a.pais === p.id && a.tipo === 'livre-comercio')) return { sucesso: false, msg: 'Já existe zona de livre comércio vigente.' };
      const ganhoCaixa = 25 + ((p.poderMilitar ? p.forcaEconomica || 50 : p.forcaEconomica || 50) * 0.25);
      E.tesouro = r1(E.tesouro + ganhoCaixa);
      E.pib *= 1.008;
      p.relacao = clamp(p.relacao - 8, 0, 100);
      E.acordos.push({ pais: p.id, nome: p.nome, tipo: 'livre-comercio', assinatura: E.turno, beneficios: { exportacao: 8 } });
      E.mercadorias.forEach(m => { if (m.importadoPct > 30) m.ofertaBase += 4; });
      this.recalcularIndicadoresDerivados();
      this.log('ACORDO COMERCIAL: tratado assinado com ' + p.nome + ' (+R$ ' + r1(ganhoCaixa) + ' bi e fluxo de insumos).', 'diplomacia');
      return { sucesso: true, msg: 'Tratado comercial assinado com ' + p.nome + '!' };
    },
    assinarAcordo(paisId, tipoId) {
      const E = window.Estado;
      const p = this.pais(paisId);
      const t = (DB.acordosTemplate || []).filter(x => x.id === tipoId)[0];
      if (!p) return { sucesso: false, msg: 'Parceiro não encontrado.' };
      if (!t) return { sucesso: false, msg: 'Tipo de acordo inválido.' };
      if ((p.relacao || 0) < ((t.requisitos || {}).relacaoMin || 0)) return { sucesso: false, msg: 'Relação insuficiente (mínimo ' + (t.requisitos || {}).relacaoMin + ').' };
      if ((E.acordos || []).some(a => a.pais === p.id && a.tipo === tipoId)) return { sucesso: false, msg: 'Acordo já vigente com este país.' };
      if (E.capitalPolitico < (t.custoCP || 15)) return { sucesso: false, msg: 'Capital Político insuficiente (' + (t.custoCP || 15) + ' CP).' };
      E.capitalPolitico -= (t.custoCP || 15);
      E.acordos.push({ pais: p.id, nome: p.nome, tipo: tipoId, titulo: t.nome, assinatura: E.turno, beneficios: t.efeitos || {} });
      this.aplicarEfeitos(t.efeitos || {}, 'acordo:' + tipoId + ':' + p.id);
      p.relacao = clamp(p.relacao + 6, 0, 100);
      this.log('DIPLOMACIA: "' + t.nome + '" firmado com ' + p.nome + '.', 'diplomacia');
      this.recalcularIndicadoresDerivados();
      return { sucesso: true, msg: t.nome + ' assinado com ' + p.nome + '.' };
    },
    imporSancao(paisId) {
      const E = window.Estado;
      const p = this.pais(paisId);
      if (!p) return { sucesso: false, msg: 'País não encontrado.' };
      p.relacao = clamp(p.relacao - 30, 0, 100);
      p.sancoesAtivas = true;
      E.exportacoes = r1(E.exportacoes * 0.97);
      E.reputacao = clamp(E.reputacao + 2, 0, 100);
      E.softPower = clamp(E.softPower - 2, 0, 100);
      this.log('SANÇÕES: medidas restritivas impostas a ' + p.nome + '. Comércio bilateral afetado.', 'diplomacia');
      this.recalcularIndicadoresDerivados();
      return { sucesso: true, msg: 'Sanções impostas a ' + p.nome + '.' };
    },
    romperRelacoes(paisId) {
      const E = window.Estado;
      const p = this.pais(paisId);
      if (!p) return { sucesso: false, msg: 'País não encontrado.' };
      p.relacao = 0; p.rompido = true;
      E.softPower = clamp(E.softPower - 6, 0, 100);
      this.log('RUPTURA DIPLOMÁTICA: relações com ' + p.nome + ' formalmente rompidas.', 'diplomacia');
      return { sucesso: true, msg: 'Relações rompidas com ' + p.nome + '.' };
    },
    iniciarOperacaoAbin(opId) {
      const E = window.Estado;
      const op = (DB.operacoesAbin || []).filter(o => o.id === opId)[0];
      if (!op) return { sucesso: false, msg: 'Operação inválida.' };
      if ((E.operacoesAtivasAbin || []).some(x => x.id === opId)) return { sucesso: false, msg: 'Esta operação já está em curso.' };
      if (E.tesouro < (op.custoCaixa || 0) || E.capitalPolitico < (op.custoCP || 0)) return { sucesso: false, msg: 'Recursos insuficientes (R$ ' + op.custoCaixa + ' bi e ' + op.custoCP + ' CP).' };
      E.tesouro = r1(E.tesouro - (op.custoCaixa || 0));
      E.capitalPolitico -= (op.custoCP || 0);
      E._cpGastoMes = (E._cpGastoMes || 0) + (op.custoCP || 0);
      E.operacoesAtivasAbin.push(Object.assign({}, cloneProfundo(op), { restantes: op.duracao || 3 }));
      this.log('ABIN: Operação "' + op.nome + '" autorizada por ' + (op.duracao || 3) + ' meses.', 'defesa');
      this.recalcularIndicadoresDerivados();
      return { sucesso: true, msg: 'Operação "' + op.nome + '" ativada!' };
    },
    iniciarOperacaoEspionagem(opId, alvoId) {
      const E = window.Estado;
      const op = (DB.operacoesEspionagem || []).filter(o => o.id === opId)[0];
      if (!op) return { sucesso: false, msg: 'Operação inválida.' };
      const alvo = alvoId ? this.pais(alvoId) : null;
      if (alvoId && !alvo) return { sucesso: false, msg: 'País-alvo inválido.' };
      if (E.inteligencia < (op.custoIntel || 5)) return { sucesso: false, msg: 'Recursos de inteligência insuficientes (' + (op.custoIntel || 5) + ' pts).' };
      E.inteligencia -= (op.custoIntel || 5);
      E.operacoesEspionagem.push({
        id: opId, nome: op.nome, alvo: alvoId || 'interno', alvoNome: alvo ? alvo.nome : 'interno',
        mesesRestantes: op.meses || 3, sucessoBase: (op.sucesso || 0.5) + (E.defesa.contraespionagem || 40) / 400,
        riscoExposicao: op.riscoExposicao || 0.2, efeitos: op.efeitos || {}
      });
      this.log('INTELIGÊNCIA: operação "' + op.nome + '" lançada contra ' + (alvo ? alvo.nome : 'alvo interno') + '.', 'defesa');
      return { sucesso: true, msg: 'Operação "' + op.nome + '" em andamento.' };
    },
    declararGuerra(paisId) {
      const E = window.Estado;
      if (!E.regras.guerras) return { sucesso: false, msg: 'Guerras desativadas nas regras desta campanha.' };
      const p = this.pais(paisId);
      if (!p) return { sucesso: false, msg: 'País não encontrado.' };
      if (E.guerra) return { sucesso: false, msg: 'O Brasil já está em guerra.' };
      if (E.congressoApoio < 55) return { sucesso: false, msg: 'Declaração de guerra exige autorização do Congresso (apoio ≥ 55%).' };
      if (E.defesa.prontidaoGeral < 35) return { sucesso: false, msg: 'Prontidão abaixo de 35%: o Alto Comando se recusa.' };
      E.guerra = { nome: 'Guerra contra ' + p.nome, contra: p.id, score: 50, meses: 0, teatro: 'sul_oeste', baixasBR: 0, baixasInimigo: 0, sancoes: E.sancoesSofridas + 2, fadigaInimigo: 1 };
      E.sancoesSofridas += 2;
      E.campanha.guerras++;
      E.softPower = clamp(E.softPower - 14, 0, 100);
      E.reputacao = clamp(E.reputacao - 18, 0, 100);
      E.aprovacao = clamp(E.aprovacao + 6, 3, 98); // efeito-rally
      E.estabilidade = clamp(E.estabilidade - 12, 0, 100);
      p.relacao = 0;
      this.log('GUERRA DECLARADA: o Congresso autorizou o estado de guerra contra ' + p.nome + '. Sanções internacionais imediatas.', 'defesa');
      this.recalcularIndicadoresDerivados();
      this.emitir('soberania:guerra', { guerra: E.guerra });
      return { sucesso: true, msg: 'Estado de guerra decretado contra ' + p.nome + '.' };
    },
    pedirPaz() {
      const E = window.Estado;
      if (!E.guerra) return { sucesso: false, msg: 'Não há guerra em curso.' };
      const g = E.guerra;
      if (g.score > 60) return { sucesso: false, msg: 'Com o placar em ' + rInt(g.score) + '/100, o inimigo recusa negociar.' };
      E.guerra = null;
      E.reputacao = clamp(E.reputacao - 8, 0, 100);
      E.estabilidade = clamp(E.estabilidade + 8, 0, 100);
      this.log('ARMISTÍCIO: cessar-fogo assinado após ' + g.meses + ' meses de conflito.', 'diplomacia');
      return { sucesso: true, msg: 'Cessar-fogo assinado.' };
    },

    /* =================================================================
       31) AÇÕES — UF / ESTADOS
    ================================================================= */
    acaoUF(uf, acao) {
      const E = window.Estado;
      const est = this.estadoPorUF(uf);
      if (!est) return { sucesso: false, msg: 'UF não encontrada.' };
      const rotulo = est.nome + ' (' + est.uf + ')';
      switch (acao) {
        case 'visita': {
          if (E.capitalPolitico < 5) return { sucesso: false, msg: 'São necessários 5 CP.' };
          E.capitalPolitico -= 5;
          est.aprovacaoLocal = clamp(est.aprovacaoLocal + 4, 2, 99);
          est.lealdade = clamp(est.lealdade + 3, 3, 100);
          if (est.governador) est.governador.relacao = clamp(est.governador.relacao + 6, 2, 100);
          this.log('AGENDA: visita presidencial a ' + rotulo + ' elevou a aprovação local.', 'politica');
          break;
        }
        case 'liberar-emenda': {
          const v = 1.5;
          if (E.tesouro < v) return { sucesso: false, msg: 'Caixa insuficiente.' };
          E.tesouro = r1(E.tesouro - v);
          est.lealdade = clamp(est.lealdade + 6, 3, 100);
          est.investimentoFederal = (est.investimentoFederal || 0) + v;
          est.aprovacaoLocal = clamp(est.aprovacaoLocal + 3, 2, 99);
          E.emendasTransparencia = clamp(E.emendasTransparencia - 1, 0, 100);
          this.log('EMENDAS: R$ ' + v + ' bi liberados para ' + rotulo + '.', 'politica');
          break;
        }
        case 'pacto': {
          if (E.capitalPolitico < 10) return { sucesso: false, msg: 'São necessários 10 CP.' };
          E.capitalPolitico -= 10;
          if (est.governador) est.governador.relacao = clamp(est.governador.relacao + 18, 2, 100);
          est.governadorAliado = est.governador ? est.governador.relacao > 60 : false;
          E.congressoApoio = clamp(E.congressoApoio + 1.5, 2, 98);
          this.log('PACTO FEDERATIVO: assinado com o governo de ' + rotulo + '.', 'politica');
          break;
        }
        case 'intervenção': {
          if (E.estabilidade < 45) return { sucesso: false, msg: 'Estabilidade institucional insuficiente para medida extrema.' };
          if (E.capitalPolitico < 30) return { sucesso: false, msg: 'Intervenção federal exige 30 CP.' };
          E.capitalPolitico -= 30;
          est.criminalidade = clamp(est.criminalidade - 22, 3, 99);
          est.aprovacaoLocal = clamp(est.aprovacaoLocal - 12, 2, 99);
          est.governadorAliado = false;
          if (est.governador) est.governador.relacao = clamp(est.governador.relacao - 45, 0, 100);
          E.indiceDemocratico = clamp(E.indiceDemocratico - 10, 0, 100);
          E.estabilidade = clamp(E.estabilidade - 10, 0, 100);
          E.polarizacao = clamp(E.polarizacao + 12, 0, 100);
          this.log('INTERVENÇÃO FEDERAL decretada em ' + rotulo + ' — forte reação institucional e jurídica.', 'crise');
          break;
        }
        case 'forca-nacional': {
          if (E.tesouro < 0.16) return { sucesso: false, msg: 'Caixa insuficiente.' };
          E.tesouro = r1(E.tesouro - 0.16);
          est.criminalidade = clamp(est.criminalidade - 8, 3, 99);
          est.aprovacaoLocal = clamp(est.aprovacaoLocal - 2, 2, 99);
          this.log('FORÇA NACIONAL enviada a ' + rotulo + ' por 90 dias.', 'defesa');
          break;
        }
        case 'operacao': {
          if (E.capitalPolitico < 10) return { sucesso: false, msg: 'São necessários 10 CP.' };
          E.capitalPolitico -= 10;
          est.criminalidade = clamp(est.criminalidade - 12, 3, 99);
          E.faccoes.forEach(f => { if ((f.ufsBase || []).indexOf(est.uf) !== -1) f.forca = clamp(f.forca - 4, 3, 100); });
          if (this.chance(0.25)) { est.aprovacaoLocal = clamp(est.aprovacaoLocal - 5, 2, 99); E.direitosHumanos = clamp((E.direitosHumanos || 60) - 4, 0, 100); this.log('OPERAÇÃO em ' + rotulo + ' terminou com mortes e críticas de entidades.', 'crise'); }
          else this.log('OPERAÇÃO INTEGRADA em ' + rotulo + ' desarticulou células criminosas.', 'defesa');
          break;
        }
        case 'social': {
          if (E.tesouro < 1.0) return { sucesso: false, msg: 'Caixa insuficiente (R$ 1 bi).' };
          E.tesouro = r1(E.tesouro - 1.0);
          est.pobreza = clamp((est.pobreza || 25) - 1.5, 1, 70);
          est.aprovacaoLocal = clamp(est.aprovacaoLocal + 3, 2, 99);
          E.faccoes.forEach(f => { if ((f.ufsBase || []).indexOf(est.uf) !== -1) f.forca = clamp(f.forca - 2, 3, 100); });
          this.log('CHOQUE SOCIAL em ' + rotulo + ': equipamentos públicos e emprego juvenil.', 'social');
          break;
        }
        case 'fronteira': {
          if (E.tesouro < 2) return { sucesso: false, msg: 'Caixa insuficiente (R$ 2 bi).' };
          E.tesouro = r1(E.tesouro - 2);
          est.criminalidade = clamp(est.criminalidade - 6, 3, 99);
          est.controleTerritorial = clamp(est.controleTerritorial + 8, 2, 100);
          this.log('SISFRON expandido em ' + rotulo + ': radares, drones e pelotões de fronteira.', 'defesa');
          break;
        }
        default: return { sucesso: false, msg: 'Ação desconhecida: ' + acao };
      }
      this.faseTopologiaELogistica();
      this.recalcularIndicadoresDerivados();
      return { sucesso: true, msg: 'Ação "' + acao + '" executada em ' + rotulo + '.' };
    },

    /* =================================================================
       32) EVENTOS — RESOLUÇÃO
    ================================================================= */
    resolverEvento(indexOpcao, eventoId) {
      const E = window.Estado;
      let ev = null, origem = null;
      const ativos = E.eventosAtivos || [];
      const pend = E.eventosPendentes || [];
      if (eventoId) {
        let i = ativos.findIndex(x => x.id === eventoId);
        if (i >= 0) { ev = ativos[i]; origem = 'ativos'; ativos.splice(i, 1); }
        else { i = pend.findIndex(x => x.id === eventoId); if (i >= 0) { ev = pend[i]; origem = 'pendentes'; pend.splice(i, 1); } }
      } else {
        if (ativos.length) { ev = ativos.shift(); origem = 'ativos'; }
        else if (pend.length) { ev = pend.shift(); origem = 'pendentes'; }
      }
      if (!ev) return { sucesso: false, msg: 'Nenhum evento pendente.' };

      const op = (ev.opcoes || [])[indexOpcao];
      if (!op) return { sucesso: false, msg: 'Opção inválida.' };

      this.aplicarEfeitos(op.efeito || {}, 'evento:' + ev.id);

      if ((E.eventosOcorridos || []).indexOf(ev.id) === -1) E.eventosOcorridos.push(ev.id);
      E.campanha.crisesSuperadas++;
      E.cooldownEventos[ev.id] = (ev.gatilho && ev.gatilho.cooldown) || 6;

      this.log('DECISÃO (' + ev.titulo + '): ' + op.texto, 'decisao');
      if (op.efeito && op.efeito.fimDeJogo) {
        E.fimDeJogo = { tipo: op.efeito.fimDeJogo, turno: E.turno, data: this.dataExtenso(), motivo: ev.titulo + ' — ' + op.texto };
      }
      this.recalcularIndicadoresDerivados();
      this.emitir('soberania:decisao', { evento: ev, opcao: op });
      return { sucesso: true, msg: 'Decisão registrada.', evento: ev, opcao: op };
    },

    descartarEvento(eventoId) {
      const E = window.Estado;
      E.eventosPendentes = (E.eventosPendentes || []).filter(e => e.id !== eventoId);
      E.eventosAtivos = (E.eventosAtivos || []).filter(e => e.id !== eventoId);
      E.estabilidade = clamp(E.estabilidade - 2, 0, 100);
      return { sucesso: true, msg: 'Assunto arquivado (−2 estabilidade por omissão).' };
    },

    /* =================================================================
       33) CONSULTAS PARA A UI
    ================================================================= */
    resumoUF(uf) {
      const E = window.Estado;
      const est = this.estadoPorUF(uf);
      if (!est) return null;
      const obras = (E.obras.andamento || []).concat(E.obras.fila || []).filter(o => o.uf === uf);
      return {
        uf: est.uf, nome: est.nome, regiao: est.regiao, capital: est.capital,
        populacao: est.populacao, pibBi: r1(est.pibBi * (E.pib / 7600)), idh: est.idh,
        aprovacao: r1(est.aprovacaoLocal), lealdade: r1(est.lealdade),
        acesso: r2(est.acessoMercado / 100), criminalidade: r1(est.criminalidade),
        qualificacao: r1(est.qualificacao), pobreza: r1(est.pobreza || 20),
        energia: { prod: est.energiaProd, cons: est.energiaCons, status: est.balancoEnergia >= 100 ? 'SUPERAVIT' : est.balancoEnergia >= 85 ? 'EQUILÍBRIO' : 'DEFICIT', balanco: est.balancoEnergia },
        governador: est.governador, governadorAliado: !!est.governadorAliado,
        deputados: est.deputados, senadores: est.senadores,
        provincias: (est.provincias || []).map(p => ({ id: p.id, nome: p.nome, pop: p.pop, terreno: p.terreno, infra: r1(p.infra), slotsCivis: p.slotsCivis, slotsMilit: p.slotsMilit, recursos: p.recursos })),
        mods: (est.mods || []).map(id => Object.assign({ id: id }, DB.modificadoresUF[id] || { nome: id, tipo: 'neu', desc: '', efeitos: {} })),
        obras: obras.map(o => ({ id: o.id, nome: o.nome, progresso: rInt(o.progresso), mesesRestantes: Math.max(0, o.mesesTotal - (o.mesesDecorridos || 0)), custo: o.custoTotal })),
        homicidios100mil: r1((est.homicidios100mil || 20) * (0.7 + E.homicidios100mil / 60)),
        faccoes: (E.faccoes || []).filter(f => (f.ufsBase || []).indexOf(est.uf) !== -1).map(f => ({ id: f.id, nome: f.nome, sigla: f.sigla, forca: rInt(f.forca) })),
        controleTerritorial: rInt(est.controleTerritorial || 60)
      };
    },

    listaConstrucoesDisponiveis(idProvincia) {
      const E = window.Estado;
      const alvo = this.provinciaPorId(idProvincia);
      if (!alvo) return [];
      return (DB.construcoes || []).map(c => {
        const liberada = !c.reqTech || E.tecnologiasDesbloqueadas.indexOf(c.reqTech) !== -1;
        const terrenoOk = !c.reqTerreno || c.reqTerreno.indexOf(alvo.provincia.terreno) !== -1;
        const slotKey = c.slot === 'militar' ? 'slotsMilit' : 'slotsCivis';
        const slotOk = (alvo.provincia[slotKey] || 0) > 0;
        const modTerreno = (DB.terrenos[alvo.provincia.terreno] || { custoObra: 1 }).custoObra;
        const minInfra = this.getMinistro('infra');
        const modMin = minInfra ? clamp(1.12 - minInfra.competencia * 0.0035, 0.78, 1.15) : 1;
        const custo = r1(Math.max(0.4, c.custo * modTerreno * modMin * clamp(this.precoMerc('aco_cimento') / 100, 0.8, 1.6)));
        return { id: c.id, nome: c.nome, icon: c.icon, custo: custo, meses: c.meses, slot: c.slot, desc: c.desc, liberada: liberada, terrenoOk: terrenoOk, slotOk: slotOk, reqTech: c.reqTech, efeitos: c.efeitos };
      });
    },

    pautaDisponivel() {
      const E = window.Estado;
      return (DB.leis || []).map(l => ({
        id: l.id, nome: l.nome, tipo: l.tipo, quorum: l.quorum, custoCP: l.custoCP,
        eixoEcon: l.eixoEcon, eixoSoc: l.eixoSoc, desc: l.desc, comissao: l.comissao, meses: l.meses || 4,
        impactoGrupos: l.impactoGrupos || {},
        vigente: E.leisAtivas.indexOf(l.id) !== -1,
        tramitando: (E.leisTramitando || []).some(t => t.id === l.id),
        rejeitada: (E.leisRejeitadas || []).indexOf(l.id) !== -1,
        apoioEstimado: r1((this.simularVotoLei(l.id, 0) || { pctSim: 0 }).pctSim * 100)
      }));
    },

    arvoreFocos() {
      const E = window.Estado;
      return (DB.focosNacionais || []).map(f => ({
        id: f.id, nome: f.nome, ramo: f.ramo, ramoSlug: (DB.SB_DATA && DB.SB_DATA.ramoSlug) ? DB.SB_DATA.ramoSlug(f.ramo) : String(f.ramo || '').toLowerCase(),
        custoCP: f.custoCP, tempo: f.tempo, req: f.req || [], desc: f.desc, efeito: f.efeito || {},
        concluido: E.focosConcluidos.indexOf(f.id) !== -1,
        ativo: E.focoAtual === f.id,
        disponivel: (f.req || []).every(r => E.focosConcluidos.indexOf(r) !== -1 || E.tecnologiasDesbloqueadas.indexOf(r) !== -1) && E.focosConcluidos.indexOf(f.id) === -1,
        progresso: E.focoAtual === f.id ? rInt(((f.tempo - E.turnosFocoRestantes) / Math.max(1, f.tempo)) * 100) : 0
      }));
    },

    arvoreTecnologias() {
      const E = window.Estado;
      return (DB.tecnologias || []).map(t => ({
        id: t.id, nome: t.nome, categoria: t.categoria, custo: t.custo, desc: t.desc, req: t.req || [],
        pesquisada: E.tecnologiasDesbloqueadas.indexOf(t.id) !== -1,
        emPesquisa: (E.pesquisasAtivas || []).some(p => p.id === t.id),
        disponivel: (t.req || []).every(r => E.tecnologiasDesbloqueadas.indexOf(r) !== -1) && E.tecnologiasDesbloqueadas.indexOf(t.id) === -1,
        progresso: (function () { const p = (E.pesquisasAtivas || []).filter(x => x.id === t.id)[0]; return p ? rInt((p.progresso / Math.max(1, t.custo)) * 100) : 0; })()
      }));
    },

    listaEventosPendentes() {
      const E = window.Estado;
      return (E.eventosAtivos || []).concat(E.eventosPendentes || []).map(ev => ({
        id: ev.id, titulo: ev.titulo, desc: ev.desc, categoria: ev.categoria || 'crise',
        severidade: ev.severidade || 'atencao', pausarJogo: !!ev.pausarJogo,
        opcoes: (ev.opcoes || []).map((o, i) => ({ indice: i, texto: o.texto, efeitos: o.efeito || {} }))
      }));
    },

    modificadoresAtivos() {
      const E = window.Estado;
      const lista = (E.modificadores || []).map(m => ({ id: m.id, nome: m.nome, origem: m.origem || '—', turnos: m.turnosRestantes, efeitos: m.efeitos || {} }));
      (E.programasAtivos || []).forEach(p => lista.push({ id: 'prog_' + p.id, nome: p.nome, origem: 'programa social', turnos: -1, efeitos: p.efeitos || {} }));
      (E.missoesAtivas || []).forEach(m => lista.push({ id: 'miss_' + m.id, nome: m.nome, origem: 'missão militar', turnos: m.mesesRestantes, efeitos: m.efeitos || {} }));
      (E.operacoesAtivasAbin || []).forEach(o => lista.push({ id: 'abin_' + o.id, nome: o.nome, origem: 'ABIN', turnos: o.restantes, efeitos: o.efeitos || {} }));
      (E.acordos || []).forEach(a => lista.push({ id: 'acordo_' + a.pais + '_' + a.tipo, nome: (a.titulo || a.tipo) + ' — ' + a.nome, origem: 'diplomacia', turnos: -1, efeitos: a.beneficios || {} }));
      return lista;
    },

    resumoCampanha() {
      const E = window.Estado;
      return {
        turno: E.turno, mes: E.mes, ano: E.ano, data: this.dataExtenso(), fase: E.fase,
        presidente: E.presidente, partido: E.partido, cenario: E.cenario, dificuldade: E.dificuldade, seed: E.seed,
        campanha: cloneProfundo(E.campanha), conquistas: (E.conquistas || []).slice(),
        vitorias: (E.vitorias || []).slice(), fimDeJogo: E.fimDeJogo,
        leis: E.leisAtivas.length, focos: E.focosConcluidos.length, techs: E.tecnologiasDesbloqueadas.length
      };
    },

    /* =================================================================
       34) PERSISTÊNCIA
    ================================================================= */
    salvar(silencioso) {
      const E = window.Estado;
      try {
        const payload = {
          chave: 'SOBERANIA2026', versaoSave: 3, versaoMotor: this.VERSAO,
          data: this.dataExtenso(), salvoEm: new Date().toISOString(),
          estado: E
        };
        localStorage.setItem(this.SAVE_KEY, JSON.stringify(payload));
        E.ultimoSave = new Date().toISOString();
        if (!silencioso) this.log('SALVO: progresso do mandato gravado neste navegador.', 'info');
        return true;
      } catch (e) {
        if (!silencioso) this.log('ERRO AO SALVAR: ' + (e && e.message ? e.message : 'armazenamento indisponível'), 'crise');
        return false;
      }
    },

    carregar() {
      try {
        const raw = localStorage.getItem(this.SAVE_KEY);
        if (!raw) return false;
        const payload = JSON.parse(raw);
        const dados = payload && payload.estado ? payload.estado : payload;
        if (!dados || typeof dados !== 'object') return false;
        const migrado = this.migrar(dados);
        Object.assign(window.Estado, novoEstado(), migrado);
        // reconstrói o que não é serializável
        window.Estado.mercadorias = (window.Estado.mercadorias || []).map(m => Object.assign({}, m));
        this.recalcularIndicadoresDerivados();
        this.log('SAVE CARREGADO: mandato restaurado em ' + this.dataExtenso() + ' (turno ' + window.Estado.turno + ').', 'info');
        this.emitir('soberania:carregado', { estado: window.Estado });
        return true;
      } catch (e) { return false; }
    },

    /** Migração de saves antigos (v1/v2) para o schema v3 */
    migrar(d) {
      const out = cloneProfundo(d);
      if (!out.versao || out.versao < 3) {
        out.versao = 3;
        out.historico = out.historico || { pib: [], inflacao: [], desemprego: [], divida: [], cambio: [], aprovacao: [], caixa: [], selic: [], riscoPais: [], crescimento: [], apoioCongresso: [], prontidao: [] };
        out.campanha = out.campanha || { turnos: 0, leisAprovadas: 0, leisTravadas: 0, crisesSuperadas: 0, focosConcluidos: 0, obrasEntregues: 0, escandalos: 0, guerras: 0, conquistas: 0 };
        out.obras = out.obras || { fila: [], andamento: [], concluidas: [] };
        out.conquistas = out.conquistas || [];
        out.vitorias = out.vitorias || [];
        out.cooldownEventos = out.cooldownEventos || {};
        out.eventosPendentes = out.eventosPendentes || [];
        out.eventosOcorridos = out.eventosOcorridos || [];
        out.megaprojetos = out.megaprojetos || [];
        out.pesquisasAtivas = out.pesquisasAtivas || [];
        out.programasAtivos = out.programasAtivos || [];
        out.acordos = out.acordos || [];
        out.modificadores = out.modificadores || [];
        out.dividaPibPct = out.dividaPibPct || r1((out.divida / Math.max(1, out.pib)) * 100);
        // logs em string -> objetos
        if (out.logs && out.logs.length && typeof out.logs[0] === 'string') {
          out.logs = out.logs.map((t, i) => ({ turno: out.turno || 1, mes: out.mes || 1, ano: out.ano || 2026, data: '', texto: t, categoria: 'geral', id: 'mig_' + i }));
        }
        // mercadorias: garante campos novos
        (out.mercadorias || []).forEach(m => { if (m.saldo == null) m.saldo = r1((m.oferta || 0) - (m.demanda || 0)); });
        // estados: garante campos novos
        (out.estados || []).forEach(e => {
          if (e.aprovacaoLocal == null) e.aprovacaoLocal = e.lealdade || 50;
          if (e.controleTerritorial == null) e.controleTerritorial = clamp(100 - (e.criminalidade || 40), 5, 100);
          (e.provincias || []).forEach(p => { if (!p.obras) p.obras = []; });
        });
      }
      return out;
    },

    exportar() {
      try {
        const payload = { chave: 'SOBERANIA2026', versaoSave: 3, exportadoEm: new Date().toISOString(), estado: window.Estado };
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'soberania2026-turno' + window.Estado.turno + '.json';
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 3000);
        return true;
      } catch (e) { return false; }
    },

    importar(textoJson) {
      try {
        const payload = JSON.parse(textoJson);
        const dados = payload && payload.estado ? payload.estado : payload;
        if (!dados || !dados.turno) return false;
        Object.assign(window.Estado, novoEstado(), this.migrar(dados));
        this.recalcularIndicadoresDerivados();
        this.salvar(true);
        this.emitir('soberania:carregado', { estado: window.Estado });
        return true;
      } catch (e) { return false; }
    },

    haSave() {
      try { return !!localStorage.getItem(this.SAVE_KEY); } catch (e) { return false; }
    },
    infoSave() {
      try {
        const raw = localStorage.getItem(this.SAVE_KEY);
        if (!raw) return null;
        const p = JSON.parse(raw);
        const e = p.estado || p;
        return { data: p.data || '', salvoEm: p.salvoEm || '', turno: e.turno, ano: e.ano, presidente: (e.presidente || {}).nome, bytes: raw.length };
      } catch (err) { return null; }
    },
    resetar() {
      try { localStorage.removeItem(this.SAVE_KEY); } catch (e) {}
      window.Estado = novoEstado();
    },

    /* =================================================================
       35) DIAGNÓSTICO / AUTO-TESTE
    ================================================================= */
    diagnosticar() {
      const E = window.Estado;
      const problemas = [];
      if (!DB.ok) problemas.push('dados.js não carregado — motor operando com fallback mínimo.');
      if (!E.estados || E.estados.length !== 27) problemas.push('Esperado 27 UFs no estado, encontrado ' + ((E.estados || []).length));
      if (!E.mercadorias || !E.mercadorias.length) problemas.push('Cadeias produtivas vazias.');
      const dep = soma((E.congresso && E.congresso.partidos) || [], p => p.deputados || 0);
      if (dep && dep !== (E.congresso.deputados || 513)) problemas.push('Câmara não fecha 513 cadeiras (soma ' + dep + ').');
      const sen = soma((E.congresso && E.congresso.partidos) || [], p => p.senadores || 0);
      if (sen && sen !== (E.congresso.senadores || 81)) problemas.push('Senado não fecha 81 cadeiras (soma ' + sen + ').');
      if (!isFinite(E.pib) || E.pib <= 0) problemas.push('PIB inválido: ' + E.pib);
      if (!isFinite(E.tesouro)) problemas.push('Caixa inválido: ' + E.tesouro);
      if (!isFinite(E.aprovacao)) problemas.push('Aprovação inválida: ' + E.aprovacao);
      return { ok: problemas.length === 0, problemas: problemas };
    },

    /** Simula N turnos sem tocar na UI — útil para balanceamento */
    simularLote(n) {
      const resumo = [];
      for (let i = 0; i < (n || 12); i++) {
        if (window.Estado.fimDeJogo) break;
        this.avancarTurno();
        const E = window.Estado;
        resumo.push({ turno: E.turno, pib: rInt(E.pib), infl: r1(E.inflacao), desp: r1(E.desemprego), caixa: r1(E.tesouro), div: r1(E.dividaPibPct), apr: r1(E.aprovacao), cong: r1(E.congressoApoio), pronto: rInt(E.defesa.prontidaoGeral) });
      }
      return resumo;
    }
  };

  /* ===================================================================
     36) EXPORTAÇÃO E HOOKS GLOBAIS
  =================================================================== */
  window.Motor = Motor;
  window.SOBERANIA_MOTOR = true;
  window.SOBERANIA_DB_REF = DB;

  /**
   * Hooks consumidos pelo index.html (script inline) e pelo ui.js.
   * Definidos aqui como DEFAULTS: se ui.js definir a mesma função depois,
   * ele sobrescreve e passa a controlar a renderização.
   */
  if (typeof window.SB_iniciarCampanha !== 'function') {
    window.SB_iniciarCampanha = function (perfil) {
      Motor.iniciar(perfil);
      document.dispatchEvent(new CustomEvent('soberania:nova-campanha', { detail: { estado: window.Estado } }));
      return window.Estado;
    };
  }
  if (typeof window.SB_avancarTurno !== 'function') {
    window.SB_avancarTurno = function () { return Motor.avancarTurno(); };
  }
  if (typeof window.SB_salvar !== 'function') {
    window.SB_salvar = function () { return Motor.salvar(false); };
  }
  if (typeof window.SB_carregarSave !== 'function') {
    window.SB_carregarSave = function () { return Motor.carregar(); };
  }
  if (typeof window.SB_inspecionarMetrica !== 'function') {
    window.SB_inspecionarMetrica = function (metrica) {
      const mapa = window.Estado.causalMap || {};
      const dados = mapa[metrica] || null;
      document.dispatchEvent(new CustomEvent('soberania:inspecionar', { detail: { metrica: metrica, dados: dados } }));
      return dados;
    };
  }
  if (typeof window.SB_setSpeed !== 'function') {
    window.SB_setSpeed = function (modo) {
      window.Estado.velocidade = modo;
      document.dispatchEvent(new CustomEvent('soberania:velocidade', { detail: { modo: modo } }));
      return modo;
    };
  }
  if (typeof window.SB_selecionarUF !== 'function') {
    window.SB_selecionarUF = function (uf) {
      const dados = Motor.resumoUF(uf);
      document.dispatchEvent(new CustomEvent('soberania:uf', { detail: { uf: uf, dados: dados } }));
      return dados;
    };
  }
  if (typeof window.SB_renderModifiers !== 'function') {
    window.SB_renderModifiers = function () {
      const lista = Motor.modificadoresAtivos();
      if (!lista.length) return '<p class="muted">Nenhum modificador ativo.</p>';
      return '<ul class="mod-list mod-list--col">' + lista.map(m =>
        '<li class="mod-pill mod-pill--neu" title="' + String(m.origem).replace(/"/g, '') + '">' + String(m.nome).replace(/</g, '&lt;') + (m.turnos > 0 ? ' (' + m.turnos + ' meses)' : '') + '</li>'
      ).join('') + '</ul>';
    };
  }

  /* ===================================================================
     37) BOOT — diagnóstico silencioso
  =================================================================== */
  try {
    const diagDB = (window.SB_DATA && window.SB_DATA.validar) ? window.SB_DATA.validar() : { ok: DB.ok, problemas: DB.ok ? [] : ['dados.js ausente'] };
    Motor.diagnosticoInicial = { dados: diagDB, motor: { ok: true, problemas: [] } };
    if (typeof console !== 'undefined') {
      if (console.info) {
        console.info(
          '[SOBERANIA 2026] motor.js v' + Motor.VERSAO + ' pronto ✔  ' +
          DB.estados.length + ' UFs • ' + DB.mercadorias.length + ' cadeias • ' +
          DB.eventos.length + ' eventos • ' + DB.leis.length + ' leis • ' +
          DB.focosNacionais.length + ' focos • ' + DB.tecnologias.length + ' techs • ' +
          DB.partidos.length + ' partidos • ' + DB.candidatosMinistros.length + ' ministros'
        );
      }
      if (!diagDB.ok && console.warn) {
        console.warn('[SOBERANIA 2026] motor.js detectou inconsistências em dados.js:', diagDB.problemas.slice(0, 12));
      }
    }
  } catch (erro) {
    if (typeof console !== 'undefined' && console.error) console.error('[SOBERANIA 2026] falha no boot do motor:', erro);
  }

  /* ===================================================================
     38) API DE BALANCEAMENTO (console)
         Ex.: Motor.debug.novaCampanha(); Motor.debug.simular(48);
    ================================================================= */
  Motor.debug = {
    novaCampanha(cenario, dificuldade) {
      return Motor.iniciar({
        presidente: { nome: 'Saulo Santana', idade: 44, uf: 'BA', formacao: 'economista', traco: 'negociador', vice: 'Marina Albuquerque', genero: 'M', estadoCivil: 'Casado(a)' },
        partido: { sigla: 'PNB', nome: 'Partido Nacional Brasileiro', cor: '#009c3b', cadeiras: 54, senadores: 7 },
        ideologia: { econ: 0, soc: 0, ext: 0 },
        campanha: { cenario: cenario || 'posse2026', dificuldade: dificuldade || 'realista', seed: 'DEBUG-' + Date.now(), ironman: false, guerra: true, impeach: true, desastres: true, eleicoes: true }
      });
    },
    simular(turnos) { return Motor.simularLote(turnos || 12); },
    estado() { return window.Estado; },
    dar(recursos) {
      const E = window.Estado;
      E.tesouro += (recursos && recursos.caixa) || 500;
      E.capitalPolitico += (recursos && recursos.cp) || 200;
      E.pontosPesquisa += (recursos && recursos.pesquisa) || 500;
      E.inteligencia += (recursos && recursos.intel) || 50;
      Motor.recalcularIndicadoresDerivados();
      return { caixa: E.tesouro, cp: E.capitalPolitico, pesquisa: E.pontosPesquisa };
    },
    diagnosticar() { return Motor.diagnosticar(); }
  };

})();
```
