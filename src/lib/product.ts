import { z } from "zod";

export const productFields = z.object({
  name: z.string().trim().min(1, "Enter a product name.").max(100),
  unit: z.string().trim().min(1, "Enter a unit, such as 1 kg.").max(40),
  price: z.string().regex(/^\d{1,7}(\.\d{1,2})?$/, "Enter a price with up to two decimal places.")
    .transform(value => {
      const [rupees, paise = ""] = value.split(".");
      return Number(rupees) * 100 + Number(paise.padEnd(2, "0"));
    }).pipe(z.number().positive("Price must be greater than zero.")),
  availability: z.enum(["available", "unavailable"]),
});

export const displayPrice = (paise: number) =>
  new Intl.NumberFormat("en-IN", {style: "currency", currency: "INR"}).format(paise / 100);
