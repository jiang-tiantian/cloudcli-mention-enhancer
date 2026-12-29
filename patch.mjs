import {flatten, suggest, insert} from './mentions.mjs'

export function patch(source) {
  function replace(from, to) {
    const pos = source.indexOf(from)
    if (pos < 0 || source.lastIndexOf(from) !== pos) throw Error('Unexpected bundle: ' + from.slice(0,40))
    source = source.slice(0,pos) + to + source.slice(pos+from.length)
  }
  function section(start, end, to) {
    const i = source.indexOf(start), j = source.indexOf(end,i)
    if (i < 0 || j < i || j-i > 1000) throw Error('Missing section: ' + start)
    replace(source.slice(i,j),to)
  }
  section('gL=(e,t="")=>{let n=[]', ',jwe=', 'gL=' + flatten.toString() + ',mentionSearch=' + suggest.toString())
  replace('M=P.lastIndexOf("@");if(M===-1)', `
    anchor=browseAnchor.current,
    M=anchor && P.startsWith(anchor.prefix) && !P.slice(anchor.prefix.length).includes("@")
      ? anchor.start : P.lastIndexOf("@");
    if(anchor && M!==anchor.start)browseAnchor.current=null;
    if(M===-1)`)
  section('if(N.includes(" ")){m(!1),v(-1);return}v(M)', 'u(U)},[t,b,o]', `
    if(/[\\n\\r\\t]/.test(N)||N.endsWith(" ")){m(!1);v(-1);return}
    const U=mentionSearch(o,N);
    if(N.includes(" ")&&!U.length){m(!1);v(-1);return}
    v(M);m(!0);g(U.length?0:-1);`)
  // React can dispatch select with the old cursor after Tab or a focus change.
  replace('k=f.useRef(null),S=f.useCallback(async P=>{k.current?.abort()',
    'browseAnchor=f.useRef(null),pendingCursor=f.useRef(null),k=f.useRef(null),S=f.useCallback(async P=>{k.current?.abort()')
  replace('selectFile:T,setCursorPosition:x,handleFileMentionsKeyDown:_',
    'selectFile:T,setCursorPosition:f.useCallback(pos=>{if(!pendingCursor.current)x(pos)},[]),handleFileMentionsKeyDown:_')
  section('T=f.useCallback(P=>{const M=t.slice(0,y)', 'r.current&&requestAnimationFrame(()=>{r.current&&(r.current.setSelectionRange(z,z)', `
    T=f.useCallback((P,browse=false)=>{
    if(P.pages){
      const page=mentionSearch(o,t.slice(y+1,b),P.pages);
      u(page);g(page.length?0:-1);
      r.current?.focus();
      return
    }
    const [O,z]=(${insert})(t,y,b,P,browse);
    browseAnchor.current=browse?{start:y,prefix:O.slice(0,z)}:null;
    const pending={};
    pendingCursor.current=pending;
    r.current?.focus();n(O);x(z);g(-1);
    if(!browse){c(G=>G.includes(P.path)?G:[...G,P.path]);m(false);v(-1)}
    `)
  section('r.current&&requestAnimationFrame(()=>{r.current&&(r.current.setSelectionRange(z,z)', '},[t,y,r,n]),_=f.useCallback(P=>p?', `
    requestAnimationFrame(()=>{
      if(pendingCursor.current!==pending)return;
      pendingCursor.current=null;
      if(r.current?.value===O){r.current.setSelectionRange(z,z);x(z)}
      else if(r.current)x(r.current.selectionStart)
    })`)
  replace('[t,y,r,n]),_=f.useCallback(P=>p?', '[t,y,r,n,b,o]),_=f.useCallback(P=>p&&!P.isComposing&&!P.nativeEvent?.isComposing?')
  replace('h>=0?T(d[h]):d.length>0&&T(d[0])',
    'T(d[Math.max(h,0)],P.key==="Tab"&&d[Math.max(h,0)].directory)')
  replace('Xe.stopPropagation(),ke(De)}','Xe.stopPropagation(),ke(De,De.directory&&!Xe.shiftKey)}')
  replace('s.jsx("div",{className:"text-sm font-medium",children:De.name}),s.jsx("div",{className:"font-mono text-xs text-muted-foreground",children:De.path})',
    's.jsx("div",{className:"font-mono text-sm",style:{whiteSpace:"pre",overflowX:"auto"},title:De.path,children:De.path})')
  // Remount the list on page changes to reset its scroll position.
  replace(']},De.path))})', ']},De.pages?"page:"+Ke:"file:"+De.path))},he[0].path)')
  return source
}
