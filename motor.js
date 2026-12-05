/**
 * SOBERANIA 2026 - MOTOR DO JOGO (v0.3 - Política e IGs)
 */

const Estado = {
    mes: 1, ano: 2026,
    aprovacao: 55, 
    desemprego: 8.0, inflacao: 4.5, selic: 10.5,
    pibTotal: 11.0, pibAgro: 1.8, pibInd: 2.5, pibServ: 6.7,
    aliquotaImposto: 15, orcamento: 0, divida: 0, 
    capitalPolitico: 100,
    
    // Novidades da Fase 2
    cpiAtiva: false,
    turnosCpi: 0,
    
    estados: [], bancadas: [], grupos: [], diplomacia: [],
    presidente: null, partido: null, eventosAtivos: [], logs: []
};

function iniciarMotor(dadosJogador) {
    Estado.presidente = dadosJogador.presidente;
    Estado.partido = dadosJogador.partido;
    Estado.estados = JSON.parse(JSON.stringify(DADOS_BRASIL.estados));
    Estado.bancadas = JSON.parse(JSON.stringify(DADOS_BRASIL.bancadas));
    Estado.diplomacia = JSON.parse(JSON.stringify(DADOS_BRASIL.diplomacia));
    
    // Converte grupos sociais para objeto com poder político
    Estado.grupos = {};
    DADOS_BRASIL.gruposSociais.forEach(g => {
        Estado.grupos[g.id] = { 
            ...g, 
            poderPolitico: g.peso // Começa com base no peso populacional
        };
    });

    Estado.logs = ["Governo iniciado. A nação aguarda as primeiras medidas."];
    return Estado;
}

function avancarTurno() {
    Estado.mes++;
    if (Estado.mes > 12) { Estado.mes = 1; Estado.ano++; }

    processarEconomia();
    processarPolitica();
    
    // Sistema de CPI (Escândalo estilo Planalto)
    if (Estado.cpiAtiva) {
        Estado.turnosCpi++;
        Estado.aprovacao -= 2;
        Estado.capitalPolitico -= 5;
        Estado.logs.unshift("A CPI continua travando o governo e queimando capital político.");
        
        if (Estado.turnosCpi >= 4) {
            Estado.cpiAtiva = false;
            Estado.turnosCpi = 0;
            Estado.logs.unshift("A CPI perdeu força e foi encerrada.");
        }
    } else if (Estado.aprovacao < 30 && Math.random() < 0.2) {
        Estado.cpiAtiva = true;
        Estado.turnosCpi = 0;
        Estado.logs.unshift("ESCÂNDALO: O Congresso abriu uma CPI contra o governo!");
    }

    rolarEvento();

    // Recalcula aprovação geral baseada na satisfação dos grupos
    let somaAprovacao = 0; let pesoTotal = 0;
    for (let g in Estado.grupos) {
        somaAprovacao += (Estado.grupos[g].satisfacao * Estado.grupos[g].peso);
        pesoTotal += Estado.grupos[g].peso;
    }
    Estado.aprovacao = somaAprovacao / pesoTotal;

    return Estado;
}

function processarEconomia() {
    let crescimentoBase = 0.005; 
    let penalidadeSelic = Estado.selic > 12 ? 0.003 : 0;
    let penalidadeImposto = Estado.aliquotaImposto > 20 ? 0.002 : 0;
    
    Estado.pibAgro += Estado.pibAgro * (crescimentoBase + (Math.random() * 0.01));
    Estado.pibInd += Estado.pibInd * (crescimentoBase - penalidadeSelic - penalidadeImposto + (Math.random() * 0.01));
    Estado.pibServ += Estado.pibServ * (crescimentoBase - penalidadeSelic + (Math.random() * 0.01));
    Estado.pibTotal = Estado.pibAgro + Estado.pibInd + Estado.pibServ;

    Estado.inflacao += (Math.random() * 0.3) - 0.1;
    if (Estado.pibTotal > 12) Estado.inflacao += 0.2;
    if (Estado.inflacao < 1.5) Estado.inflacao = 1.5;

    let receita = Estado.pibTotal * (Estado.aliquotaImposto / 100);
    let despesaBase = Estado.pibTotal * 0.12;
    let jurosDivida = Estado.divida * (Estado.selic / 100);
    Estado.orcamento = receita - despesaBase - jurosDivida;

    if (Estado.orcamento < 0) {
        Estado.divida += Math.abs(Estado.orcamento); Estado.orcamento = 0;
    }

    if (Estado.pibInd < 2.0) Estado.desemprego += 0.2;
    else if (Estado.pibInd > 2.5) Estado.desemprego -= 0.1;
}

function processarPolitica() {
    // Atualiza a satisfação dos grupos
    for (let id in Estado.grupos) {
        let g = Estado.grupos[id];
        let delta = 0;
        
        if (id === 'industria' && Estado.aliquotaImposto > 20) delta -= 2;
        if (id === 'trabalhadores' && Estado.desemprego > 9) delta -= 2;
        if (id === 'renda_baixa' && Estado.orcamento < 5) delta -= 1;
        if (id === 'servidores' && Estado.orcamento < 2) delta -= 2;
        if (id === 'agro_pop' && Estado.selic > 12) delta -= 1;
        
        g.satisfacao += delta;
        if (g.satisfacao > 100) g.satisfacao = 100;
        if (g.satisfacao < 0) g.satisfacao = 0;
        
        // O poder político é influenciado pela satisfação (grupos felizes são mais poderosos)
        g.poderPolitico = (g.peso * 0.5) + (g.satisfacao * 0.5);
    }
    
    Estado.capitalPolitico += 5; 
    if (Estado.capitalPolitico > 100) Estado.capitalPolitico = 100;
}

