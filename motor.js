/**
 * SOBERANIA 2026 - MOTOR DO JOGO (v2.0 - O Cérebro)
 */

const NOMES_FORCA = { exercito: 'Exército', marinha: 'Marinha', aeronautica: 'Aeronáutica' };

const EVENTOS_DB = {
    'crise_petroleo': {
        titulo: 'Choque do Petróleo', desc: 'Preço do barril disparou no mercado internacional.',
        opcoes: [{ texto: 'Subsidiar combustível (R$ 10bi)', efeitoId: 'subsidiar_petroleo' }, { texto: 'Deixar o mercado agir', efeitoId: 'mercado_petroleo' }]
    },
    'greve_geral': {
        titulo: 'Greve Geral', desc: 'Sindicatos pararam o país em protesto.',
        opcoes: [{ texto: 'Negociar (R$ 5bi)', efeitoId: 'negociar_greve' }, { texto: 'Força policial', efeitoId: 'reprimir_greve' }]
    },
    'mensalao': {
        titulo: 'Mensalão', desc: 'Um escândalo de compra de votos estourou na imprensa.',
        opcoes: [{ texto: 'Abafar com Capital Político (50 CP)', efeitoId: 'abafar_mensalao' }, { texto: 'Deixar explodir', efeitoId: 'explodir_mensalao' }]
    },
    'panelaço': {
        titulo: 'Panelaço', desc: 'Protestos em vários estados contra o governo.',
        opcoes: [{ texto: 'Ignorar', efeitoId: 'ignorar_panelaco' }, { texto: 'Anunciar auxílio (R$ 15bi)', efeitoId: 'auxilio_panelaco' }]
    }
};

const EFEITOS_EVENTOS = {
    'subsidiar_petroleo': () => { Estado.orcamento -= 10; Estado.inflacao -= 0.5; },
    'mercado_petroleo': () => { Estado.inflacao += 1.5; Estado.estratos['trabalhadores'].satisfacao -= 5; },
    'negociar_greve': () => { Estado.orcamento -= 5; Estado.estratos['trabalhadores'].satisfacao += 15; },
    'reprimir_greve': () => { Estado.estratos['trabalhadores'].satisfacao -= 20; Estado.estratos['elite'].satisfacao += 10; },
    'abafar_mensalao': () => { if(Estado.capitalPolitico >= 50) { Estado.capitalPolitico -= 50; Estado.midiaFavoravel += 10; } else { alert('Capital insuficiente!'); } },
    'explodir_mensalao': () => { Estado.aprovacao -= 15; Estado.midiaFavoravel -= 20; },
    'ignorar_panelaco': () => { Estado.aprovacao -= 10; },
    'auxilio_panelaco': () => { Estado.orcamento -= 15; Estado.estratos['pobres'].satisfacao += 20; }
};

const Estado = {
    mes: 1, ano: 2026,
    aprovacao: 55, desemprego: 8.0, inflacao: 4.5, selic: 10.5,
    
    // Cadeia Produtiva
    pibAgro: 1.8, pibIndBase: 1.0, pibIndTransf: 1.5, pibServ: 6.7,
    pibTotal: 11.0, 
    demandaInsumos: 0, demandaBens: 0, precoInsumos: 100, precoBens: 100,
    
    // Fisco
    aliquotaImposto: 15, orcamento: 0, divida: 0, capitalPolitico: 100, midiaFavoravel: 50,
    
    // Política
    cpiAtiva: false, turnosCpi: 0, leisAprovadas: [],
    
    // Defesa
    defesa: { exercito: 55, marinha: 50, aeronautica: 52, orcamentoDefesa: 9.2, industriaBelica: 20 },
    
    // Estruturas
    estados: [], bancadas: [], estratos: {}, diplomacia: [],
    presidente: null, partido: null, eventosAtivos: [], logs: []
};

function iniciarMotor(dadosJogador) {
    Estado.presidente = dadosJogador.presidente;
    Estado.partido = dadosJogador.partido;
    
    Estado.estados = JSON.parse(JSON.stringify(DADOS_BRASIL.estados)).map(est => ({
        ...est,
        subregioes: [
            { id: `cap-${est.uf}`, nome: `Capital`, construcoes: [] },
            { id: `int-${est.uf}`, nome: `Interior`, construcoes: [] }
        ]
    }));

    Estado.bancadas = JSON.parse(JSON.stringify(DADOS_BRASIL.bancadas));
    Estado.diplomacia = JSON.parse(JSON.stringify(DADOS_BRASIL.diplomacia));
    
    Estado.estratos = {};
    DADOS_BRASIL.estratos.forEach(e => {
        Estado.estratos[e.id] = { ...e, satisfacao: 50, radicalizacao: 0 };
    });

    Estado.logs = ["Governo iniciado. A nação aguarda as primeiras medidas."];
    return Estado;
}

