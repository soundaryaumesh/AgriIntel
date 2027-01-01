/* Entirely synthetic demonstration data, not verified market prices. */
window.AGRI_DEMO = (() => {
  const days=["2026-12-24","2026-12-25","2026-12-26","2026-12-27","2026-12-28","2026-12-29","2026-12-30"];
  const markets=[
    ["Bengaluru Rural","Doddaballapura",72,250],
    ["Ramanagara","Channapatna",46,180],
    ["Mandya","Mandya",94,220],
    ["Mysuru","Mysuru",148,300],
    ["Tumakuru","Tumakuru",118,200]
  ];
  const crops=[
    ["Ragi","Local","FAQ",[3440,3260,3540,3500,3610]],
    ["Maize","Yellow","FAQ",[2170,2120,2270,2250,2310]],
    ["Tomato","Local","FAQ",[2150,1900,2330,2450,2580]]
  ];
  const records=[],costs={};
  markets.forEach(([district,market,distance,handling],mi)=>{
    const identity=["Karnataka",district,market].map(x=>x.toLowerCase()).join("\u001f");
    costs[identity]={distance,handling};
    crops.forEach(([commodity,variety,grade,prices],ci)=>{
      days.forEach((date,di)=>{
        if(mi===4&&di>=4)return; // demonstrate freshness and missing observations
        const modal=prices[mi]+[0,25,-35,40,-20,15,0][di]*(ci===2?3:1);
        records.push({state:"Karnataka",district,market,commodity,variety,grade,date,min:modal-120,max:modal+160,modal});
      });
    });
  });
  return {records,costs,reference:"2026-12-30",source:"Synthetic Karnataka demonstration dataset"};
})();
