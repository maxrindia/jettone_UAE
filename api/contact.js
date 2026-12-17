const escapeHtml = (str = "") =>
  String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return res
      .status(503)
      .json({ ok: false, error: "RESEND_API_KEY is not configured" });
  }

  try {
    const body =
      typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};

    const name = String(body.name || "").trim();
    const phone = String(body.phone || "").trim();
    const email = String(body.email || "").trim();
    const company = String(body.company || "").trim();
    const message = String(body.message || "").trim();

    if (!name || !phone) {
      return res
        .status(400)
        .json({ ok: false, error: "Full name and phone number are required" });
    }

    const toEmail = process.env.CONTACT_TO_EMAIL || "jettone.uae@gmail.com";
    const fromEmail =
      process.env.RESEND_FROM_EMAIL || "JETTONE Contact <onboarding@resend.dev>";

    const html = `
      <div style="font-family: Arial, sans-serif; color: #0B1528; max-width: 600px;">
        <h2 style="margin: 0 0 16px; color: #0A2619;">New JETTONE Contact Enquiry</h2>
        <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
          <tr>
            <td style="padding: 8px 12px; border: 1px solid #E1E7DF; font-weight: bold; width: 160px;">Full Name</td>
            <td style="padding: 8px 12px; border: 1px solid #E1E7DF;">${escapeHtml(name)}</td>
          </tr>
          <tr>
            <td style="padding: 8px 12px; border: 1px solid #E1E7DF; font-weight: bold;">Phone Number</td>
            <td style="padding: 8px 12px; border: 1px solid #E1E7DF;">${escapeHtml(phone)}</td>
          </tr>
          <tr>
            <td style="padding: 8px 12px; border: 1px solid #E1E7DF; font-weight: bold;">Email Address</td>
            <td style="padding: 8px 12px; border: 1px solid #E1E7DF;">${escapeHtml(email || "Not Provided")}</td>
          </tr>
          <tr>
            <td style="padding: 8px 12px; border: 1px solid #E1E7DF; font-weight: bold;">Company / Entity</td>
            <td style="padding: 8px 12px; border: 1px solid #E1E7DF;">${escapeHtml(company || "Not Provided")}</td>
          </tr>
          <tr>
            <td style="padding: 8px 12px; border: 1px solid #E1E7DF; font-weight: bold; vertical-align: top;">Message</td>
            <td style="padding: 8px 12px; border: 1px solid #E1E7DF; white-space: pre-wrap;">${escapeHtml(message || "No message provided")}</td>
          </tr>
        </table>
      </div>
    `;

    const text = [
      "New JETTONE Contact Enquiry",
      `Full Name: ${name}`,
      `Phone Number: ${phone}`,
      `Email Address: ${email || "Not Provided"}`,
      `Company / Entity: ${company || "Not Provided"}`,
      `Message: ${message || "No message provided"}`,
    ].join("\n");

    const payload = {
      from: fromEmail,
      to: [toEmail],
      subject: `New JETTONE Contact Enquiry from ${name}`,
      html,
      text,
      ...(email ? { reply_to: email } : {}),
    };

    const resendRes = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const resendData = await resendRes.json().catch(() => ({}));

    if (!resendRes.ok) {
      return res.status(resendRes.status).json({
        ok: false,
        error: resendData.message || "Failed to send email via Resend",
      });
    }

    return res.status(200).json({ ok: true, id: resendData.id });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: err instanceof Error ? err.message : "Internal server error",
    });
  }
}
