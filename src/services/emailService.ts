import nodemailer from 'nodemailer';
import { config } from '@/config';

export interface ContactEmailData {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string | null;
  subject: string;
  message: string;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

export class EmailService {
  private readonly transporter = nodemailer.createTransport({
    host: config.smtpHost,
    port: config.smtpPort,
    secure: config.smtpSecure,
    auth: {
      user: config.smtpUser,
      pass: config.smtpPass,
    },
  });

  async sendContactNotification(contact: ContactEmailData): Promise<void> {
    if (!config.contactNotificationEmail) {
      throw new Error('CONTACT_NOTIFICATION_EMAIL is not configured');
    }

    const fullName = `${contact.firstName} ${contact.lastName}`;
    const phone = contact.phone ? `\nTéléphone : ${contact.phone}` : '';
    const text = [
      `Nouveau message depuis le formulaire GSHI`,
      '',
      `Nom : ${fullName}`,
      `Email : ${contact.email}${phone}`,
      `Sujet : ${contact.subject}`,
      '',
      contact.message,
    ].join('\n');

    const html = `
      <h2>Nouveau message depuis le formulaire GSHI</h2>
      <p><strong>Nom :</strong> ${escapeHtml(fullName)}</p>
      <p><strong>Email :</strong> ${escapeHtml(contact.email)}</p>
      ${contact.phone ? `<p><strong>Téléphone :</strong> ${escapeHtml(contact.phone)}</p>` : ''}
      <p><strong>Sujet :</strong> ${escapeHtml(contact.subject)}</p>
      <hr />
      <p>${escapeHtml(contact.message).replaceAll('\n', '<br />')}</p>
    `;

    await this.transporter.sendMail({
      from: config.emailFrom,
      to: config.contactNotificationEmail,
      replyTo: contact.email,
      subject: `[GSHI Contact] ${contact.subject}`,
      text,
      html,
    });
  }
}

export const emailService = new EmailService();
