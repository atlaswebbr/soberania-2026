// =====================================================================
// SOBERANIA 2026 - BANCO DE DADOS MESTRE (v4.0)
// A Fusão Definitiva: HoI4 + Vic3 + AoH3 + Planalto (Densidade Máxima)
// =====================================================================

window.DADOS_BRASIL = {
    
    // -----------------------------------------------------------------
    // 1. MACROECONOMIA E INDICADORES INICIAIS
    // -----------------------------------------------------------------
    economiaInicial: {
        tesouroNacional: 150.0,     // R$ Bilhões em caixa
        dividaPublica: 5800.0,      // R$ Bilhões
        pib: 7600.0,                // R$ Bilhões
        inflacao: 4.5,
        selic: 11.25,
        desemprego: 7.8,
        cambio: 5.50,               // USD/BRL
        riscoPais: 250,             // Pontos base
        reservasInternacionais: 355.0 // US$ Bilhões
    },

    // -----------------------------------------------------------------
    // 2. A GEOGRAFIA E ECONOMIA (MICRO-REGIÕES / PROVÍNCIAS)
    // 27 Estados, divididos em Províncias para Construção (AoH3)
    // -----------------------------------------------------------------
    estados: [
        {
            uf: "AC", nome: "Acre", regiao: "Norte", lealdade: 48,
            provincias: [
                { id: "AC-01", nome: "Rio Branco", pop: 0.4, terreno: "Floresta", recursos: { borracha: 20, madeira: 10 }, infra: 40, slotsCivis: 1, slotsMilit: 1 },
                { id: "AC-02", nome: "Cruzeiro do Sul", pop: 0.1, terreno: "Floresta", recursos: { madeira: 15 }, infra: 25, slotsCivis: 1, slotsMilit: 0 },
                { id: "AC-03", nome: "Sena Madureira", pop: 0.1, terreno: "Floresta", recursos: { borracha: 10 }, infra: 20, slotsCivis: 0, slotsMilit: 1 }
            ]
        },
        {
            uf: "AM", nome: "Amazonas", regiao: "Norte", lealdade: 55,
            provincias: [
                { id: "AM-01", nome: "Manaus", pop: 2.2, terreno: "Urbano", recursos: { eletronicos: 50, industria: 30 }, infra: 65, slotsCivis: 3, slotsMilit: 1 },
                { id: "AM-02", nome: "Parintins", pop: 0.2, terreno: "Floresta", recursos: { agricultura: 10, madeira: 20 }, infra: 30, slotsCivis: 1, slotsMilit: 0 },
                { id: "AM-03", nome: "Tefé", pop: 0.1, terreno: "Floresta", recursos: { madeira: 30, petroleo: 5 }, infra: 25, slotsCivis: 0, slotsMilit: 1 },
                { id: "AM-04", nome: "Itacoatiara", pop: 0.1, terreno: "Floresta", recursos: { soja: 15, madeira: 15 }, infra: 40, slotsCivis: 1, slotsMilit: 0 }
            ]
        },
        {
            uf: "RR", nome: "Roraima", regiao: "Norte", lealdade: 45,
            provincias: [
                { id: "RR-01", nome: "Boa Vista", pop: 0.4, terreno: "Savana", recursos: { agricultura: 15 }, infra: 45, slotsCivis: 1, slotsMilit: 1 },
                { id: "RR-02", nome: "Rorainópolis", pop: 0.1, terreno: "Floresta", recursos: { madeira: 20 }, infra: 20, slotsCivis: 1, slotsMilit: 0 }
            ]
        },
        {
            uf: "RO", nome: "Rondônia", regiao: "Norte", lealdade: 44,
            provincias: [
                { id: "RO-01", nome: "Porto Velho", pop: 0.5, terreno: "Floresta", recursos: { madeira: 25, energia: 15 }, infra: 50, slotsCivis: 2, slotsMilit: 1 },
                { id: "RO-02", nome: "Ji-Paraná", pop: 0.2, terreno: "Floresta", recursos: { cafe: 20, gado: 30 }, infra: 45, slotsCivis: 1, slotsMilit: 0 }
            ]
        },
        {
            uf: "PA", nome: "Pará", regiao: "Norte", lealdade: 52,
            provincias: [
                { id: "PA-01", nome: "Belém", pop: 2.1, terreno: "Urbano", recursos: { industria: 20, pesca: 15 }, infra: 60, slotsCivis: 3, slotsMilit: 1 },
                { id: "PA-02", nome: "Parauapebas", pop: 0.3, terreno: "Selva", recursos: { ferro: 200, ouro: 50, cobre: 40 }, infra: 55, slotsCivis: 2, slotsMilit: 1 },
                { id: "PA-03", nome: "Santarém", pop: 0.3, terreno: "Floresta", recursos: { soja: 60, madeira: 20 }, infra: 40, slotsCivis: 1, slotsMilit: 1 },
                { id: "PA-04", nome: "Marabá", pop: 0.3, terreno: "Floresta", recursos: { ferro: 100, madeira: 30 }, infra: 45, slotsCivis: 2, slotsMilit: 0 }
            ]
        },
        {
            uf: "AP", nome: "Amapá", regiao: "Norte", lealdade: 51,
            provincias: [
                { id: "AP-01", nome: "Macapá", pop: 0.5, terreno: "Floresta", recursos: { pesca: 20, manganes: 30 }, infra: 45, slotsCivis: 1, slotsMilit: 1 },
                { id: "AP-02", nome: "Santana", pop: 0.1, terreno: "Floresta", recursos: { madeira: 15 }, infra: 30, slotsCivis: 1, slotsMilit: 0 }
            ]
        },
        {
            uf: "TO", nome: "Tocantins", regiao: "Norte", lealdade: 50,
            provincias: [
                { id: "TO-01", nome: "Palmas", pop: 0.3, terreno: "Cerrado", recursos: { soja: 40, gado: 50 }, infra: 60, slotsCivis: 2, slotsMilit: 1 },
                { id: "TO-02", nome: "Araguaína", pop: 0.2, terreno: "Cerrado", recursos: { gado: 80, agricultura: 20 }, infra: 50, slotsCivis: 1, slotsMilit: 0 }
            ]
        },
        {
            uf: "MA", nome: "Maranhão", regiao: "Nordeste", lealdade: 61,
            provincias: [
                { id: "MA-01", nome: "São Luís", pop: 1.1, terreno: "Urbano", recursos: { industria: 20, pesca: 10 }, infra: 55, slotsCivis: 2, slotsMilit: 1 },
                { id: "MA-02", nome: "Imperatriz", pop: 0.4, terreno: "Cerrado", recursos: { soja: 50, madeira: 20 }, infra: 45, slotsCivis: 1, slotsMilit: 0 },
                { id: "MA-03", nome: "Balsas", pop: 0.2, terreno: "Cerrado", recursos: { soja: 120, algodao: 40 }, infra: 40, slotsCivis: 2, slotsMilit: 0 }
            ]
        },
        {
            uf: "PI", nome: "Piauí", regiao: "Nordeste", lealdade: 63,
            provincias: [
                { id: "PI-01", nome: "Teresina", pop: 0.8, terreno: "Urbano", recursos: { industria: 10 }, infra: 55, slotsCivis: 2, slotsMilit: 1 },
                { id: "PI-02", nome: "Parnaíba", pop: 0.2, terreno: "Litoral", recursos: { pesca: 15, energia: 20 }, infra: 45, slotsCivis: 1, slotsMilit: 0 },
                { id: "PI-03", nome: "Uruçuí", pop: 0.1, terreno: "Cerrado", recursos: { soja: 80, algodao: 30 }, infra: 30, slotsCivis: 1, slotsMilit: 0 }
            ]
        },
        {
            uf: "CE", nome: "Ceará", regiao: "Nordeste", lealdade: 60,
            provincias: [
                { id: "CE-01", nome: "Fortaleza", pop: 2.7, terreno: "Urbano", recursos: { turismo: 30, industria: 25 }, infra: 65, slotsCivis: 3, slotsMilit: 1 },
                { id: "CE-02", nome: "Caucaia", pop: 0.5, terreno: "Litoral", recursos: { industria: 15 }, infra: 50, slotsCivis: 1, slotsMilit: 0 },
                { id: "CE-03", nome: "Juazeiro do Norte", pop: 0.5, terreno: "Sertao", recursos: { agricultura: 10, turismo: 10 }, infra: 45, slotsCivis: 1, slotsMilit: 1 },
                { id: "CE-04", nome: "Pecém", pop: 0.1, terreno: "Litoral", recursos: { energia: 40, logistica: 50 }, infra: 60, slotsCivis: 2, slotsMilit: 0 }
            ]
        },
        {
            uf: "RN", nome: "Rio Grande do Norte", regiao: "Nordeste", lealdade: 58,
            provincias: [
                { id: "RN-01", nome: "Natal", pop: 0.8, terreno: "Urbano", recursos: { turismo: 20 }, infra: 60, slotsCivis: 1, slotsMilit: 1 },
                { id: "RN-02", nome: "Mossoró", pop: 0.3, terreno: "Sertao", recursos: { petroleo: 40, sal: 30 }, infra: 50, slotsCivis: 2, slotsMilit: 0 },
                { id: "RN-03", nome: "Areia Branca", pop: 0.1, terreno: "Litoral", recursos: { energia: 30 }, infra: 40, slotsCivis: 1, slotsMilit: 0 }
            ]
        },
        {
            uf: "PB", nome: "Paraíba", regiao: "Nordeste", lealdade: 59,
            provincias: [
                { id: "PB-01", nome: "João Pessoa", pop: 0.8, terreno: "Urbano", recursos: { turismo: 20 }, infra: 60, slotsCivis: 2, slotsMilit: 1 },
                { id: "PB-02", nome: "Campina Grande", pop: 0.4, terreno: "Agreste", recursos: { industria: 15 }, infra: 55, slotsCivis: 1, slotsMilit: 0 },
                { id: "PB-03", nome: "Patos", pop: 0.1, terreno: "Sertao", recursos: { agricultura: 10 }, infra: 35, slotsCivis: 1, slotsMilit: 0 }
            ]
        },
        {
            uf: "PE", nome: "Pernambuco", regiao: "Nordeste", lealdade: 58,
            provincias: [
                { id: "PE-01", nome: "Recife", pop: 1.6, terreno: "Urbano", recursos: { industria: 30, turismo: 20 }, infra: 70, slotsCivis: 3, slotsMilit: 1 },
                { id: "PE-02", nome: "Ipojuca", pop: 0.1, terreno: "Litoral", recursos: { petroquimica: 80, logistica: 60 }, infra: 65, slotsCivis: 3, slotsMilit: 0 },
                { id: "PE-03", nome: "Caruaru", pop: 0.3, terreno: "Agreste", recursos: { industria: 20, agricultura: 15 }, infra: 50, slotsCivis: 1, slotsMilit: 1 },
                { id: "PE-04", nome: "Petrolina", pop: 0.3, terreno: "Sertao", recursos: { agricultura: 100, frutas: 50 }, infra: 55, slotsCivis: 2, slotsMilit: 0 }
            ]
        },
        {
            uf: "AL", nome: "Alagoas", regiao: "Nordeste", lealdade: 56,
            provincias: [
                { id: "AL-01", nome: "Maceió", pop: 1.0, terreno: "Urbano", recursos: { turismo: 20, industria: 10 }, infra: 60, slotsCivis: 2, slotsMilit: 1 },
                { id: "AL-02", nome: "Arapiraca", pop: 0.2, terreno: "Agreste", recursos: { fumo: 30, agricultura: 20 }, infra: 45, slotsCivis: 1, slotsMilit: 0 },
                { id: "AL-03", nome: "Marechal Deodoro", pop: 0.1, terreno: "Litoral", recursos: { quimica: 40 }, infra: 50, slotsCivis: 1, slotsMilit: 0 }
            ]
        },
        {
            uf: "SE", nome: "Sergipe", regiao: "Nordeste", lealdade: 57,
            provincias: [
                { id: "SE-01", nome: "Aracaju", pop: 0.6, terreno: "Urbano", recursos: { turismo: 15 }, infra: 60, slotsCivis: 2, slotsMilit: 1 },
                { id: "SE-02", nome: "Nossa Senhora do Socorro", pop: 0.2, terreno: "Litoral", recursos: { petroleo: 30, gas: 20 }, infra: 45, slotsCivis: 1, slotsMilit: 0 }
            ]
        },
        {
            uf: "BA", nome: "Bahia", regiao: "Nordeste", lealdade: 62,
            provincias: [
                { id: "BA-01", nome: "Salvador", pop: 2.9, terreno: "Urbano", recursos: { turismo: 40, industria: 20 }, infra: 70, slotsCivis: 4, slotsMilit: 2 },
                { id: "BA-02", nome: "Camaçari", pop: 0.3, terreno: "Litoral", recursos: { petroquimica: 150, industria: 80 }, infra: 75, slotsCivis: 4, slotsMilit: 1 },
                { id: "BA-03", nome: "Feira de Santana", pop: 0.6, terreno: "Agreste", recursos: { industria: 40, agricultura: 30 }, infra: 60, slotsCivis: 2, slotsMilit: 1 },
                { id: "BA-04", nome: "Barreiras", pop: 0.2, terreno: "Cerrado", recursos: { soja: 200, algodao: 100 }, infra: 55, slotsCivis: 2, slotsMilit: 0 },
                { id: "BA-05", nome: "Vitória da Conquista", pop: 0.3, terreno: "Sertao", recursos: { cafe: 50, gado: 40 }, infra: 50, slotsCivis: 1, slotsMilit: 0 }
            ]
        },
        {
            uf: "MT", nome: "Mato Grosso", regiao: "Centro-Oeste", lealdade: 42,
            provincias: [
                { id: "MT-01", nome: "Cuiabá", pop: 0.6, terreno: "Cerrado", recursos: { logistica: 30 }, infra: 60, slotsCivis: 2, slotsMilit: 1 },
                { id: "MT-02", nome: "Sorriso", pop: 0.1, terreno: "Cerrado", recursos: { soja: 300, milho: 150 }, infra: 65, slotsCivis: 3, slotsMilit: 0 },
                { id: "MT-03", nome: "Rondonópolis", pop: 0.2, terreno: "Cerrado", recursos: { soja: 200, algodao: 100 }, infra: 60, slotsCivis: 2, slotsMilit: 0 },
                { id: "MT-04", nome: "Sinop", pop: 0.1, terreno: "Floresta", recursos: { madeira: 50, soja: 100 }, infra: 50, slotsCivis: 1, slotsMilit: 0 }
            ]
        },
        {
            uf: "MS", nome: "Mato Grosso do Sul", regiao: "Centro-Oeste", lealdade: 45,
            provincias: [
                { id: "MS-01", nome: "Campo Grande", pop: 0.9, terreno: "Cerrado", recursos: { agricultura: 20, industria: 10 }, infra: 65, slotsCivis: 2, slotsMilit: 1 },
                { id: "MS-02", nome: "Três Lagoas", pop: 0.1, terreno: "Cerrado", recursos: { celulose: 150, madeira: 50 }, infra: 60, slotsCivis: 3, slotsMilit: 0 },
                { id: "MS-03", nome: "Dourados", pop: 0.2, terreno: "Cerrado", recursos: { soja: 100, gado: 80 }, infra: 55, slotsCivis: 2, slotsMilit: 0 },
                { id: "MS-04", nome: "Corumbá", pop: 0.1, terreno: "Pantanal", recursos: { minerioFerro: 60, manganes: 40 }, infra: 40, slotsCivis: 1, slotsMilit: 1 }
            ]
        },
        {
            uf: "GO", nome: "Goiás", regiao: "Centro-Oeste", lealdade: 46,
            provincias: [
                { id: "GO-01", nome: "Goiânia", pop: 1.5, terreno: "Cerrado", recursos: { industria: 30, agricultura: 20 }, infra: 70, slotsCivis: 3, slotsMilit: 1 },
                { id: "GO-02", nome: "Anápolis", pop: 0.4, terreno: "Cerrado", recursos: { farmaceutica: 100, industria: 50 }, infra: 65, slotsCivis: 3, slotsMilit: 1 },
                { id: "GO-03", nome: "Rio Verde", pop: 0.2, terreno: "Cerrado", recursos: { soja: 250, milho: 100, gado: 80 }, infra: 60, slotsCivis: 2, slotsMilit: 0 },
                { id: "GO-04", nome: "Catalão", pop: 0.1, terreno: "Cerrado", recursos: { minerioFerro: 80, fosfato: 50 }, infra: 55, slotsCivis: 1, slotsMilit: 0 }
            ]
        },
        {
            uf: "DF", nome: "Distrito Federal", regiao: "Centro-Oeste", lealdade: 49,
            provincias: [
                { id: "DF-01", nome: "Plano Piloto", pop: 1.5, terreno: "Urbano", recursos: { burocracia: 100, servicos: 50 }, infra: 90, slotsCivis: 3, slotsMilit: 2 },
                { id: "DF-02", nome: "Taguatinga", pop: 0.6, terreno: "Urbano", recursos: { servicos: 20 }, infra: 75, slotsCivis: 1, slotsMilit: 0 },
                { id: "DF-03", nome: "Ceilândia", pop: 0.5, terreno: "Urbano", recursos: { servicos: 15 }, infra: 65, slotsCivis: 1, slotsMilit: 0 }
            ]
        },
        {
            uf: "MG", nome: "Minas Gerais", regiao: "Sudeste", lealdade: 51,
            provincias: [
                { id: "MG-01", nome: "Belo Horizonte", pop: 2.5, terreno: "Urbano", recursos: { industria: 50, servicos: 40 }, infra: 75, slotsCivis: 4, slotsMilit: 2 },
                { id: "MG-02", nome: "Betim", pop: 0.4, terreno: "Urbano", recursos: { automotiva: 150, industria: 80 }, infra: 80, slotsCivis: 4, slotsMilit: 1 },
                { id: "MG-03", nome: "Uberlândia", pop: 0.7, terreno: "Cerrado", recursos: { logistica: 40, agricultura: 30 }, infra: 70, slotsCivis: 2, slotsMilit: 1 },
                { id: "MG-04", nome: "Itabira", pop: 0.1, terreno: "Serra", recursos: { minerioFerro: 300, ouro: 20 }, infra: 60, slotsCivis: 2, slotsMilit: 0 },
                { id: "MG-05", nome: "Juiz de Fora", pop: 0.6, terreno: "Serra", recursos: { industria: 30 }, infra: 65, slotsCivis: 2, slotsMilit: 1 }
            ]
        },
        {
            uf: "ES", nome: "Espírito Santo", regiao: "Sudeste", lealdade: 50,
            provincias: [
                { id: "ES-01", nome: "Vitória", pop: 0.4, terreno: "Litoral", recursos: { logistica: 80, petroleo: 40 }, infra: 75, slotsCivis: 2, slotsMilit: 1 },
                { id: "ES-02", nome: "Serra", pop: 0.5, terreno: "Litoral", recursos: { industria: 30 }, infra: 70, slotsCivis: 2, slotsMilit: 0 },
                { id: "ES-03", nome: "Anchieta", pop: 0.1, terreno: "Litoral", recursos: { minerioFerro: 100, logistica: 50 }, infra: 65, slotsCivis: 2, slotsMilit: 0 },
                { id: "ES-04", nome: "Linhares", pop: 0.2, terreno: "Litoral", recursos: { petroleo: 60, agricultura: 20 }, infra: 55, slotsCivis: 1, slotsMilit: 0 }
            ]
        },
        {
            uf: "RJ", nome: "Rio de Janeiro", regiao: "Sudeste", lealdade: 45,
            provincias: [
                { id: "RJ-01", nome: "Rio de Janeiro", pop: 6.7, terreno: "Urbano", recursos: { turismo: 60, servicos: 80 }, infra: 80, slotsCivis: 4, slotsMilit: 3 },
                { id: "RJ-02", nome: "Niterói", pop: 0.5, terreno: "Urbano", recursos: { servicos: 30 }, infra: 80, slotsCivis: 1, slotsMilit: 1 },
                { id: "RJ-03", nome: "Duque de Caxias", pop: 0.9, terreno: "Urbano", recursos: { petroquimica: 100, industria: 40 }, infra: 60, slotsCivis: 3, slotsMilit: 1 },
                { id: "RJ-04", nome: "Macaé", pop: 0.2, terreno: "Litoral", recursos: { petroleo: 400, gas: 200 }, infra: 70, slotsCivis: 3, slotsMilit: 0 },
                { id: "RJ-05", nome: "Resende", pop: 0.1, terreno: "Serra", recursos: { automotiva: 50, militar: 50 }, infra: 65, slotsCivis: 2, slotsMilit: 2 }
            ]
        },
        {
            uf: "SP", nome: "São Paulo", regiao: "Sudeste", lealdade: 48,
            provincias: [
                { id: "SP-01", nome: "São Paulo (Capital)", pop: 12.3, terreno: "Urbano", recursos: { financeiro: 200, servicos: 150, industria: 100 }, infra: 90, slotsCivis: 6, slotsMilit: 3 },
                { id: "SP-02", nome: "Campinas", pop: 1.2, terreno: "Urbano", recursos: { tecnologia: 120, industria: 80 }, infra: 85, slotsCivis: 4, slotsMilit: 1 },
                { id: "SP-03", nome: "Santos", pop: 0.4, terreno: "Litoral", recursos: { logistica: 150, portos: 100 }, infra: 85, slotsCivis: 3, slotsMilit: 1 },
                { id: "SP-04", nome: "São José dos Campos", pop: 0.7, terreno: "Vale", recursos: { aeroespacial: 150, tecnologia: 100 }, infra: 80, slotsCivis: 4, slotsMilit: 2 },
                { id: "SP-05", nome: "Ribeirão Preto", pop: 0.7, terreno: "Interior", recursos: { agricultura: 100, industria: 50 }, infra: 75, slotsCivis: 3, slotsMilit: 1 },
                { id: "SP-06", nome: "Sorocaba", pop: 0.7, terreno: "Interior", recursos: { industria: 80 }, infra: 75, slotsCivis: 3, slotsMilit: 0 }
            ]
        },
        {
            uf: "PR", nome: "Paraná", regiao: "Sul", lealdade: 44,
            provincias: [
                { id: "PR-01", nome: "Curitiba", pop: 1.9, terreno: "Urbano", recursos: { industria: 60, servicos: 40 }, infra: 80, slotsCivis: 4, slotsMilit: 1 },
                { id: "PR-02", nome: "Londrina", pop: 0.6, terreno: "Interior", recursos: { agricultura: 50, industria: 30 }, infra: 70, slotsCivis: 2, slotsMilit: 0 },
                { id: "PR-03", nome: "Maringá", pop: 0.4, terreno: "Interior", recursos: { agroindustria: 80 }, infra: 70, slotsCivis: 2, slotsMilit: 0 },
                { id: "PR-04", nome: "Foz do Iguaçu", pop: 0.2, terreno: "Litoral", recursos: { energia: 200, turismo: 50 }, infra: 75, slotsCivis: 2, slotsMilit: 1 },
                { id: "PR-05", nome: "Ponta Grossa", pop: 0.3, terreno: "Interior", recursos: { madeira: 60, industria: 30 }, infra: 65, slotsCivis: 2, slotsMilit: 0 }
            ]
        },
        {
            uf: "SC", nome: "Santa Catarina", regiao: "Sul", lealdade: 41,
            provincias: [
                { id: "SC-01", nome: "Florianópolis", pop: 0.5, terreno: "Litoral", recursos: { tecnologia: 50, turismo: 30 }, infra: 80, slotsCivis: 2, slotsMilit: 1 },
                { id: "SC-02", nome: "Joinville", pop: 0.6, terreno: "Litoral", recursos: { industria: 100, metalurgia: 60 }, infra: 75, slotsCivis: 3, slotsMilit: 1 },
                { id: "SC-03", nome: "Blumenau", pop: 0.4, terreno: "Vale", recursos: { textil: 80, tecnologia: 30 }, infra: 75, slotsCivis: 2, slotsMilit: 0 },
                { id: "SC-04", nome: "Chapecó", pop: 0.2, terreno: "Interior", recursos: { agroindustria: 150, gado: 80 }, infra: 65, slotsCivis: 2, slotsMilit: 0 },
                { id: "SC-05", nome: "Itajaí", pop: 0.3, terreno: "Litoral", recursos: { portos: 100, pesca: 40 }, infra: 70, slotsCivis: 2, slotsMilit: 0 }
            ]
        },
        {
            uf: "RS", nome: "Rio Grande do Sul", regiao: "Sul", lealdade: 40,
            provincias: [
                { id: "RS-01", nome: "Porto Alegre", pop: 1.5, terreno: "Urbano", recursos: { industria: 40, servicos: 30 }, infra: 80, slotsCivis: 3, slotsMilit: 1 },
                { id: "RS-02", nome: "Caxias do Sul", pop: 0.5, terreno: "Serra", recursos: { industria: 80, metalurgia: 50 }, infra: 75, slotsCivis: 3, slotsMilit: 0 },
                { id: "RS-03", nome: "Pelotas", pop: 0.3, terreno: "Litoral", recursos: { agricultura: 40, industria: 20 }, infra: 65, slotsCivis: 2, slotsMilit: 1 },
                { id: "RS-04", nome: "Rio Grande", pop: 0.2, terreno: "Litoral", recursos: { portos: 80, pesca: 50 }, infra: 70, slotsCivis: 2, slotsMilit: 1 },
                { id: "RS-05", nome: "Passo Fundo", pop: 0.2, terreno: "Interior", recursos: { agricultura: 100, soja: 80 }, infra: 60, slotsCivis: 1, slotsMilit: 0 }
            ]
        }
    ],

    // -----------------------------------------------------------------
    // 3. CLASSES SOCIAIS (VICTORIA 3)
    // -----------------------------------------------------------------
    populacao: [
        { id: "burguesia", nome: "Burguesia & Latifundiários", popNacional: 3, renda: 50000, satisfacao: 50, ideologia: "Direita", demanda: "Menos Impostos" },
        { id: "classe_media", nome: "Classe Média Urbana", popNacional: 25, renda: 6000, satisfacao: 45, ideologia: "Centro", demanda: "Segurança e Serviços" },
        { id: "operarios", nome: "Operariado Industrial", popNacional: 20, renda: 2500, satisfacao: 40, ideologia: "Esquerda", demanda: "Direitos Trabalhistas" },
        { id: "ruralistas", nome: "Trabalhadores Rurais", popNacional: 17, renda: 1800, satisfacao: 35, ideologia: "Centro", demanda: "Reforma Agrária" },
        { id: "servidores", nome: "Funcionalismo Público", popNacional: 10, renda: 5500, satisfacao: 55, ideologia: "Centro", demanda: "Aumento Salarial" },
        { id: "informais", nome: "Trabalhadores Informais", popNacional: 24, renda: 800, satisfacao: 30, ideologia: "Esquerda", demanda: "Auxílio Emergencial" },
        { id: "militares", nome: "Forças Armadas", popNacional: 1, renda: 8000, satisfacao: 60, ideologia: "Nacionalista", demanda: "Orçamento de Defesa" }
    ],

    // -----------------------------------------------------------------
    // 4. CONGRESSO NACIONAL (PLANALTO)
    // -----------------------------------------------------------------
    congresso: {
        deputados: 513,
        senadores: 81,
        bancadas: [
            { id: "agro", nome: "Frente Agropecuária", deputados: 120, senadores: 25, ideologiaEcon: 1.5, ideologiaSoc: 1.0, pragmatismo: 0.8, baseAliada: false, interesses: ["burguesia", "ruralistas"] },
            { id: "evangelica", nome: "Bancada Evangélica", deputados: 95, senadores: 15, ideologiaEcon: 0.5, ideologiaSoc: 1.8, pragmatismo: 0.6, baseAliada: false, interesses: ["classe_media", "informais"] },
            { id: "centrao", nome: "Centrão (Fisiologista)", deputados: 150, senadores: 20, ideologiaEcon: 0.0, ideologiaSoc: 0.0, pragmatismo: 0.95, baseAliada: true, interesses: ["burguesia", "servidores"] },
            { id: "esquerda", nome: "Esquerda & Sindicatos", deputados: 80, senadores: 10, ideologiaEcon: -1.5, ideologiaSoc: -1.0, pragmatismo: 0.4, baseAliada: false, interesses: ["operarios", "informais"] },
            { id: "bala", nome: "Bancada da Bala", deputados: 40, senadores: 5, ideologiaEcon: 0.8, ideologiaSoc: 1.5, pragmatismo: 0.5, baseAliada: false, interesses: ["militares", "burguesia"] },
            { id: "mercado", nome: "Liberalistas", deputados: 28, senadores: 6, ideologiaEcon: 2.0, ideologiaSoc: 0.0, pragmatismo: 0.4, baseAliada: false, interesses: ["burguesia", "classe_media"] }
        ]
    },

    // -----------------------------------------------------------------
    // 5. FOCOS NACIONAIS (HOI4)
    // -----------------------------------------------------------------
    focosNacionais: [
        // Ramo Econômico
        { id: "foco_industria_base", nome: "Indústria de Base", ramo: "Economia", custo: 50, tempo: 3, desc: "Invista na siderurgia nacional.", req: [], efeito: { bonusPIB: 0.05, satisfacao: { operarios: 10 } } },
        { id: "foco_agro_forte", nome: "Agro Forte", ramo: "Economia", custo: 50, tempo: 3, desc: "Modernizar o agronegócio.", req: [], efeito: { bonusPIB: 0.03, satisfacao: { ruralistas: 15, burguesia: 10 } } },
        { id: "foco_ferrovias", nome: "Malha Ferroviária", ramo: "Economia", custo: 100, tempo: 5, desc: "Conectar o interior aos portos.", req: ["foco_industria_base"], efeito: { bonusInfra: 10, bonusPIB: 0.04 } },
        // Ramo Militar
        { id: "foco_exercito", nome: "Modernização do Exército", ramo: "Militar", custo: 60, tempo: 4, desc: "Novos equipamentos.", req: [], efeito: { poderMilitar: 15 } },
        { id: "foco_naval", nome: "Amazônia Azul", ramo: "Militar", custo: 80, tempo: 5, desc: "Proteger a costa.", req: [], efeito: { poderNaval: 20 } },
        { id: "foco_nuclear", nome: "Programa Nuclear", ramo: "Militar", custo: 150, tempo: 8, desc: "Tecnologia de ponta.", req: ["foco_exercito"], efeito: { poderMilitar: 50 } },
        // Ramo Social
        { id: "foco_saude", nome: "SUS Forte", ramo: "Social", custo: 50, tempo: 4, desc: "Melhorar a saúde pública.", req: [], efeito: { satisfacao: { informais: 20, operarios: 15 } } },
        { id: "foco_educacao", nome: "Educação Integral", ramo: "Social", custo: 70, tempo: 5, desc: "Investir nas escolas.", req: [], efeito: { bonusPIB: 0.02, satisfacao: { classe_media: 10, operarios: 10 } } }
    ],

    // -----------------------------------------------------------------
    // 6. ÁRVORE TECNOLÓGICA (HOI4 / AoH3)
    // -----------------------------------------------------------------
    tecnologias: [
        // Infraestrutura
        { id: "tech_estradas", nome: "Rodovias Modernas", categoria: "Infraestrutura", custo: 100, efeito: { bonusPIB: 0.02 } },
        { id: "tech_portos", nome: "Portos Automatizados", categoria: "Infraestrutura", custo: 200, efeito: { bonusComercio: 0.1 } },
        { id: "tech_energia_solar", nome: "Energia Solar em Massa", categoria: "Infraestrutura", custo: 300, efeito: { bonusPIB: 0.05 } },
        // Indústria
        { id: "tech_automacao", nome: "Automação Industrial", categoria: "Indústria", custo: 150, efeito: { bonusPIB: 0.08, desemprego: 1 } },
        { id: "tech_ia", nome: "Inteligência Artificial", categoria: "Indústria", custo: 400, efeito: { bonusPIB: 0.15, desemprego: 2 } },
        // Militar
        { id: "tech_fuzis", nome: "Fuzis de Assalto", categoria: "Militar", custo: 120, efeito: { poderMilitar: 10 } },
        { id: "tech_drones", nome: "Drones de Combate", categoria: "Militar", custo: 250, efeito: { poderMilitar: 20 } },
        // Sociedade
        { id: "tech_medicina", nome: "Medicina Avançada", categoria: "Sociedade", custo: 180, efeito: { satisfacaoGeral: 10 } },
        { id: "tech_educacao", nome: "Ensino Técnico", categoria: "Sociedade", custo: 200, efeito: { bonusPIB: 0.03 } }
    ],

    // -----------------------------------------------------------------
    // 7. LEIS E POLÍTICAS (VICTORIA 3)
    // -----------------------------------------------------------------
    leis: [
        { id: "lei_teto_gastos", nome: "Teto de Gastos", categoria: "Economia", desc: "Limita o crescimento das despesas.", efeito: { reducaoGasto: 0.1, satisfacao: { servidores: -10 } } },
        { id: "lei_imposto_renda", nome: "Imposto de Renda Progressivo", categoria: "Economia", desc: "Taxa os mais ricos.", efeito: { arrecadacao: 0.15, satisfacao: { burguesia: -15, informais: 10 } } },
        { id: "lei_trabalhista", nome: "Reforma Trabalhista", categoria: "Social", desc: "Flexibiliza as leis trabalhistas.", efeito: { bonusPIB: 0.05, satisfacao: { operarios: -20, burguesia: 15 } } },
        { id: "lei_armas", nome: "Flexibilização de Armas", categoria: "Social", desc: "Facilita a compra de armas.", efeito: { satisfacao: { classe_media: 10, bala: 20 } } },
        { id: "lei_cotas", nome: "Lei de Cotas", categoria: "Social", desc: "Reserva de vagas em universidades.", efeito: { satisfacao: { informais: 20, operarios: 15, burguesia: -10 } } }
    ],

    // -----------------------------------------------------------------
    // 8. DIPLOMACIA (AoH3)
    // -----------------------------------------------------------------
    paises: [
        { id: "eua", nome: "Estados Unidos", relacao: 60, forcaMilitar: 100, forcaEconomica: 100, ideologia: "Capitalista" },
        { id: "china", nome: "China", relacao: 65, forcaMilitar: 85, forcaEconomica: 90, ideologia: "Comunista" },
        { id: "argentina", nome: "Argentina", relacao: 50, forcaMilitar: 20, forcaEconomica: 30, ideologia: "Peronista" },
        { id: "ue", nome: "União Europeia", relacao: 55, forcaMilitar: 60, forcaEconomica: 80, ideologia: "Social-Democracia" },
        { id: "russia", nome: "Rússia", relacao: 45, forcaMilitar: 75, forcaEconomica: 40, ideologia: "Autoritário" }
    ],

    // -----------------------------------------------------------------
    // 9. EVENTOS E CRISES (PLANALTO)
    // -----------------------------------------------------------------
    eventos: [
        { id: "greve_caminhoneiros", titulo: "Greve dos Caminhoneiros", desc: "O país está parando. O preço do combustível disparou.", gatilho: "sempre", opcoes: [ { texto: "Ceder e baixar a gasolina (Custo R$ 20bi)", efeito: { tesouro: -20, satisfacao: { classe_media: 10 } } }, { texto: "Usar a Força Nacional", efeito: { satisfacao: { operarios: -15, militares: 10 } } } ] },
        { id: "vazamento_corrupcao", titulo: "Vazamento de Áudios", desc: "A imprensa vazou áudios comprometedores do seu governo.", gatilho: "sempre", opcoes: [ { texto: "Ir à TV dizer que é perseguição", efeito: { aprovacao: -10, capitalPolitico: 10 } }, { texto: "Demitir o ministro envolvido", efeito: { aprovacao: -5, satisfacao: { classe_media: 5 } } } ] },
        { id: "crise_energetica", titulo: "Crise Energética", desc: "As chuvas estão abaixo da média. Risco de apagão.", gatilho: "sempre", opcoes: [ { texto: "Acionar termoelétricas (Caro)", efeito: { tesouro: -15, inflacao: 1 } }, { texto: "Racionamento leve", efeito: { satisfacao: { burguesia: -10, classe_media: -10 } } } ] }
    ]
};
