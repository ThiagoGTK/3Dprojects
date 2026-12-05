"use client";
import { useActionState, useState } from "react";
import { Star } from "lucide-react";
import { submitReviewAction } from "@/app/actions/engagement";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";

/** Formulário de avaliação com seleção de estrelas. */
export function ReviewForm({ productId, existing }: { productId: string; existing?: { rating: number; comment: string } }) {
  const [state, action] = useActionState(submitReviewAction, undefined);
  const [rating, setRating] = useState(existing?.rating ?? 0);
  const [hover, setHover] = useState(0);
  return (
    <form action={action} className="card space-y-4 p-5">
      <p className="font-semibold">{existing ? "Editar sua avaliação" : "Avalie este modelo"}</p>
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="rating" value={rating} />
      <div className="flex gap-1" onMouseLeave={() => setHover(0)} role="radiogroup" aria-label="Nota">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} estrela${n > 1 ? "s" : ""}`} onMouseEnter={() => setHover(n)} onClick={() => setRating(n)}>
            <Star className={`size-7 transition ${(hover || rating) >= n ? "fill-amber-400 text-amber-400" : "text-surface-3"}`} />
          </button>
        ))}
      </div>
      <textarea name="comment" defaultValue={existing?.comment} rows={3} required minLength={5} maxLength={1500} placeholder="Como foi a impressão? Conte sua experiência com o modelo…" className="input" />
      <FormMessage state={state} />
      <SubmitButton pendingText="Publicando…">Publicar avaliação</SubmitButton>
    </form>
  );
}
