import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Field, Form, Formik } from "formik";
import { z } from "zod";
import { LocalizedField } from "@/components/form/localized-field";
import { TextField } from "@/components/form/text-field";
import { CARD, ErrorNote, Loading, PageTitle } from "@/components/ui/kit";
import { SaveBar } from "@/components/ui/save-bar";
import { PickerField } from "@/features/media/picker-field";
import { adminRequest, json } from "@/services/api";
import { useAdminItem } from "@/services/resource";
import { DEFAULT_THEME, THEME_IDS, THEMES } from "@/shared";
import { applyTheme } from "./use-brand";

const localized = z
  .object({ en: z.string().default(""), ar: z.string().default("") })
  .partial()
  .optional();

const profileSchema = z.object({
  salonName: localized,
  logo: z.string().optional(),
  theme: z.string().optional(),
  contact: z
    .object({
      phone: z.string(),
      whatsapp: z.string(),
      email: z.string(),
      address: localized,
      mapUrl: z.string(),
    })
    .partial()
    .optional(),
  social: z
    .object({ instagram: z.string(), facebook: z.string(), tiktok: z.string() })
    .partial()
    .optional(),
  seoDescription: localized,
});
type Profile = z.output<typeof profileSchema>;

const both = (text: Profile["salonName"]) => ({
  en: text?.en ?? "",
  ar: text?.ar ?? "",
});

const toForm = (profile: Profile) => ({
  salonName: both(profile.salonName),
  logo: profile.logo ?? "",
  theme: profile.theme ?? DEFAULT_THEME,
  phone: profile.contact?.phone ?? "",
  whatsapp: profile.contact?.whatsapp ?? "",
  email: profile.contact?.email ?? "",
  address: both(profile.contact?.address),
  mapUrl: profile.contact?.mapUrl ?? "",
  instagram: profile.social?.instagram ?? "",
  facebook: profile.social?.facebook ?? "",
  tiktok: profile.social?.tiktok ?? "",
  seoDescription: both(profile.seoDescription),
});
type ProfileForm = ReturnType<typeof toForm>;

/** "" stays empty; an { en, ar } pair needs its English text. */
function optionalText(text: { en: string; ar: string }, label: string) {
  const en = text.en.trim();
  const ar = text.ar.trim();
  if (!en && !ar) return undefined;
  if (!en) throw new Error(`${label}: write the English text too.`);
  return ar ? { en, ar } : { en };
}

/** Accepts "@name", "instagram.com/name" or a full link; returns https://… */
export function toLink(value: string, site?: string): string {
  const text = value.trim();
  if (!text) return "";
  if (site && /^@?[\w.]+$/.test(text)) {
    return `https://${site}/${text.replace(/^@/, "")}`;
  }
  return `https://${text.replace(/^https?:\/\//i, "")}`;
}

function toBody(form: ProfileForm) {
  const name = optionalText(form.salonName, "Salon name");
  if (!name) throw new Error("Write the salon name.");
  const email = form.email.trim();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("The email address is not valid.");
  }
  return {
    salonName: name,
    logo: form.logo,
    theme: form.theme,
    contact: {
      phone: form.phone.trim(),
      whatsapp: form.whatsapp.trim(),
      email,
      address: optionalText(form.address, "Address"),
      mapUrl: toLink(form.mapUrl),
    },
    social: {
      instagram: toLink(form.instagram, "instagram.com"),
      facebook: toLink(form.facebook, "facebook.com"),
      tiktok: toLink(form.tiktok, "tiktok.com/@"),
    },
    seoDescription: optionalText(form.seoDescription, "Google description"),
  };
}

