/**
 * SOBERANIA 2026 - MOTOR DO JOGO (v0.2 - Grand Strategy)
 * Economia Setorial, Congresso, Impostos e Eventos com Escolhas.
 */

const Estado = {
    mes: 1, ano: 2026,
    aprovacao: 55, 
    desemprego: 8.0,
    inflacao: 4.5, 
    selic: 10.5,
    
    // Economia Setorial (PIB em Trilhões)
    pibTotal: 11.0,
    pibAgro: 1.8,
    pibInd: 2.5,
    pibServ: 6.7,
    
    // Fisco
    aliquotaImposto: 15, // %
    orcamento: 0, 
    divida: 0,
    capitalPolitico: 100,
    
    estados: [], 
    bancadas: {}, 
    grupos: {}, 
    diplomacia: {},
    presidente: null, partido: null,
    eventosAtivos: [], logs: []
};

// Inicializa o jogo
function iniciarMotor(dadosJogador) {
    Estado.presidente = dadosJogador.presidente;
    Estado.partido = dadosJogador.partido;
    Estado.estados = JSON.parse(JSON.stringify(DADOS_BRASIL.estados));
    Estado.bancadas = JSON.parse(JSON.stringify(DADOS_BRASIL.bancadas));
    Estado.grupos = JSON.parse(JSON.stringify(DADOS_BRASIL.gruposSociais));
    Estado.diplomacia = JSON.parse(JSON.stringify(DADOS_BRASIL.diplomacia));
    Estado.logs = ["Governo iniciado. O Brasil espera por mudanças."];
    return Estado;
}

// Loop Principal do Turno
function avancarTurno() {
    Estado.mes++;
    if (Estado.mes > 12) { Estado.mes = 1; Estado.ano++; }

    processarEconomia();
    processarPolitica();
    rolarEvento();

    // Atualiza dinamicamente a aprovação geral baseada nos grupos sociais
    let somaAprovacao = 0;
    let count = 0;
    for (let g in Estado.grupos) {
        somaAprovacao += Estado.grupos[g].aprovacao;
        count++;
    }
    Estado.aprovacao = somaAprovacao / count;

    return Estado;
}

function processarEconomia() {
    // 1. Crescimento Setorial (simplificado)
    let crescimentoBase = 0.005; // 0.5% ao mês
    
    // Selic alta e Imposto alto travam a indústria e serviços
    let penalidadeSelic = Estado.selic > 12 ? 0.003 : 0;
    let penalidadeImposto = Estado.aliquotaImposto > 20 ? 0.002 : 0;
    
    Estado.pibAgro += Estado.pibAgro * (crescimentoBase + (Math.random() * 0.01));
    Estado.pibInd += Estado.pibInd * (crescimentoBase - penalidadeSelic - penalidadeImposto + (Math.random() * 0.01));
    Estado.pibServ += Estado.pibServ * (crescimentoBase - penalidadeSelic + (Math.random() * 0.01));
    
    Estado.pibTotal = Estado.pibAgro + Estado.pibInd + Estado.pibServ;

    // 2. Inflação
    Estado.inflacao += (Math.random() * 0.3) - 0.1;
    if (Estado.pibTotal > 12) Estado.inflacao += 0.2; // Economia superaquecida
    if (Estado.inflacao < 1.5) Estado.inflacao = 1.5;

    // 3. Orçamento (Receita - Despesa)
    let receita = Estado.pibTotal * (Estado.aliquotaImposto / 100);
    let despesaBase = Estado.pibTotal * 0.12; // Custo da máquina pública
    let jurosDivida = Estado.divida * (Estado.selic / 100);
    
    Estado.orcamento = receita - despesaBase - jurosDivida;

    if (Estado.orcamento < 0) {
        Estado.divida += Math.abs(Estado.orcamento);
        Estado.orcamento = 0;
        Estado.logs.unshift(`Déficit público. Dívida subiu para R$ ${Estado.divida.toFixed(1)} tri.`);
    }

    // 4. Desemprego (Sobe se a indústria cai)
    if (Estado.pibInd < 2.0) Estado.desemprego += 0.2;
    else if (Estado.pibInd > 2.5) Estado.desemprego -= 0.1;
}

function processarPolitica() {
    // Aprovação dos grupos sociais baseada na economia e impostos
    for (let g in Estado.grupos) {
        let grupo = Estado.grupos[g];
        let delta = 0;
        
        if (grupo.tipo === 'empresariado' && Estado.aliquotaImposto > 15) delta -= 2;
        if (grupo.tipo === 'trabalhadores' && Estado.desemprego > 9) delta -= 2;
        if (grupo.tipo === 'pobres' && Estado.orcamento < 10) delta -= 1; // Falta de gasto social
        
        grupo.aprovacao += delta;
        if (grupo.aprovacao > 100) grupo.aprovacao = 100;
        if (grupo.aprovacao < 0) grupo.aprovacao = 0;
    }

    // Recupera Capital Político
    Estado.capitalPolitico += 10;
    if (Estado.capitalPolitico > 100) Estado.capitalPolitico = 100;
}

