// =====================================================================
// SOBERANIA 2026 - INTERFACE E RENDERIZAÇÃO (v4.0 - O Verdadeiro Painel)
// =====================================================================

document.addEventListener("DOMContentLoaded", () => {
    configurarSetup();
    configurarAbas();
    injetarNovasAbas();
    configurarSlidersSetup();

    document.getElementById('btn-next-turn').addEventListener('click', () => {
        avancarTurno();
        atualizarTUDO();
        salvarJogo();
        
        // Checa eventos ativos (Planalto)
        if (Estado.eventosAtivos && Estado.eventosAtivos.length > 0) {
            abrirModalEvento(Estado.eventosAtivos[0]);
        }
    });

    const filtroMapa = document.getElementById('map-filter');
    if (filtroMapa) {
        filtroMapa.addEventListener('change', (e) => renderizarMapa(e.target.value));
    }

    if (localStorage.getItem('soberania2026_save')) {
        document.getElementById('btn-load-save').style.display = 'block';
        document.getElementById('btn-load-save').addEventListener('click', () => { 
            if (carregarJogo()) iniciarTelaJogo(); 
        });
    }
});

function injetarNovasAbas() {
    const tabsNav = document.querySelector('.tabs');
    if (!tabsNav) return;
    
    // Remove abas antigas que não existem mais (se houver)
    // Adiciona as novas abas necessárias
    let btnFocos = document.createElement('button');
    btnFocos.className = 'tab-btn';
    btnFocos.setAttribute('data-tab', 'tab-focos');
    btnFocos.innerHTML = '🎯 Focos Nacionais';
    tabsNav.appendChild(btnFocos);

    let btnTech = document.createElement('button');
    btnTech.className = 'tab-btn';
    btnTech.setAttribute('data-tab', 'tab-tech');
    btnTech.innerHTML = '🔬 Pesquisa';
    tabsNav.appendChild(btnTech);

    let btnDiplo = document.createElement('button');
    btnDiplo.className = 'tab-btn';
    btnDiplo.setAttribute('data-tab', 'tab-diplo');
    btnDiplo.innerHTML = '🌎 Diplomacia';
    tabsNav.appendChild(btnDiplo);

    const gameContent = document.querySelector('.game-content');

    // Painel de Focos
    let panelFocos = document.createElement('div');
    panelFocos.id = 'tab-focos';
    panelFocos.className = 'tab-panel';
    panelFocos.innerHTML = `<div class="card"><h3>Árvore de Focos</h3><div id="focos-container" class="grid-2" style="margin-top:20px;"></div></div>`;
    gameContent.appendChild(panelFocos);

    // Painel de Tech
    let panelTech = document.createElement('div');
    panelTech.id = 'tab-tech';
    panelTech.className = 'tab-panel';
    panelTech.innerHTML = `<div class="card"><h3>Centro de Pesquisa</h3><div id="tech-container" class="grid-3" style="margin-top:20px;"></div></div>`;
    gameContent.appendChild(panelTech);

    // Painel de Diplomacia
    let panelDiplo = document.createElement('div');
    panelDiplo.id = 'tab-diplo';
    panelDiplo.className = 'tab-panel';
    panelDiplo.innerHTML = `<div class="card"><h3>Itamaraty & Relações Exteriores</h3><div id="diplo-container" class="grid-2" style="margin-top:20px;"></div></div>`;
    gameContent.appendChild(panelDiplo);

    configurarAbas();
}

function configurarAbas() {
    const botoes = document.querySelectorAll('[data-tab]');
    botoes.forEach(btn => {
        const newBtn = btn.cloneNode(true);
        btn.replaceWith(newBtn);
    });
    
    document.querySelectorAll('[data-tab]').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('[data-tab]').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-panel').forEach(c => c.classList.remove('active'));
            btn.classList.add('active');
            const targetPanel = document.getElementById(btn.getAttribute('data-tab'));
            if(targetPanel) targetPanel.classList.add('active');
        });
    });
}

function configurarSlidersSetup() {
    const sl = document.getElementById('ideology-econ');
    const ss = document.getElementById('ideology-soc');
    if (sl && ss) {
        sl.addEventListener('input', (e) => {
            const v = parseInt(e.target.value);
            document.getElementById('lbl-econ').textContent = v < 0 ? "Estatista" : (v > 0 ? "Liberal" : "Desenvolvimentismo Misto");
        });
        ss.addEventListener('input', (e) => {
            const v = parseInt(e.target.value);
            document.getElementById('lbl-soc').textContent = v < 0 ? "Progressista" : (v > 0 ? "Conservador" : "Pragmático");
        });
    }
}

