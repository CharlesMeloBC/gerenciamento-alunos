import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { isForeignKeyError } from "../lib/errors";
import { asyncHandler } from "../lib/asyncHandler";
import { autenticar } from "../middleware/auth";

export const tarefasRouter = Router();

const criarTarefaSchema = z.object({
  titulo: z.string().trim().min(1, "título é obrigatório"),
  descricao: z.string().trim().min(1).optional(),
  prazo: z.coerce.date().optional(),
  alunoId: z.string().uuid("alunoId deve ser um UUID válido"),
});

// POST /tarefas — cria uma tarefa para um aluno (requer autenticação)
tarefasRouter.post(
  "/",
  autenticar,
  asyncHandler(async (req, res) => {
    const parsed = criarTarefaSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ erro: "Dados inválidos", detalhes: parsed.error.flatten().fieldErrors });
      return;
    }

    // Só permite criar tarefa para um aluno do próprio professor.
    const professorId = req.professor!.professorId;
    const dono = await prisma.aluno.findFirst({
      where: { id: parsed.data.alunoId, professorId },
      select: { id: true },
    });
    if (!dono) {
      res.status(404).json({ erro: "Aluno não encontrado" });
      return;
    }

    try {
      const tarefa = await prisma.tarefa.create({ data: parsed.data });
      res.status(201).json(tarefa);
    } catch (e) {
      if (isForeignKeyError(e)) {
        res.status(404).json({ erro: "Aluno não encontrado" });
        return;
      }
      throw e;
    }
  }),
);
