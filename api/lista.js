import { list } from '@vercel/blob';
import { PASTA, codigoOk } from './_comum.js';

// Lista as inspeções salvas na pasta "eletrostatica/" (protegida pelo código de acesso).
export default async function handler(req, res) {
  const codigo = (req.query && req.query.codigo) || '';
  if (!codigoOk(codigo)) return res.status(401).json({ error: 'Código de acesso inválido' });
  try {
    const blobs = [];
    let cursor;
    do {
      const r = await list({ prefix: PASTA, limit: 1000, cursor });
      blobs.push(...r.blobs);
      cursor = r.hasMore ? r.cursor : undefined;
    } while (cursor);
    const pastas = {};
    for (const b of blobs) {
      const parte = b.pathname.slice(PASTA.length).split('/');
      if (parte.length < 2) continue;
      const p = (pastas[parte[0]] ??= { pasta: parte[0], fotos: 0, bytes: 0 });
      p.bytes += b.size;
      if (parte[1] === 'resumo.json') p.resumoUrl = b.url;
      else if (parte[1].endsWith('.pdf')) { p.pdfUrl = b.url; p.pdfNome = parte[1]; p.enviado = b.uploadedAt; }
      else if (parte[1] === 'fotos') p.fotos++;
    }
    const itens = await Promise.all(Object.values(pastas).map(async (p) => {
      if (p.resumoUrl) { try { p.resumo = await (await fetch(p.resumoUrl, { cache: 'no-store' })).json(); } catch (_) {} }
      return p;
    }));
    itens.sort((a, b) => String(b.enviado || '').localeCompare(String(a.enviado || '')));
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json({ itens, totalBytes: blobs.reduce((s, b) => s + b.size, 0) });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
}
