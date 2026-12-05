// Page titles, descriptions and share images, shared by the app (WrappedTool, Home) and
// the build step that writes one HTML file per tool (src/prerender.ts), so both agree.

export const SITE_URL = 'https://good.tools'

export interface PageMeta {
  title: string
  description: string
  /** Absolute canonical URL */
  url: string
  /** Absolute URL of the 1200×630 share image */
  image: string
}

interface ToolLike {
  title: string
  path: string
  description: string
  online: boolean
}

const sentence = (s: string) => (/[.!?]$/.test(s) ? s : `${s}.`)

export const homeMeta: PageMeta = {
  title: 'good.tools · Free tools that run in your browser',
  description:
    'Free, open-source tools for PDFs, images, media, data and development that run in your browser. Your files never leave your device.',
  url: `${SITE_URL}/`,
  image: `${SITE_URL}/og/home.png`,
}

export function toolMeta(tool: ToolLike): PageMeta {
  return {
    title: tool.online ? `${tool.title} · good.tools` : `${tool.title} · Free, no upload · good.tools`,
    description: tool.online
      ? sentence(tool.description)
      : `${sentence(tool.description)} Free and open source; runs in your browser, so your files never leave your device.`,
    url: `${SITE_URL}${tool.path}`,
    image: `${SITE_URL}/og${tool.path}.png`,
  }
}
