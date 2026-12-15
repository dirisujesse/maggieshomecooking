// Time-based one-time codes (RFC 6238), as used by Google Authenticator, 1Password, Authy and others:
// six digits, a new code every 30 seconds, HMAC-SHA1.

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const STEP_SECONDS = 30;

export function base32Encode(bytes: Uint8Array): string {
	let bits = 0;
	let value = 0;
	let out = "";
	for (const byte of bytes) {
		value = (value << 8) | byte;
		bits += 8;
		while (bits >= 5) {
			out += ALPHABET[(value >>> (bits - 5)) & 31];
			bits -= 5;
		}
	}
	if (bits > 0) out += ALPHABET[(value << (5 - bits)) & 31];
	return out;
}

export function base32Decode(text: string): Uint8Array<ArrayBuffer> {
	const clean = text.toUpperCase().replace(/[\s=-]/g, "");
	const out: number[] = [];
	let bits = 0;
	let value = 0;
	for (const char of clean) {
		const index = ALPHABET.indexOf(char);
		if (index < 0) throw new Error("Not a base32 secret.");
		value = (value << 5) | index;
		bits += 5;
		if (bits >= 8) {
			out.push((value >>> (bits - 8)) & 255);
			bits -= 8;
		}
	}
	return new Uint8Array(out);
}

/** A new 160-bit secret, base32-encoded. */
export function newSecret(): string {
	return base32Encode(crypto.getRandomValues(new Uint8Array(20)));
}

export async function codeForStep(secret: string, step: number): Promise<string> {
	const key = await crypto.subtle.importKey("raw", base32Decode(secret), { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
	const counter = new DataView(new ArrayBuffer(8));
	counter.setUint32(0, Math.floor(step / 2 ** 32));
	counter.setUint32(4, step >>> 0);
	const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, counter.buffer));
	const offset = mac[mac.length - 1]! & 15;
	const binary =
		((mac[offset]! & 127) << 24) | (mac[offset + 1]! << 16) | (mac[offset + 2]! << 8) | mac[offset + 3]!;
	return String(binary % 1_000_000).padStart(6, "0");
}

export const currentStep = (now = Date.now()) => Math.floor(now / 1000 / STEP_SECONDS);

/**
 * Checks a code against the current step and one step either side (phone clocks drift).
 * Returns the step it matched, or null. Steps at or before `lastStep` are refused, so a
 * code that was already used can't be used again.
 */
export async function verifyCode(secret: string, code: string, lastStep: number | null): Promise<number | null> {
	const digits = code.replace(/\s/g, "");
	if (!/^\d{6}$/.test(digits)) return null;
	const now = currentStep();
	for (const step of [now - 1, now, now + 1]) {
		if (lastStep != null && step <= lastStep) continue;
		if (timingSafeEqual(await codeForStep(secret, step), digits)) return step;
	}
	return null;
}

/** The address authenticator apps read from the QR code. */
export function otpauthUrl(secret: string, email: string): string {
	const issuer = "Maggie’s Studio";
	const label = encodeURIComponent(`${issuer}:${email}`);
	return `otpauth://totp/${label}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=${STEP_SECONDS}`;
}

export function timingSafeEqual(a: string, b: string): boolean {
	if (a.length !== b.length) return false;
	let diff = 0;
	for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
	return diff === 0;
}
