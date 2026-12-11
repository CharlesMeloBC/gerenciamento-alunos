import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { isUniqueConstraintError } from "../lib/errors";
import { asyncHandler } from "../lib/asyncHandler";
import { autenticar } from "../middleware/auth";
import { hashSenha, gerarSenhaTemporaria } from "../lib/auth";
import { enviarEmail } from "../lib/email";

export const alunosRouter = Router();

const criarAlunoSchema = z.object({
  nome: z.string().trim().min(1, "nome é obrigatório"),
  email: z.string().trim().email("email inválido"),
  matricula: z.string().trim().min(1, "matrícula é obrigatória"),
});

// Campos públicos do aluno (nunca expõe a senha).
const alunoSelect = {
  id: true,
  nome: true,
  email: true,
  matricula: true,
  criadoEm: true,
  professorId: true,
} as const;

// GET /alunos — lista os alunos do professor autenticado (requer autenticação)
alunosRouter.get(
  "/",
  autenticar,
  asyncHandler(async (req, res) => {
    const professorId = req.professor!.professorId;
    const alunos = await prisma.aluno.findMany({
      where: { professorId },
      orderBy: { criadoEm: "desc" },
      select: { ...alunoSelect, _count: { select: { tarefas: true } } },
    });
    res.json(alunos);
  }),
);

// GET /alunos/:id/tarefas — lista as tarefas de um aluno do professor (requer autenticação)
alunosRouter.get(
  "/:id/tarefas",
  autenticar,
  asyncHandler(async (req, res) => {
    const professorId = req.professor!.professorId;
    const aluno = await prisma.aluno.findFirst({
      where: { id: req.params.id, professorId },
    });
    if (!aluno) {
      res.status(404).json({ erro: "Aluno não encontrado" });
      return;
    }

    const tarefas = await prisma.tarefa.findMany({
      where: { alunoId: aluno.id },
      orderBy: { criadoEm: "desc" },
    });

    res.json({
      aluno: { id: aluno.id, nome: aluno.nome, email: aluno.email, matricula: aluno.matricula },
      tarefas,
    });
  }),
);

// POST /alunos — cadastra um aluno vinculado ao professor autenticado (requer autenticação)
alunosRouter.post(
  "/",
  autenticar,
  asyncHandler(async (req, res) => {
    const parsed = criarAlunoSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ erro: "Dados inválidos", detalhes: parsed.error.flatten().fieldErrors });
      return;
    }

    const professorId = req.professor!.professorId;
    const { nome, email, matricula } = parsed.data;
    try {
      // O professor não define a senha: geramos uma temporária de 6 dígitos
      // e enviamos por e-mail. O aluno deve trocá-la no primeiro acesso.
      const senhaTemporaria = gerarSenhaTemporaria();
      const senhaHash = await hashSenha(senhaTemporaria);

      const aluno = await prisma.aluno.create({
        data: { nome, email, matricula, senha: senhaHash, professorId },
        select: { ...alunoSelect, _count: { select: { tarefas: true } } },
      });

      // Envia a senha sem bloquear a resposta (falhas apenas são registradas).
      enviarEmail({
        para: email,
        assunto: "Sua senha de acesso — Conservatório de Música",
        html: corpoEmailSenha(nome, email, senhaTemporaria),
      }).catch((erro) => console.error("Falha ao enviar e-mail de senha:", erro));

      res.status(201).json(aluno);
    } catch (e) {
      if (isUniqueConstraintError(e)) {
        res.status(409).json({ erro: "Já existe um aluno com este email ou matrícula" });
        return;
      }
      throw e;
    }
  }),
);

// Corpo HTML do e-mail enviado ao aluno com a senha temporária.
function corpoEmailSenha(nome: string, email: string, senha: string): string {
  // O código fica sozinho dentro do próprio bloco (sem espaços/quebras de linha em
  // volta) para que, ao copiar, venham apenas os dígitos — sem espaço na frente.
  const codigo = `<span style="display: inline-block; padding: 10px 18px; background: #f5ede1; border: 1px solid #d9c3a3; border-radius: 8px; font-family: 'Courier New', Courier, monospace; font-size: 22px; letter-spacing: 6px; color: #3b2417;">${senha}</span>`;

  return `
    <div style="font-family: Arial, Helvetica, sans-serif; color: #3b2417; line-height: 1.5;">
      <h2 style="margin: 0 0 12px;">Bem-vindo(a), ${nome}!</h2>
      <p>Seu professor criou uma conta para você no Conservatório de Música.</p>
      <p>Use os dados abaixo para entrar no portal do aluno:</p>
      <p style="margin: 12px 0;"><strong>Email:</strong> ${email}</p>
      <p style="margin: 12px 0 6px;"><strong>Senha temporária:</strong> (são apenas os ${senha.length} números abaixo)</p>
      <p style="margin: 0 0 12px;">${codigo}</p>
      <p>No primeiro acesso você será solicitado a definir uma nova senha.</p>
    </div>
  `;
}