function ThemePicker() {
  return (
    <div
      role="radiogroup"
      aria-label="Colors"
      className="grid grid-cols-2 gap-2 sm:grid-cols-3"
    >
      {THEME_IDS.map((id) => {
        const { label, colors } = THEMES[id];
        return (
          <label
            key={id}
            htmlFor={`theme-${id}`}
            className="flex cursor-pointer items-center gap-3 rounded-2xl border-2 border-sand p-3 text-sm has-checked:border-rose-dark has-checked:bg-cream"
          >
            <Field
              id={`theme-${id}`}
              type="radio"
              name="theme"
              value={id}
              className="sr-only"
            />
            <span
              aria-hidden
              className="flex overflow-hidden rounded-full border border-sand"
            >
              {[
                colors.cream,
                colors.blush,
                colors.rose,
                colors["rose-dark"],
              ].map((color) => (
                <span
                  key={color}
                  className="size-5"
                  style={{ background: color }}
                />
              ))}
            </span>
            {label}
          </label>
        );
      })}
    </div>
  );
}

function ProfileEditor({ initial }: { readonly initial: ProfileForm }) {
  const queryClient = useQueryClient();
  const save = useMutation({
    mutationFn: (form: ProfileForm) =>
      adminRequest("settings", json("PATCH", toBody(form))),
    onSuccess: (_data, form) => {
      applyTheme(form.theme);
      // The sidebar and tab title show the new name and logo at once.
      return queryClient.invalidateQueries({ queryKey: ["brand"] });
    },
  });

  return (
    <Formik
      initialValues={initial}
      onSubmit={async (values, { resetForm }) => {
        await save.mutateAsync(values).then(
          () => resetForm({ values }),
          () => {},
        );
      }}
    >
      {({ values, dirty, isSubmitting }) => (
        <Form className="grid gap-4">
          <section className={`${CARD} grid gap-3`}>
            <h2 className="font-semibold">Name and logo</h2>
            <LocalizedField name="salonName" label="Salon name" />
            <PickerField name="logo" />
            <p className="text-sm text-ink-soft">
              A square logo looks best. It appears next to the name on the
              website and here.
            </p>
          </section>
          <section className={`${CARD} grid gap-3`}>
            <h2 className="font-semibold">Colors</h2>
            <p className="text-sm text-ink-soft">
              Used by the website, this dashboard and the emails.
            </p>
            <ThemePicker />
          </section>
          <section className={`${CARD} grid gap-3`}>
            <h2 className="font-semibold">Contact</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <TextField
                name="phone"
                label="Phone"
                type="tel"
                placeholder="+961 70 000 000"
              />
              <TextField
                name="whatsapp"
                label="WhatsApp number"
                type="tel"
                placeholder="+961 70 000 000"
              />
              <TextField
                name="email"
                label="Email"
                type="email"
                placeholder="hello@salon.com"
              />
              <TextField
                name="mapUrl"
                label="Google Maps link"
                placeholder="https://maps.app.goo.gl/…"
              />
            </div>
            <LocalizedField name="address" label="Address" />
          </section>
          <section className={`${CARD} grid gap-3`}>
            <h2 className="font-semibold">Social media</h2>
            <p className="text-sm text-ink-soft">
              A username like @salon or a full link.
            </p>
            <div className="grid gap-3 sm:grid-cols-3">
              <TextField name="instagram" label="Instagram" />
              <TextField name="facebook" label="Facebook" />
              <TextField name="tiktok" label="TikTok" />
            </div>
          </section>
          <section className={`${CARD} grid gap-3`}>
            <h2 className="font-semibold">Google description</h2>
            <p className="text-sm text-ink-soft">
              One or two sentences shown under the salon's name in search
              results.
            </p>
            <LocalizedField
              name="seoDescription"
              label="Description"
              multiline
              maxLength={300}
            />
          </section>
          <SaveBar
            dirty={dirty}
            saving={isSubmitting}
            saved={save.isSuccess && !dirty}
            error={save.error}
            check={() => toBody(values)}
            savedText="Saved. The website shows it within a minute."
          />
        </Form>
      )}
    </Formik>
  );
}

export function SalonProfilePage() {
  const settings = useAdminItem("settings", profileSchema);

  return (
    <div className="animate-rise">
      <PageTitle title="Salon profile" />
      {settings.isPending ? (
        <Loading />
      ) : settings.isError ? (
        <ErrorNote error={settings.error} />
      ) : (
        <ProfileEditor initial={toForm(settings.data)} />
      )}
    </div>
  );
}
