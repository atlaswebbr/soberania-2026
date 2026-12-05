// =====================================================================
// SOBERANIA 2026 - BANCO DE DADOS MESTRE (v3.0)
// A Fusão Definitiva: HoI4 + Vic3 + AoH3 + Planalto
// =====================================================================

window.DADOS_BRASIL = {
    
    // 1. MACROECONOMIA INICIAL (Vic3 / Planalto)
    economiaInicial: {
        tesouroNacional: 150.0,     // R$ Bilhões em caixa
        dividaPublica: 5800.0,      // R$ Bilhões (aprox 76% do PIB)
        pib: 7600.0,                // R$ Bilhões
        inflacao: 4.5,
        selic: 11.25,
        desemprego: 7.8,
        cambio: 5.50,               // USD/BRL
    },

    // 2. OS 27 ESTADOS E SUAS PROVÍNCIAS (AoH3 / HoI4)
    // Cada estado tem recursos, população e slots de construção.
    estados: [
        { uf: "AC", nome: "Acre", regiao: "Norte", pop: 0.9, 
          recursos: { borracha: 20, madeira: 50 }, infraestrutura: 35, 
          slotsCivis: 2, slotsMilitares: 1, baseMilitar: 1, lealdade: 50 },
        { uf: "AM", nome: "Amazonas", regiao: "Norte", pop: 4.3, 
          recursos: { borracha: 40, madeira: 80, bauxita: 30 }, infraestrutura: 40, 
          slotsCivis: 4, slotsMilitares: 2, baseMilitar: 2, lealdade: 55 },
        { uf: "PA", nome: "Pará", regiao: "Norte", pop: 8.7, 
          recursos: { minerioFerro: 150, bauxita: 80, madeira: 100 }, infraestrutura: 45, 
          slotsCivis: 6, slotsMilitares: 2, baseMilitar: 3, lealdade: 52 },
        { uf: "BA", nome: "Bahia", regiao: "Nordeste", pop: 14.9, 
          recursos: { petroleo: 50, agricultura: 100, minerioFerro: 40 }, infraestrutura: 55, 
          slotsCivis: 10, slotsMilitares: 4, baseMilitar: 4, lealdade: 60 },
        { uf: "PE", nome: "Pernambuco", regiao: "Nordeste", pop: 9.6, 
          recursos: { agricultura: 60, sal: 20 }, infraestrutura: 60, 
          slotsCivis: 8, slotsMilitares: 3, baseMilitar: 4, lealdade: 58 },
        { uf: "MG", nome: "Minas Gerais", regiao: "Sudeste", pop: 21.4, 
          recursos: { minerioFerro: 300, bauxita: 50, agricultura: 120 }, infraestrutura: 70, 
          slotsCivis: 15, slotsMilitares: 6, baseMilitar: 5, lealdade: 50 },
        { uf: "RJ", nome: "Rio de Janeiro", regiao: "Sudeste", pop: 17.3, 
          recursos: { petroleo: 400, pesca: 50 }, infraestrutura: 75, 
          slotsCivis: 12, slotsMilitares: 8, baseMilitar: 10, lealdade: 45 },
        { uf: "SP", nome: "São Paulo", regiao: "Sudeste", pop: 46.6, 
          recursos: { agricultura: 150, industriaBase: 100 }, infraestrutura: 85, 
          slotsCivis: 35, slotsMilitares: 15, baseMilitar: 8, lealdade: 48 },
        { uf: "PR", nome: "Paraná", regiao: "Sul", pop: 11.5, 
          recursos: { agricultura: 200, madeira: 80 }, infraestrutura: 72, 
          slotsCivis: 12, slotsMilitares: 4, baseMilitar: 4, lealdade: 42 },
        { uf: "RS", nome: "Rio Grande do Sul", regiao: "Sul", pop: 11.4, 
          recursos: { agricultura: 180, industriaBase: 60 }, infraestrutura: 70, 
          slotsCivis: 14, slotsMilitares: 5, baseMilitar: 6, lealdade: 40 },
        { uf: "MT", nome: "Mato Grosso", regiao: "Centro-Oeste", pop: 3.6, 
          recursos: { agricultura: 400, madeira: 60 }, infraestrutura: 55, 
          slotsCivis: 6, slotsMilitares: 2, baseMilitar: 2, lealdade: 45 },
        // ... (Outros estados seguem a mesma lógica de dados densos)
    ],

    // 3. CLASSES SOCIAIS E GRUPOS DE INTERESSE (Vic3 + Planalto)
    populacao: [
        { id: "elite", nome: "Burguesia & Latifundiários", popNacional: 5, renda: 45000, satisfacao: 50, ideologia: "Direita" },
        { id: "classe_media", nome: "Classe Média Urbana", popNacional: 25, renda: 6000, satisfacao: 45, ideologia: "Centro" },
        { id: "trabalhadores", nome: "Operariado & Serviços", popNacional: 40, renda: 2500, satisfacao: 40, ideologia: "Esquerda" },
        { id: "pobres", nome: "Informais & Desempregados", popNacional: 30, renda: 800, satisfacao: 35, ideologia: "Esquerda" },
        { id: "ruralistas", nome: "Trabalhadores Rurais", popNacional: 15, renda: 1500, satisfacao: 40, ideologia: "Centro" },
        { id: "militares", nome: "Forças Armadas", popNacional: 1, renda: 8000, satisfacao: 60, ideologia: "Nacionalista" }
    ],

    // 4. BANCADAS DO CONGRESSO E SENADO (Planalto / Vic3)
    congresso: {
        deputados: 513,
        senadores: 81,
        bancadas: [
            { id: "agro", nome: "Frente Agropecuária", deputados: 120, senadores: 25, forca: 75, ideologia: "Direita", interesses: ["ruralistas", "elite"] },
            { id: "evangelica", nome: "Bancada Evangélica", deputados: 95, senadores: 15, forca: 60, ideologia: "Conservador", interesses: ["pobres", "classe_media"] },
            { id: "centrao", nome: "Centrão (Fisiologista)", deputados: 150, senadores: 20, forca: 85, ideologia: "Pragmático", interesses: ["elite"] },
            { id: "esquerda", nome: "Esquerda & Sindicatos", deputados: 80, senadores: 10, forca: 55, ideologia: "Esquerda", interesses: ["trabalhadores", "pobres"] },
            { id: "bala", nome: "Bancada da Bala", deputados: 40, senadores: 5, forca: 45, ideologia: "Nacionalista", interesses: ["militares", "elite"] },
            { id: "mercado", nome: "Liberalistas", deputados: 28, senadores: 6, forca: 50, ideologia: "Direita", interesses: ["elite", "classe_media"] }
        ]
    },

    // 5. FOCOS NACIONAIS (HoI4) - Árvores de Decisão
    focosNacionais: [
        { id: "industria_base", nome: "Criação da Indústria de Base", custo: 50, tempo: 3, desc: "Invista na siderurgia nacional para não depender de importações.", efeito: { bonusPIBIndustrial: 0.1 } },
        { id: "reforma_agraria", nome: "Reforma Agrária", custo: 80, tempo: 4, desc: "Distribuir terras para acalmar o campo.", efeito: { satisfacaoPobres: 15, satisfacaoElite: -20 } },
        { id: "rodovia_transamazonica", nome: "Pavimentar a Transamazônica", custo: 100, tempo: 5, desc: "Conectar o Norte ao resto do país.", efeito: { infraestruturaNorte: 20 } },
        { id: "modernizacao_militar", nome: "Modernização das Forças Armadas", custo: 70, tempo: 3, desc: "Comprar novos caças e tanques.", efeito: { poderMilitar: 15, satisfacaoMilitares: 20 } }
    ],

    // 6. TECNOLOGIAS (HoI4 / AoH3)
    tecnologias: [
        { id: "agricultura_intensiva", nome: "Agricultura Intensiva", categoria: "Sociedade", custo: 100, efeito: { producaoAgro: 1.2 } },
        { id: "aco_bessemer", nome: "Aço Bessemer", categoria: "Indústria", custo: 150, efeito: { producaoIndustrial: 1.25 } },
        { id: "radar", nome: "Tecnologia de Radar", categoria: "Militar", custo: 200, efeito: { poderAereo: 1.3 } },
        { id: "biotecnologia", nome: "Sementes Transgênicas", categoria: "Sociedade", custo: 250, efeito: { producaoAgro: 1.5, satisfacaoElite: 5 } },
        { id: "computacao", nome: "Computação em Nuvem", categoria: "Indústria", custo: 300, efeito: { eficienciaBurocracia: 1.4 } }
    ],

    // 7. LEIS E POLÍTICAS (Vic3)
    leis: {
        economia: [
            { id: "intervencionista", nome: "Estado Intervencionista", desc: "O governo controla setores estratégicos.", efeito: { pibEstatal: 20 } },
            { id: "laissez_faire", nome: "Livre Mercado", desc: "Sem intervenção estatal.", efeito: { pibPrivado: 20 } }
        ],
        comercio: [
            { id: "protecionismo", nome: "Protecionismo", desc: "Taxas altas para importação.", efeito: { tarifaImportacao: 20, satisfacaoIndustria: 10 } },
            { id: "livre_comercio", nome: "Livre Comércio", desc: "Abertura de mercado.", efeito: { tarifaImportacao: 0, satisfacaoElite: 10 } }
        ],
        militar: [
            { id: "voluntario", nome: "Serviço Voluntário", desc: "Exército profissional.", efeito: { custoMilitar: 10 } },
            { id: "obrigatorio", nome: "Serviço Militar Obrigatório", desc: "Todos os homens servem.", efeito: { poderMilitar: 20, satisfacaoPobres: -10 } }
        ]
    },

    // 8. DIPLOMACIA E GEOPOLÍTICA (AoH3)
    paises: [
        { id: "eua", nome: "Estados Unidos", relacao: 60, forcaEconomica: 100, forcaMilitar: 100, ideologia: "Capitalista" },
        { id: "china", nome: "China", relacao: 65, forcaEconomica: 90, forcaMilitar: 85, ideologia: "Comunista" },
        { id: "argentina", nome: "Argentina", relacao: 50, forcaEconomica: 30, forcaMilitar: 20, ideologia: "Peronista" },
        { id: "ue", nome: "União Europeia", relacao: 55, forcaEconomica: 80, forcaMilitar: 60, ideologia: "Social-Democracia" },
        { id: "russia", nome: "Rússia", relacao: 45, forcaEconomica: 40, forcaMilitar: 75, ideologia: "Autoritário" }
    ]
};
