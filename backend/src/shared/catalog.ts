// The catalog contract. frontend/shared/src/catalog.ts must match it.
export interface Service {
  readonly id: string;
  readonly name: string;
  readonly durationMinutes: number;
  readonly price: number;
  readonly category: string | null;
}

export interface StaffMember {
  readonly id: string;
  readonly name: string;
  readonly role: string | null;
}

export interface Catalog {
  readonly services: readonly Service[];
  readonly team: readonly StaffMember[];
}
