import {isSanityConfigured, sanityClient} from '../sanity'

export interface PriceList {
  id: string
  slug: string
  filename: string
  url: string
  publishedAt: string
}

interface SanityPriceList {
  id: string
  publishedAt: string
  url: string
  filename: string | null
}

const priceListQuery = `*[_type == "priceList" && defined(file.asset) && defined(publishedAt)] | order(publishedAt desc){
  "id": _id,
  publishedAt,
  "url": file.asset->url,
  "filename": file.asset->originalFilename
}`

let priceListsPromise: Promise<PriceList[]> | undefined

function cmsBuildError(message: string, cause?: unknown): Error {
  return new Error(`[Saltprint CMS] ${message}`, {cause})
}

function slugFromFilename(filename: string, used: Set<string>): string {
  const base =
    filename
      .replace(/\.csv$/i, '')
      .replace(/[^A-Za-z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'cjenik'
  let slug = base.toLowerCase() === 'aktualni' ? `${base}-arhiva` : base
  let counter = 2
  while (used.has(slug)) {
    slug = `${base}-${counter}`
    counter += 1
  }
  used.add(slug)
  return slug
}

async function loadPriceLists(): Promise<PriceList[]> {
  if (!isSanityConfigured) return []

  let rawLists: SanityPriceList[]
  try {
    rawLists = await sanityClient.fetch<SanityPriceList[]>(priceListQuery)
  } catch (error) {
    throw cmsBuildError('Could not load price lists from Sanity.', error)
  }

  const used = new Set<string>()
  return rawLists.map((list) => {
    const filename = list.filename?.trim() || `cjenik-${list.publishedAt.slice(0, 10)}.csv`
    return {
      id: list.id,
      slug: slugFromFilename(filename, used),
      filename,
      url: list.url,
      publishedAt: list.publishedAt,
    }
  })
}

export function getPriceLists(): Promise<PriceList[]> {
  priceListsPromise ??= loadPriceLists()
  return priceListsPromise
}

export async function fetchPriceListFile(list: PriceList): Promise<ArrayBuffer> {
  let response: Response
  try {
    response = await fetch(list.url)
  } catch (error) {
    throw cmsBuildError(`Could not download price list ${list.filename} from Sanity.`, error)
  }
  if (!response.ok) {
    throw cmsBuildError(
      `Could not download price list ${list.filename} from Sanity (HTTP ${response.status}).`,
    )
  }

  const bytes = await response.arrayBuffer()
  let text: string
  try {
    text = new TextDecoder('utf-8', {fatal: true}).decode(bytes)
  } catch (error) {
    throw cmsBuildError(
      `Price list ${list.filename} is not saved as UTF-8. Save it again as "CSV UTF-8", upload it in Sanity Studio and publish.`,
      error,
    )
  }
  const firstLine = text.split(/\r?\n/, 1)[0] ?? ''
  if (!firstLine.includes(';')) {
    throw cmsBuildError(
      `Price list ${list.filename} is not separated by semicolons. Save it again as CSV with ";" between columns, upload it in Sanity Studio and publish.`,
    )
  }

  return bytes
}