function configurarSetup() {
    const form = document.getElementById('setup-form');
    if (!form) return;
    
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const dados = {
            presidente: {
                nome: document.getElementById('pres-name').value,
                idade: document.getElementById('pres-age').value,
                estadoCivil: document.getElementById('pres-marital').value,
                estadoNatal: document.getElementById('pres-state').value,
                formacao: document.getElementById('pres-bg').value
            },
            partido: {
                sigla: document.getElementById('party-sigla').value,
                cor: document.getElementById('party-color').value,
                nome: document.getElementById('party-name').value,
                econ: document.getElementById('ideology-econ').value,
                soc: document.getElementById('ideology-soc').value
            }
        };
        iniciarMotor(dados);
        iniciarTelaJogo();
    });
}

function iniciarTelaJogo() {
    document.getElementById('screen-setup').classList.remove('active');
    document.getElementById('screen-game').classList.add('active');
    document.getElementById('hud-pres-name').textContent = Estado.presidente.nome;
    document.getElementById('hud-party-badge').textContent = Estado.partido.sigla;
    document.getElementById('hud-party-badge').style.backgroundColor = Estado.partido.cor;
    
    atualizarTUDO();
    salvarJogo();
}

function atualizarTUDO() {
    document.getElementById('hud-date').textContent = `Mês ${Estado.mes} de ${Estado.ano}`;
    
    document.getElementById('kpi-approval').textContent = `${Estado.aprovacao.toFixed(1)}%`;
    document.getElementById('kpi-approval').style.color = Estado.aprovacao < 30 ? 'var(--danger)' : (Estado.aprovacao > 60 ? 'var(--br-green)' : 'var(--warning)');
    
    document.getElementById('kpi-gdp').textContent = `R$ ${Estado.pib.toFixed(1)} bi`;
    document.getElementById('kpi-inflation').textContent = `${Estado.inflacao.toFixed(1)}%`;
    document.getElementById('kpi-selic').textContent = `${Estado.selic.toFixed(1)}%`;
    document.getElementById('kpi-budget').textContent = `R$ ${Estado.tesouro.toFixed(1)} bi`;
    document.getElementById('kpi-congress').textContent = `${calcularApoioCongresso().toFixed(0)}%`;

    renderizarMapa();
    renderizarEconomia();
    renderizarCongresso();
    renderizarDefesa(); // Diplomacia e Defesa na mesma aba
    renderizarFocos();
    renderizarTecnologia();
    renderizarDiplomacia();
    renderizarDiario();
}

// ===== MAPA E PROVÍNCIAS =====
function renderizarMapa(filtro) {
    filtro = filtro || (document.getElementById('map-filter') ? document.getElementById('map-filter').value : 'lealdade');
    const ufsPaths = document.querySelectorAll('.uf-path');
    if (ufsPaths.length === 0) return;

    let min = 99999, max = -99999;
    Estado.estados.forEach(est => {
        let v = filtro === 'pib' ? est.provincias.reduce((acc, p) => acc + (p.pop * p.infra), 0) : est.lealdade;
        if (v > max) max = v;
        if (v < min) min = v;
    });

    Estado.estados.forEach(est => {
        let path = document.getElementById(`BR-${est.uf}`);
        if (!path) return;
        
        path.classList.remove('nivel-critico', 'nivel-baixo', 'nivel-medio', 'nivel-bom', 'nivel-otimo');
        let valor = filtro === 'pib' ? est.provincias.reduce((acc, p) => acc + (p.pop * p.infra), 0) : est.lealdade;
        let pct = max === min ? 0.5 : (valor - min) / (max - min);
        
        if (pct < 0.2) path.classList.add('nivel-critico');
        else if (pct < 0.4) path.classList.add('nivel-baixo');
        else if (pct < 0.6) path.classList.add('nivel-medio');
        else if (pct < 0.8) path.classList.add('nivel-bom');
        else path.classList.add('nivel-otimo');

        if (!path.hasAttribute('data-bound')) {
            path.setAttribute('data-bound', 'true');
            path.addEventListener('click', () => selecionarEstado(est.uf, path));
        }
    });

    if (window.ufSelecionada) {
        let selPath = document.getElementById(`BR-${window.ufSelecionada}`);
        if (selPath) selPath.classList.add('is-selected');
    }
}

