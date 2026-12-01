import { z } from "zod";
const integer = (max: number, min = 0) =>
  z
    .string()
    .regex(/^\d+$/)
    .transform(Number)
    .pipe(z.number().int().min(min).max(max));
const money = z
  .string()
  .regex(/^\d{1,7}(\.\d{1,2})?$/, "Enter rupees with up to two decimal places.")
  .transform((v) => {
    const [r, p = ""] = v.split(".");
    return Number(r) * 100 + Number(p.padEnd(2, "0"));
  });
export const pilotSchema = z.object({
  codLimitPaise: money,
  settlementDays: integer(30, 0),
  shopMonthlyPaise: money,
  providerMonthlyPaise: money,
  promotionMonths: integer(36, 1),
  graceDays: integer(90),
  couponUsesPerAccount: integer(1000, 1),
});
export const settingLabels = {
  codLimitPaise: "Outstanding COD cap (₹)",
  settlementDays: "Settlement deadline (calendar days after delivery)",
  shopMonthlyPaise: "Monthly shop subscription (₹)",
  providerMonthlyPaise: "Monthly provider subscription (₹)",
  promotionMonths: "Initial free access (months)",
  graceDays: "Subscription grace period (days)",
  couponUsesPerAccount: "Default coupon redemptions per account",
};
