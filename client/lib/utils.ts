type ClassValue = string | number | null | undefined | Record<string, any> | ClassValue[];

function normalize(value: ClassValue): string {
  if (!value && value !== 0) return "";
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (Array.isArray(value)) return value.map(normalize).filter(Boolean).join(" ");
  if (typeof value === "object") return Object.keys(value).filter((k) => (value as Record<string, any>)[k]).join(" ");
  return "";
}

export function cn(...inputs: ClassValue[]) {
  return inputs.map(normalize).filter(Boolean).join(" ");
}
