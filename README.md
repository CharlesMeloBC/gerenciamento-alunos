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

   Preencha `DATABASE_URL` e `JWT_SECRET`. As variáveis de e-mail (`RESEND_API_KEY`,
   `EMAIL_REMETENTE`, `EMAIL_REMETENTE_NOME`) são opcionais: sem elas a API cria o
   aluno normalmente, apenas não envia o e-mail.

4. Aplique as migrações:
   ```bash
   npm run prisma:migrate
   ```

5. Rode o servidor:
   ```bash
   npm run dev
   ```

Servidor em `http://localhost:3000`.

## Envio de e-mail (Resend)

Ao cadastrar um aluno (`POST /alunos`), o professor **não define** a senha: a API gera
uma senha temporária de 6 dígitos, envia ao e-mail do aluno via
[Resend](https://resend.com) e marca a conta para troca obrigatória de senha no
primeiro acesso.

| Variável | Descrição |
| --- | --- |
| `RESEND_API_KEY` | Chave de API da Resend (`re_...`) |
| `EMAIL_REMETENTE` | Remetente verificado. Sem domínio, use `onboarding@resend.dev` |
| `EMAIL_REMETENTE_NOME` | Nome exibido do remetente (opcional) |

> Sem domínio verificado, o remetente `onboarding@resend.dev` só entrega para o
> e-mail dono da conta. Se o e-mail não estiver configurado, o aluno é criado
> normalmente (a falha de envio apenas é registrada no log).

## Endpoints
| Método | Rota | Descrição |
| --- | --- | --- |
| GET | `/health` | Verificação de saúde |
| POST | `/professores` | Cadastra um professor |
| POST | `/login` | Login do professor |
| POST | `/login/aluno` | Login do aluno |
| POST | `/alunos` | Cadastra um aluno (gera a senha e envia por e-mail) |
| POST | `/tarefas` | Cria uma tarefa para um aluno |
| PATCH | `/portal/senha` | Aluno redefine a própria senha |

### Exemplos

Cadastrar professor:
```bash
curl -X POST http://localhost:3000/professores \
  -H "Content-Type: application/json" \
  -d '{"nome":"Maria Souza","email":"maria@escola.com","disciplina":"Matemática"}'
```

Cadastrar aluno (a API gera a senha e a envia ao e-mail do aluno):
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
