import speakeasy from 'speakeasy';
import QRCode from 'qrcode';
import crypto from 'crypto';

// Generate 2FA secret for a user
export function generateTwoFactorSecret(email: string) {
  const secret = speakeasy.generateSecret({
    name: `Resident Election (${email})`,
    issuer: 'Resident Election System',
    length: 32,
  });

  return {
    secret: secret.base32,
    otpauthUrl: secret.otpauth_url,
  };
}

// Generate QR code data URL from secret
export async function generateQRCode(otpauthUrl: string): Promise<string> {
  try {
    const qrCodeDataUrl = await QRCode.toDataURL(otpauthUrl);
    return qrCodeDataUrl;
  } catch (error) {
    console.error('Error generating QR code:', error);
    throw new Error('Failed to generate QR code');
  }
}

// Verify TOTP token
export function verifyTOTP(token: string, secret: string): boolean {
  return speakeasy.totp.verify({
    secret,
    encoding: 'base32',
    token,
    window: 2, // Allow 2 time steps before/after for clock skew
  });
}

// Generate backup codes (8 codes, 8 characters each)
export function generateBackupCodes(count: number = 8): string[] {
  const codes: string[] = [];
  
  for (let i = 0; i < count; i++) {
    // Generate 8-character alphanumeric code
    const code = crypto.randomBytes(4).toString('hex').toUpperCase();
    codes.push(code);
  }
  
  return codes;
}

// Hash backup code for storage
export function hashBackupCode(code: string): string {
  return crypto.createHash('sha256').update(code).digest('hex');
}

// Verify backup code against hashed codes
export function verifyBackupCode(code: string, hashedCodes: string[]): { valid: boolean; remainingCodes: string[] } {
  const hashedInput = hashBackupCode(code);
  const index = hashedCodes.indexOf(hashedInput);
  
  if (index === -1) {
    return { valid: false, remainingCodes: hashedCodes };
  }
  
  // Remove used code
  const remainingCodes = [...hashedCodes];
  remainingCodes.splice(index, 1);
  
  return { valid: true, remainingCodes };
}
