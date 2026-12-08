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
  // Do not prebuild site-map slugs. Each path fetches Notion during
  // `next build`, and a burst of those requests returns 429 and fails
  // the export. Pages still render on first request, then ISR.
  return {
    paths: [],
    fallback: 'blocking'
  }
}

export default function NotionDomainDynamicPage(props) {
  return <NotionPage {...props} />
}
