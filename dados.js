// =====================================================================
// SOBERANIA 2026 — BANCO DE DADOS MESTRE
// Fusão: HoI4 + Victoria 3 + Age of History 3 + Planalto
// =====================================================================

window.DADOS_BRASIL = {

  // 1. MACROECONOMIA E ORÇAMENTO INICIAL (JANEIRO DE 2026)
  economiaInicial: {
    tesouroNacional: 150.0,       // R$ Bilhões em caixa
    dividaPublica: 5800.0,        // R$ Bilhões
    pib: 7600.0,                  // R$ Bilhões anuais
    inflacao: 4.5,                // IPCA % a.a.
    selic: 11.25,                 // % a.a.
    desemprego: 7.8,              // %
    cambio: 5.50,                 // R$ por US$
    riscoPais: 250,               // Pontos-base (EMBI+)
    reservasInternacionais: 355.0,// US$ Bilhões
    impostoConsumo: 26,           // %
    impostoRenda: 22,             // %
    impostoCorporativo: 25,       // %
    tarifaImportacao: 12,         // %
    orcamento: {
      saude: 18.0,
      educacao: 15.0,
      infraestrutura: 8.5,
      defesa: 9.5,
      seguranca: 5.5,
      ciencia: 4.0,
      social: 42.0
    }
  },

  // 2. CADEIAS PRODUTIVAS E MERCADORIAS (P = P_base * (D/O)^alpha)
  mercadorias: [
    { id: "alimentos", nome: "Alimentos & Grãos", categoria: "Primário", precoBase: 100, ofertaBase: 130, demandaBase: 100, alpha: 0.9, importadoPct: 5 },
    { id: "minerio_petroleo", nome: "Minério & Petróleo Bruto", categoria: "Primário", precoBase: 100, ofertaBase: 125, demandaBase: 95, alpha: 0.8, importadoPct: 8 },
    { id: "energia", nome: "Energia Elétrica & Combustíveis", categoria: "Base", precoBase: 100, ofertaBase: 104, demandaBase: 100, alpha: 1.2, importadoPct: 14 },
    { id: "aco_cimento", nome: "Aço, Cimento & Metalurgia", categoria: "Base", precoBase: 100, ofertaBase: 98, demandaBase: 100, alpha: 1.0, importadoPct: 18 },
    { id: "quimicos", nome: "Fertilizantes & Petroquímica", categoria: "Base", precoBase: 100, ofertaBase: 72, demandaBase: 100, alpha: 1.1, importadoPct: 68 },
    { id: "bens_consumo", nome: "Bens de Consumo & Serviços", categoria: "Transformação", precoBase: 100, ofertaBase: 102, demandaBase: 100, alpha: 0.85, importadoPct: 22 },
    { id: "alta_tech", nome: "Eletrônicos & Semicondutores", categoria: "Alta Tecnologia", precoBase: 100, ofertaBase: 55, demandaBase: 100, alpha: 1.15, importadoPct: 78 },
    { id: "material_belico", nome: "Munição & Equipamento Bélico", categoria: "Defesa", precoBase: 100, ofertaBase: 85, demandaBase: 90, alpha: 0.95, importadoPct: 35 }
  ],

  // 3. MÉTODOS DE PRODUÇÃO (TROCA DE MATRIZ ESTILO VICTORIA 3)
  metodosProducao: {
    energia: [
      { id: "hidro_termo", nome: "Hidrelétrica + Termelétricas", reqTech: null, ofertaMult: 1.0, custoPoluicao: 10, reqQualificacao: 25, desc: "Matriz tradicional vulnerável a estiagens." },
      { id: "solar_eolica", nome: "Expansão Solar & Eólica", reqTech: "tech_energia_solar", ofertaMult: 1.28, custoPoluicao: 2, reqQualificacao: 40, desc: "+28% oferta de energia limpa e menor custo operacional." },
      { id: "hidrogenio_verde", nome: "Hidrogênio Verde & Smart Grid", reqTech: "tech_smart_grid", ofertaMult: 1.55, custoPoluicao: 0, reqQualificacao: 60, desc: "Autossuficiência energética e exportação limpa." }
    ],
    industria: [
      { id: "manufatura_padrao", nome: "Manufatura Convencional", reqTech: null, prodMult: 1.0, empregoMult: 1.0, reqQualificacao: 30, desc: "Alta absorção de mão de obra operacional." },
      { id: "automacao_40", nome: "Indústria 4.0 & Robótica", reqTech: "tech_automacao", prodMult: 1.35, empregoMult: 0.82, reqQualificacao: 55, desc: "+35% produção industrial, mas exige técnicos e reduz vagas braçais." },
      { id: "ia_industrial", nome: "Fábricas Autônomas com IA", reqTech: "tech_ia", prodMult: 1.70, empregoMult: 0.68, reqQualificacao: 75, desc: "Produtividade máxima; exige alto nível educacional." }
    ],
    agro: [
      { id: "agro_extensivo", nome: "Agro Mecanizado Padrão", reqTech: null, prodMult: 1.0, consumoQuimicos: 1.0, reqQualificacao: 20, desc: "Alta dependência de fertilizantes importados." },
      { id: "agro_precisao", nome: "Agricultura de Precisão & Bioinsumos", reqTech: "tech_bioinsumos", prodMult: 1.30, consumoQuimicos: 0.65, reqQualificacao: 45, desc: "+30% safra e reduz em 35% a dependência de fertilizantes." }
    ]
  },

  // 4. MODIFICADORES DE TERRENO E BIOMA (TOPOLOGIA FÍSICA)
  terrenos: {
    Urbano:   { custoObra: 1.0, manutencao: 1.0, defesa: 1.25 },
    Litoral:  { custoObra: 1.1, manutencao: 1.05, defesa: 1.10 },
    Cerrado:  { custoObra: 1.05, manutencao: 1.0, defesa: 1.05 },
    Interior: { custoObra: 1.05, manutencao: 1.0, defesa: 1.05 },
    Vale:     { custoObra: 1.15, manutencao: 1.1, defesa: 1.20 },
    Agreste:  { custoObra: 1.15, manutencao: 1.05, defesa: 1.15 },
    Sertao:   { custoObra: 1.25, manutencao: 1.15, defesa: 1.20 },
    Savana:   { custoObra: 1.25, manutencao: 1.15, defesa: 1.15 },
    Serra:    { custoObra: 1.45, manutencao: 1.30, defesa: 1.50 },
    Pantanal: { custoObra: 1.65, manutencao: 1.45, defesa: 1.55 },
    Floresta: { custoObra: 1.75, manutencao: 1.50, defesa: 1.75 },
    Selva:    { custoObra: 1.90, manutencao: 1.65, defesa: 1.90 }
  },

  // 5. OS 27 ESTADOS E PROVÍNCIAS ESTRATÉGICAS
  estados: [
    {
      uf: "AC", nome: "Acre", regiao: "Norte", lealdade: 48, governadorAliado: false, qualificacao: 34, criminalidade: 58,
      provincias: [
        { id: "AC-01", nome: "Rio Branco", pop: 0.4, terreno: "Floresta", recursos: { borracha: 20, madeira: 10 }, infra: 40, slotsCivis: 1, slotsMilit: 1 },
        { id: "AC-02", nome: "Cruzeiro do Sul", pop: 0.1, terreno: "Floresta", recursos: { madeira: 15 }, infra: 25, slotsCivis: 1, slotsMilit: 0 },
        { id: "AC-03", nome: "Sena Madureira", pop: 0.1, terreno: "Floresta", recursos: { borracha: 10 }, infra: 20, slotsCivis: 0, slotsMilit: 1 }
      ]
    },
    {
      uf: "AM", nome: "Amazonas", regiao: "Norte", lealdade: 55, governadorAliado: true, qualificacao: 42, criminalidade: 62,
      provincias: [
        { id: "AM-01", nome: "Manaus", pop: 2.2, terreno: "Urbano", recursos: { eletronicos: 50, industria: 30 }, infra: 65, slotsCivis: 3, slotsMilit: 1 },
        { id: "AM-02", nome: "Parintins", pop: 0.2, terreno: "Floresta", recursos: { agricultura: 10, madeira: 20 }, infra: 30, slotsCivis: 1, slotsMilit: 0 },
        { id: "AM-03", nome: "Tefé", pop: 0.1, terreno: "Selva", recursos: { madeira: 30, petroleo: 5 }, infra: 25, slotsCivis: 0, slotsMilit: 1 },
        { id: "AM-04", nome: "Itacoatiara", pop: 0.1, terreno: "Floresta", recursos: { soja: 15, madeira: 15 }, infra: 40, slotsCivis: 1, slotsMilit: 0 }
      ]
    },
    {
      uf: "RR", nome: "Roraima", regiao: "Norte", lealdade: 45, governadorAliado: false, qualificacao: 38, criminalidade: 54,
      provincias: [
        { id: "RR-01", nome: "Boa Vista", pop: 0.4, terreno: "Savana", recursos: { agricultura: 15 }, infra: 45, slotsCivis: 1, slotsMilit: 1 },
        { id: "RR-02", nome: "Rorainópolis", pop: 0.1, terreno: "Floresta", recursos: { madeira: 20 }, infra: 20, slotsCivis: 1, slotsMilit: 0 }
      ]
    },
    {
      uf: "RO", nome: "Rondônia", regiao: "Norte", lealdade: 44, governadorAliado: false, qualificacao: 40, criminalidade: 52,
      provincias: [
        { id: "RO-01", nome: "Porto Velho", pop: 0.5, terreno: "Floresta", recursos: { madeira: 25, energia: 45 }, infra: 50, slotsCivis: 2, slotsMilit: 1 },
        { id: "RO-02", nome: "Ji-Paraná", pop: 0.2, terreno: "Floresta", recursos: { cafe: 20, gado: 30 }, infra: 45, slotsCivis: 1, slotsMilit: 0 }
      ]
    },
    {
      uf: "PA", nome: "Pará", regiao: "Norte", lealdade: 54, governadorAliado: true, qualificacao: 37, criminalidade: 64,
      provincias: [
        { id: "PA-01", nome: "Belém", pop: 2.1, terreno: "Urbano", recursos: { industria: 20, pesca: 15 }, infra: 60, slotsCivis: 3, slotsMilit: 1 },
        { id: "PA-02", nome: "Parauapebas", pop: 0.3, terreno: "Selva", recursos: { ferro: 200, ouro: 50, cobre: 40 }, infra: 55, slotsCivis: 2, slotsMilit: 1 },
        { id: "PA-03", nome: "Santarém", pop: 0.3, terreno: "Floresta", recursos: { soja: 60, madeira: 20 }, infra: 40, slotsCivis: 1, slotsMilit: 1 },
        { id: "PA-04", nome: "Marabá", pop: 0.3, terreno: "Floresta", recursos: { ferro: 100, madeira: 30 }, infra: 45, slotsCivis: 2, slotsMilit: 0 }
      ]
    },
    {
      uf: "AP", nome: "Amapá", regiao: "Norte", lealdade: 51, governadorAliado: true, qualificacao: 39, criminalidade: 57,
      provincias: [
        { id: "AP-01", nome: "Macapá", pop: 0.5, terreno: "Floresta", recursos: { pesca: 20, manganes: 30 }, infra: 45, slotsCivis: 1, slotsMilit: 1 },
        { id: "AP-02", nome: "Santana", pop: 0.1, terreno: "Floresta", recursos: { madeira: 15 }, infra: 30, slotsCivis: 1, slotsMilit: 0 }
      ]
    },
    {
      uf: "TO", nome: "Tocantins", regiao: "Norte", lealdade: 50, governadorAliado: false, qualificacao: 41, criminalidade: 44,
      provincias: [
        { id: "TO-01", nome: "Palmas", pop: 0.3, terreno: "Cerrado", recursos: { soja: 40, gado: 50 }, infra: 60, slotsCivis: 2, slotsMilit: 1 },
        { id: "TO-02", nome: "Araguaína", pop: 0.2, terreno: "Cerrado", recursos: { gado: 80, agricultura: 20 }, infra: 50, slotsCivis: 1, slotsMilit: 0 }
      ]
    },
    {
      uf: "MA", nome: "Maranhão", regiao: "Nordeste", lealdade: 61, governadorAliado: true, qualificacao: 33, criminalidade: 56,
      provincias: [
        { id: "MA-01", nome: "São Luís", pop: 1.1, terreno: "Urbano", recursos: { industria: 20, logistica: 45 }, infra: 55, slotsCivis: 2, slotsMilit: 1 },
        { id: "MA-02", nome: "Imperatriz", pop: 0.4, terreno: "Cerrado", recursos: { soja: 50, madeira: 20 }, infra: 45, slotsCivis: 1, slotsMilit: 0 },
        { id: "MA-03", nome: "Balsas", pop: 0.2, terreno: "Cerrado", recursos: { soja: 120, algodao: 40 }, infra: 40, slotsCivis: 2, slotsMilit: 0 }
      ]
    },
    {
      uf: "PI", nome: "Piauí", regiao: "Nordeste", lealdade: 63, governadorAliado: true, qualificacao: 35, criminalidade: 46,
      provincias: [
        { id: "PI-01", nome: "Teresina", pop: 0.8, terreno: "Urbano", recursos: { industria: 10 }, infra: 55, slotsCivis: 2, slotsMilit: 1 },
        { id: "PI-02", nome: "Parnaíba", pop: 0.2, terreno: "Litoral", recursos: { pesca: 15, energia: 35 }, infra: 45, slotsCivis: 1, slotsMilit: 0 },
        { id: "PI-03", nome: "Uruçuí", pop: 0.1, terreno: "Cerrado", recursos: { soja: 80, algodao: 30 }, infra: 30, slotsCivis: 1, slotsMilit: 0 }
      ]
    },
    {
      uf: "CE", nome: "Ceará", regiao: "Nordeste", lealdade: 60, governadorAliado: true, qualificacao: 44, criminalidade: 63,
      provincias: [
        { id: "CE-01", nome: "Fortaleza", pop: 2.7, terreno: "Urbano", recursos: { turismo: 30, industria: 25 }, infra: 65, slotsCivis: 3, slotsMilit: 1 },
        { id: "CE-02", nome: "Caucaia", pop: 0.5, terreno: "Litoral", recursos: { industria: 15 }, infra: 50, slotsCivis: 1, slotsMilit: 0 },
        { id: "CE-03", nome: "Juazeiro do Norte", pop: 0.5, terreno: "Sertao", recursos: { agricultura: 10, turismo: 10 }, infra: 45, slotsCivis: 1, slotsMilit: 1 },
        { id: "CE-04", nome: "Pecém", pop: 0.1, terreno: "Litoral", recursos: { energia: 50, logistica: 60 }, infra: 60, slotsCivis: 2, slotsMilit: 0 }
      ]
    },
    {
      uf: "RN", nome: "Rio Grande do Norte", regiao: "Nordeste", lealdade: 58, governadorAliado: true, qualificacao: 42, criminalidade: 59,
      provincias: [
        { id: "RN-01", nome: "Natal", pop: 0.8, terreno: "Urbano", recursos: { turismo: 20 }, infra: 60, slotsCivis: 1, slotsMilit: 1 },
        { id: "RN-02", nome: "Mossoró", pop: 0.3, terreno: "Sertao", recursos: { petroleo: 40, sal: 30 }, infra: 50, slotsCivis: 2, slotsMilit: 0 },
        { id: "RN-03", nome: "Areia Branca", pop: 0.1, terreno: "Litoral", recursos: { energia: 45 }, infra: 40, slotsCivis: 1, slotsMilit: 0 }
      ]
    },
    {
      uf: "PB", nome: "Paraíba", regiao: "Nordeste", lealdade: 59, governadorAliado: true, qualificacao: 41, criminalidade: 48,
      provincias: [
        { id: "PB-01", nome: "João Pessoa", pop: 0.8, terreno: "Urbano", recursos: { turismo: 20 }, infra: 60, slotsCivis: 2, slotsMilit: 1 },
        { id: "PB-02", nome: "Campina Grande", pop: 0.4, terreno: "Agreste", recursos: { industria: 20, tecnologia: 15 }, infra: 55, slotsCivis: 1, slotsMilit: 0 },
        { id: "PB-03", nome: "Patos", pop: 0.1, terreno: "Sertao", recursos: { agricultura: 10 }, infra: 35, slotsCivis: 1, slotsMilit: 0 }
      ]
    },
    {
      uf: "PE", nome: "Pernambuco", regiao: "Nordeste", lealdade: 58, governadorAliado: false, qualificacao: 43, criminalidade: 65,
      provincias: [
        { id: "PE-01", nome: "Recife", pop: 1.6, terreno: "Urbano", recursos: { industria: 30, turismo: 20 }, infra: 70, slotsCivis: 3, slotsMilit: 1 },
        { id: "PE-02", nome: "Ipojuca", pop: 0.1, terreno: "Litoral", recursos: { petroquimica: 80, logistica: 65 }, infra: 65, slotsCivis: 3, slotsMilit: 0 },
        { id: "PE-03", nome: "Caruaru", pop: 0.3, terreno: "Agreste", recursos: { industria: 20, agricultura: 15 }, infra: 50, slotsCivis: 1, slotsMilit: 1 },
        { id: "PE-04", nome: "Petrolina", pop: 0.3, terreno: "Sertao", recursos: { agricultura: 100, frutas: 50 }, infra: 55, slotsCivis: 2, slotsMilit: 0 }
      ]
    },
    {
      uf: "AL", nome: "Alagoas", regiao: "Nordeste", lealdade: 56, governadorAliado: true, qualificacao: 35, criminalidade: 57,
      provincias: [
        { id: "AL-01", nome: "Maceió", pop: 1.0, terreno: "Urbano", recursos: { turismo: 20, industria: 10 }, infra: 60, slotsCivis: 2, slotsMilit: 1 },
        { id: "AL-02", nome: "Arapiraca", pop: 0.2, terreno: "Agreste", recursos: { fumo: 30, agricultura: 20 }, infra: 45, slotsCivis: 1, slotsMilit: 0 },
        { id: "AL-03", nome: "Marechal Deodoro", pop: 0.1, terreno: "Litoral", recursos: { quimica: 40 }, infra: 50, slotsCivis: 1, slotsMilit: 0 }
      ]
    },
    {
      uf: "SE", nome: "Sergipe", regiao: "Nordeste", lealdade: 57, governadorAliado: false, qualificacao: 39, criminalidade: 53,
      provincias: [
        { id: "SE-01", nome: "Aracaju", pop: 0.6, terreno: "Urbano", recursos: { turismo: 15 }, infra: 60, slotsCivis: 2, slotsMilit: 1 },
        { id: "SE-02", nome: "Nossa Senhora do Socorro", pop: 0.2, terreno: "Litoral", recursos: { petroleo: 30, gas: 25 }, infra: 45, slotsCivis: 1, slotsMilit: 0 }
      ]
    },
    {
      uf: "BA", nome: "Bahia", regiao: "Nordeste", lealdade: 62, governadorAliado: true, qualificacao: 41, criminalidade: 66,
      provincias: [
        { id: "BA-01", nome: "Salvador", pop: 2.9, terreno: "Urbano", recursos: { turismo: 40, industria: 20 }, infra: 70, slotsCivis: 4, slotsMilit: 2 },
        { id: "BA-02", nome: "Camaçari", pop: 0.3, terreno: "Litoral", recursos: { petroquimica: 150, industria: 80 }, infra: 75, slotsCivis: 4, slotsMilit: 1 },
        { id: "BA-03", nome: "Feira de Santana", pop: 0.6, terreno: "Agreste", recursos: { industria: 40, logistica: 45 }, infra: 62, slotsCivis: 2, slotsMilit: 1 },
        { id: "BA-04", nome: "Barreiras", pop: 0.2, terreno: "Cerrado", recursos: { soja: 200, algodao: 100 }, infra: 55, slotsCivis: 2, slotsMilit: 0 },
        { id: "BA-05", nome: "Vitória da Conquista", pop: 0.3, terreno: "Sertao", recursos: { cafe: 50, gado: 40 }, infra: 50, slotsCivis: 1, slotsMilit: 0 }
      ]
    },
    {
      uf: "MT", nome: "Mato Grosso", regiao: "Centro-Oeste", lealdade: 42, governadorAliado: false, qualificacao: 45, criminalidade: 47,
      provincias: [
        { id: "MT-01", nome: "Cuiabá", pop: 0.6, terreno: "Cerrado", recursos: { logistica: 30 }, infra: 60, slotsCivis: 2, slotsMilit: 1 },
        { id: "MT-02", nome: "Sorriso", pop: 0.1, terreno: "Cerrado", recursos: { soja: 300, milho: 150 }, infra: 65, slotsCivis: 3, slotsMilit: 0 },
        { id: "MT-03", nome: "Rondonópolis", pop: 0.2, terreno: "Cerrado", recursos: { soja: 200, algodao: 100 }, infra: 60, slotsCivis: 2, slotsMilit: 0 },
        { id: "MT-04", nome: "Sinop", pop: 0.1, terreno: "Floresta", recursos: { madeira: 50, soja: 100 }, infra: 50, slotsCivis: 1, slotsMilit: 0 }
      ]
    },
    {
      uf: "MS", nome: "Mato Grosso do Sul", regiao: "Centro-Oeste", lealdade: 45, governadorAliado: false, qualificacao: 47, criminalidade: 45,
      provincias: [
        { id: "MS-01", nome: "Campo Grande", pop: 0.9, terreno: "Cerrado", recursos: { agricultura: 20, industria: 10 }, infra: 65, slotsCivis: 2, slotsMilit: 1 },
        { id: "MS-02", nome: "Três Lagoas", pop: 0.1, terreno: "Cerrado", recursos: { celulose: 150, madeira: 50 }, infra: 60, slotsCivis: 3, slotsMilit: 0 },
        { id: "MS-03", nome: "Dourados", pop: 0.2, terreno: "Cerrado", recursos: { soja: 100, gado: 80 }, infra: 55, slotsCivis: 2, slotsMilit: 0 },
        { id: "MS-04", nome: "Corumbá", pop: 0.1, terreno: "Pantanal", recursos: { minerioFerro: 60, manganes: 40 }, infra: 40, slotsCivis: 1, slotsMilit: 1 }
      ]
    },
    {
      uf: "GO", nome: "Goiás", regiao: "Centro-Oeste", lealdade: 46, governadorAliado: false, qualificacao: 48, criminalidade: 46,
      provincias: [
        { id: "GO-01", nome: "Goiânia", pop: 1.5, terreno: "Cerrado", recursos: { industria: 30, agricultura: 20 }, infra: 70, slotsCivis: 3, slotsMilit: 1 },
        { id: "GO-02", nome: "Anápolis", pop: 0.4, terreno: "Cerrado", recursos: { farmaceutica: 100, industria: 50 }, infra: 65, slotsCivis: 3, slotsMilit: 1 },
        { id: "GO-03", nome: "Rio Verde", pop: 0.2, terreno: "Cerrado", recursos: { soja: 250, milho: 100, gado: 80 }, infra: 60, slotsCivis: 2, slotsMilit: 0 },
        { id: "GO-04", nome: "Catalão", pop: 0.1, terreno: "Cerrado", recursos: { minerioFerro: 80, fosfato: 50 }, infra: 55, slotsCivis: 1, slotsMilit: 0 }
      ]
    },
    {
      uf: "DF", nome: "Distrito Federal", regiao: "Centro-Oeste", lealdade: 49, governadorAliado: false, qualificacao: 68, criminalidade: 42,
      provincias: [
        { id: "DF-01", nome: "Plano Piloto", pop: 1.5, terreno: "Urbano", recursos: { burocracia: 100, servicos: 50 }, infra: 90, slotsCivis: 3, slotsMilit: 2 },
        { id: "DF-02", nome: "Taguatinga", pop: 0.6, terreno: "Urbano", recursos: { servicos: 20 }, infra: 75, slotsCivis: 1, slotsMilit: 0 },
        { id: "DF-03", nome: "Ceilândia", pop: 0.5, terreno: "Urbano", recursos: { servicos: 15 }, infra: 65, slotsCivis: 1, slotsMilit: 0 }
      ]
    },
    {
      uf: "MG", nome: "Minas Gerais", regiao: "Sudeste", lealdade: 51, governadorAliado: false, qualificacao: 52, criminalidade: 43,
      provincias: [
        { id: "MG-01", nome: "Belo Horizonte", pop: 2.5, terreno: "Urbano", recursos: { industria: 50, servicos: 40 }, infra: 75, slotsCivis: 4, slotsMilit: 2 },
        { id: "MG-02", nome: "Betim", pop: 0.4, terreno: "Urbano", recursos: { automotiva: 150, industria: 80 }, infra: 80, slotsCivis: 4, slotsMilit: 1 },
        { id: "MG-03", nome: "Uberlândia", pop: 0.7, terreno: "Cerrado", recursos: { logistica: 50, agricultura: 30 }, infra: 70, slotsCivis: 2, slotsMilit: 1 },
        { id: "MG-04", nome: "Itabira", pop: 0.1, terreno: "Serra", recursos: { minerioFerro: 300, ouro: 20 }, infra: 60, slotsCivis: 2, slotsMilit: 0 },
        { id: "MG-05", nome: "Juiz de Fora", pop: 0.6, terreno: "Serra", recursos: { industria: 30 }, infra: 65, slotsCivis: 2, slotsMilit: 1 }
      ]
    },
    {
      uf: "ES", nome: "Espírito Santo", regiao: "Sudeste", lealdade: 50, governadorAliado: true, qualificacao: 51, criminalidade: 49,
      provincias: [
        { id: "ES-01", nome: "Vitória", pop: 0.4, terreno: "Litoral", recursos: { logistica: 80, petroleo: 40 }, infra: 75, slotsCivis: 2, slotsMilit: 1 },
        { id: "ES-02", nome: "Serra", pop: 0.5, terreno: "Litoral", recursos: { industria: 35 }, infra: 70, slotsCivis: 2, slotsMilit: 0 },
        { id: "ES-03", nome: "Anchieta", pop: 0.1, terreno: "Litoral", recursos: { minerioFerro: 100, logistica: 50 }, infra: 65, slotsCivis: 2, slotsMilit: 0 },
        { id: "ES-04", nome: "Linhares", pop: 0.2, terreno: "Litoral", recursos: { petroleo: 60, agricultura: 20 }, infra: 55, slotsCivis: 1, slotsMilit: 0 }
      ]
    },
    {
      uf: "RJ", nome: "Rio de Janeiro", regiao: "Sudeste", lealdade: 45, governadorAliado: false, qualificacao: 56, criminalidade: 72,
      provincias: [
        { id: "RJ-01", nome: "Rio de Janeiro", pop: 6.7, terreno: "Urbano", recursos: { turismo: 60, servicos: 80 }, infra: 80, slotsCivis: 4, slotsMilit: 3 },
        { id: "RJ-02", nome: "Niterói", pop: 0.5, terreno: "Urbano", recursos: { servicos: 30 }, infra: 80, slotsCivis: 1, slotsMilit: 1 },
        { id: "RJ-03", nome: "Duque de Caxias", pop: 0.9, terreno: "Urbano", recursos: { petroquimica: 100, industria: 40 }, infra: 60, slotsCivis: 3, slotsMilit: 1 },
        { id: "RJ-04", nome: "Macaé", pop: 0.2, terreno: "Litoral", recursos: { petroleo: 400, gas: 200 }, infra: 70, slotsCivis: 3, slotsMilit: 0 },
        { id: "RJ-05", nome: "Resende", pop: 0.1, terreno: "Serra", recursos: { automotiva: 50, militar: 60 }, infra: 65, slotsCivis: 2, slotsMilit: 2 }
      ]
    },
    {
      uf: "SP", nome: "São Paulo", regiao: "Sudeste", lealdade: 48, governadorAliado: false, qualificacao: 64, criminalidade: 44,
      provincias: [
        { id: "SP-01", nome: "São Paulo (Capital)", pop: 12.3, terreno: "Urbano", recursos: { financeiro: 200, servicos: 150, industria: 100 }, infra: 90, slotsCivis: 6, slotsMilit: 3 },
        { id: "SP-02", nome: "Campinas", pop: 1.2, terreno: "Urbano", recursos: { tecnologia: 120, industria: 80 }, infra: 85, slotsCivis: 4, slotsMilit: 1 },
        { id: "SP-03", nome: "Santos", pop: 0.4, terreno: "Litoral", recursos: { logistica: 160, portos: 120 }, infra: 85, slotsCivis: 3, slotsMilit: 1 },
        { id: "SP-04", nome: "São José dos Campos", pop: 0.7, terreno: "Vale", recursos: { aeroespacial: 150, tecnologia: 100 }, infra: 80, slotsCivis: 4, slotsMilit: 2 },
        { id: "SP-05", nome: "Ribeirão Preto", pop: 0.7, terreno: "Interior", recursos: { agricultura: 100, industria: 50 }, infra: 75, slotsCivis: 3, slotsMilit: 1 },
        { id: "SP-06", nome: "Sorocaba", pop: 0.7, terreno: "Interior", recursos: { industria: 80 }, infra: 75, slotsCivis: 3, slotsMilit: 0 }
      ]
    },
    {
      uf: "PR", nome: "Paraná", regiao: "Sul", lealdade: 44, governadorAliado: false, qualificacao: 57, criminalidade: 41,
      provincias: [
        { id: "PR-01", nome: "Curitiba", pop: 1.9, terreno: "Urbano", recursos: { industria: 60, servicos: 40 }, infra: 80, slotsCivis: 4, slotsMilit: 1 },
        { id: "PR-02", nome: "Londrina", pop: 0.6, terreno: "Interior", recursos: { agricultura: 50, industria: 30 }, infra: 70, slotsCivis: 2, slotsMilit: 0 },
        { id: "PR-03", nome: "Maringá", pop: 0.4, terreno: "Interior", recursos: { agroindustria: 80 }, infra: 70, slotsCivis: 2, slotsMilit: 0 },
        { id: "PR-04", nome: "Foz do Iguaçu", pop: 0.2, terreno: "Interior", recursos: { energia: 220, turismo: 50 }, infra: 75, slotsCivis: 2, slotsMilit: 1 },
        { id: "PR-05", nome: "Ponta Grossa", pop: 0.3, terreno: "Interior", recursos: { madeira: 60, industria: 30 }, infra: 65, slotsCivis: 2, slotsMilit: 0 }
      ]
    },
    {
      uf: "SC", nome: "Santa Catarina", regiao: "Sul", lealdade: 41, governadorAliado: false, qualificacao: 60, criminalidade: 34,
      provincias: [
        { id: "SC-01", nome: "Florianópolis", pop: 0.5, terreno: "Litoral", recursos: { tecnologia: 55, turismo: 30 }, infra: 80, slotsCivis: 2, slotsMilit: 1 },
        { id: "SC-02", nome: "Joinville", pop: 0.6, terreno: "Litoral", recursos: { industria: 100, metalurgia: 60 }, infra: 75, slotsCivis: 3, slotsMilit: 1 },
        { id: "SC-03", nome: "Blumenau", pop: 0.4, terreno: "Vale", recursos: { textil: 80, tecnologia: 30 }, infra: 75, slotsCivis: 2, slotsMilit: 0 },
        { id: "SC-04", nome: "Chapecó", pop: 0.2, terreno: "Interior", recursos: { agroindustria: 150, gado: 80 }, infra: 65, slotsCivis: 2, slotsMilit: 0 },
        { id: "SC-05", nome: "Itajaí", pop: 0.3, terreno: "Litoral", recursos: { portos: 110, pesca: 40 }, infra: 70, slotsCivis: 2, slotsMilit: 0 }
      ]
    },
    {
      uf: "RS", nome: "Rio Grande do Sul", regiao: "Sul", lealdade: 40, governadorAliado: false, qualificacao: 58, criminalidade: 45,
      provincias: [
        { id: "RS-01", nome: "Porto Alegre", pop: 1.5, terreno: "Urbano", recursos: { industria: 40, servicos: 30 }, infra: 80, slotsCivis: 3, slotsMilit: 1 },
        { id: "RS-02", nome: "Caxias do Sul", pop: 0.5, terreno: "Serra", recursos: { industria: 80, metalurgia: 50 }, infra: 75, slotsCivis: 3, slotsMilit: 0 },
        { id: "RS-03", nome: "Pelotas", pop: 0.3, terreno: "Litoral", recursos: { agricultura: 40, industria: 20 }, infra: 65, slotsCivis: 2, slotsMilit: 1 },
        { id: "RS-04", nome: "Rio Grande", pop: 0.2, terreno: "Litoral", recursos: { portos: 90, pesca: 50 }, infra: 70, slotsCivis: 2, slotsMilit: 1 },
        { id: "RS-05", nome: "Passo Fundo", pop: 0.2, terreno: "Interior", recursos: { agricultura: 100, soja: 80 }, infra: 60, slotsCivis: 1, slotsMilit: 0 }
      ]
    }
  ],

  // 6. ESTRATIFICAÇÃO SOCIAL E PADRÃO DE VIDA (VICTORIA 3)
  populacao: [
    { id: "burguesia", nome: "Burguesia & Agroexportadores", popNacional: 3, rendaBase: 52000, qualificacao: "Superior", satisfacao: 50, radicalizacao: 8, grupoInteresse: "Mercado & FPA", demanda: "Juros baixos, segurança jurídica e menos impostos" },
    { id: "classe_media", nome: "Classe Média Técnica & Serviços", popNacional: 25, rendaBase: 6200, qualificacao: "Médio/Superior", satisfacao: 48, radicalizacao: 12, grupoInteresse: "Setor de Serviços", demanda: "Inflação controlada, saúde/educação e segurança" },
    { id: "operarios", nome: "Operariado Industrial", popNacional: 20, rendaBase: 2600, qualificacao: "Médio/Técnico", satisfacao: 46, radicalizacao: 16, grupoInteresse: "Sindicatos Urbanos", demanda: "Emprego industrial, salário real e direitos" },
    { id: "ruralistas", nome: "Trabalhadores Rurais & Familiares", popNacional: 17, rendaBase: 1900, qualificacao: "Básico", satisfacao: 45, radicalizacao: 14, grupoInteresse: "Movimentos Rurais", demanda: "Crédito agrícola, estradas vicinais e assistência" },
    { id: "servidores", nome: "Funcionalismo Público", popNacional: 10, rendaBase: 5800, qualificacao: "Superior", satisfacao: 52, radicalizacao: 10, grupoInteresse: "Entidades de Classe", demanda: "Reajuste acima do IPCA e estabilidade" },
    { id: "informais", nome: "Base Popular & Informais", popNacional: 24, rendaBase: 1100, qualificacao: "Básico", satisfacao: 47, radicalizacao: 18, grupoInteresse: "Movimentos Sociais", demanda: "Cesta básica barata, transporte e programas sociais" },
    { id: "militares", nome: "Forças Armadas & Segurança", popNacional: 1, rendaBase: 8200, qualificacao: "Técnico/Superior", satisfacao: 56, radicalizacao: 5, grupoInteresse: "Alto Comando", demanda: "Orçamento de defesa, reaparelhamento e soberania" }
  ],

  // 7. CONGRESSO NACIONAL (FÓRMULA AUDITÁVEL)
  congresso: {
    deputados: 513,
    senadores: 81,
    bancadas: [
      { id: "centrao", nome: "Bloco do Centro (Centrão)", deputados: 165, senadores: 22, ideologiaEcon: 0.2, ideologiaSoc: 0.3, pragmatismo: 0.92, gruposLigados: ["burguesia", "servidores"] },
      { id: "agro", nome: "Frente Parlamentar da Agropecuária", deputados: 110, senadores: 21, ideologiaEcon: 1.4, ideologiaSoc: 1.0, pragmatismo: 0.72, gruposLigados: ["burguesia", "ruralistas"] },
      { id: "esquerda", nome: "Federação Progressista & Sindicatos", deputados: 92, senadores: 13, ideologiaEcon: -1.5, ideologiaSoc: -1.2, pragmatismo: 0.42, gruposLigados: ["operarios", "informais", "servidores"] },
      { id: "evangelica", nome: "Frente Parlamentar Evangélica", deputados: 82, senadores: 14, ideologiaEcon: 0.4, ideologiaSoc: 1.8, pragmatismo: 0.58, gruposLigados: ["classe_media", "informais"] },
      { id: "bala", nome: "Bancada da Segurança & Defesa", deputados: 36, senadores: 5, ideologiaEcon: 0.7, ideologiaSoc: 1.5, pragmatismo: 0.50, gruposLigados: ["militares", "classe_media"] },
      { id: "mercado", nome: "Frente Liberal & Mercado", deputados: 28, senadores: 6, ideologiaEcon: 2.0, ideologiaSoc: 0.1, pragmatismo: 0.38, gruposLigados: ["burguesia", "classe_media"] }
    ]
  },

  // 8. GABINETE MINISTERIAL (TÉCNICO VS. ARTICULAÇÃO POLÍTICA)
  ministerios: [
    { id: "fazenda", nome: "Ministério da Fazenda", atual: "faz_tec" },
    { id: "casa_civil", nome: "Casa Civil (Articulação)", atual: "cc_pol" },
    { id: "infra", nome: "Transportes, Minas & Energia", atual: "inf_tec" },
    { id: "defesa", nome: "Ministério da Defesa", atual: "def_mil" }
  ],
  candidatosMinistros: [
    { id: "faz_tec", pasta: "fazenda", nome: "Dr. Henrique Meirelles Jr.", perfil: "Técnico Fiscal", competencia: 88, lealdade: 75, votosBonus: 2, riscoEscandalo: 5, desc: "+15% eficiência arrecadatória e -30 pts no Risco-País." },
    { id: "faz_des", pasta: "fazenda", nome: "Prof. Celso Furtado Neto", perfil: "Desenvolvimentista", competencia: 82, lealdade: 85, votosBonus: 6, riscoEscandalo: 8, desc: "+20% impacto das obras no PIB, mas eleva pressão inflacionária." },
    { id: "cc_pol", pasta: "casa_civil", nome: "Dep. Arthur Lyra Neto", perfil: "Articulador do Centrão", competencia: 52, lealdade: 60, votosBonus: 18, riscoEscandalo: 32, desc: "+18 votos base no Congresso, mas eleva risco de escândalo." },
    { id: "cc_tec", pasta: "casa_civil", nome: "Dra. Marina Silva Costa", perfil: "Gestora Institucional", competencia: 85, lealdade: 90, votosBonus: 4, riscoEscandalo: 4, desc: "Alta eficiência administrativa e blindagem ética, mas poucos votos." },
    { id: "inf_tec", pasta: "infra", nome: "Eng. Tarcísio Freitas Jr.", perfil: "Engenheiro de Logística", competencia: 90, lealdade: 78, votosBonus: 5, riscoEscandalo: 6, desc: "-20% custo e tempo de obras ferroviárias e energéticas." },
    { id: "inf_pol", pasta: "infra", nome: "Sen. Renan Calheiros Jr.", perfil: "Indicação Partidária", competencia: 48, lealdade: 65, votosBonus: 14, riscoEscandalo: 28, desc: "+14 votos no Senado, mas obras custam 15% mais caro." },
    { id: "def_mil", pasta: "defesa", nome: "Gen. Santos Cruz Jr.", perfil: "Estrategista Militar", competencia: 86, lealdade: 88, votosBonus: 4, riscoEscandalo: 3, desc: "+15% prontidão das Forças Armadas e satisfação militar." },
    { id: "def_civ", pasta: "defesa", nome: "Min. Nelson Jobim Jr.", perfil: "Civil Integrador", competencia: 80, lealdade: 82, votosBonus: 9, riscoEscandalo: 7, desc: "+9 votos no Congresso e reduz custo da indústria bélica." }
  ],

  // 9. LEIS E REFORMAS (CICLO LEGISLATIVO AUDITÁVEL)
  leis: [
    { id: "lei_arcabouco", nome: "Novo Regime Fiscal & Controle de Dívida", tipo: "Complementar", quorum: 0.51, custoCP: 25, eixoEcon: 1.0, eixoSoc: 0.0, impactoGrupos: { burguesia: 14, servidores: -10, informais: -6 }, desc: "Limita crescimento do gasto público e derruba o Risco-País.", efeito: { reducaoGasto: 0.08, riscoDelta: -35 } },
    { id: "lei_reforma_tributaria", nome: "Simplificação Tributária & Desoneração Industrial", tipo: "PEC", quorum: 0.60, custoCP: 40, eixoEcon: 0.8, eixoSoc: 0.0, impactoGrupos: { burguesia: 12, operarios: 10, classe_media: 8 }, desc: "Aumenta eficiência industrial em 12% e melhora acesso ao mercado.", efeito: { bonusProdIndustria: 0.12 } },
    { id: "lei_valorizacao_salario", nome: "Política de Valorização do Salário Mínimo", tipo: "Ordinária", quorum: 0.50, custoCP: 20, eixoEcon: -1.2, eixoSoc: -0.5, impactoGrupos: { informais: 18, operarios: 15, burguesia: -14 }, desc: "Eleva padrão de vida da base, mas pressiona custos e inflação.", efeito: { inflacaoDelta: 0.4, gastoSocial: 6 } },
    { id: "lei_reforma_trabalhista", nome: "Modernização Trabalhista & Flexibilização", tipo: "Ordinária", quorum: 0.50, custoCP: 25, eixoEcon: 1.5, eixoSoc: 0.5, impactoGrupos: { burguesia: 16, operarios: -18, classe_media: 5 }, desc: "Reduz desemprego estrutural em 1,2%, com forte reação sindical.", efeito: { desempregoDelta: -1.2 } },
    { id: "lei_seguranca_fronteiras", nome: "Lei de Soberania Nacional & Combate ao Crime", tipo: "Complementar", quorum: 0.51, custoCP: 25, eixoEcon: 0.3, eixoSoc: 1.3, impactoGrupos: { militares: 16, classe_media: 12, informais: -4 }, desc: "Reduz criminalidade nos estados e fortalece operações na fronteira.", efeito: { reducaoCrime: 12 } },
    { id: "lei_educacao_tecnica", nome: "Plano Nacional de Ensino Técnico & Engenharias", tipo: "Ordinária", quorum: 0.50, custoCP: 20, eixoEcon: -0.4, eixoSoc: -0.6, impactoGrupos: { classe_media: 12, operarios: 10, servidores: 8 }, desc: "Acelera qualificação profissional nos estados para destravar indústria 4.0.", efeito: { bonusQualificacao: 8 } }
  ],

  // 10. FOCOS NACIONAIS (ESTILO HOI4)
  focosNacionais: [
    { id: "foco_industria_base", nome: "Reindustrialização & Siderurgia", ramo: "Economia", custoCP: 35, tempo: 3, req: [], desc: "Expande produção de aço, cimento e bens industriais.", efeito: { ofertaAco: 25, satisfacao: { operarios: 8 } } },
    { id: "foco_ferrovias", nome: "Corredores Ferroviários Norte-Sul", ramo: "Infraestrutura", custoCP: 45, tempo: 4, req: ["foco_industria_base"], desc: "Eleva infraestrutura e Acesso ao Mercado em todo o interior.", efeito: { bonusInfraGeral: 8 } },
    { id: "foco_autossuf_fertilizantes", nome: "Plano Nacional de Fertilizantes", ramo: "Economia", custoCP: 40, tempo: 3, req: [], desc: "Reduz dependência externa de insumos agrícolas e agrada o agro.", efeito: { ofertaQuimicos: 28, satisfacao: { ruralistas: 12, burguesia: 8 } } },
    { id: "foco_sus_educacao", nome: "Pacto pela Educação & Saúde Básica", ramo: "Social", custoCP: 35, tempo: 3, req: [], desc: "Eleva qualificação média e padrão de vida popular.", efeito: { bonusQualificacao: 6, satisfacao: { informais: 14, classe_media: 8 } } },
    { id: "foco_sisfron", nome: "SISFRON & Vigilância Amazônica", ramo: "Defesa", custoCP: 40, tempo: 3, req: [], desc: "Blinda fronteiras norte/oeste contra crime transnacional.", efeito: { prontidaoDelta: 12, reducaoCrime: 8, satisfacao: { militares: 12 } } },
    { id: "foco_submarino_nuclear", nome: "PROSUB & Soberania Nuclear", ramo: "Defesa", custoCP: 60, tempo: 5, req: ["foco_sisfron", "foco_industria_base"], desc: "Consolida dissuasão naval e tecnologia dual de ponta.", efeito: { prontidaoDelta: 25, poderNaval: 30, satisfacao: { militares: 18 } } }
  ],

  // 11. ÁRVORE TECNOLÓGICA & MÉTODOS DE PRODUÇÃO
  tecnologias: [
    { id: "tech_energia_solar", nome: "Geração Solar & Eólica Distribuída", categoria: "Energia", custo: 120, liberaMetodo: "solar_eolica", desc: "Desbloqueia o método Expansão Solar & Eólica na matriz energética." },
    { id: "tech_smart_grid", nome: "Smart Grid & Hidrogênio Verde", categoria: "Energia", custo: 260, liberaMetodo: "hidrogenio_verde", desc: "Desbloqueia Hidrogênio Verde & Smart Grid." },
    { id: "tech_automacao", nome: "Automação Industrial & Robótica", categoria: "Indústria", custo: 150, liberaMetodo: "automacao_40", desc: "Desbloqueia Indústria 4.0 nas fábricas nacionais." },
    { id: "tech_ia", nome: "Semicondutores & IA Industrial", categoria: "Indústria", custo: 320, liberaMetodo: "ia_industrial", desc: "Desbloqueia Fábricas Autônomas com IA." },
    { id: "tech_bioinsumos", nome: "Biotecnologia & Bioinsumos", categoria: "Agro", custo: 140, liberaMetodo: "agro_precisao", desc: "Desbloqueia Agricultura de Precisão no campo." },
    { id: "tech_drones_ciber", nome: "Enxames de Drones & Guerra Eletrônica", categoria: "Defesa", custo: 200, liberaMetodo: null, desc: "+20 prontidão bélica e reduz consumo de suprimentos em combate." }
  ],

  // 12. COMPLEXO INDUSTRIAL-MILITAR, DOUTRINAS E TEATROS
  defesaInicial: {
    estoqueMunicao: 75,
    estoqueCombustivel: 82,
    prontidaoGeral: 62,
    doutrinaAtiva: "selva",
    forcas: [
      { id: "exercito", nome: "Exército Brasileiro", efetivo: "215 mil", prontidao: 64, equipamento: 60 },
      { id: "marinha", nome: "Marinha do Brasil", efetivo: "85 mil", prontidao: 58, equipamento: 55 },
      { id: "aeronautica", nome: "Força Aérea Brasileira", efetivo: "72 mil", prontidao: 65, equipamento: 63 }
    ],
    doutrinas: [
      { id: "selva", nome: "Guerra Assimétrica & Selva", desc: "+35% defesa na Amazônia/Pantanal e -25% consumo de combustível." },
      { id: "azul", nome: "Projeção Naval & Amazônia Azul", desc: "Protege rotas de exportação, pré-sal e eleva peso diplomático." },
      { id: "ciber", nome: "Drones, Radares & Guerra Eletrônica", desc: "+25% eficácia contra crime organizado e defesa aérea integrada." }
    ],
    teatros: [
      { id: "norte", nome: "Teatro Amazônia & Arco Norte", postura: "Patrulha de Fronteira", tensao: 32 },
      { id: "atlantico", nome: "Amazônia Azul & Pré-Sal", postura: "Escolta Marítima", tensao: 18 },
      { id: "sul_oeste", nome: "Fronteira Oeste & Cone Sul", postura: "Vigilância Padrão", tensao: 22 },
      { id: "urbano", nome: "Garantia da Lei e da Ordem (GLO)", postura: "Apoio Inteligência", tensao: 45 }
    ]
  },

  // 13. GEOPOLÍTICA, COMÉRCIO EXTERIOR E INTELIGÊNCIA (ABIN)
  paises: [
    { id: "brics", nome: "China & Bloco BRICS+", relacao: 66, forcaEconomica: 95, ideologia: "Pragmatismo Estatal", dependencia: "Semicondutores & Fertilizantes", saldoComercial: "+US$ 38 bi" },
    { id: "eua", nome: "Estados Unidos", relacao: 56, forcaEconomica: 100, ideologia: "Liberal-Democracia", dependencia: "Tecnologia & Defesa", saldoComercial: "-US$ 4 bi" },
    { id: "ue", nome: "União Europeia", relacao: 58, forcaEconomica: 85, ideologia: "Social-Mercado", dependencia: "Maquinário & Químicos", saldoComercial: "+US$ 9 bi" },
    { id: "mercosul", nome: "MERCOSUL (Argentina/Vizinhos)", relacao: 64, forcaEconomica: 42, ideologia: "Integração Regional", dependencia: "Manufaturados & Trigo", saldoComercial: "+US$ 11 bi" },
    { id: "russia", nome: "Federação Russa", relacao: 50, forcaEconomica: 55, ideologia: "Nacionalismo Estatal", dependencia: "Fertilizantes & Diesel", saldoComercial: "-US$ 6 bi" }
  ],

  operacoesAbin: [
    { id: "abin_fronteira", nome: "Operação Escudo Amazônico", custoCaixa: 4, custoCP: 10, duracao: 3, desc: "Reduz contrabando, garimpo ilegal e criminalidade no Norte/Centro-Oeste." },
    { id: "abin_ciber", nome: "Blindagem Cibernética Nacional", custoCaixa: 5, custoCP: 12, duracao: 4, desc: "Protege o sistema elétrico e financeiro contra sabotagem externa." },
    { id: "abin_contra", nome: "Contraespionagem & Soberania", custoCaixa: 4, custoCP: 15, duracao: 3, desc: "Neutraliza interferência estrangeira e reduz risco de crise política." },
    { id: "abin_sul", nome: "Inteligência Estratégica Sul-Americana", custoCaixa: 6, custoCP: 15, duracao: 4, desc: "+12 relação com MERCOSUL e antecipa crises na vizinhança." }
  ],

  // 14. EVENTOS E CRISES SISTÊMICAS (PLANALTO + VICTORIA 3)
  eventos: [
    {
      id: "greve_caminhoneiros",
      titulo: "Paralisação Nacional dos Caminhoneiros",
      desc: "A alta nos combustíveis e gargalos nas rodovias levaram bloqueios às principais BRs. O abastecimento de alimentos nas capitais começa a cair.",
      opcoes: [
        { texto: "Subsidiar diesel e abrir linha de crédito (Caixa -R$ 18 bi, +Aprovação)", efeito: { tesouro: -18, satisfacao: { classe_media: 8, informais: 8 }, inflacao: -0.3 } },
        { texto: "Negociar tabela de frete com o Congresso (Capital Político -20)", efeito: { capitalPolitico: -20, satisfacao: { burguesia: -6, ruralistas: 6 } } },
        { texto: "Acionar GLO e desobstruir rodovias à força (+Militares, -Operários)", efeito: { satisfacao: { militares: 10, operarios: -14, informais: -8 } } }
      ]
    },
    {
      id: "crise_energetica",
      titulo: "Alerta Vermelho nos Reservatórios",
      desc: "A estiagem prolongada reduziu o nível das hidrelétricas no Sudeste e Centro-Oeste. O operador nacional alerta para risco de racionamento.",
      opcoes: [
        { texto: "Acionar parque termelétrico máximo (Caixa -R$ 15 bi, Inflação +0,6%)", efeito: { tesouro: -15, inflacao: 0.6 } },
        { texto: "Programa emergencial de redução de consumo (-PIB leve, -Classe Média)", efeito: { pibMult: 0.99, satisfacao: { classe_media: -9, burguesia: -8 } } }
      ]
    },
    {
      id: "vazamento_corrupcao",
      titulo: "Escândalo de Emendas no Ministério",
      desc: "Uma reportagem investigativa expôs superfaturamento em contratos ligados à articulação política do governo no Congresso.",
      opcoes: [
        { texto: "Demitir envolvidos e abrir auditoria da CGU (-15 votos Congresso, +Classe Média)", efeito: { capitalPolitico: -10, satisfacao: { classe_media: 10, servidores: 6 }, congressoPenalty: -8 } },
        { texto: "Blindar aliados e abafar crise (-12% Aprovação, mantém base no Congresso)", efeito: { aprovacao: -10, satisfacao: { classe_media: -12, informais: -8 } } }
      ]
    },
    {
      id: "choque_fertilizantes",
      titulo: "Bloqueio Logístico Internacional de Fertilizantes",
      desc: "Tensões geopolíticas encareceram o frete marítimo e cortaram parte do fornecimento externo de adubos para a próxima safra.",
      opcoes: [
        { texto: "Importar de fornecedores alternativos com subsídio (Caixa -R$ 22 bi)", efeito: { tesouro: -22, satisfacao: { ruralistas: 10, burguesia: 8 } } },
        { texto: "Acelerar crédito de emergência para bioinsumos nacionais (CP -15)", efeito: { capitalPolitico: -15, ofertaQuimicos: 12 } }
      ]
    },
    {
      id: "crise_seguranca_urbana",
      titulo: "Onda Coordenada de Ataques do Crime Organizado",
      desc: "Facções criminosas promoveram ataques contra transportes e infraestrutura em grandes capitais exigindo recuo nas operações de fronteira.",
      opcoes: [
        { texto: "Operação integrada Forças Armadas + Inteligência (Caixa -R$ 12 bi, -Crime)", efeito: { tesouro: -12, reducaoCrime: 10, satisfacao: { militares: 12, classe_media: 10 } } },
        { texto: "Força-tarefa estadual com repasse de verbas (Caixa -R$ 8 bi)", efeito: { tesouro: -8, reducaoCrime: 5, satisfacao: { classe_media: 5 } } }
      ]
    }
  ]
};
