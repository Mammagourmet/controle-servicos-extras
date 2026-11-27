# Sistema de Controle de Serviços Extras (v1.2.0)

Sistema web leve, responsivo (PWA instalável no celular) e integrado ao **Supabase** para controle de serviços extras de colaboradores, fornecedores e compras avulsas, dividido em **dois ambientes independentes**:

1. **Módulo de Lançamentos – Celular (`/lancamentos/`):**
   - Busca rápida com **lupa (🔍)** para **Colaborador** e **Empresa** (sem listas de tela inteira).
   - Cadastro rápido de novo colaborador (`+ Novo Colaborador`) e preenchimento automático de valor pela Tabela de Valores (`Empresa + Cargo`).
   - Para usuários liberados no ADM (e administradores), disponibiliza a aba **Fornecedor / Produto** com:
     - **Fornecedor Fixo (PIX / Recibo):** busca com lupa, chave PIX automática e **rateio automático por 1 ou mais empresas**.
     - **Compra / Cupom (Câmera):** leitura de cupons fiscais (QR Code) e comprovantes de cartão (OCR com filtro térmico), tipo de documento, número do comprovante e **rateio automático por empresa**.

2. **Módulo Administrativo – ADM (`/adm/`):**
   - Gestão completa de **Serviços Extras**, **Fechamentos**, **Recibos (PDF)**, **Relatórios (PDF Paisagem e Excel `.xlsx`)**, **Cadastros/Valores** e **Retenção de 30 dias**.
   - **Data de Pagamento** integrada nos relatórios (Tela, PDF e Excel) e editável diretamente nos recibos (com opção de deixar em branco para preenchimento manual à caneta).
   - Aba dedicada **Fornecedores / Produtos** (100% separada de colaboradores) com Lançamentos, Recibos, Relatório de Fornecedores, Cadastro e **Relatório de Compras e Comprovantes** (Excel com abas separadas por empresa).

---

## Documentação Completa
Consulte o guia detalhado de uso, funcionalidades e banco de dados em **[MANUAL.md](MANUAL.md)**.

## Banco de Dados (Supabase)
Execute o script **[supabase_schema.sql](supabase_schema.sql)** no **SQL Editor** do Supabase (seguro para bancos já em uso: cria apenas tabelas/colunas novas sem alterar dados existentes).
