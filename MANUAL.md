# Manual Completo — Sistema de Controle de Serviços Extras (v1.2.0)

Este documento descreve o funcionamento completo do sistema, incluindo todas as funcionalidades originais e as melhorias implementadas na versão **1.2.0**.

---

## 1. Visão Geral e Arquitetura

O sistema é uma aplicação web leve (HTML, CSS e JavaScript puro) com suporte a **PWA (instalável na tela inicial do celular)** e banco de dados em nuvem via **Supabase** (com cache local sincronizado no navegador).

Ele é dividido em **dois módulos independentes** que compartilham o mesmo banco de dados:
- **Módulo de Lançamentos — Celular (`/lancamentos/`)**: voltado para solicitantes autorizados registrarem serviços extras e, quando liberados, lançamentos de fornecedores e compras avulsas.
- **Módulo Administrativo — ADM (`/adm/`)**: painel completo (adaptado para computador e celular) para gestão financeira, fechamentos, recibos, relatórios em PDF/Excel, cadastros e controle de fornecedores/compras.

---

## 2. Módulo de Lançamentos — Celular (`/lancamentos/`)

### 2.1. Serviços Extras (Colaboradores)
- **Acesso:** usuários com perfil `LANCADOR` ou `ADM`.
- **Campo 1 — Colaborador (Identificação Inteligente Acima do Teclado):**
  - Ao digitar **2 ou mais letras**, busca automaticamente dando prioridade aos nomes que começam com o que foi digitado.
  - Se apenas **1 colaborador** corresponder, o sistema **já identifica automaticamente** (`Identificado: Nome (Cargo)` + botão `Confirmar`) em uma barra fixa **logo acima do teclado do celular**, preenchendo cargo e valor na hora. Se houver mais de 1 parecido, exibe até 5 opções nesse mesmo painel acima do teclado (com botão `Fechar`).
  - Botão `×` limpa a seleção rapidamente e `+ Novo Colaborador` permite cadastrar Nome, CPF/RG e Cargo na hora.
- **Campo 2 — Empresa (Mesmo Padrão do Campo 1):**
  - Identificação inteligente ao digitar 2 ou mais letras, exibindo a confirmação ou as sugestões diretamente na barra acima do teclado do celular.
- **Campos 3 a 6:**
  - Data do trabalho (padrão: data atual), Turno (`Manhã`, `Tarde` ou `Noite`), Motivo da solicitação e Valor do serviço (preenchido automaticamente cruzando **Empresa + Cargo** na Tabela de Valores, permitindo ajuste manual com registro no histórico).

### 2.2. Controle de Permissão para Fornecedores / Compras
- Para **não confundir os usuários comuns**, a opção de lançar Fornecedores e Compras Avulsas **só aparece** para:
  - Administradores (`ADM`), ou
  - Usuários que tenham a permissão **"Pode lançar Fornecedores/Produtos no celular"** ativada no painel ADM (`5. Cadastros e Valores → Autorizados / Solicitantes`).
- Para quem não possui essa permissão, a tela permanece exatamente focada apenas em **Serviço Extra**.

### 2.3. Sub-aba `Fornecedor (PIX/Recibo)`
Destinada a compras/pagamentos a fornecedores fixos com emissão posterior de recibo no ADM:
1. **Fornecedor (Busca com Lupa 🔍 + `+ Novo Fornecedor`):** seleciona o fornecedor ou cadastra na hora com Nome, Chave PIX e CNPJ/CPF opcional.
2. **Chave PIX:** preenchida automaticamente do cadastro do fornecedor (editável na hora se necessário).
3. **Empresa(s) da compra (Botão Retrátil com Rateio Automático):**
   - Botão único **`🏢 Selecionar empresa(s)... ▾`** que abre painel compacto com filtro rápido e caixas de seleção.
   - Se marcar **1 empresa**, lança 100% do valor para ela.
   - Se marcar **2 ou mais empresas**, o sistema **divide igualmente o valor** (com ajuste exato de centavos em dízimas), exibe a prévia em tempo real e cria os registros individuais por empresa para que os recibos e relatórios saiam separados corretamente.
