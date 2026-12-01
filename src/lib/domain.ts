import { z } from "zod";

export const publicRoles = ["customer", "shop", "rider", "provider"] as const;
export type PublicRole = (typeof publicRoles)[number];
export type Role = PublicRole | "admin";
export const statuses = [
  "pending",
  "approved",
  "rejected",
  "suspended",
] as const;
export type Status = (typeof statuses)[number];
export const roleNames: Record<Role, string> = {
  customer: "Customer",
  shop: "Shop owner",
  rider: "Delivery partner",
  provider: "Service provider",
  admin: "Super Admin",
};
export const descriptions: Record<PublicRole, string> = {
  customer: "I want to buy products or book services.",
  shop: "I want to sell products from my shop.",
  rider: "I want to deliver orders and earn money.",
  provider: "I want to offer my skills or services.",
};
export const fields: Record<PublicRole, Record<string, string>> = {
  customer: { address: "Address and landmark" },
  shop: {
    shopName: "Shop name",
    category: "Shop category",
    description: "Shop description",
  },
  rider: {
    route: "Regular travel route",
    vehicle: "Vehicle type",
    availability: "Usual availability",
  },
  provider: {
    skills: "Skills",
    category: "Service category",
    experience: "Experience",
    pricing: "Pricing type",
  },
};
export const permissions: Record<Role, string[]> = {
  customer: ["Browse shops", "Find services"],
  shop: ["Manage own shop"],
  rider: ["Accept route orders"],
  provider: ["Manage own services"],
  admin: ["Review participants", "Manage locations"],
};
export const isPublicRole = (s: string): s is PublicRole =>
  publicRoles.some((role) => role === s);
export const hasPermission = (role: Role, status: Status, permission: string) =>
  status === "approved" && permissions[role].includes(permission);
export const emailSchema = z
  .email()
  .max(254)
  .transform((v) => v.toLowerCase());
export const textField = z
  .string()
  .trim()
  .min(1, "Complete each required field.")
  .max(180);
export const locationSchema = z.object({
  name: textField,
  state: textField,
  district: textField,
  taluka: textField,
  kind: z.enum(["Village", "City"]),
  pin: z.string().regex(/^[1-9]\d{5}$/, "Enter a six-digit PIN code."),
  active: z.enum(["true", "false"]).transform((v) => v === "true"),
});
export function profileData(role: PublicRole, data: Record<string, string>) {
  const name = textField.parse(data.name);
  const location = z
    .string()
    .regex(/^[a-f\d]{24}$/, "Select a location.")
    .parse(data.location);
  const details: Record<string, string> = {};
  for (const key of Object.keys(fields[role]))
    details[key] = textField.parse(data[key]);
  return { name, location, details };
}
