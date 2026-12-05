/**
 * Limitador de tentativas em memória (janela deslizante simples).
 * Protege login, cadastro e recuperação de senha contra força bruta.
 * Obs.: em deploy com várias instâncias, troque por Redis/Upstash.
 */
const hits = new Map<string, number[]>();

export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const arr = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (arr.length >= limit) {
    hits.set(key, arr);
    return false; // bloqueado
  }
  arr.push(now);
  hits.set(key, arr);
  return true;
}