4. **Data da compra, Produtos/Descrição, Forma de Pagamento** (`PIX`, `Crédito`, `Débito`, `Dinheiro`), **Situação do Pagamento** (`Já foi pago` ou `Pendente`) e **Valor Total**.

### 2.4. Sub-aba `Compra / Cupom (Câmera)`
Destinada a compras avulsas (cartão de crédito/débito, cupom fiscal, nota fiscal ou recibo) para substituir planilhas manuais:
- **Leitura pela Câmera (`📷 Ler Cupom / Comprovante com a Câmera`):**
  - Abre a câmera traseira do celular.
  - **Camada 1 (QR Code Fiscal):** lê QR Code de cupons NFC-e / SAT e extrai automaticamente o número da nota e o tipo de documento.
  - **Camada 2 (OCR com Filtro para Papel Térmico):** aplica filtro de alto contraste na imagem e identifica `DOC`, `NSU`, `AUT`, `CV`, `TID`, `COO`, `CCF`, `NF`, `RECIBO`, além de tentar detectar Forma de Pagamento, Valor Total e Data.
  - **Botões rápidos de números detectados:** exibe chips clicáveis com todos os números encontrados para seleção com 1 toque, mais a opção `Ver texto lido pela câmera`.
  - **Privacidade e leveza:** a imagem é processada apenas em memória no aparelho e **descartada imediatamente** (não ocupa espaço no banco de dados).
- **Estabelecimento / Loja (Campo 4) e Descrição (Campo 5):**
  - Estabelecimento separado da descrição, com identificação inteligente acima do teclado (baseada em compras anteriores e fornecedores) e extração automática pela câmera no cabeçalho do cupom.
- **Tipo de Documento:** `Cupom Fiscal`, `Nota Fiscal`, `Comprovante Cartão`, `Recibo` ou `Sem Comprovante`.
- **Rateio Automático por Empresa:** mesmo botão retrátil **`🏢 Selecionar empresa(s)... ▾`** com divisão igualitária automática quando marcada mais de uma empresa.

---

## 3. Módulo Administrativo — ADM (`/adm/`)

O painel ADM possui botão **`Atualizar`** no topo (com retorno visual `✓ Atualizado (HH:MM:SS)` e atualização automática ao retornar o foco à aba) e é organizado em **7 abas**:

1. **1. Lançamentos (Serviços Extras):**
   - KPIs (Total Ativo, Pendentes, Pagos), filtros combinados, quitação individual ou em lote, edição com justificativa obrigatória (auditoria), cancelamento/reativação, visualização de histórico e exportação `.xlsx` (já incluindo **Data Pagamento**).
2. **2. Fechamentos:**
   - Atalhos rápidos (`Semana Atual`, `1ª Quinzena`, `2ª Quinzena`, `Mês Atual`, `Todo o Período`) com acumulados por Colaborador e por Empresa e quitação/reabertura em lote.
3. **3. Recibos (PDF) — Colaboradores:**
   - Agrupa automaticamente por **Colaborador + Empresa** (gera recibos separados se trabalhou em mais de uma empresa).
   - **Data do Pagamento editável no topo de cada recibo (não aparece na impressão):**
     - Ao informar uma data e clicar em **`Salvar Data`**, atualiza a `data_pagamento` de todos os itens daquele recibo no banco, marca como **`PAGO`**, atualiza imediatamente os **Relatórios** e imprime a data no recibo.
     - Ao clicar em **`Deixar em branco`**, o recibo imprime o campo em branco **`______ / ______ / __________`** para preenchimento manual à caneta.
4. **4. Relatórios (`RELATÓRIO DE SERVIÇOS EXTRAS`):**
   - 5 visões na tela, **PDF em formato Paisagem** e **Excel completo (5 abas)**, incluindo a coluna **`Data Pagamento`** em todas as visões detalhadas e exportações.
