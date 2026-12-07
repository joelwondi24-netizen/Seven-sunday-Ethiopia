import crypto from 'crypto';
import { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import { AdminRoleId, DatabaseSchema, UserRecord, UserRole } from './storage.ts';

export const ADMIN_ROLE_IDS: AdminRoleId[] = [
  'super_admin',
  'administrator',
  'content_manager',
  'media_manager',
  'editor',
];

export function normalizeAdminRole(role: UserRole): AdminRoleId | null {
  if (role === 'admin' || role === 'super_admin') return 'super_admin';
  if (
    role === 'administrator' ||
    role === 'content_manager' ||
    role === 'media_manager' ||
    role === 'editor'
  ) {
    return role;
  }
  return null;
}

export function isAdminRole(role: UserRole | undefined | null): boolean {
  if (!role) return false;
  return normalizeAdminRole(role) !== null;
}

export function resolveUserPermissions(db: DatabaseSchema, user: UserRecord): string[] {
  const norm = normalizeAdminRole(user.role);
  if (!norm) return [];
  const roleObj = db.adminRoles.find((r) => r.id === norm);
  const basePerms = roleObj ? roleObj.permissions : [];
  if (norm === 'super_admin') {
    return db.adminPermissions.map((p) => p.key);
  }
  const override = Array.isArray(user.permissionsOverride) ? user.permissionsOverride : [];
  return Array.from(new Set([...basePerms, ...override]));
}

export function validatePasswordStrength(password: string): string | null {
  if (password.length < 8) return 'Password must be at least 8 characters long.';
  if (!/[A-Z]/.test(password)) return 'Password must include at least one uppercase letter.';
  if (!/[a-z]/.test(password)) return 'Password must include at least one lowercase letter.';
  if (!/[0-9]/.test(password)) return 'Password must include at least one number.';
  return null;
}

export function sanitizePublicUrl(raw: unknown, allowRelative = true): string {
  const val = String(raw ?? '').trim();
  if (!val) return '';
  if (allowRelative && val.startsWith('/')) {
    return val.replace(/[<>"'`]/g, '');
  }
  try {
    const parsed = new URL(val);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // Reject invalid scheme
  }
  return '';
}

// RFC 4648 Base32 helpers for TOTP 2FA
const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function generateTotpSecret(bytes = 20): string {
  const buf = crypto.randomBytes(bytes);
  let bits = 0;
  let value = 0;
  let output = '';
  for (let i = 0; i < buf.length; i++) {
    value = (value << 8) | buf[i];
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

function decodeBase32(input: string): Buffer {
  const cleaned = input.toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (const ch of cleaned) {
    const idx = BASE32_ALPHABET.indexOf(ch);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

export function computeTotpCode(secret: string, counterOffset = 0): string {
  const key = decodeBase32(secret);
  const counter = Math.floor(Date.now() / 30000) + counterOffset;
  const msg = Buffer.alloc(8);
  msg.writeBigInt64BE(BigInt(counter));
  const hmac = crypto.createHmac('sha1', key).update(msg).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const code =
    (((hmac[offset] & 0x7f) << 24) |
      ((hmac[offset + 1] & 0xff) << 16) |
      ((hmac[offset + 2] & 0xff) << 8) |
      (hmac[offset + 3] & 0xff)) %
    1000000;
  return code.toString().padStart(6, '0');
}

export function verifyTotpCode(secret: string, candidate: string): boolean {
  const cleaned = candidate.replace(/\s+/g, '');
  if (!/^\d{6}$/.test(cleaned)) return false;
  for (const offset of [-1, 0, 1]) {
    const expected = computeTotpCode(secret, offset);
    if (crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(cleaned))) {
      return true;
    }
  }
  return false;
}

export function generateBackupCodes(): string[] {
  return Array.from({ length: 6 }, () =>
    `${crypto.randomBytes(2).toString('hex').toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`
  );
}

// Magic-byte verification for uploaded files so forged extensions/scripts cannot pass as images or videos
export function verifyFileMagicBytes(filePath: string, ext: string): boolean {
  try {
    const fd = fs.openSync(filePath, 'r');
    const buf = Buffer.alloc(32);
    const bytesRead = fs.readSync(fd, buf, 0, 32, 0);
    fs.closeSync(fd);
    if (bytesRead < 4) return false;

    const hex = buf.subarray(0, 16).toString('hex');
    const textHead = buf.subarray(0, bytesRead).toString('utf8').toLowerCase();

    // Never allow HTML/PHP/script disguised as media
    if (textHead.includes('<script') || textHead.includes('<?php') || textHead.includes('<!doctype html')) {
      return false;
    }

    switch (ext) {
      case '.png':
        return hex.startsWith('89504e470d0a1a0a');
      case '.jpg':
      case '.jpeg':
        return hex.startsWith('ffd8ff');
      case '.gif':
        return hex.startsWith('474946383761') || hex.startsWith('474946383961');
      case '.webp':
        return buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP';
      case '.svg':
        return textHead.includes('<svg') || textHead.includes('<?xml');
      case '.mp4':
        return buf.subarray(4, 8).toString('ascii') === 'ftyp';
      case '.webm':
        return hex.startsWith('1a45dfa3');
      default:
        return false;
    }
  } catch {
    return false;
  }
}

export function verifySameOriginCsrf(req: Request, res: Response, next: NextFunction): void {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method.toUpperCase())) {
    next();
    return;
  }
  const origin = req.headers.origin;
  if (!origin) {
    next();
    return;
  }
  const forwardedHost = (req.headers['x-forwarded-host'] as string | undefined)?.split(',')[0]?.trim();
  const host = forwardedHost || req.headers.host || '';
  try {
    const originHost = new URL(origin).host;
    if (host && originHost !== host) {
      res.status(403).json({ error: 'Cross-origin mutation rejected by CSRF protection.' });
      return;
    }
  } catch {
    res.status(403).json({ error: 'Invalid request origin.' });
    return;
  }
  next();
}
