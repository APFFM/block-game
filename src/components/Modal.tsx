import { ReactNode, useEffect, useRef } from "react";

interface ModalAction {
  label: string;
  onClick: () => void;
  variant?: "primary" | "secondary";
}

export interface ModalProps {
  open: boolean;
  title: string;
  description?: string | ReactNode;
  actions: ModalAction[];
  children?: ReactNode;
}

const Modal = ({ open, title, description, actions, children }: ModalProps) => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        const secondary = actions.find((action) => action.variant === "secondary");
        secondary?.onClick();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    const previouslyFocused = document.activeElement as HTMLElement | null;
    containerRef.current?.focus();

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      previouslyFocused?.focus?.();
    };
  }, [actions, open]);

  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm">
      <div
        ref={containerRef}
        className="max-w-md rounded-3xl border border-slate-800 bg-slate-900/90 p-6 text-slate-100 shadow-neon transition-transform duration-150 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        tabIndex={-1}
      >
        <header className="mb-4">
          <h2 id="modal-title" className="text-2xl font-semibold text-cyan-200">
            {title}
          </h2>
          {description ? (
            <div className="mt-2 text-sm text-slate-300">{description}</div>
          ) : null}
        </header>
        {children ? <div className="mb-6 text-sm text-slate-200">{children}</div> : null}
        <footer className="flex flex-wrap justify-end gap-3">
          {actions.map(({ label, onClick, variant = "primary" }) => (
            <button
              key={label}
              type="button"
              onClick={onClick}
              className={
                variant === "primary"
                  ? "rounded-xl bg-cyan-500 px-4 py-2 text-sm font-semibold uppercase tracking-wide text-slate-900 transition hover:bg-cyan-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200"
                  : "rounded-xl border border-slate-600 px-4 py-2 text-sm font-semibold uppercase tracking-wide text-slate-200 transition hover:border-cyan-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200"
              }
            >
              {label}
            </button>
          ))}
        </footer>
      </div>
    </div>
  );
};

export default Modal;
