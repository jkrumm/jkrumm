/**
 * Rewrites the block between the README's markers from the site's project record.
 *
 *   bun scripts/profile.ts          fetch the record, rewrite the block, write README.md
 *   bun scripts/profile.ts --check  assert the first line and each marker once; no network
 *
 * The record is `PROFILE_PROJECTS_URL` (default: jkrumm.com/projects.json). A release's date and
 * note come from the project's GitHub Releases (`PROFILE_GITHUB_API`); a release GitHub does not
 * know (404) is left out; any other GitHub error fails the run. A failed fetch or an empty record exits 1 and leaves the README as it is.
 */

export const FIRST_LINE =
  'Tech Lead at IU International University · Software Architecture · Agentic Engineering'
export const START = '<!-- projects:start -->'
export const END = '<!-- projects:end -->'

const PROJECTS_URL = 'https://jkrumm.com/projects.json'
const GITHUB_API = 'https://api.github.com'
const RECENT = 5
const NOTE_MAX = 140

export type Figure = { label: string; text: string | null }
export type Project = {
  id: string
  title: string
  line: string
  text: string
  state: 'live' | 'beta' | 'building' | 'personal'
  group: 'product' | 'stack'
  parent: string | null
  site: string | null
  repo: string | null
  figures: Figure[]
  release: string | null
}
export type Release = { title: string; version: string; date: string; note: string | null; url: string }
type Fetch = (url: string, init?: RequestInit) => Promise<Response>

/** The record must be a non-empty list of entries carrying the fields the block reads. */
export function parseProjects(data: unknown): Project[] {
  if (!Array.isArray(data) || data.length === 0) throw new Error('the project record is not a non-empty list')
  for (const entry of data) {
    const p = entry as Partial<Project> | null
    const ok =
      p !== null &&
      typeof p === 'object' &&
      typeof p.id === 'string' &&
      typeof p.title === 'string' &&
      typeof p.line === 'string' &&
      typeof p.state === 'string' &&
      (p.group === 'product' || p.group === 'stack')
    if (!ok) throw new Error(`a project entry lacks id, title, line, state or group: ${JSON.stringify(entry)}`)
  }
  return data as Project[]
}

const link = (title: string, url: string | null) => (url ? `[${title}](${url})` : title)
const isFeatured = (p: Project) => p.state === 'live' && p.group === 'product'

function figures(p: Project): string {
  return p.figures
    .filter((f) => f.text)
    .map((f) => `**${f.text}** ${f.label}`)
    .join(' · ')
}

function item(p: Project, children: Map<string, Project[]>, depth: number): string[] {
  const pad = '  '.repeat(depth)
  const mark = p.state === 'live' ? '' : ` \`${p.state}\``
  const out = [`${pad}- ${link(p.title, p.site ?? p.repo)} — ${p.line}${mark}`]
  if (isFeatured(p)) {
    if (p.text) out.push('', `${pad}  ${p.text}`)
    const nums = figures(p)
    if (nums) out.push('', `${pad}  ${nums}`)
    if (p.text || nums) out.push('')
  }
  for (const child of children.get(p.id) ?? []) out.push(...item(child, children, depth + 1))
  return out
}

function section(heading: string, projects: Project[]): string[] {
  const all = new Set(projects.map((p) => p.id))
  const children = new Map<string, Project[]>()
  const roots: Project[] = []
  for (const p of projects) {
    if (p.parent && all.has(p.parent)) children.set(p.parent, [...(children.get(p.parent) ?? []), p])
    else roots.push(p)
  }
  if (roots.length === 0) return []
  return [`### ${heading}`, '', ...roots.flatMap((p) => item(p, children, 0)), ''].filter(
    (line, i, a) => !(line === '' && a[i - 1] === ''),
  )
}

/** The text between the markers, without the markers. */
export function render(projects: Project[], releases: Release[]): string {
  // A child nests only under a parent of its own group; a parent in the other group makes it a root, so no entry is lost.
  const group = (name: Project['group']) => projects.filter((p) => p.group === name)
  const lines = [...section('Products', group('product')), ...section('Stack', group('stack'))]
  const recent = [...releases].sort((a, b) => b.date.localeCompare(a.date)).slice(0, RECENT)
  if (recent.length > 0) {
    lines.push('### Recent releases', '')
    for (const r of recent) {
      lines.push(`- ${link(r.title, r.url)} ${r.version} · ${r.date.slice(0, 10)}${r.note ? ` — ${r.note}` : ''}`)
    }
    lines.push('')
  }
  lines.push('Everything I build: [jkrumm.com](https://jkrumm.com)')
  return lines.join('\n')
}

