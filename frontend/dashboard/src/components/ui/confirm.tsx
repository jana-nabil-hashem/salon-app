import { useEffect, useRef, useState } from "react";
import { BUTTON, OUTLINE, PRIMARY } from "./kit";

const DANGER = `${BUTTON} bg-rose-deep text-white hover:bg-ink`;

export interface ConfirmOptions {
  readonly title: string;
  /** A second line, for what happens next. */
  readonly message?: string;
  /** The button that goes ahead, such as "Delete". */
  readonly confirmLabel: string;
  /** The button that stops; says what is kept, such as "Keep booking". */
  readonly cancelLabel?: string;
  /** Deletes or cancels something: the button is darker. */
  readonly danger?: boolean;
}

interface Request {
  readonly options: ConfirmOptions;
  readonly resolve: (ok: boolean) => void;
}

let open: ((request: Request) => void) | null = null;

/**
 * Asks a yes-or-no question in the dashboard's own style.
 * Resolves true only when the person presses the confirm button.
 */
export function askConfirm(options: ConfirmOptions): Promise<boolean> {
  const show = open;
  if (!show) return Promise.resolve(window.confirm(options.title));
  return new Promise((resolve) => show({ options, resolve }));
}

/** Shows the questions from askConfirm. Mount it once, near the root. */
export function ConfirmHost() {
  const [request, setRequest] = useState<Request | null>(null);
  const ref = useRef<HTMLDialogElement>(null);
  // The answer is given once, whether by a button, Escape or the backdrop.
  const pending = useRef<Request | null>(null);

  useEffect(() => {
    open = (next) => {
      pending.current?.resolve(false);
      pending.current = next;
      setRequest(next);
    };
    return () => {
      open = null;
    };
  }, []);

  useEffect(() => {
    const dialog = ref.current;
    if (request && dialog && !dialog.open) dialog.showModal();
  }, [request]);

  const answer = (ok: boolean) => {
    pending.current?.resolve(ok);
    pending.current = null;
    ref.current?.close();
    setRequest(null);
  };

  const options = request?.options;
  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: a click on the backdrop says no; Escape already does for keyboards.
    <dialog
      ref={ref}
      aria-labelledby="confirm-title"
      onClose={() => answer(false)}
      onClick={(e) => {
        if (e.target === e.currentTarget) answer(false);
      }}
      className="m-auto w-[min(26rem,calc(100%-2rem))] rounded-2xl bg-white p-0 text-ink shadow-xl backdrop:bg-ink/40"
    >
      {options && (
        <div className="grid gap-5 p-5 md:p-6">
          <div className="flex items-start gap-3">
            <span
              aria-hidden="true"
              className={`flex size-10 shrink-0 items-center justify-center rounded-full text-lg font-bold ${
                options.danger
                  ? "bg-rose-deep text-white"
                  : "bg-blush text-rose-dark"
              }`}
            >
              {options.danger ? "!" : "?"}
            </span>
            <div className="grid gap-1 pt-1.5">
              <h2 id="confirm-title" className="font-semibold">
                {options.title}
              </h2>
              {options.message && (
                <p className="text-sm text-ink-soft">{options.message}</p>
              )}
            </div>
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              // biome-ignore lint/a11y/noAutofocus: a question starts on its safer answer.
              autoFocus={options.danger}
              className={OUTLINE}
              onClick={() => answer(false)}
            >
              {options.cancelLabel ?? "Go back"}
            </button>
            <button
              type="button"
              // biome-ignore lint/a11y/noAutofocus: a question starts on its safer answer.
              autoFocus={!options.danger}
              className={options.danger ? DANGER : PRIMARY}
              onClick={() => answer(true)}
            >
              {options.confirmLabel}
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
