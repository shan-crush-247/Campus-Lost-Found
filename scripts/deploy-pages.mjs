// Builds the app for GitHub Pages and force-pushes the output to the `gh-pages` branch.
// Usage: npm run deploy:pages   (requires push access to the `origin` remote)
import { execFileSync } from 'node:child_process'
import { cpSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

// Stop Git Bash on Windows from rewriting "/Campus-Lost-Found/" into a file path.
const env = { ...process.env, MSYS_NO_PATHCONV: '1' }
const run = (cmd, args, cwd) => execFileSync(cmd, args, { cwd, env, stdio: 'inherit', shell: process.platform === 'win32' && cmd === 'npm' })
const read = (cmd, args, cwd) => execFileSync(cmd, args, { cwd, env, encoding: 'utf8' }).trim()

const remote = read('git', ['remote', 'get-url', 'origin'])
const commit = read('git', ['rev-parse', '--short', 'HEAD'])

run('npm', ['run', 'build:pages'])

const out = mkdtempSync(path.join(tmpdir(), 'gh-pages-'))
try {
  cpSync('dist', out, { recursive: true })
  run('git', ['init', '-q', '-b', 'gh-pages'], out)
  run('git', ['config', 'user.name', read('git', ['config', 'user.name'])], out)
  run('git', ['config', 'user.email', read('git', ['config', 'user.email'])], out)
  run('git', ['add', '-A'], out)
  run('git', ['commit', '-q', '-m', `Deploy ${commit} to GitHub Pages`], out)
  run('git', ['push', '-q', '--force', remote, 'gh-pages'], out)
  console.log('Published to the gh-pages branch.')
} finally {
  rmSync(out, { recursive: true, force: true })
}
