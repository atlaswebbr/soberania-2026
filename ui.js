/**
 * SOBERANIA 2026 - INTERFACE E RENDERIZAÇÃO (v2.0)
 */

document.addEventListener("DOMContentLoaded", () => {
    configurarSetup();
    configurarAbas();
    configurarSlidersSetup();

    document.getElementById('btn-next-turn').addEventListener('click', () => {
        avancarTurno();
        atualizarTUDO();
        salvarJogo();
        if (Estado.eventosAtivos.length > 0) abrirModalEvento(Estado.eventosAtivos[0]);
    });

    const filtroMapa = document.getElementById('map-filter');
    if (filtroMapa) filtroMapa.addEventListener('change', (e) => renderizarMapa(e.target.value));

    if (localStorage.getItem('soberania2026_save')) {
        document.getElementById('btn-load-save').style.display = 'block';
        document.getElementById('btn-load-save').addEventListener('click', () => { if (carregarJogo()) iniciarTelaJogo(); });
    }
});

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
    document.getElementById('setup-form').addEventListener('submit', (e) => {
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
    document.getElementById('kpi-gdp').textContent = `R$ ${Estado.pibTotal.toFixed(1)} tri`;
    document.getElementById('kpi-inflation').textContent = `${Estado.inflacao.toFixed(1)}%`;
    document.getElementById('kpi-selic').textContent = `${Estado.selic.toFixed(1)}%`;
    document.getElementById('kpi-budget').textContent = `R$ ${Estado.orcamento.toFixed(1)} bi`;
    document.getElementById('kpi-congress').textContent = `${calcularApoioCongresso().toFixed(0)}%`;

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

function renderizarMapa(filtro) {
    filtro = filtro || (document.getElementById('map-filter') ? document.getElementById('map-filter').value : 'approval');
    const ufsPaths = document.querySelectorAll('.uf-path');
    if (ufsPaths.length === 0) return;

    let valores = Estado.estados.map(e => filtro === 'gdp' ? e.pib : (filtro === 'infra' ? e.infra : e.aprovacao));
    let min = Math.min(...valores), max = Math.max(...valores);

    Estado.estados.forEach(est => {
        let path = document.getElementById(`BR-${est.uf}`);
        if (!path) return;
        path.classList.remove('nivel-critico', 'nivel-baixo', 'nivel-medio', 'nivel-bom', 'nivel-otimo');
        let valor = filtro === 'gdp' ? est.pib : (filtro === 'infra' ? est.infra : est.aprovacao);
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
    let subsHtml = est.subregioes.map(sub => `
        <div style="margin-top:10px; padding:10px; border:1px solid var(--border-soft); border-radius:8px;">
            <strong>${sub.nome} (${uf})</strong>
            <div style="display:flex; gap:5px; margin-top:5px; flex-wrap:wrap;">
                <button class="btn-secondary" style="padding:0.2rem 0.5rem; font-size:0.7rem;" onclick="window.construir('${uf}', '${sub.id}', 'fabrica')">Fábrica (15bi)</button>
                <button class="btn-secondary" style="padding:0.2rem 0.5rem; font-size:0.7rem;" onclick="window.construir('${uf}', '${sub.id}', 'escola')">Escola (8bi)</button>
                <button class="btn-secondary" style="padding:0.2rem 0.5rem; font-size:0.7rem;" onclick="window.construir('${uf}', '${sub.id}', 'hospital')">Hospital (10bi)</button>
                <button class="btn-secondary" style="padding:0.2rem 0.5rem; font-size:0.7rem;" onclick="window.construir('${uf}', '${sub.id}', 'ferrovia')">Ferrovia (12bi)</button>
                <button class="btn-secondary" style="padding:0.2rem 0.5rem; font-size:0.7rem;" onclick="window.construir('${uf}', '${sub.id}', 'base')">Base (12bi)</button>
            </div>
        </div>
    `).join('');

    document.getElementById('state-details').innerHTML = `
        <div class="state-inspector">
            <h3>${est.nome} <span class="uf-chip">${est.uf}</span></h3>
            <p><strong>PIB:</strong> R$ ${est.pib.toFixed(1)} bi</p>
            <p><strong>Aprovação:</strong> ${est.aprovacao.toFixed(0)}%</p>
            <p><strong>Infraestrutura:</strong> ${est.infra}/100</p>
            <h4 style="margin-top:20px; color:var(--br-yellow);">Construções:</h4>
            ${subsHtml}
        </div>
    `;
}

window.construir = function(uf, subId, tipo) {
    const res = construirSubregiao(uf, subId, tipo);
    alert(res.msg);
    if (res.sucesso) { atualizarTUDO(); salvarJogo(); }
};

function renderizarEconomia() {
    document.getElementById('economy-controls').innerHTML = `
        <div class="card">
            <h3>Cadeia Produtiva</h3>
            <div class="econ-sector-row"><span>🌱 Agro (Insumos)</span><span class="val">R$ ${Estado.pibAgro.toFixed(1)} tri</span></div>
            <div class="econ-sector-row"><span>🏭 Ind. Base (Bens Interm.)</span><span class="val">R$ ${Estado.pibIndBase.toFixed(1)} tri</span></div>
            <div class="econ-sector-row"><span>🏭 Ind. Transf. (Consumo)</span><span class="val">R$ ${Estado.pibIndTransf.toFixed(1)} tri</span></div>
            <div class="econ-sector-row"><span>🏢 Serviços</span><span class="val">R$ ${Estado.pibServ.toFixed(1)} tri</span></div>
            
            <div class="stat-row" style="margin-top:20px;"><span class="label">Preço Insumos</span><span class="value">${Estado.precoInsumos.toFixed(0)}</span></div>
            <div class="stat-row"><span class="label">Preço Bens Consumo</span><span class="value">${Estado.precoBens.toFixed(0)}</span></div>
            <div class="stat-row"><span class="label">Desemprego</span><span class="value">${Estado.desemprego.toFixed(1)}%</span></div>
            <div class="stat-row"><span class="label">Dívida Pública</span><span class="value">R$ ${Estado.divida.toFixed(1)} tri</span></div>
        </div>
        <div class="card slider-card">
            <h3>Política Monetária & Fiscal</h3>
            <div class="form-group"><label>Taxa Selic <span class="val">${Estado.selic.toFixed(2)}%</span></label>
            <input type="range" min="2" max="20" step="0.25" value="${Estado.selic}" onchange="window.mudarSelic(this.value)"></div>
            <div class="form-group"><label>Alíquota de Impostos <span class="val">${Estado.aliquotaImposto.toFixed(0)}%</span></label>
            <input type="range" min="5" max="40" step="1" value="${Estado.aliquotaImposto}" onchange="window.mudarImposto(this.value)"></div>
        </div>
    `;
}

window.mudarSelic = function(v) { Estado.selic = parseFloat(v); atualizarTUDO(); salvarJogo(); };
window.mudarImposto = function(v) { Estado.aliquotaImposto = parseFloat(v); atualizarTUDO(); salvarJogo(); };

function renderizarCongresso() {
    let container = document.getElementById('congress-benches');
    if (!container) return;
    let html = `<div class="capital-politico-box"><span>Capital Político:</span><strong>${Estado.capitalPolitico.toFixed(0)} / 100</strong></div>`;
    html += `<div class="grid-3" style="margin-top:15px;">`;
    for (let id in Estado.estratos) {
        let e = Estado.estratos[id];
        let cor = e.satisfacao > 60 ? 'var(--br-green)' : (e.satisfacao < 40 ? 'var(--danger)' : 'var(--warning)');
        html += `<div class="ig-card" style="border-left-color:${cor};"><strong>${e.nome}</strong><small>Satisfação: ${e.satisfacao.toFixed(0)}%</small><div class="progress-track"><div class="progress-fill" style="width:${e.satisfacao}%; background:${cor};"></div></div></div>`;
    }
    html += `</div>`;
    html += `<div class="leis-actions">
        <button class="btn-primary" onclick="window.votarLei('reforma_tributaria')">Reforma Tributária <span class="cost-badge">30 CP</span></button>
        <button class="btn-primary" onclick="window.votarLei('auxilio_emergencial')">Auxílio Emergencial <span class="cost-badge">20 CP</span></button>
        <button class="btn-danger" onclick="window.votarLei('reforma_trabalhista')">Reforma Trabalhista <span class="cost-badge">40 CP</span></button>
    </div>`;
    if (Estado.cpiAtiva) {
        html += `<div class="cpi-alert"><h4>⚠️ CPI Ativa</h4><p>Aprovação e Capital Político em queda.</p><button class="btn-secondary" onclick="window.abafarCpi()">Abafar CPI <span class="cost-badge">50 CP</span></button></div>`;
    }
    container.innerHTML = html;
}

window.votarLei = function(id) {
    const res = proporLei(id);
    alert(res.msg); atualizarTUDO(); salvarJogo();
};

window.abafarCpi = function() {
    if (Estado.capitalPolitico < 50) { alert('Capital insuficiente.'); return; }
    Estado.capitalPolitico -= 50; Estado.cpiAtiva = false; Estado.turnosCpi = 0;
    atualizarTUDO(); salvarJogo();
};

function renderizarDefesa() {
    const container = document.getElementById('defense-overview');
    if (!container) return;
    const d = Estado.defesa;
    let forcasHtml = '';
    [{ id: 'exercito', n: 'Exército' }, { id: 'marinha', n: 'Marinha' }, { id: 'aeronautica', n: 'Aeronáutica' }].forEach(f => {
        forcasHtml += `<div class="defense-stat"><span>${f.n}</span><strong>${d[f.id].toFixed(0)}/100</strong><div class="progress-track"><div class="progress-fill" style="width:${d[f.id]}%; background:var(--br-blue-bright);"></div></div><button class="btn-secondary" style="width:100%; padding:0.3rem; margin-top:5px;" onclick="window.investirDef('${f.id}')">Investir (R$ 8bi)</button></div>`;
    });
    let diploHtml = Estado.diplomacia.map(rel => `<div class="diplo-row" style="flex-direction:column; align-items:flex-start; gap:5px;"><div style="display:flex; justify-content:space-between; width:100%;"><strong>${rel.nome}</strong><span style="color:${rel.relacao>60?'var(--br-green)':'var(--warning)'};">${rel.relacao.toFixed(0)}/100</span></div><div class="progress-track"><div class="progress-fill" style="width:${rel.relacao}%;"></div></div><div style="display:flex; gap:5px; margin-top:5px;"><button class="btn-secondary" style="padding:0.2rem; font-size:0.7rem;" onclick="window.diplo('${rel.id}','melhorar')">Aproximar (20 CP)</button><button class="btn-primary" style="padding:0.2rem; font-size:0.7rem;" onclick="window.diplo('${rel.id}','piorar')">Afastar</button></div></div>`).join('');
    container.innerHTML = `<div class="grid-2"><div class="card"><h3>Forças Armadas</h3><p>Indústria Bélica: ${d.industriaBelica.toFixed(0)}/100</p><div class="defense-grid">${forcasHtml}</div></div><div class="card"><h3>Diplomacia</h3>${diploHtml}</div></div>`;
}

window.investirDef = function(f) { const res = investirDefesa(f); alert(res.msg); if(res.sucesso){atualizarTUDO();salvarJogo();} };
window.diplo = function(id, acao) { const res = ajustarDiplomacia(id, acao); alert(res.msg); if(res.sucesso){atualizarTUDO();salvarJogo();} };

function renderizarDiario() {
    const log = document.getElementById('gov-log');
    if (log) log.innerHTML = Estado.logs.slice(0, 20).map(l => `<li>${l}</li>`).join('');
}

function abrirModalEvento(ev) {
    let botoesHtml = ev.opcoes.map((op, i) => `<button class="btn-primary" onclick="window.resolverEvento(${i})">${op.texto}</button>`).join('');
    let modal = document.getElementById('modal-evento');
    if (!modal) { modal = document.createElement('div'); modal.id = 'modal-evento'; document.body.appendChild(modal); }
    modal.innerHTML = `<div class="evento-card"><h2>${ev.titulo}</h2><p>${ev.desc}</p><div style="display:flex;flex-direction:column;gap:10px;">${botoesHtml}</div></div>`;
    modal.style.display = 'flex';
}

window.resolverEvento = function(i) {
    let ev = Estado.eventosAtivos.shift();
    let efeitoId = ev.opcoes[i].efeitoId;
    if (EFEITOS_EVENTOS[efeitoId]) EFEITOS_EVENTOS[efeitoId]();
    document.getElementById('modal-evento').style.display = 'none';
    atualizarTUDO(); salvarJogo();
};

function calcularApoioCongresso() {
    let pe = parseFloat(Estado.partido.econ), ps = parseFloat(Estado.partido.soc);
    let total = 0, apoio = 0;
    Estado.bancadas.forEach(b => {
        let d = (Math.abs(pe - b.eixoEcon) + Math.abs(ps - b.eixoSoc)) / 2;
        let a = Math.max(0, b.apoioBase - d * 15 * (1 - b.pragmatism));
        let c = b.deputados + b.senadores;
        apoio += a * c; total += c;
    });
    return total > 0 ? apoio / total : 0;
}
