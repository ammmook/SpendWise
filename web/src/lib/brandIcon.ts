// Official app icons (taken from each app's App Store page), found from the name the user typed.
const urls = import.meta.glob<string>('../assets/brands/*.webp', { eager: true, query: '?url&no-inline', import: 'default' })

/** File name in assets/brands → what people call it. Lower case. */
const BRANDS: Record<string, string[]> = {
  netflix: ['netflix', 'เน็ตฟลิก', 'เน็ตฟลิค', 'เนตฟลิก'], spotify: ['spotify', 'สปอติฟาย', 'สปอทิฟาย'],
  youtube: ['youtube', 'yt premium', 'ยูทูบ', 'ยูทูป'], 'youtube-music': ['youtube music', 'yt music'],
  'disney-plus': ['disney', 'disney+', 'ดิสนีย์'], 'hbo-max': ['hbo', 'hbo max'], 'prime-video': ['prime video', 'amazon prime'],
  'apple-tv': ['apple tv', 'apple tv+'], 'apple-music': ['apple music'],
  'google-one': ['google one', 'google storage'], 'google-drive': ['google drive'], icloud: ['icloud', 'icloud+', 'ไอคลาวด์'], onedrive: ['onedrive', 'one drive'], dropbox: ['dropbox'],
  notion: ['notion'], figma: ['figma'], canva: ['canva'], adobe: ['adobe', 'photoshop', 'illustrator', 'creative cloud'], lightroom: ['lightroom', 'adobe lightroom'],
  chatgpt: ['chatgpt', 'chat gpt', 'openai', 'แชทจีพีที'], claude: ['claude'], gemini: ['gemini', 'google gemini', 'google ai'], perplexity: ['perplexity'], grok: ['grok', 'supergrok'],
  copilot: ['microsoft copilot'], github: ['github', 'github copilot'], grammarly: ['grammarly'], slack: ['slack'], zoom: ['zoom'],
  discord: ['discord', 'discord nitro'], line: ['line', 'ไลน์'], telegram: ['telegram'], x: ['x premium', 'twitter'], linkedin: ['linkedin'], patreon: ['patreon'], tinder: ['tinder'],
  lineman: ['line man', 'lineman', 'ไลน์แมน'], grab: ['grab', 'grabunlimited', 'แกร็บ'], foodpanda: ['foodpanda', 'food panda', 'ฟู้ดแพนด้า'],
  shopee: ['shopee', 'spaylater', 'ช้อปปี้'], lazada: ['lazada', 'ลาซาด้า'],
  viu: ['viu'], iqiyi: ['iqiyi', 'อ้ายฉีอี้'], wetv: ['wetv', 'we tv'], trueid: ['trueid', 'true id'], monomax: ['monomax', 'mono max'], bilibili: ['bilibili'],
  crunchyroll: ['crunchyroll'], oned: ['oned'], 'ais-play': ['ais play'], joox: ['joox'], tidal: ['tidal'],
  duolingo: ['duolingo'], capcut: ['capcut', 'cap cut'], strava: ['strava'], audible: ['audible'], kindle: ['kindle'],
  playstation: ['playstation', 'ps plus', 'ps+', 'psn'], xbox: ['xbox', 'game pass'], nintendo: ['nintendo'], roblox: ['roblox'],
  nordvpn: ['nordvpn', 'nord vpn'], '1password': ['1password'],
  ais: ['ais', 'เอไอเอส'], true: ['true', 'truemove', 'ทรู'], dtac: ['dtac', 'ดีแทค'], '3bb': ['3bb'],
  mea: ['mea', 'การไฟฟ้านครหลวง'], pea: ['pea', 'การไฟฟ้าส่วนภูมิภาค'], mwa: ['mwa', 'การประปานครหลวง'], pwa: ['pwa', 'การประปาส่วนภูมิภาค'],
  'fitness-first': ['fitness first'], jetts: ['jetts'],
}
const ALIASES = Object.entries(BRANDS).flatMap(([key, names]) => names.map((name) => ({ key, name })))
const LATIN = /[a-z0-9]/

/** Where `name` stands as its own word, or -1. Thai has no spaces, so only Latin letters need a boundary. */
function find(text: string, name: string): number {
  for (let i = text.indexOf(name); i >= 0; i = text.indexOf(name, i + 1)) {
    const before = text[i - 1] ?? '', after = text[i + name.length] ?? ''
    if (LATIN.test(name[0]) && LATIN.test(before)) continue
    if (LATIN.test(name[name.length - 1]) && LATIN.test(after)) continue
    if (name.startsWith('ไลน์') && text.slice(0, i).endsWith('ออน')) continue // ออนไลน์ is not LINE
    return i
  }
  return -1
}

/** Brand named first in the title; the longer name wins ("YouTube Music" over "YouTube"). */
export function brandOf(title: string): string | null {
  const text = title.toLowerCase().replace(/\s+/g, ' ')
  let best: { key: string; at: number; len: number } | null = null
  for (const { key, name } of ALIASES) {
    const at = find(text, name)
    if (at >= 0 && (!best || at < best.at || (at === best.at && name.length > best.len))) best = { key, at, len: name.length }
  }
  return best && best.key
}

export const BRAND_KEYS = Object.keys(BRANDS)
export const brandSrc = (key: string): string | undefined => urls[`../assets/brands/${key}.webp`]
/** The service's own icon for a title, or undefined when we don't have it. */
export const brandIcon = (title: string) => { const k = brandOf(title); return k ? brandSrc(k) : undefined }