/** Replaces only what lies between the markers; throws unless each marker stands once, start first. */
export function rewrite(readme: string, block: string): string {
  const { start, end } = markers(readme)
  return `${readme.slice(0, start + START.length)}\n${block}\n${readme.slice(end)}`
}

function markers(readme: string): { start: number; end: number } {
  const count = (s: string) => readme.split(s).length - 1
  for (const m of [START, END]) if (count(m) !== 1) throw new Error(`README.md must hold ${m} exactly once`)
  const start = readme.indexOf(START)
  const end = readme.indexOf(END)
  if (end < start) throw new Error('README.md holds the end marker before the start marker')
  return { start, end }
}

/** The offline gate: the fixed first line and the two markers. */
export function check(readme: string): void {
  if (readme.split('\n')[0] !== FIRST_LINE) throw new Error('README.md line 1 is not the fixed first line')
  markers(readme)
}

function noteOf(body: string | null | undefined): string | null {
  for (const raw of (body ?? '').split('\n')) {
    const line = raw.replace(/^[\s#>*\-+]+/, '').replace(/\*\*|__|`/g, '').trim()
    if (line && !/^full changelog/i.test(line)) return line.length > NOTE_MAX ? `${line.slice(0, NOTE_MAX - 1)}…` : line
  }
  return null
}

/** The GitHub Release of each project's `release` version; a project GitHub has none for is left out. */
export async function releasesOf(projects: Project[], api: string, token: string | undefined, get: Fetch): Promise<Release[]> {
  const headers: Record<string, string> = { Accept: 'application/vnd.github+json', 'User-Agent': 'jkrumm-profile' }
  if (token) headers.Authorization = `Bearer ${token}`
  const found = await Promise.all(
    projects.map(async (p): Promise<Release | null> => {
      const slug = p.repo?.match(/^https:\/\/github\.com\/([^/]+\/[^/]+?)\/?$/)?.[1]
      if (!p.release || !slug) return null
      const version = p.release.replace(/^v/, '')
      for (const tag of [`v${version}`, version]) {
        const res = await get(`${api}/repos/${slug}/releases/tags/${tag}`, { headers })
        if (res.status === 404) continue
        if (!res.ok) throw new Error(`GitHub answered ${res.status} for ${slug} ${tag}`)
        const r = (await res.json()) as { published_at?: string | null; html_url?: string; body?: string | null }
        if (!r.published_at || !r.html_url) return null
        return { title: p.title, version: `v${version}`, date: r.published_at, note: noteOf(r.body), url: r.html_url }
      }
      return null
    }),
  )
  return found.filter((r): r is Release => r !== null)
}

export async function run(args: string[], env: Record<string, string | undefined>, readmePath: string, get: Fetch = fetch): Promise<string> {
  const readme = await Bun.file(readmePath).text()
  check(readme)
  if (args.includes('--check')) return 'profile: the first line and both markers hold'
  const res = await get(env.PROFILE_PROJECTS_URL ?? PROJECTS_URL)
  if (!res.ok) throw new Error(`the project record answered ${res.status}`)
  const projects = parseProjects(await res.json())
  const releases = await releasesOf(projects, env.PROFILE_GITHUB_API ?? GITHUB_API, env.GITHUB_TOKEN, get)
  const next = rewrite(readme, render(projects, releases))
  check(next)
  if (next === readme) return `profile: unchanged (${projects.length} projects)`
  await Bun.write(readmePath, next)
  return `profile: rewrote README.md (${projects.length} projects, ${releases.length} releases)`
}

if (import.meta.main) {
  try {
    const path = new URL('../README.md', import.meta.url).pathname
    console.log(await run(Bun.argv.slice(2), Bun.env, path))
  } catch (e) {
    console.error(`profile: ${(e as Error).message}`)
    process.exit(1)
  }
}
