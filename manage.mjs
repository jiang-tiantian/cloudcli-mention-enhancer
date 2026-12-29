import fs from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {patch} from './patch.mjs'

const mode = process.argv[2]
if (!['install','uninstall','check'].includes(mode)) throw Error('Use install, uninstall or check')
const root = process.env.CLOUDCLI_ROOT || join(execFileSync('npm',['root','-g'],{encoding:'utf8'}).trim(),'@cloudcli-ai/cloudcli')
const read = path => fs.readFileSync(path,'utf8')
const {name,version} = JSON.parse(read(join(root,'package.json')))
if (name !== '@cloudcli-ai/cloudcli' || !version) throw Error('Invalid CloudCLI package')
const html = join(root,'dist/index.html')
const htmlBackup = join(root,'.mention-html-original')
const currentHtml = read(html)
const originalHtml = fs.existsSync(htmlBackup) ? read(htmlBackup) : currentHtml
const entries = [...originalHtml.matchAll(/<script type="module" crossorigin src="(\/assets\/index-[a-zA-Z0-9_-]+\.js)"><\/script>/g)]
if (entries.length !== 1 || originalHtml.includes('type="importmap"'))
  throw Error('Unexpected CloudCLI HTML')
const [tag,url] = entries[0]
const file = join(root,'dist',url)
const backup = join(root,'.mention-original')
const current = read(file)
const original = fs.existsSync(backup) ? read(backup) : current
const hash = data => createHash('sha256').update(data).digest('hex')
// Match only the published bundle or its verified Codex autoConnect variant.
const supported = new Map([
  ['5887249a7c9117911e4f998a4373f8b305cbebd8e9dabe9bcfd96f32e1faf666', [
    'd13334f357ab78be80194ba3a2a55c0095e0c86dc79c52f624684b1e813f36f3',
    'eb22cdd58259249d76246942916f650f54da3b787874ccf483b7514065ba2d12',
    'f46f8e5f5137683b37b4f8928b93009fcb12da06b57ff8e354df0312f8cf98ba'
  ]],
  ['e752a7288b73315bbedca60f58e2f55daa505e2d9e85d734f9b0fb8d2fa5dbf7', [
    '52d200a1c5dc64cfad9b2fe086ed52e7dde7902db538abea0e3a21d56fc7deea',
    '5d6249c25c86ad4d84fcb3112101045a7724c501c602404897c91c177a9c6979',
    'deda8c3bbb4c5a910107e98630a67f8fdb674652745dd20cdd420e81dc112265'
  ]]
])
// Only the initial build (index 0) lacked a versioned HTML entry.
const legacy = supported.get(hash(original)) ?? []
const worker = join(root,'dist/sw.js')
const workerBackup = join(root,'.mention-worker-original')
const currentWorker = read(worker)
const originalWorker = fs.existsSync(workerBackup) ? read(workerBackup) : currentWorker
const verified = version === '1.37.15' && legacy.length > 0 &&
  url === '/assets/index-DxVtTbEa.js' &&
  hash(originalWorker) === 'ec50537a5a92088f354b5d4b054e32a7a1120d4b9cbc08cf98147009ca0c0c84'
if (!verified) {
  console.warn('Unverified CloudCLI build',version,url)
  if (mode === 'install' && process.env.MENTION_STRICT === '1')
    throw Error('Strict mode requires a verified build')
}
const enhanced = patch(original)
const outdated = legacy.includes(hash(current))
if (current !== original && current !== enhanced && !outdated) throw Error('Unexpected local changes')
// The stock worker serves hashed URLs cache-first. Leave its original cache intact.
const marker = "if (url.includes('/assets/')) {"
if (originalWorker.split(marker).length !== 2 || originalWorker.includes("new URL(url).pathname === '"+url+"'"))
  throw Error('Unexpected service worker')
const enhancedWorker = originalWorker.replace(marker, `
  if (new URL(url).pathname === '${url}') {
    event.respondWith(fetch(event.request, {cache:'no-store'})
      .catch(() => caches.match(event.request)))
    return
  }
  if (url.includes('/assets/')) {`)
if (![originalWorker, enhancedWorker].includes(currentWorker)) throw Error('Worker modified')
// A changed URL also bypasses immutable HTTP caches without a service worker.
// Redirect lazy chunk imports to the same URL to avoid booting the app twice.
function versionedHtml(digest) {
  const versioned = url + '?mention=' + digest.slice(0,16)
  const map = JSON.stringify({imports:{[url]:versioned}})
  return originalHtml.replace(tag, '<script type="importmap">' + map +
    '</script>\n    ' + tag.replace(url,versioned))
}
const enhancedHtml = versionedHtml(hash(enhanced))
const oldHtml = legacy.slice(1).map(versionedHtml)
if (![originalHtml,enhancedHtml,...oldHtml].includes(currentHtml)) throw Error('HTML modified')
if (mode === 'check') {
  if (outdated || oldHtml.includes(currentHtml)) throw Error('Outdated patch. Run install again.')
  if (current === enhanced && currentHtml !== enhancedHtml) throw Error('Missing versioned entry URL. Run install again.')
  if ((current === enhanced) !== (currentWorker === enhancedWorker) || (current === enhanced) !== (currentHtml === enhancedHtml)) throw Error('Incomplete installation')
  console.log(current === enhanced ? 'installed' : 'original')
} else {
  const files = [
    {file, backup, current, original, enhanced},
    {file:worker, backup:workerBackup, current:currentWorker, original:originalWorker, enhanced:enhancedWorker},
    {file:html, backup:htmlBackup, current:currentHtml, original:originalHtml, enhanced:enhancedHtml}
  ]
  const staged = []
  const changed = []
  const created = []
  try {
    // Validate both scripts before replacing either one.
    for (const entry of files) {
      const target = mode === 'install' ? entry.enhanced : entry.original
      if (target === entry.current) continue
      const tmp = entry.file + '.' + process.pid + '.mjs'
      fs.writeFileSync(tmp,target,{flag:'wx'})
      staged.push({...entry,tmp,target})
      if (entry.file !== html) execFileSync(process.execPath,['--check',tmp])
      if (!fs.existsSync(entry.backup)) {
        fs.copyFileSync(entry.file, entry.backup, fs.constants.COPYFILE_EXCL)
        created.push(entry.backup)
      }
    }
    for (const entry of staged) {
      if (read(entry.file) !== entry.current) throw Error("File changed during installation: " + entry.file)
      fs.renameSync(entry.tmp,entry.file)
      changed.push(entry)
    }
    for (const entry of staged) {
      if (read(entry.file) !== entry.target) throw Error("Write verification failed: " + entry.file)
    }
  } catch (error) {
    for (const entry of changed.reverse()) {
      fs.writeFileSync(entry.tmp,entry.current,{flag:'wx'})
      fs.renameSync(entry.tmp,entry.file)
    }
    for (const path of created) fs.rmSync(path,{force:true})
    throw error
  } finally {
    for (const entry of staged) fs.rmSync(entry.tmp,{force:true})
  }
  if (mode === 'uninstall') {
    for (const entry of files) fs.rmSync(entry.backup,{force:true})
  }
  console.log(mode + ' OK')
}
