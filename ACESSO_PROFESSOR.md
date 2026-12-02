# MANTIS: acesso para teste

## 1. Instalar o app (Android)

- **APK:** https://expo.dev/artifacts/eas/4PibjdJjqCgSVksW44cuilNXuC98VjMBpO0wwzEKOo0.apk
- Página do build (com QR code para instalar): https://expo.dev/accounts/tescke/projects/mobile/builds/c93652bd-3e66-4fdd-bd19-2396d0ecba08
- Abra o link no celular Android, baixe o APK e permita "instalar apps desconhecidos" quando o Android pedir.

## 2. Apontar o app para a API

A URL da API pode ser trocada sem gerar outro APK:

1. Na tela de login, toque em **"Servidor: … Alterar"** (abaixo do cartão de login).
2. Digite o endereço da API, por exemplo `http://192.168.0.10:3000`, ou o endereço público, se houver.
3. Toque em **"Salvar e testar"**. Um **✓** indica que a API respondeu em `/health`.

O endereço padrão gravado no APK é `https://pentagon-whacking-tubular.ngrok-free.dev`. Ele só funciona quando a API do grupo estiver no ar com o ngrok.

## 3. Logins de teste

Todos usam a senha **`password123`**.

| Perfil | E-mail | Nome | Setor |
|---|---|---|---|
| Gestor (manager) | `gestor@ufsc.br` | Gestor Teste | Núcleo de TI (Suporte) |
| Técnico (technician) | `tecnico@ufsc.br` | Tecnico Teste | Laboratório de Informática |
| Técnico (technician) | `amanda@ufsc.br` | Amanda Souza | Núcleo de TI (Suporte) |
| Solicitante (requester) | `teste@ufsc.br` | Usuario Teste | Biblioteca Central |
| Solicitante (requester) | `joao@ufsc.br` | João da Silva | Coordenação de Engenharia |
| Solicitante (requester) | `marina@ufsc.br` | Marina Costa | Secretaria Acadêmica |

O seed também cria 6 setores, 7 categorias (1 inativa), 8 FAQs e 9 chamados em todos os status (aberto, em atendimento e resolvido), já com histórico.

## 4. Banco de dados (PostgreSQL)

São os dados do ambiente de desenvolvimento (`api/config/database.yml`). O banco roda na máquina onde a API está, então só é acessível nessa máquina:

| Campo | Valor |
|---|---|
| Host | `127.0.0.1` |
| Porta | `5432` |
| Banco | `api_development` |
| Usuário | `postgres` |
| Senha | `123` |

```bash
psql -h 127.0.0.1 -U postgres -d api_development
```

## 5. Rodar a API localmente (opcional)

```bash
cd api
bundle install
bin/rails db:create db:migrate db:seed   # recria os dados acima (apaga o que existir)
bin/rails s -b 0.0.0.0 -p 3000
```

Depois, no app, use `http://<IP-da-máquina>:3000` como servidor (passo 2). O celular e a máquina precisam estar na mesma rede.

> As credenciais de e-mail (SMTP) da API **não** estão neste documento. Elas ficam só no `api/.env` local de quem roda o servidor.
