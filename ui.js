// =====================================================================
// SOBERANIA 2026 — INTERFACE GRÁFICA MESTRE (v7.0 - Ultra Complex)
// =====================================================================

document.addEventListener("DOMContentLoaded", () => {
    configurarSetup();
    configurarAbas();
    configurarHUD();

    const btnNext = document.getElementById('btn-next-turn');
    if (btnNext) {
        btnNext.addEventListener('click', () => {
            window.Motor.avancarTurno();
            atualizarTUDO();
            window.Motor.salvar();
            checarEventosAtivos();
        });
    }

    const filtroMapa = document.getElementById('map-filter');
    if (filtroMapa) {
        filtroMapa.addEventListener('change', (e) => renderizarMapa(e.target.value));
    }

    if (localStorage.getItem('soberania2026_save')) {
        const btnLoad = document.getElementById('btn-load-save');
        if (btnLoad) {
            btnLoad.style.display = 'block';
            btnLoad.addEventListener('click', () => { 
                if (window.Motor.carregar()) iniciarTelaJogo(); 
            });
        }
    }

    const btnReset = document.getElementById('btn-reset-save');
    if(btnReset) {
        btnReset.addEventListener('click', () => {
            if(confirm("ATENÇÃO: Reiniciar campanha apagará todo o progresso. Continuar?")) {
                localStorage.removeItem('soberania2026_save');
                location.reload();
            }
        });
    }
});

function configurarHUD() {
    document.querySelectorAll('.kpi-inspect').forEach(kpi => {
        kpi.addEventListener('click', (e) => {
            const metric = e.currentTarget.getAttribute('data-metric');
            abrirTelemetria(metric, e.clientX, e.clientY);
        });
    });
}

function configurarSetup() {
    const form = document.getElementById('setup-form');
    if (!form) return;
    
    const slEcon = document.getElementById('ideology-econ');
    const slSoc = document.getElementById('ideology-soc');
    if(slEcon) slEcon.addEventListener('input', (e) => {
        const v = parseInt(e.target.value);
        document.getElementById('lbl-econ').textContent = v < 0 ? "Estatista" : (v > 0 ? "Liberal" : "Desenvolvimentismo Misto");
    });
    if(slSoc) slSoc.addEventListener('input', (e) => {
        const v = parseInt(e.target.value);
        document.getElementById('lbl-soc').textContent = v < 0 ? "Progressista" : (v > 0 ? "Conservador" : "Pragmático");
    });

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
        window.Motor.iniciar(dados);
        iniciarTelaJogo();
    });
}

function iniciarTelaJogo() {
    document.getElementById('screen-setup').classList.remove('active');
    document.getElementById('screen-game').classList.add('active');
    
    const E = window.Estado;
    document.getElementById('hud-pres-name').textContent = E.presidente.nome;
    document.getElementById('hud-party-badge').textContent = E.partido.sigla;
    document.getElementById('hud-party-badge').style.backgroundColor = E.partido.cor;
    
    atualizarTUDO();
    window.Motor.salvar();
}

function configurarAbas() {
    const botoes = document.querySelectorAll('[data-tab]');
    botoes.forEach(btn => {
        btn.addEventListener('click', () => {
            botoes.forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-panel').forEach(c => c.classList.remove('active'));
            btn.classList.add('active');
            const target = document.getElementById(btn.getAttribute('data-tab'));
            if(target) target.classList.add('active');
        });
    });
}

function atualizarTUDO() {
    const E = window.Estado;
    
    // Topbar KPIs
    document.getElementById('hud-date').textContent = `Mês ${E.mes} / ${E.ano} • Turno ${E.turno}`;
    document.getElementById('kpi-approval').textContent = `${E.aprovacao.toFixed(1)}%`;
    document.getElementById('kpi-approval').style.color = E.aprovacao < 30 ? 'var(--danger)' : (E.aprovacao > 60 ? 'var(--br-green)' : 'var(--warning)');
    
    document.getElementById('kpi-gdp').textContent = `R$ ${E.pib.toFixed(0)} bi`;
    document.getElementById('kpi-inflation').textContent = `${E.inflacao.toFixed(1)}%`;
    document.getElementById('kpi-selic').textContent = `${E.selic.toFixed(2)}%`;
    document.getElementById('kpi-budget').textContent = `R$ ${E.tesouro.toFixed(1)} bi`;
    document.getElementById('kpi-debt').textContent = `${((E.divida / E.pib) * 100).toFixed(1)}%`;
    document.getElementById('kpi-fx').textContent = `R$ ${E.cambio.toFixed(2)}`;
    document.getElementById('kpi-congress').textContent = `${E.congressoApoio.toFixed(0)}%`;
    document.getElementById('kpi-cp').textContent = `${E.capitalPolitico.toFixed(0)}`;

    // Módulos Principais
    renderizarMapa();
    renderizarEconomiaAvancada();
    renderizarSociedadeAvancada();
    renderizarCongressoAvancado();
    renderizarGabinete();
    renderizarFocosAvancado();
    renderizarDefesaAvancada();
    renderizarDiplomaciaAvancada();
    renderizarDiario();
    renderizarAlertasPreditivos();
}

