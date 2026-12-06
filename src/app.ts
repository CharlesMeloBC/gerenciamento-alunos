import express from "express";
import cors from "cors";
import { professoresRouter } from "./routes/professores";
import { alunosRouter } from "./routes/alunos";
import { tarefasRouter } from "./routes/tarefas";

export const app = express();

app.use(cors());
app.use(express.json());

// Usado pelo Render e por verificações de saúde.
app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/professores", professoresRouter);
app.use("/alunos", alunosRouter);
app.use("/tarefas", tarefasRouter);

app.use((_req, res) => {
  res.status(404).json({ erro: "Rota não encontrada" });
});

// Tratador de erros centralizado.
// Em desenvolvimento, detalha o erro para facilitar o debug.
app.use(
  (err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error(err);
    const isDev = process.env.NODE_ENV !== "production";
    const mensagem = err instanceof Error ? err.message : "Erro interno do servidor";
    res.status(500).json({
      erro: "Erro interno do servidor",
      ...(isDev ? { detalhe: mensagem } : {}),
    });
  },
);
