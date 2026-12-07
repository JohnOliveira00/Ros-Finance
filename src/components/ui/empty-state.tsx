import { Sprout, type LucideIcon } from "lucide-react";
export function EmptyState({ title = "Tudo começa com um primeiro passo", description = "Seus registros aparecerão aqui assim que você começar.", icon: Icon = Sprout, children }: { title?: string; description?: string; icon?: LucideIcon; children?: React.ReactNode }) {
  return <div className="flex flex-col items-center px-4 py-10 text-center"><span className="mb-4 grid size-12 place-items-center rounded-2xl bg-secondary text-primary"><Icon size={22} strokeWidth={1.5} /></span><h3 className="mb-2 text-sm font-semibold">{title}</h3><p className="max-w-xs text-xs leading-relaxed text-muted-foreground">{description}</p>{children && <div className="mt-4">{children}</div>}</div>;
}
