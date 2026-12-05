/**
 * SOBERANIA 2026 - INTERFACE E RENDERIZAÇÃO (v0.5 - Premium Sync)
 * Adaptado para o novo index.html e style.css (Mapa SVG e Cards Premium)
 */

document.addEventListener("DOMContentLoaded", () => {
    configurarSetup();
    configurarAbas();
    
    // Sliders da tela de setup (atualizar texto ao arrastar)
    const sliderEcon = document.getElementById('ideology-econ');
    const sliderSoc = document.getElementById('ideology-soc');
    if (sliderEcon && sliderSoc) {
        sliderEcon.addEventListener('input', (e) => {
            const v = parseInt(e.target.value);
            document.getElementById('lbl-econ').textContent = v < 0 ? "Estatista" : (v > 0 ? "Liberal" : "Desenvolvimentismo Misto");
        });
        sliderSoc.addEventListener('input', (e) => {
            const v = parseInt(e.target.value);
            document.getElementById('lbl-soc').textContent = v < 0 ? "Progressista" : (v > 0 ? "Conservador" : "Pragmático");
        });
    }

    document.getElementById('btn-next-turn').addEventListener('click', () => {
        avancarTurno();
        atualizarTUDO();
        salvarJogo();
        if (Estado.eventosAtivos.length > 0) {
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

function configurarSetup() {
    document.getElementById('setup-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const dadosJogador = {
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
        iniciarMotor(dadosJogador);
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
    
    document.getElementById('kpi-gdp').textContent = `R$ ${Estado.pibTotal.toFixed(1)} tri`;
    document.getElementById('kpi-inflation').textContent = `${Estado.inflacao.toFixed(1)}%`;
    document.getElementById('kpi-selic').textContent = `${Estado.selic.toFixed(1)}%`;
    document.getElementById('kpi-budget').textContent = `R$ ${Estado.orcamento.toFixed(1)} bi`;
    
    if (typeof calcularApoioCongresso === 'function') {
        document.getElementById('kpi-congress').textContent = `${calcularApoioCongresso().toFixed(0)}%`;
    }

    renderizarMapa();
    renderizarEconomia();
    renderizarCongresso();
    renderizarDefesa();
    renderizarDiario();
}

function configurarAbas() {
    const botoes = document.querySelectorAll('[data-tab]');
    botoes.forEach(btn => {
        btn.addEventListener('click', () => {
            botoes.forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-panel').forEach(c => c.classList.remove('active'));
            btn.classList.add('active');
            document.getElementById(btn.getAttribute('data-tab')).classList.add('active');
        });
    });
}

// ===== MAPA SVG =====
function renderizarMapa(filtro) {
    filtro = filtro || (document.getElementById('map-filter') ? document.getElementById('map-filter').value : 'approval');
    
    // Pega todos os paths do mapa
    const ufsPaths = document.querySelectorAll('.uf-path');
    if (ufsPaths.length === 0) return;

    // Descobre min e max para normalizar as cores
    let valores = Estado.estados.map(e => filtro === 'gdp' ? e.pib : (filtro === 'infra' ? e.infra : e.aprovacao));
    let min = Math.min(...valores);
    let max = Math.max(...valores);

    Estado.estados.forEach(est => {
        let path = document.getElementById(`BR-${est.uf}`);
        if (!path) return;

        // Remove classes antigas de cor
        path.classList.remove('nivel-critico', 'nivel-baixo', 'nivel-medio', 'nivel-bom', 'nivel-otimo');

        let valor = filtro === 'gdp' ? est.pib : (filtro === 'infra' ? est.infra : est.aprovacao);
        let pct = max === min ? 0.5 : (valor - min) / (max - min);

        // Aplica nova classe baseada na porcentagem
        if (pct < 0.2) path.classList.add('nivel-critico');
        else if (pct < 0.4) path.classList.add('nivel-baixo');
        else if (pct < 0.6) path.classList.add('nivel-medio');
        else if (pct < 0.8) path.classList.add('nivel-bom');
        else path.classList.add('nivel-otimo');

        // Adiciona evento de clique apenas uma vez
        if (!path.hasAttribute('data-bound')) {
            path.setAttribute('data-bound', 'true');
            path.addEventListener('click', () => selecionarEstado(est.uf, path));
        }
    });

    // Se tinha um estado selecionado, re-aplica a classe visual
    if (window.ufSelecionada) {
        let selPath = document.getElementById(`BR-${window.ufSelecionada}`);
        if (selPath) selPath.classList.add('is-selected');
    }
}

function selecionarEstado(uf, pathElement) {
    window.ufSelecionada = uf;
    
    // Remove is-selected de todos
    document.querySelectorAll('.uf-path').forEach(p => p.classList.remove('is-selected'));
    // Adiciona no clicado
    if (pathElement) pathElement.classList.add('is-selected');

    const est = Estado.estados.find(e => e.uf === uf);
    document.getElementById('state-details').innerHTML = `
        <div class="state-inspector">
            <h3>${est.nome} <span class="uf-chip">${est.uf}</span></h3>
            <p><strong>Região:</strong> ${est.regiao}</p>
            <p><strong>PIB Local:</strong> R$ ${est.pib.toFixed(1)} bi</p>
            <p><strong>Aprovação:</strong> ${est.aprovacao.toFixed(0)}%</p>
            <p><strong>Vocação:</strong> ${est.vocacao}</p>
            
            <div class="stat-row" style="margin-top: 15px;">
                <span class="label">Infraestrutura</span>
                <span class="value">${est.infra}/100</span>
            </div>
            <div class="progress-track">
                <div class="progress-fill ${est.infra < 40 ? 'is-danger' : (est.infra > 70 ? '' : 'is-warning')}" style="width: ${est.infra}%"></div>
            </div>

            <div class="invest-actions">
                <button class="btn-primary" onclick="window.acaoInvestir('${uf}', 'infra')">Infra (R$ 5 bi)</button>
                <button class="btn-primary alt" onclick="window.acaoInvestir('${uf}', 'vocacao')">Vocação (R$ 5 bi)</button>
            </div>
        </div>
    `;
}

window.acaoInvestir = function(uf, tipo) {
    const res = investirEstado(uf, tipo);
    if (res.sucesso) {
        atualizarTUDO();
        salvarJogo();
    } else {
        alert(res.msg);
    }
};

// ===== ECONOMIA =====
function renderizarEconomia() {
    document.getElementById('economy-controls').innerHTML = `
        <div class="card">
            <h3>Setores Econômicos</h3>
            <div class="econ-sector-row"><span><span class="ico">🌱</span> Agropecuária</span> <span class="val">R$ ${Estado.pibAgro.toFixed(1)} tri</span></div>
            <div class="econ-sector-row"><span><span class="ico">🏭</span> Indústria</span> <span class="val">R$ ${Estado.pibInd.toFixed(1)} tri</span></div>
            <div class="econ-sector-row"><span><span class="ico">🏢</span> Serviços</span> <span class="val">R$ ${Estado.pibServ.toFixed(1)} tri</span></div>
            
            <div class="stat-row" style="margin-top: 20px; border-top: 1px solid var(--border); padding-top: 15px;">
                <span class="label">Taxa de Desemprego</span>
                <span class="value">${Estado.desemprego.toFixed(1)}%</span>
            </div>
            <div class="stat-row">
                <span class="label">Dívida Pública</span>
                <span class="value">R$ ${Estado.divida.toFixed(1)} tri</span>
            </div>
        </div>

        <div class="card slider-card">
            <h3>Política Monetária & Fiscal</h3>
            <div class="form-group">
                <label>Taxa Selic <span class="val">${Estado.selic.toFixed(2)}%</span></label>
                <input type="range" min="2" max="20" step="0.25" value="${Estado.selic}" onchange="window.mudarSelic(this.value)">
                <div class="range-labels"><span>2%</span><span>20%</span></div>
            </div>
            <div class="form-group" style="margin-top: 25px;">
                <label>Alíquota de Impostos <span class="val">${Estado.aliquotaImposto.toFixed(0)}%</span></label>
                <input type="range" min="5" max="40" step="1" value="${Estado.aliquotaImposto}" onchange="window.mudarImposto(this.value)">
                <div class="range-labels"><span>5%</span><span>40%</span></div>
            </div>
        </div>
    `;
}

window.mudarSelic = function(v) { alterarSelic(v); atualizarTUDO(); salvarJogo(); };
window.mudarImposto = function(v) { alterarImposto(v); atualizarTUDO(); salvarJogo(); };

// ===== CONGRESSO =====
function renderizarCongresso() {
    let container = document.getElementById('congress-benches');
    if (!container) return;
    
    let html = `
        <div class="capital-politico-box">
            <span>Capital Político Disponível:</span>
            <strong>${Estado.capitalPolitico.toFixed(0)} / 100</strong>
        </div>
        
        <div class="grid-3" style="margin-top: 15px;">
    `;

    // Grupos Sociais
    for (let id in Estado.grupos) {
        let g = Estado.grupos[id];
        let cor = g.satisfacao > 60 ? 'var(--br-green)' : (g.satisfacao < 40 ? 'var(--danger)' : 'var(--warning)');
        let fillClass = g.satisfacao > 60 ? '' : (g.satisfacao < 40 ? 'is-danger' : 'is-warning');
        
        html += `
            <div class="ig-card" style="border-left-color: ${cor};">
                <strong>${g.nome}</strong>
                <small>Poder: ${g.poderPolitico.toFixed(1)}</small>
                <div class="stat-row" style="padding: 5px 0; border: none;">
                    <span class="value" style="color: ${cor}">${g.satisfacao.toFixed(0)}%</span>
                </div>
                <div class="progress-track">
                    <div class="progress-fill ${fillClass}" style="width: ${g.satisfacao}%"></div>
                </div>
            </div>
        `;
    }
    html += `</div>`;

    // Leis
    html += `
        <div class="leis-actions">
            <button class="btn-primary" onclick="window.votarLei('reforma_tributaria')">Reforma Tributária <span class="cost-badge">30 CP</span></button>
            <button class="btn-primary" onclick="window.votarLei('auxilio_emergencial')">Auxílio Emergencial <span class="cost-badge">20 CP</span></button>
            <button class="btn-danger" onclick="window.votarLei('reforma_trabalhista')">Reforma Trabalhista <span class="cost-badge">40 CP</span></button>
        </div>
    `;

    // CPI
    if (Estado.cpiAtiva) {
        html += `
            <div class="cpi-alert">
                <h4>⚠️ CPI em Andamento (Turno ${Estado.turnosCpi}/4)</h4>
                <p>O governo está sendo investigado. Aprovação e Capital Político estão caindo.</p>
                <button class="btn-secondary" onclick="window.abafarCpi()">Abafar CPI <span class="cost-badge">50 CP</span></button>
            </div>
        `;
    }
    
    container.innerHTML = html;
}

window.votarLei = function(id) {
    const res = proporLei(id, 0);
    alert(res.msg);
    atualizarTUDO();
    salvarJogo();
};

window.abafarCpi = function() {
    let res = resolverCpi(50);
    alert(res.msg);
    atualizarTUDO();
    salvarJogo();
};

// ===== DEFESA =====
function renderizarDefesa() {
    const container = document.getElementById('defense-overview');
    if (!container) return;

    const d = Estado.defesa;
    let forcasHtml = '';
    const forcas = [
        { id: 'exercito', nome: 'Exército', icone: '🪖' },
        { id: 'marinha', nome: 'Marinha', icone: '⚓' },
        { id: 'aeronautica', nome: 'Aeronáutica', icone: '✈️' }
    ];

    forcas.forEach(f => {
        let poder = d[f.id];
        let fillClass = poder < 40 ? 'is-danger' : (poder > 70 ? '' : 'is-warning');
        forcasHtml += `
            <div class="defense-stat">
                <span>${f.icone} ${f.nome}</span>
                <strong>${poder.toFixed(0)}/100</strong>
                <div class="progress-track" style="margin-bottom: 10px;">
                    <div class="progress-fill ${fillClass}" style="width: ${poder}%"></div>
                </div>
                <button class="btn-secondary" style="padding: 0.4rem; font-size: 0.75rem; width: 100%;" onclick="window.acaoInvestirDefesa('${f.id}')">Investir <span class="cost-badge">R$ 8 bi</span></button>
            </div>
        `;
    });

    let diploHtml = '';
    Estado.diplomacia.forEach(rel => {
        let cor = rel.relacao > 60 ? 'var(--br-green)' : (rel.relacao < 40 ? 'var(--danger)' : 'var(--warning)');
        diploHtml += `
            <div class="diplo-row" style="flex-direction: column; align-items: flex-start; gap: 5px;">
                <div style="display: flex; justify-content: space-between; width: 100%;">
                    <strong>${rel.nome}</strong>
                    <span style="color: ${cor}; font-weight: bold;">${rel.relacao.toFixed(0)}/100</span>
                </div>
                <div class="progress-track" style="width: 100%; margin-bottom: 5px;">
                    <div class="progress-fill" style="width: ${rel.relacao}%; background: ${cor};"></div>
                </div>
                <div style="display: flex; gap: 5px; width: 100%;">
                    <button class="btn-secondary" style="padding: 0.2rem 0.5rem; font-size: 0.7rem; flex: 1;" onclick="window.acaoDiplomacia('${rel.id}', 'melhorar')">Aproximar <span class="cost-badge">20 CP</span></button>
                    <button class="btn-secondary" style="padding: 0.2rem 0.5rem; font-size: 0.7rem; flex: 1;" onclick="window.acaoDiplomacia('${rel.id}', 'piorar')">Afastar</button>
                    <button class="btn-primary" style="padding: 0.2rem 0.5rem; font-size: 0.7rem; flex: 1;" onclick="window.acaoAcordo('${rel.id}')">Acordo</button>
                </div>
            </div>
        `;
    });

    container.innerHTML = `
        <div class="grid-2">
            <div class="card" style="background: transparent; box-shadow: none; border: none; padding: 0;">
                <div class="stat-row">
                    <span class="label">Poder Militar Total</span>
                    <span class="value">${calcularPoderMilitar().toFixed(1)}/100</span>
                </div>
                <div class="stat-row">
                    <span class="label">Indústria Bélica</span>
                    <span class="value">${d.industriaBelica.toFixed(0)}/100</span>
                </div>
                <div class="defense-grid">${forcasHtml}</div>
            </div>
            <div class="card" style="background: transparent; box-shadow: none; border: none; padding: 0;">
                <h3>Diplomacia</h3>
                ${diploHtml}
            </div>
        </div>
    `;
}

window.acaoInvestirDefesa = function(forca) {
    const res = investirDefesa(forca);
    alert(res.msg);
    if (res.sucesso) { atualizarTUDO(); salvarJogo(); }
};

window.acaoDiplomacia = function(id, acao) {
    const res = ajustarDiplomacia(id, acao);
    alert(res.msg);
    if (res.sucesso) { atualizarTUDO(); salvarJogo(); }
};

window.acaoAcordo = function(id) {
    const res = acordoComercial(id);
    alert(res.msg);
    if (res.sucesso) { atualizarTUDO(); salvarJogo(); }
};

// ===== DIÁRIO E EVENTOS =====
function renderizarDiario() {
    const log = document.getElementById('gov-log');
    if (log) log.innerHTML = Estado.logs.slice(0, 20).map(l => `<li>${l}</li>`).join('');
}

function abrirModalEvento(ev) {
    let botoesHtml = ev.opcoes.map((op, index) => 
        `<button class="btn-primary" onclick="window.resolverEvento(${index})">${op.texto}</button>`
    ).join('');

    let modal = document.getElementById('modal-evento');
    if (!modal) {
        modal = document.createElement('div'); 
        modal.id = 'modal-evento';
        document.body.appendChild(modal);
    }
    
    modal.innerHTML = `
        <div class="evento-card">
            <h2>${ev.titulo}</h2>
            <p>${ev.desc}</p>
            <div style="display: flex; flex-direction: column; gap: 10px;">
                ${botoesHtml}
            </div>
        </div>
    `;
    modal.style.display = 'flex';
}

window.resolverEvento = function(indexOpcao) {
    let ev = Estado.eventosAtivos.shift();
    let efeitoId = ev.opcoes[indexOpcao].efeitoId;
    if (EFEITOS_EVENTOS[efeitoId]) EFEITOS_EVENTOS[efeitoId]();
    document.getElementById('modal-evento').style.display = 'none';
    atualizarTUDO();
    salvarJogo();
}
