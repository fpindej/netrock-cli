/**
 * Generates cryptographically random secrets for project configuration.
 * Uses the Web Crypto API, so it works in both Node.js and browsers.
 */

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

/**
 * Generates a random string from `A-Za-z0-9`, the same alphabet and length
 * netrock's init uses. Rejection sampling keeps every character uniform.
 *
 * @param length - Number of characters (default: 64)
 * @returns A random alphanumeric string
 */
export function generateSecret(length: number = 64): string {
	const limit = 256 - (256 % ALPHABET.length);
	let result = '';
	while (result.length < length) {
		const bytes = new Uint8Array(length * 2);
		crypto.getRandomValues(bytes);
		for (const byte of bytes) {
			if (byte >= limit) continue;
			result += ALPHABET.charAt(byte % ALPHABET.length);
			if (result.length === length) break;
		}
	}
	return result;
}

/**
 * Generates the JWT signing key: 64 alphanumeric characters (381 bits),
 * above the HMAC SHA-256 minimum key length.
 */
export function generateJwtSecret(): string {
	return generateSecret(64);
}

/**
 * Generates the OAuth credential encryption key: 64 alphanumeric characters.
 * The backend derives the AES-256-GCM key from it with HKDF.
 */
export function generateEncryptionKey(): string {
	return generateSecret(64);
}
