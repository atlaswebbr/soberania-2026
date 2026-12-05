// =====================================================================
// SOBERANIA 2026 - MOTOR DO JOGO (v4.0 - PARTE 1)
// =====================================================================

const Estado = {
    mes: 1, ano: 2026,
    tesouro: 0, divida: 0, pib: 0,
    inflacao: 0, desemprego: 0, selic: 0,
    aprovacao: 50, capitalPolitico: 100,
    
    // Pesquisa e Focos
    pontosPesquisa: 0,
    pesquisaAtual: null,
    tecnologiasDesbloqueadas: [],
    focoAtual: null,
    turnosFocoRestantes: 0,
    focosConcluidos: [],
    
    // Leis Ativas (IDs)
    leisAtivas: [],

    // Dados do Jogador
    presidente: null, partido: null,
    
    // Estruturas Clonadas do Dados.js
    estados: [], populacao: {}, congresso: [], paises: [], logs: [], eventosAtivos: []
};

function iniciarMotor(dadosJogador) {
    Estado.presidente = dadosJogador.presidente;
    Estado.partido = dadosJogador.partido;
    
    // 1. Carrega Macroeconomia
    Estado.tesouro = DADOS_BRASIL.economiaInicial.tesouroNacional;
    Estado.divida = DADOS_BRASIL.economiaInicial.dividaPublica;
    Estado.pib = DADOS_BRASIL.economiaInicial.pib;
    Estado.inflacao = DADOS_BRASIL.economiaInicial.inflacao;
    Estado.desemprego = DADOS_BRASIL.economiaInicial.desemprego;
    Estado.selic = DADOS_BRASIL.economiaInicial.selic;
    
    // 2. Clona Estados e Províncias
    Estado.estados = JSON.parse(JSON.stringify(DADOS_BRASIL.estados));
    
    // 3. Clona População (Estratos Sociais)
    Estado.populacao = {};
    DADOS_BRASIL.populacao.forEach(pop => {
        // Cria uma cópia com nível de satisfação inicial
        Estado.populacao[pop.id] = { ...pop, satisfacao: 50 };
    });

    // 4. Clona Congresso e Diplomacia
    Estado.congresso = JSON.parse(JSON.stringify(DADOS_BRASIL.congresso));
    Estado.paises = JSON.parse(JSON.stringify(DADOS_BRASIL.paises));

    Estado.logs = ["Governo empossado. O Brasil aguarda suas diretrizes."];
    return Estado;
}

function avancarTurno() {
    Estado.mes++;
    if (Estado.mes > 12) { Estado.mes = 1; Estado.ano++; }

    processarEconomia();
    processarPesquisa();
    processarFocos();
    processarSociedade();
    processarPolitica();

    // Eventos Aleatórios (Planalto)
    if (Math.random() < 0.15) {
        dispararEventoAleatorio();
    }

    return Estado;
}

// ===== 1. ECONOMIA =====
function processarEconomia() {
    let producaoTotal = 0;
    
    // Soma a produção de todas as províncias (População + Infraestrutura + Slots construídos)
    Estado.estados.forEach(est => {
        est.provincias.forEach(prov => {
            // Produção base: (População * 50) * (Infraestrutura / 50)
            let eficiencia = prov.infra / 50;
            let producaoProv = (prov.pop * 50) * eficiencia;
            
            // Modificadores de Tecnologia (exemplo básico)
            if (Estado.tecnologiasDesbloqueadas.includes("tech_automacao")) producaoProv *= 1.15;
            if (Estado.tecnologiasDesbloqueadas.includes("tech_ia")) producaoProv *= 1.25;
            
            producaoTotal += producaoProv;
        });
    });

    // O PIB cresce ou diminui com base na produção
    let pibAnterior = Estado.pib;
    Estado.pib = (producaoTotal + 4000); // +4000 é o setor de serviços base (burocracia/governo)
    let crescimento = (Estado.pib - pibAnterior) / pibAnterior;

    // Arrecadação (25% do PIB) e Gastos (20% do PIB + Juros da Dívida)
    let arrecadacao = Estado.pib * 0.25;
    let gastos = (Estado.pib * 0.20) + (Estado.divida * (Estado.selic / 100));
    
    // Leis que afetam gastos
    if (Estado.leisAtivas.includes("lei_teto_gastos")) gastos *= 0.9;

    Estado.tesouro += (arrecadacao - gastos);
    
    // Se o tesouro ficar negativo, aumenta a dívida e a inflação
    if (Estado.tesouro < 0) {
        Estado.divida += Math.abs(Estado.tesouro);
        Estado.tesouro = 0;
        Estado.inflacao += 1.0;
        Estado.logs.unshift("ALERTA: Tesouro no vermelho. O governo emitiu títulos e a inflação subiu.");
    }

    // Dinâmica de Inflação e Desemprego
    if (crescimento > 0.02) Estado.inflacao += 0.5; // Economia aquecida
    if (Estado.selic > 12) {
        Estado.desemprego += 0.4;
        Estado.inflacao -= 0.6;
    } else if (Estado.selic < 8) {
        Estado.desemprego -= 0.2;
        Estado.inflacao += 0.8;
    }

    if (Estado.inflacao < 0) Estado.inflacao = 0;
    if (Estado.desemprego < 2) Estado.desemprego = 2;
}

