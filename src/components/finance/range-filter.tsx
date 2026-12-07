"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { customRangeSchema } from "@/lib/validation/finance";
import type { DateRange } from "@/types/finance";

export function RangeFilter({ range }: { range: DateRange }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const custom = params.has("start") || params.has("end");
  return <form className="no-print flex flex-wrap items-end gap-3" onSubmit={event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const parsed = customRangeSchema.safeParse({ start: form.get("start"), end: form.get("end") });
    if (!parsed.success) { setError(parsed.error.issues[0].message); return; }
    setError("");
    const next = new URLSearchParams(params.toString());
    next.set("start", parsed.data.start); next.set("end", parsed.data.end);
    startTransition(() => router.replace(`${pathname}?${next}`, { scroll: false }));
  }}>
    <label className="field flex-1 sm:flex-none"><span className="label">De</span><input type="date" name="start" defaultValue={range.start} className="input" required /></label>
    <label className="field flex-1 sm:flex-none"><span className="label">Até</span><input type="date" name="end" defaultValue={range.end} className="input" required /></label>
    <button type="submit" className="btn btn-secondary" disabled={pending}>Aplicar datas</button>
    {custom && <button type="button" className="btn btn-ghost" disabled={pending} onClick={() => {
      const next = new URLSearchParams(params.toString()); next.delete("start"); next.delete("end");
      startTransition(() => router.replace(`${pathname}?${next}`, { scroll: false }));
    }}>Usar período do cabeçalho</button>}
    {error && <p role="alert" className="w-full text-sm text-destructive">{error}</p>}
  </form>;
}
