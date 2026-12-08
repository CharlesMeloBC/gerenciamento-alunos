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
