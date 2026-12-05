// =====================================================================
// SOBERANIA 2026 - INTERFACE E RENDERIZAÇÃO (v3.0 - O Painel de Controle)
// =====================================================================

document.addEventListener("DOMContentLoaded", () => {
    configurarSetup();
    configurarAbas();
    injetarNovasAbas(); // Injeta Focos e Tecnologia no HTML do Claude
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
    
    // Cria o botão de Focos
    let btnFocos = document.createElement('button');
    btnFocos.className = 'tab-btn';
    btnFocos.setAttribute('data-tab', 'tab-focos');
    btnFocos.innerHTML = '🎯 Focos Nacionais';
    tabsNav.appendChild(btnFocos);

    // Cria o botão de Tecnologia
    let btnTech = document.createElement('button');
    btnTech.className = 'tab-btn';
    btnTech.setAttribute('data-tab', 'tab-tech');
    btnTech.innerHTML = '🔬 Pesquisa & Tech';
    tabsNav.appendChild(btnTech);

    // Cria o painel de Focos
    const gameContent = document.querySelector('.game-content');
    let panelFocos = document.createElement('div');
    panelFocos.id = 'tab-focos';
    panelFocos.className = 'tab-panel';
    panelFocos.innerHTML = `<div class="card"><h3>Focos Nacionais (HoI4)</h3><div id="focos-container"></div></div>`;
    gameContent.appendChild(panelFocos);

    // Cria o painel de Tech
    let panelTech = document.createElement('div');
    panelTech.id = 'tab-tech';
    panelTech.className = 'tab-panel';
    panelTech.innerHTML = `<div class="card"><h3>Pesquisa Tecnológica</h3><div id="tech-container"></div></div>`;
    gameContent.appendChild(panelTech);

    // Re-configura os listeners das abas para incluir as novas
    configurarAbas();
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
    
    // HUD KPIs (Adequando aos IDs do index.html do Claude)
    document.getElementById('kpi-approval').textContent = `${Estado.aprovacao.toFixed(1)}%`;
    document.getElementById('kpi-approval').style.color = Estado.aprovacao < 30 ? 'var(--danger)' : (Estado.aprovacao > 60 ? 'var(--br-green)' : 'var(--warning)');
    
    document.getElementById('kpi-gdp').textContent = `R$ ${Estado.pib.toFixed(1)} bi`;
    document.getElementById('kpi-inflation').textContent = `${Estado.inflacao.toFixed(1)}%`;
    document.getElementById('kpi-selic').textContent = `${Estado.selic.toFixed(1)}%`;
    document.getElementById('kpi-budget').textContent = `R$ ${Estado.tesouro.toFixed(1)} bi`;
    
    // Congresso (Calculado baseado na popularidade do governo)
    let apoioCongresso = Estado.capitalPolitico > 50 ? 60 : 40;
    document.getElementById('kpi-congress').textContent = `${apoioCongresso}%`;

    // Renderiza as abas ativas
    renderizarMapa();
    renderizarEconomia();
    renderizarCongresso();
    renderizarDefesa();
    renderizarFocos();
    renderizarTecnologia();
    renderizarDiario();
}

function configurarAbas() {
    const botoes = document.querySelectorAll('[data-tab]');
    botoes.forEach(btn => {
        // Remove listener antigo para não duplicar
        btn.replaceWith(btn.cloneNode(true));
    });
    
    // Re-seleciona após o clone
    const newBotoes = document.querySelectorAll('[data-tab]');
    newBotoes.forEach(btn => {
        btn.addEventListener('click', () => {
            newBotoes.forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-panel').forEach(c => c.classList.remove('active'));
            btn.classList.add('active');
            document.getElementById(btn.getAttribute('data-tab')).classList.add('active');
        });
    });
}

// ===== MAPA =====
function renderizarMapa(filtro) {
    filtro = filtro || (document.getElementById('map-filter') ? document.getElementById('map-filter').value : 'approval');
    const ufsPaths = document.querySelectorAll('.uf-path');
    if (ufsPaths.length === 0) return;

    let min = 99999, max = -99999;
    Estado.estados.forEach(est => {
        let v = filtro === 'gdp' ? est.infraestrutura : est.lealdade;
        if (v > max) max = v;
        if (v < min) min = v;
    });

    Estado.estados.forEach(est => {
        let path = document.getElementById(`BR-${est.uf}`);
        if (!path) return;
        
        path.classList.remove('nivel-critico', 'nivel-baixo', 'nivel-medio', 'nivel-bom', 'nivel-otimo');
        let valor = filtro === 'gdp' ? est.infraestrutura : est.lealdade;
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
    
    // Formata os recursos
    let recHtml = Object.keys(est.recursos).map(r => `<span class="tag-pill" style="background:rgba(255,255,255,0.1); color:#fff;">${r}: ${est.recursos[r]}</span>`).join(' ');

    document.getElementById('state-details').innerHTML = `
        <div class="state-inspector">
            <h3>${est.nome} <span class="uf-chip">${est.uf}</span></h3>
            <p><strong>População:</strong> ${est.pop} milhões</p>
            <p><strong>Infraestrutura:</strong> ${est.infraestrutura}/100</p>
            <p><strong>Lealdade ao Governo:</strong> ${est.lealdade}%</p>
            <div style="margin-top:10px; margin-bottom:15px; display:flex; gap:5px; flex-wrap:wrap;">
                ${recHtml}
            </div>
            
            <h4 style="color:var(--br-yellow); margin-bottom:5px;">Slots de Construção</h4>
            <div class="stat-row"><span class="label">Fábricas Civis (Livres)</span> <span class="value" style="color:var(--br-green);">${est.slotsCivis}</span></div>
            <div class="stat-row"><span class="label">Fábricas Militares (Livres)</span> <span class="value" style="color:var(--danger);">${est.slotsMilitares}</span></div>
            
            <div class="invest-actions" style="margin-top:15px;">
                <button class="btn-secondary" onclick="window.construir('${uf}', 'civil')">Construir Fábrica Civil (R$ 50 bi)</button>
                <button class="btn-danger" onclick="window.construir('${uf}', 'militar')">Construir Fábrica Militar (R$ 50 bi)</button>
            </div>
        </div>
    `;
}

window.construir = function(uf, tipo) {
    const res = construir(uf, tipo);
    alert(res.msg);
    if (res.sucesso) { atualizarTUDO(); salvarJogo(); }
};

// ===== ECONOMIA =====
function renderizarEconomia() {
    const el = document.getElementById('economy-controls');
    if (!el) return;
    
    el.innerHTML = `
        <div class="card">
            <h3>Macroeconomia</h3>
            <div class="stat-row"><span class="label">PIB Total</span> <span class="value">R$ ${Estado.pib.toFixed(1)} bi</span></div>
            <div class="stat-row"><span class="label">Tesouro Nacional</span> <span class="value" style="color:${Estado.tesouro > 0 ? 'var(--br-green)' : 'var(--danger)'}">R$ ${Estado.tesouro.toFixed(1)} bi</span></div>
            <div class="stat-row"><span class="label">Dívida Pública</span> <span class="value">R$ ${Estado.divida.toFixed(1)} bi</span></div>
            <div class="stat-row"><span class="label">Desemprego</span> <span class="value">${Estado.desemprego.toFixed(1)}%</span></div>
        </div>
        
        <div class="card slider-card">
            <h3>Política Fiscal e Monetária</h3>
            <div class="form-group">
                <label>Taxa Selic <span class="val">${Estado.selic.toFixed(2)}%</span></label>
                <input type="range" min="2" max="20" step="0.25" value="${Estado.selic}" onchange="window.mudarSelic(this.value)">
                <p class="muted" style="font-size:0.8rem; margin-top:5px;">Juros altos controlam a inflação, mas aumentam o desemprego e a dívida.</p>
            </div>
        </div>
    `;
}

window.mudarSelic = function(v) { Estado.selic = parseFloat(v); atualizarTUDO(); salvarJogo(); };

// ===== CONGRESSO / POLÍTICA =====
function renderizarCongresso() {
    const el = document.getElementById('congress-benches');
    if (!el) return;

    let html = `<div class="capital-politico-box"><span>Capital Político:</span><strong>${Estado.capitalPolitico.toFixed(0)} / 100</strong></div>`;
    html += `<h4>Classes Sociais (Vic3)</h4><div class="grid-3" style="margin-top:10px; margin-bottom:20px;">`;
    
    for (let id in Estado.populacao) {
        let p = Estado.populacao[id];
        let cor = p.satisfacao > 60 ? 'var(--br-green)' : (p.satisfacao < 40 ? 'var(--danger)' : 'var(--warning)');
        html += `
            <div class="ig-card" style="border-left-color:${cor};">
                <strong>${p.nome}</strong>
                <small>Renda: R$ ${p.renda} | Pop: ${p.popNacional}%</small>
                <div class="stat-row" style="padding:5px 0; border:none;"><span class="label">Satisfação</span><span class="value" style="color:${cor}">${p.satisfacao.toFixed(0)}%</span></div>
                <div class="progress-track"><div class="progress-fill" style="width:${p.satisfacao}%; background:${cor};"></div></div>
            </div>
        `;
    }
    html += `</div>`;
    el.innerHTML = html;
}

// ===== DEFESA =====
function renderizarDefesa() {
    const el = document.getElementById('defense-overview');
    if (!el) return;
    el.innerHTML = `
        <div class="card">
            <h3>Forças Armadas</h3>
            <p class="muted">O poder militar depende do orçamento e da indústria bélica.</p>
            <div class="defense-grid">
                <div class="defense-stat"><span>Exército</span><strong>Em breve</strong></div>
                <div class="defense-stat"><span>Marinha</span><strong>Em breve</strong></div>
                <div class="defense-stat"><span>Aeronáutica</span><strong>Em breve</strong></div>
            </div>
        </div>
    `;
}

// ===== FOCOS NACIONAIS (HOI4) =====
function renderizarFocos() {
    const el = document.getElementById('focos-container');
    if (!el) return;

    let html = '';
    if (Estado.focoAtual) {
        let foco = DADOS_BRASIL.focosNacionais.find(f => f.id === Estado.focoAtual);
        html += `
            <div class="cpi-alert" style="background:rgba(0, 156, 59, 0.2); border-color:var(--br-green);">
                <h4 style="color:var(--br-green);">🎯 Em Andamento: ${foco.nome}</h4>
                <p>Conclusão em ${Estado.turnosFocoRestantes} meses.</p>
                <div class="progress-track"><div class="progress-fill" style="width:${100 - (Estado.turnosFocoRestantes / foco.tempo * 100)}%;"></div></div>
            </div>
        `;
    }

    html += `<div class="grid-2" style="margin-top:20px;">`;
    DADOS_BRASIL.focosNacionais.forEach(foco => {
        let isConcluido = Estado.focosConcluidos.includes(foco.id);
        let isAtivo = Estado.focoAtual === foco.id;
        
        let btnHtml = isConcluido 
            ? `<button class="btn-secondary" disabled>Concluído</button>` 
            : (isAtivo ? `<button class="btn-primary" disabled>Em Andamento</button>` : `<button class="btn-primary" onclick="window.iniciarFoco('${foco.id}')">Iniciar (${foco.custo} Pts)</button>`);

        html += `
            <div class="card" style="border-top: 3px solid ${isConcluido ? 'var(--br-green)' : (isAtivo ? 'var(--br-yellow)' : 'var(--border)')}; opacity: ${isConcluido ? '0.6' : '1'};">
                <h4 style="color:var(--text-main); margin-bottom:5px;">${foco.nome}</h4>
                <p class="muted" style="font-size:0.85rem; margin-bottom:15px;">${foco.desc}</p>
                ${btnHtml}
            </div>
        `;
    });
    html += `</div>`;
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

    let html = `<div class="stat-row"><span class="label">Pontos de Pesquisa Disponíveis</span> <span class="value" style="color:var(--br-yellow); font-size:1.2rem;">${Estado.pontosPesquisa.toFixed(1)}</span></div>`;
    
    if (Estado.pesquisaAtual) {
        let tech = DADOS_BRASIL.tecnologias.find(t => t.id === Estado.pesquisaAtual);
        html += `
            <div class="cpi-alert" style="background:rgba(46, 92, 240, 0.2); border-color:var(--br-blue-bright);">
                <h4 style="color:var(--br-blue-bright);">🔬 Pesquisando: ${tech.nome}</h4>
                <p>Progresso: ${Estado.pontosPesquisa.toFixed(1)} / ${tech.custo} pts</p>
                <div class="progress-track"><div class="progress-fill" style="width:${(Estado.pontosPesquisa / tech.custo) * 100}%; background:var(--br-blue-bright);"></div></div>
            </div>
        `;
    }

    html += `<div class="grid-3" style="margin-top:20px;">`;
    DADOS_BRASIL.tecnologias.forEach(tech => {
        let isConcluido = Estado.tecnologiasDesbloqueadas.includes(tech.id);
        let isAtivo = Estado.pesquisaAtual === tech.id;
        
        let btnHtml = isConcluido 
            ? `<button class="btn-secondary" disabled>Desbloqueado</button>` 
            : (isAtivo ? `<button class="btn-primary" disabled>Pesquisando...</button>` : `<button class="btn-secondary" onclick="window.iniciarPesquisa('${tech.id}')">Pesquisar</button>`);

        html += `
            <div class="card" style="border-left: 3px solid var(--br-blue-bright); opacity: ${isConcluido ? '0.5' : '1'};">
                <small class="muted" style="text-transform:uppercase; font-weight:bold;">${tech.categoria}</small>
                <h4 style="color:var(--text-main); margin-bottom:5px;">${tech.nome}</h4>
                <p class="muted" style="font-size:0.8rem; margin-bottom:10px;">Custo: ${tech.custo} pts</p>
                ${btnHtml}
            </div>
        `;
    });
    html += `</div>`;
    el.innerHTML = html;
}

window.iniciarPesquisa = function(id) {
    const res = iniciarPesquisa(id);
    alert(res.msg);
    if(res.sucesso) { atualizarTUDO(); salvarJogo(); }
};

// ===== DIÁRIO =====
function renderizarDiario() {
    const log = document.getElementById('gov-log');
    if (log) log.innerHTML = Estado.logs.slice(0, 30).map(l => `<li>${l}</li>`).join('');
}

function abrirModalEvento(ev) {
    // ... Lógica do modal já implementada anteriormente
}
