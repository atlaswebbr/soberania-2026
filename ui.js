/**
 * SOBERANIA 2026 - INTERFACE E RENDERIZAÇÃO (v0.2)
 */

document.addEventListener("DOMContentLoaded", () => {
    configurarSetup();
    configurarAbas();
    
    document.getElementById('btn-next-turn').addEventListener('click', () => {
        avancarTurno();
        atualizarTUDO();
        salvarJogo();
        
        // Se tiver evento ativo, mostra pop-up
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
    // HUD Global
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
            document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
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
        div.style.left = `${est.x}%`;
        div.style.top = `${est.y}%`;
        div.style.width = '25px';
        div.style.height = '25px';
        div.style.backgroundColor = est.aprovacao < 40 ? '#ff4d4d' : (est.aprovacao > 60 ? '#4dff4d' : '#4d6bfe');
        div.style.borderRadius = '50%';
        div.style.cursor = 'pointer';
        div.style.transform = 'translate(-50%, -50%)';
        div.style.border = '2px solid white';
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
            <button class="btn-invest" onclick="acaoInvestir('${uf}', 'infra')">Infra (R$ 5bi)</button>
            <button class="btn-invest" onclick="acaoInvestir('${uf}', 'vocacao')">Vocação (R$ 5bi)</button>
        </div>
    `;
}

window.acaoInvestir = function(uf, tipo) {
    const res = investirEstado(uf, tipo);
    alert(res.msg);
    if (res.sucesso) {
        renderizarMapa();
        atualizarTUDO();
        salvarJogo();
    }
}

function renderizarEconomia() {
    document.getElementById('economy-controls').innerHTML = `
        <div style="margin-bottom: 20px; padding: 15px; background: #222; border-radius: 8px;">
            <h3>Setores do PIB</h3>
            <p>🌱 Agro: R$ ${Estado.pibAgro.toFixed(1)} tri</p>
            <p>🏭 Indústria: R$ ${Estado.pibInd.toFixed(1)} tri</p>
            <p>🏢 Serviços: R$ ${Estado.pibServ.toFixed(1)} tri</p>
            <p><strong>Desemprego:</strong> ${Estado.desemprego.toFixed(1)}%</p>
        </div>

        <div style="margin-bottom: 15px;">
            <label>Taxa Selic (${Estado.selic}%)</label>
            <input type="range" min="2" max="20" step="0.5" value="${Estado.selic}" onchange="window.mudarSelic(this.value)" style="width: 100%;">
        </div>
        <div style="margin-bottom: 15px;">
            <label>Imposto (${Estado.aliquotaImposto}%)</label>
            <input type="range" min="5" max="40" step="1" value="${Estado.aliquotaImposto}" onchange="window.mudarImposto(this.value)" style="width: 100%;">
        </div>
    `;
}

window.mudarSelic = function(v) { alterarSelic(v); atualizarTUDO(); salvarJogo(); };
window.mudarImposto = function(v) { alterarImposto(v); atualizarTUDO(); salvarJogo(); };

function renderizarCongresso() {
    let divBenchs = document.getElementById('congress-benches');
    if(!divBenchs) return;
    
    let html = `<h3>Capital Político: ${Estado.capitalPolitico}</h3>`;
    
    // Leis
    html += `<div style="margin-top:20px;">
        <button onclick="window.votarLei('reforma_tributaria')">Reforma Tributária (30 CP)</button>
        <button onclick="window.votarLei('auxilio_emergencial')">Auxílio Emergencial (20 CP)</button>
    </div>`;
    
    divBenchs.innerHTML = html;
}

window.votarLei = function(id) {
    const res = proporLei(id);
    alert(res.msg);
    atualizarTUDO();
    salvarJogo();
}

function renderizarDiario() {
    const log = document.getElementById('gov-log');
    if(!log) return;
    log.innerHTML = Estado.logs.slice(0, 15).map(l => `<li>${l}</li>`).join('');
}

// Modais de Evento
function abrirModalEvento(ev) {
    let botoesHtml = ev.opcoes.map((op, index) => 
        `<button onclick="window.resolverEvento(${index})" style="margin-top:10px; display:block; width:100%; padding:10px;">${op.texto}</button>`
    ).join('');

    // Verifica se o HTML do modal já existe, se não, cria um simples
    let modal = document.getElementById('modal-evento');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'modal-evento';
        modal.style = "position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.8); display:flex; align-items:center; justify-content:center; z-index:999;";
        document.body.appendChild(modal);
    }

    modal.innerHTML = `
        <div style="background:#111; padding:30px; border-radius:10px; border:2px solid #4d6bfe; max-width:400px; text-align:center;">
            <h2 style="color: #ff4d4d;">${ev.titulo}</h2>
            <p>${ev.desc}</p>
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
