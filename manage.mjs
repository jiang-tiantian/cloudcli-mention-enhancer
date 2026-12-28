import fs from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {patch} from './patch.mjs'

const mode = process.argv[2]
if (!['install','uninstall','check'].includes(mode)) throw Error('Use install, uninstall or check')
const root = process.env.CLOUDCLI_ROOT || join(execFileSync('npm',['root','-g'],{encoding:'utf8'}).trim(),'@cloudcli-ai/cloudcli')
const file = join(root,'dist/assets/index-DxVtTbEa.js')
const backup = join(root,'.mention-original')
const read = path => fs.readFileSync(path,'utf8')
const current = read(file)
const original = fs.existsSync(backup) ? read(backup) : current
const hash = data => createHash('sha256').update(data).digest('hex')
if (hash(original) !== '5887249a7c9117911e4f998a4373f8b305cbebd8e9dabe9bcfd96f32e1faf666')
  throw Error('Unsupported CloudCLI build. No changes made.')
const enhanced = patch(original)
if (current !== original && current !== enhanced) throw Error('Unexpected local changes')
// The stock worker serves hashed URLs cache-first. Leave its original cache intact.
const worker = join(root,'dist/sw.js')
const workerBackup = join(root,'.mention-worker-original')
const originalWorker = read(fs.existsSync(workerBackup) ? workerBackup : worker)
if (hash(originalWorker) !== 'ec50537a5a92088f354b5d4b054e32a7a1120d4b9cbc08cf98147009ca0c0c84')
  throw Error('Unsupported service worker')
const enhancedWorker = originalWorker.replace("if (url.includes('/assets/')) {", `
  if (new URL(url).pathname === '/assets/index-DxVtTbEa.js') {
    event.respondWith(fetch(event.request, {cache:'no-store'})
      .catch(() => caches.match(event.request)))
    return
  }
  if (url.includes('/assets/')) {`)
if (![originalWorker, enhancedWorker].includes(read(worker))) throw Error('Worker modified')
if (mode === 'check') {
  if ((current === enhanced) !== (read(worker) === enhancedWorker)) throw Error('Incomplete installation')
  console.log(current === enhanced ? 'installed' : 'original')
} else {
  function apply(file,backup,current,original,enhanced) {
    const target = mode === 'install' ? enhanced : original
    if (target !== current) {
      const tmp = file + '.' + process.pid + '.mjs'
      fs.writeFileSync(tmp,target,{flag:'wx'})
      try {
        execFileSync(process.execPath,['--check',tmp])
        if (!fs.existsSync(backup)) fs.copyFileSync(file,backup,fs.constants.COPYFILE_EXCL)
        fs.renameSync(tmp,file)
      } finally { fs.rmSync(tmp,{force:true}) }
    }
    if (mode === 'uninstall') fs.rmSync(backup,{force:true})
  }
  apply(file,backup,current,original,enhanced)
  apply(worker,workerBackup,read(worker),originalWorker,enhancedWorker)
  console.log(mode + ' OK')
}