function selecionarEstado(uf, pathElement) {
    window.ufSelecionada = uf;
    document.querySelectorAll('.uf-path').forEach(p => p.classList.remove('is-selected'));
    if (pathElement) pathElement.classList.add('is-selected');

    const est = Estado.estados.find(e => e.uf === uf);
    let provinciasHtml = est.provincias.map(prov => `
        <div style="margin-top:10px; padding:15px; background:var(--bg-panel); border-left:3px solid var(--br-blue); border-radius:6px;">
            <div style="display:flex; justify-content:space-between; margin-bottom:5px;">
                <strong>${prov.nome}</strong>
                <span class="tag-pill" style="background:rgba(255,255,255,0.1); color:#fff;">Pop: ${prov.pop}M</span>
            </div>
            <p class="muted" style="font-size:0.8rem; margin-bottom:10px;">Terreno: ${prov.terreno} | Infra: ${prov.infra}/100</p>
            <div class="stat-row" style="font-size:0.8rem; border:none; padding:2px 0;"><span class="label">Slots Civis Livres</span> <span class="value" style="color:var(--br-green);">${prov.slotsCivis}</span></div>
            <div class="stat-row" style="font-size:0.8rem; border:none; padding:2px 0;"><span class="label">Slots Militares Livres</span> <span class="value" style="color:var(--danger);">${prov.slotsMilit}</span></div>
            
            <div style="display:flex; gap:10px; margin-top:10px;">
                <button class="btn-primary" style="font-size:0.7rem; padding:5px 10px;" onclick="window.construirProv('${prov.id}', 'civil')">Fábrica Civil (R$ 50)</button>
                <button class="btn-danger" style="font-size:0.7rem; padding:5px 10px;" onclick="window.construirProv('${prov.id}', 'militar')">Fábrica Militar (R$ 80)</button>
            </div>
        </div>
    `).join('');

    document.getElementById('state-details').innerHTML = `
        <div class="state-inspector">
            <h3>${est.nome} <span class="uf-chip">${est.uf}</span></h3>
            <p><strong>Lealdade ao Governo:</strong> ${est.lealdade}%</p>
            <h4 style="color:var(--br-yellow); margin-top:20px; margin-bottom:10px;">Províncias e Construções:</h4>
            ${provinciasHtml}
        </div>
    `;
}

window.construirProv = function(provId, tipo) {
    const res = construirProvincia(provId, tipo);
    alert(res.msg);
    if (res.sucesso) { atualizarTUDO(); salvarJogo(); }
};

// ===== ECONOMIA =====
function renderizarEconomia() {
    const el = document.getElementById('economy-controls');
    if (!el) return;
    
    el.innerHTML = `
        <div class="card">
            <h3>Indicadores Macroeconômicos</h3>
            <div class="stat-row"><span class="label">PIB Nacional</span> <span class="value">R$ ${Estado.pib.toFixed(1)} bi</span></div>
            <div class="stat-row"><span class="label">Tesouro (Caixa)</span> <span class="value" style="color:${Estado.tesouro > 0 ? 'var(--br-green)' : 'var(--danger)'}">R$ ${Estado.tesouro.toFixed(1)} bi</span></div>
            <div class="stat-row"><span class="label">Dívida Pública</span> <span class="value">R$ ${Estado.divida.toFixed(1)} bi</span></div>
            <div class="stat-row"><span class="label">Desemprego</span> <span class="value">${Estado.desemprego.toFixed(1)}%</span></div>
            <div class="stat-row"><span class="label">Inflação</span> <span class="value">${Estado.inflacao.toFixed(1)}%</span></div>
        </div>
        
        <div class="card slider-card">
            <h3>Política Monetária</h3>
            <div class="form-group">
                <label>Taxa Selic <span class="val">${Estado.selic.toFixed(2)}%</span></label>
                <input type="range" min="2" max="20" step="0.25" value="${Estado.selic}" onchange="window.mudarSelic(this.value)">
                <p class="muted" style="font-size:0.8rem; margin-top:5px;">Selic alta segura a inflação, mas aumenta a dívida e o desemprego.</p>
            </div>
        </div>
    `;
}

window.mudarSelic = function(v) { Estado.selic = parseFloat(v); atualizarTUDO(); salvarJogo(); };

