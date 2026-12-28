import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {execFileSync,spawnSync} from 'node:child_process'

function fixture(t) {
  const root = fs.mkdtempSync(join(tmpdir(),'mention-'))
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}))
  fs.mkdirSync(join(root,'dist/assets'),{recursive:true})
  const env = {...process.env,CLOUDCLI_ROOT:root,PATH:root+':'+process.env.PATH}
  fs.writeFileSync(join(root,'cloudcli'),'#!/bin/sh\necho "cloudcli $*"\n',{mode:0o755})
  const start = (...args)=>spawnSync('sh',['start.sh',...args],{env,encoding:'utf8'})
  return {root,env,start}
}

test('入口不兼容时跳过安装并运行默认命令或自定义命令',t=>{
  const {root,start} = fixture(t)
  fs.writeFileSync(join(root,'package.json'),'{"name":"@cloudcli-ai/cloudcli","version":"999"}')
  fs.writeFileSync(join(root,'dist/index.html'),'<html></html>')
  const result = start()
  assert.equal(result.status,0)
  assert.match(result.stderr,/Unexpected CloudCLI HTML/)
  assert.match(result.stdout,/cloudcli start/)
  assert.equal(start('sh','-c','exit 17').status,17)
})

const source = process.env.TEST_CLOUDCLI_ROOT
test('临时副本重复启动、保留其他补丁和完整卸载',{skip:!source},t=>{
  const {root,env,start,asset,originals} = copyBuild(t)
  const manage = mode=>execFileSync('node',['manage.mjs',mode],{env,encoding:'utf8'}).trim()
  assert.equal(manage('check'),'original')
  for (let i=0;i<2;i++) {
    const result = start()
    assert.equal(result.status,0)
    assert.equal(result.stderr,'')
    assert.match(result.stdout,/install OK\ncloudcli start/)
    assert.equal(manage('check'),'installed')
    const html = fs.readFileSync(join(root,'dist/index.html'),'utf8')
    assert.equal(html.split('?mention=').length,3)
    assert.ok(html.includes('type="importmap"'))
  }
  const script = fs.readFileSync(join(root,asset),"utf8")
  const menu = script.slice(script.indexOf("children:he.map((De,Ke)"),script.indexOf(",s.jsx(Hdt,{commands:Ne"))
  assert.ok(menu.includes('whiteSpace:"pre",overflowX:"auto"'))
  assert.ok(menu.includes('ke(De,De.directory&&!Xe.shiftKey)'))
  assert.equal(menu.match(/children:De.path/g)?.length,1)
  assert.doesNotMatch(menu,/De.name|进入|📁|📄|s.jsx\("button"/)
  const flag = 'autoConnect:(t?.__provider||ns())!=="codex"'
  assert.equal(fs.readFileSync(join(root,asset),'utf8').includes(flag),originals.get(asset).includes(flag))
  manage('uninstall')
  for (const [name,data] of originals)
    assert.ok(fs.readFileSync(join(root,name),'utf8')===data)
  env.MENTION_STRICT = '1'
  fs.appendFileSync(join(root,asset),'// unknown')
  const result = start()
  assert.match(result.stderr,/Strict mode requires/)
  assert.match(result.stdout,/cloudcli start/)
  assert.ok(fs.readFileSync(join(root,asset),'utf8')===originals.get(asset)+'// unknown')
})

function copyBuild(t) {
  const {root,env,start} = fixture(t)
  const asset = 'dist/assets/index-DxVtTbEa.js'
  const originals = new Map()
  for (const name of ['package.json',asset,'dist/sw.js','dist/index.html']) {
    const data = fs.readFileSync(join(source,name),'utf8')
    originals.set(name,data)
    fs.writeFileSync(join(root,name),data)
  }
  const manage = (...args)=>spawnSync(process.execPath,args,{env,encoding:'utf8'})
  function verifyOriginals() {
    for (const [name,data] of originals)
      assert.ok(fs.readFileSync(join(root,name),'utf8')===data,name)
    assert.deepEqual(fs.readdirSync(root,{recursive:true}).filter(path=>
      path.startsWith('.mention-') || (path.startsWith('dist/') && path.endsWith('.mjs'))),[])
  }
  return {root,env,start,asset,originals,manage,verifyOriginals}
}

test('第三次替换失败后恢复脚本并清理临时文件及新增备份',{skip:!source},t=>{
  const {root,manage,verifyOriginals} = copyBuild(t)
  const fault = join(root,'fault.cjs')
  fs.writeFileSync(fault,`
    const fs = require('node:fs')
    const rename = fs.renameSync
    let count = 0
    fs.renameSync = (...args)=>{
      if (++count === 3) throw Error('injected rename failure')
      return rename(...args)
    }
  `)
  const result = manage('--require',fault,'manage.mjs','install')
  assert.notEqual(result.status,0)
  assert.match(result.stderr,/injected rename failure/)
  verifyOriginals()
  assert.equal(manage('manage.mjs','install').status,0)
})

test('从初版补丁直接卸载或升级，拒绝未知修改',{skip:!source},t=>{
  const revision = '456c236d481f55fb3b1fa5c1e383f149e3a45fb2'
  if (spawnSync('git',['cat-file','-e',revision]).status!==0)
    return t.skip('需要 Git 初版提交')
  const {root,asset,originals,manage,verifyOriginals} = copyBuild(t)
  // The initial installer only supported the stock bundle.
  const stock = originals.get(asset).replace(',autoConnect:(t?.__provider||ns())!=="codex"','')
  originals.set(asset,stock)
  fs.writeFileSync(join(root,asset),stock)
  const old = join(root,'legacy')
  fs.mkdirSync(old)
  for (const file of ['manage.mjs','patch.mjs','mentions.mjs'])
    fs.writeFileSync(join(old,file),execFileSync('git',['show',revision+':'+file]))
  const installOld = ()=>execFileSync(process.execPath,[join(old,'manage.mjs'),'install'],
    {env:{...process.env,CLOUDCLI_ROOT:root}})
  installOld()
  const path = join(root,asset)
  const saved = fs.readFileSync(path)
  fs.appendFileSync(path,'// local edit')
  assert.match(manage('manage.mjs','install').stderr,/Unexpected local changes/)
  fs.writeFileSync(path,saved)
  assert.match(manage('manage.mjs','check').stderr,/Outdated patch/)
  assert.equal(manage('manage.mjs','uninstall').status,0)
  verifyOriginals()
  installOld()
  assert.equal(manage('manage.mjs','install').status,0)
  assert.equal(manage('manage.mjs','check').stdout.trim(),'installed')
  assert.equal(manage('manage.mjs','uninstall').status,0)
  verifyOriginals()
})

test('未验证版本动态识别入口、提示风险且严格模式仍允许卸载',{skip:!source},t=>{
  const {root,env,asset,originals,manage,verifyOriginals} = copyBuild(t)
  const renamed = 'dist/assets/index-Other_123.js'
  fs.renameSync(join(root,asset),join(root,renamed))
  originals.set(renamed,originals.get(asset)+'\n// other build')
  originals.delete(asset)
  originals.set('package.json',JSON.stringify({name:'@cloudcli-ai/cloudcli',version:'999.0.0'}))
  originals.set('dist/index.html',originals.get('dist/index.html').replaceAll('index-DxVtTbEa.js','index-Other_123.js'))
  originals.set('dist/sw.js',originals.get('dist/sw.js')+'\n// other worker')
  for (const [file,data] of originals) fs.writeFileSync(join(root,file),data)
  for (const mode of ['install','install','check']) {
    const result = manage('manage.mjs',mode)
    assert.equal(result.status,0,result.stderr)
    assert.match(result.stderr,/Unverified CloudCLI build 999.0.0/)
  }
  assert.match(fs.readFileSync(join(root,'dist/index.html'),'utf8'),/index-Other_123.js\?mention=/)
  assert.match(fs.readFileSync(join(root,'dist/sw.js'),'utf8'),/index-Other_123.js/)
  env.MENTION_STRICT = '1'
  assert.equal(manage('manage.mjs','uninstall').status,0)
  verifyOriginals()
})

test('未知构建缺少补丁位置时不写入任何文件',{skip:!source},t=>{
  const {root,asset,originals,manage,verifyOriginals} = copyBuild(t)
  for (const file of [asset,'dist/sw.js']) {
    const saved = originals.get(file)
    originals.set(file,'// incompatible')
    fs.writeFileSync(join(root,file),originals.get(file))
    const result = manage('manage.mjs','install')
    assert.notEqual(result.status,0)
    assert.match(result.stderr,/Missing section|Unexpected service worker/)
    verifyOriginals()
    originals.set(file,saved)
    fs.writeFileSync(join(root,file),saved)
  }
})

test('未验证版本写入后校验失败自动回滚',{skip:!source},t=>{
  const {root,originals,manage,verifyOriginals} = copyBuild(t)
  originals.set('package.json',JSON.stringify({name:'@cloudcli-ai/cloudcli',version:'999.0.0'}))
  fs.writeFileSync(join(root,'package.json'),originals.get('package.json'))
  const fault = join(root,'corrupt.cjs')
  fs.writeFileSync(fault,`
    const fs = require('node:fs')
    const rename = fs.renameSync
    fs.renameSync = (src,dest)=>{
      rename(src,dest)
      fs.renameSync = rename
      fs.appendFileSync(dest,'// incomplete')
    }
  `)
  const result = manage('--require',fault,'manage.mjs','install')
  assert.notEqual(result.status,0)
  assert.match(result.stderr,/Write verification failed/)
  verifyOriginals()
})