function proporLei(idLei, custoCP) {
    const leis = {
        'reforma_tributaria': { nome: 'Reforma Tributária', custo: 30, efeito: () => { Estado.aliquotaImposto = 15; Estado.pibInd += 0.2; } },
        'reforma_trabalhista': { nome: 'Reforma Trabalhista', custo: 40, efeito: () => { Estado.grupos['trabalhadores'].satisfacao -= 15; Estado.pibInd += 0.3; } },
        'auxilio_emergencial': { nome: 'Auxílio Emergencial', custo: 20, efeito: () => { Estado.grupos['renda_baixa'].satisfacao += 20; Estado.orcamento -= 15; } }
    };
    let lei = leis[idLei];
    if (!lei) return false;
    if (Estado.capitalPolitico < lei.custo) return { sucesso: false, msg: "Capital Político insuficiente." };

    // Calcula votos no Congresso
    let votosSim = 0; let votosNao = 0;
    let playerEcon = parseFloat(Estado.partido.econ);
    let playerSoc = parseFloat(Estado.partido.soc);

    Estado.bancadas.forEach(b => {
        let distEcon = Math.abs(playerEcon - b.eixoEcon);
        let distSoc = Math.abs(playerSoc - b.eixoSoc);
        let distTotal = (distEcon + distSoc) / 2;
        
        // Chance base de apoiar (quanto mais pragmático, menos liga pra ideologia)
        let chanceApoio = b.apoioBase + (custoCP * 2) - (distTotal * 20 * (1 - b.pragmatism));
        
        if (Math.random() * 100 < chanceApoio) {
            votosSim += (b.deputados + b.senadores);
        } else {
            votosNao += (b.deputados + b.senadores);
        }
    });

    if (votosSim > votosNao) {
        Estado.capitalPolitico -= lei.custo;
        lei.efeito();
        Estado.logs.unshift(`Lei aprovada: ${lei.nome} (${votosSim} a favor, ${votosNao} contra).`);
        return { sucesso: true, msg: `Aprovada! ${votosSim} votos a favor.` };
    } else {
        Estado.capitalPolitico -= (lei.custo / 2);
        Estado.logs.unshift(`Lei rejeitada: ${lei.nome} (${votosSim} a favor, ${votosNao} contra).`);
        return { sucesso: false, msg: `Rejeitada! ${votosNao} votos contra.` };
    }
}

function resolverCpi(custo) {
    if (Estado.capitalPolitico < custo) return { sucesso: false, msg: "Sem capital político para abafar." };
    Estado.capitalPolitico -= custo;
    Estado.cpiAtiva = false;
    Estado.turnosCpi = 0;
    Estado.logs.unshift("O governo articulou no Congresso e encerrou a CPI.");
    return { sucesso: true, msg: "CPI encerrada!" };
}

function alterarImposto(valor) { Estado.aliquotaImposto = parseFloat(valor); }
function alterarSelic(valor) { Estado.selic = parseFloat(valor); }

function investirEstado(uf, tipo) {
    let custo = 5.0;
    if (Estado.orcamento < custo) return { sucesso: false, msg: "Sem orçamento." };
    let est = Estado.estados.find(e => e.uf === uf); 
    if (!est) return { sucesso: false, msg: "Estado não encontrado." };
    
    Estado.orcamento -= custo; 
    est.infra += (tipo === 'infra' ? 5 : 2);
    
    if (tipo === 'vocacao') {
        if(est.vocacao.includes('Agro')) Estado.pibAgro += 0.05;
        else if(est.vocacao.includes('Ind') || est.vocacao.includes('Minera')) Estado.pibInd += 0.05;
        else Estado.pibServ += 0.05;
    } else { 
        Estado.pibTotal += 0.02; 
    }
    return { sucesso: true, msg: "Investimento feito!" };
}

function rolarEvento() {
    if (Math.random() > 0.25) return;
    const eventos = [
        { id: 'crise_petroleo', titulo: 'Choque do Petróleo', desc: 'Preço do barril disparou.', opcoes: [ { texto: 'Subsidiar (R$ 10bi)', efeito: () => { Estado.orcamento -= 10; Estado.inflacao -= 0.5; } }, { texto: 'Mercado age', efeito: () => { Estado.inflacao += 1.5; Estado.grupos['trabalhadores'].satisfacao -= 5; } } ] },
        { id: 'greve_geral', titulo: 'Greve Geral', desc: 'Sindicatos pararam o país.', opcoes: [ { texto: 'Negociar (R$ 5bi)', efeito: () => { Estado.orcamento -= 5; Estado.grupos['trabalhadores'].satisfacao += 15; } }, { texto: 'Força policial', efeito: () => { Estado.grupos['trabalhadores'].satisfacao -= 20; Estado.grupos['industria'].satisfacao += 10; } } ] }
    ];
    let ev = eventos[Math.floor(Math.random() * eventos.length)];
    Estado.eventosAtivos.push(ev);
}

function salvarJogo() { localStorage.setItem('soberania2026_save', JSON.stringify(Estado)); }
function carregarJogo() {
    const save = localStorage.getItem('soberania2026_save');
    if (save) { Object.assign(Estado, JSON.parse(save)); return true; }
    return false;
}