// ===== CONGRESSO E LEIS =====
function renderizarCongresso() {
    const el = document.getElementById('congress-benches');
    if (!el) return;

    let html = `<div class="capital-politico-box"><span>Capital Político:</span><strong>${Estado.capitalPolitico.toFixed(0)} / 100</strong></div>`;
    html += `<h4 style="margin-top:20px; color:var(--br-yellow);">Classes Sociais (Satisfação)</h4><div class="grid-3" style="margin-top:10px; margin-bottom:30px;">`;
    
    for (let id in Estado.populacao) {
        let p = Estado.populacao[id];
        let cor = p.satisfacao > 60 ? 'var(--br-green)' : (p.satisfacao < 40 ? 'var(--danger)' : 'var(--warning)');
        html += `
            <div class="ig-card" style="border-left-color:${cor};">
                <strong>${p.nome}</strong>
                <small>${p.demanda}</small>
                <div class="stat-row" style="padding:5px 0; border:none;"><span class="label">Satisfação</span><span class="value" style="color:${cor}">${p.satisfacao.toFixed(0)}%</span></div>
                <div class="progress-track"><div class="progress-fill" style="width:${p.satisfacao}%; background:${cor};"></div></div>
            </div>
        `;
    }
    html += `</div>`;

    html += `<h4 style="color:var(--br-yellow);">Leis Disponíveis para Votação</h4><div class="grid-2" style="margin-top:10px;">`;
    DADOS_BRASIL.leis.forEach(lei => {
        let isAtiva = Estado.leisAtivas.includes(lei.id);
        html += `
            <div class="card" style="border-top:3px solid ${isAtiva ? 'var(--br-green)' : 'var(--border)'}; opacity:${isAtiva ? '0.6' : '1'}; padding:15px;">
                <h4>${lei.nome}</h4>
                <p class="muted" style="font-size:0.85rem; margin-bottom:10px;">${lei.desc}</p>
                ${isAtiva ? `<button class="btn-secondary" disabled>Lei Sancionada</button>` : `<button class="btn-primary" onclick="window.passarLei('${lei.id}')">Pautar Votação (Custo: 30 CP)</button>`}
            </div>
        `;
    });
    html += `</div>`;
    el.innerHTML = html;
}

window.passarLei = function(id) {
    const res = proporLei(id);
    alert(res.msg);
    atualizarTUDO(); salvarJogo();
};

// ===== FOCOS NACIONAIS =====
function renderizarFocos() {
    const el = document.getElementById('focos-container');
    if (!el) return;

    let html = '';
    if (Estado.focoAtual) {
        let foco = DADOS_BRASIL.focosNacionais.find(f => f.id === Estado.focoAtual);
        html += `
            <div style="grid-column: 1 / -1;" class="cpi-alert" style="background:rgba(0, 156, 59, 0.2); border-color:var(--br-green);">
                <h4 style="color:var(--br-green);">🎯 Em Andamento: ${foco.nome}</h4>
                <p>Conclusão em ${Estado.turnosFocoRestantes} meses.</p>
            </div>
        `;
    }

    DADOS_BRASIL.focosNacionais.forEach(foco => {
        let isConcluido = Estado.focosConcluidos.includes(foco.id);
        let isAtivo = Estado.focoAtual === foco.id;
        
        let btnHtml = isConcluido 
            ? `<button class="btn-secondary" disabled>Concluído</button>` 
            : (isAtivo ? `<button class="btn-primary" disabled>Em Andamento</button>` : `<button class="btn-primary" onclick="window.iniciarFoco('${foco.id}')">Iniciar (${foco.custo} Pts)</button>`);

        html += `
            <div class="card" style="border-left: 3px solid ${isConcluido ? 'var(--br-green)' : (isAtivo ? 'var(--br-yellow)' : 'var(--border)')}; opacity: ${isConcluido ? '0.6' : '1'}; padding:15px; margin-bottom:10px;">
                <small class="muted" style="font-weight:bold;">${foco.ramo}</small>
                <h4>${foco.nome}</h4>
                <p class="muted" style="font-size:0.85rem; margin-bottom:10px;">${foco.desc}</p>
                ${btnHtml}
            </div>
        `;
    });
    el.innerHTML = html;
}

window.iniciarFoco = function(id) {
    const res = iniciarFoco(id);
    alert(res.msg);
    if(res.sucesso) { atualizarTUDO(); salvarJogo(); }
};

