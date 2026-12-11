import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { asyncHandler } from "../lib/asyncHandler";
import { verificarSenha, gerarToken } from "../lib/auth";

export const authRouter = Router();

const loginSchema = z.object({
  email: z.string().trim().email("email inválido"),
  senha: z.string().min(1, "senha é obrigatória"),
});

// POST /login — autentica um professor e retorna um token JWT.
authRouter.post(
  "/login",
  asyncHandler(async (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ erro: "Dados inválidos", detalhes: parsed.error.flatten().fieldErrors });
      return;
    }

    const professor = await prisma.professor.findUnique({
      where: { email: parsed.data.email },
    });

    if (!professor) {
      res.status(401).json({ erro: "Email ou senha inválidos" });
      return;
    }

    const senhaValida = await verificarSenha(parsed.data.senha, professor.senha);
    if (!senhaValida) {
      res.status(401).json({ erro: "Email ou senha inválidos" });
      return;
    }

    const token = gerarToken({ role: "PROFESSOR", professorId: professor.id });
    res.json({
      token,
      professor: {
        id: professor.id,
        nome: professor.nome,
        email: professor.email,
        disciplina: professor.disciplina,
      },
    });
  }),
);

// POST /login/aluno — autentica um aluno e retorna um token JWT.
authRouter.post(
  "/login/aluno",
  asyncHandler(async (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ erro: "Dados inválidos", detalhes: parsed.error.flatten().fieldErrors });
      return;
    }

    const aluno = await prisma.aluno.findUnique({
      where: { email: parsed.data.email },
    });

    if (!aluno || !aluno.senha) {
      res.status(401).json({ erro: "Email ou senha inválidos" });
      return;
    }

    const senhaValida = await verificarSenha(parsed.data.senha, aluno.senha);
    if (!senhaValida) {
      res.status(401).json({ erro: "Email ou senha inválidos" });
      return;
    }

    const token = gerarToken({ role: "ALUNO", alunoId: aluno.id });
    res.json({
      token,
      aluno: {
        id: aluno.id,
        nome: aluno.nome,
        email: aluno.email,
        matricula: aluno.matricula,
        deveTrocarSenha: aluno.deveTrocarSenha,
      },
    });
  }),
);
