"use client";
import * as Primitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";

export function Dialog({ open, onOpenChange, title, description, children }: { open: boolean; onOpenChange: (open: boolean) => void; title: string; description?: string; children: React.ReactNode }) {
  return <Primitive.Root open={open} onOpenChange={onOpenChange}><Primitive.Portal><Primitive.Overlay className="dialog-overlay" /><Primitive.Content className="dialog-content" aria-describedby={description ? undefined : undefined}><div className="mb-6 flex items-start justify-between gap-4"><div><Primitive.Title className="font-display text-xl font-bold tracking-tight">{title}</Primitive.Title><Primitive.Description className={description ? "mt-2 text-sm text-muted-foreground" : "sr-only"}>{description ?? title}</Primitive.Description></div><Primitive.Close className="icon-button shrink-0" aria-label="Fechar"><X size={18} /></Primitive.Close></div>{children}</Primitive.Content></Primitive.Portal></Primitive.Root>;
}
