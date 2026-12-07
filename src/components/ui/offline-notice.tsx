"use client";
import { useSyncExternalStore } from "react";
import { WifiOff } from "lucide-react";
const subscribe = (callback: () => void) => { window.addEventListener("online", callback); window.addEventListener("offline", callback); return () => { window.removeEventListener("online", callback); window.removeEventListener("offline", callback); }; };
export function OfflineNotice() { const online = useSyncExternalStore(subscribe, () => navigator.onLine, () => true); return !online && <div role="alert" className="mb-4 flex items-center gap-2 rounded-xl border border-warning/30 bg-amber-50 p-3 text-sm text-warning"><WifiOff size={18} />Você está sem conexão. Alterações só serão confirmadas após o salvamento no servidor.</div>; }
