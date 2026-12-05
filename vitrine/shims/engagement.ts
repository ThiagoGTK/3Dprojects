/**
 * Substitui "@/app/actions/engagement" (Server Actions) na vitrine estática.
 * Mesmas assinaturas das funções originais, mas rodam no navegador:
 *  - favoritos: salvos no localStorage;
 *  - newsletter, contato e downloads: respondem explicando que é uma demonstração
 *    (nada é enviado nem simulado como se fosse real).
 */
import type { FormState } from "@/components/ui/form-message";
import { toggleFavorite } from "../lib/favorites";

export const DEMO_MSG = "Esta é a vitrine de demonstração (GitHub Pages): cadastro, pagamentos e downloads só funcionam na versão completa da loja.";

export async function toggleFavoriteAction(productId: string): Promise<{ favorited?: boolean; login?: boolean }> {
  return { favorited: toggleFavorite(productId) };
}

export async function subscribeNewsletterAction(_: FormState, _form: FormData): Promise<FormState> {
  return { error: `Inscrição não enviada. ${DEMO_MSG}` };
}

export async function sendContactAction(_: FormState, _form: FormData): Promise<FormState> {
  return { error: `Mensagem não enviada. ${DEMO_MSG} Para falar com a gente, use o e-mail ao lado.` };
}
