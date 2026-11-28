import type { BookingConfirmation, Service, StaffMember } from "@/shared";

export interface BookingState {
  readonly service: Service | null;
  readonly staff: StaffMember | null;
  readonly date: string | null;
  readonly start: string | null;
  readonly confirmation: BookingConfirmation | null;
  /** Set when someone else took the chosen time. */
  readonly slotTaken: boolean;
}

export type BookingAction =
  | { type: "service"; service: Service }
  | { type: "staff"; staff: StaffMember }
  | { type: "date"; date: string }
  | { type: "start"; start: string }
  | { type: "taken" }
  | { type: "done"; confirmation: BookingConfirmation }
  | { type: "reset" };

export const initialState: BookingState = {
  service: null,
  staff: null,
  date: null,
  start: null,
  confirmation: null,
  slotTaken: false,
};

/** Changing an earlier choice clears every choice that depended on it. */
export function bookingReducer(
  state: BookingState,
  action: BookingAction,
): BookingState {
  switch (action.type) {
    case "service":
      return { ...initialState, service: action.service };
    case "staff":
      return {
        ...initialState,
        service: state.service,
        staff: action.staff,
      };
    case "date":
      return { ...state, date: action.date, start: null, slotTaken: false };
    case "start":
      return { ...state, start: action.start, slotTaken: false };
    case "taken":
      return { ...state, start: null, slotTaken: true };
    case "done":
      return { ...state, confirmation: action.confirmation };
    case "reset":
      return initialState;
  }
}
