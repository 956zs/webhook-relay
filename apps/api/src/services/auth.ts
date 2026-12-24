import { db, schema } from '../db';
import { eq } from 'drizzle-orm';

const { settings } = schema;

// Wrong passwords an address may send, and all addresses together, before they have to wait.
// The address comes from a header that a caller can make up, so it cannot be the only limit.
const MAX_LOGIN_ATTEMPTS = 5;
const MAX_ATTEMPTS_TOGETHER = 30;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutes, counted from the last attempt

const loginAttempts = new Map<string, { count: number; until: number }>();
const TOGETHER = ''; // never an address

/**
 * Take one login attempt. False while the address, or everyone together, has to wait.
 * It counts before the password is checked: requests sent at the same moment cannot slip through.
 */
export function takeLoginAttempt(ip: string, now = Date.now()): boolean {
    for (const [key, { until }] of loginAttempts) {
        if (until <= now) loginAttempts.delete(key);
    }

    const count = (key: string) => loginAttempts.get(key)?.count ?? 0;
    if (count(ip) >= MAX_LOGIN_ATTEMPTS || count(TOGETHER) >= MAX_ATTEMPTS_TOGETHER) return false;

    for (const key of [ip, TOGETHER]) {
        loginAttempts.set(key, { count: count(key) + 1, until: now + LOCKOUT_DURATION_MS });
    }
    if (count(ip) === MAX_LOGIN_ATTEMPTS) console.log(`🔒 No more logins from ${ip} for 15 minutes`);
    if (count(TOGETHER) === MAX_ATTEMPTS_TOGETHER) console.log('🔒 Too many wrong passwords, no logins for 15 minutes');
    return true;
}

/**
 * Forget the wrong passwords after a successful login
 */
export function clearLoginAttempts(ip: string): void {
    loginAttempts.delete(ip);
    loginAttempts.delete(TOGETHER);
}

// Simple password hashing using Bun's built-in crypto
async function hashPassword(password: string): Promise<string> {
    return await Bun.password.hash(password, {
        algorithm: 'bcrypt',
        cost: 10,
    });
}

async function verifyPassword(password: string, hash: string): Promise<boolean> {
    return await Bun.password.verify(password, hash);
}

/**
 * Initialize admin password if not set
 * Uses ADMIN_PASSWORD env var, or generates a secure random password
 */
export async function initializeAuth(): Promise<void> {
    const existing = await db.query.settings.findFirst({
        where: eq(settings.key, 'admin_password_hash'),
    });

    if (!existing) {
        const envPassword = process.env.ADMIN_PASSWORD;
        let password: string;

        if (envPassword) {
            password = envPassword;
            console.log('✅ Admin password set from ADMIN_PASSWORD environment variable');
        } else {
            // Generate a secure random password
            password = generateSessionToken().slice(0, 16);
            console.log('⚠️  No ADMIN_PASSWORD env var found!');
            console.log(`⚠️  Generated random admin password: ${password}`);
            console.log('⚠️  Please set ADMIN_PASSWORD in your environment or change password after login!');
        }

        const hash = await hashPassword(password);
        await db.insert(settings).values({
            key: 'admin_password_hash',
            value: hash,
        });
    }
}

/**
 * Verify admin login
 */
export async function verifyAdmin(password: string): Promise<boolean> {
    const setting = await db.query.settings.findFirst({
        where: eq(settings.key, 'admin_password_hash'),
    });

    if (!setting) return false;
    return await verifyPassword(password, setting.value);
}

/**
 * Change admin password
 */
export async function changePassword(currentPassword: string, newPassword: string): Promise<boolean> {
    const isValid = await verifyAdmin(currentPassword);
    if (!isValid) return false;

    const newHash = await hashPassword(newPassword);
    await db
        .update(settings)
        .set({ value: newHash })
        .where(eq(settings.key, 'admin_password_hash'));

    return true;
}

/**
 * Generate a session token
 */
export function generateSessionToken(): string {
    const array = new Uint8Array(32);
    crypto.getRandomValues(array);
    return Array.from(array, (b) => b.toString(16).padStart(2, '0')).join('');
}

// In-memory session store (for simplicity)
// In production, you might want to use Redis or store in DB
const sessions = new Map<string, { createdAt: Date }>();

export function createSession(): string {
    const token = generateSessionToken();
    sessions.set(token, { createdAt: new Date() });
    return token;
}

export function validateSession(token: string): boolean {
    const session = sessions.get(token);
    if (!session) return false;

    // Session expires after 24 hours
    const maxAge = 24 * 60 * 60 * 1000;
    if (Date.now() - session.createdAt.getTime() > maxAge) {
        sessions.delete(token);
        return false;
    }

    return true;
}

export function destroySession(token: string): void {
    sessions.delete(token);
}

/**
 * End every session but this one
 */
export function destroyOtherSessions(token: string): void {
    for (const other of sessions.keys()) {
        if (other !== token) sessions.delete(other);
    }
}
