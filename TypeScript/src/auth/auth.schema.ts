import { z } from "zod";
// Register Input Validation for Request Body
export const RegisterSchema = z.object({
    email: z.email().min(3),
    password: z.string().min(8)
});

// Login
export const LoginSchema = z.object({
    email: z.email().min(3),
    password: z.string().min(8)
});
// create a new type or data-type called LoginInput that has access to LoginSchema keys and values
// which are email and password
export type LoginInput = z.infer<typeof LoginSchema>;