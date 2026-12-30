import nodemailer from "nodemailer"

const configured = () => !!(process.env.SMTP_USER && process.env.SMTP_PASS)

/** In development without SMTP settings, mail is printed to the server console instead. */
export const canSendMail = () => configured() || process.env.NODE_ENV !== "production"

export async function sendMail(to: string, subject: string, text: string) {
  if (!configured()) {
    if (process.env.NODE_ENV !== "production") console.log(`[mail to ${to}] ${subject}\n${text}`)
    return
  }
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  })
  await transport.sendMail({ from: `"TEC Inventory" <${process.env.SMTP_USER}>`, to, subject, text })
}
