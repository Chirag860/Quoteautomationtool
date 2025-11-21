import sgMail from '@sendgrid/mail';
import logger from '../utils/logger';
import { query } from '../config/database';

// Initialize SendGrid
const SENDGRID_API_KEY = process.env.SENDGRID_API_KEY || '';
const FROM_EMAIL = process.env.FROM_EMAIL || 'noreply@example.com';
const FROM_NAME = process.env.FROM_NAME || 'Quote Automation System';

if (SENDGRID_API_KEY) {
    sgMail.setApiKey(SENDGRID_API_KEY);
}

interface EmailOptions {
    to: string;
    subject: string;
    html: string;
    text?: string;
    attachments?: Array<{
        content: string;
        filename: string;
        type: string;
        disposition: string;
    }>;
}

/**
 * Send email using SendGrid
 */
export const sendEmail = async (options: EmailOptions): Promise<boolean> => {
    try {
        if (!SENDGRID_API_KEY) {
            logger.warn('SendGrid API key not configured, email not sent');
            return false;
        }

        const msg = {
            to: options.to,
            from: {
                email: FROM_EMAIL,
                name: FROM_NAME,
            },
            subject: options.subject,
            text: options.text || '',
            html: options.html,
            attachments: options.attachments,
        };

        await sgMail.send(msg);
        logger.info('Email sent successfully', { to: options.to, subject: options.subject });
        return true;
    } catch (error: any) {
        logger.error('Email sending failed', error);
        throw error;
    }
};

/**
 * Send quote email to client
 */
export const sendQuoteEmail = async (
    quoteId: string,
    recipientEmail: string,
    pdfBuffer?: Buffer
): Promise<void> => {
    try {
        // Get quote details
        const quoteResult = await query(
            `SELECT q.*, o.name as org_name, o.email as org_email
       FROM quotes q
       LEFT JOIN organizations o ON q.organization_id = o.id
       WHERE q.id = $1`,
            [quoteId]
        );

        if (quoteResult.rows.length === 0) {
            throw new Error('Quote not found');
        }

        const quote = quoteResult.rows[0];

        // Prepare email content
        const subject = `Quote ${quote.quote_number} from ${quote.org_name}`;
        const html = generateQuoteEmailHTML(quote);
        const text = generateQuoteEmailText(quote);

        const emailOptions: EmailOptions = {
            to: recipientEmail,
            subject,
            html,
            text,
        };

        // Attach PDF if provided
        if (pdfBuffer) {
            emailOptions.attachments = [
                {
                    content: pdfBuffer.toString('base64'),
                    filename: `quote-${quote.quote_number}.pdf`,
                    type: 'application/pdf',
                    disposition: 'attachment',
                },
            ];
        }

        // Send email
        await sendEmail(emailOptions);

        // Log email sent
        await query(
            `INSERT INTO email_logs (quote_id, recipient_email, subject, status)
       VALUES ($1, $2, $3, $4)`,
            [quoteId, recipientEmail, subject, 'sent']
        );

        // Update quote status to 'sent' if it was 'draft'
        await query(
            `UPDATE quotes 
       SET status = CASE WHEN status = 'draft' THEN 'sent' ELSE status END,
           sent_at = CURRENT_TIMESTAMP
       WHERE id = $1`,
            [quoteId]
        );
    } catch (error) {
        logger.error('Send quote email failed', error);

        // Log failed email
        await query(
            `INSERT INTO email_logs (quote_id, recipient_email, status, error_message)
       VALUES ($1, $2, $3, $4)`,
            [quoteId, recipientEmail, 'failed', (error as Error).message]
        );

        throw error;
    }
};

/**
 * Generate HTML email content for quote
 */
function generateQuoteEmailHTML(quote: any): string {
    return `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background-color: #3B82F6; color: white; padding: 20px; text-align: center; }
        .content { background-color: #f9fafb; padding: 30px; }
        .quote-details { background-color: white; padding: 20px; border-radius: 8px; margin: 20px 0; }
        .detail-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #e5e7eb; }
        .detail-label { font-weight: bold; color: #6b7280; }
        .detail-value { color: #111827; }
        .total { font-size: 1.5em; font-weight: bold; color: #3B82F6; }
        .footer { text-align: center; padding: 20px; color: #6b7280; font-size: 0.9em; }
        .button { display: inline-block; background-color: #3B82F6; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 10px 0; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Quote ${quote.quote_number}</h1>
        </div>
        <div class="content">
          <p>Dear ${quote.client_name},</p>
          <p>Thank you for your interest! Please find your quote details below:</p>
          
          <div class="quote-details">
            <div class="detail-row">
              <span class="detail-label">Quote Number:</span>
              <span class="detail-value">${quote.quote_number}</span>
            </div>
            <div class="detail-row">
              <span class="detail-label">Date:</span>
              <span class="detail-value">${new Date(quote.created_at).toLocaleDateString()}</span>
            </div>
            ${quote.valid_until ? `
            <div class="detail-row">
              <span class="detail-label">Valid Until:</span>
              <span class="detail-value">${new Date(quote.valid_until).toLocaleDateString()}</span>
            </div>
            ` : ''}
            <div class="detail-row">
              <span class="detail-label">Subtotal:</span>
              <span class="detail-value">$${Number(quote.subtotal).toFixed(2)}</span>
            </div>
            <div class="detail-row">
              <span class="detail-label">Tax (${quote.tax_rate}%):</span>
              <span class="detail-value">$${Number(quote.tax_amount).toFixed(2)}</span>
            </div>
            <div class="detail-row">
              <span class="detail-label">Shipping:</span>
              <span class="detail-value">$${Number(quote.shipping_cost).toFixed(2)}</span>
            </div>
            <div class="detail-row" style="border-bottom: none; margin-top: 10px;">
              <span class="detail-label">Total Amount:</span>
              <span class="total">$${Number(quote.total_amount).toFixed(2)}</span>
            </div>
          </div>

          ${quote.notes ? `<p><strong>Notes:</strong><br>${quote.notes}</p>` : ''}

          <p>Please review the attached PDF for complete details.</p>
          
          <p>If you have any questions, please don't hesitate to contact us.</p>
          
          <p>Best regards,<br>${quote.org_name}</p>
        </div>
        <div class="footer">
          <p>This is an automated message from ${quote.org_name}</p>
          ${quote.org_email ? `<p>Contact: ${quote.org_email}</p>` : ''}
        </div>
      </div>
    </body>
    </html>
  `;
}

/**
 * Generate plain text email content for quote
 */
function generateQuoteEmailText(quote: any): string {
    return `
Quote ${quote.quote_number}

Dear ${quote.client_name},

Thank you for your interest! Please find your quote details below:

Quote Number: ${quote.quote_number}
Date: ${new Date(quote.created_at).toLocaleDateString()}
${quote.valid_until ? `Valid Until: ${new Date(quote.valid_until).toLocaleDateString()}\n` : ''}
Subtotal: $${Number(quote.subtotal).toFixed(2)}
Tax (${quote.tax_rate}%): $${Number(quote.tax_amount).toFixed(2)}
Shipping: $${Number(quote.shipping_cost).toFixed(2)}
Total Amount: $${Number(quote.total_amount).toFixed(2)}

${quote.notes ? `Notes: ${quote.notes}\n\n` : ''}
Please review the attached PDF for complete details.

If you have any questions, please don't hesitate to contact us.

Best regards,
${quote.org_name}
${quote.org_email ? `Contact: ${quote.org_email}` : ''}
  `.trim();
}
