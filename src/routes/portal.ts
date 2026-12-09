import { Router } from "express";
import { z } from "zod";
import { StatusTarefa, Dificuldade } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { asyncHandler } from "../lib/asyncHandler";
import { autenticarAluno } from "../middleware/auth";

export const portalRouter = Router();

// GET /portal/perfil — dados do aluno autenticado.
portalRouter.get(
  "/perfil",
  autenticarAluno,
  asyncHandler(async (req, res) => {
    const alunoId = req.aluno!.alunoId;
    const aluno = await prisma.aluno.findUnique({
      where: { id: alunoId },
      select: { id: true, nome: true, email: true, matricula: true, criadoEm: true },
    });
    if (!aluno) {
      res.status(404).json({ erro: "Aluno não encontrado" });
      return;
    }
    res.json(aluno);
  }),
);

// GET /portal/tarefas — lista as tarefas do próprio aluno.
portalRouter.get(
  "/tarefas",
  autenticarAluno,
  asyncHandler(async (req, res) => {
    const alunoId = req.aluno!.alunoId;
    const tarefas = await prisma.tarefa.findMany({
      where: { alunoId },
      orderBy: { criadoEm: "desc" },
    });
    res.json(tarefas);
  }),
);

const atualizarTarefaSchema = z.object({
  status: z.nativeEnum(StatusTarefa).optional(),
  progresso: z.number().int().min(0, "progresso mínimo é 0").max(100, "progresso máximo é 100").optional(),
  dificuldade: z.nativeEnum(Dificuldade).nullable().optional(),
  duvida: z.string().trim().max(1000, "dúvida muito longa").nullable().optional(),
});

// PATCH /portal/tarefas/:id — o aluno atualiza status, progresso, dificuldade e dúvida.
portalRouter.patch(
  "/tarefas/:id",
  autenticarAluno,
  asyncHandler(async (req, res) => {
    const parsed = atualizarTarefaSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ erro: "Dados inválidos", detalhes: parsed.error.flatten().fieldErrors });
      return;
    }

    const alunoId = req.aluno!.alunoId;
    const tarefa = await prisma.tarefa.findFirst({
      where: { id: req.params.id, alunoId },
      select: { id: true },
    });
    if (!tarefa) {
      res.status(404).json({ erro: "Tarefa não encontrada" });
      return;
    }

    const atualizada = await prisma.tarefa.update({
      where: { id: tarefa.id },
      data: parsed.data,
    });
    res.json(atualizada);
  }),
);
