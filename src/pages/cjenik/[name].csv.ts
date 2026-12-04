import type {APIRoute, GetStaticPaths} from 'astro'
import {fetchPriceListFile, getPriceLists, type PriceList} from '../../content/priceLists'

export const getStaticPaths = (async () => {
  const lists = await getPriceLists()
  if (!lists.length) return []

  return [
    {params: {name: 'aktualni'}, props: {list: lists[0]}},
    ...lists.map((list) => ({params: {name: list.slug}, props: {list}})),
  ]
}) satisfies GetStaticPaths

export const GET: APIRoute = async ({props}) => {
  const {list} = props as {list: PriceList}
  return new Response(await fetchPriceListFile(list), {
    headers: {'Content-Type': 'text/csv; charset=utf-8'},
  })
}
