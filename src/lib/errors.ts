import { Prisma } from "@prisma/client";

// Violação de campo único (ex.: email já cadastrado).
export function isUniqueConstraintError(e: unknown): boolean {
  return e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002";
}

// Violação de chave estrangeira (ex.: alunoId inexistente).
export function isForeignKeyError(e: unknown): boolean {
  return e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2003";
}
