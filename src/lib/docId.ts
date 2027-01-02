/** Documents point at each other by DocumentReference or by plain id: returns the id, or "" when missing. */
export const idOf = (value: any): string => (typeof value === "string" ? value : value?.id) || "";