// Ações Políticas
function proporLei(idLei) {
    const leis = {
        'reforma_tributaria': { custo: 30, nome: 'Reforma Tributária', efeito: () => { Estado.aliquotaImposto = 15; Estado.pibInd += 0.2; } },
        'reforma_trabalhista': { custo: 40, nome: 'Reforma Trabalhista', efeito: () => { Estado.grupos.trabalhadores.aprovacao -= 15; Estado.pibInd += 0.3; } },
        'auxilio_emergencial': { custo: 20, nome: 'Auxílio Emergencial', efeito: () => { Estado.grupos.pobres.aprovacao += 20; Estado.orcamento -= 15; } }
    };

    let lei = leis[idLei];
    if (!lei) return false;

    if (Estado.capitalPolitico < lei.custo) {
        return { sucesso: false, msg: "Capital político insuficiente." };
    }

    // Lógica simples de votação no Congresso (baseada na aprovação geral)
    let chanceAprovar = Estado.aprovacao + (Estado.capitalPolitico / 2);
    if (Math.random() * 100 < chanceAprovar) {
        Estado.capitalPolitico -= lei.custo;
        lei.efeito();
        Estado.logs.unshift(`Lei aprovada: ${lei.nome}`);
        return { sucesso: true, msg: "Lei aprovada no Congresso!" };
    } else {
        Estado.capitalPolitico -= (lei.custo / 2);
        Estado.logs.unshift(`Lei rejeitada: ${lei.nome}`);
        return { sucesso: false, msg: "Lei rejeitada pelo Congresso." };
    }
}

// Ajustes Econômicos
function alterarImposto(valor) {
    Estado.aliquotaImposto = parseFloat(valor);
    Estado.logs.unshift(`Alíquota de imposto alterada para ${valor}%.`);
}

function alterarSelic(valor) {
    Estado.selic = parseFloat(valor);
    Estado.logs.unshift(`Selic alterada para ${valor}%.`);
}

function investirEstado(uf, tipo) {
    let custo = 5.0;
    if (Estado.orcamento < custo) return { sucesso: false, msg: "Sem orçamento." };

    let est = Estado.estados.find(e => e.uf === uf);
    if (!est) return { sucesso: false, msg: "Estado não encontrado." };

    Estado.orcamento -= custo;
    est.infra += (tipo === 'infra' ? 5 : 2);
    
    if (tipo === 'vocacao') {
        Estado.pibTotal += 0.05;
        if(est.vocacao === 'agro') Estado.pibAgro += 0.05;
        if(est.vocacao === 'ind') Estado.pibInd += 0.05;
        if(est.vocacao === 'serv') Estado.pibServ += 0.05;
    } else {
        Estado.pibTotal += 0.02;
    }

    Estado.logs.unshift(`Investimento no ${est.nome} (${tipo}).`);
    return { sucesso: true, msg: "Investimento feito!" };
}

// Eventos com Escolha
function rolarEvento() {
    if (Math.random() > 0.25) return; // 25% chance

    const eventos = [
        {
            id: 'crise_petroleo',
            titulo: 'Choque do Petróleo',
            desc: 'Preço do barril disparou no exterior.',
            opcoes: [
                { texto: 'Subsidiar gasolina (Custa R$ 10bi)', efeito: () => { Estado.orcamento -= 10; Estado.inflacao -= 0.5; } },
                { texto: 'Deixar o mercado agir (Inflação sobe)', efeito: () => { Estado.inflacao += 1.5; Estado.grupos.trabalhadores.aprovacao -= 5; } }
            ]
        },
        {
            id: 'greve_geral',
            titulo: 'Greve Geral',
            desc: 'Sindicatos pararam o país contra a reforma.',
            opcoes: [
                { texto: 'Negociar aumento (Custa R$ 5bi)', efeito: () => { Estado.orcamento -= 5; Estado.grupos.trabalhadores.aprovacao += 15; } },
                { texto: 'Usar força policial', efeito: () => { Estado.grupos.trabalhadores.aprovacao -= 20; Estado.grupos.empresariado.aprovacao += 10; } }
            ]
        }
    ];

    let ev = eventos[Math.floor(Math.random() * eventos.length)];
    Estado.eventosAtivos.push(ev);
}

// Save / Load
function salvarJogo() {
    localStorage.setItem('soberania2026_save', JSON.stringify(Estado));
}

function carregarJogo() {
    const save = localStorage.getItem('soberania2026_save');
    if (save) {
        Object.assign(Estado, JSON.parse(save));
        return true;
    }
    return false;
}
