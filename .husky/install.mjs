// husky is a devDependency: an install without dev dependencies (npm ci --omit=dev)
// has nothing to set up, so skip quietly. Any other failure still fails the install.
let husky
try {
  husky = (await import('husky')).default
} catch (err) {
  if (err?.code === 'ERR_MODULE_NOT_FOUND') process.exit(0)
  throw err
}
const message = husky()
if (message) console.log(message)
