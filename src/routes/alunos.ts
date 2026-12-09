import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { isUniqueConstraintError } from "../lib/errors";
import { asyncHandler } from "../lib/asyncHandler";
import { autenticar } from "../middleware/auth";
import { hashSenha } from "../lib/auth";

export const alunosRouter = Router();

const criarAlunoSchema = z.object({
  nome: z.string().trim().min(1, "nome é obrigatório"),
  email: z.string().trim().email("email inválido"),
  senha: z.string().min(6, "senha deve ter no mínimo 6 caracteres"),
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
    try {
      const senhaHash = await hashSenha(parsed.data.senha);
      const aluno = await prisma.aluno.create({
        data: { ...parsed.data, senha: senhaHash, professorId },
        select: { ...alunoSelect, _count: { select: { tarefas: true } } },
      });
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
