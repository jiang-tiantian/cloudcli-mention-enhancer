import test from 'node:test'
import assert from 'node:assert/strict'
import {flatten,suggest,insert} from './mentions.mjs'
const file = name => ({type:'file',name})
const items = flatten([{type:'directory',name:'中文 目录',children:[file('AGENTS.md')]},
  ...Array.from({length:16},(_,i)=>file('f'+i)),file('AGENTS.md')])
test('根目录包含目录及全部文件',()=>{
  const root = suggest(items,'')
  assert.equal(root.length,18)
  assert.equal(root[0].path,'中文 目录/')
})
test('同名根文件优先、模糊查找及逐级浏览',()=>{
  assert.equal(suggest(items,'agts')[0].path,'AGENTS.md')
  assert.equal(suggest(items,'中文 目录/')[0].path,'中文 目录/AGENTS.md')
})
test('光标后内容保留，进入和引用目录',()=>{
  assert.deepEqual(insert('a@中!',1,3,items[0],true),['a@中文 目录/!',8])
  assert.deepEqual(insert('a@中!',1,3,items[0],false),['a中文 目录/ !',8])
})

test('目录名、逐级浏览、递归查找及路径边界',()=>{
  const dir = (name,...children)=>({name,type:'directory',children})
  const tree = flatten([dir('Src',dir('lib',file('demo.js')),file('main.js')),
    dir('Src2',file('demo.js'))])
  const paths = text=>suggest(tree,text).map(item=>item.path)
  assert.ok(paths('src').includes('Src/lib/'))
  assert.deepEqual(paths('src/'),['Src/lib/','Src/main.js'])
  assert.deepEqual(paths('Src/demo'),['Src/lib/demo.js'])
  assert.deepEqual(paths('src/LIB/'),['Src/lib/demo.js'])
  assert.deepEqual(paths('src/lib'),['Src/lib/','Src/lib/demo.js'])
})

test('精确目录大小写优先，递归搜索不跨同名目录',()=>{
  const tree = flatten(['src','Src'].map((name,i)=>({
    type:'directory',name,children:[file(i?'a.js':'z.js')]
  })))
  const paths = text=>suggest(tree,text).map(item=>item.path)
  assert.deepEqual(paths('src/'),['src/z.js'])
  assert.deepEqual(paths('Src/js'),['Src/a.js'])
  assert.deepEqual(paths('SRC/js'),['Src/a.js','src/z.js'])
})

test('分页保持全局排名，可返回上一页，无遗漏或重复',()=>{
  const tree = flatten([...Array.from({length:1000},(_,i)=>file('test'+(999-i))),file('test')])
  const first = suggest(tree,'test')
  assert.equal(first[0].path,'test')
  const all = []
  let page = first
  while (page) {
    const files = page.filter(row=>!row.pages)
    assert.ok(files.length<=100 && files.length>0)
    all.push(...files)
    assert.ok(all.length<=tree.length)
    const next = page.find(row=>row.path==='下一页 →')
    page = next ? suggest(tree,'test',next.pages) : null
    if (page && all.length===100) assert.deepEqual(suggest(tree,'test',page.at(-1).pages),first)
  }
  assert.deepEqual(all,tree.sort((a,b)=>a.path.localeCompare(b.path)))
})
