import { z } from "zod";

function hasNoControlChars(value: string, allowMultiline = false): boolean {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (allowMultiline && (code === 0x09 || code === 0x0a || code === 0x0d)) {
      continue;
    }
    if ((code >= 0x00 && code <= 0x1f) || code === 0x7f) {
      return false;
    }
  }
  return true;
}

const PHONE_REGEX = /^[+\d\s().-]{7,20}$/;

export const contactSchema = z.object({
  nombre: z
    .string()
    .trim()
    .min(2, "El nombre debe tener al menos 2 caracteres")
    .max(100, "El nombre es demasiado largo")
    .refine(
      (v) => hasNoControlChars(v, false),
      "El nombre contiene caracteres no permitidos"
    ),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(254, "El correo es demasiado largo")
    .email("Ingresa un correo electrónico válido")
    .refine(
      (v) => hasNoControlChars(v, false),
      "El correo contiene caracteres no permitidos"
    ),
  telefono: z
    .string()
    .trim()
    .max(20, "El teléfono es demasiado largo")
    .refine(
      (v) => v === "" || (hasNoControlChars(v, false) && PHONE_REGEX.test(v)),
      "Ingresa un número de teléfono válido"
    )
    .optional()
    .or(z.literal("")),
  asunto: z
    .string()
    .trim()
    .min(5, "El asunto debe tener al menos 5 caracteres")
    .max(200, "El asunto es demasiado largo")
    .refine(
      (v) => hasNoControlChars(v, false),
      "El asunto contiene caracteres no permitidos"
    ),
  mensaje: z
    .string()
    .trim()
    .min(10, "El mensaje debe tener al menos 10 caracteres")
    .max(2000, "El mensaje no puede superar los 2000 caracteres")
    .refine(
      (v) => hasNoControlChars(v, true),
      "El mensaje contiene caracteres no permitidos"
    ),
});

export type ContactFormData = z.infer<typeof contactSchema>;

export const contactSubmissionSchema = contactSchema.extend({
  turnstileToken: z
    .string()
    .trim()
    .max(4096, "Token de verificación inválido")
    .refine(
      (v) => hasNoControlChars(v, false),
      "Token de verificación inválido"
    )
    .optional(),
});

export type ContactSubmissionData = z.infer<typeof contactSubmissionSchema>;
