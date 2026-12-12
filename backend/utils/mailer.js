const nodemailer = require('nodemailer');

const hasSmtpConfig = () =>
  Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

let cachedTransporter = null;

const getTransporter = () => {
  if (!hasSmtpConfig()) return null;
  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }
  return cachedTransporter;
};

const sendEmail = async ({ to, subject, html, text }) => {
  const transporter = getTransporter();
  const from = process.env.MAIL_FROM || 'CHRONOS Horology <concierge@chronoswatches.in>';

  if (!transporter) {
    if (process.env.NODE_ENV !== 'test') {
      console.log(`[MAILER PREVIEW] To: ${to} | Subject: ${subject}`);
    }
    return { delivered: true, mode: 'preview' };
  }

  const info = await transporter.sendMail({ from, to, subject, html, text });
  return { delivered: true, mode: 'smtp', messageId: info.messageId };
};

const wrapTemplate = (title, bodyHtml) => `
  <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #faf9f6; padding: 28px; border: 1px solid #e6e2d8; border-radius: 12px;">
    <div style="text-align: center; padding-bottom: 18px; border-bottom: 1px solid #e6e2d8;">
      <h1 style="margin: 0; letter-spacing: 4px; color: #b48a1e; font-size: 22px;">CHRONOS</h1>
      <p style="margin: 4px 0 0; font-size: 12px; color: #646b78; text-transform: uppercase;">Luxury Horology &amp; Fine Timepieces</p>
    </div>
    <div style="padding: 22px 0; color: #151821; line-height: 1.65;">
      <h2 style="margin-top: 0; font-size: 20px;">${title}</h2>
      ${bodyHtml}
    </div>
    <div style="border-top: 1px solid #e6e2d8; padding-top: 14px; font-size: 12px; color: #646b78; text-align: center;">
      CHRONOS Horology Pvt. Ltd. · College Road, Nadiad, Gujarat
    </div>
  </div>
`;

const sendVerificationEmail = async (user, verifyUrl) => {
  return sendEmail({
    to: user.email,
    subject: 'Verify your CHRONOS collector account',
    text: `Hello ${user.name}, verify your email by visiting: ${verifyUrl}`,
    html: wrapTemplate(
      'Verify Your Email Address',
      `<p>Hello <strong>${user.name}</strong>,</p>
       <p>Welcome to the CHRONOS Collector Circle. Please confirm your email address to activate account recovery and order alerts.</p>
       <p style="margin: 22px 0;"><a href="${verifyUrl}" style="background: #b48a1e; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: 600;">Verify Email Address</a></p>
       <p style="font-size: 12px; color: #646b78;">This link expires in 24 hours.</p>`
    ),
  });
};

const sendPasswordResetEmail = async (user, resetUrl) => {
  return sendEmail({
    to: user.email,
    subject: 'CHRONOS Password Reset Request',
    text: `Reset your CHRONOS password using this link (valid for 15 minutes): ${resetUrl}`,
    html: wrapTemplate(
      'Reset Your Password',
      `<p>Hello <strong>${user.name}</strong>,</p>
       <p>We received a request to reset your CHRONOS password. Click below to choose a new password:</p>
       <p style="margin: 22px 0;"><a href="${resetUrl}" style="background: #b48a1e; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: 600;">Reset Password</a></p>
       <p style="font-size: 12px; color: #646b78;">This link expires in 15 minutes. If you did not request this, you can safely ignore this message.</p>`
    ),
  });
};

const sendOrderConfirmationEmail = async (user, order) => {
  const itemsList = (order.orderItems || [])
    .map((it) => `<li>${it.name} × ${it.quantity} — ₹${Number(it.price * it.quantity).toLocaleString('en-IN')}</li>`)
    .join('');

  return sendEmail({
    to: user.email,
    subject: `Order Confirmed #${String(order._id).slice(0, 10).toUpperCase()}`,
    text: `Thank you ${user.name}! Your order #${order._id} for ₹${order.totalPrice} has been confirmed.`,
    html: wrapTemplate(
      'Order Confirmed',
      `<p>Hello <strong>${user.name}</strong>,</p>
       <p>Your timepiece order <strong>#${String(order._id).slice(0, 10).toUpperCase()}</strong> is confirmed and queued for 14-point horologist authentication.</p>
       <ul>${itemsList}</ul>
       <p><strong>Total:</strong> ₹${Number(order.totalPrice).toLocaleString('en-IN')} (${order.paymentMethod})</p>`
    ),
  });
};

const sendBackInStockEmail = async (email, product) => {
  return sendEmail({
    to: email,
    subject: `Back in Stock: ${product.name} — CHRONOS`,
    text: `${product.name} by ${product.brand} is back in stock (${product.countInStock} available).`,
    html: wrapTemplate(
      'Your Waitlisted Timepiece Has Arrived',
      `<p>Good news! <strong>${product.brand} — ${product.name}</strong> is back in stock at CHRONOS (${product.countInStock} piece(s) available).</p>
       <p><strong>Price:</strong> ₹${Number(product.price).toLocaleString('en-IN')}</p>`
    ),
  });
};

module.exports = {
  sendEmail,
  sendVerificationEmail,
  sendPasswordResetEmail,
  sendOrderConfirmationEmail,
  sendBackInStockEmail,
};
