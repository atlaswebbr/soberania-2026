// =====================================================================
// SOBERANIA 2026 — INTERFACE, ÁUDIO PROCEDURAL & TELEMETRIA (PARTE 1/3)
// =====================================================================

window.AudioSys = {
  ctx: null,
  ativo: false,
  droneOsc: null,
  droneGain: null,
  filtro: null,

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  },

  toggle() {
    this.init();
    this.ativo = !this.ativo;
    const btn = document.getElementById("btn-audio");
    if (btn) btn.textContent = this.ativo ? "🔊 Som: ON" : "🔇 Som: OFF";

    if (this.ativo) {
      this.iniciarAmbiente();
      this.tocarEfeito("clique");
    } else if (this.droneGain && this.ctx) {
      this.droneGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.2);
    }
  },

  iniciarAmbiente() {
    if (!this.ctx || this.droneOsc) return;
    const osc = this.ctx.createOscillator();
    const filtro = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = "triangle";
    osc.frequency.value = 55; // Lá grave institucional
    filtro.type = "lowpass";
    filtro.frequency.value = 140;
    gain.gain.value = 0.025;

    osc.connect(filtro);
    filtro.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();

    this.droneOsc = osc;
    this.filtro = filtro;
    this.droneGain = gain;
  },

  atualizarAmbiente(temperatura) {
    if (!this.ativo || !this.ctx || !this.droneOsc) return;
    const t = Math.max(0, Math.min(100, temperatura || 25));
    const freqBase = 52 + (t * 0.28);
    const corte = 120 + (t * 3.2);
    this.droneOsc.frequency.setTargetAtTime(freqBase, this.ctx.currentTime, 0.5);
    this.filtro.frequency.setTargetAtTime(corte, this.ctx.currentTime, 0.5);
    this.droneGain.gain.setTargetAtTime(0.02 + (t * 0.0002), this.ctx.currentTime, 0.4);
  },

  tocarEfeito(tipo) {
    if (!this.ativo) return;
    this.init();
    if (!this.ctx) return;

    const agora = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.connect(gain);
    gain.connect(this.ctx.destination);

    if (tipo === "carimbo") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(150, agora);
      osc.frequency.exponentialRampToValueAtTime(48, agora + 0.14);
      gain.gain.setValueAtTime(0.16, agora);
      gain.gain.exponentialRampToValueAtTime(0.001, agora + 0.16);
      osc.start(agora);
      osc.stop(agora + 0.17);
    } else if (tipo === "turno") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(330, agora);
      osc.frequency.setValueAtTime(440, agora + 0.08);
      gain.gain.setValueAtTime(0.11, agora);
      gain.gain.exponentialRampToValueAtTime(0.001, agora + 0.24);
      osc.start(agora);
      osc.stop(agora + 0.25);
    } else if (tipo === "alerta") {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(220, agora);
      osc.frequency.setValueAtTime(185, agora + 0.12);
      gain.gain.setValueAtTime(0.09, agora);
      gain.gain.exponentialRampToValueAtTime(0.001, agora + 0.28);
      osc.start(agora);
      osc.stop(agora + 0.3);
    } else {
      osc.type = "sine";
      osc.frequency.setValueAtTime(520, agora);
      gain.gain.setValueAtTime(0.05, agora);
      gain.gain.exponentialRampToValueAtTime(0.001, agora + 0.06);
      osc.start(agora);
      osc.stop(agora + 0.07);
    }
  }
};

