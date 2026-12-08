import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { isUniqueConstraintError } from "../lib/errors";
import { asyncHandler } from "../lib/asyncHandler";
import { autenticar } from "../middleware/auth";

export const alunosRouter = Router();

const criarAlunoSchema = z.object({
  nome: z.string().trim().min(1, "nome é obrigatório"),
  email: z.string().trim().email("email inválido"),
  matricula: z.string().trim().min(1, "matrícula é obrigatória"),
});

// GET /alunos — lista todos os alunos com a contagem de tarefas (requer autenticação)
alunosRouter.get(
  "/",
  autenticar,
  asyncHandler(async (_req, res) => {
    const alunos = await prisma.aluno.findMany({
      orderBy: { criadoEm: "desc" },
      include: { _count: { select: { tarefas: true } } },
    });
    res.json(alunos);
  }),
);

// GET /alunos/:id/tarefas — lista as tarefas de um aluno (requer autenticação)
alunosRouter.get(
  "/:id/tarefas",
  autenticar,
  asyncHandler(async (req, res) => {
    const aluno = await prisma.aluno.findUnique({ where: { id: req.params.id } });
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

// POST /alunos — cadastra um aluno (requer autenticação)
alunosRouter.post(
  "/",
  autenticar,
  asyncHandler(async (req, res) => {
    const parsed = criarAlunoSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ erro: "Dados inválidos", detalhes: parsed.error.flatten().fieldErrors });
      return;
    }

    try {
      const aluno = await prisma.aluno.create({ data: parsed.data });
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
