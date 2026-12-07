"use client";
import { useState } from "react";
import { parseMoney } from "@/lib/finance/calculations";
import { moneyInput } from "@/lib/format";

export function MoneyInput({ name, defaultValue = 0, required = true, label = "Valor (R$)", allowNegative = false }: { name: string; defaultValue?: number; required?: boolean; label?: string; allowNegative?: boolean }) {
  const [value, setValue] = useState(defaultValue ? moneyInput(defaultValue) : "");
  return <label className="field"><span className="label">{label}</span><div className="money-field"><span className="money-prefix" aria-hidden="true">R$</span><input className="input money-input tabular-nums" name={name} value={value} inputMode="decimal" required={required} placeholder="0,00" maxLength={18} onChange={(event) => { const next = event.target.value.replace(/[^\d,.-]/g, ""); if (!allowNegative && next.includes("-")) return; setValue(next); }} onBlur={() => { const cents = parseMoney(value, allowNegative); if (cents !== null) setValue(moneyInput(cents)); }} aria-label={label} /></div></label>;
}
