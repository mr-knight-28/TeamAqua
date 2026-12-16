/**
 * Email Invite Service (EmailJS / Optional Backend Ready)
 * Uses VITE_EMAILJS_SERVICE_ID, VITE_EMAILJS_TEMPLATE_ID, VITE_EMAILJS_PUBLIC_KEY
 * or user-saved Settings -> EmailJS config. Falls back cleanly to demo mode when unset.
 */

export function getEmailConfig(settings) {
  const serviceId =
    settings?.emailConfig?.serviceId?.trim() ||
    import.meta.env.VITE_EMAILJS_SERVICE_ID ||
    '';
  const templateId =
    settings?.emailConfig?.templateId?.trim() ||
    import.meta.env.VITE_EMAILJS_TEMPLATE_ID ||
    '';
  const publicKey =
    settings?.emailConfig?.publicKey?.trim() ||
    import.meta.env.VITE_EMAILJS_PUBLIC_KEY ||
    '';

  return {
    serviceId,
    templateId,
    publicKey,
    isConfigured: Boolean(serviceId && templateId && publicKey),
  };
}

export async function sendWalletEmailInvite(
  { toEmail, toName, walletName, invitedBy, role, note },
  settings
) {
  const cfg = getEmailConfig(settings);

  if (!cfg.isConfigured) {
    return {
      sentRealEmail: false,
      deliveryStatus: 'demo_queued',
      message:
        'Invitation queued in Demo Mode. Add EmailJS keys in Settings (or .env) to send live emails.',
    };
  }

  const response = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      service_id: cfg.serviceId,
      template_id: cfg.templateId,
      user_id: cfg.publicKey,
      template_params: {
        to_email: toEmail,
        email: toEmail,
        user_email: toEmail,
        to_name: toName || toEmail.split('@')[0],
        from_name: invitedBy,
        reply_to: toEmail,
        wallet_name: walletName,
        invited_by: invitedBy,
        role,
        note: note || `Join my "${walletName}" wallet on MoneyAI.`,
        message: note || `You have been invited by ${invitedBy} to join "${walletName}" as ${role} on MoneyAI.`,
        app_name: 'MoneyAI (SmartWallet AI)',
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => 'Unknown email service error');
    throw new Error(`EmailJS failed (${response.status}): ${errText}`);
  }

  return {
    sentRealEmail: true,
    deliveryStatus: 'email_sent',
    message: `Email invite delivered to ${toEmail}.`,
  };
}
