import { Resend } from 'resend';

const getResend = () => {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.warn("RESEND_API_KEY is missing. Emails will not be sent.");
    return null;
  }
  return new Resend(apiKey);
};

const domain = process.env.NEXTAUTH_URL || "http://localhost:3000";

export const sendVerificationEmail = async (email: string, token: string) => {
  const resend = getResend();
  if (!resend) return;

  const confirmLink = `${domain}/api/auth/verify?token=${token}`;

  try {
    await resend.emails.send({
      from: 'onboarding@resend.dev',
      to: email,
      subject: 'Verifica tu cuenta de XPENSE',
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 20px;">
          <h1 style="color: #2563eb; font-size: 24px; font-weight: 800; text-align: center;">XPENSE</h1>
          <p style="color: #64748b; font-size: 16px; text-align: center;">¡Gracias por unirte a XPENSE! Para comenzar a gestionar tus gastos, por favor verifica tu cuenta haciendo clic en el botón de abajo.</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${confirmLink}" style="background-color: #2563eb; color: white; padding: 15px 30px; text-decoration: none; border-radius: 12px; font-weight: 700;">Verificar Cuenta</a>
          </div>
          <p style="color: #94a3b8; font-size: 12px; text-align: center;">Si no creaste esta cuenta, puedes ignorar este correo.</p>
        </div>
      `
    });
  } catch (error) {
    console.error("Failed to send verification email:", error);
  }
};

export const sendPasswordResetEmail = async (email: string, token: string) => {
  const resend = getResend();
  if (!resend) return;

  const resetLink = `${domain}/reset-password?token=${token}`;

  try {
    await resend.emails.send({
      from: 'onboarding@resend.dev',
      to: email,
      subject: 'Restablece tu contraseña de XPENSE',
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 20px;">
          <h1 style="color: #2563eb; font-size: 24px; font-weight: 800; text-align: center;">XPENSE</h1>
          <p style="color: #64748b; font-size: 16px; text-align: center;">Recibimos una solicitud para restablecer tu contraseña. Haz clic en el botón de abajo para continuar.</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${resetLink}" style="background-color: #2563eb; color: white; padding: 15px 30px; text-decoration: none; border-radius: 12px; font-weight: 700;">Restablecer Contraseña</a>
          </div>
          <p style="color: #94a3b8; font-size: 12px; text-align: center;">Si no solicitaste este cambio, puedes ignorar este correo. El enlace expirará en 1 hora.</p>
        </div>
      `
    });
  } catch (error) {
    console.error("Failed to send password reset email:", error);
  }
};
