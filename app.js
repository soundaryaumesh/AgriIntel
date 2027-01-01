"use strict";
const E=window.AgriEngine,D=window.AGRI_DEMO,$=id=>document.getElementById(id),KEY="AgriIntel-v01";
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const money=n=>n===null||!Number.isFinite(n)?"—":new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:0}).format(n);
const today=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-")};
const copy=x=>JSON.parse(JSON.stringify(x));
let dataset={records:copy(D.records),kind:"demo",name:D.source,summary:null,unit:"₹/quintal"},costs=copy(D.costs),latestRows=[],lastRanking=[],toastTimer,storageAvailable=true;
const titles={dashboard:"Market analysis",data:"Data & sources",guide:"How it works"};
function notify(message,error=false){const el=$("alert");el.textContent=message;el.className=error?"toast error":"toast";el.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,5000)}
function page(name){document.querySelectorAll(".page").forEach(e=>e.classList.toggle("active",e.id===name));document.querySelectorAll(".nav").forEach(e=>e.classList.toggle("active",e.dataset.page===name));$("pageTitle").textContent=titles[name];window.scrollTo({top:0,behavior:"instant"});if(name==="data")renderDataset()}
function fillSelect(id,values,preferred){
  const el=$(id),unique=E.unique(values),desired=preferred??el.value;el.innerHTML=unique.map(v=>'<option value="'+esc(v)+'">'+esc(v)+'</option>').join("");
  el.value=unique.includes(desired)?desired:(unique[0]??"");return el.value;
}
function refreshFilters(preferred={}){
  const rows=dataset.records;
  const state=fillSelect("state",rows.map(r=>r.state),preferred.state);
  const inState=rows.filter(r=>r.state===state);
  const commodity=fillSelect("commodity",inState.map(r=>r.commodity),preferred.commodity);
  const inCrop=inState.filter(r=>r.commodity===commodity);
  const variety=fillSelect("variety",inCrop.map(r=>r.variety),preferred.variety);
  const inVariety=inCrop.filter(r=>r.variety===variety);
  fillSelect("grade",inVariety.map(r=>r.grade),preferred.grade);
  renderMarkets();
}
function scenario(){
  return {state:$("state").value,commodity:$("commodity").value,variety:$("variety").value,grade:$("grade").value,quantity:$("quantity").value,quantityUnit:$("quantityUnit").value,referenceDate:$("referenceDate").value,maxAge:Number($("maxAge").value),rate:$("rate").value,fee:$("fee").value,cultivation:$("cultivation").value};
}
function selectedRecords(s=scenario()){return E.selection(dataset.records,s.state,s.commodity,s.variety,s.grade)}
function renderMarkets(){
  try{
    const s=scenario();if($("maxAge").value==="")throw Error("Enter a freshness limit.");
    latestRows=E.latestByMarket(selectedRecords(s),s.referenceDate,s.maxAge);
    $("costRows").innerHTML=latestRows.length?latestRows.map((r,i)=>{
      const c=costs[r.key]||{};
      return '<tr><td><b>'+esc(r.market)+'</b><small>'+esc(r.district)+'</small></td><td>'+esc(r.date)+'<small>'+r.age+' days old</small></td><td>'+money(r.modal)+'</td><td><input aria-label="Round trip km for '+esc(r.market)+'" type="number" min="0" step="0.1" data-cost="distance" data-row="'+i+'" value="'+esc(c.distance??"")+'" placeholder="Required"></td><td><input aria-label="Handling cost for '+esc(r.market)+'" type="number" min="0" step="0.01" data-cost="handling" data-row="'+i+'" value="'+esc(c.handling??"")+'" placeholder="Required"></td></tr>';
    }).join(""):'<tr><td colspan="5">No observations on or before this date.</td></tr>';
    const previous=$("trendMarket").value;$("trendMarket").innerHTML=latestRows.map((r,i)=>'<option value="'+i+'">'+esc(r.market)+' · '+esc(r.district)+'</option>').join("");
    $("trendMarket").value=latestRows[Number(previous)]?previous:"0";renderResults();
  }catch(e){latestRows=[];$("costRows").innerHTML='<tr><td colspan="5">'+esc(e.message)+'</td></tr>';clearResults(e.message)}
}
function sourceNotice(){
  const demo=dataset.kind!=="imported";
  $("sourceBadge").textContent=demo?"DEMO DATA":"IMPORTED CSV";
  $("sourceBadge").className="source-badge"+(demo?"":" real");
  $("dataNotice").className="notice"+(demo?"":" real");
  $("dataNotice").innerHTML=demo?'<b>Illustrative data only.</b> Market prices, travel distances and costs are synthetic examples, not actual offers. Import a recent official CSV for reported prices.':'<b>Imported data:</b> '+esc(dataset.name)+' · '+dataset.records.length+' valid records. These are user-supplied records, not a verified live feed. Confirm date, unit and market price before selling.';
}
function statusBadge(r){
  if(r.stale)return '<span class="badge stale">STALE · '+r.age+'d</span>';
  if(r.net===null)return '<span class="badge missing">COSTS MISSING</span>';
  return '<span class="badge fresh">FRESH · '+r.age+'d</span>';
}
function clearResults(message){
  lastRanking=[];$("bestMarket").textContent="—";$("bestDistrict").textContent="No eligible market";$("bestNet").textContent="—";$("advantage").textContent="—";$("compared").textContent=latestRows.length;$("freshCount").textContent="Check scenario";
  $("whyTitle").textContent="No recommendation";$("whyText").textContent=message;$("kannadaInsight").textContent="ಮಾಹಿತಿ ಅಪೂರ್ಣವಾಗಿದೆ. ದಯವಿಟ್ಟು ವಿವರಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.";
  $("resultRows").innerHTML='<tr><td colspan="7">'+esc(message)+'</td></tr>';$("barChart").innerHTML="";$("exportCSV").disabled=true;$("trendChart").innerHTML="";$("trendComment").textContent=message;
}
function renderResults(){
  let ranking,s;
  try{
    s=scenario();
    // Validate scenario even when no eligible market exists.
    E.compute({modal:1,min:1,max:1,stale:false},s,{distance:0,handling:0});
    ranking=E.rank(latestRows,s,costs);
  }catch(e){clearResults(e.message);return}
  lastRanking=ranking;const eligible=ranking.filter(r=>r.eligible),best=eligible[0],second=eligible[1],withCult=s.cultivation.trim()!=="";
  $("netLabel").textContent=withCult?"ESTIMATED PROFIT":"NET SALE PROCEEDS";$("bestNetSub").textContent=withCult?"After cultivation and sale costs":"After travel and fees";
  $("compared").textContent=ranking.length;$("freshCount").textContent=eligible.length+" eligible · "+(ranking.length-eligible.length)+" excluded";
  $("bestMarket").textContent=best?.market??"—";$("bestDistrict").textContent=best?.district??"No eligible market";$("bestNet").textContent=best?money(withCult?best.profit:best.net):"—";
  $("advantage").textContent=best&&second?money(best.net-second.net):"—";$("advantageSub").textContent=second?"vs "+second.market:"Need two eligible markets";
  $("summaryLabel").textContent=(withCult?"Profit estimates":"Net sale estimates")+" · as of "+s.referenceDate;
  if(best){
    $("whyTitle").textContent=best.market+" has the highest estimated net proceeds";
    const highest=eligible.reduce((a,b)=>a.modal>=b.modal?a:b);
    const reason=highest.market!==best.market?" Although "+highest.market+" has the highest modal price, "+best.market+" leaves more after costs.":" It also has the highest modal price among eligible markets.";
    $("whyText").textContent="At "+money(best.modal)+" per quintal for "+best.q.toFixed(2)+" quintals, estimated gross sale is "+money(best.gross)+". Travel, fees and handling total "+money(best.totalCost)+", leaving "+money(best.net)+"."+reason+(dataset.kind!=="imported"?" These are illustrative figures only.":" Verify actual market price and costs before travelling.");
    $("kannadaInsight").textContent="ಅಂದಾಜಿನ ಪ್ರಕಾರ "+best.market+" ಮಾರುಕಟ್ಟೆಯಲ್ಲಿ ಹೆಚ್ಚು ನಿವ್ವಳ ಆದಾಯ ಸಿಗಬಹುದು: "+money(best.net)+". ಸಾಗಾಟ ಮತ್ತು ಶುಲ್ಕಗಳನ್ನು ಲೆಕ್ಕಿಸಲಾಗಿದೆ. "+(dataset.kind!=="imported"?"ಇವು ಉದಾಹರಣೆಯ ದರಗಳು ಮಾತ್ರ.":"ಮಾರಾಟಕ್ಕೂ ಮುನ್ನ ನಿಜವಾದ ಬೆಲೆ ಮತ್ತು ವೆಚ್ಚವನ್ನು ಪರಿಶೀಲಿಸಿ.");
  }else{
    $("whyTitle").textContent="No eligible market yet";$("whyText").textContent="Enter travel and handling costs for a market with a price inside the selected freshness window.";$("kannadaInsight").textContent="ದಯವಿಟ್ಟು ಸಾಗಾಟದ ದೂರ, ವೆಚ್ಚ ಮತ್ತು ಇತ್ತೀಚಿನ ಬೆಲೆಯನ್ನು ಪರಿಶೀಲಿಸಿ.";
  }
  $("resultRows").innerHTML=ranking.length?ranking.map(r=>{
    const first=best&&r.key===best.key;
    const cost=r.net===null?null:r.totalCost;
    return '<tr><td><b>'+esc(r.market)+'</b>'+(first?'<span class="badge best">BEST</span>':'')+'<small>'+esc(r.district)+' · '+esc(r.date)+'</small>'+statusBadge(r)+(r.reason?'<small>'+esc(r.reason)+'</small>':'')+'</td><td>'+money(r.modal)+'</td><td>'+money(r.gross)+'</td><td>'+money(cost)+'</td><td class="'+(r.net!==null&&r.net<0?"negative":"positive")+'"><b>'+money(r.net)+'</b></td><td>'+money(r.profit)+'</td><td>'+ (r.net===null?"—":money(r.lower)+" to "+money(r.upper))+'</td></tr>';
  }).join(""):'<tr><td colspan="7">No matching markets.</td></tr>';
  const max=Math.max(1,...eligible.map(r=>Math.abs(withCult?r.profit:r.net)));
  $("barChart").innerHTML=eligible.length?eligible.map((r,i)=>{
    const value=withCult?r.profit:r.net;
    return '<div class="bar"><span class="bar-label" title="'+esc(r.market)+'">'+esc(r.market)+'</span><div class="track"><div class="fill '+(value<0?"neg":i===0?"best":"")+'" style="width:'+Math.min(100,Math.abs(value)/max*100).toFixed(2)+'%"></div></div><span class="bar-value '+(value<0?"negative":"")+'">'+money(value)+'</span></div>';
  }).join(""):'<p class="hint">Add valid market costs to view the ranking chart.</p>';
  $("exportCSV").disabled=!ranking.length;renderTrend();
}
function renderTrend(){
  const row=latestRows[Number($("trendMarket").value)];if(!row){$("trendChart").textContent="No history to display.";$("trendComment").textContent="";return}
  const observations=selectedRecords().filter(r=>E.marketKey(r)===row.key&&r.date<=$("referenceDate").value).sort((a,b)=>a.date.localeCompare(b.date)).slice(-90);
  if(observations.length<2){$("trendChart").innerHTML='<p>Only '+observations.length+' observation available. Add historical CSV rows for a trend.</p>';$("trendComment").textContent="No forecast is available.";return}
  const min=Math.min(...observations.map(r=>r.modal)),max=Math.max(...observations.map(r=>r.modal)),span=Math.max(1,max-min),left=55,right=775,top=22,bottom=193,first=Date.parse(observations[0].date),last=Date.parse(observations[observations.length-1].date);
  const px=r=>left+(Date.parse(r.date)-first)/Math.max(86400000,last-first)*(right-left),py=r=>bottom-(r.modal-min)/span*(bottom-top);
  const path=observations.map((r,i)=>(i?"L":"M")+px(r).toFixed(2)+","+py(r).toFixed(2)).join(" ");
  let grid="";[0,.5,1].forEach(v=>{const y=bottom-v*(bottom-top);grid+='<line class="grid" x1="'+left+'" x2="'+right+'" y1="'+y+'" y2="'+y+'"/><text x="4" y="'+(y+4)+'">'+Math.round(min+span*v)+'</text>'});
  const circles=observations.map(r=>'<circle class="dot" cx="'+px(r).toFixed(2)+'" cy="'+py(r).toFixed(2)+'" r="4"><title>'+esc(r.date)+": "+money(r.modal)+'/qtl</title></circle>').join("");
  $("trendChart").innerHTML='<svg viewBox="0 0 800 222" role="img" aria-label="Historical modal prices for '+esc(row.market)+'">'+grid+'<path class="line" d="'+path+'"/>'+circles+'<text x="'+left+'" y="214">'+esc(observations[0].date)+'</text><text x="'+(right-65)+'" y="214">'+esc(observations[observations.length-1].date)+'</text></svg>';
  $("trendComment").textContent=observations.length+" observations · ₹/quintal · "+(dataset.kind!=="imported"?"Synthetic example. ":"Imported data. ")+"This shows observed prices only.";
}
function renderDataset(){
  const dates=dataset.records.map(r=>r.date).sort();
  $("datasetInfo").innerHTML='<div><small>Source</small><b>'+esc(dataset.name)+'</b></div><div><small>Records and units</small><b>'+dataset.records.length+' · ₹/quintal normalized</b></div><div><small>Observation dates</small><b>'+esc(dates[0]??"—")+' to '+esc(dates[dates.length-1]??"—")+'</b></div>';
  $("previewRows").innerHTML=dataset.records.slice(-12).map(r=>'<tr><td><b>'+esc(r.market)+'</b><small>'+esc(r.district)+'</small></td><td>'+esc(r.commodity)+' / '+esc(r.variety)+'</td><td>'+esc(r.grade)+'</td><td>'+esc(r.date)+'</td><td>'+money(r.min)+'</td><td>'+money(r.modal)+'</td><td>'+money(r.max)+'</td></tr>').join("");
  const v=dataset.summary;$("importSummary").hidden=!v;
  if(v)$("importSummary").innerHTML='<b>Validation result</b><p>'+v.accepted+' valid of '+v.total+' rows; '+v.rejected+' rejected; '+v.duplicates+' exact duplicates removed.</p>'+ (v.issues.length?'<ul>'+v.issues.map(i=>'<li>Data row '+i.row+': '+esc(i.reason)+'</li>').join("")+'</ul>':'');
}
function save(show=true){
  try{localStorage.setItem(KEY,JSON.stringify({dataset,costs,scenario:scenario()}));storageAvailable=true;if(show)notify("Scenario saved in this browser.")}
  catch(e){storageAvailable=false;if(show)notify("Browser storage unavailable or full. Export a CSV report before closing.",true)}
}
function restore(){
  let saved=null;try{saved=JSON.parse(localStorage.getItem(KEY)||"null")}catch(e){}
  if(saved?.dataset?.records?.length&&saved.dataset.records.length<=5000){dataset=saved.dataset;costs=saved.costs||{}}
  const s=saved?.scenario||{state:"Karnataka",commodity:"Ragi",variety:"Local",grade:"FAQ",quantity:10,quantityUnit:"quintal",referenceDate:D.reference,maxAge:2,rate:15,fee:2,cultivation:""};
  for(const id of ["quantity","quantityUnit","referenceDate","maxAge","rate","fee","cultivation"])$(id).value=s[id]??"";
  $("importRef").value=today();
  sourceNotice();refreshFilters(s);renderDataset();
}
function download(filename,contents,type){
  const url=URL.createObjectURL(new Blob([contents],{type}));const a=document.createElement("a");a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
}
function exportReport(){
  const s=scenario(),header=["Source","State","District","Market","Commodity","Variety","Grade","Price date","Age days","Quantity quintals","Modal price INR/quintal","Gross INR","Round trip km","Transport INR","Commission INR","Handling INR","Net proceeds INR","Cultivation cost INR","Profit INR","Lower estimate INR","Upper estimate INR","Status"];
  const rows=lastRanking.map(r=>[dataset.name,r.state,r.district,r.market,r.commodity,r.variety,r.grade,r.date,r.age,r.q,r.modal,r.gross, E.number(costs[r.key]?.distance) || (E.number(costs[r.key]?.distance)===0?0:null),r.transport??null,r.commission??null,r.handling??null,r.net,s.cultivation===""?null:Number(s.cultivation),r.profit,r.lower??null,r.upper??null,r.eligible?"Eligible":r.reason]);
  download("agriintel-market-comparison.csv","\uFEFF"+E.toCSV([header,...rows]),"text/csv;charset=utf-8");notify("CSV report downloaded.");
}
document.querySelectorAll(".nav").forEach(b=>b.onclick=()=>page(b.dataset.page));
$("topImport").onclick=()=>page("data");
for(const id of ["state","commodity","variety","grade"])$(id).onchange=()=>refreshFilters();
for(const id of ["referenceDate","maxAge"])$(id).onchange=()=>renderMarkets();
for(const id of ["quantity","quantityUnit","rate","fee","cultivation"])$(id).oninput=()=>renderResults();
$("trendMarket").onchange=renderTrend;
$("costRows").oninput=e=>{
  const field=e.target.dataset.cost,idx=Number(e.target.dataset.row);
  if(field&&latestRows[idx]){const k=latestRows[idx].key;costs[k]={...(costs[k]||{}),[field]:e.target.value};renderResults()}
};
$("saveScenario").onclick=()=>save(true);
$("toggleKannada").onclick=()=>{$("kannadaInsight").hidden=!$("kannadaInsight").hidden};
$("exportCSV").onclick=exportReport;
$("importBtn").onclick=async()=>{
  const f=$("csvFile").files[0];if(!f){notify("Select a CSV file first.",true);return}
  if(f.size>2_000_000){notify("File exceeds 2 MB. Filter the dataset first.",true);return}
  try{
    const result=E.importCSV(await f.text(),$("importUnit").value,$("importRef").value);
    if(!confirm("Use "+result.summary.accepted+" validated records? Previously entered market costs will be cleared."))return;
    const demo=/sample[_-]?prices\.csv/i.test(f.name);dataset={records:result.records,kind:demo?"demo":"imported",name:demo?"Imported synthetic example CSV":"Imported "+f.name,summary:result.summary,unit:"₹/quintal"};
    costs={};$("referenceDate").value=$("importRef").value;$("maxAge").value=7;$("cultivation").value="";sourceNotice();refreshFilters();renderDataset();save(false);notify(result.summary.accepted+" valid rows imported; enter costs to rank markets.");
  }catch(e){notify(e.message,true)}
};
$("resetDemo").onclick=()=>{
  if(!confirm("Restore synthetic example data and reset the current scenario?"))return;
  dataset={records:copy(D.records),kind:"demo",name:D.source,summary:null,unit:"₹/quintal"};costs=copy(D.costs);
  $("quantity").value=10;$("quantityUnit").value="quintal";$("referenceDate").value=D.reference;$("maxAge").value=2;$("rate").value=15;$("fee").value=2;$("cultivation").value="";
  sourceNotice();refreshFilters({state:"Karnataka",commodity:"Ragi",variety:"Local",grade:"FAQ"});renderDataset();save(false);notify("Example data restored.");
};
restore();
