import 'server-only'

/** Email is optional. With RESEND_API_KEY + EMAIL_FROM set, mail goes out through Resend. */
export function emailEnabled(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM)
}

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

export function emailLayout(heading: string, paragraphs: string[], cta?: { label: string; url: string }): string {
  const body = paragraphs.map((p) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#252B27">${escape(p)}</p>`).join('')
  const button = cta
    ? `<p style="margin:24px 0"><a href="${escape(cta.url)}" style="display:inline-block;background:#A83245;color:#FAF7F0;padding:12px 22px;border-radius:12px;font-weight:600;text-decoration:none">${escape(cta.label)}</a></p>`
    : ''
  return `<!doctype html><html><body style="margin:0;background:#FAF7F0;font-family:Arial,sans-serif"><div style="max-width:520px;margin:0 auto;padding:32px 24px"><div style="background:#fff;border:1px solid #E9E2D3;border-radius:20px;padding:28px"><p style="margin:0 0 6px;color:#A83245;font-weight:600;font-size:13px">Secret Santa</p><h1 style="margin:0 0 16px;font-size:22px;color:#164B38">${escape(heading)}</h1>${body}${button}</div></div></body></html>`
}

export async function sendEmail(to: string, subject: string, html: string): Promise<boolean> {
  if (!emailEnabled()) return false
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [to], subject, html }),
  })
  if (!res.ok) console.error('Email send failed with status', res.status)
  return res.ok
}
