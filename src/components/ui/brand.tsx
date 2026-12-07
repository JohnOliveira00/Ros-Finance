export function Brand({ compact = false }: { compact?: boolean }) {
  return <div className="flex items-center gap-3 whitespace-nowrap"><span className="brand-mark">r<span className="brand-dot">.</span></span>{!compact && <span className="font-display text-xl font-bold tracking-tight">rosé<span className="ml-1 font-normal text-muted-foreground">finance</span></span>}</div>;
}
