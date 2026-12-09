import assert from 'node:assert/strict'
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import data from '../data/portfolio.json' with { type: 'json' }
import { generateProfileReadmes, renderProfileReadme } from '../scripts/profileReadme.ts'

test('profile READMEs use localized facts, credentials and portfolio links', () => {
  for (const locale of ['en', 'pt-BR'] as const) {
    const output = renderProfileReadme(data, locale)
    const text = data.profile.content[locale]
    assert.ok(output.includes(text.introduction))
    assert.ok(output.includes(`https://matbdev.com/${locale}/`))
    assert.ok(output.includes(data.profile.email))
    assert.ok(output.includes('SurfaceSignal'))
    assert.ok(output.includes('Global Nominee · 2026'))
    assert.ok(output.includes('https://sudonova.surfacesignal.earth/'))
    assert.ok(!output.includes('### [AirMood]'))
    assert.ok(output.includes(data.education[0]!.content[locale].period))
    for (const certificate of data.certifications) {
      assert.ok(output.includes(certificate.credentialUrl))
    }
    assert.ok(output.includes(locale === 'en' ? 'PORTFOLIO-README-en.md' : 'PORTFOLIO-README.md'))
    assert.ok(!output.includes('mateuscarnielbrambilla@gmail.com'))
    assert.ok(!output.includes('Cisco Certified Network Associate'))
  }
})

test('neither profile README embeds the retired mascot', () => {
  for (const locale of ['en', 'pt-BR'] as const) {
    const output = renderProfileReadme(data, locale)
    assert.doesNotMatch(output, /tux-(idle|static)/u)
  }
})

test('selection follows metadata flags and preserves source order', () => {
  const fixture = structuredClone(data)
  const snapshot = JSON.stringify(fixture)
  const project = fixture.projects.find((item) => item.highlight)!
  project.highlight = false
  const tool = fixture.skills.items[0]!
  tool.name = 'HiddenTool'
  Object.assign(tool, { enabled: false })
  const output = renderProfileReadme(fixture, 'en')
  assert.ok(!output.includes(`### [${project.content.en.title}]`))
  assert.ok(!output.includes('HiddenTool'))
  assert.notEqual(JSON.stringify(fixture), snapshot)
  const beforeRender = JSON.stringify(fixture)
  renderProfileReadme(fixture, 'pt-BR')
  assert.equal(JSON.stringify(fixture), beforeRender)
})

test('Markdown escapes metadata instead of introducing markup', () => {
  const fixture = structuredClone(data)
  fixture.profile.name = '<script>name</script> [extra]'
  const output = renderProfileReadme(fixture, 'en')
  assert.ok(output.includes('&lt;script&gt;name&lt;/script&gt; \\[extra\\]'))
  assert.ok(!output.includes('<script>'))
})

test('generation reads fresh data on every invocation and writes both languages', async () => {
  const root = await mkdtemp(join(tmpdir(), 'profile-readme-'))
  try {
    await mkdir(join(root, 'data'), { recursive: true })
    const fixture = structuredClone(data)
    const source = join(root, 'data/portfolio.json')
    await writeFile(source, JSON.stringify(fixture))
    await generateProfileReadmes(root)
    for (const [file, locale] of [
      ['README.md', 'pt-BR'],
      ['README-en.md', 'en'],
    ] as const) {
      assert.equal(await readFile(join(root, file), 'utf8'), renderProfileReadme(fixture, locale))
    }
    fixture.profile.email = 'updated@example.com'
    await writeFile(source, JSON.stringify(fixture))
    await generateProfileReadmes(root)
    for (const file of ['README.md', 'README-en.md']) {
      const output = await readFile(join(root, file), 'utf8')
      assert.ok(output.includes('updated@example.com'))
      assert.ok(!output.includes(data.profile.email))
    }
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('checked-in profile READMEs stay in sync with the generated data', async () => {
  for (const [file, locale] of [
    ['README.md', 'pt-BR'],
    ['README-en.md', 'en'],
  ] as const) {
    assert.equal(
      await readFile(new URL(`../${file}`, import.meta.url), 'utf8'),
      renderProfileReadme(data, locale),
    )
  }
})
