import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { isUniqueConstraintError } from "../lib/errors";
import { asyncHandler } from "../lib/asyncHandler";

export const professoresRouter = Router();

const criarProfessorSchema = z.object({
  nome: z.string().trim().min(1, "nome é obrigatório"),
  email: z.string().trim().email("email inválido"),
  disciplina: z.string().trim().min(1).optional(),
});

// POST /professores — cadastra um professor
professoresRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const parsed = criarProfessorSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ erro: "Dados inválidos", detalhes: parsed.error.flatten().fieldErrors });
      return;
    }

    try {
      const professor = await prisma.professor.create({ data: parsed.data });
      res.status(201).json(professor);
    } catch (e) {
      if (isUniqueConstraintError(e)) {
        res.status(409).json({ erro: "Já existe um professor com este email" });
        return;
      }
      throw e;
    }
  }),
);
