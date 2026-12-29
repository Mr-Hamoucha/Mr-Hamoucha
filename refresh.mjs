// Regenerate the two profile cards with public GitHub data only.
import {readFileSync,writeFileSync} from 'node:fs'
const user='Mr-Hamoucha'
async function get(url,file) {
  if(process.argv.includes('--offline'))return readFileSync(file,'utf8')
  const res=await fetch(url,{headers:{'User-Agent':user+'-profile'}})
  if(!res.ok)throw Error(url+' '+res.status)
  return res.text()
}
let repos=[]
for(let page=1;;page++){
 const batch=JSON.parse(await get('https://api.github.com/users/'+user+'/repos?per_page=100&page='+page,'repos.json'))
 repos.push(...batch)
 if(batch.length<100)break
}
const html=await get('https://github.com/users/'+user+'/contributions','grid')
const counts=new Map([...html.matchAll(/for="(contribution-day-component-[\d-]+)"[^>]*>\s*([\d,]+|No) contributions? on/g)].map(m=>[m[1],Number(m[2].replaceAll(',',''))||0]))
const days=[...html.matchAll(/<td [^>]*data-date="([\d-]+)"[^>]*id="(contribution-day-component-(\d+)-(\d+))"[^>]*data-level="(\d)"/g)].map(([,date,id,row,col,level])=>({date,x:22+14*col,y:48+14*row,n:counts.get(id),level:+level})).sort((a,b)=>a.date.localeCompare(b.date))
if(days.length<360||days.some(d=>d.n===undefined || !!d.n!==!!d.level))throw Error('Check calendar markup')
const total=days.reduce((s,d)=>s+d.n,0)
let run=0,best=0
for(const d of days){run=d.n?run+1:0;best=Math.max(best,run)}
function card(file,h,body){
 writeFileSync(file+'.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 780 '+h+'" width="780" height="'+h+'" font-family="monospace"><rect width="780" height="'+h+'" rx="16" fill="#09112b"/>'+body+'</svg>\n')
}
const label=(x,y,str,size=15,color='#abbce8')=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+color+'">'+str+'</text>'
const metrics=[['PUBLIC REPOS',repos.length],['STARS',repos.reduce((s,r)=>s+r.stargazers_count,0)],['CONTRIBUTIONS',total],['BEST STREAK',best+'d']]
const langs=[...new Set(repos.map(r=>r.language).filter(Boolean))]
// Sum each of the last twelve calendar months, including the current month.
const months = [...new Set(days.map(d => d.date.slice(0,7)))].slice(-12)
const values = months.map(m => days.reduce((sum,d) => sum+(d.date.startsWith(m)?d.n:0),0))
const peak = Math.max(1,...values)
const graph = label(28,154,'MONTHLY CONTRIBUTIONS',17,'#70edff') +
  label(542,154,'Through '+days.at(-1).date,16) +
  months.map((m,i)=>{
    const x = 46+i*62, height = Math.round(values[i]*80/peak)
    const month = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[Number(m.slice(-2))-1]
    const color = i%2 ? '#a58bff' : '#53ebff'
    return '<g transform="translate('+x+' 275)"><rect x="-16" y="-88" width="32" height="88" rx="5" fill="#15254b"/>'+
      '<g transform="scale(1 -1)"><rect x="-16" width="32" height="'+height+'" rx="4" fill="'+color+'">'+
      '<animate attributeName="height" values="0;'+height+';'+height+';0" keyTimes="0;0.14;0.94;1" dur="9s" begin="-'+(2-i*.09)+'s" repeatCount="indefinite"/></rect></g>'+
      '<g text-anchor="middle">'+label(0,-height-9,values[i],16,'#e7f6ff')+label(0,23,month,16)+'</g></g>'
  }).join('')
card('stats',316,metrics.map(([name,value],i)=>label(28+i*191,34,name)+label(28+i*191,78,value,36,i%2?'#bd9bff':'#66edff')).join('')+label(28,111,days[0].date+' — '+days.at(-1).date+'   /   '+(langs.length?'Primary languages · '+langs.join(' · ').slice(0,42):'Public contribution calendar'),14)+graph)
const palette=['#18274a','#315cb0','#357fe7','#3adacb','#6cfff1']
const cells=days.map(d=>'<rect x="'+(d.x-5)+'" y="'+(d.y-5)+'" width="11" height="11" rx="2" fill="'+palette[d.level]+'"/>').join('')
const path='M 8 90 '+days.filter(d=>d.n).map(d=>'L '+d.x+' '+d.y).join(' ')+' L 772 90 L 772 146 L 8 146 Z'
const snake=Array.from({length:12},(_,i)=>'<circle r="'+(3+i*.29)+'" fill="'+(i===11?'#fff':i>7?'#59dcff':'#9862ff')+'"><animateMotion path="'+path+'" begin="-'+(12-i*.058)+'s" dur="12s" repeatCount="indefinite"/></circle>').join('')
card('snake',158,label(17,26,'CONTRIBUTION TRAIL',15,'#72e8ff')+label(598,26,days.filter(d=>d.n).length+' active days')+cells+snake)

