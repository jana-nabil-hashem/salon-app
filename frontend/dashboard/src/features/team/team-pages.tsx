import { Link, useParams } from "react-router";
import { LocalizedField } from "@/components/form/localized-field";
import { CheckField } from "@/components/form/text-field";
import { WeekHours } from "@/components/form/week-hours";
import {
  CARD,
  ErrorNote,
  Loading,
  PageTitle,
  PRIMARY,
  QUIET,
} from "@/components/ui/kit";
import { Badge } from "@/components/ui/list-kit";
import { RecordEditor } from "@/components/ui/record-editor";
import { PickerField } from "@/features/media/picker-field";
import { useAdminItem, useAdminList } from "@/services/resource";
import { ServiceChoices, TimeOffFields } from "./staff-fields";
import { staffSchema, toBody, toForm } from "./staff-model";

export function TeamList() {
  const list = useAdminList("staff", staffSchema, { limit: "100" });

  return (
    <div className="animate-rise">
      <PageTitle title="Team">
        <Link to="/team/new" className={PRIMARY}>
          Add team member
        </Link>
      </PageTitle>
      {list.isPending ? (
        <Loading />
      ) : list.isError ? (
        <ErrorNote error={list.error} />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {list.data.data.map((member) => (
            <li key={member._id}>
              <Link
                to={`/team/${member._id}`}
                className={`${CARD} flex items-center justify-between gap-3 transition hover:shadow-md`}
              >
                <span className="min-w-0">
                  <span className="block font-semibold">{member.name.en}</span>
                  <span className="text-sm text-ink-soft">
                    {member.services.length} services
                  </span>
                </span>
                <Badge tone={member.isActive ? "good" : "muted"}>
                  {member.isActive ? "Active" : "Hidden"}
                </Badge>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function StaffEditor() {
  const { id } = useParams();
  const isNew = id === "new";
  const member = useAdminItem(`staff/${id}`, staffSchema, !isNew);

  return (
    <div className="animate-rise">
      <PageTitle title={isNew ? "New team member" : "Edit team member"}>
        <Link to="/team" className={QUIET}>
          All team members
        </Link>
      </PageTitle>
      {!isNew && member.isPending ? (
        <Loading />
      ) : !isNew && member.isError ? (
        <ErrorNote error={member.error} />
      ) : (
        <RecordEditor
          key={id}
          resource="staff"
          id={isNew ? undefined : id}
          initial={toForm(member.data)}
          toBody={toBody}
          backTo="/team"
          deleteLabel="Delete team member"
        >
          <div className={`${CARD} grid gap-4`}>
            <LocalizedField name="name" label="Name" />
            <LocalizedField name="role" label="Role" />
            <LocalizedField
              name="bio"
              label="About"
              multiline
              maxLength={5000}
            />
            <PickerField name="image" />
            <CheckField
              name="isActive"
              label="Active (shown on the website and bookable)"
            />
          </div>
          <div className={CARD}>
            <ServiceChoices />
          </div>
          <section className={`${CARD} grid gap-3`}>
            <h2 className="font-semibold">Working hours</h2>
            <p className="text-sm text-ink-soft">
              Customers can book only when both the salon and this person are
              working.
            </p>
            <WeekHours name="week" />
          </section>
          <section className={`${CARD} grid gap-3`}>
            <h2 className="font-semibold">Time off</h2>
            <TimeOffFields />
          </section>
        </RecordEditor>
      )}
    </div>
  );
}