5. **5. Cadastros e Valores:**
   - Gestão de **Tabela de Valores (Empresa + Cargo → Valor)**, **Colaboradores**, **Empresas**, **Cargos** e **Autorizados / Solicitantes** (com a caixa de permissão **`Pode lançar Fornecedores/Produtos no celular`**).
6. **6. Retenção (30d) & Nuvem:**
   - Expurgo seguro após 30 dias (exige backup em Excel antes de liberar exclusão e nunca remove pendentes ou itens marcados com retenção legal) e configuração do Supabase.
7. **7. 📦 Fornecedores / Produtos (100% Separado de Serviços Extras):**
   - **7.1. Lançamentos de Fornecedores:** KPIs, filtros (período, empresa, fornecedor, forma de pagamento, status), quitação em lote, histórico e Excel.
   - **7.2. Recibos de Fornecedores (PDF):** separados por Fornecedor e Empresa, com Chave PIX, Forma de Pagamento e o mesmo controle de **Data do Pagamento editável / em branco** sincronizado com os relatórios.
   - **7.3. Relatório de Fornecedores (`RELATÓRIO DE FORNECEDORES`):** PDF Paisagem (com resumo por Forma de Pagamento) e Excel `.xlsx`, incluindo Chave PIX e **Data de Pagamento**.
   - **7.4. Cadastro de Fornecedores:** Nome, Chave PIX, CNPJ/CPF, Telefone e status Ativo/Inativo.
   - **7.5. Compras Avulsas / Cupons (`RELATÓRIO DE COMPRAS E COMPROVANTES`):**
     - Relatório separado, organizado por **Empresa**, com filtro e coluna própria de **Estabelecimento**, cards de total por empresa e indicação de rateio (`Dividido 1/2 — Total cupom: ...`) ou `Integral (100%)`.
     - **Edição no ADM:** botão **Editar** em cada lançamento para ajustar Empresa, Data, Tipo, Nº Comprovante, Estabelecimento, Descrição, Forma de Pagamento ou Valor.
     - **Excel por Empresa (`.xlsx`):** gera automaticamente **Resumo por Empresa + Todas as Compras + 1 aba exclusiva para cada Empresa**.
     - **PDF Paisagem:** listagem completa + resumo consolidado por empresa.

---

## 4. Banco de Dados (Supabase)

O script completo está em `supabase_schema.sql`. Ele é **idempotente** (`CREATE TABLE IF NOT EXISTS` e `ADD COLUMN IF NOT EXISTS`), podendo ser executado com segurança no **SQL Editor** do Supabase sem apagar nem alterar dados existentes.

### Tabelas do Sistema
1. `empresas` — Empresas / unidades
2. `cargos` — Cargos / funções
3. `colaboradores` — Colaboradores (Nome, Documento, Cargo)
4. `tabela_valores` — Valor automático por `Empresa + Cargo`
5. `usuarios` — Usuários autorizados (`perfil`: `LANCADOR` ou `ADM`; `pode_lancar_fornecedor`: booleano)
6. `lancamentos` — Lançamentos de serviços extras com `historico` JSONB e `data_pagamento`
7. `fornecedores` — Cadastro de fornecedores com `chave_pix`
8. `lancamentos_fornecedores` — Lançamentos de fornecedores com suporte a rateio, forma de pagamento, `data_pagamento` e `historico`
9. `compras_avulsas` — Compras avulsas, cupons e comprovantes com `tipo_documento`, `numero_documento` e rateio por empresa

---

## 5. Atualização e Publicação (GitHub Pages + PWA)

- **Configuração de produção (`js/config.js`):** deve permanecer com `LOCAL_SANDBOX_MODE: false`.
- **Atualização automática nos celulares:** os Service Workers (`adm/sw.js` e `lancamentos/sw.js`) utilizam estratégia **Network-First** e limpam caches antigos na ativação. Após o push na branch `main`, o GitHub Pages publica em 1–2 minutos e os dispositivos atualizam automaticamente na próxima abertura/recarga.
