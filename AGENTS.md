# AGENTS.md

Guia para agentes de IA (LLM) que trabalham neste repositório.

## Visão geral
API REST em **Node + Express + TypeScript** para gerenciamento de alunos.
Persistência via **Prisma + PostgreSQL**. Autenticação via **JWT**.

## Estrutura
- `src/index.ts` — ponto de entrada (sobe o servidor HTTP)
- `src/app.ts` — configuração do Express e registro das rotas
- `src/routes/` — um arquivo por recurso (`auth`, `professores`, `alunos`, `tarefas`, `portal`)
- `src/middleware/auth.ts` — middlewares `autenticar` (professor) e `autenticarAluno` (aluno)
- `src/lib/prisma.ts` — cliente Prisma (instância única)
- `src/lib/errors.ts` — helpers para erros do Prisma
- `src/lib/auth.ts` — hash de senha (bcrypt), geração de senha temporária e JWT
- `src/lib/email.ts` — envio de e-mail transacional (Resend)
- `src/lib/asyncHandler.ts` — encaminha rejeições de Promise ao middleware de erro
- `prisma/schema.prisma` — modelos do banco

## Autenticação (dois perfis)
- `POST /professores` — signup público de professor (recebe `senha`, armazena o hash).
- `POST /login` — login do professor; retorna `{ token, professor }`.
- `POST /login/aluno` — login do aluno; retorna `{ token, aluno }` (com `deveTrocarSenha`).
- O token JWT carrega `role` (`PROFESSOR` | `ALUNO`) e o id correspondente.
- Rotas de professor: `GET /alunos`, `GET /alunos/:id/tarefas`, `POST /alunos`, `POST /tarefas`, `PATCH /tarefas/:id`, `DELETE /tarefas/:id`.
- Rotas de aluno: `GET /portal/perfil`, `GET /portal/tarefas`, `PATCH /portal/tarefas/:id`, `PATCH /portal/senha`.
- Token de aluno em rota de professor (e vice-versa) responde `403`.
- Segredo JWT em `JWT_SECRET` (env var). Tokens expiram em 7 dias.

## Senha do aluno e e-mail
- `POST /alunos` **não** recebe `senha`: a API gera uma senha temporária de 6 dígitos, grava o hash (bcrypt) e envia a senha para o e-mail do aluno via Resend.
- `Aluno.deveTrocarSenha` (padrão `true`) marca a troca obrigatória no primeiro acesso.
- `POST /login/aluno` e `GET /portal/perfil` retornam `deveTrocarSenha`.
- `PATCH /portal/senha` recebe `{ senhaAtual, novaSenha }`, valida a senha atual e define a nova (zerando `deveTrocarSenha`).
- Envio em `src/lib/email.ts`; variáveis `RESEND_API_KEY`, `EMAIL_REMETENTE`, `EMAIL_REMETENTE_NOME`. Falha de envio não impede a criação do aluno (apenas loga o erro).

## Status, progresso, dificuldade e dúvida
- Enum `StatusTarefa`: `DEFINIDA` (padrão), `EM_PROGRESSO`, `COMPLETA`.
- Enum `Dificuldade`: `FACIL`, `MEDIA`, `DIFICIL` (opcional, informado pelo aluno).
- `Tarefa.progresso` (0–100, padrão `0`) e `Tarefa.duvida` (texto opcional) são preenchidos pelo aluno.
- O professor pode editar (título, descrição, prazo), alterar o status e excluir tarefas via `PATCH`/`DELETE /tarefas/:id`.
- O aluno altera status, progresso, dificuldade e dúvida via `PATCH /portal/tarefas/:id`.

## Isolamento por professor
- Cada `Aluno` pertence a um `Professor` (campo `professorId`, obrigatório) e tem `senha` própria (gerada no cadastro).
- `GET /alunos` retorna apenas os alunos do professor do token.
- `GET /alunos/:id/tarefas`, `POST /tarefas`, `PATCH /tarefas/:id` e `DELETE /tarefas/:id` validam que o aluno/tarefa é do professor logado (senão `404`).
- `GET /portal/tarefas` e `PATCH /portal/tarefas/:id` só operam sobre tarefas do próprio aluno logado.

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
