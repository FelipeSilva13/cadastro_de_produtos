# SysVendas: Mini ERP com Ponto de Venda

Sistema web para pequenos comércios. Cadastra produtos, controla estoque, clientes e pedidos, e tem um **PDV (caixa)** pronto para leitor de código de barras, com tela para o cliente, cupom de 80 mm e relatório de vendas por operador. O acesso é protegido por login.

- **Backend:** Spring Boot 3.5 (Java 21) + MySQL
- **Frontend:** React 19 + TypeScript + Vite + Tailwind CSS
- **Infra:** Docker Compose (MySQL, backend e frontend)

---

## Funcionalidades

| Módulo | O que faz |
|---|---|
| **Login e usuários** | Login com JWT. Dois perfis: **Administrador** (acesso completo) e **Operador de caixa** (só o PDV). Usuário desativado perde o acesso na hora. |
| **Produtos** | Cadastro com imagem, código de barras (EAN/GTIN) e descrição gerada por IA. |
| **Estoque** | Entradas e baixas; a venda no PDV baixa o estoque automaticamente. |
| **Clientes** | Cadastro e histórico de pedidos. Vendas sem cliente vão para "Consumidor final". |
| **Pedidos** | Fluxo de status, pagamentos e cancelamento. |
| **PDV (caixa)** | Leitura por scanner, multiplicador `3*código`, atalhos de teclado, troco, confirmação de venda finalizada e cupom não fiscal. |
| **Tela do cliente** | `/pdv/cliente` em um segundo monitor mostra itens e total em tempo real. |
| **Vendas por operador** | Relatório por período e por caixa, separado por operador, com totais por forma de pagamento. |
| **Dashboard** | Resumo de vendas, estoque e pedidos. |

---

## Estrutura do repositório

```text
cadastro-de-produtos/
├── cadastro_de_produtos/            # Backend Spring Boot
│   └── src/main/java/org/cadastrodeprodutos/
│       ├── config/                  # CORS, uploads, tratamento de erros
│       ├── controller/              # Endpoints REST
│       ├── dto/  entity/  mapper/  repository/
│       ├── security/                # JWT, SecurityConfig, login, admin inicial
│       └── service/                 # Regras de negócio
├── cadastro_de_produtos_frontend/   # Frontend React
│   └── src/
│       ├── api/                     # Axios (envia o token em toda requisição)
│       ├── components/  contexts/  lib/  types/
│       └── pages/                   # Telas (Pdv, Login, Operators, CashReport...)
├── docker-stack/
│   ├── compose.yaml
│   └── .env.example                 # Modelo das variáveis secretas
└── README.md
```

---

## Portas

| Serviço | Rodando local | Docker Compose |
|---|---:|---:|
| Frontend | `5175` (Vite) | `3002` |
| Backend (API) | `8084` | `8084` |
| MySQL | `3307` (container) | `3307` no host, `3306` no container |
| Serviço de IA (opcional) | `8089` | `8089` no host |

---

## Configuração (variáveis de ambiente)

Os segredos **não ficam no código**. Eles vêm de variáveis de ambiente, ou de um arquivo `.env` que **não vai para o GitHub**.

| Variável | Obrigatória | Para que serve |
|---|---|---|
| `APP_ADMIN_SENHA` | Recomendada | Senha do usuário `admin`, criado na primeira execução. |
| `APP_JWT_SECRET` | Em produção | Segredo dos tokens de login, com 32+ caracteres. Sem ele, todos são deslogados a cada reinício. |
| `APP_ADMIN_LOGIN` | Não | Login do admin inicial (padrão `admin`). |
| `APP_JWT_VALIDADE_HORAS` | Não | Tempo de duração do login (padrão `12`). |
| `APP_CORS_ALLOWED_ORIGINS` | Não | Endereços do frontend que podem chamar a API. |
| `SPRING_DATASOURCE_URL` / `_USERNAME` / `_PASSWORD` | Não | Conexão com o MySQL. |
| `IA_SERVICE_URL` | Não | Endereço do serviço que gera descrições com IA. |
| `VITE_API_URL` | Frontend | Endereço da API usado pelo React. |

Modelos prontos:
- [`docker-stack/.env.example`](docker-stack/.env.example)
- [`cadastro_de_produtos_frontend/.env.example`](cadastro_de_produtos_frontend/.env.example)

---

## Como rodar

### Opção 1: Docker Compose (recomendado)

1. Crie o arquivo de segredos a partir do modelo e edite os valores:

   ```powershell
   Copy-Item docker-stack\.env.example docker-stack\.env
   ```

2. Suba tudo:

   ```powershell
   docker compose -f docker-stack/compose.yaml up -d --build
   ```

3. Acesse:
   - Frontend: http://localhost:3002
   - API: http://localhost:8084

Para parar:

```powershell
docker compose -f docker-stack/compose.yaml down
```

### Opção 2: Local (desenvolvimento)

1. **Banco:** suba só o MySQL pelo Docker:

   ```powershell
   docker compose -f docker-stack/compose.yaml up -d database
   ```

2. **Backend:** defina as variáveis e rode:

   ```powershell
   cd cadastro_de_produtos
   $env:APP_ADMIN_SENHA = "sua-senha"; $env:APP_JWT_SECRET = "um-texto-aleatorio-com-mais-de-32-caracteres"
   .\mvnw.cmd spring-boot:run
   ```