// =====================================================================
// TELEMETRIA CAUSAL E POPOVERS ANINHADOS
// =====================================================================
function abrirTelemetria(metrica, x, y) {
    const E = window.Estado;
    let html = '';
    
    if (metrica === 'inflacao') {
        const precoAlim = E.mercadorias.find(m=>m.id==='alimentos').precoAtual;
        const precoEner = E.mercadorias.find(m=>m.id==='energia').precoAtual;
        const repasse = Math.max(0, (E.cambio - 5.20) * 0.6);
        html = `
            <h3>Decomposição: Inflação (${E.inflacao.toFixed(1)}%)</h3>
            <div class="stat-row"><span>Pressão de Alimentos</span><span style="color:var(--warning);">+${(precoAlim * 0.08).toFixed(1)}%</span></div>
            <div class="stat-row"><span>Pressão de Energia</span><span style="color:var(--warning);">+${(precoEner * 0.08).toFixed(1)}%</span></div>
            <div class="stat-row"><span>Repasse Cambial (Dólar)</span><span style="color:var(--danger);">+${repasse.toFixed(1)}%</span></div>
            <div class="stat-row"><span>Ancoragem pela Selic</span><span style="color:var(--br-green);">-${Math.abs((E.selic - 10.5) * 0.25).toFixed(1)}%</span></div>
            <p class="muted" style="margin-top:15px; font-size:0.8rem;">A inflação corrói o poder de compra das classes baixas e aumenta a radicalização.</p>
        `;
    } else if (metrica === 'aprovacao') {
        html = `<h3>Decomposição: Aprovação (${E.aprovacao.toFixed(1)}%)</h3>`;
        for (let id in E.populacao) {
            const p = E.populacao[id];
            html += `<div class="stat-row"><span>${p.nome} (${p.popNacional}%)</span><span style="color:${p.satisfacao > 50 ? 'var(--br-green)' : 'var(--danger)'}">${p.satisfacao.toFixed(0)}%</span></div>`;
        }
    } else if (metrica === 'pib') {
        html = `
            <h3>Decomposição: PIB Anual</h3>
            <div class="stat-row"><span>Crescimento Nominal</span><span>${E.crescimentoPib.toFixed(1)}%</span></div>
            <div class="stat-row"><span>Freio Monetário (Selic)</span><span style="color:var(--danger);">-${((E.selic - 9.5) * 0.4).toFixed(1)}%</span></div>
            <div class="stat-row"><span>Impulso de Infraestrutura</span><span style="color:var(--br-green);">+${(E.orcamento.infraestrutura * 0.12).toFixed(1)}%</span></div>
            <p class="muted" style="margin-top:15px; font-size:0.8rem;">O crescimento depende do escoamento (Acesso ao Mercado) e da indústria.</p>
        `;
    } else if (metrica === 'cp') {
        html = `
            <h3>Capital Político (${E.capitalPolitico})</h3>
            <p class="muted">O Capital Político é gerado pela aprovação popular e pela Casa Civil.</p>
            <div class="stat-row"><span>Ganho Mensal</span><span style="color:var(--br-green);">+${Math.round(E.aprovacao / 12) + 3}</span></div>
            <div class="stat-row"><span>Custo Médio de Lei</span><span style="color:var(--danger);">-25 a -40</span></div>
        `;
    } else {
        html = `<h3>Telemetria: ${metrica.toUpperCase()}</h3><p class="muted">Detalhamento em desenvolvimento.</p>`;
    }
    
    let popover = document.getElementById('telemetry-popover');
    if(popover) {
        popover.innerHTML = `<div class="card" style="box-shadow: 0 10px 30px rgba(0,0,0,0.8); border:1px solid var(--br-yellow);">${html}</div>`;
        popover.style.display = 'block';
        popover.style.left = Math.min(x, window.innerWidth - 350) + 'px';
        popover.style.top = (y + 20) + 'px';
        
        setTimeout(() => {
            document.addEventListener('click', function closePop(e) {
                if(!popover.contains(e.target) && !e.target.classList.contains('kpi-inspect')) {
                    popover.style.display = 'none';
                    document.removeEventListener('click', closePop);
                }
            });
        }, 100);
    }
}

