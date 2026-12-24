import "server-only";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import nodemailer from "nodemailer";
import { DATA_DIR } from "./db";

/** True when no SMTP is configured, so mail goes to ./data/outbox and (outside production) links are returned to the browser for local testing. */
export const devMail = () => !process.env.SMTP_URL;
export const showDevLinks = () => devMail() && process.env.NODE_ENV !== "production";
export const appUrl = (req?: Request) => process.env.APP_URL ?? (req ? new URL(req.url).origin : "http://localhost:3000");

export async function sendMail(to: string, subject: string, text: string) {
  if (!process.env.SMTP_URL) {
    const dir = path.join(DATA_DIR, "outbox"); mkdirSync(dir, { recursive: true });
    writeFileSync(path.join(dir, `${Date.now()}-${to.replace(/[^a-z0-9@.]/gi, "_")}.txt`), `To: ${to}\nSubject: ${subject}\n\n${text}\n`);
    return;
  }
  await nodemailer.createTransport(process.env.SMTP_URL).sendMail({ from: process.env.MAIL_FROM ?? "Fixly <no-reply@localhost>", to, subject, text });
}
