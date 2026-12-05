/**
 * SOBERANIA 2026 - MOTOR DO JOGO (v0.4 - Defesa & Geopolítica)
 */

const NOMES_FORCA = { exercito: 'Exército', marinha: 'Marinha', aeronautica: 'Aeronáutica' };

// Tabela de eventos: só dados (sem funções), pra poder ser salva no localStorage sem quebrar.
const EVENTOS_DB = {
    'crise_petroleo': {
        titulo: 'Choque do Petróleo',
        desc: 'Preço do barril disparou no mercado internacional.',
        opcoes: [
            { texto: 'Subsidiar combustível (R$ 10bi)', efeitoId: 'subsidiar_petroleo' },
            { texto: 'Deixar o mercado agir', efeitoId: 'mercado_petroleo' }
        ]
    },
    'greve_geral': {
        titulo: 'Greve Geral',
        desc: 'Sindicatos pararam o país em protesto.',
        opcoes: [
            { texto: 'Negociar (R$ 5bi)', efeitoId: 'negociar_greve' },
            { texto: 'Força policial', efeitoId: 'reprimir_greve' }
        ]
    }
};

// Efeitos dos eventos, referenciados por ID — nunca função direta dentro de Estado.eventosAtivos.
const EFEITOS_EVENTOS = {
    'subsidiar_petroleo': () => { Estado.orcamento -= 10; Estado.inflacao -= 0.5; },
    'mercado_petroleo': () => { Estado.inflacao += 1.5; Estado.grupos['trabalhadores'].satisfacao -= 5; },
    'negociar_greve': () => { Estado.orcamento -= 5; Estado.grupos['trabalhadores'].satisfacao += 15; },
    'reprimir_greve': () => { Estado.grupos['trabalhadores'].satisfacao -= 20; Estado.grupos['industria'].satisfacao += 10; }
};

const Estado = {
    mes: 1, ano: 2026,
    aprovacao: 55,
    desemprego: 8.0, inflacao: 4.5, selic: 10.5,
    pibTotal: 11.0, pibAgro: 1.8, pibInd: 2.5, pibServ: 6.7,
    aliquotaImposto: 15, orcamento: 0, divida: 0,
    capitalPolitico: 100,

    cpiAtiva: false,
    turnosCpi: 0,

    // Fase 3 — Defesa & Geopolítica
    defesa: {
        exercito: 55,
        marinha: 50,
        aeronautica: 52,
        orcamentoDefesa: 9.2,   // R$ bi/mês — sincronizado com DADOS_BRASIL.orcamentoInicial.defesa em iniciarMotor
        industriaBelica: 20     // 0-100: capacidade da indústria bélica nacional
    },

    estados: [], bancadas: [], grupos: [], diplomacia: [],
    presidente: null, partido: null, eventosAtivos: [], logs: []
};

function iniciarMotor(dadosJogador) {
    Estado.presidente = dadosJogador.presidente;
    Estado.partido = dadosJogador.partido;
    Estado.estados = JSON.parse(JSON.stringify(DADOS_BRASIL.estados));
    Estado.bancadas = JSON.parse(JSON.stringify(DADOS_BRASIL.bancadas));
    Estado.diplomacia = JSON.parse(JSON.stringify(DADOS_BRASIL.diplomacia));

    // Converte grupos sociais (ARRAY em dados.js) para objeto indexado por id
    Estado.grupos = {};
    DADOS_BRASIL.gruposSociais.forEach(g => {
        Estado.grupos[g.id] = {
            ...g,
            poderPolitico: g.peso // Começa com base no peso populacional
        };
    });

    // Sincroniza o orçamento de defesa inicial com o cenário em dados.js
    Estado.defesa = {
        exercito: 55,
        marinha: 50,
        aeronautica: 52,
        orcamentoDefesa: DADOS_BRASIL.orcamentoInicial.defesa,
        industriaBelica: 20
    };

    Estado.logs = ["Governo iniciado. A nação aguarda as primeiras medidas."];
    return Estado;
}

