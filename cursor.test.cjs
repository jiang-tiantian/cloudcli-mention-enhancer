const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const {join} = require('node:path')

for (const dir of ['src','@scope','a@b'])
for (const steps of ['click-tab','click-click','tab-tab']) test('连续展开目录 '+dir+' '+steps, {skip:!process.env.TEST_MENTION_DOM}, async t=>{
  const {JSDOM} = require('jsdom')
  const dom = new JSDOM('<div id="root"></div>',{pretendToBeVisual:true})
  global.window = dom.window
  global.document = window.document
  global.requestAnimationFrame = window.requestAnimationFrame.bind(window)
  const f = require('react')
  const s = require('react/jsx-runtime')
  const root = require('react-dom/client').createRoot(document.getElementById('root'))
  t.after(()=>{root.unmount();window.close()})
  const {patch} = await import('./patch.mjs')
  const asset = join(process.env.TEST_CLOUDCLI_ROOT,'dist/assets/index-DxVtTbEa.js')
  const js = patch(fs.readFileSync(asset,'utf8'))
  const a = js.indexOf('gL=function flatten')
  const hook = js.slice(a,js.indexOf('const bL="chat-input-history"',a))
  const menu = js.slice(js.indexOf('pe&&he.length>0&&s.jsx("div",{ref:Ft'),js.indexOf(',s.jsx(Hdt,{commands:Ne'))
  const tree = [{type:'directory',name:dir,children:[
    {type:'directory',name:'sub',children:[{name:'inner.md',type:'file'}]}
  ]}]
  const paginate = dir==='src' && steps==='click-tab'
  if (paginate) tree.push(...Array.from({length:100},(_,i)=>({type:'file',name:'f'+i})))
  const ge = {getFiles:async()=>({ok:true,json:async()=>tree})}
  const useMention = Function('f','ge','Uz','const '+hook+';return Nwe')(f,ge,x=>x)
  const renderMenu = Function('s','pe','he','Ae','ke','Ft','Nt','return '+menu)
  function App(){
    const [input,setInput] = f.useState('@')
    const textareaRef = f.useRef(null)
    const h = useMention({selectedProject:{projectId:'test'},input,setInput,textareaRef})
    return f.createElement('div',null,f.createElement('textarea',{
      ref:textareaRef,value:input,onChange:e=>setInput(e.target.value),
      onKeyDown:h.handleFileMentionsKeyDown,
      onSelect:e=>h.setCursorPosition(e.target.selectionStart)
    }),renderMenu(s,h.showFileDropdown,h.filteredFiles,h.selectedFileIndex,h.selectFile,null,null))
  }
  const wait = ()=>new Promise(resolve=>setTimeout(resolve,80))
  root.render(f.createElement(App))
  await wait()
  const ta = document.querySelector('textarea')
  ta.focus()
  ta.setSelectionRange(1,1)
  const key = key=>ta.dispatchEvent(new window.KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}))
  key('ArrowRight')
  await wait()
  function assertHighlighted(index) {
    const rows = [...document.querySelectorAll('[title]')]
    const selected = rows.filter(row=>row.parentElement.classList.contains('bg-primary/8'))
    assert.equal(selected.length,1)
    assert.equal(selected[0],rows[index])
  }
  assertHighlighted(0)
  if (paginate) {
    key('ArrowDown')
    await wait()
    assertHighlighted(1)
    assert.equal(document.querySelectorAll('[title]').length,101)
    document.querySelector('[title="下一页 →"]').click()
    await wait()
    assert.equal(ta.value,'@')
    assert.equal(document.querySelectorAll('[title]').length,2)
    assertHighlighted(0)
    key('ArrowUp')
    await wait()
    key('Enter')
    await wait()
    assert.equal(ta.value,'@')
    assert.equal(document.querySelectorAll('[title]').length,101)
  }
  if (steps.startsWith('tab')) key('Tab')
  else document.querySelector('[title="'+dir+'/"]').click()
  await wait()
  assert.equal(ta.value, '@'+dir+'/')
  assertHighlighted(0)
  if (steps.endsWith('tab')) key('Tab')
  else document.querySelector('[title="'+dir+'/sub/"]').click()
  await wait()
  assert.equal(ta.value, '@'+dir+'/sub/')
  assert.ok(document.querySelector('[title="'+dir+'/sub/inner.md"]'))
  assertHighlighted(0)
  key('Enter')
  await wait()
  assert.equal(ta.value,dir+'/sub/inner.md ')
})
