import path from "path";
import express from "express";
import cors from "cors";
import { authRouter } from "./routes/auth";
import { professoresRouter } from "./routes/professores";
import { alunosRouter } from "./routes/alunos";
import { tarefasRouter } from "./routes/tarefas";
import { portalRouter } from "./routes/portal";

export const app = express();

app.use(cors());
app.use(express.json());

// Tela de teste que consome a API (arquivos estáticos).
app.use(express.static(path.join(__dirname, "..", "public")));

// Usado pelo Render e por verificações de saúde.
app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use(authRouter);
app.use("/professores", professoresRouter);
app.use("/alunos", alunosRouter);
app.use("/tarefas", tarefasRouter);
app.use("/portal", portalRouter);

app.use((_req, res) => {
  res.status(404).json({ erro: "Rota não encontrada" });
});

// Tratador de erros centralizado.
// Detalha o erro para facilitar o debug neste projeto de aprendizado.
app.use(
  (err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error(err);
    const mensagem = err instanceof Error ? err.message : "Erro interno do servidor";
    res.status(500).json({ erro: "Erro interno do servidor", detalhe: mensagem });
  },
);
