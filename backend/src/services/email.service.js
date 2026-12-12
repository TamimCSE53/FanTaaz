// src/services/email.service.js
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { ORDER_STATUS } from '../constants/orderStatus.js';
import { OTP_PURPOSES } from '../constants/otp.js';
import { getMailer, isMailerConfigured } from '../config/mailer.js';
import { ApiError } from '../utils/ApiError.js';

const PURPOSE_COPY = {
  [OTP_PURPOSES.SIGNUP]: {
    subject: 'Verify your Wasir Tech account',
    action: 'finish creating your account',
  },
  [OTP_PURPOSES.LOGIN]: {
    subject: 'Your Wasir Tech login code',
    action: 'finish signing in',
  },
  [OTP_PURPOSES.FORGOT_PASSWORD]: {
    subject: 'Reset your Wasir Tech password',
    action: 'reset your password',
  },
  [OTP_PURPOSES.ADMIN_LOGIN]: {
    subject: 'Wasir Tech Admin Portal verification code',
    action: 'sign in to the Admin Portal',
  },
};

const ORDER_STATUS_COPY = {
  [ORDER_STATUS.PROCESSING]: {
    subject: (num) => `Order ${num} Placed — Wasir Tech`,
    heading: 'Order Confirmed',
    message: (num) =>
      `Thank you for shopping with Wasir Tech! Your order ${num} has been placed and is currently being processed.`,
  },
  [ORDER_STATUS.SHIPPED]: {
    subject: (num) => `Order ${num} Shipped — Wasir Tech`,
    heading: 'Your Order Is On The Way',
    message: (num) =>
      `Good news! Your order ${num} has been shipped and is on its way to your delivery address.`,
  },
  [ORDER_STATUS.DELIVERED]: {
    subject: (num) => `Order ${num} Delivered — Wasir Tech`,
    heading: 'Order Delivered',
    message: (num) =>
      `Your order ${num} has been delivered. Thank you for choosing Wasir Tech!`,
  },
  [ORDER_STATUS.CANCELLED]: {
    subject: (num) => `Order ${num} Cancelled — Wasir Tech`,
    heading: 'Order Cancelled',
    message: (num) =>
      `Your order ${num} has been cancelled. If you have any questions, contact Wasir Tech support.`,
  },
};

const formatBdt = (n) => `৳${(Number(n) || 0).toLocaleString('en-BD')}`;

const escapeHtml = (str = '') =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const formatItemsText = (items = []) =>
  items
    .map(
      (i) =>
        `- ${i.title} × ${i.qty} (${formatBdt(i.unitPrice)} each) = ${formatBdt(i.unitPrice * i.qty)}`
    )
    .join('\n');

const formatItemsHtml = (items = []) => {
  if (!items.length) return '';
  const rows = items
    .map(
      (i) => `
        <tr>
          <td style="padding:8px 0;border-bottom:1px solid #e2e8f0;">${escapeHtml(i.title)}</td>
          <td style="padding:8px 8px;border-bottom:1px solid #e2e8f0;text-align:center;">${i.qty}</td>
          <td style="padding:8px 0;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:600;">${formatBdt(i.unitPrice * i.qty)}</td>
        </tr>`
    )
    .join('');

  return `
    <table style="width:100%;border-collapse:collapse;margin-top:14px;font-size:13px;">
      <thead>
        <tr style="color:#475569;text-align:left;border-bottom:1px solid #cbd5e1;">
          <th style="padding:6px 0;">Product</th>
          <th style="padding:6px 8px;text-align:center;">Qty</th>
          <th style="padding:6px 0;text-align:right;">Amount</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `;
};

const parseSender = (mailFrom) => {
  const match = String(mailFrom || '').match(/^"?([^"<]+)"?\s*<([^>]+)>$/);
  if (match) {
    return { name: match[1].trim(), email: match[2].trim() };
  }
  return { name: 'Wasir Tech', email: String(mailFrom || '').trim() };
};

