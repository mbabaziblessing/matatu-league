import type { ReactNode } from "react";

export function Modal({ title, onClose, children }: {
  title: string;
  onClose?: () => void;
  children: ReactNode;
}) {
  return (
    <div className="overlay" onClick={onClose}>
      <div className="panel modal" role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <h2>{title}</h2>
        {children}
        {onClose && <button className="btn" onClick={onClose}>Close</button>}
      </div>
    </div>
  );
}
