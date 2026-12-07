"use client";
import { useActionState, useEffect } from "react";
import { toast } from "sonner";
import { deleteFinanceRecord } from "@/actions/finance";
import { Dialog } from "@/components/ui/dialog";
import { FormSubmit } from "@/components/ui/form-submit";
import type { FinanceContext, FinanceEntity } from "@/types/finance";
export function DeleteDialog({ entity, id, context, name, onClose }: { entity:FinanceEntity;id:string;context:FinanceContext;name:string;onClose:()=>void }) { const [state,action] = useActionState(deleteFinanceRecord,{success:false,message:""}); useEffect(() => { if(state.success) { toast.success(state.message);onClose(); } },[state,onClose]); return <Dialog open onOpenChange={open=>{if(!open)onClose();}} title="Excluir registro?" description={`“${name}” será excluído. Essa ação não pode ser desfeita.`}><form action={action}><input type="hidden" name="entity" value={entity}/><input type="hidden" name="id" value={id}/><input type="hidden" name="context" value={context}/>{entity === "owner_movement" && <p className="mb-4 text-sm text-muted-foreground">As duas pontas da movimentação serão removidas e os saldos recalculados nos dois contextos.</p>}{state.message && <p role="alert" className="mb-4 text-sm text-destructive">{state.message}</p>}<div className="flex justify-end gap-2"><button type="button" className="btn btn-secondary" onClick={onClose}>Cancelar</button><FormSubmit className="btn btn-danger">Sim, excluir</FormSubmit></div></form></Dialog>; }
