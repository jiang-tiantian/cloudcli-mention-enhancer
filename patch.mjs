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
  section('gL=(e,t="")=>{let n=[]', ',jwe=', 'gL=' + flatten.toString())
  section('if(N.includes(" ")){m(!1),v(-1);return}v(M)', 'u(U)},[t,b,o]', `
    if(/[\\n\\r\\t]/.test(N)||N.endsWith(" ")){m(!1);v(-1);return}
    const U=(${suggest})(o,N);
    if(N.includes(" ")&&!U.length){m(!1);v(-1);return}
    v(M);m(!0);g(-1);`)
  section('T=f.useCallback(P=>{const M=t.slice(0,y)', 'r.current&&requestAnimationFrame(()=>{r.current&&(r.current.setSelectionRange(z,z)', `
    T=f.useCallback((P,browse=false)=>{
    const [O,z]=(${insert})(t,y,b,P,browse);
    r.current?.focus();n(O);x(z);g(-1);
    if(!browse){c(G=>G.includes(P.path)?G:[...G,P.path]);m(false);v(-1)}
    `)
  replace('[t,y,r,n]),_=f.useCallback(P=>p?', '[t,y,r,n,b]),_=f.useCallback(P=>p&&!P.isComposing&&!P.nativeEvent?.isComposing?')
  replace('h>=0?T(d[h]):d.length>0&&T(d[0])',
    'T(d[Math.max(h,0)],P.key==="Tab"&&d[Math.max(h,0)].directory)')
  replace('children:De.name}),s.jsx("div",{className:"font-mono text-xs text-muted-foreground",children:De.path})',
    `children:[De.directory?"📁 ":"📄 ",De.name,De.directory?s.jsx("button",{
      type:"button",className:"float-right px-3 text-sm",title:"进入目录 (Tab)",
      onClick:ev=>{ev.preventDefault();ev.stopPropagation();ke(De,true)},children:"进入 →"
    }):null]}),s.jsx("div",{className:"font-mono text-xs text-muted-foreground",children:De.path})`)
  return source
}
