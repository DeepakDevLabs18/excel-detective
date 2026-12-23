// Select worksheet XML from common, unencrypted XLSX packages.
async function sheets(buffer){
 const d=new DataView(buffer),u16=p=>d.getUint16(p,true),u32=p=>d.getUint32(p,true)
 let end=d.byteLength-22
 while(end>=Math.max(0,d.byteLength-65557)&&u32(end)!==0x06054b50)end--
 if(end<Math.max(0,d.byteLength-65557))throw Error('Expected an XLSX archive.')
 const decoder=new TextDecoder(),result=[]
 let pos=u32(end+16),budget=12000000
 for(let n=0;n<u16(end+10);n++){
  if(u32(pos)!==0x02014b50)throw Error('Invalid ZIP directory.')
  const length=u16(pos+28),name=decoder.decode(new Uint8Array(buffer,pos+46,length))
  if(/^xl\/worksheets\/sheet\d+\.xml$/.test(name)||name==='xl/workbook.xml'){
   const local=u32(pos+42),method=u16(pos+10)
   if(u16(pos+8)&1||![0,8].includes(method)||u32(local)!==0x04034b50)throw Error('Unsupported ZIP entry.')
   const start=local+30+u16(local+26)+u16(local+28)
   let stream=new Blob([new Uint8Array(buffer,start,u32(pos+20))]).stream()
   if(method===8)stream=stream.pipeThrough(new DecompressionStream('deflate-raw'))
   const reader=stream.getReader(),chunks=[]
   while(true){
    const {done,value}=await reader.read()
    if(done)break
    budget-=value.length
    if(budget<0){await reader.cancel();throw Error('Workbook exceeds 12 MB XML limit.')}
    chunks.push(value)
   }
   const xml=await new Blob(chunks).text()
   if(/<!DOCTYPE/i.test(xml))throw Error('Unsupported XML document.')
   const doc=new DOMParser().parseFromString(xml,'application/xml')
   if(doc.querySelector('parsererror'))throw Error('Malformed sheet XML.')
   result.push([name,doc])
  }
  pos+=46+length+u16(pos+30)+u16(pos+32)
 }
 if(!result.length)throw Error('No standard worksheet XML found.')
 return result
}
function analyze(text){
 const formulas=[],errors=[]
 for(const line of text.split(/\r?\n/)){
  const m=line.match(/^\s*([A-Z]{1,3}\d+)\s*=\s*(.*)$/i)
  if(!m)continue
  const cell=m[1].toUpperCase(),formula=m[2]
  const refs=[...new Set(formula.toUpperCase().replace(/"[^"]*"/g,'').replace(/\$/g,'').match(/\b[A-Z]{1,3}\d+\b(?!\s*[(!])/g)||[])]
  if(/#(REF!|DIV\/0!|VALUE!|N\/A|NAME\?|NUM!|NULL!)/i.test(formula))errors.push(cell+' · error literal')
  if(refs.includes(cell)&&!formula.includes('!'))errors.push(cell+' · possible self reference')
  formulas.push({cell,formula,refs})
 }
 return {formulas,errors}
}
const tool={
 sample:'C2 = A2*B2\nC3 = SUM(C2:C2)\nD4 = D4+1\nE5 = #REF!+1',
 async run(text,files){
  if(!files.length){
   const result=analyze(text)
   if(!result.formulas.length)throw Error('Enter one formula per line like C2 = A2*B2.')
   return result
  }
  const out={hiddenSheets:[],worksheets:[]}
  for(const [name,doc] of await sheets(await files[0].arrayBuffer())){
   const all=tag=>Array.from(doc.getElementsByTagNameNS('*',tag))
   for(const s of all('sheet'))if(/hidden/i.test(s.getAttribute('state')))out.hiddenSheets.push(s.getAttribute('name'))
   if(name==='xl/workbook.xml')continue
   const lines=[],cachedErrors=[]
   for(const cell of all('c')){
    const address=cell.getAttribute('r'),f=cell.getElementsByTagNameNS('*','f')[0]
    if(f)lines.push(address+' = '+(f.textContent||'[shared formula]').replace(/\s+/g,' '))
    if(cell.getAttribute('t')==='e')cachedErrors.push(address+' · '+cell.textContent)
   }
   out.worksheets.push({name,cachedErrors,...analyze(lines.join('\n'))})
  }
  return out
 }
}
