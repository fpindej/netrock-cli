import { describe, it, expect } from 'vitest';
import {
	generateJwtSecret,
	generateEncryptionKey,
	generateSecret
} from '../../src/engine/secrets.js';

describe('generateSecret', () => {
	it('produces only alphanumeric characters, like netrock init', () => {
		expect(generateSecret(256)).toMatch(/^[A-Za-z0-9]+$/);
	});

	it('defaults to 64 characters', () => {
		expect(generateSecret()).toHaveLength(64);
	});

	it('honors the requested length', () => {
		expect(generateSecret(1)).toHaveLength(1);
		expect(generateSecret(32)).toHaveLength(32);
		expect(generateSecret(100)).toHaveLength(100);
	});

	it('produces unique values', () => {
		expect(generateSecret()).not.toBe(generateSecret());
	});

	it('uses the whole alphabet', () => {
		const seen = new Set(generateSecret(10_000));
		expect(seen.size).toBe(62);
	});
});

describe('generateJwtSecret', () => {
	it('produces 64 alphanumeric characters (above the HMAC SHA-256 minimum)', () => {
		expect(generateJwtSecret()).toMatch(/^[A-Za-z0-9]{64}$/);
	});
});

describe('generateEncryptionKey', () => {
	it('produces 64 alphanumeric characters', () => {
		expect(generateEncryptionKey()).toMatch(/^[A-Za-z0-9]{64}$/);
	});

	it('differs from the JWT secret', () => {
		expect(generateEncryptionKey()).not.toBe(generateJwtSecret());
	});
});
