# AGENTS.md

Guia para agentes de IA (LLM) que trabalham neste repositório.

## Visão geral
API REST em **Node + Express + TypeScript** para gerenciamento de alunos.
Persistência via **Prisma + PostgreSQL**. Autenticação via **JWT**.

## Estrutura
- `src/index.ts` — ponto de entrada (sobe o servidor HTTP)
- `src/app.ts` — configuração do Express e registro das rotas
- `src/routes/` — um arquivo por recurso (`auth`, `professores`, `alunos`, `tarefas`)
- `src/middleware/auth.ts` — middleware que exige token JWT no header `Authorization`
- `src/lib/prisma.ts` — cliente Prisma (instância única)
- `src/lib/errors.ts` — helpers para erros do Prisma
- `src/lib/auth.ts` — hash de senha (bcrypt) e geração/verificação de JWT
- `src/lib/asyncHandler.ts` — encaminha rejeições de Promise ao middleware de erro
- `prisma/schema.prisma` — modelos do banco

## Autenticação
- `POST /professores` — signup público (recebe `senha`, armazena o hash).
- `POST /login` — retorna `{ token, professor }`. Envie em `Authorization: Bearer <token>`.
- Rotas protegidas: `GET /alunos`, `GET /alunos/:id/tarefas`, `POST /alunos`, `POST /tarefas`, `PATCH /tarefas/:id`.
- Segredo JWT em `JWT_SECRET` (env var). Tokens expiram em 7 dias.

## Status da tarefa
- Enum `StatusTarefa` com valores `EM_PROGRESSO` (padrão) e `COMPLETA`.
- `POST /tarefas` aceita `status` opcional (padrão `EM_PROGRESSO`).
- `PATCH /tarefas/:id` com `{ "status": "EM_PROGRESSO" | "COMPLETA" }` altera o status.

## Isolamento por professor
- Cada `Aluno` pertence a um `Professor` (campo `professorId`, obrigatório).
- `GET /alunos` retorna apenas os alunos do professor do token.
- `GET /alunos/:id/tarefas`, `POST /tarefas` e `PATCH /tarefas/:id` validam que o aluno/tarefa é do professor logado (senão `404`).

## Comandos
| Comando | Descrição |
| --- | --- |
| `npm run dev` | Servidor em modo dev (hot reload) |
| `npm run build` | Compila TypeScript para `dist/` |
| `npm start` | Roda a build compilada |
| `npm run lint` | Verificação com ESLint |
| `npm run typecheck` | Checagem de tipos (sem emitir) |
| `npm run prisma:migrate` | Cria/aplica migrações em dev |
| `npm run prisma:deploy` | Aplica migrações em produção |

## Convenções
- Validação de entrada com **Zod** no início de cada rota.
- Erros de banco tratados por helpers em `src/lib/errors.ts` (códigos `P2002`, `P2003`).
- Formato de erro padrão: `{ "erro": string, "detalhes"?: object }`.
- Nunca retornar o campo `senha` nas respostas (usar `select`).
- Nomes de campos do domínio e mensagens em **português**.
- Handlers não retornam a `Response`; usam `res.json(...)` seguido de `return;`.
- Rotas assíncronas usam `asyncHandler(...)`.

## Fluxo esperado para uma alteração
1. Se mudar o domínio, altere `prisma/schema.prisma` e rode `npm run prisma:migrate`.
2. Implemente/ajuste a rota em `src/routes/`.
3. Rode `npm run lint`, `npm run typecheck` e `npm run build` — os três precisam passar.
4. Atualize este arquivo se as convenções mudarem.
