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
/** What a project does for the ones that use it; a used project without a verb here reads "uses". */
const VERB: Record<string, string> = { 'basalt-ui': 'designed with', rollhook: 'shipped with', 'software-factory': 'built by' }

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
  uses?: string[]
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
/** A cell of a Markdown table: a pipe or a line break in the record would end it. */
const cell = (text: string) => text.replaceAll('|', '\\|').replace(/\s*\n\s*/g, ' ')
/** GitHub sizes a column by its content; the blanks keep a project's name on one line. A title itself stays plain text: presence-sync looks for it. */
const HEADER = `| Project${'&nbsp;'.repeat(28)} | What it is | Now |`
/** A version stays on one line in its narrow column. */
const solid = (text: string) => text.replaceAll(' ', '&nbsp;').replaceAll('-', '&#8209;')

/** The numbers, the state unless live, and the released version: what a visitor scans the last column for. */
function facts(p: Project): string {
  const figures = p.figures.filter((f) => f.text).map((f) => `**${f.text}**&nbsp;${f.label}`)
  const state = p.state === 'live' ? [] : [`\`${p.state}\``]
  const version = p.release ? [solid(`v${p.release.replace(/^v/, '')}`)] : []
  return [...figures, ...state, ...version].join('<br>')
}

/** "Built with Basalt UI, shipped with RollHook": the record's own `uses`, named by title. */
function madeWith(p: Project, all: Map<string, Project>): string | null {
  // A child's parent is the row above it, so naming it again says nothing.
  const uses = (p.uses ?? []).filter((id) => id !== p.parent).flatMap((id) => all.get(id) ?? [])
  if (uses.length === 0) return null
  const phrase = (u: Project) => `${VERB[u.id] ?? 'uses'} ${link(cell(u.title), u.site ?? u.repo)}`
  const text = uses.map(phrase).join(', ')
  return text.charAt(0).toUpperCase() + text.slice(1)
}

function row(p: Project, all: Map<string, Project>, child: boolean): string {
  const name = `${child ? '↳ ' : ''}**${link(cell(p.title), p.site ?? p.repo)}**`
  const code = p.site && p.repo ? `<br>${child ? '&emsp;' : ''}<sub>${link('Code', p.repo)}</sub>` : ''
  const small = [p.text ? cell(p.text) : null, madeWith(p, all)].filter((s) => s !== null)
  const what = [cell(p.line), ...small.map((s) => `<sub>${s}</sub>`)].join('<br>')
  return `| ${name}${code} | ${what} | ${facts(p)} |`
}

/** Rows keep the record's order, which is the home page's (`ordered()` in jkrumm.com). */
function section(heading: string, projects: Project[], all: Map<string, Project>): string[] {
  const inGroup = new Set(projects.map((p) => p.id))
  const isChild = (p: Project) => p.parent !== null && inGroup.has(p.parent)
  const rows: string[] = []
  const add = (p: Project, child: boolean) => {
    rows.push(row(p, all, child))
    for (const c of projects) if (c.parent === p.id) add(c, true)
  }
  for (const p of projects) if (!isChild(p)) add(p, false)
  return rows.length === 0 ? [] : [`### ${heading}`, '', HEADER, '|-|-|-|', ...rows, '']
}

/** The text between the markers, without the markers. */
export function render(projects: Project[], releases: Release[]): string {
  // A child sits under its parent only in its own group; a parent in the other group makes it a root, so no entry is lost.
  const all = new Map(projects.map((p) => [p.id, p]))
  const group = (name: Project['group']) => projects.filter((p) => p.group === name)
  const lines = [
    ...section('Products', group('product'), all),
    ...section('Stack', group('stack'), all),
  ]
  const recent = [...releases].sort((x, y) => y.date.localeCompare(x.date)).slice(0, RECENT)
  if (recent.length > 0) {
    lines.push('### Recent releases', '')
    for (const r of recent) {
      lines.push(`- ${link(`${r.title} ${r.version}`, r.url)} · ${r.date.slice(0, 10)}${r.note ? ` · ${r.note.replaceAll('<', '&lt;')}` : ''}`)
    }
    lines.push('')
  }
  return lines.join('\n').trimEnd()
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

/** What the release changed, in its own first sentence; without one, the title in the version's heading. */
export function noteOf(body: string | null | undefined): string | null {
  for (const raw of (body ?? '').split('\n')) {
    if (/^\s*#/.test(raw)) continue
    const line = raw
      .replace(/<!--.*?-->/g, '')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/^[\s>*\-+]+/, '')
      .replace(/\*\*|__|`/g, '')
      .trim()
    if (!line || /^full changelog/i.test(line)) continue
    const sentence = line.match(/^.+?[.!?](?=\s+[A-Z]|$)/)?.[0] ?? line
    return sentence.length > NOTE_MAX ? `${sentence.slice(0, NOTE_MAX - 1).replace(/\s+\S*$/, '')}…` : sentence
  }
  return body?.match(/^#+ .*\d{4}-\d{2}-\d{2}\)?\s+—\s+(.+)$/m)?.[1]?.trim() ?? null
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
      const name = slug.slice(slug.indexOf('/') + 1)
      for (const tag of [`v${version}`, version, `${name}@${version}`]) {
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
