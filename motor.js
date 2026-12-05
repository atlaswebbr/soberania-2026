// =====================================================================
// SOBERANIA 2026 — MOTOR DETERMINÍSTICO & SIMULAÇÃO ESTRATÉGICA
// Encapsulado em window.Motor para isolamento total com ui.js
// =====================================================================

window.Estado = {
  mes: 1,
  ano: 2026,
  turno: 1,

  // Macroeconomia & Tripé
  tesouro: 150.0,
  divida: 5800.0,
  pib: 7600.0,
  crescimentoPib: 2.1,
  inflacao: 4.5,
  selic: 11.25,
  desemprego: 7.8,
  cambio: 5.50,
  riscoPais: 250,
  reservas: 355.0,
  receitaMensal: 0,
  despesaMensal: 0,
  jurosDividaMensal: 0,

  // Política & Institucional
  aprovacao: 52.0,
  capitalPolitico: 100,
  congressoApoio: 48.0,
  desgastePolitico: 0,
  riscoCPI: 5,
  temperaturaInstitucional: 25, // 0 a 100 (alimenta trilha adaptativa)

  // Tributação & Orçamento
  impostos: {
    consumo: 26,
    renda: 22,
    corporativo: 25,
    importacao: 12
  },
  orcamento: {
    saude: 18.0,
    educacao: 15.0,
    infraestrutura: 8.5,
    defesa: 9.5,
    seguranca: 5.5,
    ciencia: 4.0,
    social: 42.0
  },

  // Cadeias Produtivas & Métodos Ativos
  mercadorias: [],
  metodosAtivos: {
    energia: "hidro_termo",
    industria: "manufatura_padrao",
    agro: "agro_extensivo"
  },

  // Pesquisa & Focos Nacionais
  pontosPesquisa: 40,
  pesquisaAtual: null,
  progressoPesquisa: 0,
  tecnologiasDesbloqueadas: [],
  focoAtual: null,
  turnosFocoRestantes: 0,
  focosConcluidos: [],

  // Leis & Gabinete Ministerial
  leisAtivas: [],
  gabinete: {},

  // Defesa & Inteligência (ABIN)
  defesa: null,
  operacoesAtivasAbin: [],

  // Entidades Clonadas
  presidente: null,
  partido: null,
  estados: [],
  populacao: {},
  congresso: null,
  paises: [],

  // Telemetria, Eventos & Diário
  causalMap: {},
  alertasPreditivos: [],
  eventosAtivos: [],
  logs: []
};

