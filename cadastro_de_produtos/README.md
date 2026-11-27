# Cadastro de Produtos - Backend

API REST do sistema de cadastro de produtos. O backend foi criado com Spring Boot, Java 21, Spring Data JPA e MySQL.

## Visao Geral

O backend fornece endpoints para gerenciar produtos, clientes, pedidos e itens de pedido. Tambem salva imagens de produtos em disco e disponibiliza esses arquivos pela rota `/uploads`.

## Tecnologias

- Java 21
- Spring Boot 4
- Spring Web MVC
- Spring Data JPA
- Bean Validation
- MySQL
- MapStruct
- Lombok
- Maven

## Estrutura Principal

```text
cadastro_de_produtos/
|-- src/main/java/org/cadastrodeprodutos/
|   |-- config/                 # CORS, recursos estaticos e erros globais
|   |-- controller/             # Controllers REST
|   |-- dto/                    # Requests e responses
|   |-- entity/                 # Entidades JPA
|   |-- mapper/                 # Conversao entre entidades e DTOs
|   |-- repository/             # Repositorios Spring Data
|   |-- service/                # Regras de negocio
|   `-- CadastroDeProdutosApplication.java
|-- src/main/resources/
|   `-- application.properties
|-- Dockerfile
|-- mvnw
|-- mvnw.cmd
`-- pom.xml
```

## Configuracao

As principais configuracoes ficam em `src/main/resources/application.properties`.

Valores padrao:

```properties
server.port=8084
spring.datasource.url=jdbc:mysql://localhost:3306/cadastro_de_produtos
spring.datasource.username=root
spring.datasource.password=felipe87
spring.jpa.hibernate.ddl-auto=update
```

Tambem e possivel configurar por variaveis de ambiente:

```env
SPRING_DATASOURCE_URL=jdbc:mysql://localhost:3306/cadastro_de_produtos
SPRING_DATASOURCE_USERNAME=root
SPRING_DATASOURCE_PASSWORD=felipe87
APP_CORS_ALLOWED_ORIGINS=http://localhost:3000,http://localhost:5175,http://localhost:4175
```

## Como Executar Localmente

Requisitos:

- Java 21
- MySQL
- Banco `cadastro_de_produtos` criado

Comandos:

```bash
./mvnw spring-boot:run
```

No Windows PowerShell:

```powershell
.\mvnw.cmd spring-boot:run
```

A API fica disponivel em:

```text
http://localhost:8084
```

## Entidades Principais

| Entidade | Tabela | Funcao |
|---|---|---|
| `Produto` | `produto` | Produtos cadastrados, estoque, preco, categoria e imagem |
| `Cliente` | Cliente definida pela entidade | Clientes do sistema |
| `Pedido` | Pedido definida pela entidade | Pedidos realizados |
| `ItemProduto` | Item definida pela entidade | Itens associados aos pedidos |

## Endpoints

### Produtos

O controller de produtos aceita os prefixos `/products` e `/produtos`.

| Metodo | Rota | Funcao |
|---|---|---|
| `GET` | `/products` | Listar produtos |
| `GET` | `/products/{id}` | Buscar produto por id |
| `POST` | `/products` | Criar produto |
| `PUT` | `/products/{id}` | Atualizar produto |
| `DELETE` | `/products/{id}` | Excluir produto |

Criacao com imagem:

```text
Content-Type: multipart/form-data

produto: JSON application/json
image: arquivo opcional
```

Exemplo de JSON do campo `produto`:

```json
{
  "name": "Notebook",
  "price": 3499.99,
  "stock": 10,
  "description": "Notebook para trabalho",
  "category": "Informatica",
  "imageUrl": null
}
```

### Clientes

| Metodo | Rota | Funcao |
|---|---|---|
| `GET` | `/clientes` | Listar clientes |
| `GET` | `/clientes/{id}` | Buscar cliente por id |
| `POST` | `/clientes` | Criar cliente |
| `PUT` | `/clientes/{id}` | Atualizar cliente |
| `DELETE` | `/clientes/{id}` | Excluir cliente |

### Pedidos

| Metodo | Rota | Funcao |
|---|---|---|
| `GET` | `/pedidos` | Listar pedidos |
| `GET` | `/pedidos/{id}` | Buscar pedido por id |
| `POST` | `/pedidos` | Criar pedido |
| `PUT` | `/pedidos/{id}` | Atualizar pedido |
| `DELETE` | `/pedidos/{id}` | Excluir pedido |

### Itens de Pedido

| Metodo | Rota | Funcao |
|---|---|---|
| `GET` | `/item-produtos` | Listar itens |
| `GET` | `/item-produtos/{id}` | Buscar item por id |
| `POST` | `/item-produtos` | Criar item |
| `PUT` | `/item-produtos/{id}` | Atualizar item |
| `DELETE` | `/item-produtos/{id}` | Excluir item |

## Uploads

As imagens de produtos sao salvas na pasta:

```text
uploads/
```

Depois de salvas, ficam acessiveis por:

```text
http://localhost:8084/uploads/nome-do-arquivo
```

## Docker

O `Dockerfile` compila a aplicacao com Maven e executa o JAR final com Java 21.

Build manual:

```bash
docker build -t cadastro-backend .
docker run --rm -p 8084:8084 cadastro-backend
```

Para executar com banco, prefira o compose da pasta `docker-stack`.

## Testes e Build

Executar testes:

```bash
./mvnw test
```

Gerar pacote:

```bash
./mvnw clean package
```

No Windows, use `.\mvnw.cmd` no lugar de `./mvnw`.
