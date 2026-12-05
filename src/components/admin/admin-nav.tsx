"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, Boxes, FolderTree, Inbox, Mail, MessageSquareText, Newspaper, Package, Palette, Star, TicketPercent, Users } from "lucide-react";

const LINKS = [
  { href: "/admin", label: "Dashboard", icon: BarChart3 },
  { href: "/admin/produtos", label: "Produtos", icon: Boxes },
  { href: "/admin/pedidos", label: "Pedidos", icon: Package },
  { href: "/admin/categorias", label: "Categorias", icon: FolderTree },
  { href: "/admin/criadores", label: "Criadores", icon: Palette },
  { href: "/admin/cupons", label: "Cupons", icon: TicketPercent },
  { href: "/admin/usuarios", label: "Usuários", icon: Users },
  { href: "/admin/avaliacoes", label: "Avaliações", icon: Star },
  { href: "/admin/mensagens", label: "Mensagens", icon: Inbox },
  { href: "/admin/newsletter", label: "Newsletter", icon: Newspaper },
  { href: "/admin/emails", label: "E-mails enviados", icon: Mail },
];

/** Menu lateral do painel administrativo. */
export function AdminNav({ unread }: { unread: number }) {
  const path = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto lg:flex-col">
      {LINKS.map(({ href, label, icon: Icon }) => {
        const active = href === "/admin" ? path === href : path.startsWith(href);
        return (
          <Link key={href} href={href} className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition ${active ? "bg-primary/15 text-fg ring-1 ring-primary/40" : "text-muted hover:bg-surface-2 hover:text-fg"}`}>
            <Icon className="size-4" /> {label}
            {href === "/admin/mensagens" && unread > 0 && <span className="badge ml-auto bg-primary text-white">{unread}</span>}
          </Link>
        );
      })}
      <Link href="/" className="mt-2 hidden items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-subtle hover:text-fg lg:flex"><MessageSquareText className="size-4" /> Ver a loja</Link>
    </nav>
  );
}
