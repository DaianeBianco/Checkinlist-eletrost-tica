import { handleUpload } from '@vercel/blob/client';
import { PASTA, corpo, codigoOk } from './_comum.js';

// Gera o token para o celular enviar arquivos direto ao Vercel Blob (pasta "eletrostatica/").
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST' });
  try {
    const resultado = await handleUpload({
      body: corpo(req),
      request: req,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        if (!pathname.startsWith(PASTA) || pathname.includes('..')) throw new Error('Caminho inválido');
        let codigo = '';
        try { codigo = JSON.parse(clientPayload || '{}').codigo; } catch (_) {}
        if (!codigoOk(codigo)) throw new Error('Código de acesso inválido');
        return {
          allowedContentTypes: ['application/pdf', 'image/jpeg', 'image/png', 'application/json'],
          maximumSizeInBytes: 80 * 1024 * 1024,
          addRandomSuffix: false,
          allowOverwrite: true,
        };
      },
    });
    res.status(200).json(resultado);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
}
