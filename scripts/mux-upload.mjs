// Upload a video to Mux and save its playback ID to .env.local.
// Usage: node --env-file=.env.local scripts/mux-upload.mjs "/path/to/video.mp4"
// Needs MUX_TOKEN_ID and MUX_TOKEN_SECRET in .env.local (Mux dashboard -> Settings -> Access Tokens).
import { readFileSync, writeFileSync, statSync, createReadStream } from 'node:fs'
import { Readable } from 'node:stream'

const file = process.argv[2]
const { MUX_TOKEN_ID, MUX_TOKEN_SECRET } = process.env
if (!file) throw new Error('Pass the video path as the first argument.')
if (!MUX_TOKEN_ID || !MUX_TOKEN_SECRET) throw new Error('Set MUX_TOKEN_ID and MUX_TOKEN_SECRET in .env.local.')

const auth = 'Basic ' + Buffer.from(`${MUX_TOKEN_ID}:${MUX_TOKEN_SECRET}`).toString('base64')
const api = async (path, init = {}) => {
  const res = await fetch(`https://api.mux.com/video/v1${path}`, {
    ...init,
    headers: { Authorization: auth, 'Content-Type': 'application/json', ...init.headers },
  })
  if (!res.ok) throw new Error(`${init.method || 'GET'} ${path} -> ${res.status} ${await res.text()}`)
  return (await res.json()).data
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// 1. Ask Mux for a one-time upload URL.
const upload = await api('/uploads', {
  method: 'POST',
  body: JSON.stringify({
    cors_origin: '*',
    new_asset_settings: { playback_policy: ['public'], video_quality: 'basic' },
  }),
})

// 2. Send the file.
const size = statSync(file).size
console.log(`Uploading ${(size / 1e6).toFixed(0)} MB...`)
const put = await fetch(upload.url, {
  method: 'PUT',
  headers: { 'Content-Type': 'video/mp4', 'Content-Length': String(size) },
  body: Readable.toWeb(createReadStream(file)),
  duplex: 'half',
})
if (!put.ok) throw new Error(`Upload failed: ${put.status} ${await put.text()}`)
console.log('Uploaded. Waiting for Mux to process it...')

// 3. Wait for the asset to be ready.
let assetId
while (!assetId) {
  const u = await api(`/uploads/${upload.id}`)
  if (u.status === 'errored') throw new Error(`Upload errored: ${JSON.stringify(u.error)}`)
  assetId = u.asset_id
  if (!assetId) await sleep(3000)
}
let asset
do {
  asset = await api(`/assets/${assetId}`)
  if (asset.status === 'errored') throw new Error(`Asset errored: ${JSON.stringify(asset.errors)}`)
  if (asset.status !== 'ready') await sleep(5000)
} while (asset.status !== 'ready')

const playbackId = asset.playback_ids[0].id
console.log(`Ready. Asset ${assetId}, playback ID ${playbackId}`)

// 4. Save it for Vite.
const envPath = new URL('../.env.local', import.meta.url)
let env = readFileSync(envPath, 'utf8')
env = /^VITE_MUX_PLAYBACK_ID=.*$/m.test(env)
  ? env.replace(/^VITE_MUX_PLAYBACK_ID=.*$/m, `VITE_MUX_PLAYBACK_ID=${playbackId}`)
  : env.replace(/\n?$/, `\nVITE_MUX_PLAYBACK_ID=${playbackId}\n`)
writeFileSync(envPath, env)
console.log('Saved VITE_MUX_PLAYBACK_ID to .env.local')