3. **Frontend:**

   ```powershell
   cd cadastro_de_produtos_frontend
   Copy-Item .env.example .env
   npm install
   npm run dev
   ```

   Abra http://localhost:5175

---

## Primeiro acesso (administrador)

O administrador **não é cadastrado por tela**. O backend o cria sozinho ao iniciar, se ainda não existir nenhum administrador ativo:

- **Login:** `admin`
- **Senha:** o valor de `APP_ADMIN_SENHA`. Se a variável não estiver definida, uma senha aleatória aparece **uma única vez** no log do backend:

  ```powershell
  docker logs cadastro-backend
  ```

Depois de entrar, vá em **Usuários** para trocar a senha e cadastrar os operadores de caixa.

**Perdeu a senha do admin?**
1. Desative o admin no MySQL: `UPDATE operador SET ativo = 0 WHERE login = 'admin';`
2. Defina uma nova `APP_ADMIN_SENHA` e reinicie o backend. Ele reativa o `admin` com a senha nova.

O sistema não deixa desativar, rebaixar ou excluir o último administrador ativo.

---

## Usando o PDV

1. Clique em **Abrir caixa** e informe o **número do caixa** (1 a 99, fica salvo naquela máquina). Confirme sua senha.
2. Leia os produtos com o scanner. O leitor funciona como teclado: digita o código e envia Enter.
   - O código pode ser o **código de barras** ou o **número do produto**.
   - Para várias unidades: `3*7891234567890`.
3. Pressione **F2** para pagar, escolha a forma e confirme. O sistema verifica no servidor se o pedido foi finalizado e mostra a confirmação.

| Tecla | Ação |
|---|---|
| `F2` | Pagamento |
| `F3` | Buscar produto |
| `F4` | Quantidade |
| `F7` | Desconto |
| `F8` | Cliente |
| `F9` | Abrir tela do cliente |
| `+` / `−` | Aumentar ou diminuir a quantidade do item |
| `↑` / `↓` | Selecionar item |
| `Del` | Remover item |
| `Esc` | Cancelar venda |
| `D` / `P` / `C` | No pagamento: Dinheiro, Pix ou Cartão |

**Tela do cliente:** abra `/pdv/cliente` em um segundo monitor do mesmo computador (ou pressione F9).

**Fechamento:** em **Vendas por operador**, filtre por data e caixa para ver as vendas de cada operador, o total por forma de pagamento e o total geral. A página pode ser impressa.

---

## Segurança e permissões

| Perfil | Pode acessar |
|---|---|
| **Administrador** | Tudo |
| **Operador de caixa** | PDV: consultar produtos e clientes, registrar vendas e ver a confirmação |

- Senhas guardadas com hash PBKDF2, nunca em texto puro.
- O token expira (padrão 12 h); o operador da venda vem do token, não do navegador.
- Se o usuário for desativado ou mudar de perfil, isso vale na próxima requisição.

---

## Principais endpoints

| Método | Rota | Perfil |
|---|---|---|
| `POST` | `/auth/login` | público |
| `GET` | `/auth/me` | logado |
| `GET` | `/produtos`, `/produtos/{id}`, `/produtos/codigo/{codigo}` | admin / operador |
| `POST` `PUT` `DELETE` | `/produtos...` | admin |
| `POST` | `/produtos/{id}/estoque` | admin |
| `POST` | `/produtos/api/descricao` (IA) | admin |
| `GET` | `/clientes` | admin / operador |
| `*` | `/clientes`, `/pedidos`, `/dashboard` | admin |
| `POST` | `/pdv/vendas` | admin / operador |
| `GET` | `/pdv/vendas/{id}/finalizacao` | admin / operador |
| `GET` | `/pdv/relatorio?inicio=&fim=&caixa=` | admin |
| `*` | `/operadores` | admin |
| `GET` | `/uploads/{arquivo}` | público (imagens) |

A documentação interativa fica em `http://localhost:8084/swagger-ui.html`.

---

## Testes

```powershell
cd cadastro_de_produtos
.\mvnw.cmd test
```

Os testes usam banco H2 em memória (perfil `test`) e cobrem a venda no PDV, troco, baixa de estoque, leitura de código de barras, relatório por operador e as regras de login e permissão.

---

## O que não vai para o GitHub

O [`.gitignore`](.gitignore) da raiz deixa de fora:

- `.env` em qualquer pasta (senhas e segredos); os arquivos `.env.example` vão.
- `target/`, `node_modules/` e `dist/` (builds e dependências).
- `uploads/` (imagens enviadas pelos usuários).
- `.idea/`, `.vscode/` e logs.

> Antes de colocar o sistema na internet, troque a senha do MySQL (`felipe87`), que hoje está fixa no `compose.yaml` e nos `application-*.properties`, e passe a usar variável de ambiente.

---

## Limitações conhecidas

- O cupom é **não fiscal**; não há integração com NFC-e/SAT.
- Valores em dinheiro usam `double`, e pode haver arredondamento na última casa.
- Vendas do PDV ficam como entregues e não podem ser canceladas pela tela de pedidos.
- Não há limite de tentativas de login.
