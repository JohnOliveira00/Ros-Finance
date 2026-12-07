"use client";
import { useEffect, useRef } from "react";
import { animate, useReducedMotion } from "motion/react";
import { currency } from "@/lib/format";
export function AnimatedMoney({ value }: { value: number }) { const ref = useRef<HTMLSpanElement>(null); const previous = useRef(value); const reduced = useReducedMotion(); useEffect(() => { if (reduced || !ref.current) { previous.current = value; return; } const control = animate(previous.current, value, { duration: .32, onUpdate: (current) => { if (ref.current) ref.current.textContent = currency(Math.round(current)); } }); previous.current = value; return () => control.stop(); }, [value, reduced]); return <span ref={ref} className="tabular-nums">{currency(value)}</span>; }
