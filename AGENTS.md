# AGENTS.md

Guia para agentes de IA (LLM) que trabalham neste repositório.

## Visão geral
API REST em **Node + Express + TypeScript** para gerenciamento de alunos.
Persistência via **Prisma + PostgreSQL**.

## Estrutura
- `src/index.ts` — ponto de entrada (sobe o servidor HTTP)
- `src/app.ts` — configuração do Express e registro das rotas
- `src/routes/` — um arquivo por recurso (`professores`, `alunos`, `tarefas`)
- `src/lib/prisma.ts` — cliente Prisma (instância única)
- `src/lib/errors.ts` — helpers para erros do Prisma
- `prisma/schema.prisma` — modelos do banco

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
- Nomes de campos do domínio e mensagens em **português**.
- Handlers não retornam a `Response`; usam `res.json(...)` seguido de `return;`.

## Fluxo esperado para uma alteração
1. Se mudar o domínio, altere `prisma/schema.prisma` e rode `npm run prisma:migrate`.
2. Implemente/ajuste a rota em `src/routes/`.
3. Rode `npm run lint`, `npm run typecheck` e `npm run build` — os três precisam passar.
4. Atualize este arquivo se as convenções mudarem.
