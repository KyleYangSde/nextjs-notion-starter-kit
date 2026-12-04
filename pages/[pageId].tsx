import * as React from 'react'
import { GetStaticProps } from 'next'
import { domain, pageRevalidateSeconds } from 'lib/config'
import { resolveNotionPage } from 'lib/resolve-notion-page'
import { PageProps, Params } from 'lib/types'
import { NotionPage } from 'components'

export const getStaticProps: GetStaticProps<PageProps, Params> = async (context) => {
  const rawPageId = context.params.pageId as string

  try {
    const props = await resolveNotionPage(domain, rawPageId)

    return { props, revalidate: pageRevalidateSeconds }
  } catch (err) {
    console.error('page error', domain, rawPageId, err)

    // we don't want to publish the error version of this page, so
    // let next.js know explicitly that incremental SSG failed
    throw err
  }
}

export async function getStaticPaths() {
  // Dev skips Notion so `next dev` stays fast. Production prebuilds the
  // known slugs so the first crawl after deploy is served as static ISR
  // instead of a blocking origin render per URL. Unknown paths still
  // generate on demand.
  if (process.env.NODE_ENV === 'development') {
    return {
      paths: [],
      fallback: 'blocking'
    }
  }

  try {
    const { getSiteMap } = await import('lib/get-site-map')
    const siteMap = await getSiteMap()
    const paths = Object.keys(siteMap.canonicalPageMap || {})
      .filter((pageId) => pageId && !pageId.includes('/'))
      .slice(0, 100)
      .map((pageId) => ({
        params: {
          pageId
        }
      }))

    return {
      paths,
      fallback: 'blocking'
    }
  } catch (error) {
    console.warn('Failed to generate static paths', error)
    return {
      paths: [],
      fallback: 'blocking'
    }
  }
}

export default function NotionDomainDynamicPage(props) {
  return <NotionPage {...props} />
}
