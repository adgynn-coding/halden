import { z } from "zod";
import { CHANNELS, STATUSES } from "./constants";
import { normalizeIvoryCoastPhone } from "./phone";

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const prospectInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Nom obligatoire.")
    .max(120, "120 caractères maximum."),
  phone: z
    .string()
    .trim()
    .min(1, "Téléphone obligatoire.")
    .transform((value, ctx) => {
      const normalized = normalizeIvoryCoastPhone(value);
      if (!normalized) {
        ctx.addIssue({
          code: "custom",
          message: "Numéro ivoirien à 10 chiffres requis (ex. 07 01 02 03 04).",
        });
        return z.NEVER;
      }
      return normalized;
    }),
  businessType: z
    .string()
    .trim()
    .min(1, "Activité obligatoire.")
    .max(100, "100 caractères maximum."),
  channel: z.enum(CHANNELS, {
    message: "Canal invalide.",
  }),
  status: z.enum(STATUSES, {
    message: "Statut invalide.",
  }),
  problemNote: z
    .string()
    .trim()
    .max(1000, "1000 caractères maximum.")
    .optional()
    .default(""),
  followUpDate: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((value) => (value && value.length > 0 ? value : null))
    .refine(
      (value) => value === null || ISO_DATE_REGEX.test(value),
      "Date invalide.",
    ),
});

export type ProspectInput = z.infer<typeof prospectInputSchema>;

export const quickFollowUpUpdateSchema = z
  .object({
    status: z.enum(STATUSES, { message: "Statut invalide." }).optional(),
    followUpDate: z
      .string()
      .trim()
      .optional()
      .nullable()
      .transform((value) =>
        value === undefined ? undefined : value && value.length > 0 ? value : null,
      )
      .refine(
        (value) =>
          value === undefined || value === null || ISO_DATE_REGEX.test(value),
        "Date invalide.",
      ),
  })
  .refine(
    (data) => data.status !== undefined || data.followUpDate !== undefined,
    "Aucune modification fournie.",
  );

export type QuickFollowUpUpdate = z.infer<typeof quickFollowUpUpdateSchema>;
