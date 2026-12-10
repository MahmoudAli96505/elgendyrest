export default function handler(req, res) {
  const base = 'https://elgendyrest.vercel.app';
  const urls = ['/', '/menu'];
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.map((u) => `  <url>
    <loc>${base}${u}</loc>
    <xhtml:link rel="alternate" hreflang="ar-AE" href="${base}${u}"/>
    <xhtml:link rel="alternate" hreflang="en-AE" href="${base}${u}"/>
    <changefreq>daily</changefreq>
    <priority>${u === '/' ? '1.0' : '0.9'}</priority>
  </url>`).join('\n')}
</urlset>`;
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.status(200).send(body);
}
