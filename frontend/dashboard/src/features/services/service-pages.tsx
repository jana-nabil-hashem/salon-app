import { useState } from "react";
import { Link, useParams } from "react-router";
import { LocalizedField } from "@/components/form/localized-field";
import { CheckField, TextField } from "@/components/form/text-field";
import {
  CARD,
  ErrorNote,
  INPUT,
  Loading,
  PageTitle,
  PRIMARY,
  QUIET,
} from "@/components/ui/kit";
import { Badge, Pager } from "@/components/ui/list-kit";
import { RecordEditor } from "@/components/ui/record-editor";
import { PickerField } from "@/features/media/picker-field";
import { useAdminItem, useAdminList } from "@/services/resource";
import { formatPrice } from "@/shared";
import { serviceSchema, toBody, toForm } from "./service-model";

export function ServicesList() {
  const [page, setPage] = useState(1);
  const [term, setTerm] = useState("");
  const list = useAdminList("services", serviceSchema, {
    page: String(page),
    term,
  });

  return (
    <div className="animate-rise grid gap-4">
      <PageTitle title="Services">
        <Link to="/services/new" className={PRIMARY}>
          Add service
        </Link>
      </PageTitle>
      <input
        type="search"
        aria-label="Search services"
        placeholder="Search services"
        className={INPUT}
        value={term}
        onChange={(e) => {
          setTerm(e.target.value);
          setPage(1);
        }}
      />
      {list.isPending ? (
        <Loading />
      ) : list.isError ? (
        <ErrorNote error={list.error} />
      ) : (
        <>
          {list.data.data.length === 0 && (
            <p className={CARD}>No services found.</p>
          )}
          <ul className="grid gap-3 md:grid-cols-2">
            {list.data.data.map((service) => (
              <li key={service._id}>
                <Link
                  to={`/services/${service._id}`}
                  className={`${CARD} flex items-center justify-between gap-3 transition hover:shadow-md`}
                >
                  <span className="min-w-0">
                    <span className="block font-semibold">
                      {service.name.en}
                    </span>
                    <span className="text-sm text-ink-soft">
                      {service.durationMinutes} min ·{" "}
                      {formatPrice(service.price, "en")}
                    </span>
                  </span>
                  <Badge tone={service.isActive ? "good" : "muted"}>
                    {service.isActive ? "Active" : "Hidden"}
                  </Badge>
                </Link>
              </li>
            ))}
          </ul>
          <Pager
            page={page}
            totalPages={list.data.meta.totalPages}
            onChange={setPage}
          />
        </>
      )}
    </div>
  );
}

export function ServiceEditor() {
  const { id } = useParams();
  const isNew = id === "new";
  const service = useAdminItem(`services/${id}`, serviceSchema, !isNew);

  return (
    <div className="animate-rise">
      <PageTitle title={isNew ? "New service" : "Edit service"}>
        <Link to="/services" className={QUIET}>
          All services
        </Link>
      </PageTitle>
      {!isNew && service.isPending ? (
        <Loading />
      ) : !isNew && service.isError ? (
        <ErrorNote error={service.error} />
      ) : (
        <RecordEditor
          key={id}
          resource="services"
          id={isNew ? undefined : id}
          initial={toForm(service.data)}
          toBody={(values) => toBody(values, isNew)}
          backTo="/services"
          deleteLabel="Delete service"
        >
          <div className={`${CARD} grid gap-4`}>
            <LocalizedField name="name" label="Name" />
            <LocalizedField name="category" label="Category" />
            <LocalizedField
              name="description"
              label="Description"
              multiline
              maxLength={5000}
            />
            <div className="grid gap-3 sm:grid-cols-3">
              <TextField
                name="durationMinutes"
                label="Duration (minutes)"
                type="number"
                min={5}
                max={600}
                step={5}
              />
              <TextField
                name="price"
                label="Price (USD)"
                type="number"
                min={0}
                step="0.01"
              />
              <TextField
                name="salePrice"
                label="Offer price (optional)"
                type="number"
                min={0}
                step="0.01"
              />
            </div>
            <p className="-mt-2 text-sm text-ink-soft">
              With an offer price, the website crosses out the usual price and
              shows the saving. Leave it empty to end the offer.
            </p>
            <PickerField name="image" />
            <CheckField
              name="featured"
              label="Featured (shown first, with a star)"
            />
            <CheckField
              name="isActive"
              label="Active (shown on the website and bookable)"
            />
            {!isNew && (
              <p className="text-sm text-ink-soft">
                Choose who offers this service on each team member's page.
              </p>
            )}
            {isNew && (
              <p className="text-sm text-ink-soft">
                After saving, assign it to team members so customers can book
                it.
              </p>
            )}
          </div>
        </RecordEditor>
      )}
    </div>
  );
}
