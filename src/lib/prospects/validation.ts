import { z } from "zod";
import { CHANNELS, STATUSES } from "./constants";
import { normalizeIvoryCoastPhone } from "./phone";

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const prospectInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Le nom du prospect est obligatoire.")
    .max(120, "Le nom ne doit pas dépasser 120 caractères."),
  phone: z
    .string()
    .trim()
    .min(1, "Le numéro de téléphone est obligatoire.")
    .transform((value, ctx) => {
      const normalized = normalizeIvoryCoastPhone(value);
      if (!normalized) {
        ctx.addIssue({
          code: "custom",
          message:
            "Numéro ivoirien invalide. Indiquez 10 chiffres (ex. 07 01 02 03 04 ou +225 07 01 02 03 04).",
        });
        return z.NEVER;
      }
      return normalized;
    }),
  businessType: z
    .string()
    .trim()
    .min(1, "Le type d'activité est obligatoire.")
    .max(100, "Le type d'activité ne doit pas dépasser 100 caractères."),
  channel: z.enum(CHANNELS, {
    message: "Choisissez un canal valide.",
  }),
  status: z.enum(STATUSES, {
    message: "Choisissez un statut valide.",
  }),
  problemNote: z
    .string()
    .trim()
    .max(1000, "La note ne doit pas dépasser 1000 caractères.")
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
      "Format de date invalide (AAAA-MM-JJ attendu).",
    ),
});

export type ProspectInput = z.infer<typeof prospectInputSchema>;
