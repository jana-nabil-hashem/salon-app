import { Form, Formik, type FormikValues } from "formik";
import { type ReactNode, useEffect } from "react";
import { useNavigate } from "react-router";
import { useRemoveRecord, useSaveRecord } from "@/services/resource";
import { askConfirm } from "./confirm";
import { ErrorNote, OUTLINE } from "./kit";
import { SaveBar } from "./save-bar";

interface RecordEditorProps<T> {
  readonly resource: string;
  /** Undefined while creating a new record. */
  readonly id: string | undefined;
  readonly initial: T;
  /** Builds the API body, or throws a readable error. */
  readonly toBody: (values: T) => unknown;
  readonly backTo: string;
  readonly deleteLabel: string;
  readonly children: ReactNode;
}

/** Create, edit and delete form shared by services and team members. */
export function RecordEditor<T extends FormikValues>(
  props: RecordEditorProps<T>,
) {
  const { resource, id, initial, toBody, backTo } = props;
  const save = useSaveRecord(resource);
  const remove = useRemoveRecord(resource);
  const navigate = useNavigate();
  const finished = save.isSuccess || remove.isSuccess;

  return (
    <Formik
      initialValues={initial}
      onSubmit={async (values, { resetForm }) => {
        await save.mutateAsync({ id, body: toBody(values) }).then(
          () => resetForm({ values }),
          () => {},
        );
      }}
    >
      {({ values, dirty, isSubmitting }) => (
        <Form className="grid gap-4">
          {props.children}
          {id && (
            <button
              type="button"
              className={`${OUTLINE} justify-self-start`}
              disabled={dirty || remove.isPending}
              title={dirty ? "Save or discard your changes first" : undefined}
              onClick={async () => {
                const ok = await askConfirm({
                  title: `${props.deleteLabel}?`,
                  message: "This cannot be undone here.",
                  confirmLabel: props.deleteLabel,
                  danger: true,
                });
                if (ok) remove.mutate(id);
              }}
            >
              {props.deleteLabel}
            </button>
          )}
          {remove.isError && <ErrorNote error={remove.error} />}
          <SaveBar
            dirty={dirty}
            saving={isSubmitting}
            saved={finished}
            error={save.error}
            check={() => toBody(values)}
          />
          {/* After SaveBar on purpose: effects run in order, so the leave
              guard already knows the form is saved before we navigate. */}
          <LeaveWhenDone
            done={finished && !dirty}
            onLeave={() => navigate(backTo)}
          />
        </Form>
      )}
    </Formik>
  );
}

/** Returns to the list after saving, once nothing is left unsaved. */
function LeaveWhenDone(props: { done: boolean; onLeave: () => void }) {
  const { done, onLeave } = props;
  useEffect(() => {
    if (done) onLeave();
  }, [done, onLeave]);
  return null;
}
