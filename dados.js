// =====================================================================
// SOBERANIA 2026 — BANCO DE DADOS MESTRE (v2.0 - Prime Architecture)
// =====================================================================

/**
 * Constantes Globais para evitar Strings Mágicas (Magic Numbers/Strings)
 */
const CONST = Object.freeze({
  TERRENOS: {
    URBANO: "Urbano", LITORAL: "Litoral", CERRADO: "Cerrado", INTERIOR: "Interior",
    VALE: "Vale", AGRESTE: "Agreste", SERTAO: "Sertao", SAVANA: "Savana",
    SERRA: "Serra", PANTANAL: "Pantanal", FLORESTA: "Floresta", SELVA: "Selva"
  },
  CATEGORIAS_MERCADORIA: {
    PRIMARIO: "Primário", BASE: "Base", TRANSFORMACAO: "Transformação",
    ALTA_TECH: "Alta Tecnologia", DEFESA: "Defesa"
  }
});

const DADOS_BRASIL = {

  // 1. MACROECONOMIA E ORÇAMENTO INICIAL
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
    impostos: { consumo: 26, renda: 22, corporativo: 25, importacao: 12 },
    orcamento: { saude: 18.0, educacao: 15.0, infraestrutura: 8.5, defesa: 9.5, seguranca: 5.5, ciencia: 4.0, social: 42.0 }
  },

  // 2. CADEIAS PRODUTIVAS
  mercadorias: {
    "alimentos": { nome: "Alimentos & Grãos", categoria: CONST.CATEGORIAS_MERCADORIA.PRIMARIO, precoBase: 100, ofertaBase: 130, demandaBase: 100, alpha: 0.9, importadoPct: 5 },
    "minerio_petroleo": { nome: "Minério & Petróleo Bruto", categoria: CONST.CATEGORIAS_MERCADORIA.PRIMARIO, precoBase: 100, ofertaBase: 125, demandaBase: 95, alpha: 0.8, importadoPct: 8 },
    "energia": { nome: "Energia Elétrica & Combustíveis", categoria: CONST.CATEGORIAS_MERCADORIA.BASE, precoBase: 100, ofertaBase: 104, demandaBase: 100, alpha: 1.2, importadoPct: 14 },
    "aco_cimento": { nome: "Aço, Cimento & Metalurgia", categoria: CONST.CATEGORIAS_MERCADORIA.BASE, precoBase: 100, ofertaBase: 98, demandaBase: 100, alpha: 1.0, importadoPct: 18 },
    "quimicos": { nome: "Fertilizantes & Petroquímica", categoria: CONST.CATEGORIAS_MERCADORIA.BASE, precoBase: 100, ofertaBase: 72, demandaBase: 100, alpha: 1.1, importadoPct: 68 },
    "bens_consumo": { nome: "Bens de Consumo & Serviços", categoria: CONST.CATEGORIAS_MERCADORIA.TRANSFORMACAO, precoBase: 100, ofertaBase: 102, demandaBase: 100, alpha: 0.85, importadoPct: 22 },
    "alta_tech": { nome: "Eletrônicos & Semicondutores", categoria: CONST.CATEGORIAS_MERCADORIA.ALTA_TECH, precoBase: 100, ofertaBase: 55, demandaBase: 100, alpha: 1.15, importadoPct: 78 },
    "material_belico": { nome: "Munição & Equipamento Bélico", categoria: CONST.CATEGORIAS_MERCADORIA.DEFESA, precoBase: 100, ofertaBase: 85, demandaBase: 90, alpha: 0.95, importadoPct: 35 }
  },

  // 3. MÉTODOS DE PRODUÇÃO
  metodosProducao: {
    energia: {
      "hidro_termo": { nome: "Hidrelétrica + Termelétricas", reqTech: null, ofertaMult: 1.0, custoPoluicao: 10, reqQualificacao: 25, desc: "Matriz tradicional vulnerável a estiagens." },
      "solar_eolica": { nome: "Expansão Solar & Eólica", reqTech: "tech_energia_solar", ofertaMult: 1.28, custoPoluicao: 2, reqQualificacao: 40, desc: "+28% oferta de energia limpa." },
      "hidrogenio_verde": { nome: "Hidrogênio Verde & Smart Grid", reqTech: "tech_smart_grid", ofertaMult: 1.55, custoPoluicao: 0, reqQualificacao: 60, desc: "Autossuficiência energética." }
    },
    industria: {
      "manufatura_padrao": { nome: "Manufatura Convencional", reqTech: null, prodMult: 1.0, empregoMult: 1.0, reqQualificacao: 30, desc: "Alta absorção de mão de obra." },
      "automacao_40": { nome: "Indústria 4.0 & Robótica", reqTech: "tech_automacao", prodMult: 1.35, empregoMult: 0.82, reqQualificacao: 55, desc: "+35% produção, reduz vagas braçais." },
      "ia_industrial": { nome: "Fábricas Autônomas com IA", reqTech: "tech_ia", prodMult: 1.70, empregoMult: 0.68, reqQualificacao: 75, desc: "Produtividade máxima." }
    },
    agro: {
      "agro_extensivo": { nome: "Agro Mecanizado Padrão", reqTech: null, prodMult: 1.0, consumoQuimicos: 1.0, reqQualificacao: 20, desc: "Alta dependência de fertilizantes." },
      "agro_precisao": { nome: "Agricultura de Precisão", reqTech: "tech_bioinsumos", prodMult: 1.30, consumoQuimicos: 0.65, reqQualificacao: 45, desc: "+30% safra e -35% dependência externa." }
    }
  },

  // 4. MODIFICADORES DE TERRENO
  terrenos: {
    [CONST.TERRENOS.URBANO]: { custoObra: 1.0, manutencao: 1.0, defesa: 1.25 },
    [CONST.TERRENOS.LITORAL]: { custoObra: 1.1, manutencao: 1.05, defesa: 1.10 },
    [CONST.TERRENOS.CERRADO]: { custoObra: 1.05, manutencao: 1.0, defesa: 1.05 },
    [CONST.TERRENOS.INTERIOR]: { custoObra: 1.05, manutencao: 1.0, defesa: 1.05 },
    [CONST.TERRENOS.VALE]: { custoObra: 1.15, manutencao: 1.1, defesa: 1.20 },
    [CONST.TERRENOS.AGRESTE]: { custoObra: 1.15, manutencao: 1.05, defesa: 1.15 },
    [CONST.TERRENOS.SERTAO]: { custoObra: 1.25, manutencao: 1.15, defesa: 1.20 },
    [CONST.TERRENOS.SAVANA]: { custoObra: 1.25, manutencao: 1.15, defesa: 1.15 },
    [CONST.TERRENOS.SERRA]: { custoObra: 1.45, manutencao: 1.30, defesa: 1.50 },
    [CONST.TERRENOS.PANTANAL]: { custoObra: 1.65, manutencao: 1.45, defesa: 1.55 },
    [CONST.TERRENOS.FLORESTA]: { custoObra: 1.75, manutencao: 1.50, defesa: 1.75 },
    [CONST.TERRENOS.SELVA]: { custoObra: 1.90, manutencao: 1.65, defesa: 1.90 }
  },

  // 5. OS 27 ESTADOS E PROVÍNCIAS ESTRATÉGICAS
  estados: [
    { uf: "AC", nome: "Acre", regiao: "Norte", lealdade: 48, governadorAliado: false, qualificacao: 34, criminalidade: 58, provincias: [
        { id: "AC-01", nome: "Rio Branco", pop: 0.4, terreno: CONST.TERRENOS.FLORESTA, recursos: { borracha: 20, madeira: 10 }, infra: 40, slotsCivis: 1, slotsMilit: 1 },
        { id: "AC-02", nome: "Cruzeiro do Sul", pop: 0.1, terreno: CONST.TERRENOS.FLORESTA, recursos: { madeira: 15 }, infra: 25, slotsCivis: 1, slotsMilit: 0 },
        { id: "AC-03", nome: "Sena Madureira", pop: 0.1, terreno: CONST.TERRENOS.FLORESTA, recursos: { borracha: 10 }, infra: 20, slotsCivis: 0, slotsMilit: 1 }
    ]},
    { uf: "AM", nome: "Amazonas", regiao: "Norte", lealdade: 55, governadorAliado: true, qualificacao: 42, criminalidade: 62, provincias: [
        { id: "AM-01", nome: "Manaus", pop: 2.2, terreno: CONST.TERRENOS.URBANO, recursos: { eletronicos: 50, industria: 30 }, infra: 65, slotsCivis: 3, slotsMilit: 1 },
        { id: "AM-02", nome: "Parintins", pop: 0.2, terreno: CONST.TERRENOS.FLORESTA, recursos: { agricultura: 10, madeira: 20 }, infra: 30, slotsCivis: 1, slotsMilit: 0 },
        { id: "AM-03", nome: "Tefé", pop: 0.1, terreno: CONST.TERRENOS.SELVA, recursos: { madeira: 30, petroleo: 5 }, infra: 25, slotsCivis: 0, slotsMilit: 1 },
        { id: "AM-04", nome: "Itacoatiara", pop: 0.1, terreno: CONST.TERRENOS.FLORESTA, recursos: { soja: 15, madeira: 15 }, infra: 40, slotsCivis: 1, slotsMilit: 0 }
    ]},
    { uf: "RR", nome: "Roraima", regiao: "Norte", lealdade: 45, governadorAliado: false, qualificacao: 38, criminalidade: 54, provincias: [
        { id: "RR-01", nome: "Boa Vista", pop: 0.4, terreno: CONST.TERRENOS.SAVANA, recursos: { agricultura: 15 }, infra: 45, slotsCivis: 1, slotsMilit: 1 },
        { id: "RR-02", nome: "Rorainópolis", pop: 0.1, terreno: CONST.TERRENOS.FLORESTA, recursos: { madeira: 20 }, infra: 20, slotsCivis: 1, slotsMilit: 0 }
    ]},
    { uf: "RO", nome: "Rondônia", regiao: "Norte", lealdade: 44, governadorAliado: false, qualificacao: 40, criminalidade: 52, provincias: [
        { id: "RO-01", nome: "Porto Velho", pop: 0.5, terreno: CONST.TERRENOS.FLORESTA, recursos: { madeira: 25, energia: 45 }, infra: 50, slotsCivis: 2, slotsMilit: 1 },
        { id: "RO-02", nome: "Ji-Paraná", pop: 0.2, terreno: CONST.TERRENOS.FLORESTA, recursos: { cafe: 20, gado: 30 }, infra: 45, slotsCivis: 1, slotsMilit: 0 }
    ]},
    { uf: "PA", nome: "Pará", regiao: "Norte", lealdade: 54, governadorAliado: true, qualificacao: 37, criminalidade: 64, provincias: [
        { id: "PA-01", nome: "Belém", pop: 2.1, terreno: CONST.TERRENOS.URBANO, recursos: { industria: 20, pesca: 15 }, infra: 60, slotsCivis: 3, slotsMilit: 1 },
        { id: "PA-02", nome: "Parauapebas", pop: 0.3, terreno: CONST.TERRENOS.SELVA, recursos: { ferro: 200, ouro: 50, cobre: 40 }, infra: 55, slotsCivis: 2, slotsMilit: 1 },
        { id: "PA-03", nome: "Santarém", pop: 0.3, terreno: CONST.TERRENOS.FLORESTA, recursos: { soja: 60, madeira: 20 }, infra: 40, slotsCivis: 1, slotsMilit: 1 },
        { id: "PA-04", nome: "Marabá", pop: 0.3, terreno: CONST.TERRENOS.FLORESTA, recursos: { ferro: 100, madeira: 30 }, infra: 45, slotsCivis: 2, slotsMilit: 0 }
    ]},
    { uf: "AP", nome: "Amapá", regiao: "Norte", lealdade: 51, governadorAliado: true, qualificacao: 39, criminalidade: 57, provincias: [
        { id: "AP-01", nome: "Macapá", pop: 0.5, terreno: CONST.TERRENOS.FLORESTA, recursos: { pesca: 20, manganes: 30 }, infra: 45, slotsCivis: 1, slotsMilit: 1 },
        { id: "AP-02", nome: "Santana", pop: 0.1, terreno: CONST.TERRENOS.FLORESTA, recursos: { madeira: 15 }, infra: 30, slotsCivis: 1, slotsMilit: 0 }
    ]},
    { uf: "TO", nome: "Tocantins", regiao: "Norte", lealdade: 50, governadorAliado: false, qualificacao: 41, criminalidade: 44, provincias: [
        { id: "TO-01", nome: "Palmas", pop: 0.3, terreno: CONST.TERRENOS.CERRADO, recursos: { soja: 40, gado: 50 }, infra: 60, slotsCivis: 2, slotsMilit: 1 },
        { id: "TO-02", nome: "Araguaína", pop: 0.2, terreno: CONST.TERRENOS.CERRADO, recursos: { gado: 80, agricultura: 20 }, infra: 50, slotsCivis: 1, slotsMilit: 0 }
    ]},
    { uf: "MA", nome: "Maranhão", regiao: "Nordeste", lealdade: 61, governadorAliado: true, qualificacao: 33, criminalidade: 56, provincias: [
        { id: "MA-01", nome: "São Luís", pop: 1.1, terreno: CONST.TERRENOS.URBANO, recursos: { industria: 20, logistica: 45 }, infra: 55, slotsCivis: 2, slotsMilit: 1 },
        { id: "MA-02", nome: "Imperatriz", pop: 0.4, terreno: CONST.TERRENOS.CERRADO, recursos: { soja: 50, madeira: 20 }, infra: 45, slotsCivis: 1, slotsMilit: 0 },
        { id: "MA-03", nome: "Balsas", pop: 0.2, terreno: CONST.TERRENOS.CERRADO, recursos: { soja: 120, algodao: 40 }, infra: 40, slotsCivis: 2, slotsMilit: 0 }
    ]},
    { uf: "PI", nome: "Piauí", regiao: "Nordeste", lealdade: 63, governadorAliado: true, qualificacao: 35, criminalidade: 46, provincias: [
        { id: "PI-01", nome: "Teresina", pop: 0.8, terreno: CONST.TERRENOS.URBANO, recursos: { industria: 10 }, infra: 55, slotsCivis: 2, slotsMilit: 1 },
        { id: "PI-02", nome: "Parnaíba", pop: 0.2, terreno: CONST.TERRENOS.LITORAL, recursos: { pesca: 15, energia: 35 }, infra: 45, slotsCivis: 1, slotsMilit: 0 },
        { id: "PI-03", nome: "Uruçuí", pop: 0.1, terreno: CONST.TERRENOS.CERRADO, recursos: { soja: 80, algodao: 30 }, infra: 30, slotsCivis: 1, slotsMilit: 0 }
    ]},
    { uf: "CE", nome: "Ceará", regiao: "Nordeste", lealdade: 60, governadorAliado: true, qualificacao: 44, criminalidade: 63, provincias: [
        { id: "CE-01", nome: "Fortaleza", pop: 2.7, terreno: CONST.TERRENOS.URBANO, recursos: { turismo: 30, industria: 25 }, infra: 65, slotsCivis: 3, slotsMilit: 1 },
        { id: "CE-02", nome: "Caucaia", pop: 0.5, terreno: CONST.TERRENOS.LITORAL, recursos: { industria: 15 }, infra: 50, slotsCivis: 1, slotsMilit: 0 },
        { id: "CE-03", nome: "Juazeiro do Norte", pop: 0.5, terreno: CONST.TERRENOS.SERTAO, recursos: { agricultura: 10, turismo: 10 }, infra: 45, slotsCivis: 1, slotsMilit: 1 },
        { id: "CE-04", nome: "Pecém", pop: 0.1, terreno: CONST.TERRENOS.LITORAL, recursos: { energia: 50, logistica: 60 }, infra: 60, slotsCivis: 2, slotsMilit: 0 }
    ]},
    { uf: "RN", nome: "Rio Grande do Norte", regiao: "Nordeste", lealdade: 58, governadorAliado: true, qualificacao: 42, criminalidade: 59, provincias: [
        { id: "RN-01", nome: "Natal", pop: 0.8, terreno: CONST.TERRENOS.URBANO, recursos: { turismo: 20 }, infra: 60, slotsCivis: 1, slotsMilit: 1 },
        { id: "RN-02", nome: "Mossoró", pop: 0.3, terreno: CONST.TERRENOS.SERTAO, recursos: { petroleo: 40, sal: 30 }, infra: 50, slotsCivis: 2, slotsMilit: 0 },
        { id: "RN-03", nome: "Areia Branca", pop: 0.1, terreno: CONST.TERRENOS.LITORAL, recursos: { energia: 45 }, infra: 40, slotsCivis: 1, slotsMilit: 0 }
    ]},
    { uf: "PB", nome: "Paraíba", regiao: "Nordeste", lealdade: 59, governadorAliado: true, qualificacao: 41, criminalidade: 48, provincias: [
        { id: "PB-01", nome: "João Pessoa", pop: 0.8, terreno: CONST.TERRENOS.URBANO, recursos: { turismo: 20 }, infra: 60, slotsCivis: 2, slotsMilit: 1 },
        { id: "PB-02", nome: "Campina Grande", pop: 0.4, terreno: CONST.TERRENOS.AGRESTE, recursos: { industria: 20, tecnologia: 15 }, infra: 55, slotsCivis: 1, slotsMilit: 0 },
        { id: "PB-03", nome: "Patos", pop: 0.1, terreno: CONST.TERRENOS.SERTAO, recursos: { agricultura: 10 }, infra: 35, slotsCivis: 1, slotsMilit: 0 }
    ]},
    { uf: "PE", nome: "Pernambuco", regiao: "Nordeste", lealdade: 58, governadorAliado: false, qualificacao: 43, criminalidade: 65, provincias: [
        { id: "PE-01", nome: "Recife", pop: 1.6, terreno: CONST.TERRENOS.URBANO, recursos: { industria: 30, turismo: 20 }, infra: 70, slotsCivis: 3, slotsMilit: 1 },
        { id: "PE-02", nome: "Ipojuca", pop: 0.1, terreno: CONST.TERRENOS.LITORAL, recursos: { petroquimica: 80, logistica: 65 }, infra: 65, slotsCivis: 3, slotsMilit: 0 },
        { id: "PE-03", nome: "Caruaru", pop: 0.3, terreno: CONST.TERRENOS.AGRESTE, recursos: { industria: 20, agricultura: 15 }, infra: 50, slotsCivis: 1, slotsMilit: 1 },
        { id: "PE-04", nome: "Petrolina", pop: 0.3, terreno: CONST.TERRENOS.SERTAO, recursos: { agricultura: 100, frutas: 50 }, infra: 55, slotsCivis: 2, slotsMilit: 0 }
    ]},
    { uf: "AL", nome: "Alagoas", regiao: "Nordeste", lealdade: 56, governadorAliado: true, qualificacao: 35, criminalidade: 57, provincias: [
        { id: "AL-01", nome: "Maceió", pop: 1.0, terreno: CONST.TERRENOS.URBANO, recursos: { turismo: 20, industria: 10 }, infra: 60, slotsCivis: 2, slotsMilit: 1 },
        { id: "AL-02", nome: "Arapiraca", pop: 0.2, terreno: CONST.TERRENOS.AGRESTE, recursos: { fumo: 30, agricultura: 20 }, infra: 45, slotsCivis: 1, slotsMilit: 0 },
        { id: "AL-03", nome: "Marechal Deodoro", pop: 0.1, terreno: CONST.TERRENOS.LITORAL, recursos: { quimica: 40 }, infra: 50, slotsCivis: 1, slotsMilit: 0 }
    ]},
    { uf: "SE", nome: "Sergipe", regiao: "Nordeste", lealdade: 57, governadorAliado: false, qualificacao: 39, criminalidade: 53, provincias: [
        { id: "SE-01", nome: "Aracaju", pop: 0.6, terreno: CONST.TERRENOS.URBANO, recursos: { turismo: 15 }, infra: 60, slotsCivis: 2, slotsMilit: 1 },
        { id: "SE-02", nome: "Nossa Senhora do Socorro", pop: 0.2, terreno: CONST.TERRENOS.LITORAL, recursos: { petroleo: 30, gas: 25 }, infra: 45, slotsCivis: 1, slotsMilit: 0 }
    ]},
    { uf: "BA", nome: "Bahia", regiao: "Nordeste", lealdade: 62, governadorAliado: true, qualificacao: 41, criminalidade: 66, provincias: [
        { id: "BA-01", nome: "Salvador", pop: 2.9, terreno: CONST.TERRENOS.URBANO, recursos: { turismo: 40, industria: 20 }, infra: 70, slotsCivis: 4, slotsMilit: 2 },
        { id: "BA-02", nome: "Camaçari", pop: 0.3, terreno: CONST.TERRENOS.LITORAL, recursos: { petroquimica: 150, industria: 80 }, infra: 75, slotsCivis: 4, slotsMilit: 1 },
        { id: "BA-03", nome: "Feira de Santana", pop: 0.6, terreno: CONST.TERRENOS.AGRESTE, recursos: { industria: 40, logistica: 45 }, infra: 62, slotsCivis: 2, slotsMilit: 1 },
        { id: "BA-04", nome: "Barreiras", pop: 0.2, terreno: CONST.TERRENOS.CERRADO, recursos: { soja: 200, algodao: 100 }, infra: 55, slotsCivis: 2, slotsMilit: 0 },
        { id: "BA-05", nome: "Vitória da Conquista", pop: 0.3, terreno: CONST.TERRENOS.SERTAO, recursos: { cafe: 50, gado: 40 }, infra: 50, slotsCivis: 1, slotsMilit: 0 }
    ]},
    { uf: "MT", nome: "Mato Grosso", regiao: "Centro-Oeste", lealdade: 42, governadorAliado: false, qualificacao: 45, criminalidade: 47, provincias: [
        { id: "MT-01", nome: "Cuiabá", pop: 0.6, terreno: CONST.TERRENOS.CERRADO, recursos: { logistica: 30 }, infra: 60, slotsCivis: 2, slotsMilit: 1 },
        { id: "MT-02", nome: "Sorriso", pop: 0.1, terreno: CONST.TERRENOS.CERRADO, recursos: { soja: 300, milho: 150 }, infra: 65, slotsCivis: 3, slotsMilit: 0 },
        { id: "MT-03", nome: "Rondonópolis", pop: 0.2, terreno: CONST.TERRENOS.CERRADO, recursos: { soja: 200, algodao: 100 }, infra: 60, slotsCivis: 2, slotsMilit: 0 },
        { id: "MT-04", nome: "Sinop", pop: 0.1, terreno: CONST.TERRENOS.FLORESTA, recursos: { madeira: 50, soja: 100 }, infra: 50, slotsCivis: 1, slotsMilit: 0 }
    ]},
    { uf: "MS", nome: "Mato Grosso do Sul", regiao: "Centro-Oeste", lealdade: 45, governadorAliado: false, qualificacao: 47, criminalidade: 45, provincias: [
        { id: "MS-01", nome: "Campo Grande", pop: 0.9, terreno: CONST.TERRENOS.CERRADO, recursos: { agricultura: 20, industria: 10 }, infra: 65, slotsCivis: 2, slotsMilit: 1 },
        { id: "MS-02", nome: "Três Lagoas", pop: 0.1, terreno: CONST.TERRENOS.CERRADO, recursos: { celulose: 150, madeira: 50 }, infra: 60, slotsCivis: 3, slotsMilit: 0 },
        { id: "MS-03", nome: "Dourados", pop: 0.2, terreno: CONST.TERRENOS.CERRADO, recursos: { soja: 100, gado: 80 }, infra: 55, slotsCivis: 2, slotsMilit: 0 },
        { id: "MS-04", nome: "Corumbá", pop: 0.1, terreno: CONST.TERRENOS.PANTANAL, recursos: { minerioFerro: 60, manganes: 40 }, infra: 40, slotsCivis: 1, slotsMilit: 1 }
    ]},
    { uf: "GO", nome: "Goiás", regiao: "Centro-Oeste", lealdade: 46, governadorAliado: false, qualificacao: 48, criminalidade: 46, provincias: [
        { id: "GO-01", nome: "Goiânia", pop: 1.5, terreno: CONST.TERRENOS.CERRADO, recursos: { industria: 30, agricultura: 20 }, infra: 70, slotsCivis: 3, slotsMilit: 1 },
        { id: "GO-02", nome: "Anápolis", pop: 0.4, terreno: CONST.TERRENOS.CERRADO, recursos: { farmaceutica: 100, industria: 50 }, infra: 65, slotsCivis: 3, slotsMilit: 1 },
        { id: "GO-03", nome: "Rio Verde", pop: 0.2, terreno: CONST.TERRENOS.CERRADO, recursos: { soja: 250, milho: 100, gado: 80 }, infra: 60, slotsCivis: 2, slotsMilit: 0 },
        { id: "GO-04", nome: "Catalão", pop: 0.1, terreno: CONST.TERRENOS.CERRADO, recursos: { minerioFerro: 80, fosfato: 50 }, infra: 55, slotsCivis: 1, slotsMilit: 0 }
    ]},
    { uf: "DF", nome: "Distrito Federal", regiao: "Centro-Oeste", lealdade: 49, governadorAliado: false, qualificacao: 68, criminalidade: 42, provincias: [
        { id: "DF-01", nome: "Plano Piloto", pop: 1.5, terreno: CONST.TERRENOS.URBANO, recursos: { burocracia: 100, servicos: 50 }, infra: 90, slotsCivis: 3, slotsMilit: 2 },
        { id: "DF-02", nome: "Taguatinga", pop: 0.6, terreno: CONST.TERRENOS.URBANO, recursos: { servicos: 20 }, infra: 75, slotsCivis: 1, slotsMilit: 0 },
        { id: "DF-03", nome: "Ceilândia", pop: 0.5, terreno: CONST.TERRENOS.URBANO, recursos: { servicos: 15 }, infra: 65, slotsCivis: 1, slotsMilit: 0 }
    ]},
    { uf: "MG", nome: "Minas Gerais", regiao: "Sudeste", lealdade: 51, governadorAliado: false, qualificacao: 52, criminalidade: 43, provincias: [
        { id: "MG-01", nome: "Belo Horizonte", pop: 2.5, terreno: CONST.TERRENOS.URBANO, recursos: { industria: 50, servicos: 40 }, infra: 75, slotsCivis: 4, slotsMilit: 2 },
        { id: "MG-02", nome: "Betim", pop: 0.4, terreno: CONST.TERRENOS.URBANO, recursos: { automotiva: 150, industria: 80 }, infra: 80, slotsCivis: 4, slotsMilit: 1 },
        { id: "MG-03", nome: "Uberlândia", pop: 0.7, terreno: CONST.TERRENOS.CERRADO, recursos: { logistica: 50, agricultura: 30 }, infra: 70, slotsCivis: 2, slotsMilit: 1 },
        { id: "MG-04", nome: "Itabira", pop: 0.1, terreno: CONST.TERRENOS.SERRA, recursos: { minerioFerro: 300, ouro: 20 }, infra: 60, slotsCivis: 2, slotsMilit: 0 },
        { id: "MG-05", nome: "Juiz de Fora", pop: 0.6, terreno: CONST.TERRENOS.SERRA, recursos: { industria: 30 }, infra: 65, slotsCivis: 2, slotsMilit: 1 }
    ]},
    { uf: "ES", nome: "Espírito Santo", regiao: "Sudeste", lealdade: 50, governadorAliado: true, qualificacao: 51, criminalidade: 49, provincias: [
        { id: "ES-01", nome: "Vitória", pop: 0.4, terreno: CONST.TERRENOS.LITORAL, recursos: { logistica: 80, petroleo: 40 }, infra: 75, slotsCivis: 2, slotsMilit: 1 },
        { id: "ES-02", nome: "Serra", pop: 0.5, terreno: CONST.TERRENOS.LITORAL, recursos: { industria: 35 }, infra: 70, slotsCivis: 2, slotsMilit: 0 },
        { id: "ES-03", nome: "Anchieta", pop: 0.1, terreno: CONST.TERRENOS.LITORAL, recursos: { minerioFerro: 100, logistica: 50 }, infra: 65, slotsCivis: 2, slotsMilit: 0 },
        { id: "ES-04", nome: "Linhares", pop: 0.2, terreno: CONST.TERRENOS.LITORAL, recursos: { petroleo: 60, agricultura: 20 }, infra: 55, slotsCivis: 1, slotsMilit: 0 }
    ]},
    { uf: "RJ", nome: "Rio de Janeiro", regiao: "Sudeste", lealdade: 45, governadorAliado: false, qualificacao: 56, criminalidade: 72, provincias: [
        { id: "RJ-01", nome: "Rio de Janeiro", pop: 6.7, terreno: CONST.TERRENOS.URBANO, recursos: { turismo: 60, servicos: 80 }, infra: 80, slotsCivis: 4, slotsMilit: 3 },
        { id: "RJ-02", nome: "Niterói", pop: 0.5, terreno: CONST.TERRENOS.URBANO, recursos: { servicos: 30 }, infra: 80, slotsCivis: 1, slotsMilit: 1 },
        { id: "RJ-03", nome: "Duque de Caxias", pop: 0.9, terreno: CONST.TERRENOS.URBANO, recursos: { petroquimica: 100, industria: 40 }, infra: 60, slotsCivis: 3, slotsMilit: 1 },
        { id: "RJ-04", nome: "Macaé", pop: 0.2, terreno: CONST.TERRENOS.LITORAL, recursos: { petroleo: 400, gas: 200 }, infra: 70, slotsCivis: 3, slotsMilit: 0 },
        { id: "RJ-05", nome: "Resende", pop: 0.1, terreno: CONST.TERRENOS.SERRA, recursos: { automotiva: 50, militar: 60 }, infra: 65, slotsCivis: 2, slotsMilit: 2 }
    ]},
    { uf: "SP", nome: "São Paulo", regiao: "Sudeste", lealdade: 48, governadorAliado: false, qualificacao: 64, criminalidade: 44, provincias: [
        { id: "SP-01", nome: "São Paulo (Capital)", pop: 12.3, terreno: CONST.TERRENOS.URBANO, recursos: { financeiro: 200, servicos: 150, industria: 100 }, infra: 90, slotsCivis: 6, slotsMilit: 3 },
        { id: "SP-02", nome: "Campinas", pop: 1.2, terreno: CONST.TERRENOS.URBANO, recursos: { tecnologia: 120, industria: 80 }, infra: 85, slotsCivis: 4, slotsMilit: 1 },
        { id: "SP-03", nome: "Santos", pop: 0.4, terreno: CONST.TERRENOS.LITORAL, recursos: { logistica: 160, portos: 120 }, infra: 85, slotsCivis: 3, slotsMilit: 1 },
        { id: "SP-04", nome: "São José dos Campos", pop: 0.7, terreno: CONST.TERRENOS.VALE, recursos: { aeroespacial: 150, tecnologia: 100 }, infra: 80, slotsCivis: 4, slotsMilit: 2 },
        { id: "SP-05", nome: "Ribeirão Preto", pop: 0.7, terreno: CONST.TERRENOS.INTERIOR, recursos: { agricultura: 100, industria: 50 }, infra: 75, slotsCivis: 3, slotsMilit: 1 },
        { id: "SP-06", nome: "Sorocaba", pop: 0.7, terreno: CONST.TERRENOS.INTERIOR, recursos: { industria: 80 }, infra: 75, slotsCivis: 3, slotsMilit: 0 }
    ]},
    { uf: "PR", nome: "Paraná", regiao: "Sul", lealdade: 44, governadorAliado: false, qualificacao: 57, criminalidade: 41, provincias: [
        { id: "PR-01", nome: "Curitiba", pop: 1.9, terreno: CONST.TERRENOS.URBANO, recursos: { industria: 60, servicos: 40 }, infra: 80, slotsCivis: 4, slotsMilit: 1 },
        { id: "PR-02", nome: "Londrina", pop: 0.6, terreno: CONST.TERRENOS.INTERIOR, recursos: { agricultura: 50, industria: 30 }, infra: 70, slotsCivis: 2, slotsMilit: 0 },
        { id: "PR-03", nome: "Maringá", pop: 0.4, terreno: CONST.TERRENOS.INTERIOR, recursos: { agroindustria: 80 }, infra: 70, slotsCivis: 2, slotsMilit: 0 },
        { id: "PR-04", nome: "Foz do Iguaçu", pop: 0.2, terreno: CONST.TERRENOS.INTERIOR, recursos: { energia: 220, turismo: 50 }, infra: 75, slotsCivis: 2, slotsMilit: 1 },
        { id: "PR-05", nome: "Ponta Grossa", pop: 0.3, terreno: CONST.TERRENOS.INTERIOR, recursos: { madeira: 60, industria: 30 }, infra: 65, slotsCivis: 2, slotsMilit: 0 }
    ]},
    { uf: "SC", nome: "Santa Catarina", regiao: "Sul", lealdade: 41, governadorAliado: false, qualificacao: 60, criminalidade: 34, provincias: [
        { id: "SC-01", nome: "Florianópolis", pop: 0.5, terreno: CONST.TERRENOS.LITORAL, recursos: { tecnologia: 55, turismo: 30 }, infra: 80, slotsCivis: 2, slotsMilit: 1 },
        { id: "SC-02", nome: "Joinville", pop: 0.6, terreno: CONST.TERRENOS.LITORAL, recursos: { industria: 100, metalurgia: 60 }, infra: 75, slotsCivis: 3, slotsMilit: 1 },
        { id: "SC-03", nome: "Blumenau", pop: 0.4, terreno: CONST.TERRENOS.VALE, recursos: { textil: 80, tecnologia: 30 }, infra: 75, slotsCivis: 2, slotsMilit: 0 },
        { id: "SC-04", nome: "Chapecó", pop: 0.2, terreno: CONST.TERRENOS.INTERIOR, recursos: { agroindustria: 150, gado: 80 }, infra: 65, slotsCivis: 2, slotsMilit: 0 },
        { id: "SC-05", nome: "Itajaí", pop: 0.3, terreno: CONST.TERRENOS.LITORAL, recursos: { portos: 110, pesca: 40 }, infra: 70, slotsCivis: 2, slotsMilit: 0 }
    ]},
    { uf: "RS", nome: "Rio Grande do Sul", regiao: "Sul", lealdade: 40, governadorAliado: false, qualificacao: 58, criminalidade: 45, provincias: [
        { id: "RS-01", nome: "Porto Alegre", pop: 1.5, terreno: CONST.TERRENOS.URBANO, recursos: { industria: 40, servicos: 30 }, infra: 80, slotsCivis: 3, slotsMilit: 1 },
        { id: "RS-02", nome: "Caxias do Sul", pop: 0.5, terreno: CONST.TERRENOS.SERRA, recursos: { industria: 80, metalurgia: 50 }, infra: 75, slotsCivis: 3, slotsMilit: 0 },
        { id: "RS-03", nome: "Pelotas", pop: 0.3, terreno: CONST.TERRENOS.LITORAL, recursos: { agricultura: 40, industria: 20 }, infra: 65, slotsCivis: 2, slotsMilit: 1 },
        { id: "RS-04", nome: "Rio Grande", pop: 0.2, terreno: CONST.TERRENOS.LITORAL, recursos: { portos: 90, pesca: 50 }, infra: 70, slotsCivis: 2, slotsMilit: 1 },
        { id: "RS-05", nome: "Passo Fundo", pop: 0.2, terreno: CONST.TERRENOS.INTERIOR, recursos: { agricultura: 100, soja: 80 }, infra: 60, slotsCivis: 1, slotsMilit: 0 }
    ]}
  ],

  // 6. ESTRATIFICAÇÃO SOCIAL
  populacao: {
    "burguesia": { nome: "Burguesia & Agroexportadores", popNacional: 3, rendaBase: 52000, qualificacao: "Superior", satisfacao: 50, radicalizacao: 8, grupoInteresse: "Mercado & FPA", demanda: "Juros baixos, segurança jurídica e menos impostos" },
    "classe_media": { nome: "Classe Média Técnica & Serviços", popNacional: 25, rendaBase: 6200, qualificacao: "Médio/Superior", satisfacao: 48, radicalizacao: 12, grupoInteresse: "Setor de Serviços", demanda: "Inflação controlada, saúde/educação e segurança" },
    "operarios": { nome: "Operariado Industrial", popNacional: 20, rendaBase: 2600, qualificacao: "Médio/Técnico", satisfacao: 46, radicalizacao: 16, grupoInteresse: "Sindicatos Urbanos", demanda: "Emprego industrial, salário real e direitos" },
    "ruralistas": { nome: "Trabalhadores Rurais & Familiares", popNacional: 17, rendaBase: 1900, qualificacao: "Básico", satisfacao: 45, radicalizacao: 14, grupoInteresse: "Movimentos Rurais", demanda: "Crédito agrícola, estradas vicinais e assistência" },
    "servidores": { nome: "Funcionalismo Público", popNacional: 10, rendaBase: 5800, qualificacao: "Superior", satisfacao: 52, radicalizacao: 10, grupoInteresse: "Entidades de Classe", demanda: "Reajuste acima do IPCA e estabilidade" },
    "informais": { nome: "Base Popular & Informais", popNacional: 24, rendaBase: 1100, qualificacao: "Básico", satisfacao: 47, radicalizacao: 18, grupoInteresse: "Movimentos Sociais", demanda: "Cesta básica barata, transporte e programas sociais" },
    "militares": { nome: "Forças Armadas & Segurança", popNacional: 1, rendaBase: 8200, qualificacao: "Técnico/Superior", satisfacao: 56, radicalizacao: 5, grupoInteresse: "Alto Comando", demanda: "Orçamento de defesa, reaparelhamento e soberania" }
  },

  // 7. CONGRESSO NACIONAL
  congresso: {
    deputados: 513, senadores: 81,
    bancadas: {
      "centrao": { nome: "Bloco do Centro (Centrão)", deputados: 165, senadores: 22, ideologiaEcon: 0.2, ideologiaSoc: 0.3, pragmatismo: 0.92, gruposLigados: ["burguesia", "servidores"] },
      "agro": { nome: "Frente Parlamentar da Agropecuária", deputados: 110, senadores: 21, ideologiaEcon: 1.4, ideologiaSoc: 1.0, pragmatismo: 0.72, gruposLigados: ["burguesia", "ruralistas"] },
      "esquerda": { nome: "Federação Progressista & Sindicatos", deputados: 92, senadores: 13, ideologiaEcon: -1.5, ideologiaSoc: -1.2, pragmatismo: 0.42, gruposLigados: ["operarios", "informais", "servidores"] },
      "evangelica": { nome: "Frente Parlamentar Evangélica", deputados: 82, senadores: 14, ideologiaEcon: 0.4, ideologiaSoc: 1.8, pragmatismo: 0.58, gruposLigados: ["classe_media", "informais"] },
      "bala": { nome: "Bancada da Segurança & Defesa", deputados: 36, senadores: 5, ideologiaEcon: 0.7, ideologiaSoc: 1.5, pragmatismo: 0.50, gruposLigados: ["militares", "classe_media"] },
      "mercado": { nome: "Frente Liberal & Mercado", deputados: 28, senadores: 6, ideologiaEcon: 2.0, ideologiaSoc: 0.1, pragmatismo: 0.38, gruposLigados: ["burguesia", "classe_media"] }
    }
  },

  // 8. GABINETE MINISTERIAL
  ministerios: ["fazenda", "casa_civil", "infra", "defesa"],
  candidatosMinistros: {
    "faz_tec": { pasta: "fazenda", nome: "Dr. Henrique Meirelles Jr.", perfil: "Técnico Fiscal", competencia: 88, lealdade: 75, votosBonus: 2, riscoEscandalo: 5, desc: "+15% eficiência arrecadatória e -30 pts no Risco-País." },
    "faz_des": { pasta: "fazenda", nome: "Prof. Celso Furtado Neto", perfil: "Desenvolvimentista", competencia: 82, lealdade: 85, votosBonus: 6, riscoEscandalo: 8, desc: "+20% impacto das obras no PIB, mas eleva pressão inflacionária." },
    "cc_pol": { pasta: "casa_civil", nome: "Dep. Arthur Lyra Neto", perfil: "Articulador do Centrão", competencia: 52, lealdade: 60, votosBonus: 18, riscoEscandalo: 32, desc: "+18 votos base no Congresso, mas eleva risco de escândalo." },
    "cc_tec": { pasta: "casa_civil", nome: "Dra. Marina Silva Costa", perfil: "Gestora Institucional", competencia: 85, lealdade: 90, votosBonus: 4, riscoEscandalo: 4, desc: "Alta eficiência administrativa e blindagem ética." },
    "inf_tec": { pasta: "infra", nome: "Eng. Tarcísio Freitas Jr.", perfil: "Engenheiro de Logística", competencia: 90, lealdade: 78, votosBonus: 5, riscoEscandalo: 6, desc: "-20% custo e tempo de obras." },
    "inf_pol": { pasta: "infra", nome: "Sen. Renan Calheiros Jr.", perfil: "Indicação Partidária", competencia: 48, lealdade: 65, votosBonus: 14, riscoEscandalo: 28, desc: "+14 votos no Senado, mas obras custam 15% mais caro." },
    "def_mil": { pasta: "defesa", nome: "Gen. Santos Cruz Jr.", perfil: "Estrategista Militar", competencia: 86, lealdade: 88, votosBonus: 4, riscoEscandalo: 3, desc: "+15% prontidão das Forças Armadas." },
    "def_civ": { pasta: "defesa", nome: "Min. Nelson Jobim Jr.", perfil: "Civil Integrador", competencia: 80, lealdade: 82, votosBonus: 9, riscoEscandalo: 7, desc: "+9 votos no Congresso e reduz custo da indústria bélica." }
  },

  // 9. LEIS E REFORMAS
  leis: {
    "lei_arcabouco": { nome: "Novo Regime Fiscal & Controle de Dívida", tipo: "Complementar", quorum: 0.51, custoCP: 25, eixoEcon: 1.0, eixoSoc: 0.0, impactoGrupos: { burguesia: 14, servidores: -10, informais: -6 }, desc: "Limita gasto público e derruba o Risco-País.", efeito: { reducaoGasto: 0.08, riscoDelta: -35 } },
    "lei_reforma_tributaria": { nome: "Simplificação Tributária & Desoneração Industrial", tipo: "PEC", quorum: 0.60, custoCP: 40, eixoEcon: 0.8, eixoSoc: 0.0, impactoGrupos: { burguesia: 12, operarios: 10, classe_media: 8 }, desc: "Aumenta eficiência industrial.", efeito: { bonusProdIndustria: 0.12 } },
    "lei_valorizacao_salario": { nome: "Política de Valorização do Salário Mínimo", tipo: "Ordinária", quorum: 0.50, custoCP: 20, eixoEcon: -1.2, eixoSoc: -0.5, impactoGrupos: { informais: 18, operarios: 15, burguesia: -14 }, desc: "Eleva padrão de vida da base, pressiona inflação.", efeito: { inflacaoDelta: 0.4, gastoSocial: 6 } },
    "lei_reforma_trabalhista": { nome: "Modernização Trabalhista & Flexibilização", tipo: "Ordinária", quorum: 0.50, custoCP: 25, eixoEcon: 1.5, eixoSoc: 0.5, impactoGrupos: { burguesia: 16, operarios: -18, classe_media: 5 }, desc: "Reduz desemprego estrutural.", efeito: { desempregoDelta: -1.2 } },
    "lei_seguranca_fronteiras": { nome: "Lei de Soberania Nacional & Combate ao Crime", tipo: "Complementar", quorum: 0.51, custoCP: 25, eixoEcon: 0.3, eixoSoc: 1.3, impactoGrupos: { militares: 16, classe_media: 12, informais: -4 }, desc: "Reduz criminalidade nas fronteiras.", efeito: { reducaoCrime: 12 } },
    "lei_educacao_tecnica": { nome: "Plano Nacional de Ensino Técnico & Engenharias", tipo: "Ordinária", quorum: 0.50, custoCP: 20, eixoEcon: -0.4, eixoSoc: -0.6, impactoGrupos: { classe_media: 12, operarios: 10, servidores: 8 }, desc: "Acelera qualificação profissional.", efeito: { bonusQualificacao: 8 } }
  },

  // 10. FOCOS NACIONAIS
  focosNacionais: {
    "foco_industria_base": { nome: "Reindustrialização & Siderurgia", ramo: "Economia", custoCP: 35, tempo: 3, req: [], desc: "Expande produção de aço e bens industriais.", efeito: { ofertaAco: 25, satisfacao: { operarios: 8 } } },
    "foco_ferrovias": { nome: "Corredores Ferroviários Norte-Sul", ramo: "Infraestrutura", custoCP: 45, tempo: 4, req: ["foco_industria_base"], desc: "Eleva infraestrutura no interior.", efeito: { bonusInfraGeral: 8 } },
    "foco_autossuf_fertilizantes": { nome: "Plano Nacional de Fertilizantes", ramo: "Economia", custoCP: 40, tempo: 3, req: [], desc: "Reduz dependência externa.", efeito: { ofertaQuimicos: 28, satisfacao: { ruralistas: 12, burguesia: 8 } } },
    "foco_sus_educacao": { nome: "Pacto pela Educação & Saúde Básica", ramo: "Social", custoCP: 35, tempo: 3, req: [], desc: "Eleva qualificação média.", efeito: { bonusQualificacao: 6, satisfacao: { informais: 14, classe_media: 8 } } },
    "foco_sisfron": { nome: "SISFRON & Vigilância Amazônica", ramo: "Defesa", custoCP: 40, tempo: 3, req: [], desc: "Blinda fronteiras norte/oeste.", efeito: { prontidaoDelta: 12, reducaoCrime: 8, satisfacao: { militares: 12 } } },
    "foco_submarino_nuclear": { nome: "PROSUB & Soberania Nuclear", ramo: "Defesa", custoCP: 60, tempo: 5, req: ["foco_sisfron", "foco_industria_base"], desc: "Consolida dissuasão naval.", efeito: { prontidaoDelta: 25, poderNaval: 30, satisfacao: { militares: 18 } } }
  },

  // 11. ÁRVORE TECNOLÓGICA
  tecnologias: {
    "tech_energia_solar": { nome: "Geração Solar & Eólica Distribuída", categoria: "Energia", custo: 120, liberaMetodo: "solar_eolica", desc: "Desbloqueia Expansão Solar." },
    "tech_smart_grid": { nome: "Smart Grid & Hidrogênio Verde", categoria: "Energia", custo: 260, liberaMetodo: "hidrogenio_verde", desc: "Desbloqueia Hidrogênio Verde." },
    "tech_automacao": { nome: "Automação Industrial & Robótica", categoria: "Indústria", custo: 150, liberaMetodo: "automacao_40", desc: "Desbloqueia Indústria 4.0." },
    "tech_ia": { nome: "Semicondutores & IA Industrial", categoria: "Indústria", custo: 320, liberaMetodo: "ia_industrial", desc: "Desbloqueia Fábricas Autônomas." },
    "tech_bioinsumos": { nome: "Biotecnologia & Bioinsumos", categoria: "Agro", custo: 140, liberaMetodo: "agro_precisao", desc: "Desbloqueia Agricultura de Precisão." },
    "tech_drones_ciber": { nome: "Enxames de Drones & Guerra Eletrônica", categoria: "Defesa", custo: 200, liberaMetodo: null, desc: "+20 prontidão bélica." }
  },

  // 12. DEFESA E GEOPOLÍTICA
  defesaInicial: {
    estoqueMunicao: 75, estoqueCombustivel: 82, prontidaoGeral: 62, doutrinaAtiva: "selva",
    forcas: {
      "exercito": { nome: "Exército Brasileiro", efetivo: "215 mil", prontidao: 64, equipamento: 60 },
      "marinha": { nome: "Marinha do Brasil", efetivo: "85 mil", prontidao: 58, equipamento: 55 },
      "aeronautica": { nome: "Força Aérea Brasileira", efetivo: "72 mil", prontidao: 65, equipamento: 63 }
    },
    doutrinas: {
      "selva": { nome: "Guerra Assimétrica & Selva", desc: "+35% defesa na Amazônia/Pantanal e -25% consumo de combustível." },
      "azul": { nome: "Projeção Naval & Amazônia Azul", desc: "Protege rotas de exportação e pré-sal." },
      "ciber": { nome: "Drones, Radares & Guerra Eletrônica", desc: "+25% eficácia contra crime organizado." }
    },
    teatros: {
      "norte": { nome: "Teatro Amazônia & Arco Norte", postura: "Patrulha de Fronteira", tensao: 32 },
      "atlantico": { nome: "Amazônia Azul & Pré-Sal", postura: "Escolta Marítima", tensao: 18 },
      "sul_oeste": { nome: "Fronteira Oeste & Cone Sul", postura: "Vigilância Padrão", tensao: 22 },
      "urbano": { nome: "Garantia da Lei e da Ordem (GLO)", postura: "Apoio Inteligência", tensao: 45 }
    }
  },

  paises: {
    "brics": { nome: "China & Bloco BRICS+", relacao: 66, forcaEconomica: 95, ideologia: "Pragmatismo Estatal", dependencia: "Semicondutores & Fertilizantes", saldoComercial: "+US$ 38 bi" },
    "eua": { nome: "Estados Unidos", relacao: 56, forcaEconomica: 100, ideologia: "Liberal-Democracia", dependencia: "Tecnologia & Defesa", saldoComercial: "-US$ 4 bi" },
    "ue": { nome: "União Europeia", relacao: 58, forcaEconomica: 85, ideologia: "Social-Mercado", dependencia: "Maquinário & Químicos", saldoComercial: "+US$ 9 bi" },
    "mercosul": { nome: "MERCOSUL (Argentina/Vizinhos)", relacao: 64, forcaEconomica: 42, ideologia: "Integração Regional", dependencia: "Manufaturados & Trigo", saldoComercial: "+US$ 11 bi" },
    "russia": { nome: "Federação Russa", relacao: 50, forcaEconomica: 55, ideologia: "Nacionalismo Estatal", dependencia: "Fertilizantes & Diesel", saldoComercial: "-US$ 6 bi" }
  },

  operacoesAbin: {
    "abin_fronteira": { nome: "Operação Escudo Amazônico", custoCaixa: 4, custoCP: 10, duracao: 3, desc: "Reduz contrabando e criminalidade no Norte." },
    "abin_ciber": { nome: "Blindagem Cibernética Nacional", custoCaixa: 5, custoCP: 12, duracao: 4, desc: "Protege sistema elétrico e financeiro." },
    "abin_contra": { nome: "Contraespionagem & Soberania", custoCaixa: 4, custoCP: 15, duracao: 3, desc: "Neutraliza interferência estrangeira." },
    "abin_sul": { nome: "Inteligência Estratégica Sul-Americana", custoCaixa: 6, custoCP: 15, duracao: 4, desc: "+12 relação com MERCOSUL." }
  },

  // 13. EVENTOS
  eventos: {
    "greve_caminhoneiros": {
      titulo: "Paralisação Nacional dos Caminhoneiros",
      desc: "A alta nos combustíveis levou a bloqueios nas BRs. O abastecimento começa a cair.",
      opcoes: [
        { texto: "Subsidiar diesel e abrir linha de crédito (Caixa -R$ 18 bi)", efeito: { tesouro: -18, satisfacao: { classe_media: 8, informais: 8 }, inflacao: -0.3 } },
        { texto: "Negociar tabela de frete com o Congresso (CP -20)", efeito: { capitalPolitico: -20, satisfacao: { burguesia: -6, ruralistas: 6 } } },
        { texto: "Acionar GLO e desobstruir rodovias à força", efeito: { satisfacao: { militares: 10, operarios: -14, informais: -8 } } }
      ]
    },
    "crise_energetica": {
      titulo: "Alerta Vermelho nos Reservatórios",
      desc: "Estiagem prolongada reduziu o nível das hidrelétricas. Risco de racionamento.",
      opcoes: [
        { texto: "Acionar parque termelétrico máximo (Caixa -R$ 15 bi)", efeito: { tesouro: -15, inflacao: 0.6 } },
        { texto: "Programa emergencial de redução de consumo", efeito: { pibMult: 0.99, satisfacao: { classe_media: -9, burguesia: -8 } } }
      ]
    }
  }
};

// =====================================================================
// ENGINE HELPERS (Indexação O(1) e Blindagem)
// =====================================================================

const PROVINCIAS_INDEX = {};
DADOS_BRASIL.estados.forEach(estado => {
  estado.provincias.forEach(prov => {
    PROVINCIAS_INDEX[prov.id] = { ...prov, uf: estado.uf, regiao: estado.regiao };
  });
});

// Blindagem contra alterações no console (F12)
Object.freeze(DADOS_BRASIL);
Object.freeze(PROVINCIAS_INDEX);

// Exporta para o escopo global
window.SOBERANIA_DB = { DADOS_BRASIL, PROVINCIAS_INDEX, CONST };
