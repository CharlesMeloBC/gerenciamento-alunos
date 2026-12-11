import { Router } from "express";
import { z } from "zod";
import { StatusTarefa } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { isForeignKeyError } from "../lib/errors";
import { asyncHandler } from "../lib/asyncHandler";
import { autenticar } from "../middleware/auth";

export const tarefasRouter = Router();

const criarTarefaSchema = z.object({
  titulo: z.string().trim().min(1, "título é obrigatório"),
  descricao: z.string().trim().min(1).optional(),
  prazo: z.coerce.date().optional(),
  status: z.nativeEnum(StatusTarefa).optional(),
  alunoId: z.string().uuid("alunoId deve ser um UUID válido"),
});

const atualizarTarefaSchema = z
  .object({
    titulo: z.string().trim().min(1, "título é obrigatório").optional(),
    descricao: z.string().trim().min(1, "descrição não pode ser vazia").nullable().optional(),
    prazo: z.coerce.date().nullable().optional(),
    status: z.nativeEnum(StatusTarefa).optional(),
  })
  .refine((dados) => Object.values(dados).some((valor) => valor !== undefined), {
    message: "Informe ao menos um campo para atualizar",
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

// PATCH /tarefas/:id — edita título/descrição/prazo e/ou status de uma tarefa do professor (requer autenticação)
tarefasRouter.patch(
  "/:id",
  autenticar,
  asyncHandler(async (req, res) => {
    const parsed = atualizarTarefaSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ erro: "Dados inválidos", detalhes: parsed.error.flatten() });
      return;
    }

    // Só permite alterar tarefa de um aluno do próprio professor.
    const professorId = req.professor!.professorId;
    const tarefa = await prisma.tarefa.findFirst({
      where: { id: req.params.id, aluno: { professorId } },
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

// DELETE /tarefas/:id — exclui uma tarefa do professor (requer autenticação)
tarefasRouter.delete(
  "/:id",
  autenticar,
  asyncHandler(async (req, res) => {
    // Só permite excluir tarefa de um aluno do próprio professor.
    const professorId = req.professor!.professorId;
    const tarefa = await prisma.tarefa.findFirst({
      where: { id: req.params.id, aluno: { professorId } },
      select: { id: true },
    });
    if (!tarefa) {
      res.status(404).json({ erro: "Tarefa não encontrada" });
      return;
    }

    await prisma.tarefa.delete({ where: { id: tarefa.id } });
    res.status(204).send();
  }),
);
