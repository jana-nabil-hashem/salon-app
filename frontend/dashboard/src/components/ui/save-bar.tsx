import { useEffect } from "react";
import { useBlocker } from "react-router";
import { ErrorNote, OUTLINE, PRIMARY } from "@/components/ui/kit";
import { askConfirm } from "./confirm";

interface SaveBarProps {
  readonly dirty: boolean;
  readonly saving: boolean;
  readonly saved: boolean;
  readonly error: unknown;
  /** English and Arabic website addresses. */
  readonly preview?: readonly string[] | undefined;
  /** Throws a readable error if the form cannot be saved yet. */
  readonly check: () => unknown;
  readonly savedText?: string;
}

function problemOf(check: () => unknown): string | null {
  try {
    check();
    return null;
  } catch (error) {
    return error instanceof Error ? error.message : "Check the form.";
  }
}

/** Save button, status and a warning before unsaved changes are lost. */
export function SaveBar(props: SaveBarProps) {
  const { dirty, saving, saved, error, preview, check } = props;
  const blocker = useBlocker(dirty);
  const problem = dirty ? problemOf(check) : null;

  useEffect(() => {
    if (blocker.state !== "blocked") return;
    askConfirm({
      title: "Leave without saving your changes?",
      message: "What you changed on this page will be lost.",
      confirmLabel: "Leave",
      cancelLabel: "Stay",
      danger: true,
    }).then((leave) => (leave ? blocker.proceed() : blocker.reset()));
  }, [blocker]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const idle = dirty ? "You have unsaved changes." : "No changes.";

  return (
    <div className="sticky bottom-0 z-10 grid gap-2 rounded-t-3xl border border-sand bg-cream/95 p-3 shadow-lg backdrop-blur">
      {problem && <ErrorNote error={new Error(problem)} />}
      {!problem && Boolean(error) && <ErrorNote error={error} />}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <output className="text-sm">
          {saved ? (props.savedText ?? "Saved.") : idle}
        </output>
        <div className="flex flex-wrap gap-2">
          {preview?.map((url, index) => (
            <a
              key={url}
              href={url}
              target="_blank"
              rel="noreferrer"
              className={OUTLINE}
            >
              {index === 0 ? "View English" : "View Arabic"}
            </a>
          ))}
          <button
            type="submit"
            className={PRIMARY}
            disabled={!dirty || saving || problem !== null}
          >
            {saving ? "Saving…" : "Save changes"}
          </button>
        </div>
      </div>
    </div>
  );
}
