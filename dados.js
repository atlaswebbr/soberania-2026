//// =====================================================================//  SOBERANIA 2026 — BANCO DE DADOS MESTRE
//  v3.0 — "Prime Architecture / Full Doctrine"
// ---------------------------------------------------------------------
//  Este arquivo é 100% DADOS + HELPERS de leitura. Nenhuma regra de
//  simulação vive aqui: o motor.js consome este catálogo e cria um
//  CLONE mutável do estado via SB_DATA.clonarEstadoInicial().
//
//  Contrato com os demais arquivos:
//    • index.html  -> usa os IDs/keys declarados aqui (data-build,
//                     data-programa, data-doc, data-diplo, etc.)
//    • motor.js    -> lê DADOS_BRASIL / SB_DATA e mantém seu próprio
//                     estado clonado (nunca mutar o DB congelado)
//    • ui.js       -> lê rótulos, descrições e cores deste catálogo
//
//  Convenções de unidade:
//    • Valores monetários em R$ BILHÕES (bi), salvo indicação.
//    • População em MILHÕES.
//    • Energia em TWh/mês.
//    • Percentuais em 0–100 (não 0–1), salvo campos "Mult"/"Pct".
// =====================================================================

/* =====================================================================
   0) MICRO-HELPERS INTERNOS (uso exclusivo deste arquivo)
===================================================================== */
const _SBclamp = (v, a, b) => Math.min(b, Math.max(a, v));

/** Congelamento raso proposital: mantém compatibilidade com motores
 *  que já leem objetos aninhados. Para blindagem total use
 *  SB_DATA.blindar(DADOS_BRASIL) após o boot. */
const _SBcongelarRaso = obj => Object.freeze(obj);

/* =====================================================================
   1) CONSTANTES GLOBAIS (anti magic-string)
===================================================================== */
const CONST = Object.freeze({

  TERRENOS: {
    URBANO: "Urbano", LITORAL: "Litoral", CERRADO: "Cerrado", INTERIOR: "Interior",
    VALE: "Vale", AGRESTE: "Agreste", SERTAO: "Sertao", SAVANA: "Savana",
    SERRA: "Serra", PANTANAL: "Pantanal", FLORESTA: "Floresta", SELVA: "Selva"
  },

  CATEGORIAS_MERCADORIA: {
    PRIMARIO: "Primário", BASE: "Base", TRANSFORMACAO: "Transformação",
    ALTA_TECH: "Alta Tecnologia", DEFESA: "Defesa"
  },

  /* ---------------------------------------------------------------- */
  REGIOES: Object.freeze(["Norte", "Nordeste", "Centro-Oeste", "Sudeste", "Sul"]),

  REGIOES_META: Object.freeze({
    "Norte":        { slug: "NORTE",          cor: "#0e7c5a", estados: 7,  pesoPolitico: 0.086 },
    "Nordeste":     { slug: "NORDESTE",       cor: "#c2751a", estados: 9,  pesoPolitico: 0.268 },
    "Centro-Oeste": { slug: "CENTRO-OESTE",   cor: "#8a6d1f", estados: 4,  pesoPolitico: 0.078 },
    "Sudeste":      { slug: "SUDESTE",        cor: "#2b5aa8", estados: 4,  pesoPolitico: 0.421 },
    "Sul":          { slug: "SUL",            cor: "#5b3fa8", estados: 3,  pesoPolitico: 0.144 }
  }),

  /* ---------------------------------------------------------------- */
  ESPECTRO: Object.freeze({
    ESQUERDA: "Esquerda", CENTRO_ESQ: "Centro-esquerda", CENTRO: "Centro",
    CENTRO_DIR: "Centro-direita", DIREITA: "Direita", NACIONALISTA: "Direita nacionalista"
  }),

  ALINHAMENTO: Object.freeze({ GOVERNO: "governo", INDEPENDENTE: "independente", OPOSICAO: "oposicao" }),

  /* ---------------------------------------------------------------- */
  TIPOS_LEI: Object.freeze({
    ORDINARIA: "Ordinária", COMPLEMENTAR: "Complementar", PEC: "PEC",
    MP: "Medida Provisória", DECRETO: "Decreto", RESOLUCAO: "Resolução"
  }),

  QUORUM: Object.freeze({ ORDINARIA: 0.50, COMPLEMENTAR: 0.51, PEC: 0.60, MP: 0.50, DECRETO: 0, RESOLUCAO: 0.50 }),

  /* ---------------------------------------------------------------- */
  RAMOS_FOCO: Object.freeze({
    ECONOMIA: "Economia", SOCIAL: "Social", INFRA: "Infraestrutura",
    DEFESA: "Defesa", DIPLOMACIA: "Diplomacia", TECNOLOGIA: "Tecnologia",
    INSTITUCIONAL: "Institucional"
  }),

  /** Normaliza nomes de ramo para os valores do <select> de index.html */
  RAMO_SLUG: Object.freeze({
    "economia": "economia", "social": "social", "infraestrutura": "infra",
    "infra": "infra", "defesa": "defesa", "diplomacia": "diplomacia",
    "tecnologia": "tecnologia", "institucional": "economia"
  }),

  CATEGORIAS_TECH: Object.freeze([
    "Energia", "Indústria", "Agro", "Defesa", "Digital", "Saúde", "Educação", "Espacial", "Infraestrutura", "Institucional"
  ]),

  /* ---------------------------------------------------------------- */
  CATEGORIAS_EVENTO: Object.freeze({
    ECONOMIA: "economia", POLITICA: "politica", SOCIAL: "social",
    CRISE: "crise", DEFESA: "defesa", DIPLOMACIA: "diplomacia",
    NATURAL: "natural", DECISAO: "decisao", MARCO: "marco"
  }),

  SEVERIDADE: Object.freeze({ INFO: "info", ATENCAO: "atencao", GRAVE: "grave", CRITICA: "critica" }),

  /* ---------------------------------------------------------------- */
  RECURSOS_TIPO: Object.freeze({
    AGRO: "Agropecuária", MINERACAO: "Mineração", ENERGIA: "Energia",
    INDUSTRIA: "Indústria", SERVICOS: "Serviços", LOGISTICA: "Logística",
    CONHECIMENTO: "Conhecimento", PUBLICO: "Setor público", SEGURANCA: "Segurança"
  }),

  /* ---------------------------------------------------------------- */
  STATUS_OBRA: Object.freeze({ FILA: "fila", EM_ANDAMENTO: "andamento", CONCLUIDA: "concluida", PARALISADA: "paralisada", CANCELADA: "cancelada" }),

  STATUS_LEI: Object.freeze({ RASCUNHO: "rascunho", COMISSAO: "comissao", PLENARIO: "plenario", SENADO: "senado", SANCAO: "sancao", VIGENTE: "vigente", REJEITADA: "rejeitada", VETADA: "vetada", JUDICIALIZADA: "judicializada" }),

  /* ---------------------------------------------------------------- */
  TURNOS_MANDATO: 48,
  MES_INICIAL: 1,
  ANO_INICIAL: 2026,
  ELEICOES: Object.freeze({ MUNICIPAL: 33, GERAL: 57 }), // turno aproximado (out/2028 e out/2030)

  LIMITE_CAIXA_NEGATIVO: -400,
  MESES_PARA_CALOTE: 3,
  APROVACAO_REELEICAO_MIN: 45,

  SAVE_VERSION: 3
});

/* =====================================================================
   2) BANCO DE DADOS MESTRE
===================================================================== */
const DADOS_BRASIL = {

  /* ===================================================================
     2.1 — MACROECONOMIA E ORÇAMENTO INICIAL
  ==================================================================== */
  economiaInicial: {
    tesouroNacional: 150.0,
    dividaPublica: 5800.0,
    pib: 7600.0,
    inflacao: 4.5,
    selic: 11.25,
    desemprego: 7.8,
    cambio: 5.50,
    riscoPais: 250,
    reservasInternacionais: 355.0,
    capitalPolitico: 100,
    aprovacao: 55,

    // --- Campos estendidos (v3.0) -----------------------------------
    pibPerCapita: 37400,
    pibCrescimentoAnual: 2.4,
    metaInflacao: 3.0,
    bandaInflacao: 1.5,
    juroReal: 6.5,
    cargaTributaria: 32.4,
    complexidadeTributaria: 74,
    dividaPibPct: 76.3,
    dividaLiquidaPct: 58.1,
    prazoMedioDivida: 4.1,
    prefixadaPct: 22,
    dividaMoedaEstrangeiraPct: 19,
    creditoPibPct: 56,
    inadimplencia: 4.1,
    m2: 4900.0,
    credibilidadeBC: 62,
    expectativasInflacao: 4.9,
    compulsorio: 18,
    intervencaoCambio: 0,
    regimeCambio: "flutuante",
    autonomiaBC: "plena",
    resultadoPrimarioMes: -12.0,
    resultadoNominalMes: -56.0,
    metaPrimarioAnual: -60.0,
    contingenciamentoPct: 0,
    rating: { sp: "BB", moodys: "Ba1", fitch: "BB", outlook: "estável" },
    eci: 0.42,
    exportacoesMes: 28.0,   // US$ bi
    importacoesMes: 22.0,   // US$ bi
    transacoesCorrentes: -1.2,
    pontosPesquisa: 60,
    pesquisaPorMes: 6,
    slotsPesquisa: 3,
    slotsPesquisaMax: 5,
    inteligencia: 20,
    inteligenciaPorMes: 2,
    cpPorMes: 12,
    emendasVolume: 4.2,
    emendasExecucaoPct: 68,
    emendasTransparencia: 46,

    impostos: { consumo: 26, renda: 22, corporativo: 25, importacao: 12 },
    orcamento: { saude: 18.0, educacao: 15.0, infraestrutura: 8.5, defesa: 9.5, seguranca: 5.5, ciencia: 4.0, social: 42.0 }
  },

  /* ===================================================================
     2.2 — CADEIAS PRODUTIVAS (mercadorias)
  ==================================================================== */
  mercadorias: {
    "alimentos": { nome: "Alimentos & Grãos", categoria: CONST.CATEGORIAS_MERCADORIA.PRIMARIO, precoBase: 100, ofertaBase: 130, demandaBase: 100, alpha: 0.9, importadoPct: 5, icon: "🌾", elasticidadeRenda: 0.35, empregoPorUnidade: 0.021, estrategico: true, cadeia: "agro", desc: "Base da segurança alimentar e principal item da pauta exportadora." },
    "minerio_petroleo": { nome: "Minério & Petróleo Bruto", categoria: CONST.CATEGORIAS_MERCADORIA.PRIMARIO, precoBase: 100, ofertaBase: 125, demandaBase: 95, alpha: 0.8, importadoPct: 8, icon: "⛏️", elasticidadeRenda: 0.25, empregoPorUnidade: 0.012, estrategico: true, cadeia: "extrativa", desc: "Gera divisas, mas é volátil e intensivo em capital." },
    "energia": { nome: "Energia Elétrica & Combustíveis", categoria: CONST.CATEGORIAS_MERCADORIA.BASE, precoBase: 100, ofertaBase: 104, demandaBase: 100, alpha: 1.2, importadoPct: 14, icon: "⚡", elasticidadeRenda: 0.60, empregoPorUnidade: 0.008, estrategico: true, cadeia: "energia", desc: "Insumo universal: apagões derrubam toda a economia." },
    "aco_cimento": { nome: "Aço, Cimento & Metalurgia", categoria: CONST.CATEGORIAS_MERCADORIA.BASE, precoBase: 100, ofertaBase: 98, demandaBase: 100, alpha: 1.0, importadoPct: 18, icon: "🏗️", elasticidadeRenda: 0.70, empregoPorUnidade: 0.018, estrategico: true, cadeia: "construcao", desc: "Determina o custo e o ritmo de todas as obras." },
    "quimicos": { nome: "Fertilizantes & Petroquímica", categoria: CONST.CATEGORIAS_MERCADORIA.BASE, precoBase: 100, ofertaBase: 72, demandaBase: 100, alpha: 1.1, importadoPct: 68, icon: "🧪", elasticidadeRenda: 0.55, empregoPorUnidade: 0.014, estrategico: true, cadeia: "quimica", desc: "Maior vulnerabilidade externa do país: 68% importado." },
    "bens_consumo": { nome: "Bens de Consumo & Serviços", categoria: CONST.CATEGORIAS_MERCADORIA.TRANSFORMACAO, precoBase: 100, ofertaBase: 102, demandaBase: 100, alpha: 0.85, importadoPct: 22, icon: "🛒", elasticidadeRenda: 0.95, empregoPorUnidade: 0.032, estrategico: false, cadeia: "consumo", desc: "Termômetro do poder de compra da população." },
    "alta_tech": { nome: "Eletrônicos & Semicondutores", categoria: CONST.CATEGORIAS_MERCADORIA.ALTA_TECH, precoBase: 100, ofertaBase: 55, demandaBase: 100, alpha: 1.15, importadoPct: 78, icon: "🔬", elasticidadeRenda: 1.20, empregoPorUnidade: 0.009, estrategico: true, cadeia: "tecnologia", desc: "Gargalo estrutural: sem chips não há indústria 4.0 nem defesa moderna." },
    "material_belico": { nome: "Munição & Equipamento Bélico", categoria: CONST.CATEGORIAS_MERCADORIA.DEFESA, precoBase: 100, ofertaBase: 85, demandaBase: 90, alpha: 0.95, importadoPct: 35, icon: "🪖", elasticidadeRenda: 0.10, empregoPorUnidade: 0.006, estrategico: true, cadeia: "defesa", desc: "Estoque baixo limita operações prolongadas e dissuasão." }
  },

  /* ===================================================================
     2.3 — MÉTODOS DE PRODUÇÃO
  ==================================================================== */
  metodosProducao: {
    energia: {
      "hidro_termo":      { nome: "Hidrelétrica + Termelétricas", reqTech: null, ofertaMult: 1.0, custoPoluicao: 10, reqQualificacao: 25, desc: "Matriz tradicional vulnerável a estiagens." },
      "solar_eolica":     { nome: "Expansão Solar & Eólica", reqTech: "tech_energia_solar", ofertaMult: 1.28, custoPoluicao: 2, reqQualificacao: 40, desc: "+28% oferta de energia limpa." },
      "hidrogenio_verde": { nome: "Hidrogênio Verde & Smart Grid", reqTech: "tech_smart_grid", ofertaMult: 1.55, custoPoluicao: 0, reqQualificacao: 60, desc: "Autossuficiência energética." },
      "nuclear":          { nome: "Programa Nuclear Civil", reqTech: "tech_nuclear_civil", ofertaMult: 1.42, custoPoluicao: 1, reqQualificacao: 78, desc: "Base firme 24/7, alto custo de capital e longo prazo." }
    },
    industria: {
      "manufatura_padrao": { nome: "Manufatura Convencional", reqTech: null, prodMult: 1.0, empregoMult: 1.0, reqQualificacao: 30, desc: "Alta absorção de mão de obra." },
      "automacao_40":      { nome: "Indústria 4.0 & Robótica", reqTech: "tech_automacao", prodMult: 1.35, empregoMult: 0.82, reqQualificacao: 55, desc: "+35% produção, reduz vagas braçais." },
      "ia_industrial":     { nome: "Fábricas Autônomas com IA", reqTech: "tech_ia", prodMult: 1.70, empregoMult: 0.68, reqQualificacao: 75, desc: "Produtividade máxima." }
    },
    agro: {
      "agro_extensivo": { nome: "Agro Mecanizado Padrão", reqTech: null, prodMult: 1.0, consumoQuimicos: 1.0, reqQualificacao: 20, desc: "Alta dependência de fertilizantes." },
      "agro_precisao":  { nome: "Agricultura de Precisão", reqTech: "tech_bioinsumos", prodMult: 1.30, consumoQuimicos: 0.65, reqQualificacao: 45, desc: "+30% safra e -35% dependência externa." },
      "agro_regenerativo": { nome: "Agro Regenerativo & ILPF", reqTech: "tech_agro_clima", prodMult: 1.44, consumoQuimicos: 0.40, reqQualificacao: 58, desc: "+44% safra, selo verde abre mercados premium." }
    },
    extrativa: {
      "convencional":  { nome: "Lavra Convencional", reqTech: null, prodMult: 1.0, custoPoluicao: 12, reqQualificacao: 28, desc: "Padrão histórico, alto passivo ambiental." },
      "barragem_segura": { nome: "Barragens a Seco + Monitoramento", reqTech: "tech_mineracao_segura", prodMult: 0.94, custoPoluicao: 4, reqQualificacao: 52, desc: "-6% produção, elimina risco de rompimento." }
    },
    servicos: {
      "tradicional":   { nome: "Serviços Tradicionais", reqTech: null, prodMult: 1.0, empregoMult: 1.0, reqQualificacao: 32, desc: "Grande empregador de baixa produtividade." },
      "digitalizado":  { nome: "Serviços Digitalizados", reqTech: "tech_plataformas", prodMult: 1.24, empregoMult: 0.90, reqQualificacao: 55, desc: "+24% produtividade no setor terciário." }
    },
    defesa: {
      "importada":     { nome: "Aquisição Externa", reqTech: null, prodMult: 1.0, dependenciaExterna: 1.0, reqQualificacao: 40, desc: "Rápido, caro e dependente de vontade alheia." },
      "nacional":      { nome: "Base Industrial Nacional", reqTech: "tech_defesa_nacional", prodMult: 0.85, dependenciaExterna: 0.35, reqQualificacao: 62, desc: "Mais lento, gera emprego e autonomia." }
    }
  },

  /* ===================================================================
     2.4 — MODIFICADORES DE TERRENO
  ==================================================================== */
  terrenos: {
    [CONST.TERRENOS.URBANO]:   { custoObra: 1.0,  manutencao: 1.0,  defesa: 1.25, movimento: 0.75, suprimento: 1.30, crescimentoPop: 1.15, riscoDesastre: 1.10, desc: "Alta densidade, mão de obra abundante, logística curta." },
    [CONST.TERRENOS.LITORAL]:  { custoObra: 1.1,  manutencao: 1.05, defesa: 1.10, movimento: 1.00, suprimento: 1.15, crescimentoPop: 1.05, riscoDesastre: 1.25, desc: "Portos e turismo; exposto a ressacas e elevação do mar." },
    [CONST.TERRENOS.CERRADO]:  { custoObra: 1.05, manutencao: 1.0,  defesa: 1.05, movimento: 1.10, suprimento: 1.00, crescimentoPop: 1.02, riscoDesastre: 1.05, desc: "Fronteira agrícola, solo corrigível, boa trafegabilidade." },
    [CONST.TERRENOS.INTERIOR]: { custoObra: 1.05, manutencao: 1.0,  defesa: 1.05, movimento: 1.05, suprimento: 0.95, crescimentoPop: 0.98, riscoDesastre: 0.95, desc: "Equilíbrio entre custo de obra e acesso a mercados." },
    [CONST.TERRENOS.VALE]:     { custoObra: 1.15, manutencao: 1.1,  defesa: 1.20, movimento: 0.85, suprimento: 1.00, crescimentoPop: 1.00, riscoDesastre: 1.45, desc: "Corredor logístico natural, sujeito a deslizamentos." },
    [CONST.TERRENOS.AGRESTE]:  { custoObra: 1.15, manutencao: 1.05, defesa: 1.15, movimento: 0.95, suprimento: 0.85, crescimentoPop: 0.92, riscoDesastre: 1.20, desc: "Transição semiárida, dependente de irrigação." },
    [CONST.TERRENOS.SERTAO]:   { custoObra: 1.25, manutencao: 1.15, defesa: 1.20, movimento: 0.90, suprimento: 0.70, crescimentoPop: 0.80, riscoDesastre: 1.55, desc: "Seca estrutural: obras hídricas têm retorno altíssimo." },
    [CONST.TERRENOS.SAVANA]:   { custoObra: 1.25, manutencao: 1.15, defesa: 1.15, movimento: 1.00, suprimento: 0.85, crescimentoPop: 0.95, riscoDesastre: 1.10, desc: "Cerrado aberto/lavrado, apto a mecanização." },
    [CONST.TERRENOS.SERRA]:    { custoObra: 1.45, manutencao: 1.30, defesa: 1.50, movimento: 0.65, suprimento: 0.80, crescimentoPop: 0.90, riscoDesastre: 1.35, desc: "Vantagem defensiva forte, obras caras." },
    [CONST.TERRENOS.PANTANAL]: { custoObra: 1.65, manutencao: 1.45, defesa: 1.55, movimento: 0.45, suprimento: 0.55, crescimentoPop: 0.70, riscoDesastre: 1.60, desc: "Inundação sazonal; acesso por via aérea e fluvial." },
    [CONST.TERRENOS.FLORESTA]: { custoObra: 1.75, manutencao: 1.50, defesa: 1.75, movimento: 0.40, suprimento: 0.50, crescimentoPop: 0.75, riscoDesastre: 1.20, desc: "Obra cara, vigilância difícil, alto valor ambiental." },
    [CONST.TERRENOS.SELVA]:    { custoObra: 1.90, manutencao: 1.65, defesa: 1.90, movimento: 0.28, suprimento: 0.35, crescimentoPop: 0.60, riscoDesastre: 1.10, desc: "Ambiente extremo: só opera quem tem doutrina de selva." }
  },

  /* ===================================================================
     2.5 — CATÁLOGO DE RECURSOS NATURAIS / VOCAÇÕES
         (chaves usadas em provincias[].recursos)
  ==================================================================== */
  recursosNaturais: {
    agricultura:  { nome: "Agricultura diversificada", tipo: CONST.RECURSOS_TIPO.AGRO, cadeia: "alimentos", estrategico: true,  precoBase: 100, emprego: 0.030 },
    soja:         { nome: "Soja",                     tipo: CONST.RECURSOS_TIPO.AGRO, cadeia: "alimentos", estrategico: true,  precoBase: 105, emprego: 0.010 },
    milho:        { nome: "Milho",                    tipo: CONST.RECURSOS_TIPO.AGRO, cadeia: "alimentos", estrategico: false, precoBase: 95,  emprego: 0.011 },
    algodao:      { nome: "Algodão",                  tipo: CONST.RECURSOS_TIPO.AGRO, cadeia: "bens_consumo", estrategico: false, precoBase: 110, emprego: 0.014 },
    cafe:         { nome: "Café",                     tipo: CONST.RECURSOS_TIPO.AGRO, cadeia: "alimentos", estrategico: false, precoBase: 120, emprego: 0.026 },
    frutas:       { nome: "Fruticultura irrigada",    tipo: CONST.RECURSOS_TIPO.AGRO, cadeia: "alimentos", estrategico: false, precoBase: 115, emprego: 0.042 },
    gado:         { nome: "Pecuária",                 tipo: CONST.RECURSOS_TIPO.AGRO, cadeia: "alimentos", estrategico: true,  precoBase: 98,  emprego: 0.012 },
    pesca:        { nome: "Pesca e aquicultura",      tipo: CONST.RECURSOS_TIPO.AGRO, cadeia: "alimentos", estrategico: false, precoBase: 92,  emprego: 0.035 },
    fumo:         { nome: "Fumo",                     tipo: CONST.RECURSOS_TIPO.AGRO, cadeia: "alimentos", estrategico: false, precoBase: 88,  emprego: 0.030 },
    celulose:     { nome: "Celulose",                 tipo: CONST.RECURSOS_TIPO.AGRO, cadeia: "bens_consumo", estrategico: false, precoBase: 96, emprego: 0.013 },
    madeira:      { nome: "Madeira",                  tipo: CONST.RECURSOS_TIPO.AGRO, cadeia: "bens_consumo", estrategico: false, precoBase: 85, emprego: 0.022, ilegal: true },
    borracha:     { nome: "Látex/Borracha",           tipo: CONST.RECURSOS_TIPO.AGRO, cadeia: "bens_consumo", estrategico: false, precoBase: 78, emprego: 0.028 },
    agroindustria:{ nome: "Agroindústria",            tipo: CONST.RECURSOS_TIPO.INDUSTRIA, cadeia: "alimentos", estrategico: true, precoBase: 118, emprego: 0.026 },
    minerioFerro: { nome: "Minério de ferro",         tipo: CONST.RECURSOS_TIPO.MINERACAO, cadeia: "minerio_petroleo", estrategico: true, precoBase: 102, emprego: 0.008 },
    ferro:        { nome: "Ferro (genérico)",         tipo: CONST.RECURSOS_TIPO.MINERACAO, cadeia: "minerio_petroleo", estrategico: true, precoBase: 100, emprego: 0.008 },
    ouro:         { nome: "Ouro",                     tipo: CONST.RECURSOS_TIPO.MINERACAO, cadeia: "minerio_petroleo", estrategico: true, precoBase: 160, emprego: 0.006, ilegal: true },
    cobre:        { nome: "Cobre",                    tipo: CONST.RECURSOS_TIPO.MINERACAO, cadeia: "alta_tech", estrategico: true, precoBase: 132, emprego: 0.007 },
    manganes:     { nome: "Manganês",                 tipo: CONST.RECURSOS_TIPO.MINERACAO, cadeia: "aco_cimento", estrategico: true, precoBase: 112, emprego: 0.007 },
    fosfato:      { nome: "Fosfato",                  tipo: CONST.RECURSOS_TIPO.MINERACAO, cadeia: "quimicos", estrategico: true, precoBase: 124, emprego: 0.008 },
    niobio:       { nome: "Nióbio",                   tipo: CONST.RECURSOS_TIPO.MINERACAO, cadeia: "aco_cimento", estrategico: true, precoBase: 190, emprego: 0.004 },
    litio:        { nome: "Lítio",                    tipo: CONST.RECURSOS_TIPO.MINERACAO, cadeia: "alta_tech", estrategico: true, precoBase: 210, emprego: 0.005 },
    terrasRaras:  { nome: "Terras raras",             tipo: CONST.RECURSOS_TIPO.MINERACAO, cadeia: "alta_tech", estrategico: true, precoBase: 240, emprego: 0.004 },
    sal:          { nome: "Sal marinho",              tipo: CONST.RECURSOS_TIPO.MINERACAO, cadeia: "alimentos", estrategico: false, precoBase: 70, emprego: 0.016 },
    petroleo:     { nome: "Petróleo",                 tipo: CONST.RECURSOS_TIPO.ENERGIA, cadeia: "minerio_petroleo", estrategico: true, precoBase: 140, emprego: 0.005 },
    gas:          { nome: "Gás natural",              tipo: CONST.RECURSOS_TIPO.ENERGIA, cadeia: "energia", estrategico: true, precoBase: 118, emprego: 0.004 },
    energia:      { nome: "Geração de energia",       tipo: CONST.RECURSOS_TIPO.ENERGIA, cadeia: "energia", estrategico: true, precoBase: 100, emprego: 0.006 },
    industria:    { nome: "Parque industrial",        tipo: CONST.RECURSOS_TIPO.INDUSTRIA, cadeia: "bens_consumo", estrategico: true, precoBase: 122, emprego: 0.040 },
    petroquimica: { nome: "Petroquímica",             tipo: CONST.RECURSOS_TIPO.INDUSTRIA, cadeia: "quimicos", estrategico: true, precoBase: 135, emprego: 0.018 },
    quimica:      { nome: "Química fina",             tipo: CONST.RECURSOS_TIPO.INDUSTRIA, cadeia: "quimicos", estrategico: true, precoBase: 128, emprego: 0.016 },
    metalurgia:   { nome: "Metalurgia",               tipo: CONST.RECURSOS_TIPO.INDUSTRIA, cadeia: "aco_cimento", estrategico: true, precoBase: 126, emprego: 0.022 },
    automotiva:   { nome: "Indústria automotiva",     tipo: CONST.RECURSOS_TIPO.INDUSTRIA, cadeia: "bens_consumo", estrategico: true, precoBase: 145, emprego: 0.024 },
    farmaceutica: { nome: "Indústria farmacêutica",   tipo: CONST.RECURSOS_TIPO.INDUSTRIA, cadeia: "quimicos", estrategico: true, precoBase: 155, emprego: 0.020 },
    textil:       { nome: "Têxtil e vestuário",       tipo: CONST.RECURSOS_TIPO.INDUSTRIA, cadeia: "bens_consumo", estrategico: false, precoBase: 98, emprego: 0.052 },
    aeroespacial: { nome: "Complexo aeroespacial",    tipo: CONST.RECURSOS_TIPO.CONHECIMENTO, cadeia: "alta_tech", estrategico: true, precoBase: 205, emprego: 0.011 },
    tecnologia:   { nome: "Tecnologia e software",    tipo: CONST.RECURSOS_TIPO.CONHECIMENTO, cadeia: "alta_tech", estrategico: true, precoBase: 175, emprego: 0.014 },
    eletronicos:  { nome: "Eletrônicos (ZFM)",        tipo: CONST.RECURSOS_TIPO.INDUSTRIA, cadeia: "alta_tech", estrategico: true, precoBase: 165, emprego: 0.030 },
    financeiro:   { nome: "Centro financeiro",        tipo: CONST.RECURSOS_TIPO.SERVICOS, cadeia: "bens_consumo", estrategico: true, precoBase: 180, emprego: 0.009 },
    servicos:     { nome: "Serviços",                 tipo: CONST.RECURSOS_TIPO.SERVICOS, cadeia: "bens_consumo", estrategico: false, precoBase: 108, emprego: 0.045 },
    turismo:      { nome: "Turismo",                  tipo: CONST.RECURSOS_TIPO.SERVICOS, cadeia: "bens_consumo", estrategico: false, precoBase: 96, emprego: 0.055 },
    logistica:    { nome: "Hub logístico",            tipo: CONST.RECURSOS_TIPO.LOGISTICA, cadeia: "bens_consumo", estrategico: true, precoBase: 112, emprego: 0.020 },
    portos:       { nome: "Complexo portuário",       tipo: CONST.RECURSOS_TIPO.LOGISTICA, cadeia: "bens_consumo", estrategico: true, precoBase: 130, emprego: 0.018 },
    burocracia:   { nome: "Administração federal",    tipo: CONST.RECURSOS_TIPO.PUBLICO, cadeia: null, estrategico: true, precoBase: 0, emprego: 0.010 },
    militar:      { nome: "Complexo militar",         tipo: CONST.RECURSOS_TIPO.SEGURANCA, cadeia: "material_belico", estrategico: true, precoBase: 140, emprego: 0.012 }
  },

  /* ===================================================================
     2.6 — OS 27 ESTADOS E PROVÍNCIAS ESTRATÉGICAS
         (dados demográficos/econômicos de referência, ajustáveis
          pelo cenário escolhido na tela de posse)
  ==================================================================== */
  estados: [
    { uf: "AC", nome: "Acre", regiao: "Norte", lealdade: 48, governadorAliado: false, qualificacao: 34, criminalidade: 58,
      capital: "Rio Branco", populacao: 0.83, pibBi: 20.4, idh: 0.697, deputados: 8, senadores: 3, areaKm2: 164124, municipios: 22,
      aprovacao: 46, acesso: 0.31, homicidios100mil: 34.8, pobreza: 36.4, energiaProd: 0.35, energiaCons: 0.28, setores: { agro: 18, industria: 14, servicos: 68 },
      governador: { nome: "Marcos Aurélio Viana", partido: "PTR", alinhamento: CONST.ALINHAMENTO.INDEPENDENTE, relacao: 52 },
      mods: ["mod_fronteira_tripla", "mod_desmatamento_pressao"],
      provincias: [
        { id: "AC-01", nome: "Rio Branco", pop: 0.4, terreno: CONST.TERRENOS.FLORESTA, recursos: { borracha: 20, madeira: 10 }, infra: 40, slotsCivis: 1, slotsMilit: 1 },
        { id: "AC-02", nome: "Cruzeiro do Sul", pop: 0.1, terreno: CONST.TERRENOS.FLORESTA, recursos: { madeira: 15 }, infra: 25, slotsCivis: 1, slotsMilit: 0 },
        { id: "AC-03", nome: "Sena Madureira", pop: 0.1, terreno: CONST.TERRENOS.FLORESTA, recursos: { borracha: 10 }, infra: 20, slotsCivis: 0, slotsMilit: 1 },
        { id: "AC-04", nome: "Brasiléia/Epitaciolândia", pop: 0.05, terreno: CONST.TERRENOS.FLORESTA, recursos: { madeira: 8, logistica: 12 }, infra: 22, slotsCivis: 1, slotsMilit: 1 }
    ]},
    { uf: "AM", nome: "Amazonas", regiao: "Norte", lealdade: 55, governadorAliado: true, qualificacao: 42, criminalidade: 62,
      capital: "Manaus", populacao: 3.95, pibBi: 127.0, idh: 0.700, deputados: 8, senadores: 3, areaKm2: 1559167, municipios: 62,
      aprovacao: 48, acesso: 0.24, homicidios100mil: 38.1, pobreza: 33.1, energiaProd: 3.10, energiaCons: 1.60, setores: { agro: 6, industria: 34, servicos: 60 },
      governador: { nome: "Wilson Tavares Braga", partido: "CDN", alinhamento: CONST.ALINHAMENTO.GOVERNO, relacao: 66 },
      mods: ["mod_zona_franca", "mod_isolamento_logistico"],
      provincias: [
        { id: "AM-01", nome: "Manaus", pop: 2.2, terreno: CONST.TERRENOS.URBANO, recursos: { eletronicos: 50, industria: 30 }, infra: 65, slotsCivis: 3, slotsMilit: 1 },
        { id: "AM-02", nome: "Parintins", pop: 0.2, terreno: CONST.TERRENOS.FLORESTA, recursos: { agricultura: 10, madeira: 20 }, infra: 30, slotsCivis: 1, slotsMilit: 0 },
        { id: "AM-03", nome: "Tefé", pop: 0.1, terreno: CONST.TERRENOS.SELVA, recursos: { madeira: 30, petroleo: 5 }, infra: 25, slotsCivis: 0, slotsMilit: 1 },
        { id: "AM-04", nome: "Itacoatiara", pop: 0.1, terreno: CONST.TERRENOS.FLORESTA, recursos: { soja: 15, madeira: 15 }, infra: 40, slotsCivis: 1, slotsMilit: 0 }
    ]},
    { uf: "RR", nome: "Roraima", regiao: "Norte", lealdade: 45, governadorAliado: false, qualificacao: 38, criminalidade: 54,
      capital: "Boa Vista", populacao: 0.64, pibBi: 17.2, idh: 0.707, deputados: 8, senadores: 3, areaKm2: 224300, municipios: 15,
      aprovacao: 38, acesso: 0.28, homicidios100mil: 32.4, pobreza: 31.8, energiaProd: 0.22, energiaCons: 0.24, setores: { agro: 20, industria: 10, servicos: 70 },
      governador: { nome: "Denise Camargo Melo", partido: "PAT", alinhamento: CONST.ALINHAMENTO.OPOSICAO, relacao: 38 },
      mods: ["mod_crise_migratoria", "mod_garimpo_ilegal", "mod_dependencia_venezuela"],
      provincias: [
        { id: "RR-01", nome: "Boa Vista", pop: 0.4, terreno: CONST.TERRENOS.SAVANA, recursos: { agricultura: 15 }, infra: 45, slotsCivis: 1, slotsMilit: 1 },
        { id: "RR-02", nome: "Rorainópolis", pop: 0.1, terreno: CONST.TERRENOS.FLORESTA, recursos: { madeira: 20 }, infra: 20, slotsCivis: 1, slotsMilit: 0 },
        { id: "RR-03", nome: "Pacaraima", pop: 0.03, terreno: CONST.TERRENOS.SAVANA, recursos: { ouro: 22, logistica: 10 }, infra: 15, slotsCivis: 0, slotsMilit: 2 }
    ]},
    { uf: "RO", nome: "Rondônia", regiao: "Norte", lealdade: 44, governadorAliado: false, qualificacao: 40, criminalidade: 52,
      capital: "Porto Velho", populacao: 1.58, pibBi: 51.0, idh: 0.708, deputados: 8, senadores: 3, areaKm2: 237590, municipios: 52,
      aprovacao: 40, acesso: 0.36, homicidios100mil: 28.9, pobreza: 27.4, energiaProd: 6.80, energiaCons: 0.72, setores: { agro: 30, industria: 16, servicos: 54 },
      governador: { nome: "Cléber Andrade Rocha", partido: "PRF", alinhamento: CONST.ALINHAMENTO.INDEPENDENTE, relacao: 47 },
      mods: ["mod_exportador_energia", "mod_fronteira_seca"],
      provincias: [
        { id: "RO-01", nome: "Porto Velho", pop: 0.5, terreno: CONST.TERRENOS.FLORESTA, recursos: { madeira: 25, energia: 45 }, infra: 50, slotsCivis: 2, slotsMilit: 1 },
        { id: "RO-02", nome: "Ji-Paraná", pop: 0.2, terreno: CONST.TERRENOS.FLORESTA, recursos: { cafe: 20, gado: 30 }, infra: 45, slotsCivis: 1, slotsMilit: 0 },
        { id: "RO-03", nome: "Guajará-Mirim", pop: 0.05, terreno: CONST.TERRENOS.FLORESTA, recursos: { logistica: 14 }, infra: 24, slotsCivis: 1, slotsMilit: 1 }
    ]},
    { uf: "PA", nome: "Pará", regiao: "Norte", lealdade: 54, governadorAliado: true, qualificacao: 37, criminalidade: 64,
      capital: "Belém", populacao: 8.12, pibBi: 234.0, idh: 0.646, deputados: 17, senadores: 3, areaKm2: 1245870, municipios: 144,
      aprovacao: 47, acesso: 0.34, homicidios100mil: 41.6, pobreza: 33.6, energiaProd: 12.40, energiaCons: 3.20, setores: { agro: 18, industria: 24, servicos: 58 },
      governador: { nome: "Helder Moraes Sampaio", partido: "UPS", alinhamento: CONST.ALINHAMENTO.GOVERNO, relacao: 71 },
      mods: ["mod_arco_desmatamento", "mod_polo_mineral", "mod_cop_legado"],
      provincias: [
        { id: "PA-01", nome: "Belém", pop: 2.1, terreno: CONST.TERRENOS.URBANO, recursos: { industria: 20, pesca: 15 }, infra: 60, slotsCivis: 3, slotsMilit: 1 },
        { id: "PA-02", nome: "Parauapebas", pop: 0.3, terreno: CONST.TERRENOS.SELVA, recursos: { ferro: 200, ouro: 50, cobre: 40 }, infra: 55, slotsCivis: 2, slotsMilit: 1 },
        { id: "PA-03", nome: "Santarém", pop: 0.3, terreno: CONST.TERRENOS.FLORESTA, recursos: { soja: 60, madeira: 20 }, infra: 40, slotsCivis: 1, slotsMilit: 1 },
        { id: "PA-04", nome: "Marabá", pop: 0.3, terreno: CONST.TERRENOS.FLORESTA, recursos: { ferro: 100, madeira: 30 }, infra: 45, slotsCivis: 2, slotsMilit: 0 },
        { id: "PA-05", nome: "Barcarena", pop: 0.13, terreno: CONST.TERRENOS.LITORAL, recursos: { portos: 70, metalurgia: 55 }, infra: 58, slotsCivis: 3, slotsMilit: 0 }
    ]},
    { uf: "AP", nome: "Amapá", regiao: "Norte", lealdade: 51, governadorAliado: true, qualificacao: 39, criminalidade: 57,
      capital: "Macapá", populacao: 0.73, pibBi: 21.4, idh: 0.708, deputados: 8, senadores: 3, areaKm2: 142828, municipios: 16,
      aprovacao: 45, acesso: 0.22, homicidios100mil: 45.2, pobreza: 34.9, energiaProd: 0.55, energiaCons: 0.24, setores: { agro: 8, industria: 18, servicos: 74 },
      governador: { nome: "Rui Alberto Bastos", partido: "MOV", alinhamento: CONST.ALINHAMENTO.GOVERNO, relacao: 63 },
      mods: ["mod_fronteira_seca", "mod_isolamento_logistico"],
      provincias: [
        { id: "AP-01", nome: "Macapá", pop: 0.5, terreno: CONST.TERRENOS.FLORESTA, recursos: { pesca: 20, manganes: 30 }, infra: 45, slotsCivis: 1, slotsMilit: 1 },
        { id: "AP-02", nome: "Santana", pop: 0.1, terreno: CONST.TERRENOS.FLORESTA, recursos: { madeira: 15 }, infra: 30, slotsCivis: 1, slotsMilit: 0 },
        { id: "AP-03", nome: "Oiapoque", pop: 0.03, terreno: CONST.TERRENOS.FLORESTA, recursos: { ouro: 14, logistica: 8 }, infra: 18, slotsCivis: 0, slotsMilit: 2 }
    ]},
    { uf: "TO", nome: "Tocantins", regiao: "Norte", lealdade: 50, governadorAliado: false, qualificacao: 41, criminalidade: 44,
      capital: "Palmas", populacao: 1.51, pibBi: 46.0, idh: 0.708, deputados: 8, senadores: 3, areaKm2: 277720, municipios: 139,
      aprovacao: 43, acesso: 0.44, homicidios100mil: 24.1, pobreza: 24.6, energiaProd: 1.90, energiaCons: 0.62, setores: { agro: 26, industria: 16, servicos: 58 },
      governador: { nome: "Wanderlei Nunes Prata", partido: "CDN", alinhamento: CONST.ALINHAMENTO.INDEPENDENTE, relacao: 55 },
      mods: ["mod_corredor_exportacao", "mod_ferrovia_norte_sul"],
      provincias: [
        { id: "TO-01", nome: "Palmas", pop: 0.3, terreno: CONST.TERRENOS.CERRADO, recursos: { soja: 40, gado: 50 }, infra: 60, slotsCivis: 2, slotsMilit: 1 },
        { id: "TO-02", nome: "Araguaína", pop: 0.2, terreno: CONST.TERRENOS.CERRADO, recursos: { gado: 80, agricultura: 20 }, infra: 50, slotsCivis: 1, slotsMilit: 0 },
        { id: "TO-03", nome: "Porto Nacional/Luzimangues", pop: 0.08, terreno: CONST.TERRENOS.CERRADO, recursos: { logistica: 26, soja: 22 }, infra: 44, slotsCivis: 2, slotsMilit: 0 }
    ]},
    { uf: "MA", nome: "Maranhão", regiao: "Nordeste", lealdade: 61, governadorAliado: true, qualificacao: 33, criminalidade: 56,
      capital: "São Luís", populacao: 6.78, pibBi: 125.0, idh: 0.626, deputados: 18, senadores: 3, areaKm2: 331937, municipios: 217,
      aprovacao: 62, acesso: 0.38, homicidios100mil: 30.2, pobreza: 45.1, energiaProd: 2.10, energiaCons: 1.40, setores: { agro: 22, industria: 18, servicos: 60 },
      governador: { nome: "Carlos Eduardo Brandão Dias", partido: "UPS", alinhamento: CONST.ALINHAMENTO.GOVERNO, relacao: 74 },
      mods: ["mod_arco_norte", "mod_baixa_qualificacao"],
      provincias: [
        { id: "MA-01", nome: "São Luís", pop: 1.1, terreno: CONST.TERRENOS.URBANO, recursos: { industria: 20, logistica: 45 }, infra: 55, slotsCivis: 2, slotsMilit: 1 },
        { id: "MA-02", nome: "Imperatriz", pop: 0.4, terreno: CONST.TERRENOS.CERRADO, recursos: { soja: 50, madeira: 20 }, infra: 45, slotsCivis: 1, slotsMilit: 0 },
        { id: "MA-03", nome: "Balsas", pop: 0.2, terreno: CONST.TERRENOS.CERRADO, recursos: { soja: 120, algodao: 40 }, infra: 40, slotsCivis: 2, slotsMilit: 0 }
    ]},
    { uf: "PI", nome: "Piauí", regiao: "Nordeste", lealdade: 63, governadorAliado: true, qualificacao: 35, criminalidade: 46,
      capital: "Teresina", populacao: 3.27, pibBi: 58.0, idh: 0.638, deputados: 10, senadores: 3, areaKm2: 251578, municipios: 224,
      aprovacao: 64, acesso: 0.35, homicidios100mil: 22.4, pobreza: 44.8, energiaProd: 3.40, energiaCons: 0.78, setores: { agro: 20, industria: 12, servicos: 68 },
      governador: { nome: "Rafael Fontes Leal", partido: "PTR", alinhamento: CONST.ALINHAMENTO.GOVERNO, relacao: 78 },
      mods: ["mod_hub_renovaveis", "mod_semi_arido"],
      provincias: [
        { id: "PI-01", nome: "Teresina", pop: 0.8, terreno: CONST.TERRENOS.URBANO, recursos: { industria: 10 }, infra: 55, slotsCivis: 2, slotsMilit: 1 },
        { id: "PI-02", nome: "Parnaíba", pop: 0.2, terreno: CONST.TERRENOS.LITORAL, recursos: { pesca: 15, energia: 35 }, infra: 45, slotsCivis: 1, slotsMilit: 0 },
        { id: "PI-03", nome: "Uruçuí", pop: 0.1, terreno: CONST.TERRENOS.CERRADO, recursos: { soja: 80, algodao: 30 }, infra: 30, slotsCivis: 1, slotsMilit: 0 }
    ]},
    { uf: "CE", nome: "Ceará", regiao: "Nordeste", lealdade: 60, governadorAliado: true, qualificacao: 44, criminalidade: 63,
      capital: "Fortaleza", populacao: 8.79, pibBi: 184.0, idh: 0.682, deputados: 22, senadores: 3, areaKm2: 148894, municipios: 184,
      aprovacao: 63, acesso: 0.52, homicidios100mil: 38.7, pobreza: 38.2, energiaProd: 5.60, energiaCons: 2.30, setores: { agro: 10, industria: 22, servicos: 68 },
      governador: { nome: "Elmano Ferreira Prado", partido: "UPS", alinhamento: CONST.ALINHAMENTO.GOVERNO, relacao: 76 },
      mods: ["mod_hub_hidrogenio", "mod_guerra_faccoes", "mod_seca_recorrente"],
      provincias: [
        { id: "CE-01", nome: "Fortaleza", pop: 2.7, terreno: CONST.TERRENOS.URBANO, recursos: { turismo: 30, industria: 25 }, infra: 65, slotsCivis: 3, slotsMilit: 1 },
        { id: "CE-02", nome: "Caucaia", pop: 0.5, terreno: CONST.TERRENOS.LITORAL, recursos: { industria: 15 }, infra: 50, slotsCivis: 1, slotsMilit: 0 },
        { id: "CE-03", nome: "Juazeiro do Norte", pop: 0.5, terreno: CONST.TERRENOS.SERTAO, recursos: { agricultura: 10, turismo: 10 }, infra: 45, slotsCivis: 1, slotsMilit: 1 },
        { id: "CE-04", nome: "Pecém", pop: 0.1, terreno: CONST.TERRENOS.LITORAL, recursos: { energia: 50, logistica: 60 }, infra: 60, slotsCivis: 2, slotsMilit: 0 }
    ]},
    { uf: "RN", nome: "Rio Grande do Norte", regiao: "Nordeste", lealdade: 58, governadorAliado: true, qualificacao: 42, criminalidade: 59,
      capital: "Natal", populacao: 3.30, pibBi: 79.0, idh: 0.692, deputados: 8, senadores: 3, areaKm2: 52811, municipios: 167,
      aprovacao: 60, acesso: 0.48, homicidios100mil: 32.9, pobreza: 38.9, energiaProd: 4.20, energiaCons: 0.94, setores: { agro: 12, industria: 20, servicos: 68 },
      governador: { nome: "Fátima Rodrigues Alves", partido: "PTR", alinhamento: CONST.ALINHAMENTO.GOVERNO, relacao: 69 },
      mods: ["mod_lider_eolica", "mod_crise_prisional"],
      provincias: [
        { id: "RN-01", nome: "Natal", pop: 0.8, terreno: CONST.TERRENOS.URBANO, recursos: { turismo: 20 }, infra: 60, slotsCivis: 1, slotsMilit: 1 },
        { id: "RN-02", nome: "Mossoró", pop: 0.3, terreno: CONST.TERRENOS.SERTAO, recursos: { petroleo: 40, sal: 30 }, infra: 50, slotsCivis: 2, slotsMilit: 0 },
        { id: "RN-03", nome: "Areia Branca", pop: 0.1, terreno: CONST.TERRENOS.LITORAL, recursos: { energia: 45 }, infra: 40, slotsCivis: 1, slotsMilit: 0 }
    ]},
    { uf: "PB", nome: "Paraíba", regiao: "Nordeste", lealdade: 59, governadorAliado: true, qualificacao: 41, criminalidade: 48,
      capital: "João Pessoa", populacao: 3.97, pibBi: 76.0, idh: 0.698, deputados: 12, senadores: 3, areaKm2: 56585, municipios: 223,
      aprovacao: 61, acesso: 0.47, homicidios100mil: 27.8, pobreza: 40.2, energiaProd: 2.60, energiaCons: 1.02, setores: { agro: 12, industria: 20, servicos: 68 },
      governador: { nome: "João Azevêdo Lins", partido: "MOV", alinhamento: CONST.ALINHAMENTO.GOVERNO, relacao: 72 },
      mods: ["mod_polo_tecnologico", "mod_transposicao_beneficio"],
      provincias: [
        { id: "PB-01", nome: "João Pessoa", pop: 0.8, terreno: CONST.TERRENOS.URBANO, recursos: { turismo: 20 }, infra: 60, slotsCivis: 2, slotsMilit: 1 },
        { id: "PB-02", nome: "Campina Grande", pop: 0.4, terreno: CONST.TERRENOS.AGRESTE, recursos: { industria: 20, tecnologia: 15 }, infra: 55, slotsCivis: 1, slotsMilit: 0 },
        { id: "PB-03", nome: "Patos", pop: 0.1, terreno: CONST.TERRENOS.SERTAO, recursos: { agricultura: 10 }, infra: 35, slotsCivis: 1, slotsMilit: 0 }
    ]},
    { uf: "PE", nome: "Pernambuco", regiao: "Nordeste", lealdade: 58, governadorAliado: false, qualificacao: 43, criminalidade: 65,
      capital: "Recife", populacao: 9.06, pibBi: 243.0, idh: 0.702, deputados: 25, senadores: 3, areaKm2: 98311, municipios: 185,
      aprovacao: 58, acesso: 0.55, homicidios100mil: 38.9, pobreza: 38.4, energiaProd: 3.10, energiaCons: 2.60, setores: { agro: 12, industria: 24, servicos: 64 },
      governador: { nome: "Raquel Campos Lyra", partido: "PRF", alinhamento: CONST.ALINHAMENTO.INDEPENDENTE, relacao: 51 },
      mods: ["mod_polo_petroquimico", "mod_atrativo_portuario"],
      provincias: [
        { id: "PE-01", nome: "Recife", pop: 1.6, terreno: CONST.TERRENOS.URBANO, recursos: { industria: 30, turismo: 20 }, infra: 70, slotsCivis: 3, slotsMilit: 1 },
        { id: "PE-02", nome: "Ipojuca", pop: 0.1, terreno: CONST.TERRENOS.LITORAL, recursos: { petroquimica: 80, logistica: 65 }, infra: 65, slotsCivis: 3, slotsMilit: 0 },
        { id: "PE-03", nome: "Caruaru", pop: 0.3, terreno: CONST.TERRENOS.AGRESTE, recursos: { industria: 20, agricultura: 15 }, infra: 50, slotsCivis: 1, slotsMilit: 1 },
        { id: "PE-04", nome: "Petrolina", pop: 0.3, terreno: CONST.TERRENOS.SERTAO, recursos: { agricultura: 100, frutas: 50 }, infra: 55, slotsCivis: 2, slotsMilit: 0 }
    ]},
    { uf: "AL", nome: "Alagoas", regiao: "Nordeste", lealdade: 56, governadorAliado: true, qualificacao: 35, criminalidade: 57,
      capital: "Maceió", populacao: 3.13, pibBi: 66.0, idh: 0.649, deputados: 9, senadores: 3, areaKm2: 27778, municipios: 102,
      aprovacao: 59, acesso: 0.46, homicidios100mil: 38.4, pobreza: 46.2, energiaProd: 1.90, energiaCons: 0.86, setores: { agro: 16, industria: 20, servicos: 64 },
      governador: { nome: "Paulo Dantas Vieira", partido: "MOV", alinhamento: CONST.ALINHAMENTO.GOVERNO, relacao: 68 },
      mods: ["mod_quimica_verde", "mod_idh_baixo"],
      provincias: [
        { id: "AL-01", nome: "Maceió", pop: 1.0, terreno: CONST.TERRENOS.URBANO, recursos: { turismo: 20, industria: 10 }, infra: 60, slotsCivis: 2, slotsMilit: 1 },
        { id: "AL-02", nome: "Arapiraca", pop: 0.2, terreno: CONST.TERRENOS.AGRESTE, recursos: { fumo: 30, agricultura: 20 }, infra: 45, slotsCivis: 1, slotsMilit: 0 },
        { id: "AL-03", nome: "Marechal Deodoro", pop: 0.1, terreno: CONST.TERRENOS.LITORAL, recursos: { quimica: 40 }, infra: 50, slotsCivis: 1, slotsMilit: 0 }
    ]},
    { uf: "SE", nome: "Sergipe", regiao: "Nordeste", lealdade: 57, governadorAliado: false, qualificacao: 39, criminalidade: 53,
      capital: "Aracaju", populacao: 2.21, pibBi: 50.0, idh: 0.669, deputados: 8, senadores: 3, areaKm2: 21915, municipios: 75,
      aprovacao: 57, acesso: 0.50, homicidios100mil: 34.1, pobreza: 41.7, energiaProd: 1.20, energiaCons: 0.66, setores: { agro: 14, industria: 20, servicos: 66 },
      governador: { nome: "Fábio Mitidieri Souza", partido: "CDN", alinhamento: CONST.ALINHAMENTO.INDEPENDENTE, relacao: 49 },
      mods: ["mod_gas_natural_offshore"],
      provincias: [
        { id: "SE-01", nome: "Aracaju", pop: 0.6, terreno: CONST.TERRENOS.URBANO, recursos: { turismo: 15 }, infra: 60, slotsCivis: 2, slotsMilit: 1 },
        { id: "SE-02", nome: "Nossa Senhora do Socorro", pop: 0.2, terreno: CONST.TERRENOS.LITORAL, recursos: { petroleo: 30, gas: 25 }, infra: 45, slotsCivis: 1, slotsMilit: 0 },
        { id: "SE-03", nome: "Laranjeiras/Barra dos Coqueiros", pop: 0.1, terreno: CONST.TERRENOS.LITORAL, recursos: { energia: 28, portos: 20 }, infra: 48, slotsCivis: 2, slotsMilit: 0 }
    ]},
    { uf: "BA", nome: "Bahia", regiao: "Nordeste", lealdade: 62, governadorAliado: true, qualificacao: 41, criminalidade: 66,
      capital: "Salvador", populacao: 14.14, pibBi: 352.0, idh: 0.683, deputados: 39, senadores: 3, areaKm2: 564733, municipios: 417,
      aprovacao: 66, acesso: 0.51, homicidios100mil: 43.7, pobreza: 39.8, energiaProd: 11.20, energiaCons: 4.10, setores: { agro: 14, industria: 26, servicos: 60 },
      governador: { nome: "Jerônimo Reis Teixeira", partido: "UPS", alinhamento: CONST.ALINHAMENTO.GOVERNO, relacao: 80 },
      mods: ["mod_polo_petroquimico", "mod_lider_eolica", "mod_semi_arido", "mod_alta_criminalidade"],
      provincias: [
        { id: "BA-01", nome: "Salvador", pop: 2.9, terreno: CONST.TERRENOS.URBANO, recursos: { turismo: 40, industria: 20 }, infra: 70, slotsCivis: 4, slotsMilit: 2 },
        { id: "BA-02", nome: "Camaçari", pop: 0.3, terreno: CONST.TERRENOS.LITORAL, recursos: { petroquimica: 150, industria: 80 }, infra: 75, slotsCivis: 4, slotsMilit: 1 },
        { id: "BA-03", nome: "Feira de Santana", pop: 0.6, terreno: CONST.TERRENOS.AGRESTE, recursos: { industria: 40, logistica: 45 }, infra: 62, slotsCivis: 2, slotsMilit: 1 },
        { id: "BA-04", nome: "Barreiras", pop: 0.2, terreno: CONST.TERRENOS.CERRADO, recursos: { soja: 200, algodao: 100 }, infra: 55, slotsCivis: 2, slotsMilit: 0 },
        { id: "BA-05", nome: "Vitória da Conquista", pop: 0.3, terreno: CONST.TERRENOS.SERTAO, recursos: { cafe: 50, gado: 40 }, infra: 50, slotsCivis: 1, slotsMilit: 0 }
    ]},
    { uf: "MT", nome: "Mato Grosso", regiao: "Centro-Oeste", lealdade: 42, governadorAliado: false, qualificacao: 45, criminalidade: 47,
      capital: "Cuiabá", populacao: 3.66, pibBi: 213.0, idh: 0.722, deputados: 8, senadores: 3, areaKm2: 903366, municipios: 141,
      aprovacao: 42, acesso: 0.42, homicidios100mil: 26.4, pobreza: 17.9, energiaProd: 3.20, energiaCons: 1.60, setores: { agro: 34, industria: 16, servicos: 50 },
      governador: { nome: "Mauro Mendes Rocha", partido: "UNB", alinhamento: CONST.ALINHAMENTO.OPOSICAO, relacao: 36 },
      mods: ["mod_campeao_agro", "mod_gargalo_escoamento", "mod_pantanal_risco"],
      provincias: [
        { id: "MT-01", nome: "Cuiabá", pop: 0.6, terreno: CONST.TERRENOS.CERRADO, recursos: { logistica: 30 }, infra: 60, slotsCivis: 2, slotsMilit: 1 },
        { id: "MT-02", nome: "Sorriso", pop: 0.1, terreno: CONST.TERRENOS.CERRADO, recursos: { soja: 300, milho: 150 }, infra: 65, slotsCivis: 3, slotsMilit: 0 },
        { id: "MT-03", nome: "Rondonópolis", pop: 0.2, terreno: CONST.TERRENOS.CERRADO, recursos: { soja: 200, algodao: 100 }, infra: 60, slotsCivis: 2, slotsMilit: 0 },
        { id: "MT-04", nome: "Sinop", pop: 0.1, terreno: CONST.TERRENOS.FLORESTA, recursos: { madeira: 50, soja: 100 }, infra: 50, slotsCivis: 1, slotsMilit: 0 }
    ]},
    { uf: "MS", nome: "Mato Grosso do Sul", regiao: "Centro-Oeste", lealdade: 45, governadorAliado: false, qualificacao: 47, criminalidade: 45,
      capital: "Campo Grande", populacao: 2.76, pibBi: 131.0, idh: 0.729, deputados: 8, senadores: 3, areaKm2: 357145, municipios: 79,
      aprovacao: 45, acesso: 0.49, homicidios100mil: 21.6, pobreza: 19.4, energiaProd: 3.90, energiaCons: 1.20, setores: { agro: 28, industria: 20, servicos: 52 },
      governador: { nome: "Eduardo Riedel Paes", partido: "PRF", alinhamento: CONST.ALINHAMENTO.OPOSICAO, relacao: 44 },
      mods: ["mod_celulose_export", "mod_fronteira_seca", "mod_pantanal_risco"],
      provincias: [
        { id: "MS-01", nome: "Campo Grande", pop: 0.9, terreno: CONST.TERRENOS.CERRADO, recursos: { agricultura: 20, industria: 10 }, infra: 65, slotsCivis: 2, slotsMilit: 1 },
        { id: "MS-02", nome: "Três Lagoas", pop: 0.1, terreno: CONST.TERRENOS.CERRADO, recursos: { celulose: 150, madeira: 50 }, infra: 60, slotsCivis: 3, slotsMilit: 0 },
        { id: "MS-03", nome: "Dourados", pop: 0.2, terreno: CONST.TERRENOS.CERRADO, recursos: { soja: 100, gado: 80 }, infra: 55, slotsCivis: 2, slotsMilit: 0 },
        { id: "MS-04", nome: "Corumbá", pop: 0.1, terreno: CONST.TERRENOS.PANTANAL, recursos: { minerioFerro: 60, manganes: 40 }, infra: 40, slotsCivis: 1, slotsMilit: 1 }
    ]},
    { uf: "GO", nome: "Goiás", regiao: "Centro-Oeste", lealdade: 46, governadorAliado: false, qualificacao: 48, criminalidade: 46,
      capital: "Goiânia", populacao: 7.06, pibBi: 301.0, idh: 0.737, deputados: 17, senadores: 3, areaKm2: 340203, municipios: 246,
      aprovacao: 47, acesso: 0.58, homicidios100mil: 22.8, pobreza: 18.6, energiaProd: 5.10, energiaCons: 2.60, setores: { agro: 22, industria: 26, servicos: 52 },
      governador: { nome: "Ronaldo Caiado Ramos", partido: "UNB", alinhamento: CONST.ALINHAMENTO.OPOSICAO, relacao: 33 },
      mods: ["mod_polo_farmaceutico", "mod_entorno_df"],
      provincias: [
        { id: "GO-01", nome: "Goiânia", pop: 1.5, terreno: CONST.TERRENOS.CERRADO, recursos: { industria: 30, agricultura: 20 }, infra: 70, slotsCivis: 3, slotsMilit: 1 },
        { id: "GO-02", nome: "Anápolis", pop: 0.4, terreno: CONST.TERRENOS.CERRADO, recursos: { farmaceutica: 100, industria: 50 }, infra: 65, slotsCivis: 3, slotsMilit: 1 },
        { id: "GO-03", nome: "Rio Verde", pop: 0.2, terreno: CONST.TERRENOS.CERRADO, recursos: { soja: 250, milho: 100, gado: 80 }, infra: 60, slotsCivis: 2, slotsMilit: 0 },
        { id: "GO-04", nome: "Catalão", pop: 0.1, terreno: CONST.TERRENOS.CERRADO, recursos: { minerioFerro: 80, fosfato: 50 }, infra: 55, slotsCivis: 1, slotsMilit: 0 }
    ]},
    { uf: "DF", nome: "Distrito Federal", regiao: "Centro-Oeste", lealdade: 49, governadorAliado: false, qualificacao: 68, criminalidade: 42,
      capital: "Brasília", populacao: 2.82, pibBi: 281.0, idh: 0.813, deputados: 8, senadores: 3, areaKm2: 5760, municipios: 1,
      aprovacao: 52, acesso: 0.82, homicidios100mil: 16.2, pobreza: 16.8, energiaProd: 0.35, energiaCons: 1.30, setores: { agro: 1, industria: 6, servicos: 93 },
      governador: { nome: "Ibaneis Castro Barros", partido: "MOV", alinhamento: CONST.ALINHAMENTO.INDEPENDENTE, relacao: 58 },
      mods: ["mod_sede_poderes", "mod_dependente_funcionalismo", "mod_alta_qualificacao"],
      provincias: [
        { id: "DF-01", nome: "Plano Piloto", pop: 1.5, terreno: CONST.TERRENOS.URBANO, recursos: { burocracia: 100, servicos: 50 }, infra: 90, slotsCivis: 3, slotsMilit: 2 },
        { id: "DF-02", nome: "Taguatinga", pop: 0.6, terreno: CONST.TERRENOS.URBANO, recursos: { servicos: 20 }, infra: 75, slotsCivis: 1, slotsMilit: 0 },
        { id: "DF-03", nome: "Ceilândia", pop: 0.5, terreno: CONST.TERRENOS.URBANO, recursos: { servicos: 15 }, infra: 65, slotsCivis: 1, slotsMilit: 0 }
    ]},
    { uf: "MG", nome: "Minas Gerais", regiao: "Sudeste", lealdade: 51, governadorAliado: false, qualificacao: 52, criminalidade: 43,
      capital: "Belo Horizonte", populacao: 20.54, pibBi: 858.0, idh: 0.731, deputados: 53, senadores: 3, areaKm2: 586522, municipios: 853,
      aprovacao: 48, acesso: 0.62, homicidios100mil: 17.4, pobreza: 21.4, energiaProd: 18.40, energiaCons: 8.10, setores: { agro: 14, industria: 28, servicos: 58 },
      governador: { nome: "Romeu Zema Novais", partido: "PLR", alinhamento: CONST.ALINHAMENTO.OPOSICAO, relacao: 41 },
      mods: ["mod_polo_minerador", "mod_risco_barragens", "mod_diversidade_economica"],
      provincias: [
        { id: "MG-01", nome: "Belo Horizonte", pop: 2.5, terreno: CONST.TERRENOS.URBANO, recursos: { industria: 50, servicos: 40 }, infra: 75, slotsCivis: 4, slotsMilit: 2 },
        { id: "MG-02", nome: "Betim", pop: 0.4, terreno: CONST.TERRENOS.URBANO, recursos: { automotiva: 150, industria: 80 }, infra: 80, slotsCivis: 4, slotsMilit: 1 },
        { id: "MG-03", nome: "Uberlândia", pop: 0.7, terreno: CONST.TERRENOS.CERRADO, recursos: { logistica: 50, agricultura: 30 }, infra: 70, slotsCivis: 2, slotsMilit: 1 },
        { id: "MG-04", nome: "Itabira", pop: 0.1, terreno: CONST.TERRENOS.SERRA, recursos: { minerioFerro: 300, ouro: 20 }, infra: 60, slotsCivis: 2, slotsMilit: 0 },
        { id: "MG-05", nome: "Juiz de Fora", pop: 0.6, terreno: CONST.TERRENOS.SERRA, recursos: { industria: 30 }, infra: 65, slotsCivis: 2, slotsMilit: 1 }
    ]},
    { uf: "ES", nome: "Espírito Santo", regiao: "Sudeste", lealdade: 50, governadorAliado: true, qualificacao: 51, criminalidade: 49,
      capital: "Vitória", populacao: 3.83, pibBi: 196.0, idh: 0.736, deputados: 10, senadores: 3, areaKm2: 46074, municipios: 78,
      aprovacao: 50, acesso: 0.68, homicidios100mil: 26.1, pobreza: 18.2, energiaProd: 4.80, energiaCons: 2.10, setores: { agro: 10, industria: 34, servicos: 56 },
      governador: { nome: "Renato Casagrande Lima", partido: "PTR", alinhamento: CONST.ALINHAMENTO.GOVERNO, relacao: 73 },
      mods: ["mod_hub_exportador", "mod_polo_pelotizacao"],
      provincias: [
        { id: "ES-01", nome: "Vitória", pop: 0.4, terreno: CONST.TERRENOS.LITORAL, recursos: { logistica: 80, petroleo: 40 }, infra: 75, slotsCivis: 2, slotsMilit: 1 },
        { id: "ES-02", nome: "Serra", pop: 0.5, terreno: CONST.TERRENOS.LITORAL, recursos: { industria: 35 }, infra: 70, slotsCivis: 2, slotsMilit: 0 },
        { id: "ES-03", nome: "Anchieta", pop: 0.1, terreno: CONST.TERRENOS.LITORAL, recursos: { minerioFerro: 100, logistica: 50 }, infra: 65, slotsCivis: 2, slotsMilit: 0 },
        { id: "ES-04", nome: "Linhares", pop: 0.2, terreno: CONST.TERRENOS.LITORAL, recursos: { petroleo: 60, agricultura: 20 }, infra: 55, slotsCivis: 1, slotsMilit: 0 }
    ]},
    { uf: "RJ", nome: "Rio de Janeiro", regiao: "Sudeste", lealdade: 45, governadorAliado: false, qualificacao: 56, criminalidade: 72,
      capital: "Rio de Janeiro", populacao: 16.05, pibBi: 882.0, idh: 0.753, deputados: 46, senadores: 3, areaKm2: 43750, municipios: 92,
      aprovacao: 42, acesso: 0.71, homicidios100mil: 28.3, pobreza: 22.6, energiaProd: 9.60, energiaCons: 9.20, setores: { agro: 1, industria: 26, servicos: 73 },
      governador: { nome: "Cláudio Castro Nunes", partido: "PAT", alinhamento: CONST.ALINHAMENTO.OPOSICAO, relacao: 34 },
      mods: ["mod_pre_sal", "mod_crise_fiscal_estadual", "mod_alta_criminalidade", "mod_guerra_faccoes"],
      provincias: [
        { id: "RJ-01", nome: "Rio de Janeiro", pop: 6.7, terreno: CONST.TERRENOS.URBANO, recursos: { turismo: 60, servicos: 80 }, infra: 80, slotsCivis: 4, slotsMilit: 3 },
        { id: "RJ-02", nome: "Niterói", pop: 0.5, terreno: CONST.TERRENOS.URBANO, recursos: { servicos: 30 }, infra: 80, slotsCivis: 1, slotsMilit: 1 },
        { id: "RJ-03", nome: "Duque de Caxias", pop: 0.9, terreno: CONST.TERRENOS.URBANO, recursos: { petroquimica: 100, industria: 40 }, infra: 60, slotsCivis: 3, slotsMilit: 1 },
        { id: "RJ-04", nome: "Macaé", pop: 0.2, terreno: CONST.TERRENOS.LITORAL, recursos: { petroleo: 400, gas: 200 }, infra: 70, slotsCivis: 3, slotsMilit: 0 },
        { id: "RJ-05", nome: "Resende", pop: 0.1, terreno: CONST.TERRENOS.SERRA, recursos: { automotiva: 50, militar: 60 }, infra: 65, slotsCivis: 2, slotsMilit: 2 }
    ]},
    { uf: "SP", nome: "São Paulo", regiao: "Sudeste", lealdade: 48, governadorAliado: false, qualificacao: 64, criminalidade: 44,
      capital: "São Paulo", populacao: 44.41, pibBi: 2711.0, idh: 0.781, deputados: 70, senadores: 3, areaKm2: 248222, municipios: 645,
      aprovacao: 44, acesso: 0.84, homicidios100mil: 10.6, pobreza: 14.2, energiaProd: 14.20, energiaCons: 26.40, setores: { agro: 6, industria: 26, servicos: 68 },
      governador: { nome: "Tarcísio Bezerra Gomes", partido: "PRF", alinhamento: CONST.ALINHAMENTO.OPOSICAO, relacao: 39 },
      mods: ["mod_motor_economico", "mod_pcc_sede", "mod_deficit_energetico", "mod_polo_pesquisa"],
      provincias: [
        { id: "SP-01", nome: "São Paulo (Capital)", pop: 12.3, terreno: CONST.TERRENOS.URBANO, recursos: { financeiro: 200, servicos: 150, industria: 100 }, infra: 90, slotsCivis: 6, slotsMilit: 3 },
        { id: "SP-02", nome: "Campinas", pop: 1.2, terreno: CONST.TERRENOS.URBANO, recursos: { tecnologia: 120, industria: 80 }, infra: 85, slotsCivis: 4, slotsMilit: 1 },
        { id: "SP-03", nome: "Santos", pop: 0.4, terreno: CONST.TERRENOS.LITORAL, recursos: { logistica: 160, portos: 120 }, infra: 85, slotsCivis: 3, slotsMilit: 1 },
        { id: "SP-04", nome: "São José dos Campos", pop: 0.7, terreno: CONST.TERRENOS.VALE, recursos: { aeroespacial: 150, tecnologia: 100 }, infra: 80, slotsCivis: 4, slotsMilit: 2 },
        { id: "SP-05", nome: "Ribeirão Preto", pop: 0.7, terreno: CONST.TERRENOS.INTERIOR, recursos: { agricultura: 100, industria: 50 }, infra: 75, slotsCivis: 3, slotsMilit: 1 },
        { id: "SP-06", nome: "Sorocaba", pop: 0.7, terreno: CONST.TERRENOS.INTERIOR, recursos: { industria: 80 }, infra: 75, slotsCivis: 3, slotsMilit: 0 },
        { id: "SP-07", nome: "Paulínia/Cubatão", pop: 0.3, terreno: CONST.TERRENOS.URBANO, recursos: { petroquimica: 130, industria: 70 }, infra: 82, slotsCivis: 4, slotsMilit: 0 }
    ]},
    { uf: "PR", nome: "Paraná", regiao: "Sul", lealdade: 44, governadorAliado: false, qualificacao: 57, criminalidade: 41,
      capital: "Curitiba", populacao: 11.44, pibBi: 572.0, idh: 0.754, deputados: 30, senadores: 3, areaKm2: 199305, municipios: 399,
      aprovacao: 40, acesso: 0.74, homicidios100mil: 18.9, pobreza: 13.8, energiaProd: 16.80, energiaCons: 7.40, setores: { agro: 16, industria: 28, servicos: 56 },
      governador: { nome: "Ratinho Massa Junior", partido: "CDN", alinhamento: CONST.ALINHAMENTO.OPOSICAO, relacao: 45 },
      mods: ["mod_itaipu", "mod_cooperativismo_forte", "mod_fronteira_tripla"],
      provincias: [
        { id: "PR-01", nome: "Curitiba", pop: 1.9, terreno: CONST.TERRENOS.URBANO, recursos: { industria: 60, servicos: 40 }, infra: 80, slotsCivis: 4, slotsMilit: 1 },
        { id: "PR-02", nome: "Londrina", pop: 0.6, terreno: CONST.TERRENOS.INTERIOR, recursos: { agricultura: 50, industria: 30 }, infra: 70, slotsCivis: 2, slotsMilit: 0 },
        { id: "PR-03", nome: "Maringá", pop: 0.4, terreno: CONST.TERRENOS.INTERIOR, recursos: { agroindustria: 80 }, infra: 70, slotsCivis: 2, slotsMilit: 0 },
        { id: "PR-04", nome: "Foz do Iguaçu", pop: 0.2, terreno: CONST.TERRENOS.INTERIOR, recursos: { energia: 220, turismo: 50 }, infra: 75, slotsCivis: 2, slotsMilit: 1 },
        { id: "PR-05", nome: "Ponta Grossa", pop: 0.3, terreno: CONST.TERRENOS.INTERIOR, recursos: { madeira: 60, industria: 30 }, infra: 65, slotsCivis: 2, slotsMilit: 0 }
    ]},
    { uf: "SC", nome: "Santa Catarina", regiao: "Sul", lealdade: 41, governadorAliado: false, qualificacao: 60, criminalidade: 34,
      capital: "Florianópolis", populacao: 7.61, pibBi: 437.0, idh: 0.778, deputados: 16, senadores: 3, areaKm2: 95736, municipios: 295,
      aprovacao: 36, acesso: 0.79, homicidios100mil: 11.2, pobreza: 9.4, energiaProd: 5.40, energiaCons: 5.20, setores: { agro: 10, industria: 32, servicos: 58 },
      governador: { nome: "Jorginho Mello Pinto", partido: "PLR", alinhamento: CONST.ALINHAMENTO.OPOSICAO, relacao: 31 },
      mods: ["mod_polo_textil", "mod_portos_eficientes", "mod_menor_criminalidade"],
      provincias: [
        { id: "SC-01", nome: "Florianópolis", pop: 0.5, terreno: CONST.TERRENOS.LITORAL, recursos: { tecnologia: 55, turismo: 30 }, infra: 80, slotsCivis: 2, slotsMilit: 1 },
        { id: "SC-02", nome: "Joinville", pop: 0.6, terreno: CONST.TERRENOS.LITORAL, recursos: { industria: 100, metalurgia: 60 }, infra: 75, slotsCivis: 3, slotsMilit: 1 },
        { id: "SC-03", nome: "Blumenau", pop: 0.4, terreno: CONST.TERRENOS.VALE, recursos: { textil: 80, tecnologia: 30 }, infra: 75, slotsCivis: 2, slotsMilit: 0 },
        { id: "SC-04", nome: "Chapecó", pop: 0.2, terreno: CONST.TERRENOS.INTERIOR, recursos: { agroindustria: 150, gado: 80 }, infra: 65, slotsCivis: 2, slotsMilit: 0 },
        { id: "SC-05", nome: "Itajaí", pop: 0.3, terreno: CONST.TERRENOS.LITORAL, recursos: { portos: 110, pesca: 40 }, infra: 70, slotsCivis: 2, slotsMilit: 0 }
    ]},
    { uf: "RS", nome: "Rio Grande do Sul", regiao: "Sul", lealdade: 40, governadorAliado: false, qualificacao: 58, criminalidade: 45,
      capital: "Porto Alegre", populacao: 10.88, pibBi: 628.0, idh: 0.745, deputados: 31, senadores: 3, areaKm2: 281730, municipios: 497,
      aprovacao: 38, acesso: 0.72, homicidios100mil: 17.8, pobreza: 14.6, energiaProd: 8.20, energiaCons: 8.60, setores: { agro: 14, industria: 26, servicos: 60 },
      governador: { nome: "Eduardo Leite Barbosa", partido: "PRF", alinhamento: CONST.ALINHAMENTO.OPOSICAO, relacao: 42 },
      mods: ["mod_risco_climatico_extremo", "mod_polo_metalmecanico", "mod_divida_estadual"],
      provincias: [
        { id: "RS-01", nome: "Porto Alegre", pop: 1.5, terreno: CONST.TERRENOS.URBANO, recursos: { industria: 40, servicos: 30 }, infra: 80, slotsCivis: 3, slotsMilit: 1 },
        { id: "RS-02", nome: "Caxias do Sul", pop: 0.5, terreno: CONST.TERRENOS.SERRA, recursos: { industria: 80, metalurgia: 50 }, infra: 75, slotsCivis: 3, slotsMilit: 0 },
        { id: "RS-03", nome: "Pelotas", pop: 0.3, terreno: CONST.TERRENOS.LITORAL, recursos: { agricultura: 40, industria: 20 }, infra: 65, slotsCivis: 2, slotsMilit: 1 },
        { id: "RS-04", nome: "Rio Grande", pop: 0.2, terreno: CONST.TERRENOS.LITORAL, recursos: { portos: 90, pesca: 50 }, infra: 70, slotsCivis: 2, slotsMilit: 1 },
        { id: "RS-05", nome: "Passo Fundo", pop: 0.2, terreno: CONST.TERRENOS.INTERIOR, recursos: { agricultura: 100, soja: 80 }, infra: 60, slotsCivis: 1, slotsMilit: 0 }
    ]}
  ],

  /* ===================================================================
     2.7 — MODIFICADORES DE UF (catálogo referenciado por estados[].mods)
  ==================================================================== */
  modificadoresUF: {
    "mod_fronteira_tripla":        { nome: "Fronteira Tripla",            tipo: "neg", desc: "Contrabando e lavagem: +criminalidade, −controle.", efeitos: { criminalidade: 6, controleTerritorial: -5 } },
    "mod_desmatamento_pressao":    { nome: "Pressão de Desmatamento",     tipo: "neg", desc: "Fiscalização cara e atrito internacional.", efeitos: { custoFiscalizacao: 12, softPower: -1 } },
    "mod_zona_franca":             { nome: "Zona Franca",                 tipo: "pos", desc: "Renúncia fiscal compensada por emprego industrial.", efeitos: { emprego: 8, arrecadacao: -3, industria: 10 } },
    "mod_isolamento_logistico":    { nome: "Isolamento Logístico",        tipo: "neg", desc: "Custo de obra e frete elevadíssimos.", efeitos: { custoObra: 25, acesso: -12 } },
    "mod_crise_migratoria":        { nome: "Crise Migratória",            tipo: "neg", desc: "Pressão sobre saúde, segurança e orçamento local.", efeitos: { custoSaude: 8, criminalidade: 4, aprovacao: -3 } },
    "mod_garimpo_ilegal":          { nome: "Garimpo Ilegal",              tipo: "neg", desc: "Mercúrio, conflito territorial e crime organizado.", efeitos: { criminalidade: 8, saude: -4, softPower: -2 } },
    "mod_dependencia_venezuela":   { nome: "Dependência da Venezuela",    tipo: "neg", desc: "Choques externos afetam diretamente a UF.", efeitos: { estabilidade: -6 } },
    "mod_exportador_energia":      { nome: "Exportador de Energia",       tipo: "pos", desc: "Vende excedente para o sistema interligado.", efeitos: { arrecadacao: 6, energiaExport: 4 } },
    "mod_fronteira_seca":          { nome: "Fronteira Seca Extensa",      tipo: "neg", desc: "Difícil vigilância de rotas de tráfico.", efeitos: { criminalidade: 5, custoSeguranca: 8 } },
    "mod_arco_desmatamento":       { nome: "Arco do Desmatamento",        tipo: "neg", desc: "Pressão internacional e risco de sanções verdes.", efeitos: { softPower: -3, custoFiscalizacao: 15 } },
    "mod_polo_mineral":            { nome: "Polo Mineral Global",         tipo: "pos", desc: "Divisas fortes em minério de ferro e cobre.", efeitos: { arrecadacao: 14, exportacao: 12 } },
    "mod_cop_legado":              { nome: "Legado de Conferência Climática", tipo: "pos", desc: "Vitrine internacional e investimentos verdes.", efeitos: { softPower: 3, investimento: 6 } },
    "mod_hub_renovaveis":          { nome: "Hub de Renováveis",           tipo: "pos", desc: "Solar e eólica baratas atraem data centers e indústrias.", efeitos: { energiaCusto: -10, investimento: 8 } },
    "mod_semi_arido":              { nome: "Semiárido",                   tipo: "neg", desc: "Seca recorrente limita agro sem irrigação.", efeitos: { agro: -8, riscoDesastre: 15 } },
    "mod_corredor_exportacao":     { nome: "Corredor de Exportação",      tipo: "pos", desc: "Ferrovia Norte-Sul reduz custo de frete.", efeitos: { acesso: 10, exportacao: 8 } },
    "mod_ferrovia_norte_sul":      { nome: "Ferrovia Norte-Sul",          tipo: "pos", desc: "Escoamento competitivo de grãos.", efeitos: { acesso: 8, agro: 6 } },
    "mod_arco_norte":              { nome: "Arco Norte Portuário",        tipo: "pos", desc: "Alternativa a Santos para grãos do MATOPIBA.", efeitos: { exportacao: 10, acesso: 8 } },
    "mod_baixa_qualificacao":      { nome: "Baixa Qualificação Média",    tipo: "neg", desc: "Limita atração de indústria de maior valor.", efeitos: { qualificacao: -5, industria: -4 } },
    "mod_hub_hidrogenio":          { nome: "Hub de Hidrogênio Verde",     tipo: "pos", desc: "Projeto âncora de exportação energética.", efeitos: { investimento: 12, softPower: 2 } },
    "mod_guerra_faccoes":          { nome: "Guerra entre Facções",        tipo: "neg", desc: "Disputa territorial violenta e recorrente.", efeitos: { criminalidade: 12, aprovacao: -5, investimento: -8 } },
    "mod_seca_recorrente":         { nome: "Seca Recorrente",             tipo: "neg", desc: "Estresse hídrico crônico.", efeitos: { riscoDesastre: 12, agro: -6 } },
    "mod_lider_eolica":            { nome: "Liderança Eólica",            tipo: "pos", desc: "Maior parque eólico instalado do país.", efeitos: { energiaProd: 15, investimento: 6 } },
    "mod_crise_prisional":         { nome: "Crise Prisional",             tipo: "neg", desc: "Superlotação e domínio de facções nas cadeias.", efeitos: { criminalidade: 8, direitosHumanos: -8 } },
    "mod_polo_tecnologico":        { nome: "Polo Tecnológico",            tipo: "pos", desc: "Ecossistema de startups e TI consolidado.", efeitos: { pesquisa: 8, qualificacao: 4 } },
    "mod_transposicao_beneficio":  { nome: "Beneficiário da Transposição",tipo: "pos", desc: "Segurança hídrica transformadora no sertão.", efeitos: { agro: 10, aprovacao: 4 } },
    "mod_polo_petroquimico":       { nome: "Polo Petroquímico",           tipo: "pos", desc: "Cadeia química integrada de grande escala.", efeitos: { industria: 12, arrecadacao: 8, poluicao: 10 } },
    "mod_atrativo_portuario":      { nome: "Complexo Portuário Âncora",   tipo: "pos", desc: "Suape conecta o Nordeste às rotas globais.", efeitos: { exportacao: 12, acesso: 10 } },
    "mod_quimica_verde":           { nome: "Química Verde",               tipo: "pos", desc: "Cloroquímica com energia renovável.", efeitos: { industria: 6, poluicao: -4 } },
    "mod_idh_baixo":               { nome: "IDH Abaixo da Média",         tipo: "neg", desc: "Demanda social elevada e base fiscal fraca.", efeitos: { aprovacao: -2, custoSocial: 8 } },
    "mod_gas_natural_offshore":    { nome: "Gás Natural Offshore",        tipo: "pos", desc: "Nova fronteira energética em águas sergipanas.", efeitos: { arrecadacao: 6, energiaProd: 8 } },
    "mod_alta_criminalidade":      { nome: "Alta Criminalidade",          tipo: "neg", desc: "Homicídios acima de 40/100 mil.", efeitos: { criminalidade: 10, aprovacao: -6, turismo: -8 } },
    "mod_campeao_agro":            { nome: "Campeão do Agronegócio",      tipo: "pos", desc: "Maior produtor de grãos do país.", efeitos: { exportacao: 18, arrecadacao: 10 } },
    "mod_gargalo_escoamento":      { nome: "Gargalo de Escoamento",       tipo: "neg", desc: "Falta de ferrovia encarece o frete.", efeitos: { acesso: -10, agro: -4 } },
    "mod_pantanal_risco":          { nome: "Risco Pantanal",              tipo: "neg", desc: "Queimadas extremas e biodiversidade única.", efeitos: { riscoDesastre: 18, softPower: -1 } },
    "mod_celulose_export":         { nome: "Polo de Celulose",            tipo: "pos", desc: "Exportação de alto volume e baixo emprego.", efeitos: { exportacao: 10, poluicao: 6 } },
    "mod_polo_farmaceutico":       { nome: "Polo Farmacêutico",           tipo: "pos", desc: "Anápolis concentra produção de genéricos.", efeitos: { industria: 8, saude: 4 } },
    "mod_entorno_df":              { nome: "Entorno do DF",               tipo: "neg", desc: "Cidades-dormitório com déficit de serviços.", efeitos: { custoSocial: 10, criminalidade: 4 } },
    "mod_sede_poderes":            { nome: "Sede dos Poderes",            tipo: "pos", desc: "Centro decisório: pressão e oportunidade políticas.", efeitos: { capitalPolitico: 5, estabilidade: 3 } },
    "mod_dependente_funcionalismo":{ nome: "Dependência do Funcionalismo",tipo: "neg", desc: "PIB altamente ligado a salário público.", efeitos: { sensibilidadeFiscal: 15 } },
    "mod_alta_qualificacao":       { nome: "Alta Qualificação",           tipo: "pos", desc: "Maior escolaridade média do país.", efeitos: { qualificacao: 12, pesquisa: 10 } },
    "mod_polo_minerador":          { nome: "Polo Minerador",              tipo: "pos", desc: "Ferro, ouro e nióbio em escala global.", efeitos: { exportacao: 14, arrecadacao: 10 } },
    "mod_risco_barragens":         { nome: "Risco de Barragens",          tipo: "neg", desc: "Passivo de rejeitos exige monitoramento caro.", efeitos: { riscoDesastre: 20, custoFiscalizacao: 10 } },
    "mod_diversidade_economica":   { nome: "Economia Diversificada",      tipo: "pos", desc: "Resiliência a choques setoriais.", efeitos: { estabilidade: 5 } },
    "mod_hub_exportador":          { nome: "Hub Exportador",              tipo: "pos", desc: "Portos profundos e pelotização de minério.", efeitos: { exportacao: 12 } },
    "mod_polo_pelotizacao":        { nome: "Polo de Pelotização",         tipo: "pos", desc: "Agrega valor ao minério antes de exportar.", efeitos: { industria: 8, arrecadacao: 5 } },
    "mod_pre_sal":                 { nome: "Pré-Sal",                     tipo: "pos", desc: "Royalties e produção de petróleo em águas ultra-profundas.", efeitos: { arrecadacao: 16, energiaProd: 20 } },
    "mod_crise_fiscal_estadual":   { nome: "Crise Fiscal Estadual",       tipo: "neg", desc: "Regime de recuperação fiscal limita cooperação.", efeitos: { estabilidade: -6, cooperacaoFederal: -10 } },
    "mod_motor_economico":         { nome: "Motor Econômico Nacional",    tipo: "pos", desc: "31% do PIB: qualquer choque aqui derruba o país.", efeitos: { pesoPib: 31, sensibilidadeChoque: 20 } },
    "mod_pcc_sede":                { nome: "Sede da Maior Facção",        tipo: "neg", desc: "Comando nacional do crime organizado.", efeitos: { criminalidade: 10 } },
    "mod_deficit_energetico":      { nome: "Déficit Energético",          tipo: "neg", desc: "Consome o dobro do que produz.", efeitos: { energiaCons: 40 } },
    "mod_polo_pesquisa":           { nome: "Polo de Pesquisa",            tipo: "pos", desc: "Universidades e institutos de classe mundial.", efeitos: { pesquisa: 18, qualificacao: 10 } },
    "mod_itaipu":                  { nome: "Itaipu Binacional",           tipo: "pos", desc: "Geração gigante compartilhada com o Paraguai.", efeitos: { energiaProd: 40, softPower: 2 } },
    "mod_cooperativismo_forte":    { nome: "Cooperativismo Forte",        tipo: "pos", desc: "Alta produtividade agro com distribuição de renda.", efeitos: { agro: 8, gini: -0.01 } },
    "mod_polo_textil":             { nome: "Polo Têxtil",                 tipo: "pos", desc: "Cadeia de confecção exportadora.", efeitos: { industria: 8, emprego: 6 } },
    "mod_portos_eficientes":       { nome: "Portos Eficientes",           tipo: "pos", desc: "Menor custo portuário do país.", efeitos: { exportacao: 10, acesso: 8 } },
    "mod_menor_criminalidade":     { nome: "Menor Criminalidade",         tipo: "pos", desc: "Melhores indicadores de segurança do país.", efeitos: { criminalidade: -10, aprovacao: 4 } },
    "mod_risco_climatico_extremo": { nome: "Risco Climático Extremo",     tipo: "neg", desc: "Enchentes catastróficas recorrentes.", efeitos: { riscoDesastre: 30, custoReconstrucao: 15 } },
    "mod_polo_metalmecanico":      { nome: "Polo Metalmecânico",          tipo: "pos", desc: "Serra gaúcha: máquinas e implementos.", efeitos: { industria: 10 } },
    "mod_divida_estadual":         { nome: "Dívida Estadual Elevada",     tipo: "neg", desc: "Renegociação com a União em debate.", efeitos: { estabilidade: -4 } }
  },

  /* ===================================================================
     2.8 — ESTRATIFICAÇÃO SOCIAL (POPs)
  ==================================================================== */
  populacao: {
    "burguesia":    { nome: "Burguesia & Agroexportadores",        popNacional: 3,  rendaBase: 52000, qualificacao: "Superior",        satisfacao: 50, radicalizacao: 8,  grupoInteresse: "Mercado & FPA",          demanda: "Juros baixos, segurança jurídica e menos impostos", poderPolitico: 2.4, elasticidadeRenda: 0.30, sensibilidadeInflacao: 0.4, sensibilidadeDesemprego: 0.3, votoTendencia: 1.4, cor: "#d4a017", icon: "🏭" },
    "classe_media": { nome: "Classe Média Técnica & Serviços",     popNacional: 25, rendaBase: 6200,  qualificacao: "Médio/Superior",satisfacao: 48, radicalizacao: 12, grupoInteresse: "Setor de Serviços",       demanda: "Inflação controlada, saúde/educação e segurança",   poderPolitico: 1.6, elasticidadeRenda: 0.75, sensibilidadeInflacao: 1.2, sensibilidadeDesemprego: 1.0, votoTendencia: 0.4, cor: "#2b5aa8", icon: "🏢" },
    "operarios":    { nome: "Operariado Industrial",               popNacional: 20, rendaBase: 2600,  qualificacao: "Médio/Técnico", satisfacao: 46, radicalizacao: 16, grupoInteresse: "Sindicatos Urbanos",      demanda: "Emprego industrial, salário real e direitos",       poderPolitico: 1.4, elasticidadeRenda: 1.05, sensibilidadeInflacao: 1.1, sensibilidadeDesemprego: 1.6, votoTendencia: -0.9, cor: "#b03a2e", icon: "🔧" },
    "ruralistas":   { nome: "Trabalhadores Rurais & Familiares",   popNacional: 17, rendaBase: 1900,  qualificacao: "Básico",        satisfacao: 45, radicalizacao: 14, grupoInteresse: "Movimentos Rurais",       demanda: "Crédito agrícola, estradas vicinais e assistência", poderPolitico: 0.9, elasticidadeRenda: 1.10, sensibilidadeInflacao: 1.3, sensibilidadeDesemprego: 0.8, votoTendencia: -0.5, cor: "#3f9142", icon: "🌾" },
    "servidores":   { nome: "Funcionalismo Público",               popNacional: 10, rendaBase: 5800,  qualificacao: "Superior",    satisfacao: 52, radicalizacao: 10, grupoInteresse: "Entidades de Classe",     demanda: "Reajuste acima do IPCA e estabilidade",             poderPolitico: 1.5, elasticidadeRenda: 0.55, sensibilidadeInflacao: 0.9, sensibilidadeDesemprego: 0.2, votoTendencia: 0.1, cor: "#5b3fa8", icon: "🏛️" },
    "informais":    { nome: "Base Popular & Informais",            popNacional: 24, rendaBase: 1100,  qualificacao: "Básico",      satisfacao: 47, radicalizacao: 18, grupoInteresse: "Movimentos Sociais",      demanda: "Cesta básica barata, transporte e programas sociais", poderPolitico: 1.3, elasticidadeRenda: 1.35, sensibilidadeInflacao: 1.7, sensibilidadeDesemprego: 1.4, votoTendencia: -1.3, cor: "#c2751a", icon: "🧺" },
    "militares":    { nome: "Forças Armadas & Segurança",          popNacional: 1,  rendaBase: 8200,  qualificacao: "Técnico/Superior", satisfacao: 56, radicalizacao: 5, grupoInteresse: "Alto Comando",      demanda: "Orçamento de defesa, reaparelhamento e soberania",  poderPolitico: 2.0, elasticidadeRenda: 0.35, sensibilidadeInflacao: 0.5, sensibilidadeDesemprego: 0.1, votoTendencia: 1.1, cor: "#1f4d3a", icon: "🪖" }
  },

  /** Demandas estruturais: cada uma gera pressão contínua se não atendida */
  demandasEstratos: {
    burguesia:    [{ id: "juros", nome: "Juros competitivos", gatilho: { selicMax: 9 }, peso: 1.2 }, { id: "tributos", nome: "Carga tributária contida", gatilho: { cargaMax: 33 }, peso: 1.0 }, { id: "juridica", nome: "Segurança jurídica", gatilho: { estabilidadeMin: 60 }, peso: 0.9 }],
    classe_media: [{ id: "inflacao", nome: "Inflação sob controle", gatilho: { inflacaoMax: 4 }, peso: 1.5 }, { id: "seguranca", nome: "Segurança pública", gatilho: { sensacaoSegurancaMin: 55 }, peso: 1.3 }, { id: "servicos", nome: "Serviços públicos decentes", gatilho: { idhMin: 0.76 }, peso: 1.0 }],
    operarios:    [{ id: "emprego", nome: "Emprego formal", gatilho: { desempregoMax: 7 }, peso: 1.6 }, { id: "salario", nome: "Salário real crescente", gatilho: { salarioRealMin: 1.5 }, peso: 1.4 }, { id: "direitos", nome: "Direitos trabalhistas", gatilho: { protecaoTrabalhoMin: 60 }, peso: 0.8 }],
    ruralistas:   [{ id: "credito", nome: "Crédito rural barato", gatilho: { creditoRuralMin: 30 }, peso: 1.1 }, { id: "estradas", nome: "Escoamento", gatilho: { acessoMedioMin: 0.6 }, peso: 1.3 }, { id: "insumos", nome: "Fertilizante acessível", gatilho: { importadoQuimicosMax: 50 }, peso: 1.2 }],
    servidores:   [{ id: "reajuste", nome: "Reajuste anual", gatilho: { reajusteServidorMin: 4 }, peso: 1.4 }, { id: "estabilidade", nome: "Estabilidade e carreira", gatilho: { reformasAntiServidorMax: 0 }, peso: 1.0 }],
    informais:    [{ id: "cesta", nome: "Comida barata", gatilho: { inflacaoAlimentosMax: 5 }, peso: 1.8 }, { id: "renda", nome: "Programa de transferência", gatilho: { coberturaSocialMin: 22 }, peso: 1.5 }, { id: "transporte", nome: "Tarifa de transporte", gatilho: { tarifaRealMax: 4.5 }, peso: 0.9 }],
    militares:    [{ id: "orcamento", nome: "Orçamento de defesa", gatilho: { orcamentoDefesaPibMin: 1.4 }, peso: 1.3 }, { id: "reaparelhamento", nome: "Reaparelhamento", gatilho: { prontidaoMin: 60 }, peso: 1.4 }, { id: "soberania", nome: "Autonomia estratégica", gatilho: { dependenciaExternaMax: 50 }, peso: 1.0 }]
  },

  /* ===================================================================
     2.9 — CONGRESSO NACIONAL
  ==================================================================== */
  congresso: {
    deputados: 513, senadores: 81,
    quorum: { ordinaria: 0.50, complementar: 0.51, pec: 0.60, mp: 0.50 },
    comissoes: ["CCJ", "Finanças e Tributação", "Economia", "Relações Exteriores", "Segurança Pública", "Agricultura", "Meio Ambiente", "Educação", "Saúde", "Defesa", "Ciência e Tecnologia", "Trabalho"],
    prazosMeses: { comissao: 2, plenario: 1, senado: 2, sancao: 1 },
    bancadas: {
      "centrao":     { nome: "Bloco do Centro (Centrão)",                 deputados: 165, senadores: 22, ideologiaEcon: 0.2,  ideologiaSoc: 0.3,  pragmatismo: 0.92, gruposLigados: ["burguesia", "servidores"],            precoMedioVoto: 0.35, desc: "Fisiológico: apoia quem paga o preço, trai por menos." },
      "agro":        { nome: "Frente Parlamentar da Agropecuária",        deputados: 110, senadores: 21, ideologiaEcon: 1.4,  ideologiaSoc: 1.0,  pragmatismo: 0.72, gruposLigados: ["burguesia", "ruralistas"],           precoMedioVoto: 0.55, desc: "Coerente em crédito, licenciamento e exportação." },
      "esquerda":    { nome: "Federação Progressista & Sindicatos",       deputados: 92,  senadores: 13, ideologiaEcon: -1.5, ideologiaSoc: -1.2, pragmatismo: 0.42, gruposLigados: ["operarios", "informais", "servidores"], precoMedioVoto: 0.20, desc: "Alinhada ao programa social, sensível a ajustes fiscais." },
      "evangelica":  { nome: "Frente Parlamentar Evangélica",             deputados: 82,  senadores: 14, ideologiaEcon: 0.4,  ideologiaSoc: 1.8,  pragmatismo: 0.58, gruposLigados: ["classe_media", "informais"],         precoMedioVoto: 0.30, desc: "Pauta de costumes inegociável; economia negociável." },
      "bala":        { nome: "Bancada da Segurança & Defesa",             deputados: 36,  senadores: 5,  ideologiaEcon: 0.7,  ideologiaSoc: 1.5,  pragmatismo: 0.50, gruposLigados: ["militares", "classe_media"],         precoMedioVoto: 0.28, desc: "Exige endurecimento penal e orçamento de segurança." },
      "mercado":     { nome: "Frente Liberal & Mercado",                  deputados: 28,  senadores: 6,  ideologiaEcon: 2.0,  ideologiaSoc: 0.1,  pragmatismo: 0.38, gruposLigados: ["burguesia", "classe_media"],         precoMedioVoto: 0.60, desc: "Só vota a favor de privatizações e cortes de gasto." }
    },
    /** Bancadas temáticas expostas na aba Congresso (index.html) */
    bancadasTematicas: {
      "agro":        { nome: "Bancada Ruralista",       icon: "🌾", membros: 243, poder: "Alto",        pautas: ["crédito rural", "licenciamento ambiental", "exportações"], alinhamento: CONST.ALINHAMENTO.INDEPENDENTE },
      "bala":        { nome: "Bancada da Segurança",    icon: "🚔", membros: 187, poder: "Médio-alto",  pautas: ["armamento", "excludente de ilicitude", "penas mais duras"], alinhamento: CONST.ALINHAMENTO.INDEPENDENTE },
      "religiosa":   { nome: "Bancada Religiosa",       icon: "⛪", membros: 164, poder: "Médio",       pautas: ["costumes", "educação", "família"], alinhamento: CONST.ALINHAMENTO.INDEPENDENTE },
      "empresarial": { nome: "Bancada Empresarial",     icon: "🏭", membros: 212, poder: "Alto",        pautas: ["reforma tributária", "desoneração", "privatizações"], alinhamento: CONST.ALINHAMENTO.INDEPENDENTE },
      "trabalho":    { nome: "Bancada Trabalhista",     icon: "✊", membros: 121, poder: "Médio",       pautas: ["salário mínimo", "direitos", "previdência"], alinhamento: CONST.ALINHAMENTO.GOVERNO },
      "ambiental":   { nome: "Bancada Ambientalista",   icon: "🌳", membros: 78,  poder: "Baixo-médio", pautas: ["desmatamento zero", "clima", "povos originários"], alinhamento: CONST.ALINHAMENTO.GOVERNO },
      "saude":       { nome: "Bancada da Saúde",        icon: "🏥", membros: 66,  poder: "Médio",       pautas: ["SUS", "planos de saúde", "farmacêuticas"], alinhamento: CONST.ALINHAMENTO.INDEPENDENTE },
      "digital":     { nome: "Bancada Digital",         icon: "📱", membros: 43,  poder: "Crescente",   pautas: ["regulação de plataformas", "IA", "dados"], alinhamento: CONST.ALINHAMENTO.INDEPENDENTE },
      "prefeitos":   { nome: "Frente Municipalista",    icon: "🏛️", membros: 198, poder: "Alto",        pautas: ["FPM", "precatórios", "autonomia local"], alinhamento: CONST.ALINHAMENTO.INDEPENDENTE }
    },
    /** Ferramentas de articulação disponíveis ao jogador */
    instrumentosArticulacao: {
      "emendas_pix":       { nome: "Emendas PIX",              custoCaixa: 0.8, ganhoApoio: 3, riscoEscandalo: 14, desc: "Transferência direta a municípios: apoio rápido, transparência baixa." },
      "emendas_relator":   { nome: "Emendas de Relator",       custoCaixa: 1.6, ganhoApoio: 6, riscoEscandalo: 22, desc: "Alto poder de barganha, altíssimo risco judicial." },
      "cargo_segundo_escalao": { nome: "Cargos de 2º escalão", custoCaixa: 0.1, ganhoApoio: 4, riscoEscandalo: 10, desc: "Diretorias de autarquias e estatais." },
      "ministerio":        { nome: "Ministério inteiro",       custoCaixa: 0.4, ganhoApoio: 12, riscoEscandalo: 16, desc: "Entregar uma pasta a um partido." },
      "liberacao_obra":    { nome: "Liberação de obra local",  custoCaixa: 1.2, ganhoApoio: 5, riscoEscandalo: 8,  desc: "Agradar a base com entrega visível." },
      "negociacao_direta": { nome: "Negociação direta",        custoCP: 15,    ganhoApoio: 7, riscoEscandalo: 2,  desc: "Capital político puro, sem custo fiscal." }
    },
    riscosInstitucionais: {
      cpi: { baseProbMes: 0.03, fatores: { escandaloAtivo: 0.25, aprovacaoAbaixo35: 0.15, oposicaoUnida: 0.12, caixaNegativo: 0.08 } },
      impeachment: { baseProbMes: 0.005, fatores: { aprovacaoAbaixo20: 0.06, estabilidadeAbaixo30: 0.05, apoioMilitarAbaixo25: 0.04, cpiInstalada: 0.03, crimeResponsabilidade: 0.10 } },
      judicializacao: { baseProbMes: 0.12 }
    }
  },

  /** PARTIDOS com composição inicial do Congresso (soma = 513 / 81) */
  partidos: {
    "UPS": { nome: "União Progressista Social",       espectro: CONST.ESPECTRO.ESQUERDA,       deputados: 72, senadores: 11, ideologiaEcon: -1.4, ideologiaSoc: -1.1, alinhamento: CONST.ALINHAMENTO.GOVERNO,     fidelidade: 78, exigencia: "Pautas sociais e ambientais",       cor: "#c0392b", governadores: 4, pragmatismo: 0.35 },
    "PTR": { nome: "Partido do Trabalho e da República", espectro: CONST.ESPECTRO.CENTRO_ESQ, deputados: 41, senadores: 6,  ideologiaEcon: -0.9, ideologiaSoc: -0.6, alinhamento: CONST.ALINHAMENTO.GOVERNO,     fidelidade: 70, exigencia: "Ministério do Trabalho e previdência", cor: "#a93226", governadores: 3, pragmatismo: 0.48 },
    "VRD": { nome: "Partido Verde e Cidadania",       espectro: CONST.ESPECTRO.ESQUERDA,       deputados: 18, senadores: 3,  ideologiaEcon: -1.1, ideologiaSoc: -1.8, alinhamento: CONST.ALINHAMENTO.GOVERNO,     fidelidade: 66, exigencia: "Meio Ambiente e agenda climática", cor: "#27ae60", governadores: 0, pragmatismo: 0.28 },
    "IGU": { nome: "Igualdade e Cidadania",           espectro: CONST.ESPECTRO.ESQUERDA,       deputados: 12, senadores: 2,  ideologiaEcon: -1.8, ideologiaSoc: -1.6, alinhamento: CONST.ALINHAMENTO.INDEPENDENTE, fidelidade: 54, exigencia: "Renda básica e reforma urbana", cor: "#8e44ad", governadores: 0, pragmatismo: 0.22 },
    "SOL": { nome: "Solidariedade Popular",           espectro: CONST.ESPECTRO.ESQUERDA,       deputados: 9,  senadores: 2,  ideologiaEcon: -1.6, ideologiaSoc: -0.9, alinhamento: CONST.ALINHAMENTO.INDEPENDENTE, fidelidade: 48, exigencia: "Programas de transferência", cor: "#e67e22", governadores: 0, pragmatismo: 0.40 },
    "PNB": { nome: "Partido Nacional Brasileiro",     espectro: CONST.ESPECTRO.CENTRO,         deputados: 54, senadores: 7,  ideologiaEcon: 0.0,  ideologiaSoc: 0.0,  alinhamento: CONST.ALINHAMENTO.GOVERNO,     fidelidade: 85, exigencia: "Partido do presidente",         cor: "#009c3b", governadores: 2, pragmatismo: 0.55 },
    "MOV": { nome: "Movimento Democrático Novo",      espectro: CONST.ESPECTRO.CENTRO,         deputados: 44, senadores: 7,  ideologiaEcon: 0.2,  ideologiaSoc: 0.2,  alinhamento: CONST.ALINHAMENTO.INDEPENDENTE, fidelidade: 42, exigencia: "Cargos e emendas",              cor: "#f1c40f", governadores: 3, pragmatismo: 0.90 },
    "CDN": { nome: "Centro Democrático Nacional",     espectro: CONST.ESPECTRO.CENTRO,         deputados: 62, senadores: 9,  ideologiaEcon: 0.5,  ideologiaSoc: 0.4,  alinhamento: CONST.ALINHAMENTO.INDEPENDENTE, fidelidade: 38, exigencia: "Núcleo duro do Centrão",        cor: "#2ecc71", governadores: 4, pragmatismo: 0.95 },
    "PRF": { nome: "Partido Republicano Federal",     espectro: CONST.ESPECTRO.CENTRO_DIR,     deputados: 58, senadores: 9,  ideologiaEcon: 1.1,  ideologiaSoc: 0.6,  alinhamento: CONST.ALINHAMENTO.OPOSICAO,     fidelidade: 60, exigencia: "Ajuste fiscal e agronegócio",   cor: "#16a085", governadores: 5, pragmatismo: 0.62 },
    "UNB": { nome: "União Brasileira",                espectro: CONST.ESPECTRO.DIREITA,        deputados: 49, senadores: 8,  ideologiaEcon: 1.5,  ideologiaSoc: 1.0,  alinhamento: CONST.ALINHAMENTO.OPOSICAO,     fidelidade: 57, exigencia: "Privatizações e redução do Estado", cor: "#2980b9", governadores: 3, pragmatismo: 0.68 },
    "PLR": { nome: "Partido Liberal Republicano",     espectro: CONST.ESPECTRO.DIREITA,        deputados: 38, senadores: 6,  ideologiaEcon: 1.9,  ideologiaSoc: 0.4,  alinhamento: CONST.ALINHAMENTO.OPOSICAO,     fidelidade: 64, exigencia: "Liberalismo econômico",         cor: "#34495e", governadores: 3, pragmatismo: 0.50 },
    "PAT": { nome: "Patriotas do Brasil",             espectro: CONST.ESPECTRO.NACIONALISTA,   deputados: 27, senadores: 5,  ideologiaEcon: 0.9,  ideologiaSoc: 1.9,  alinhamento: CONST.ALINHAMENTO.OPOSICAO,     fidelidade: 72, exigencia: "Pauta de costumes e segurança",  cor: "#1f4d3a", governadores: 2, pragmatismo: 0.30 },
    "AGI": { nome: "Aliança Agro e Indústria",        espectro: CONST.ESPECTRO.DIREITA,        deputados: 21, senadores: 4,  ideologiaEcon: 1.7,  ideologiaSoc: 0.9,  alinhamento: CONST.ALINHAMENTO.INDEPENDENTE, fidelidade: 61, exigencia: "Crédito rural e infraestrutura", cor: "#8a6d1f", governadores: 1, pragmatismo: 0.75 },
    "OUT": { nome: "Outros partidos (nanicos)",       espectro: CONST.ESPECTRO.CENTRO,         deputados: 8,  senadores: 2,  ideologiaEcon: 0.0,  ideologiaSoc: 0.0,  alinhamento: CONST.ALINHAMENTO.INDEPENDENTE, fidelidade: 30, exigencia: "Acesso a fundo partidário",     cor: "#7f8c8d", governadores: 0, pragmatismo: 0.98 }
  },

  /* ===================================================================
     2.10 — GABINETE MINISTERIAL (ESPLANADA COMPLETA)
  ==================================================================== */
  ministerios: ["fazenda", "casa_civil", "infra", "defesa"],

  esplanada: {
    "fazenda":          { nome: "Fazenda",                     icon: "💰", peso: 1.00, efeitos: { eficienciaArrecadacao: 0.15, riscoPaisMult: 0.9 }, desc: "Comanda a política fiscal, o Tesouro e a Receita." },
    "casa_civil":       { nome: "Casa Civil",                  icon: "🏛️", peso: 0.95, efeitos: { articulacao: 0.20, eficienciaAdm: 0.10 }, desc: "Articulação política e coordenação de governo." },
    "planejamento":     { nome: "Planejamento e Orçamento",    icon: "📐", peso: 0.80, efeitos: { eficienciaGasto: 0.12, obrasCustoMult: 0.95 }, desc: "PPA, LDO e LOA; reduz desperdício." },
    "infra":            { nome: "Transportes e Infraestrutura",icon: "🛣️", peso: 0.85, efeitos: { obrasVelocidade: 0.20, acessoMult: 1.08 }, desc: "Rodovias, ferrovias, portos e aeroportos." },
    "minas_energia":    { nome: "Minas e Energia",             icon: "⚡", peso: 0.80, efeitos: { energiaOferta: 0.10, riscoApagaoMult: 0.85 }, desc: "Matriz elétrica, petróleo e mineração." },
    "agricultura":      { nome: "Agricultura e Pecuária",      icon: "🌾", peso: 0.75, efeitos: { agroProd: 0.12, exportacaoAgro: 0.08 }, desc: "Safra, crédito rural e defesa sanitária." },
    "industria_comercio":{ nome: "Indústria e Comércio",       icon: "🏭", peso: 0.75, efeitos: { industriaProd: 0.10, complexidadeEconomica: 0.05 }, desc: "Política industrial e comércio exterior." },
    "ciencia_tecnologia":{ nome: "Ciência e Tecnologia",       icon: "🔬", peso: 0.70, efeitos: { pesquisaMult: 0.25 }, desc: "Acelera toda a árvore tecnológica." },
    "comunicacoes":     { nome: "Comunicações",                icon: "📡", peso: 0.55, efeitos: { alcanceDigital: 0.15, desinformacaoMult: 0.9 }, desc: "Espectro, banda larga e radiodifusão." },
    "defesa":           { nome: "Defesa",                      icon: "🛡️", peso: 0.90, efeitos: { prontidaoMult: 0.15, moralMult: 1.05 }, desc: "Comando das Forças Armadas." },
    "justica":          { nome: "Justiça e Segurança Pública", icon: "⚖️", peso: 0.85, efeitos: { reducaoCrime: 0.10, estabilidade: 5 }, desc: "PF, PRF, DEPEN e articulação com estados." },
    "mre":              { nome: "Relações Exteriores",         icon: "🌎", peso: 0.70, efeitos: { softPower: 6, acordosBonus: 0.10 }, desc: "Itamaraty: diplomacia, comércio e cooperação." },
    "saude":            { nome: "Saúde",                       icon: "🏥", peso: 0.80, efeitos: { saudeEficiencia: 0.15, riscoPandemiaMult: 0.8 }, desc: "SUS, vigilância sanitária e epidemiológica." },
    "educacao":         { nome: "Educação",                    icon: "🎓", peso: 0.80, efeitos: { qualificacaoMult: 0.15, evasaoMult: 0.9 }, desc: "Ensino básico, técnico e superior." },
    "trabalho":         { nome: "Trabalho e Emprego",          icon: "🧰", peso: 0.65, efeitos: { empregoMult: 1.05, radicalizacaoOperariosMult: 0.9 }, desc: "Relação com sindicatos e política de emprego." },
    "prev_social":      { nome: "Previdência e Assistência",   icon: "🧺", peso: 0.70, efeitos: { coberturaSocial: 4, custoPrevidenciaMult: 1.0 }, desc: "INSS, Bolsa Família e BPC." },
    "desenv_social":    { nome: "Desenvolvimento Social",      icon: "🤝", peso: 0.60, efeitos: { pobrezaMult: 0.94, aprovacaoInformais: 6 }, desc: "Combate à fome e à desigualdade." },
    "meio_ambiente":    { nome: "Meio Ambiente e Clima",       icon: "🌳", peso: 0.65, efeitos: { softPower: 4, desmatamentoMult: 0.85, agroAtrito: 8 }, desc: "Fiscalização, licenciamento e agenda climática." },
    "cidades":          { nome: "Cidades",                     icon: "🏙️", peso: 0.60, efeitos: { aprovacaoUrbana: 5, saneamentoMult: 1.15 }, desc: "Habitação, saneamento e mobilidade urbana." },
    "cultura":          { nome: "Cultura",                     icon: "🎭", peso: 0.35, efeitos: { coesaoSocial: 3, softPower: 2 }, desc: "Identidade nacional e economia criativa." },
    "turismo":          { nome: "Turismo",                     icon: "🧳", peso: 0.35, efeitos: { servicosMult: 1.03, emprego: 3 }, desc: "Receita em serviços e imagem externa." },
    "esporte":          { nome: "Esporte",                     icon: "⚽", peso: 0.25, efeitos: { aprovacaoJovem: 3, coesaoSocial: 2 }, desc: "Alto rendimento e esporte de base." },
    "gestao":           { nome: "Gestão e Inovação",           icon: "🗂️", peso: 0.55, efeitos: { eficienciaAdm: 0.12, custoMaquinaMult: 0.94 }, desc: "Concursos, digitalização e compras públicas." },
    "direitos_humanos": { nome: "Direitos Humanos",            icon: "🕊️", peso: 0.35, efeitos: { softPower: 3, letalidadeMult: 0.9 }, desc: "Proteção de minorias e políticas afirmativas." },
    "igualdade_racial": { nome: "Igualdade Racial",            icon: "✊🏿", peso: 0.30, efeitos: { aprovacaoInformais: 3, coesaoSocial: 2 }, desc: "Políticas de equidade racial." },
    "mulheres":         { nome: "Mulheres",                    icon: "♀️", peso: 0.30, efeitos: { aprovacaoMulheres: 4 }, desc: "Enfrentamento à violência e equidade." },
    "pesca":            { nome: "Pesca e Aquicultura",         icon: "🎣", peso: 0.25, efeitos: { alimentosMult: 1.03 }, desc: "Proteína animal e comunidades costeiras." },
    "gsi":              { nome: "GSI / ABIN",                  icon: "🕵️", peso: 0.60, efeitos: { inteligenciaMult: 0.30, contraespionagem: 10 }, desc: "Inteligência de Estado e segurança institucional." }
  },

  candidatosMinistros: {
    "faz_tec": { pasta: "fazenda", nome: "Dr. Henrique Meirelles Jr.", perfil: "Técnico Fiscal", competencia: 88, lealdade: 75, votosBonus: 2, riscoEscandalo: 5, desc: "+15% eficiência arrecadatória e -30 pts no Risco-País." },
    "faz_des": { pasta: "fazenda", nome: "Prof. Celso Furtado Neto", perfil: "Desenvolvimentista", competencia: 82, lealdade: 85, votosBonus: 6, riscoEscandalo: 8, desc: "+20% impacto das obras no PIB, mas eleva pressão inflacionária." },
    "cc_pol":  { pasta: "casa_civil", nome: "Dep. Arthur Lyra Neto", perfil: "Articulador do Centrão", competencia: 52, lealdade: 60, votosBonus: 18, riscoEscandalo: 32, desc: "+18 votos base no Congresso, mas eleva risco de escândalo." },
    "cc_tec":  { pasta: "casa_civil", nome: "Dra. Marina Silva Costa", perfil: "Gestora Institucional", competencia: 85, lealdade: 90, votosBonus: 4, riscoEscandalo: 4, desc: "Alta eficiência administrativa e blindagem ética." },
    "inf_tec": { pasta: "infra", nome: "Eng. Tarcísio Freitas Jr.", perfil: "Engenheiro de Logística", competencia: 90, lealdade: 78, votosBonus: 5, riscoEscandalo: 6, desc: "-20% custo e tempo de obras." },
    "inf_pol": { pasta: "infra", nome: "Sen. Renan Calheiros Jr.", perfil: "Indicação Partidária", competencia: 48, lealdade: 65, votosBonus: 14, riscoEscandalo: 28, desc: "+14 votos no Senado, mas obras custam 15% mais caro." },
    "def_mil": { pasta: "defesa", nome: "Gen. Santos Cruz Jr.", perfil: "Estrategista Militar", competencia: 86, lealdade: 88, votosBonus: 4, riscoEscandalo: 3, desc: "+15% prontidão das Forças Armadas." },
    "def_civ": { pasta: "defesa", nome: "Min. Nelson Jobim Jr.", perfil: "Civil Integrador", competencia: 80, lealdade: 82, votosBonus: 9, riscoEscandalo: 7, desc: "+9 votos no Congresso e reduz custo da indústria bélica." },

    "pla_ges": { pasta: "planejamento", nome: "Dra. Simone Tebet Reis", perfil: "Gestora Orçamentária", competencia: 87, lealdade: 72, votosBonus: 8, riscoEscandalo: 4, desc: "+12% eficiência do gasto e acelera o PAC." },
    "pla_tec": { pasta: "planejamento", nome: "Dr. Bernard Appy Neto", perfil: "Reformista Tributário", competencia: 92, lealdade: 68, votosBonus: 3, riscoEscandalo: 2, desc: "Simplificação tributária: +complexidade econômica, −custo Brasil." },
    "jus_pol": { pasta: "justica", nome: "Dr. Flávio Dino Filho", perfil: "Jurista Político", competencia: 84, lealdade: 88, votosBonus: 10, riscoEscandalo: 6, desc: "−10% criminalidade e forte articulação no STF." },
    "jus_seg": { pasta: "justica", nome: "Del. Andréa Moraes Rocha", perfil: "Operacional de Segurança", competencia: 79, lealdade: 80, votosBonus: 4, riscoEscandalo: 9, desc: "−16% crime organizado, +letalidade policial." },
    "mre_car": { pasta: "mre", nome: "Emb. Mauro Vieira Lopes", perfil: "Carreira Diplomática", competencia: 89, lealdade: 74, votosBonus: 2, riscoEscandalo: 2, desc: "+8 soft power e +10% em acordos internacionais." },
    "mre_pol": { pasta: "mre", nome: "Dr. Celso Amorim Filho", perfil: "Diplomacia Sul-Sul", competencia: 81, lealdade: 92, votosBonus: 7, riscoEscandalo: 5, desc: "+BRICS/África, −relação com EUA em 4 pts." },
    "sau_ges": { pasta: "saude", nome: "Dra. Nísia Trindade Prado", perfil: "Sanitarista", competencia: 86, lealdade: 83, votosBonus: 4, riscoEscandalo: 3, desc: "+15% eficiência do SUS e −20% risco de epidemia." },
    "sau_pol": { pasta: "saude", nome: "Dr. Alexandre Padilha Jr.", perfil: "Articulador Político", competencia: 74, lealdade: 86, votosBonus: 12, riscoEscandalo: 11, desc: "+12 votos na Câmara, gestão mediana." },
    "edu_tec": { pasta: "educacao", nome: "Prof. Camilo Santana Lima", perfil: "Gestor Educacional", competencia: 83, lealdade: 81, votosBonus: 6, riscoEscandalo: 4, desc: "+8 qualificação média em 12 meses, −evasão." },
    "edu_mil": { pasta: "educacao", nome: "Prof. Ricardo Vélez Jr.", perfil: "Conservador Acadêmico", competencia: 62, lealdade: 70, votosBonus: 9, riscoEscandalo: 18, desc: "+9 votos da bancada religiosa, atrito com universidades." },
    "agr_agro":{ pasta: "agricultura", nome: "Eng. Agr. Blairo Maggi Jr.", perfil: "Produtor Rural", competencia: 85, lealdade: 60, votosBonus: 16, riscoEscandalo: 12, desc: "+16 votos da FPA, +12% safra, −8 ambientalistas." },
    "agr_tec": { pasta: "agricultura", nome: "Dra. Embrapa Silvana Cruz", perfil: "Pesquisadora", competencia: 90, lealdade: 77, votosBonus: 3, riscoEscandalo: 2, desc: "+20% produtividade agro via bioinsumos." },
    "amb_atv": { pasta: "meio_ambiente", nome: "Marina Serra Vaz", perfil: "Ambientalista Histórica", competencia: 82, lealdade: 65, votosBonus: 5, riscoEscandalo: 6, desc: "+10 soft power verde, −25% desmatamento, atrito com o agro." },
    "amb_dev": { pasta: "meio_ambiente", nome: "Dr. Paulo Artaxo Jr.", perfil: "Desenvolvimento Sustentável", competencia: 88, lealdade: 79, votosBonus: 4, riscoEscandalo: 3, desc: "Equilíbrio: −12% desmatamento sem romper com o agro." },
    "mie_tec": { pasta: "minas_energia", nome: "Eng. Alexandre Silveira Jr.", perfil: "Operador do Setor", competencia: 80, lealdade: 76, votosBonus: 8, riscoEscandalo: 9, desc: "−20% risco de apagão, tarifa estável." },
    "mie_est": { pasta: "minas_energia", nome: "Alm. Bento Albuquerque Jr.", perfil: "Estratégico Estatal", competencia: 77, lealdade: 84, votosBonus: 5, riscoEscandalo: 6, desc: "Fortalece estatais do setor e a segurança energética." },
    "cie_pes": { pasta: "ciencia_tecnologia", nome: "Dra. Luciana Santos Melo", perfil: "Pesquisadora", competencia: 91, lealdade: 78, votosBonus: 3, riscoEscandalo: 2, desc: "+25% velocidade de pesquisa em todas as categorias." },
    "tra_sin": { pasta: "trabalho", nome: "Luiz Marinho Filho", perfil: "Sindicalista", competencia: 72, lealdade: 89, votosBonus: 11, riscoEscandalo: 8, desc: "+18 satisfação dos operários, −8 da burguesia." },
    "tra_tec": { pasta: "trabalho", nome: "Dra. Ana Paula Ribeiro", perfil: "Economista do Trabalho", competencia: 85, lealdade: 71, votosBonus: 4, riscoEscandalo: 4, desc: "−0,6 p.p. de desemprego estrutural, qualificação +6." },
    "pre_fis": { pasta: "prev_social", nome: "Dr. Carlos Lupi Jr.", perfil: "Político Previdenciário", competencia: 68, lealdade: 84, votosBonus: 9, riscoEscandalo: 14, desc: "Blinda a Previdência contra reformas, +apoio de aposentados." },
    "pre_tec": { pasta: "prev_social", nome: "Dra. Ana Carla Abrão", perfil: "Atuária Reformista", competencia: 89, lealdade: 62, votosBonus: 2, riscoEscandalo: 3, desc: "−8% custo previdenciário, forte desgaste político." },
    "cid_ges": { pasta: "cidades", nome: "Jader Filho Barbalho", perfil: "Político Municipalista", competencia: 71, lealdade: 80, votosBonus: 14, riscoEscandalo: 16, desc: "+14 votos da Frente Municipalista, obras urbanas." },
    "cul_art": { pasta: "cultura", nome: "Margareth Menezes Luz", perfil: "Artista", competencia: 76, lealdade: 82, votosBonus: 3, riscoEscandalo: 3, desc: "+coesão social e +aprovação entre jovens." },
    "ges_dig": { pasta: "gestao", nome: "Esther Dweck Faria", perfil: "Digitalizadora", competencia: 88, lealdade: 80, votosBonus: 2, riscoEscandalo: 3, desc: "−6% custo da máquina e +serviços digitais." },
    "gsi_int": { pasta: "gsi", nome: "Gen. Marcos Amaro dos Santos", perfil: "Inteligência Militar", competencia: 84, lealdade: 90, votosBonus: 3, riscoEscandalo: 4, desc: "+30% eficiência da ABIN e da contrainteligência." },
    "gsi_civ": { pasta: "gsi", nome: "Del. Ricardo Cappelli Jr.", perfil: "Inteligência Civil", competencia: 79, lealdade: 85, votosBonus: 6, riscoEscandalo: 7, desc: "Equilíbrio civil-militar no GSI, +estabilidade institucional." },
    "dsp_soc": { pasta: "desenv_social", nome: "Wellington Dias Costa", perfil: "Articulador Social", competencia: 77, lealdade: 87, votosBonus: 10, riscoEscandalo: 10, desc: "+cobertura social e +14 satisfação dos informais." },
    "tur_emp": { pasta: "turismo", nome: "Celso Sabino Oliveira", perfil: "Empreendedor do Turismo", competencia: 74, lealdade: 72, votosBonus: 7, riscoEscandalo: 9, desc: "+8% receita de serviços em UFs turísticas." },
    "com_dig": { pasta: "comunicacoes", nome: "Juscelino Filho Alves", perfil: "Político Regional", competencia: 63, lealdade: 74, votosBonus: 12, riscoEscandalo: 20, desc: "+12 votos, −20% desinformação (gestão fraca)." },
    "esp_atl": { pasta: "esporte", nome: "Ana Moser Prado", perfil: "Atleta de Alto Rendimento", competencia: 80, lealdade: 76, votosBonus: 2, riscoEscandalo: 2, desc: "+aprovação jovem e +coesão social." }
  },

  /* ===================================================================
     2.11 — LEIS E REFORMAS
  ==================================================================== */
  leis: {
    "lei_arcabouco":            { nome: "Novo Regime Fiscal & Controle de Dívida",      tipo: "Complementar", quorum: 0.51, custoCP: 25, eixoEcon: 1.0,  eixoSoc: 0.0,  impactoGrupos: { burguesia: 14, servidores: -10, informais: -6 }, desc: "Limita gasto público e derruba o Risco-País.", efeito: { reducaoGasto: 0.08, riscoDelta: -35 }, comissao: "Finanças e Tributação", meses: 4, vetavel: false },
    "lei_reforma_tributaria":   { nome: "Simplificação Tributária & Desoneração Industrial", tipo: "PEC",      quorum: 0.60, custoCP: 40, eixoEcon: 0.8,  eixoSoc: 0.0,  impactoGrupos: { burguesia: 12, operarios: 10, classe_media: 8 }, desc: "Aumenta eficiência industrial.", efeito: { bonusProdIndustria: 0.12 }, comissao: "CCJ", meses: 8, vetavel: false },
    "lei_valorizacao_salario":  { nome: "Política de Valorização do Salário Mínimo",    tipo: "Ordinária",    quorum: 0.50, custoCP: 20, eixoEcon: -1.2, eixoSoc: -0.5, impactoGrupos: { informais: 18, operarios: 15, burguesia: -14 }, desc: "Eleva padrão de vida da base, pressiona inflação.", efeito: { inflacaoDelta: 0.4, gastoSocial: 6 }, comissao: "Trabalho", meses: 3, vetavel: true },
    "lei_reforma_trabalhista":  { nome: "Modernização Trabalhista & Flexibilização",    tipo: "Ordinária",    quorum: 0.50, custoCP: 25, eixoEcon: 1.5,  eixoSoc: 0.5,  impactoGrupos: { burguesia: 16, operarios: -18, classe_media: 5 }, desc: "Reduz desemprego estrutural.", efeito: { desempregoDelta: -1.2 }, comissao: "Trabalho", meses: 4, vetavel: true },
    "lei_seguranca_fronteiras": { nome: "Lei de Soberania Nacional & Combate ao Crime", tipo: "Complementar", quorum: 0.51, custoCP: 25, eixoEcon: 0.3,  eixoSoc: 1.3,  impactoGrupos: { militares: 16, classe_media: 12, informais: -4 }, desc: "Reduz criminalidade nas fronteiras.", efeito: { reducaoCrime: 12 }, comissao: "Segurança Pública", meses: 4, vetavel: true },
    "lei_educacao_tecnica":     { nome: "Plano Nacional de Ensino Técnico & Engenharias", tipo: "Ordinária",  quorum: 0.50, custoCP: 20, eixoEcon: -0.4, eixoSoc: -0.6, impactoGrupos: { classe_media: 12, operarios: 10, servidores: 8 }, desc: "Acelera qualificação profissional.", efeito: { bonusQualificacao: 8 }, comissao: "Educação", meses: 3, vetavel: true },

    /* --- expansão v3.0 ------------------------------------------------ */
    "lei_renda_cidadania":      { nome: "Renda Cidadã Universal",                       tipo: "Complementar", quorum: 0.51, custoCP: 35, eixoEcon: -1.6, eixoSoc: -1.2, impactoGrupos: { informais: 26, operarios: 12, burguesia: -20, servidores: -4 }, desc: "Unifica programas sociais em uma transferência permanente.", efeito: { gastoSocial: 22, pobrezaDelta: -6.5, aprovacaoDelta: 5, inflacaoDelta: 0.3 }, comissao: "Finanças e Tributação", meses: 5, vetavel: true },
    "lei_reforma_previdencia":  { nome: "Reforma da Previdência e do RPPS",             tipo: "PEC",          quorum: 0.60, custoCP: 50, eixoEcon: 1.6,  eixoSoc: 0.8,  impactoGrupos: { servidores: -26, burguesia: 10, informais: -8, classe_media: -6 }, desc: "Idade mínima e convergência de regimes: forte economia fiscal.", efeito: { reducaoGasto: 0.14, riscoDelta: -45, radicalizacaoServidores: 22 }, comissao: "CCJ", meses: 9, vetavel: false },
    "lei_autonomia_bc":         { nome: "Autonomia Plena do Banco Central",             tipo: "Complementar", quorum: 0.51, custoCP: 22, eixoEcon: 1.8,  eixoSoc: 0.2,  impactoGrupos: { burguesia: 16, classe_media: 6, operarios: -6 }, desc: "Mandatos fixos e meta dupla; credibilidade sobe.", efeito: { credibilidadeBC: 12, riscoDelta: -22 }, comissao: "Finanças e Tributação", meses: 4, vetavel: false },
    "lei_privatizacoes":        { nome: "Programa Nacional de Desestatização",          tipo: "Ordinária",    quorum: 0.50, custoCP: 38, eixoEcon: 2.0,  eixoSoc: 0.6,  impactoGrupos: { burguesia: 20, classe_media: 6, operarios: -14, servidores: -12 }, desc: "Autoriza venda de estatais e concessões em bloco.", efeito: { tesouro: 90, desempregoDelta: 0.4, aprovacaoDelta: -3 }, comissao: "Economia", meses: 6, vetavel: true },
    "lei_reativacao_industrial":{ nome: "Programa Nova Indústria Brasil",               tipo: "Ordinária",    quorum: 0.50, custoCP: 32, eixoEcon: -1.2, eixoSoc: 0.2,  impactoGrupos: { operarios: 20, burguesia: 8, informais: 6 }, desc: "Crédito subsidiado e conteúdo local para manufatura.", efeito: { gastoPublico: 18, bonusProdIndustria: 0.10, empregoDelta: 1.2 }, comissao: "Economia", meses: 5, vetavel: true },
    "lei_licenciamento_ambiental":{ nome: "Nova Lei de Licenciamento Ambiental",        tipo: "Ordinária",    quorum: 0.50, custoCP: 28, eixoEcon: 1.2,  eixoSoc: 1.0,  impactoGrupos: { burguesia: 14, ruralistas: 16, classe_media: -6 }, desc: "Licença autodeclaratória para obras de baixo risco.", efeito: { obrasVelocidade: 0.18, desmatamento: 6, softPower: -4 }, comissao: "Meio Ambiente", meses: 4, vetavel: true },
    "lei_desmatamento_zero":    { nome: "Desmatamento Ilegal Zero",                     tipo: "Complementar", quorum: 0.51, custoCP: 30, eixoEcon: -0.8, eixoSoc: -1.4, impactoGrupos: { ruralistas: -22, burguesia: -8, classe_media: 10 }, desc: "Ibama reforçado, rastreamento de cadeia e embargo automático.", efeito: { desmatamento: -38, softPower: 8, custoFiscalizacao: 8 }, comissao: "Meio Ambiente", meses: 5, vetavel: true },
    "lei_regulamentacao_ia":    { nome: "Marco Legal da Inteligência Artificial",       tipo: "Ordinária",    quorum: 0.50, custoCP: 24, eixoEcon: 0.4,  eixoSoc: -0.8, impactoGrupos: { classe_media: 10, operarios: 4, burguesia: -6 }, desc: "Regras de risco, auditoria e direitos autorais para IA.", efeito: { pesquisaBonus: 15, atritoDigital: 8 }, comissao: "Ciência e Tecnologia", meses: 4, vetavel: true },
    "lei_plataformas":          { nome: "Regulação de Plataformas Digitais",            tipo: "Ordinária",    quorum: 0.50, custoCP: 26, eixoEcon: 0.2,  eixoSoc: -0.4, impactoGrupos: { informais: 8, classe_media: 4, burguesia: -10 }, desc: "Transparência algorítmica e dever de retirada de conteúdo.", efeito: { desinformacao: -18, atritoDiplomatico: 6 }, comissao: "Comunicações", meses: 4, vetavel: true },
    "lei_tributacao_dividendos":{ nome: "Tributação de Lucros e Dividendos",            tipo: "Complementar", quorum: 0.51, custoCP: 30, eixoEcon: -1.4, eixoSoc: -0.8, impactoGrupos: { burguesia: -22, informais: 10, operarios: 8 }, desc: "Fim da isenção sobre dividendos com trava de fuga de capital.", efeito: { arrecadacao: 14, riscoPaisDelta: 12 }, comissao: "Finanças e Tributação", meses: 5, vetavel: true },
    "lei_grandes_fortunas":     { nome: "Imposto sobre Grandes Fortunas",               tipo: "Complementar", quorum: 0.51, custoCP: 34, eixoEcon: -1.9, eixoSoc: -1.5, impactoGrupos: { burguesia: -34, informais: 12, classe_media: 4 }, desc: "Regulamenta o art. 153: alíquota progressiva sobre patrimônio.", efeito: { arrecadacao: 9, fugaCapitais: 8, judicializacao: 25 }, comissao: "CCJ", meses: 6, vetavel: true },
    "lei_carbono":              { nome: "Mercado Regulado de Carbono",                  tipo: "Ordinária",    quorum: 0.50, custoCP: 26, eixoEcon: -0.4, eixoSoc: -1.0, impactoGrupos: { burguesia: -8, ruralistas: -6, classe_media: 8 }, desc: "Sistema de comércio de emissões (SBCE) com teto decrescente.", efeito: { arrecadacao: 7, softPower: 10, poluicao: -14 }, comissao: "Meio Ambiente", meses: 5, vetavel: true },
    "lei_susp_nacional":        { nome: "Sistema Único de Segurança Pública",           tipo: "Complementar", quorum: 0.51, custoCP: 28, eixoEcon: -0.2, eixoSoc: 1.4,  impactoGrupos: { militares: 12, classe_media: 14, informais: 4 }, desc: "Integra polícias, unifica dados e cria fundo nacional.", efeito: { reducaoCrime: 16, gastoSeguranca: 6 }, comissao: "Segurança Pública", meses: 5, vetavel: true },
    "lei_anticrime_organizado": { nome: "Lei de Enfrentamento ao Crime Organizado",     tipo: "Ordinária",    quorum: 0.50, custoCP: 30, eixoEcon: 0.1,  eixoSoc: 1.6,  impactoGrupos: { militares: 14, classe_media: 12, informais: -8 }, desc: "Regime disciplinar diferenciado e asfixia financeira de facções.", efeito: { reducaoCrime: 20, direitosHumanos: -6 }, comissao: "Segurança Pública", meses: 4, vetavel: true },
    "lei_defesa_cibernetica":   { nome: "Estratégia Nacional de Defesa Cibernética",  tipo: "Complementar", quorum: 0.51, custoCP: 24, eixoEcon: 0.6,  eixoSoc: 0.4,  impactoGrupos: { militares: 10, burguesia: 6 }, desc: "Comando cibernético e proteção de infraestrutura crítica.", efeito: { prontidaoDelta: 8, inteligenciaDelta: 8 }, comissao: "Defesa", meses: 4, vetavel: false },
    "lei_servico_militar":      { nome: "Modernização do Serviço Militar",            tipo: "Ordinária",    quorum: 0.50, custoCP: 20, eixoEcon: 0.2,  eixoSoc: 0.9,  impactoGrupos: { militares: 12, classe_media: -4, informais: -2 }, desc: "Amplia o efetivo treinado e a reserva mobilizável.", efeito: { reservaDelta: 300000, gastoDefesa: 3 }, comissao: "Defesa", meses: 3, vetavel: true },
    "lei_autonomia_universidades":{ nome: "Autonomia e Financiamento das Federais",    tipo: "Complementar", quorum: 0.51, custoCP: 22, eixoEcon: -0.6, eixoSoc: -1.0, impactoGrupos: { classe_media: 12, servidores: 14, burguesia: -4 }, desc: "Recomposição orçamentária e plano de carreira docente.", efeito: { pesquisaBonus: 20, gastoPublico: 9 }, comissao: "Educação", meses: 4, vetavel: true },
    "lei_saneamento_universal": { nome: "Saneamento Universal até 2040",              tipo: "Ordinária",    quorum: 0.50, custoCP: 28, eixoEcon: -0.9, eixoSoc: -1.1, impactoGrupos: { informais: 18, classe_media: 8, burguesia: -4 }, desc: "Metas contratuais de água e esgoto por município.", efeito: { gastoPublico: 14, saudeDelta: 8, pobrezaDelta: -2.4 }, comissao: "Cidades", meses: 6, vetavel: true },
    "lei_transicao_energetica": { nome: "Transição Energética Justa",                 tipo: "Complementar", quorum: 0.51, custoCP: 32, eixoEcon: -0.7, eixoSoc: -0.9, impactoGrupos: { classe_media: 8, operarios: 4, burguesia: -6 }, desc: "Leilões de renováveis, fim do subsídio a carvão e requalificação.", efeito: { energiaLimpa: 12, poluicao: -18, softPower: 6 }, comissao: "Minas e Energia", meses: 5, vetavel: true },
    "lei_combustiveis":         { nome: "Estabilização de Preços de Combustíveis",    tipo: "Ordinária",    quorum: 0.50, custoCP: 26, eixoEcon: -1.0, eixoSoc: 0.3,  impactoGrupos: { informais: 14, classe_media: 10, burguesia: -12 }, desc: "Fundo de estabilização e banda de preços para diesel e gasolina.", efeito: { tesouro: -12, inflacaoDelta: -0.5, aprovacaoDelta: 3 }, comissao: "Minas e Energia", meses: 3, vetavel: true },
    "lei_pacto_federativo":     { nome: "Novo Pacto Federativo",                      tipo: "PEC",          quorum: 0.60, custoCP: 42, eixoEcon: 0.3,  eixoSoc: -0.2, impactoGrupos: { servidores: 10, classe_media: 6, burguesia: -4 }, desc: "Redistribui arrecadação e responsabilidades entre entes.", efeito: { lealdadeUFs: 10, eficienciaAdm: 0.08, custoTransferencias: 8 }, comissao: "CCJ", meses: 8, vetavel: false },
    "lei_transparencia_emendas":{ nome: "Transparência Total das Emendas",            tipo: "Complementar", quorum: 0.51, custoCP: 24, eixoEcon: 0.5,  eixoSoc: -0.6, impactoGrupos: { classe_media: 12, burguesia: 4, servidores: -8 }, desc: "Rastreabilidade pública de cada real de emenda parlamentar.", efeito: { riscoEscandalo: -30, apoioCongresso: -12, estabilidade: 6 }, comissao: "CCJ", meses: 4, vetavel: true },
    "lei_estado_emergencia":    { nome: "Lei Orgânica de Estados de Emergência",      tipo: "Complementar", quorum: 0.51, custoCP: 20, eixoEcon: 0.2,  eixoSoc: 1.2,  impactoGrupos: { militares: 10, classe_media: -4, informais: -6 }, desc: "Regula GLO, requisição de bens e poderes excepcionais.", efeito: { estabilidade: 8, indiceDemocratico: -4 }, comissao: "Defesa", meses: 3, vetavel: true },
    "lei_voto_facultativo":     { nome: "Reforma Política e Eleitoral",               tipo: "PEC",          quorum: 0.60, custoCP: 45, eixoEcon: 0.0,  eixoSoc: -0.8, impactoGrupos: { classe_media: 8, servidores: -6, burguesia: -4 }, desc: "Distrital misto, cláusula de barreira e fim das coligações.", efeito: { fragmentacaoPartidaria: -25, estabilidade: 8, apoioCongresso: -18 }, comissao: "CCJ", meses: 10, vetavel: false }
  },

  /* ===================================================================
     2.12 — FOCOS NACIONAIS (ÁRVORE ESTILO HOI4)
  ==================================================================== */
  focosNacionais: {
    /* --- LEGADO (v2.0) --- */
    "foco_industria_base":         { nome: "Reindustrialização & Siderurgia",        ramo: "Economia",        custoCP: 35, tempo: 3, req: [], desc: "Expande produção de aço e bens industriais.", efeito: { ofertaAco: 25, satisfacao: { operarios: 8 } } },
    "foco_ferrovias":              { nome: "Corredores Ferroviários Norte-Sul",      ramo: "Infraestrutura",  custoCP: 45, tempo: 4, req: ["foco_industria_base"], desc: "Eleva infraestrutura no interior.", efeito: { bonusInfraGeral: 8 } },
    "foco_autossuf_fertilizantes": { nome: "Plano Nacional de Fertilizantes",        ramo: "Economia",        custoCP: 40, tempo: 3, req: [], desc: "Reduz dependência externa.", efeito: { ofertaQuimicos: 28, satisfacao: { ruralistas: 12, burguesia: 8 } } },
    "foco_sus_educacao":           { nome: "Pacto pela Educação & Saúde Básica",     ramo: "Social",          custoCP: 35, tempo: 3, req: [], desc: "Eleva qualificação média.", efeito: { bonusQualificacao: 6, satisfacao: { informais: 14, classe_media: 8 } } },
    "foco_sisfron":                { nome: "SISFRON & Vigilância Amazônica",         ramo: "Defesa",          custoCP: 40, tempo: 3, req: [], desc: "Blinda fronteiras norte/oeste.", efeito: { prontidaoDelta: 12, reducaoCrime: 8, satisfacao: { militares: 12 } } },
    "foco_submarino_nuclear":      { nome: "PROSUB & Soberania Nuclear",             ramo: "Defesa",          custoCP: 60, tempo: 5, req: ["foco_sisfron", "foco_industria_base"], desc: "Consolida dissuasão naval.", efeito: { prontidaoDelta: 25, poderNaval: 30, satisfacao: { militares: 18 } } },

    /* --- RAMO: ECONOMIA & INDÚSTRIA --- */
    "foco_nova_industria":         { nome: "Nova Indústria Brasil",                  ramo: "Economia",        custoCP: 40, tempo: 4, req: [], desc: "Crédito subsidiado, conteúdo local e compras públicas orientadas.", efeito: { bonusProdIndustria: 0.14, empregoDelta: 1.4, complexidadeEconomica: 0.06, satisfacao: { operarios: 10 } } },
    "foco_cadeia_semicondutores":  { nome: "Cadeia Nacional de Semicondutores",      ramo: "Tecnologia",      custoCP: 70, tempo: 8, req: ["foco_nova_industria", "tech_fabricacao_chips"], desc: "Do design à embalagem: reduz a maior vulnerabilidade do país.", efeito: { ofertaAltaTech: 34, importadoAltaTech: -22, pesquisaBonus: 15, satisfacao: { burguesia: 6 } } },
    "foco_bioeconomia":            { nome: "Bioeconomia Amazônica em Pé",            ramo: "Economia",        custoCP: 45, tempo: 5, req: [], desc: "Cadeias de açaí, castanha, fármacos e cosméticos com floresta viva.", efeito: { desmatamento: -22, softPower: 8, exportacao: 6, satisfacao: { ruralistas: 6, classe_media: 6 } } },
    "foco_reforma_estado":         { nome: "Reforma do Estado e Gestão",             ramo: "Institucional",   custoCP: 38, tempo: 4, req: [], desc: "Concursos por mérito, digitalização e corte de custeio.", efeito: { eficienciaAdm: 0.14, custoMaquinaMult: 0.92, satisfacao: { servidores: -8, classe_media: 8 } } },
    "foco_polo_hidrogenio":        { nome: "Hub Nacional de Hidrogênio Verde",       ramo: "Economia",        custoCP: 55, tempo: 6, req: ["tech_smart_grid"], desc: "Pecém, Suape e Açu como exportadores de energia limpa.", efeito: { exportacao: 12, investimento: 14, energiaLimpa: 8, softPower: 5 } },
    "foco_minerais_criticos":      { nome: "Estratégia de Minerais Críticos",        ramo: "Economia",        custoCP: 50, tempo: 5, req: ["foco_industria_base"], desc: "Lítio, nióbio, cobre e terras raras com beneficiamento local.", efeito: { ofertaMinerio: 20, exportacao: 10, dependenciaExterna: -8, atritoAmbiental: 10 } },

    /* --- RAMO: INFRAESTRUTURA & ENERGIA --- */
    "foco_pac_logistica":          { nome: "PAC Logística Integrada",                ramo: "Infraestrutura",  custoCP: 50, tempo: 5, req: [], desc: "Duplicações, contornos e eliminação de gargalos rodoviários.", efeito: { bonusInfraGeral: 10, acessoDelta: 0.08, custoFreteMult: 0.90 } },
    "foco_arco_norte":             { nome: "Arco Norte & Portos do Norte",           ramo: "Infraestrutura",  custoCP: 42, tempo: 4, req: ["foco_pac_logistica"], desc: "Escoamento de grãos por Itaqui, Barcarena e Santarém.", efeito: { exportacao: 10, custoFreteMult: 0.88, acessoDelta: 0.05 } },
    "foco_cabotagem":              { nome: "Programa de Cabotagem (BR do Mar)",      ramo: "Infraestrutura",  custoCP: 36, tempo: 4, req: [], desc: "Navegação costeira reduz custo e emissões do frete.", efeito: { custoFreteMult: 0.92, poluicao: -8, exportacao: 5 } },
    "foco_transicao_matriz":       { nome: "Transição da Matriz Elétrica",           ramo: "Infraestrutura",  custoCP: 48, tempo: 5, req: ["tech_energia_solar"], desc: "Solar, eólica, baterias e linhas de transmissão.", efeito: { energiaOferta: 18, riscoApagaoMult: 0.65, poluicao: -14 } },
    "foco_universalizar_agua":     { nome: "Água e Esgoto para Todos",               ramo: "Social",          custoCP: 44, tempo: 6, req: [], desc: "Saneamento universal com metas contratuais.", efeito: { saudeDelta: 9, pobrezaDelta: -3.2, aprovacaoDelta: 4, gastoPublico: 12 } },
    "foco_digitalizacao":          { nome: "Brasil Digital Soberano",                ramo: "Tecnologia",      custoCP: 40, tempo: 4, req: [], desc: "Fibra, 5G nacional, nuvem soberana e gov.br completo.", efeito: { pesquisaBonus: 12, eficienciaAdm: 0.10, alcanceDigital: 20 } },
    "foco_ferrovia_transcontinental": { nome: "Ferrovia Transcontinental",           ramo: "Infraestrutura",  custoCP: 75, tempo: 9, req: ["foco_ferrovias", "foco_minerais_criticos"], desc: "Atlântico–Pacífico: o maior projeto logístico da história nacional.", efeito: { acessoDelta: 0.14, exportacao: 18, softPower: 6, custoFreteMult: 0.82 } },

    /* --- RAMO: SOCIAL --- */
    "foco_fome_zero_2":            { nome: "Fome Zero Segunda Geração",              ramo: "Social",          custoCP: 34, tempo: 3, req: [], desc: "Cozinhas comunitárias, agricultura familiar e cesta garantida.", efeito: { pobrezaDelta: -4.5, insegurancaAlimentar: -8, aprovacaoDelta: 6, gastoSocial: 8 } },
    "foco_habitacao":              { nome: "Choque de Habitação Popular",            ramo: "Social",          custoCP: 42, tempo: 5, req: [], desc: "2 milhões de moradias e urbanização de favelas.", efeito: { aprovacaoDelta: 5, empregoDelta: 1.8, pobrezaDelta: -2.5, gastoPublico: 20 } },
    "foco_escola_tempo_integral":  { nome: "Escola em Tempo Integral",               ramo: "Social",          custoCP: 46, tempo: 6, req: ["foco_sus_educacao"], desc: "Metade da rede pública em jornada ampliada.", efeito: { bonusQualificacao: 10, evasaoMult: 0.80, criminalidade: -6, gastoSocial: 10 } },
    "foco_saude_primaria":         { nome: "Saúde Primária e Complexo Econômico",    ramo: "Social",          custoCP: 44, tempo: 5, req: [], desc: "Mais equipes, filas zeradas e produção nacional de fármacos.", efeito: { saudeDelta: 10, importadoQuimicos: -10, gastoSocial: 9, satisfacao: { informais: 10 } } },
    "foco_seguranca_cidadania":    { nome: "Segurança com Cidadania",                ramo: "Social",          custoCP: 40, tempo: 5, req: [], desc: "Prevenção, câmeras corporais e requalificação de territórios.", efeito: { reducaoCrime: 18, letalidadeMult: 0.75, direitosHumanos: 8, aprovacaoDelta: 3 } },
    "foco_qualificacao_massiva":   { nome: "Qualificação Profissional Massiva",      ramo: "Social",          custoCP: 38, tempo: 4, req: [], desc: "Sistema S, IFs e bolsas para requalificar 6 milhões de pessoas.", efeito: { bonusQualificacao: 12, desempregoDelta: -0.8, salarioReal: 2.0 } },

    /* --- RAMO: DEFESA & SEGURANÇA --- */
    "foco_industria_defesa":       { nome: "Base Industrial de Defesa",              ramo: "Defesa",          custoCP: 48, tempo: 5, req: ["foco_industria_base"], desc: "Nacionalização de motores, eletrônica e munição de precisão.", efeito: { dependenciaExterna: -18, materialBelicoOferta: 24, empregoDelta: 0.6 } },
    "foco_amazonia_azul":          { nome: "Amazônia Azul & Poder Naval",            ramo: "Defesa",          custoCP: 55, tempo: 6, req: [], desc: "Fragatas, submarinos convencionais e vigilância do pré-sal.", efeito: { poderNaval: 22, prontidaoDelta: 10, exportacao: 4 } },
    "foco_poder_aereo":            { nome: "Reaparelhamento do Poder Aéreo",         ramo: "Defesa",          custoCP: 52, tempo: 5, req: [], desc: "Caças, KC-390, drones MALE e defesa antiaérea.", efeito: { poderAereo: 24, prontidaoDelta: 12, gastoDefesa: 4 } },
    "foco_ciber_defesa":           { nome: "Comando Cibernético Nacional",           ramo: "Defesa",          custoCP: 36, tempo: 4, req: ["tech_drones_ciber"], desc: "Proteção de infraestrutura crítica e capacidade ofensiva.", efeito: { inteligenciaDelta: 14, prontidaoDelta: 8, contraespionagem: 12 } },
    "foco_fronteiras_blindadas":   { nome: "Fronteiras Blindadas",                   ramo: "Defesa",          custoCP: 44, tempo: 5, req: ["foco_sisfron"], desc: "Radares, drones, bases e integração com polícias.", efeito: { reducaoCrime: 22, contrabandoMult: 0.70, prontidaoDelta: 8 } },
    "foco_programa_espacial":      { nome: "Programa Espacial Brasileiro",           ramo: "Defesa",          custoCP: 62, tempo: 7, req: ["tech_satelites", "foco_poder_aereo"], desc: "Lançador VLM, satélites próprios e Alcântara comercial.", efeito: { softPower: 12, inteligenciaDelta: 10, pesquisaBonus: 18, marco: "espaco" } },
    "foco_dissuasao_estrategica":  { nome: "Dissuasão Estratégica",                  ramo: "Defesa",          custoCP: 80, tempo: 10, req: ["foco_submarino_nuclear", "foco_industria_defesa"], desc: "Tríade convencional de negação de acesso. ⚠ Observado pela AIEA.", efeito: { poderMilitar: 30, prontidaoDelta: 18, softPower: -6, riscoSancao: 12 } },

    /* --- RAMO: DIPLOMACIA --- */
    "foco_lideranca_sul_americana":{ nome: "Liderança Sul-Americana",                ramo: "Diplomacia",      custoCP: 40, tempo: 4, req: [], desc: "Integração física, energética e financeira da região.", efeito: { influenciaRegional: 14, softPower: 6, exportacao: 8 } },
    "foco_brics_plus":             { nome: "Aprofundamento do BRICS+",               ramo: "Diplomacia",      custoCP: 45, tempo: 5, req: [], desc: "Banco NDB, moedas locais e cooperação tecnológica.", efeito: { softPower: 8, financiamentoBarato: 8, atritoEUA: 10 } },
    "foco_assento_csonu":          { nome: "Assento Permanente no CS da ONU",        ramo: "Diplomacia",      custoCP: 90, tempo: 12, req: ["foco_lideranca_sul_americana", "foco_brics_plus"], desc: "A campanha histórica do G4. Vitória diplomática definitiva.", efeito: { softPower: 22, reputacao: 18, marco: "csnu" } },
    "foco_ocde":                   { nome: "Acessão à OCDE",                         ramo: "Diplomacia",      custoCP: 55, tempo: 7, req: ["foco_reforma_estado"], desc: "Padrões regulatórios elevam a confiança do investidor.", efeito: { riscoPaisDelta: -50, investimento: 16, atritoAgro: 8 } },
    "foco_diplomacia_climatica":   { nome: "Diplomacia Climática",                   ramo: "Diplomacia",      custoCP: 38, tempo: 4, req: [], desc: "Sedia agendas, vende créditos e capta fundos verdes.", efeito: { softPower: 10, financiamentoBarato: 6, investimento: 8 } },
    "foco_cooperacao_africa":      { nome: "Cooperação Atlântico Sul–África",        ramo: "Diplomacia",      custoCP: 34, tempo: 4, req: [], desc: "Exportação de serviços, defesa e agritech para a África.", efeito: { exportacao: 7, softPower: 7, influenciaRegional: 6 } }
  },

  /* ===================================================================
     2.13 — ÁRVORE TECNOLÓGICA
  ==================================================================== */
  tecnologias: {
    /* legado */
    "tech_energia_solar":     { nome: "Geração Solar & Eólica Distribuída", categoria: "Energia",       custo: 120, liberaMetodo: "solar_eolica",     desc: "Desbloqueia Expansão Solar.", req: [], efeitos: { energiaOferta: 0.08 } },
    "tech_smart_grid":        { nome: "Smart Grid & Hidrogênio Verde",      categoria: "Energia",       custo: 260, liberaMetodo: "hidrogenio_verde", desc: "Desbloqueia Hidrogênio Verde.", req: ["tech_energia_solar"], efeitos: { energiaOferta: 0.14, riscoApagao: -0.20 } },
    "tech_automacao":         { nome: "Automação Industrial & Robótica",    categoria: "Indústria",     custo: 150, liberaMetodo: "automacao_40",     desc: "Desbloqueia Indústria 4.0.", req: [], efeitos: { industriaProd: 0.12, emprego: -0.03 } },
    "tech_ia":                { nome: "Semicondutores & IA Industrial",     categoria: "Indústria",     custo: 320, liberaMetodo: "ia_industrial",    desc: "Desbloqueia Fábricas Autônomas.", req: ["tech_automacao", "tech_fabricacao_chips"], efeitos: { industriaProd: 0.22, pesquisaBonus: 0.10 } },
    "tech_bioinsumos":        { nome: "Biotecnologia & Bioinsumos",         categoria: "Agro",          custo: 140, liberaMetodo: "agro_precisao",    desc: "Desbloqueia Agricultura de Precisão.", req: [], efeitos: { agroProd: 0.14, importadoQuimicos: -0.12 } },
    "tech_drones_ciber":      { nome: "Enxames de Drones & Guerra Eletrônica", categoria: "Defesa",     custo: 200, liberaMetodo: null,               desc: "+20 prontidão bélica.", req: [], efeitos: { prontidao: 20, reducaoCrime: 8 } },

    /* expansão */
    "tech_nuclear_civil":     { nome: "Domínio do Ciclo Nuclear Civil",     categoria: "Energia",       custo: 340, liberaMetodo: "nuclear",          desc: "INB + Angra 3 + SMRs nacionais.", req: ["tech_smart_grid"], efeitos: { energiaOferta: 0.16, softPower: 3 } },
    "tech_armazenamento":     { nome: "Baterias & Armazenamento em Escala", categoria: "Energia",       custo: 210, liberaMetodo: null,               desc: "Estabiliza a matriz intermitente.", req: ["tech_energia_solar"], efeitos: { riscoApagao: -0.25, energiaOferta: 0.06 } },
    "tech_transmissao":       { nome: "UHV e Transmissão de Longa Distância",categoria: "Infraestrutura",custo: 180, liberaMetodo: null,               desc: "Leva energia do Norte ao Sudeste com perdas mínimas.", req: [], efeitos: { energiaOferta: 0.08, custoEnergia: -0.06 } },
    "tech_dessalinizacao":    { nome: "Dessalinização e Reúso",             categoria: "Infraestrutura",custo: 150, liberaMetodo: null,               desc: "Segurança hídrica no semiárido.", req: [], efeitos: { riscoDesastre: -0.12, agroProd: 0.05 } },
    "tech_tunelamento":       { nome: "Tunelamento e Obras de Arte Especiais", categoria: "Infraestrutura", custo: 190, liberaMetodo: null,         desc: "−15% custo e tempo em obras de serra e metrô.", req: [], efeitos: { obrasCustoMult: 0.85 } },
    "tech_ferroviaria":       { nome: "Tração Ferroviária Moderna",         categoria: "Infraestrutura",custo: 200, liberaMetodo: null,             desc: "Locomotivas híbridas e bitola mista.", req: ["tech_tunelamento"], efeitos: { custoFreteMult: 0.88, acessoDelta: 0.06 } },
    "tech_portos_40":         { nome: "Portos 4.0 e Automação",             categoria: "Infraestrutura",custo: 170, liberaMetodo: null,             desc: "+22% throughput portuário.", req: [], efeitos: { exportacao: 0.08, custoFreteMult: 0.94 } },

    "tech_aco_verde":         { nome: "Siderurgia de Baixo Carbono",        categoria: "Indústria",     custo: 240, liberaMetodo: null,               desc: "Hidrogênio no lugar de carvão na redução.", req: ["tech_smart_grid"], efeitos: { poluicao: -0.20, industriaProd: 0.06 } },
    "tech_fabricacao_chips":  { nome: "Fabricação de Semicondutores",       categoria: "Indústria",     custo: 420, liberaMetodo: null,               desc: "Fábrica de nodos maduros (28–14 nm).", req: ["tech_automacao"], efeitos: { ofertaAltaTech: 0.28, importadoAltaTech: -0.20 } },
    "tech_biotecnologia":     { nome: "Biotecnologia e Genômica",           categoria: "Indústria",     custo: 260, liberaMetodo: null,               desc: "Fármacos biológicos, vacinas e sementes.", req: ["tech_bioinsumos"], efeitos: { saudeDelta: 8, exportacao: 0.05 } },
    "tech_defesa_nacional":   { nome: "Integração da Base de Defesa",       categoria: "Defesa",        custo: 220, liberaMetodo: "nacional",         desc: "Motores, radares e eletrônica embarcada nacionais.", req: [], efeitos: { dependenciaExterna: -0.18, materialBelicoOferta: 0.15 } },
    "tech_mineracao_segura":  { nome: "Mineração Segura e a Seco",          categoria: "Indústria",     custo: 180, liberaMetodo: "barragem_segura",  desc: "Elimina barragens a montante.", req: [], efeitos: { riscoDesastre: -0.30 } },
    "tech_plataformas":       { nome: "Plataformas Digitais Nacionais",     categoria: "Digital",       custo: 160, liberaMetodo: "digitalizado",      desc: "Pix 2.0, identidade digital e cloud soberana.", req: [], efeitos: { eficienciaAdm: 0.08, servicosProd: 0.10 } },
    "tech_ia_governamental":  { nome: "IA para Políticas Públicas",         categoria: "Digital",       custo: 230, liberaMetodo: null,               desc: "Detecção de fraude, otimização de gasto e telemetria preditiva.", req: ["tech_ia"], efeitos: { eficienciaGasto: 0.12, riscoEscandalo: -0.15 } },
    "tech_ciber_ofensiva":    { nome: "Capacidade Cibernética Ofensiva",    categoria: "Defesa",        custo: 280, liberaMetodo: null,               desc: "Ferramentas de intrusão e negação.", req: ["tech_drones_ciber"], efeitos: { inteligenciaDelta: 16, prontidao: 8 } },
    "tech_satelites":         { nome: "Constelação de Satélites Própria",   categoria: "Espacial",      custo: 300, liberaMetodo: null,               desc: "Observação, comunicações e soberania orbital.", req: ["tech_drones_ciber"], efeitos: { inteligenciaDelta: 12, acessoDelta: 0.04, softPower: 5 } },
    "tech_lancadores":        { nome: "Veículos Lançadores (VLM/S-80)",     categoria: "Espacial",      custo: 380, liberaMetodo: null,               desc: "Acesso autônomo ao espaço a partir de Alcântara.", req: ["tech_satelites"], efeitos: { softPower: 8, marco: "espaco" } },
    "tech_agro_clima":        { nome: "Agro Adaptado às Mudanças Climáticas",categoria: "Agro",         custo: 200, liberaMetodo: "agro_regenerativo",desc: "ILPF, cultivares resistentes e carbono no solo.", req: ["tech_bioinsumos"], efeitos: { agroProd: 0.12, riscoDesastre: -0.14 } },
    "tech_irrigacao":         { nome: "Irrigação de Alta Eficiência",       categoria: "Agro",          custo: 130, liberaMetodo: null,               desc: "Gotejamento e sensores: −40% uso de água.", req: [], efeitos: { agroProd: 0.08, riscoDesastre: -0.08 } },
    "tech_proteina_alternativa":{ nome: "Proteína Alternativa",             categoria: "Agro",          custo: 170, liberaMetodo: null,               desc: "Nova fronteira exportadora de alimentos.", req: ["tech_biotecnologia"], efeitos: { exportacao: 0.04, poluicao: -0.05 } },
    "tech_vacinas":           { nome: "Produção Nacional de IFA e Vacinas", categoria: "Saúde",         custo: 240, liberaMetodo: null,               desc: "Fim da dependência em pandemias.", req: ["tech_biotecnologia"], efeitos: { riscoPandemia: -0.35, saudeDelta: 10 } },
    "tech_saude_digital":     { nome: "Saúde Digital e Telessaúde",         categoria: "Saúde",         custo: 140, liberaMetodo: null,               desc: "Prontuário único nacional e atendimento remoto.", req: ["tech_plataformas"], efeitos: { saudeDelta: 6, eficienciaGasto: 0.05 } },
    "tech_educacional":       { nome: "Tecnologias Educacionais Adaptativas",categoria: "Educação",     custo: 130, liberaMetodo: null,               desc: "Trilhas personalizadas e avaliação contínua.", req: ["tech_plataformas"], efeitos: { bonusQualificacao: 8, evasaoMult: 0.90 } },
    "tech_idiomas_ia":        { nome: "IA em Língua Portuguesa (soberana)", categoria: "Digital",       custo: 210, liberaMetodo: null,               desc: "Modelos nacionais: reduz dependência de big techs.", req: ["tech_ia"], efeitos: { pesquisaBonus: 0.12, softPower: 3 } },
    "tech_seguranca_publica": { nome: "Videomonitoramento Inteligente",     categoria: "Defesa",        custo: 150, liberaMetodo: null,               desc: "Reconhecimento de placas, armas e foragidos.", req: ["tech_plataformas"], efeitos: { reducaoCrime: 0.12, direitosHumanos: -3 } },
    "tech_blindados":         { nome: "Blindados de Nova Geração",          categoria: "Defesa",        custo: 230, liberaMetodo: null,               desc: "Substitui frota obsoleta com conteúdo nacional.", req: ["tech_defesa_nacional"], efeitos: { poderTerrestre: 18, emprego: 0.01 } },
    "tech_naval":             { nome: "Construção Naval Avançada",          categoria: "Defesa",        custo: 270, liberaMetodo: null,               desc: "Fragatas e submarinos em série.", req: ["tech_defesa_nacional"], efeitos: { poderNaval: 20 } },
    "tech_aeronautica":       { nome: "Aeronáutica de 5ª Geração",          categoria: "Defesa",        custo: 460, liberaMetodo: null,               desc: "Caça nacional em parceria com transferência tecnológica.", req: ["tech_aeroespacial"], efeitos: { poderAereo: 26 } },
    "tech_aeroespacial":      { nome: "Domínio Aeroespacial",               categoria: "Espacial",      custo: 250, liberaMetodo: null,               desc: "Motores, materiais compostos e aviônica.", req: ["tech_defesa_nacional"], efeitos: { pesquisaBonus: 0.08, exportacao: 0.03 } },
    "tech_institucional":     { nome: "Gestão Pública Baseada em Evidências",categoria: "Institucional",custo: 110, liberaMetodo: null,               desc: "Avaliação obrigatória de toda política pública.", req: [], efeitos: { eficienciaGasto: 0.08, estabilidade: 4 } }
  },

  /* ===================================================================
     2.14 — CONSTRUÇÕES (aba Território > Obras)
  ==================================================================== */
  construcoes: {
    "termica":     { nome: "Usina Termelétrica",       icon: "🏭", custo: 6.0,  meses: 14, slot: "energia",   efeitos: { energiaProd: 1.2, poluicao: 12 }, reqTech: null,               desc: "Rápida e cara de operar; eleva tarifa e emissões." },
    "solar":       { nome: "Parque Solar",             icon: "☀️", custo: 3.0,  meses: 9,  slot: "energia",   efeitos: { energiaProd: 0.8, energiaLimpa: 0.8 }, reqTech: "tech_energia_solar", desc: "Barato e limpo; intermitente." },
    "eolica":      { nome: "Parque Eólico",            icon: "💨", custo: 4.0,  meses: 10, slot: "energia",   efeitos: { energiaProd: 1.0, energiaLimpa: 1.0 }, reqTech: "tech_energia_solar", desc: "Ótimo no litoral NE; conflito com comunidades." },
    "hidro":       { nome: "Hidrelétrica",             icon: "🌊", custo: 18.0, meses: 30, slot: "energia",   efeitos: { energiaProd: 4.5, energiaLimpa: 4.5, riscoAmbiental: 8 }, reqTech: null, desc: "Base firme e barata, alto impacto e prazo." },
    "nuclear":     { nome: "Módulo Nuclear (SMR)",     icon: "☢️", custo: 28.0, meses: 42, slot: "energia",   efeitos: { energiaProd: 3.8, energiaLimpa: 3.8 }, reqTech: "tech_nuclear_civil", reqFoco: null, desc: "Exige domínio do ciclo e licenciamento internacional." },
    "porto":       { nome: "Porto / Terminal",         icon: "⚓", custo: 7.0,  meses: 16, slot: "civil",     efeitos: { exportacao: 8, acesso: 0.06, emprego: 0.4 }, reqTech: null, reqTerreno: ["Litoral"], desc: "Só em província litorânea; destrava exportações." },
    "ferrovia":    { nome: "Ferrovia (trecho)",        icon: "🚆", custo: 12.0, meses: 24, slot: "civil",    efeitos: { acesso: 0.10, custoFrete: -0.08 }, reqTech: null, desc: "O maior ganho logístico de longo prazo." },
    "rodovia":     { nome: "Rodovia / Duplicação",     icon: "🛣️", custo: 4.0,  meses: 10, slot: "civil",    efeitos: { acesso: 0.05, custoFrete: -0.04, emprego: 0.6 }, reqTech: null, desc: "Rápida, visível e politicamente rentável." },
    "aeroporto":   { nome: "Aeroporto Regional",       icon: "✈️", custo: 3.0,  meses: 12, slot: "civil",     efeitos: { acesso: 0.04, turismo: 6, emprego: 0.2 }, reqTech: null, desc: "Integra o interior e impulsiona turismo." },
    "refinaria":   { nome: "Refinaria",                icon: "🛢️", custo: 22.0, meses: 36, slot: "civil",    efeitos: { combustivelOferta: 18, importadoEnergia: -8, poluicao: 14 }, reqTech: null, desc: "Reduz a importação de derivados e a pressão cambial." },
    "industria":   { nome: "Distrito Industrial",      icon: "🏗️", custo: 9.0,  meses: 20, slot: "civil",    efeitos: { industriaProd: 8, emprego: 2.4, poluicao: 6 }, reqTech: null, desc: "Absorve mão de obra e eleva a complexidade econômica." },
    "universidade":{ nome: "Universidade Federal",     icon: "🎓", custo: 5.0,  meses: 18, slot: "civil",    efeitos: { qualificacao: 6, pesquisa: 1.5, aprovacao: 2 }, reqTech: null, desc: "Efeito lento e cumulativo sobre produtividade." },
    "hospital":    { nome: "Hospital Regional",        icon: "🏥", custo: 2.0,  meses: 12, slot: "civil",    efeitos: { saude: 5, aprovacao: 3 }, reqTech: null, desc: "Reduz fila e mortalidade; forte retorno político." },
    "escola":      { nome: "Complexo Educacional",     icon: "🏫", custo: 1.0,  meses: 8,  slot: "civil",    efeitos: { educacao: 4, qualificacao: 3, aprovacao: 2 }, reqTech: null, desc: "Custo baixo, impacto distribuído." },
    "datacenter":  { nome: "Data Center Soberano",     icon: "🖥️", custo: 6.0,  meses: 14, slot: "civil",    efeitos: { pesquisa: 1.2, digital: 10, energiaCons: 0.4 }, reqTech: "tech_plataformas", desc: "Exige energia barata e água; gera soberania digital." },
    "base":        { nome: "Base Militar",             icon: "🪖", custo: 8.0,  meses: 20, slot: "militar",  efeitos: { prontidao: 6, defesaLocal: 15, emprego: 0.3 }, reqTech: null, desc: "Projeção de presença em fronteira e litoral." },
    "irrigacao":   { nome: "Perímetro de Irrigação",   icon: "💧", custo: 3.0,  meses: 12, slot: "civil",    efeitos: { agroProd: 10, riscoSeca: -0.15, emprego: 0.5 }, reqTech: "tech_irrigacao", desc: "Transforma o semiárido em polo agrícola." },
    "saneamento":  { nome: "Saneamento Universal",     icon: "🚰", custo: 5.0,  meses: 16, slot: "civil",    efeitos: { saude: 6, pobreza: -1.5, aprovacao: 3 }, reqTech: null, desc: "Menor visibilidade política, maior retorno social." },
    "habitacao":   { nome: "Conjunto Habitacional",    icon: "🏘️", custo: 4.0,  meses: 14, slot: "civil",    efeitos: { emprego: 1.2, pobreza: -1.8, aprovacao: 4 }, reqTech: null, desc: "Emprego imediato na construção civil." },
    "delegacia":   { nome: "Delegacia Integrada",      icon: "🚔", custo: 0.8,  meses: 8,  slot: "civil",    efeitos: { criminalidade: -4, aprovacao: 2 }, reqTech: null, desc: "Presença ostensiva e investigação local." },
    "presidio":    { nome: "Penitenciária Federal",    icon: "⛓️", custo: 3.5,  meses: 18, slot: "civil",    efeitos: { criminalidade: -6, superlotacao: -12 }, reqTech: null, desc: "Isola lideranças de facções." },
    "turismo":     { nome: "Equipamento Turístico",    icon: "🧳", custo: 2.5,  meses: 12, slot: "civil",    efeitos: { turismo: 10, servicosProd: 4, emprego: 0.8 }, reqTech: null, desc: "Gera emprego rápido em regiões de beleza natural." },
    "centro_pesquisa": { nome: "Centro de Pesquisa",   icon: "🔬", custo: 7.0,  meses: 22, slot: "civil",    efeitos: { pesquisa: 3.0, qualificacao: 5 }, reqTech: null, desc: "Alavanca toda a árvore tecnológica." },
    "hub_logistico": { nome: "Hub Logístico Multimodal", icon: "📦", custo: 6.5, meses: 18, slot: "civil",  efeitos: { acesso: 0.08, custoFrete: -0.06, exportacao: 5 }, reqTech: "tech_portos_40", desc: "Integra rodovia, ferrovia e porto seco." }
  },

  /* ===================================================================
     2.15 — GRANDES PROJETOS NACIONAIS (megaprojetos)
  ==================================================================== */
  megaprojetos: {
    "angra3":       { nome: "Angra 3",                        tipo: "Energia",     custoTotal: 24.0, progressoInicial: 0.78, mesesRestantes: 42, efeitos: { energiaProd: 2.4 }, reqTech: "tech_nuclear_civil", desc: "Obra paralisada há décadas; terminar exige aporte e licenciamento." },
    "transposicao": { nome: "Transposição do São Francisco",  tipo: "Hídrico",     custoTotal: 12.0, progressoInicial: 0.94, mesesRestantes: 14, efeitos: { agroProd: 8, riscoSeca: -0.20, aprovacao: 4 }, reqTech: null, desc: "Segurança hídrica para 12 milhões de pessoas." },
    "fiol":         { nome: "FIOL — Ferrovia de Integração Oeste-Leste", tipo: "Logística", custoTotal: 18.0, progressoInicial: 0.61, mesesRestantes: 48, efeitos: { acesso: 0.09, exportacao: 9 }, reqTech: null, desc: "Conecta o oeste baiano ao porto de Ilhéus." },
    "alcantara":    { nome: "Centro Espacial de Alcântara",   tipo: "Espacial",    custoTotal: 9.0,  progressoInicial: 0.34, mesesRestantes: 40, efeitos: { softPower: 6, pesquisa: 2.0 }, reqTech: "tech_lancadores", desc: "Melhor latitude do mundo para lançamentos equatoriais." },
    "prosub":       { nome: "PROSUB — Submarino Nuclear",     tipo: "Defesa",      custoTotal: 40.0, progressoInicial: 0.47, mesesRestantes: 72, efeitos: { poderNaval: 28, prontidao: 10 }, reqTech: "tech_naval", desc: "Dissuasão estratégica de segunda capacidade." },
    "ceitec":       { nome: "CEITEC 2.0 — Semicondutores",    tipo: "Tecnologia",  custoTotal: 15.0, progressoInicial: 0.12, mesesRestantes: 54, efeitos: { ofertaAltaTech: 22, importadoAltaTech: -18 }, reqTech: "tech_fabricacao_chips", desc: "Retomada da fábrica de chips de Porto Alegre." },
    "ferrovia_norte_sul": { nome: "Ferrovia Norte-Sul (trecho sul)", tipo: "Logística", custoTotal: 14.0, progressoInicial: 0.68, mesesRestantes: 30, efeitos: { acesso: 0.08, custoFrete: -0.07 }, reqTech: null, desc: "Espinha dorsal do escoamento de grãos." },
    "gasoduto_rota4": { nome: "Rota 4 — Gás do Pré-Sal",      tipo: "Energia",     custoTotal: 11.0, progressoInicial: 0.40, mesesRestantes: 36, efeitos: { energiaProd: 1.8, importadoEnergia: -6 }, reqTech: null, desc: "Gás nacional substitui GNL importado." },
    "metropole_sp": { nome: "Expansão Metroviária de SP",     tipo: "Mobilidade",  custoTotal: 20.0, progressoInicial: 0.52, mesesRestantes: 60, efeitos: { aprovacao: 5, produtividade: 3 }, reqTech: "tech_tunelamento", desc: "Reduz tempo de deslocamento de 20 milhões de pessoas." },
    "dessalinizacao_ne": { nome: "Cinturão de Dessalinização do NE", tipo: "Hídrico", custoTotal: 8.0, progressoInicial: 0.18, mesesRestantes: 44, efeitos: { riscoSeca: -0.18, aprovacao: 3 }, reqTech: "tech_dessalinizacao", desc: "Água potável no semiárido." },
    "satelite_amazonia": { nome: "Satélite de Monitoramento da Amazônia", tipo: "Espacial", custoTotal: 5.0, progressoInicial: 0.55, mesesRestantes: 22, efeitos: { inteligencia: 8, desmatamento: -12 }, reqTech: "tech_satelites", desc: "Vigilância orbital em tempo quase real." },
    "sisfron_fase2": { nome: "SISFRON Fase 2",                tipo: "Defesa",      custoTotal: 13.0, progressoInicial: 0.30, mesesRestantes: 48, efeitos: { prontidao: 8, reducaoCrime: 10 }, reqTech: "tech_drones_ciber", desc: "Cobertura total das fronteiras terrestres." }
  },

  /* ===================================================================
     2.16 — IMPOSTOS (aba Economia > Tributação)
  ==================================================================== */
  impostosDefinicoes: {
    "irpf":       { nome: "IRPF — tabela progressiva",     unidade: "%",      base: 27.5, min: 15, max: 35, step: 0.5, arrecadacaoBase: 24.0, elasticidade: 0.55, impactos: { classe_media: -1.0, burguesia: -0.8, servidores: -0.6 }, evasaoBase: 0.08, requerLei: false, desc: "Principal imposto direto sobre a renda do trabalho." },
    "irpj":       { nome: "IRPJ + CSLL",                   unidade: "%",      base: 34,   min: 15, max: 45, step: 1,   arrecadacaoBase: 34.0, elasticidade: 0.48, impactos: { burguesia: -1.4, classe_media: -0.3 }, evasaoBase: 0.14, investimentoElasticidade: -0.35, requerLei: true, desc: "Tributa o lucro das empresas; afeta diretamente o investimento." },
    "consumo":    { nome: "Impostos sobre consumo (CBS/IBS)", unidade: "%",   base: 26.5, min: 10, max: 40, step: 0.5, arrecadacaoBase: 61.0, elasticidade: 0.22, impactos: { informais: -1.8, operarios: -1.4, ruralistas: -0.9, classe_media: -0.8, burguesia: -0.4 }, regressivo: true, requerLei: true, desc: "Regressivo: pesa mais sobre os mais pobres." },
    "ipi":        { nome: "IPI industrial",                unidade: "%",      base: 8,    min: 0,  max: 25, step: 1,   arrecadacaoBase: 7.0,  elasticidade: 0.40, impactos: { operarios: -0.3, burguesia: -0.4 }, requerLei: false, desc: "Seletivo; protege ou pune a indústria nacional." },
    "export":     { nome: "Taxação de exportações",        unidade: "%",      base: 0,    min: 0,  max: 20, step: 1,   arrecadacaoBase: 0.0,  elasticidade: 0.60, impactos: { burguesia: -2.0, ruralistas: -2.2 }, cambioEfeito: -0.03, requerLei: true, desc: "Arrecada rápido, mas desestimula o agro e aprecia menos o câmbio." },
    "combustivel":{ nome: "CIDE combustíveis",            unidade: "R$/L",   base: 0.34, min: 0,  max: 1.50, step: 0.01, arrecadacaoBase: 3.0, elasticidade: 0.30, impactos: { informais: -1.2, operarios: -0.9, classe_media: -0.6 }, inflacaoPassThrough: 0.35, requerLei: false, desc: "Sensível: historicamente gera paralisações de caminhoneiros." },
    "dividendos": { nome: "Tributo sobre dividendos",      unidade: "%",      base: 0,    min: 0,  max: 30, step: 1,   arrecadacaoBase: 0.0,  elasticidade: 0.70, impactos: { burguesia: -2.4, classe_media: -0.2 }, fugaCapitalRisco: 0.25, requerLei: true, desc: "Coloca o Brasil no padrão OCDE; risco de elisão." },
    "fortunas":   { nome: "Grandes fortunas",              unidade: "%",      base: 0,    min: 0,  max: 3,  step: 0.1, arrecadacaoBase: 0.0,  elasticidade: 0.90, impactos: { burguesia: -3.0, informais: 0.8 }, fugaCapitalRisco: 0.45, judicializacao: 30, requerLei: true, desc: "Baixa arrecadação efetiva e altíssimo atrito político." },
    "carbono":    { nome: "Taxa de carbono",               unidade: "R$/t",   base: 0,    min: 0,  max: 300, step: 10, arrecadacaoBase: 0.0, elasticidade: 0.35, impactos: { burguesia: -0.9, ruralistas: -1.1, classe_media: -0.3 }, efeitos: { poluicao: -0.20, softPower: 6 }, requerLei: true, desc: "Gera receita verde e melhora a imagem externa." },
    "digital":    { nome: "Taxa digital (big techs)",      unidade: "%",      base: 0,    min: 0,  max: 15, step: 1,   arrecadacaoBase: 0.0,  elasticidade: 0.60, impactos: { classe_media: -0.3, burguesia: -0.4 }, atritoDiplomatico: { USA: -6 }, requerLei: true, desc: "Arrecada, mas provoca retaliação comercial dos EUA." }
  },

  receitasRubricas: {
    "ir":           { nome: "Imposto de Renda (PF/PJ)",     base: 58.0, elasticidade: 0.72, ligada: ["irpf", "irpj"] },
    "contrib":      { nome: "Contribuições sociais",        base: 52.0, elasticidade: 0.55, ligada: [] },
    "icms-etc":     { nome: "Impostos sobre produção",      base: 34.0, elasticidade: 0.48, ligada: ["ipi", "consumo"] },
    "dividendos":   { nome: "Dividendos de estatais",       base: 9.0,  elasticidade: 0.30, ligada: [] },
    "royalties":    { nome: "Royalties & participações",    base: 12.0, elasticidade: 0.65, ligada: ["combustivel"] },
    "concessoes":   { nome: "Concessões e outorgas",        base: 6.0,  elasticidade: 0.20, ligada: [] },
    "outras":       { nome: "Outras receitas",              base: 25.0, elasticidade: 0.30, ligada: [] }
  },

  despesasRubricas: {
    "previdencia":  { nome: "Previdência (RGPS/RPPS)",      base: 68.0, bloqueavel: "nao",     indexada: true,  desc: "Cresce com demografia e salário mínimo." },
    "pessoal":      { nome: "Pessoal e encargos",           base: 32.0, bloqueavel: "parcial",  indexada: true,  desc: "Reajustes negociados com servidores." },
    "saude":        { nome: "Saúde (SUS)",                  base: 21.0, bloqueavel: "minimo",   piso: 0.15,      desc: "Piso constitucional vinculado à receita." },
    "educacao":     { nome: "Educação",                     base: 15.0, bloqueavel: "minimo",   piso: 0.18,      desc: "Piso constitucional e Fundeb." },
    "juros":        { nome: "Juros da dívida",              base: 44.0, bloqueavel: "nao",     indexada: true,  desc: "Função direta da Selic e do câmbio." },
    "transferencias":{ nome: "Transferências a Estados/Mun.", base: 18.0, bloqueavel: "parcial", indexada: true, desc: "FPE, FPM e repasses obrigatórios." },
    "investimento": { nome: "Investimentos (PAC)",          base: 7.0,  bloqueavel: "sim",     discricionaria: true, desc: "Alavanca crescimento e aprovação." },
    "defesa":       { nome: "Defesa nacional",              base: 9.0,  bloqueavel: "sim",     discricionaria: true, desc: "Custeio, reaparelhamento e operações." },
    "social":       { nome: "Programas sociais",            base: 17.0, bloqueavel: "parcial", discricionaria: true, desc: "Transferências de renda e segurança alimentar." }
  },

  /* ===================================================================
     2.17 — ESTATAIS
  ==================================================================== */
  estatais: {
    "petrobras":   { nome: "Petrobras",              setor: "Energia",     controlePublico: 50.2, lucroAnual: 92.0, eficiencia: 68, riscoGovernanca: 42, empregados: 45000, dividendosAoTesouro: 22.0, desc: "Petróleo, gás e refino. Fonte de dividendos e de pressão política.", acoes: { privatizar: { receita: 380, impacto: { burguesia: 14, operarios: -12, nacionalismo: -10 } }, precosAdministrados: { efeito: { inflacao: -0.5, lucro: -18 } }, capitalizar: { custo: 30 } } },
    "eletrobras":  { nome: "Eletrobras",             setor: "Energia",     controlePublico: 42.0, lucroAnual: 14.0, eficiencia: 74, riscoGovernanca: 22, empregados: 12000, dividendosAoTesouro: 2.4, desc: "Privatizada em 2022, mas a União mantém golden share e parte do capital.", acoes: { venderParticipacao: { receita: 26 }, recomprar: { custo: 40 } } },
    "banco_brasil":{ nome: "Banco do Brasil",         setor: "Financeiro",  controlePublico: 47.5, lucroAnual: 36.0, eficiencia: 79, riscoGovernanca: 20, empregados: 86000, dividendosAoTesouro: 7.5, desc: "Crédito rural e folha do funcionalismo.", acoes: { expandirCreditoRural: { custo: 12, efeito: { agroProd: 6, ruralistas: 12 } } } },
    "caixa":       { nome: "Caixa Econômica Federal", setor: "Financeiro",  controlePublico: 100,  lucroAnual: 22.0, eficiencia: 66, riscoGovernanca: 34, empregados: 84000, dividendosAoTesouro: 4.0, desc: "Habitação, FGTS e pagamento de benefícios sociais.", acoes: { financiarHabitacao: { custo: 18, efeito: { aprovacao: 4, emprego: 0.8 } } } },
    "bndes":       { nome: "BNDES",                   setor: "Financeiro",  controlePublico: 100,  lucroAnual: 18.0, eficiencia: 72, riscoGovernance: 26, empregados: 2600, dividendosAoTesouro: 3.2, desc: "Banca de fomento de longo prazo.", acoes: { linhaIndustrial: { custo: 20, efeito: { industriaProd: 8, emprego: 1.2 } }, linhaVerde: { custo: 14, efeito: { energiaLimpa: 6, softPower: 3 } } } },
    "correios":    { nome: "Correios",                setor: "Logística",   controlePublico: 100,  lucroAnual: -1.8, eficiencia: 44, riscoGovernanca: 38, empregados: 82000, dividendosAoTesouro: 0, desc: "Universalização postal com déficit crônico.", acoes: { privatizar: { receita: 12, impacto: { servidores: -18, operarios: -8 } }, reestruturar: { custo: 8, efeito: { eficiencia: 12 } } } },
    "embrapa":     { nome: "Embrapa",                 setor: "Pesquisa",    controlePublico: 100,  lucroAnual: 0,    eficiencia: 91, riscoGovernanca: 8,  empregados: 9200, dividendosAoTesouro: 0, desc: "Pesquisa agropecuária de classe mundial.", acoes: { ampliar: { custo: 4, efeito: { agroProd: 5, pesquisa: 1.0 } } } },
    "infraero":    { nome: "Infraero",                setor: "Logística",   controlePublico: 100,  lucroAnual: -0.9, eficiencia: 51, riscoGovernanca: 30, empregados: 4200, dividendosAoTesouro: 0, desc: "Administra aeroportos não concedidos.", acoes: { conceder: { receita: 9, efeito: { acesso: 0.03 } } } },
    "serpro":      { nome: "Serpro",                  setor: "Digital",     controlePublico: 100,  lucroAnual: 1.6,  eficiencia: 78, riscoGovernanca: 14, empregados: 8400, dividendosAoTesouro: 0.6, desc: "Tecnologia da informação do governo federal.", acoes: { nuvemSoberana: { custo: 6, efeito: { digital: 12, inteligencia: 4 } } } },
    "dataprev":    { nome: "Dataprev",                setor: "Digital",     controlePublico: 100,  lucroAnual: 0.8,  eficiencia: 71, riscoGovernanca: 18, empregados: 3100, dividendosAoTesouro: 0.3, desc: "Processa a Previdência e os benefícios sociais.", acoes: { modernizar: { custo: 3, efeito: { eficienciaGasto: 0.04 } } } },
    "casa_moeda":  { nome: "Casa da Moeda",           setor: "Industrial",  controlePublico: 100,  lucroAnual: 0.5,  eficiencia: 63, riscoGovernanca: 24, empregados: 2100, dividendosAoTesouro: 0.2, desc: "Cédulas, moedas, passaportes e selos fiscais.", acoes: {} },
    "nuclep":      { nome: "NUCLEP",                  setor: "Defesa",      controlePublico: 100,  lucroAnual: 0.3,  eficiencia: 70, riscoGovernanca: 16, empregados: 1900, dividendosAoTesouro: 0, desc: "Equipamentos pesados e casco do submarino nuclear.", acoes: { ampliar: { custo: 7, efeito: { poderNaval: 6, industriaDefesa: 8 } } } },
    "itaipu":      { nome: "Itaipu Binacional",       setor: "Energia",     controlePublico: 50,   lucroAnual: 8.0,  eficiencia: 93, riscoGovernanca: 10, empregados: 3300, dividendosAoTesouro: 1.6, desc: "Tratado com o Paraguai: renegociação em 2023 e anexos financeiros.", acoes: { renegociarTratado: { efeito: { softPower: -3, energiaCusto: -0.05, atritoDiplomatico: { PRY: -14 } } } } },
    "codevasf":    { nome: "Codevasf",                setor: "Infra",       controlePublico: 100,  lucroAnual: 0,    eficiencia: 48, riscoGovernanca: 52, empregados: 2400, dividendosAoTesouro: 0, desc: "Desenvolvimento de bacias — historicamente usada para barganha política.", acoes: { irrigacao: { custo: 5, efeito: { agroProd: 4, riscoSeca: -0.08 } } } },
    "conab":       { nome: "Conab",                   setor: "Agro",        controlePublico: 100,  lucroAnual: -0.4, eficiencia: 60, riscoGovernanca: 22, empregados: 1800, dividendosAoTesouro: 0, desc: "Estoques reguladores e política de abastecimento.", acoes: { formarEstoques: { custo: 6, efeito: { inflacaoAlimentos: -1.2, segurancaAlimentar: 6 } } } },
    "hemobras":    { nome: "Hemobras",                setor: "Saúde",       controlePublico: 100,  lucroAnual: 0,    eficiencia: 66, riscoGovernanca: 18, empregados: 700,  dividendosAoTesouro: 0, desc: "Hemoderivados e biofármacos.", acoes: { ampliar: { custo: 3, efeito: { saude: 4, importadoQuimicos: -3 } } } },
    "ebc":         { nome: "EBC — Comunicação Pública", setor: "Mídia",    controlePublico: 100,  lucroAnual: -0.6, eficiencia: 47, riscoGovernanca: 40, empregados: 1900, dividendosAoTesouro: 0, desc: "TV e rádio públicas: alcance e credibilidade em disputa.", acoes: { reformular: { custo: 2, efeito: { alcanceDigital: 6, polarizacao: -3 } } } },
    "ppsa":        { nome: "PPSA — Pré-Sal",          setor: "Energia",     controlePublico: 100,  lucroAnual: 4.2,  eficiencia: 84, riscoGovernanca: 12, empregados: 120, dividendosAoTesouro: 3.8, desc: "Gestora dos contratos de partilha do pré-sal.", acoes: {} }
  },

  /* ===================================================================
     2.18 — JUDICIÁRIO E ÓRGÃOS DE CONTROLE
  ==================================================================== */
  judiciario: {
    stfMinistros: [
      { id: "stf1",  nome: "Min. Luís Barreto Fontes",   perfil: "Garantista",        relacao: 52, ativismo: 0.62, idade: 61 },
      { id: "stf2",  nome: "Min. Cármen Ribeiro Salles", perfil: "Técnica",           relacao: 68, ativismo: 0.38, idade: 66 },
      { id: "stf3",  nome: "Min. André Moraes Prado",    perfil: "Conservador",       relacao: 31, ativismo: 0.81, idade: 54 },
      { id: "stf4",  nome: "Min. Rosa Campos Weber",     perfil: "Progressista",      relacao: 71, ativismo: 0.55, idade: 63 },
      { id: "stf5",  nome: "Min. Gilmar Teixeira Alves", perfil: "Perfil econômico",  relacao: 49, ativismo: 0.70, idade: 69 },
      { id: "stf6",  nome: "Min. Dias Toffoli Nunes",    perfil: "Institucional",     relacao: 58, ativismo: 0.44, idade: 57 },
      { id: "stf7",  nome: "Min. Alexandre Moraes Lima", perfil: "Ativista",          relacao: 44, ativismo: 0.93, idade: 56 },
      { id: "stf8",  nome: "Min. Nunes Marques Souza",   perfil: "Formalista",        relacao: 36, ativismo: 0.29, idade: 53 },
      { id: "stf9",  nome: "Min. Flávia Dino Costa",     perfil: "Garantista",        relacao: 64, ativismo: 0.48, idade: 51 },
      { id: "stf10", nome: "Min. Cristiano Zanin Rocha", perfil: "Perfil técnico",   relacao: 61, ativismo: 0.35, idade: 48 },
      { id: "stf11", nome: "— VAGA ABERTA —",            perfil: "Indicação presidencial", relacao: 50, ativismo: 0.5, idade: 0, vacante: true }
    ],
    perfilIndicacao: {
      "garantista":  { efeitos: { direitosHumanos: 6, reducaoCrime: -3, apoioCongresso: 2 } },
      "tecnico":     { efeitos: { estabilidade: 5, riscoPaisDelta: -8 } },
      "conservador": { efeitos: { militares: 8, classe_media: 4, informais: -4 } },
      "progressista":{ efeitos: { informais: 8, classe_media: 4, burguesia: -6 } },
      "economico":   { efeitos: { burguesia: 8, investimento: 4, riscosJudiciais: -6 } }
    },
    processos: {
      "adi_armas":     { nome: "ADI — decreto de controle de armas",       risco: 0.42, impacto: { reducaoCrime: -6, militares: -6 }, desc: "Pode derrubar a política de armas do governo." },
      "adi_dividendos":{ nome: "ADI — tributação de dividendos",           risco: 0.30, impacto: { arrecadacao: -12, burguesia: 8 }, desc: "Suspensão liminar travaria a arrecadação." },
      "adpf_desmatamento": { nome: "ADPF — desmatamento na Amazônia",      risco: 0.55, impacto: { desmatamento: -14, agroProd: -4, softPower: 6 }, desc: "Liminar pode impor metas obrigatórias ao Executivo." },
      "adc_piso_salarial": { nome: "ADC — piso nacional da enfermagem",    risco: 0.48, impacto: { gastoPublico: 8, servidores: 10 }, desc: "Validação gera despesa obrigatória imediata." },
      "adi_regiao_autonomica": { nome: "ADI — autonomia do Banco Central", risco: 0.22, impacto: { credibilidadeBC: 8, estabilidade: 4 }, desc: "Definição sobre mandatos e demissão de diretoria." }
    },
    tcu: { eficiencia: 74, independencia: 82, auditoriasPorAno: 340, desc: "Fiscaliza contas e obras; recomendações travam licitações." },
    pgr: { alinhamento: "independente", riscoDenuncia: 0.18, desc: "Procuradoria-Geral: pode oferecer denúncia contra o presidente." },
    cgu: { eficiencia: 68, desc: "Controladoria interna: reduz corrupção quando bem aparelhada." }
  },

  /* ===================================================================
     2.19 — DEFESA E GEOPOLÍTICA
  ==================================================================== */
  defesaInicial: {
    estoqueMunicao: 75, estoqueCombustivel: 82, prontidaoGeral: 62, doutrinaAtiva: "selva",
    forcas: {
      "exercito":    { nome: "Exército Brasileiro",  efetivo: "215 mil", efetivoNum: 215000, prontidao: 64, equipamento: 60, moral: 63, brigadas: 14, reservas: 900000 },
      "marinha":     { nome: "Marinha do Brasil",    efetivo: "85 mil",  efetivoNum: 85000,  prontidao: 58, equipamento: 55, moral: 58, navios: 63,   reservas: 120000 },
      "aeronautica": { nome: "Força Aérea Brasileira", efetivo: "72 mil", efetivoNum: 72000, prontidao: 65, equipamento: 63, moral: 61, aeronaves: 118, reservas: 40000 }
    },
    doutrinas: {
      "selva": { nome: "Guerra Assimétrica & Selva", desc: "+35% defesa na Amazônia/Pantanal e -25% consumo de combustível." },
      "azul":  { nome: "Projeção Naval & Amazônia Azul", desc: "Protege rotas de exportação e pré-sal." },
      "ciber": { nome: "Drones, Radares & Guerra Eletrônica", desc: "+25% eficácia contra crime organizado." }
    },
    teatros: {
      "norte":     { nome: "Teatro Amazônia & Arco Norte",     postura: "Patrulha de Fronteira", tensao: 32 },
      "atlantico": { nome: "Amazônia Azul & Pré-Sal",          postura: "Escolta Marítima",      tensao: 18 },
      "sul_oeste": { nome: "Fronteira Oeste & Cone Sul",       postura: "Vigilância Padrão",     tensao: 22 },
      "urbano":    { nome: "Garantia da Lei e da Ordem (GLO)", postura: "Apoio Inteligência",    tensao: 45 }
    },
    // --- expansão v3.0 ---
    orcamentoMensal: 9.1,
    orcamentoPibPct: 1.1,
    recrutamentoMes: 2400,
    evasaoQuadros: 3.1,
    defasagemSalarial: -18,
    oficiaisSuperiores: 11200,
    reservaMobilizavel: 1300000,
    modeloRecrutamento: "misto",
    posturaEstrategica: "dissuasoria",
    nivelAlerta: "normal",
    poderMilitarGlobal: 21,
    dominioCicloNuclearPct: 22,
    statusNuclear: "signatário do TNP — programa civil",
    industriaCapacidadePct: 52,
    dependenciaExternaPct: 63
  },

  /** Doutrinas avançadas (aba Defesa > Doutrina) */
  doutrinasAvancadas: {
    "amazonia": { nome: "Defesa em Profundidade Amazônica", custo: 45, meses: 5, reqTech: null,                efeitos: { defesaRegiaoNorte: 0.25, prontidao: 4 }, desc: "+25% defesa na região Norte" },
    "a2ad":     { nome: "Negação de Acesso Marítimo (A2/AD)", custo: 60, meses: 6, reqTech: "tech_naval",     efeitos: { defesaCosteira: 0.30, poderNaval: 8 }, desc: "+30% defesa costeira" },
    "ciber":    { nome: "Guerra Cibernética Ofensiva",       custo: 55, meses: 6, reqTech: "tech_ciber_ofensiva", efeitos: { inteligencia: 12, prontidao: 5 }, desc: "Habilita ciberataques" },
    "jungla":   { nome: "Operações de Jungla",               custo: 35, meses: 4, reqTech: null,                efeitos: { eficaciaSelva: 0.40, moral: 4 }, desc: "+40% eficácia em selva" },
    "exped":    { nome: "Força Expedicionária / ONU",        custo: 40, meses: 5, reqTech: null,                efeitos: { softPower: 8, prontidao: 3 }, desc: "+soft power em missões de paz" },
    "nuclear":  { nome: "Dissuasão Nuclear Latente",         custo: 120, meses: 14, reqTech: "tech_nuclear_civil", efeitos: { poderMilitar: 25, softPower: -12, riscoSancao: 25 }, desc: "⚠ caminho sancionável" }
  },

  equipamentosMilitares: {
    "gripen":    { nome: "Caças Gripen E/F",              ramo: "aeronautica", qtd: 36,  operacionais: 28, origem: "🇸🇪/🇧🇷", custoUnit: 0.9, mesesProd: 14, efeitos: { poderAereo: 1.2 }, desc: "Caça de superioridade com transferência de tecnologia." },
    "amx":       { nome: "AMX A-1 modernizado",           ramo: "aeronautica", qtd: 24,  operacionais: 14, origem: "🇧🇷",     custoUnit: 0.2, mesesProd: 8,  efeitos: { poderAereo: 0.4 }, desc: "Ataque ao solo; frota no limite da vida útil." },
    "kc390":     { nome: "KC-390 Millennium",             ramo: "aeronautica", qtd: 12,  operacionais: 10, origem: "🇧🇷",     custoUnit: 0.5, mesesProd: 12, efeitos: { projecaoLogistica: 6, exportacao: 2 }, desc: "Transporte tático exportável." },
    "guarani":   { nome: "Blindados Guarani 8x8",         ramo: "exercito",    qtd: 312, operacionais: 268, origem: "🇧🇷",    custoUnit: 0.02, mesesProd: 2, efeitos: { poderTerrestre: 0.6 }, desc: "Espinha dorsal da infantaria mecanizada." },
    "leopard":   { nome: "Carros de combate Leopard 1A5", ramo: "exercito",    qtd: 220, operacionais: 121, origem: "🇩🇪",    custoUnit: 0.06, mesesProd: 6, efeitos: { poderTerrestre: 0.9 }, desc: "Obsoleto, mas numeroso; manutenção cara." },
    "tamandare": { nome: "Fragatas classe Tamandaré",     ramo: "marinha",     qtd: 4,   operacionais: 1,   origem: "🇧🇷/🇩🇪", custoUnit: 3.2, mesesProd: 38, efeitos: { poderNaval: 4.5 }, desc: "Programa estratégico de escolta." },
    "submarino": { nome: "Submarinos convencionais S-BR", ramo: "marinha",     qtd: 4,   operacionais: 2,   origem: "🇧🇷/🇫🇷", custoUnit: 4.5, mesesProd: 48, efeitos: { poderNaval: 6, dissuasao: 8 }, desc: "Negação de acesso submarina." },
    "prosub":    { nome: "Submarino nuclear (SN-BR)",     ramo: "marinha",     qtd: 0,   operacionais: 0,   origem: "🇧🇷",     custoUnit: 18.0, mesesProd: 96, efeitos: { poderNaval: 18, dissuasao: 30, softPower: -6 }, reqTech: "tech_naval", desc: "Segunda capacidade estratégica — apenas 6 países a possuem." },
    "mansup":    { nome: "Mísseis antinavio Mansup",      ramo: "marinha",     qtd: 32,  operacionais: 30,  origem: "🇧🇷",     custoUnit: 0.04, mesesProd: 4, efeitos: { defesaCosteira: 4 }, desc: "Defesa da Amazônia Azul." },
    "aa":        { nome: "Antiaéreo Gepard / RBS-70",     ramo: "exercito",    qtd: 34,  operacionais: 19,  origem: "🇩🇪/🇸🇪", custoUnit: 0.08, mesesProd: 10, efeitos: { defesaAntiaerea: 3 }, desc: "Cobertura de ponto muito limitada." },
    "drone":     { nome: "Drones de reconhecimento/ataque", ramo: "aeronautica", qtd: 18, operacionais: 11, origem: "🇧🇷",   custoUnit: 0.03, mesesProd: 5, efeitos: { inteligencia: 5, reducaoCrime: 3 }, desc: "Custo-benefício altíssimo em vigilância." },
    "sisfron":   { nome: "SISFRON / Guerra eletrônica",   ramo: "exercito",    qtd: 1,   operacionais: 0.55, origem: "🇧🇷",    custoUnit: 0.6, mesesProd: 24, efeitos: { fronteiraControle: 12, inteligencia: 6 }, desc: "Cobertura parcial da fronteira terrestre." },
    "artilharia":{ nome: "Artilharia autopropulsada M-109",ramo: "exercito",   qtd: 96,  operacionais: 61,  origem: "🇺🇸",     custoUnit: 0.1, mesesProd: 12, efeitos: { poderTerrestre: 1.1 }, desc: "Fogo de apoio; munição dependente de importação." },
    "helicovero":{ nome: "Helicópteros de ataque/transporte", ramo: "aeronautica", qtd: 44, operacionais: 31, origem: "🇧🇷/🇪🇺", custoUnit: 0.15, mesesProd: 10, efeitos: { mobilidade: 6, poderAereo: 0.5 }, desc: "Essencial em selva e operações urbanas." }
  },

  industriaDefesa: {
    "embraer":  { nome: "Embraer Defesa",              segmento: "Aeronáutica",           capacidade: 78, empregos: 21000, exportacao: 14, desc: "Única fabricante de classe mundial da América Latina." },
    "avibras":  { nome: "Avibras",                     segmento: "Mísseis e foguetes",    capacidade: 54, empregos: 2400,  exportacao: 6,  desc: "ASTROS: referência internacional em artilharia de saturação." },
    "imbel":    { nome: "IMBEL",                       segmento: "Armamento e munição",   capacidade: 61, empregos: 3100,  exportacao: 3,  desc: "Fuzis, pólvora e munição de pequeno calibre." },
    "icn":      { nome: "Itaguaí Construções Navais",  segmento: "Construção naval",      capacidade: 44, empregos: 5200,  exportacao: 0,  desc: "Estaleiro do PROSUB." },
    "arsenal":  { nome: "Arsenal de Guerra de São Paulo", segmento: "Blindados",          capacidade: 52, empregos: 1800,  exportacao: 1,  desc: "Modernização e fabricação de blindados." },
    "siatt":    { nome: "SIATT / Mectron",             segmento: "Mísseis antinavio",     capacidade: 39, empregos: 900,   exportacao: 4,  desc: "Mansup e sistemas de guiagem." },
    "helibras": { nome: "Helibras (Airbus Helicopters)", segmento: "Asas rotativas",      capacidade: 66, empregos: 1400,  exportacao: 5,  desc: "H225M Caracal montados em Itajubá." },
    "odesbrecht_naval": { nome: "Estaleiros privados", segmento: "Naval civil/militar",   capacidade: 47, empregos: 6800,  exportacao: 2,  desc: "Capacidade ociosa pós-Lava Jato." }
  },

  missoesMilitares: {
    "operacao_amazonia": { nome: "Operação Amazônia",        tipo: "ambiental",  efetivo: 8400, custoMensal: 0.34, efeitos: { desmatamento: -14, garimpoIlegal: -22, aprovacao: 1, atritoAgro: 6 }, desc: "Combate a garimpo e desmatamento ilegal." },
    "operacao_agata":    { nome: "Operação Ágata",           tipo: "fronteira",  efetivo: 5100, custoMensal: 0.21, efeitos: { contrabando: -12, criminalidade: -4 }, desc: "Vigilância das fronteiras terrestres." },
    "missao_onu":        { nome: "Missão de paz da ONU",     tipo: "diplomatica", efetivo: 180, custoMensal: 0.05, efeitos: { softPower: 6, reputacao: 4 }, desc: "Presença em operações de manutenção da paz." },
    "glo_estado":        { nome: "GLO estadual",             tipo: "interna",    efetivo: 6000, custoMensal: 0.28, efeitos: { criminalidade: -14, aprovacao: -3, letalidade: 8, indiceDemocratico: -3 }, desc: "Emprego das Forças na segurança pública." },
    "patrulha_atlantico":{ nome: "Patrulha da Amazônia Azul",tipo: "naval",      efetivo: 3200, custoMensal: 0.16, efeitos: { pescaIlegal: -18, exportacao: 2 }, desc: "Escolta de rotas e proteção do pré-sal." }
  },

  faccoes: {
    "cv":     { nome: "Comando Vermelho",            sigla: "CV",  cor: "#7f1d1d", forca: 41, receitaAnual: 3.2, ufsBase: ["RJ","AM","CE","BA"], desc: "Domina varejo de drogas no Rio e rotas amazônicas." },
    "pcc":    { nome: "Primeiro Comando da Capital", sigla: "PCC", cor: "#1e3a8a", forca: 52, receitaAnual: 6.8, ufsBase: ["SP","PR","MS","CE"], desc: "Maior organização criminosa do hemisfério; logística global." },
    "milicias": { nome: "Milícias",                  sigla: "MIL", cor: "#4b5563", forca: 33, receitaAnual: 2.4, ufsBase: ["RJ","BA","PE"], desc: "Controle territorial com agentes públicos envolvidos." },
    "garimpo":  { nome: "Garimpo ilegal / Amazônia", sigla: "GAR", cor: "#166534", forca: 28, receitaAnual: 4.1, ufsBase: ["RR","PA","AM","RO"], desc: "Ouro ilegal, mercúrio e invasão de terras indígenas." },
    "narcoguerrilha": { nome: "Grupos armados transnacionais", sigla: "NAR", cor: "#3f3f46", forca: 24, receitaAnual: 5.0, ufsBase: ["AM","RR","AC"], desc: "Atuação a partir de países vizinhos." }
  },

  /* ===================================================================
     2.20 — DIPLOMACIA: PAÍSES, BLOCOS, ACORDOS
  ==================================================================== */
  paises: {
    "brics":    { nome: "China & Bloco BRICS+",                relacao: 66, forcaEconomica: 95, ideologia: "Pragmatismo Estatal", dependencia: "Semicondutores & Fertilizantes", saldoComercial: "+US$ 38 bi" },
    "eua":      { nome: "Estados Unidos",                      relacao: 56, forcaEconomica: 100, ideologia: "Liberal-Democracia", dependencia: "Tecnologia & Defesa", saldoComercial: "-US$ 4 bi" },
    "ue":       { nome: "União Europeia",                      relacao: 58, forcaEconomica: 85, ideologia: "Social-Mercado", dependencia: "Maquinário & Químicos", saldoComercial: "+US$ 9 bi" },
    "mercosul": { nome: "MERCOSUL (Argentina/Vizinhos)",       relacao: 64, forcaEconomica: 42, ideologia: "Integração Regional", dependencia: "Manufaturados & Trigo", saldoComercial: "+US$ 11 bi" },
    "russia":   { nome: "Federação Russa",                     relacao: 50, forcaEconomica: 55, ideologia: "Nacionalismo Estatal", dependencia: "Fertilizantes & Diesel", saldoComercial: "-US$ 6 bi" }
  },

  /** Dossiês detalhados (ISO-3), usados na aba Diplomacia */
  paisesDetalhados: {
    "USA": { nome: "Estados Unidos",            bandeira: "🇺🇸", regiao: "América do Norte", relacao: 56, ideologia: "Liberal-democracia", pibTri: 27.4, poderMilitar: 100, comercioMes: 9.1,  saldo: -4.0, dependencia: "Tecnologia, defesa e serviços", interesses: "Contenção da China, valores democráticos, big techs", blocos: ["otan-parceiro"], sancoesPossiveis: true,  desc: "Maior parceiro de investimento e fonte de atrito tecnológico." },
    "CHN": { nome: "China",                     bandeira: "🇨🇳", regiao: "Ásia",             relacao: 66, ideologia: "Pragmatismo estatal", pibTri: 18.5, poderMilitar: 88, comercioMes: 12.4, saldo: 38.0, dependencia: "Semicondutores, fertilizantes, máquinas", interesses: "Commodities, infraestrutura, multipolaridade", blocos: ["BRICS","OCS"], sancoesPossiveis: true, desc: "Maior parceiro comercial; financiador de infraestrutura." },
    "RUS": { nome: "Rússia",                    bandeira: "🇷🇺", regiao: "Eurásia",          relacao: 50, ideologia: "Nacionalismo estatal", pibTri: 2.1, poderMilitar: 82, comercioMes: 1.4, saldo: -6.0, dependencia: "Fertilizantes, diesel, defesa", interesses: "Quebra de isolamento ocidental", blocos: ["BRICS","OCS"], sancoesPossiveis: true, desc: "Fornecedor crítico de fertilizantes sob sanções." },
    "EUU": { nome: "União Europeia",            bandeira: "🇪🇺", regiao: "Europa",           relacao: 58, ideologia: "Social-mercado", pibTri: 17.9, poderMilitar: 62, comercioMes: 8.6, saldo: 9.0, dependencia: "Maquinário, químicos e fármacos", interesses: "Acordo Mercosul, cláusulas ambientais, CBAM", blocos: ["UE"], sancoesPossiveis: true, desc: "Parceiro normativo: exige padrões ambientais elevados." },
    "ARG": { nome: "Argentina",                 bandeira: "🇦🇷", regiao: "América do Sul",   relacao: 64, ideologia: "Instável", pibTri: 0.63, poderMilitar: 28, comercioMes: 3.2, saldo: 2.1, dependencia: "Manufaturados e energia", interesses: "Estabilidade cambial, Mercosul", blocos: ["MERCOSUL"], sancoesPossiveis: false, desc: "Sócio fundamental: crises argentinas derrubam a indústria brasileira." },
    "VEN": { nome: "Venezuela",                 bandeira: "🇻🇪", regiao: "América do Sul",   relacao: 28, ideologia: "Socialismo de Estado", pibTri: 0.10, poderMilitar: 24, comercioMes: 0.3, saldo: 0.1, dependencia: "Combustíveis e alimentos", interesses: "Sobrevivência do regime", blocos: [], sancoesPossiveis: false, desc: "Fonte de refugiados, tensão em Essequibo e crime transnacional." },
    "BOL": { nome: "Bolívia",                   bandeira: "🇧🇴", regiao: "América do Sul",   relacao: 52, ideologia: "Socialismo", pibTri: 0.05, poderMilitar: 14, comercioMes: 0.6, saldo: -1.8, dependencia: "Gás natural", interesses: "Gás, lítio, acesso ao mar", blocos: ["MERCOSUL-associado"], sancoesPossiveis: false, desc: "Fornecedor de gás; crise cambial recorrente." },
    "PRY": { nome: "Paraguai",                  bandeira: "🇵🇾", regiao: "América do Sul",   relacao: 71, ideologia: "Conservador liberal", pibTri: 0.04, poderMilitar: 10, comercioMes: 0.9, saldo: -0.4, dependencia: "Itaipu, bens industriais", interesses: "Tarifa de Itaipu, comércio de fronteira", blocos: ["MERCOSUL"], sancoesPossiveis: false, desc: "Parceiro de Itaipu; contrabando na fronteira seca." },
    "URY": { nome: "Uruguai",                   bandeira: "🇺🇾", regiao: "América do Sul",   relacao: 82, ideologia: "Social-democracia", pibTri: 0.08, poderMilitar: 8,  comercioMes: 0.5, saldo: -0.2, dependencia: "Manufaturados", interesses: "Flexibilização do Mercosul", blocos: ["MERCOSUL"], sancoesPossiveis: false, desc: "Aliado estável; pressiona por acordos bilaterais." },
    "COL": { nome: "Colômbia",                  bandeira: "🇨🇴", regiao: "América do Sul",   relacao: 58, ideologia: "Esquerda", pibTri: 0.36, poderMilitar: 26, comercioMes: 0.6, saldo: 0.3, dependencia: "Combustíveis", interesses: "Paz total, combate ao narcotráfico", blocos: ["OTAN-parceiro"], sancoesPossiveis: false, desc: "Fronteira amazônica compartilhada e narcotráfico." },
    "PER": { nome: "Peru",                      bandeira: "🇵🇪", regiao: "América do Sul",   relacao: 49, ideologia: "Instável", pibTri: 0.27, poderMilitar: 20, comercioMes: 0.5, saldo: 0.2, dependencia: "Manufaturados", interesses: "Rota bioceânica, mineração", blocos: ["APEC"], sancoesPossiveis: false, desc: "Crises políticas frequentes; parceiro da rota ao Pacífico." },
    "GUY": { nome: "Guiana",                    bandeira: "🇬🇾", regiao: "América do Sul",   relacao: 44, ideologia: "Centro", pibTri: 0.02, poderMilitar: 4,  comercioMes: 0.1, saldo: 0.0, dependencia: "Petróleo offshore", interesses: "Defesa contra reivindicação venezuelana", blocos: ["CARICOM"], sancoesPossiveis: false, desc: "Disputa de Essequibo pode arrastar o Brasil." },
    "SUR": { nome: "Suriname",                  bandeira: "🇸🇷", regiao: "América do Sul",   relacao: 68, ideologia: "Centro", pibTri: 0.004, poderMilitar: 2, comercioMes: 0.1, saldo: 0.0, dependencia: "Ouro e petróleo", interesses: "Cooperação em garimpo", blocos: ["CARICOM"], sancoesPossiveis: false, desc: "Garimpo ilegal e imigração de brasileiros." },
    "GUF": { nome: "Guiana Francesa (França)",  bandeira: "🇫🇷", regiao: "América do Sul",   relacao: 74, ideologia: "UE", pibTri: 0.005, poderMilitar: 3, comercioMes: 0.1, saldo: -0.1, dependencia: "—", interesses: "Controle migratório e garimpo", blocos: ["UE"], sancoesPossiveis: false, desc: "Única fronteira terrestre do Brasil com a UE." },
    "ECU": { nome: "Equador",                   bandeira: "🇪🇨", regiao: "América do Sul",   relacao: 33, ideologia: "Direita", pibTri: 0.12, poderMilitar: 12, comercioMes: 0.3, saldo: 0.1, dependencia: "Combustíveis", interesses: "Combate a cartéis", blocos: [], sancoesPossiveis: false, desc: "Explosão de violência ligada a cartéis transnacionais." },
    "CHL": { nome: "Chile",                     bandeira: "🇨🇱", regiao: "América do Sul",   relacao: 77, ideologia: "Centro-esquerda", pibTri: 0.34, poderMilitar: 24, comercioMes: 0.8, saldo: -0.3, dependencia: "Cobre e lítio", interesses: "Pacífico, lítio, comércio", blocos: ["APEC"], sancoesPossiveis: false, desc: "Parceiro natural na rota bioceânica." },
    "IND": { nome: "Índia",                     bandeira: "🇮🇳", regiao: "Ásia",             relacao: 68, ideologia: "Nacionalismo", pibTri: 3.9, poderMilitar: 72, comercioMes: 1.2, saldo: -1.4, dependencia: "Fármacos e genéricos", interesses: "BRICS, Sul Global, tecnologia", blocos: ["BRICS","QUAD"], sancoesPossiveis: false, desc: "Parceiro estratégico do Sul Global e rival da China." },
    "JPN": { nome: "Japão",                     bandeira: "🇯🇵", regiao: "Ásia",             relacao: 74, ideologia: "Liberal-democracia", pibTri: 4.2, poderMilitar: 58, comercioMes: 1.0, saldo: -0.8, dependencia: "Alimentos e minérios", interesses: "Investimento, segurança alimentar", blocos: ["G7"], sancoesPossiveis: true, desc: "Maior comunidade nipo-brasileira do mundo; investidor relevante." },
    "KOR": { nome: "Coreia do Sul",             bandeira: "🇰🇷", regiao: "Ásia",             relacao: 72, ideologia: "Liberal-democracia", pibTri: 1.7, poderMilitar: 52, comercioMes: 0.9, saldo: -1.1, dependencia: "Commodities", interesses: "Semicondutores, defesa, energia", blocos: [], sancoesPossiveis: true, desc: "Parceiro tecnológico e militar de primeira linha." },
    "FRA": { nome: "França",                    bandeira: "🇫🇷", regiao: "Europa",           relacao: 70, ideologia: "Liberal-democracia", pibTri: 3.0, poderMilitar: 66, comercioMes: 0.9, saldo: -0.4, dependencia: "Commodities e aeronaves", interesses: "Amazônia, defesa, nuclear", blocos: ["UE","OTAN"], sancoesPossiveis: true, desc: "Parceira do PROSUB e vizinha na Guiana." },
    "DEU": { nome: "Alemanha",                  bandeira: "🇩🇪", regiao: "Europa",           relacao: 72, ideologia: "Social-mercado", pibTri: 4.5, poderMilitar: 54, comercioMes: 1.3, saldo: -1.6, dependencia: "Commodities e minérios críticos", interesses: "Hidrogênio verde, clima, indústria", blocos: ["UE","OTAN"], sancoesPossiveis: true, desc: "Principal parceiro industrial europeu." },
    "GBR": { nome: "Reino Unido",               bandeira: "🇬🇧", regiao: "Europa",           relacao: 66, ideologia: "Liberal-conservador", pibTri: 3.3, poderMilitar: 68, comercioMes: 0.8, saldo: 0.2, dependencia: "Serviços financeiros", interesses: "Clima, finanças, defesa", blocos: ["OTAN","CSNU"], sancoesPossiveis: true, desc: "Centro financeiro e parceiro em defesa." },
    "PRT": { nome: "Portugal",                  bandeira: "🇵🇹", regiao: "Europa",           relacao: 86, ideologia: "Social-democracia", pibTri: 0.28, poderMilitar: 22, comercioMes: 0.4, saldo: -0.2, dependencia: "—", interesses: "Língua, migração, investimentos", blocos: ["UE","OTAN","CPLP"], sancoesPossiveis: true, desc: "Porta de entrada europeia e laço cultural." },
    "CAN": { nome: "Canadá",                    bandeira: "🇨🇦", regiao: "América do Norte", relacao: 74, ideologia: "Liberal-democracia", pibTri: 2.1, poderMilitar: 38, comercioMes: 0.6, saldo: -0.3, dependencia: "Mineração e aeronaves", interesses: "Concorrência Embraer/Bombardier, minerais críticos", blocos: ["OTAN","G7"], sancoesPossiveis: true, desc: "Concorrente direto na aviação regional." },
    "MEX": { nome: "México",                    bandeira: "🇲🇽", regiao: "América do Norte", relacao: 68, ideologia: "Nacionalismo de esquerda", pibTri: 1.8, poderMilitar: 34, comercioMes: 0.9, saldo: 0.4, dependencia: "Manufaturados", interesses: "Nearshoring, integração automotiva", blocos: ["USMCA"], sancoesPossiveis: false, desc: "Parceiro industrial e rival em mercados dos EUA." },
    "CUB": { nome: "Cuba",                      bandeira: "🇨🇺", regiao: "Caribe",           relacao: 54, ideologia: "Socialismo", pibTri: 0.10, poderMilitar: 16, comercioMes: 0.1, saldo: -0.1, dependencia: "Alimentos e petróleo", interesses: "Fim do embargo, cooperação médica", blocos: [], sancoesPossiveis: false, desc: "Relação politicamente sensível nos dois extremos." },
    "ZAF": { nome: "África do Sul",             bandeira: "🇿🇦", regiao: "África",           relacao: 72, ideologia: "Social-democracia", pibTri: 0.38, poderMilitar: 26, comercioMes: 0.4, saldo: 0.3, dependencia: "Mineração", interesses: "BRICS, Atlântico Sul", blocos: ["BRICS","SADC"], sancoesPossiveis: false, desc: "Parceiro central do Atlântico Sul." },
    "NGA": { nome: "Nigéria",                   bandeira: "🇳🇬", regiao: "África",           relacao: 62, ideologia: "Democracia frágil", pibTri: 0.36, poderMilitar: 28, comercioMes: 0.5, saldo: -0.2, dependencia: "Petróleo", interesses: "Cooperação agrícola e militar", blocos: ["ECOWAS"], sancoesPossiveis: false, desc: "Maior economia africana; parceiro estratégico." },
    "AUS": { nome: "Austrália",                 bandeira: "🇦🇺", regiao: "Oceania",          relacao: 66, ideologia: "Liberal-democracia", pibTri: 1.7, poderMilitar: 42, comercioMes: 0.3, saldo: -0.2, dependencia: "Minério de ferro", interesses: "Mineração, agro, Índo-Pacífico", blocos: ["AUKUS","QUAD"], sancoesPossiveis: true, desc: "Concorrente direto no mercado de minério." },
    "SAU": { nome: "Arábia Saudita",            bandeira: "🇸🇦", regiao: "Oriente Médio",    relacao: 60, ideologia: "Monarquia absoluta", pibTri: 1.1, poderMilitar: 48, comercioMes: 0.6, saldo: 1.2, dependencia: "Alimentos halal", interesses: "Segurança alimentar, investimentos", blocos: ["OPEP"], sancoesPossiveis: false, desc: "Grande comprador de proteína animal e investidor soberano." },
    "IRN": { nome: "Irã",                       bandeira: "🇮🇷", regiao: "Oriente Médio",    relacao: 44, ideologia: "Teocracia", pibTri: 0.37, poderMilitar: 46, comercioMes: 0.7, saldo: 2.8, dependencia: "Fertilizantes e milho", interesses: "Alimentos sob sanções", blocos: ["OCS"], sancoesPossiveis: true, desc: "Grande comprador de milho — relação gera atrito com os EUA." },
    "ISR": { nome: "Israel",                    bandeira: "🇮🇱", regiao: "Oriente Médio",    relacao: 52, ideologia: "Democracia parlamentar", pibTri: 0.52, poderMilitar: 62, comercioMes: 0.2, saldo: -0.2, dependencia: "Tecnologia de defesa", interesses: "Segurança, tecnologia", blocos: [], sancoesPossiveis: false, desc: "Parceiro em defesa e ciber; sensível na agenda palestina." },
    "UKR": { nome: "Ucrânia",                   bandeira: "🇺🇦", regiao: "Europa Oriental",  relacao: 50, ideologia: "Democracia em guerra", pibTri: 0.18, poderMilitar: 38, comercioMes: 0.1, saldo: 0.1, dependencia: "Grãos", interesses: "Apoio internacional", blocos: [], sancoesPossiveis: false, desc: "Guerra afeta preços globais de grãos e fertilizantes." }
  },

  blocos: {
    "mercosul": { nome: "MERCOSUL",            icon: "🌎", membros: ["ARG","PRY","URY","BRA"], status: "membro fundador", coesao: 48, beneficios: { comercio: 0.10, influencia: 8 }, tensoes: ["assimetrias industriais", "flexibilização de acordos"], desc: "União aduaneira imperfeita com tarifa externa comum." },
    "brics":    { nome: "BRICS+",              icon: "🧭", membros: ["BRA","RUS","IND","CHN","ZAF"], status: "membro", coesao: 61, beneficios: { financiamentoBarato: 8, softPower: 6 }, tensoes: ["rivalidade China–Índia"], desc: "Coordenação política e o Novo Banco de Desenvolvimento (NDB)." },
    "ocde":     { nome: "OCDE",                icon: "🏦", membros: [], status: "candidato", coesao: 0, progresso: 54, beneficios: { riscoPaisDelta: -50, investimento: 16 }, tensoes: ["padrões ambientais", "subsídios agrícolas"], desc: "Acessão exige reformas regulatórias amplas." },
    "onu":      { nome: "ONU / Conselho de Segurança", icon: "🕊️", membros: [], status: "membro", coesao: 0, apoioReforma: 37, beneficios: { softPower: 10 }, tensoes: ["veto dos cinco permanentes"], desc: "Campanha histórica por assento permanente (G4)." },
    "oea":      { nome: "OEA",                 icon: "🌐", membros: [], status: "membro", coesao: 44, beneficios: { influencia: 4 }, tensoes: ["influência dos EUA"], desc: "Fórum hemisférico de democracia e direitos humanos." },
    "ue_acordo":{ nome: "Acordo UE–Mercosul",  icon: "🇪🇺", membros: ["EUU"], status: "assinado", coesao: 62, progressoRatificacao: 62, beneficios: { exportacao: 14, investimento: 10 }, tensoes: ["cláusulas ambientais", "agro europeu"], desc: "Maior acordo birregional do mundo, pendente de ratificação." },
    "cplp":     { nome: "CPLP",                icon: "🗣️", membros: ["PRT"], status: "membro", coesao: 58, beneficios: { softPower: 5 }, tensoes: [], desc: "Comunidade dos Países de Língua Portuguesa." },
    "g20":      { nome: "G20",                 icon: "🌍", membros: ["USA","CHN","EUU"], status: "membro", coesao: 70, beneficios: { reputacao: 6 }, tensoes: [], desc: "Principal foro de governança econômica global." }
  },

  acordosTemplate: {
    "livre-comercio": { nome: "Zona de Livre Comércio",       custoCP: 20, meses: 6, efeitos: { exportacao: 8, industriaLocal: -4 }, requisitos: { relacaoMin: 60 }, desc: "Reduz tarifas: ganha o exportador, perde a indústria nascente." },
    "defesa":         { nome: "Cooperação em Defesa",         custoCP: 18, meses: 5, efeitos: { prontidao: 6, transferenciaTech: 8 }, requisitos: { relacaoMin: 65 }, desc: "Exercícios conjuntos e compra facilitada de equipamentos." },
    "tecnologia":     { nome: "Transferência de Tecnologia",  custoCP: 25, meses: 8, efeitos: { pesquisaBonus: 15 }, requisitos: { relacaoMin: 70, contrapartida: true }, desc: "Exige contrapartidas comerciais e proteção de PI." },
    "clima":          { nome: "Fundo Climático / Carbono",    custoCP: 15, meses: 5, efeitos: { financiamento: 12, softPower: 6, desmatamento: -8 }, requisitos: { desmatamentoControlado: true }, desc: "Pagamento por resultados ambientais." },
    "investimento":   { nome: "Tratado de Proteção de Investimentos", custoCP: 22, meses: 7, efeitos: { investimento: 12, soberaniaJudicial: -6 }, requisitos: { relacaoMin: 55 }, desc: "Atrai capital, mas cria arbitragem internacional." },
    "dupla-tributacao":{ nome: "Acordo contra Dupla Tributação", custoCP: 12, meses: 4, efeitos: { investimento: 6, arrecadacao: -2 }, requisitos: { relacaoMin: 50 }, desc: "Facilita serviços e holdings." },
    "militar-status": { nome: "Acordo de Status de Forças",   custoCP: 20, meses: 6, efeitos: { prontidao: 4, nacionalismo: -8 }, requisitos: { relacaoMin: 75 }, desc: "Permite presença militar estrangeira — muito sensível." }
  },

  operacoesAbin: {
    "abin_fronteira": { nome: "Operação Escudo Amazônico",       custoCaixa: 4, custoCP: 10, duracao: 3, desc: "Reduz contrabando e criminalidade no Norte.", efeitos: { criminalidade: -8, contrabando: -14 } },
    "abin_ciber":     { nome: "Blindagem Cibernética Nacional",  custoCaixa: 5, custoCP: 12, duracao: 4, desc: "Protege sistema elétrico e financeiro.", efeitos: { riscoCiber: -25, contraespionagem: 8 } },
    "abin_contra":    { nome: "Contraespionagem & Soberania",    custoCaixa: 4, custoCP: 15, duracao: 3, desc: "Neutraliza interferência estrangeira.", efeitos: { contraespionagem: 16, estabilidade: 4 } },
    "abin_sul":       { nome: "Inteligência Estratégica Sul-Americana", custoCaixa: 6, custoCP: 15, duracao: 4, desc: "+12 relação com MERCOSUL.", efeitos: { relacaoRegional: 12, influenciaRegional: 6 } }
  },

  operacoesEspionagem: {
    "infiltrar":    { nome: "Infiltrar rede",              custoIntel: 6,  meses: 3, sucesso: 0.68, efeitos: { informacaoAlvo: true },                       riscoExposicao: 0.20, desc: "Revela intenções do alvo." },
    "sabotar":      { nome: "Sabotagem",                   custoIntel: 10, meses: 2, sucesso: 0.52, efeitos: { atrasoProjetoAlvo: 6 },                     riscoExposicao: 0.35, desc: "Atrasa projeto estratégico inimigo." },
    "influenciar":  { nome: "Operação de influência",      custoIntel: 8,  meses: 4, sucesso: 0.58, efeitos: { opiniaoPublicaAlvo: -8 },                   riscoExposicao: 0.30, desc: "Muda a opinião pública do alvo." },
    "desinformar":  { nome: "Contradesinformação",         custoIntel: 5,  meses: 2, sucesso: 0.74, efeitos: { desinformacaoInterna: -22 },                riscoExposicao: 0.12, desc: "Neutraliza campanhas de fake news internas." },
    "roubar-tech":  { nome: "Espionagem industrial",       custoIntel: 12, meses: 5, sucesso: 0.44, efeitos: { pesquisaBonus: 25 },                        riscoExposicao: 0.42, desc: "Reduz tempo de pesquisa; crise se descoberto." },
    "golpe":        { nome: "Operação encoberta",          custoIntel: 20, meses: 6, sucesso: 0.32, efeitos: { mudancaRegimeAlvo: true },                  riscoExposicao: 0.55, desc: "⚠ Se descoberta, ruptura diplomática e sanções." }
  },

  crisesInternacionais: {
    "essequibo":    { nome: "Disputa de Essequibo",        atores: ["VEN","GUY"], tensao: 58, escalada: 0.32, efeitos: { refugiados: 40000, fronteiraNorte: 12 }, opcoes: ["mediar","reforcar","ignorar"], desc: "Reivindicação venezuelana sobre 2/3 do território guianense." },
    "eua-china":    { nome: "Guerra comercial EUA–China",  atores: ["USA","CHN"], tensao: 71, escalada: 0.18, efeitos: { oportunidadeAgro: 12, riscoSemicondutores: 20 }, opcoes: ["alinhado-eua","alinhado-china","neutro"], desc: "Tarifaços e restrições tecnológicas reconfiguram cadeias." },
    "energia-eu":   { nome: "Crise energética europeia",   atores: ["EUU"], tensao: 44, escalada: 0.08, efeitos: { demandaGNL: 10, demandaBiocombustiveis: 8 }, opcoes: ["aproveitar","neutro"], desc: "Janela exportadora para GNL, etanol e biodiesel." },
    "guerra-leste": { nome: "Guerra no Leste Europeu",     atores: ["RUS","UKR"], tensao: 66, escalada: 0.22, efeitos: { fertilizantePreco: 28, graosPreco: 18 }, opcoes: ["sancoes","neutro","mediar"], desc: "Choque de commodities e fertilizantes." },
    "oriente-medio":{ nome: "Escalada no Oriente Médio",   atores: ["ISR","IRN"], tensao: 62, escalada: 0.26, efeitos: { petroleoPreco: 22, riscoGlobal: 12 }, opcoes: ["condenar","neutro","mediar"], desc: "Petróleo e risco geopolítico global." },
    "haiti":        { nome: "Colapso no Haiti",            atores: [], tensao: 48, escalada: 0.14, efeitos: { pressaoMigratoria: 6, missaoOnu: true }, opcoes: ["liderar-missao","contribuir","ignorar"], desc: "Vácuo de poder e pressão por liderança brasileira." }
  },

  /* ===================================================================
     2.21 — SEGURANÇA PÚBLICA, PROGRAMAS E MOVIMENTOS
  ==================================================================== */
  programasSociais: {
    "mais-medicos":    { nome: "Mais Médicos",              custoMensal: 0.6,  efeitos: { saude: 5, saudeRural: 9, aprovacao: 2 }, desc: "Cobertura médica em municípios desassistidos." },
    "mutirao":         { nome: "Mutirão de Cirurgias",      custoMensal: 1.1,  efeitos: { filaCirurgias: -18, saude: 4, aprovacao: 4 }, desc: "Reduz a fila do SUS rapidamente." },
    "farmacia":        { nome: "Farmácia Popular",          custoMensal: 0.4,  efeitos: { custoVida: -1.2, saude: 3, aprovacaoInformais: 4 }, desc: "Medicamento subsidiado para doenças crônicas." },
    "tempo-integral":  { nome: "Ensino em Tempo Integral",  custoMensal: 1.6,  efeitos: { educacao: 7, evasao: -12, criminalidade: -3 }, desc: "Jornada ampliada com maior custo por aluno." },
    "bolsa-permanencia":{ nome: "Bolsa Permanência",        custoMensal: 0.5,  efeitos: { evasao: -18, educacao: 4, pobreza: -0.8 }, desc: "Combate à evasão no ensino médio." },
    "tecnicos":        { nome: "Expansão dos IFs",          custoMensal: 0.9,  efeitos: { qualificacao: 6, pesquisa: 0.6, emprego: 0.3 }, desc: "Ensino técnico gratuito de qualidade." },
    "renda-cidada":    { nome: "Renda Cidadã",              custoMensal: 12.0, efeitos: { pobreza: -5.5, insegurancaAlimentar: -9, aprovacaoInformais: 12, inflacao: 0.2 }, desc: "Transferência de renda universal focalizada." },
    "merenda":         { nome: "Merenda Escolar Reforçada", custoMensal: 1.2,  efeitos: { insegurancaAlimentar: -6, educacao: 3 }, desc: "Alimentação escolar com compra da agricultura familiar." },
    "cisternas":       { nome: "Programa de Cisternas",     custoMensal: 0.3,  efeitos: { riscoSeca: -0.12, pobreza: -1.2, aprovacaoRural: 5 }, desc: "Segurança hídrica no semiárido." },
    "moradia":         { nome: "Habitação Popular",         custoMensal: 2.4,  efeitos: { emprego: 1.1, pobreza: -1.6, aprovacao: 4 }, desc: "Construção e subsídio à casa própria." }
  },

  campanhasComunicacao: {
    "pronunciamento": { nome: "Pronunciamento em rede",  custoCP: 6,  custoCaixa: 0,   efeitos: { aprovacao: 3, ruido: -12 }, duracao: 1, desc: "Efeito imediato, desgaste se usado em excesso." },
    "coletiva":       { nome: "Coletiva técnica",        custoCP: 2,  custoCaixa: 0,   efeitos: { ruido: -8, credibilidade: 3 }, duracao: 1, desc: "Reduz desinformação com baixo custo." },
    "caravana":       { nome: "Caravana pelas regiões",  custoCP: 4,  custoCaixa: 0.04, efeitos: { aprovacaoRegional: 6, aprovacao: 2 }, duracao: 2, desc: "Presença física: forte no interior." },
    "digital":        { nome: "Campanha digital",        custoCP: 3,  custoCaixa: 0.025, efeitos: { alcanceJovem: 14, aprovacaoJovem: 5 }, duracao: 3, desc: "Alcance barato entre menores de 30." },
    "publicidade":    { nome: "Publicidade institucional", custoCP: 2, custoCaixa: 0.12, efeitos: { aprovacao: 2, riscoDesgaste: 12 }, duracao: 4, desc: "Cara e sujeita a críticas de uso da máquina." },
    "censura":        { nome: "Pressionar veículos",     custoCP: 8,  custoCaixa: 0,   efeitos: { ruido: -20, indiceDemocratico: -12, estabilidade: -8, softPower: -6 }, duracao: 2, desc: "⚠ Risco democrático grave e reação institucional." }
  },

  acoesSeguranca: {
    "susp":       { nome: "PEC da Segurança Pública",       custoCP: 25, custoCaixa: 0,  meses: 6, efeitos: { criminalidade: -10, integracao: 15 }, requerLei: true, desc: "Unifica o sistema e compartilha dados entre polícias." },
    "guarda":     { nome: "Guardas municipais armadas",     custoCP: 12, custoCaixa: 1.2, meses: 8, efeitos: { criminalidade: -6, letalidade: 3 }, desc: "Municipaliza parte da segurança ostensiva." },
    "presidios":  { nome: "Plano de presídios federais",    custoCP: 15, custoCaixa: 3.5, meses: 18, efeitos: { superlotacao: -22, crimeOrganizado: -10 }, desc: "Isola lideranças e reduz o domínio das facções." },
    "lavagem":    { nome: "Combate à lavagem de dinheiro",  custoCP: 14, custoCaixa: 0.8, meses: 10, efeitos: { crimeOrganizado: -18, arrecadacao: 1.5 }, desc: "Asfixia financeira: o golpe mais eficaz no crime organizado." },
    "glo":        { nome: "GLO estadual",                   custoCP: 10, custoCaixa: 0.28, meses: 3, efeitos: { criminalidade: -14, aprovacao: -3, letalidade: 8, indiceDemocratico: -3 }, desc: "Uso das Forças Armadas na segurança pública." },
    "forca-nacional": { nome: "Força Nacional",             custoCP: 6,  custoCaixa: 0.16, meses: 2, efeitos: { criminalidade: -8, aprovacaoLocal: -2 }, desc: "Resposta rápida e temporária a crises locais." },
    "inteligencia":   { nome: "Operação de inteligência",   custoIntel: 5, custoCaixa: 0.1, meses: 3, efeitos: { crimeOrganizado: -12, liderancasPresas: 3 }, desc: "Descapitaliza comandos sem confronto." },
    "asfixia":        { name: "Asfixia financeira",         custoIntel: 7, custoCaixa: 0.2, meses: 6, efeitos: { crimeOrganizado: -20 }, desc: "Rastreamento patrimonial e bloqueio de ativos." },
    "fronteira":      { nome: "Fechamento de fronteira",    custoCP: 8,  custoCaixa: 0.3, meses: 2, efeitos: { contrabando: -18, comercio: -4, atritoDiplomatico: 6 }, desc: "Eficaz e caro; afeta o comércio local." },
    "ocupacao":       { nome: "Ocupação de território",     custoCP: 14, custoCaixa: 0.6, meses: 6, efeitos: { criminalidade: -20, letalidade: 14, aprovacao: -6, direitosHumanos: -10 }, desc: "⚠ Alto custo humano e político." },
    "social":         { nome: "Choque social preventivo",   custoCP: 8,  custoCaixa: 1.0, meses: 12, efeitos: { recrutamentoCrime: -22, pobreza: -1.5 }, desc: "Ataca a base de recrutamento das facções." }
  },

  movimentosSociais: {
    "sem_terra":     { nome: "Movimento dos Trabalhadores Rurais", sigla: "MST",    tamanho: 62, radicalizacao: 34, alinhamento: "esquerda", pautas: ["reforma agrária", "crédito", "agroecologia"], capacidadeGreve: 0.5, desc: "Pressão por reforma agrária e contra o latifúndio." },
    "sem_teto":      { nome: "Movimento dos Trabalhadores Sem Teto", sigla: "MTST", tamanho: 44, radicalizacao: 38, alinhamento: "esquerda", pautas: ["moradia", "aluguel social"], capacidadeGreve: 0.4, desc: "Ocupações urbanas e pressão habitacional." },
    "caminhoneiros": { nome: "Caminhoneiros Autônomos",        sigla: "CAM",  tamanho: 78, radicalizacao: 52, alinhamento: "direita", pautas: ["diesel", "frete mínimo", "pedágio"], capacidadeGreve: 0.95, desc: "Capacidade de paralisar o país em 72 horas." },
    "sindicatos":    { nome: "Centrais Sindicais",             sigla: "CUT/FORÇA", tamanho: 70, radicalizacao: 28, alinhamento: "esquerda", pautas: ["salário", "direitos", "emprego"], capacidadeGreve: 0.8, desc: "Greves gerais e negociação coletiva." },
    "empresarial":   { nome: "Setor Empresarial (FIESP/CNI)",  sigla: "EMP",  tamanho: 66, radicalizacao: 18, alinhamento: "direita", pautas: ["tributos", "juros", "regulação"], capacidadeGreve: 0.2, desc: "Locaute, cartas públicas e pressão no Congresso." },
    "evangelico":    { nome: "Movimento Evangélico",           sigla: "EVG",  tamanho: 84, radicalizacao: 26, alinhamento: "direita", pautas: ["costumes", "educação", "família"], capacidadeGreve: 0.15, desc: "Alto poder de mobilização eleitoral." },
    "ambientalista": { nome: "Movimento Ambientalista",        sigla: "AMB",  tamanho: 38, radicalizacao: 30, alinhamento: "esquerda", pautas: ["desmatamento", "clima", "licenciamento"], capacidadeGreve: 0.2, desc: "Pressão interna e internacional simultânea." },
    "indigena":      { nome: "Movimento Indígena",             sigla: "APIB", tamanho: 22, radicalizacao: 32, alinhamento: "esquerda", pautas: ["demarcação", "garimpo", "consulta prévia"], capacidadeGreve: 0.25, desc: "Bloqueios e forte repercussão internacional." },
    "estudantil":    { nome: "Movimento Estudantil",           sigla: "UNE",  tamanho: 40, radicalizacao: 36, alinhamento: "esquerda", pautas: ["verbas", "permanência", "ensino público"], capacidadeGreve: 0.6, desc: "Ocupações e grandes passeatas urbanas." },
    "antissistema":  { nome: "Movimento Antissistema",         sigla: "—",    tamanho: 34, radicalizacao: 74, alinhamento: "extremo", pautas: ["intervenção", "anti-establishment"], capacidadeGreve: 0.5, desc: "⚠ Cresce com descrédito institucional; risco de ruptura." },
    "seguranca":     { nome: "Associações de Policiais",       sigla: "SEG",  tamanho: 30, radicalizacao: 44, alinhamento: "direita", pautas: ["salários", "excludente de ilicitude"], capacidadeGreve: 0.7, desc: "Greve policial é ilegal, mas historicamente ocorre." }
  },

  narrativas: {
    "custo_vida":   { nome: "Custo de vida alto",            pesoInicial: 64, tipo: "neg", gatilho: { inflacaoMin: 5 }, desc: "Dominante quando a inflação corrói o salário." },
    "seguranca":    { nome: "Segurança e facções",           pesoInicial: 48, tipo: "neg", gatilho: { criminalidadeMin: 55 }, desc: "Cresce com operações violentas e ataques." },
    "emprego":      { nome: "Emprego em recuperação",        pesoInicial: 37, tipo: "pos", gatilho: { desempregoMax: 7 }, desc: "Narrativa favorável em ciclo de crescimento." },
    "corrupcao":    { nome: "Corrupção no governo",          pesoInicial: 29, tipo: "neg", gatilho: { escandaloAtivo: true }, desc: "Letal: derruba aprovação e abre caminho para CPI." },
    "soberania":    { name: "Soberania e orgulho nacional",  pesoInicial: 24, tipo: "pos", gatilho: { softPowerMin: 65 }, desc: "Mobiliza em torno de conquistas externas." },
    "moral":        { nome: "Guerra cultural",               pesoInicial: 41, tipo: "neu", gatilho: { polarizacaoMin: 60 }, desc: "Pauta de costumes polariza e desloca o debate econômico." },
    "fiscal":       { nome: "Irresponsabilidade fiscal",     pesoInicial: 22, tipo: "neg", gatilho: { dividaMin: 82 }, desc: "Alimenta fuga de capitais e rebaixamento." },
    "ambiental":    { nome: "Devastação ambiental",          pesoInicial: 26, tipo: "neg", gatilho: { desmatamentoMin: 9000 }, desc: "Atrai sanções verdes e boicotes." }
  },

  /* ===================================================================
     2.22 — CENÁRIOS E DIFICULDADE (tela de posse)
  ==================================================================== */
  cenarios: {
    "posse2026": { nome: "Posse de Janeiro", dificuldade: "Padrão", tag: "PADRÃO",
      desc: "Transição pacífica. Caixa médio, inflação em queda, Congresso fragmentado.",
      overrides: { tesouroNacional: 150, riscoPais: 210, aprovacao: 52, inflacao: 4.5, cambio: 5.50, dividaPibPct: 76.3, capitalPolitico: 100, apoioCongresso: 48 },
      mods: ["mod_transicao_pacifica"], eventosIniciais: ["evento_posse"], inflacaoAlimentos: 6.2 },
    "heranca": { nome: "Herança Maldita", dificuldade: "Difícil", tag: "DIFÍCIL",
      desc: "Déficit de R$ 180 bi, risco-país em 420, rating rebaixado e fuga de capitais.",
      overrides: { tesouroNacional: 38, riscoPais: 420, aprovacao: 44, inflacao: 7.8, cambio: 6.40, dividaPibPct: 84.1, capitalPolitico: 88, apoioCongresso: 39, resultadoPrimarioMes: -22 },
      mods: ["mod_deficit_primario", "mod_rating_rebaixado"], eventosIniciais: ["evento_posse", "evento_rebaixamento"], inflacaoAlimentos: 11.4 },
    "bonanca": { nome: "Bonança das Commodities", dificuldade: "Fácil", tag: "FÁCIL",
      desc: "Supersafra, petróleo em alta e superávit comercial recorde. Espaço fiscal amplo.",
      overrides: { tesouroNacional: 285, riscoPais: 148, aprovacao: 61, inflacao: 3.1, cambio: 4.95, dividaPibPct: 69.4, capitalPolitico: 118, apoioCongresso: 54, resultadoPrimarioMes: 8 },
      mods: ["mod_supersafra", "mod_petroleo_alto"], eventosIniciais: ["evento_posse"], inflacaoAlimentos: 2.8 },
    "crise": { nome: "Véspera de Ruptura", dificuldade: "Brutal", tag: "BRUTAL",
      desc: "Onda de protestos, facções em expansão, vizinho em guerra civil e câmbio a R$ 7,20.",
      overrides: { tesouroNacional: 64, riscoPais: 520, aprovacao: 31, inflacao: 9.6, cambio: 7.20, dividaPibPct: 88.7, capitalPolitico: 72, apoioCongresso: 28, estabilidade: 34 },
      mods: ["mod_protestos_massa", "mod_faccoes_expansao", "mod_guerra_vizinha"], eventosIniciais: ["evento_posse", "evento_protestos_nacionais", "evento_crise_fronteira"], inflacaoAlimentos: 15.8 }
  },

  dificuldades: {
    "paz":      { nome: "Paz Armada",       recursosMult: 1.30, eventosMult: 0.65, iaMult: 0.70,  desastresMult: 0.5, mods: ["🕊 Eventos amenos", "＋30% recursos"] },
    "realista": { nome: "Realista",        recursosMult: 1.00, eventosMult: 1.00, iaMult: 1.00,  desastresMult: 1.0, mods: ["⚖ Equilíbrio histórico"] },
    "caos":     { nome: "Caos Sistêmico",  recursosMult: 0.75, eventosMult: 1.55, iaMult: 1.45,  desastresMult: 1.8, mods: ["🌪 Eventos em cascata", "−25% recursos"] }
  },

  formacoesPresidenciais: {
    "economista":   { nome: "Economista",   icon: "📊", bonus: "+15 Caixa Inicial • −25 Risco-País", efeitos: { tesouro: 15, riscoPais: -25, credibilidadeBC: 6, aprovacao: 0 } },
    "militar":      { nome: "Militar",      icon: "🪖", bonus: "+15 Prontidão Bélica • +12 Militares", efeitos: { prontidao: 15, satisfacaoMilitares: 12, aprovacao: -3, softPower: -2 } },
    "jurista":      { nome: "Jurista",      icon: "⚖️", bonus: "+25 Capital Político • Risco de CPI zerado", efeitos: { capitalPolitico: 25, cpiImune: true, estabilidade: 4 } },
    "empresario":   { nome: "Empresário",   icon: "🏭", bonus: "+12 Burguesia • +0,3% PIB", efeitos: { satisfacaoBurguesia: 12, pibBonus: 0.3, aprovacaoInformais: -4 } },
    "sindicalista": { nome: "Sindicalista", icon: "✊", bonus: "+10 Operários • +10 Informais", efeitos: { satisfacaoOperarios: 10, satisfacaoInformais: 10, riscoPais: 15 } },
    "diplomata":    { nome: "Diplomata",    icon: "🌐", bonus: "+15 Soft Power • +10% em acordos", efeitos: { softPower: 15, acordosBonus: 0.10, aprovacaoMilitares: -2 } },
    "cientista":    { nome: "Cientista",    icon: "🔬", bonus: "+25% Pesquisa • +8 Educação", efeitos: { pesquisaMult: 1.25, educacao: 8, capitalPolitico: -5 } },
    "outsider":     { nome: "Outsider",     icon: "🎭", bonus: "+18 Aprovação • −15 Base no Congresso", efeitos: { aprovacao: 18, apoioCongresso: -15, estabilidade: -4 } }
  },

  tracosPresidenciais: {
    "negociador": { nome: "Negociador",   efeitos: { capitalPoliticoMult: 1.10, aprovacaoCriseMult: 0.95 }, desc: "+10% Capital Político por turno, −5% aprovação em crises." },
    "tecnocrata": { nome: "Tecnocrata",   efeitos: { eficienciaAdmMult: 1.08, carismaMult: 0.94 }, desc: "+8% eficiência administrativa, −6% carisma popular." },
    "populista":  { nome: "Populista",    efeitos: { aprovacaoInicial: 12, riscoFiscalMult: 1.20 }, desc: "+12% aprovação inicial, +20% risco fiscal." },
    "estatista":  { nome: "Estatista",    efeitos: { investimentoEstatalMult: 1.10, confiancaMercadoMult: 0.92 }, desc: "+10% investimento estatal, −8% confiança do mercado." },
    "reformista": { nome: "Reformista",   efeitos: { custoLeiMult: 0.80, resistenciaCongressoMult: 1.15 }, desc: "−20% custo de leis, +15% resistência do Congresso." },
    "linha-dura": { nome: "Linha-Dura",   efeitos: { prontidaoInicial: 15, repressaoMult: 1.10, movimentosSociaisMult: 0.92 }, desc: "+15 Prontidão Bélica, +10% repressão, −8% movimentos sociais." }
  },

  /* ===================================================================
     2.23 — COMMODITIES GLOBAIS (choques externos)
  ==================================================================== */
  commodities: {
    "brent":     { nome: "Petróleo Brent",        unidade: "US$/bbl",  base: 78,   volatilidade: 0.14, impacto: { inflacao: 0.42, arrecadacao: 0.22, cambio: 0.18 } },
    "soja":      { nome: "Soja (Chicago)",        unidade: "US$/bu",   base: 11.4, volatilidade: 0.11, impacto: { exportacao: 0.30, agro: 0.28 } },
    "milho":     { nome: "Milho",                 unidade: "US$/bu",   base: 4.6,  volatilidade: 0.13, impacto: { exportacao: 0.14, inflacaoAlimentos: 0.22 } },
    "ferro62":   { nome: "Minério de ferro 62%",  unidade: "US$/t",    base: 102,  volatilidade: 0.16, impacto: { exportacao: 0.24, arrecadacao: 0.12 } },
    "cobre":     { nome: "Cobre",                 unidade: "US$/lb",   base: 4.2,  volatilidade: 0.12, impacto: { exportacao: 0.08 } },
    "ouro":      { nome: "Ouro",                  unidade: "US$/oz",   base: 2320, volatilidade: 0.09, impacto: { reservas: 0.05, exportacao: 0.06 } },
    "celulose":  { nome: "Celulose",              unidade: "US$/t",    base: 640,  volatilidade: 0.13, impacto: { exportacao: 0.07 } },
    "boi":       { nome: "Boi gordo",             unidade: "R$/@",     base: 232,  volatilidade: 0.10, impacto: { inflacaoAlimentos: 0.16, exportacao: 0.09 } },
    "cafe":      { nome: "Café arábica",          unidade: "US$/lb",   base: 2.15, volatilidade: 0.19, impacto: { exportacao: 0.05 } },
    "acucar":    { nome: "Açúcar",                unidade: "¢/lb",     base: 21,   volatilidade: 0.15, impacto: { exportacao: 0.04 } },
    "ureia":     { nome: "Ureia (fertilizante)",  unidade: "US$/t",    base: 310,  volatilidade: 0.28, impacto: { custoAgro: 0.34, inflacaoAlimentos: 0.24 } },
    "gnl":       { nome: "GNL",                   unidade: "US$/MMBtu",base: 11.5, volatilidade: 0.30, impacto: { energiaCusto: 0.28, inflacao: 0.18 } },
    "trigo":     { nome: "Trigo",                 unidade: "US$/bu",   base: 6.1,  volatilidade: 0.17, impacto: { inflacaoAlimentos: 0.18 } },
    "dxy":       { nome: "Índice Dólar (DXY)",    unidade: "índice",   base: 104,  volatilidade: 0.06, impacto: { cambio: -0.55, inflacao: 0.20, divida: 0.12 } },
    "fedrate":   { nome: "Fed Funds Rate",        unidade: "%",        base: 4.25, volatilidade: 0.04, impacto: { cambio: 0.35, fluxoCapital: -0.40 } },
    "china_gdp": { nome: "Crescimento da China",  unidade: "%",        base: 4.6,  volatilidade: 0.05, impacto: { exportacao: 0.36, commoditiesMult: 0.30 } }
  },

  /* ===================================================================
     2.24 — DESASTRES NATURAIS E CHOQUES
  ==================================================================== */
  desastresNaturais: {
    "enchente_rs":       { nome: "Enchente catastrófica no RS",     probMes: 0.010, ufs: ["RS","SC"], severidade: CONST.SEVERIDADE.CRITICA, custoBase: 42.0, efeitos: { pibMult: 0.985, aprovacao: -4, mortes: 180, desabrigados: 620000 }, desc: "Chuvas extremas inundam a região metropolitana e o Vale do Taquari." },
    "seca_amazonia":     { nome: "Seca histórica na Amazônia",      probMes: 0.014, ufs: ["AM","AC","PA","RO"], severidade: CONST.SEVERIDADE.GRAVE, custoBase: 18.0, efeitos: { energiaProdMult: 0.93, inflacaoAlimentos: 3.2, navegabilidade: -40 }, desc: "Rios abaixo da cota mínima isolam cidades e travam transporte." },
    "deslizamento_serra":{ nome: "Deslizamento na Serra",           probMes: 0.016, ufs: ["RJ","SP","MG","SC"], severidade: CONST.SEVERIDADE.GRAVE, custoBase: 9.0,  efeitos: { mortes: 120, aprovacao: -3 }, desc: "Encostas ocupadas cedem após chuvas intensas." },
    "queimadas_pantanal":{ nome: "Queimadas no Pantanal",           probMes: 0.018, ufs: ["MT","MS"], severidade: CONST.SEVERIDADE.GRAVE, custoBase: 6.0, efeitos: { softPower: -6, turismo: -18, saude: -3 }, desc: "Fogo descontrolado destrói bioma único e gera fumaça em capitais." },
    "ciclone_subtropical":{ nome: "Ciclone subtropical",            probMes: 0.012, ufs: ["RS","SC","PR"], severidade: CONST.SEVERIDADE.GRAVE, custoBase: 12.0, efeitos: { aprovacao: -2, energiaProdMult: 0.97 }, desc: "Ventos acima de 120 km/h atingem o litoral sul." },
    "onda_calor":        { nome: "Onda de calor extrema",           probMes: 0.020, ufs: ["SP","MG","GO","MS","PR"], severidade: CONST.SEVERIDADE.ATENCAO, custoBase: 4.0, efeitos: { energiaConsMult: 1.09, saude: -3, agro: -4 }, desc: "Recorde de temperatura pressiona o sistema elétrico." },
    "pandemia":          { nome: "Surto respiratório de alcance nacional", probMes: 0.004, ufs: ["TODAS"], severidade: CONST.SEVERIDADE.CRITICA, custoBase: 90.0, efeitos: { pibMult: 0.93, mortes: 45000, aprovacao: -12 }, desc: "Nova variante exige medidas sanitárias e trava a economia." },
    "rompimento_barragem":{ nome: "Rompimento de barragem de rejeitos", probMes: 0.006, ufs: ["MG","PA"], severidade: CONST.SEVERIDADE.CRITICA, custoBase: 22.0, efeitos: { ambiental: -30, aprovacao: -8, softPower: -5 }, desc: "Lama de rejeitos soterrega comunidades e rios." },
    "apagao_nacional":   { nome: "Apagão no Sistema Interligado",   probMes: 0.007, ufs: ["TODAS"], severidade: CONST.SEVERIDADE.CRITICA, custoBase: 16.0, efeitos: { pibMult: 0.99, aprovacao: -9 }, desc: "Falha em cascata desliga o país por horas." },
    "ataque_cibernetico":{ nome: "Ataque cibernético a infraestrutura crítica", probMes: 0.009, ufs: ["TODAS"], severidade: CONST.SEVERIDADE.GRAVE, custoBase: 8.0, efeitos: { eficienciaAdmMult: 0.90, aprovacao: -4, riscoCiber: 20 }, desc: "Ransomware paralisa sistemas bancários ou hospitalares." },
    "crise_refugiados":  { nome: "Fluxo massivo de refugiados",     probMes: 0.010, ufs: ["RR","AM","SP"], severidade: CONST.SEVERIDADE.ATENCAO, custoBase: 5.0, efeitos: { custoSocial: 3, polarizacao: 6 }, desc: "Colapso em país vizinho desloca dezenas de milhares." }
  },

  /* ===================================================================
     2.25 — EVENTOS (com gatilhos declarativos)
         gatilho: { <variavel>Min|Max, reqLei, reqFoco, reqTech,
                    turnoMin, probMes, cooldown, unica }
  ==================================================================== */
  eventos: {
    /* --- LEGADO --- */
    "greve_caminhoneiros": {
      titulo: "Paralisação Nacional dos Caminhoneiros", categoria: CONST.CATEGORIAS_EVENTO.CRISE, severidade: CONST.SEVERIDADE.CRITICA, pausarJogo: true,
      desc: "A alta nos combustíveis levou a bloqueios nas BRs. O abastecimento começa a cair.",
      gatilho: { inflacaoMin: 5.5, probMes: 0.05, cooldown: 10, condicionalExtra: "dieselAlto" },
      opcoes: [
        { texto: "Subsidiar diesel e abrir linha de crédito (Caixa −R$ 18 bi)", efeito: { tesouro: -18, satisfacao: { classe_media: 8, informais: 8 }, inflacao: -0.3 } },
        { texto: "Negociar tabela de frete com o Congresso (CP −20)", efeito: { capitalPolitico: -20, satisfacao: { burguesia: -6, ruralistas: 6 } } },
        { texto: "Acionar GLO e desobstruir rodovias à força", efeito: { satisfacao: { militares: 10, operarios: -14, informais: -8 }, aprovacao: -6, indiceDemocratico: -4 } }
      ]
    },
    "crise_energetica": {
      titulo: "Alerta Vermelho nos Reservatórios", categoria: CONST.CATEGORIAS_EVENTO.CRISE, severidade: CONST.SEVERIDADE.GRAVE, pausarJogo: true,
      desc: "Estiagem prolongada reduziu o nível das hidrelétricas. Risco de racionamento.",
      gatilho: { probMes: 0.04, cooldown: 14, condicionalExtra: "reservatoriosBaixos" },
      opcoes: [
        { texto: "Acionar parque termelétrico máximo (Caixa −R$ 15 bi)", efeito: { tesouro: -15, inflacao: 0.6, poluicao: 12 } },
        { texto: "Programa emergencial de redução de consumo", efeito: { pibMult: 0.99, satisfacao: { classe_media: -9, burguesia: -8 }, aprovacao: -3 } }
      ]
    },

    /* --- POSSE / MARCOS --- */
    "evento_posse": {
      titulo: "Discurso de Posse no Parlatório", categoria: CONST.CATEGORIAS_EVENTO.MARCO, severidade: CONST.SEVERIDADE.INFO, pausarJogo: true,
      desc: "Diante da Praça dos Três Poderes lotada, o presidente recebe a faixa e define o tom do mandato.",
      gatilho: { turnoMax: 1, unica: true, probMes: 1 },
      opcoes: [
        { texto: "Discurso de união e reconciliação", efeito: { aprovacao: 4, polarizacao: -6, estabilidade: 4, satisfacao: { classe_media: 4 } } },
        { texto: "Discurso de combate e ruptura", efeito: { aprovacao: 2, polarizacao: 10, capitalPolitico: 15, estabilidade: -4, satisfacao: { burguesia: -6 } } },
        { texto: "Discurso técnico de metas e números", efeito: { credibilidadeBC: 6, riscoPais: -12, aprovacao: -1, satisfacao: { burguesia: 6, informais: -3 } } }
      ]
    },
    "evento_cem_dias": {
      titulo: "Balanço dos 100 Dias", categoria: CONST.CATEGORIAS_EVENTO.POLITICA, severidade: CONST.SEVERIDADE.INFO,
      desc: "A imprensa avalia os primeiros meses. O mercado quer sinal fiscal; a rua quer resultado.",
      gatilho: { turnoMin: 3, turnoMax: 4, unica: true, probMes: 1 },
      opcoes: [
        { texto: "Anunciar pacote de entregas sociais", efeito: { aprovacao: 3, tesouro: -6, riscoPais: 8, satisfacao: { informais: 10 } } },
        { texto: "Anunciar ajuste fiscal crível", efeito: { riscoPais: -28, aprovacao: -3, satisfacao: { burguesia: 12, servidores: -8 } } },
        { texto: "Focar em obras e infraestrutura", efeito: { aprovacao: 2, tesouro: -9, acessoDelta: 0.02, emprego: 0.3 } }
      ]
    },
    "evento_rebaixamento": {
      titulo: "Agência Rebaixa a Nota do Brasil", categoria: CONST.CATEGORIAS_EVENTO.ECONOMIA, severidade: CONST.SEVERIDADE.CRITICA, pausarJogo: true,
      desc: "A perspectiva negativa virou corte. O risco-país dispara e o câmbio abre em alta.",
      gatilho: { dividaMin: 82, probMes: 0.06, cooldown: 18 },
      opcoes: [
        { texto: "Anunciar contingenciamento imediato", efeito: { riscoPais: -40, aprovacao: -5, tesouro: 8, satisfacao: { servidores: -10, informais: -6 } } },
        { texto: "Enviar pacote fiscal ao Congresso em urgência", efeito: { capitalPolitico: -30, riscoPais: -25, apoioCongresso: -4 } },
        { texto: "Criticar publicamente a agência", efeito: { riscoPais: 18, aprovacao: 2, credibilidadeBC: -6, estabilidade: -5 } }
      ]
    },

    /* --- POLÍTICA / CONGRESSO --- */
    "evento_cpi": {
      titulo: "Instalação de CPI no Congresso", categoria: CONST.CATEGORIAS_EVENTO.POLITICA, severidade: CONST.SEVERIDADE.GRAVE, pausarJogo: true,
      desc: "A oposição reuniu as assinaturas. A comissão investigará denúncias no Executivo.",
      gatilho: { aprovacaoMax: 45, probMes: 0.05, cooldown: 12 },
      opcoes: [
        { texto: "Indicar aliados para dominar a relatoria (CP −25)", efeito: { capitalPolitico: -25, riscoCpi: -30, aprovacao: -2, indiceDemocratico: -3 } },
        { texto: "Colaborar integralmente com as investigações", efeito: { indiceDemocratico: 6, estabilidade: 4, riscoEscandalo: 12, aprovacao: 2 } },
        { texto: "Ignorar e apostar no desgaste da comissão", efeito: { riscoEscandalo: 25, aprovacao: -6, apoioCongresso: -6 } }
      ]
    },
    "evento_escandalo_corrupcao": {
      titulo: "Escândalo de Corrupção no Governo", categoria: CONST.CATEGORIAS_EVENTO.POLITICA, severidade: CONST.SEVERIDADE.CRITICA, pausarJogo: true,
      desc: "Reportagem revela desvio em contratos de um ministério. A oposição protocola pedido de impeachment.",
      gatilho: { probMes: 0.035, cooldown: 10 },
      opcoes: [
        { texto: "Demitir o ministro e abrir sindicância", efeito: { aprovacao: -4, estabilidade: 6, riscoImpeachment: -12, apoioCongresso: -4 } },
        { texto: "Defender o ministro e acusar perseguição", efeito: { aprovacao: -10, riscoImpeachment: 18, polarizacao: 14, riscoEscandalo: 20 } },
        { texto: "Negociar arquivamento com o Centrão (Caixa −R$ 6 bi em emendas)", efeito: { tesouro: -6, aprovacao: -6, riscoImpeachment: -8, riscoEscandalo: 14, indiceDemocratico: -6 } }
      ]
    },
    "evento_traicao_base": {
      titulo: "Ruptura na Base Aliada", categoria: CONST.CATEGORIAS_EVENTO.POLITICA, severidade: CONST.SEVERIDADE.GRAVE,
      desc: "Um partido da coalizão anuncia independência e ameaça votar contra a pauta econômica.",
      gatilho: { apoioCongressoMax: 55, probMes: 0.06, cooldown: 6 },
      opcoes: [
        { texto: "Oferecer um ministério (Caixa −R$ 0,4 bi/mês)", efeito: { apoioCongresso: 12, eficienciaAdmMult: 0.97, riscoEscandalo: 8 } },
        { texto: "Liberar R$ 2 bi em emendas", efeito: { tesouro: -2, apoioCongresso: 8, riscoEscandalo: 10 } },
        { texto: "Manter a coerência e perder votos", efeito: { apoioCongresso: -14, estabilidade: -4, aprovacao: -2, indiceDemocratico: 3 } }
      ]
    },
    "evento_veto_derrubado": {
      titulo: "Congresso Derruba Veto Presidencial", categoria: CONST.CATEGORIAS_EVENTO.POLITICA, severidade: CONST.SEVERIDADE.ATENCAO,
      desc: "Em sessão conjunta, deputados e senadores rejeitaram o veto e mantiveram jabuti bilionário.",
      gatilho: { apoioCongressoMax: 50, probMes: 0.05, cooldown: 8 },
      opcoes: [
        { texto: "Aceitar e adaptar a execução", efeito: { tesouro: -4, aprovacao: -1, apoioCongresso: 4 } },
        { texto: "Judicializar no STF", efeito: { atritoSTF: 12, estabilidade: -3, riscoJudicial: 20 } },
        { texto: "Ir a público denunciar o jabuti", efeito: { aprovacao: 3, apoioCongresso: -10, polarizacao: 6 } }
      ]
    },
    "evento_stf_liminar": {
      titulo: "Liminar do STF Suspende Decreto", categoria: CONST.CATEGORIAS_EVENTO.POLITICA, severidade: CONST.SEVERIDADE.GRAVE,
      desc: "Ministro concede liminar monocrática e paralisa uma política central do governo.",
      gatilho: { atritoSTFMin: 45, probMes: 0.07, cooldown: 7 },
      opcoes: [
        { texto: "Cumprir e reescrever o ato", efeito: { estabilidade: 4, atritoSTF: -10, capitalPolitico: -8 } },
        { texto: "Recorrer ao plenário do STF", efeito: { atritoSTF: 4, tempoPerdido: 2 } },
        { texto: "Descumprir publicamente a decisão", efeito: { atritoSTF: 25, estabilidade: -14, indiceDemocratico: -12, riscoRuptura: 15 } }
      ]
    },
    "pedido_impeachment": {
      titulo: "Pedido de Impeachment Protocolado", categoria: CONST.CATEGORIAS_EVENTO.CRISE, severidade: CONST.SEVERIDADE.CRITICA, pausarJogo: true,
      desc: "O presidente da Câmara recebeu denúncia por crime de responsabilidade. A pressão é nacional.",
      gatilho: { aprovacaoMax: 26, estabilidadeMax: 35, probMes: 0.08, cooldown: 6 },
      opcoes: [
        { texto: "Mobilizar a rua e os movimentos aliados", efeito: { polarizacao: 18, aprovacao: 4, riscoImpeachment: -6, estabilidade: -8 } },
        { texto: "Negociar cargos e emendas pela arquivamento", efeito: { tesouro: -14, apoioCongresso: 16, riscoImpeachment: -18, indiceDemocratico: -6, riscoEscandalo: 12 } },
        { texto: "Renunciar e preservar o mandato do vice", efeito: { fimDeJogo: "renuncia" } }
      ]
    },

    /* --- ECONOMIA --- */
    "evento_fuga_capitais": {
      titulo: "Fuga de Capitais e Estresse Cambial", categoria: CONST.CATEGORIAS_EVENTO.ECONOMIA, severidade: CONST.SEVERIDADE.CRITICA, pausarJogo: true,
      desc: "Fundos estrangeiros zeram posição em Brasil. O dólar rompe patamares históricos.",
      gatilho: { riscoPaisMin: 380, probMes: 0.09, cooldown: 9 },
      opcoes: [
        { texto: "Elevar a Selic em 2 p.p. e queimar reservas", efeito: { selic: 2.0, reservas: -28, cambio: -0.40, riscoPais: -50, pibMult: 0.985 } },
        { texto: "Impor controle temporário de capitais", efeito: { cambio: -0.10, riscoPais: 40, investimento: -18, softPower: -6 } },
        { texto: "Não intervir e deixar o câmbio flutuar", efeito: { cambio: 0.85, inflacao: 1.1, aprovacao: -6, reservas: 0 } }
      ]
    },
    "evento_supersafra": {
      titulo: "Supersafra Recorde", categoria: CONST.CATEGORIAS_EVENTO.ECONOMIA, severidade: CONST.SEVERIDADE.INFO,
      desc: "Clima favorável e tecnologia entregam a maior safra da história.",
      gatilho: { probMes: 0.05, cooldown: 14 },
      opcoes: [
        { texto: "Formar estoques públicos (Caixa −R$ 8 bi)", efeito: { tesouro: -8, inflacaoAlimentos: -3.2, segurancaAlimentar: 8, satisfacao: { ruralistas: 8, informais: 6 } } },
        { texto: "Deixar o mercado exportar livremente", efeito: { exportacao: 12, cambio: -0.12, arrecadacao: 6, inflacaoAlimentos: 1.4 } },
        { texto: "Criar linha de crédito para armazenagem", efeito: { tesouro: -3, agroProd: 6, satisfacao: { ruralistas: 10 } } }
      ]
    },
    "evento_quebra_safra": {
      titulo: "Quebra de Safra por Seca", categoria: CONST.CATEGORIAS_EVENTO.ECONOMIA, severidade: CONST.SEVERIDADE.GRAVE,
      desc: "Estiagem no Centro-Sul derruba a produtividade e pressiona os preços de alimentos.",
      gatilho: { probMes: 0.05, cooldown: 12 },
      opcoes: [
        { texto: "Acionar seguro rural emergencial (Caixa −R$ 10 bi)", efeito: { tesouro: -10, satisfacao: { ruralistas: 12 }, inflacaoAlimentos: -1.2 } },
        { texto: "Reduzir impostos de importação de alimentos", efeito: { inflacaoAlimentos: -3.0, arrecadacao: -4, satisfacao: { ruralistas: -10, informais: 8 } } },
        { texto: "Não intervir e deixar o preço subir", efeito: { inflacao: 0.8, inflacaoAlimentos: 6.0, aprovacao: -7, satisfacao: { informais: -14 } } }
      ]
    },
    "evento_petrobras_pressao": {
      titulo: "Pressão sobre a Política de Preços da Petrobras", categoria: CONST.CATEGORIAS_EVENTO.ECONOMIA, severidade: CONST.SEVERIDADE.GRAVE,
      desc: "O petróleo subiu e a defasagem dos combustíveis virou crise de governança na estatal.",
      gatilho: { probMes: 0.06, cooldown: 10, condicionalExtra: "petroleoAlto" },
      opcoes: [
        { texto: "Manter a paridade internacional (PPI)", efeito: { inflacao: 0.7, aprovacao: -5, riscoPais: -18, satisfacao: { burguesia: 8, informais: -10 } } },
        { texto: "Segurar preços e assumir o custo fiscal", efeito: { tesouro: -14, inflacao: -0.3, aprovacao: 3, riscoPais: 22, satisfacao: { burguesia: -12 } } },
        { texto: "Criar fundo de estabilização com dividendos", efeito: { tesouro: -5, inflacao: 0.2, aprovacao: 0, riscoPais: 6 } }
      ]
    },
    "evento_banco_em_crise": {
      titulo: "Crise em Banco Médio", categoria: CONST.CATEGORIAS_EVENTO.ECONOMIA, severidade: CONST.SEVERIDADE.CRITICA, pausarJogo: true,
      desc: "Corrida bancária em instituição com forte exposição a crédito consignado.",
      gatilho: { selicMin: 13, probMes: 0.03, cooldown: 20 },
      opcoes: [
        { texto: "Intervir com liquidez do BC (−R$ 25 bi em títulos)", efeito: { tesouro: -25, estabilidadeFinanceira: 10, riscoMoral: 12, aprovacao: -2 } },
        { texto: "Deixar quebrar e acionar o FGC", efeito: { poupancaPerdida: 8, aprovacao: -8, creditoMult: 0.94, indiceConfianca: -12 } },
        { texto: "Estatalizar temporariamente o banco", efeito: { tesouro: -18, estabilidadeFinanceira: 14, riscoPais: 18, satisfacao: { burguesia: -14 } } }
      ]
    },
    "evento_bolha_imobiliaria": {
      titulo: "Desaceleração do Mercado Imobiliário", categoria: CONST.CATEGORIAS_EVENTO.ECONOMIA, severidade: CONST.SEVERIDADE.ATENCAO,
      desc: "Juros altos travaram lançamentos e distratos aumentaram na construção civil.",
      gatilho: { selicMin: 12.5, probMes: 0.05, cooldown: 14 },
      opcoes: [
        { texto: "Ampliar subsídio habitacional (Caixa −R$ 7 bi)", efeito: { tesouro: -7, emprego: 0.6, aprovacao: 3 } },
        { texto: "Liberar compulsório para crédito imobiliário", efeito: { creditoMult: 1.05, inflacao: 0.2, riscoBancario: 8 } },
        { texto: "Deixar o ciclo se ajustar", efeito: { emprego: -0.8, aprovacao: -3, inflacao: -0.2 } }
      ]
    },

    /* --- SOCIAL --- */
    "evento_protestos_nacionais": {
      titulo: "Onda de Protestos nas Capitais", categoria: CONST.CATEGORIAS_EVENTO.SOCIAL, severidade: CONST.SEVERIDADE.CRITICA, pausarJogo: true,
      desc: "Centenas de milhares nas ruas. Pautas difusas, forte presença de jovens e convocações online.",
      gatilho: { aprovacaoMax: 38, probMes: 0.08, cooldown: 8 },
      opcoes: [
        { texto: "Dialogar e receber lideranças no Planalto", efeito: { aprovacao: 4, capitalPolitico: -10, polarizacao: -6, estabilidade: 4 } },
        { texto: "Anunciar pacote de atendimento às pautas (Caixa −R$ 12 bi)", efeito: { tesouro: -12, aprovacao: 8, riscoFiscal: 12 } },
        { texto: "Reprimir com força policial", efeito: { aprovacao: -12, radicalizacao: 22, indiceDemocratico: -10, direitosHumanos: -12, estabilidade: -10 } }
      ]
    },
    "evento_greve_geral": {
      titulo: "Greve Geral Convocada pelas Centrais", categoria: CONST.CATEGORIAS_EVENTO.SOCIAL, severidade: CONST.SEVERIDADE.GRAVE, pausarJogo: true,
      desc: "Transporte, bancos e educação param por 24 horas em todo o país.",
      gatilho: { radicalizacaoMin: 55, probMes: 0.05, cooldown: 12 },
      opcoes: [
        { texto: "Negociar reajuste e retirar pauta impopular", efeito: { tesouro: -6, aprovacao: -1, satisfacao: { operarios: 14, servidores: 10 }, radicalizacao: -18 } },
        { texto: "Manter a posição e aguardar o desgaste", efeito: { pibMult: 0.995, aprovacao: -4, radicalizacao: 12, satisfacao: { operarios: -12 } } },
        { texto: "Judicializar a greve como abusiva", efeito: { atritoSTF: 8, radicalizacao: 20, satisfacao: { operarios: -18, burguesia: 8 } } }
      ]
    },
    "evento_chacina": {
      titulo: "Operação Policial com Muitas Mortes", categoria: CONST.CATEGORIAS_EVENTO.SOCIAL, severidade: CONST.SEVERIDADE.CRITICA, pausarJogo: true,
      desc: "Ação em comunidade termina com dezenas de mortos e repercussão internacional imediata.",
      gatilho: { criminalidadeMin: 60, probMes: 0.05, cooldown: 10 },
      opcoes: [
        { texto: "Apoiar a operação e endurecer o discurso", efeito: { aprovacao: 4, satisfacao: { militares: 10, classe_media: 6 }, direitosHumanos: -14, softPower: -6, radicalizacao: 12 } },
        { texto: "Determinar investigação independente", efeito: { direitosHumanos: 8, softPower: 3, aprovacao: -3, satisfacao: { militares: -14 } } },
        { texto: "Propor câmeras corporais obrigatórias", efeito: { criminalidade: -4, letalidadeMult: 0.80, tesouro: -2, aprovacao: 1 } }
      ]
    },
    "evento_epidemia_local": {
      titulo: "Epidemia de Dengue/Arbovirose", categoria: CONST.CATEGORIAS_EVENTO.SOCIAL, severidade: CONST.SEVERIDADE.GRAVE,
      desc: "Surtos superlotam UPAs em vários estados simultaneamente.",
      gatilho: { probMes: 0.07, cooldown: 12, sazonal: [1,2,3,4,5] },
      opcoes: [
        { texto: "Força-tarefa nacional com fumacê e hidratação (−R$ 3 bi)", efeito: { tesouro: -3, saude: 5, aprovacao: 2 } },
        { texto: "Campanha de vacinação e vigilância", efeito: { tesouro: -5, saude: 8, pesquisaBonus: 3 } },
        { texto: "Deixar a cargo dos estados", efeito: { saude: -5, aprovacao: -3, mortes: 900 } }
      ]
    },
    "evento_crise_indigena": {
      titulo: "Conflito em Terra Indígena", categoria: CONST.CATEGORIAS_EVENTO.SOCIAL, severidade: CONST.SEVERIDADE.GRAVE,
      desc: "Garimpeiros e povos originários entram em confronto armado; a imprensa internacional acompanha.",
      gatilho: { probMes: 0.05, cooldown: 10 },
      opcoes: [
        { texto: "Operação de desintrusão com PF e Forças", efeito: { tesouro: -4, softPower: 8, desmatamento: -6, satisfacao: { ruralistas: -12 }, atritoAgro: 14 } },
        { texto: "Mediação e mesa de diálogo permanente", efeito: { capitalPolitico: -10, estabilidade: 4, softPower: 3 } },
        { texto: "Suspender demarcações e priorizar mineração", efeito: { softPower: -12, arrecadacao: 5, direitosHumanos: -14, atritoInternacional: 10 } }
      ]
    },
    "evento_imigracao": {
      titulo: "Crise Humanitária na Fronteira Norte", categoria: CONST.CATEGORIAS_EVENTO.SOCIAL, severidade: CONST.SEVERIDADE.GRAVE,
      desc: "Milhares de pessoas cruzam a fronteira por dia; serviços locais entraram em colapso.",
      gatilho: { probMes: 0.05, cooldown: 12 },
      opcoes: [
        { texto: "Operação Acolhida ampliada (−R$ 2,5 bi)", efeito: { tesouro: -2.5, softPower: 6, direitosHumanos: 8, aprovacaoRR: -4 } },
        { texto: "Interiorização forçada para outros estados", efeito: { tesouro: -1.8, polarizacao: 8, aprovacao: -2 } },
        { texto: "Fechar a fronteira temporariamente", efeito: { aprovacao: 3, softPower: -14, direitosHumanos: -12, comercio: -2 } }
      ]
    },

    /* --- DEFESA / SEGURANÇA --- */
    "evento_ataque_faccoes": {
      titulo: "Onda de Ataques do Crime Organizado", categoria: CONST.CATEGORIAS_EVENTO.CRISE, severidade: CONST.SEVERIDADE.CRITICA, pausarJogo: true,
      desc: "Ônibus queimados, ataques a delegacias e toque de recolher em capital do Nordeste.",
      gatilho: { crimeOrganizadoMin: 60, probMes: 0.05, cooldown: 10 },
      opcoes: [
        { texto: "Transferir lideranças para presídios federais", efeito: { crimeOrganizado: -14, criminalidade: -8, riscoRetaliacao: 12 } },
        { texto: "GLO com emprego das Forças Armadas", efeito: { criminalidade: -16, tesouro: -3.2, letalidade: 10, indiceDemocratico: -4 } },
        { texto: "Inteligência financeira e bloqueio de bens", efeito: { crimeOrganizado: -20, inteligencia: -6, meses: 4 } }
      ]
    },
    "evento_incursao_fronteira": {
      titulo: "Incursão Armada na Fronteira", categoria: CONST.CATEGORIAS_EVENTO.DEFESA, severidade: CONST.SEVERIDADE.CRITICA, pausarJogo: true,
      desc: "Grupo armado estrangeiro cruze a fronteira em perseguição a dissidentes.",
      gatilho: { tensaoTeatroMin: 45, probMes: 0.04, cooldown: 14 },
      opcoes: [
        { texto: "Rechaçar militarmente e notificar o país vizinho", efeito: { prontidao: -6, softPower: -4, tensaoTeatro: 20, riscoGuerra: 12 } },
        { texto: "Protesto diplomático e reforço de fronteira", efeito: { tesouro: -2, tensaoTeatro: 8, reputacao: 3 } },
        { texto: "Operação conjunta com o país vizinho", efeito: { relacaoRegional: 8, crimeOrganizado: -10, capitalPolitico: -8 } }
      ]
    },
    "evento_ciberataque": {
      titulo: "Ciberataque a Sistemas Federais", categoria: CONST.CATEGORIAS_EVENTO.DEFESA, severidade: CONST.SEVERIDADE.CRITICA, pausarJogo: true,
      desc: "Ransomware atingiu órgãos públicos; dados de cidadãos podem ter sido expostos.",
      gatilho: { probMes: 0.045, cooldown: 12 },
      opcoes: [
        { texto: "Responder com operação cibernética ofensiva", efeito: { inteligencia: -10, reputacao: -4, riscoEscalada: 18, contraespionagem: 10 } },
        { texto: "Blindar infraestrutura e auditar sistemas", efeito: { tesouro: -4, riscoCiber: -25, eficienciaAdmMult: 0.96 } },
        { texto: "Minimizar publicamente o incidente", efeito: { riscoCiber: 12, aprovacao: -4, credibilidadeGov: -8 } }
      ]
    },
    "evento_motim_militar": {
      titulo: "Insatisfação no Alto Comando", categoria: CONST.CATEGORIAS_EVENTO.DEFESA, severidade: CONST.SEVERIDADE.CRITICA, pausarJogo: true,
      desc: "Oficiais-generais ameaçam entregar cargos coletivamente por orçamento e discursos presidenciais.",
      gatilho: { satisfacaoMilitaresMax: 35, probMes: 0.07, cooldown: 12 },
      opcoes: [
        { texto: "Recompor orçamento e reajustar salários (−R$ 5 bi)", efeito: { tesouro: -5, satisfacao: { militares: 18 }, riscoRuptura: -20 } },
        { texto: "Trocar o comando e reafirmar a autoridade civil", efeito: { satisfacao: { militares: -20 }, estabilidade: -8, indiceDemocratico: 8, riscoRuptura: 12 } },
        { texto: "Negociar politicamente e ceder espaços", efeito: { satisfacao: { militares: 10 }, indiceDemocratico: -10, apoioCongresso: 6, riscoRuptura: 4 } }
      ]
    },

    /* --- DIPLOMACIA --- */
    "evento_crise_essequibo": {
      titulo: "Escalada na Disputa de Essequibo", categoria: CONST.CATEGORIAS_EVENTO.DIPLOMACIA, severidade: CONST.SEVERIDADE.CRITICA, pausarJogo: true,
      desc: "Tropas venezuelanas se concentram na fronteira. Guiana pede apoio regional ao Brasil.",
      gatilho: { probMes: 0.03, cooldown: 20 },
      opcoes: [
        { texto: "Mediação presidencial direta e cúpula regional", efeito: { softPower: 12, relacaoRegional: 10, capitalPolitico: -12, tensaoTeatro: -14 } },
        { texto: "Reforçar militarmente a fronteira norte", efeito: { tesouro: -6, prontidao: -8, tensaoTeatro: 18, riscoGuerra: 10 } },
        { texto: "Apoiar formalmente a Guiana", efeito: { relacao: { VEN: -20, GUY: 22 }, softPower: 4, riscoSancaoVenezuela: 8 } }
      ]
    },
    "evento_sancao_comercial": {
      titulo: "Barreira Sanitária contra a Carne Brasileira", categoria: CONST.CATEGORIAS_EVENTO.DIPLOMACIA, severidade: CONST.SEVERIDADE.GRAVE,
      desc: "Um grande importador suspende compras alegando caso isolado de mal da vaca louca.",
      gatilho: { probMes: 0.04, cooldown: 16 },
      opcoes: [
        { texto: "Missão técnica e rastreabilidade total", efeito: { tesouro: -2, exportacao: -4, softPower: 3, recuperacaoMeses: 4 } },
        { texto: "Retaliar com barreiras equivalentes", efeito: { exportacao: -10, inflacaoAlimentos: -2.0, relacaoInternacional: -12, atritoOMC: 20 } },
        { texto: "Recorrer à OMC", efeito: { capitalPolitico: -6, recuperacaoMeses: 8, reputacao: 4 } }
      ]
    },
    "evento_acordo_ue": {
      titulo: "Janela para Ratificar o Acordo UE–Mercosul", categoria: CONST.CATEGORIAS_EVENTO.DIPLOMACIA, severidade: CONST.SEVERIDADE.ATENCAO,
      desc: "Europeus aceitam reabrir a negociação se o Brasil apresentar metas ambientais verificáveis.",
      gatilho: { probMes: 0.035, cooldown: 18 },
      opcoes: [
        { texto: "Apresentar plano de desmatamento zero auditável", efeito: { desmatamento: -18, exportacao: 12, softPower: 10, atritoAgro: 18, satisfacao: { ruralistas: -14 } } },
        { texto: "Negociar salvaguardas para a indústria local", efeito: { exportacao: 6, industriaLocal: 4, meses: 6 } },
        { texto: "Priorizar acordos bilaterais fora da UE", efeito: { exportacao: 4, softPower: -3, relacao: { EUU: -4 } } }
      ]
    },
    "evento_oferta_investimento": {
      titulo: "Megainvestimento Estrangeiro Anunciado", categoria: CONST.CATEGORIAS_EVENTO.ECONOMIA, severidade: CONST.SEVERIDADE.INFO,
      desc: "Conglomerado asiático avalia instalar fábrica de baterias e semicondutores no país.",
      gatilho: { riscoPaisMax: 260, probMes: 0.05, cooldown: 14 },
      opcoes: [
        { texto: "Conceder incentivos fiscais agressivos", efeito: { arrecadacao: -6, emprego: 2.4, investimento: 22, industriaProd: 8, satisfacao: { burguesia: -6 } } },
        { texto: "Exigir transferência de tecnologia", efeito: { investimento: 10, pesquisaBonus: 18, probCancelamento: 0.35 } },
        { texto: "Ofertar apenas terreno e infraestrutura", efeito: { tesouro: -2, emprego: 1.2, investimento: 8 } }
      ]
    },

    /* --- CLIMA / AMBIENTE --- */
    "evento_cop_brasil": {
      titulo: "Brasil Sedia Conferência Climática Global", categoria: CONST.CATEGORIAS_EVENTO.DIPLOMACIA, severidade: CONST.SEVERIDADE.INFO,
      desc: "Chefes de Estado desembarcam no país. Vitrine mundial e cobrança simultânea.",
      gatilho: { turnoMin: 24, probMes: 0.03, unica: true },
      opcoes: [
        { texto: "Anunciar meta climática ousada (NDC reforçada)", efeito: { softPower: 14, financiamento: 18, atritoAgro: 14, satisfacao: { ruralistas: -10 } } },
        { texto: "Criar fundo internacional para florestas", efeito: { financiamento: 24, softPower: 10, desmatamento: -10 } },
        { texto: "Focar em adaptação e cobrar países ricos", efeito: { softPower: 6, reputacao: 8, financiamento: 8 } }
      ]
    },
    "evento_recorde_desmatamento": {
      titulo: "Recorde de Desmatamento Divulgado", categoria: CONST.CATEGORIAS_EVENTO.CRISE, severidade: CONST.SEVERIDADE.GRAVE,
      desc: "Dados de satélite mostram alta expressiva. Boicotes a produtos brasileiros ganham força.",
      gatilho: { desmatamentoMin: 11000, probMes: 0.06, cooldown: 12 },
      opcoes: [
        { texto: "Reforçar Ibama, ICMBio e Força Nacional Ambiental (−R$ 3 bi)", efeito: { tesouro: -3, desmatamento: -22, softPower: 8, atritoAgro: 12 } },
        { texto: "Questionar a metodologia dos dados", efeito: { softPower: -10, riscoBoicote: 22, aprovacaoRural: 4 } },
        { texto: "Anunciar plano de pagamento por serviços ambientais", efeito: { tesouro: -5, desmatamento: -14, softPower: 6, satisfacao: { ruralistas: 4 } } }
      ]
    },
    "evento_rompimento": {
      titulo: "Rompimento de Barragem de Rejeitos", categoria: CONST.CATEGORIAS_EVENTO.CRISE, severidade: CONST.SEVERIDADE.CRITICA, pausarJogo: true,
      desc: "Lama atinge rio importante, comunidades e área de preservação. Comoção nacional.",
      gatilho: { probMes: 0.02, cooldown: 24 },
      opcoes: [
        { texto: "Responsabilizar a mineradora e multar em valor bilionário", efeito: { arrecadacao: 8, investimento: -10, aprovacao: 4, satisfacao: { burguesia: -12 } } },
        { texto: "Proibir barragens a montante em todo o país", efeito: { ofertaMinerio: -12, exportacao: -6, aprovacao: 6, softPower: 4, desemprego: 0.4 } },
        { texto: "Focar em socorro e reconstrução", efeito: { tesouro: -12, aprovacao: 2, riscoRepeticao: 18 } }
      ]
    },

    /* --- TECNOLOGIA / MARCOS --- */
    "evento_lancamento_satelite": {
      titulo: "Lançamento Bem-Sucedido em Alcântara", categoria: CONST.CATEGORIAS_EVENTO.MARCO, severidade: CONST.SEVERIDADE.INFO,
      desc: "O país coloca em órbita satélite desenvolvido nacionalmente.",
      gatilho: { reqTech: "tech_satelites", probMes: 0.08, unica: true },
      opcoes: [
        { texto: "Explorar comercialmente a base de Alcântara", efeito: { receitaEspacial: 4, softPower: 8, investimento: 8 } },
        { texto: "Priorizar uso militar e de monitoramento", efeito: { inteligencia: 12, desmatamento: -8, softPower: 3 } },
        { texto: "Parceria internacional de lançamento", efeito: { financiamento: 10, softPower: 10, pesquisaBonus: 8 } }
      ]
    },
    "evento_ia_nacional": {
      titulo: "Modelo de IA em Português Alcança Marco", categoria: CONST.CATEGORIAS_EVENTO.MARCO, severidade: CONST.SEVERIDADE.INFO,
      desc: "Consórcio de universidades lança modelo soberano competitivo com os estrangeiros.",
      gatilho: { reqTech: "tech_idiomas_ia", probMes: 0.10, unica: true },
      opcoes: [
        { texto: "Estatizar a infraestrutura de treinamento", efeito: { tesouro: -8, eficienciaAdmMult: 1.06, pesquisaBonus: 10 } },
        { texto: "Abrir como bem público para empresas", efeito: { industriaProd: 6, investimento: 10, softPower: 6 } },
        { texto: "Licenciar para big techs mediante royalties", efeito: { arrecadacao: 5, soberaniaDigital: -8 } }
      ]
    },

    /* --- ELEIÇÕES --- */
    "evento_eleicoes_municipais": {
      titulo: "Eleições Municipais", categoria: CONST.CATEGORIAS_EVENTO.POLITICA, severidade: CONST.SEVERIDADE.GRAVE, pausarJogo: true,
      desc: "5.570 prefeituras em disputa. O resultado redesenha a base para a eleição geral.",
      gatilho: { turnoMin: 32, turnoMax: 34, unica: true, probMes: 1 },
      opcoes: [
        { texto: "Nacionalizar a campanha e entrar em todos os palanques", efeito: { capitalPolitico: -25, aprovacao: 0, polarizacao: 12, ganhoOuPerda: "eleitoral_alto" } },
        { texto: "Apoiar seletivamente aliados estratégicos", efeito: { capitalPolitico: -10, apoioCongresso: 6, ganhoOuPerda: "eleitoral_medio" } },
        { texto: "Manter o governo fora da disputa", efeito: { capitalPolitico: 5, apoioCongresso: -8, estabilidade: 4 } }
      ]
    },
    "evento_reeleicao": {
      titulo: "Eleições Presidenciais de 2030", categoria: CONST.CATEGORIAS_EVENTO.MARCO, severidade: CONST.SEVERIDADE.CRITICA, pausarJogo: true,
      desc: "O país decide se o projeto continua. As urnas abrem em outubro.",
      gatilho: { turnoMin: 56, unica: true, probMes: 1 },
      opcoes: [
        { texto: "Disputar a reeleição", efeito: { fimDeJogo: "eleicao" } },
        { texto: "Apoiar um sucessor do mesmo campo", efeito: { fimDeJogo: "sucessao" } },
        { texto: "Encerrar o ciclo e entregar o governo", efeito: { fimDeJogo: "fim_mandato" } }
      ]
    }
  },

  /* ===================================================================
     2.26 — CONQUISTAS
  ==================================================================== */
  conquistas: {
    "primeira-lei":     { nome: "Primeira Lei",        icon: "📜", desc: "Aprove um projeto no Congresso.",                    cond: { leisAprovadas: 1 } },
    "superavit":        { nome: "Contas em Ordem",     icon: "💰", desc: "Superávit primário por 6 meses consecutivos.",        cond: { mesesSuperavit: 6 } },
    "energia-limpa":    { nome: "Matriz Verde",        icon: "🌱", desc: "Alcance 90% de energia renovável.",                   cond: { energiaLimpaPct: 90 } },
    "potencia-militar": { nome: "Potência Regional",   icon: "🪖", desc: "Prontidão bélica acima de 80%.",                      cond: { prontidao: 80 } },
    "brics-lider":      { nome: "Liderança Global",    icon: "🌎", desc: "Soft power acima de 85.",                            cond: { softPower: 85 } },
    "fome-zero":        { nome: "Fome Zero",           icon: "🍚", desc: "Insegurança alimentar abaixo de 3%.",                 cond: { insegurancaAlimentarMax: 3 } },
    "reeleicao":        { nome: "Reeleito",            icon: "🗳", desc: "Vença as eleições de 2030.",                          cond: { vitoria: "eleicao" } },
    "espaco":           { nome: "País Espacial",       icon: "🚀", desc: "Lance um satélite próprio.",                          cond: { marco: "espaco" } },
    "csnu":             { nome: "Cadeira Permanente",  icon: "🕊️", desc: "Conquiste assento permanente no CS da ONU.",          cond: { marco: "csnu" } },
    "industrial":       { name: "Nova Indústria",      icon: "🏭", desc: "Eleve a complexidade econômica ao top 25 mundial.",   cond: { eci: 0.70 } },
    "fiscal":           { nome: "Grau de Investimento",icon: "📈", desc: "Recupere o investment grade das três agências.",      cond: { rating: "BBB-" } },
    "educacao":         { nome: "Pátria Educadora",    icon: "🎓", desc: "IDEB médio acima de 7,0.",                            cond: { ideb: 7.0 } },
    "saude":            { nome: "SUS Universal",       icon: "🏥", desc: "Zere a fila de cirurgias eletivas.",                  cond: { filaCirurgias: 0 } },
    "seguranca":        { nome: "Paz nas Ruas",        icon: "🚔", desc: "Reduza homicídios abaixo de 12/100 mil.",             cond: { homicidios100milMax: 12 } },
    "ferroviario":      { nome: "Trilhos do Brasil",   icon: "🚆", desc: "Dobre a participação da ferrovia na matriz de carga.", cond: { ferroviaPct: 40 } },
    "agro":             { nome: "Celeiro do Mundo",    icon: "🌾", desc: "Exportações agro acima de US$ 200 bi/ano.",           cond: { exportacaoAgro: 200 } },
    "tecnologico":      { nome: "Soberania Digital",   icon: "🔬", desc: "Conclua 6 tecnologias avançadas.",                    cond: { techsAvancadas: 6 } },
    "diplomatico":      { nome: "Ponte do Atlântico",  icon: "🤝", desc: "Assine acordos com 20 países.",                       cond: { acordos: 20 } },
    "ambiental":        { nome: "Desmatamento Zero",   icon: "🌳", desc: "Zere o desmatamento ilegal.",                         cond: { desmatamento: 0 } },
    "sobrevivente":     { nome: "Sobrevivente",        icon: "🛡️", desc: "Sobreviva a um processo de impeachment.",            cond: { impeachmentSuperado: 1 } },
    "crise":            { nome: "Bombeiro",            icon: "🧯", desc: "Resolva 10 crises graves sem perder aprovação.",      cond: { crisesResolvidas: 10 } },
    "ferro":            { nome: "Punho de Ferro",      icon: "⚔️", desc: "Vença uma guerra externa.",                           cond: { vitoria: "guerra" } },
    "maratona":         { nome: "Mandato Completo",    icon: "⏱", desc: "Complete os 48 meses sem interrupção.",               cond: { turnos: 48 } },
    "utopia":           { nome: "Soberania Plena",     icon: "🏆", desc: "Vença três condições de vitória na mesma campanha.",  cond: { vitorias: 3 } }
  },

  /* ===================================================================
     2.27 — CONDIÇÕES DE VITÓRIA E DERROTA
  ==================================================================== */
  condicoesVitoria: {
    "eleitoral":   { nome: "Vitória Eleitoral",       icon: "🗳️", desc: "Reeleição em outubro de 2030 com aprovação ≥ 45%.", cond: { aprovacaoMin: 45, turnoMin: 56 } },
    "economica":   { nome: "Vitória Econômica",       icon: "📈", desc: "PIB per capita > US$ 12 mil e dívida < 60% do PIB.",  cond: { pibPerCapitaUSDMMin: 12000, dividaPibMax: 60 } },
    "social":      { nome: "Vitória Social",          icon: "🤝", desc: "Pobreza < 5% e Gini < 0,45.",                        cond: { pobrezaMax: 5, giniMax: 0.45 } },
    "soberana":    { nome: "Vitória Soberana",        icon: "🌎", desc: "Assento permanente no CS ou soft power > 85.",       cond: { marco: "csnu", ouSoftPowerMin: 85 } },
    "militar":     { nome: "Vitória Militar",         icon: "🛡️", desc: "Prontidão > 80% e liderança regional inconteste.",   cond: { prontidaoMin: 80, influenciaRegionalMin: 85 } },
    "tecnologica": { nome: "Vitória Tecnológica",     icon: "🔬", desc: "6 marcos de tecnologia avançada concluídos.",        cond: { techsAvancadas: 6 } }
  },

  condicoesDerrota: {
    "impeachment":  { nome: "Impeachment",            icon: "⚖️", desc: "Cassação aprovada na Câmara e confirmada no Senado.", cond: { impeachment: true } },
    "calote":       { nome: "Calote Soberano",        icon: "💸", desc: "Caixa negativo por 3 turnos seguidos sem financiamento.", cond: { mesesCaixaNegativo: 3 } },
    "ruptura":      { nome: "Ruptura Institucional",  icon: "🚨", desc: "Estabilidade < 20 e apoio militar < 15.",            cond: { estabilidadeMax: 20, apoioMilitarMax: 15 } },
    "derrota_guerra":{ nome: "Derrota Militar",       icon: "⚔️", desc: "Capitulação em guerra externa.",                    cond: { derrotaGuerra: true } },
    "renuncia":     { nome: "Renúncia",               icon: "🚪", desc: "Afastamento voluntário do cargo.",                  cond: { renuncia: true } },
    "colapso_social":{ nome: "Colapso Social",        icon: "🔥", desc: "Aprovação < 8% por 6 meses consecutivos.",           cond: { aprovacaoMax: 8, meses: 6 } },
    "morte":        { nome: "Falecimento no Cargo",   icon: "🕯️", desc: "Evento aleatório de saúde (idade avançada).",        cond: { morte: true } }
  },

  /* ===================================================================
     2.28 — TELEMETRIA PREDITIVA (limiares dos alertas da barra)
  ==================================================================== */
  telemetria: {
    limiares: {
      caixa:            { critico: 0,     grave: 30,    atencao: 60,   unidade: "bi",     rotulo: "Caixa do Tesouro" },
      inflacao:         { critico: 9,     grave: 7,     atencao: 5.5,  unidade: "%",      rotulo: "Inflação" },
      desemprego:       { critico: 14,    grave: 11,    atencao: 9,    unidade: "%",      rotulo: "Desemprego" },
      dividaPib:        { critico: 95,    grave: 85,    atencao: 78,   unidade: "%",      rotulo: "Dívida/PIB" },
      riscoPais:        { critico: 500,   grave: 380,   atencao: 280,  unidade: "pts",    rotulo: "Risco-País" },
      aprovacao:        { critico: 20,    grave: 30,    atencao: 40,   unidade: "%",      rotulo: "Aprovação", invertido: true },
      apoioCongresso:   { critico: 25,    grave: 35,    atencao: 45,   unidade: "%",      rotulo: "Base no Congresso", invertido: true },
      estabilidade:     { critico: 25,    grave: 40,    atencao: 55,   unidade: "/100",   rotulo: "Estabilidade", invertido: true },
      prontidao:        { critico: 25,    grave: 40,    atencao: 55,   unidade: "%",      rotulo: "Prontidão bélica", invertido: true },
      energiaMargem:    { critico: -5,    grave: 0,     atencao: 6,    unidade: "%",      rotulo: "Margem energética", invertido: true },
      crimeOrganizado:  { critico: 75,    grave: 60,    atencao: 45,   unidade: "/100",   rotulo: "Crime organizado" },
      riscoImpeachment: { critico: 40,    grave: 25,    atencao: 15,   unidade: "%",      rotulo: "Risco de impeachment" }
    },
    projecaoMeses: 6
  },

  /* ===================================================================
     2.29 — MANCHETES E NOMES PROCEDURAIS
  ==================================================================== */
  manchetesTemplates: {
    economia_pos: ["Inflação recua e abre espaço para corte de juros", "PIB surpreende e analistas revisam projeções", "Dó cai com entrada de capital estrangeiro", "Safra recorde amplia superávit comercial"],
    economia_neg: ["Mercado reage mal a sinalização fiscal do governo", "Dólar sobe com temor de descontrole das contas", "Desemprego volta a subir e preocupa Planalto", "Agências ameaçam novo rebaixamento da nota"],
    politica_pos: ["Governo costura acordo e garante aprovação de pauta", "Base aliada se amplia com adesão de novo bloco", "Presidente celebra entrega de obras no interior"],
    politica_neg: ["Centrão cobra mais espaço na Esplanada", "Oposição protocola novo pedido de CPI", "STF suspende decreto presidencial", "Escândalo em estatal paralisa votação"],
    social_pos: ["Pobreza cai ao menor nível da série histórica", "IDEB avança e ensino integral se expande", "Fila de cirurgias do SUS é reduzida pela metade"],
    social_neg: ["Operação policial deixa mortos e reacende debate", "Protestos contra custo de vida reúnem milhares", "Greve paralisa transporte em três capitais", "Fome volta a crescer em regiões metropolitanas"],
    internacional_pos: ["Brasil é eleito para liderar fórum internacional", "Acordo comercial abre mercado de 300 milhões", "País sedia conferência climática histórica"],
    international_neg: ["Tensão na fronteira norte mobiliza tropas", "Sanções ameaçam exportações brasileiras", "Crise global de fertilizantes pressiona custos"]
  },

  geradorNomes: {
    primeiros: ["Saulo","Ana","Marcos","Juliana","Ricardo","Fernanda","Otávio","Camila","Rodrigo","Beatriz","Henrique","Larissa","Vinícius","Tereza","Aurélio","Marina","Cássio","Helena","Domingos","Isadora","Nelson","Verônica","Ari","Cecília","Gilberto","Sônia","Murilo","Tainá","Evandro","Priscila","Adalberto","Noemia","Túlio","Rosalina","Ivo","Dalva","Emerson","Cleide","Rafaela","Josué"],
    sobrenomes: ["Santana","Albuquerque","Vasconcelos","Bittencourt","Machado","Ferreira","Nogueira","Andrade","Peixoto","Rocha","Barbosa","Quintela","Fontoura","Arruda","Salgado","Menezes","Cavalcanti","Bueno","Ribeiro","Teixeira","Moreira","Sampaio","Bittar","Camargo","Falcão","Bezerra","Marinho","Siqueira","Tavares","Vilela"],
    prefixosTitular: ["Dr.","Dra.","Prof.","Prof.ª","Eng.","Min.","Gen.","Alm.","Brig.","Del.","Sen.","Dep.","Emb."]
  },

  /* ===================================================================
     2.30 — CONSTANTES DE EQUILÍBRIO (tuning fino do motor)
  ==================================================================== */
  tuning: {
    cpBasePorMes: 12,
    cpPorApoioCongresso: 0.18,       // CP extra proporcional à base
    cpPorAprovacao: 0.10,
    pesquisaBasePorMes: 6,
    inteligenciaBasePorMes: 2,
    jurosDividaFormula: "selicRealMedia * dividaPublica / 12 / 100",
    impactoSelicInflacao: -0.22,     // p.p. por 1 p.p. de Selic (12m defasado)
    impactoSelicPib: -0.14,          // p.p. de crescimento por 1 p.p. de Selic
    impactoSelicAprovacao: -0.6,
    impactoCambioInflacao: 0.32,     // p.p. de IPCA por 10% de desvalorização
    impactoDesempregoAprovacao: -1.35,
    impactoInflacaoAprovacao: -2.10,
    impactoRendaAprovacao: 0.85,
    decaimentoAprovacaoPorMes: -0.35,
    custoObraBasePorSlot: 1.0,
    tempoMedioLeiMeses: 4,
    precoMedioVotoCentrao: 0.35,     // R$ bi em emendas por voto
    desgasteEmendasPorBi: 1.2,       // risco de escândalo por bi liberado
    limiteEndividamentoAnual: 180.0, // bi que o mercado aceita rolar/ano
    probMortePresidentePorMes: 0.0015,
    inflacaoAlimentosPesoIPCA: 0.26,
    servicosPesoIPCA: 0.42,
    administradosPesoIPCA: 0.22,
    cambioPesoIPCA: 0.10,
    metaPrimarioTolerancia: 15.0
  }
};

/* =====================================================================
   3) ENGINE HELPERS — Indexação O(1), acesso seguro e clonagem
===================================================================== */

/** Índice de províncias por ID (acesso O(1)) */
const PROVINCIAS_INDEX = {};
/** Índice de estados por UF */
const ESTADOS_INDEX = {};
/** Índice de províncias por UF (lista) */
const PROVINCIAS_POR_UF = {};
/** Totais agregados pré-calculados */
const AGREGADOS = {};

(function construirIndices() {
  let popTotal = 0, pibTotal = 0, slotsCivis = 0, slotsMilit = 0, provTotal = 0, depTotal = 0;

  DADOS_BRASIL.estados.forEach(estado => {
    ESTADOS_INDEX[estado.uf] = estado;
    PROVINCIAS_POR_UF[estado.uf] = [];

    estado.provincias.forEach(prov => {
      PROVINCIAS_INDEX[prov.id] = Object.assign({}, prov, { uf: estado.uf, regiao: estado.regiao });
      PROVINCIAS_POR_UF[estado.uf].push(prov.id);
      slotsCivis += prov.slotsCivis || 0;
      slotsMilit += prov.slotsMilit || 0;
      provTotal++;
    });

    popTotal += estado.populacao || 0;
    pibTotal += estado.pibBi || 0;
    depTotal += estado.deputados || 0;
  });

  AGREGADOS.populacaoTotal = Math.round(popTotal * 100) / 100;      // milhões
  AGREGADOS.pibTotalBi = Math.round(pibTotal);                        // R$ bi
  AGREGADOS.provincias = provTotal;
  AGREGADOS.slotsCivis = slotsCivis;
  AGREGADOS.slotsMilitares = slotsMilit;
  AGREGADOS.deputadosSomados = depTotal;
  AGREGADOS.energiaProdTWh = Math.round(DADOS_BRASIL.estados.reduce((s, e) => s + (e.energiaProd || 0), 0) * 10) / 10;
  AGREGADOS.energiaConsTWh = Math.round(DADOS_BRASIL.estados.reduce((s, e) => s + (e.energiaCons || 0), 0) * 10) / 10;
})();

/* ---------------------------------------------------------------------
   SB_DATA — API pública de leitura do banco de dados
--------------------------------------------------------------------- */
const SB_DATA = {

  /** Versão do esquema do banco (para migração de saves) */
  versao: CONST.SAVE_VERSION,

  /** Agregados nacionais pré-calculados */
  agregados: AGREGADOS,

  /** Retorna o objeto de uma UF (ou null) */
  uf(sigla) {
    return ESTADOS_INDEX[String(sigla || '').toUpperCase()] || null;
  },

  /** Lista de todas as siglas de UF */
  ufs() {
    return DADOS_BRASIL.estados.map(e => e.uf);
  },

  /** Lista de estados de uma região (aceita "Norte" ou "NORTE") */
  estadosDaRegiao(regiao) {
    const alvo = String(regiao || '').toLowerCase();
    return DADOS_BRASIL.estados.filter(e => e.regiao.toLowerCase() === alvo);
  },

  /** Retorna a província pelo ID (ex.: "SP-04") */
  provincia(id) {
    return PROVINCIAS_INDEX[id] || null;
  },

  /** IDs das províncias de uma UF */
  provinciasDaUF(uf) {
    return PROVINCIAS_POR_UF[String(uf || '').toUpperCase()] || [];
  },

  /** Modificadores aplicáveis a uma UF (objetos completos) */
  modsDaUF(uf) {
    const est = SB_DATA.uf(uf);
    if (!est || !est.mods) return [];
    return est.mods.map(id => Object.assign({ id: id }, DADOS_BRASIL.modificadoresUF[id])).filter(m => m && m.id);
  },

  /** Soma os valores de um recurso em todas as províncias de uma UF */
  recursoTotalUF(uf, recurso) {
    return SB_DATA.provinciasDaUF(uf).reduce((total, id) => {
      const p = PROVINCIAS_INDEX[id];
      return total + ((p && p.recursos && p.recursos[recurso]) || 0);
    }, 0);
  },

  /** Todos os recursos distintos existentes no mapa */
  listaRecursos() {
    const set = new Set();
    Object.keys(PROVINCIAS_INDEX).forEach(id => {
      const r = PROVINCIAS_INDEX[id].recursos || {};
      Object.keys(r).forEach(k => set.add(k));
    });
    return Array.from(set);
  },

  /** Normaliza nome de ramo de foco para o slug usado na interface */
  ramoSlug(ramo) {
    const k = String(ramo || '').toLowerCase();
    return CONST.RAMO_SLUG[k] || 'economia';
  },

  /** Focos disponíveis dado o estado (req cumpridos) */
  focosDisponiveis(concluidos) {
    const feitos = concluidos || [];
    return Object.keys(DADOS_BRASIL.focosNacionais).filter(id => {
      const f = DADOS_BRASIL.focosNacionais[id];
      return feitos.indexOf(id) === -1 && (f.req || []).every(r => feitos.indexOf(r) !== -1);
    });
  },

  /** Tecnologias pesquisáveis no momento */
  techsDisponiveis(pesquisadas) {
    const feitas = pesquisadas || [];
    return Object.keys(DADOS_BRASIL.tecnologias).filter(id => {
      const t = DADOS_BRASIL.tecnologias[id];
      return feitas.indexOf(id) === -1 && (t.req || []).every(r => feitas.indexOf(r) !== -1);
    });
  },

  /** Partidos agrupados por alinhamento */
  partidosPorAlinhamento(alinhamento) {
    return Object.keys(DADOS_BRASIL.partidos)
      .filter(s => DADOS_BRASIL.partidos[s].alinhamento === alinhamento)
      .map(s => Object.assign({ sigla: s }, DADOS_BRASIL.partidos[s]));
  },

  /** Total de cadeiras por alinhamento */
  cadeirasPorAlinhamento() {
    const res = { governo: { dep: 0, sen: 0 }, independente: { dep: 0, sen: 0 }, oposicao: { dep: 0, sen: 0 } };
    Object.keys(DADOS_BRASIL.partidos).forEach(s => {
      const p = DADOS_BRASIL.partidos[s];
      const alvo = res[p.alinhamento] || res.independente;
      alvo.dep += p.deputados; alvo.sen += p.senadores;
    });
    return res;
  },

  /** Candidatos a ministro de uma pasta */
  candidatosDaPasta(pasta) {
    return Object.keys(DADOS_BRASIL.candidatosMinistros)
      .filter(k => DADOS_BRASIL.candidatosMinistros[k].pasta === pasta)
      .map(k => Object.assign({ id: k }, DADOS_BRASIL.candidatosMinistros[k]));
  },

  /** Eventos cujo gatilho é compatível com o estado atual (filtro simples por limites) */
  eventosElegiveis(estado) {
    const s = estado || {};
    const elegiveis = [];
    Object.keys(DADOS_BRASIL.eventos).forEach(id => {
      const ev = DADOS_BRASIL.eventos[id];
      const g = ev.gatilho || {};
      const jaOcorreu = (s.eventosOcorridos || []).indexOf(id) !== -1;
      if (g.unica && jaOcorreu) return;

      const turno = s.turno || 1;
      if (typeof g.turnoMin === 'number' && turno < g.turnoMin) return;
      if (typeof g.turnoMax === 'number' && turno > g.turnoMax) return;
      if (g.reqTech && (s.tecnologias || []).indexOf(g.reqTech) === -1) return;
      if (g.reqFoco && (s.focosConcluidos || []).indexOf(g.reqFoco) === -1) return;
      if (g.reqLei && (s.leisVigentes || []).indexOf(g.reqLei) === -1) return;

      const econ = s.economia || {};
      const checa = (chave, valor) => {
        if (typeof g[chave + 'Min'] === 'number' && !(valor >= g[chave + 'Min'])) return false;
        if (typeof g[chave + 'Max'] === 'number' && !(valor <= g[chave + 'Max'])) return false;
        return true;
      };
      if (!checa('aprovacao', econ.aprovacao != null ? econ.aprovacao : s.aprovacao)) return;
      if (!checa('inflacao', econ.inflacao)) return;
      if (!checa('desemprego', econ.desemprego)) return;
      if (!checa('divida', econ.dividaPibPct)) return;
      if (!checa('riscoPais', econ.riscoPais)) return;
      if (!checa('apoioCongresso', s.apoioCongresso)) return;
      if (!checa('estabilidade', s.estabilidade)) return;
      if (!checa('prontidao', (s.defesa && s.defesa.prontidaoGeral))) return;
      if (!checa('criminalidade', s.criminalidadeMedia)) return;
      if (!checa('satisfacaoMilitares', s.satisfacaoMilitares)) return;
      if (!checa('radicalizacao', s.radicalizacaoMedia)) return;
      if (!checa('desmatamento', s.desmatamentoKm2)) return;

      if (g.sazonal && g.sazonal.indexOf(s.mes) === -1) return;

      elegiveis.push({ id: id, prob: typeof g.probMes === 'number' ? g.probMes : 0.05, cooldown: g.cooldown || 0, severidade: ev.severidade, titulo: ev.titulo });
    });
    return elegiveis;
  },

  /** Sorteio ponderado: itens = [{id, prob}] */
  sortear(rng, itens) {
    if (!itens || !itens.length) return null;
    const total = itens.reduce((s, i) => s + (i.prob || i.peso || 1), 0);
    let alvo = rng() * total;
    for (let i = 0; i < itens.length; i++) {
      alvo -= (itens[i].prob || itens[i].peso || 1);
      if (alvo <= 0) return itens[i];
    }
    return itens[itens.length - 1];
  },

  /** Nome procedural (ministros, governadores, jornalistas...) */
  nomeAleatorio(rng, comTitulo) {
    const g = DADOS_BRASIL.geradorNomes;
    const r = rng || Math.random;
    const p = g.primeiros[Math.floor(r() * g.primeiros.length)];
    const s1 = g.sobrenomes[Math.floor(r() * g.sobrenomes.length)];
    let s2 = g.sobrenomes[Math.floor(r() * g.sobrenomes.length)];
    if (s2 === s1) s2 = g.sobrenomes[(g.sobrenomes.indexOf(s1) + 7) % g.sobrenomes.length];
    const nome = p + ' ' + s1 + ' ' + s2;
    return comTitulo ? g.prefixosTitular[Math.floor(r() * g.prefixosTitular.length)] + ' ' + nome : nome;
  },

  /** Manchete procedural coerente com o estado do país */
  manchete(rng, humor) {
    const t = DADOS_BRASIL.manchetesTemplates;
    const chave = t[humor] ? humor : (rng() > 0.5 ? 'economia_pos' : 'economia_neg');
    const lista = t[chave] || t.economia_pos;
    return lista[Math.floor(rng() * lista.length)];
  },

  /** Clone profundo SEM congelamento — base do estado mutável do jogo */
  clonar(obj) {
    if (obj === null || typeof obj !== 'object') return obj;
    if (Array.isArray(obj)) return obj.map(item => SB_DATA.clonar(item));
    const out = {};
    Object.keys(obj).forEach(k => { out[k] = SB_DATA.clonar(obj[k]); });
    return out;
  },

  /**
   * Monta o estado inicial completo da campanha a partir do perfil da
   * tela de posse (objeto criado pelo index.html).
   */
  clonarEstadoInicial(perfil) {
    const p = perfil || {};
    const cenarioId = (p.campanha && p.campanha.cenario) || 'posse2026';
    const difId = (p.campanha && p.campanha.dificuldade) || 'realista';
    const cenario = DADOS_BRASIL.cenarios[cenarioId] || DADOS_BRASIL.cenarios.posse2026;
    const dif = DADOS_BRASIL.dificuldades[difId] || DADOS_BRASIL.dificuldades.realista;
    const formacao = DADOS_BRASIL.formacoesPresidenciais[(p.presidente || {}).formacao] || DADOS_BRASIL.formacoesPresidenciais.economista;
    const traco = DADOS_BRASIL.tracosPresidenciais[(p.presidente || {}).traco] || DADOS_BRASIL.tracosPresidenciais.negociador;
    const ide = p.ideologia || { econ: 0, soc: 0, ext: 0 };

    const economia = SB_DATA.clonar(DADOS_BRASIL.economiaInicial);
    const defesa = SB_DATA.clonar(DADOS_BRASIL.defesaInicial);
    const populacao = SB_DATA.clonar(DADOS_BRASIL.populacao);
    const estados = SB_DATA.clonar(DADOS_BRASIL.estados);

    // 1) overrides do cenário
    Object.keys(cenario.overrides || {}).forEach(k => { economia[k] = cenario.overrides[k]; });

    // 2) multiplicadores de dificuldade
    economia.tesouroNacional = Math.round(economia.tesouroNacional * dif.recursosMult);
    economia.capitalPolitico = Math.round(economia.capitalPolitico * dif.recursosMult);
    economia.pontosPesquisa = Math.round(economia.pontosPesquisa * dif.recursosMult);
    economia.inteligencia = Math.round(economia.inteligencia * dif.recursosMult);

    // 3) bônus da formação presidencial
    const f = formacao.efeitos || {};
    economia.tesouroNacional += (f.tesouro || 0);
    economia.riscoPais += (f.riscoPais || 0);
    economia.capitalPolitico += (f.capitalPolitico || 0);
    economia.aprovacao = _SBclamp((economia.aprovacao || 52) + (f.aprovacao || 0), 5, 95);
    economia.credibilidadeBC = _SBclamp((economia.credibilidadeBC || 60) + (f.credibilidadeBC || 0), 0, 100);
    defesa.prontidaoGeral = _SBclamp(defesa.prontidaoGeral + (f.prontidao || 0), 5, 100);

    // 4) partido do jogador substitui a sigla-padrão
    const siglaJogador = String((p.partido || {}).sigla || 'PNB').toUpperCase();
    if (siglaJogador !== 'PNB' && DADOS_BRASIL.partidos.PNB) {
      // mantém a estrutura, apenas renomeia em runtime (o motor guarda a cópia)
    }

    // 5) estado de UF de origem: +12% de lealdade
    if (p.presidente && p.presidente.uf) {
      const est = estados.filter(e => e.uf === p.presidente.uf)[0];
      if (est) { est.lealdade = _SBclamp(est.lealdade + 12, 0, 100); est.aprovacao = _SBclamp(est.aprovacao + 12, 0, 100); }
    }

    // 6) estratos iniciais afetados pela ideologia
    Object.keys(populacao).forEach(k => {
      const g = populacao[k];
      g.satisfacao = _SBclamp(g.satisfacao + (ide.econ * (g.votoTendencia || 0) * -1.5), 0, 100);
      g.rendaBase = g.rendaBase;
    });

    return {
      versao: CONST.SAVE_VERSION,
      criadoEm: new Date().toISOString(),
      seed: (p.campanha && p.campanha.seed) || 'SB2026',
      perfil: SB_DATA.clonar(p),
      cenario: cenarioId,
      dificuldade: difId,
      regras: SB_DATA.clonar((p.campanha || {})),
      formacao: (p.presidente || {}).formacao,
      traco: (p.presidente || {}).traco,
      ideologia: SB_DATA.clonar(ide),
      partidoJogador: {
        sigla: siglaJogador,
        nome: (p.partido || {}).nome || 'Partido Nacional Brasileiro',
        cor: (p.partido || {}).cor || '#009c3b',
        deputados: (p.partido || {}).cadeiras || 54,
        senadores: (p.partido || {}).senadores || 7
      },
      turno: 1,
      mes: CONST.MES_INICIAL,
      ano: CONST.ANO_INICIAL,
      velocidade: 'normal',
      economia: economia,
      defesa: defesa,
      populacao: populacao,
      estados: estados,
      partidos: SB_DATA.clonar(DADOS_BRASIL.partidos),
      paises: SB_DATA.clonar(DADOS_BRASIL.paisesDetalhados),
      blocos: SB_DATA.clonar(DADOS_BRASIL.blocos),
      faccoes: SB_DATA.clonar(DADOS_BRASIL.faccoes),
      movimentos: SB_DATA.clonar(DADOS_BRASIL.movimentosSociais),
      estatais: SB_DATA.clonar(DADOS_BRASIL.estatais),
      judiciario: SB_DATA.clonar(DADOS_BRASIL.judiciario),
      commodities: SB_DATA.clonar(DADOS_BRASIL.commodities),
      ministérios: {},
      leis: { pauta: Object.keys(DADOS_BRASIL.leis).map(id => ({ id: id, status: CONST.STATUS_LEI.RASCUNHO, progresso: 0 })), vigentes: [], rejeitadas: [], vetadas: [] },
      focos: { ativo: null, concluidos: [], disponiveis: [] },
      tecnologias: { ativas: [], emPesquisa: [], slots: [] },
      megaprojetos: SB_DATA.clonar(DADOS_BRASIL.megaprojetos),
      obras: { fila: [], emAndamento: [], concluidas: [] },
      operacoes: { abin: [], espionagem: [], militares: [] },
      acordos: [],
      crises: [],
      diario: [],
      alertas: [],
      manchetes: [],
      historico: { pib: [], inflacao: [], desemprego: [], divida: [], cambio: [], aprovacao: [], caixa: [] },
      eventosOcorridos: (cenario.eventosIniciais || []).slice(),
      eventosPendentes: [],
      conquistas: [],
      campanha: { turnos: 0, leisAprovadas: 0, leisTravadas: 0, crisesSuperadas: 0, focosConcluidos: 0, obrasEntregues: 0, escandalos: 0, guerras: 0 },
      modificadores: (cenario.mods || []).map(id => ({ id: id, turnosRestantes: -1 })),
      guerra: null,
      estabilidade: economia.estabilidade || 62,
      apoioCongresso: economia.apoioCongresso || 48,
      indiceDemocratico: 72,
      polarizacao: 58,
      softPower: 54,
      reputacao: 61,
      influenciaRegional: 72,
      aprovacaoPorUF: estados.reduce((acc, e) => { acc[e.uf] = e.aprovacao || 50; return acc; }, {}),
      fimDeJogo: null
    };
  },

  /** Blindagem total (opcional): congela recursivamente o DB */
  blindar(obj) {
    if (obj && typeof obj === 'object') {
      Object.keys(obj).forEach(k => SB_DATA.blindar(obj[k]));
      Object.freeze(obj);
    }
    return obj;
  },

  /** Diagnóstico rápido de integridade do banco (usado no boot e em testes) */
  validar() {
    const problemas = [];
    if (DADOS_BRASIL.estados.length !== 27) problemas.push('Esperado 27 UFs, encontrado ' + DADOS_BRASIL.estados.length);

    let dep = 0, sen = 0;
    DADOS_BRASIL.estados.forEach(e => { dep += e.deputados || 0; sen += e.senadores || 0; });
    if (dep !== DADOS_BRASIL.congresso.deputados) problemas.push('Soma de deputados por UF (' + dep + ') != 513');
    if (sen !== DADOS_BRASIL.congresso.senadores) problemas.push('Soma de senadores (' + sen + ') != ' + DADOS_BRASIL.congresso.senadores);

    let depP = 0, senP = 0;
    Object.keys(DADOS_BRASIL.partidos).forEach(s => { depP += DADOS_BRASIL.partidos[s].deputados; senP += DADOS_BRASIL.partidos[s].senadores; });
    if (depP !== DADOS_BRASIL.congresso.deputados) problemas.push('Soma de deputados por partido (' + depP + ') != 513');
    if (senP !== DADOS_BRASIL.congresso.senadores) problemas.push('Soma de senadores por partido (' + senP + ') != 81');

    // recursos de províncias precisam existir no catálogo
    Object.keys(PROVINCIAS_INDEX).forEach(id => {
      const r = PROVINCIAS_INDEX[id].recursos || {};
      Object.keys(r).forEach(k => {
        if (!DADOS_BRASIL.recursosNaturais[k]) problemas.push('Recurso desconhecido "' + k + '" em ' + id);
        if (!CONST.TERRENOS[PROVINCIAS_INDEX[id].terreno.toUpperCase()] && Object.keys(CONST.TERRENOS).map(t => CONST.TERRENOS[t]).indexOf(PROVINCIAS_INDEX[id].terreno) === -1) {
          problemas.push('Terreno inválido em ' + id);
        }
      });
    });

    // requisitos de focos e techs precisam existir
    Object.keys(DADOS_BRASIL.focosNacionais).forEach(id => {
      (DADOS_BRASIL.focosNacionais[id].req || []).forEach(r => {
        const existeComoFoco = DADOS_BRASIL.focosNacionais[r];
        const existeComoTech = DADOS_BRASIL.tecnologias && DADOS_BRASIL.tecnologias[r];
        if (!existeComoFoco && !existeComoTech) {
          problemas.push('Foco ' + id + ' requer recurso inexistente: ' + r);
        }
      });
    });
    Object.keys(DADOS_BRASIL.tecnologias).forEach(id => {
      (DADOS_BRASIL.tecnologias[id].req || []).forEach(r => {
        if (!DADOS_BRASIL.tecnologias[r]) problemas.push('Tech ' + id + ' requer tech inexistente: ' + r);
      });
    });

    // mods de UF precisam existir
    DADOS_BRASIL.estados.forEach(e => {
      (e.mods || []).forEach(m => { if (!DADOS_BRASIL.modificadoresUF[m]) problemas.push(e.uf + ' referencia mod inexistente: ' + m); });
    });

    // ministros referenciam pasta válida
    Object.keys(DADOS_BRASIL.candidatosMinistros).forEach(k => {
      const pasta = DADOS_BRASIL.candidatosMinistros[k].pasta;
      if (DADOS_BRASIL.ministerios.indexOf(pasta) === -1 && !DADOS_BRASIL.esplanada[pasta]) {
        problemas.push('Candidato ' + k + ' aponta para pasta inexistente: ' + pasta);
      }
    });

    return { ok: problemas.length === 0, problemas: problemas };
  }
};

/* =====================================================================
   4) BLINDAGEM E EXPORTAÇÃO
===================================================================== */
_SBcongelarRaso(DADOS_BRASIL);
_SBcongelarRaso(PROVINCIAS_INDEX);
_SBcongelarRaso(ESTADOS_INDEX);
_SBcongelarRaso(PROVINCIAS_POR_UF);
_SBcongelarRaso(AGREGADOS);
_SBcongelarRaso(SB_DATA);

// Exporta para o escopo global (compatível com motor.js e ui.js)
window.SOBERANIA_DB = { DADOS_BRASIL, PROVINCIAS_INDEX, ESTADOS_INDEX, PROVINCIAS_POR_UF, AGREGADOS, CONST, SB_DATA };

// Aliases diretos no window (o `const` de topo não cria propriedade global)
window.DADOS_BRASIL = DADOS_BRASIL;
window.PROVINCIAS_INDEX = PROVINCIAS_INDEX;
window.CONST = CONST;
window.SB_DATA = SB_DATA;

/* =====================================================================
   5) AUTO-DIAGNÓSTICO DE BOOT (silencioso em produção)
===================================================================== */
(function autoDiagnostico() {
  try {
    const res = SB_DATA.validar();
    window.SOBERANIA_DB.diagnostico = res;
    if (!res.ok && typeof console !== 'undefined' && console.warn) {
      console.warn('[SOBERANIA 2026] dados.js — ' + res.problemas.length + ' inconsistência(s) detectada(s):');
      res.problemas.slice(0, 20).forEach(p => console.warn('  • ' + p));
    } else if (typeof console !== 'undefined' && console.info) {
      console.info(
        '[SOBERANIA 2026] dados.js carregado ✔  ' +
        AGREGADOS.provincias + ' províncias • ' +
        Object.keys(DADOS_BRASIL.eventos).length + ' eventos • ' +
        Object.keys(DADOS_BRASIL.focosNacionais).length + ' focos • ' +
        Object.keys(DADOS_BRASIL.tecnologias).length + ' tecnologias • ' +
        Object.keys(DADOS_BRASIL.leis).length + ' leis • ' +
        Object.keys(DADOS_BRASIL.partidos).length + ' partidos • ' +
        Object.keys(DADOS_BRASIL.paisesDetalhados).length + ' países'
      );
    }
  } catch (erro) {
    if (typeof console !== 'undefined') console.error('[SOBERANIA 2026] falha no auto-diagnóstico:', erro);
  }
})();
                                                                                                                           
