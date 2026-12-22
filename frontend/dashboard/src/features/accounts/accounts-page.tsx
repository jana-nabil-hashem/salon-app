import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { type FormEvent, useState } from "react";
import { z } from "zod";
import { askConfirm } from "@/components/ui/confirm";
import {
  CARD,
  ErrorNote,
  INPUT,
  Loading,
  PageTitle,
  PRIMARY,
  QUIET,
} from "@/components/ui/kit";
import { Badge } from "@/components/ui/list-kit";
import { useSession } from "@/features/auth/use-session";
import { staffSchema } from "@/features/team/staff-model";
import { adminRequest, json } from "@/services/api";
import { useAdminList } from "@/services/resource";

const accountSchema = z.object({
  _id: z.string(),
  email: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  type: z.string(),
  staff: z.string().nullable().default(null),
  isActive: z.boolean(),
});
type Account = z.output<typeof accountSchema>;

const roleSchema = z.object({
  _id: z.string(),
  name: z.string(),
  isSuper: z.boolean(),
});

/** What a stylist's account may do: her own bookings, nothing else. */
const STYLIST_ROLE = {
  name: "Stylist",
  privileges: [
    {
      resource: "bookings",
      read: true,
      write: true,
      update: true,
      delete: false,
    },
  ],
};

const FIELD = "grid gap-1 text-xs text-ink-soft";
const EMPTY = {
  firstName: "",
  lastName: "",
  email: "",
  kind: "stylist" as "stylist" | "owner",
  staff: "",
};

