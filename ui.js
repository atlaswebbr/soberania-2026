/**
 * SOBERANIA 2026 - INTERFACE (v0.3)
 */

document.addEventListener("DOMContentLoaded", () => {
    configurarSetup();
    configurarAbas();
    
    document.getElementById('btn-next-turn').addEventListener('click', () => {
        avancarTurno();
        atualizarTUDO();
        salvarJogo();
        if (Estado.eventosAtivos.length > 0) {
            abrirModalEvento(Estado.eventosAtivos[0]);
        }
    });

    if (localStorage.getItem('soberania2026_save')) {
        document.getElementById('btn-load-save').style.display = 'block';
        document.getElementById('btn-load-save').addEventListener('click', () => {
            if(carregarJogo()) iniciarTelaJogo();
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
    
    renderizarMapa();
    atualizarTUDO();
    salvarJogo();
}

function atualizarTUDO() {
    document.getElementById('hud-date').textContent = `Mês ${Estado.mes} / ${Estado.ano}`;
    document.getElementById('kpi-approval').textContent = `${Estado.aprovacao.toFixed(1)}%`;
    document.getElementById('kpi-gdp').textContent = `R$ ${Estado.pibTotal.toFixed(1)} tri`;
    document.getElementById('kpi-inflation').textContent = `${Estado.inflacao.toFixed(1)}%`;
    document.getElementById('kpi-selic').textContent = `${Estado.selic.toFixed(1)}%`;
    document.getElementById('kpi-budget').textContent = `R$ ${Estado.orcamento.toFixed(1)} bi`;
    
    const elAprov = document.getElementById('kpi-approval');
    elAprov.style.color = Estado.aprovacao < 30 ? "red" : (Estado.aprovacao > 60 ? "green" : "white");

    renderizarEconomia();
    renderizarCongresso();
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

function renderizarMapa() {
    const container = document.getElementById('brazil-map-container');
    container.innerHTML = '';
    container.style.position = 'relative';

    Estado.estados.forEach(est => {
        const div = document.createElement('div');
        div.style.position = 'absolute';
        div.style.left = `${est.x * 8}%`;
        div.style.top = `${est.y * 8}%`;
        div.style.width = '25px';
        div.style.height = '25px';
        div.style.backgroundColor = est.aprovacao < 40 ? '#e05252' : (est.aprovacao > 60 ? '#009c3b' : '#4d6bfe');
        div.style.borderRadius = '50%';
        div.style.cursor = 'pointer';
        div.style.transform = 'translate(-50%, -50%)';
        div.style.border = '2px solid #fff';
        div.title = est.nome;

        div.addEventListener('click', () => selecionarEstado(est.uf));
        container.appendChild(div);
    });
}

function selecionarEstado(uf) {
    const est = Estado.estados.find(e => e.uf === uf);
    document.getElementById('state-details').innerHTML = `
        <h3>${est.nome} (${est.uf})</h3>
        <p>PIB: R$ ${est.pib.toFixed(1)} bi | Infra: ${est.infra}/100</p>
        <p>Vocação: ${est.vocacao}</p>
        <div style="display:flex; gap:10px; margin-top:10px;">
            <button class="btn-primary" style="padding:0.5rem; font-size:0.8rem;" onclick="window.acaoInvestir('${uf}', 'infra')">Infra (R$ 5bi)</button>
            <button class="btn-primary" style="padding:0.5rem; font-size:0.8rem;" onclick="window.acaoInvestir('${uf}', 'vocacao')">Vocação (R$ 5bi)</button>
        </div>
    `;
}

window.acaoInvestir = function(uf, tipo) {
    const res = investirEstado(uf, tipo);
    alert(res.msg);
    if (res.sucesso) {
        renderizarMapa(); atualizarTUDO(); salvarJogo();
    }
}

function renderizarEconomia() {
    document.getElementById('economy-controls').innerHTML = `
        <div class="card" style="margin-bottom: 15px;">
            <h3>Setores do PIB</h3>
            <p>🌱 Agro: R$ ${Estado.pibAgro.toFixed(1)} tri</p>
            <p>🏭 Indústria: R$ ${Estado.pibInd.toFixed(1)} tri</p>
            <p>🏢 Serviços: R$ ${Estado.pibServ.toFixed(1)} tri</p>
            <p><strong>Desemprego:</strong> ${Estado.desemprego.toFixed(1)}%</p>
        </div>
        <div class="card">
            <div style="margin-bottom: 15px;">
                <label>Taxa Selic (${Estado.selic}%)</label>
                <input type="range" min="2" max="20" step="0.5" value="${Estado.selic}" onchange="window.mudarSelic(this.value)">
            </div>
            <div>
                <label>Imposto (${Estado.aliquotaImposto}%)</label>
                <input type="range" min="5" max="40" step="1" value="${Estado.aliquotaImposto}" onchange="window.mudarImposto(this.value)">
            </div>
        </div>
    `;
}

window.mudarSelic = function(v) { alterarSelic(v); atualizarTUDO(); salvarJogo(); };
window.mudarImposto = function(v) { alterarImposto(v); atualizarTUDO(); salvarJogo(); };

// TELA DE CONGRESSO E GRUPOS DE INTERESSE
function renderizarCongresso() {
    let container = document.getElementById('congress-benches');
    if(!container) return;
    
    let html = `<h3>Capital Político: ${Estado.capitalPolitico} / 100</h3>`;
    
    html += `<div style="display:grid; grid-template-columns: 1fr 1fr; gap:15px; margin-top:20px;">`;
    for (let id in Estado.grupos) {
        let g = Estado.grupos[id];
        let corSatisfacao = g.satisfacao > 60 ? 'var(--br-green)' : (g.satisfacao < 40 ? 'var(--danger)' : 'var(--warning)');
        html += `
            <div style="background: var(--bg-dark); padding:10px; border-radius:8px; border-left: 4px solid ${corSatisfacao};">
                <strong>${g.nome}</strong><br>
                <small>Satisfação: ${g.satisfacao.toFixed(0)}% | Poder: ${g.poderPolitico.toFixed(1)}</small>
                <div style="width:100%; background:#333; height:6px; margin-top:5px; border-radius:3px;">
                    <div style="width:${g.satisfacao}%; background:${corSatisfacao}; height:6px; border-radius:3px;"></div>
                </div>
            </div>
        `;
    }
    html += `</div>`;

    html += `<div style="margin-top:20px; display:flex; gap:10px; flex-wrap:wrap;">
        <button class="btn-primary" onclick="window.votarLei('reforma_tributaria', 0)">Reforma Tributária (Custo: 30 CP)</button>
        <button class="btn-primary" onclick="window.votarLei('auxilio_emergencial', 0)">Auxílio Emergencial (Custo: 20 CP)</button>
        <button class="btn-primary" style="background:var(--danger);" onclick="window.votarLei('reforma_trabalhista', 0)">Reforma Trabalhista (Custo: 40 CP)</button>
    </div>`;

    if (Estado.cpiAtiva) {
        html += `
            <div style="margin-top:20px; padding:15px; background:rgba(224,82,82,0.2); border:1px solid var(--danger); border-radius:8px;">
                <h4 style="color:var(--danger); margin-bottom:5px;">⚠️ CPI em Andamento (Turno ${Estado.turnosCpi}/4)</h4>
                <p style="font-size:0.9rem; margin-bottom:10px;">O governo está sendo investigado. Aprovação e Capital Político estão caindo.</p>
                <button class="btn-secondary" onclick="window.abafarCpi()">Abafar CPI (Custa 50 CP)</button>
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
}

window.abafarCpi = function() {
    let res = resolverCpi(50);
    alert(res.msg);
    atualizarTUDO();
    salvarJogo();
}

function renderizarDiario() {
    const log = document.getElementById('gov-log');
    if(log) log.innerHTML = Estado.logs.slice(0, 15).map(l => `<li>${l}</li>`).join('');
}

function abrirModalEvento(ev) {
    let botoesHtml = ev.opcoes.map((op, index) => 
        `<button class="btn-primary" onclick="window.resolverEvento(${index})" style="margin-top:10px; display:block; width:100%;">${op.texto}</button>`
    ).join('');

    let modal = document.getElementById('modal-evento');
    if (!modal) {
        modal = document.createElement('div'); modal.id = 'modal-evento';
        modal.style = "position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.85); display:flex; align-items:center; justify-content:center; z-index:999;";
        document.body.appendChild(modal);
    }
    modal.innerHTML = `
        <div style="background:var(--bg-card); padding:30px; border-radius:12px; border:2px solid var(--warning); max-width:400px; text-align:center;">
            <h2 style="color: var(--warning); margin-bottom:10px;">${ev.titulo}</h2>
            <p style="margin-bottom:20px;">${ev.desc}</p>
            ${botoesHtml}
        </div>
    `;
    modal.style.display = 'flex';
}

window.resolverEvento = function(indexOpcao) {
    let ev = Estado.eventosAtivos.shift();
    ev.opcoes[indexOpcao].efeito();
    document.getElementById('modal-evento').style.display = 'none';
    atualizarTUDO();
    salvarJogo();
}
