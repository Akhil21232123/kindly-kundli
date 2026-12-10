"use client";
/**
 * Modal (PRD 03 §3.4, PRD 02 §4.5): 560px wide desktop, --radius-lg, padding 32, --elev-4, same scrim as the sheet.
 * Esc / scrim / close button close it; focus is trapped and returned. `aside` renders a left column
 * (e.g. the 160px "wait" mascot for exit intent). Fades + scales in over 360ms --ease-sheet.
 */
import { useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Icon } from "./Icon";
import { useDialog, usePresence } from "./overlay";

export type ModalProps = {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  children: ReactNode;
  width?: number;
  aside?: ReactNode;
  hideClose?: boolean;
  className?: string;
};

export function Modal({ open, onClose, title, children, width = 560, aside, hideClose, className }: ModalProps) {
  const state = usePresence(open, 360);
  const panel = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useDialog(open, onClose, panel);
  if (state === "closed") return null;
  return createPortal(
    <div className="ds-overlay ds-overlay--modal" data-state={state}>
      <div className="ds-scrim" onClick={onClose} aria-hidden="true" />
      <div ref={panel} role="dialog" aria-modal="true" aria-labelledby={title ? titleId : undefined} aria-label={title ? undefined : "Dialog"}
        tabIndex={-1} className={`ds-modal${aside ? " ds-modal--aside" : ""}${className ? ` ${className}` : ""}`} style={{ width }}>
        {!hideClose && (
          <button type="button" className="ds-iconbtn ds-modal__close" onClick={onClose} aria-label="Close">
            <Icon name="close" size={20} />
          </button>
        )}
        {aside && <div className="ds-modal__aside">{aside}</div>}
        <div className="ds-modal__main">
          {title && <h2 id={titleId} className="ds-modal__title">{title}</h2>}
          {children}
        </div>
      </div>
    </div>,
    document.body,
  );
}
export default Modal;
