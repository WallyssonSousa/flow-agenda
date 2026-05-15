## Setup Inicial

### 1. Instalar dependências
```bash
npm install
```

### 2. Configurar variáveis de ambiente
```bash
cp .env.example .env
```

### 3. Subir banco com Docker
```bash
npm run db:up
```

### 4. Rodar as migrations
```bash
npm run db:migrate
```

### 5. Popular com dados demo (opcional)
```bash
npm run db:seed
# Login: admin@demo.com / Demo@123
```

### 6. Iniciar em desenvolvimento
```bash
npm run start:dev
```

Swagger em: **http://localhost:3000/docs**

---

## Comandos de Migration

| Comando | O que faz |
|---------|-----------|
| `npm run db:migrate` | Executa todas as migrations pendentes |
| `npm run db:migrate:revert` | Reverte a última migration |
| `npm run db:migrate:generate -- NomeDaMigration` | Gera migration a partir das entities |
| `npm run db:migrate:prod` | Roda migrations no build compilado (produção) |
| `npm run db:show` | Lista migrations e seu status |

### Workflow de nova migration
```bash
# 1. Altere a entity em src/infra/database/entities/
# 2. Gere a migration automaticamente:
npm run db:migrate:generate -- AlteracaoNoUser
# 3. Revise o arquivo gerado em src/infra/database/migrations/
# 4. Aplique:
npm run db:migrate
```

---

## Endpoints Auth

| Método | Rota | Auth | Descrição |
|--------|------|------|-----------|
| POST | `/api/v1/auth/register` | ❌ | Cria tenant + usuário OWNER |
| POST | `/api/v1/auth/login` | ❌ | Login — retorna access + refresh token |
| POST | `/api/v1/auth/refresh` | ❌ | Renova tokens (rotação automática) |
| POST | `/api/v1/auth/logout` | ✅ | Revoga refresh token |
| GET  | `/api/v1/auth/me` | ✅ | Dados do usuário autenticado |
| POST | `/api/v1/auth/forgot-password` | ❌ | Recuperação de senha |

---

## Exemplos curl

```bash
# Register
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"João","email":"joao@bar.com","password":"Senha@123","tenantName":"Barbearia do João"}'

# Login
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@demo.com","password":"Demo@123"}'

# Me
curl http://localhost:3000/api/v1/auth/me \
  -H "Authorization: Bearer SEU_ACCESS_TOKEN"

# Refresh
curl -X POST http://localhost:3000/api/v1/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{"refreshToken":"SEU_REFRESH_TOKEN"}'

# Logout
curl -X POST http://localhost:3000/api/v1/auth/logout \
  -H "Authorization: Bearer SEU_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"refreshToken":"SEU_REFRESH_TOKEN"}'
```

---

## Estrutura

```
src/
├── infra/
│   └── database/
│       ├── entities/             # Tenant, User, RefreshToken
│       ├── migrations/           # Migrations versionadas
│       ├── data-source.ts        # DataSource para CLI do TypeORM
│       ├── database.module.ts    # TypeOrmModule config
│       └── seed.ts               # Dados de desenvolvimento
├── modules/
│   └── auth/
│       ├── dto/                  # LoginDto, RegisterDto...
│       ├── guards/               # JwtAuthGuard, RolesGuard
│       ├── strategies/           # JwtStrategy, JwtRefreshStrategy
│       ├── auth.controller.ts
│       ├── auth.service.ts
│       └── auth.module.ts
└── shared/
    ├── decorators/               # @CurrentUser, @Public
    ├── enums/                    # Role
    └── exceptions/               # AppException
```
