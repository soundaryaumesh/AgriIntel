/* AgriIntel calculation and data-validation engine. No network or UI dependencies. */
(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  else root.AgriEngine=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(){
  "use strict";
  const DAY=86400000;
  const key=s=>String(s??"").trim().toLowerCase().replace(/[^a-z0-9]/g,"");
  const identity=r=>[r.state,r.district,r.market,r.commodity,r.variety,r.grade,r.date].map(s=>s.trim().toLowerCase()).join("\u001f");
  const marketKey=r=>[r.state,r.district,r.market].map(s=>s.trim().toLowerCase()).join("\u001f");
  const unique=a=>[...new Set(a)].sort((x,y)=>x.localeCompare(y,"en"));
  const round=n=>Math.round((n+Number.EPSILON)*100)/100;
  function number(v){
    if(typeof v==="number")return Number.isFinite(v)?v:NaN;
    const s=String(v??"").trim();
    if(!s)return NaN;
    if(!/^[+-]?(?:\d+(?:\.\d+)?|\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d{1,2}(?:,\d{2})*,\d{3}(?:\.\d+)?)$/.test(s))return NaN;
    return Number(s.replace(/,/g,""));
  }
  function dateISO(value){
    const s=String(value??"").trim();let y,m,d;
    if(/^\d{4}-\d{2}-\d{2}$/.test(s)) [y,m,d]=s.split("-").map(Number);
    else if(/^\d{1,2}[-/]\d{1,2}[-/]\d{4}$/.test(s)) [d,m,y]=s.split(/[-/]/).map(Number);
    else return null;
    const dt=new Date(Date.UTC(y,m-1,d));
    return y>=1900&&dt.getUTCFullYear()===y&&dt.getUTCMonth()===m-1&&dt.getUTCDate()===d?dt.toISOString().slice(0,10):null;
  }
  function daysBetween(start,end){
    const a=dateISO(start),b=dateISO(end);
    if(!a||!b)throw Error("Invalid comparison date.");
    return Math.floor((Date.parse(b)-Date.parse(a))/DAY);
  }
  function parseCSV(text){
    if(typeof text!=="string"||text.length>2_000_000)throw Error("CSV must be under 2 MB.");
    text=text.replace(/^\uFEFF/,"");let rows=[],row=[],field="",inQuotes=false,closed=false,has=false;
    function finishCell(){row.push(field);field="";closed=false;has=false}
    function finishRow(){finishCell();if(row.some(x=>x.trim()!==""))rows.push(row);row=[];if(rows.length>5001)throw Error("CSV limit: 5,000 data rows. Filter the downloaded dataset first.")}
    for(let i=0;i<text.length;i++){
      let c=text[i];
      if(inQuotes){if(c==='"'){if(text[i+1]==='"'){field+='"';i++}else{inQuotes=false;closed=true}}else field+=c;continue}
      if(c===',' ){finishCell();continue}
      if(c==='\r'||c==='\n'){if(c==='\r'&&text[i+1]==='\n')i++;finishRow();continue}
      if(closed){if(c===' '||c==='\t')continue;throw Error("Unexpected character after a closing quote.")}
      if(c==='"'){if(has||field.trim())throw Error("Unexpected quote inside CSV field.");field="";inQuotes=true;has=true;continue}
      field+=c;has=true;
    }
    if(inQuotes)throw Error("CSV contains an unclosed quote.");
    if(row.length||field.length||has||closed)finishRow();
    if(rows.length<2)throw Error("CSV requires a header and at least one record.");
    return rows;
  }
  const aliases={
    state:["state","statename"],district:["district","districtname"],market:["market","marketname","mandi"],
    commodity:["commodity","commodityname","crop"],variety:["variety","varietyname"],grade:["grade","gradename"],
    date:["arrivaldate","date","pricedate","marketdate"],min:["minprice","minimumprice","minpriceinqtl","minpricersquintal"],
    max:["maxprice","maximumprice","maxpriceinqtl","maxpricersquintal"],modal:["modalprice","modalpriceinqtl","modalpricersquintal","price"]
  };
  function importCSV(text,unit,referenceDate){
    if(!["quintal","kg"].includes(unit))throw Error("Select the unit in the imported CSV: ₹/quintal or ₹/kg.");
    const ref=dateISO(referenceDate);if(!ref)throw Error("Choose a valid reference date.");
    const [h,...raw]=parseCSV(text),headers=h.map(key),map={};
    for(const [field,a] of Object.entries(aliases)){
      const matches=headers.map((v,i)=>a.includes(v)?i:-1).filter(i=>i>=0);
      if(matches.length>1)throw Error("Multiple columns match "+field+". Keep one.");
      map[field]=matches.length?matches[0]:-1;
    }
    const missing=["state","district","market","commodity","variety","grade","date","min","max","modal"].filter(k=>map[k]<0);
    if(missing.length)throw Error("Required columns missing: "+missing.join(", ")+". Download the official daily market-price CSV or use the sample template.");
    const invalid=[],accepted=new Map(),conflicts=new Set();let duplicates=0,conflictRows=0;
    raw.forEach((row,i)=>{
      const line=i+2;
      if(row.length!==h.length){invalid.push({row:line,reason:"Column count differs from header"});return}
      let r={};for(const field of ["state","district","market","commodity","variety","grade"])r[field]=String(row[map[field]]??"").trim();
      if(Object.values(r).some(x=>!x||x.length>100)){invalid.push({row:line,reason:"Missing or oversized identity field"});return}
      r.date=dateISO(row[map.date]);if(!r.date||r.date>ref){invalid.push({row:line,reason:"Invalid date or date after the import reference date"});return}
      const factor=unit==="kg"?100:1;
      for(const f of ["min","max","modal"])r[f]=round(number(row[map[f]])*factor);
      if(![r.min,r.max,r.modal].every(n=>Number.isFinite(n)&&n>0&&n<=100_000_000)||!(r.min<=r.modal&&r.modal<=r.max)){
        invalid.push({row:line,reason:"Prices must be positive and min ≤ modal ≤ max"});return;
      }
      const k=identity(r);
      if(conflicts.has(k)){conflictRows++;invalid.push({row:line,reason:"Conflicting duplicate excluded"});return}
      if(accepted.has(k)){
        const old=accepted.get(k);
        if(["min","modal","max"].every(f=>old.r[f]===r[f])){duplicates++;return}
        accepted.delete(k);conflicts.add(k);conflictRows+=2;
        invalid.push({row:old.line,reason:"Conflicting duplicate excluded"},{row:line,reason:"Conflicting duplicate excluded"});return;
      }
      accepted.set(k,{r,line});
    });
    const records=[...accepted.values()].map(x=>x.r);
    if(!records.length)throw Error("No valid records remain. Check date formats, units and price fields.");
    return {records,summary:{total:raw.length,accepted:records.length,rejected:invalid.length,duplicates,conflictRows,issues:invalid.slice(0,15)}};
  }
  function selection(records,state,commodity,variety,grade){
    const eq=(a,b)=>String(a).toLowerCase()===String(b).toLowerCase();
    return records.filter(r=>eq(r.state,state)&&eq(r.commodity,commodity)&&eq(r.variety,variety)&&eq(r.grade,grade));
  }
  function latestByMarket(records,referenceDate,maxAge){
    const ref=dateISO(referenceDate);if(!ref)throw Error("Invalid reference date.");
    if(!Number.isInteger(maxAge)||maxAge<0||maxAge>365)throw Error("Freshness must be 0–365 days.");
    const found=new Map();
    for(const r of records){
      if(r.date>ref)continue;const k=marketKey(r),old=found.get(k);
      if(!old||r.date>old.date)found.set(k,r);
    }
    return [...found.values()].map(r=>({...r,key:marketKey(r),age:daysBetween(r.date,ref),stale:daysBetween(r.date,ref)>maxAge})).sort((a,b)=>a.market.localeCompare(b.market));
  }
  function compute(row,scenario,cost){
    const quantity=number(scenario.quantity),q=scenario.quantityUnit==="kg"?quantity/100:quantity;
    if(!Number.isFinite(q)||q<=0||q>100000)throw Error("Quantity must be positive and at most 100,000 quintals.");
    const rate=number(scenario.rate),fee=number(scenario.fee),cult=scenario.cultivation===""||scenario.cultivation===null?null:number(scenario.cultivation);
    if(!Number.isFinite(rate)||rate<0||rate>1_000_000||!Number.isFinite(fee)||fee<0||fee>100||
       (cult!==null&&(!Number.isFinite(cult)||cult<0||cult>1_000_000_000_000)))throw Error("Check the transport rate, fee percentage and cultivation cost.");
    const distance=number(cost?.distance),handling=number(cost?.handling);
    const gross=round(q*row.modal);
    if(!Number.isFinite(distance)||distance<0||distance>100000||!Number.isFinite(handling)||handling<0||handling>1_000_000_000)return {...row,q,gross,eligible:false,reason:"Enter travel distance and handling cost",net:null,profit:null};
    const transport=round(distance*rate),commission=round(gross*fee/100),totalCost=round(transport+commission+handling),net=round(gross-totalCost),profit=cult===null?null:round(net-cult);
    const lower=round(q*row.min*(1-fee/100)-transport-handling-(cult??0)),upper=round(q*row.max*(1-fee/100)-transport-handling-(cult??0));
    return {...row,q,gross,transport,commission,handling,totalCost,net,profit,lower,upper,eligible:!row.stale,reason:row.stale?"Price beyond freshness limit":null};
  }
  function rank(rows,scenario,costs){
    const calculated=rows.map(r=>compute(r,scenario,costs[r.key]));
    return calculated.sort((a,b)=>Number(b.eligible)-Number(a.eligible)||((b.net??-Infinity)-(a.net??-Infinity))||a.market.localeCompare(b.market));
  }
  function csvCell(value){
    let s=value===null||value===undefined?"":String(value);
    if(typeof value==="string"&&/^[=+\-@\t\r]/.test(s))s="'"+s;
    return '"'+s.replace(/"/g,'""')+'"';
  }
  function toCSV(rows){return rows.map(r=>r.map(csvCell).join(",")).join("\r\n");}
  return {number,dateISO,daysBetween,parseCSV,importCSV,selection,marketKey,latestByMarket,compute,rank,toCSV,unique,round};
});
