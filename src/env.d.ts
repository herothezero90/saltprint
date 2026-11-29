/// <reference types="astro/client" />

interface ImportMetaEnv {
  readonly PUBLIC_SANITY_PROJECT_ID: string
  readonly PUBLIC_SANITY_DATASET?: string
  readonly PUBLIC_STRIPE_LINK_CROATIA?: string
  readonly PUBLIC_STRIPE_LINK_INTERNATIONAL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

