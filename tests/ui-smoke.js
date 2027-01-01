// Optional Node smoke test of frontend state (mock DOM, no visual rendering).
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,".."),html=fs.readFileSync(path.join(root,"index.html"),"utf8"),elements={};
class Element{
  constructor(id=""){this.id=id;this.textContent="";this.innerHTML="";this.value="";this.dataset={};this.hidden=false;this.disabled=false;this.classList={toggle(){}}}
  click(){}
}
for(const m of html.matchAll(/id="([^"]+)"/g))elements[m[1]]=new Element(m[1]);
const map=new Map(),context=vm.createContext({document:{getElementById:id=>{assert.ok(elements[id],id);return elements[id]},querySelectorAll:()=>[],createElement:()=>new Element()},localStorage:{getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v)},URL,Blob,Intl,Date,console,confirm:()=>true,setTimeout:()=>0,clearTimeout:()=>{}});
context.window=context;context.scrollTo=()=>{};
for(const p of ["data/sample.js","engine.js","app.js"])vm.runInContext(fs.readFileSync(path.join(root,p),"utf8"),context);
(async()=>{
  assert.equal(elements.state.value,"Karnataka");assert.equal(elements.commodity.value,"Ragi");
  assert.equal(elements.bestMarket.textContent,"Mandya");assert.match(elements.freshCount.textContent,/4 eligible/);
  const original=elements.bestNet.textContent;
  elements.quantity.value="1000";elements.quantityUnit.value="kg";elements.quantity.oninput();assert.equal(elements.bestNet.textContent,original);
  elements.cultivation.value="20000";elements.cultivation.oninput();assert.equal(elements.netLabel.textContent,"ESTIMATED PROFIT");
  elements.saveScenario.onclick();assert.ok(map.size);elements.exportCSV.onclick();
  const csv=fs.readFileSync(path.join(root,"data/sample_prices.csv"),"utf8");
  elements.csvFile.files=[{name:"sample_prices.csv",size:Buffer.byteLength(csv),text:async()=>csv}];
  elements.importUnit.value="quintal";elements.importRef.value="2026-12-30";
  await elements.importBtn.onclick();assert.equal(elements.bestMarket.textContent,"—");assert.match(elements.importSummary.innerHTML,/96 valid/);
  elements.resetDemo.onclick();assert.equal(elements.bestMarket.textContent,"Mandya");
  console.log("Dashboard smoke checks passed: ranking, units, cultivation, save, export, validation, reset.");
})().catch(e=>{console.error(e);process.exitCode=1});