function avancarTurno() {
    Estado.mes++;
    if (Estado.mes > 12) { Estado.mes = 1; Estado.ano++; }

    processarEconomia();
    processarPolitica();
    processarDefesa();

    // Recalcula aprovação geral baseada na satisfação dos grupos (ANTES dos modificadores de crise)
    let somaAprovacao = 0; let pesoTotal = 0;
    for (let g in Estado.grupos) {
        somaAprovacao += (Estado.grupos[g].satisfacao * Estado.grupos[g].peso);
        pesoTotal += Estado.grupos[g].peso;
    }
    Estado.aprovacao = somaAprovacao / pesoTotal;

    // Sistema de CPI (Escândalo estilo Planalto)
    // Aplicado DEPOIS do recálculo acima — na v0.3 o -2 de aprovação era sobrescrito ali e não tinha efeito real.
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

    if (Estado.aprovacao < 0) Estado.aprovacao = 0;
    if (Estado.aprovacao > 100) Estado.aprovacao = 100;
    if (Estado.capitalPolitico < 0) Estado.capitalPolitico = 0;
    if (Estado.capitalPolitico > 100) Estado.capitalPolitico = 100;

    rolarEvento();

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

        g.poderPolitico = (g.peso * 0.5) + (g.satisfacao * 0.5);
    }

    Estado.capitalPolitico += 5;
    if (Estado.capitalPolitico > 100) Estado.capitalPolitico = 100;
}

// ===== FASE 3: DEFESA & GEOPOLÍTICA =====

function processarDefesa() {
    let d = Estado.defesa;

    // Indústria bélica: cresce com PIB industrial + orçamento de defesa, deprecia sozinha sem manutenção
    let crescimentoIndustria = (Estado.pibInd * 0.015) + (d.orcamentoDefesa * 0.08) - 0.3;
    d.industriaBelica += crescimentoIndustria;
    if (d.industriaBelica > 100) d.industriaBelica = 100;
    if (d.industriaBelica < 0) d.industriaBelica = 0;

    // Modernização natural das Forças Armadas (lenta sem investimento ativo do jogador)
    let fatorModernizacao = (d.industriaBelica / 100) * 0.4 + (d.orcamentoDefesa / 20) * 0.3;
    ['exercito', 'marinha', 'aeronautica'].forEach(f => {
        d[f] += fatorModernizacao + (Math.random() * 0.4 - 0.2);
        if (d.orcamentoDefesa < 5) d[f] -= 0.5; // sucateamento por falta de verba
        if (d[f] > 100) d[f] = 100;
        if (d[f] < 0) d[f] = 0;
    });

    // Diplomacia: relações oscilam naturalmente e afetam o comércio exterior (PIB de Serviços)
    let bonusComercioTotal = 0;
    Estado.diplomacia.forEach(rel => {
        rel.relacao += (Math.random() * 1.2 - 0.6);
        if (rel.relacao > 100) rel.relacao = 100;
        if (rel.relacao < 0) rel.relacao = 0;
        bonusComercioTotal += (rel.relacao - 50) / 50; // -1 a +1 por bloco
    });
    Estado.pibServ += Estado.pibServ * (bonusComercioTotal * 0.0015);
}

function calcularPoderMilitar() {
    let d = Estado.defesa;
    return (d.exercito * 0.4) + (d.marinha * 0.3) + (d.aeronautica * 0.3);
}

function calcularApoioCongresso() {
    let playerEcon = parseFloat(Estado.partido.econ);
    let playerSoc = parseFloat(Estado.partido.soc);
    let totalCadeiras = 0; let apoioPonderado = 0;

    Estado.bancadas.forEach(b => {
        let cadeiras = b.deputados + b.senadores;
        let distEcon = Math.abs(playerEcon - b.eixoEcon);
        let distSoc = Math.abs(playerSoc - b.eixoSoc);
        let distTotal = (distEcon + distSoc) / 2;
        let apoioBancada = b.apoioBase - (distTotal * 15 * (1 - b.pragmatism));
        if (apoioBancada < 0) apoioBancada = 0;
        if (apoioBancada > 100) apoioBancada = 100;
        apoioPonderado += apoioBancada * cadeiras;
        totalCadeiras += cadeiras;
    });

    return totalCadeiras > 0 ? apoioPonderado / totalCadeiras : 0;
}

function investirDefesa(forca) {
    const custo = 8.0;
    if (!Estado.defesa.hasOwnProperty(forca)) return { sucesso: false, msg: "Força armada inválida." };
    if (Estado.orcamento < custo) return { sucesso: false, msg: "Orçamento insuficiente para investir em Defesa." };

    Estado.orcamento -= custo;
    Estado.defesa.orcamentoDefesa += 0.5;
    Estado.defesa[forca] += 6 + (Estado.defesa.industriaBelica / 100) * 4;
    if (Estado.defesa[forca] > 100) Estado.defesa[forca] = 100;

    Estado.logs.unshift(`Investimento de R$ ${custo.toFixed(1)} bi em ${NOMES_FORCA[forca]}.`);
    return { sucesso: true, msg: `Investimento realizado! ${NOMES_FORCA[forca]} fortalecido(a).` };
}

