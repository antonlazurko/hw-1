import path from 'node:path'

// Changes to these affect every test, so the whole suite runs.
const RUN_ALL = ['vite.config.ts', 'package.json', 'package-lock.json', 'src/__tests__/setup.ts']

// One function over all staged files, so a commit runs a single Vitest command:
// either the whole suite or only the tests that import the staged sources.
export default {
  '*': (files) => {
    const rel = files.map((f) => path.relative(process.cwd(), f).split(path.sep).join('/'))
    if (rel.some((f) => RUN_ALL.includes(f))) return 'vitest run'
    const src = rel.filter((f) => /^src\/.*\.tsx?$/.test(f))
    return src.length ? `vitest related --run --passWithNoTests ${src.join(' ')}` : []
  },
}
