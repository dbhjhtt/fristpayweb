/**
 * Client-side salted SHA-256 hashing for user-selected First Pay wallet lock PINs
 * so plaintext passwords/PINs are never stored in Firestore.
 */
function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function hashWalletPin(pin: string): Promise<{ salt: string; hash: string }> {
  const saltBytes = new Uint8Array(16);
  crypto.getRandomValues(saltBytes);
  const salt = bytesToHex(saltBytes);

  const encoder = new TextEncoder();
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(`${salt}:${pin}`));
  const hash = bytesToHex(new Uint8Array(digest));

  return { salt, hash };
}
