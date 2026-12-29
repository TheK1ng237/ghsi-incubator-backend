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

  async sendPasswordResetEmail(email: string, resetUrl: string): Promise<void> {
    const text = [
      'Réinitialisation du mot de passe GSHI',
      '',
      'Cliquez sur le lien suivant pour choisir un nouveau mot de passe :',
      resetUrl,
      '',
      'Ce lien expire dans 30 minutes.',
      'Si vous n’avez pas demandé cette modification, ignorez cet e-mail.',
    ].join('\n');

    await this.transporter.sendMail({
      from: config.emailFrom,
      to: email,
      subject: '[GSHI] Réinitialisation de votre mot de passe',
      text,
      html: `
        <h2>Réinitialisation de votre mot de passe</h2>
        <p>Cliquez sur le bouton ci-dessous pour choisir un nouveau mot de passe.</p>
        <p><a href="${resetUrl}" style="display:inline-block;padding:12px 18px;background:#174b35;color:#fff;text-decoration:none;border-radius:6px">Réinitialiser mon mot de passe</a></p>
        <p>Ce lien expire dans 30 minutes.</p>
        <p>Si vous n’avez pas demandé cette modification, ignorez cet e-mail.</p>
      `,
    });
  }
}

export const emailService = new EmailService();
