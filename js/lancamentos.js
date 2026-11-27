// ============================================================================
// MÓDULO DE LANÇAMENTOS – CELULAR (EXCLUSIVO PARA PESSOAS AUTORIZADAS)
// - Busca com lupa nos campos Colaborador, Empresa e Fornecedor (sem popup gigante)
// - Permite cadastrar novo colaborador rapidamente (Nome + Documento + Cargo)
// - Módulo opcional de Fornecedores / Produtos visível apenas para quem tem permissão
// ============================================================================

document.addEventListener("DOMContentLoaded", async () => {
  const loginView = document.getElementById("login-view");
  const appView = document.getElementById("lancamento-view");
  const loginForm = document.getElementById("form-login");
  const loginError = document.getElementById("login-error");
  const usuarioLogadoNome = document.getElementById("usuario-logado-nome");
  const btnSair = document.getElementById("btn-sair");
  const feedbackBox = document.getElementById("feedback-lancamento");

  // Header e seletor de modo (Serviço Extra vs Fornecedor)
  const headerBar = document.getElementById("mobile-header-bar");
  const headerTitle = document.getElementById("mobile-header-title");
  const modeSwitcher = document.getElementById("mobile-mode-switcher");
  const btnModeSe = document.getElementById("btn-mode-se");
  const btnModeForn = document.getElementById("btn-mode-forn");

  // Formulário 1: Serviço Extra
  const formLancamento = document.getElementById("form-lancamento");
  const inpColabId = document.getElementById("campo-colaborador");
  const inpBuscaColab = document.getElementById("busca-colaborador");
  const btnLimparColab = document.getElementById("btn-limpar-colaborador");
  const matchColab = document.getElementById("match-colaborador");
  const listaColab = document.getElementById("lista-colaborador");
  const infoCargo = document.getElementById("info-cargo-colaborador");

  const inpEmpId = document.getElementById("campo-empresa");
  const inpBuscaEmp = document.getElementById("busca-empresa");
  const btnLimparEmp = document.getElementById("btn-limpar-empresa");
  const matchEmp = document.getElementById("match-empresa");
  const listaEmp = document.getElementById("lista-empresa");

  const inpData = document.getElementById("campo-data");
  const inpMotivo = document.getElementById("campo-motivo");
  const inpValor = document.getElementById("campo-valor");
  const infoValorBadge = document.getElementById("info-valor-badge");

  // Cadastro rápido de novo colaborador
  const btnAbrirNovoColab = document.getElementById("btn-abrir-novo-colab");
  const boxNovoColab = document.getElementById("box-novo-colaborador");
  const inpNovoColabNome = document.getElementById("novo-colab-nome");
  const inpNovoColabDoc = document.getElementById("novo-colab-documento");
  const selNovoColabCargo = document.getElementById("novo-colab-cargo");
  const btnSalvarNovoColab = document.getElementById("btn-confirmar-novo-colab");
  const btnCancelarNovoColab = document.getElementById("btn-cancelar-novo-colab");

  // Formulário 2: Fornecedor / Produto + Sub-opção Compra Avulsa / Cupom
  const fornecedorWrapper = document.getElementById("fornecedor-wrapper");
  const btnSubFornFixo = document.getElementById("btn-sub-forn-fixo");
  const btnSubCompraAvulsa = document.getElementById("btn-sub-compra-avulsa");
  const formFornecedor = document.getElementById("form-fornecedor");
  const formCompraAvulsa = document.getElementById("form-compra-avulsa");

  // Campos de Compra Avulsa / Câmera OCR / Rateio
  const inputCameraCupom = document.getElementById("input-camera-cupom");
  const ocrStatusBox = document.getElementById("ocr-status-box");
  const ocrCandidatesBox = document.getElementById("ocr-candidates-box");
  const selCmpTipo = document.getElementById("campo-cmp-tipo");
  const inpCmpNumero = document.getElementById("campo-cmp-numero");
  const listaCmpEmpresas = document.getElementById("lista-cmp-empresas");
  const boxRateioPreview = document.getElementById("box-rateio-preview");
  const inpCmpEstab = document.getElementById("campo-cmp-estabelecimento");
  const inpCmpEstabId = document.getElementById("campo-cmp-estab-id");
  const btnLimparCmpEstab = document.getElementById("btn-limpar-cmp-estab");
  const matchCmpEstab = document.getElementById("match-cmp-estab");
  const listaCmpEstab = document.getElementById("lista-cmp-estab");
  const inpCmpDesc = document.getElementById("campo-cmp-descricao");
  const inpCmpData = document.getElementById("campo-cmp-data");
  const inpCmpValor = document.getElementById("campo-cmp-valor");
  const inpFornId = document.getElementById("campo-fornecedor");
  const inpBuscaForn = document.getElementById("busca-fornecedor");
  const btnLimparForn = document.getElementById("btn-limpar-fornecedor");
  const matchForn = document.getElementById("match-fornecedor");
  const listaForn = document.getElementById("lista-fornecedor");

  const inpFornPix = document.getElementById("campo-forn-pix");
  const listaFornEmpresas = document.getElementById("lista-forn-empresas");
  const boxFornRateioPreview = document.getElementById("box-forn-rateio-preview");

  const inpFornData = document.getElementById("campo-forn-data");
  const inpFornDesc = document.getElementById("campo-forn-descricao");
  const inpFornValor = document.getElementById("campo-forn-valor");

  // Cadastro rápido de fornecedor
  const btnAbrirNovoForn = document.getElementById("btn-abrir-novo-forn");
  const boxNovoForn = document.getElementById("box-novo-fornecedor");
  const inpNovoFornNome = document.getElementById("novo-forn-nome");
  const inpNovoFornPix = document.getElementById("novo-forn-pix");
  const inpNovoFornDoc = document.getElementById("novo-forn-doc");
  const btnSalvarNovoForn = document.getElementById("btn-confirmar-novo-forn");
  const btnCancelarNovoForn = document.getElementById("btn-cancelar-novo-forn");

  let valorAutomaticoAtual = null;

  await window.DB.initDatabase();

  function normalizarTexto(str) {
    return String(str || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();
  }

  function definirDataHoje(inputEl) {
    const hoje = new Date();
    const yyyy = hoje.getFullYear();
    const mm = String(hoje.getMonth() + 1).padStart(2, "0");
    const dd = String(hoje.getDate()).padStart(2, "0");
    inputEl.value = `${yyyy}-${mm}-${dd}`;
  }

  // ==========================================================================
  // PAINEL FIXO ACIMA DO TECLADO DO CELULAR + IDENTIFICAÇÃO INTELIGENTE
  // ==========================================================================
  const keyboardDock = document.getElementById("keyboard-match-dock");
  let activeComboController = null;

  function syncDockToKeyboard() {
    if (!keyboardDock || keyboardDock.classList.contains("hidden")) return;
    if (window.visualViewport) {
      const vv = window.visualViewport;
      const offsetBottom = Math.max(0, window.innerHeight - (vv.height + vv.offsetTop));
      keyboardDock.style.bottom = `${offsetBottom}px`;
    } else {
      keyboardDock.style.bottom = "0px";
    }
  }

  function hideKeyboardDock() {
    if (!keyboardDock) return;
    keyboardDock.classList.add("hidden");
    keyboardDock.innerHTML = "";
    keyboardDock.style.bottom = "0px";
    document.body.classList.remove("dock-open");
    activeComboController = null;
  }

  function showKeyboardDock(html, isFornTheme, controller) {
    if (!keyboardDock) return;
    activeComboController = controller;
    keyboardDock.classList.toggle("forn-dock", Boolean(isFornTheme));
    keyboardDock.innerHTML = `<div class="keyboard-dock-inner">${html}</div>`;
    keyboardDock.classList.remove("hidden");
    document.body.classList.add("dock-open");
    syncDockToKeyboard();
  }

  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", syncDockToKeyboard);
    window.visualViewport.addEventListener("scroll", syncDockToKeyboard);
  }
  window.addEventListener("resize", syncDockToKeyboard);

  if (keyboardDock) {
    keyboardDock.addEventListener("click", (e) => {
      if (!activeComboController) return;
      if (e.target.closest("button[data-dock-close]")) {
        activeComboController.closeAndBlur();
        return;
      }
      if (e.target.closest("[data-dock-confirm-auto]")) {
        activeComboController.confirmAutoMatch();
        return;
      }
      const opt = e.target.closest("button[data-dock-id]");
      if (opt) {
        activeComboController.selectById(opt.dataset.dockId, true);
      }
    });
  }

  document.addEventListener("focusin", (e) => {
    if (!activeComboController) return;
    if (keyboardDock && keyboardDock.contains(e.target)) return;
    if (e.target === activeComboController.inputEl) return;
    if (e.target.matches("input, select, textarea")) {
      hideKeyboardDock();
    }
  });

  function createSearchCombobox({ inputEl, hiddenEl, dropdownEl, matchEl, clearBtnEl, getItems, onSelect, emptyText, minChars = 2, isFornTheme = false, allowCustomText = false }) {
    let lastAutoItem = null;

    function filtrarOrdenado(termo) {
      const q = normalizarTexto(termo);
      const items = getItems();
      if (!q) return [];
      const comeca = [];
      const contem = [];
      for (const it of items) {
        const lbl = normalizarTexto(it.label);
        const full = normalizarTexto(it.searchText || it.label);
        if (lbl.startsWith(q)) comeca.push(it);
        else if (full.includes(q)) contem.push(it);
      }
      return [...comeca, ...contem];
    }

    function hideMatch() {
      lastAutoItem = null;
      if (matchEl) {
        matchEl.classList.add("hidden");
        matchEl.innerHTML = "";
      }
    }

    const controller = {
      inputEl,
      confirmAutoMatch: () => {
        if (lastAutoItem) selectById(lastAutoItem.id, true);
      },
      closeAndBlur: () => {
        hideKeyboardDock();
        inputEl.blur();
      },
      selectById: (id, closeKeyboard = true) => selectById(id, closeKeyboard)
    };

    function showAutoMatch(item) {
      lastAutoItem = item;
      hiddenEl.value = item.id;
      inputEl.classList.add("selected");
      dropdownEl.classList.add("hidden");
      if (matchEl) {
        matchEl.classList.add("hidden");
        matchEl.innerHTML = "";
      }
      if (onSelect) onSelect(item);

      // Exibe imediatamente acima do teclado do celular
      showKeyboardDock(`
        <div class="search-auto-match" data-dock-confirm-auto="1" style="cursor:pointer;">
          <span>Identificado: <strong>${item.displayText || item.label}</strong></span>
          <div style="display:flex; gap:6px; flex-shrink:0;">
            <button type="button" data-dock-confirm-auto="1">Confirmar</button>
          </div>
        </div>
      `, isFornTheme, controller);
    }

    function renderSuggestions(termo) {
      const q = normalizarTexto(termo);
      if (q.length < minChars) {
        dropdownEl.classList.add("hidden");
        hideMatch();
        hideKeyboardDock();
        return;
      }

      const filtrados = filtrarOrdenado(q);
      if (filtrados.length === 1) {
        showAutoMatch(filtrados[0]);
        return;
      }

      hideMatch();
      if (filtrados.length === 0) {
        if (allowCustomText) {
          hideKeyboardDock();
          return;
        }
        showKeyboardDock(`
          <div class="search-dropdown-header">
            <span>Nenhum resultado</span>
            <button type="button" class="search-close-mini" data-dock-close="1">Fechar</button>
          </div>
          <div class="search-empty">${emptyText || "Nenhum resultado encontrado."}</div>
        `, isFornTheme, controller);
      } else {
        const top = filtrados.slice(0, 5);
        showKeyboardDock(`
          <div class="search-dropdown-header">
            <span>${filtrados.length} encontrado(s) — toque para selecionar:</span>
            <button type="button" class="search-close-mini" data-dock-close="1">Fechar</button>
          </div>
          ${top.map(it => `
            <button type="button" class="search-option" data-dock-id="${it.id}">
              <span class="search-option-title">${it.label}</span>
              ${it.sub ? `<span class="search-option-sub">${it.sub}</span>` : ""}
            </button>
          `).join("")}
        `, isFornTheme, controller);
      }
    }

    function selectById(id, closeKeyboard = true) {
      const item = getItems().find(it => it.id === id);
      if (!item) return;
      hiddenEl.value = item.id;
      inputEl.value = item.displayText || item.label;
      inputEl.classList.add("selected");
      clearBtnEl.classList.remove("hidden");
      dropdownEl.classList.add("hidden");
      hideMatch();
      hideKeyboardDock();
      if (closeKeyboard) inputEl.blur();
      if (onSelect) onSelect(item);
    }

    function clearSelection(focusInput = false) {
      hiddenEl.value = "";
      inputEl.value = "";
      inputEl.classList.remove("selected");
      clearBtnEl.classList.add("hidden");
      dropdownEl.classList.add("hidden");
      hideMatch();
      hideKeyboardDock();
      if (onSelect) onSelect(null);
      if (focusInput) inputEl.focus();
    }

    inputEl.addEventListener("input", () => {
      hiddenEl.value = "";
      inputEl.classList.remove("selected");
      clearBtnEl.classList.toggle("hidden", inputEl.value.length === 0);
      if (onSelect) onSelect(null);
      renderSuggestions(inputEl.value);
    });

    inputEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && lastAutoItem) {
        e.preventDefault();
        selectById(lastAutoItem.id, true);
      }
    });

    clearBtnEl.addEventListener("click", () => clearSelection(true));

    return { selectById, clearSelection };
  }

  // Instâncias dos campos de identificação inteligente
  const comboColab = createSearchCombobox({
    inputEl: inpBuscaColab,
    hiddenEl: inpColabId,
    dropdownEl: listaColab,
    matchEl: matchColab,
    clearBtnEl: btnLimparColab,
    emptyText: "Colaborador não encontrado. Use '+ Novo Colaborador' acima.",
    getItems: () => {
      const store = window.DB.loadLocalStore();
      return store.colaboradores
        .filter(c => c.ativo !== false)
        .sort((a, b) => (a.nome || "").localeCompare(b.nome || ""))
        .map(c => ({
          id: c.id,
          label: c.nome,
          sub: `${c.cargo_nome || "Sem cargo"}${c.documento ? ` • Doc: ${c.documento}` : ""}`,
          displayText: `${c.nome} (${c.cargo_nome || "-"})`,
          searchText: `${c.nome} ${c.cargo_nome || ""} ${c.documento || ""}`,
          raw: c
        }));
    },
    onSelect: () => atualizarValorAutomatico()
  });

  // Empresa no Serviço Extra: mesmo padrão de identificação inteligente do Campo 1
  const comboEmp = createSearchCombobox({
    inputEl: inpBuscaEmp,
    hiddenEl: inpEmpId,
    dropdownEl: listaEmp,
    matchEl: matchEmp,
    clearBtnEl: btnLimparEmp,
    emptyText: "Nenhuma empresa encontrada.",
    getItems: () => {
      const store = window.DB.loadLocalStore();
      return store.empresas
        .filter(e => e.ativo !== false)
        .sort((a, b) => (a.nome || "").localeCompare(b.nome || ""))
        .map(e => ({
          id: e.id,
          label: e.nome,
          sub: e.cnpj ? `CNPJ: ${e.cnpj}` : "",
          displayText: e.nome,
          searchText: `${e.nome} ${e.cnpj || ""}`,
          raw: e
        }));
    },
    onSelect: () => atualizarValorAutomatico()
  });

  const comboCmpEstab = createSearchCombobox({
    inputEl: inpCmpEstab,
    hiddenEl: inpCmpEstabId,
    dropdownEl: listaCmpEstab,
    matchEl: matchCmpEstab,
    clearBtnEl: btnLimparCmpEstab,
    isFornTheme: true,
    allowCustomText: true,
    getItems: () => {
      const store = window.DB.loadLocalStore();
      const nomesMap = new Map();
      for (const c of (store.compras_avulsas || [])) {
        const nome = String(c.estabelecimento || "").trim();
        if (nome) nomesMap.set(normalizarTexto(nome), nome);
      }
      for (const f of (store.fornecedores || [])) {
        const nome = String(f.nome || "").trim();
        if (nome && !nomesMap.has(normalizarTexto(nome))) {
          nomesMap.set(normalizarTexto(nome), nome);
        }
      }
      return Array.from(nomesMap.values())
        .sort((a, b) => a.localeCompare(b))
        .map(nome => ({
          id: nome,
          label: nome,
          displayText: nome,
          searchText: nome
        }));
    }
  });

  const comboForn = createSearchCombobox({
    inputEl: inpBuscaForn,
    hiddenEl: inpFornId,
    dropdownEl: listaForn,
    matchEl: matchForn,
    clearBtnEl: btnLimparForn,
    isFornTheme: true,
    emptyText: "Fornecedor não encontrado. Use '+ Novo Fornecedor' acima.",
    getItems: () => {
      const store = window.DB.loadLocalStore();
      return (store.fornecedores || [])
        .filter(f => f.ativo !== false)
        .sort((a, b) => (a.nome || "").localeCompare(b.nome || ""))
        .map(f => ({
          id: f.id,
          label: f.nome,
          sub: f.chave_pix ? `PIX: ${f.chave_pix}` : "Sem chave PIX cadastrada",
          displayText: f.nome,
          searchText: `${f.nome} ${f.chave_pix || ""} ${f.documento || ""}`,
          raw: f
        }));
    },
    onSelect: (item) => {
      if (item && item.raw && item.raw.chave_pix) {
        inpFornPix.value = item.raw.chave_pix;
      } else if (!item) {
        inpFornPix.value = "";
      }
    }
  });

  function carregarCargosCadastroRapido() {
    const store = window.DB.loadLocalStore();
    const cargos = store.cargos.filter(c => c.ativo !== false);
    selNovoColabCargo.innerHTML = `<option value="">Selecione o cargo...</option>` +
      cargos.map(c => `<option value="${c.id}">${c.nome}</option>`).join("");
  }

  // Alternância visual entre Serviço Extra e Fornecedor (com sub-opção Compra/Cupom)
  function definirSubModoFornecedor(subModo) {
    feedbackBox.classList.add("hidden");
    if (subModo === "COMPRA_AVULSA") {
      formFornecedor.classList.add("hidden");
      formCompraAvulsa.classList.remove("hidden");
      btnSubFornFixo.classList.remove("active");
      btnSubCompraAvulsa.classList.add("active");
      headerTitle.textContent = "Compra Avulsa / Cupom (Câmera)";
      renderEmpresasRateio();
      atualizarPreviewRateio();
    } else {
      formCompraAvulsa.classList.add("hidden");
      formFornecedor.classList.remove("hidden");
      btnSubCompraAvulsa.classList.remove("active");
      btnSubFornFixo.classList.add("active");
      headerTitle.textContent = "Novo Lançamento — Fornecedor";
      renderEmpresasRateioFornecedor();
      atualizarPreviewRateioFornecedor();
    }
  }

  function definirModo(modo) {
    feedbackBox.classList.add("hidden");
    if (modo === "FORNECEDOR") {
      formLancamento.classList.add("hidden");
      fornecedorWrapper.classList.remove("hidden");
      headerBar.classList.add("forn-mode");
      btnModeSe.classList.remove("active-se");
      btnModeForn.classList.add("active-forn");
      definirSubModoFornecedor("FORN_FIXO");
    } else {
      fornecedorWrapper.classList.add("hidden");
      formLancamento.classList.remove("hidden");
      headerBar.classList.remove("forn-mode");
      headerTitle.textContent = "Novo Serviço Extra";
      btnModeForn.classList.remove("active-forn");
      btnModeSe.classList.add("active-se");
    }
  }

  btnModeSe.addEventListener("click", () => definirModo("SE"));
  btnModeForn.addEventListener("click", () => definirModo("FORNECEDOR"));
  btnSubFornFixo.addEventListener("click", () => definirSubModoFornecedor("FORN_FIXO"));
  btnSubCompraAvulsa.addEventListener("click", () => definirSubModoFornecedor("COMPRA_AVULSA"));

  // ==========================================================================
  // COMPONENTE DE BOTÃO ÚNICO RETRÁTIL PARA RATEIO DE EMPRESAS
  // ==========================================================================
  function createMultiCompanyPicker({ pickerEl, btnEl, panelEl, searchEl, listEl, confirmBtnEl, chipsEl, previewEl, valorInputEl }) {
    const selectedIds = new Set();

    function getEmpresasAtivas() {
      const store = window.DB.loadLocalStore();
      return (store.empresas || [])
        .filter(e => e.ativo !== false)
        .sort((a, b) => (a.nome || "").localeCompare(b.nome || ""));
    }

    function renderList() {
      const q = normalizarTexto(searchEl ? searchEl.value : "");
      const empresas = getEmpresasAtivas();
      const filtradas = q
        ? empresas.filter(e => normalizarTexto(`${e.nome} ${e.cnpj || ""}`).includes(q))
        : empresas;

      if (filtradas.length === 0) {
        listEl.innerHTML = `<div class="search-empty">Nenhuma empresa encontrada.</div>`;
        return;
      }

      listEl.innerHTML = filtradas.map(emp => {
        const checked = selectedIds.has(emp.id);
        return `
          <label class="rateio-emp-item ${checked ? "checked" : ""}">
            <input type="checkbox" value="${emp.id}" ${checked ? "checked" : ""} />
            <span>${emp.nome}</span>
          </label>
        `;
      }).join("");
    }

    function updateSummary() {
      const empresas = getEmpresasAtivas();
      const selecionadas = empresas.filter(e => selectedIds.has(e.id));
      const triggerText = btnEl.querySelector(".trigger-text");

      if (selecionadas.length === 0) {
        triggerText.textContent = "Selecionar empresa(s)...";
        btnEl.classList.remove("has-value");
        chipsEl.classList.add("hidden");
        chipsEl.innerHTML = "";
        previewEl.classList.add("hidden");
        return;
      }

      btnEl.classList.add("has-value");
      if (selecionadas.length === 1) {
        triggerText.textContent = `${selecionadas[0].nome}`;
      } else {
        triggerText.textContent = `${selecionadas.length} empresas selecionadas (Rateio)`;
      }

      chipsEl.innerHTML = selecionadas.map(emp => `
        <span class="emp-chip">
          ${emp.nome}
          <button type="button" data-remove-emp="${emp.id}" title="Remover">&times;</button>
        </span>
      `).join("");
      chipsEl.classList.remove("hidden");

      const valorTotal = parseFloat(String(valorInputEl.value || "").replace(",", "."));
      if (isNaN(valorTotal) || valorTotal <= 0) {
        previewEl.textContent = selecionadas.length === 1
          ? `1 empresa selecionada (100% do valor).`
          : `${selecionadas.length} empresas selecionadas — o valor será dividido igualmente.`;
      } else {
        const valorPorEmp = valorTotal / selecionadas.length;
        const fmt = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
        previewEl.textContent = selecionadas.length === 1
          ? `100% do valor (${fmt(valorTotal)}) será lançado para ${selecionadas[0].nome}.`
          : `Rateio automático: ${selecionadas.length} empresas × ${fmt(valorPorEmp)} cada (Total: ${fmt(valorTotal)}).`;
      }
      previewEl.classList.remove("hidden");
    }

    function openPanel() {
      renderList();
      panelEl.classList.remove("hidden");
      btnEl.classList.add("open");
      if (searchEl) searchEl.focus();
    }

    function closePanel() {
      panelEl.classList.add("hidden");
      btnEl.classList.remove("open");
    }

    btnEl.addEventListener("click", () => {
      if (panelEl.classList.contains("hidden")) openPanel();
      else closePanel();
    });

    confirmBtnEl.addEventListener("click", closePanel);

    if (searchEl) {
      searchEl.addEventListener("input", renderList);
    }

    listEl.addEventListener("change", (e) => {
      const cb = e.target;
      if (!cb || cb.type !== "checkbox") return;
      if (cb.checked) selectedIds.add(cb.value);
      else selectedIds.delete(cb.value);
      const lbl = cb.closest(".rateio-emp-item");
      if (lbl) lbl.classList.toggle("checked", cb.checked);
      updateSummary();
    });

    chipsEl.addEventListener("click", (e) => {
      const rm = e.target.closest("button[data-remove-emp]");
      if (!rm) return;
      selectedIds.delete(rm.dataset.removeEmp);
      renderList();
      updateSummary();
    });

    valorInputEl.addEventListener("input", updateSummary);

    document.addEventListener("click", (e) => {
      if (!pickerEl.contains(e.target)) closePanel();
    });

    return {
      getSelectedIds: () => Array.from(selectedIds),
      reset: () => {
        selectedIds.clear();
        if (searchEl) searchEl.value = "";
        closePanel();
        renderList();
        updateSummary();
      },
      refresh: () => {
        renderList();
        updateSummary();
      }
    };
  }

  const pickerCmpEmpresas = createMultiCompanyPicker({
    pickerEl: document.getElementById("picker-cmp-empresas"),
    btnEl: document.getElementById("btn-abrir-cmp-empresas"),
    panelEl: document.getElementById("panel-cmp-empresas"),
    searchEl: document.getElementById("busca-panel-cmp-emp"),
    listEl: listaCmpEmpresas,
    confirmBtnEl: document.getElementById("btn-confirmar-cmp-empresas"),
    chipsEl: document.getElementById("chips-cmp-empresas"),
    previewEl: boxRateioPreview,
    valorInputEl: inpCmpValor
  });

  const pickerFornEmpresas = createMultiCompanyPicker({
    pickerEl: document.getElementById("picker-forn-empresas"),
    btnEl: document.getElementById("btn-abrir-forn-empresas"),
    panelEl: document.getElementById("panel-forn-empresas"),
    searchEl: document.getElementById("busca-panel-forn-emp"),
    listEl: listaFornEmpresas,
    confirmBtnEl: document.getElementById("btn-confirmar-forn-empresas"),
    chipsEl: document.getElementById("chips-forn-empresas"),
    previewEl: boxFornRateioPreview,
    valorInputEl: inpFornValor
  });

  function renderEmpresasRateio() { pickerCmpEmpresas.refresh(); }
  function atualizarPreviewRateio() { pickerCmpEmpresas.refresh(); }
  function renderEmpresasRateioFornecedor() { pickerFornEmpresas.refresh(); }
  function atualizarPreviewRateioFornecedor() { pickerFornEmpresas.refresh(); }

  // ==========================================================================
  // LEITURA DE CUPOM / COMPROVANTE PELA CÂMERA (QR CODE + OCR COM FILTRO TÉRMICO)
  // A imagem é processada apenas em memória e descartada imediatamente!
  // ==========================================================================
  function preprocessarCanvasParaPapelTermico(srcCanvas) {
    const out = document.createElement("canvas");
    out.width = srcCanvas.width;
    out.height = srcCanvas.height;
    const ctx = out.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(srcCanvas, 0, 0);

    const imgData = ctx.getImageData(0, 0, out.width, out.height);
    const data = imgData.data;

    // 1. Converte para escala de cinza e calcula luminosidade média
    let soma = 0;
    const totalPixels = data.length / 4;
    for (let i = 0; i < data.length; i += 4) {
      const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      data[i] = data[i + 1] = data[i + 2] = gray;
      soma += gray;
    }
    const media = soma / Math.max(1, totalPixels);

    // 2. Aumenta contraste agressivamente (tinta clara vira preto, fundo cinza vira branco)
    const limiarBranco = Math.min(240, media * 1.05);
    const limiarPreto = Math.max(25, media * 0.62);
    const faixa = Math.max(10, limiarBranco - limiarPreto);

    for (let i = 0; i < data.length; i += 4) {
      const g = data[i];
      let v;
      if (g >= limiarBranco) v = 255;
      else if (g <= limiarPreto) v = 0;
      else v = Math.round(((g - limiarPreto) / faixa) * 255);
      data[i] = data[i + 1] = data[i + 2] = v;
    }

    ctx.putImageData(imgData, 0, 0);
    return out;
  }

  function extrairDadosDeQrFiscal(qrTexto) {
    const chaveMatch = String(qrTexto || "").match(/(\d{44})/);
    if (!chaveMatch) return null;
    const chave = chaveMatch[1];
    const modelo = chave.slice(20, 22); // 65 = NFC-e (Cupom), 55 = NF-e
    const numNf = String(parseInt(chave.slice(25, 34), 10) || chave.slice(25, 34));
    return {
      tipo: modelo === "55" ? "Nota Fiscal" : "Cupom Fiscal",
      numero: numNf
    };
  }

  function extrairDadosDeTextoOcr(textoBruto) {
    const txt = String(textoBruto || "");
    const upper = txt.toUpperCase();
    const res = { tipo: "", forma: "", numero: "", estabelecimento: "", candidatos: [], valor: null, data: "" };

    // 0. Tenta extrair o nome do estabelecimento nas primeiras linhas do comprovante/cupom
    const linhasTopo = txt.split(/\r?\n/).map(l => l.trim()).filter(l => l.length >= 4).slice(0, 7);
    const rxRuidoTopo = /VIA\s*(DO\s*)?CLIENTE|VIA\s*ESTABELECIMENTO|COMPROVANTE|CUPOM\s*FISCAL|DANFE|EXTRATO|DOCUMENTO\s*AUXILIAR|CNPJ|CPF|IE:|IM:|DATA|HORA|TEL|FONE|RUA|AV\.|AVENIDA|RODOVIA|CEP|BRASIL|CREDITO|DEBITO|MASTERCARD|VISA|ELO|CIELO|REDE|STONE|GETNET|PAGSEGURO|SUMUP|SICREDI/i;
    for (const linha of linhasTopo) {
      if (rxRuidoTopo.test(linha)) continue;
      if (/^\d[\d\s./\-:]*$/.test(linha)) continue; // Só números/datas
      if (!/[A-Za-zÀ-ÿ]{3,}/.test(linha)) continue;
      const limpa = linha.replace(/^[^A-Za-zÀ-ÿ0-9]+|[^A-Za-zÀ-ÿ0-9]+$/g, "").trim();
      if (limpa.length >= 4 && limpa.length <= 45) {
        res.estabelecimento = limpa;
        break;
      }
    }

    // 1. Detecta tipo de documento
    if (/NFC-?E|CUPOM\s*FISCAL|EXTRATO\s*NO\.?\s*\d+|SAT|CCF|COO/i.test(upper)) {
      res.tipo = "Cupom Fiscal";
    } else if (/DANFE|NF-?E|NOTA\s*FISCAL/i.test(upper)) {
      res.tipo = "Nota Fiscal";
    } else if (/VISA|MASTERCARD|MASTER|ELO|AMEX|HIPERCARD|CREDITO|CR[EÉ]DITO|DEBITO|D[EÉ]BITO|NSU|AUT\.?:|CIELO|REDE|STONE|GETNET|PAGSEGURO|MERCADO\s*PAGO|SUMUP|TON|SICREDI|VIA\s*CLIENTE|COMPROVANTE|VENDA\s*A/i.test(upper)) {
      res.tipo = "Comprovante Cartão";
    } else if (/RECIBO/i.test(upper)) {
      res.tipo = "Recibo";
    }

    // 2. Detecta forma de pagamento
    if (/CR[EÉ]DITO/i.test(upper)) res.forma = "Cartão de Crédito";
    else if (/D[EÉ]BITO/i.test(upper)) res.forma = "Cartão de Débito";
    else if (/\bPIX\b/i.test(upper)) res.forma = "PIX";
    else if (/DINHEIRO/i.test(upper)) res.forma = "Dinheiro";

    // 3. Coleta todos os candidatos de número de comprovante/documento (com siglas brasileiras)
    const vistos = new Set();
    const addCandidato = (rotulo, valorBruto) => {
      const limpo = String(valorBruto || "").replace(/^[:#.\-\s]+|[:#.\-\s]+$/g, "").trim();
      if (!limpo || limpo.length < 3 || limpo.length > 18) return;
      if (!/\d{3,}/.test(limpo)) return; // Precisa ter pelo menos 3 dígitos
      const chave = limpo.toUpperCase();
      if (vistos.has(chave)) return;
      vistos.add(chave);
      res.candidatos.push({ rotulo, valor: limpo });
    };

    const padroesRotulados = [
      { rotulo: "DOC", rx: /\b(?:DOC(?:UMENTO)?|D0C)\b\s*[:#.\-]?\s*\r?\n?\s*([A-Z0-9][A-Z0-9.\-]{2,15})/gi },
      { rotulo: "NSU", rx: /\b(?:NSU(?:\s*HOST|\s*SITEF|\s*TEF|\s*DOC)?|N5U)\b\s*[:#.\-]?\s*\r?\n?\s*([A-Z0-9][A-Z0-9.\-]{2,15})/gi },
      { rotulo: "AUT", rx: /\b(?:COD\.?\s*AUT|AUT(?:ORIZ(?:A[CÇ][AÃ]O)?)?)\b\s*[:#.\-]?\s*\r?\n?\s*([A-Z0-9][A-Z0-9.\-]{2,15})/gi },
      { rotulo: "CV", rx: /\b(?:CV|TID|ID\s*TRANS(?:A[CÇ][AÃ]O)?)\b\s*[:#.\-]?\s*\r?\n?\s*([A-Z0-9][A-Z0-9.\-]{3,16})/gi },
      { rotulo: "COO/CCF", rx: /\b(?:COO|CCF|EXTRATO)\b\s*(?:N[º°O.]*)?\s*[:#.\-]?\s*\r?\n?\s*(\d{3,12})/gi },
      { rotulo: "NF", rx: /\b(?:NF-?E?|NFC-?E?|NOTA\s*FISCAL|SAT)\b\s*(?:N[º°O.]*)?\s*[:#.\-]?\s*\r?\n?\s*(\d{3,12})/gi },
      { rotulo: "RECIBO", rx: /\bRECIBO\b\s*(?:N[º°O.]*)?\s*[:#.\-]?\s*\r?\n?\s*([A-Z0-9.\-]{3,12})/gi },
      { rotulo: "Nº", rx: /(?:N[º°]|NO\.)\s*[:#.\-]?\s*(\d{4,12})/gi }
    ];

    for (const p of padroesRotulados) {
      let m;
      while ((m = p.rx.exec(txt)) !== null) {
        addCandidato(p.rotulo, m[1]);
      }
    }

    // Fallback: se não achou nenhum número rotulado, extrai sequências numéricas isoladas (5 a 12 dígitos)
    // ignorando datas, horários, valores R$ e CNPJ/CPF
    if (res.candidatos.length === 0) {
      const semDatasCnpj = txt
        .replace(/\d{2}\/\d{2}\/\d{2,4}/g, " ")
        .replace(/\d{2}:\d{2}(?::\d{2})?/g, " ")
        .replace(/\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}/g, " ")
        .replace(/\d{3}\.\d{3}\.\d{3}-\d{2}/g, " ")
        .replace(/R?\$?\s*\d{1,5}[.,]\d{2}\b/g, " ");
      const soltos = semDatasCnpj.match(/\b\d{5,12}\b/g) || [];
      for (const num of soltos.slice(0, 6)) {
        addCandidato("Nº", num);
      }
    }

    if (res.candidatos.length > 0) {
      res.numero = res.candidatos[0].valor;
    }

    // 4. Extrai Valor Total (R$)
    const regexValorTotal = /(?:VALOR\s*TOTAL|TOTAL\s*A\s*PAGAR|TOTAL\s*R?\$?|VALOR\s*PAGO|VALOR)\s*[:=]?\s*R?\$?\s*(\d{1,5}[.,]\d{2})/i;
    const mv = txt.match(regexValorTotal);
    if (mv && mv[1]) {
      const n = parseFloat(mv[1].replace(/\./g, "").replace(",", "."));
      if (!isNaN(n) && n > 0) res.valor = n;
    } else {
      const todosValores = Array.from(txt.matchAll(/R\$\s*(\d{1,5}[.,]\d{2})/gi))
        .map(m => parseFloat(m[1].replace(/\./g, "").replace(",", ".")))
        .filter(n => !isNaN(n) && n > 0);
      if (todosValores.length > 0) {
        res.valor = Math.max(...todosValores);
      }
    }

    // 5. Extrai Data (DD/MM/AAAA ou DD/MM/AA)
    const md = txt.match(/(\d{2})\/(\d{2})\/(20\d{2}|\d{2})\b/);
    if (md) {
      const ano = md[3].length === 2 ? `20${md[3]}` : md[3];
      res.data = `${ano}-${md[2]}-${md[1]}`;
    }

    return res;
  }

  function renderCandidatosOcr(candidatos, textoBruto) {
    if (!ocrCandidatesBox) return;
    const numAtual = inpCmpNumero.value.trim();

    if ((!candidatos || candidatos.length === 0) && !textoBruto) {
      ocrCandidatesBox.classList.add("hidden");
      ocrCandidatesBox.innerHTML = "";
      return;
    }

    const chipsHtml = (candidatos && candidatos.length > 0)
      ? `
        <div class="ocr-candidates-title">Números identificados na foto (toque para usar no campo Nº do Comprovante):</div>
        <div class="ocr-candidates-list">
          ${candidatos.map(c => `
            <button type="button" class="ocr-cand-chip ${c.valor === numAtual ? "active" : ""}" data-ocr-num="${c.valor}">
              ${c.rotulo}: ${c.valor}
            </button>
          `).join("")}
        </div>
      `
      : `<div class="ocr-candidates-title">Nenhum número de comprovante identificado automaticamente.</div>`;

    const rawHtml = textoBruto
      ? `
        <details class="ocr-raw-details">
          <summary style="cursor:pointer; font-weight:700;">Ver texto lido pela câmera</summary>
          <pre>${String(textoBruto).replace(/</g, "&lt;").replace(/>/g, "&gt;").trim()}</pre>
        </details>
      `
      : "";

    ocrCandidatesBox.innerHTML = chipsHtml + rawHtml;
    ocrCandidatesBox.classList.remove("hidden");
  }

  if (ocrCandidatesBox) {
    ocrCandidatesBox.addEventListener("click", (e) => {
      const chip = e.target.closest("button[data-ocr-num]");
      if (!chip) return;
      inpCmpNumero.value = chip.dataset.ocrNum;
      ocrCandidatesBox.querySelectorAll(".ocr-cand-chip").forEach(b => b.classList.remove("active"));
      chip.classList.add("active");
    });
  }

  async function processarFotoComprovante(file) {
    if (!file) return;
    ocrStatusBox.className = "ocr-status-box";
    ocrStatusBox.textContent = "Melhorando contraste da foto e lendo comprovante (QR Code + OCR)...";
    ocrStatusBox.classList.remove("hidden");
    if (ocrCandidatesBox) ocrCandidatesBox.classList.add("hidden");

    let imgUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = reject;
        el.src = imgUrl;
      });

      // Redimensiona mantendo boa nitidez para números pequenos de maquininha
      const maxDim = 1800;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      let achados = [];
      let qrDados = null;
      let candidatos = [];
      let textoLido = "";

      // Camada 1: QR Code (Cupons Fiscais NFC-e / SAT)
      if (typeof window.jsQR === "function") {
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const qr = window.jsQR(imgData.data, imgData.width, imgData.height);
        if (qr && qr.data) {
          qrDados = extrairDadosDeQrFiscal(qr.data);
          if (qrDados) {
            selCmpTipo.value = qrDados.tipo;
            inpCmpNumero.value = qrDados.numero;
            candidatos.push({ rotulo: "QR Fiscal", valor: qrDados.numero });
            achados.push(`QR Fiscal Nº ${qrDados.numero}`);
          }
        }
      }

      // Camada 2: Pré-processamento de alto contraste + OCR (Tesseract.js)
      if (window.Tesseract && typeof window.Tesseract.recognize === "function") {
        const canvasContrastado = preprocessarCanvasParaPapelTermico(canvas);
        ocrStatusBox.textContent = qrDados
          ? "QR Fiscal identificado. Lendo valor e data no cupom..."
          : "Lendo número do comprovante, data e valor na foto...";

        const result = await window.Tesseract.recognize(canvasContrastado, "por");
        textoLido = result && result.data ? result.data.text : "";
        const ocrDados = extrairDadosDeTextoOcr(textoLido);

        if (!qrDados && ocrDados.tipo) {
          selCmpTipo.value = ocrDados.tipo;
          achados.push(ocrDados.tipo);
        }
        if (ocrDados.forma) {
          const radioForma = document.querySelector(`input[name="cmp-forma"][value="${ocrDados.forma}"]`);
          if (radioForma) radioForma.checked = true;
        }
        for (const cand of ocrDados.candidatos) {
          if (!candidatos.some(x => x.valor === cand.valor)) candidatos.push(cand);
        }
        if (!inpCmpNumero.value && ocrDados.numero) {
          inpCmpNumero.value = ocrDados.numero;
          achados.push(`Nº ${ocrDados.numero}`);
        }
        if (!inpCmpEstab.value && ocrDados.estabelecimento) {
          inpCmpEstab.value = ocrDados.estabelecimento;
          btnLimparCmpEstab.classList.remove("hidden");
          achados.push(ocrDados.estabelecimento);
        }
        if (ocrDados.valor) {
          inpCmpValor.value = ocrDados.valor.toFixed(2);
          achados.push(`R$ ${ocrDados.valor.toFixed(2).replace(".", ",")}`);
          atualizarPreviewRateio();
        }
        if (ocrDados.data) {
          inpCmpData.value = ocrDados.data;
          achados.push(`Data ${ocrDados.data.split("-").reverse().join("/")}`);
        }
      }

      renderCandidatosOcr(candidatos, textoLido);

      if (achados.length > 0) {
        ocrStatusBox.className = "ocr-status-box ok";
        ocrStatusBox.textContent = `Leitura concluída (${achados.join(" • ")}). Confira os campos abaixo (foto descartada).`;
      } else {
        ocrStatusBox.className = "ocr-status-box warn";
        ocrStatusBox.textContent = "Leitura parcial — tente fotografar bem de perto e com boa luz, ou toque nos números abaixo / digite manualmente.";
      }
    } catch (err) {
      console.error("Erro na leitura do comprovante:", err);
      ocrStatusBox.className = "ocr-status-box warn";
      ocrStatusBox.textContent = "Erro ao ler a foto. Você pode digitar os dados manualmente abaixo.";
    } finally {
      URL.revokeObjectURL(imgUrl);
      inputCameraCupom.value = "";
    }
  }

  inputCameraCupom.addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) processarFotoComprovante(file);
  });

  // Cálculo automático do Valor pela Tabela de Valores (Empresa + Cargo)
  function atualizarValorAutomatico() {
    const colabId = inpColabId.value;
    const empresaId = inpEmpId.value;
    const store = window.DB.loadLocalStore();
    const colab = store.colaboradores.find(c => c.id === colabId);

    if (colab) {
      const docTxt = colab.documento ? ` | Doc: ${colab.documento}` : "";
      infoCargo.textContent = `Cargo: ${colab.cargo_nome}${docTxt}`;
      infoCargo.classList.remove("hidden");
    } else {
      infoCargo.classList.add("hidden");
    }

    if (colab && empresaId) {
      const valorTab = window.DB.buscarValorTabela(empresaId, colab.cargo_id);
      valorAutomaticoAtual = valorTab;
      if (valorTab !== null) {
        inpValor.value = valorTab.toFixed(2);
        infoValorBadge.textContent = `Preenchido pela Tabela (${colab.cargo_nome}): R$ ${valorTab.toFixed(2).replace(".", ",")}`;
        infoValorBadge.className = "helper-badge auto";
      } else {
        infoValorBadge.textContent = `Sem valor pré-cadastrado para esta Empresa + Cargo. Informe o valor abaixo.`;
        infoValorBadge.className = "helper-badge manual";
      }
    } else {
      valorAutomaticoAtual = null;
      infoValorBadge.textContent = "Selecione o colaborador e a empresa para preencher automaticamente.";
      infoValorBadge.className = "helper-badge";
    }
  }

  inpValor.addEventListener("input", () => {
    const digitado = parseFloat(inpValor.value);
    if (valorAutomaticoAtual !== null && !isNaN(digitado)) {
      if (Math.abs(digitado - valorAutomaticoAtual) > 0.009) {
        infoValorBadge.textContent = `Valor alterado manualmente (Tabela: R$ ${valorAutomaticoAtual.toFixed(2).replace(".", ",")})`;
        infoValorBadge.className = "helper-badge manual";
      } else {
        infoValorBadge.textContent = `Valor automático da tabela: R$ ${valorAutomaticoAtual.toFixed(2).replace(".", ",")}`;
        infoValorBadge.className = "helper-badge auto";
      }
    }
  });

  // Cadastro rápido de novo colaborador
  btnAbrirNovoColab.addEventListener("click", () => {
    boxNovoColab.classList.toggle("hidden");
    if (!boxNovoColab.classList.contains("hidden")) {
      carregarCargosCadastroRapido();
      inpNovoColabNome.focus();
    }
  });

  btnCancelarNovoColab.addEventListener("click", () => {
    boxNovoColab.classList.add("hidden");
    inpNovoColabNome.value = "";
    inpNovoColabDoc.value = "";
    selNovoColabCargo.value = "";
  });

  btnSalvarNovoColab.addEventListener("click", async () => {
    const nome = inpNovoColabNome.value.trim();
    const doc = inpNovoColabDoc.value.trim();
    const cargoId = selNovoColabCargo.value;
    if (!nome) {
      mostrarFeedback("Digite o nome completo do novo colaborador.", "error");
      inpNovoColabNome.focus();
      return;
    }
    if (!doc) {
      mostrarFeedback("Digite o número do documento (CPF / RG) do colaborador.", "error");
      inpNovoColabDoc.focus();
      return;
    }
    if (!cargoId) {
      mostrarFeedback("Selecione o cargo do novo colaborador.", "error");
      selNovoColabCargo.focus();
      return;
    }

    try {
      btnSalvarNovoColab.disabled = true;
      const novo = await window.DB.cadastrarColaboradorRapido(nome, cargoId, doc);
      btnSalvarNovoColab.disabled = false;

      inpNovoColabNome.value = "";
      inpNovoColabDoc.value = "";
      selNovoColabCargo.value = "";
      boxNovoColab.classList.add("hidden");

      comboColab.selectById(novo.id);
      mostrarFeedback(`Colaborador "${novo.nome}" (Doc: ${novo.documento}) cadastrado e selecionado!`, "success");
    } catch (err) {
      btnSalvarNovoColab.disabled = false;
      mostrarFeedback(err.message || "Erro ao cadastrar colaborador.", "error");
    }
  });

  // Cadastro rápido de novo fornecedor
  btnAbrirNovoForn.addEventListener("click", () => {
    boxNovoForn.classList.toggle("hidden");
    if (!boxNovoForn.classList.contains("hidden")) {
      inpNovoFornNome.focus();
    }
  });

  btnCancelarNovoForn.addEventListener("click", () => {
    boxNovoForn.classList.add("hidden");
    inpNovoFornNome.value = "";
    inpNovoFornPix.value = "";
    inpNovoFornDoc.value = "";
  });

  btnSalvarNovoForn.addEventListener("click", async () => {
    const nome = inpNovoFornNome.value.trim();
    const pix = inpNovoFornPix.value.trim();
    const doc = inpNovoFornDoc.value.trim();
    if (!nome) {
      mostrarFeedback("Digite o nome do fornecedor.", "error");
      inpNovoFornNome.focus();
      return;
    }

    try {
      btnSalvarNovoForn.disabled = true;
      const novo = await window.DB.cadastrarFornecedorRapido(nome, pix, doc);
      btnSalvarNovoForn.disabled = false;

      inpNovoFornNome.value = "";
      inpNovoFornPix.value = "";
      inpNovoFornDoc.value = "";
      boxNovoForn.classList.add("hidden");

      comboForn.selectById(novo.id);
      mostrarFeedback(`Fornecedor "${novo.nome}" cadastrado e selecionado!`, "success");
    } catch (err) {
      btnSalvarNovoForn.disabled = false;
      mostrarFeedback(err.message || "Erro ao cadastrar fornecedor.", "error");
    }
  });

  function atualizarTelaPorSessao() {
    const sessao = window.DB.getSessao("LANCADOR");
    if (!sessao) {
      loginView.classList.remove("hidden");
      appView.classList.add("hidden");
    } else {
      loginView.classList.add("hidden");
      appView.classList.remove("hidden");
      usuarioLogadoNome.textContent = sessao.nome;
      definirDataHoje(inpData);
      definirDataHoje(inpFornData);
      definirDataHoje(inpCmpData);
      carregarCargosCadastroRapido();
      renderEmpresasRateio();
      renderEmpresasRateioFornecedor();

      // Mostra o seletor de Fornecedores SOMENTE para usuários liberados ou ADM
      const podeFornecedor = Boolean(sessao.pode_lancar_fornecedor || sessao.perfil === "ADM");
      modeSwitcher.classList.toggle("hidden", !podeFornecedor);
      definirModo("SE");
    }
  }

  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    loginError.classList.add("hidden");
    const login = document.getElementById("login-user").value;
    const senha = document.getElementById("login-pass").value;

    const res = await window.DB.loginUsuario(login, senha, "LANCADOR");
    if (!res.ok) {
      loginError.textContent = res.message;
      loginError.classList.remove("hidden");
      return;
    }
    loginForm.reset();
    atualizarTelaPorSessao();
  });

  btnSair.addEventListener("click", () => {
    window.DB.logout("LANCADOR");
    atualizarTelaPorSessao();
  });

  // Envio do formulário de Serviço Extra
  formLancamento.addEventListener("submit", async (e) => {
    e.preventDefault();
    feedbackBox.classList.add("hidden");

    const sessao = window.DB.getSessao("LANCADOR");
    if (!sessao) {
      atualizarTelaPorSessao();
      return;
    }

    if (!inpColabId.value) {
      mostrarFeedback("Pesquise e selecione um colaborador na lista.", "error");
      inpBuscaColab.focus();
      return;
    }

    if (!inpEmpId.value) {
      mostrarFeedback("Digite e identifique a empresa onde o colaborador trabalhou.", "error");
      inpBuscaEmp.focus();
      return;
    }

    const turnoChecked = document.querySelector('input[name="turno"]:checked');
    if (!turnoChecked) {
      mostrarFeedback("Selecione o turno (Manhã, Tarde ou Noite).", "error");
      return;
    }

    const valorNum = parseFloat(String(inpValor.value).replace(",", "."));
    if (isNaN(valorNum) || valorNum <= 0) {
      mostrarFeedback("Informe um valor válido para o serviço.", "error");
      return;
    }

    try {
      const btnSubmit = document.getElementById("btn-salvar-lancamento");
      btnSubmit.disabled = true;
      btnSubmit.textContent = "SALVANDO...";

      await window.DB.criarLancamento(
        {
          colaborador_id: inpColabId.value,
          empresa_id: inpEmpId.value,
          data_trabalho: inpData.value,
          turno: turnoChecked.value,
          motivo: inpMotivo.value,
          valor: valorNum
        },
        sessao
      );

      btnSubmit.disabled = false;
      btnSubmit.textContent = "SALVAR LANÇAMENTO";

      const dataMantida = inpData.value;
      formLancamento.reset();
      comboColab.clearSelection(false);
      comboEmp.clearSelection(false);
      inpData.value = dataMantida;
      infoCargo.classList.add("hidden");
      infoValorBadge.textContent = "Selecione o colaborador e a empresa para preencher automaticamente.";
      infoValorBadge.className = "helper-badge";

      mostrarFeedback("Lançamento registrado com sucesso!", "success");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      const btnSubmit = document.getElementById("btn-salvar-lancamento");
      btnSubmit.disabled = false;
      btnSubmit.textContent = "SALVAR LANÇAMENTO";
      mostrarFeedback(err.message || "Erro ao salvar lançamento.", "error");
    }
  });

  // Envio do formulário de Fornecedor / Produto
  formFornecedor.addEventListener("submit", async (e) => {
    e.preventDefault();
    feedbackBox.classList.add("hidden");

    const sessao = window.DB.getSessao("LANCADOR");
    if (!sessao) {
      atualizarTelaPorSessao();
      return;
    }

    if (!inpFornId.value) {
      mostrarFeedback("Pesquise e selecione um fornecedor na lista.", "error");
      inpBuscaForn.focus();
      return;
    }

    const empresaIds = pickerFornEmpresas.getSelectedIds();
    if (empresaIds.length === 0) {
      mostrarFeedback("Selecione pelo menos uma empresa para esta compra.", "error");
      return;
    }

    const formaChecked = document.querySelector('input[name="forn-forma"]:checked');
    if (!formaChecked) {
      mostrarFeedback("Selecione a forma de pagamento (PIX, Crédito, Débito ou Dinheiro).", "error");
      return;
    }

    const statusChecked = document.querySelector('input[name="forn-status-pag"]:checked');
    const valorNum = parseFloat(String(inpFornValor.value).replace(",", "."));
    if (isNaN(valorNum) || valorNum <= 0) {
      mostrarFeedback("Informe um valor válido.", "error");
      return;
    }

    try {
      const btnSubmit = document.getElementById("btn-salvar-fornecedor");
      btnSubmit.disabled = true;
      btnSubmit.textContent = "SALVANDO...";

      const criados = await window.DB.criarLancamentoFornecedor(
        {
          fornecedor_id: inpFornId.value,
          chave_pix: inpFornPix.value.trim(),
          empresa_ids: empresaIds,
          data_compra: inpFornData.value,
          descricao: inpFornDesc.value,
          forma_pagamento: formaChecked.value,
          status_pagamento: statusChecked ? statusChecked.value : "PENDENTE",
          valor: valorNum
        },
        sessao
      );

      btnSubmit.disabled = false;
      btnSubmit.textContent = "SALVAR LANÇAMENTO DE FORNECEDOR";

      const dataMantida = inpFornData.value;
      formFornecedor.reset();
      comboForn.clearSelection(false);
      inpFornData.value = dataMantida;
      document.getElementById("forn-pag-pendente").checked = true;
      pickerFornEmpresas.reset();

      const msg = criados.length > 1
        ? `Lançamento de fornecedor dividido automaticamente entre ${criados.length} empresas!`
        : `Lançamento de fornecedor registrado com sucesso!`;
      mostrarFeedback(msg, "success");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      const btnSubmit = document.getElementById("btn-salvar-fornecedor");
      btnSubmit.disabled = false;
      btnSubmit.textContent = "SALVAR LANÇAMENTO DE FORNECEDOR";
      mostrarFeedback(err.message || "Erro ao salvar lançamento de fornecedor.", "error");
    }
  });

  // Envio do formulário de Compra Avulsa / Cupom (com Rateio Automático)
  formCompraAvulsa.addEventListener("submit", async (e) => {
    e.preventDefault();
    feedbackBox.classList.add("hidden");

    const sessao = window.DB.getSessao("LANCADOR");
    if (!sessao) {
      atualizarTelaPorSessao();
      return;
    }

    const empresaIds = pickerCmpEmpresas.getSelectedIds();
    if (empresaIds.length === 0) {
      mostrarFeedback("Selecione pelo menos uma empresa para esta compra.", "error");
      return;
    }

    const formaChecked = document.querySelector('input[name="cmp-forma"]:checked');
    const valorNum = parseFloat(String(inpCmpValor.value).replace(",", "."));
    if (isNaN(valorNum) || valorNum <= 0) {
      mostrarFeedback("Informe um valor total válido para a compra.", "error");
      return;
    }

    try {
      const btnSubmit = document.getElementById("btn-salvar-compra-avulsa");
      btnSubmit.disabled = true;
      btnSubmit.textContent = "SALVANDO...";

      const criados = await window.DB.criarCompraAvulsaRateada(
        {
          empresa_ids: empresaIds,
          tipo_documento: selCmpTipo.value,
          numero_documento: inpCmpNumero.value.trim(),
          estabelecimento: inpCmpEstab.value.trim(),
          descricao: inpCmpDesc.value.trim(),
          forma_pagamento: formaChecked ? formaChecked.value : "Cartão de Crédito",
          data_compra: inpCmpData.value,
          valor_total: valorNum
        },
        sessao
      );

      btnSubmit.disabled = false;
      btnSubmit.textContent = "SALVAR COMPRA / COMPROVANTE";

      const dataMantida = inpCmpData.value;
      formCompraAvulsa.reset();
      comboCmpEstab.clearSelection(false);
      inpCmpData.value = dataMantida;
      document.getElementById("cmp-forma-credito").checked = true;
      ocrStatusBox.classList.add("hidden");
      if (ocrCandidatesBox) ocrCandidatesBox.classList.add("hidden");
      pickerCmpEmpresas.reset();

      const msgRateio = criados.length > 1
        ? `Compra registrada e dividida automaticamente entre ${criados.length} empresas!`
        : `Compra registrada com sucesso!`;
      mostrarFeedback(msgRateio, "success");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      const btnSubmit = document.getElementById("btn-salvar-compra-avulsa");
      btnSubmit.disabled = false;
      btnSubmit.textContent = "SALVAR COMPRA / COMPROVANTE";
      mostrarFeedback(err.message || "Erro ao salvar compra avulsa.", "error");
    }
  });

  function mostrarFeedback(msg, tipo) {
    feedbackBox.textContent = msg;
    feedbackBox.className = `toast-feedback ${tipo}`;
    feedbackBox.classList.remove("hidden");
    if (tipo === "success") {
      setTimeout(() => {
        feedbackBox.classList.add("hidden");
      }, 4500);
    }
  }

  atualizarTelaPorSessao();
});
