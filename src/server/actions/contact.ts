"use server";

import nodemailer from "nodemailer";
import type { z } from "zod";
import { getServerEnv } from "@/env";
import { getSiteSettings } from "@/lib/queries";
import { contactFormSchema } from "@/lib/validation";

export interface ContactActionResult {
  ok: boolean;
  error?: string;
  notConfigured?: boolean;
  mailtoUrl?: string;
}

export async function sendContactEmailAction(
  input: z.infer<typeof contactFormSchema>
): Promise<ContactActionResult> {
  const parsed = contactFormSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Please check your form details.",
    };
  }

  // Honeypot check for bots
  if (parsed.data.website && parsed.data.website.trim().length > 0) {
    return { ok: true };
  }

  const env = getServerEnv();
  const settings = await getSiteSettings();
  const recipient =
    settings.contactEmail?.trim() ||
    env.CONTACT_RECIPIENT_EMAIL?.trim() ||
    "photobygautham@gmail.com";

  const subjectLine = parsed.data.subject
    ? `[Portfolio] ${parsed.data.subject}`
    : `[Portfolio] Message from ${parsed.data.name}`;

  const textBody = [
    `Name: ${parsed.data.name}`,
    `Email: ${parsed.data.email}`,
    "",
    parsed.data.message,
  ].join("\n");

  // 1. Optional Resend free tier (no credit card required)
  if (env.RESEND_API_KEY) {
    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: `${settings.siteTitle} <onboarding@resend.dev>`,
          to: [recipient],
          reply_to: parsed.data.email,
          subject: subjectLine,
          text: textBody,
        }),
      });

      if (response.ok) {
        return { ok: true };
      }

      console.error("Resend contact error:", await response.text());
      return {
        ok: false,
        error: "Failed to send message. Please try emailing directly.",
      };
    } catch (error) {
      console.error("Resend contact error:", error);
      return {
        ok: false,
        error: "Failed to send message. Please try emailing directly.",
      };
    }
  }

  // 2. Gmail App Password / SMTP (free via user's Google account)
  const smtpUser = env.SMTP_USER?.trim() || recipient;
  const smtpPass = env.SMTP_PASS?.trim() || env.GMAIL_APP_PASSWORD?.trim();

  if (smtpPass) {
    try {
      const transporter = env.SMTP_HOST
        ? nodemailer.createTransport({
            host: env.SMTP_HOST,
            port: Number(env.SMTP_PORT || 587),
            secure: Number(env.SMTP_PORT) === 465,
            auth: { user: smtpUser, pass: smtpPass },
          })
        : nodemailer.createTransport({
            service: "gmail",
            auth: { user: smtpUser, pass: smtpPass },
          });

      await transporter.sendMail({
        from: `"${parsed.data.name.replace(/"/g, "")}" <${smtpUser}>`,
        to: recipient,
        replyTo: parsed.data.email,
        subject: subjectLine,
        text: textBody,
      });

      return { ok: true };
    } catch (error) {
      console.error("SMTP contact error:", error);
      return {
        ok: false,
        error: "Failed to deliver email via SMTP. Please try emailing directly.",
      };
    }
  }

  const mailtoParams = new URLSearchParams({
    subject: subjectLine,
    body: textBody,
  });

  return {
    ok: false,
    notConfigured: true,
    mailtoUrl: `mailto:${recipient}?${mailtoParams.toString()}`,
    error:
      "Server email delivery is not configured yet (set GMAIL_APP_PASSWORD or RESEND_API_KEY in .env). You can send directly via your email client below.",
  };
}
