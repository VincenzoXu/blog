"use client";

// Adapted from shadcn/ui base-nova Dialog. See components/ui/LICENSE.md.
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { enterPanel } from "../motion";

export function Dialog(props: DialogPrimitive.Root.Props) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />;
}

export function DialogTrigger(props: DialogPrimitive.Trigger.Props) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />;
}

export function DialogClose(props: DialogPrimitive.Close.Props) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />;
}

export function DialogTitle(props: DialogPrimitive.Title.Props) {
  return <DialogPrimitive.Title data-slot="dialog-title" {...props} />;
}

// Each use supplies its own close button so its position and keyboard hint can differ.
export function DialogContent({
  className = "",
  ...props
}: DialogPrimitive.Popup.Props & { className?: string }) {
  return (
    <DialogPrimitive.Portal data-slot="dialog-portal">
      <DialogPrimitive.Backdrop data-slot="dialog-overlay" className="modal-backdrop" />
      <DialogPrimitive.Popup
        ref={enterPanel}
        data-slot="dialog-content"
        className={`modal-popup ${className}`}
        {...props}
      />
    </DialogPrimitive.Portal>
  );
}
