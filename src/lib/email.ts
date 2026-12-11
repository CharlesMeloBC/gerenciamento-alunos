// Envio de e-mail transacional via Resend (https://resend.com).
// Usa a API HTTP com o `fetch` global (Node 20+) — sem dependências novas.
//
// Variáveis de ambiente:
// - RESEND_API_KEY ....... chave de API da Resend (obrigatória para enviar)
// - EMAIL_REMETENTE ...... remetente verificado (padrão: onboarding@resend.dev)
// - EMAIL_REMETENTE_NOME . nome exibido do remetente (opcional)

const RESEND_API_URL = "https://api.resend.com/emails";

interface EnviarEmailParams {
  para: string;
  assunto: string;
  html: string;
}

// Envia um e-mail pela Resend. Lança erro se a Resend responder algo diferente de 2xx.
export async function enviarEmail({ para, assunto, html }: EnviarEmailParams): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new Error("RESEND_API_KEY não configurada");
  }

  const remetenteEmail = process.env.EMAIL_REMETENTE ?? "onboarding@resend.dev";
  const remetenteNome = process.env.EMAIL_REMETENTE_NOME;
  const from = remetenteNome ? `${remetenteNome} <${remetenteEmail}>` : remetenteEmail;

  const resposta = await fetch(RESEND_API_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [para],
      subject: assunto,
      html,
    }),
  });

  if (!resposta.ok) {
    const detalhe = await resposta.text();
    throw new Error(`Falha ao enviar e-mail (${resposta.status}): ${detalhe}`);
  }
}
