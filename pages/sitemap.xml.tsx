import type { GetServerSideProps } from 'next'
import type { SiteMap } from 'lib/types'
import { host, pageRevalidateSeconds } from 'lib/config'
import { getSiteMap } from 'lib/get-site-map'

export const getServerSideProps: GetServerSideProps = async ({ req, res }) => {
  if (req.method !== 'GET') {
    res.statusCode = 405
    res.setHeader('Content-Type', 'application/json')
    res.write(JSON.stringify({ error: 'method not allowed' }))
    res.end()
    return {
      props: {}
    }
  }

  const siteMap = await getSiteMap()

  // This stays getServerSideProps so the body remains raw XML. getStaticProps
  // would wrap it in an HTML document. Vercel only edge-caches a function
  // response when s-maxage is set; max-age alone is browser cache, so every
  // CDN request was still an origin transfer.
  res.setHeader(
    'Cache-Control',
    `public, max-age=${pageRevalidateSeconds}, s-maxage=${pageRevalidateSeconds}, stale-while-revalidate=${
      pageRevalidateSeconds * 24
    }`
  )
  res.setHeader('Content-Type', 'text/xml')
  res.write(createSitemap(siteMap))
  res.end()

  return {
    props: {}
  }
}

const createSitemap = (siteMap: SiteMap) =>
  `<?xml version="1.0" encoding="UTF-8"?>
  <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
    <url>
      <loc>${host}</loc>
    </url>

    <url>
      <loc>${host}/</loc>
    </url>

    ${Object.keys(siteMap.canonicalPageMap)
      .map((canonicalPagePath) =>
        `
          <url>
            <loc>${host}/${canonicalPagePath}</loc>
          </url>
        `.trim()
      )
      .join('')}
  </urlset>
`

export default () => null
