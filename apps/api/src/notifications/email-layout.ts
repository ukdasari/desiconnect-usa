/** Escapes text for HTML email bodies. */
export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export interface EmailLayoutInput {
  /** Heading shown at the top of the card. */
  heading: string;
  /** Plain-text paragraphs (blank lines separate paragraphs). */
  body: string;
  cta?: { label: string; url: string };
  /** Small print under the card, e.g. why they got this email. */
  footer?: string;
  /** Optional reference shown under the heading, e.g. "Ref. 7F3A2C1B". */
  reference?: string;
}

/**
 * Branded HTML email: a single centred card that works in Gmail, Outlook and Apple Mail
 * (tables + inline styles, no external images).
 */
export function emailLayout({ heading, body, cta, footer, reference }: EmailLayoutInput): string {
  const paragraphs = body
    .split(/\n{2,}/)
    .map((p) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.55;color:#1f2a30">${escapeHtml(p).replace(/\n/g, "<br>")}</p>`)
    .join("");
  const button = cta
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 6px"><tr><td style="border-radius:999px;background:#e8890c">
<a href="${escapeHtml(cta.url)}" style="display:inline-block;padding:12px 26px;font-size:15px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:999px">${escapeHtml(cta.label)}</a>
</td></tr></table>
<p style="margin:10px 0 0;font-size:12px;color:#5b6870">Or paste this link into your browser:<br><span style="word-break:break-all">${escapeHtml(cta.url)}</span></p>`
    : "";
  return `<!doctype html><html><body style="margin:0;padding:0;background:#f6f1e9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f1e9;padding:28px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
<tr><td style="padding:0 6px 14px;font-size:22px;font-weight:800;color:#123b44">1Stop<span style="color:#e8890c">Desi</span></td></tr>
<tr><td style="background:#ffffff;border-radius:18px;padding:28px 26px;border:1px solid #eadfce">
<h1 style="margin:0 0 6px;font-size:21px;line-height:1.3;color:#123b44">${escapeHtml(heading)}</h1>
${reference ? `<p style="margin:0 0 16px;font-size:13px;color:#5b6870">${escapeHtml(reference)}</p>` : `<div style="height:10px"></div>`}
${paragraphs}${button}
</td></tr>
<tr><td style="padding:16px 8px 0;font-size:12px;line-height:1.5;color:#5b6870">${footer ? `${escapeHtml(footer)}<br>` : ""}1StopDesi · Services, events, jobs and homes for the Desi community in Dallas–Fort Worth</td></tr>
</table></td></tr></table></body></html>`;
}
