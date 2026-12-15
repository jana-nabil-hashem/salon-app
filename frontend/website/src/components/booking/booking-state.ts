import type { BookingConfirmation, Service, StaffMember } from "@/shared";

/** The most services one booking can hold; the backend checks it too. */
export const MAX_SERVICES = 5;

/** 1 services, 2 stylist, 3 day and time, 4 details. */
export type BookingStep = 1 | 2 | 3 | 4;

export interface BookingState {
  readonly step: BookingStep;
  /** The chosen services, done one after another in this order. */
  readonly services: readonly Service[];
  readonly staff: StaffMember | null;
  readonly date: string | null;
  readonly start: string | null;
  readonly confirmation: BookingConfirmation | null;
  /** The name the customer typed, to greet them when it is booked. */
  readonly customerName: string;
  /** Set when someone else took the chosen time. */
  readonly slotTaken: boolean;
}

export type BookingAction =
  | { type: "toggle"; service: Service }
  | { type: "staff"; staff: StaffMember }
  | { type: "date"; date: string }
  | { type: "start"; start: string }
  | { type: "go"; step: BookingStep }
  | { type: "taken" }
  | { type: "done"; confirmation: BookingConfirmation; name: string };

export const initialState: BookingState = {
  step: 1,
  services: [],
  staff: null,
  date: null,
  start: null,
  confirmation: null,
  customerName: "",
  slotTaken: false,
};

/** Whether the choices of a step are complete, so Continue can be pressed. */
export function canContinue(state: BookingState): boolean {
  if (state.step === 1) return state.services.length > 0;
  if (state.step === 2) return state.staff !== null;
  if (state.step === 3) return state.start !== null;
  return false;
}

/** Changing an earlier choice clears every choice that depended on it. */
export function bookingReducer(
  state: BookingState,
  action: BookingAction,
): BookingState {
  switch (action.type) {
    case "toggle": {
      const added = state.services.some((s) => s.id === action.service.id);
      if (!added && state.services.length >= MAX_SERVICES) return state;
      return {
        ...initialState,
        services: added
          ? state.services.filter((s) => s.id !== action.service.id)
          : [...state.services, action.service],
      };
    }
    case "staff":
      return {
        ...state,
        staff: action.staff,
        date: null,
        start: null,
        slotTaken: false,
      };
    case "date":
      return { ...state, date: action.date, start: null, slotTaken: false };
    case "start":
      return { ...state, start: action.start, slotTaken: false };
    case "go":
      return { ...state, step: action.step };
    case "taken":
      return { ...state, step: 3, start: null, slotTaken: true };
    case "done":
      return {
        ...state,
        confirmation: action.confirmation,
        customerName: action.name,
      };
  }
}
