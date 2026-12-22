// The catalog contract. frontend/shared/src/catalog.ts must match it.
export interface Service {
  readonly id: string;
  readonly name: string;
  readonly durationMinutes: number;
  /** What the customer pays now (the offer price when on offer). */
  readonly price: number;
  /** The usual price while on offer, otherwise null. */
  readonly originalPrice: number | null;
  readonly category: string | null;
  /** A short text that says what the service is, or null. */
  readonly description: string | null;
}

/** A stylist's average stars from published reviews. */
export interface StaffRating {
  readonly average: number;
  readonly count: number;
}

export interface StaffMember {
  readonly id: string;
  readonly name: string;
  readonly role: string | null;
  readonly rating: StaffRating | null;
}

export interface Catalog {
  readonly services: readonly Service[];
  readonly team: readonly StaffMember[];
}