// ===== 2. PESQUISA (HoI4) =====
function processarPesquisa() {
    let pontosGerados = (Estado.pib * 0.001) + (Estado.populacao['classe_media'].popNacional * 0.1);
    Estado.pontosPesquisa += pontosGerados;

    if (Estado.pesquisaAtual) {
        let tech = DADOS_BRASIL.tecnologias.find(t => t.id === Estado.pesquisaAtual);
        if (Estado.pontosPesquisa >= tech.custo) {
            Estado.pontosPesquisa -= tech.custo;
            Estado.tecnologiasDesbloqueadas.push(tech.id);
            Estado.pesquisaAtual = null;
            Estado.logs.unshift(`TECNOLOGIA: ${tech.nome} concluída!`);
        }
    }
}

// ===== 3. FOCOS NACIONAIS (HoI4) =====
function processarFocos() {
    if (Estado.focoAtual) {
        Estado.turnosFocoRestantes--;
        if (Estado.turnosFocoRestantes <= 0) {
            let foco = DADOS_BRASIL.focosNacionais.find(f => f.id === Estado.focoAtual);
            Estado.focosConcluidos.push(foco.id);
            Estado.focoAtual = null;
            Estado.logs.unshift(`FOCO CONCLUÍDO: ${foco.nome}!`);
            // Efeitos do foco são aplicados diretamente
            if (foco.efeito.satisfacao) {
                for(let classe in foco.efeito.satisfacao) {
                    if(Estado.populacao[classe]) Estado.populacao[classe].satisfacao += foco.efeito.satisfacao[classe];
                }
            }
        }
    }
}

// ===== 4. SOCIEDADE E POPULAÇÃO (Vic3) =====
function processarSociedade() {
    let aprovacaoSoma = 0;
    let pesoTotal = 0;

    for (let id in Estado.populacao) {
        let grupo = Estado.populacao[id];
        
        // Efeitos da economia na satisfação
        let impactoInflacao = Estado.inflacao * 1.2;
        let impactoDesemprego = (id !== 'burguesia' && id !== 'militares') ? Estado.desemprego * 1.5 : 0;
        
        // Leis impactam a satisfação
        let impactoLeis = 0;
        if (Estado.leisAtivas.includes("lei_trabalhista") && id === 'operarios') impactoLeis -= 10;
        if (Estado.leisAtivas.includes("lei_cotas") && id === 'informais') impactoLeis += 10;

        // Atualiza satisfação (o centro é 50, então puxa pra baixo se a economia tá ruim)
        let delta = 1 - (impactoInflacao / 10) - (impactoDesemprego / 10) + (impactoLeis / 10);
        
        grupo.satisfacao += delta;
        if (grupo.satisfacao > 100) grupo.satisfacao = 100;
        if (grupo.satisfacao < 0) grupo.satisfacao = 0;

        aprovacaoSoma += grupo.satisfacao * grupo.popNacional;
        pesoTotal += grupo.popNacional;
    }

    Estado.aprovacao = aprovacaoSoma / pesoTotal;
}

// ===== 5. POLÍTICA E CONGRESSO (Planalto) =====
function processarPolitica() {
    // Ganha Capital Político passivamente (pode ser modificado por focos no futuro)
    Estado.capitalPolitico += 5; 
    if (Estado.capitalPolitico > 100) Estado.capitalPolitico = 100;
    
    // Risco de CPI se a aprovação despencar
    if (Estado.aprovacao < 30 && Math.random() < 0.1) {
        Estado.logs.unshift("CRISE: A oposição está protocolando um pedido de CPI no Congresso!");
        // Aqui no futuro a gente implementa o sistema de CPI de verdade
    }
}

