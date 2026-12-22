import { localize } from "../models/common";
import { ServiceModel, servicePrice } from "../models/service.model";
import { StaffMemberModel } from "../models/staff-member.model";
import type { Catalog, StaffMember, StaffRating } from "../shared/catalog";
import type { Locale } from "../shared/constants";
import { staffRatings } from "./rating.repository";

const VISIBLE = { isActive: true, isDeleted: false } as const;
const SORT = { order: 1, _id: 1 } as const;

type StaffRow = Pick<
  InstanceType<typeof StaffMemberModel>,
  "_id" | "name" | "role"
>;

function toStaff(
  row: StaffRow,
  locale: Locale,
  ratings: ReadonlyMap<string, StaffRating>,
): StaffMember {
  const id = String(row._id);
  return {
    id,
    name: localize(row.name, locale),
    role: localize(row.role, locale) || null,
    rating: ratings.get(id) ?? null,
  };
}

/** Reads visible services and team in one language. */
export async function readCatalog(locale: Locale): Promise<Catalog> {
  const [services, team, ratings] = await Promise.all([
    ServiceModel.find(VISIBLE)
      .sort(SORT)
      .select("name category description durationMinutes price salePrice")
      .lean(),
    StaffMemberModel.find(VISIBLE).sort(SORT).select("name role").lean(),
    staffRatings(),
  ]);

  return {
    services: services.map((service) => ({
      id: String(service._id),
      name: localize(service.name, locale),
      durationMinutes: service.durationMinutes,
      ...servicePrice(service),
      category: localize(service.category, locale) || null,
      description: localize(service.description, locale) || null,
    })),
    team: team.map((member) => toStaff(member, locale, ratings)),
  };
}

/** Ids of the visible stylists who offer every one of the services. */
export async function findServiceStaffIds(
  serviceIds: readonly string[],
): Promise<string[]> {
  const rows = await StaffMemberModel.find({
    ...VISIBLE,
    services: { $all: [...serviceIds] },
  })
    .sort(SORT)
    .select("_id")
    .lean();
  return rows.map((row) => String(row._id));
}

/** Returns the visible stylists who offer every one of the services. */
export async function findServiceStaff(
  serviceIds: string | readonly string[],
  locale: Locale,
): Promise<StaffMember[]> {
  const ids = typeof serviceIds === "string" ? [serviceIds] : [...serviceIds];
  const [rows, ratings] = await Promise.all([
    StaffMemberModel.find({ ...VISIBLE, services: { $all: ids } })
      .sort(SORT)
      .select("name role")
      .lean(),
    staffRatings(),
  ]);
  return rows.map((row) => toStaff(row, locale, ratings));
}