const sendViaBrevo = async ({ to, subject, text, html }) => {
  const sender = parseSender(env.MAIL_FROM);
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'api-key': env.BREVO_API_KEY,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      sender,
      to: [{ email: to }],
      subject,
      textContent: text,
      htmlContent: html,
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Brevo API error (${res.status}): ${body}`);
  }
};

const sendViaResend = async ({ to, subject, text, html }) => {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: env.MAIL_FROM,
      to: [to],
      subject,
      text,
      html,
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Resend API error (${res.status}): ${body}`);
  }
};

const deliverEmail = async ({ to, subject, text, html }) => {
  if (env.BREVO_API_KEY) {
    await sendViaBrevo({ to, subject, text, html });
  } else if (env.RESEND_API_KEY) {
    await sendViaResend({ to, subject, text, html });
  } else {
    const transporter = getMailer();
    await transporter.sendMail({ from: env.MAIL_FROM, to, subject, text, html });
  }
};

export const sendOtpEmail = async ({ to, code, purpose }) => {
  const copy = PURPOSE_COPY[purpose] ?? {
    subject: 'Your Wasir Tech verification code',
    action: 'verify your request',
  };

  const text = `Your Wasir Tech verification code is ${code}. Enter this code to ${copy.action}. It expires in 10 minutes.`;
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#0f172a;">
      <h2 style="margin:0 0 12px;">Wasir Tech</h2>
      <p style="margin:0 0 16px;">Use the verification code below to ${copy.action}:</p>
      <div style="font-size:28px;font-weight:700;letter-spacing:6px;padding:14px 18px;background:#f1f5f9;border-radius:10px;display:inline-block;">
        ${code}
      </div>
      <p style="margin:16px 0 0;font-size:13px;color:#475569;">This code expires in 10 minutes. If you did not request it, you can ignore this email.</p>
    </div>
  `;

  if (!isMailerConfigured() || env.NODE_ENV === 'test') {
    if (env.isProduction) {
      throw ApiError.unavailable('Email delivery is not configured.');
    }
    console.info(`[DEV EMAIL -> ${to}] ${copy.subject} | Code: ${code}`);
    return { sent: false, devCode: env.isDevelopment ? code : undefined };
  }

  try {
    await deliverEmail({ to, subject: copy.subject, text, html });
  } catch (err) {
    logger.error({ err, to, purpose }, 'Failed to send OTP email');
    throw ApiError.unavailable('Unable to send verification email right now. Please try again.');
  }

  return { sent: true };
};

export const sendOrderStatusEmail = async ({
  to,
  customerName,
  orderNumber,
  status,
  total,
  subtotal,
  shipping,
  paymentStatus,
  items = [],
}) => {
  const copy = ORDER_STATUS_COPY[status];
  if (!copy || !to) return { sent: false };

  const subject = copy.subject(orderNumber);
  const greeting = customerName ? `Hi ${customerName},` : 'Hello,';
  const bodyText = copy.message(orderNumber);
  const itemsText = items.length ? `\n\nItems:\n${formatItemsText(items)}` : '';
  const text = `${greeting}\n\n${bodyText}${itemsText}\n\nSubtotal: ${formatBdt(subtotal ?? total)}\nShipping: ${formatBdt(shipping ?? 0)}\nTotal: ${formatBdt(total)}\nPayment Status: ${paymentStatus || 'pending'}\n\n— Wasir Tech`;

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:540px;margin:0 auto;padding:24px;color:#0f172a;">
      <h2 style="margin:0 0 8px;color:#1d4ed8;">Wasir Tech</h2>
      <h3 style="margin:0 0 12px;">${copy.heading}</h3>
      <p style="margin:0 0 12px;">${escapeHtml(greeting)}</p>
      <p style="margin:0 0 16px;line-height:1.5;">${escapeHtml(bodyText)}</p>
      <div style="padding:14px 16px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;font-size:14px;">
        <strong>Order ID:</strong> ${escapeHtml(orderNumber)}<br/>
        <strong>Order Status:</strong> <span style="text-transform:capitalize;">${escapeHtml(status)}</span><br/>
        <strong>Payment Status:</strong> <span style="text-transform:capitalize;">${escapeHtml(paymentStatus || 'pending')}</span>
        ${formatItemsHtml(items)}
        <div style="margin-top:12px;text-align:right;font-size:13px;color:#475569;">
          Subtotal: ${formatBdt(subtotal ?? total)}<br/>
          Shipping: ${shipping === 0 ? 'Free' : formatBdt(shipping)}<br/>
          <strong style="font-size:15px;color:#0f172a;">Total: ${formatBdt(total)}</strong>
        </div>
      </div>
    </div>
  `;

  if (!isMailerConfigured() || env.NODE_ENV === 'test') {
    console.info(`[DEV ORDER EMAIL -> ${to}] ${subject}`);
    return { sent: false };
  }

  await deliverEmail({ to, subject, text, html });
  return { sent: true };
};

