import nodemailer from 'nodemailer';
import { corpo, codigoOk } from './_comum.js';

const PADRAO = 'daiane.bianco@thunder.ind.br,edcarlos@thunder.ind.br';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Envia o e-mail com o PDF depois que o celular terminou de salvar tudo no Blob.
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST' });
  const b = corpo(req);
  if (!codigoOk(b.codigo)) return res.status(401).json({ error: 'Código de acesso inválido' });
  if (!/^https:\/\/[a-z0-9]+\.(public|private)\.blob\.vercel-storage\.com\//i.test(b.pdfUrl || '')) {
    return res.status(400).json({ error: 'Link do PDF inválido' });
  }
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM, GAS_URL } = process.env;
  if (!GAS_URL && (!SMTP_HOST || !SMTP_USER || !SMTP_PASS)) {
    return res.status(200).json({ email: 'nao_configurado' });
  }
  const r = b.resumo || {};
  const para = (process.env.MAIL_TO || PADRAO).split(',').map((s) => s.trim()).filter(Boolean);
  const assunto = `Checklist eletricidade estática – ${r.tag || 'sem TAG'} – nota ${r.nota ?? '–'} (${r.classe || ''})`;
  const html = `<div style="font-family:Arial,sans-serif;font-size:14px;color:#141414">
  <div style="background:#141414;color:#FFC22F;padding:12px 16px;font-size:18px;font-weight:bold">THUNDER • Checklist de eletricidade estática</div>
  <p><b>TAG:</b> ${esc(r.tag)} &nbsp; <b>Equipamento:</b> ${esc(r.equip)}<br><b>Inspeção:</b> ${esc(r.num)} &nbsp; <b>Data:</b> ${esc(r.data)} &nbsp; <b>Inspetor:</b> ${esc(r.insp)}</p>
  <p style="font-size:16px"><b>Nota geral: ${esc(r.nota)} / 10 – ${esc(r.classe)}</b><br>
  Bom ${esc(r.bom)} • Regular ${esc(r.reg)} • Ruim ${esc(r.ruim)} • Com desvio (NC+I) ${esc(r.desvio)}<br>
  Conclusão do inspetor: <b>${esc(r.concl || 'não definida')}</b></p>
  <p><a href="${esc(b.pdfUrl)}">Abrir o relatório em PDF</a>${b.pastaUrl ? ` • <a href="${esc(b.pastaUrl)}">ver todas as inspeções</a>` : ''}</p>
  <p style="color:#595959;font-size:12px">Enviado automaticamente pelo app de checklist. Os arquivos ficam guardados no Vercel Blob, pasta eletrostatica/.</p></div>`;

  // Caminho 1: script do Google (Apps Script) envia pelo Gmail, sem senha no Vercel.
  if (GAS_URL) {
    try {
      const g = await fetch(GAS_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ assunto, html, pdfUrl: b.pdfUrl, pdfNome: b.pdfNome || 'relatorio.pdf', pdfBytes: b.pdfBytes || 0 }),
        redirect: 'follow',
      });
      const txt = await g.text();
      let j;
      try { j = JSON.parse(txt); } catch (_) { j = { email: 'falhou', erro: `Resposta inesperada do script (${g.status})` }; }
      return res.status(200).json(j);
    } catch (e) {
      return res.status(200).json({ email: 'falhou', erro: e.message });
    }
  }

  // Caminho 2: SMTP (usado se GAS_URL não estiver configurado).
  try {
    const t = nodemailer.createTransport({
      host: SMTP_HOST,
      port: Number(SMTP_PORT || 587),
      secure: Number(SMTP_PORT) === 465,
      auth: { user: SMTP_USER, pass: SMTP_PASS },
    });
    const anexo = (b.pdfBytes || 0) < 18 * 1024 * 1024
      ? [{ filename: b.pdfNome || 'relatorio.pdf', path: b.pdfUrl, contentType: 'application/pdf' }]
      : [];
    await t.sendMail({ from: MAIL_FROM || SMTP_USER, to: para, subject: assunto, html, attachments: anexo });
    res.status(200).json({ email: 'enviado', para });
  } catch (e) {
    res.status(200).json({ email: 'falhou', erro: e.message });
  }
}
