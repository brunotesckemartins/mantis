<div align="center">
  <img src="[https://imgs.search.brave.com/-htwwsS-FiLG2cUPDzs-pOKOS0AGQHo7bsiYi4WoJQQ/rs:fit:860:0:0:0/g:ce/aHR0cHM6Ly9tZWRp/YS5pc3RvY2twaG90/by5jb20vaWQvNTIx/NDY5Njg0L3ZlY3Rv/ci9tYW50aXMtaGFu/ZC1kcmF3bi5qcGc_/cz02MTJ4NjEyJnc9/MCZrPTIwJmM9OVVR/M2luaGx2azVaNVNO/MVNGMXRLRXJkVnc2/T0x3WjQ1cUwtTlVk/TzZTRT0](https://img.magnific.com/premium-vector/praying-mantis-engraving-sketch-drawing-isolated-white-background-colored-vector-illustration_919663-563.jpg?semt=ais_hybrid&w=740&q=80)" alt="Mantis Mascote" width="130" />

  <h1>MANTIS — Campus Systems</h1>

  <p>
    <img src="https://img.shields.io/badge/status-pronto-brightgreen" alt="Status: Pronto" />
    <img src="https://img.shields.io/badge/license-MIT-green" alt="Licença: MIT" />
  </p>

  <p>
    Sistema mobile-first de abertura, triagem e acompanhamento de chamados de TI (Helpdesk), projetado para otimizar o suporte técnico em ambientes universitários.
  </p>
</div>

---

## Visão Geral

O **Mantis** resolve as limitações de sistemas legados baseados exclusivamente em desktop, conectando solicitantes, técnicos de campo e gestores em uma interface responsiva com estética *Liquid Glass* e suporte nativo a temas claro e escuro.

## Stack Tecnológica

### Backend (API)
- **Ruby on Rails 8** (Modo API)
- **PostgreSQL** (Banco de dados relacional)
- **Devise + JWT** (Autenticação via token com estratégia de revogação)
- **Active Storage** (Upload e armazenamento de múltiplas evidências fotográficas e avatares)
- **Action Mailer** (Notificações automáticas via SMTP com resumo completo de resolução)

### Frontend (Mobile)
- **React Native com Expo**
- **TypeScript**
- **React Navigation** (Navegação híbrida entre Bottom Tabs e Stack)
- **Expo Blur & Vector Icons** (Interface translúcida e componentizada)

## Funcionalidades Principais

O sistema possui controle de acesso baseado em três perfis distintos:

### Solicitante (Aluno / Professor / Servidor)
- Abertura de chamados com título, localização, categoria, prioridade e anexo de múltiplas fotos.
- Acompanhamento de status em tempo real e linha do tempo de eventos.
- Consulta de base de conhecimento (FAQ) e setores/blocos do campus antes da abertura de chamados.
- Notificações via Push e E-mail detalhado contendo descrição do problema e solução aplicada ao concluir o atendimento.
- Reabertura de chamados caso o problema persista.

### Técnico
- Visualização segmentada entre fila geral de chamados abertos e atendimentos próprios.
- Assunção (`assume`) e devolução (`unassume`) de chamados para a fila.
- Atualização de status (`Aberto` → `Em Atendimento` → `Resolvido`) com registro técnico da solução.
- Gerenciamento completo (CRUD) de **Setores/Blocos** e **Dúvidas Frequentes (FAQ)**.

### Gestor
- Dashboard gerencial com indicadores em tempo real (Total, Abertos, Em Atendimento e Resolvidos).
- Cálculo de Tempo Médio de Atendimento (TMA) e ranking de produtividade dos técnicos.
- Atribuição e reatribuição direta de chamados aos técnicos disponíveis.
- Gerenciamento completo de categorias, setores e base de conhecimento.

## Regras de Negócio e Segurança

- **Autenticação Stateless:** Tokens JWT com revogação via JTI; todas as rotas operacionais exigem autenticação válida.
- **Blindagem de Cadastro:** Novos registros via endpoint público recebem automaticamente o perfil `requester`, impedindo escalonamento indevido de privilégios.
- **Protocolo Único:** Geração automática de identificador amigável no ato da criação (ex.: `MANTIS-2026-0897`).
- **Trilha de Auditoria:** Toda abertura, atribuição, comentário, mudança de status ou reabertura gera um registro cronológico vinculado ao autor.
- **Isolamento de Visibilidade:** Solicitantes visualizam apenas seus próprios chamados; técnicos visualizam a fila aberta e seus atendimentos; gestores possuem visão global.

## Estrutura do Projeto

```text
mantis/
├── api/        # API REST em Ruby on Rails 8
└── mobile/     # Aplicativo mobile em React Native / Expo

## Como Rodar o Projeto

### Pré-requisitos
- Ruby 3.x e Rails 8.x
- Node.js 20.x+
- PostgreSQL 15+
- Expo Go (dispositivo físico) ou emulador Android/iOS

### 1. Configurando o Backend (API)

```bash
# Acesse o diretório da API
cd api

# Instale as dependências
bundle install

# Configure as variáveis de ambiente (SMTP Gmail com Senha de App)
cp .env.example .env
set -a && source .env && set +a

# Crie o banco de dados, execute as migrations e popule os dados iniciais
bin/rails db:create
bin/rails db:migrate
bin/rails db:seed

# Inicie o servidor acessível na rede local
bin/rails server -b 0.0.0.0

### 2. Configurando o Frontend (Mobile)

```bash
# Em outro terminal, acesse o diretório mobile
cd mobile

# Instale as dependências
npm install

# Configure a URL base da API em src/api/client.ts (IP local ou túnel HTTPS)
# Inicie o servidor de desenvolvimento do Expo
npx expo start
```

## Licença

Este projeto está sob a licença **MIT**. Consulte o arquivo [LICENSE](LICENSE) para mais detalhes.