export const sendAdminPaymentNotificationEmail = async ({ customer, order }) => {
  const adminEmail = env.ADMIN_EMAIL;
  if (!adminEmail || !order) return { sent: false };

  const paidAmount = order.paidAmount || order.total;
  const productNames = (order.items ?? []).map((i) => `${i.title} (×${i.qty})`).join(', ');
  const subject = `QR Payment Submitted (${formatBdt(paidAmount)}) — Order ${order.orderNumber} | Wasir Tech`;

  const text = [
    `New QR payment submitted for verification:`,
    ``,
    `Customer: ${customer?.name || order.shippingAddress?.fullName || 'Customer'} (${customer?.email || '—'})`,
    `Order ID: ${order.orderNumber}`,
    `Amount Paid Reported: ${formatBdt(paidAmount)} (Order Total: ${formatBdt(order.total)})`,
    order.paymentRef ? `Reference / Transaction ID: ${order.paymentRef}` : null,
    `Products: ${productNames}`,
    ``,
    `Itemized Details:`,
    formatItemsText(order.items),
    ``,
    `Delivery Address: ${order.shippingAddress?.fullName}, ${order.shippingAddress?.line1}, ${order.shippingAddress?.city} (${order.shippingAddress?.phone})`,
    ``,
    `Please check if payment was received and mark this order as Paid or Pending in the Admin Orders panel.`,
  ]
    .filter(Boolean)
    .join('\n');

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#0f172a;">
      <h2 style="margin:0 0 8px;color:#1d4ed8;">Wasir Tech — Payment Verification Needed</h2>
      <p style="margin:0 0 14px;line-height:1.5;">
        <strong>${escapeHtml(customer?.name || order.shippingAddress?.fullName || 'Customer')}</strong>
        (${escapeHtml(customer?.email || '—')}) reported a QR payment of
        <strong>${formatBdt(paidAmount)}</strong> for <strong>${escapeHtml(productNames)}</strong>.
      </p>
      <div style="padding:14px 16px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;font-size:14px;">
        <strong>Order ID:</strong> ${escapeHtml(order.orderNumber)}<br/>
        <strong>Reported Paid Amount:</strong> ${formatBdt(paidAmount)}<br/>
        <strong>Order Total:</strong> ${formatBdt(order.total)}<br/>
        ${order.paymentRef ? `<strong>Reference / Txn ID:</strong> ${escapeHtml(order.paymentRef)}<br/>` : ''}
        <strong>Current Payment Status:</strong> Pending (verify and mark Paid or Pending in Admin Orders)
        ${formatItemsHtml(order.items)}
        <p style="margin:12px 0 0;font-size:12px;color:#475569;">
          Ship to: ${escapeHtml(order.shippingAddress?.fullName)}, ${escapeHtml(order.shippingAddress?.line1)}, ${escapeHtml(order.shippingAddress?.city)} (${escapeHtml(order.shippingAddress?.phone)})
        </p>
      </div>
    </div>
  `;

  if (!isMailerConfigured() || env.NODE_ENV === 'test') {
    console.info(`[DEV ADMIN PAYMENT EMAIL -> ${adminEmail}] ${subject}`);
    return { sent: false };
  }

  await deliverEmail({ to: adminEmail, subject, text, html });
  return { sent: true };
};
