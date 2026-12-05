// =====================================================================
// SOBERANIA 2026 - MOTOR DO JOGO (v3.0 - O Cérebro da Simulação)
// =====================================================================

const Estado = {
    mes: 1, ano: 2026,
    tesouro: 0, divida: 0, pib: 0,
    inflacao: 0, desemprego: 0, selic: 0,
    aprovacao: 50, capitalPolitico: 100,
    
    // Pesquisa
    pontosPesquisa: 0,
    pesquisaAtual: null,
    tecnologiasDesbloqueadas: [],

    // Focos
    focoAtual: null,
    turnosFocoRestantes: 0,
    focosConcluidos: [],

    // Dados do Jogador
    presidente: null, partido: null,
    estados: [], populacao: {}, congresso: {}, diplomacia: [], logs: [], eventosAtivos: []
};

function iniciarMotor(dadosJogador) {
    Estado.presidente = dadosJogador.presidente;
    Estado.partido = dadosJogador.partido;
    
    // Carrega os dados base
    Estado.tesouro = DADOS_BRASIL.economiaInicial.tesouroNacional;
    Estado.divida = DADOS_BRASIL.economiaInicial.dividaPublica;
    Estado.pib = DADOS_BRASIL.economiaInicial.pib;
    Estado.inflacao = DADOS_BRASIL.economiaInicial.inflacao;
    Estado.desemprego = DADOS_BRASIL.economiaInicial.desemprego;
    Estado.selic = DADOS_BRASIL.economiaInicial.selic;
    
    // Clona os estados
    Estado.estados = JSON.parse(JSON.stringify(DADOS_BRASIL.estados));
    
    // Clona a população (Estratos Sociais)
    Estado.populacao = {};
    DADOS_BRASIL.populacao.forEach(pop => {
        Estado.populacao[pop.id] = { ...pop, forcaPolitica: pop.popNacional * (pop.renda / 10000) };
    });

    // Clona o congresso
    Estado.congresso = JSON.parse(JSON.stringify(DADOS_BRASIL.congresso));
    
    // Clona a diplomacia
    Estado.diplomacia = JSON.parse(JSON.stringify(DADOS_BRASIL.paises));

    Estado.logs = ["Governo empossado. A nação aguarda as primeiras diretrizes."];
    return Estado;
}

function avancarTurno() {
    Estado.mes++;
    if (Estado.mes > 12) { Estado.mes = 1; Estado.ano++; }

    processarPesquisa();
    processarFocos();
    processarEconomia();
    processarSociedade();
    processarPolitica();

    // Sistema de Eventos / Crises (Planalto)
    if (Math.random() < 0.15) {
        dispararEventoAleatorio();
    }

    return Estado;
}

// ===== 1. PESQUISA (HoI4) =====
function processarPesquisa() {
    // Gera pontos baseados no PIB e na infraestrutura
    let pontosGerados = (Estado.pib * 0.001) + (Estado.estados.reduce((acc, e) => acc + e.infraestrutura, 0) * 0.01);
    Estado.pontosPesquisa += pontosGerados;

    if (Estado.pesquisaAtual) {
        let tech = DADOS_BRASIL.tecnologias.find(t => t.id === Estado.pesquisaAtual);
        if (Estado.pontosPesquisa >= tech.custo) {
            Estado.pontosPesquisa -= tech.custo;
            Estado.tecnologiasDesbloqueadas.push(tech.id);
            Estado.pesquisaAtual = null;
            Estado.logs.unshift(`TECNOLOGIA CONCLUÍDA: ${tech.nome}!`);
            // Aplicar efeitos da tech na economia/sociedade seria feito aqui ou na função de cálculo
        }
    }
}

// ===== 2. FOCOS NACIONAIS (HoI4) =====
function processarFocos() {
    if (Estado.focoAtual) {
        Estado.turnosFocoRestantes--;
        if (Estado.turnosFocoRestantes <= 0) {
            let foco = DADOS_BRASIL.focosNacionais.find(f => f.id === Estado.focoAtual);
            Estado.focosConcluidos.push(foco.id);
            Estado.focoAtual = null;
            Estado.logs.unshift(`FOCO CONCLUÍDO: ${foco.nome}. O Brasil mudou!`);
            aplicarEfeitoFoco(foco.efeito);
        }
    }
}

function aplicarEfeitoFoco(efeito) {
    if (efeito.bonusPIBIndustrial) Estado.pib += Estado.pib * efeito.bonusPIBIndustrial;
    if (efeito.satisfacaoPobres) Estado.populacao['pobres'].satisfacao += efeito.satisfacaoPobres;
    if (efeito.satisfacaoElite) Estado.populacao['elite'].satisfacao += efeito.satisfacaoElite;
    if (efeito.poderMilitar) Estado.defesa = Estado.defesa || { exercito: 50 }; // Fallback
}

