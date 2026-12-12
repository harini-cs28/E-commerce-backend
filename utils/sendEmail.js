const nodemailer = require("nodemailer");

const sendEmail = async ({ to, subject, html }) => {
  const host = process.env.SMTP_HOST;
  const port = parseInt(process.env.SMTP_PORT) || 587;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const from = process.env.SMTP_FROM || `"UrbanStyle" <noreply@urbanstyle.com>`;

  if (!host || !user || !pass) {
    console.warn("SMTP not configured. Email would be sent to:", to);
    console.warn("Subject:", subject);
    console.warn("Content:", html);
    return { success: true, preview: true };
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });

  const info = await transporter.sendMail({
    from,
    to,
    subject,
    html,
  });

  console.log("Email sent:", info.messageId);
  return info;
};

module.exports = sendEmail;