// ===== AÇÕES DO JOGADOR =====

function iniciarFoco(focoId) {
    if (Estado.focoAtual) return { sucesso: false, msg: "Já existe um foco em andamento." };
    let foco = DADOS_BRASIL.focosNacionais.find(f => f.id === focoId);
    if (Estado.pontosPesquisa < foco.custo) return { sucesso: false, msg: "Pontos insuficientes." };
    
    Estado.pontosPesquisa -= foco.custo;
    Estado.focoAtual = focoId;
    Estado.turnosFocoRestantes = foco.tempo;
    return { sucesso: true, msg: `Foco iniciado: ${foco.nome}` };
}

function iniciarPesquisa(techId) {
    if (Estado.pesquisaAtual) return { sucesso: false, msg: "Já existe uma pesquisa em andamento." };
    Estado.pesquisaAtual = techId;
    return { sucesso: true, msg: "Pesquisa iniciada." };
}

function construirProvincia(idProvincia, tipo) {
    // Encontra a província no array de estados
    let est = Estado.estados.find(e => e.provincias.some(p => p.id === idProvincia));
    if (!est) return { sucesso: false, msg: "Província não encontrada." };
    let prov = est.provincias.find(p => p.id === idProvincia);

    let custo = tipo === 'militar' ? 80 : 50;
    if (Estado.tesouro < custo) return { sucesso: false, msg: "Tesouro insuficiente." };
    
    if (tipo === 'civil' && prov.slotsCivis > 0) {
        prov.slotsCivis--;
        prov.infra += 5;
        Estado.tesouro -= custo;
        Estado.logs.unshift(`Fábrica Civil construída em ${prov.nome} (${est.uf}).`);
    } else if (tipo === 'militar' && prov.slotsMilit > 0) {
        prov.slotsMilit--;
        Estado.tesouro -= custo;
        // Futuro: Aumentar poder militar da região
        Estado.logs.unshift(`Fábrica Militar construída em ${prov.nome} (${est.uf}).`);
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

function dispararEventoAleatorio() {
    let ev = DADOS_BRASIL.eventos[Math.floor(Math.random() * DADOS_BRASIL.eventos.length)];
    Estado.eventosAtivos.push(ev);
} // =====================================================================
// SOBERANIA 2026 - MOTOR DO JOGO (v4.0 - PARTE 2)
// Política, Diplomacia, Leis e Eventos
// =====================================================================

// ===== 6. CONGRESSO E LEIS (Vic3 + Planalto) =====
function proporLei(idLei) {
    let lei = DADOS_BRASIL.leis.find(l => l.id === idLei);
    if (!lei) return { sucesso: false, msg: "Lei não encontrada." };
    
    if (Estado.leisAtivas.includes(idLei)) return { sucesso: false, msg: "Essa lei já está ativa." };
    if (Estado.capitalPolitico < 30) return { sucesso: false, msg: "Capital Político insuficiente (Mínimo: 30)." };

    // Simula os votos baseados nas bancadas do Congresso
    let votosSim = 0;
    let votosNao = 0;
    let playerEcon = parseFloat(Estado.partido.econ);
    let playerSoc = parseFloat(Estado.partido.soc);

    Estado.congresso.bancadas.forEach(b => {
        let cadeiras = b.deputados + b.senadores;
        
        // Distância ideológica
        let distEcon = Math.abs(playerEcon - b.ideologiaEcon);
        let distSoc = Math.abs(playerSoc - b.ideologiaSoc);
        
        // Bancadas pragmáticas (Centrão) ligam menos pra ideologia e mais pro Capital Político
        let chanceApoio = 50 - (distEcon * 10 * (1 - b.pragmatismo)) - (distSoc * 10 * (1 - b.pragmatismo));
        
        // O Capital Político compra o Centrão
        chanceApoio += (Estado.capitalPolitico * 0.2 * b.pragmatismo);

        if (Math.random() * 100 < chanceApoio) votosSim += cadeiras;
        else votosNao += cadeiras;
    });

    if (votosSim > votosNao) {
        Estado.capitalPolitico -= 30; // Custo de aprovar
        Estado.leisAtivas.push(idLei);
        Estado.logs.unshift(`LEI APROVADA: ${lei.nome} (${votosSim} a favor, ${votosNao} contra).`);
        return { sucesso: true, msg: `Aprovada! ${votosSim} votos a favor.` };
    } else {
        Estado.capitalPolitico -= 15; // Custo de tentar e falhar
        Estado.logs.unshift(`LEI REJEITADA: ${lei.nome} (${votosSim} a favor, ${votosNao} contra).`);
        return { sucesso: false, msg: `Rejeitada! ${votosNao} votos contra.` };
    }
}

function calcularApoioCongresso() {
    let playerEcon = parseFloat(Estado.partido.econ);
    let playerSoc = parseFloat(Estado.partido.soc);
    let totalCadeiras = 0;
    let apoioPonderado = 0;

    Estado.congresso.bancadas.forEach(b => {
        let cadeiras = b.deputados + b.senadores;
        let distEcon = Math.abs(playerEcon - b.ideologiaEcon);
        let distSoc = Math.abs(playerSoc - b.ideologiaSoc);
        
        let chanceApoio = 50 - (distEcon * 10 * (1 - b.pragmatismo)) - (distSoc * 10 * (1 - b.pragmatismo));
        chanceApoio = Math.max(0, Math.min(100, chanceApoio)); // Limita entre 0 e 100
        
        apoioPonderado += chanceApoio * cadeiras;
        totalCadeiras += cadeiras;
    });

    return totalCadeiras > 0 ? (apoioPonderado / totalCadeiras) : 0;
}

// ===== 7. DIPLOMACIA E COMÉRCIO (AoH3 / HoI4) =====
function melhorarRelacao(paisId) {
    let pais = Estado.paises.find(p => p.id === paisId);
    if (!pais) return { sucesso: false, msg: "País não encontrado." };
    if (Estado.capitalPolitico < 20) return { sucesso: false, msg: "Capital Político insuficiente." };

    Estado.capitalPolitico -= 20;
    pais.relacao += 10;
    if (pais.relacao > 100) pais.relacao = 100;
    
    Estado.logs.unshift(`Diplomacia: Relação com ${pais.nome} melhorou para ${pais.relacao}/100.`);
    return { sucesso: true, msg: `Relação com ${pais.nome} melhorada.` };
}

function fazerAcordoComercial(paisId) {
    let pais = Estado.paises.find(p => p.id === paisId);
    if (!pais) return { sucesso: false, msg: "País não encontrado." };
    if (pais.relacao < 60) return { sucesso: false, msg: "Relação muito baixa para um acordo (Mínimo: 60)." };

    // Efeito do acordo: Dinheiro imediato + Bônus de PIB
    let valorAcordo = 50.0 + (pais.forcaEconomica * 0.5); 
    Estado.tesouro += valorAcordo;
    Estado.pib *= 1.02; // Aumenta o PIB em 2%
    
    pais.relacao -= 10; // O acordo consome um pouco da boa vontade
    Estado.logs.unshift(`ACORDO COMERCIAL: Fechado com ${pais.nome}. Tesouro +R$ ${valorAcordo.toFixed(1)} bi.`);
    return { sucesso: true, msg: `Acordo com ${pais.nome} assinado!` };
}

// ===== 8. RESOLUÇÃO DE EVENTOS (Planalto) =====
function resolverEvento(indexOpcao) {
    if (!Estado.eventosAtivos || Estado.eventosAtivos.length === 0) return;
    
    let ev = Estado.eventosAtivos.shift(); // Pega o primeiro evento da fila
    let opcao = ev.opcoes[indexOpcao];
    
    if (opcao.efeito) {
        // Aplica os efeitos da escolha do jogador
        if (opcao.efeito.tesouro) Estado.tesouro += opcao.efeito.tesouro;
        if (opcao.efeito.aprovacao) Estado.aprovacao += opcao.efeito.aprovacao;
        if (opcao.efeito.capitalPolitico) Estado.capitalPolitico += opcao.efeito.capitalPolitico;
        if (opcao.efeito.inflacao) Estado.inflacao += opcao.efeito.inflacao;
        
        // Afeta classes sociais específicas
        if (opcao.efeito.satisfacao) {
            for (let classe in opcao.efeito.satisfacao) {
                if (Estado.populacao[classe]) {
                    Estado.populacao[classe].satisfacao += opcao.efeito.satisfacao[classe];
                }
            }
        }
        
        Estado.logs.unshift(`EVENTO: ${ev.titulo} - Escolha: ${opcao.texto}`);
    }
}
