"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

export function ArcadeModal({
  label,
  closeLabel,
  onClose,
  className = "",
  closeWithGuideKey = false,
  children,
}: {
  label: string;
  closeLabel: string;
  onClose: () => void;
  className?: string;
  closeWithGuideKey?: boolean;
  children: ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className={`arcadeModalDialog ${className}`}
      aria-label={label}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (closeWithGuideKey && !event.repeat &&
          (event.key.toLowerCase() === "h" || event.key === "?")) {
          event.preventDefault();
          onClose();
        }
      }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const rect = event.currentTarget.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right ||
          event.clientY < rect.top || event.clientY > rect.bottom) {
          onClose();
        }
      }}
    >
      <button type="button" className="arcadeModalClose" onClick={onClose} aria-label={closeLabel}>
        <X size={18} />
      </button>
      {children}
    </dialog>
  );
}
