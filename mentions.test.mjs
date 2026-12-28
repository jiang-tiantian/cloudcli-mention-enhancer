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
