import { formatPrice } from "@salon/shared";
import { CatalogView } from "./catalog-view";

const CARD = "rounded-2xl bg-white p-4 shadow-sm";

export function ServicesPage() {
  return (
    <CatalogView title="Services" select={(catalog) => catalog.services}>
      {(services) => (
        <ul className="grid gap-3 md:grid-cols-2">
          {services.map((service) => (
            <li key={service.id} className={CARD}>
              <p className="font-semibold">{service.name}</p>
              <p className="text-sm text-ink-soft">
                {service.category ?? "No category"} · {service.durationMinutes}{" "}
                min · {formatPrice(service.price, "en")}
              </p>
            </li>
          ))}
        </ul>
      )}
    </CatalogView>
  );
}

export function TeamPage() {
  return (
    <CatalogView title="Team" select={(catalog) => catalog.team}>
      {(team) => (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {team.map((member) => (
            <li key={member.id} className={CARD}>
              <p className="font-semibold">{member.name}</p>
              <p className="text-sm text-ink-soft">
                {member.role ?? "No role"}
              </p>
            </li>
          ))}
        </ul>
      )}
    </CatalogView>
  );
}
