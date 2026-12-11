import crypto from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

// Segredo para assinar os tokens JWT. Em produção, defina JWT_SECRET nas env vars.
const JWT_SECRET = process.env.JWT_SECRET ?? "segredo-desenvolvimento";
const JWT_EXPIRES_IN = "7d";

// Hash de senha com bcrypt.
export async function hashSenha(senha: string): Promise<string> {
  return bcrypt.hash(senha, 10);
}

// Gera uma senha temporária numérica de 6 dígitos (usada no cadastro do aluno).
export function gerarSenhaTemporaria(): string {
  return crypto.randomInt(0, 1_000_000).toString().padStart(6, "0");
}

// Compara uma senha em texto puro com o hash armazenado.
export async function verificarSenha(senha: string, hash: string): Promise<boolean> {
  return bcrypt.compare(senha, hash);
}

export type TokenPayload =
  | { role: "PROFESSOR"; professorId: string }
  | { role: "ALUNO"; alunoId: string };

// Assina um token JWT para o usuário autenticado (professor ou aluno).
export function gerarToken(payload: TokenPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

// Verifica e decodifica um token JWT. Lança erro se for inválido/expirado.
export function verificarToken(token: string): TokenPayload {
  return jwt.verify(token, JWT_SECRET) as TokenPayload;
}