// ===== TECNOLOGIA =====
function renderizarTecnologia() {
    const el = document.getElementById('tech-container');
    if (!el) return;

    let html = `
        <div style="grid-column: 1 / -1; margin-bottom:20px;" class="capital-politico-box">
            <span>Pontos de Pesquisa Gerados por Mês:</span>
            <strong style="color:var(--br-yellow);">${Estado.pontosPesquisa.toFixed(1)} pts</strong>
        </div>
    `;
    
    DADOS_BRASIL.tecnologias.forEach(tech => {
        let isConcluido = Estado.tecnologiasDesbloqueadas.includes(tech.id);
        let isAtivo = Estado.pesquisaAtual === tech.id;
        
        let btnHtml = isConcluido 
            ? `<button class="btn-secondary" disabled>Desbloqueado</button>` 
            : (isAtivo ? `<button class="btn-primary" disabled>Pesquisando...</button>` : `<button class="btn-secondary" onclick="window.pesquisarTech('${tech.id}')">Pesquisar (${tech.custo} pts)</button>`);

        html += `
            <div class="card" style="border-top: 3px solid var(--br-blue-bright); opacity: ${isConcluido ? '0.5' : '1'}; padding:15px; margin-bottom:10px;">
                <small class="muted" style="font-weight:bold; color:var(--br-blue-bright);">${tech.categoria}</small>
                <h4>${tech.nome}</h4>
                ${btnHtml}
            </div>
        `;
    });
    el.innerHTML = html;
}

window.pesquisarTech = function(id) {
    const res = iniciarPesquisa(id);
    alert(res.msg);
    if(res.sucesso) { atualizarTUDO(); salvarJogo(); }
};

// ===== DIPLOMACIA =====
function renderizarDiplomacia() {
    const el = document.getElementById('diplo-container');
    if (!el) return;

    let html = '';
    Estado.paises.forEach(pais => {
        let cor = pais.relacao > 60 ? 'var(--br-green)' : (pais.relacao < 30 ? 'var(--danger)' : 'var(--warning)');
        html += `
            <div class="card" style="padding:15px; margin-bottom:10px;">
                <div style="display:flex; justify-content:space-between; margin-bottom:5px;">
                    <h4>${pais.nome}</h4>
                    <strong style="color:${cor};">Relação: ${pais.relacao}/100</strong>
                </div>
                <p class="muted" style="font-size:0.8rem; margin-bottom:15px;">Ideologia: ${pais.ideologia} | Força Econômica: ${pais.forcaEconomica}</p>
                
                <div style="display:flex; gap:10px;">
                    <button class="btn-secondary" onclick="window.melhorarRel('${pais.id}')">Aproximação Diplomática (20 CP)</button>
                    <button class="btn-primary" onclick="window.acordoComercial('${pais.id}')">Acordo Comercial</button>
                </div>
            </div>
        `;
    });
    el.innerHTML = html;
}

window.melhorarRel = function(id) {
    const res = melhorarRelacao(id);
    alert(res.msg);
    if(res.sucesso) { atualizarTUDO(); salvarJogo(); }
};

window.acordoComercial = function(id) {
    const res = fazerAcordoComercial(id);
    alert(res.msg);
    if(res.sucesso) { atualizarTUDO(); salvarJogo(); }
};

// ===== DIÁRIO E EVENTOS =====
function renderizarDiario() {
    const log = document.getElementById('gov-log');
    if (log) log.innerHTML = Estado.logs.slice(0, 30).map(l => `<li>${l}</li>`).join('');
}

function renderizarDefesa() {
    // Espaço reservado para as forças armadas
}

function abrirModalEvento(ev) {
    let botoesHtml = ev.opcoes.map((op, i) => `<button class="btn-primary" onclick="window.resolverEventoUI(${i})" style="margin-top:10px;">${op.texto}</button>`).join('');
    let modal = document.getElementById('modal-evento');
    if (!modal) { modal = document.createElement('div'); modal.id = 'modal-evento'; document.body.appendChild(modal); }
    
    modal.innerHTML = `
        <div class="evento-card">
            <h2>⚠️ ${ev.titulo}</h2>
            <p>${ev.desc}</p>
            <div style="display:flex; flex-direction:column;">
                ${botoesHtml}
            </div>
        </div>
    `;
    modal.style.display = 'flex';
}

window.resolverEventoUI = function(i) {
    resolverEvento(i); // Chama a função do motor.js
    document.getElementById('modal-evento').style.display = 'none';
    atualizarTUDO();
    salvarJogo();
};
