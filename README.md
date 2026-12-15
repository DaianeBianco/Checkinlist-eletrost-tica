# Thunder · Checklist de campo – Eletricidade estática

App para celular (abre no navegador) para a vistoria de eletricidade estática por equipamento.

- 28 requisitos do checklist, um por tela, com status C / NC / I / NA
- Condição de cada item: Bom (8–10), Regular (5–7), Ruim (0–4), com nota
- Foto separada por item (nome padronizado `TAG_INSP_ItemNN_FotoNN.jpg`) e foto geral
- Preenchimento por voz (microfone em todos os campos)
- Resultado geral: nota média, % Bom / Regular / Ruim, % com desvio
- Relatório em PDF no padrão Thunder

## Uso sem internet (offline)

- Abra o app **uma vez com internet** e toque em “Instalar app” / “Adicionar à tela inicial”. A partir daí ele abre e funciona sem sinal (Service Worker `sw.js` + `manifest.json`).
- Sem sinal: preencher, tirar fotos, finalizar equipamentos e **Baixar/Compartilhar PDF** (com todas as fotos) funcionam no celular. As bibliotecas de PDF e ZIP ficam dentro do app (`lib/`), sem depender do cdnjs.
- “Finalizar e enviar” sem sinal deixa a vistoria **na fila** (“Aguardando sinal”). Quando a internet volta, o app envia sozinho o PDF, as fotos, `dados.json` (respostas e desvios) e `resumo.json` (resultado), e dispara o e-mail.
- Se uma vistoria já enviada for alterada depois, ela volta para a fila e a cópia na nuvem é **substituída** na mesma pasta (e um novo e-mail é enviado).
- O microfone do app usa o reconhecimento de voz do Chrome, que no Android só funciona com internet. Sem sinal, tocar no 🎤 abre o teclado no campo para **digitar** (no item, abre a caixa de evidência; status, condição e nota são marcados nos botões).

## Onde ficam os dados

| O quê | Onde |
|---|---|
| Código do app | Este repositório (GitHub) e o projeto no Vercel |
| Inspeção em andamento | No celular (IndexedDB do navegador), funciona sem internet |
| Inspeções finalizadas (PDF, fotos, dados) | Vercel Blob, pasta `eletrostatica/` |
| Cópia do PDF | E-mail para os endereços em `MAIL_TO` |

## Variáveis de ambiente (Vercel → Settings → Environment Variables)

| Nome | Para quê |
|---|---|
| `BLOB_READ_WRITE_TOKEN` | Criada automaticamente ao ligar o Blob ao projeto |
| `ACESSO` | Código da equipe exigido para enviar e listar relatórios |
| `MAIL_TO` | Destinatários do e-mail, separados por vírgula |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | Servidor de e-mail. Sem elas, o PDF é salvo na nuvem e o e-mail não é enviado |

## Estrutura

- `index.html` – app (HTML/CSS/JS sem build)
- `build.sh` – monta `public/` no deploy e gera `vendor.js` (cliente do Vercel Blob); jsPDF 2.5.2 e jspdf-autotable 3.8.4 vêm do cdnjs
- `api/upload.js` – autoriza o envio direto do celular para o Blob
- `api/finalizar.js` – envia o e-mail com o PDF
- `api/lista.js` – lista os relatórios salvos

A escala Bom/Regular/Ruim e a nota geral são critério interno complementar ao status do checklist (NR-10, item 10.9.3, conforme o modelo de origem) e devem ser aprovadas tecnicamente.
