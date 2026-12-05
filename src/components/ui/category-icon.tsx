import { Bot, Cog, Dices, Flower2, Headphones, Home, Lamp, LayoutGrid, Rocket, Shapes, Sparkles, Wrench, type LucideProps } from "lucide-react";

/** Mapeia o nome salvo no banco para o ícone (lista fechada = bundle menor). */
const MAP = { Bot, Cog, Dices, Flower2, Headphones, Home, Lamp, LayoutGrid, Rocket, Shapes, Sparkles, Wrench };
export const CATEGORY_ICON_NAMES = Object.keys(MAP);

export function CategoryIcon({ name, ...props }: { name?: string | null } & Omit<LucideProps, "name">) {
  const Icon = MAP[(name ?? "Shapes") as keyof typeof MAP] ?? Shapes;
  return <Icon {...props} />;
}
