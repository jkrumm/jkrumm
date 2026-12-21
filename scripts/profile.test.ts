import { describe, expect, test } from 'bun:test'
import { mkdtemp, writeFile, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { END, FIRST_LINE, START, check, parseProjects, releasesOf, render, rewrite, run, type Project } from './profile'

const base = {
  text: '',
  site: null,
  repo: null,
  parent: null,
  figures: [],
  release: null,
}
const projects: Project[] = [
  {
    ...base,
    id: 'fpp',
    title: 'FreePlanningPoker',
    line: 'Planning poker, free.',
    text: 'Open a room, estimate together.',
    state: 'live',
    group: 'product',
    site: 'https://fpp.example',
    repo: 'https://github.com/jkrumm/fpp',
    figures: [
      { label: 'users', text: '10k' },
      { label: 'unfetched', text: null },
    ],
    release: '1.2.0',
  },
  { ...base, id: 'fpp-app', title: 'FPP App', line: 'The app.', text: 'hidden text', state: 'beta', group: 'product', parent: 'fpp', repo: 'https://github.com/jkrumm/fpp-app' },
  { ...base, id: 'secret', title: 'Secret', line: 'Private.', state: 'building', group: 'product', text: 'not shown' },
  { ...base, id: 'roll', title: 'RollHook', line: 'Rolling deploys.', state: 'live', group: 'stack', text: 'stack text', site: 'https://rollhook.example' },
]

const readme = `${FIRST_LINE}\n\n${START}\nold\n${END}\n\nfooter\n`

describe('render', () => {
  const out = render(projects, [])
  test('headings and one line per project', () => {
    expect(out).toContain('### Products')
    expect(out).toContain('### Stack')
    expect(out).toContain('- [FreePlanningPoker](https://fpp.example) — Planning poker, free.')
    expect(out).toContain('- Secret — Private. `building`')
    expect(out).toContain('- [RollHook](https://rollhook.example) — Rolling deploys.')
  })
  test('a live product carries text and figures, nothing else does', () => {
    expect(out).toContain('Open a room, estimate together.')
    expect(out).toContain('**10k** users')
    expect(out).not.toContain('unfetched')
    expect(out).not.toContain('hidden text')
    expect(out).not.toContain('not shown')
    expect(out).not.toContain('stack text')
  })
  test('a child is indented under its parent and falls back to the repo link', () => {
    expect(out).toContain('  - [FPP App](https://github.com/jkrumm/fpp-app) — The app. `beta`')
  })
  test('a child whose parent is in the other group is not lost', () => {
    const odd: Project[] = [
      { ...base, id: 'a', title: 'A', line: 'a.', state: 'live', group: 'product' },
      { ...base, id: 'b', title: 'B', line: 'b.', state: 'live', group: 'stack', parent: 'a' },
    ]
    expect(render(odd, [])).toContain('- B — b.')
  })
  test('no releases, no heading', () => {
    expect(out).not.toContain('Recent releases')
  })
  test('five newest releases, newest first', () => {
    const releases = Array.from({ length: 7 }, (_, i) => ({
      title: `P${i}`,
      version: `v1.${i}.0`,
      date: `2026-12-0${i + 1}T10:00:00Z`,
      note: i === 6 ? 'Shiny' : null,
      url: `https://example.com/${i}`,
    }))
    const text = render(projects, releases)
    const lines = text.split('\n').filter((l) => /^- \[P\d\]/.test(l))
    expect(lines).toHaveLength(5)
    expect(lines[0]).toBe('- [P6](https://example.com/6) v1.6.0 · 2026-12-07 — Shiny')
    expect(lines[4]).toContain('[P2]')
  })
})

describe('rewrite and check', () => {
  test('touches only the lines between the markers', () => {
    const next = rewrite(readme, 'NEW')
    expect(next).toBe(`${FIRST_LINE}\n\n${START}\nNEW\n${END}\n\nfooter\n`)
    expect(rewrite(next, 'NEW')).toBe(next)
  })
  test('check accepts the README and refuses a changed first line or a missing, doubled or swapped marker', () => {
    expect(() => check(readme)).not.toThrow()
    expect(() => check(readme.replace(FIRST_LINE, 'other'))).toThrow('first line')
    expect(() => check(readme.replace(END, ''))).toThrow(END)
    expect(() => check(readme + START)).toThrow(START)
    expect(() => check(`${FIRST_LINE}\n${END}\n${START}\n`)).toThrow('before')
  })
})

describe('parseProjects', () => {
  test('refuses an empty list and an entry without a title', () => {
    expect(() => parseProjects([])).toThrow('non-empty')
    expect(() => parseProjects([{ id: 'x' }])).toThrow('lacks')
    expect(parseProjects(projects)).toHaveLength(4)
  })
})

describe('releasesOf', () => {
  test('reads date and note from the Release, tries both tag forms, skips what GitHub lacks', async () => {
    const seen: string[] = []
    const get = async (url: string) => {
      seen.push(url)
      if (url.endsWith('/tags/1.2.0'))
        return Response.json({ published_at: '2026-12-01T00:00:00Z', html_url: 'https://gh/r', body: '## What changed\n\n- Faster **rooms**\n' })
      return new Response('', { status: 404 })
    }
    const out = await releasesOf(projects, 'https://api.example', 'tok', get)
    expect(out).toEqual([{ title: 'FreePlanningPoker', version: 'v1.2.0', date: '2026-12-01T00:00:00Z', note: 'What changed', url: 'https://gh/r' }])
    expect(seen).toEqual(['https://api.example/repos/jkrumm/fpp/releases/tags/v1.2.0', 'https://api.example/repos/jkrumm/fpp/releases/tags/1.2.0'])
  })
})

describe('releasesOf errors', () => {
  test('a GitHub error other than 404 rejects', async () => {
    const get = async () => new Response('', { status: 503 })
    await expect(releasesOf(projects, 'https://api.example', undefined, get)).rejects.toThrow('503')
  })
})

describe('run', () => {
  const serve = (handler: (req: Request) => Response) => Bun.serve({ port: 0, fetch: handler })
  const tmp = async () => {
    const dir = await mkdtemp(join(tmpdir(), 'profile-'))
    const path = join(dir, 'README.md')
    await writeFile(path, readme)
    return path
  }

  test('fetches, rewrites and is idempotent', async () => {
    const server = serve((req) => (new URL(req.url).pathname === '/projects.json' ? Response.json(projects) : new Response('', { status: 404 })))
    try {
      const path = await tmp()
      const env = { PROFILE_PROJECTS_URL: `${server.url}projects.json`, PROFILE_GITHUB_API: String(server.url) }
      expect(await run([], env, path)).toContain('rewrote')
      const written = await readFile(path, 'utf8')
      expect(written.startsWith(FIRST_LINE)).toBe(true)
      expect(written).toContain('[FreePlanningPoker](https://fpp.example)')
      expect(written.endsWith('\nfooter\n')).toBe(true)
      expect(await run([], env, path)).toContain('unchanged')
    } finally {
      server.stop(true)
    }
  })

  test('a failing record leaves the README as it was', async () => {
    const server = serve(() => new Response('', { status: 500 }))
    try {
      const path = await tmp()
      await expect(run([], { PROFILE_PROJECTS_URL: String(server.url) }, path)).rejects.toThrow('500')
      expect(await readFile(path, 'utf8')).toBe(readme)
    } finally {
      server.stop(true)
    }
  })

  test('--check needs no network', async () => {
    expect(await run(['--check'], { PROFILE_PROJECTS_URL: 'http://127.0.0.1:1' }, await tmp())).toContain('hold')
  })
})
