const nodemailer = require('nodemailer');
const config = require('../config');
const { EmailLog } = require('../models');
const { getPlatformName, getSmtpFromAddress } = require('./settingsService');

let transporter = null;

const getTransporter = () => {
  if (transporter) return transporter;
  if (config.smtp.user && config.smtp.pass) {
    transporter = nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.secure,
      auth: { user: config.smtp.user, pass: config.smtp.pass },
    });
  } else {
    transporter = nodemailer.createTransport({
      jsonTransport: true,
    });
  }
  return transporter;
};

const sendEmail = async ({ to, subject, html, templateName = 'generic', sentBy = null, metadata = {} }) => {
  const logEntry = await EmailLog.create({
    recipient_email: to,
    subject,
    template_name: templateName,
    status: 'queued',
    sent_by: sentBy,
    metadata,
  });

  try {
    const mailTransport = getTransporter();
    const fromAddress = await getSmtpFromAddress();
    const info = await mailTransport.sendMail({
      from: fromAddress,
      to,
      subject,
      html,
    });

    await logEntry.update({
      status: 'sent',
      sent_at: new Date(),
      metadata: { ...metadata, messageId: info.messageId || 'json-transport' },
    });

    return { ok: true, messageId: info.messageId, logId: logEntry.id };
  } catch (err) {
    console.error(`[EMAIL FAILED] To: ${to} | Error: ${err.message}`);
    await logEntry.update({
      status: 'failed',
      error_message: err.message,
    });
    return { ok: false, error: err.message, logId: logEntry.id };
  }
};

const sendCandidateInvitationEmail = async ({
  candidateName,
  candidateEmail,
  registrationUrl,
  inviterName,
  expiresAt,
  sentBy,
}) => {
  const appName = await getPlatformName();
  const subject = `You're invited to complete your candidate profile on ${appName}`;
  const html = `
    <div style="font-family: Inter, Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #1e293b;">
      <div style="background: #0f172a; color: #fff; padding: 24px 28px; border-radius: 10px 10px 0 0;">
        <h2 style="margin: 0; font-size: 20px;">${appName}</h2>
        <p style="margin: 6px 0 0; color: #94a3b8; font-size: 13px;">Candidate Onboarding Invitation</p>
      </div>
      <div style="padding: 28px; border: 1px solid #e2e8f0; border-top: 0; border-radius: 0 0 10px 10px;">
        <p>Hello <strong>${candidateName}</strong>,</p>
        <p><strong>${inviterName}</strong> has invited you to create your candidate profile and login credentials on ${appName}.</p>
        <p style="margin: 24px 0;">
          <a href="${registrationUrl}" style="background: #4f46e5; color: #fff; padding: 12px 22px; text-decoration: none; border-radius: 8px; font-weight: 600; display: inline-block;">
            Complete Your Registration
          </a>
        </p>
        <p style="font-size: 13px; color: #64748b;">Or copy this link into your browser:<br/><a href="${registrationUrl}">${registrationUrl}</a></p>
        <p style="font-size: 12px; color: #94a3b8; margin-top: 24px;">This invitation expires on ${new Date(expiresAt).toUTCString()}. Do not share this link.</p>
      </div>
    </div>
  `;
  return sendEmail({
    to: candidateEmail,
    subject,
    html,
    templateName: 'candidate_invitation',
    sentBy,
    metadata: { candidateName, registrationUrl },
  });
};

const sendPasswordResetEmail = async ({ to, fullName, resetUrl }) => {
  const appName = await getPlatformName();
  const subject = `Reset your ${appName} password`;
  const html = `
    <div style="font-family: Inter, Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #1e293b;">
      <h2>Password Reset Request</h2>
      <p>Hello ${fullName},</p>
      <p>We received a request to reset your password. Click below to set a new password:</p>
      <p style="margin: 22px 0;">
        <a href="${resetUrl}" style="background: #4f46e5; color: #fff; padding: 12px 20px; text-decoration: none; border-radius: 8px; font-weight: 600;">Reset Password</a>
      </p>
      <p style="font-size: 12px; color: #64748b;">This link expires in ${config.passwordResetExpiryMinutes} minutes.</p>
    </div>
  `;
  return sendEmail({ to, subject, html, templateName: 'password_reset' });
};

module.exports = {
  sendEmail,
  sendCandidateInvitationEmail,
  sendPasswordResetEmail,
};
