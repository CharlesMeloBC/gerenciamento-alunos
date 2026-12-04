# Gerenciamento de Alunos

API REST para gerenciar professores, alunos e tarefas.

**Stack:** Node + Express + TypeScript + Prisma + PostgreSQL.

## Requisitos
- Node.js 20+ (testado com 26)
- Docker (apenas para o Postgres local)

## Como rodar localmente

1. Instale as dependências:
   ```bash
   npm install
   ```

2. Suba o Postgres local:
   ```bash
   docker compose up -d
   ```

3. Crie o arquivo de ambiente:
   ```bash
   cp .env.example .env
   ```

4. Aplique as migrações:
   ```bash
   npm run prisma:migrate
   ```

5. Rode o servidor:
   ```bash
   npm run dev
   ```

Servidor em `http://localhost:3000`.

## Endpoints
| Método | Rota | Descrição |
| --- | --- | --- |
| GET | `/health` | Verificação de saúde |
| POST | `/professores` | Cadastra um professor |
| POST | `/alunos` | Cadastra um aluno |
| POST | `/tarefas` | Cria uma tarefa para um aluno |

### Exemplos

Cadastrar professor:
```bash
curl -X POST http://localhost:3000/professores \
  -H "Content-Type: application/json" \
  -d '{"nome":"Maria Souza","email":"maria@escola.com","disciplina":"Matemática"}'
```

Cadastrar aluno:
```bash
curl -X POST http://localhost:3000/alunos \
  -H "Content-Type: application/json" \
  -d '{"nome":"João Lima","email":"joao@escola.com","matricula":"2024001"}'
```

Criar tarefa (use o `id` retornado ao cadastrar o aluno):
```bash
curl -X POST http://localhost:3000/tarefas \
  -H "Content-Type: application/json" \
  -d '{"titulo":"Lista 1","descricao":"Exercícios 1 a 10","prazo":"2026-12-10","alunoId":"<id-do-aluno>"}'
```

## Deploy (gratuito)
- **Banco:** Supabase (Postgres). Copie a connection string para a variável `DATABASE_URL`.
- **App:** Render (plano free). O `render.yaml` já descreve o serviço.
- **CI:** GitHub Actions roda lint, typecheck e build a cada push/PR (veja `.github/workflows/ci.yml`).

Passo a passo do deploy:
1. Crie um projeto no Supabase e copie a connection string do Postgres.
2. No Render, crie um Web Service a partir deste repositório (o `render.yaml` é detectado).
3. Defina `DATABASE_URL` nas variáveis de ambiente do Render com a string do Supabase.
4. Faça o push na branch `main` — o Render builda e publica automaticamente.

## Scripts
| Comando | Descrição |
| --- | --- |
| `npm run dev` | Servidor em modo dev |
| `npm run build` | Compila para `dist/` |
| `npm start` | Roda a build |
| `npm run lint` | ESLint |
| `npm run typecheck` | Checagem de tipos |
| `npm run prisma:migrate` | Migrações (dev) |
| `npm run prisma:deploy` | Migrações (produção) |
| `npm run prisma:studio` | Interface visual do banco |
