// Student player receives only the currently applied visuals. No draft text, voice input or history.
;(()=>{
 const codes=__CODES__,originals=new WeakMap()
 let visuals=JSON.parse(document.getElementById('visuals3').textContent)
 function hash(s){
  let h=2166136261
  for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619)
  return (h>>>0).toString(36)
 }
 function scan(){
  const main=document.querySelector('main[data-slide]'),page=Number(main?.dataset.slide)
  if(!page)return []
  const stage=[...main.querySelectorAll('.stage')].find(el=>el.style.display!=='none')
  if(!stage)return []
  const rows=[]
  function walk(el,path){
   if(el.nodeType===1&&el.hasAttribute('data-static'))return
   if(el.nodeType===3||el.tagName==='IMG'){
    const image=el.tagName==='IMG'
    const value=image?el.getAttribute('src'):el.nodeValue
    let row=originals.get(el)
    if(!value?.trim()&&!row)return
    if(!row||row.latest!==value){
     const sig=image?value.length+value.slice(-42):value
     const field=(image?el:el.parentElement).dataset?.field
     row={image,key:(image?'i':'t')+(field?'0.'+field:path)+'-'+hash(sig),base:value,latest:value,node:el,host:image?el:el.parentElement}
     originals.set(el,row)
    }
    rows.push(row);return
   }
   if(el.nodeType!==1||['STYLE','SCRIPT','SVG','CANVAS','TEMPLATE','svg'].includes(el.tagName))return
   el.childNodes.forEach((node,i)=>walk(node,path+'.'+i))
  }
  walk(stage,'0')
  return rows
 }
 function paint(data){
  if(data)visuals=data
  const page=Number(document.querySelector('main')?.dataset.slide),map=visuals[codes[page-1]]||{}
  for(const r of scan()){
   const v=map[r.key]??r.base
   if(v===r.latest||typeof v!=='string')continue
   if(r.image){if(v!==r.base&&!/^data:image\/(jpeg|png|webp);base64,/.test(v))continue;r.node.setAttribute('src',v)}
   else r.node.nodeValue=v
   r.latest=v
  }
 }
 window.SumaVisual={scan,paint}
 function init(){
  const main=document.querySelector('main')
  if(!main){requestAnimationFrame(init);return}
  new MutationObserver(()=>paint()).observe(main,{attributeFilter:['data-position'],attributes:true})
  paint()
 }
 window.addEventListener('message',e=>{
  const channel=document.documentElement.dataset.channel
  if(channel&&e.source===window.opener&&e.data?.channel===channel&&e.data.type==='visuals')paint(e.data.n)
 })
 init()
})()
