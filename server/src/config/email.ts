import { Resend } from 'resend';
import env from '../config/env.js';

let resendClient: Resend | null = null;

// Initialize Resend client if API key is available
if (env.RESEND_API_KEY) {
  resendClient = new Resend(env.RESEND_API_KEY);
  console.log('✅ Resend email service initialized');
} else {
  console.log('⚠️  Resend not configured - emails will log to console');
}

export interface EmailOptions {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
  from?: string;
}

export async function sendEmail(options: EmailOptions): Promise<{ success: boolean; messageId?: string; error?: string }> {
  const from = options.from || `${env.FROM_NAME} <${env.FROM_EMAIL}>`;

  // If Resend is configured, use it
  if (resendClient && env.NODE_ENV === 'production') {
    try {
      const result = await resendClient.emails.send({
        from,
        to: Array.isArray(options.to) ? options.to : [options.to],
        subject: options.subject,
        html: options.html,
        text: options.text,
      });

      return {
        success: true,
        messageId: result.data?.id,
      };
    } catch (error: any) {
      console.error('❌ Resend email error:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  // Development mode: log to console
  console.log('\n📧 Email (Development Mode):');
  console.log('   From:', from);
  console.log('   To:', Array.isArray(options.to) ? options.to.join(', ') : options.to);
  console.log('   Subject:', options.subject);
  console.log('   Preview:', options.text?.substring(0, 200) || options.html.substring(0, 200).replace(/<[^>]*>/g, ''));
  console.log('   ---\n');

  return { success: true, messageId: 'dev-mode' };
}

export { resendClient };
