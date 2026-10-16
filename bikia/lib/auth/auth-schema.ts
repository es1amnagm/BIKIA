import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().min(1, 'Enter your email address.').email('Enter a valid email address.'),
  password: z.string().min(8, 'Use at least 8 characters.'),
  remember: z.boolean().default(false),
});
export type LoginInput = z.infer<typeof loginSchema>;

/* ---- account creation + password recovery (shared by the forms and the API routes, so both validate identically) ---- */
const email = z.string().trim().min(1, 'Enter your email address.').max(254, 'That email address is too long.').email('Enter a valid email address.');

/** Same 8-character floor as sign-in, plus a letter and a number. Unicode-aware so non-Latin passwords work. */
export const newPassword = z.string()
  .min(8, 'Password must be at least 8 characters.')
  .max(128, 'Password must be 128 characters or fewer.')
  .regex(/\p{L}/u, 'Include at least one letter.')
  .regex(/\p{N}/u, 'Include at least one number.');

export const PASSWORD_RULES = [
  { id: 'len', label: 'At least 8 characters', test: (p: string) => p.length >= 8 },
  { id: 'letter', label: 'A letter', test: (p: string) => /\p{L}/u.test(p) },
  { id: 'number', label: 'A number', test: (p: string) => /\p{N}/u.test(p) },
] as const;

const matching = <T extends { password: string; confirmPassword: string }>(d: T) => d.password === d.confirmPassword;
const mismatch = { path: ['confirmPassword'], message: 'Passwords do not match.' };

export const registerSchema = z.object({ email, password: newPassword, confirmPassword: z.string().min(1, 'Confirm your password.') }).refine(matching, mismatch);
export type RegisterInput = z.infer<typeof registerSchema>;

export const forgotSchema = z.object({ email });
export type ForgotInput = z.infer<typeof forgotSchema>;

/** token is opaque to the app; only its shape is checked before it is forwarded to the backend */
export const resetSchema = z.object({
  token: z.string().regex(/^[A-Za-z0-9_-]{20,512}$/, 'This reset link is not valid.'),
  password: newPassword,
  confirmPassword: z.string().min(1, 'Confirm your password.'),
}).refine(matching, mismatch);
export type ResetInput = z.infer<typeof resetSchema>;
