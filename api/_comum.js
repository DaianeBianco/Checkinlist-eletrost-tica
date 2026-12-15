export const PASTA = 'eletrostatica/';
export function corpo(req) {
  if (!req.body) return {};
  return typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
}
export function codigoOk(c) {
  const esperado = process.env.ACESSO;
  return !esperado || String(c || '').trim() === esperado;
}