window.UI = {
  estadoSelecionado: "SP",
  filtroMapa: "lealdade",
  leiSelecionada: "lei_arcabouco",
  emendasLei: 0,

  mostrarTela(id) {
    document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
    const alvo = document.getElementById(id) || document.querySelectorAll(".screen")[id === "tela-jogo" ? 1 : 0];
    if (alvo) alvo.classList.add("active");
  },

  coletarDadosSetup() {
    const val = (id, fallback) => {
      const el = document.getElementById(id);
      return el && el.value.trim() !== "" ? el.value.trim() : fallback;
    };
    return {
      presidente: {
        nome: val("pres-nome", "Presidente da República"),
        estadoNatal: val("pres-estado", "BA"),
        formacao: val("pres-formacao", "economista")
      },
      partido: {
        nome: val("partido-nome", "Aliança Soberana Nacional"),
        sigla: val("partido-sigla", "ASN").toUpperCase(),
        cor: val("partido-cor", "#009c3b"),
        econ: parseFloat(val("slider-econ", "0")),
        soc: parseFloat(val("slider-soc", "0"))
      }
    };
  },

  iniciarNovoJogo() {
    const dados = this.coletarDadosSetup();
    window.Motor.iniciar(dados);
    window.Motor.salvar();
    this.estadoSelecionado = dados.presidente.estadoNatal || "SP";
    this.mostrarTela("tela-jogo");
    window.AudioSys.tocarEfeito("carimbo");
    this.renderizarTudo();
  },

  carregarJogoSalvo() {
    if (!window.Motor.carregar()) {
      this.notificar("Nenhum mandato salvo encontrado neste navegador.", "warn");
      return;
    }
    this.mostrarTela("tela-jogo");
    window.AudioSys.tocarEfeito("turno");
    this.renderizarTudo();
    this.notificar("Mandato restaurado com sucesso!", "ok");
  },

  avancarTurnoUI() {
    window.Motor.avancarTurno();
    window.Motor.salvar();
    window.AudioSys.tocarEfeito(window.Estado.eventosAtivos.length > 0 ? "alerta" : "turno");
    this.renderizarTudo();
  },

  mudarAba(abaId, btnEl) {
    document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
    document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));

    if (btnEl) {
      btnEl.classList.add("active");
    } else {
      const btn = document.querySelector(`.tab-btn[data-tab="${abaId}"]`);
      if (btn) btn.classList.add("active");
    }

    const painel = document.getElementById(abaId) || document.getElementById(`tab-${abaId}`);
    if (painel) painel.classList.add("active");
    window.AudioSys.tocarEfeito("clique");
    this.renderizarTudo();
  },

  renderizarTudo() {
    this.renderizarHUD();
    this.renderizarTelemetria();
    if (this.renderizarMapa) this.renderizarMapa();
    if (this.renderizarEconomia) this.renderizarEconomia();
    if (this.renderizarPesquisaEFocos) this.renderizarPesquisaEFocos();
    if (this.renderizarSociedade) this.renderizarSociedade();
    if (this.renderizarPolitica) this.renderizarPolitica();
    if (this.renderizarDefesa) this.renderizarDefesa();
    if (this.renderizarDiplomacia) this.renderizarDiplomacia();
    if (this.renderizarLogs) this.renderizarLogs();
    if (this.verificarModalEvento) this.verificarModalEvento();
  },

  renderizarHUD() {
    const E = window.Estado;
    const meses = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
    const dataTxt = `${meses[(E.mes - 1) % 12]}/${E.ano} • Turno ${E.turno}`;

    const setTxt = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
    setTxt("hud-presidente", E.presidente ? E.presidente.nome : "Presidente");
    setTxt("hud-partido", E.partido ? E.partido.sigla : "BR");
    setTxt("hud-data", dataTxt);

    const tag = document.getElementById("hud-partido");
    if (tag && E.partido && E.partido.cor) tag.style.background = E.partido.cor;

    const kpis = [
      { id: "aprovacao", label: "Aprovação", val: `${E.aprovacao.toFixed(1)}%`, cor: E.aprovacao >= 50 ? "#00c94a" : (E.aprovacao < 35 ? "#dc2626" : "#e6a23c") },
      { id: "pib", label: "PIB (Cresc.)", val: `R$ ${E.pib.toFixed(0)}bi (${E.crescimentoPib >= 0 ? "+" : ""}${E.crescimentoPib.toFixed(1)}%)`, cor: E.crescimentoPib >= 1.5 ? "#00c94a" : "#e6a23c" },
      { id: "inflacao", label: "IPCA (Ano)", val: `${E.inflacao.toFixed(1)}%`, cor: E.inflacao <= 5.0 ? "#00c94a" : (E.inflacao > 8 ? "#dc2626" : "#e6a23c") },
      { id: "selic", label: "Selic", val: `${E.selic.toFixed(2)}%`, cor: "#2e9bf0" },
      { id: "tesouro", label: "Caixa União", val: `R$ ${E.tesouro.toFixed(1)} bi`, cor: E.tesouro > 40 ? "#00c94a" : "#dc2626" },
      { id: "divida", label: "Dívida/PIB", val: `${((E.divida / E.pib) * 100).toFixed(1)}%`, cor: (E.divida / E.pib) < 0.82 ? "#e6a23c" : "#dc2626" },
      { id: "cambio", label: "Dólar / Risco", val: `R$ ${E.cambio.toFixed(2)} | ${E.riscoPais}p`, cor: E.riscoPais < 260 ? "#00c94a" : "#e6a23c" },
      { id: "congresso", label: "Congresso", val: `${E.congressoApoio.toFixed(0)}%`, cor: E.congressoApoio >= 51 ? "#00c94a" : "#e6a23c" },
      { id: "cp", label: "Cap. Político", val: `${E.capitalPolitico} CP`, cor: "#ffdf00" }
    ];

    const strip = document.getElementById("kpi-strip") || document.querySelector(".kpi-strip");
    if (strip) {
      strip.innerHTML = kpis.map(k => `
        <div class="kpi kpi-inspect" style="border-left-color:${k.cor}" onclick="UI.abrirCausal('${k.id}')" title="Clique para inspecionar causas">
          <span>${k.label}</span>
          <strong>${k.val}</strong>
        </div>
      `).join("");
    }

    window.AudioSys.atualizarAmbiente(E.temperaturaInstitucional);
  },

  renderizarTelemetria() {
    const bar = document.getElementById("telemetry-bar") || document.querySelector(".telemetry-bar");
    if (!bar) return;
    const alertas = window.Estado.alertasPreditivos || [];
    bar.innerHTML = alertas.map(a => `<span class="telemetry-alert ${a.nivel}">${a.texto}</span>`).join("");
  },

  abrirCausal(chave) {
    const item = window.Estado.causalMap[chave];
    if (!item) return;
    window.AudioSys.tocarEfeito("clique");

    let pop = document.getElementById("telemetry-popover");
    if (!pop) {
      pop = document.createElement("div");
      pop.id = "telemetry-popover";
      pop.className = "telemetry-popover";
      document.body.appendChild(pop);
    }

    pop.style.display = "block";
    pop.innerHTML = `
      <div class="telemetry-popover-header">
        <h4>🔍 ${item.titulo} — <span class="mono">${item.valor}</span></h4>
        <button class="btn-icon btn-sm" onclick="UI.fecharCausal()">✕</button>
      </div>
      <div>
        ${item.fatores.map(f => `
          <div class="causal-row">
            <div>
              <span class="causal-link" onclick="UI.abrirCausal('${f.link}')">${f.nome} ↗</span>
              <div class="muted" style="font-size:0.76rem">${f.detalhe}</div>
            </div>
            <strong class="mono">${f.impacto}</strong>
          </div>
        `).join("")}
      </div>
    `;
  },

  fecharCausal() {
    const pop = document.getElementById("telemetry-popover");
    if (pop) pop.style.display = "none";
  },

  notificar(msg, tipo = "ok") {
    let box = document.getElementById("toast-msg");
    if (!box) {
      box = document.createElement("div");
      box.id = "toast-msg";
      box.style.cssText = "position:fixed;bottom:18px;right:18px;z-index:1100;padding:0.75rem 1.1rem;border-radius:10px;font-weight:700;font-size:0.86rem;box-shadow:0 12px 30px rgba(0,0,0,0.7);transition:opacity 0.25s;";
      document.body.appendChild(box);
    }
    box.style.background = tipo === "warn" ? "#9c1515" : "#007a2e";
    box.style.color = "#fff";
    box.style.border = "1px solid rgba(255,255,255,0.25)";
    box.style.opacity = "1";
    box.textContent = msg;
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => { box.style.opacity = "0"; }, 3200);
  }
};
// =====================================================================
// SOBERANIA 2026 — MAPA SVG, ECONOMIA & PESQUISA (PARTE 2/3)
// =====================================================================

