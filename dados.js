// dados.js — Base de Dados do Brasil (Cenário 2026) — SOBERANIA 2026

window.DADOS_BRASIL = {
  // Indicadores Macroeconômicos Iniciais (Janeiro de 2026)
  economiaInicial: {
    pibAnual: 11850,        // R$ Bilhões
    crescimentoPib: 2.1,    // % a.a.
    inflacao: 4.5,          // IPCA % a.a.
    selic: 11.25,           // % a.a.
    desemprego: 6.8,        // %
    dividaPublica: 76.5,    // % do PIB
    reservas: 355,          // US$ Bilhões
    impostoConsumo: 28,     // % média (IVA/IBS/CBS)
    impostoRenda: 22,       // % efetiva média
    impostoExportacao: 4    // % sobre commodities/exportações
  },

  // Orçamento Mensal Base (em R$ Bilhões)
  orcamentoInicial: {
    saude: 18.5,
    educacao: 15.0,
    previdenciaSocial: 78.0, // Gasto obrigatório base + programas sociais
    infraestrutura: 6.5,
    defesa: 9.2,
    seguranca: 4.8,
    cienciaIndustria: 3.5
  },

  // As 27 Unidades Federativas (com coordenadas para o Mapa Estilizado do Brasil)
  estados: [
    // NORTE
    { uf: "AC", nome: "Acre", regiao: "Norte", x: 1, y: 4, pib: 26, pop: 0.88, infra: 38, aprovacao: 48, vocacao: "Extrativismo & Fronteira" },
    { uf: "AM", nome: "Amazonas", regiao: "Norte", x: 2, y: 2, pib: 158, pop: 4.28, infra: 44, aprovacao: 52, vocacao: "Zona Franca & Biodiversidade" },
    { uf: "RR", nome: "Roraima", regiao: "Norte", x: 3, y: 1, pib: 22, pop: 0.71, infra: 40, aprovacao: 45, vocacao: "Agro & Defesa de Fronteira" },
    { uf: "RO", nome: "Rondônia", regiao: "Norte", x: 2, y: 4, pib: 68, pop: 1.74, infra: 49, aprovacao: 44, vocacao: "Agronegócio & Energia" },
    { uf: "PA", nome: "Pará", regiao: "Norte", x: 4, y: 2, pib: 265, pop: 8.66, infra: 45, aprovacao: 54, vocacao: "Mineração & Energia" },
    { uf: "AP", nome: "Amapá", regiao: "Norte", x: 5, y: 1, pib: 25, pop: 0.80, infra: 41, aprovacao: 51, vocacao: "Logística Norte & Serviços" },
    { uf: "TO", nome: "Tocantins", regiao: "Norte", x: 5, y: 4, pib: 62, pop: 1.57, infra: 52, aprovacao: 50, vocacao: "Matopiba & Agro" },

    // NORDESTE
    { uf: "MA", nome: "Maranhão", regiao: "Nordeste", x: 6, y: 2, pib: 145, pop: 7.01, infra: 46, aprovacao: 61, vocacao: "Portos (Itaqui) & Grãos" },
    { uf: "PI", nome: "Piauí", regiao: "Nordeste", x: 7, y: 3, pib: 76, pop: 3.37, infra: 47, aprovacao: 63, vocacao: "Energia Renovável & Agro" },
    { uf: "CE", nome: "Ceará", regiao: "Nordeste", x: 8, y: 2, pib: 225, pop: 9.23, infra: 58, aprovacao: 60, vocacao: "Hidrogênio Verde, Turismo & Indústria" },
    { uf: "RN", nome: "Rio Grande do Norte", regiao: "Nordeste", x: 9, y: 2, pib: 95, pop: 3.44, infra: 55, aprovacao: 58, vocacao: "Energia Eólica, Petróleo & Turismo" },
    { uf: "PB", nome: "Paraíba", regiao: "Nordeste", x: 9, y: 3, pib: 92, pop: 4.14, infra: 54, aprovacao: 59, vocacao: "Serviços, Tecnologia & Turismo" },
    { uf: "PE", nome: "Pernambuco", regiao: "Nordeste", x: 8, y: 4, pib: 262, pop: 9.53, infra: 59, aprovacao: 58, vocacao: "Porto de Suape, Indústria & Serviços" },
    { uf: "AL", nome: "Alagoas", regiao: "Nordeste", x: 9, y: 4, pib: 84, pop: 3.22, infra: 51, aprovacao: 56, vocacao: "Sucroenergético & Turismo" },
    { uf: "SE", nome: "Sergipe", regiao: "Nordeste", x: 8, y: 5, pib: 58, pop: 2.29, infra: 54, aprovacao: 57, vocacao: "Gás Natural & Serviços" },
    { uf: "BA", nome: "Bahia", regiao: "Nordeste", x: 7, y: 5, pib: 425, pop: 14.85, infra: 57, aprovacao: 62, vocacao: "Petroquímica, Agro, Indústria & Turismo" },

    // CENTRO-OESTE
    { uf: "MT", nome: "Mato Grosso", regiao: "Centro-Oeste", x: 3, y: 5, pib: 285, pop: 3.83, infra: 56, aprovacao: 42, vocacao: "Potência Agroexportadora" },
    { uf: "MS", nome: "Mato Grosso do Sul", regiao: "Centro-Oeste", x: 4, y: 7, pib: 175, pop: 2.90, infra: 60, aprovacao: 45, vocacao: "Celulose, Pecuária & Bioenergia" },
    { uf: "GO", nome: "Goiás", regiao: "Centro-Oeste", x: 5, y: 6, pib: 335, pop: 7.35, infra: 63, aprovacao: 46, vocacao: "Agroindústria & Farmacêutica" },
    { uf: "DF", nome: "Distrito Federal", regiao: "Centro-Oeste", x: 6, y: 6, pib: 345, pop: 2.98, infra: 76, aprovacao: 49, vocacao: "Administração Pública & Serviços" },

    // SUDESTE
    { uf: "MG", nome: "Minas Gerais", regiao: "Sudeste", x: 6, y: 7, pib: 980, pop: 21.32, infra: 65, aprovacao: 51, vocacao: "Mineração, Indústria & Agro" },
    { uf: "ES", nome: "Espírito Santo", regiao: "Sudeste", x: 7, y: 7, pib: 205, pop: 4.10, infra: 67, aprovacao: 50, vocacao: "Portos, Siderurgia & Petróleo" },
    { uf: "RJ", nome: "Rio de Janeiro", regiao: "Sudeste", x: 7, y: 8, pib: 1180, pop: 17.21, infra: 68, aprovacao: 49, vocacao: "Petróleo & Gás, Defesa & Serviços" },
    { uf: "SP", nome: "São Paulo", regiao: "Sudeste", x: 5, y: 8, pib: 3450, pop: 45.97, infra: 81, aprovacao: 48, vocacao: "Centro Financeiro, Indústria & Tecnologia" },

    // SUL
    { uf: "PR", nome: "Paraná", regiao: "Sul", x: 5, y: 9, pib: 675, pop: 11.82, infra: 73, aprovacao: 44, vocacao: "Agroindústria, Energia & Automotiva" },
    { uf: "SC", nome: "Santa Catarina", regiao: "Sul", x: 5, y: 10, pib: 515, pop: 8.05, infra: 75, aprovacao: 41, vocacao: "Indústria Têxtil/Metalúrgica, Tech & Portos" },
    { uf: "RS", nome: "Rio Grande do Sul", regiao: "Sul", x: 4, y: 11, pib: 655, pop: 11.22, infra: 69, aprovacao: 47, vocacao: "Indústria, Grãos & Metalmecânica" }
  ],

  // Bancadas do Congresso Nacional (Total: 513 Deputados / 81 Senadores)
  bancadas: [
    { id: "centrao", nome: "Bloco do Centro (Centrão)", deputados: 185, senadores: 29, eixoEcon: 0.3, eixoSoc: 0.4, apoioBase: 50, pragmatism: 0.9 },
    { id: "direita", nome: "Oposição / Direita Liberal-Conservadora", deputados: 115, senadores: 19, eixoEcon: 1.5, eixoSoc: 1.6, apoioBase: 35, pragmatism: 0.4 },
    { id: "esquerda", nome: "Federação Progressista / Esquerda", deputados: 108, senadores: 16, eixoEcon: -1.5, eixoSoc: -1.5, apoioBase: 55, pragmatism: 0.4 },
    { id: "agro", nome: "Frente Parlamentar da Agropecuária (FPA)", deputados: 55, senadores: 9, eixoEcon: 1.0, eixoSoc: 0.8, apoioBase: 45, pragmatism: 0.7 },
    { id: "evangelica", nome: "Frente Evangélica", deputados: 30, senadores: 5, eixoEcon: 0.2, eixoSoc: 1.8, apoioBase: 45, pragmatism: 0.6 },
    { id: "bala", nome: "Bancada da Segurança & Defesa", deputados: 20, senadores: 3, eixoEcon: 0.4, eixoSoc: 1.5, apoioBase: 48, pragmatism: 0.5 }
  ],

  // Grupos de Interesse da Sociedade (Estilo Victoria 3)
  gruposSociais: [
    { id: "trabalhadores", nome: "Trabalhadores Urbanos", peso: 28, satisfacao: 52 },
    { id: "renda_baixa", nome: "Base Popular & Informais", peso: 26, satisfacao: 56 },
    { id: "classe_media", nome: "Classe Média & Serviços", peso: 20, satisfacao: 48 },
    { id: "industria", nome: "Indústria & Mercado Financeiro", peso: 10, satisfacao: 49 },
    { id: "agro_pop", nome: "Produtores Rurais & Agro", peso: 8, satisfacao: 47 },
    { id: "servidores", nome: "Funcionalismo Público", peso: 5, satisfacao: 51 },
    { id: "militares", nome: "Forças Armadas", peso: 3, satisfacao: 54 }
  ],

  // Relações Geopolíticas Iniciais (-100 a +100)
  diplomacia: [
    { id: "mercosul", nome: "MERCOSUL & América do Sul", relacao: 68, comercio: "Alto" },
    { id: "brics", nome: "BRICS+ (China, Índia, Rússia)", relacao: 64, comercio: "Muito Alto" },
    { id: "eua", nome: "Estados Unidos", relacao: 52, comercio: "Alto" },
    { id: "ue", nome: "União Europeia", relacao: 55, comercio: "Médio-Alto" }
  ]
};
