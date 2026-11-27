// ============================================================================
// CAMADA DE DADOS E AUTENTICAÇÃO (SUPABASE + CACHE LOCAL SINCRONIZADO)
// Compartilhada entre o Módulo de Lançamentos (/lancamentos) e o ADM (/adm)
// ============================================================================

(function () {
  const STORAGE_KEYS = {
    SUPABASE_CREDS: "cse_supabase_creds_v1",
    DATA_STORE: "cse_datastore_v2",
    DATA_STORE_SANDBOX: "cse_datastore_local_sandbox_v1",
    SESSION_LANCADOR: "cse_session_lancador_v1",
    SESSION_ADM: "cse_session_adm_v1"
  };

  let supabaseClient = null;
  let isCloudConnected = false;

  function isSandboxMode() {
    return Boolean(window.APP_CONFIG && window.APP_CONFIG.LOCAL_SANDBOX_MODE === true);
  }

  function getActiveStoreKey() {
    return isSandboxMode() ? STORAGE_KEYS.DATA_STORE_SANDBOX : STORAGE_KEYS.DATA_STORE;
  }

  function getInitialStore() {
    const now = new Date().toISOString();
    const hoje = now.slice(0, 10);

    if (isSandboxMode()) {
      return {
        empresas: [
          { id: "emp_1", nome: "MAMMA GOURMET", cnpj: "", ativo: true, criado_em: now },
          { id: "emp_2", nome: "APL GRANJA", cnpj: "", ativo: true, criado_em: now }
        ],
        cargos: [
          { id: "crg_1", nome: "Garçom", ativo: true, criado_em: now },
          { id: "crg_2", nome: "Cozinheiro", ativo: true, criado_em: now },
          { id: "crg_3", nome: "Auxiliar de Cozinha", ativo: true, criado_em: now }
        ],
        colaboradores: [
          { id: "col_1", nome: "Lucas Ferreira", cargo_id: "crg_1", cargo_nome: "Garçom", documento: "123.456.789-00", telefone: "", ativo: true, criado_em: now },
          { id: "col_2", nome: "Mariana Costa", cargo_id: "crg_2", cargo_nome: "Cozinheiro", documento: "234.567.890-11", telefone: "", ativo: true, criado_em: now },
          { id: "col_3", nome: "Rafael Mendes", cargo_id: "crg_3", cargo_nome: "Auxiliar de Cozinha", documento: "345.678.901-22", telefone: "", ativo: true, criado_em: now }
        ],
        tabela_valores: [
          { id: "val_1", empresa_id: "emp_1", empresa_nome: "MAMMA GOURMET", cargo_id: "crg_1", cargo_nome: "Garçom", valor: 150, atualizado_em: now },
          { id: "val_2", empresa_id: "emp_1", empresa_nome: "MAMMA GOURMET", cargo_id: "crg_2", cargo_nome: "Cozinheiro", valor: 200, atualizado_em: now },
          { id: "val_3", empresa_id: "emp_2", empresa_nome: "APL GRANJA", cargo_id: "crg_1", cargo_nome: "Garçom", valor: 160, atualizado_em: now },
          { id: "val_4", empresa_id: "emp_2", empresa_nome: "APL GRANJA", cargo_id: "crg_3", cargo_nome: "Auxiliar de Cozinha", valor: 130, atualizado_em: now }
        ],
        usuarios: [
          { id: "usr_admin_1", nome: "ANDRE SILVA", login: "andre", senha: "982185", perfil: "ADM", pode_lancar_fornecedor: true, ativo: true, criado_em: now },
          { id: "usr_lanc_1", nome: "Operador Comum (Teste)", login: "operador", senha: "123", perfil: "LANCADOR", pode_lancar_fornecedor: false, ativo: true, criado_em: now }
        ],
        lancamentos: [
          {
            id: "lnc_sandbox_1",
            colaborador_id: "col_1",
            colaborador_nome: "Lucas Ferreira",
            cargo_id: "crg_1",
            cargo_nome: "Garçom",
            empresa_id: "emp_1",
            empresa_nome: "MAMMA GOURMET",
            data_trabalho: hoje,
            turno: "Noite",
            motivo: "Cobertura de folga (Exemplo Local)",
            valor_tabela: 150,
            valor: 150,
            valor_alterado_manual: false,
            solicitante_id: "usr_admin_1",
            solicitante_nome: "ANDRE SILVA",
            lancado_por_id: "usr_admin_1",
            lancado_por_nome: "ANDRE SILVA",
            lancado_por_login: "andre",
            status_lancamento: "ATIVO",
            status_pagamento: "PAGO",
            data_pagamento: now,
            fechamento_ref: "Teste Local",
            conservar_legal: false,
            historico: [{ data: now, acao: "CRIAÇÃO", usuario: "ANDRE SILVA (andre)", detalhes: "Registro de exemplo local" }],
            criado_em: now,
            atualizado_em: now
          }
        ],
        fornecedores: [
          { id: "forn_1", nome: "Hortifruti Boa Mesa", chave_pix: "11999990001", documento: "12.345.678/0001-90", telefone: "(11) 99999-0001", ativo: true, criado_em: now },
          { id: "forn_2", nome: "Distribuidora Bebidas Sul", chave_pix: "financeiro@bebidassul.com.br", documento: "98.765.432/0001-10", telefone: "(11) 98888-0002", ativo: true, criado_em: now }
        ],
        lancamentos_fornecedores: [
          {
            id: "lforn_sandbox_1",
            fornecedor_id: "forn_1",
            fornecedor_nome: "Hortifruti Boa Mesa",
            chave_pix: "11999990001",
            empresa_id: "emp_1",
            empresa_nome: "MAMMA GOURMET",
            data_compra: hoje,
            descricao: "Verduras e legumes frescos (Exemplo Local)",
            forma_pagamento: "PIX",
            valor: 320.5,
            solicitante_id: "usr_admin_1",
            solicitante_nome: "ANDRE SILVA",
            lancado_por_id: "usr_admin_1",
            lancado_por_nome: "ANDRE SILVA",
            lancado_por_login: "andre",
            status_lancamento: "ATIVO",
            status_pagamento: "PAGO",
            data_pagamento: now,
            historico: [{ data: now, acao: "CRIAÇÃO", usuario: "ANDRE SILVA (andre)", detalhes: "Lançamento de fornecedor de exemplo local" }],
            criado_em: now,
            atualizado_em: now
          }
        ],
        compras_avulsas: [
          {
            id: "cmp_sandbox_1",
            rateio_grupo_id: "rat_sandbox_1",
            rateio_indice: 1,
            rateio_total_empresas: 2,
            empresa_id: "emp_1",
            empresa_nome: "MAMMA GOURMET",
            tipo_documento: "Cupom Fiscal",
            numero_documento: "004829",
            descricao: "Atacadão — Descartáveis e limpeza (Exemplo Rateio)",
            forma_pagamento: "Cartão de Crédito",
            data_compra: hoje,
            valor_total_compra: 250.0,
            valor_empresa: 125.0,
            lancado_por_id: "usr_admin_1",
            lancado_por_nome: "ANDRE SILVA",
            lancado_por_login: "andre",
            status_lancamento: "ATIVO",
            criado_em: now,
            atualizado_em: now
          },
          {
            id: "cmp_sandbox_2",
            rateio_grupo_id: "rat_sandbox_1",
            rateio_indice: 2,
            rateio_total_empresas: 2,
            empresa_id: "emp_2",
            empresa_nome: "APL GRANJA",
            tipo_documento: "Cupom Fiscal",
            numero_documento: "004829",
            descricao: "Atacadão — Descartáveis e limpeza (Exemplo Rateio)",
            forma_pagamento: "Cartão de Crédito",
            data_compra: hoje,
            valor_total_compra: 250.0,
            valor_empresa: 125.0,
            lancado_por_id: "usr_admin_1",
            lancado_por_nome: "ANDRE SILVA",
            lancado_por_login: "andre",
            status_lancamento: "ATIVO",
            criado_em: now,
            atualizado_em: now
          }
        ]
      };
    }

    return {
      empresas: [],
      cargos: [],
      colaboradores: [],
      tabela_valores: [],
      usuarios: [
        { id: "usr_admin_1", nome: "ANDRE SILVA", login: "andre", senha: "982185", perfil: "ADM", pode_lancar_fornecedor: true, ativo: true, criado_em: now }
      ],
      lancamentos: [],
      fornecedores: [],
      lancamentos_fornecedores: [],
      compras_avulsas: []
    };
  }

  function loadLocalStore() {
    try {
      const key = getActiveStoreKey();
      const raw = localStorage.getItem(key);
      if (!raw) {
        const init = getInitialStore();
        localStorage.setItem(key, JSON.stringify(init));
        return init;
      }
      const parsed = JSON.parse(raw);
      const init = getInitialStore();
      return {
        empresas: Array.isArray(parsed.empresas) ? parsed.empresas : init.empresas,
        cargos: Array.isArray(parsed.cargos) ? parsed.cargos : init.cargos,
        colaboradores: Array.isArray(parsed.colaboradores) ? parsed.colaboradores : init.colaboradores,
        tabela_valores: Array.isArray(parsed.tabela_valores) ? parsed.tabela_valores : init.tabela_valores,
        usuarios: Array.isArray(parsed.usuarios) && parsed.usuarios.length > 0 ? parsed.usuarios : init.usuarios,
        lancamentos: Array.isArray(parsed.lancamentos) ? parsed.lancamentos : init.lancamentos,
        fornecedores: Array.isArray(parsed.fornecedores) ? parsed.fornecedores : init.fornecedores,
        lancamentos_fornecedores: Array.isArray(parsed.lancamentos_fornecedores) ? parsed.lancamentos_fornecedores : init.lancamentos_fornecedores,
        compras_avulsas: Array.isArray(parsed.compras_avulsas) ? parsed.compras_avulsas : init.compras_avulsas
      };
    } catch (e) {
      console.error("Erro ao carregar store local:", e);
      return getInitialStore();
    }
  }

  function saveLocalStore(store, skipSandboxPush = false) {
    localStorage.setItem(getActiveStoreKey(), JSON.stringify(store));
    if (isSandboxMode() && !skipSandboxPush && typeof fetch === "function") {
      try {
        fetch("/api/local-sandbox", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(store),
          keepalive: true
        }).catch(() => {});
      } catch (e) {}
    }
  }

  async function syncFromLocalSandboxServer() {
    if (!isSandboxMode() || typeof fetch !== "function") return loadLocalStore();
    try {
      const resp = await fetch(`/api/local-sandbox?t=${Date.now()}`, { cache: "no-store" });
      if (resp.ok) {
        const data = await resp.json();
        if (data && Array.isArray(data.empresas)) {
          saveLocalStore(data, true);
          return data;
        }
      }
    } catch (e) {}
    const local = loadLocalStore();
    saveLocalStore(local, false);
    return local;
  }

  function getSupabaseCredentials() {
    const cfgUrl = (window.APP_CONFIG && window.APP_CONFIG.SUPABASE_URL || "").trim();
    const cfgKey = (window.APP_CONFIG && window.APP_CONFIG.SUPABASE_ANON_KEY || "").trim();
    if (cfgUrl && cfgKey) {
      return { url: cfgUrl, key: cfgKey, source: "config.js" };
    }
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.SUPABASE_CREDS) || "null");
      if (saved && saved.url && saved.key) {
        return { url: saved.url.trim(), key: saved.key.trim(), source: "painel" };
      }
    } catch (e) {}
    return { url: "", key: "", source: "local" };
  }

  function setSupabaseCredentials(url, key) {
    if (!url || !key) {
      localStorage.removeItem(STORAGE_KEYS.SUPABASE_CREDS);
      supabaseClient = null;
      isCloudConnected = false;
      return;
    }
    localStorage.setItem(STORAGE_KEYS.SUPABASE_CREDS, JSON.stringify({
      url: url.trim(),
      key: key.trim()
    }));
  }

  function mergeListsUnique(localList, cloudList, keyFn) {
    const map = new Map();
    for (const item of (cloudList || [])) {
      if (item) map.set(keyFn(item), item);
    }
    for (const item of (localList || [])) {
      if (item) map.set(keyFn(item), item);
    }
    return Array.from(map.values());
  }

  async function initDatabase() {
    // Remove caches antigos e dados de sandbox local quando em modo produção
    try { localStorage.removeItem("cse_datastore_v1"); } catch (e) {}
    if (!isSandboxMode()) {
      try { localStorage.removeItem(STORAGE_KEYS.DATA_STORE_SANDBOX); } catch (e) {}
    }

    if (isSandboxMode()) {
      supabaseClient = null;
      isCloudConnected = false;
      await syncFromLocalSandboxServer();
      return { mode: "SANDBOX_LOCAL", connected: false, sandbox: true };
    }

    const creds = getSupabaseCredentials();
    if (creds.url && creds.key && window.supabase && typeof window.supabase.createClient === "function") {
      try {
        supabaseClient = window.supabase.createClient(creds.url, creds.key);
        const { data, error } = await supabaseClient.from("usuarios").select("id").limit(1);
        if (!error) {
          isCloudConnected = true;
          await pullAllFromCloud();
          return { mode: "SUPABASE", connected: true, url: creds.url };
        } else {
          console.warn("Aviso ao conectar Supabase (usando cache local):", error.message);
          isCloudConnected = false;
          return { mode: "LOCAL", connected: false, error: error.message };
        }
      } catch (err) {
        console.warn("Falha ao inicializar cliente Supabase:", err);
        isCloudConnected = false;
        return { mode: "LOCAL", connected: false, error: err.message };
      }
    }
    loadLocalStore();
    return { mode: "LOCAL", connected: false };
  }

  async function syncBidirecional() {
    if (!supabaseClient || !isCloudConnected) return loadLocalStore();
    try {
      const local = loadLocalStore();
      const [
        resEmpresas,
        resCargos,
        resColaboradores,
        resValores,
        resUsuarios,
        resLancamentos,
        resFornecedores,
        resLancFornecedores
      ] = await Promise.all([
        supabaseClient.from("empresas").select("*"),
        supabaseClient.from("cargos").select("*"),
        supabaseClient.from("colaboradores").select("*"),
        supabaseClient.from("tabela_valores").select("*"),
        supabaseClient.from("usuarios").select("*"),
        supabaseClient.from("lancamentos").select("*"),
        supabaseClient.from("fornecedores").select("*"),
        supabaseClient.from("lancamentos_fornecedores").select("*")
      ]);

      const merged = {
        empresas: mergeListsUnique(local.empresas, resEmpresas.data || [], x => x.id),
        cargos: mergeListsUnique(local.cargos, resCargos.data || [], x => String(x.nome || "").trim().toLowerCase()),
        colaboradores: mergeListsUnique(local.colaboradores, resColaboradores.data || [], x => x.id),
        tabela_valores: mergeListsUnique(
          local.tabela_valores,
          (resValores.data || []).map(v => ({ ...v, valor: Number(v.valor || 0) })),
          x => `${x.empresa_id}___${x.cargo_id}`
        ),
        usuarios: mergeListsUnique(local.usuarios, resUsuarios.data || [], x => String(x.login || "").trim().toLowerCase()),
        lancamentos: mergeListsUnique(
          local.lancamentos,
          (resLancamentos.data || []).map(l => ({
            ...l,
            valor: Number(l.valor || 0),
            valor_tabela: Number(l.valor_tabela || 0),
            historico: Array.isArray(l.historico) ? l.historico : []
          })),
          x => x.id
        ),
        fornecedores: mergeListsUnique(local.fornecedores, resFornecedores.data || [], x => x.id),
        lancamentos_fornecedores: mergeListsUnique(
          local.lancamentos_fornecedores,
          (resLancFornecedores.data || []).map(l => ({
            ...l,
            valor: Number(l.valor || 0),
            historico: Array.isArray(l.historico) ? l.historico : []
          })),
          x => x.id
        )
      };

      saveLocalStore(merged);
      await enviarLinhasSeguramente(merged);
      return merged;
    } catch (e) {
      console.error("Erro na sincronização bidirecional:", e);
      return loadLocalStore();
    }
  }

  async function enviarLinhasSeguramente(store) {
    if (!supabaseClient) return;

    if (store.empresas && store.empresas.length > 0) {
      await supabaseClient.from("empresas").upsert(store.empresas, { onConflict: "id" });
    }

    const cargosUnicos = mergeListsUnique(store.cargos, [], x => String(x.nome || "").trim().toLowerCase());
    for (const crg of cargosUnicos) {
      const { error } = await supabaseClient.from("cargos").upsert(crg, { onConflict: "id" });
      if (error && error.message.includes("cargos_nome_key")) {
        await supabaseClient.from("cargos").upsert(crg, { onConflict: "nome" });
      }
    }

    if (store.colaboradores && store.colaboradores.length > 0) {
      await supabaseClient.from("colaboradores").upsert(store.colaboradores, { onConflict: "id" });
    }

    const valoresUnicos = mergeListsUnique(store.tabela_valores, [], x => `${x.empresa_id}___${x.cargo_id}`);
    for (const val of valoresUnicos) {
      await supabaseClient
        .from("tabela_valores")
        .delete()
        .eq("empresa_id", val.empresa_id)
        .eq("cargo_id", val.cargo_id)
        .neq("id", val.id);

      const { error } = await supabaseClient
        .from("tabela_valores")
        .upsert(val, { onConflict: "id" });

      if (error) {
        await supabaseClient
          .from("tabela_valores")
          .upsert(val, { onConflict: "empresa_id,cargo_id" });
      }
    }

    const usuariosUnicos = mergeListsUnique(store.usuarios, [], x => String(x.login || "").trim().toLowerCase());
    for (const usr of usuariosUnicos) {
      await supabaseClient
        .from("usuarios")
        .delete()
        .eq("login", usr.login)
        .neq("id", usr.id);
      await supabaseClient.from("usuarios").upsert(usr, { onConflict: "id" });
    }

    if (store.lancamentos && store.lancamentos.length > 0) {
      await supabaseClient.from("lancamentos").upsert(store.lancamentos, { onConflict: "id" });
    }

    if (store.fornecedores && store.fornecedores.length > 0) {
      await supabaseClient.from("fornecedores").upsert(store.fornecedores, { onConflict: "id" });
    }

    if (store.lancamentos_fornecedores && store.lancamentos_fornecedores.length > 0) {
      await supabaseClient.from("lancamentos_fornecedores").upsert(store.lancamentos_fornecedores, { onConflict: "id" });
    }

    if (store.compras_avulsas && store.compras_avulsas.length > 0) {
      await supabaseClient.from("compras_avulsas").upsert(store.compras_avulsas, { onConflict: "id" });
    }
  }

  async function pullAllFromCloud() {
    if (isSandboxMode()) {
      return await syncFromLocalSandboxServer();
    }
    if (!supabaseClient || !isCloudConnected) return loadLocalStore();
    try {
      const [
        resEmpresas,
        resCargos,
        resColaboradores,
        resValores,
        resUsuarios,
        resLancamentos,
        resFornecedores,
        resLancFornecedores,
        resComprasAvulsas
      ] = await Promise.all([
        supabaseClient.from("empresas").select("*").order("nome"),
        supabaseClient.from("cargos").select("*").order("nome"),
        supabaseClient.from("colaboradores").select("*").order("nome"),
        supabaseClient.from("tabela_valores").select("*"),
        supabaseClient.from("usuarios").select("*").order("nome"),
        supabaseClient.from("lancamentos").select("*").order("data_trabalho", { ascending: false }),
        supabaseClient.from("fornecedores").select("*").order("nome"),
        supabaseClient.from("lancamentos_fornecedores").select("*").order("data_compra", { ascending: false }),
        supabaseClient.from("compras_avulsas").select("*").order("data_compra", { ascending: false })
      ]);

      // Remove automaticamente qualquer dado de demonstração antigo caso alguma aba antiga tenha reenviado
      const nomesColabDemo = new Set(["carlos eduardo silva", "fernanda oliveira santos", "marcos vinícius souza"]);
      const loginsDemo = new Set(["joao", "maria", "admin"]);
      const idsLancDemo = new Set(["lnc_demo_1", "lnc_demo_2", "lnc_1794670253992_9d1em"]);

      const colabsLimpos = [];
      for (const c of (resColaboradores.data || [])) {
        if (nomesColabDemo.has(String(c.nome || "").trim().toLowerCase())) {
          supabaseClient.from("colaboradores").delete().eq("id", c.id).then(() => {});
        } else {
          colabsLimpos.push(c);
        }
      }

      const usuariosLimpos = [];
      for (const u of (resUsuarios.data || [])) {
        if (loginsDemo.has(String(u.login || "").trim().toLowerCase())) {
          supabaseClient.from("usuarios").delete().eq("id", u.id).then(() => {});
        } else {
          usuariosLimpos.push(u);
        }
      }

      const empresasLimpas = [];
      for (const e of (resEmpresas.data || [])) {
        if (e.id === "emp_1" && e.nome === "Matriz - Unidade Central") {
          e.nome = "MAMMA GOURMET";
          e.cnpj = "";
          supabaseClient.from("empresas").update({ nome: "MAMMA GOURMET", cnpj: "" }).eq("id", "emp_1").then(() => {});
        }
        if (e.id === "emp_2" && e.nome === "Filial Sul - Eventos & Serviços") {
          e.nome = "APL GRANJA";
          e.cnpj = "";
          supabaseClient.from("empresas").update({ nome: "APL GRANJA", cnpj: "" }).eq("id", "emp_2").then(() => {});
        }
        empresasLimpas.push(e);
      }

      const lancamentosLimpos = [];
      for (const l of (resLancamentos.data || [])) {
        if (idsLancDemo.has(l.id) || nomesColabDemo.has(String(l.colaborador_nome || "").trim().toLowerCase())) {
          supabaseClient.from("lancamentos").delete().eq("id", l.id).then(() => {});
        } else {
          lancamentosLimpos.push({
            ...l,
            valor: Number(l.valor || 0),
            valor_tabela: Number(l.valor_tabela || 0),
            historico: Array.isArray(l.historico) ? l.historico : []
          });
        }
      }

      const local = loadLocalStore();
      const updated = {
        empresas: !resEmpresas.error ? empresasLimpas : local.empresas,
        cargos: !resCargos.error && resCargos.data ? resCargos.data : local.cargos,
        colaboradores: !resColaboradores.error ? colabsLimpos : local.colaboradores,
        tabela_valores: !resValores.error && resValores.data ? resValores.data.map(v => ({
          ...v,
          empresa_nome: v.empresa_id === "emp_1" ? "MAMMA GOURMET" : (v.empresa_id === "emp_2" ? "APL GRANJA" : v.empresa_nome),
          valor: Number(v.valor || 0)
        })) : local.tabela_valores,
        usuarios: !resUsuarios.error && usuariosLimpos.length > 0 ? usuariosLimpos : local.usuarios,
        lancamentos: !resLancamentos.error ? lancamentosLimpos : local.lancamentos,
        fornecedores: !resFornecedores.error && resFornecedores.data ? resFornecedores.data : local.fornecedores,
        lancamentos_fornecedores: !resLancFornecedores.error && resLancFornecedores.data ? resLancFornecedores.data.map(l => ({
          ...l,
          valor: Number(l.valor || 0),
          historico: Array.isArray(l.historico) ? l.historico : []
        })) : local.lancamentos_fornecedores,
        compras_avulsas: !resComprasAvulsas.error && resComprasAvulsas.data ? resComprasAvulsas.data.map(c => ({
          ...c,
          valor_total_compra: Number(c.valor_total_compra || 0),
          valor_empresa: Number(c.valor_empresa || 0)
        })) : local.compras_avulsas
      };
      saveLocalStore(updated);
      return updated;
    } catch (e) {
      console.error("Erro ao sincronizar do Supabase:", e);
      return loadLocalStore();
    }
  }

  async function pushLocalStoreToCloud() {
    if (!supabaseClient) throw new Error("Cliente Supabase não configurado.");
    const store = loadLocalStore();
    await enviarLinhasSeguramente(store);
    isCloudConnected = true;
    await pullAllFromCloud();
    return true;
  }

  function generateId(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  }

  async function upsertItem(table, item) {
    const store = loadLocalStore();
    const list = store[table] || [];
    const idx = list.findIndex(x => x.id === item.id);
    if (idx >= 0) {
      list[idx] = { ...list[idx], ...item };
    } else {
      list.push(item);
    }
    store[table] = list;
    saveLocalStore(store);

    if (supabaseClient && isCloudConnected) {
      if (table === "tabela_valores") {
        await supabaseClient
          .from("tabela_valores")
          .delete()
          .eq("empresa_id", item.empresa_id)
          .eq("cargo_id", item.cargo_id)
          .neq("id", item.id);
      }
      const { error } = await supabaseClient.from(table).upsert(item, { onConflict: "id" });
      if (error) console.error(`Erro ao salvar no Supabase (${table}):`, error.message);
    }
    return item;
  }

  async function deleteItem(table, id) {
    const store = loadLocalStore();
    store[table] = (store[table] || []).filter(x => x.id !== id);
    saveLocalStore(store);

    if (supabaseClient && isCloudConnected) {
      const { error } = await supabaseClient.from(table).delete().eq("id", id);
      if (error) console.error(`Erro ao excluir no Supabase (${table}):`, error.message);
    }
    return true;
  }

  function buscarValorTabela(empresaId, cargoId) {
    const store = loadLocalStore();
    if (!empresaId || !cargoId) return null;
    const item = store.tabela_valores.find(
      v => v.empresa_id === empresaId && v.cargo_id === cargoId
    );
    return item ? Number(item.valor) : null;
  }

  // Cadastrar Novo Colaborador pelo Celular (Nome + Documento + Cargo)
  async function cadastrarColaboradorRapido(nome, cargoId, documento) {
    const store = loadLocalStore();
    const nomeLimpo = String(nome || "").trim();
    const docLimpo = String(documento || "").trim();
    if (!nomeLimpo) throw new Error("Informe o nome do colaborador.");
    if (!docLimpo) throw new Error("Informe o número do documento do colaborador.");
    const cargo = store.cargos.find(c => c.id === cargoId);
    if (!cargo) throw new Error("Selecione o cargo do colaborador.");

    const novoColab = {
      id: generateId("col"),
      nome: nomeLimpo,
      cargo_id: cargo.id,
      cargo_nome: cargo.nome,
      documento: docLimpo,
      telefone: "",
      ativo: true,
      criado_em: new Date().toISOString()
    };

    return await upsertItem("colaboradores", novoColab);
  }

  async function loginUsuario(login, senha, perfilEsperado) {
    if (isCloudConnected) {
      await pullAllFromCloud();
    }
    const store = loadLocalStore();
    const loginClean = String(login || "").trim().toLowerCase();
    const senhaClean = String(senha || "").trim();

    const user = store.usuarios.find(u => {
      const matchCreds = String(u.login || "").trim().toLowerCase() === loginClean &&
                         String(u.senha || "").trim() === senhaClean &&
                         u.ativo !== false;
      if (!matchCreds) return false;
      if (perfilEsperado === "LANCADOR") {
        return u.perfil === "LANCADOR" || u.perfil === "ADM";
      }
      if (perfilEsperado === "ADM") {
        return u.perfil === "ADM";
      }
      return true;
    });

    if (!user) {
      return { ok: false, message: "Login ou senha inválidos, ou usuário sem permissão para este módulo." };
    }

    const sessionData = {
      id: user.id,
      nome: user.nome,
      login: user.login,
      perfil: user.perfil,
      pode_lancar_fornecedor: user.perfil === "ADM" ? true : Boolean(user.pode_lancar_fornecedor),
      logado_em: new Date().toISOString()
    };

    const sessionKey = perfilEsperado === "ADM" ? STORAGE_KEYS.SESSION_ADM : STORAGE_KEYS.SESSION_LANCADOR;
    localStorage.setItem(sessionKey, JSON.stringify(sessionData));
    return { ok: true, user: sessionData };
  }

  function getSessao(perfil) {
    const sessionKey = perfil === "ADM" ? STORAGE_KEYS.SESSION_ADM : STORAGE_KEYS.SESSION_LANCADOR;
    try {
      return JSON.parse(localStorage.getItem(sessionKey) || "null");
    } catch (e) {
      return null;
    }
  }

  function logout(perfil) {
    const sessionKey = perfil === "ADM" ? STORAGE_KEYS.SESSION_ADM : STORAGE_KEYS.SESSION_LANCADOR;
    localStorage.removeItem(sessionKey);
  }

  async function criarLancamento(dados, usuarioSessao) {
    const store = loadLocalStore();
    const colab = store.colaboradores.find(c => c.id === dados.colaborador_id);
    const emp = store.empresas.find(e => e.id === dados.empresa_id);

    if (!colab) throw new Error("Selecione um colaborador válido.");
    if (!emp) throw new Error("Selecione uma empresa válida.");

    const valorTabela = buscarValorTabela(emp.id, colab.cargo_id);
    const valorFinal = Number(dados.valor);
    const alteradoManual = valorTabela !== null && Math.abs(valorFinal - valorTabela) > 0.009;
    const now = new Date().toISOString();

    const novo = {
      id: generateId("lnc"),
      colaborador_id: colab.id,
      colaborador_nome: colab.nome,
      cargo_id: colab.cargo_id || "",
      cargo_nome: colab.cargo_nome || "",
      empresa_id: emp.id,
      empresa_nome: emp.nome,
      data_trabalho: dados.data_trabalho,
      turno: dados.turno,
      motivo: String(dados.motivo || "").trim(),
      valor_tabela: valorTabela !== null ? valorTabela : valorFinal,
      valor: valorFinal,
      valor_alterado_manual: alteradoManual,
      solicitante_id: usuarioSessao.id,
      solicitante_nome: usuarioSessao.nome,
      lancado_por_id: usuarioSessao.id,
      lancado_por_nome: usuarioSessao.nome,
      lancado_por_login: usuarioSessao.login,
      status_lancamento: "ATIVO",
      status_pagamento: "PENDENTE",
      data_pagamento: null,
      fechamento_ref: "",
      conservar_legal: false,
      historico: [
        {
          data: now,
          acao: "CRIAÇÃO",
          usuario: `${usuarioSessao.nome} (${usuarioSessao.login})`,
          detalhes: `Solicitado e lançado por ${usuarioSessao.nome} — R$ ${valorFinal.toFixed(2).replace(".", ",")}${alteradoManual ? ` (Valor tabela era R$ ${valorTabela.toFixed(2).replace(".", ",")})` : " (Valor automático da tabela)"}`
        }
      ],
      criado_em: now,
      atualizado_em: now
    };

    return await upsertItem("lancamentos", novo);
  }

  async function editarLancamento(id, novosDados, motivoAlteracao, usuarioAdm) {
    const store = loadLocalStore();
    const atual = store.lancamentos.find(l => l.id === id);
    if (!atual) throw new Error("Lançamento não encontrado.");

    const colab = store.colaboradores.find(c => c.id === novosDados.colaborador_id) || {
      id: atual.colaborador_id,
      nome: atual.colaborador_nome,
      cargo_id: atual.cargo_id,
      cargo_nome: atual.cargo_nome
    };
    const emp = store.empresas.find(e => e.id === novosDados.empresa_id) || {
      id: atual.empresa_id,
      nome: atual.empresa_nome
    };

    const mudancas = [];
    if (atual.colaborador_id !== colab.id) mudancas.push(`Colaborador: ${atual.colaborador_nome} -> ${colab.nome}`);
    if (atual.empresa_id !== emp.id) mudancas.push(`Empresa: ${atual.empresa_nome} -> ${emp.nome}`);
    if (atual.data_trabalho !== novosDados.data_trabalho) mudancas.push(`Data: ${atual.data_trabalho} -> ${novosDados.data_trabalho}`);
    if (atual.turno !== novosDados.turno) mudancas.push(`Turno: ${atual.turno} -> ${novosDados.turno}`);
    if (Number(atual.valor) !== Number(novosDados.valor)) mudancas.push(`Valor: R$ ${Number(atual.valor).toFixed(2)} -> R$ ${Number(novosDados.valor).toFixed(2)}`);
    if (atual.motivo !== novosDados.motivo) mudancas.push(`Motivo alterado`);

    const now = new Date().toISOString();
    const historico = Array.isArray(atual.historico) ? [...atual.historico] : [];
    historico.push({
      data: now,
      acao: "ALTERAÇÃO ADM",
      usuario: `${usuarioAdm.nome} (${usuarioAdm.login})`,
      detalhes: `${mudancas.join(" | ") || "Dados revisados"}${motivoAlteracao ? ` — Justificativa: ${motivoAlteracao}` : ""}`
    });

    const atualizado = {
      ...atual,
      colaborador_id: colab.id,
      colaborador_nome: colab.nome,
      cargo_id: colab.cargo_id,
      cargo_nome: colab.cargo_nome,
      empresa_id: emp.id,
      empresa_nome: emp.nome,
      data_trabalho: novosDados.data_trabalho,
      turno: novosDados.turno,
      motivo: novosDados.motivo,
      valor: Number(novosDados.valor),
      conservar_legal: Boolean(novosDados.conservar_legal),
      historico,
      atualizado_em: now
    };

    return await upsertItem("lancamentos", atualizado);
  }

  async function alterarStatusLancamento(id, novoStatus, justificativa, usuarioAdm) {
    const store = loadLocalStore();
    const atual = store.lancamentos.find(l => l.id === id);
    if (!atual) throw new Error("Lançamento não encontrado.");

    const now = new Date().toISOString();
    const historico = Array.isArray(atual.historico) ? [...atual.historico] : [];
    historico.push({
      data: now,
      acao: novoStatus === "CANCELADO" ? "CANCELAMENTO" : "REATIVAÇÃO",
      usuario: `${usuarioAdm.nome} (${usuarioAdm.login})`,
      detalhes: justificativa || `Status alterado para ${novoStatus}`
    });

    const atualizado = {
      ...atual,
      status_lancamento: novoStatus,
      historico,
      atualizado_em: now
    };
    return await upsertItem("lancamentos", atualizado);
  }

  async function alterarStatusPagamento(ids, novoStatusPagamento, fechamentoRef, usuarioAdm) {
    const store = loadLocalStore();
    const now = new Date().toISOString();
    const idList = Array.isArray(ids) ? ids : [ids];
    const atualizados = [];

    for (const id of idList) {
      const atual = store.lancamentos.find(l => l.id === id);
      if (!atual || atual.status_lancamento === "CANCELADO") continue;
      if (atual.status_pagamento === novoStatusPagamento && !fechamentoRef) continue;

      const historico = Array.isArray(atual.historico) ? [...atual.historico] : [];
      historico.push({
        data: now,
        acao: novoStatusPagamento === "PAGO" ? "PAGAMENTO REALIZADO" : "PAGAMENTO PENDENTE",
        usuario: `${usuarioAdm.nome} (${usuarioAdm.login})`,
        detalhes: `Marcado como ${novoStatusPagamento}${fechamentoRef ? ` (${fechamentoRef})` : ""}`
      });

      const itemAtualizado = {
        ...atual,
        status_pagamento: novoStatusPagamento,
        data_pagamento: novoStatusPagamento === "PAGO" ? now : null,
        fechamento_ref: fechamentoRef || atual.fechamento_ref || "",
        historico,
        atualizado_em: now
      };
      atualizados.push(itemAtualizado);
    }

    for (const item of atualizados) {
      await upsertItem("lancamentos", item);
    }
    return atualizados.length;
  }

  function analisarRetencao30Dias() {
    const store = loadLocalStore();
    const diasLimite = (window.APP_CONFIG && window.APP_CONFIG.RETENCAO_DIAS) || 30;
    const agoraMs = Date.now();

    const antigos = [];
    const expurgaveis = [];
    const protegidos = [];

    for (const l of store.lancamentos) {
      const criadoMs = new Date(l.criado_em || l.data_trabalho).getTime();
      const idadeDias = Math.floor((agoraMs - criadoMs) / (24 * 60 * 60 * 1000));
      if (idadeDias >= diasLimite) {
        antigos.push({ ...l, idadeDias });
        const temPendencia = l.status_pagamento === "PENDENTE" && l.status_lancamento === "ATIVO";
        const temObrigacaoLegal = Boolean(l.conservar_legal);
        if (temPendencia || temObrigacaoLegal) {
          protegidos.push({
            ...l,
            idadeDias,
            motivoProtecao: temPendencia ? "Pagamento Pendente" : "Retenção Legal / Financeira"
          });
        } else {
          expurgaveis.push({ ...l, idadeDias });
        }
      }
    }

    return {
      diasLimite,
      totalAntigos: antigos.length,
      expurgaveis,
      protegidos
    };
  }

  async function executarExpurgoSeguro(idsParaRemover) {
    for (const id of idsParaRemover) {
      const store = loadLocalStore();
      const item = store.lancamentos.find(l => l.id === id);
      if (!item) continue;
      if (item.status_pagamento === "PENDENTE" && item.status_lancamento === "ATIVO") continue;
      if (item.conservar_legal) continue;
      await deleteItem("lancamentos", id);
    }
    return true;
  }

  // ==========================================================================
  // MÓDULO DE FORNECEDORES E PRODUTOS (SEPARADO DE COLABORADORES)
  // ==========================================================================
  async function cadastrarFornecedorRapido(nome, chavePix, documento = "", telefone = "") {
    const nomeLimpo = String(nome || "").trim();
    const pixLimpo = String(chavePix || "").trim();
    if (!nomeLimpo) throw new Error("Informe o nome do fornecedor.");

    const novoForn = {
      id: generateId("forn"),
      nome: nomeLimpo,
      chave_pix: pixLimpo,
      documento: String(documento || "").trim(),
      telefone: String(telefone || "").trim(),
      ativo: true,
      criado_em: new Date().toISOString()
    };
    return await upsertItem("fornecedores", novoForn);
  }

  async function criarLancamentoFornecedor(dados, usuarioSessao) {
    const store = loadLocalStore();
    const forn = store.fornecedores.find(f => f.id === dados.fornecedor_id);
    if (!forn) throw new Error("Selecione um fornecedor válido.");

    const empresaIds = Array.isArray(dados.empresa_ids) && dados.empresa_ids.length > 0
      ? dados.empresa_ids.filter(Boolean)
      : (dados.empresa_id ? [dados.empresa_id] : []);
    const empresas = empresaIds.map(id => store.empresas.find(e => e.id === id)).filter(Boolean);
    if (empresas.length === 0) throw new Error("Selecione pelo menos uma empresa válida.");

    const valorTotal = Number(dados.valor);
    if (isNaN(valorTotal) || valorTotal <= 0) throw new Error("Informe um valor válido.");

    const statusPag = dados.status_pagamento === "PAGO" ? "PAGO" : "PENDENTE";
    const now = new Date().toISOString();
    const chavePixUsada = String(dados.chave_pix !== undefined ? dados.chave_pix : (forn.chave_pix || "")).trim();

    // Atualiza chave PIX no cadastro do fornecedor caso tenha sido preenchida pela primeira vez
    if (chavePixUsada && !forn.chave_pix) {
      await upsertItem("fornecedores", { ...forn, chave_pix: chavePixUsada });
    }

    // Divisão exata em centavos para rateio igualitário entre as empresas selecionadas
    const totalCentavos = Math.round(valorTotal * 100);
    const qtd = empresas.length;
    const baseCentavos = Math.floor(totalCentavos / qtd);
    const restoCentavos = totalCentavos - (baseCentavos * qtd);
    const grupoId = qtd > 1 ? generateId("ratf") : "";
    const descBase = String(dados.descricao || "").trim();
    const criados = [];

    for (let i = 0; i < qtd; i++) {
      const emp = empresas[i];
      const centavosEmp = baseCentavos + (i < restoCentavos ? 1 : 0);
      const valorEmpresa = Number((centavosEmp / 100).toFixed(2));
      const tagRateio = qtd > 1 ? ` [Rateio ${i + 1}/${qtd} — Total R$ ${valorTotal.toFixed(2).replace(".", ",")}]` : "";

      const novo = {
        id: generateId("lforn"),
        rateio_grupo_id: grupoId,
        rateio_indice: i + 1,
        rateio_total_empresas: qtd,
        valor_total_compra: Number(valorTotal.toFixed(2)),
        fornecedor_id: forn.id,
        fornecedor_nome: forn.nome,
        chave_pix: chavePixUsada,
        empresa_id: emp.id,
        empresa_nome: emp.nome,
        data_compra: dados.data_compra,
        descricao: `${descBase}${tagRateio}`,
        forma_pagamento: dados.forma_pagamento || "PIX",
        valor: valorEmpresa,
        solicitante_id: usuarioSessao.id,
        solicitante_nome: usuarioSessao.nome,
        lancado_por_id: usuarioSessao.id,
        lancado_por_nome: usuarioSessao.nome,
        lancado_por_login: usuarioSessao.login,
        status_lancamento: "ATIVO",
        status_pagamento: statusPag,
        data_pagamento: statusPag === "PAGO" ? now : null,
        historico: [
          {
            data: now,
            acao: "CRIAÇÃO",
            usuario: `${usuarioSessao.nome} (${usuarioSessao.login})`,
            detalhes: `Fornecedor: ${forn.nome} | Forma: ${dados.forma_pagamento || "PIX"} | Status: ${statusPag} — R$ ${valorEmpresa.toFixed(2).replace(".", ",")}${tagRateio}`
          }
        ],
        criado_em: now,
        atualizado_em: now
      };

      await upsertItem("lancamentos_fornecedores", novo);
      criados.push(novo);
    }

    return criados;
  }

  async function editarLancamentoFornecedor(id, novosDados, motivoAlteracao, usuarioAdm) {
    const store = loadLocalStore();
    const atual = store.lancamentos_fornecedores.find(l => l.id === id);
    if (!atual) throw new Error("Lançamento de fornecedor não encontrado.");

    const forn = store.fornecedores.find(f => f.id === novosDados.fornecedor_id) || {
      id: atual.fornecedor_id,
      nome: atual.fornecedor_nome,
      chave_pix: atual.chave_pix
    };
    const emp = store.empresas.find(e => e.id === novosDados.empresa_id) || {
      id: atual.empresa_id,
      nome: atual.empresa_nome
    };

    const mudancas = [];
    if (atual.fornecedor_id !== forn.id) mudancas.push(`Fornecedor: ${atual.fornecedor_nome} -> ${forn.nome}`);
    if (atual.empresa_id !== emp.id) mudancas.push(`Empresa: ${atual.empresa_nome} -> ${emp.nome}`);
    if (atual.data_compra !== novosDados.data_compra) mudancas.push(`Data: ${atual.data_compra} -> ${novosDados.data_compra}`);
    if (atual.forma_pagamento !== novosDados.forma_pagamento) mudancas.push(`Forma: ${atual.forma_pagamento} -> ${novosDados.forma_pagamento}`);
    if (Number(atual.valor) !== Number(novosDados.valor)) mudancas.push(`Valor: R$ ${Number(atual.valor).toFixed(2)} -> R$ ${Number(novosDados.valor).toFixed(2)}`);
    if (atual.descricao !== novosDados.descricao) mudancas.push("Descrição alterada");

    const now = new Date().toISOString();
    const historico = Array.isArray(atual.historico) ? [...atual.historico] : [];
    historico.push({
      data: now,
      acao: "ALTERAÇÃO ADM",
      usuario: `${usuarioAdm.nome} (${usuarioAdm.login})`,
      detalhes: `${mudancas.join(" | ") || "Dados revisados"}${motivoAlteracao ? ` — Justificativa: ${motivoAlteracao}` : ""}`
    });

    const atualizado = {
      ...atual,
      fornecedor_id: forn.id,
      fornecedor_nome: forn.nome,
      chave_pix: String(novosDados.chave_pix !== undefined ? novosDados.chave_pix : forn.chave_pix || "").trim(),
      empresa_id: emp.id,
      empresa_nome: emp.nome,
      data_compra: novosDados.data_compra,
      descricao: String(novosDados.descricao || "").trim(),
      forma_pagamento: novosDados.forma_pagamento,
      valor: Number(novosDados.valor),
      historico,
      atualizado_em: now
    };
    return await upsertItem("lancamentos_fornecedores", atualizado);
  }

  async function alterarStatusLancamentoFornecedor(id, novoStatus, justificativa, usuarioAdm) {
    const store = loadLocalStore();
    const atual = store.lancamentos_fornecedores.find(l => l.id === id);
    if (!atual) throw new Error("Lançamento de fornecedor não encontrado.");

    const now = new Date().toISOString();
    const historico = Array.isArray(atual.historico) ? [...atual.historico] : [];
    historico.push({
      data: now,
      acao: novoStatus === "CANCELADO" ? "CANCELAMENTO" : "REATIVAÇÃO",
      usuario: `${usuarioAdm.nome} (${usuarioAdm.login})`,
      detalhes: justificativa || `Status alterado para ${novoStatus}`
    });

    return await upsertItem("lancamentos_fornecedores", {
      ...atual,
      status_lancamento: novoStatus,
      historico,
      atualizado_em: now
    });
  }

  async function alterarStatusPagamentoFornecedor(ids, novoStatusPagamento, usuarioAdm) {
    const store = loadLocalStore();
    const now = new Date().toISOString();
    const idList = Array.isArray(ids) ? ids : [ids];
    const atualizados = [];

    for (const id of idList) {
      const atual = store.lancamentos_fornecedores.find(l => l.id === id);
      if (!atual || atual.status_lancamento === "CANCELADO") continue;
      if (atual.status_pagamento === novoStatusPagamento) continue;

      const historico = Array.isArray(atual.historico) ? [...atual.historico] : [];
      historico.push({
        data: now,
        acao: novoStatusPagamento === "PAGO" ? "PAGAMENTO REALIZADO" : "PAGAMENTO PENDENTE",
        usuario: `${usuarioAdm.nome} (${usuarioAdm.login})`,
        detalhes: `Marcado como ${novoStatusPagamento}`
      });

      atualizados.push({
        ...atual,
        status_pagamento: novoStatusPagamento,
        data_pagamento: novoStatusPagamento === "PAGO" ? now : null,
        historico,
        atualizado_em: now
      });
    }

    for (const item of atualizados) {
      await upsertItem("lancamentos_fornecedores", item);
    }
    return atualizados.length;
  }

  // Atualiza data de pagamento em lote a partir do Recibo (sincroniza com Relatórios)
  async function atualizarDataPagamentoEmLote(table, ids, dataIso, usuarioAdm) {
    if (table !== "lancamentos" && table !== "lancamentos_fornecedores") {
      throw new Error("Tabela inválida para atualização de data de pagamento.");
    }
    const store = loadLocalStore();
    const list = store[table] || [];
    const idList = Array.isArray(ids) ? ids : [ids];
    const now = new Date().toISOString();
    const dataLimpa = String(dataIso || "").trim();
    const novaDataIso = dataLimpa ? `${dataLimpa.slice(0, 10)}T12:00:00.000Z` : null;
    let count = 0;

    for (const id of idList) {
      const atual = list.find(l => l.id === id);
      if (!atual || atual.status_lancamento === "CANCELADO") continue;

      const historico = Array.isArray(atual.historico) ? [...atual.historico] : [];
      historico.push({
        data: now,
        acao: novaDataIso ? "DATA DE PAGAMENTO ATUALIZADA" : "DATA DE PAGAMENTO LIMPA",
        usuario: usuarioAdm ? `${usuarioAdm.nome} (${usuarioAdm.login})` : "ADM",
        detalhes: novaDataIso
          ? `Data de pagamento definida para ${dataLimpa.slice(0, 10).split("-").reverse().join("/")} pelo Recibo (marcado como PAGO)`
          : `Data de pagamento deixada em branco para preenchimento manual no Recibo`
      });

      const atualizado = {
        ...atual,
        data_pagamento: novaDataIso,
        status_pagamento: novaDataIso ? "PAGO" : atual.status_pagamento,
        historico,
        atualizado_em: now
      };
      await upsertItem(table, atualizado);
      count++;
    }
    return count;
  }

  // ==========================================================================
  // COMPRAS AVULSAS / CUPONS / COMPROVANTES (COM RATEIO AUTOMÁTICO POR EMPRESA)
  // ==========================================================================
  async function criarCompraAvulsaRateada(dados, usuarioSessao) {
    const store = loadLocalStore();
    const empresaIds = Array.isArray(dados.empresa_ids) ? dados.empresa_ids.filter(Boolean) : [];
    if (empresaIds.length === 0) throw new Error("Selecione pelo menos uma empresa para esta compra.");

    const valorTotal = Number(dados.valor_total);
    if (isNaN(valorTotal) || valorTotal <= 0) throw new Error("Informe um valor total válido.");

    const empresas = empresaIds
      .map(id => store.empresas.find(e => e.id === id))
      .filter(Boolean);
    if (empresas.length === 0) throw new Error("Nenhuma empresa válida selecionada.");

    // Divisão exata em centavos para não sobrar nem faltar 1 centavo no rateio
    const totalCentavos = Math.round(valorTotal * 100);
    const qtd = empresas.length;
    const baseCentavos = Math.floor(totalCentavos / qtd);
    const restoCentavos = totalCentavos - (baseCentavos * qtd);

    const grupoId = generateId("rat");
    const now = new Date().toISOString();
    const criados = [];

    for (let i = 0; i < qtd; i++) {
      const emp = empresas[i];
      const centavosEmp = baseCentavos + (i < restoCentavos ? 1 : 0);
      const valorEmpresa = Number((centavosEmp / 100).toFixed(2));

      const registro = {
        id: generateId("cmp"),
        rateio_grupo_id: grupoId,
        rateio_indice: i + 1,
        rateio_total_empresas: qtd,
        empresa_id: emp.id,
        empresa_nome: emp.nome,
        tipo_documento: dados.tipo_documento || "Cupom Fiscal",
        numero_documento: String(dados.numero_documento || "").trim(),
        estabelecimento: String(dados.estabelecimento || "").trim(),
        descricao: String(dados.descricao || "").trim(),
        forma_pagamento: dados.forma_pagamento || "Cartão de Crédito",
        data_compra: dados.data_compra,
        valor_total_compra: Number(valorTotal.toFixed(2)),
        valor_empresa: valorEmpresa,
        lancado_por_id: usuarioSessao.id,
        lancado_por_nome: usuarioSessao.nome,
        lancado_por_login: usuarioSessao.login,
        status_lancamento: "ATIVO",
        criado_em: now,
        atualizado_em: now
      };
      await upsertItem("compras_avulsas", registro);
      criados.push(registro);
    }

    return criados;
  }

  async function alterarStatusCompraAvulsa(id, novoStatus) {
    const store = loadLocalStore();
    const atual = (store.compras_avulsas || []).find(c => c.id === id);
    if (!atual) throw new Error("Registro de compra avulsa não encontrado.");
    return await upsertItem("compras_avulsas", {
      ...atual,
      status_lancamento: novoStatus,
      atualizado_em: new Date().toISOString()
    });
  }

  async function editarCompraAvulsa(id, novosDados) {
    const store = loadLocalStore();
    const atual = (store.compras_avulsas || []).find(c => c.id === id);
    if (!atual) throw new Error("Registro de compra avulsa não encontrado.");

    const emp = store.empresas.find(e => e.id === novosDados.empresa_id) || {
      id: atual.empresa_id,
      nome: atual.empresa_nome
    };
    const valorEmp = Number(novosDados.valor_empresa);
    if (isNaN(valorEmp) || valorEmp <= 0) throw new Error("Informe um valor válido.");

    const atualizado = {
      ...atual,
      empresa_id: emp.id,
      empresa_nome: emp.nome,
      tipo_documento: novosDados.tipo_documento || atual.tipo_documento,
      numero_documento: String(novosDados.numero_documento || "").trim(),
      estabelecimento: String(novosDados.estabelecimento || "").trim(),
      descricao: String(novosDados.descricao || "").trim(),
      forma_pagamento: novosDados.forma_pagamento || atual.forma_pagamento,
      data_compra: novosDados.data_compra || atual.data_compra,
      valor_empresa: Number(valorEmp.toFixed(2)),
      valor_total_compra: Number(atual.rateio_total_empresas || 1) <= 1
        ? Number(valorEmp.toFixed(2))
        : Number(atual.valor_total_compra || valorEmp),
      atualizado_em: new Date().toISOString()
    };
    return await upsertItem("compras_avulsas", atualizado);
  }

  window.DB = {
    initDatabase,
    loadLocalStore,
    saveLocalStore,
    pullAllFromCloud,
    pushLocalStoreToCloud,
    syncBidirecional,
    getSupabaseCredentials,
    setSupabaseCredentials,
    isCloud: () => isCloudConnected,
    isSandbox: isSandboxMode,
    generateId,
    upsertItem,
    deleteItem,
    buscarValorTabela,
    cadastrarColaboradorRapido,
    cadastrarFornecedorRapido,
    loginUsuario,
    getSessao,
    logout,
    criarLancamento,
    editarLancamento,
    alterarStatusLancamento,
    alterarStatusPagamento,
    criarLancamentoFornecedor,
    editarLancamentoFornecedor,
    alterarStatusLancamentoFornecedor,
    alterarStatusPagamentoFornecedor,
    atualizarDataPagamentoEmLote,
    criarCompraAvulsaRateada,
    editarCompraAvulsa,
    alterarStatusCompraAvulsa,
    analisarRetencao30Dias,
    executarExpurgoSeguro
  };
})();
