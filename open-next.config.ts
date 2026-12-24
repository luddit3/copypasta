// Build config for @opennextjs/cloudflare. Every page is dynamic, so no
// incremental cache is configured.
import { defineCloudflareConfig } from '@opennextjs/cloudflare'

const config = defineCloudflareConfig({})
// `npm run build` calls the OpenNext build, so point OpenNext at the plain
// Next.js build to avoid running itself in a loop.
config.buildCommand = 'npm run build:next'

export default config
