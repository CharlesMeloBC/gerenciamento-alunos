import { Request, Response, NextFunction } from "express";
import { verificarToken, type TokenPayload } from "../lib/auth";

// Estende o Request do Express para carregar o professor autenticado.
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      professor?: TokenPayload;
    }
  }
}

// Middleware que exige um token JWT válido no header Authorization.
export function autenticar(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    res.status(401).json({ erro: "Token não fornecido" });
    return;
  }

  const token = header.slice("Bearer ".length).trim();
  try {
    req.professor = verificarToken(token);
    next();
  } catch {
    res.status(401).json({ erro: "Token inválido ou expirado" });
  }
}
