import crypto from "crypto";

// Encryption master key (in production, injected via secure env var)
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY
  ? crypto.scryptSync(process.env.ENCRYPTION_KEY, "iqra-salt-secure-2026", 32)
  : crypto.scryptSync(
      "iqra-hr-portal-secure-at-rest-key-v1",
      "iqra-salt-secure-2026",
      32,
    );

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 16;
const TAG_LENGTH = 16;

/**
 * Encrypt sensitive plain text using AES-256-GCM (Authenticated Encryption)
 */
export function encryptField(plainText: string): string {
  if (!plainText) return plainText;
  try {
    const iv = crypto.randomBytes(IV_LENGTH);
    const cipher = crypto.createCipheriv(ALGORITHM, ENCRYPTION_KEY, iv);

    let encrypted = cipher.update(plainText, "utf8", "hex");
    encrypted += cipher.final("hex");
    const tag = cipher.getAuthTag();

    // Format: enc:iv:tag:ciphertext
    return `enc:${iv.toString("hex")}:${tag.toString("hex")}:${encrypted}`;
  } catch (err) {
    console.error("Encryption failed:", err);
    return plainText;
  }
}

/**
 * Decrypt AES-256-GCM ciphertext
 */
export function decryptField(encryptedText: string): string {
  if (!encryptedText || !encryptedText.startsWith("enc:")) {
    return encryptedText;
  }
  try {
    const parts = encryptedText.split(":");
    if (parts.length !== 4) return encryptedText;

    const [, ivHex, tagHex, ciphertextHex] = parts;
    const iv = Buffer.from(ivHex, "hex");
    const tag = Buffer.from(tagHex, "hex");
    const decipher = crypto.createDecipheriv(ALGORITHM, ENCRYPTION_KEY, iv);
    decipher.setAuthTag(tag);

    let decrypted = decipher.update(ciphertextHex, "hex", "utf8");
    decrypted += decipher.final("utf8");
    return decrypted;
  } catch (err) {
    console.error("Decryption failed or invalid key:", err);
    return "[Decryption Error]";
  }
}

/**
 * Generate HMAC-SHA256 signature for tamper-evident audit logs
 */
export function generateAuditHash(payload: string): string {
  return crypto
    .createHmac("sha256", ENCRYPTION_KEY)
    .update(payload)
    .digest("hex");
}