window.Motor = {

  // ===================================================================
  // 1. INICIALIZAÇÃO DO MANDATO
  // ===================================================================
  iniciar(dadosJogador) {
    const D = window.DADOS_BRASIL;
    const E = window.Estado;

    E.mes = 1;
    E.ano = 2026;
    E.turno = 1;
    E.presidente = dadosJogador.presidente;
    E.partido = dadosJogador.partido;

    // Macro inicial
    E.tesouro = D.economiaInicial.tesouroNacional;
    E.divida = D.economiaInicial.dividaPublica;
    E.pib = D.economiaInicial.pib;
    E.crescimentoPib = 2.1;
    E.inflacao = D.economiaInicial.inflacao;
    E.selic = D.economiaInicial.selic;
    E.desemprego = D.economiaInicial.desemprego;
    E.cambio = D.economiaInicial.cambio;
    E.riscoPais = D.economiaInicial.riscoPais;
    E.reservas = D.economiaInicial.reservasInternacionais;

    E.impostos = {
      consumo: D.economiaInicial.impostoConsumo,
      renda: D.economiaInicial.impostoRenda,
      corporativo: D.economiaInicial.impostoCorporativo,
      importacao: D.economiaInicial.tarifaImportacao
    };
    E.orcamento = JSON.parse(JSON.stringify(D.economiaInicial.orcamento));

    // Cadeias produtivas e métodos
    E.mercadorias = D.mercadorias.map(m => ({
      ...m,
      oferta: m.ofertaBase,
      demanda: m.demandaBase,
      precoAtual: m.precoBase
    }));
    E.metodosAtivos = {
      energia: "hidro_termo",
      industria: "manufatura_padrao",
      agro: "agro_extensivo"
    };

    // Pesquisa, Focos e Leis
    E.pontosPesquisa = 45;
    E.pesquisaAtual = null;
    E.progressoPesquisa = 0;
    E.tecnologiasDesbloqueadas = [];
    E.focoAtual = null;
    E.turnosFocoRestantes = 0;
    E.focosConcluidos = [];
    E.leisAtivas = [];
    E.desgastePolitico = 0;
    E.riscoCPI = 5;
    E.capitalPolitico = 100;

    // Gabinete Ministerial
    E.gabinete = {};
    D.ministerios.forEach(m => {
      E.gabinete[m.id] = m.atual;
    });

    // Estados e Províncias
    E.estados = JSON.parse(JSON.stringify(D.estados));
    E.estados.forEach(est => {
      est.acessoMercado = 75;
      est.balancoEnergia = 100;
      if (est.uf === E.presidente.estadoNatal) {
        est.lealdade = Math.min(100, est.lealdade + 12);
        est.governadorAliado = true;
      }
    });

    // Estratificação Social
    E.populacao = {};
    D.populacao.forEach(pop => {
      E.populacao[pop.id] = {
        ...pop,
        rendaAtual: pop.rendaBase,
        padraoVida: 50
      };
    });

    // Congresso, Defesa e Diplomacia
    E.congresso = JSON.parse(JSON.stringify(D.congresso));
    E.defesa = JSON.parse(JSON.stringify(D.defesaInicial));
    E.operacoesAtivasAbin = [];
    E.paises = JSON.parse(JSON.stringify(D.paises));
    E.eventosAtivos = [];

    // Bônus pela Formação do Presidente
    const bg = E.presidente.formacao;
    if (bg === "economista") {
      E.riscoPais -= 25;
      E.tesouro += 15;
    } else if (bg === "militar") {
      E.defesa.prontidaoGeral += 15;
      E.populacao.militares.satisfacao += 12;
    } else if (bg === "jurista") {
      E.capitalPolitico += 25;
      E.riscoCPI = 0;
    } else if (bg === "empresario") {
      E.populacao.burguesia.satisfacao += 12;
      E.crescimentoPib += 0.3;
    } else if (bg === "sindicalista") {
      E.populacao.operarios.satisfacao += 10;
      E.populacao.informais.satisfacao += 10;
    }

    E.logs = [
      `Posse concluída: Presidente ${E.presidente.nome} (${E.partido.sigla}) assume o Palácio do Planalto em Janeiro de 2026.`
    ];

    this.recalcularIndicadoresDerivados();
    return E;
  },

  // ===================================================================
  // 2. AVANÇO DE TURNO MENSAL (LOOP DETERMINÍSTICO)
  // ===================================================================
  avancarTurno() {
    const E = window.Estado;
    E.mes++;
    E.turno++;
    if (E.mes > 12) {
      E.mes = 1;
      E.ano++;
    }

    this.processarTopologiaELogistica();
    this.processarCadeiasEMacroeconomia();
    this.processarPesquisaEFocos();
    this.processarSociedadeEQualificacao();
    this.processarPoliticaEGabinete();
    this.processarDefesaEInteligencia();
    this.recalcularIndicadoresDerivados();
    this.verificarGatilhosDeCrise();

    return E;
  },

  // ===================================================================
  // 3. TOPOLOGIA, RELEVO E ACESSO AO MERCADO POR ESTADO
  // ===================================================================
  processarTopologiaELogistica() {
    const E = window.Estado;
    const investInfraBonus = (E.orcamento.infraestrutura - 8.5) * 0.15;
    const investSegBonus = (E.orcamento.seguranca - 5.5) * 0.25;
    const investEduBonus = (E.orcamento.educacao - 15.0) * 0.12;

    E.estados.forEach(est => {
      let popTotal = 0;
      let infraSoma = 0;
      let volumeProducao = 0;
      let capacidadeLogistica = 0;
      let geracaoEnergia = 0;

      est.provincias.forEach(prov => {
        // Evolução gradual de infraestrutura pelo orçamento federal
        prov.infra = Math.max(15, Math.min(100, prov.infra + investInfraBonus));

        popTotal += prov.pop;
        infraSoma += prov.infra;

        const recValores = Object.values(prov.recursos || {}).reduce((a, b) => a + b, 0);
        volumeProducao += recValores + (prov.pop * 22);
        capacidadeLogistica += (prov.infra * 2.4) + ((prov.recursos.logistica || 0) * 2.5) + ((prov.recursos.portos || 0) * 3.0);
        geracaoEnergia += (prov.recursos.energia || 0) * 2.2 + (prov.infra * 0.8);
      });

      const infraMedia = infraSoma / est.provincias.length;

      // Fórmula: Acesso ao Mercado = min(100%, Capacidade Logística / (Produção + Consumo Local))
      const consumoLocal = popTotal * 18;
      const ratioAcesso = capacidadeLogistica / Math.max(1, volumeProducao + consumoLocal);
      est.acessoMercado = Math.max(25, Math.min(100, Math.round(ratioAcesso * 100)));

      // Balanço energético estadual
      const demandaEnergia = (popTotal * 14) + (volumeProducao * 0.22);
      est.balancoEnergia = Math.max(30, Math.min(140, Math.round((geracaoEnergia / Math.max(1, demandaEnergia)) * 100)));

      // Qualificação educacional e criminalidade estadual
      est.qualificacao = Math.max(20, Math.min(95, est.qualificacao + Math.max(0, investEduBonus * 0.25)));
      est.criminalidade = Math.max(10, Math.min(95, est.criminalidade - investSegBonus * 0.35));

      // Lealdade estadual responde ao Acesso ao Mercado, Segurança e Governador
      let deltaLealdade = 0;
      if (est.acessoMercado < 60) deltaLealdade -= 0.6;
      if (est.acessoMercado > 85) deltaLealdade += 0.3;
      if (est.criminalidade > 65) deltaLealdade -= 0.5;
      if (est.governadorAliado) deltaLealdade += 0.25;
      est.lealdade = Math.max(5, Math.min(100, est.lealdade + deltaLealdade));
    });
  },

  // ===================================================================
  // 4. CADEIAS PRODUTIVAS, PREÇO DINÂMICO E TRIPÉ MACRO
  // ===================================================================
  processarCadeiasEMacroeconomia() {
    const E = window.Estado;
    const D = window.DADOS_BRASIL;

    const minFazenda = this.getMinistro("fazenda");
    const eficienciaFiscal = minFazenda ? (minFazenda.competencia / 80) : 1.0;

    // Qualificação nacional média vs exigência dos métodos de produção
    const qualMedia = E.estados.reduce((acc, e) => acc + e.qualificacao, 0) / E.estados.length;
    const metEnergia = D.metodosProducao.energia.find(m => m.id === E.metodosAtivos.energia);
    const metInd = D.metodosProducao.industria.find(m => m.id === E.metodosAtivos.industria);
    const metAgro = D.metodosProducao.agro.find(m => m.id === E.metodosAtivos.agro);

    const penQualInd = qualMedia < metInd.reqQualificacao ? Math.max(0.68, qualMedia / metInd.reqQualificacao) : 1.0;
    const penQualEner = qualMedia < metEnergia.reqQualificacao ? Math.max(0.75, qualMedia / metEnergia.reqQualificacao) : 1.0;

    // Acesso ao mercado médio nacional
    const acessoMedio = E.estados.reduce((acc, e) => acc + e.acessoMercado, 0) / E.estados.length;
    const fatorEscoamento = 0.7 + (acessoMedio / 100) * 0.35;

    // Atualiza Oferta, Demanda e Preço P = P_base * (D / O)^alpha
    let pressaoInflacionariaCadeia = 0;
    E.mercadorias.forEach(merc => {
      let multOferta = 1.0;
      if (merc.id === "energia") multOferta = metEnergia.ofertaMult * penQualEner;
      if (merc.id === "aco_cimento" || merc.id === "bens_consumo" || merc.id === "alta_tech") {
        multOferta = metInd.prodMult * penQualInd * fatorEscoamento;
        if (E.leisAtivas.includes("lei_reforma_tributaria")) multOferta *= 1.12;
      }
      if (merc.id === "alimentos") multOferta = metAgro.prodMult * fatorEscoamento;

      // Tarifa de importação encarece/reduz oferta de bens altamente importados
      const impactoTarifa = (E.impostos.importacao - 12) * (merc.importadoPct / 100) * 0.012;
      merc.oferta = Math.max(20, merc.ofertaBase * multOferta * (1 - impactoTarifa));

      // Demanda cresce com aquecimento econômico e consumo de fertilizantes
      let multDemanda = 1 + ((E.pib - 7600) / 25000);
      if (merc.id === "quimicos") multDemanda *= metAgro.consumoQuimicos;
      merc.demanda = Math.max(20, merc.demandaBase * multDemanda);

      const ratioDO = Math.max(0.55, Math.min(2.2, merc.demanda / merc.oferta));
      merc.precoAtual = merc.precoBase * Math.pow(ratioDO, merc.alpha);

      if (merc.precoAtual > 108) {
        pressaoInflacionariaCadeia += (merc.precoAtual - 108) * 0.015;
      }
    });

    // Cálculo do PIB Anualizado
    const pibAnterior = E.pib;
    const impulsoOrcamento = (E.orcamento.infraestrutura + E.orcamento.ciencia + E.orcamento.educacao) * 0.55;
    const freioJuros = (E.selic - 9.5) * 3.8;
    const freioImpostos = ((E.impostos.consumo - 26) + (E.impostos.corporativo - 25)) * 2.5;
    const bonusDesenv = minFazenda && minFazenda.id === "faz_des" ? 6.0 : 0;

    const deltaPib = (impulsoOrcamento * fatorEscoamento * metInd.prodMult * penQualInd) - freioJuros - freioImpostos + bonusDesenv;
    E.pib = Math.max(4500, E.pib + deltaPib);
    E.crescimentoPib = ((E.pib - pibAnterior) / pibAnterior) * 1200; // Anualizado

    // Receitas e Despesas Mensais (R$ Bilhões)
    const cargaEfetiva = (E.impostos.consumo * 0.45 + E.impostos.renda * 0.30 + E.impostos.corporativo * 0.20 + E.impostos.importacao * 0.15) / 100;
    E.receitaMensal = (E.pib / 12) * cargaEfetiva * eficienciaFiscal;

    const custeioPastas = Object.values(E.orcamento).reduce((a, b) => a + b, 0);
    const previdenciaBase = 48.0;
    const descEconomista = E.presidente.formacao === "economista" ? 0.85 : 1.0;
    E.jurosDividaMensal = (E.divida * (E.selic / 100) / 12) * descEconomista;

    let gastoTotal = previdenciaBase + custeioPastas + E.jurosDividaMensal;
    if (E.leisAtivas.includes("lei_arcabouco")) gastoTotal *= 0.93;
    E.despesaMensal = gastoTotal;

    const saldoMensal = E.receitaMensal - E.despesaMensal;
    E.tesouro += saldoMensal;

    if (E.tesouro < 0) {
      const deficit = Math.abs(E.tesouro);
      E.divida += deficit;
      E.tesouro = 0;
      E.riscoPais += Math.round(deficit * 0.8);
      E.inflacao += 0.35;
      E.logs.unshift(`ALERTA FISCAL: Caixa zerado. Emissão de R$ ${deficit.toFixed(1)} bi em títulos elevou Dívida e Risco-País.`);
    } else if (saldoMensal > 5) {
      E.riscoPais = Math.max(110, E.riscoPais - 3);
    }

    // Risco-País e Câmbio
    const dividaSobrePib = (E.divida / E.pib) * 100;
    if (dividaSobrePib > 82) E.riscoPais += 4;
    if (minFazenda && minFazenda.id === "faz_tec") E.riscoPais = Math.max(110, E.riscoPais - 2);
    E.riscoPais = Math.max(100, Math.min(950, E.riscoPais));

    const cambioAlvo = 4.65 + (E.riscoPais / 280) - ((E.selic - 10) * 0.06);
    E.cambio += (cambioAlvo - E.cambio) * 0.25;
    E.cambio = Math.max(3.80, Math.min(9.50, E.cambio));

    // Inflação (IPCA) & Desemprego
    const choqueCambial = Math.max(0, (E.cambio - 5.50) * 0.35);
    const efeitoSelic = (10.5 - E.selic) * 0.14;
    E.inflacao = Math.max(1.2, Math.min(35.0, E.inflacao + (pressaoInflacionariaCadeia * 0.35) + (choqueCambial * 0.25) + (efeitoSelic * 0.35)));

    const impactoAutomacao = metInd.empregoMult < 1 && qualMedia < metInd.reqQualificacao ? 0.25 : 0;
    const deltaDesemprego = ((E.selic - 10.5) * 0.08) - (E.crescimentoPib * 0.06) + impactoAutomacao;
    E.desemprego = Math.max(3.2, Math.min(22.0, E.desemprego + deltaDesemprego));
  },

  // ===================================================================
  // 5. PESQUISA APLICADA E FOCOS NACIONAIS
  // ===================================================================
  processarPesquisaEFocos() {
    const E = window.Estado;
    const D = window.DADOS_BRASIL;

    const geracaoMensal = (E.orcamento.ciencia * 4.5) + (E.pib * 0.0012);
    E.pontosPesquisa += geracaoMensal;

    if (E.pesquisaAtual) {
      const tech = D.tecnologias.find(t => t.id === E.pesquisaAtual);
      if (tech && E.pontosPesquisa >= tech.custo) {
        E.pontosPesquisa -= tech.custo;
        E.tecnologiasDesbloqueadas.push(tech.id);
        E.pesquisaAtual = null;
        E.logs.unshift(`PESQUISA CONCLUÍDA: "${tech.nome}" já pode ser aplicada nos Métodos de Produção!`);
      }
    }

    if (E.focoAtual) {
      E.turnosFocoRestantes--;
      if (E.turnosFocoRestantes <= 0) {
        const foco = D.focosNacionais.find(f => f.id === E.focoAtual);
        if (foco) {
          E.focosConcluidos.push(foco.id);
          this.aplicarEfeitoFoco(foco);
          E.logs.unshift(`FOCO NACIONAL CONCLUÍDO: ${foco.nome}!`);
        }
        E.focoAtual = null;
      }
    }
  },

  aplicarEfeitoFoco(foco) {
    const E = window.Estado;
    const ef = foco.efeito || {};
    if (ef.ofertaAco) {
      const m = E.mercadorias.find(x => x.id === "aco_cimento");
      if (m) m.ofertaBase += ef.ofertaAco;
    }
    if (ef.ofertaQuimicos) {
      const m = E.mercadorias.find(x => x.id === "quimicos");
      if (m) m.ofertaBase += ef.ofertaQuimicos;
    }
    if (ef.bonusInfraGeral) {
      E.estados.forEach(est => est.provincias.forEach(p => { p.infra = Math.min(100, p.infra + ef.bonusInfraGeral); }));
    }
    if (ef.bonusQualificacao) {
      E.estados.forEach(est => { est.qualificacao = Math.min(95, est.qualificacao + ef.bonusQualificacao); });
    }
    if (ef.prontidaoDelta) {
      E.defesa.prontidaoGeral = Math.min(100, E.defesa.prontidaoGeral + ef.prontidaoDelta);
    }
    if (ef.reducaoCrime) {
      E.estados.forEach(est => { est.criminalidade = Math.max(10, est.criminalidade - ef.reducaoCrime); });
    }
    if (ef.satisfacao) {
      for (const k in ef.satisfacao) {
        if (E.populacao[k]) E.populacao[k].satisfacao = Math.min(100, E.populacao[k].satisfacao + ef.satisfacao[k]);
      }
    }
  },

  // ===================================================================
  // 6. SOCIEDADE, PADRÃO DE VIDA E RADICALIZAÇÃO (VICTORIA 3)
  // ===================================================================
  processarSociedadeEQualificacao() {
    const E = window.Estado;
    const precoAlimentos = (E.mercadorias.find(m => m.id === "alimentos") || { precoAtual: 100 }).precoAtual;
    const precoEnergia = (E.mercadorias.find(m => m.id === "energia") || { precoAtual: 100 }).precoAtual;
    const custoCesta = ((precoAlimentos + precoEnergia) / 200) * (1 + E.impostos.consumo / 100);

    let somaPonderada = 0;
    let pesoTotal = 0;

    for (const id in E.populacao) {
      const g = E.populacao[id];

      // Renda líquida ajustada por impostos, crescimento e gastos sociais
      let multRenda = 1 + (E.crescimentoPib * 0.015) - ((E.impostos.renda - 22) * 0.008);
      if (id === "informais" || id === "ruralistas") multRenda += (E.orcamento.social - 42) * 0.006;
      if (id === "servidores") multRenda += (E.orcamento.saude + E.orcamento.educacao - 33) * 0.004;
      if (id === "militares") multRenda += (E.orcamento.defesa - 9.5) * 0.012;
      if (id === "burguesia") multRenda -= (E.impostos.corporativo - 25) * 0.012;

      g.rendaAtual = g.rendaBase * Math.max(0.6, multRenda);
      const poderCompra = (g.rendaAtual / g.rendaBase) / (custoCesta / 1.26);
      g.padraoVida = Math.max(10, Math.min(100, Math.round(poderCompra * 52)));

      // Satisfação converge para o Padrão de Vida descontando inflação e desemprego
      const alvoSatisfacao = g.padraoVida - (E.inflacao - 4.5) * 1.4 - (id !== "burguesia" && id !== "militares" ? (E.desemprego - 7.5) * 1.3 : 0);
      g.satisfacao += (Math.max(5, Math.min(98, alvoSatisfacao)) - g.satisfacao) * 0.22;

      // Radicalização sobe quando satisfação fica abaixo de 42%
      const freioSindical = (id === "operarios" || id === "informais") && E.presidente.formacao === "sindicalista" ? 0.75 : 1.0;
      if (g.satisfacao < 42) {
        g.radicalizacao = Math.min(100, g.radicalizacao + ((42 - g.satisfacao) * 0.22 * freioSindical));
      } else {
        g.radicalizacao = Math.max(2, g.radicalizacao - 1.5);
      }

      somaPonderada += g.satisfacao * g.popNacional;
      pesoTotal += g.popNacional;
    }

    E.aprovacao = Math.max(5, Math.min(98, somaPonderada / pesoTotal));
  },

  // ===================================================================
  // 7. POLÍTICA INTERNA, GABINETE E GOVERNABILIDADE
  // ===================================================================
  processarPoliticaEGabinete() {
    const E = window.Estado;

    // Regeneração de Capital Político baseada na aprovação e articulação
    const minCC = this.getMinistro("casa_civil");
    const bonusCC = minCC ? Math.round(minCC.votosBonus * 0.25) : 0;
    const ganhoCP = Math.max(2, Math.round((E.aprovacao / 12) + bonusCC));
    E.capitalPolitico = Math.min(150, E.capitalPolitico + ganhoCP);

    // Desgaste político decai lentamente
    E.desgastePolitico = Math.max(0, E.desgastePolitico - 1);

    // Risco de escândalo se gabinete tiver políticos fisiológicos com baixa competência
    let riscoEscandaloTotal = 0;
    Object.values(E.gabinete).forEach(candId => {
      const m = window.DADOS_BRASIL.candidatosMinistros.find(x => x.id === candId);
      if (m) riscoEscandaloTotal += m.riscoEscandalo;
    });

    if (riscoEscandaloTotal > 55 && Math.random() < 0.08) {
      E.desgastePolitico += 8;
      E.logs.unshift("BASTIDORES: Tribunal de Contas apontou irregularidades em contratos de ministérios políticos (+Desgaste).");
    }

    // Risco de CPI
    const fatorJurista = E.presidente.formacao === "jurista" ? 0.5 : 1.0;
    if (E.aprovacao < 34 && E.congressoApoio < 42) {
      E.riscoCPI = Math.min(100, E.riscoCPI + Math.round(8 * fatorJurista));
    } else {
      E.riscoCPI = Math.max(0, E.riscoCPI - 3);
    }
  },

  // ===================================================================
  // 8. DEFESA, INDÚSTRIA BÉLICA E ABIN
  // ===================================================================
  processarDefesaEInteligencia() {
    const E = window.Estado;
    const D = window.DADOS_BRASIL;

    const mercBelica = E.mercadorias.find(m => m.id === "material_belico");
    const mercEnergia = E.mercadorias.find(m => m.id === "energia");
    const fatorOrcamentoDef = E.orcamento.defesa / 9.5;

    // Estoques ligados diretamente à produção industrial e orçamento
    const deltaMunicao = ((mercBelica.oferta / mercBelica.demanda) * 4 * fatorOrcamentoDef) - 3.2;
    const deltaComb = ((mercEnergia.oferta / mercEnergia.demanda) * 4 * fatorOrcamentoDef) - 3.0;

    E.defesa.estoqueMunicao = Math.max(10, Math.min(100, E.defesa.estoqueMunicao + deltaMunicao));
    E.defesa.estoqueCombustivel = Math.max(10, Math.min(100, E.defesa.estoqueCombustivel + deltaComb));

    // Prontidão cai drasticamente se faltar munição ou combustível
    let penSuprimento = 0;
    if (E.defesa.estoqueMunicao < 35) penSuprimento += 4;
    if (E.defesa.estoqueCombustivel < 35) penSuprimento += 4;

    const bonusTech = E.tecnologiasDesbloqueadas.includes("tech_drones_ciber") ? 0.5 : 0;
    E.defesa.prontidaoGeral = Math.max(15, Math.min(100, E.defesa.prontidaoGeral + (fatorOrcamentoDef - 1) * 2 + bonusTech - penSuprimento));

    E.defesa.forcas.forEach(f => {
      f.prontidao = Math.round(E.defesa.prontidaoGeral);
    });

    // Processa operações ativas da ABIN
    E.operacoesAtivasAbin = E.operacoesAtivasAbin.filter(op => {
      op.restantes--;
      if (op.id === "abin_fronteira") {
        E.estados.filter(x => x.regiao === "Norte" || x.regiao === "Centro-Oeste").forEach(est => {
          est.criminalidade = Math.max(12, est.criminalidade - 1.5);
        });
      } else if (op.id === "abin_ciber") {
        E.riscoPais = Math.max(100, E.riscoPais - 2);
      } else if (op.id === "abin_contra") {
        E.riscoCPI = Math.max(0, E.riscoCPI - 3);
      } else if (op.id === "abin_sul") {
        const merc = E.paises.find(p => p.id === "mercosul");
        if (merc) merc.relacao = Math.min(100, merc.relacao + 2);
      }
      return op.restantes > 0;
    });
  },

  // ===================================================================
  // 9. TELEMETRIA CAUSAL, ALERTAS PREDITIVOS E TEMPERATURA
  // ===================================================================
  recalcularIndicadoresDerivados() {
    const E = window.Estado;
    E.congressoApoio = this.calcularApoioCongresso();

    const radMedia = Object.values(E.populacao).reduce((a, b) => a + b.radicalizacao, 0) / 7;
    E.temperaturaInstitucional = Math.max(0, Math.min(100, Math.round(
      (E.inflacao * 2.5) + (radMedia * 0.7) + (E.riscoCPI * 0.4) + ((100 - E.congressoApoio) * 0.25)
    )));

    // Monta árvore de telemetria causal aninhada para os KPIs do topo
    const dividaPib = (E.divida / E.pib) * 100;
    const acessoMedio = E.estados.reduce((a, b) => a + b.acessoMercado, 0) / E.estados.length;

    E.causalMap = {
      aprovacao: {
        titulo: "Decomposição da Aprovação Popular",
        valor: `${E.aprovacao.toFixed(1)}%`,
        fatores: [
          { nome: "Base Popular & Informais (24%)", impacto: `${E.populacao.informais.satisfacao.toFixed(0)}%`, link: "inflacao", detalhe: "Sensível ao preço de alimentos e programas sociais." },
          { nome: "Classe Média & Serviços (25%)", impacto: `${E.populacao.classe_media.satisfacao.toFixed(0)}%`, link: "selic", detalhe: "Responde a emprego, juros e segurança pública." },
          { nome: "Operariado Industrial (20%)", impacto: `${E.populacao.operarios.satisfacao.toFixed(0)}%`, link: "pib", detalhe: "Ligado à atividade industrial e direitos trabalhistas." },
          { nome: "Radicalização Média", impacto: `${radMedia.toFixed(1)}%`, link: "aprovacao", detalhe: "Acima de 35% dispara greves setoriais e bloqueios." }
        ]
      },
      pib: {
        titulo: "Drivers do PIB & Produção Nacional",
        valor: `R$ ${E.pib.toFixed(0)} bi (${E.crescimentoPib >= 0 ? "+" : ""}${E.crescimentoPib.toFixed(1)}% a.a.)`,
        fatores: [
          { nome: "Acesso ao Mercado Nacional", impacto: `${acessoMedio.toFixed(0)}%`, link: "tesouro", detalhe: "Gargalos ferroviários/portuários retêm safra e indústria." },
          { nome: "Freio Monetário (Selic)", impacto: `-${((E.selic - 9.5) * 0.4).toFixed(1)}%`, link: "selic", detalhe: "Juros elevados encarecem crédito produtivo." },
          { nome: "Impulso de Infraestrutura & Ciência", impacto: `+${((E.orcamento.infraestrutura + E.orcamento.ciencia) * 0.12).toFixed(1)}%`, link: "tesouro", detalhe: "Investimento público direto em capacidade instalada." }
        ]
      },
      inflacao: {
        titulo: "Decomposição Causal da Inflação (IPCA)",
        valor: `${E.inflacao.toFixed(1)}% a.a.`,
        fatores: [
          { nome: "Pressão de Cadeias & Energia", impacto: `+${Math.max(0, (E.mercadorias.find(m => m.id === "energia").precoAtual - 100) * 0.08).toFixed(1)}%`, link: "pib", detalhe: "Gargalos de energia, aço ou fertilizantes repassam custo." },
          { nome: "Repasse Cambial (Dólar)", impacto: `+${Math.max(0, (E.cambio - 5.20) * 0.6).toFixed(1)}%`, link: "cambio", detalhe: "Dólar alto encarece insumos importados (combustível/adubos)." },
          { nome: "Ancoragem pela Taxa Selic", impacto: `${E.selic >= 10.5 ? "-" : "+"}${Math.abs((E.selic - 10.5) * 0.25).toFixed(1)}%`, link: "selic", detalhe: "Juros acima de 10,5% contêm demanda agregada." }
        ]
      },
      selic: {
        titulo: "Taxa Básica de Juros (Selic)",
        valor: `${E.selic.toFixed(2)}%`,
        fatores: [
          { nome: "Custo Mensal da Dívida Pública", impacto: `R$ ${E.jurosDividaMensal.toFixed(1)} bi/mês`, link: "divida", detalhe: "Cada 1% na Selic adiciona ~R$ 4,8 bi/mês de juros." },
          { nome: "Efeito sobre Câmbio", impacto: `${E.cambio.toFixed(2)} R$/US$`, link: "cambio", detalhe: "Diferencial de juros atrai capital externo e segura o dólar." }
        ]
      },
      tesouro: {
        titulo: "Fluxo de Caixa Mensal da União",
        valor: `R$ ${E.tesouro.toFixed(1)} bi em caixa`,
        fatores: [
          { nome: "Receita Tributária Mensal", impacto: `+R$ ${E.receitaMensal.toFixed(1)} bi`, link: "pib", detalhe: "Baseada no PIB e nas alíquotas de Consumo, Renda e Lucro." },
          { nome: "Custeio de Ministérios & Social", impacto: `-R$ ${(E.despesaMensal - E.jurosDividaMensal).toFixed(1)} bi`, link: "aprovacao", detalhe: "Previdência, Saúde, Educação, Infraestrutura e Defesa." },
          { nome: "Serviço da Dívida (Juros)", impacto: `-R$ ${E.jurosDividaMensal.toFixed(1)} bi`, link: "divida", detalhe: "Pago automaticamente antes do fechamento do caixa." }
        ]
      },
      divida: {
        titulo: "Sustentabilidade da Dívida Pública",
        valor: `${dividaPib.toFixed(1)}% do PIB (R$ ${E.divida.toFixed(0)} bi)`,
        fatores: [
          { nome: "Resultado Primário Mensal", impacto: `${(E.receitaMensal - (E.despesaMensal - E.jurosDividaMensal)) >= 0 ? "+" : ""}R$ ${(E.receitaMensal - (E.despesaMensal - E.jurosDividaMensal)).toFixed(1)} bi`, link: "tesouro", detalhe: "Superávit primário ajuda a estabilizar a trajetória fiscal." },
          { nome: "Impacto no Risco-País", impacto: `${E.riscoPais} pts`, link: "cambio", detalhe: "Dívida acima de 82% do PIB acelera fuga de capitais." }
        ]
      },
      cambio: {
        titulo: "Câmbio & Risco-País (EMBI+)",
        valor: `R$ ${E.cambio.toFixed(2)} | ${E.riscoPais} pts`,
        fatores: [
          { nome: "Prêmio de Risco Fiscal", impacto: `${E.riscoPais} pts`, link: "divida", detalhe: "Influenciado pela relação Dívida/PIB e perfil do Min. da Fazenda." },
          { nome: "Reservas Internacionais", impacto: `US$ ${E.reservas.toFixed(0)} bi`, link: "inflacao", detalhe: "Colchão cambial do Banco Central." }
        ]
      },
      congresso: {
        titulo: "Governabilidade no Congresso Nacional",
        valor: `${E.congressoApoio.toFixed(0)}% de apoio base`,
        fatores: [
          { nome: "Articulação da Casa Civil", impacto: `+${(this.getMinistro("casa_civil")?.votosBonus || 0)} votos`, link: "cp", detalhe: "Ministros políticos entregam votos, mas elevam risco ético." },
          { nome: "Desgaste Institucional", impacto: `-${E.desgastePolitico} pts`, link: "aprovacao", detalhe: "Rejeições de leis e escândalos corroem a base aliada." }
        ]
      },
      cp: {
        titulo: "Capital Político Executivo",
        valor: `${E.capitalPolitico} pts`,
        fatores: [
          { nome: "Regeneração Mensal", impacto: `+${Math.max(2, Math.round((E.aprovacao / 12) + ((this.getMinistro("casa_civil")?.votosBonus || 0) * 0.25)))} pts/mês`, link: "aprovacao", detalhe: "Proporcional à popularidade nas ruas e articulação." },
          { nome: "Uso Estratégico", impacto: "Leis, Focos, Gabinete e ABIN", link: "congresso", detalhe: "Moeda política para pautar reformas e operar inteligência." }
        ]
      }
    };

    // Telemetria Preditiva (Alertas Antecipados)
    const alertas = [];
    const estadosSemEnergia = E.estados.filter(x => x.balancoEnergia < 75);
    if (estadosSemEnergia.length > 0) {
      alertas.push({ nivel: "critico", texto: `⚡ Déficit energético projetado em ${estadosSemEnergia.map(x => x.uf).join(", ")} — risco de apagão e alta de custos.` });
    }
    const estadosSemLogistica = E.estados.filter(x => x.acessoMercado < 60);
    if (estadosSemLogistica.length >= 3) {
      alertas.push({ nivel: "aviso", texto: `🚂 Gargalo de Acesso ao Mercado em ${estadosSemLogistica.length} estados retendo produção local.` });
    }
    if (E.receitaMensal - E.despesaMensal < -12) {
      alertas.push({ nivel: "critico", texto: `📉 Déficit mensal de R$ ${Math.abs(E.receitaMensal - E.despesaMensal).toFixed(1)} bi pressionando Dívida/PIB e Câmbio.` });
    }
    const grupoRad = Object.values(E.populacao).find(g => g.radicalizacao > 45);
    if (grupoRad) {
      alertas.push({ nivel: "critico", texto: `🔥 Alta radicalização (${grupoRad.radicalizacao.toFixed(0)}%) em "${grupoRad.nome}" — risco iminente de greve.` });
    }
    if (E.defesa.estoqueMunicao < 40 || E.defesa.estoqueCombustivel < 40) {
      alertas.push({ nivel: "aviso", texto: `🛡️ Estoques bélicos baixos (Munição ${E.defesa.estoqueMunicao.toFixed(0)}% / Combustível ${E.defesa.estoqueCombustivel.toFixed(0)}%).` });
    }
    if (alertas.length === 0) {
      alertas.push({ nivel: "positivo", texto: `✅ Telemetria estável: cadeias abastecidas, risco fiscal sob controle e governabilidade ativa.` });
    }
    E.alertasPreditivos = alertas;
  },

  verificarGatilhosDeCrise() {
    const E = window.Estado;
    const D = window.DADOS_BRASIL;
    if (E.eventosAtivos.length > 0) return;

    // Gatilhos sistêmicos reais antes de sorteio
    const energia = E.mercadorias.find(m => m.id === "energia");
    const quimicos = E.mercadorias.find(m => m.id === "quimicos");
    const crimeMedio = E.estados.reduce((a, b) => a + b.criminalidade, 0) / E.estados.length;

    let eventoEscolhido = null;
    if (energia && energia.precoAtual > 122 && Math.random() < 0.35) {
      eventoEscolhido = D.eventos.find(e => e.id === "crise_energetica");
    } else if (quimicos && quimicos.precoAtual > 125 && Math.random() < 0.35) {
      eventoEscolhido = D.eventos.find(e => e.id === "choque_fertilizantes");
    } else if (crimeMedio > 58 && Math.random() < 0.30) {
      eventoEscolhido = D.eventos.find(e => e.id === "crise_seguranca_urbana");
    } else if (E.inflacao > 7.5 && Math.random() < 0.30) {
      eventoEscolhido = D.eventos.find(e => e.id === "greve_caminhoneiros");
    } else if (Math.random() < 0.14) {
      eventoEscolhido = D.eventos[Math.floor(Math.random() * D.eventos.length)];
    }

    if (eventoEscolhido) {
      E.eventosAtivos.push(JSON.parse(JSON.stringify(eventoEscolhido)));
    }
  },

  // ===================================================================
  // 10. AÇÕES DO JOGADOR (CONSTRUÇÃO, LEIS, GABINETE, DEFESA, ABIN)
  // ===================================================================
  construirProvincia(idProvincia, tipo) {
    const E = window.Estado;
    const D = window.DADOS_BRASIL;
    const est = E.estados.find(e => e.provincias.some(p => p.id === idProvincia));
    if (!est) return { sucesso: false, msg: "Província não encontrada." };
    const prov = est.provincias.find(p => p.id === idProvincia);

    const modTerreno = (D.terrenos[prov.terreno] || { custoObra: 1.0 }).custoObra;
    const minInfra = this.getMinistro("infra");
    const modMinistro = minInfra ? (minInfra.id === "inf_tec" ? 0.80 : (minInfra.id === "inf_pol" ? 1.15 : 1.0)) : 1.0;

    // Preço do aço/cimento afeta obras físicas
    const precoAco = (E.mercadorias.find(m => m.id === "aco_cimento") || { precoAtual: 100 }).precoAtual / 100;

    const custosBase = { civil: 45, militar: 70, infra: 30, energia: 38 };
    const custoFinal = Math.round((custosBase[tipo] || 40) * modTerreno * modMinistro * precoAco);

    if (E.tesouro < custoFinal) {
      return { sucesso: false, msg: `Caixa insuficiente. Custo ajustado pelo terreno (${prov.terreno}) e aço: R$ ${custoFinal} bi.` };
    }

    if (tipo === "civil") {
      if (prov.slotsCivis <= 0) return { sucesso: false, msg: "Sem slots civis livres nesta província." };
      prov.slotsCivis--;
      prov.infra = Math.min(100, prov.infra + 4);
      prov.recursos.industria = (prov.recursos.industria || 0) + 25;
      E.tesouro -= custoFinal;
      E.logs.unshift(`OBRA: Complexo Industrial concluído em ${prov.nome} (${est.uf}) por R$ ${custoFinal} bi.`);
    } else if (tipo === "militar") {
      if (prov.slotsMilit <= 0) return { sucesso: false, msg: "Sem slots militares livres nesta província." };
      prov.slotsMilit--;
      E.tesouro -= custoFinal;
      const belico = E.mercadorias.find(m => m.id === "material_belico");
      if (belico) belico.ofertaBase += 12;
      E.defesa.prontidaoGeral = Math.min(100, E.defesa.prontidaoGeral + 3);
      E.logs.unshift(`DEFESA: Planta da Base Industrial de Defesa instalada em ${prov.nome} (${est.uf}) por R$ ${custoFinal} bi.`);
    } else if (tipo === "infra") {
      if (prov.infra >= 100) return { sucesso: false, msg: "Infraestrutura logística já está no máximo (100)." };
      prov.infra = Math.min(100, prov.infra + 14);
      prov.recursos.logistica = (prov.recursos.logistica || 0) + 20;
      E.tesouro -= custoFinal;
      E.logs.unshift(`LOGÍSTICA: Corredor ferroviário/rodoviário expandido em ${prov.nome} (${est.uf}) por R$ ${custoFinal} bi.`);
    } else if (tipo === "energia") {
      prov.recursos.energia = (prov.recursos.energia || 0) + 35;
      E.tesouro -= custoFinal;
      E.logs.unshift(`ENERGIA: Nova usina e linha de transmissão ativadas em ${prov.nome} (${est.uf}) por R$ ${custoFinal} bi.`);
    }

    this.processarTopologiaELogistica();
    this.recalcularIndicadoresDerivados();
    return { sucesso: true, msg: `Obra concluída em ${prov.nome} (R$ ${custoFinal} bi)!` };
  },

  trocarMetodoProducao(setor, metodoId) {
    const E = window.Estado;
    const lista = window.DADOS_BRASIL.metodosProducao[setor];
    if (!lista) return { sucesso: false, msg: "Setor inválido." };
    const met = lista.find(m => m.id === metodoId);
    if (!met) return { sucesso: false, msg: "Método não encontrado." };

    if (met.reqTech && !E.tecnologiasDesbloqueadas.includes(met.reqTech)) {
      return { sucesso: false, msg: "Tecnologia necessária ainda não foi pesquisada." };
    }
    if (E.capitalPolitico < 10) return { sucesso: false, msg: "Capital Político insuficiente (10 CP)." };

    E.capitalPolitico -= 10;
    E.metodosAtivos[setor] = metodoId;
    this.recalcularIndicadoresDerivados();
    E.logs.unshift(`MATRIZ PRODUTIVA: Setor "${setor.toUpperCase()}" atualizado para "${met.nome}".`);
    return { sucesso: true, msg: `Método "${met.nome}" ativado!` };
  },

  nomearMinistro(pastaId, candidatoId) {
    const E = window.Estado;
    const cand = window.DADOS_BRASIL.candidatosMinistros.find(c => c.id === candidatoId && c.pasta === pastaId);
    if (!cand) return { sucesso: false, msg: "Candidato inválido." };
    if (E.gabinete[pastaId] === candidatoId) return { sucesso: false, msg: "Este ministro já ocupa a pasta." };
    if (E.capitalPolitico < 15) return { sucesso: false, msg: "Capital Político insuficiente (15 CP)." };

    E.capitalPolitico -= 15;
    E.gabinete[pastaId] = candidatoId;
    this.recalcularIndicadoresDerivados();
    E.logs.unshift(`GABINETE: ${cand.nome} (${cand.perfil}) nomeado para ${pastaId.toUpperCase()}.`);
    return { sucesso: true, msg: `${cand.nome} empossado com sucesso!` };
  },

  getMinistro(pastaId) {
    const id = window.Estado.gabinete[pastaId];
    return window.DADOS_BRASIL.candidatosMinistros.find(c => c.id === id) || null;
  },

  // Fórmula Auditável de Votação no Congresso
  simularVotoLei(leiId, emendasExtras = 0) {
    const E = window.Estado;
    const lei = window.DADOS_BRASIL.leis.find(l => l.id === leiId);
    if (!lei) return null;

    const pEcon = parseFloat(E.partido.econ);
    const pSoc = parseFloat(E.partido.soc);
    const bonusGabinete = Object.values(E.gabinete).reduce((acc, cid) => {
      const m = window.DADOS_BRASIL.candidatosMinistros.find(x => x.id === cid);
      return acc + (m ? m.votosBonus : 0);
    }, 0);

    let votosSim = 0;
    let totalCadeiras = 0;
    const detalhesBancadas = [];

    E.congresso.bancadas.forEach(b => {
      const cadeiras = b.deputados + b.senadores;
      totalCadeiras += cadeiras;

      // 1. Alinhamento Ideológico da Lei com a Bancada (-30 a +30)
      const distEcon = Math.abs(lei.eixoEcon - b.ideologiaEcon);
      const distSoc = Math.abs(lei.eixoSoc - b.ideologiaSoc);
      const scoreIdeologia = Math.round(24 - (distEcon * 11) - (distSoc * 9));

      // 2. Impacto nos Grupos Sociais que sustentam a Bancada
      let scoreGrupos = 0;
      (b.gruposLigados || []).forEach(gId => {
        if (lei.impactoGrupos && lei.impactoGrupos[gId]) {
          scoreGrupos += lei.impactoGrupos[gId];
        }
      });

      // 3. Articulação (Gabinete + Emendas Parlamentares) ponderada pelo pragmatismo
      const scoreArticulacao = Math.round(((bonusGabinete * 0.45) + (emendasExtras * 2.2)) * (0.4 + b.pragmatismo));

      // 4. Pressão Popular & Desgaste Político
      const scorePopular = Math.round((E.aprovacao - 50) * 0.35);
      const scoreDesgaste = -Math.round(E.desgastePolitico * 0.5);

      const scoreTotal = scoreIdeologia + scoreGrupos + scoreArticulacao + scorePopular + scoreDesgaste;
      const apoia = scoreTotal >= 0;

      if (apoia) votosSim += cadeiras;

      detalhesBancadas.push({
        nome: b.nome,
        cadeiras,
        apoia,
        scoreTotal,
        scoreIdeologia,
        scoreGrupos,
        scoreArticulacao,
        scorePopular
      });
    });

    const pctSim = votosSim / totalCadeiras;
    const aprovada = pctSim >= lei.quorum;

    return {
      lei,
      votosSim,
      totalCadeiras,
      pctSim,
      quorum: lei.quorum,
      aprovada,
      detalhesBancadas
    };
  },

  votarLei(leiId, emendasExtras = 0) {
    const E = window.Estado;
    if (E.leisAtivas.includes(leiId)) return { sucesso: false, msg: "Esta lei já foi sancionada." };

    const sim = this.simularVotoLei(leiId, emendasExtras);
    if (!sim) return { sucesso: false, msg: "Projeto de lei não encontrado." };

    const custoCaixa = emendasExtras * 1.5;
    if (E.capitalPolitico < sim.lei.custoCP) {
      return { sucesso: false, msg: `Capital Político insuficiente (${sim.lei.custoCP} CP necessários).` };
    }
    if (E.tesouro < custoCaixa) {
      return { sucesso: false, msg: `Caixa insuficiente para liberar R$ ${custoCaixa.toFixed(1)} bi em emendas.` };
    }

    E.capitalPolitico -= sim.lei.custoCP;
    E.tesouro -= custoCaixa;

    if (sim.aprovada) {
      E.leisAtivas.push(leiId);
      const ef = sim.lei.efeito || {};
      if (ef.riscoDelta) E.riscoPais = Math.max(100, E.riscoPais + ef.riscoDelta);
      if (ef.inflacaoDelta) E.inflacao = Math.max(1, E.inflacao + ef.inflacaoDelta);
      if (ef.desempregoDelta) E.desemprego = Math.max(3, E.desemprego + ef.desempregoDelta);
      if (ef.reducaoCrime) E.estados.forEach(x => { x.criminalidade = Math.max(10, x.criminalidade - ef.reducaoCrime); });
      if (ef.bonusQualificacao) E.estados.forEach(x => { x.qualificacao = Math.min(95, x.qualificacao + ef.bonusQualificacao); });

      if (sim.lei.impactoGrupos) {
        for (const gId in sim.lei.impactoGrupos) {
          if (E.populacao[gId]) {
            E.populacao[gId].satisfacao = Math.max(0, Math.min(100, E.populacao[gId].satisfacao + sim.lei.impactoGrupos[gId]));
          }
        }
      }

      this.recalcularIndicadoresDerivados();
      E.logs.unshift(`LEI SANCIONADA: "${sim.lei.nome}" aprovada com ${sim.votosSim}/${sim.totalCadeiras} votos (${(sim.pctSim * 100).toFixed(1)}%).`);
      return { sucesso: true, msg: `Aprovada com ${(sim.pctSim * 100).toFixed(1)}% dos votos!` };
    } else {
      E.desgastePolitico += 6;
      this.recalcularIndicadoresDerivados();
      E.logs.unshift(`DERROTA NO CONGRESSO: "${sim.lei.nome}" rejeitada (${(sim.pctSim * 100).toFixed(1)}% vs ${(sim.quorum * 100).toFixed(0)}% exigidos).`);
      return { sucesso: false, msg: `Rejeitada (${(sim.pctSim * 100).toFixed(1)}% dos votos). Use emendas ou ajuste o Gabinete.` };
    }
  },

  calcularApoioCongresso() {
    const E = window.Estado;
    const pEcon = parseFloat(E.partido.econ);
    const pSoc = parseFloat(E.partido.soc);
    const bonusGabinete = Object.values(E.gabinete).reduce((acc, cid) => {
      const m = window.DADOS_BRASIL.candidatosMinistros.find(x => x.id === cid);
      return acc + (m ? m.votosBonus : 0);
    }, 0);

    let total = 0;
    let apoio = 0;
    E.congresso.bancadas.forEach(b => {
      const cad = b.deputados + b.senadores;
      const dist = Math.abs(pEcon - b.ideologiaEcon) + Math.abs(pSoc - b.ideologiaSoc);
      let chance = 52 - (dist * 8 * (1 - b.pragmatismo)) + (bonusGabinete * 0.4 * b.pragmatismo) - (E.desgastePolitico * 0.4);
      chance = Math.max(5, Math.min(95, chance));
      apoio += chance * cad;
      total += cad;
    });
    return total > 0 ? apoio / total : 50;
  },

  iniciarFoco(focoId) {
    const E = window.Estado;
    if (E.focoAtual) return { sucesso: false, msg: "Já existe um Foco Nacional em execução." };
    if (E.focosConcluidos.includes(focoId)) return { sucesso: false, msg: "Este foco já foi concluído." };

    const foco = window.DADOS_BRASIL.focosNacionais.find(f => f.id === focoId);
    if (!foco) return { sucesso: false, msg: "Foco não encontrado." };

    const faltamReq = (foco.req || []).filter(r => !E.focosConcluidos.includes(r));
    if (faltamReq.length > 0) return { sucesso: false, msg: "Conclua os focos anteriores na árvore primeiro." };
    if (E.capitalPolitico < foco.custoCP) return { sucesso: false, msg: `Capital Político insuficiente (${foco.custoCP} CP).` };

    E.capitalPolitico -= foco.custoCP;
    E.focoAtual = focoId;
    E.turnosFocoRestantes = foco.tempo;
    E.logs.unshift(`FOCO INICIADO: "${foco.nome}" (${foco.tempo} meses).`);
    return { sucesso: true, msg: `Foco "${foco.nome}" iniciado!` };
  },

  iniciarPesquisa(techId) {
    const E = window.Estado;
    if (E.pesquisaAtual) return { sucesso: false, msg: "Já há uma pesquisa ativa no momento." };
    if (E.tecnologiasDesbloqueadas.includes(techId)) return { sucesso: false, msg: "Tecnologia já pesquisada." };
    const tech = window.DADOS_BRASIL.tecnologias.find(t => t.id === techId);
    if (!tech) return { sucesso: false, msg: "Tecnologia não encontrada." };

    E.pesquisaAtual = techId;
    E.logs.unshift(`PESQUISA INICIADA: ${tech.nome}.`);
    return { sucesso: true, msg: `Pesquisa "${tech.nome}" iniciada!` };
  },

  mudarDoutrina(doutrinaId) {
    const E = window.Estado;
    if (E.capitalPolitico < 15) return { sucesso: false, msg: "Capital Político insuficiente (15 CP)." };
    E.capitalPolitico -= 15;
    E.defesa.doutrinaAtiva = doutrinaId;
    E.defesa.prontidaoGeral = Math.min(100, E.defesa.prontidaoGeral + 4);
    E.logs.unshift(`DOUTRINA MILITAR: Estado-Maior adotou nova doutrina (${doutrinaId.toUpperCase()}).`);
    return { sucesso: true, msg: "Doutrina militar atualizada!" };
  },

  mudarPosturaTeatro(teatroId, novaPostura) {
    const E = window.Estado;
    const t = E.defesa.teatros.find(x => x.id === teatroId);
    if (!t) return { sucesso: false, msg: "Teatro não encontrado." };
    t.postura = novaPostura;
    E.logs.unshift(`TEATRO DE OPERAÇÕES: "${t.nome}" alterado para postura "${novaPostura}".`);
    return { sucesso: true, msg: `Diretriz de "${t.nome}" atualizada.` };
  },

  reaparelharForcas() {
    const E = window.Estado;
    if (E.tesouro < 20) return { sucesso: false, msg: "Caixa insuficiente (R$ 20 bi)." };
    E.tesouro -= 20;
    E.defesa.estoqueMunicao = Math.min(100, E.defesa.estoqueMunicao + 18);
    E.defesa.estoqueCombustivel = Math.min(100, E.defesa.estoqueCombustivel + 18);
    E.defesa.prontidaoGeral = Math.min(100, E.defesa.prontidaoGeral + 6);
    E.populacao.militares.satisfacao = Math.min(100, E.populacao.militares.satisfacao + 8);
    E.logs.unshift("DEFESA: Compra emergencial de munição, combustível e peças elevou a prontidão bélica.");
    return { sucesso: true, msg: "Estoques e prontidão das Forças Armadas elevados!" };
  },

  melhorarRelacao(paisId) {
    const E = window.Estado;
    const pais = E.paises.find(p => p.id === paisId);
    if (!pais) return { sucesso: false, msg: "Parceiro não encontrado." };
    if (E.capitalPolitico < 15) return { sucesso: false, msg: "Capital Político insuficiente (15 CP)." };

    E.capitalPolitico -= 15;
    pais.relacao = Math.min(100, pais.relacao + 10);
    E.logs.unshift(`ITAMARATY: Cúpula diplomática elevou relação com ${pais.nome} para ${pais.relacao}/100.`);
    return { sucesso: true, msg: `Relação com ${pais.nome} subiu para ${pais.relacao}/100.` };
  },

  fazerAcordoComercial(paisId) {
    const E = window.Estado;
    const pais = E.paises.find(p => p.id === paisId);
    if (!pais) return { sucesso: false, msg: "Parceiro não encontrado." };
    if (pais.relacao < 60) return { sucesso: false, msg: "Relação mínima necessária: 60/100." };

    const ganhoCaixa = 25 + (pais.forcaEconomica * 0.25);
    E.tesouro += ganhoCaixa;
    E.pib *= 1.008;
    pais.relacao -= 8;

    // Alivia pressão de oferta em insumos importados
    E.mercadorias.forEach(m => {
      if (m.importadoPct > 30) m.ofertaBase += 4;
    });

    this.recalcularIndicadoresDerivados();
    E.logs.unshift(`ACORDO COMERCIAL: Tratado assinado com ${pais.nome} (+R$ ${ganhoCaixa.toFixed(1)} bi e fluxo de insumos).`);
    return { sucesso: true, msg: `Tratado comercial assinado com ${pais.nome}!` };
  },

  iniciarOperacaoAbin(opId) {
    const E = window.Estado;
    const op = window.DADOS_BRASIL.operacoesAbin.find(o => o.id === opId);
    if (!op) return { sucesso: false, msg: "Operação inválida." };
    if (E.operacoesAtivasAbin.some(x => x.id === opId)) return { sucesso: false, msg: "Esta operação já está em curso." };
    if (E.tesouro < op.custoCaixa || E.capitalPolitico < op.custoCP) {
      return { sucesso: false, msg: `Recursos insuficientes (R$ ${op.custoCaixa} bi e ${op.custoCP} CP).` };
    }

    E.tesouro -= op.custoCaixa;
    E.capitalPolitico -= op.custoCP;
    E.operacoesAtivasAbin.push({ ...op, restantes: op.duracao });
    E.logs.unshift(`ABIN: Operação "${op.nome}" autorizada por ${op.duracao} meses.`);
    return { sucesso: true, msg: `Operação "${op.nome}" ativada!` };
  },

  resolverEvento(indexOpcao) {
    const E = window.Estado;
    if (!E.eventosAtivos || E.eventosAtivos.length === 0) return;
    const ev = E.eventosAtivos.shift();
    const op = ev.opcoes[indexOpcao];
    if (!op || !op.efeito) return;

    const ef = op.efeito;
    if (ef.tesouro) E.tesouro = Math.max(0, E.tesouro + ef.tesouro);
    if (ef.aprovacao) E.aprovacao = Math.max(5, Math.min(98, E.aprovacao + ef.aprovacao));
    if (ef.capitalPolitico) E.capitalPolitico = Math.max(0, E.capitalPolitico + ef.capitalPolitico);
    if (ef.inflacao) E.inflacao = Math.max(1, E.inflacao + ef.inflacao);
    if (ef.pibMult) E.pib *= ef.pibMult;
    if (ef.congressoPenalty) E.desgastePolitico += Math.abs(ef.congressoPenalty);
    if (ef.reducaoCrime) E.estados.forEach(x => { x.criminalidade = Math.max(10, x.criminalidade - ef.reducaoCrime); });
    if (ef.ofertaQuimicos) {
      const q = E.mercadorias.find(m => m.id === "quimicos");
      if (q) q.ofertaBase += ef.ofertaQuimicos;
    }
    if (ef.satisfacao) {
      for (const classe in ef.satisfacao) {
        if (E.populacao[classe]) {
          E.populacao[classe].satisfacao = Math.max(0, Math.min(100, E.populacao[classe].satisfacao + ef.satisfacao[classe]));
        }
      }
    }

    this.recalcularIndicadoresDerivados();
    E.logs.unshift(`DECISÃO DE CRISE (${ev.titulo}): ${op.texto}`);
  },

  // ===================================================================
  // 11. PERSISTÊNCIA (LOCALSTORAGE)
  // ===================================================================
  salvar() {
    localStorage.setItem("soberania2026_save_v5", JSON.stringify(window.Estado));
  },

  carregar() {
    const raw = localStorage.getItem("soberania2026_save_v5");
    if (!raw) return false;
    try {
      Object.assign(window.Estado, JSON.parse(raw));
      this.recalcularIndicadoresDerivados();
      return true;
    } catch (e) {
      return false;
    }
  },

  resetar() {
    localStorage.removeItem("soberania2026_save_v5");
  }
};
