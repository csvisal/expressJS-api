import bcrypt from "bcrypt";

// Hash Password
export async function hashPassword(password: string): Promise<string> {
    const hashedPassword = await bcrypt.hash(password, 10);
    return hashedPassword;
}

// Compare Password
export async function comparePassword(plainPassword: string, hashedPassword: string): Promise<boolean> {
    const passwordMatched = await bcrypt.compare(plainPassword, hashedPassword);
    return passwordMatched;
}

