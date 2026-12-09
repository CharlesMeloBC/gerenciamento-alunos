import { Request, Response, NextFunction } from "express";
import { verificarToken } from "../lib/auth";

// Estende o Request do Express para carregar o usuário autenticado.
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      professor?: { professorId: string };
      aluno?: { alunoId: string };
    }
  }
}

// Extrai o token do header Authorization (formato "Bearer <token>").
function extrairToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) return null;
  return header.slice("Bearer ".length).trim();
}

// Middleware que exige um token JWT válido de PROFESSOR.
export function autenticar(req: Request, res: Response, next: NextFunction) {
  const token = extrairToken(req);
  if (!token) {
    res.status(401).json({ erro: "Token não fornecido" });
    return;
  }

  try {
    const payload = verificarToken(token);
    if (payload.role !== "PROFESSOR") {
      res.status(403).json({ erro: "Acesso restrito ao professor" });
      return;
    }
    req.professor = { professorId: payload.professorId };
    next();
  } catch {
    res.status(401).json({ erro: "Token inválido ou expirado" });
  }
}

// Middleware que exige um token JWT válido de ALUNO.
export function autenticarAluno(req: Request, res: Response, next: NextFunction) {
  const token = extrairToken(req);
  if (!token) {
    res.status(401).json({ erro: "Token não fornecido" });
    return;
  }

  try {
    const payload = verificarToken(token);
    if (payload.role !== "ALUNO") {
      res.status(403).json({ erro: "Acesso restrito ao aluno" });
      return;
    }
    req.aluno = { alunoId: payload.alunoId };
    next();
  } catch {
    res.status(401).json({ erro: "Token inválido ou expirado" });
  }
}
