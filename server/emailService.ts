import crypto from 'crypto';
import nodemailer from 'nodemailer';
import { EmailLogRecord, loadDb, saveDb } from './storage.ts';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildBrandedEmailHtml(title: string, bodyParagraphs: string[], footerNote: string): string {
  const db = loadDb();
  const s = db.settings;
  const bodyHtml = bodyParagraphs
    .map((p) => `<p style="margin:0 0 12px;color:#293858;font-size:14px;line-height:1.6;">${escapeHtml(p)}</p>`)
    .join('');

  return `<!doctype html>
<html>
<body style="margin:0;padding:24px;background:#F3F5F8;font-family:Arial,sans-serif;">
  <div style="max-width:600px;margin:0 auto;background:#FFFFFF;border:1px solid #E2E8F0;border-radius:10px;overflow:hidden;">
    <div style="background:#293858;color:#FFFFFF;padding:20px 24px;">
      <div style="font-size:18px;font-weight:700;">${escapeHtml(s.brandName)}</div>
      <div style="font-size:12px;color:#CBD5E1;margin-top:4px;">${escapeHtml(s.tagline)}</div>
    </div>
    <div style="padding:24px;">
      <h2 style="margin:0 0 16px;color:#293858;font-size:18px;">${escapeHtml(title)}</h2>
      ${bodyHtml}
      <div style="margin-top:20px;padding-top:16px;border-top:1px solid #E2E8F0;font-size:12px;color:#475569;">
        <div><strong>${escapeHtml(s.companyName)}</strong></div>
        <div>Phone: ${escapeHtml(s.phone)} | WhatsApp: ${escapeHtml(s.whatsapp)} | Email: ${escapeHtml(s.email)}</div>
        <div>Address: ${escapeHtml(s.addressText)}</div>
        <div style="margin-top:8px;color:#64748B;">${escapeHtml(footerNote)}</div>
      </div>
    </div>
  </div>
</body>
</html>`;
}

export async function dispatchTransactionalEmail(input: {
  recipient: string;
  subject: string;
  templateType: string;
  title: string;
  paragraphs: string[];
  footerNote?: string;
}): Promise<EmailLogRecord> {
  const db = loadDb();
  const htmlBody = buildBrandedEmailHtml(
    input.title,
    input.paragraphs,
    input.footerNote || db.settings.emailTemplates.orderConfirmationNote
  );

  const smtpHost = process.env.SMTP_HOST?.trim();
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  const smtpPort = Number(process.env.SMTP_PORT || 587);
  const smtpFrom = process.env.SMTP_FROM?.trim() || `${db.settings.brandName} <${db.settings.email}>`;

  let status: EmailLogRecord['status'] = 'logged_no_smtp';
  let detail = 'Saved in email log (SMTP server is not configured in environment variables).';

  if (smtpHost && smtpUser && smtpPass) {
    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: { user: smtpUser, pass: smtpPass },
      });
      const info = await transporter.sendMail({
        from: smtpFrom,
        to: input.recipient,
        subject: input.subject,
        html: htmlBody,
      });
      status = 'sent';
      detail = `Delivered via SMTP (${info.messageId})`;
    } catch (err) {
      status = 'failed';
      detail = err instanceof Error ? err.message : 'SMTP delivery failed.';
    }
  }

  const log: EmailLogRecord = {
    id: `eml_${crypto.randomUUID().slice(0, 10)}`,
    recipient: input.recipient,
    subject: input.subject,
    templateType: input.templateType,
    status,
    detail,
    htmlBody,
    createdAt: new Date().toISOString(),
  };

  db.emailLogs.unshift(log);
  if (db.emailLogs.length > 400) {
    db.emailLogs = db.emailLogs.slice(0, 400);
  }
  saveDb(db);
  return log;
}
