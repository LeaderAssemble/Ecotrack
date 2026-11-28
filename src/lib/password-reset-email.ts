import nodemailer from "nodemailer";

function getProvider() {
  return (
    process.env.EMAIL_PROVIDER ??
    (process.env.NODE_ENV === "production" ? "smtp" : "console")
  );
}

export function assertPasswordResetEmailConfigured() {
  const provider = getProvider();
  if (provider === "console" && process.env.NODE_ENV !== "production") return;
  if (provider !== "smtp") {
    throw new Error(`Unsupported or unsafe EMAIL_PROVIDER: ${provider}`);
  }

  const host = process.env.SMTP_HOST?.trim();
  const from = process.env.SMTP_FROM?.trim();
  const port = Number(process.env.SMTP_PORT ?? 587);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !from || !Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("SMTP_HOST, SMTP_FROM, and a valid SMTP_PORT are required");
  }
  if (Boolean(user) !== Boolean(pass)) {
    throw new Error("SMTP_USER and SMTP_PASS must be configured together");
  }
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export async function sendPasswordResetEmail(email: string, resetUrl: string) {
  assertPasswordResetEmailConfigured();
  const provider = getProvider();

  if (provider === "console") {
    console.info(`Password reset link for ${email}: ${resetUrl}`);
    return resetUrl;
  }

  const host = process.env.SMTP_HOST?.trim();
  const from = process.env.SMTP_FROM?.trim();
  const port = Number(process.env.SMTP_PORT ?? 587);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!host || !from) throw new Error("SMTP configuration is incomplete");

  const transport = nodemailer.createTransport({
    host,
    port,
    secure: process.env.SMTP_SECURE === "true" || port === 465,
    ...(user && pass ? { auth: { user, pass } } : {}),
  });
  const safeUrl = escapeHtml(resetUrl);

  await transport.sendMail({
    from,
    to: email,
    subject: "Reset your EcoTrack password",
    text: `Use this link to reset your EcoTrack password. It expires in 60 minutes:\n\n${resetUrl}`,
    html: `<p>Use this link to reset your EcoTrack password. It expires in 60 minutes.</p><p><a href="${safeUrl}">Reset password</a></p>`,
  });

  return null;
}