/** A random password the owner passes on; shown once, never stored here. */
function newPassword(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

const fetchList = async <T extends z.ZodType>(path: string, item: T) =>
  z.object({ data: z.array(item) }).parse(await adminRequest(path)).data;

export function AccountsPage() {
  const client = useQueryClient();
  const { data: session } = useSession();
  const accounts = useQuery({
    queryKey: ["admins"],
    queryFn: () => fetchList("admins", accountSchema),
  });
  const roles = useQuery({
    queryKey: ["roles"],
    queryFn: () => fetchList("roles", roleSchema),
  });
  const team = useAdminList("staff", staffSchema, { limit: "100" });
  const [form, setForm] = useState(EMPTY);
  // The new password, shown once so the owner can pass it on.
  const [issued, setIssued] = useState<{ email: string; password: string }>();

  const refresh = () => client.invalidateQueries({ queryKey: ["admins"] });

  /** The Stylist role, created the first time it is needed. */
  async function stylistRoleId(): Promise<string> {
    const existing = roles.data?.find((r) => r.name === STYLIST_ROLE.name);
    if (existing) return existing._id;
    const reply = z
      .object({ data: roleSchema })
      .parse(await adminRequest("roles", json("POST", STYLIST_ROLE)));
    await client.invalidateQueries({ queryKey: ["roles"] });
    return reply.data._id;
  }

  const create = useMutation({
    mutationFn: async () => {
      const ownerRole = roles.data?.find((r) => r.isSuper);
      const type =
        form.kind === "owner" ? ownerRole?._id : await stylistRoleId();
      if (!type) throw new Error("The owner role is missing.");
      if (form.kind === "stylist" && !form.staff) {
        throw new Error("Choose which stylist this account belongs to.");
      }
      const password = newPassword();
      await adminRequest(
        "admins",
        json("POST", {
          email: form.email.trim(),
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          password,
          type,
          staff: form.kind === "stylist" ? form.staff : null,
        }),
      );
      return { email: form.email.trim(), password };
    },
    onSuccess: (result) => {
      setIssued(result);
      setForm(EMPTY);
      void refresh();
    },
  });

  const change = useMutation({
    mutationFn: ({ id, body }: { id: string; body: object }) =>
      adminRequest(`admins/${id}`, json("PATCH", body)),
    onSettled: refresh,
  });
  const remove = useMutation({
    mutationFn: (id: string) =>
      adminRequest(`admins/${id}`, { method: "DELETE" }),
    onSettled: refresh,
  });

  function resetPassword(account: Account) {
    const password = newPassword();
    change.mutate(
      { id: account._id, body: { password } },
      { onSuccess: () => setIssued({ email: account.email, password }) },
    );
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    create.mutate();
  }

  const staffName = (id: string | null) => {
    const member = team.data?.data.find((m) => m._id === id);
    return member ? member.name.en || member.name.ar : null;
  };
  const roleName = (id: string) =>
    roles.data?.find((r) => r._id === id)?.name ?? "";
  const update = (change: Partial<typeof EMPTY>) =>
    setForm((current) => ({ ...current, ...change }));

  return (
    <div className="animate-rise grid gap-4">
      <PageTitle title="Accounts" />
      <p className="text-sm text-ink-soft">
        A stylist's account sees and manages only her own bookings. An owner's
        account sees everything.
      </p>

      {issued && (
        <output className={`${CARD} grid gap-2 border-2 border-rose-dark`}>
          <span className="font-semibold">
            Password for {issued.email}: send it to them now. It is shown only
            once.
          </span>
          <code className="select-all rounded-xl bg-sand px-3 py-2 text-base">
            {issued.password}
          </code>
          <button
            type="button"
            className={`${QUIET} justify-self-start`}
            onClick={() => setIssued(undefined)}
          >
            Done
          </button>
        </output>
      )}

      <form onSubmit={submit} className={`${CARD} grid gap-3 md:grid-cols-2`}>
        <h2 className="text-lg font-semibold md:col-span-2">Add an account</h2>
        <label className={FIELD}>
          First name
          <input
            required
            maxLength={80}
            className={INPUT}
            value={form.firstName}
            onChange={(e) => update({ firstName: e.target.value })}
          />
        </label>
        <label className={FIELD}>
          Last name
          <input
            required
            maxLength={80}
            className={INPUT}
            value={form.lastName}
            onChange={(e) => update({ lastName: e.target.value })}
          />
        </label>
        <label className={FIELD}>
          Email
          <input
            required
            type="email"
            maxLength={254}
            className={INPUT}
            value={form.email}
            onChange={(e) => update({ email: e.target.value })}
          />
        </label>
        <label className={FIELD}>
          Access
          <select
            className={INPUT}
            value={form.kind}
            onChange={(e) =>
              update({ kind: e.target.value as typeof form.kind })
            }
          >
            <option value="stylist">Stylist: her own bookings</option>
            <option value="owner">Owner: everything</option>
          </select>
        </label>
        {form.kind === "stylist" && (
          <label className={FIELD}>
            Stylist
            <select
              required
              className={INPUT}
              value={form.staff}
              onChange={(e) => update({ staff: e.target.value })}
            >
              <option value="">Choose…</option>
              {team.data?.data.map((member) => (
                <option key={member._id} value={member._id}>
                  {member.name.en || member.name.ar}
                </option>
              ))}
            </select>
          </label>
        )}
        <div className="flex items-end md:col-span-2">
          <button type="submit" className={PRIMARY} disabled={create.isPending}>
            {create.isPending ? "Adding…" : "Add account"}
          </button>
        </div>
        {create.isError && (
          <div className="md:col-span-2">
            <ErrorNote error={create.error} />
          </div>
        )}
      </form>

      {(change.isError || remove.isError) && (
        <ErrorNote error={change.error ?? remove.error} />
      )}
      {accounts.isPending || roles.isPending ? (
        <Loading />
      ) : accounts.isError ? (
        <ErrorNote error={accounts.error} />
      ) : (
        <ul className="grid gap-3">
          {accounts.data.map((account) => {
            const self = account._id === session?.admin.id;
            const stylist = staffName(account.staff);
            return (
              <li
                key={account._id}
                className={`${CARD} flex flex-wrap items-center justify-between gap-3`}
              >
                <div className="grid gap-1">
                  <p className="font-semibold">
                    {account.firstName} {account.lastName}
                    {self && " (you)"}
                  </p>
                  <p className="text-sm text-ink-soft">{account.email}</p>
                  <div className="flex flex-wrap gap-2">
                    <Badge>{roleName(account.type)}</Badge>
                    {stylist && (
                      <Badge tone="good">{`Stylist: ${stylist}`}</Badge>
                    )}
                    {!account.isActive && <Badge tone="muted">Disabled</Badge>}
                  </div>
                </div>
                {!self && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      className={QUIET}
                      disabled={change.isPending}
                      onClick={() => resetPassword(account)}
                    >
                      New password
                    </button>
                    <button
                      type="button"
                      className={QUIET}
                      disabled={change.isPending}
                      onClick={() =>
                        change.mutate({
                          id: account._id,
                          body: { isActive: !account.isActive },
                        })
                      }
                    >
                      {account.isActive ? "Disable" : "Enable"}
                    </button>
                    <button
                      type="button"
                      className={QUIET}
                      disabled={remove.isPending}
                      onClick={async () => {
                        const ok = await askConfirm({
                          title: `Delete ${account.email}?`,
                          message: "They will not be able to sign in again.",
                          confirmLabel: "Delete",
                          danger: true,
                        });
                        if (ok) remove.mutate(account._id);
                      }}
                    >
                      Delete
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
