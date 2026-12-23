const $=id=>document.getElementById(id)
const files=$('files'),other=$('other'),input=$('input'),out=$('out'),save=$('save')
let revision=0,report=''
function reset(){
 revision++
 report=''
 $('summary').textContent='Ready to inspect'
 out.textContent=''
 $('chips').replaceChildren()
 save.hidden=true
}
function clearAll(){
 reset()
 files.value=other.value=input.value=''
}
$('clear').onclick=clearAll
$('sample').onclick=()=>{
 clearAll()
 input.value=tool.sample
 run()
}
for(const field of [files,other,input])field.oninput=()=>{
 reset()
 if(field===input)files.value=other.value=''
 else input.value=''
}
async function run(){
 reset()
 const token=revision
 $('summary').textContent='Inspecting…'
 try{
  const a=[...files.files],b=[...other.files],all=[...a,...b]
  const folders=files.hasAttribute('webkitdirectory')
  if(!a.length&&!input.value.trim())throw Error('Select a file or try the sample.')
  if(all.length>5000||all.some(f=>f.size>32*1024*1024)||all.reduce((n,f)=>n+f.size,0)>512*1024*1024)throw Error('Limit of 5,000 files, 32 MiB per file and 512 MiB total.')
  let text=input.value,encoding=''
  if(!input.hidden&&a.length&&!folders&&(document.body.dataset.tool!=='excel-detective'||!a[0].name.toLowerCase().endsWith('.xlsx'))){
   if(a.reduce((n,f)=>n+f.size,0)>1000000)throw Error('Use a text sample under 1 MB.')
   const parts=[]
   for(const f of a){
    const bytes=new Uint8Array(await f.arrayBuffer())
    const charset=bytes[0]===255&&bytes[1]===254?'utf-16le':bytes[0]===254&&bytes[1]===255?'utf-16be':'utf-8'
    const value=new TextDecoder(charset).decode(bytes)
    if(value.includes('\0'))throw Error('Select a text file or check its encoding.')
    parts.push(value)
    encoding=charset
   }
   text=parts.join('\n')
   if(document.body.dataset.tool!=='excel-detective')a.length=0
   else if(!files.files[0].name.toLowerCase().endsWith('.xlsx'))a.length=0
  }
  if(text.length>1000000||text.split('\n').length>30000)throw Error('Use at most 1 million characters and 30,000 lines.')
  const result=await tool.run(text,a,b)
  if(token!==revision)return
  report=JSON.stringify(result,null,2)
  $('summary').textContent='Report ready'+(encoding?' · decoded as '+encoding:'')
  if(Array.isArray(result.colors))for(const c of result.colors){
   const chip=document.createElement('span')
   chip.style.borderTop='28px solid '+c.hex
   chip.textContent=c.hex
   $('chips').append(chip)
  }
  if(result.relationships)for(const item of result.relationships){
   const link=document.createElement('span')
   link.textContent=item
   $('chips').append(link)
  }
  out.textContent=report.slice(0,80000)+(report.length>80000?'\nPreview shortened. Download the complete report.':'')
  save.hidden=false
 }catch(e){if(token===revision)$('summary').textContent='Check input · '+e.message}
}
$('run').onclick=run
save.onclick=()=>{
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([report],{type:'application/json'}))
 a.download=document.body.dataset.tool+'.json'
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