Object.assign(window.UI, {

  mudarFiltroMapa(novoFiltro) {
    this.filtroMapa = novoFiltro;
    window.AudioSys.tocarEfeito("clique");
    this.renderizarMapa();
  },

  selecionarEstado(uf) {
    this.estadoSelecionado = uf;
    window.AudioSys.tocarEfeito("clique");
    this.renderizarMapa();
  },

  _classeNivelMapa(valor, inverter = false) {
    const v = inverter ? (100 - valor) : valor;
    if (v < 35) return "nivel-critico";
    if (v < 50) return "nivel-baixo";
    if (v < 65) return "nivel-medio";
    if (v < 80) return "nivel-bom";
    return "nivel-otimo";
  },

  renderizarMapa() {
    const E = window.Estado;
    const D = window.DADOS_BRASIL;
    if (!E.estados || E.estados.length === 0) return;

    // 1. Atualiza cores e eventos de clique no SVG dos 27 estados
    document.querySelectorAll(".uf-path").forEach(path => {
      const uf = (path.dataset.uf || path.getAttribute("data-uf") || path.id || "").replace("uf-", "").toUpperCase();
      const est = E.estados.find(x => x.uf === uf);
      if (!est) return;

      path.classList.remove("nivel-critico", "nivel-baixo", "nivel-medio", "nivel-bom", "nivel-otimo", "is-selected");

      let metrica = est.lealdade;
      let inverter = false;
      if (this.filtroMapa === "acessoMercado") metrica = est.acessoMercado;
      else if (this.filtroMapa === "balancoEnergia") metrica = Math.min(100, est.balancoEnergia);
      else if (this.filtroMapa === "qualificacao") metrica = est.qualificacao;
      else if (this.filtroMapa === "criminalidade") { metrica = est.criminalidade; inverter = true; }

      path.classList.add(this._classeNivelMapa(metrica, inverter));
      if (uf === this.estadoSelecionado) path.classList.add("is-selected");

      if (!path.dataset.bound) {
        path.dataset.bound = "1";
        path.addEventListener("click", () => this.selecionarEstado(uf));
      }
    });

    // 2. Renderiza painel lateral do estado selecionado (sem apagar o SVG)
    const painel = document.getElementById("detalhes-estado")
      || document.getElementById("painel-estado")
      || document.querySelector("#tab-mapa .split-layout > :nth-child(2)");

    if (!painel) return;
    const est = E.estados.find(x => x.uf === this.estadoSelecionado) || E.estados[0];
    const precoAcoMult = (E.mercadorias.find(m => m.id === "aco_cimento")?.precoAtual || 100) / 100;
    const minInfra = window.Motor.getMinistro("infra");
    const modMinistro = minInfra ? (minInfra.id === "inf_tec" ? 0.80 : (minInfra.id === "inf_pol" ? 1.15 : 1.0)) : 1.0;

    painel.innerHTML = `
      <div class="card">
        <div class="card-header-row">
          <h3>🗺️ ${est.nome} (${est.uf}) — <span class="uf-chip">${est.regiao}</span></h3>
          <span class="tag-pill ${est.governadorAliado ? "" : "warn"}">
            ${est.governadorAliado ? "Governador Aliado" : "Governador Oposição"}
          </span>
        </div>

        <div class="grid-2" style="gap:0.6rem;margin-bottom:0.9rem">
          <div class="sub-card">
            <div class="stat-row"><span class="label">Lealdade Federal</span><span class="value">${est.lealdade.toFixed(0)}%</span></div>
            <div class="stat-row"><span class="label">Acesso ao Mercado</span><span class="value">${est.acessoMercado}%</span></div>
            <div class="stat-row"><span class="label">Balanço Energético</span><span class="value">${est.balancoEnergia}%</span></div>
          </div>
          <div class="sub-card">
            <div class="stat-row"><span class="label">Qualificação Técnica</span><span class="value">${est.qualificacao.toFixed(0)}%</span></div>
            <div class="stat-row"><span class="label">Índice Criminalidade</span><span class="value">${est.criminalidade.toFixed(0)}%</span></div>
            <div class="stat-row"><span class="label">Províncias</span><span class="value">${est.provincias.length} zonas</span></div>
          </div>
        </div>

        <h4 style="font-size:0.86rem;color:var(--br-yellow);margin-bottom:0.4rem">PROVÍNCIAS ESTRATÉGICAS & OBRAS</h4>
        ${est.provincias.map(p => {
          const modTer = (D.terrenos[p.terreno] || { custoObra: 1.0 }).custoObra;
          const multTotal = modTer * modMinistro * precoAcoMult;
          const cCivil = Math.round(45 * multTotal);
          const cMilit = Math.round(70 * multTotal);
          const cInfra = Math.round(30 * multTotal);
          const cEnerg = Math.round(38 * multTotal);
          const listaRec = Object.entries(p.recursos || {}).map(([k, v]) => `${k}: ${v}`).join(" • ");

          return `
            <div class="prov-box">
              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.4rem">
                <strong>${p.nome} <span class="uf-chip">${p.terreno} (x${modTer.toFixed(2)})</span></strong>
                <span class="mono" style="font-size:0.78rem;color:var(--text-muted)">
                  Pop: ${p.pop}M | Infra: ${p.infra.toFixed(0)}% | Slots C:${p.slotsCivis} M:${p.slotsMilit}
                </span>
              </div>
              <div class="muted" style="font-size:0.78rem;margin:0.3rem 0 0.6rem">Recursos: ${listaRec || "Serviços locais"}</div>
              <div style="display:flex;flex-wrap:wrap;gap:0.4rem">
                <button class="btn-secondary btn-sm" onclick="UI.construirUI('${p.id}','civil')" ${p.slotsCivis <= 0 ? "disabled" : ""}>🏭 Indústria (R$${cCivil}bi)</button>
                <button class="btn-secondary btn-sm" onclick="UI.construirUI('${p.id}','infra')" ${p.infra >= 100 ? "disabled" : ""}>🚂 Logística (R$${cInfra}bi)</button>
                <button class="btn-secondary btn-sm" onclick="UI.construirUI('${p.id}','energia')">⚡ Usina (R$${cEnerg}bi)</button>
                <button class="btn-secondary btn-sm" onclick="UI.construirUI('${p.id}','militar')" ${p.slotsMilit <= 0 ? "disabled" : ""}>🛡️ Base Bélica (R$${cMilit}bi)</button>
              </div>
            </div>
          `;
        }).join("")}
      </div>
    `;
  },

  construirUI(provId, tipo) {
    const res = window.Motor.construirProvincia(provId, tipo);
    window.AudioSys.tocarEfeito(res.sucesso ? "carimbo" : "alerta");
    this.notificar(res.msg, res.sucesso ? "ok" : "warn");
    if (res.sucesso) {
      window.Motor.salvar();
      this.renderizarTudo();
    }
  },

  // ===================================================================
  // ABA ECONOMIA, CADEIAS PRODUTIVAS & MÉTODOS DE PRODUÇÃO
  // ===================================================================
  ajustarSelic(delta) {
    const E = window.Estado;
    E.selic = Math.max(2.0, Math.min(25.0, +(E.selic + delta).toFixed(2)));
    window.Motor.recalcularIndicadoresDerivados();
    window.AudioSys.tocarEfeito("clique");
    this.renderizarTudo();
  },

  ajustarImposto(chave, valor) {
    window.Estado.impostos[chave] = parseFloat(valor);
    window.Motor.recalcularIndicadoresDerivados();
    this.renderizarHUD();
    this.renderizarEconomia();
  },

  ajustarOrcamento(pasta, valor) {
    window.Estado.orcamento[pasta] = parseFloat(valor);
    window.Motor.recalcularIndicadoresDerivados();
    this.renderizarHUD();
    this.renderizarEconomia();
  },

  trocarMetodoUI(setor, metodoId) {
    const res = window.Motor.trocarMetodoProducao(setor, metodoId);
    window.AudioSys.tocarEfeito(res.sucesso ? "carimbo" : "alerta");
    this.notificar(res.msg, res.sucesso ? "ok" : "warn");
    if (res.sucesso) {
      window.Motor.salvar();
      this.renderizarTudo();
    }
  },

  renderizarEconomia() {
    const painel = document.getElementById("painel-economia") || document.getElementById("tab-economia");
    if (!painel) return;
    const E = window.Estado;
    const D = window.DADOS_BRASIL;

    const saldoMensal = E.receitaMensal - E.despesaMensal;
    const qualMedia = E.estados.reduce((a, b) => a + b.qualificacao, 0) / E.estados.length;

    const nomesPastas = {
      saude: "Saúde (SUS)",
      educacao: "Educação & Técnica",
      infraestrutura: "Infraestrutura & Logística",
      defesa: "Defesa Nacional",
      seguranca: "Segurança & Fronteiras",
      ciencia: "Ciência & Tecnologia",
      social: "Assistência & Social"
    };

    painel.innerHTML = `
      <div class="grid-2" style="margin-bottom:1.2rem">
        <div class="card">
          <h3>💰 Tripé Fiscal & Política Monetária (COPOM)</h3>
          <div class="stat-row"><span class="label">Receita Mensal Estimada</span><span class="value" style="color:#4ee88a">+R$ ${E.receitaMensal.toFixed(1)} bi</span></div>
          <div class="stat-row"><span class="label">Despesa Pastas + Previdência</span><span class="value">-R$ ${(E.despesaMensal - E.jurosDividaMensal).toFixed(1)} bi</span></div>
          <div class="stat-row"><span class="label">Juros da Dívida Pública</span><span class="value" style="color:var(--warning)">-R$ ${E.jurosDividaMensal.toFixed(1)} bi</span></div>
          <div class="stat-row">
            <span class="label">Resultado Nominal Mensal</span>
            <span class="value" style="color:${saldoMensal >= 0 ? "#4ee88a" : "#f87171"}">
              ${saldoMensal >= 0 ? "+" : ""}R$ ${saldoMensal.toFixed(1)} bi
            </span>
          </div>
          <div class="stat-row"><span class="label">Desemprego / Dívida Bruta</span><span class="value">${E.desemprego.toFixed(1)}% | R$ ${E.divida.toFixed(0)} bi</span></div>

          <div class="sub-card" style="margin-top:0.9rem;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.5rem">
            <div>
              <strong>Taxa Básica Selic: <span class="mono" style="color:var(--br-yellow)">${E.selic.toFixed(2)}% a.a.</span></strong>
              <div class="muted" style="font-size:0.76rem">Controla inflação e câmbio, mas encarece juros da dívida.</div>
            </div>
            <div style="display:flex;gap:0.4rem">
              <button class="btn-secondary btn-sm" onclick="UI.ajustarSelic(-0.5)">-0,50%</button>
              <button class="btn-secondary btn-sm" onclick="UI.ajustarSelic(0.5)">+0,50%</button>
            </div>
          </div>

          <h4 style="font-size:0.84rem;color:var(--br-yellow);margin:0.9rem 0 0.4rem">CARGA TRIBUTÁRIA (%)</h4>
          <div class="grid-2" style="gap:0.6rem">
            ${[
              ["consumo", "Imposto Consumo (IVA)"],
              ["renda", "Imposto de Renda (IR)"],
              ["corporativo", "Lucro Corporativo"],
              ["importacao", "Tarifa Importação"]
            ].map(([k, nome]) => `
              <div>
                <label>${nome}: <span class="val">${E.impostos[k]}%</span></label>
                <input type="range" min="5" max="45" step="1" value="${E.impostos[k]}" oninput="UI.ajustarImposto('${k}', this.value)">
              </div>
            `).join("")}
          </div>
        </div>

        <div class="card">
          <h3>📊 Orçamento Federal por Pasta (R$ bi/mês)</h3>
          <p class="muted" style="margin-bottom:0.7rem">Qualificação Técnica Nacional Média: <strong class="mono">${qualMedia.toFixed(1)}%</strong></p>
          ${Object.keys(nomesPastas).map(pasta => `
            <div style="margin-bottom:0.62rem">
              <label>${nomesPastas[pasta]}: <span class="val">R$ ${E.orcamento[pasta].toFixed(1)} bi/mês</span></label>
              <input type="range" min="1" max="65" step="0.5" value="${E.orcamento[pasta]}" oninput="UI.ajustarOrcamento('${pasta}', this.value)">
            </div>
          `).join("")}
        </div>
      </div>

      <div class="card" style="margin-bottom:1.2rem">
        <h3>⚙️ Métodos de Produção Nacional (Custo: 10 CP por troca)</h3>
        <div class="grid-3">
          ${["energia", "industria", "agro"].map(setor => {
            const lista = D.metodosProducao[setor];
            const ativoId = E.metodosAtivos[setor];
            return `
              <div class="sub-card">
                <strong style="text-transform:uppercase;color:var(--br-yellow);font-size:0.84rem">Setor: ${setor}</strong>
                ${lista.map(m => {
                  const ativo = m.id === ativoId;
                  const bloqueado = m.reqTech && !E.tecnologiasDesbloqueadas.includes(m.reqTech);
                  const alertaQual = qualMedia < m.reqQualificacao;
                  return `
                    <div style="margin-top:0.65rem;padding-top:0.6rem;border-top:1px dashed var(--border-soft)">
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:0.4rem">
                        <strong style="font-size:0.86rem">${m.nome}</strong>
                        ${ativo ? `<span class="tag-pill">Ativo</span>` : (bloqueado ? `<span class="tag-pill warn">Requer Tech</span>` : `<button class="btn-primary btn-sm" onclick="UI.trocarMetodoUI('${setor}','${m.id}')">Adotar</button>`)}
                      </div>
                      <p class="muted" style="font-size:0.76rem;margin-top:0.2rem">${m.desc}</p>
                      <small class="mono" style="color:${alertaQual ? "var(--warning)" : "var(--text-muted)"}">
                        Qualificação exigida: ${m.reqQualificacao}% ${alertaQual ? "(Gargalo!)" : "✓"}
                      </small>
                    </div>
                  `;
                }).join("")}
              </div>
            `;
          }).join("")}
        </div>
      </div>

      <div class="card">
        <h3>🏭 Cadeias Produtivas & Preço Dinâmico — P = P₀ · (D/O)^α</h3>
        <div class="grid-4">
          ${E.mercadorias.map(m => {
            const caro = m.precoAtual > 110;
            const barato = m.precoAtual < 92;
            const corPreco = caro ? "#f87171" : (barato ? "#4ee88a" : "var(--br-yellow)");
            return `
              <div class="sub-card">
                <div style="display:flex;justify-content:space-between;align-items:center">
                  <strong style="font-size:0.86rem">${m.nome}</strong>
                  <span class="uf-chip">${m.categoria}</span>
                </div>
                <div class="stat-row" style="margin-top:0.4rem">
                  <span class="label">Índice Preço</span>
                  <span class="value" style="color:${corPreco}">${m.precoAtual.toFixed(1)}</span>
                </div>
                <div class="stat-row">
                  <span class="label">Oferta / Demanda</span>
                  <span class="value">${m.oferta.toFixed(0)} / ${m.demanda.toFixed(0)}</span>
                </div>
                <div class="stat-row">
                  <span class="label">Depend. Externa</span>
                  <span class="value">${m.importadoPct}%</span>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      </div>
    `;
  },

  // ===================================================================
  // ABA FOCOS NACIONAIS & PESQUISA CIENTÍFICA
  // ===================================================================
  iniciarFocoUI(focoId) {
    const res = window.Motor.iniciarFoco(focoId);
    window.AudioSys.tocarEfeito(res.sucesso ? "carimbo" : "alerta");
    this.notificar(res.msg, res.sucesso ? "ok" : "warn");
    if (res.sucesso) {
      window.Motor.salvar();
      this.renderizarTudo();
    }
  },

  iniciarPesquisaUI(techId) {
    const res = window.Motor.iniciarPesquisa(techId);
    window.AudioSys.tocarEfeito(res.sucesso ? "carimbo" : "alerta");
    this.notificar(res.msg, res.sucesso ? "ok" : "warn");
    if (res.sucesso) {
      window.Motor.salvar();
      this.renderizarTudo();
    }
  },

  renderizarPesquisaEFocos() {
    const painel = document.getElementById("painel-pesquisa") || document.getElementById("tab-pesquisa");
    if (!painel) return;
    const E = window.Estado;
    const D = window.DADOS_BRASIL;

    const focoAtivoObj = D.focosNacionais.find(f => f.id === E.focoAtual);
    const techAtivaObj = D.tecnologias.find(t => t.id === E.pesquisaAtual);

    painel.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <h3>🎯 Árvore de Focos Nacionais (Estratégia de Estado)</h3>
          <div class="sub-card" style="margin-bottom:0.9rem">
            ${focoAtivoObj
              ? `<strong>Em execução:</strong> ${focoAtivoObj.nome} — <span class="mono" style="color:var(--br-yellow)">${E.turnosFocoRestantes} mês(es) restante(s)</span>`
              : `<span class="muted">Nenhum Foco Nacional em andamento. Selecione uma diretriz abaixo:</span>`}
          </div>

          <div style="display:flex;flex-direction:column;gap:0.7rem">
            ${D.focosNacionais.map(f => {
              const concluido = E.focosConcluidos.includes(f.id);
              const emCurso = E.focoAtual === f.id;
              const reqOk = (f.req || []).every(r => E.focosConcluidos.includes(r));
              return `
                <div class="sub-card" style="border-left:4px solid ${concluido ? "#00c94a" : (emCurso ? "var(--br-yellow)" : "var(--border-bright)")}">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem">
                    <strong>${f.nome} <span class="uf-chip">${f.ramo}</span></strong>
                    ${concluido
                      ? `<span class="tag-pill">Concluído</span>`
                      : (emCurso
                        ? `<span class="tag-pill warn">Em Curso</span>`
                        : `<button class="btn-primary btn-sm" onclick="UI.iniciarFocoUI('${f.id}')" ${(!reqOk || E.focoAtual) ? "disabled" : ""}>Iniciar (${f.custoCP} CP • ${f.tempo}m)</button>`)}
                  </div>
                  <p class="muted" style="font-size:0.8rem;margin-top:0.3rem">${f.desc}</p>
                  ${!reqOk ? `<small style="color:var(--warning)">Requer foco anterior concluído.</small>` : ""}
                </div>
              `;
            }).join("")}
          </div>
        </div>

        <div class="card">
          <h3>🔬 Pesquisa Científica & Inovação Industrial</h3>
          <div class="sub-card" style="margin-bottom:0.9rem">
            <div class="stat-row">
              <span class="label">Pontos de Pesquisa Acumulados</span>
              <span class="value" style="color:var(--br-yellow)">${E.pontosPesquisa.toFixed(0)} pts</span>
            </div>
            ${techAtivaObj ? `
              <div style="margin-top:0.4rem">
                <strong>Pesquisando: ${techAtivaObj.nome}</strong> (${Math.min(100, Math.round((E.pontosPesquisa / techAtivaObj.custo) * 100))}%)
                <div class="progress-track">
                  <div class="progress-fill is-info" style="width:${Math.min(100, (E.pontosPesquisa / techAtivaObj.custo) * 100)}%"></div>
                </div>
              </div>
            ` : `<span class="muted">Nenhuma pesquisa selecionada. O orçamento de Ciência gera pontos todo mês.</span>`}
          </div>

          <div style="display:flex;flex-direction:column;gap:0.7rem">
            ${D.tecnologias.map(t => {
              const feita = E.tecnologiasDesbloqueadas.includes(t.id);
              const ativa = E.pesquisaAtual === t.id;
              return `
                <div class="sub-card">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem">
                    <strong>${t.nome} <span class="uf-chip">${t.categoria}</span></strong>
                    ${feita
                      ? `<span class="tag-pill">Desbloqueada</span>`
                      : (ativa
                        ? `<span class="tag-pill info">Pesquisando</span>`
                        : `<button class="btn-secondary btn-sm" onclick="UI.iniciarPesquisaUI('${t.id}')" ${E.pesquisaAtual ? "disabled" : ""}>Pesquisar (${t.custo} pts)</button>`)}
                  </div>
                  <p class="muted" style="font-size:0.8rem;margin-top:0.3rem">${t.desc}</p>
                </div>
              `;
            }).join("")}
          </div>
        </div>
      </div>
    `;
  }
});
// =====================================================================
// SOBERANIA 2026 — SOCIEDADE, POLÍTICA, DEFESA & EVENTOS (PARTE 3/3)
// =====================================================================