function renderizarAlertasPreditivos() {
    const el = document.getElementById('telemetry-alerts');
    if(!el) return;
    const E = window.Estado;
    let alertas = [];
    
    if (E.divida / E.pib > 0.80) alertas.push(`⚠️ DÍVIDA CRÍTICA (${((E.divida/E.pib)*100).toFixed(0)}% do PIB)`);
    if (E.inflacao > 6.5) alertas.push(`⚠️ INFLAÇÃO ALTA (${E.inflacao.toFixed(1)}%)`);
    if (E.defesa.estoqueMunicao < 40) alertas.push(`⚠️ MUNIÇÃO CRÍTICA (${E.defesa.estoqueMunicao}%)`);
    if (E.temperaturaInstitucional > 65) alertas.push(`⚠️ RISCO DE CRISE INSTITUCIONAL`);
    if (E.riscoPais > 400) alertas.push(`⚠️ RISCO-PAÍS ELEVADO (${E.riscoPais} pts)`);

    el.innerHTML = alertas.map(a => `<span class="tag-pill" style="background:rgba(220,38,38,0.2); color:#f87171; margin-right:10px; font-size:0.8rem;">${a}</span>`).join('');
}

// =====================================================================
// MAPA E TOPOLOGIA
// =====================================================================
function renderizarMapa(filtro) {
    filtro = filtro || (document.getElementById('map-filter') ? document.getElementById('map-filter').value : 'lealdade');
    const ufsPaths = document.querySelectorAll('.uf-path');
    if (ufsPaths.length === 0) return;
    const E = window.Estado;
    
    let min = 99999, max = -99999;
    E.estados.forEach(est => {
        let v = filtro === 'pib' ? est.provincias.reduce((a,p)=>a+(p.pop*p.infra),0) : (est[filtro] || 50);
        if (v > max) max = v;
        if (v < min) min = v;
    });

    E.estados.forEach(est => {
        let path = document.getElementById(`BR-${est.uf}`);
        if (!path) return;
        
        path.classList.remove('nivel-critico', 'nivel-baixo', 'nivel-medio', 'nivel-bom', 'nivel-otimo');
        
        let v = filtro === 'pib' ? est.provincias.reduce((a,p)=>a+(p.pop*p.infra),0) : (est[filtro] || 50);
        let pct = max === min ? 0.5 : (v - min) / (max - min);
        if(filtro === 'criminalidade') pct = 1 - pct; // Mais crime = vermelho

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
}

function selecionarEstado(uf, pathElement) {
    window.ufSelecionada = uf;
    document.querySelectorAll('.uf-path').forEach(p => p.classList.remove('is-selected'));
    if (pathElement) pathElement.classList.add('is-selected');

    const E = window.Estado;
    const est = E.estados.find(e => e.uf === uf);
    
    let provinciasHtml = est.provincias.map(prov => `
        <div class="prov-card">
            <div style="display:flex; justify-content:space-between; margin-bottom:5px;">
                <strong style="color:var(--br-yellow);">${prov.nome}</strong>
                <span class="tag-pill">Pop: ${prov.pop}M</span>
            </div>
            <p class="muted" style="font-size:0.8rem; margin-bottom:10px;">Terreno: ${prov.terreno}</p>
            
            <div class="stat-row" style="font-size:0.8rem; border:none; padding:2px 0;"><span class="label">Infraestrutura</span> <span class="value">${prov.infra.toFixed(0)}/100</span></div>
            <div class="progress-track"><div class="progress-fill" style="width:${prov.infra}%; background:var(--br-blue-bright);"></div></div>
            
            <div class="stat-row" style="font-size:0.8rem; border:none; padding:2px 0; margin-top:5px;"><span class="label">Slots Civis</span> <span class="value" style="color:var(--br-green);">${prov.slotsCivis} livres</span></div>
            <div class="stat-row" style="font-size:0.8rem; border:none; padding:2px 0;"><span class="label">Slots Militares</span> <span class="value" style="color:var(--danger);">${prov.slotsMilit} livres</span></div>
            
            <div style="display:flex; gap:10px; margin-top:10px;">
                <button class="btn-primary" style="font-size:0.75rem; flex:1;" onclick="window.construirProv('${prov.id}', 'civil')">Fábrica Civil (50)</button>
                <button class="btn-danger" style="font-size:0.75rem; flex:1;" onclick="window.construirProv('${prov.id}', 'militar')">Fábrica Militar (80)</button>
            </div>
        </div>
    `).join('');

    document.getElementById('state-details').innerHTML = `
        <div class="state-inspector">
            <h3>${est.nome} <span class="uf-chip">${est.uf}</span></h3>
            <div class="grid-2" style="margin-bottom:15px;">
                <div>
                    <p class="muted">Acesso ao Mercado</p>
                    <strong>${est.acessoMercado}%</strong>
                </div>
                <div>
                    <p class="muted">Balanço Energético</p>
                    <strong>${est.balancoEnergia}%</strong>
                </div>
                <div>
                    <p class="muted">Lealdade</p>
                    <strong style="color:${est.lealdade > 50 ? 'var(--br-green)' : 'var(--danger)'}">${est.lealdade.toFixed(0)}%</strong>
                </div>
                <div>
                    <p class="muted">Criminalidade</p>
                    <strong style="color:${est.criminalidade > 50 ? 'var(--danger)' : 'var(--br-green)'}">${est.criminalidade.toFixed(0)}%</strong>
                </div>
            </div>
            <h4 style="color:var(--br-yellow); margin-top:20px;">Províncias:</h4>
            ${provinciasHtml}
        </div>
    `;
}

window.construirProv = function(provId, tipo) {
    const res = window.Motor.construir(provId, tipo);
    alert(res.msg);
    if (res.sucesso) { atualizarTUDO(); window.Motor.salvar(); }
};

// =====================================================================
// ECONOMIA AVANÇADA
// =====================================================================
function renderizarEconomiaAvancada() {
    const el = document.getElementById('economy-controls');
    if (!el) return;
    const E = window.Estado;

    let mercHtml = E.mercadorias.map(m => {
        let cor = m.precoAtual > 120 ? 'var(--danger)' : (m.precoAtual < 90 ? 'var(--br-green)' : 'var(--warning)');
        return `
            <div style="margin-bottom:10px; padding:10px; background:var(--bg-panel); border-radius:6px;">
                <div style="display:flex; justify-content:space-between;">
                    <span>${m.nome}</span>
                    <span style="color:${cor}; font-weight:bold;">R$ ${m.precoAtual.toFixed(1)}</span>
                </div>
                <small class="muted">Oferta: ${m.oferta.toFixed(0)} / Demanda: ${m.demanda.toFixed(0)}</small>
            </div>
        `;
    }).join('');

    el.innerHTML = `
        <div class="grid-2">
            <div class="card">
                <h3>Cadeias Produtivas</h3>
                ${mercHtml}
                <h4 style="margin-top:15px; color:var(--br-yellow);">Métodos de Produção Ativos</h4>
                <div class="stat-row"><span>Indústria</span><span>${E.metodosAtivos.industria}</span></div>
                <div class="stat-row"><span>Energia</span><span>${E.metodosAtivos.energia}</span></div>
            </div>
            <div>
                <div class="card slider-card" style="margin-bottom:15px;">
                    <h3>Controle Fiscal e Monetário</h3>
                    <div class="form-group">
                        <label>Taxa Selic <span class="val">${E.selic.toFixed(2)}%</span></label>
                        <input type="range" min="2" max="20" step="0.25" value="${E.selic}" onchange="window.mudarSelic(this.value)">
                    </div>
                    <div class="form-group">
                        <label>Imposto de Renda <span class="val">${E.impostos.renda}%</span></label>
                        <input type="range" min="10" max="40" step="1" value="${E.impostos.renda}" onchange="window.mudarImposto('renda', this.value)">
                    </div>
                    <div class="form-group">
                        <label>Imposto de Consumo <span class="val">${E.impostos.consumo}%</span></label>
                        <input type="range" min="10" max="40" step="1" value="${E.impostos.consumo}" onchange="window.mudarImposto('consumo', this.value)">
                    </div>
                </div>
                <div class="card">
                    <h3>Orçamento (R$ bi/mês)</h3>
                    <div class="stat-row"><span class="label">Receita</span> <span class="value" style="color:var(--br-green);">+${E.receitaMensal.toFixed(1)}</span></div>
                    <div class="stat-row"><span class="label">Despesas (Custeio + Juros)</span> <span class="value" style="color:var(--danger);">-${E.despesaMensal.toFixed(1)}</span></div>
                    <div class="stat-row"><span class="label">Juros da Dívida</span> <span class="value">-${E.jurosDividaMensal.toFixed(1)}</span></div>
                    <div class="stat-row" style="border-top:1px solid var(--border); padding-top:5px; margin-top:5px;">
                        <span class="label"><strong>Saldo</strong></span> 
                        <span class="value" style="color:${E.receitaMensal - E.despesaMensal > 0 ? 'var(--br-green)' : 'var(--danger)'}; font-weight:bold;">
                            ${(E.receitaMensal - E.despesaMensal).toFixed(1)}
                        </span>
                    </div>
                </div>
            </div>
        </div>
    `;
}
window.mudarSelic = function(v) { window.Estado.selic = parseFloat(v); atualizarTUDO(); };
window.mudarImposto = function(tipo, v) { window.Estado.impostos[tipo] = parseInt(v); atualizarTUDO(); };

// =====================================================================
// SOCIEDADE E CLASSES
// =====================================================================
function renderizarSociedadeAvancada() {
    const el = document.getElementById('society-controls');
    if (!el) return;
    const E = window.Estado;

    let html = '';
    for (let id in E.populacao) {
        let p = E.populacao[id];
        let cor = p.satisfacao > 60 ? 'var(--br-green)' : (p.satisfacao < 40 ? 'var(--danger)' : 'var(--warning)');
        html += `
            <div class="card" style="padding:15px; margin-bottom:10px; border-left:4px solid ${cor};">
                <div style="display:flex; justify-content:space-between;">
                    <strong>${p.nome} (${p.popNacional}%)</strong>
                    <span style="color:${cor};">${p.satisfacao.toFixed(0)}%</span>
                </div>
                <p class="muted" style="font-size:0.8rem; margin:5px 0;">Demanda: ${p.demanda}</p>
                <div class="progress-track"><div class="progress-fill" style="width:${p.satisfacao}%; background:${cor};"></div></div>
                <div style="display:flex; justify-content:space-between; margin-top:8px;">
                    <small>Renda Média: R$ ${p.rendaAtual.toFixed(0)}</small>
                    <small style="color:${p.radicalizacao > 50 ? 'var(--danger)' : 'inherit'};">Radicalização: ${p.radicalizacao.toFixed(0)}%</small>
                </div>
            </div>
        `;
    }
    el.innerHTML = `<div class="grid-2">${html}</div>`;
}

// =====================================================================
// CONGRESSO E GABINETE
// =====================================================================
function renderizarCongressoAvancado() {
    const el = document.getElementById('congress-benches');
    if (!el) return;
    const E = window.Estado;
    const D = window.DADOS_BRASIL;

    let bancadasHtml = E.congresso.bancadas.map(b => {
        let distEcon = Math.abs(parseFloat(E.partido.econ) - b.ideologiaEcon);
        let distSoc = Math.abs(parseFloat(E.partido.soc) - b.ideologiaSoc);
        let chance = Math.max(0, 50 - (distEcon * 10 * (1 - b.pragmatismo)) - (distSoc * 10 * (1 - b.pragmatismo)));
        return `
            <div class="stat-row">
                <span>${b.nome}</span>
                <span>${b.deputados + b.senadores} cadeiras <strong style="color:${chance > 50 ? 'var(--br-green)' : 'var(--danger)'}">(${chance.toFixed(0)}% apoio)</strong></span>
            </div>
        `;
    }).join('');

    let leisHtml = D.leis.map(l => {
        let ativa = E.leisAtivas.includes(l.id);
        return `
            <div class="prov-card">
                <h4>${l.nome}</h4>
                <p class="muted" style="font-size:0.8rem; margin-bottom:10px;">${l.desc}</p>
                ${ativa ? `<button class="btn-secondary" disabled>Aprovada e em vigor</button>` : 
                `<button class="btn-primary" onclick="window.abrirVotacaoLei('${l.id}')">Pautar Votação (Custo: ${l.custoCP} CP)</button>`}
            </div>
        `;
    }).join('');

    el.innerHTML = `
        <div class="grid-2">
            <div class="card">
                <h3>Forças Políticas</h3>
                ${bancadasHtml}
            </div>
            <div class="card">
                <h3>Reformas e Leis</h3>
                <p class="muted" style="margin-bottom:15px;">Capital Político Disponível: <strong>${E.capitalPolitico.toFixed(0)}</strong></p>
                ${leisHtml}
            </div>
        </div>
    `;
}

window.abrirVotacaoLei = function(id) {
    const E = window.Estado;
    const D = window.DADOS_BRASIL;
    const l = D.leis.find(x => x.id === id);
    
    if (E.capitalPolitico < l.custoCP) {
        alert("Capital Político insuficiente.");
        return;
    }

    // Simula os votos
    let votosSim = 0, votosNao = 0;
    let bancadasVotos = [];

    E.congresso.bancadas.forEach(b => {
        let distEcon = Math.abs(l.eixoEcon - b.ideologiaEcon);
        let distSoc = Math.abs(l.eixoSoc - b.ideologiaSoc);
        let chance = Math.max(0, 50 - (distEcon * 15) - (distSoc * 15) + (b.pragmatismo * E.capitalPolitico * 0.2));
        let votouSim = Math.random() * 100 < chance;
        if (votouSim) votosSim += (b.deputados + b.senadores);
        else votosNao += (b.deputados + b.senadores);
        
        bancadasVotos.push({ nome: b.nome, sim: votouSim });
    });

    let aprovada = votosSim > votosNao;

    let votosHtml = bancadasVotos.map(b => `
        <div class="stat-row" style="color:${b.sim ? 'var(--br-green)' : 'var(--danger)'};">
            <span>${b.nome}</span>
            <strong>${b.sim ? 'SIM' : 'NÃO'}</strong>
        </div>
    `).join('');

    let modal = document.getElementById('modal-evento');
    modal.innerHTML = `
        <div class="evento-card" style="max-width:600px;">
            <h2>Votação: ${l.nome}</h2>
            <p class="muted" style="margin-bottom:15px;">A Câmara e o Senado se reuniram para decidir o destino desta reforma.</p>
            <div style="text-align:left; margin-bottom:15px;">${votosHtml}</div>
            <h3 style="color:${aprovada ? 'var(--br-green)' : 'var(--danger)'}; font-size:2rem;">${aprovada ? 'APROVADA' : 'REJEITADA'}</h3>
            <p style="margin-bottom:15px;">${votosSim} votos a favor, ${votosNao} contra.</p>
            <button class="btn-primary" onclick="window.confirmarVotacao('${id}', ${aprovada})">Entendido</button>
        </div>
    `;
    modal.style.display = 'flex';
};

window.confirmarVotacao = function(id, aprovada) {
    const E = window.Estado;
    const l = window.DADOS_BRASIL.leis.find(x => x.id === id);
    
    if (aprovada) {
        E.capitalPolitico -= l.custoCP;
        E.leisAtivas.push(id);
        E.logs.unshift(`LEI APROVADA: ${l.nome}`);
    } else {
        E.capitalPolitico -= Math.floor(l.custoCP * 0.5);
        E.logs.unshift(`LEI REJEITADA: ${l.nome}`);
    }
    
    document.getElementById('modal-evento').style.display = 'none';
    atualizarTUDO();
    window.Motor.salvar();
};

// =====================================================================
// GABINETE MINISTERIAL (TROCA DE MINISTROS)
// =====================================================================
function renderizarGabinete() {
    const el = document.getElementById('congress-benches'); // Vou colocar junto com o congresso
    const E = window.Estado;
    const D = window.DADOS_BRASIL;
    
    let gabineteHtml = D.ministerios.map(m => {
        let candId = E.gabinete[m.id];
        let cand = D.candidatosMinistros.find(c => c.id === candId);
        return `
            <div class="prov-card">
                <strong style="color:var(--br-yellow);">${m.nome}</strong>
                <p style="font-size:0.9rem; margin:5px 0;">${cand.nome} <span class="tag-pill">${cand.perfil}</span></p>
                <p class="muted" style="font-size:0.75rem; margin-bottom:10px;">${cand.desc}</p>
                <button class="btn-secondary" onclick="window.abrirTrocaMinistro('${m.id}')">Substituir Ministro</button>
            </div>
        `;
    }).join('');

    // Adiciona na aba do congresso
    let divGab = document.createElement('div');
    divGab.className = 'card';
    divGab.style.marginTop = '20px';
    divGab.innerHTML = `<h3>Gabinete Ministerial</h3><div class="grid-2">${gabineteHtml}</div>`;
    
    if (!document.getElementById('gabinete-container')) {
        divGab.id = 'gabinete-container';
        document.getElementById('tab-congresso').appendChild(divGab);
    } else {
        document.getElementById('gabinete-container').innerHTML = `<h3>Gabinete Ministerial</h3><div class="grid-2">${gabineteHtml}</div>`;
    }
}

window.abrirTrocaMinistro = function(pastaId) {
    const D = window.DADOS_BRASIL;
    let cands = D.candidatosMinistros.filter(c => c.pasta === pastaId);
    
    let html = cands.map(c => `
        <div class="prov-card" style="cursor:pointer;" onclick="window.confirmarTrocaMinistro('${pastaId}', '${c.id}')">
            <strong>${c.nome}</strong> <span class="tag-pill">${c.perfil}</span>
            <p class="muted" style="font-size:0.8rem; margin-top:5px;">${c.desc}</p>
        </div>
    `).join('');
    
    let modal = document.getElementById('modal-evento');
    modal.innerHTML = `
        <div class="evento-card" style="max-width:600px;">
            <h2>Escolher Ministro</h2>
            <div style="text-align:left; margin-top:15px;">${html}</div>
            <button class="btn-secondary" style="margin-top:15px;" onclick="document.getElementById('modal-evento').style.display='none'">Cancelar</button>
        </div>
    `;
    modal.style.display = 'flex';
};

window.confirmarTrocaMinistro = function(pastaId, candId) {
    window.Estado.gabinete[pastaId] = candId;
    document.getElementById('modal-evento').style.display = 'none';
    atualizarTUDO();
    window.Motor.salvar();
};

// =====================================================================
// FOCOS E PESQUISA
// =====================================================================
function renderizarFocosAvancado() {
    const el = document.getElementById('focos-container');
    if (!el) return;
    const E = window.Estado;
    const D = window.DADOS_BRASIL;

    let focosHtml = D.focosNacionais.map(f => {
        let done = E.focosConcluidos.includes(f.id);
        let ativo = E.focoAtual === f.id;
        return `
            <div class="prov-card">
                <h4>${f.nome} <small class="muted">(${f.ramo})</small></h4>
                <p class="muted" style="font-size:0.8rem;">${f.desc}</p>
                ${done ? '<button disabled class="btn-secondary">Concluído</button>' : 
                 ativo ? `<button disabled class="btn-primary">Em andamento (${E.turnosFocoRestantes}m)</button>` :
                 `<button class="btn-primary" onclick="window.iniciarFoco('${f.id}')">Iniciar (${f.custoCP} CP)</button>`}
            </div>
        `;
    }).join('');

    let techHtml = D.tecnologias.map(t => {
        let done = E.tecnologiasDesbloqueadas.includes(t.id);
        let ativo = E.pesquisaAtual === t.id;
        return `
            <div class="prov-card">
                <h4>${t.nome}</h4>
                <p class="muted" style="font-size:0.8rem;">Custo: ${t.custo} pts</p>
                ${done ? '<button disabled class="btn-secondary">Pesquisado</button>' : 
                 ativo ? '<button disabled class="btn-primary">Pesquisando...</button>' :
                 `<button class="btn-secondary" onclick="window.iniciarTech('${t.id}')">Pesquisar</button>`}
            </div>
        `;
    }).join('');

    el.innerHTML = `
        <div class="grid-2">
            <div class="card"><h3>Focos Nacionais</h3>${focosHtml}</div>
            <div class="card"><h3>Pesquisa</h3><p>Pontos: ${E.pontosPesquisa.toFixed(0)}</p>${techHtml}</div>
        </div>
    `;
}
window.iniciarFoco = function(id) { const res = window.Motor.iniciarFoco(id); alert(res.msg); atualizarTUDO(); };
window.iniciarTech = function(id) { const res = window.Motor.iniciarPesquisa(id); alert(res.msg); atualizarTUDO(); };

// =====================================================================
// DEFESA E TEATROS
// =====================================================================
function renderizarDefesaAvancada() {
    const el = document.getElementById('defense-overview');
    if (!el) return;
    const E = window.Estado;
    const d = E.defesa;

    let forcas = d.forcas.map(f => `<div class="stat-row"><span>${f.nome}</span><span>${f.prontidao}%</span></div>`).join('');
    
    let doutrinas = d.doutrinas.map(dout => `
        <div class="prov-card" style="border-left:3px solid ${d.doutrinaAtiva === dout.id ? 'var(--br-green)' : 'var(--border)'};">
            <h4>${dout.nome}</h4>
            <p class="muted" style="font-size:0.8rem;">${dout.desc}</p>
            ${d.doutrinaAtiva === dout.id ? '<button disabled class="btn-primary">Ativa</button>' : 
            `<button class="btn-secondary" onclick="window.mudarDoutrina('${dout.id}')">Adotar Doutrina</button>`}
        </div>
    `).join('');

    el.innerHTML = `
        <div class="grid-2">
            <div class="card">
                <h3>Forças Armadas</h3>
                <p>Prontidão: ${d.prontidaoGeral.toFixed(0)}% | Munição: ${d.estoqueMunicao.toFixed(0)}%</p>
                ${forcas}
            </div>
            <div class="card">
                <h3>Doutrina Militar</h3>
                ${doutrinas}
            </div>
        </div>
    `;
}
window.mudarDoutrina = function(id) {
    window.Estado.defesa.doutrinaAtiva = id;
    atualizarTUDO(); window.Motor.salvar();
};

// =====================================================================
// DIPLOMACIA E ABIN
// =====================================================================
function renderizarDiplomaciaAvancada() {
    const el = document.getElementById('diplo-container');
    if (!el) return;
    const E = window.Estado;

    let paises = E.paises.map(p => `
        <div class="prov-card">
            <h4>${p.nome}</h4>
            <div class="stat-row"><span>Relação</span><span>${p.relacao}%</span></div>
            <div class="stat-row"><span>Dependência</span><span>${p.dependencia}</span></div>
            <div class="stat-row"><span>Saldo</span><span>${p.saldoComercial}</span></div>
        </div>
    `).join('');

    let abinHtml = window.DADOS_BRASIL.operacoesAbin.map(op => {
        let ativa = E.operacoesAtivasAbin.some(a => a.id === op.id);
        return `
            <div class="prov-card">
                <h4>${op.nome}</h4>
                <p class="muted" style="font-size:0.8rem;">${op.desc}</p>
                ${ativa ? '<button disabled class="btn-primary">Em Execução</button>' :
                `<button class="btn-secondary" onclick="window.iniciarAbin('${op.id}')">Iniciar (${op.custoCaixa}bi / ${op.custoCP} CP)</button>`}
            </div>
        `;
    }).join('');

    el.innerHTML = `
        <div class="grid-2">
            <div class="card"><h3>Geopolítica</h3>${paises}</div>
            <div class="card"><h3>Operações da ABIN</h3>${abinHtml}</div>
        </div>
    `;
}
window.iniciarAbin = function(id) {
    const E = window.Estado;
    const op = window.DADOS_BRASIL.operacoesAbin.find(o => o.id === id);
    if (E.tesouro < op.custoCaixa || E.capitalPolitico < op.custoCP) { alert("Recursos insuficientes."); return; }
    E.tesouro -= op.custoCaixa; E.capitalPolitico -= op.custoCP;
    E.operacoesAtivasAbin.push({ id: op.id, restantes: op.duracao });
    atualizarTUDO(); window.Motor.salvar();
};

// =====================================================================
// DIÁRIO E EVENTOS
// =====================================================================
function renderizarDiario() {
    const el = document.getElementById('diario-container');
    if (!el) return;
    const E = window.Estado;
    el.innerHTML = `<div class="card"><h3>Diário Oficial da União</h3><ul class="log-list">${E.logs.slice(0, 25).map(l => `<li>${l}</li>`).join('')}</ul></div>`;
}

function checarEventosAtivos() {
    const E = window.Estado;
    if (E.eventosAtivos.length > 0) {
        const ev = E.eventosAtivos[0];
        let botoes = ev.opcoes.map((op, i) => `<button class="btn-primary" onclick="window.resolverEvUI(${i})" style="margin-top:10px;">${op.texto}</button>`).join('');
        let modal = document.getElementById('modal-evento');
        modal.innerHTML = `<div class="evento-card" style="padding:30px;"><h2>${ev.titulo}</h2><p>${ev.desc}</p>${botoes}</div>`;
        modal.style.display = 'flex';
    }
}
window.resolverEvUI = function(index) {
    window.Motor.resolverEvento(index);
    document.getElementById('modal-evento').style.display = 'none';
    atualizarTUDO();
};
