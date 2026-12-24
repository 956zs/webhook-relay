/**
 * Whether a request to one of this app's own routes comes from somebody who is logged in.
 * The API keeps the sessions, so it is asked with the cookie of the request.
 */
export async function loggedIn(request: Request, api = process.env.API_URL || 'http://localhost:3001'): Promise<boolean> {
    const cookie = request.headers.get('cookie');
    if (!cookie) return false;
    try {
        const response = await fetch(`${api}/api/auth/me`, { headers: { cookie }, cache: 'no-store' });
        return response.ok;
    } catch {
        return false;
    }
}
