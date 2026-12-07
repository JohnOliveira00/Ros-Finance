"use client";
import * as Primitive from "@radix-ui/react-tooltip";
import { Info } from "lucide-react";
export function InfoTip({ children }: { children: string }) { return <Primitive.Provider delayDuration={150}><Primitive.Root><Primitive.Trigger asChild><button type="button" aria-label={children} className="inline-flex rounded-full p-1 opacity-70 hover:opacity-100"><Info size={13} /></button></Primitive.Trigger><Primitive.Portal><Primitive.Content sideOffset={8} className="z-80 max-w-64 rounded-xl bg-foreground px-3 py-2 text-xs leading-relaxed text-white shadow-lg">{children}<Primitive.Arrow className="fill-foreground" /></Primitive.Content></Primitive.Portal></Primitive.Root></Primitive.Provider>; }
