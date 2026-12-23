export const fmt = x => Number(x).toLocaleString('en-IN',{maximumFractionDigits:2});
export function analyse(input){
 if(!input || typeof input.company!=='string' || !Array.isArray(input.filings))throw Error('Choose a JSON object with a company name and a filings array.');
 const issues=[], rows=[], ids=new Map(), accounts=new Map(), events=new Map(), loans=[];
 const issue=s=>issues.push(s);
 const add=(year,text)=>{if(!events.has(year))events.set(year,[]);events.get(year).push(text)};
 for(const raw of input.filings){
  if(!raw || typeof raw.id!=='string'||typeof raw.form!=='string'||typeof raw.filed!=='string'){issue('Skipped a malformed filing.');continue}
  let date=raw.filed.replace(/^(\d{2})\/(\d{2})\/(\d{4})$/,'$3-$2-$1');
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date){issue(raw.id+': invalid filing date; skipped.');continue}
  if(date!==raw.filed)issue(raw.id+': converted DD/MM/YYYY to ISO format.');
  const r={...raw,filed:date};
  if(ids.has(r.id)){const previous=ids.get(r.id);issue(r.id+(JSON.stringify(previous)===JSON.stringify(r)?': duplicate removed.':': conflicting duplicate ID; kept first record for review.'));continue}
  ids.set(r.id,r);rows.push(r);
 }
 rows.sort((a,b)=>a.filed.localeCompare(b.filed));
 for(const r of rows){
  const y=r.filed.slice(0,4);
  if(r.form==='Accounts'){
   if(!/^\d{4}-\d{2}$/.test(r.financial_year||'')||!['rupees','lakhs','crores'].includes(r.unit)||!Number.isFinite(r.revenue)||!Number.isFinite(r.profit)){issue(r.id+': invalid account values or unit; excluded.');continue}
   const factor={rupees:0.00001,lakhs:1,crores:100}[r.unit];const a={...r,revenue:r.revenue*factor,profit:r.profit*factor};
   if(r.unit!=='lakhs')issue(r.id+': converted '+r.unit+' to lakh.');
   const prior=accounts.get(r.financial_year);
   if(!prior)accounts.set(r.financial_year,a);
   else if(r.note==='Revised'){accounts.set(r.financial_year,a);issue(r.id+': revised accounts replace '+prior.id+' for FY '+r.financial_year+'.');}
   else issue(r.id+': multiple account filings for '+r.financial_year+'; kept earlier filing pending clarification.');
  }else if(r.form==='Incorporation')add(y,'Incorporated with '+(Array.isArray(r.directors)?r.directors.join(' and '):'directors unspecified')+'; capital ₹'+fmt(r.capital_inr||0)+'.');
  else if(r.form==='Annual return')add(y,'Annual return for FY '+r.financial_year+' reports '+r.shareholders+' shareholders.');
  else if(r.form==='Share allotment')add(y,'Raised ₹'+fmt(r.raised_inr/100000)+' lakh through a share allotment.');
  else if(r.form==='Loan registered'){loans.push(r);add(y,'Registered ₹'+fmt(r.amount_inr/100000)+' lakh loan with '+r.lender+'.');}
  else if(r.form==='Loan repaid'){const later=rows.find(x=>x.form==='Loan registered'&&x.lender===r.lender&&x.amount_inr===r.amount_inr&&x.filed>r.filed);if(later){issue(r.id+': repayment predates matching registration '+later.id+'; loan closure unverified.');add(y,'Reported loan repayment — chronology needs review.');}else add(y,'Reported loan repayment to '+r.lender+'.');}
  else if(r.form==='Director left'||r.form==='Director joined')add(y,r.name+(r.form==='Director left'?' left the board.':' joined the board.'));
  else add(y,r.form+' filed.');
 }
 const years=[...accounts.keys()].sort();const series=[];
 if(years.length){let start=Number(years[0].slice(0,4)),end=Number(years.at(-1).slice(0,4));if(end-start>150)throw Error('Financial year range is too large to display.');for(let y=start;y<=end;y++){let fy=y+'-'+String(y+1).slice(-2);const a=accounts.get(fy);series.push({fy,...(a||{})});if(!a)issue('FY '+fy+': accounts missing; chart leaves a gap.');else add(String(y+1),'FY '+fy+' revenue ₹'+fmt(a.revenue)+' lakh; '+(a.profit<0?'loss':'profit')+' ₹'+fmt(Math.abs(a.profit))+' lakh.');}}
 for(let i=1;i<series.length;i++){let a=series[i-1],b=series[i];if(a.revenue>0&&b.revenue!=null&&(b.revenue/a.revenue<.2||b.revenue/a.revenue>8))issue('FY '+b.fy+': unusual revenue change from FY '+a.fy+'; figures retained as supplied, verify source units.');}
 return {company:input.company,series,events:[...events].sort((a,b)=>a[0].localeCompare(b[0])),issues,total:rows.length};
}
