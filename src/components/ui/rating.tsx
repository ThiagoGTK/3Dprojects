import { Star } from "lucide-react";

/** Estrelas de avaliação (aceita meia estrela visualmente via largura do preenchimento). */
export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${value.toFixed(1)} de 5 estrelas`}>
      {[1, 2, 3, 4, 5].map((i) => {
        const fill = Math.max(0, Math.min(1, value - (i - 1)));
        return (
          <span key={i} className="relative inline-block" style={{ width: size, height: size }}>
            <Star className="absolute inset-0 text-surface-3" fill="currentColor" style={{ width: size, height: size }} strokeWidth={0} />
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
              <Star className="text-amber-400" fill="currentColor" style={{ width: size, height: size }} strokeWidth={0} />
            </span>
          </span>
        );
      })}
    </span>
  );
}
