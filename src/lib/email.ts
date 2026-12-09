import nodemailer from "nodemailer";

interface ConfirmationEmailParams {
  to: string;
  participantName: string;
  eventName: string;
  eventDate: string;
  eventTime: string;
  venue: string;
  ticketName: string;
  regCode: string;
  ticketUrl: string;
}

export async function sendRegistrationConfirmationEmail(
  params: ConfirmationEmailParams
): Promise<boolean> {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    console.info(
      `[Email skipped - SMTP not configured] Registration ${params.regCode} for ${params.to}`
    );
    return false;
  }

  try {
    const transporter = nodemailer.createTransport({
      host,
      port: Number(process.env.SMTP_PORT || 587),
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: { user, pass },
    });

    await transporter.sendMail({
      from: process.env.EMAIL_FROM || "EventHub <noreply@eventhub.local>",
      to: params.to,
      subject: `Registration Confirmed: ${params.eventName} (${params.regCode})`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #0f172a;">
          <h2 style="color: #4f46e5;">You're registered for ${params.eventName}!</h2>
          <p>Hi ${params.participantName || "there"},</p>
          <p>Your registration is confirmed. Here are your ticket details:</p>
          <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px; margin: 16px 0;">
            <p style="margin: 4px 0;"><strong>Registration ID:</strong> <code>${params.regCode}</code></p>
            <p style="margin: 4px 0;"><strong>Ticket Category:</strong> ${params.ticketName}</p>
            <p style="margin: 4px 0;"><strong>Date & Time:</strong> ${params.eventDate} · ${params.eventTime}</p>
            <p style="margin: 4px 0;"><strong>Location:</strong> ${params.venue}</p>
          </div>
          <p>
            <a href="${params.ticketUrl}" style="display: inline-block; background: #4f46e5; color: #ffffff; text-decoration: none; padding: 10px 18px; border-radius: 8px; font-weight: bold;">
              View Your Ticket & QR Code
            </a>
          </p>
        </div>
      `,
    });

    return true;
  } catch (err) {
    console.error("Failed to send confirmation email:", err);
    return false;
  }
}
