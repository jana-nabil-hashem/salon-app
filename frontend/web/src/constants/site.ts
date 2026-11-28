// TODO: load opening hours from the API once it serves them from the database.
// These values are copied from the current app.
export const OPENING_HOURS = [
  { day: "monday", schemaDay: "Monday", opens: "09:00", closes: "17:00" },
  { day: "tuesday", schemaDay: "Tuesday", opens: "09:00", closes: "17:00" },
  { day: "wednesday", schemaDay: "Wednesday", opens: "09:00", closes: "17:00" },
  { day: "thursday", schemaDay: "Thursday", opens: "09:00", closes: "17:00" },
  { day: "friday", schemaDay: "Friday", opens: "09:00", closes: "17:00" },
  { day: "saturday", schemaDay: "Saturday", opens: null, closes: null },
  { day: "sunday", schemaDay: "Sunday", opens: null, closes: null },
] as const;

export const NAV_ITEMS = ["about", "services", "how", "hours"] as const;