function avancarTurno() {
    Estado.mes++;
    if (Estado.mes > 12) { Estado.mes = 1; Estado.ano++; }

    processarEconomia();
    processarPolitica();
    processarDefesa();

    // Recalcula aprovação com base nos estratos
    let somaAprovacao = 0, pesoTotal = 0;
    for (let id in Estado.estratos) {
        somaAprovacao += (Estado.estratos[id].satisfacao * Estado.estratos[id].peso);
        pesoTotal += Estado.estratos[id].peso;
    }
    Estado.aprovacao = somaAprovacao / pesoTotal;

    // CPI
    if (Estado.cpiAtiva) {
        Estado.turnosCpi++;
        Estado.aprovacao -= 2;
        Estado.capitalPolitico -= 5;
        if (Estado.turnosCpi >= 4) { Estado.cpiAtiva = false; Estado.turnosCpi = 0; Estado.logs.unshift("CPI encerrada."); }
    } else if (Estado.aprovacao < 25 && Math.random() < 0.15) {
        Estado.cpiAtiva = true;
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
    // Cadeia Produtiva (Simplificada)
    Estado.demandaInsumos = Estado.pibIndBase * 1.2;
    Estado.demandaBens = Estado.pibServ * 0.8;
    
    let ofertaInsumos = Estado.pibAgro * 1.1;
    let ofertaBens = Estado.pibIndTransf * 1.0;

    // Preços reagem à oferta e demanda (Lei de Say)
    Estado.precoInsumos = 100 * (Estado.demandaInsumos / Math.max(ofertaInsumos, 0.1));
    Estado.precoBens = 100 * (Estado.demandaBens / Math.max(ofertaBens, 0.1));

    let pressaoInflacionaria = (Estado.precoInsumos / 100) + (Estado.precoBens / 100);
    Estado.inflacao += (pressaoInflacionaria - 2) * 0.1 + (Math.random() * 0.3 - 0.1);
    
    if (Estado.inflacao < 1.5) Estado.inflacao = 1.5;
    if (Estado.inflacao > 20) Estado.inflacao = 20;

    // PIB e Orçamento
    let crescimentoBase = 0.005 + (Estado.pibIndTransf * 0.001);
    Estado.pibAgro += Estado.pibAgro * (crescimentoBase + 0.002);
    Estado.pibIndBase += Estado.pibIndBase * (crescimentoBase - (Estado.selic > 12 ? 0.002 : 0));
    Estado.pibIndTransf += Estado.pibIndTransf * (crescimentoBase - (Estado.selic > 12 ? 0.002 : 0));
    Estado.pibServ += Estado.pibServ * (crescimentoBase - (Estado.selic > 12 ? 0.001 : 0));
    
    Estado.pibTotal = Estado.pibAgro + Estado.pibIndBase + Estado.pibIndTransf + Estado.pibServ;

    let receita = Estado.pibTotal * (Estado.aliquotaImposto / 100);
    let despesa = Estado.pibTotal * 0.12 + (Estado.divida * (Estado.selic / 100));
    Estado.orcamento = receita - despesa;

    if (Estado.orcamento < 0) {
        Estado.divida += Math.abs(Estado.orcamento);
        Estado.orcamento = 0;
    }

    // Padrão de vida
    for (let id in Estado.estratos) {
        let estrato = Estado.estratos[id];
        let rendaReal = estrato.rendaBase * (1 - Estado.inflacao / 100);
        if (rendaReal < estrato.rendaBase * 0.8) {
            estrato.satisfacao -= 2;
            if (estrato.satisfacao < 20) estrato.radicalizacao += 1;
        } else {
            estrato.satisfacao += 1;
            if (estrato.satisfacao > 80) estrato.radicalizacao = Math.max(0, estrato.radicalizacao - 1);
        }
        if (estrato.satisfacao > 100) estrato.satisfacao = 100;
        if (estrato.satisfacao < 0) estrato.satisfacao = 0;
    }
}

function processarPolitica() {
    Estado.capitalPolitico += 5;
    if (Estado.capitalPolitico > 100) Estado.capitalPolitico = 100;
    
    if (Estado.midiaFavoravel > 60) Estado.aprovacao += 1;
    else if (Estado.midiaFavoravel < 40) Estado.aprovacao -= 1;
}

function processarDefesa() {
    let d = Estado.defesa;
    d.industriaBelica += (Estado.pibIndBase * 0.01) + (d.orcamentoDefesa * 0.05) - 0.3;
    if (d.industriaBelica > 100) d.industriaBelica = 100;
    if (d.industriaBelica < 0) d.industriaBelica = 0;

    let fator = (d.industriaBelica / 100) * 0.4 + (d.orcamentoDefesa / 20) * 0.3;
    ['exercito', 'marinha', 'aeronautica'].forEach(f => {
        d[f] += fator;
        if (d.orcamentoDefesa < 5) d[f] -= 0.5;
        if (d[f] > 100) d[f] = 100;
        if (d[f] < 0) d[f] = 0;
    });

    Estado.diplomacia.forEach(rel => {
        rel.relacao += (Math.random() * 1.2 - 0.6);
        if (rel.relacao > 100) rel.relacao = 100;
        if (rel.relacao < 0) rel.relacao = 0;
    });
}

function construirSubregiao(uf, subId, tipo) {
    const custos = { fabrica: 15, escola: 8, hospital: 10, ferrovia: 12, base: 12 };
    const custo = custos[tipo];
    if (Estado.orcamento < custo) return { sucesso: false, msg: "Orçamento insuficiente." };

    let est = Estado.estados.find(e => e.uf === uf);
    let sub = est.subregioes.find(s => s.id === subId);
    if (!sub) return { sucesso: false, msg: "Sub-região inválida." };

    Estado.orcamento -= custo;
    sub.construcoes.push({ tipo, turnosRestantes: 3 });

    if (tipo === 'fabrica') Estado.pibIndBase += 0.1;
    if (tipo === 'escola') Estado.pibServ += 0.05;
    if (tipo === 'hospital') Estado.estratos['pobres'].satisfacao += 5;
    if (tipo === 'ferrovia') est.infra += 5;
    if (tipo === 'base') Estado.defesa.exercito += 2;

    Estado.logs.unshift(`Construção iniciada: ${tipo} em ${sub.nome} (${uf}).`);
    return { sucesso: true, msg: "Construção iniciada!" };
}

function proporLei(idLei) {
    const leis = {
        'reforma_tributaria': { nome: 'Reforma Tributária', custo: 30, efeito: () => { Estado.aliquotaImposto = 15; Estado.pibIndTransf += 0.2; } },
        'reforma_trabalhista': { nome: 'Reforma Trabalhista', custo: 40, efeito: () => { Estado.estratos['trabalhadores'].satisfacao -= 15; Estado.pibIndTransf += 0.3; } },
        'auxilio_emergencial': { nome: 'Auxílio Emergencial', custo: 20, efeito: () => { Estado.estratos['pobres'].satisfacao += 20; Estado.orcamento -= 15; } }
    };
    let lei = leis[idLei];
    if (!lei) return false;
    if (Estado.capitalPolitico < lei.custo) return { sucesso: false, msg: "Capital Político insuficiente." };

    let votosSim = 0, votosNao = 0;
    let playerEcon = parseFloat(Estado.partido.econ);
    let playerSoc = parseFloat(Estado.partido.soc);

    Estado.bancadas.forEach(b => {
        let distEcon = Math.abs(playerEcon - b.eixoEcon);
        let distSoc = Math.abs(playerSoc - b.eixoSoc);
        let distTotal = (distEcon + distSoc) / 2;
        let chance = b.apoioBase - (distTotal * 20 * (1 - b.pragmatism));
        if (Math.random() * 100 < chance) votosSim += (b.deputados + b.senadores);
        else votosNao += (b.deputados + b.senadores);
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

function investirDefesa(forca) {
    const custo = 8.0;
    if (!Estado.defesa.hasOwnProperty(forca)) return { sucesso: false, msg: "Força inválida." };
    if (Estado.orcamento < custo) return { sucesso: false, msg: "Orçamento insuficiente." };

    Estado.orcamento -= custo;
    Estado.defesa.orcamentoDefesa += 0.5;
    Estado.defesa[forca] += 6 + (Estado.defesa.industriaBelica / 100) * 4;
    if (Estado.defesa[forca] > 100) Estado.defesa[forca] = 100;

    Estado.logs.unshift(`Investimento em ${NOMES_FORCA[forca]}.`);
    return { sucesso: true, msg: `${NOMES_FORCA[forca]} fortalecido(a).` };
}

function ajustarDiplomacia(id, acao) {
    let rel = Estado.diplomacia.find(d => d.id === id);
    if (!rel) return { sucesso: false, msg: "Bloco não encontrado." };

    if (acao === 'melhorar') {
        if (Estado.capitalPolitico < 20) return { sucesso: false, msg: "Capital insuficiente." };
        Estado.capitalPolitico -= 20;
        rel.relacao += 8 + Math.random() * 4;
    } else if (acao === 'piorar') {
        rel.relacao -= 10;
        Estado.estratos['elite'].satisfacao += 5;
        Estado.capitalPolitico += 5;
    }

    if (rel.relacao > 100) rel.relacao = 100;
    if (rel.relacao < 0) rel.relacao = 0;
    return { sucesso: true, msg: `Relação com ${rel.nome} agora é ${rel.relacao.toFixed(0)}/100.` };
}

function rolarEvento() {
    if (Math.random() > 0.2) return;
    const ids = Object.keys(EVENTOS_DB);
    let id = ids[Math.floor(Math.random() * ids.length)];
    let base = EVENTOS_DB[id];
    Estado.eventosAtivos.push({
        id, titulo: base.titulo, desc: base.desc,
        opcoes: base.opcoes.map(op => ({ texto: op.texto, efeitoId: op.efeitoId }))
    });
}

function salvarJogo() { localStorage.setItem('soberania2026_save', JSON.stringify(Estado)); }
function carregarJogo() {
    const save = localStorage.getItem('soberania2026_save');
    if (save) { Object.assign(Estado, JSON.parse(save)); return true; }
    return false;
}
