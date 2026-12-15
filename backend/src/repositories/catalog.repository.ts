import { localize } from "../models/common";
import { ServiceModel, servicePrice } from "../models/service.model";
import { StaffMemberModel } from "../models/staff-member.model";
import type { Catalog, StaffMember } from "../shared/catalog";
import type { Locale } from "../shared/constants";

const VISIBLE = { isActive: true, isDeleted: false } as const;
const SORT = { order: 1, _id: 1 } as const;

type StaffRow = Pick<
  InstanceType<typeof StaffMemberModel>,
  "_id" | "name" | "role"
>;

function toStaff(row: StaffRow, locale: Locale): StaffMember {
  return {
    id: String(row._id),
    name: localize(row.name, locale),
    role: localize(row.role, locale) || null,
  };
}

/** Reads visible services and team in one language. */
export async function readCatalog(locale: Locale): Promise<Catalog> {
  const [services, team] = await Promise.all([
    ServiceModel.find(VISIBLE)
      .sort(SORT)
      .select("name category durationMinutes price salePrice featured")
      .lean(),
    StaffMemberModel.find(VISIBLE).sort(SORT).select("name role").lean(),
  ]);

  return {
    services: services.map((service) => ({
      id: String(service._id),
      name: localize(service.name, locale),
      durationMinutes: service.durationMinutes,
      ...servicePrice(service),
      featured: service.featured ?? false,
      category: localize(service.category, locale) || null,
    })),
    team: team.map((member) => toStaff(member, locale)),
  };
}

/** Returns the visible stylists who offer every one of the services. */
export async function findServiceStaff(
  serviceIds: string | readonly string[],
  locale: Locale,
): Promise<StaffMember[]> {
  const ids = typeof serviceIds === "string" ? [serviceIds] : [...serviceIds];
  const rows = await StaffMemberModel.find({
    ...VISIBLE,
    services: { $all: ids },
  })
    .sort(SORT)
    .select("name role")
    .lean();
  return rows.map((row) => toStaff(row, locale));
}