function ajustarDiplomacia(id, acao) {
    let rel = Estado.diplomacia.find(d => d.id === id);
    if (!rel) return { sucesso: false, msg: "Bloco diplomático não encontrado." };

    if (acao === 'melhorar') {
        const custoCP = 20;
        if (Estado.capitalPolitico < custoCP) return { sucesso: false, msg: "Capital Político insuficiente para o gesto diplomático." };
        Estado.capitalPolitico -= custoCP;
        rel.relacao += 8 + Math.random() * 4;
        Estado.logs.unshift(`Aproximação diplomática com ${rel.nome}.`);
    } else if (acao === 'piorar') {
        rel.relacao -= 10;
        if (Estado.grupos['militares']) Estado.grupos['militares'].satisfacao += 5;
        Estado.capitalPolitico += 5;
        Estado.logs.unshift(`Postura mais dura adotada em relação a ${rel.nome}.`);
    } else {
        return { sucesso: false, msg: "Ação diplomática inválida." };
    }

    if (rel.relacao > 100) rel.relacao = 100;
    if (rel.relacao < 0) rel.relacao = 0;
    if (Estado.capitalPolitico > 100) Estado.capitalPolitico = 100;
    return { sucesso: true, msg: `Relação com ${rel.nome} agora é ${rel.relacao.toFixed(0)}/100.` };
}

function acordoComercial(id) {
    let rel = Estado.diplomacia.find(d => d.id === id);
    if (!rel) return { sucesso: false, msg: "Bloco diplomático não encontrado." };
    if (rel.relacao < 50) return { sucesso: false, msg: `Relação com ${rel.nome} fraca demais para um acordo comercial (mínimo 50).` };

    const custoCP = 20;
    if (Estado.capitalPolitico < custoCP) return { sucesso: false, msg: "Capital Político insuficiente para negociar o acordo." };

    Estado.capitalPolitico -= custoCP;
    Estado.orcamento += 6;
    Estado.pibServ += Estado.pibServ * 0.01;
    rel.relacao += 5;
    if (rel.relacao > 100) rel.relacao = 100;

    Estado.logs.unshift(`Acordo comercial fechado com ${rel.nome}. PIB de Serviços impulsionado.`);
    return { sucesso: true, msg: `Acordo comercial com ${rel.nome} assinado!` };
}

// ===== CONGRESSO & LEIS =====

function proporLei(idLei, custoCP) {
    const leis = {
        'reforma_tributaria': { nome: 'Reforma Tributária', custo: 30, efeito: () => { Estado.aliquotaImposto = 15; Estado.pibInd += 0.2; } },
        'reforma_trabalhista': { nome: 'Reforma Trabalhista', custo: 40, efeito: () => { Estado.grupos['trabalhadores'].satisfacao -= 15; Estado.pibInd += 0.3; } },
        'auxilio_emergencial': { nome: 'Auxílio Emergencial', custo: 20, efeito: () => { Estado.grupos['renda_baixa'].satisfacao += 20; Estado.orcamento -= 15; } }
    };
    let lei = leis[idLei];
    if (!lei) return false;
    if (Estado.capitalPolitico < lei.custo) return { sucesso: false, msg: "Capital Político insuficiente." };

    let votosSim = 0; let votosNao = 0;
    let playerEcon = parseFloat(Estado.partido.econ);
    let playerSoc = parseFloat(Estado.partido.soc);

    Estado.bancadas.forEach(b => {
        let distEcon = Math.abs(playerEcon - b.eixoEcon);
        let distSoc = Math.abs(playerSoc - b.eixoSoc);
        let distTotal = (distEcon + distSoc) / 2;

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
        if (est.vocacao.includes('Agro')) Estado.pibAgro += 0.05;
        else if (est.vocacao.includes('Ind') || est.vocacao.includes('Minera')) Estado.pibInd += 0.05;
        else Estado.pibServ += 0.05;
    } else {
        Estado.pibTotal += 0.02;
    }
    return { sucesso: true, msg: "Investimento feito!" };
}

function rolarEvento() {
    if (Math.random() > 0.25) return;
    const ids = Object.keys(EVENTOS_DB);
    let idEscolhido = ids[Math.floor(Math.random() * ids.length)];
    let base = EVENTOS_DB[idEscolhido];

    // Só guarda dados serializáveis — sem funções — pra não quebrar no localStorage.
    Estado.eventosAtivos.push({
        id: idEscolhido,
        titulo: base.titulo,
        desc: base.desc,
        opcoes: base.opcoes.map(op => ({ texto: op.texto, efeitoId: op.efeitoId }))
    });
}

function salvarJogo() { localStorage.setItem('soberania2026_save', JSON.stringify(Estado)); }
function carregarJogo() {
    const save = localStorage.getItem('soberania2026_save');
    if (save) { Object.assign(Estado, JSON.parse(save)); return true; }
    return false;
}
