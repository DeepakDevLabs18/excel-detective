import assert from 'node:assert/strict'
import fs from 'node:fs'
function load(name){
 const source=fs.readFileSync(new URL('./tool.js',import.meta.url),'utf8')
 return Function(source+';return tool')()
}
async function sample(name){
 const t=load(name)
 return t.run(t.sample,[],[])
}
const excel=await sample('excel-detective')
assert.equal(excel.errors.length,2)
assert.deepEqual(excel.formulas[0].refs,['A2','B2'])
console.log('excel-detective tests passed')