// ===== 3. ECONOMIA (Vic3 / AoH3) =====
function processarEconomia() {
    // Cálculo bruto de produção baseada nos estados
    let producaoTotal = 0;
    Estado.estados.forEach(est => {
        // Cada estado gera PIB baseado na sua infra e população
        let eficiencia = est.infraestrutura / 100;
        producaoTotal += (est.pop * eficiencia * 10);
    });
    
    Estado.pib = (producaoTotal + 5000); // PIB Base + Produção
    let pibAnterior = Estado.pib;
    
    // Modificadores de Tecnologia
    let modAgro = Estado.tecnologiasDesbloqueadas.includes('agricultura_intensiva') ? 1.2 : 1.0;
    let modInd = Estado.tecnologiasDesbloqueadas.includes('aco_bessemer') ? 1.25 : 1.0;

    // Arrecadação e Gastos
    let arrecadacao = (Estado.pib * 0.25); // Impostos
    let gastos = (Estado.pib * 0.20) + (Estado.divida * (Estado.selic / 100));
    
    Estado.tesouro += (arrecadacao - gastos);
    
    if (Estado.tesouro < 0) {
        Estado.divida += Math.abs(Estado.tesouro);
        Estado.tesouro = 0;
        Estado.inflacao += 1.5; // Emitir dinheiro gera inflação
        Estado.logs.unshift("ALERTA: Tesouro no vermelho! O governo emitiu moeda e a inflação subiu.");
    }

    // Inflação e Desemprego Dinâmicos
    let crescimentoPib = (Estado.pib - pibAnterior) / pibAnterior;
    if (crescimentoPib > 0.03) Estado.inflacao += 0.5; // Economia superaquecida
    
    if (Estado.selic > 12) {
        Estado.desemprego += 0.5; // Juros altos travam a economia
        Estado.inflacao -= 0.8;
    } else if (Estado.selic < 8) {
        Estado.desemprego -= 0.2;
        Estado.inflacao += 0.8;
    }

    if (Estado.inflacao < 0) Estado.inflacao = 0;
    if (Estado.desemprego < 2) Estado.desemprego = 2;
}

// ===== 4. SOCIEDADE E POPULAÇÃO (Vic3) =====
function processarSociedade() {
    let aprovaçãoSoma = 0;
    let pesoTotal = 0;

    for (let id in Estado.populacao) {
        let grupo = Estado.populacao[id];
        
        // A satisfação cai se a inflação estiver alta (poder de compra)
        let perdaPoderCompra = Estado.inflacao * 1.5;
        // A satisfação cai se o desemprego estiver alto (exceto elite)
        let medoDesemprego = (id !== 'elite') ? Estado.desemprego * 1.2 : 0;
        
        let deltaSatisfacao = 1 - (perdaPoderCompra / 10) - (medoDesemprego / 10);
        
        // Se o governo é de esquerda, trabalhadores ficam mais felizes, elite fica puta.
        let ideologiaGoverno = parseInt(Estado.partido.econ); // -2 (Esq) a 2 (Dir)
        if (id === 'trabalhadores' || id === 'pobres') deltaSatisfacao -= (ideologiaGoverno * 0.2);
        if (id === 'elite') deltaSatisfacao += (ideologiaGoverno * 0.2);

        grupo.satisfacao += deltaSatisfacao;
        if (grupo.satisfacao > 100) grupo.satisfacao = 100;
        if (grupo.satisfacao < 0) grupo.satisfacao = 0;

        aprovaçãoSoma += grupo.satisfacao * grupo.popNacional;
        pesoTotal += grupo.popNacional;
    }

    Estado.aprovacao = aprovaçãoSoma / pesoTotal;
}

// ===== 5. POLÍTICA E CONGRESSO (Planalto) =====
function processarPolitica() {
    Estado.capitalPolitico += 5; // Ganha capital político todo mês
    if (Estado.capitalPolitico > 100) Estado.capitalPolitico = 100;
    
    // Se a aprovação for muito baixa, a chance de impeachment/CPI aumenta
    if (Estado.aprovacao < 30 && Math.random() < 0.1) {
        Estado.logs.unshift("CRISE POLÍTICA: A oposição está articulando um pedido de impeachment!");
    }
}

// ===== AÇÕES DO JOGADOR =====

function iniciarFoco(focoId) {
    if (Estado.focoAtual) return { sucesso: false, msg: "Já existe um foco em andamento." };
    let foco = DADOS_BRASIL.focosNacionais.find(f => f.id === focoId);
    if (Estado.pontosPesquisa < foco.custo) return { sucesso: false, msg: "Requisitos não atendidos." }; // Usando pontos de pesquisa como custo provisório
    
    Estado.focoAtual = focoId;
    Estado.turnosFocoRestantes = foco.tempo;
    return { sucesso: true, msg: `Foco iniciado: ${foco.nome}` };
}

function iniciarPesquisa(techId) {
    if (Estado.pesquisaAtual) return { sucesso: false, msg: "Já existe uma pesquisa em andamento." };
    Estado.pesquisaAtual = techId;
    return { sucesso: true, msg: "Pesquisa iniciada." };
}

function construir(uf, tipo) {
    let est = Estado.estados.find(e => e.uf === uf);
    if (!est) return { sucesso: false, msg: "Estado não encontrado." };
    
    let custo = 50; // Custo base
    if (Estado.tesouro < custo) return { sucesso: false, msg: "Tesouro insuficiente." };
    
    if (tipo === 'civil' && est.slotsCivis > 0) {
        est.slotsCivis--;
        Estado.tesouro -= custo;
        est.infraestrutura += 5;
        Estado.logs.unshift(`Fábrica Civil construída em ${est.nome}.`);
    } else if (tipo === 'militar' && est.slotsMilitares > 0) {
        est.slotsMilitares--;
        Estado.tesouro -= custo;
        // Aumentaria o poder militar aqui
        Estado.logs.unshift(`Fábrica Militar construída em ${est.nome}.`);
    } else {
        return { sucesso: false, msg: "Sem slots disponíveis." };
    }
    return { sucesso: true, msg: "Construção concluída." };
}

// Salvar e Carregar
function salvarJogo() { localStorage.setItem('soberania2026_save', JSON.stringify(Estado)); }
function carregarJogo() {
    const save = localStorage.getItem('soberania2026_save');
    if (save) { Object.assign(Estado, JSON.parse(save)); return true; }
    return false;
}

// Placeholder de eventos
function dispararEventoAleatorio() {
    // Aqui entrariam os eventos do Planalto (Mensalão, Panelaço)
    // Ex: Estado.eventosAtivos.push({ ... })
}
