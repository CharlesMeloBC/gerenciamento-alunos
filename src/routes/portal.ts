import { Router } from "express";
import { z } from "zod";
import { StatusTarefa, Dificuldade } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { asyncHandler } from "../lib/asyncHandler";
import { autenticarAluno } from "../middleware/auth";
import { hashSenha, verificarSenha } from "../lib/auth";

export const portalRouter = Router();

// GET /portal/perfil — dados do aluno autenticado.
portalRouter.get(
  "/perfil",
  autenticarAluno,
  asyncHandler(async (req, res) => {
    const alunoId = req.aluno!.alunoId;
    const aluno = await prisma.aluno.findUnique({
      where: { id: alunoId },
      select: { id: true, nome: true, email: true, matricula: true, criadoEm: true, deveTrocarSenha: true },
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

const redefinirSenhaSchema = z.object({
  senhaAtual: z.string().min(1, "senha atual é obrigatória").optional(),
  novaSenha: z.string().min(6, "nova senha deve ter no mínimo 6 caracteres"),
});

// PATCH /portal/senha — o aluno redefine a própria senha.
// No primeiro acesso (senha temporária) a senha atual não é exigida — ela acabou de
// ser usada no login. Nas trocas seguintes, ela é obrigatória.
portalRouter.patch(
  "/senha",
  autenticarAluno,
  asyncHandler(async (req, res) => {
    const parsed = redefinirSenhaSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ erro: "Dados inválidos", detalhes: parsed.error.flatten().fieldErrors });
      return;
    }

    const alunoId = req.aluno!.alunoId;
    const aluno = await prisma.aluno.findUnique({ where: { id: alunoId } });
    if (!aluno) {
      res.status(404).json({ erro: "Aluno não encontrado" });
      return;
    }

    if (!aluno.deveTrocarSenha) {
      if (!parsed.data.senhaAtual) {
        res.status(400).json({ erro: "senha atual é obrigatória" });
        return;
      }
      const senhaValida = await verificarSenha(parsed.data.senhaAtual, aluno.senha);
      if (!senhaValida) {
        res.status(401).json({ erro: "Senha atual incorreta" });
        return;
      }
    }

    const senhaHash = await hashSenha(parsed.data.novaSenha);
    await prisma.aluno.update({
      where: { id: alunoId },
      data: { senha: senhaHash, deveTrocarSenha: false },
    });

    res.json({ ok: true });
  }),
);