Object.assign(window.UI, {

  // ===================================================================
  // ABA SOCIEDADE & ESTRATIFICAÇÃO (VICTORIA 3)
  // ===================================================================
  renderizarSociedade() {
    const painel = document.getElementById("painel-sociedade") || document.getElementById("tab-sociedade");
    if (!painel) return;
    const E = window.Estado;

    const classes = Object.values(E.populacao || {});
    painel.innerHTML = `
      <div class="card">
        <div class="card-header-row">
          <h3>👥 Estratificação Social, Padrão de Vida & Radicalização</h3>
          <span class="tag-pill info">Aprovação Ponderada: ${E.aprovacao.toFixed(1)}%</span>
        </div>
        <p class="muted" style="margin-bottom:1rem">
          Cada classe reage ao poder de compra real (renda vs. custo da cesta e impostos), emprego e políticas públicas. Satisfação abaixo de 42% eleva a radicalização.
        </p>

        <div class="grid-3">
          ${classes.map(g => {
            const corSat = g.satisfacao >= 55 ? "" : (g.satisfacao >= 40 ? "is-warning" : "is-danger");
            const corRad = g.radicalizacao < 25 ? "is-info" : (g.radicalizacao < 45 ? "is-warning" : "is-danger");
            return `
              <div class="ig-card" style="border-left-color:${g.satisfacao >= 50 ? "var(--br-green)" : (g.satisfacao >= 38 ? "var(--warning)" : "var(--danger)")}">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:0.4rem">
                  <strong style="font-size:0.92rem">${g.nome}</strong>
                  <span class="uf-chip">${g.popNacional}% pop</span>
                </div>
                <div class="muted" style="font-size:0.75rem;margin-top:0.2rem">Bancada/Grupo: ${g.grupoInteresse} • Nível: ${g.qualificacao}</div>

                <div class="stat-row" style="margin-top:0.5rem">
                  <span class="label">Renda Média Real</span>
                  <span class="value">R$ ${Math.round(g.rendaAtual).toLocaleString("pt-BR")}</span>
                </div>
                <div class="stat-row">
                  <span class="label">Padrão de Vida</span>
                  <span class="value">${g.padraoVida}/100</span>
                </div>

                <div style="margin-top:0.45rem">
                  <div style="display:flex;justify-content:space-between;font-size:0.76rem">
                    <span>Satisfação</span><strong class="mono">${g.satisfacao.toFixed(0)}%</strong>
                  </div>
                  <div class="progress-track"><div class="progress-fill ${corSat}" style="width:${g.satisfacao}%"></div></div>
                </div>

                <div style="margin-top:0.45rem">
                  <div style="display:flex;justify-content:space-between;font-size:0.76rem">
                    <span>Radicalização</span><strong class="mono">${g.radicalizacao.toFixed(0)}%</strong>
                  </div>
                  <div class="progress-track"><div class="progress-fill ${corRad}" style="width:${g.radicalizacao}%"></div></div>
                </div>

                <div class="muted" style="font-size:0.75rem;margin-top:0.55rem">🎯 <em>${g.demanda}</em></div>
              </div>
            `;
          }).join("")}
        </div>
      </div>
    `;
  },

  // ===================================================================
  // ABA CONGRESSO NACIONAL & GABINETE MINISTERIAL
  // ===================================================================
  selecionarLeiUI(leiId) {
    this.leiSelecionada = leiId;
    window.AudioSys.tocarEfeito("clique");
    this.renderizarPolitica();
  },

  ajustarEmendasUI(val) {
    this.emendasLei = parseInt(val, 10) || 0;
    this.renderizarPolitica();
  },

  votarLeiUI() {
    const res = window.Motor.votarLei(this.leiSelecionada, this.emendasLei);
    window.AudioSys.tocarEfeito(res.sucesso ? "carimbo" : "alerta");
    this.notificar(res.msg, res.sucesso ? "ok" : "warn");
    if (res.sucesso) this.emendasLei = 0;
    window.Motor.salvar();
    this.renderizarTudo();
  },

  nomearMinistroUI(pastaId, candidatoId) {
    const res = window.Motor.nomearMinistro(pastaId, candidatoId);
    window.AudioSys.tocarEfeito(res.sucesso ? "carimbo" : "alerta");
    this.notificar(res.msg, res.sucesso ? "ok" : "warn");
    if (res.sucesso) {
      window.Motor.salvar();
      this.renderizarTudo();
    }
  },

  renderizarPolitica() {
    const painel = document.getElementById("painel-politica") || document.getElementById("tab-politica");
    if (!painel) return;
    const E = window.Estado;
    const D = window.DADOS_BRASIL;

    const sim = window.Motor.simularVotoLei(this.leiSelecionada, this.emendasLei);
    const jaAprovada = E.leisAtivas.includes(this.leiSelecionada);

    painel.innerHTML = `
      ${E.riscoCPI >= 35 ? `
        <div class="cpi-alert">
          <h4>⚠️ ALERTA DE INSTABILIDADE INSTITUCIONAL — Risco de CPI: ${E.riscoCPI}%</h4>
          <p class="muted">Baixa aprovação somada à perda de base no Congresso está alimentando pedidos de investigação parlamentar.</p>
        </div>
      ` : ""}

      <div class="capital-politico-box">
        <div>
          <span class="muted">Capital Político:</span> <strong>${E.capitalPolitico} CP</strong>
          <span class="muted" style="margin-left:1rem">Base Aliada Média:</span> <strong>${E.congressoApoio.toFixed(0)}%</strong>
          <span class="muted" style="margin-left:1rem">Desgaste:</span> <strong style="color:${E.desgastePolitico > 15 ? "#f87171" : "var(--br-yellow)"}">${E.desgastePolitico} pts</strong>
        </div>
        <span class="tag-pill info">513 Deputados • 81 Senadores</span>
      </div>

      <div class="grid-2">
        <div class="card">
          <h3>🏛️ Plenário & Votação Auditável</h3>
          <div class="form-group">
            <label>Projeto de Lei / Reforma em Pauta</label>
            <select onchange="UI.selecionarLeiUI(this.value)">
              ${D.leis.map(l => `
                <option value="${l.id}" ${l.id === this.leiSelecionada ? "selected" : ""}>
                  ${E.leisAtivas.includes(l.id) ? "✅ [SANCIONADA] " : ""}${l.nome} (${l.tipo} • ${l.custoCP} CP)
                </option>
              `).join("")}
            </select>
          </div>

          ${sim ? `
            <div class="sub-card" style="margin-bottom:0.8rem">
              <p class="muted" style="font-size:0.82rem;margin-bottom:0.5rem">${sim.lei.desc}</p>
              <label>Liberação de Emendas Parlamentares: <span class="val">${this.emendasLei} blocos (Custo: R$ ${(this.emendasLei * 1.5).toFixed(1)} bi)</span></label>
              <input type="range" min="0" max="15" step="1" value="${this.emendasLei}" oninput="UI.ajustarEmendasUI(this.value)">

              <div class="stat-row" style="margin-top:0.5rem">
                <span class="label">Placar Projetado (Quórum: ${(sim.quorum * 100).toFixed(0)}%)</span>
                <span class="value" style="color:${sim.aprovada ? "#4ee88a" : "#f87171"}">
                  ${sim.votosSim}/${sim.totalCadeiras} votos (${(sim.pctSim * 100).toFixed(1)}%)
                </span>
              </div>

              <div style="margin-top:0.6rem">
                ${jaAprovada
                  ? `<span class="tag-pill">Lei já sancionada e em vigor</span>`
                  : `<button class="btn-primary" style="width:100%" onclick="UI.votarLeiUI()">Pautar Votação no Plenário (${sim.lei.custoCP} CP)</button>`}
              </div>
            </div>

            <h4 style="font-size:0.82rem;color:var(--br-yellow);margin-bottom:0.4rem">AUDITORIA POR BANCADA PARLAMENTAR</h4>
            ${sim.detalhesBancadas.map(b => `
              <div class="vote-breakdown">
                <div style="display:flex;justify-content:space-between;align-items:center">
                  <strong>${b.nome} (${b.cadeiras} cadeiras)</strong>
                  <span class="tag-pill ${b.apoia ? "" : "danger"}">${b.apoia ? "VOTA SIM" : "VOTA NÃO"} (${b.scoreTotal >= 0 ? "+" : ""}${b.scoreTotal})</span>
                </div>
                <div class="muted" style="font-size:0.74rem;margin-top:0.25rem">
                  Ideologia: ${b.scoreIdeologia >= 0 ? "+" : ""}${b.scoreIdeologia} | Grupos: ${b.scoreGrupos >= 0 ? "+" : ""}${b.scoreGrupos} | Articulação: +${b.scoreArticulacao} | Ruas: ${b.scorePopular >= 0 ? "+" : ""}${b.scorePopular}
                </div>
              </div>
            `).join("")}
          ` : ""}
        </div>

        <div class="card">
          <h3>👔 Gabinete Ministerial (Competência vs. Votos)</h3>
          <p class="muted" style="margin-bottom:0.85rem">
            Trocar um ministro custa <strong>15 CP</strong>. Perfis técnicos entregam eficiência fiscal e obras mais baratas; perfis políticos garantem votos no Congresso, mas elevam o risco ético.
          </p>

          <div style="display:flex;flex-direction:column;gap:0.8rem">
            ${D.ministerios.map(pasta => {
              const atual = window.Motor.getMinistro(pasta.id);
              const opcoes = D.candidatosMinistros.filter(c => c.pasta === pasta.id);
              return `
                <div class="sub-card">
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.4rem">
                    <strong style="color:var(--br-yellow)">${pasta.nome}</strong>
                    <span class="uf-chip">${atual ? atual.perfil : ""}</span>
                  </div>
                  <select onchange="UI.nomearMinistroUI('${pasta.id}', this.value)">
                    ${opcoes.map(c => `
                      <option value="${c.id}" ${c.id === E.gabinete[pasta.id] ? "selected" : ""}>
                        ${c.nome} — Comp: ${c.competencia} | Votos: +${c.votosBonus} | Risco: ${c.riscoEscandalo}%
                      </option>
                    `).join("")}
                  </select>
                  ${atual ? `<p class="muted" style="font-size:0.78rem;margin-top:0.4rem">${atual.desc}</p>` : ""}
                </div>
              `;
            }).join("")}
          </div>
        </div>
      </div>
    `;
  },

  // ===================================================================
  // ABA DEFESA NACIONAL, DOUTRINAS & TEATROS (HOI4)
  // ===================================================================
  mudarDoutrinaUI(id) {
    const res = window.Motor.mudarDoutrina(id);
    window.AudioSys.tocarEfeito(res.sucesso ? "carimbo" : "alerta");
    this.notificar(res.msg, res.sucesso ? "ok" : "warn");
    if (res.sucesso) { window.Motor.salvar(); this.renderizarTudo(); }
  },

  mudarPosturaUI(teatroId, postura) {
    const res = window.Motor.mudarPosturaTeatro(teatroId, postura);
    window.AudioSys.tocarEfeito("clique");
    this.notificar(res.msg, "ok");
    window.Motor.salvar();
    this.renderizarDefesa();
  },

  reaparelharUI() {
    const res = window.Motor.reaparelharForcas();
    window.AudioSys.tocarEfeito(res.sucesso ? "carimbo" : "alerta");
    this.notificar(res.msg, res.sucesso ? "ok" : "warn");
    if (res.sucesso) { window.Motor.salvar(); this.renderizarTudo(); }
  },

  renderizarDefesa() {
    const painel = document.getElementById("painel-defesa") || document.getElementById("tab-defesa");
    if (!painel) return;
    const E = window.Estado;
    const def = E.defesa;
    if (!def) return;

    painel.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header-row">
            <h3>🛡️ Estado-Maior & Prontidão Bélica</h3>
            <button class="btn-primary btn-sm" onclick="UI.reaparelharUI()">Reaparelhar Estoques (R$ 20 bi)</button>
          </div>

          <div class="sub-card" style="margin-bottom:0.9rem">
            <div class="stat-row"><span class="label">Prontidão Operacional Geral</span><span class="value">${def.prontidaoGeral.toFixed(0)}%</span></div>
            <div style="margin-top:0.5rem">
              <div style="display:flex;justify-content:space-between;font-size:0.78rem"><span>Estoque de Munição</span><strong class="mono">${def.estoqueMunicao.toFixed(0)}%</strong></div>
              <div class="progress-track"><div class="progress-fill ${def.estoqueMunicao < 40 ? "is-danger" : ""}" style="width:${def.estoqueMunicao}%"></div></div>
            </div>
            <div style="margin-top:0.5rem">
              <div style="display:flex;justify-content:space-between;font-size:0.78rem"><span>Reserva de Combustível</span><strong class="mono">${def.estoqueCombustivel.toFixed(0)}%</strong></div>
              <div class="progress-track"><div class="progress-fill ${def.estoqueCombustivel < 40 ? "is-danger" : "is-info"}" style="width:${def.estoqueCombustivel}%"></div></div>
            </div>
          </div>

          <div class="grid-3" style="margin-bottom:0.9rem">
            ${def.forcas.map(f => `
              <div class="sub-card">
                <strong style="font-size:0.86rem">${f.nome}</strong>
                <div class="muted" style="font-size:0.76rem">Efetivo: ${f.efetivo}</div>
                <div class="stat-row" style="margin-top:0.3rem"><span class="label">Prontidão</span><span class="value">${f.prontidao}%</span></div>
              </div>
            `).join("")}
          </div>

          <h4 style="font-size:0.84rem;color:var(--br-yellow);margin-bottom:0.45rem">DOUTRINA MILITAR ATIVA (TROCA: 15 CP)</h4>
          <div style="display:flex;flex-direction:column;gap:0.55rem">
            ${def.doutrinas.map(d => {
              const ativa = def.doutrinaAtiva === d.id;
              return `
                <div class="sub-card" style="border-left:4px solid ${ativa ? "var(--br-green)" : "var(--border)"}">
                  <div style="display:flex;justify-content:space-between;align-items:center">
                    <strong>${d.nome}</strong>
                    ${ativa ? `<span class="tag-pill">Em Vigor</span>` : `<button class="btn-secondary btn-sm" onclick="UI.mudarDoutrinaUI('${d.id}')">Adotar (15 CP)</button>`}
                  </div>
                  <p class="muted" style="font-size:0.78rem;margin-top:0.25rem">${d.desc}</p>
                </div>
              `;
            }).join("")}
          </div>
        </div>

        <div class="card">
          <h3>🧭 Teatros de Operações & Diretrizes Territoriais</h3>
          <p class="muted" style="margin-bottom:0.85rem">Ajuste a postura operacional das Forças Armadas em cada zona estratégica do território nacional.</p>
          <div style="display:flex;flex-direction:column;gap:0.75rem">
            ${def.teatros.map(t => `
              <div class="sub-card">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.4rem">
                  <strong>${t.nome}</strong>
                  <span class="tag-pill ${t.tensao > 40 ? "warn" : "info"}">Tensão: ${t.tensao}%</span>
                </div>
                <select onchange="UI.mudarPosturaUI('${t.id}', this.value)">
                  ${["Patrulha de Fronteira", "Escolta Marítima", "Vigilância Padrão", "Apoio Inteligência", "Prontidão Máxima"].map(p => `
                    <option value="${p}" ${t.postura === p ? "selected" : ""}>Diretriz: ${p}</option>
                  `).join("")}
                </select>
              </div>
            `).join("")}
          </div>
        </div>
      </div>
    `;
  },

  // ===================================================================
  // ABA DIPLOMACIA & INTELIGÊNCIA (ITAMARATY + ABIN)
  // ===================================================================
  melhorarRelacaoUI(id) {
    const res = window.Motor.melhorarRelacao(id);
    window.AudioSys.tocarEfeito(res.sucesso ? "carimbo" : "alerta");
    this.notificar(res.msg, res.sucesso ? "ok" : "warn");
    if (res.sucesso) { window.Motor.salvar(); this.renderizarTudo(); }
  },

  acordoComercialUI(id) {
    const res = window.Motor.fazerAcordoComercial(id);
    window.AudioSys.tocarEfeito(res.sucesso ? "carimbo" : "alerta");
    this.notificar(res.msg, res.sucesso ? "ok" : "warn");
    if (res.sucesso) { window.Motor.salvar(); this.renderizarTudo(); }
  },

  iniciarAbinUI(id) {
    const res = window.Motor.iniciarOperacaoAbin(id);
    window.AudioSys.tocarEfeito(res.sucesso ? "carimbo" : "alerta");
    this.notificar(res.msg, res.sucesso ? "ok" : "warn");
    if (res.sucesso) { window.Motor.salvar(); this.renderizarTudo(); }
  },

  renderizarDiplomacia() {
    const painel = document.getElementById("painel-diplomacia") || document.getElementById("tab-diplomacia");
    if (!painel) return;
    const E = window.Estado;
    const D = window.DADOS_BRASIL;

    painel.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <h3>🌐 Itamaraty & Relações Comerciais</h3>
          <div style="display:flex;flex-direction:column;gap:0.75rem">
            ${E.paises.map(p => `
              <div class="sub-card">
                <div style="display:flex;justify-content:space-between;align-items:center">
                  <strong>${p.nome}</strong>
                  <span class="uf-chip">Saldo: ${p.saldoComercial}</span>
                </div>
                <div class="muted" style="font-size:0.76rem;margin:0.25rem 0">Pauta crítica: ${p.dependencia}</div>
                <div style="margin:0.4rem 0">
                  <div style="display:flex;justify-content:space-between;font-size:0.76rem"><span>Relações Diplomáticas</span><strong class="mono">${p.relacao}/100</strong></div>
                  <div class="progress-track"><div class="progress-fill ${p.relacao < 45 ? "is-danger" : ""}" style="width:${p.relacao}%"></div></div>
                </div>
                <div style="display:flex;gap:0.45rem;margin-top:0.55rem;flex-wrap:wrap">
                  <button class="btn-secondary btn-sm" onclick="UI.melhorarRelacaoUI('${p.id}')">🤝 Cúpula (+10 Rel • 15 CP)</button>
                  <button class="btn-primary btn-sm" onclick="UI.acordoComercialUI('${p.id}')" ${p.relacao < 60 ? "disabled" : ""}>🚢 Acordo Comercial (Rel ≥ 60)</button>
                </div>
              </div>
            `).join("")}
          </div>
        </div>

        <div class="card">
          <h3>🕵️ Agência Brasileira de Inteligência (ABIN)</h3>
          <p class="muted" style="margin-bottom:0.85rem">Operações estratégicas de proteção de fronteiras, infraestrutura crítica e contraespionagem.</p>
          <div style="display:flex;flex-direction:column;gap:0.75rem">
            ${D.operacoesAbin.map(op => {
              const ativa = (E.operacoesAtivasAbin || []).find(x => x.id === op.id);
              return `
                <div class="sub-card" style="border-left:4px solid ${ativa ? "var(--br-yellow)" : "var(--border)"}">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:0.4rem">
                    <strong>${op.nome}</strong>
                    ${ativa
                      ? `<span class="tag-pill warn">Ativa (${ativa.restantes}m)</span>`
                      : `<button class="btn-primary btn-sm" onclick="UI.iniciarAbinUI('${op.id}')">Autorizar (R$${op.custoCaixa}bi • ${op.custoCP}CP)</button>`}
                  </div>
                  <p class="muted" style="font-size:0.78rem;margin-top:0.3rem">${op.desc}</p>
                </div>
              `;
            }).join("")}
          </div>
        </div>
      </div>
    `;
  },

  // ===================================================================
  // DIÁRIO OFICIAL (LOGS) & MODAL DE CRISES
  // ===================================================================
  renderizarLogs() {
    const painel = document.getElementById("painel-logs") || document.getElementById("tab-logs");
    if (!painel) return;
    const logs = window.Estado.logs || [];
    painel.innerHTML = `
      <div class="card">
        <h3>📰 Diário Oficial & Registro de Decisões</h3>
        <ul class="log-list">
          ${logs.slice(0, 40).map(item => `<li>${item}</li>`).join("")}
        </ul>
      </div>
    `;
  },

  verificarModalEvento() {
    const modal = document.getElementById("modal-evento");
    if (!modal) return;
    const eventos = window.Estado.eventosAtivos || [];
    if (eventos.length === 0) {
      modal.style.display = "none";
      return;
    }

    const ev = eventos[0];
    modal.style.display = "flex";
    modal.innerHTML = `
      <div class="evento-card">
        <span class="tag-pill warn" style="margin-bottom:0.5rem">⚡ CRISE NACIONAL EM ANDAMENTO</span>
        <h2>${ev.titulo}</h2>
        <p>${ev.desc}</p>
        <div>
          ${ev.opcoes.map((op, idx) => `
            <button class="btn-primary" onclick="UI.responderEventoUI(${idx})">➤ ${op.texto}</button>
          `).join("")}
        </div>
      </div>
    `;
  },

  responderEventoUI(idx) {
    window.Motor.resolverEvento(idx);
    window.AudioSys.tocarEfeito("carimbo");
    window.Motor.salvar();
    this.renderizarTudo();
  }
});

