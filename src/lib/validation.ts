import { z } from "zod";
import { normalizePhone } from "./auth";

export const phoneSchema = z
  .string()
  .trim()
  .transform(normalizePhone)
  .refine((p) => /^0[5-7]\d{8}$/.test(p), "Numéro de téléphone marocain invalide (ex : 06 61 48 20 19).");

export const emailSchema = z.string().trim().toLowerCase().email("Adresse email invalide.");

export const passwordSchema = z.string().min(8, "Le mot de passe doit contenir au moins 8 caractères.");

export const nameSchema = z.string().trim().min(2, "Nom trop court.").max(80);

export const optionalText = (max = 120) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => v || undefined);

export const clientRegisterSchema = z.object({
  name: nameSchema,
  phone: phoneSchema,
  email: z.union([emailSchema, z.literal("")]).optional().transform((v) => v || undefined),
  password: passwordSchema,
  city: z.string().trim().min(2, "Ville requise.").max(60),
  vehicleBrand: z.string().trim().min(2, "Modèle de véhicule requis.").max(80),
  plate: optionalText(40),
  km: optionalText(30),
});

export const providerRegisterSchema = z.object({
  establishment: z.string().trim().min(2, "Nom de l’établissement requis.").max(100),
  typeId: z.enum(["lavage", "garage", "visite", "plaques"]),
  city: z.string().trim().min(2, "Ville requise.").max(60),
  address: z.string().trim().min(4, "Adresse requise.").max(160),
  rc: z.string().trim().min(3, "Numéro RC requis.").max(80),
  ice: z
    .string()
    .trim()
    .regex(/^\d{15}$/, "L’ICE doit comporter exactement 15 chiffres."),
  patente: optionalText(80),
  managerName: nameSchema,
  phone: phoneSchema,
  email: emailSchema,
  password: passwordSchema,
});

export const packageSchema = z.object({
  name: z.string().trim().min(3, "Nom de prestation trop court.").max(100),
  price: z.number().int().min(10, "Tarif minimum : 10 DH.").max(100000),
  duration: z.number().int().min(5, "Durée minimum : 5 min.").max(600),
  capacity: z.number().int().min(1).max(50).optional(),
});
