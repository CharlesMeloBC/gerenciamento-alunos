import { PrismaClient } from "@prisma/client";

// Instância única do Prisma, reutilizada pelas rotas.
export const prisma = new PrismaClient();