// =====================================================================
// INICIALIZAÇÃO AUTOMÁTICA DA PÁGINA
// =====================================================================
window.addEventListener("DOMContentLoaded", () => {
  const sEcon = document.getElementById("slider-econ");
  const lEcon = document.getElementById("label-econ");
  if (sEcon && lEcon) {
    sEcon.addEventListener("input", () => {
      const v = parseFloat(sEcon.value);
      lEcon.textContent = v < -0.5 ? `Desenvolvimentista (${v})` : (v > 0.5 ? `Liberal de Mercado (+${v})` : `Centro Pragmático (${v})`);
    });
  }

  const sSoc = document.getElementById("slider-soc");
  const lSoc = document.getElementById("label-soc");
  if (sSoc && lSoc) {
    sSoc.addEventListener("input", () => {
      const v = parseFloat(sSoc.value);
      lSoc.textContent = v < -0.5 ? `Progressista (${v})` : (v > 0.5 ? `Conservador (+${v})` : `Moderado (${v})`);
    });
  }

  const filtroSelect = document.getElementById("filtro-mapa");
  if (filtroSelect) {
    filtroSelect.addEventListener("change", (e) => window.UI.mudarFiltroMapa(e.target.value));
  }

  document.addEventListener("click", (e) => {
    const pop = document.getElementById("telemetry-popover");
    if (pop && pop.style.display === "block" && !pop.contains(e.target) && !e.target.closest(".kpi-inspect")) {
      window.UI.fecharCausal();
    }
  });
});
