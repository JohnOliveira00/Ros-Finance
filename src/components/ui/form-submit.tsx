"use client";
import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
export function FormSubmit({ children = "Salvar", className = "btn btn-primary" }: { children?: React.ReactNode; className?: string }) { const { pending } = useFormStatus(); return <button type="submit" className={className} disabled={pending}>{pending && <Loader2 size={16} className="animate-spin" />}{pending ? "Salvando…" : children}</button>; }
