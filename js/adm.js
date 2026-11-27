// ============================================================================
// MÓDULO ADMINISTRATIVO (ADM) - LÓGICA COMPLETA (RESPONSIVO CELULAR E PC)
// Inclui Relatório Analítico Completo em PDF Formato Paisagem + Excel (.xlsx)
// ============================================================================

document.addEventListener("DOMContentLoaded", async () => {
  const loginView = document.getElementById("adm-login-view");
  const appView = document.getElementById("adm-app-view");
  const formLogin = document.getElementById("form-adm-login");
  const loginError = document.getElementById("adm-login-error");
  const admUserName = document.getElementById("adm-user-name");
  const badgeCloudStatus = document.getElementById("badge-cloud-status");

  let backup30dRealizado = false;

  const connStatus = await window.DB.initDatabase();
  atualizarStatusNuvem(connStatus.connected);

  function atualizarStatusNuvem(connected) {
    if (window.DB.isSandbox && window.DB.isSandbox()) {
      badgeCloudStatus.textContent = "Modo Local Isolado (Teste Seguro)";
      badgeCloudStatus.className = "cloud-badge local";
      badgeCloudStatus.style.background = "#b45309";
      badgeCloudStatus.style.color = "#fef3c7";
      return;
    }
    if (connected || window.DB.isCloud()) {
      badgeCloudStatus.textContent = "Supabase Online (Sincronizado)";
      badgeCloudStatus.className = "cloud-badge online";
    } else {
      badgeCloudStatus.textContent = "Armazenamento Local (Pronto p/ Nuvem)";
      badgeCloudStatus.className = "cloud-badge local";
    }
  }

  function formatMoeda(valor) {
    return Number(valor || 0).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL"
    });
  }

  function formatDataBR(isoDate) {
    if (!isoDate) return "-";
    const parts = String(isoDate).slice(0, 10).split("-");
    if (parts.length !== 3) return isoDate;
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }

  function formatDataHoraBR(isoStr) {
    if (!isoStr) return "-";
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return isoStr;
    return d.toLocaleString("pt-BR");
  }

  function obterDocumentoColaborador(colaboradorId, colaboradorNome) {
    const store = window.DB.loadLocalStore();
    let c = store.colaboradores.find(x => x.id === colaboradorId && x.documento);
    if (!c && colaboradorNome) {
      const nomeAlvo = String(colaboradorNome || "").trim().toLowerCase();
      c = store.colaboradores.find(
        x => String(x.nome || "").trim().toLowerCase() === nomeAlvo && x.documento
      );
    }
    if (!c) {
      c = store.colaboradores.find(x => x.id === colaboradorId);
    }
    return (c && c.documento) ? c.documento : "-";
  }

  // ==========================================================================
  // SESSÃO E NAVEGAÇÃO DE ABAS
  // ==========================================================================
  function verificarSessaoAdm() {
    const sessao = window.DB.getSessao("ADM");
    if (!sessao) {
      loginView.classList.remove("hidden");
      appView.classList.add("hidden");
    } else {
      loginView.classList.add("hidden");
      appView.classList.remove("hidden");
      admUserName.textContent = `${sessao.nome} (${sessao.login})`;
      carregarTudoAdm();
    }
  }

  formLogin.addEventListener("submit", async (e) => {
    e.preventDefault();
    loginError.classList.add("hidden");
    const login = document.getElementById("adm-user").value;
    const senha = document.getElementById("adm-pass").value;

    const res = await window.DB.loginUsuario(login, senha, "ADM");
    if (!res.ok) {
      loginError.textContent = res.message;
      loginError.classList.remove("hidden");
      return;
    }
    formLogin.reset();
    verificarSessaoAdm();
  });

  document.getElementById("btn-adm-logout").addEventListener("click", () => {
    window.DB.logout("ADM");
    verificarSessaoAdm();
  });

  const btnSyncNow = document.getElementById("btn-sync-now");
  btnSyncNow.addEventListener("click", async () => {
    const textoOriginal = "Atualizar";
    try {
      btnSyncNow.disabled = true;
      btnSyncNow.textContent = "Atualizando...";
      if (window.DB.isCloud() || (window.DB.isSandbox && window.DB.isSandbox())) {
        await window.DB.pullAllFromCloud();
      }
      carregarTudoAdm();
      const hora = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
      btnSyncNow.textContent = `Atualizado (${hora})`;
      btnSyncNow.style.background = "#15803d";
      btnSyncNow.style.borderColor = "#15803d";
    } catch (err) {
      btnSyncNow.textContent = "Erro ao atualizar";
      btnSyncNow.style.background = "#b91c1c";
    } finally {
      btnSyncNow.disabled = false;
      setTimeout(() => {
        btnSyncNow.textContent = textoOriginal;
        btnSyncNow.style.background = "#1e293b";
        btnSyncNow.style.borderColor = "#475569";
      }, 2500);
    }
  });

  // Atualiza automaticamente ao voltar para a aba do navegador
  window.addEventListener("focus", async () => {
    if (!window.DB.getSessao("ADM")) return;
    if (window.DB.isCloud() || (window.DB.isSandbox && window.DB.isSandbox())) {
      await window.DB.pullAllFromCloud();
      carregarTudoAdm();
    }
  });

  document.querySelectorAll(".adm-tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".adm-tab-btn").forEach(b => b.classList.remove("active"));
      document.querySelectorAll(".adm-tab-pane").forEach(p => p.classList.add("hidden"));
      btn.classList.add("active");
      const target = document.getElementById(btn.dataset.tab);
      if (target) target.classList.remove("hidden");
      carregarTudoAdm();
    });
  });

  document.querySelectorAll(".cad-subtab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".cad-subtab-btn").forEach(b => {
        b.classList.remove("btn-primary");
        b.classList.add("btn-outline");
      });
      document.querySelectorAll(".cad-subpane").forEach(p => p.classList.add("hidden"));
      btn.classList.remove("btn-outline");
      btn.classList.add("btn-primary");
      const pane = document.getElementById(btn.dataset.subtab);
      if (pane) pane.classList.remove("hidden");
    });
  });

  document.querySelectorAll(".forn-subtab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".forn-subtab-btn").forEach(b => {
        b.classList.remove("btn-success");
        b.classList.add("btn-outline");
      });
      document.querySelectorAll(".forn-subpane").forEach(p => p.classList.add("hidden"));
      btn.classList.remove("btn-outline");
      btn.classList.add("btn-success");
      const pane = document.getElementById(btn.dataset.fornSubtab);
      if (pane) pane.classList.remove("hidden");
      renderAbaFornecedores();
    });
  });

  function carregarTudoAdm() {
    popularSelectsDeFiltrosECadastros();
    renderAbaLancamentos();
    renderAbaFechamentos();
    renderAbaRecibos();
    renderAbaRelatorios();
    renderAbaCadastros();
    renderAbaArmazenamento();
    renderAbaFornecedores();
  }

  function popularSelectsDeFiltrosECadastros() {
    const store = window.DB.loadLocalStore();

    const opcoesEmpresas = `<option value="">Todas as empresas</option>` +
      store.empresas.map(e => `<option value="${e.id}">${e.nome}</option>`).join("");
    const opcoesColabs = `<option value="">Todos os colaboradores</option>` +
      store.colaboradores.map(c => `<option value="${c.id}">${c.nome} (${c.cargo_nome})</option>`).join("");

    ["filtro-empresa", "fech-empresa", "rec-empresa", "rel-empresa", "forn-filtro-empresa", "rec-forn-empresa", "rel-forn-empresa", "cmp-filtro-empresa"].forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      const val = el.value;
      el.innerHTML = opcoesEmpresas;
      el.value = val;
    });

    const opcoesFornecedores = `<option value="">Todos os fornecedores</option>` +
      (store.fornecedores || []).map(f => `<option value="${f.id}">${f.nome}</option>`).join("");
    ["forn-filtro-fornecedor", "rec-forn-fornecedor", "rel-forn-fornecedor"].forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      const val = el.value;
      el.innerHTML = opcoesFornecedores;
      el.value = val;
    });

    ["filtro-colaborador", "rec-colaborador", "rel-colaborador"].forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      const val = el.value;
      el.innerHTML = opcoesColabs;
      el.value = val;
    });

    const valEmp = document.getElementById("val-empresa");
    if (valEmp) {
      const curr = valEmp.value;
      valEmp.innerHTML = `<option value="">Selecione a empresa...</option>` +
        store.empresas.filter(e => e.ativo !== false).map(e => `<option value="${e.id}">${e.nome}</option>`).join("");
      valEmp.value = curr;
    }

    const opcoesCargos = `<option value="">Selecione o cargo...</option>` +
      store.cargos.filter(c => c.ativo !== false).map(c => `<option value="${c.id}">${c.nome}</option>`).join("");

    ["val-cargo", "col-cargo"].forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      const curr = el.value;
      el.innerHTML = opcoesCargos;
      el.value = curr;
    });

    document.getElementById("edit-lnc-colaborador").innerHTML =
      store.colaboradores.map(c => `<option value="${c.id}">${c.nome} (${c.cargo_nome})</option>`).join("");
    document.getElementById("edit-lnc-empresa").innerHTML =
      store.empresas.map(e => `<option value="${e.id}">${e.nome}</option>`).join("");
    const editCmpEmp = document.getElementById("edit-cmp-empresa");
    if (editCmpEmp) {
      editCmpEmp.innerHTML = store.empresas.map(e => `<option value="${e.id}">${e.nome}</option>`).join("");
    }
  }

  // ==========================================================================
  // ABA 1: CONSULTAR E GERENCIAR LANÇAMENTOS
  // ==========================================================================
  function obterLancamentosFiltradosAba1() {
    const store = window.DB.loadLocalStore();
    const dtIni = document.getElementById("filtro-data-ini").value;
    const dtFim = document.getElementById("filtro-data-fim").value;
    const empId = document.getElementById("filtro-empresa").value;
    const colId = document.getElementById("filtro-colaborador").value;
    const stPag = document.getElementById("filtro-pagamento").value;
    const stSit = document.getElementById("filtro-situacao").value;

    return store.lancamentos
      .filter(l => {
        if (dtIni && l.data_trabalho < dtIni) return false;
        if (dtFim && l.data_trabalho > dtFim) return false;
        if (empId && l.empresa_id !== empId) return false;
        if (colId && l.colaborador_id !== colId) return false;
        if (stPag !== "TODOS" && l.status_pagamento !== stPag) return false;
        if (stSit !== "TODOS" && l.status_lancamento !== stSit) return false;
        return true;
      })
      .sort((a, b) => (b.data_trabalho || "").localeCompare(a.data_trabalho || ""));
  }

  function renderAbaLancamentos() {
    const lista = obterLancamentosFiltradosAba1();
    const ativos = lista.filter(l => l.status_lancamento === "ATIVO");
    const pendentes = ativos.filter(l => l.status_pagamento === "PENDENTE");
    const pagos = ativos.filter(l => l.status_pagamento === "PAGO");

    const somaGeral = ativos.reduce((acc, l) => acc + Number(l.valor || 0), 0);
    const somaPend = pendentes.reduce((acc, l) => acc + Number(l.valor || 0), 0);
    const somaPago = pagos.reduce((acc, l) => acc + Number(l.valor || 0), 0);

    document.getElementById("kpi-total-geral").textContent = formatMoeda(somaGeral);
    document.getElementById("kpi-qtd-geral").textContent = `${ativos.length} serviços ativos`;
    document.getElementById("kpi-total-pendente").textContent = formatMoeda(somaPend);
    document.getElementById("kpi-qtd-pendente").textContent = `${pendentes.length} pendentes`;
    document.getElementById("kpi-total-pago").textContent = formatMoeda(somaPago);
    document.getElementById("kpi-qtd-pago").textContent = `${pagos.length} pagos`;

    const tbody = document.getElementById("tbody-lancamentos");
    if (lista.length === 0) {
      tbody.innerHTML = `<tr><td colspan="10" style="text-align:center; padding:24px; color:#64748b;">Nenhum lançamento encontrado para os filtros selecionados.</td></tr>`;
      return;
    }

    tbody.innerHTML = lista.map(l => {
      const cancelado = l.status_lancamento === "CANCELADO";
      const pago = l.status_pagamento === "PAGO";
      const nomeSolicitante = l.lancado_por_nome || l.solicitante_nome || "-";
      const docColab = obterDocumentoColaborador(l.colaborador_id, l.colaborador_nome);
      return `
        <tr style="${cancelado ? "opacity:0.6; background:#fef2f2;" : ""}">
          <td data-label="Data"><strong>${formatDataBR(l.data_trabalho)}</strong></td>
          <td data-label="Colaborador">
            <div>
              <strong>${l.colaborador_nome}</strong>
              <div style="font-size:0.76rem; color:#64748b;">${l.cargo_nome || "-"} | Doc: ${docColab}</div>
            </div>
          </td>
          <td data-label="Empresa">${l.empresa_nome}</td>
          <td data-label="Turno">${l.turno}</td>
          <td data-label="Motivo">${l.motivo}</td>
          <td data-label="Solicitante">
            <div>
              <strong>${nomeSolicitante}</strong>
              <div style="font-size:0.74rem; color:#64748b;">${formatDataHoraBR(l.criado_em)}</div>
            </div>
          </td>
          <td data-label="Valor">
            <div>
              <strong>${formatMoeda(l.valor)}</strong>
              ${l.valor_alterado_manual ? `<div style="font-size:0.7rem; color:#b45309;">Manual (Tab: ${formatMoeda(l.valor_tabela)})</div>` : ""}
            </div>
          </td>
          <td data-label="Pagamento">
            <div>
              <span class="status-pill ${pago ? "pago" : "pendente"}">${l.status_pagamento}</span>
              ${l.data_pagamento ? `<div style="font-size:0.7rem; color:#64748b;">${formatDataBR(l.data_pagamento)}</div>` : ""}
            </div>
          </td>
          <td data-label="Situação">
            <span class="status-pill ${cancelado ? "cancelado" : "ativo"}">${l.status_lancamento}</span>
          </td>
          <td data-label="Ações">
            <div style="display:flex; gap:5px; flex-wrap:wrap; justify-content:flex-end;">
              ${!cancelado ? `
                <button type="button" class="btn btn-sm ${pago ? "btn-outline" : "btn-success"}" data-action="toggle-pag" data-id="${l.id}">
                  ${pago ? "Voltar Pendente" : "Marcar Pago"}
                </button>
                <button type="button" class="btn btn-sm btn-outline" data-action="editar" data-id="${l.id}">Editar</button>
                <button type="button" class="btn btn-sm btn-danger" data-action="cancelar" data-id="${l.id}">Cancelar</button>
              ` : `
                <button type="button" class="btn btn-sm btn-outline" data-action="reativar" data-id="${l.id}">Reativar</button>
              `}
              <button type="button" class="btn btn-sm btn-outline" data-action="historico" data-id="${l.id}">
                Histórico (${Array.isArray(l.historico) ? l.historico.length : 1})
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join("");
  }

  ["filtro-data-ini", "filtro-data-fim", "filtro-empresa", "filtro-colaborador", "filtro-pagamento", "filtro-situacao"].forEach(id => {
    document.getElementById(id).addEventListener("change", renderAbaLancamentos);
  });

  document.getElementById("tbody-lancamentos").addEventListener("click", async (e) => {
    const btn = e.target.closest("button[data-action]");
    if (!btn) return;
    const id = btn.dataset.id;
    const action = btn.dataset.action;
    const sessao = window.DB.getSessao("ADM");
    const store = window.DB.loadLocalStore();
    const item = store.lancamentos.find(l => l.id === id);
    if (!item) return;

    if (action === "toggle-pag") {
      const novoSt = item.status_pagamento === "PAGO" ? "PENDENTE" : "PAGO";
      await window.DB.alterarStatusPagamento([id], novoSt, "", sessao);
      carregarTudoAdm();
    } else if (action === "editar") {
      abrirModalEditar(item);
    } else if (action === "cancelar") {
      const motivo = prompt("Informe o motivo do cancelamento (ficará registrado no histórico):", "Lançamento duplicado ou cancelado");
      if (motivo === null) return;
      await window.DB.alterarStatusLancamento(id, "CANCELADO", motivo, sessao);
      carregarTudoAdm();
    } else if (action === "reativar") {
      await window.DB.alterarStatusLancamento(id, "ATIVO", "Reativado pelo Administrador", sessao);
      carregarTudoAdm();
    } else if (action === "historico") {
      abrirModalHistorico(item);
    }
  });

  document.getElementById("btn-quitar-selecionados").addEventListener("click", async () => {
    const pendentes = obterLancamentosFiltradosAba1().filter(
      l => l.status_lancamento === "ATIVO" && l.status_pagamento === "PENDENTE"
    );
    if (pendentes.length === 0) {
      alert("Não há lançamentos pendentes na lista filtrada atual.");
      return;
    }
    if (!confirm(`Deseja marcar todos os ${pendentes.length} lançamentos pendentes filtrados como PAGO?`)) return;
    const sessao = window.DB.getSessao("ADM");
    await window.DB.alterarStatusPagamento(pendentes.map(p => p.id), "PAGO", "Quitação em Lote", sessao);
    carregarTudoAdm();
  });

  document.getElementById("btn-export-lancamentos-xlsx").addEventListener("click", () => {
    const lista = obterLancamentosFiltradosAba1();
    exportarParaExcel(
      lista.map(l => ({
        Data: formatDataBR(l.data_trabalho),
        Colaborador: l.colaborador_nome,
        Documento: obterDocumentoColaborador(l.colaborador_id, l.colaborador_nome),
        Cargo: l.cargo_nome,
        Empresa: l.empresa_nome,
        Turno: l.turno,
        Motivo: l.motivo,
        "Solicitante / Lançado Por": l.lancado_por_nome || l.solicitante_nome,
        "Valor (R$)": Number(l.valor),
        "Status Pagamento": l.status_pagamento,
        "Data Pagamento": l.data_pagamento ? formatDataBR(l.data_pagamento) : "-",
        "Situação": l.status_lancamento
      })),
      "Lancamentos_Filtrados",
      "lancamentos_servicos_extras.xlsx"
    );
  });

  // Modal de Edição e Histórico
  const modalEditar = document.getElementById("modal-editar-lancamento");
  const modalHistorico = document.getElementById("modal-historico");

  function abrirModalEditar(l) {
    document.getElementById("edit-lnc-id").value = l.id;
    document.getElementById("edit-lnc-colaborador").value = l.colaborador_id;
    document.getElementById("edit-lnc-empresa").value = l.empresa_id;
    document.getElementById("edit-lnc-data").value = l.data_trabalho;
    document.getElementById("edit-lnc-turno").value = l.turno;
    document.getElementById("edit-lnc-valor").value = Number(l.valor).toFixed(2);
    document.getElementById("edit-lnc-motivo").value = l.motivo;
    document.getElementById("edit-lnc-conservar").checked = Boolean(l.conservar_legal);
    document.getElementById("edit-lnc-justificativa").value = "";
    modalEditar.classList.remove("hidden");
  }

  document.getElementById("btn-fechar-modal-editar").addEventListener("click", () => {
    modalEditar.classList.add("hidden");
  });

  document.getElementById("form-editar-lancamento").addEventListener("submit", async (e) => {
    e.preventDefault();
    const sessao = window.DB.getSessao("ADM");
    const id = document.getElementById("edit-lnc-id").value;
    await window.DB.editarLancamento(
      id,
      {
        colaborador_id: document.getElementById("edit-lnc-colaborador").value,
        empresa_id: document.getElementById("edit-lnc-empresa").value,
        data_trabalho: document.getElementById("edit-lnc-data").value,
        turno: document.getElementById("edit-lnc-turno").value,
        valor: parseFloat(document.getElementById("edit-lnc-valor").value),
        motivo: document.getElementById("edit-lnc-motivo").value,
        conservar_legal: document.getElementById("edit-lnc-conservar").checked
      },
      document.getElementById("edit-lnc-justificativa").value,
      sessao
    );
    modalEditar.classList.add("hidden");
    carregarTudoAdm();
  });

  function abrirModalHistorico(l) {
    const hist = Array.isArray(l.historico) ? l.historico : [];
    const container = document.getElementById("conteudo-historico");
    container.innerHTML = hist.map(h => `
      <div style="padding:10px 12px; border:1px solid #e2e8f0; border-radius:8px; background:#f8fafc;">
        <div style="display:flex; justify-content:space-between; font-size:0.8rem; color:#475569;">
          <strong>${h.acao}</strong>
          <span>${formatDataHoraBR(h.data)}</span>
        </div>
        <div style="font-size:0.85rem; margin-top:4px;"><strong>Usuário:</strong> ${h.usuario}</div>
        <div style="font-size:0.85rem; color:#0f172a; margin-top:2px;">${h.detalhes}</div>
      </div>
    `).join("");
    modalHistorico.classList.remove("hidden");
  }

  document.getElementById("btn-fechar-modal-historico").addEventListener("click", () => {
    modalHistorico.classList.add("hidden");
  });

  // ==========================================================================
  // ABA 2: FECHAMENTOS (SEMANAL, QUINZENAL, MENSAL) E VALORES ACUMULADOS
  // ==========================================================================
  document.querySelectorAll("[data-periodo]").forEach(btn => {
    btn.addEventListener("click", () => {
      const hoje = new Date();
      const yyyy = hoje.getFullYear();
      const mm = String(hoje.getMonth() + 1).padStart(2, "0");
      const ultimoDiaMes = new Date(yyyy, hoje.getMonth() + 1, 0).getDate();
      const tipo = btn.dataset.periodo;

      const inpIni = document.getElementById("fech-data-ini");
      const inpFim = document.getElementById("fech-data-fim");
      const inpRef = document.getElementById("fech-referencia");

      if (tipo === "SEMANA_ATUAL") {
        const diaSemana = hoje.getDay();
        const diffSeg = hoje.getDate() - diaSemana + (diaSemana === 0 ? -6 : 1);
        const seg = new Date(hoje.setDate(diffSeg));
        const dom = new Date(seg);
        dom.setDate(seg.getDate() + 6);
        inpIni.value = seg.toISOString().slice(0, 10);
        inpFim.value = dom.toISOString().slice(0, 10);
        inpRef.value = `Fechamento Semanal (${formatDataBR(inpIni.value)} a ${formatDataBR(inpFim.value)})`;
      } else if (tipo === "QUINZENA_1") {
        inpIni.value = `${yyyy}-${mm}-01`;
        inpFim.value = `${yyyy}-${mm}-15`;
        inpRef.value = `1ª Quinzena ${mm}/${yyyy}`;
      } else if (tipo === "QUINZENA_2") {
        inpIni.value = `${yyyy}-${mm}-16`;
        inpFim.value = `${yyyy}-${mm}-${String(ultimoDiaMes).padStart(2, "0")}`;
        inpRef.value = `2ª Quinzena ${mm}/${yyyy}`;
      } else if (tipo === "MES_ATUAL") {
        inpIni.value = `${yyyy}-${mm}-01`;
        inpFim.value = `${yyyy}-${mm}-${String(ultimoDiaMes).padStart(2, "0")}`;
        inpRef.value = `Fechamento Mensal ${mm}/${yyyy}`;
      } else {
        inpIni.value = "";
        inpFim.value = "";
        inpRef.value = "Fechamento Geral";
      }
      renderAbaFechamentos();
    });
  });

  ["fech-data-ini", "fech-data-fim", "fech-empresa"].forEach(id => {
    document.getElementById(id).addEventListener("change", renderAbaFechamentos);
  });

  function renderAbaFechamentos() {
    const store = window.DB.loadLocalStore();
    const dtIni = document.getElementById("fech-data-ini").value;
    const dtFim = document.getElementById("fech-data-fim").value;
    const empId = document.getElementById("fech-empresa").value;

    const ativos = store.lancamentos.filter(l => {
      if (l.status_lancamento !== "ATIVO") return false;
      if (dtIni && l.data_trabalho < dtIni) return false;
      if (dtFim && l.data_trabalho > dtFim) return false;
      if (empId && l.empresa_id !== empId) return false;
      return true;
    });

    const mapColab = new Map();
    for (const l of ativos) {
      if (!mapColab.has(l.colaborador_id)) {
        mapColab.set(l.colaborador_id, {
          id: l.colaborador_id,
          nome: l.colaborador_nome,
          cargo: l.cargo_nome,
          doc: obterDocumentoColaborador(l.colaborador_id, l.colaborador_nome),
          qtd: 0,
          pendente: 0,
          pago: 0,
          total: 0,
          idsPendentes: [],
          idsPagos: []
        });
      }
      const g = mapColab.get(l.colaborador_id);
      const v = Number(l.valor || 0);
      g.qtd += 1;
      g.total += v;
      if (l.status_pagamento === "PAGO") {
        g.pago += v;
        g.idsPagos.push(l.id);
      } else {
        g.pendente += v;
        g.idsPendentes.push(l.id);
      }
    }

    const tbodyCol = document.getElementById("tbody-acumulado-colaborador");
    const arrColab = Array.from(mapColab.values()).sort((a, b) => b.total - a.total);
    tbodyCol.innerHTML = arrColab.length === 0
      ? `<tr><td colspan="7" style="text-align:center; padding:18px; color:#64748b;">Sem lançamentos ativos no período selecionado.</td></tr>`
      : arrColab.map(c => `
        <tr>
          <td data-label="Colaborador"><strong>${c.nome}</strong></td>
          <td data-label="Cargo / Doc">${c.cargo} <span style="font-size:0.76rem; color:#64748b;">(Doc: ${c.doc})</span></td>
          <td data-label="Qtd. Serviços">${c.qtd}</td>
          <td data-label="Pendente" style="color:#b45309; font-weight:700;">${formatMoeda(c.pendente)}</td>
          <td data-label="Pago" style="color:#15803d; font-weight:700;">${formatMoeda(c.pago)}</td>
          <td data-label="Total Acumulado"><strong>${formatMoeda(c.total)}</strong></td>
          <td data-label="Ações">
            <div style="display:flex; gap:6px; flex-wrap:wrap; justify-content:flex-end;">
              ${c.idsPendentes.length > 0 ? `
                <button type="button" class="btn btn-sm btn-success" data-fech-colab-pagar="${c.id}">
                  Marcar PAGO (${c.idsPendentes.length})
                </button>
              ` : ""}
              ${c.idsPagos.length > 0 ? `
                <button type="button" class="btn btn-sm btn-outline" data-fech-colab-pendente="${c.id}">
                  Reabrir Pendente
                </button>
              ` : ""}
            </div>
          </td>
        </tr>
      `).join("");

    const mapEmp = new Map();
    for (const l of ativos) {
      if (!mapEmp.has(l.empresa_id)) {
        mapEmp.set(l.empresa_id, {
          id: l.empresa_id,
          nome: l.empresa_nome,
          qtd: 0,
          pendente: 0,
          pago: 0,
          total: 0,
          idsPendentes: [],
          idsPagos: []
        });
      }
      const g = mapEmp.get(l.empresa_id);
      const v = Number(l.valor || 0);
      g.qtd += 1;
      g.total += v;
      if (l.status_pagamento === "PAGO") {
        g.pago += v;
        g.idsPagos.push(l.id);
      } else {
        g.pendente += v;
        g.idsPendentes.push(l.id);
      }
    }

    const tbodyEmp = document.getElementById("tbody-acumulado-empresa");
    const arrEmp = Array.from(mapEmp.values()).sort((a, b) => b.total - a.total);
    tbodyEmp.innerHTML = arrEmp.length === 0
      ? `<tr><td colspan="6" style="text-align:center; padding:18px; color:#64748b;">Sem lançamentos ativos no período selecionado.</td></tr>`
      : arrEmp.map(e => `
        <tr>
          <td data-label="Empresa"><strong>${e.nome}</strong></td>
          <td data-label="Qtd. Serviços">${e.qtd}</td>
          <td data-label="Pendente" style="color:#b45309; font-weight:700;">${formatMoeda(e.pendente)}</td>
          <td data-label="Pago" style="color:#15803d; font-weight:700;">${formatMoeda(e.pago)}</td>
          <td data-label="Total Empresa"><strong>${formatMoeda(e.total)}</strong></td>
          <td data-label="Ações">
            <div style="display:flex; gap:6px; flex-wrap:wrap; justify-content:flex-end;">
              ${e.idsPendentes.length > 0 ? `
                <button type="button" class="btn btn-sm btn-success" data-fech-emp-pagar="${e.id}">
                  Quitar Empresa (${e.idsPendentes.length})
                </button>
              ` : ""}
              ${e.idsPagos.length > 0 ? `
                <button type="button" class="btn btn-sm btn-outline" data-fech-emp-pendente="${e.id}">
                  Voltar Pendente
                </button>
              ` : ""}
            </div>
          </td>
        </tr>
      `).join("");

    tbodyCol.onclick = async (ev) => {
      const btnPagar = ev.target.closest("[data-fech-colab-pagar]");
      const btnPend = ev.target.closest("[data-fech-colab-pendente]");
      const sessao = window.DB.getSessao("ADM");
      const ref = document.getElementById("fech-referencia").value || "Fechamento";
      if (btnPagar) {
        const g = mapColab.get(btnPagar.dataset.fechColabPagar);
        if (g) {
          await window.DB.alterarStatusPagamento(g.idsPendentes, "PAGO", ref, sessao);
          carregarTudoAdm();
        }
      } else if (btnPend) {
        const g = mapColab.get(btnPend.dataset.fechColabPendente);
        if (g) {
          await window.DB.alterarStatusPagamento(g.idsPagos, "PENDENTE", ref, sessao);
          carregarTudoAdm();
        }
      }
    };

    tbodyEmp.onclick = async (ev) => {
      const btnPagar = ev.target.closest("[data-fech-emp-pagar]");
      const btnPend = ev.target.closest("[data-fech-emp-pendente]");
      const sessao = window.DB.getSessao("ADM");
      const ref = document.getElementById("fech-referencia").value || "Fechamento";
      if (btnPagar) {
        const g = mapEmp.get(btnPagar.dataset.fechEmpPagar);
        if (g) {
          await window.DB.alterarStatusPagamento(g.idsPendentes, "PAGO", ref, sessao);
          carregarTudoAdm();
        }
      } else if (btnPend) {
        const g = mapEmp.get(btnPend.dataset.fechEmpPendente);
        if (g) {
          await window.DB.alterarStatusPagamento(g.idsPagos, "PENDENTE", ref, sessao);
          carregarTudoAdm();
        }
      }
    };
  }

  // ==========================================================================
  // ABA 3: RECIBOS INDIVIDUAIS POR COLABORADOR E POR EMPRESA
  // ==========================================================================
  ["rec-data-ini", "rec-data-fim", "rec-colaborador", "rec-empresa", "rec-status-pag"].forEach(id => {
    document.getElementById(id).addEventListener("change", renderAbaRecibos);
  });

  function renderAbaRecibos() {
    const store = window.DB.loadLocalStore();
    const dtIni = document.getElementById("rec-data-ini").value;
    const dtFim = document.getElementById("rec-data-fim").value;
    const colId = document.getElementById("rec-colaborador").value;
    const empId = document.getElementById("rec-empresa").value;
    const stPag = document.getElementById("rec-status-pag").value;

    const filtrados = store.lancamentos.filter(l => {
      if (l.status_lancamento !== "ATIVO") return false;
      if (dtIni && l.data_trabalho < dtIni) return false;
      if (dtFim && l.data_trabalho > dtFim) return false;
      if (colId && l.colaborador_id !== colId) return false;
      if (empId && l.empresa_id !== empId) return false;
      if (stPag !== "TODOS" && l.status_pagamento !== stPag) return false;
      return true;
    }).sort((a, b) => (a.data_trabalho || "").localeCompare(b.data_trabalho || ""));

    const gruposRecibo = new Map();
    for (const l of filtrados) {
      const chave = `${l.colaborador_id}___${l.empresa_id}`;
      if (!gruposRecibo.has(chave)) {
        gruposRecibo.set(chave, {
          chave,
          colaborador_id: l.colaborador_id,
          colaborador_nome: l.colaborador_nome,
          documento: obterDocumentoColaborador(l.colaborador_id, l.colaborador_nome),
          cargo_nome: l.cargo_nome,
          empresa_nome: l.empresa_nome,
          itens: [],
          total: 0
        });
      }
      const g = gruposRecibo.get(chave);
      g.itens.push(l);
      g.total += Number(l.valor || 0);
    }

    const container = document.getElementById("container-recibos");
    const listaRecibos = Array.from(gruposRecibo.values());

    if (listaRecibos.length === 0) {
      container.innerHTML = `<div class="panel-card" style="text-align:center; color:#64748b;">Nenhum serviço ativo encontrado para gerar recibos com os filtros atuais.</div>`;
      return;
    }

    const dataEmissao = formatDataBR(new Date().toISOString().slice(0, 10));

    container.innerHTML = listaRecibos.map((rec, idx) => {
      const itemComData = rec.itens.find(it => it.data_pagamento);
      const dataPagIso = itemComData ? String(itemComData.data_pagamento).slice(0, 10) : "";
      const idsAttr = rec.itens.map(it => it.id).join(",");
      return `
      <article class="recibo-sheet" id="recibo-box-${idx}">
        <div class="recibo-controls no-print" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:12px; padding-bottom:10px; border-bottom:1px dashed #cbd5e1;">
          <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
            <label style="font-size:0.8rem; font-weight:700; color:#334155;">Data Pagamento:</label>
            <input type="date" class="form-control" data-rec-date-input="recibo-box-${idx}" value="${dataPagIso}" style="width:auto; padding:5px 8px; font-size:0.84rem;" />
            <button type="button" class="btn btn-success btn-sm" data-rec-save-date="recibo-box-${idx}" data-table="lancamentos" data-ids="${idsAttr}">
              Salvar Data
            </button>
            <button type="button" class="btn btn-outline btn-sm" data-rec-clear-date="recibo-box-${idx}" data-table="lancamentos" data-ids="${idsAttr}">
              Deixar em branco
            </button>
          </div>
          <button type="button" class="btn btn-primary btn-sm" onclick="window.imprimirReciboUnico('recibo-box-${idx}')">
            Imprimir / Salvar PDF deste Recibo
          </button>
        </div>

        <div class="recibo-top">
          <div>
            <h2>RECIBO DE PAGAMENTO DE SERVIÇOS EXTRAS</h2>
            <div style="font-size:0.88rem; color:#334155; margin-top:4px;">
              <strong>Empresa:</strong> ${rec.empresa_nome}
            </div>
          </div>
          <div class="recibo-valor-box">
            Total: ${formatMoeda(rec.total)}
          </div>
        </div>

        <div class="recibo-meta">
          <div><strong>Colaborador:</strong> ${rec.colaborador_nome}</div>
          <div><strong>Documento (CPF/RG):</strong> ${rec.documento}</div>
          <div><strong>Cargo / Função:</strong> ${rec.cargo_nome || "-"}</div>
          <div><strong>Empresa Tomadora:</strong> ${rec.empresa_nome}</div>
        </div>

        <div class="table-responsive">
          <table class="data-table" style="border:1px solid #cbd5e1; margin-bottom:16px;">
            <thead>
              <tr>
                <th>Data do Serviço</th>
                <th>Turno</th>
                <th>Motivo da Solicitação</th>
                <th>Solicitado por</th>
                <th style="text-align:right;">Valor Individual</th>
              </tr>
            </thead>
            <tbody>
              ${rec.itens.map(item => `
                <tr>
                  <td>${formatDataBR(item.data_trabalho)}</td>
                  <td>${item.turno}</td>
                  <td>${item.motivo}</td>
                  <td>${item.lancado_por_nome || item.solicitante_nome}</td>
                  <td style="text-align:right; font-weight:700;">${formatMoeda(item.valor)}</td>
                </tr>
              `).join("")}
              <tr style="background:#f1f5f9; font-weight:800;">
                <td colspan="4" style="text-align:right;">TOTAL A RECEBER:</td>
                <td style="text-align:right; font-size:1.05rem;">${formatMoeda(rec.total)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <p style="font-size:0.9rem; line-height:1.6; margin-top:10px;">
          Recebi de <strong>${rec.empresa_nome}</strong> a importância total de <strong>${formatMoeda(rec.total)}</strong>,
          referente aos serviços extras discriminados acima, dando plena e geral quitação.
        </p>

        <div class="recibo-data-manual">
          <span><strong>Data do Pagamento:</strong> ${dataPagIso ? formatDataBR(dataPagIso) : "______ / ______ / __________"}</span>
          <span><strong>Data de Emissão:</strong> ${dataEmissao}</span>
        </div>

        <div class="recibo-assinatura">
          <div class="linha">${rec.colaborador_nome} — Doc: ${rec.documento}<br/><span style="font-weight:400; font-size:0.8rem;">Assinatura do Colaborador (${rec.cargo_nome})</span></div>
        </div>
      </article>
    `;
    }).join("");
  }

  async function handleReciboDateAction(e) {
    const btnSave = e.target.closest("button[data-rec-save-date]");
    const btnClear = e.target.closest("button[data-rec-clear-date]");
    if (!btnSave && !btnClear) return;

    const btn = btnSave || btnClear;
    const boxId = btnSave ? btnSave.dataset.recSaveDate : btnClear.dataset.recClearDate;
    const table = btn.dataset.table;
    const ids = String(btn.dataset.ids || "").split(",").filter(Boolean);
    const sessao = window.DB.getSessao("ADM");

    if (btnSave) {
      const inp = document.querySelector(`input[data-rec-date-input="${boxId}"]`);
      const novaData = inp ? inp.value : "";
      if (!novaData) {
        alert("Selecione uma data ou clique em 'Deixar em branco'.");
        return;
      }
      await window.DB.atualizarDataPagamentoEmLote(table, ids, novaData, sessao);
    } else {
      await window.DB.atualizarDataPagamentoEmLote(table, ids, "", sessao);
    }
    carregarTudoAdm();
  }

  document.getElementById("container-recibos").addEventListener("click", handleReciboDateAction);
  const contRecForn = document.getElementById("container-recibos-fornecedores");
  if (contRecForn) contRecForn.addEventListener("click", handleReciboDateAction);

  window.imprimirReciboUnico = function (elementId) {
    const todos = document.querySelectorAll(".recibo-sheet");
    todos.forEach(el => {
      if (el.id !== elementId) el.classList.add("no-print");
    });
    window.print();
    todos.forEach(el => el.classList.remove("no-print"));
  };

  document.getElementById("btn-imprimir-todos-recibos").addEventListener("click", () => {
    window.print();
  });

  // ==========================================================================
  // ABA 4: RELATÓRIOS COMPLETOS (PDF FORMATO PAISAGEM + EXCEL .XLSX)
  // ==========================================================================
  ["rel-data-ini", "rel-data-fim", "rel-empresa", "rel-colaborador", "rel-pagamento", "rel-tipo-visao"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener("change", renderAbaRelatorios);
  });

  function obterLancamentosBaseRelatorio() {
    const store = window.DB.loadLocalStore();
    const dtIni = document.getElementById("rel-data-ini").value;
    const dtFim = document.getElementById("rel-data-fim").value;
    const empId = document.getElementById("rel-empresa").value;
    const colId = document.getElementById("rel-colaborador").value;
    const stPag = document.getElementById("rel-pagamento").value;

    return store.lancamentos
      .filter(l => {
        if (l.status_lancamento !== "ATIVO") return false;
        if (dtIni && l.data_trabalho < dtIni) return false;
        if (dtFim && l.data_trabalho > dtFim) return false;
        if (empId && l.empresa_id !== empId) return false;
        if (colId && l.colaborador_id !== colId) return false;
        if (stPag !== "TODOS" && l.status_pagamento !== stPag) return false;
        return true;
      })
      .sort((a, b) => (a.data_trabalho || "").localeCompare(b.data_trabalho || ""));
  }

  function obterDadosRelatorios() {
    const ativos = obterLancamentosBaseRelatorio();

    const mapCol = new Map();
    for (const l of ativos) {
      if (!mapCol.has(l.colaborador_id)) {
        mapCol.set(l.colaborador_id, {
          Colaborador: l.colaborador_nome,
          Documento: obterDocumentoColaborador(l.colaborador_id, l.colaborador_nome),
          Cargo: l.cargo_nome,
          "Qtd Serviços": 0,
          "Total Pendente (R$)": 0,
          "Total Pago (R$)": 0,
          "Total Geral (R$)": 0
        });
      }
      const r = mapCol.get(l.colaborador_id);
      const v = Number(l.valor || 0);
      r["Qtd Serviços"] += 1;
      r["Total Geral (R$)"] += v;
      if (l.status_pagamento === "PAGO") r["Total Pago (R$)"] += v;
      else r["Total Pendente (R$)"] += v;
    }

    const mapEmp = new Map();
    for (const l of ativos) {
      if (!mapEmp.has(l.empresa_id)) {
        mapEmp.set(l.empresa_id, {
          Empresa: l.empresa_nome,
          "Qtd Serviços": 0,
          "Total Pendente (R$)": 0,
          "Total Pago (R$)": 0,
          "Total Geral (R$)": 0
        });
      }
      const r = mapEmp.get(l.empresa_id);
      const v = Number(l.valor || 0);
      r["Qtd Serviços"] += 1;
      r["Total Geral (R$)"] += v;
      if (l.status_pagamento === "PAGO") r["Total Pago (R$)"] += v;
      else r["Total Pendente (R$)"] += v;
    }

    const formatarLinhaDetalhe = (l) => ({
      "Data do Serviço": formatDataBR(l.data_trabalho),
      "Quem Realizou (Colaborador)": l.colaborador_nome,
      Documento: obterDocumentoColaborador(l.colaborador_id, l.colaborador_nome),
      Cargo: l.cargo_nome,
      Empresa: l.empresa_nome,
      "Turno Realizado": l.turno,
      Motivo: l.motivo,
      Solicitante: l.lancado_por_nome || l.solicitante_nome,
      Pagamento: l.status_pagamento,
      "Data Pagamento": l.data_pagamento ? formatDataBR(l.data_pagamento) : "-",
      "Valor (R$)": Number(l.valor || 0)
    });

    const totalGeral = ativos.reduce((acc, l) => acc + Number(l.valor || 0), 0);
    const totalPago = ativos.filter(l => l.status_pagamento === "PAGO").reduce((acc, l) => acc + Number(l.valor || 0), 0);
    const totalPendente = ativos.filter(l => l.status_pagamento === "PENDENTE").reduce((acc, l) => acc + Number(l.valor || 0), 0);

    return {
      rawAtivos: ativos,
      resumo: {
        qtd: ativos.length,
        totalGeral,
        totalPago,
        totalPendente
      },
      COLABORADOR: Array.from(mapCol.values()),
      EMPRESA: Array.from(mapEmp.values()),
      PERIODO: ativos.map(formatarLinhaDetalhe),
      PENDENTES: ativos.filter(l => l.status_pagamento === "PENDENTE").map(formatarLinhaDetalhe),
      PAGOS: ativos.filter(l => l.status_pagamento === "PAGO").map(formatarLinhaDetalhe)
    };
  }

  function renderAbaRelatorios() {
    const tipo = document.getElementById("rel-tipo-visao").value;
    const pacotes = obterDadosRelatorios();
    const linhas = pacotes[tipo] || [];
    const thead = document.getElementById("thead-relatorio");
    const tbody = document.getElementById("tbody-relatorio");

    // Atualiza o quadro resumo inferior com o valor total dos serviços no período solicitado
    document.getElementById("rel-valor-total-periodo").textContent = formatMoeda(pacotes.resumo.totalGeral);
    document.getElementById("rel-resumo-detalhe").innerHTML =
      `<strong>${pacotes.resumo.qtd}</strong> serviços no período | ` +
      `Pago: <strong style="color:#15803d;">${formatMoeda(pacotes.resumo.totalPago)}</strong> | ` +
      `Pendente: <strong style="color:#b45309;">${formatMoeda(pacotes.resumo.totalPendente)}</strong>`;

    if (linhas.length === 0) {
      thead.innerHTML = "";
      tbody.innerHTML = `<tr><td style="text-align:center; padding:24px; color:#64748b;">Sem registros para este relatório no período selecionado.</td></tr>`;
      return;
    }

    const colunas = Object.keys(linhas[0]);
    thead.innerHTML = `<tr>${colunas.map(c => `<th>${c}</th>`).join("")}</tr>`;
    tbody.innerHTML = linhas.map(row => `
      <tr>
        ${colunas.map(col => {
          const val = row[col];
          if (typeof val === "number" && col.includes("(R$)")) {
            return `<td data-label="${col}"><strong>${formatMoeda(val)}</strong></td>`;
          }
          return `<td data-label="${col}">${val ?? "-"}</td>`;
        }).join("")}
      </tr>
    `).join("");
  }

  // Geração do Relatório Analítico Completo em PDF e Formato Paisagem
  document.getElementById("btn-export-relatorio-pdf-paisagem").addEventListener("click", () => {
    if (!window.jspdf || !window.jspdf.jsPDF) {
      alert("A biblioteca PDF ainda está carregando. Tente novamente em instantes.");
      return;
    }

    const pacotes = obterDadosRelatorios();
    const ativos = pacotes.rawAtivos;
    if (ativos.length === 0) {
      alert("Não há serviços registrados no período/filtro selecionado para gerar o PDF.");
      return;
    }

    const dtIni = document.getElementById("rel-data-ini").value;
    const dtFim = document.getElementById("rel-data-fim").value;
    const selEmp = document.getElementById("rel-empresa");
    const selCol = document.getElementById("rel-colaborador");

    const periodoTexto = (dtIni || dtFim)
      ? `${dtIni ? formatDataBR(dtIni) : "Início"} até ${dtFim ? formatDataBR(dtFim) : "Hoje"}`
      : "Todo o Período Registrado";
    const empresaTexto = selEmp.value ? selEmp.options[selEmp.selectedIndex].text : "Todas as Empresas";
    const colabTexto = selCol.value ? selCol.options[selCol.selectedIndex].text : "Todos os Colaboradores";

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({
      orientation: "landscape",
      unit: "mm",
      format: "a4"
    });

    // Cabeçalho do Relatório Paisagem
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.setTextColor(15, 23, 42);
    doc.text("RELATÓRIO DE SERVIÇOS EXTRAS", 14, 15);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(71, 85, 105);
    doc.text(`Período Solicitado: ${periodoTexto}   |   Empresa: ${empresaTexto}   |   Colaborador: ${colabTexto}`, 14, 21);
    doc.text(`Emitido em: ${new Date().toLocaleString("pt-BR")}   |   Quantidade de Serviços: ${pacotes.resumo.qtd}`, 14, 26);

    // Linhas detalhadas conforme solicitado:
    // Data do serviço, Nome de quem realizou (+ Documento e Cargo), Empresa, Motivo, Turno realizado, Valor e Total ao final
    const bodyRows = ativos.map(l => [
      formatDataBR(l.data_trabalho),
      l.colaborador_nome,
      obterDocumentoColaborador(l.colaborador_id, l.colaborador_nome),
      l.cargo_nome || "-",
      l.empresa_nome,
      l.turno,
      l.motivo,
      l.lancado_por_nome || l.solicitante_nome || "-",
      l.status_pagamento,
      l.data_pagamento ? formatDataBR(l.data_pagamento) : "-",
      formatMoeda(l.valor)
    ]);

    doc.autoTable({
      startY: 31,
      head: [[
        "Data Serviço",
        "Quem Realizou (Colaborador)",
        "Documento",
        "Cargo",
        "Empresa",
        "Turno",
        "Motivo da Solicitação",
        "Solicitante",
        "Situação",
        "Data Pagto",
        "Valor (R$)"
      ]],
      body: bodyRows,
      foot: [[
        { content: `VALOR TOTAL DOS SERVIÇOS NO PERÍODO SOLICITADO (${pacotes.resumo.qtd} serviços):`, colSpan: 10, styles: { halign: "right", fontStyle: "bold" } },
        { content: formatMoeda(pacotes.resumo.totalGeral), styles: { halign: "right", fontStyle: "bold" } }
      ]],
      theme: "grid",
      styles: {
        fontSize: 8,
        cellPadding: 2.2,
        textColor: [15, 23, 42]
      },
      headStyles: {
        fillColor: [30, 64, 175],
        textColor: [255, 255, 255],
        fontStyle: "bold"
      },
      footStyles: {
        fillColor: [15, 23, 42],
        textColor: [255, 255, 255],
        fontSize: 9,
        fontStyle: "bold"
      },
      columnStyles: {
        0: { cellWidth: 20 },
        5: { cellWidth: 16 },
        8: { cellWidth: 19 },
        9: { cellWidth: 20 },
        10: { halign: "right", cellWidth: 24, fontStyle: "bold" }
      }
    });

    // Quadros Resumo no final do PDF Paisagem (Por Empresa e Situação Financeira)
    let finalY = doc.lastAutoTable.finalY + 8;
    if (finalY > 170) {
      doc.addPage("a4", "landscape");
      finalY = 16;
    }

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
    doc.text("RESUMO FINANCEIRO DO PERÍODO SOLICITADO (POR EMPRESA E SITUAÇÃO)", 14, finalY);

    const rowsEmpresas = pacotes.EMPRESA.map(e => [
      e.Empresa,
      String(e["Qtd Serviços"]),
      formatMoeda(e["Total Pendente (R$)"]),
      formatMoeda(e["Total Pago (R$)"]),
      formatMoeda(e["Total Geral (R$)"])
    ]);

    doc.autoTable({
      startY: finalY + 3,
      head: [["Empresa", "Qtd. Serviços", "Total Pendente", "Total Pago", "Valor Total no Período"]],
      body: rowsEmpresas,
      foot: [[
        "TOTAL GERAL DO PERÍODO",
        String(pacotes.resumo.qtd),
        formatMoeda(pacotes.resumo.totalPendente),
        formatMoeda(pacotes.resumo.totalPago),
        formatMoeda(pacotes.resumo.totalGeral)
      ]],
      theme: "grid",
      styles: { fontSize: 8.5, cellPadding: 2.2 },
      headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255] },
      footStyles: { fillColor: [22, 101, 52], textColor: [255, 255, 255], fontStyle: "bold" }
    });

    const nomeArq = `relatorio_paisagem_servicos_extras_${new Date().toISOString().slice(0, 10)}.pdf`;
    doc.save(nomeArq);
  });

  function exportarParaExcel(dadosJson, nomeAba, nomeArquivo) {
    if (!window.XLSX) {
      alert("Biblioteca Excel não carregada. Verifique sua conexão.");
      return;
    }
    const wb = window.XLSX.utils.book_new();
    const ws = window.XLSX.utils.json_to_sheet(dadosJson.length > 0 ? dadosJson : [{ Aviso: "Sem dados" }]);
    window.XLSX.utils.book_append_sheet(wb, ws, nomeAba.slice(0, 31));
    window.XLSX.writeFile(wb, nomeArquivo);
  }

  document.getElementById("btn-export-relatorio-atual").addEventListener("click", () => {
    const tipo = document.getElementById("rel-tipo-visao").value;
    const pacotes = obterDadosRelatorios();
    exportarParaExcel(pacotes[tipo] || [], `Rel_${tipo}`, `relatorio_${tipo.toLowerCase()}.xlsx`);
  });

  document.getElementById("btn-export-pacote-completo").addEventListener("click", () => {
    if (!window.XLSX) return;
    const pacotes = obterDadosRelatorios();
    const wb = window.XLSX.utils.book_new();

    const abas = [
      { key: "PERIODO", title: "Servicos por Periodo" },
      { key: "COLABORADOR", title: "Total por Colaborador" },
      { key: "EMPRESA", title: "Total por Empresa" },
      { key: "PENDENTES", title: "Valores Pendentes" },
      { key: "PAGOS", title: "Valores Pagos" }
    ];

    for (const aba of abas) {
      const rows = pacotes[aba.key];
      const ws = window.XLSX.utils.json_to_sheet(rows.length > 0 ? rows : [{ Info: "Sem registros no período" }]);
      window.XLSX.utils.book_append_sheet(wb, ws, aba.title);
    }

    window.XLSX.writeFile(wb, `relatorios_servicos_extras_${new Date().toISOString().slice(0, 10)}.xlsx`);
  });

  // ==========================================================================
  // ABA 5: CADASTROS E TABELA DE VALORES (EMPRESA + CARGO + VALOR)
  // ==========================================================================
  function renderAbaCadastros() {
    const store = window.DB.loadLocalStore();

    document.getElementById("tbody-valores").innerHTML = store.tabela_valores.map(v => `
      <tr>
        <td data-label="Empresa"><strong>${v.empresa_nome}</strong></td>
        <td data-label="Cargo">${v.cargo_nome}</td>
        <td data-label="Valor Automático"><strong style="color:#15803d;">${formatMoeda(v.valor)}</strong></td>
        <td data-label="Ações">
          <div style="display:flex; gap:6px; justify-content:flex-end;">
            <button type="button" class="btn btn-sm btn-outline" data-edit-val="${v.id}">Editar Valor</button>
            <button type="button" class="btn btn-sm btn-danger" data-del-val="${v.id}">Excluir</button>
          </div>
        </td>
      </tr>
    `).join("");

    document.getElementById("tbody-colaboradores").innerHTML = store.colaboradores.map(c => `
      <tr>
        <td data-label="Nome"><strong>${c.nome}</strong></td>
        <td data-label="Cargo">${c.cargo_nome}</td>
        <td data-label="Documento">${c.documento || "-"}</td>
        <td data-label="Status"><span class="status-pill ${c.ativo !== false ? "ativo" : "inativo"}">${c.ativo !== false ? "Ativo" : "Inativo"}</span></td>
        <td data-label="Ações">
          <div style="display:flex; gap:6px; justify-content:flex-end;">
            <button type="button" class="btn btn-sm btn-outline" data-edit-col="${c.id}">Editar</button>
            <button type="button" class="btn btn-sm btn-outline" data-toggle-col="${c.id}">${c.ativo !== false ? "Inativar" : "Ativar"}</button>
          </div>
        </td>
      </tr>
    `).join("");

    document.getElementById("tbody-empresas").innerHTML = store.empresas.map(e => `
      <tr>
        <td data-label="Empresa"><strong>${e.nome}</strong></td>
        <td data-label="CNPJ">${e.cnpj || "-"}</td>
        <td data-label="Status"><span class="status-pill ${e.ativo !== false ? "ativo" : "inativo"}">${e.ativo !== false ? "Ativa" : "Inativa"}</span></td>
        <td data-label="Ações">
          <div style="display:flex; gap:6px; justify-content:flex-end;">
            <button type="button" class="btn btn-sm btn-outline" data-edit-emp="${e.id}">Editar</button>
            <button type="button" class="btn btn-sm btn-outline" data-toggle-emp="${e.id}">${e.ativo !== false ? "Inativar" : "Ativar"}</button>
          </div>
        </td>
      </tr>
    `).join("");

    document.getElementById("tbody-cargos").innerHTML = store.cargos.map(c => `
      <tr>
        <td data-label="Cargo"><strong>${c.nome}</strong></td>
        <td data-label="Status"><span class="status-pill ${c.ativo !== false ? "ativo" : "inativo"}">${c.ativo !== false ? "Ativo" : "Inativo"}</span></td>
        <td data-label="Ações">
          <div style="display:flex; gap:6px; justify-content:flex-end;">
            <button type="button" class="btn btn-sm btn-outline" data-edit-crg="${c.id}">Editar</button>
            <button type="button" class="btn btn-sm btn-outline" data-toggle-crg="${c.id}">${c.ativo !== false ? "Inativar" : "Ativar"}</button>
          </div>
        </td>
      </tr>
    `).join("");

    document.getElementById("tbody-usuarios").innerHTML = store.usuarios.map(u => {
      const podeForn = u.perfil === "ADM" || Boolean(u.pode_lancar_fornecedor);
      return `
      <tr>
        <td data-label="Nome"><strong>${u.nome}</strong></td>
        <td data-label="Login"><code>${u.login}</code></td>
        <td data-label="Senha"><code>${u.senha}</code></td>
        <td data-label="Módulo">${u.perfil === "ADM" ? "Administrador (ADM + Celular)" : "Solicitante Autorizado (Celular)"}</td>
        <td data-label="Fornecedores"><span class="status-pill ${podeForn ? "ativo" : "pendente"}">${podeForn ? "Liberado" : "Somente Extras"}</span></td>
        <td data-label="Status"><span class="status-pill ${u.ativo !== false ? "ativo" : "inativo"}">${u.ativo !== false ? "Ativo" : "Bloqueado"}</span></td>
        <td data-label="Ações">
          <div style="display:flex; gap:6px; justify-content:flex-end;">
            <button type="button" class="btn btn-sm btn-outline" data-edit-usr="${u.id}">Editar</button>
            <button type="button" class="btn btn-sm btn-outline" data-toggle-usr="${u.id}">${u.ativo !== false ? "Bloquear" : "Ativar"}</button>
          </div>
        </td>
      </tr>
    `;
    }).join("");
  }

  document.getElementById("form-cad-valor").addEventListener("submit", async (e) => {
    e.preventDefault();
    const store = window.DB.loadLocalStore();
    const empId = document.getElementById("val-empresa").value;
    const crgId = document.getElementById("val-cargo").value;
    const valor = parseFloat(document.getElementById("val-valor").value);
    const idExistente = document.getElementById("val-id").value;

    const emp = store.empresas.find(x => x.id === empId);
    const crg = store.cargos.find(x => x.id === crgId);
    if (!emp || !crg) return;

    const duplicado = store.tabela_valores.find(v => v.empresa_id === empId && v.cargo_id === crgId);
    const idFinal = idExistente || (duplicado ? duplicado.id : window.DB.generateId("val"));

    await window.DB.upsertItem("tabela_valores", {
      id: idFinal,
      empresa_id: emp.id,
      empresa_nome: emp.nome,
      cargo_id: crg.id,
      cargo_nome: crg.nome,
      valor: valor,
      atualizado_em: new Date().toISOString()
    });

    e.target.reset();
    document.getElementById("val-id").value = "";
    carregarTudoAdm();
  });

  document.getElementById("tbody-valores").addEventListener("click", async (e) => {
    const btnEdit = e.target.closest("[data-edit-val]");
    const btnDel = e.target.closest("[data-del-val]");
    const store = window.DB.loadLocalStore();
    if (btnEdit) {
      const item = store.tabela_valores.find(v => v.id === btnEdit.dataset.editVal);
      if (!item) return;
      document.getElementById("val-id").value = item.id;
      document.getElementById("val-empresa").value = item.empresa_id;
      document.getElementById("val-cargo").value = item.cargo_id;
      document.getElementById("val-valor").value = Number(item.valor).toFixed(2);
    } else if (btnDel) {
      await window.DB.deleteItem("tabela_valores", btnDel.dataset.delVal);
      carregarTudoAdm();
    }
  });

  document.getElementById("form-cad-colaborador").addEventListener("submit", async (e) => {
    e.preventDefault();
    const store = window.DB.loadLocalStore();
    const id = document.getElementById("col-id").value || window.DB.generateId("col");
    const nome = document.getElementById("col-nome").value.trim();
    const cargoId = document.getElementById("col-cargo").value;
    const doc = document.getElementById("col-doc").value.trim();
    const crg = store.cargos.find(c => c.id === cargoId);

    await window.DB.upsertItem("colaboradores", {
      id,
      nome,
      cargo_id: cargoId,
      cargo_nome: crg ? crg.nome : "",
      documento: doc,
      ativo: true,
      criado_em: new Date().toISOString()
    });
    e.target.reset();
    document.getElementById("col-id").value = "";
    carregarTudoAdm();
  });

  document.getElementById("tbody-colaboradores").addEventListener("click", async (e) => {
    const btnEdit = e.target.closest("[data-edit-col]");
    const btnToggle = e.target.closest("[data-toggle-col]");
    const store = window.DB.loadLocalStore();
    if (btnEdit) {
      const c = store.colaboradores.find(x => x.id === btnEdit.dataset.editCol);
      if (!c) return;
      document.getElementById("col-id").value = c.id;
      document.getElementById("col-nome").value = c.nome;
      document.getElementById("col-cargo").value = c.cargo_id;
      document.getElementById("col-doc").value = c.documento || "";
    } else if (btnToggle) {
      const c = store.colaboradores.find(x => x.id === btnToggle.dataset.toggleCol);
      if (!c) return;
      await window.DB.upsertItem("colaboradores", { ...c, ativo: c.ativo === false });
      carregarTudoAdm();
    }
  });

  document.getElementById("form-cad-empresa").addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = document.getElementById("emp-id").value || window.DB.generateId("emp");
    await window.DB.upsertItem("empresas", {
      id,
      nome: document.getElementById("emp-nome").value.trim(),
      cnpj: document.getElementById("emp-cnpj").value.trim(),
      ativo: true,
      criado_em: new Date().toISOString()
    });
    e.target.reset();
    document.getElementById("emp-id").value = "";
    carregarTudoAdm();
  });

  document.getElementById("tbody-empresas").addEventListener("click", async (e) => {
    const btnEdit = e.target.closest("[data-edit-emp]");
    const btnToggle = e.target.closest("[data-toggle-emp]");
    const store = window.DB.loadLocalStore();
    if (btnEdit) {
      const emp = store.empresas.find(x => x.id === btnEdit.dataset.editEmp);
      if (!emp) return;
      document.getElementById("emp-id").value = emp.id;
      document.getElementById("emp-nome").value = emp.nome;
      document.getElementById("emp-cnpj").value = emp.cnpj || "";
    } else if (btnToggle) {
      const emp = store.empresas.find(x => x.id === btnToggle.dataset.toggleEmp);
      if (!emp) return;
      await window.DB.upsertItem("empresas", { ...emp, ativo: emp.ativo === false });
      carregarTudoAdm();
    }
  });

  document.getElementById("form-cad-cargo").addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = document.getElementById("crg-id").value || window.DB.generateId("crg");
    await window.DB.upsertItem("cargos", {
      id,
      nome: document.getElementById("crg-nome").value.trim(),
      ativo: true,
      criado_em: new Date().toISOString()
    });
    e.target.reset();
    document.getElementById("crg-id").value = "";
    carregarTudoAdm();
  });

  document.getElementById("tbody-cargos").addEventListener("click", async (e) => {
    const btnEdit = e.target.closest("[data-edit-crg]");
    const btnToggle = e.target.closest("[data-toggle-crg]");
    const store = window.DB.loadLocalStore();
    if (btnEdit) {
      const crg = store.cargos.find(x => x.id === btnEdit.dataset.editCrg);
      if (!crg) return;
      document.getElementById("crg-id").value = crg.id;
      document.getElementById("crg-nome").value = crg.nome;
    } else if (btnToggle) {
      const crg = store.cargos.find(x => x.id === btnToggle.dataset.toggleCrg);
      if (!crg) return;
      await window.DB.upsertItem("cargos", { ...crg, ativo: crg.ativo === false });
      carregarTudoAdm();
    }
  });

  document.getElementById("form-cad-usuario").addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = document.getElementById("usr-id").value || window.DB.generateId("usr");
    const perfil = document.getElementById("usr-perfil").value;
    const chkForn = document.getElementById("usr-pode-forn");
    await window.DB.upsertItem("usuarios", {
      id,
      nome: document.getElementById("usr-nome").value.trim(),
      login: document.getElementById("usr-login").value.trim().toLowerCase(),
      senha: document.getElementById("usr-senha").value.trim(),
      perfil,
      pode_lancar_fornecedor: perfil === "ADM" ? true : Boolean(chkForn && chkForn.checked),
      ativo: true,
      criado_em: new Date().toISOString()
    });
    e.target.reset();
    document.getElementById("usr-id").value = "";
    carregarTudoAdm();
  });

  document.getElementById("tbody-usuarios").addEventListener("click", async (e) => {
    const btnEdit = e.target.closest("[data-edit-usr]");
    const btnToggle = e.target.closest("[data-toggle-usr]");
    const store = window.DB.loadLocalStore();
    if (btnEdit) {
      const u = store.usuarios.find(x => x.id === btnEdit.dataset.editUsr);
      if (!u) return;
      document.getElementById("usr-id").value = u.id;
      document.getElementById("usr-nome").value = u.nome;
      document.getElementById("usr-login").value = u.login;
      document.getElementById("usr-senha").value = u.senha;
      document.getElementById("usr-perfil").value = u.perfil;
      const chkForn = document.getElementById("usr-pode-forn");
      if (chkForn) chkForn.checked = u.perfil === "ADM" || Boolean(u.pode_lancar_fornecedor);
    } else if (btnToggle) {
      const u = store.usuarios.find(x => x.id === btnToggle.dataset.toggleUsr);
      if (!u) return;
      await window.DB.upsertItem("usuarios", { ...u, ativo: u.ativo === false });
      carregarTudoAdm();
    }
  });

  // ==========================================================================
  // ABA 6: RETENÇÃO DE 30 DIAS E CONEXÃO SUPABASE
  // ==========================================================================
  function renderAbaArmazenamento() {
    const analise = window.DB.analisarRetencao30Dias();
    document.getElementById("ret-qtd-expurgaveis").textContent = analise.expurgaveis.length;
    document.getElementById("ret-qtd-protegidos").textContent = analise.protegidos.length;

    const btnLimpar = document.getElementById("btn-limpar-30d");
    btnLimpar.disabled = !(backup30dRealizado && analise.expurgaveis.length > 0);

    const creds = window.DB.getSupabaseCredentials();
    document.getElementById("supa-url").value = creds.url || "";
    document.getElementById("supa-key").value = creds.key || "";
  }

  document.getElementById("btn-arquivar-30d-xlsx").addEventListener("click", () => {
    const analise = window.DB.analisarRetencao30Dias();
    const dadosExport = analise.expurgaveis.map(l => ({
      ID: l.id,
      "Data Trabalho": formatDataBR(l.data_trabalho),
      "Data Inclusão": formatDataHoraBR(l.criado_em),
      Colaborador: l.colaborador_nome,
      Documento: obterDocumentoColaborador(l.colaborador_id),
      Cargo: l.cargo_nome,
      Empresa: l.empresa_nome,
      Turno: l.turno,
      Motivo: l.motivo,
      "Solicitante / Lançado Por": l.lancado_por_nome || l.solicitante_nome,
      "Valor (R$)": Number(l.valor),
      "Status Pagamento": l.status_pagamento,
      "Situação": l.status_lancamento
    }));

    exportarParaExcel(dadosExport, "Arquivo_30_Dias", `arquivo_morto_30dias_${new Date().toISOString().slice(0, 10)}.xlsx`);
    backup30dRealizado = true;
    document.getElementById("ret-msg-status").textContent = "Backup em Excel gerado! Agora você pode remover os registros operacionais antigos já quitados.";
    renderAbaArmazenamento();
  });

  document.getElementById("btn-limpar-30d").addEventListener("click", async () => {
    const analise = window.DB.analisarRetencao30Dias();
    if (analise.expurgaveis.length === 0) return;
    if (!confirm(`Confirmar limpeza de ${analise.expurgaveis.length} registros pagos/cancelados com mais de 30 dias? (Pagamentos pendentes e retenções legais continuarão preservados).`)) return;
    await window.DB.executarExpurgoSeguro(analise.expurgaveis.map(x => x.id));
    backup30dRealizado = false;
    carregarTudoAdm();
  });

  document.getElementById("form-supabase-config").addEventListener("submit", async (e) => {
    e.preventDefault();
    const url = document.getElementById("supa-url").value.trim();
    const key = document.getElementById("supa-key").value.trim();
    const fb = document.getElementById("supa-feedback");

    window.DB.setSupabaseCredentials(url, key);
    const status = await window.DB.initDatabase();
    atualizarStatusNuvem(status.connected);

    fb.classList.remove("hidden");
    if (status.connected) {
      fb.className = "toast-feedback success";
      fb.textContent = "Conectado ao Supabase com sucesso! Os dados estão sincronizados na nuvem.";
      carregarTudoAdm();
    } else {
      fb.className = "toast-feedback error";
      fb.textContent = `Não foi possível conectar ao Supabase (${status.error || "verifique se executou o script supabase_schema.sql"}).`;
    }
  });

  document.getElementById("btn-push-cloud").addEventListener("click", async () => {
    const fb = document.getElementById("supa-feedback");
    try {
      await window.DB.pushLocalStoreToCloud();
      atualizarStatusNuvem(true);
      fb.className = "toast-feedback success";
      fb.textContent = "Todos os cadastros e lançamentos foram enviados para o Supabase com sucesso!";
      fb.classList.remove("hidden");
    } catch (err) {
      fb.className = "toast-feedback error";
      fb.textContent = err.message;
      fb.classList.remove("hidden");
    }
  });

  // ==========================================================================
  // ABA 7: FORNECEDORES E PRODUTOS (100% SEPARADO DOS SERVIÇOS DE COLABORADORES)
  // ==========================================================================
  function obterFornecedoresFiltrados(prefixo) {
    const store = window.DB.loadLocalStore();
    const dtIni = (document.getElementById(`${prefixo}-ini`) || {}).value || "";
    const dtFim = (document.getElementById(`${prefixo}-fim`) || {}).value || "";
    const empId = (document.getElementById(`${prefixo}-empresa`) || {}).value || "";
    const fornId = (document.getElementById(`${prefixo}-fornecedor`) || {}).value || "";
    const forma = (document.getElementById(`${prefixo}-forma`) || {}).value || "TODAS";
    const stPag = (document.getElementById(`${prefixo}-pag`) || {}).value || "TODOS";
    const stSitEl = document.getElementById(`${prefixo}-sit`);
    const stSit = stSitEl ? stSitEl.value : "ATIVO";

    return (store.lancamentos_fornecedores || [])
      .filter(l => {
        if (dtIni && l.data_compra < dtIni) return false;
        if (dtFim && l.data_compra > dtFim) return false;
        if (empId && l.empresa_id !== empId) return false;
        if (fornId && l.fornecedor_id !== fornId) return false;
        if (forma !== "TODAS" && l.forma_pagamento !== forma) return false;
        if (stPag !== "TODOS" && l.status_pagamento !== stPag) return false;
        if (stSit !== "TODOS" && l.status_lancamento !== stSit) return false;
        return true;
      })
      .sort((a, b) => (b.data_compra || "").localeCompare(a.data_compra || ""));
  }

  function renderAbaFornecedores() {
    if (!document.getElementById("tab-fornecedores")) return;
    renderFornLancamentos();
    renderFornRecibos();
    renderFornRelatorios();
    renderFornCadastro();
    renderComprasAvulsas();
  }

  function renderFornLancamentos() {
    const lista = obterFornecedoresFiltrados("forn-filtro");
    const ativos = lista.filter(l => l.status_lancamento === "ATIVO");
    const pendentes = ativos.filter(l => l.status_pagamento === "PENDENTE");
    const pagos = ativos.filter(l => l.status_pagamento === "PAGO");

    const somaGeral = ativos.reduce((acc, l) => acc + Number(l.valor || 0), 0);
    const somaPend = pendentes.reduce((acc, l) => acc + Number(l.valor || 0), 0);
    const somaPago = pagos.reduce((acc, l) => acc + Number(l.valor || 0), 0);

    document.getElementById("kpi-forn-total").textContent = formatMoeda(somaGeral);
    document.getElementById("kpi-forn-qtd").textContent = `${ativos.length} lançamentos ativos`;
    document.getElementById("kpi-forn-pendente").textContent = formatMoeda(somaPend);
    document.getElementById("kpi-forn-qtd-pendente").textContent = `${pendentes.length} pendentes`;
    document.getElementById("kpi-forn-pago").textContent = formatMoeda(somaPago);
    document.getElementById("kpi-forn-qtd-pago").textContent = `${pagos.length} pagos`;

    const tbody = document.getElementById("tbody-forn-lancamentos");
    if (lista.length === 0) {
      tbody.innerHTML = `<tr><td colspan="9" style="text-align:center; padding:24px; color:#64748b;">Nenhum lançamento de fornecedor encontrado para os filtros atuais.</td></tr>`;
      return;
    }

    tbody.innerHTML = lista.map(l => {
      const cancelado = l.status_lancamento === "CANCELADO";
      const pago = l.status_pagamento === "PAGO";
      return `
        <tr style="${cancelado ? "opacity:0.6; background:#fef2f2;" : ""}">
          <td data-label="Data Compra"><strong>${formatDataBR(l.data_compra)}</strong></td>
          <td data-label="Fornecedor / PIX">
            <div>
              <strong>${l.fornecedor_nome}</strong>
              <div style="font-size:0.75rem; color:#475569;">PIX: ${l.chave_pix || "-"}</div>
            </div>
          </td>
          <td data-label="Empresa">${l.empresa_nome}</td>
          <td data-label="Produtos">${l.descricao}</td>
          <td data-label="Forma Pagto"><strong>${l.forma_pagamento}</strong></td>
          <td data-label="Valor"><strong>${formatMoeda(l.valor)}</strong></td>
          <td data-label="Pagamento">
            <div>
              <span class="status-pill ${pago ? "pago" : "pendente"}">${l.status_pagamento}</span>
              ${l.data_pagamento ? `<div style="font-size:0.72rem; color:#64748b;">Pago em: ${formatDataBR(l.data_pagamento)}</div>` : ""}
            </div>
          </td>
          <td data-label="Situação">
            <span class="status-pill ${cancelado ? "cancelado" : "ativo"}">${l.status_lancamento}</span>
          </td>
          <td data-label="Ações">
            <div style="display:flex; gap:5px; flex-wrap:wrap; justify-content:flex-end;">
              ${!cancelado ? `
                <button type="button" class="btn btn-sm ${pago ? "btn-outline" : "btn-success"}" data-forn-action="toggle-pag" data-id="${l.id}">
                  ${pago ? "Voltar Pendente" : "Marcar Pago"}
                </button>
                <button type="button" class="btn btn-sm btn-danger" data-forn-action="cancelar" data-id="${l.id}">Cancelar</button>
              ` : `
                <button type="button" class="btn btn-sm btn-outline" data-forn-action="reativar" data-id="${l.id}">Reativar</button>
              `}
              <button type="button" class="btn btn-sm btn-outline" data-forn-action="historico" data-id="${l.id}">
                Histórico (${Array.isArray(l.historico) ? l.historico.length : 1})
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join("");
  }

  ["forn-filtro-ini", "forn-filtro-fim", "forn-filtro-empresa", "forn-filtro-fornecedor", "forn-filtro-forma", "forn-filtro-pag", "forn-filtro-sit"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener("change", renderFornLancamentos);
  });

  const tbodyFornLanc = document.getElementById("tbody-forn-lancamentos");
  if (tbodyFornLanc) {
    tbodyFornLanc.addEventListener("click", async (e) => {
      const btn = e.target.closest("button[data-forn-action]");
      if (!btn) return;
      const id = btn.dataset.id;
      const action = btn.dataset.fornAction;
      const sessao = window.DB.getSessao("ADM");
      const store = window.DB.loadLocalStore();
      const item = (store.lancamentos_fornecedores || []).find(l => l.id === id);
      if (!item) return;

      if (action === "toggle-pag") {
        const novoSt = item.status_pagamento === "PAGO" ? "PENDENTE" : "PAGO";
        await window.DB.alterarStatusPagamentoFornecedor([id], novoSt, sessao);
        carregarTudoAdm();
      } else if (action === "cancelar") {
        const motivo = prompt("Informe o motivo do cancelamento (registrado no histórico):", "Lançamento duplicado ou cancelado");
        if (motivo === null) return;
        await window.DB.alterarStatusLancamentoFornecedor(id, "CANCELADO", motivo, sessao);
        carregarTudoAdm();
      } else if (action === "reativar") {
        await window.DB.alterarStatusLancamentoFornecedor(id, "ATIVO", "Reativado pelo Administrador", sessao);
        carregarTudoAdm();
      } else if (action === "historico") {
        abrirModalHistorico(item);
      }
    });
  }

  const btnFornQuitarLote = document.getElementById("btn-forn-quitar-lote");
  if (btnFornQuitarLote) {
    btnFornQuitarLote.addEventListener("click", async () => {
      const pendentes = obterFornecedoresFiltrados("forn-filtro").filter(
        l => l.status_lancamento === "ATIVO" && l.status_pagamento === "PENDENTE"
      );
      if (pendentes.length === 0) {
        alert("Não há lançamentos de fornecedores pendentes na lista filtrada.");
        return;
      }
      if (!confirm(`Marcar ${pendentes.length} lançamento(s) de fornecedores como PAGO?`)) return;
      const sessao = window.DB.getSessao("ADM");
      await window.DB.alterarStatusPagamentoFornecedor(pendentes.map(p => p.id), "PAGO", sessao);
      carregarTudoAdm();
    });
  }

  const btnFornExportXlsx = document.getElementById("btn-forn-export-xlsx");
  if (btnFornExportXlsx) {
    btnFornExportXlsx.addEventListener("click", () => {
      const lista = obterFornecedoresFiltrados("forn-filtro");
      exportarParaExcel(
        lista.map(l => ({
          "Data Compra": formatDataBR(l.data_compra),
          Fornecedor: l.fornecedor_nome,
          "Chave PIX": l.chave_pix || "-",
          Empresa: l.empresa_nome,
          "Produtos / Descrição": l.descricao,
          "Forma Pagamento": l.forma_pagamento,
          "Status Pagamento": l.status_pagamento,
          "Data Pagamento": l.data_pagamento ? formatDataBR(l.data_pagamento) : "-",
          "Situação": l.status_lancamento,
          "Valor (R$)": Number(l.valor || 0)
        })),
        "Fornecedores",
        `lancamentos_fornecedores_${new Date().toISOString().slice(0, 10)}.xlsx`
      );
    });
  }

  // 7.2 RECIBOS DE FORNECEDORES
  function renderFornRecibos() {
    const store = window.DB.loadLocalStore();
    const filtrados = obterFornecedoresFiltrados("rec-forn")
      .sort((a, b) => (a.data_compra || "").localeCompare(b.data_compra || ""));

    const grupos = new Map();
    for (const l of filtrados) {
      const chave = `${l.fornecedor_id}___${l.empresa_id}`;
      if (!grupos.has(chave)) {
        const fornCad = (store.fornecedores || []).find(f => f.id === l.fornecedor_id);
        grupos.set(chave, {
          fornecedor_nome: l.fornecedor_nome,
          chave_pix: l.chave_pix || (fornCad && fornCad.chave_pix) || "-",
          documento: (fornCad && fornCad.documento) || "-",
          empresa_nome: l.empresa_nome,
          itens: [],
          total: 0
        });
      }
      const g = grupos.get(chave);
      g.itens.push(l);
      g.total += Number(l.valor || 0);
    }

    const container = document.getElementById("container-recibos-fornecedores");
    const lista = Array.from(grupos.values());
    if (lista.length === 0) {
      container.innerHTML = `<div class="panel-card" style="text-align:center; color:#64748b;">Nenhum lançamento ativo de fornecedor encontrado para gerar recibos com os filtros atuais.</div>`;
      return;
    }

    const dataEmissao = formatDataBR(new Date().toISOString().slice(0, 10));
    container.innerHTML = lista.map((rec, idx) => {
      const itemComData = rec.itens.find(it => it.data_pagamento);
      const dataPagIso = itemComData ? String(itemComData.data_pagamento).slice(0, 10) : "";
      const idsAttr = rec.itens.map(it => it.id).join(",");
      return `
      <article class="recibo-sheet" id="recibo-forn-box-${idx}">
        <div class="recibo-controls no-print" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:12px; padding-bottom:10px; border-bottom:1px dashed #cbd5e1;">
          <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
            <label style="font-size:0.8rem; font-weight:700; color:#334155;">Data Pagamento:</label>
            <input type="date" class="form-control" data-rec-date-input="recibo-forn-box-${idx}" value="${dataPagIso}" style="width:auto; padding:5px 8px; font-size:0.84rem;" />
            <button type="button" class="btn btn-success btn-sm" data-rec-save-date="recibo-forn-box-${idx}" data-table="lancamentos_fornecedores" data-ids="${idsAttr}">
              Salvar Data
            </button>
            <button type="button" class="btn btn-outline btn-sm" data-rec-clear-date="recibo-forn-box-${idx}" data-table="lancamentos_fornecedores" data-ids="${idsAttr}">
              Deixar em branco
            </button>
          </div>
          <button type="button" class="btn btn-primary btn-sm" onclick="window.imprimirReciboUnico('recibo-forn-box-${idx}')">
            Imprimir / Salvar PDF deste Recibo
          </button>
        </div>

        <div class="recibo-top">
          <div>
            <h2>RECIBO DE PAGAMENTO A FORNECEDOR / PRODUTOS</h2>
            <div style="font-size:0.88rem; color:#334155; margin-top:4px;">
              <strong>Empresa Pagadora:</strong> ${rec.empresa_nome}
            </div>
          </div>
          <div class="recibo-valor-box">
            Total: ${formatMoeda(rec.total)}
          </div>
        </div>

        <div class="recibo-meta">
          <div><strong>Fornecedor:</strong> ${rec.fornecedor_nome}</div>
          <div><strong>Chave PIX:</strong> ${rec.chave_pix}</div>
          <div><strong>CNPJ / CPF:</strong> ${rec.documento}</div>
          <div><strong>Empresa:</strong> ${rec.empresa_nome}</div>
        </div>

        <div class="table-responsive">
          <table class="data-table" style="border:1px solid #cbd5e1; margin-bottom:16px;">
            <thead>
              <tr>
                <th>Data Compra</th>
                <th>Produtos / Descrição</th>
                <th>Forma de Pagamento</th>
                <th>Lançado por</th>
                <th style="text-align:right;">Valor</th>
              </tr>
            </thead>
            <tbody>
              ${rec.itens.map(item => `
                <tr>
                  <td>${formatDataBR(item.data_compra)}</td>
                  <td>${item.descricao}</td>
                  <td><strong>${item.forma_pagamento}</strong></td>
                  <td>${item.lancado_por_nome || item.solicitante_nome}</td>
                  <td style="text-align:right; font-weight:700;">${formatMoeda(item.valor)}</td>
                </tr>
              `).join("")}
              <tr style="background:#f1f5f9; font-weight:800;">
                <td colspan="4" style="text-align:right;">TOTAL DO RECIBO:</td>
                <td style="text-align:right; font-size:1.05rem;">${formatMoeda(rec.total)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <p style="font-size:0.9rem; line-height:1.6; margin-top:10px;">
          Recebi de <strong>${rec.empresa_nome}</strong> a importância total de <strong>${formatMoeda(rec.total)}</strong>,
          referente aos produtos / fornecimentos discriminados acima, dando plena e geral quitação.
        </p>

        <div class="recibo-data-manual">
          <span><strong>Data do Pagamento:</strong> ${dataPagIso ? formatDataBR(dataPagIso) : "______ / ______ / __________"}</span>
          <span><strong>Data de Emissão:</strong> ${dataEmissao}</span>
        </div>

        <div class="recibo-assinatura">
          <div class="linha">${rec.fornecedor_nome}<br/><span style="font-weight:400; font-size:0.8rem;">Assinatura do Fornecedor / Recebedor (PIX: ${rec.chave_pix})</span></div>
        </div>
      </article>
    `;
    }).join("");
  }

  ["rec-forn-ini", "rec-forn-fim", "rec-forn-fornecedor", "rec-forn-empresa", "rec-forn-forma", "rec-forn-pag"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener("change", renderFornRecibos);
  });

  const btnImprimirRecForn = document.getElementById("btn-imprimir-recibos-forn");
  if (btnImprimirRecForn) {
    btnImprimirRecForn.addEventListener("click", () => {
      const todos = document.querySelectorAll(".recibo-sheet");
      todos.forEach(el => {
        if (!el.id.startsWith("recibo-forn-box-")) el.classList.add("no-print");
      });
      window.print();
      todos.forEach(el => el.classList.remove("no-print"));
    });
  }

  // 7.3 RELATÓRIO SEPARADO DE FORNECEDORES
  function renderFornRelatorios() {
    const lista = obterFornecedoresFiltrados("rel-forn")
      .sort((a, b) => (a.data_compra || "").localeCompare(b.data_compra || ""));
    const totalGeral = lista.reduce((acc, l) => acc + Number(l.valor || 0), 0);
    const totalPago = lista.filter(l => l.status_pagamento === "PAGO").reduce((acc, l) => acc + Number(l.valor || 0), 0);
    const totalPend = lista.filter(l => l.status_pagamento === "PENDENTE").reduce((acc, l) => acc + Number(l.valor || 0), 0);

    document.getElementById("rel-forn-valor-total").textContent = formatMoeda(totalGeral);
    document.getElementById("rel-forn-resumo-detalhe").innerHTML =
      `<strong>${lista.length}</strong> lançamentos de fornecedores | ` +
      `Pago: <strong style="color:#15803d;">${formatMoeda(totalPago)}</strong> | ` +
      `Pendente: <strong style="color:#b45309;">${formatMoeda(totalPend)}</strong>`;

    const tbody = document.getElementById("tbody-rel-fornecedores");
    if (lista.length === 0) {
      tbody.innerHTML = `<tr><td colspan="9" style="text-align:center; padding:24px; color:#64748b;">Sem registros de fornecedores para os filtros selecionados.</td></tr>`;
      return;
    }

    tbody.innerHTML = lista.map(l => `
      <tr>
        <td data-label="Data Compra">${formatDataBR(l.data_compra)}</td>
        <td data-label="Fornecedor"><strong>${l.fornecedor_nome}</strong></td>
        <td data-label="Chave PIX">${l.chave_pix || "-"}</td>
        <td data-label="Empresa">${l.empresa_nome}</td>
        <td data-label="Produtos">${l.descricao}</td>
        <td data-label="Forma Pagto">${l.forma_pagamento}</td>
        <td data-label="Situação"><span class="status-pill ${l.status_pagamento === "PAGO" ? "pago" : "pendente"}">${l.status_pagamento}</span></td>
        <td data-label="Data Pagamento">${l.data_pagamento ? formatDataBR(l.data_pagamento) : "-"}</td>
        <td data-label="Valor"><strong>${formatMoeda(l.valor)}</strong></td>
      </tr>
    `).join("");
  }

  ["rel-forn-ini", "rel-forn-fim", "rel-forn-empresa", "rel-forn-fornecedor", "rel-forn-forma", "rel-forn-pag"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener("change", renderFornRelatorios);
  });

  const btnRelFornPdf = document.getElementById("btn-rel-forn-pdf");
  if (btnRelFornPdf) {
    btnRelFornPdf.addEventListener("click", () => {
      if (!window.jspdf || !window.jspdf.jsPDF) {
        alert("Biblioteca PDF ainda está carregando.");
        return;
      }
      const lista = obterFornecedoresFiltrados("rel-forn")
        .sort((a, b) => (a.data_compra || "").localeCompare(b.data_compra || ""));
      if (lista.length === 0) {
        alert("Não há lançamentos de fornecedores no período/filtro selecionado.");
        return;
      }

      const dtIni = document.getElementById("rel-forn-ini").value;
      const dtFim = document.getElementById("rel-forn-fim").value;
      const periodoTexto = (dtIni || dtFim)
        ? `${dtIni ? formatDataBR(dtIni) : "Início"} até ${dtFim ? formatDataBR(dtFim) : "Hoje"}`
        : "Todo o Período Registrado";
      const totalGeral = lista.reduce((acc, l) => acc + Number(l.valor || 0), 0);

      const { jsPDF } = window.jspdf;
      const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });

      doc.setFont("helvetica", "bold");
      doc.setFontSize(14);
      doc.setTextColor(4, 120, 87);
      doc.text("RELATÓRIO DE FORNECEDORES", 14, 15);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.5);
      doc.setTextColor(71, 85, 105);
      doc.text(`Período: ${periodoTexto}   |   Emitido em: ${new Date().toLocaleString("pt-BR")}   |   Qtd: ${lista.length}`, 14, 21);

      doc.autoTable({
        startY: 27,
        head: [[
          "Data Compra",
          "Fornecedor",
          "Chave PIX",
          "Empresa",
          "Produtos / Descrição",
          "Forma Pagto",
          "Situação",
          "Data Pagto",
          "Valor (R$)"
        ]],
        body: lista.map(l => [
          formatDataBR(l.data_compra),
          l.fornecedor_nome,
          l.chave_pix || "-",
          l.empresa_nome,
          l.descricao,
          l.forma_pagamento,
          l.status_pagamento,
          l.data_pagamento ? formatDataBR(l.data_pagamento) : "-",
          formatMoeda(l.valor)
        ]),
        foot: [[
          { content: `VALOR TOTAL DE FORNECEDORES NO PERÍODO (${lista.length} lançamentos):`, colSpan: 8, styles: { halign: "right", fontStyle: "bold" } },
          { content: formatMoeda(totalGeral), styles: { halign: "right", fontStyle: "bold" } }
        ]],
        theme: "grid",
        styles: { fontSize: 8.2, cellPadding: 2.3, textColor: [15, 23, 42] },
        headStyles: { fillColor: [4, 120, 87], textColor: [255, 255, 255], fontStyle: "bold" },
        footStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontSize: 9.2, fontStyle: "bold" },
        columnStyles: {
          0: { cellWidth: 22 },
          5: { cellWidth: 28 },
          6: { cellWidth: 20 },
          7: { cellWidth: 22 },
          8: { halign: "right", cellWidth: 26, fontStyle: "bold" }
        }
      });

      // Resumo por Forma de Pagamento
      const mapForma = new Map();
      for (const l of lista) {
        const k = l.forma_pagamento || "Outros";
        if (!mapForma.has(k)) mapForma.set(k, { qtd: 0, total: 0 });
        mapForma.get(k).qtd += 1;
        mapForma.get(k).total += Number(l.valor || 0);
      }

      let finalY = doc.lastAutoTable.finalY + 8;
      if (finalY > 170) {
        doc.addPage("a4", "landscape");
        finalY = 16;
      }
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      doc.text("RESUMO POR FORMA DE PAGAMENTO", 14, finalY);

      doc.autoTable({
        startY: finalY + 3,
        head: [["Forma de Pagamento", "Qtd. Lançamentos", "Valor Total"]],
        body: Array.from(mapForma.entries()).map(([forma, dados]) => [forma, String(dados.qtd), formatMoeda(dados.total)]),
        theme: "grid",
        styles: { fontSize: 8.5, cellPadding: 2.2 },
        headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255] }
      });

      doc.save(`relatorio_fornecedores_${new Date().toISOString().slice(0, 10)}.pdf`);
    });
  }

  const btnRelFornXlsx = document.getElementById("btn-rel-forn-xlsx");
  if (btnRelFornXlsx) {
    btnRelFornXlsx.addEventListener("click", () => {
      const lista = obterFornecedoresFiltrados("rel-forn")
        .sort((a, b) => (a.data_compra || "").localeCompare(b.data_compra || ""));
      exportarParaExcel(
        lista.map(l => ({
          "Data Compra": formatDataBR(l.data_compra),
          Fornecedor: l.fornecedor_nome,
          "Chave PIX": l.chave_pix || "-",
          Empresa: l.empresa_nome,
          "Produtos / Descrição": l.descricao,
          "Forma Pagamento": l.forma_pagamento,
          "Status Pagamento": l.status_pagamento,
          "Data Pagamento": l.data_pagamento ? formatDataBR(l.data_pagamento) : "-",
          "Valor (R$)": Number(l.valor || 0)
        })),
        "Relatorio_Fornecedores",
        `relatorio_fornecedores_${new Date().toISOString().slice(0, 10)}.xlsx`
      );
    });
  }

  // 7.4 CADASTRO DE FORNECEDORES
  function renderFornCadastro() {
    const store = window.DB.loadLocalStore();
    const tbody = document.getElementById("tbody-cad-fornecedores");
    if (!tbody) return;
    const lista = store.fornecedores || [];
    if (lista.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:18px; color:#64748b;">Nenhum fornecedor cadastrado.</td></tr>`;
      return;
    }
    tbody.innerHTML = lista.map(f => `
      <tr>
        <td data-label="Fornecedor"><strong>${f.nome}</strong></td>
        <td data-label="Chave PIX">${f.chave_pix || "-"}</td>
        <td data-label="CNPJ / CPF">${f.documento || "-"}</td>
        <td data-label="Telefone">${f.telefone || "-"}</td>
        <td data-label="Status"><span class="status-pill ${f.ativo !== false ? "ativo" : "inativo"}">${f.ativo !== false ? "Ativo" : "Inativo"}</span></td>
        <td data-label="Ações">
          <div style="display:flex; gap:6px; justify-content:flex-end;">
            <button type="button" class="btn btn-sm btn-outline" data-edit-forn="${f.id}">Editar</button>
            <button type="button" class="btn btn-sm btn-outline" data-toggle-forn="${f.id}">${f.ativo !== false ? "Inativar" : "Ativar"}</button>
          </div>
        </td>
      </tr>
    `).join("");
  }

  const formCadForn = document.getElementById("form-cad-fornecedor");
  if (formCadForn) {
    formCadForn.addEventListener("submit", async (e) => {
      e.preventDefault();
      const id = document.getElementById("forn-cad-id").value || window.DB.generateId("forn");
      await window.DB.upsertItem("fornecedores", {
        id,
        nome: document.getElementById("forn-cad-nome").value.trim(),
        chave_pix: document.getElementById("forn-cad-pix").value.trim(),
        documento: document.getElementById("forn-cad-doc").value.trim(),
        telefone: document.getElementById("forn-cad-tel").value.trim(),
        ativo: true,
        criado_em: new Date().toISOString()
      });
      e.target.reset();
      document.getElementById("forn-cad-id").value = "";
      carregarTudoAdm();
    });
  }

  const tbodyCadForn = document.getElementById("tbody-cad-fornecedores");
  if (tbodyCadForn) {
    tbodyCadForn.addEventListener("click", async (e) => {
      const btnEdit = e.target.closest("[data-edit-forn]");
      const btnToggle = e.target.closest("[data-toggle-forn]");
      const store = window.DB.loadLocalStore();
      if (btnEdit) {
        const f = (store.fornecedores || []).find(x => x.id === btnEdit.dataset.editForn);
        if (!f) return;
        document.getElementById("forn-cad-id").value = f.id;
        document.getElementById("forn-cad-nome").value = f.nome;
        document.getElementById("forn-cad-pix").value = f.chave_pix || "";
        document.getElementById("forn-cad-doc").value = f.documento || "";
        document.getElementById("forn-cad-tel").value = f.telefone || "";
      } else if (btnToggle) {
        const f = (store.fornecedores || []).find(x => x.id === btnToggle.dataset.toggleForn);
        if (!f) return;
        await window.DB.upsertItem("fornecedores", { ...f, ativo: f.ativo === false });
        carregarTudoAdm();
      }
    });
  }

  // ==========================================================================
  // 7.5 COMPRAS AVULSAS / CUPONS / COMPROVANTES (RELATÓRIO SEPARADO POR EMPRESA)
  // ==========================================================================
  function obterComprasAvulsasFiltradas() {
    const store = window.DB.loadLocalStore();
    const dtIni = (document.getElementById("cmp-filtro-ini") || {}).value || "";
    const dtFim = (document.getElementById("cmp-filtro-fim") || {}).value || "";
    const empId = (document.getElementById("cmp-filtro-empresa") || {}).value || "";
    const estabFiltro = String((document.getElementById("cmp-filtro-estab") || {}).value || "").trim().toLowerCase();
    const tipo = (document.getElementById("cmp-filtro-tipo") || {}).value || "TODOS";
    const forma = (document.getElementById("cmp-filtro-forma") || {}).value || "TODAS";
    const sit = (document.getElementById("cmp-filtro-sit") || {}).value || "ATIVO";

    return (store.compras_avulsas || [])
      .filter(c => {
        if (dtIni && c.data_compra < dtIni) return false;
        if (dtFim && c.data_compra > dtFim) return false;
        if (empId && c.empresa_id !== empId) return false;
        if (estabFiltro) {
          const alvo = `${c.estabelecimento || ""} ${c.descricao || ""}`.toLowerCase();
          if (!alvo.includes(estabFiltro)) return false;
        }
        if (tipo !== "TODOS" && c.tipo_documento !== tipo) return false;
        if (forma !== "TODAS" && c.forma_pagamento !== forma) return false;
        if (sit !== "TODOS" && c.status_lancamento !== sit) return false;
        return true;
      })
      .sort((a, b) => (b.data_compra || "").localeCompare(a.data_compra || ""));
  }

  function renderComprasAvulsas() {
    const tbody = document.getElementById("tbody-cmp-avulsas");
    if (!tbody) return;
    const lista = obterComprasAvulsasFiltradas();
    const ativos = lista.filter(c => c.status_lancamento === "ATIVO");

    // Agrupa totais por empresa
    const mapEmp = new Map();
    for (const c of ativos) {
      if (!mapEmp.has(c.empresa_nome)) mapEmp.set(c.empresa_nome, { qtd: 0, total: 0 });
      mapEmp.get(c.empresa_nome).qtd += 1;
      mapEmp.get(c.empresa_nome).total += Number(c.valor_empresa || 0);
    }

    const resumoEmpEl = document.getElementById("cmp-resumo-empresas");
    if (resumoEmpEl) {
      resumoEmpEl.innerHTML = Array.from(mapEmp.entries()).map(([empNome, info]) => `
        <div class="kpi-card" style="border-left-color:#047857;">
          <div class="kpi-label">${empNome}</div>
          <div class="kpi-value">${formatMoeda(info.total)}</div>
          <div class="kpi-sub">${info.qtd} lançamento(s)</div>
        </div>
      `).join("");
    }

    const totalGeral = ativos.reduce((acc, c) => acc + Number(c.valor_empresa || 0), 0);
    document.getElementById("cmp-valor-total").textContent = formatMoeda(totalGeral);
    document.getElementById("cmp-resumo-detalhe").innerHTML =
      `<strong>${ativos.length}</strong> registro(s) ativo(s) distribuídos em <strong>${mapEmp.size}</strong> empresa(s)`;

    if (lista.length === 0) {
      tbody.innerHTML = `<tr><td colspan="10" style="text-align:center; padding:24px; color:#64748b;">Nenhuma compra avulsa ou cupom encontrado para os filtros selecionados.</td></tr>`;
      return;
    }

    tbody.innerHTML = lista.map(c => {
      const cancelado = c.status_lancamento === "CANCELADO";
      const rateioTxt = Number(c.rateio_total_empresas || 1) > 1
        ? `Dividido (${c.rateio_indice}/${c.rateio_total_empresas})<div style="font-size:0.72rem; color:#64748b;">Total cupom: ${formatMoeda(c.valor_total_compra)}</div>`
        : "Integral (100%)";
      return `
        <tr style="${cancelado ? "opacity:0.6; background:#fef2f2;" : ""}">
          <td data-label="Data"><strong>${formatDataBR(c.data_compra)}</strong></td>
          <td data-label="Empresa"><strong>${c.empresa_nome}</strong></td>
          <td data-label="Estabelecimento"><strong>${c.estabelecimento || "-"}</strong></td>
          <td data-label="Tipo Doc.">${c.tipo_documento}</td>
          <td data-label="Nº Comprovante"><code>${c.numero_documento || "-"}</code></td>
          <td data-label="Descrição">${c.descricao || "-"}</td>
          <td data-label="Forma Pagto">${c.forma_pagamento}</td>
          <td data-label="Rateio">${rateioTxt}</td>
          <td data-label="Valor Empresa"><strong style="color:#047857;">${formatMoeda(c.valor_empresa)}</strong></td>
          <td data-label="Ações">
            <div style="display:flex; gap:5px; justify-content:flex-end; flex-wrap:wrap;">
              <button type="button" class="btn btn-sm btn-outline" data-cmp-action="editar" data-id="${c.id}">Editar</button>
              ${!cancelado
                ? `<button type="button" class="btn btn-sm btn-danger" data-cmp-action="cancelar" data-id="${c.id}">Cancelar</button>`
                : `<button type="button" class="btn btn-sm btn-outline" data-cmp-action="reativar" data-id="${c.id}">Reativar</button>`}
            </div>
          </td>
        </tr>
      `;
    }).join("");
  }

  ["cmp-filtro-ini", "cmp-filtro-fim", "cmp-filtro-empresa", "cmp-filtro-tipo", "cmp-filtro-forma", "cmp-filtro-sit"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener("change", renderComprasAvulsas);
  });
  const inpCmpFiltroEstab = document.getElementById("cmp-filtro-estab");
  if (inpCmpFiltroEstab) inpCmpFiltroEstab.addEventListener("input", renderComprasAvulsas);

  const modalEditarCompra = document.getElementById("modal-editar-compra");
  function abrirModalEditarCompra(c) {
    if (!modalEditarCompra) return;
    document.getElementById("edit-cmp-id").value = c.id;
    document.getElementById("edit-cmp-empresa").value = c.empresa_id;
    document.getElementById("edit-cmp-data").value = c.data_compra;
    document.getElementById("edit-cmp-tipo").value = c.tipo_documento;
    document.getElementById("edit-cmp-numero").value = c.numero_documento || "";
    document.getElementById("edit-cmp-estab").value = c.estabelecimento || "";
    document.getElementById("edit-cmp-descricao").value = c.descricao || "";
    document.getElementById("edit-cmp-forma").value = c.forma_pagamento;
    document.getElementById("edit-cmp-valor").value = Number(c.valor_empresa || 0).toFixed(2);
    modalEditarCompra.classList.remove("hidden");
  }

  const btnFecharEditCompra = document.getElementById("btn-fechar-modal-editar-compra");
  if (btnFecharEditCompra) {
    btnFecharEditCompra.addEventListener("click", () => modalEditarCompra.classList.add("hidden"));
  }

  const formEditarCompra = document.getElementById("form-editar-compra");
  if (formEditarCompra) {
    formEditarCompra.addEventListener("submit", async (e) => {
      e.preventDefault();
      await window.DB.editarCompraAvulsa(document.getElementById("edit-cmp-id").value, {
        empresa_id: document.getElementById("edit-cmp-empresa").value,
        data_compra: document.getElementById("edit-cmp-data").value,
        tipo_documento: document.getElementById("edit-cmp-tipo").value,
        numero_documento: document.getElementById("edit-cmp-numero").value,
        estabelecimento: document.getElementById("edit-cmp-estab").value,
        descricao: document.getElementById("edit-cmp-descricao").value,
        forma_pagamento: document.getElementById("edit-cmp-forma").value,
        valor_empresa: parseFloat(document.getElementById("edit-cmp-valor").value)
      });
      modalEditarCompra.classList.add("hidden");
      carregarTudoAdm();
    });
  }

  const tbodyCmpAvulsas = document.getElementById("tbody-cmp-avulsas");
  if (tbodyCmpAvulsas) {
    tbodyCmpAvulsas.addEventListener("click", async (e) => {
      const btn = e.target.closest("button[data-cmp-action]");
      if (!btn) return;
      const id = btn.dataset.id;
      const action = btn.dataset.cmpAction;
      if (action === "editar") {
        const store = window.DB.loadLocalStore();
        const item = (store.compras_avulsas || []).find(c => c.id === id);
        if (item) abrirModalEditarCompra(item);
        return;
      }
      const novoStatus = action === "cancelar" ? "CANCELADO" : "ATIVO";
      await window.DB.alterarStatusCompraAvulsa(id, novoStatus);
      carregarTudoAdm();
    });
  }

  // Excel multi-abas (Resumo + Geral + 1 Aba Separada por Empresa)
  const btnCmpXlsx = document.getElementById("btn-cmp-xlsx");
  if (btnCmpXlsx) {
    btnCmpXlsx.addEventListener("click", () => {
      if (!window.XLSX) return;
      const lista = obterComprasAvulsasFiltradas()
        .filter(c => c.status_lancamento === "ATIVO")
        .sort((a, b) => (a.empresa_nome || "").localeCompare(b.empresa_nome || "") || (a.data_compra || "").localeCompare(b.data_compra || ""));

      const formatRow = (c) => ({
        Data: formatDataBR(c.data_compra),
        Empresa: c.empresa_nome,
        Estabelecimento: c.estabelecimento || "-",
        "Tipo Documento": c.tipo_documento,
        "Nº Comprovante": c.numero_documento || "-",
        "Descrição": c.descricao || "-",
        "Forma Pagamento": c.forma_pagamento,
        Rateio: Number(c.rateio_total_empresas || 1) > 1 ? `${c.rateio_indice}/${c.rateio_total_empresas}` : "Integral",
        "Valor Total Cupom (R$)": Number(c.valor_total_compra || 0),
        "Valor Empresa (R$)": Number(c.valor_empresa || 0),
        "Lançado Por": c.lancado_por_nome || "-"
      });

      const wb = window.XLSX.utils.book_new();

      // Aba 1: Resumo por Empresa
      const mapEmp = new Map();
      for (const c of lista) {
        if (!mapEmp.has(c.empresa_nome)) mapEmp.set(c.empresa_nome, { Empresa: c.empresa_nome, "Qtd Compras": 0, "Total Empresa (R$)": 0 });
        mapEmp.get(c.empresa_nome)["Qtd Compras"] += 1;
        mapEmp.get(c.empresa_nome)["Total Empresa (R$)"] += Number(c.valor_empresa || 0);
      }
      const resumoRows = Array.from(mapEmp.values());
      window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.json_to_sheet(resumoRows.length ? resumoRows : [{ Info: "Sem dados" }]), "Resumo por Empresa");

      // Aba 2: Todas as Compras
      window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.json_to_sheet(lista.length ? lista.map(formatRow) : [{ Info: "Sem dados" }]), "Todas as Compras");

      // Abas 3+: Uma aba exclusiva para cada Empresa
      for (const empNome of mapEmp.keys()) {
        const rowsEmp = lista.filter(c => c.empresa_nome === empNome).map(formatRow);
        const sheetName = String(empNome).replace(/[\\/*?:[\]]/g, "").slice(0, 31) || "Empresa";
        window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.json_to_sheet(rowsEmp), sheetName);
      }

      window.XLSX.writeFile(wb, `compras_avulsas_por_empresa_${new Date().toISOString().slice(0, 10)}.xlsx`);
    });
  }

  // PDF Paisagem de Compras Avulsas / Cupons
  const btnCmpPdf = document.getElementById("btn-cmp-pdf");
  if (btnCmpPdf) {
    btnCmpPdf.addEventListener("click", () => {
      if (!window.jspdf || !window.jspdf.jsPDF) {
        alert("Biblioteca PDF ainda está carregando.");
        return;
      }
      const lista = obterComprasAvulsasFiltradas()
        .filter(c => c.status_lancamento === "ATIVO")
        .sort((a, b) => (a.empresa_nome || "").localeCompare(b.empresa_nome || "") || (a.data_compra || "").localeCompare(b.data_compra || ""));
      if (lista.length === 0) {
        alert("Não há compras avulsas ativas no período/filtro selecionado.");
        return;
      }

      const dtIni = document.getElementById("cmp-filtro-ini").value;
      const dtFim = document.getElementById("cmp-filtro-fim").value;
      const periodoTexto = (dtIni || dtFim)
        ? `${dtIni ? formatDataBR(dtIni) : "Início"} até ${dtFim ? formatDataBR(dtFim) : "Hoje"}`
        : "Todo o Período Registrado";
      const totalGeral = lista.reduce((acc, c) => acc + Number(c.valor_empresa || 0), 0);

      const { jsPDF } = window.jspdf;
      const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });

      doc.setFont("helvetica", "bold");
      doc.setFontSize(14);
      doc.setTextColor(4, 120, 87);
      doc.text("RELATÓRIO DE COMPRAS E COMPROVANTES", 14, 15);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.5);
      doc.setTextColor(71, 85, 105);
      doc.text(`Período: ${periodoTexto}   |   Emitido em: ${new Date().toLocaleString("pt-BR")}   |   Qtd: ${lista.length}`, 14, 21);

      doc.autoTable({
        startY: 27,
        head: [[
          "Data",
          "Empresa",
          "Estabelecimento",
          "Tipo Doc.",
          "Nº Comprovante",
          "Descrição",
          "Forma Pagto",
          "Rateio",
          "Total Cupom",
          "Valor Empresa"
        ]],
        body: lista.map(c => [
          formatDataBR(c.data_compra),
          c.empresa_nome,
          c.estabelecimento || "-",
          c.tipo_documento,
          c.numero_documento || "-",
          c.descricao || "-",
          c.forma_pagamento,
          Number(c.rateio_total_empresas || 1) > 1 ? `${c.rateio_indice}/${c.rateio_total_empresas}` : "Integral",
          formatMoeda(c.valor_total_compra),
          formatMoeda(c.valor_empresa)
        ]),
        foot: [[
          { content: `TOTAL GERAL DE COMPRAS AVULSAS (${lista.length} lançamentos):`, colSpan: 9, styles: { halign: "right", fontStyle: "bold" } },
          { content: formatMoeda(totalGeral), styles: { halign: "right", fontStyle: "bold" } }
        ]],
        theme: "grid",
        styles: { fontSize: 8, cellPadding: 2.1, textColor: [15, 23, 42] },
        headStyles: { fillColor: [4, 120, 87], textColor: [255, 255, 255], fontStyle: "bold" },
        footStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontSize: 9, fontStyle: "bold" },
        columnStyles: {
          0: { cellWidth: 20 },
          8: { halign: "right", cellWidth: 23 },
          9: { halign: "right", cellWidth: 24, fontStyle: "bold" }
        }
      });

      // Resumo por Empresa no final do PDF
      const mapEmp = new Map();
      for (const c of lista) {
        if (!mapEmp.has(c.empresa_nome)) mapEmp.set(c.empresa_nome, { qtd: 0, total: 0 });
        mapEmp.get(c.empresa_nome).qtd += 1;
        mapEmp.get(c.empresa_nome).total += Number(c.valor_empresa || 0);
      }

      let finalY = doc.lastAutoTable.finalY + 8;
      if (finalY > 170) {
        doc.addPage("a4", "landscape");
        finalY = 16;
      }
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      doc.text("RESUMO SEPARADO POR EMPRESA", 14, finalY);

      doc.autoTable({
        startY: finalY + 3,
        head: [["Empresa", "Qtd. Lançamentos", "Total da Empresa"]],
        body: Array.from(mapEmp.entries()).map(([emp, d]) => [emp, String(d.qtd), formatMoeda(d.total)]),
        foot: [["TOTAL GERAL", String(lista.length), formatMoeda(totalGeral)]],
        theme: "grid",
        styles: { fontSize: 8.5, cellPadding: 2.2 },
        headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255] },
        footStyles: { fillColor: [4, 120, 87], textColor: [255, 255, 255], fontStyle: "bold" }
      });

      doc.save(`relatorio_compras_avulsas_${new Date().toISOString().slice(0, 10)}.pdf`);
    });
  }

  verificarSessaoAdm();
});
