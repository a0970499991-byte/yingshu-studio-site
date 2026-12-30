'use strict'
// Offline-only classifier. A missing asset never proves denial.
function classify(page, response) {
  const unknown = reason => ({allow:false,reason})
  if (!/^\d{5,30}$/.test(page) || typeof page!=='string') return unknown('invalid-target')
  if (!response || response.error) return unknown('request-failed')
  if (!Array.isArray(response.data) || response.data.some(r=>typeof r?.id!=='string')) return unknown('invalid-list')
  const hits=response.data.filter(r=>r.id===page)
  if(hits.length>1)return unknown('duplicate')
  if(response.paging?.next)return unknown('partial-list')
  if(!hits.length)return unknown('not-returned')
  const tasks=hits[0].tasks
  if(!Array.isArray(tasks)||tasks.some(t=>typeof t!=='string'))return unknown('tasks-unavailable')
  return tasks.includes('ANALYZE')?{allow:true,reason:'task-present'}:unknown('analyze-not-listed')
}

async function verifyTasks(get,user,lines){
 const seen=new Set(),matches=[]
 let after
 for(let n=1;n<=5;n++){
  let v
  try{v=await get(user,'me/accounts',{fields:'id,tasks',limit:'100',...(after?{after}:{})})}
  catch{lines.push('帳號查詢失敗，第'+n+'頁'+(detail||' 無有效回應'));return false}
  const verdict=classify(page,v)
  if(['invalid-list','request-failed','invalid-target'].includes(verdict.reason)){lines.push(verdict.reason);return false}
  for(const row of v.data)if(row.id===page)matches.push(row)
  if(matches.length>1){lines.push('duplicate');return false}
  if(v.paging?.next){
   after=v.paging?.cursors?.after
   if(typeof after!=='string'||!after||after.length>4096||seen.has(after)){lines.push('partial-list');return false}
   seen.add(after);continue
  }
  const final=classify(page,{data:matches})
  lines.push('帳號清單 '+n+' 頁 · '+final.reason)
  if(final.reason==='analyze-not-listed'){
   const tasks=matches[0].tasks
   lines.push('任務數 '+tasks.length+' · PROFILE_PLUS_ANALYZE '+(tasks.includes('PROFILE_PLUS_ANALYZE')?'有':'無'))
  }
  return final.allow
 }
 lines.push('partial-list');return false
}
'use strict'
const el=id=>document.getElementById(id),show=x=>el('status').textContent=x
const page='595542460313465'
const safe=()=>location.href==='https://a0970499991-byte.github.io/yingshu-studio-site/review/pagecheck.html'&&window.top===window&&el('test').checked
const need=x=>{if(!x)throw Error()}
let phase="核對授權",detail=""
let ended=false,used=false
window.onpagehide=()=>{ended=true;show('已結束')}
el('clear').onclick=()=>{ended=true;location.replace(location.pathname)}
el('test').onchange=()=>el('load').disabled=!safe()
el('load').onclick=()=>{
 if(!safe())return
 el('load').disabled=el('test').disabled=true
 const s=document.createElement('script')
 s.src='https://connect.facebook.net/zh_TW/sdk.js'
 s.onerror=()=>show('SDK 載入失敗')
 window.fbAsyncInit=()=>{
  window.FB.init({appId:'1544115784249761',version:'v25.0',status:false,cookie:false,xfbml:false,autoLogAppEvents:false})
  el('login').disabled=false;show('僅新增洗碗台老闆和 @brunch667，保留原授權。若其他資產會變動，請取消。')
 }
 document.head.append(s)
}
async function read(user){
 const stop=Date.now()+120000
 const get=async(token,path,params)=>{
  need(safe()&&!ended&&Date.now()<stop)
  const r=await fetch('https://graph.facebook.com/v25.0/'+path+'?'+new URLSearchParams(params),{method:'GET',headers:{Authorization:'Bearer '+token},cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(12000)})
  detail=" HTTP "+r.status;const v=await r.json();if(!r.ok||v.error){detail=' HTTP '+r.status+(Number.isInteger(v.error?.code)?' Meta #'+v.error.code:'');throw Error()};need(!ended&&v&&!v.error);detail="";return v
 }
 const grants=await get(user,'me/permissions',{limit:'100'})
 const missing='pages_show_list pages_read_engagement pages_manage_engagement read_insights instagram_basic instagram_manage_insights'.split(' ').filter(p=>!grants.data.some(x=>x.permission===p&&x.status==='granted'))
 if(missing.length)return show('未確認授權，停止讀取：'+missing.join(', '))
 phase='核對指定粉專及 IG 連結'
 const p=await get(user,page,{fields:'id,instagram_business_account{id,username}'})
 need(p.id===page&&/^\d{5,30}$/.test(p.instagram_business_account?.id)&&p.instagram_business_account.username==='brunch667')
 const ig=p.instagram_business_account.id
 const lines=['指定兩個帳號相符。僅顯示本次首批資料。','business_management '+(grants.data.some(x=>x.permission==='business_management'&&x.status==='granted')?'已授予':'未確認')]
 for(const isIG of [false]){
  const label=isIG?'Instagram':'Facebook'
  try{
   phase=label+' 讀取粉專權杖';detail=''
   if(!isIG){
    const f=await get(user,page,{fields:'id,access_token'})
    need(f.id===page&&f.access_token)
    p.access_token=f.access_token;p.tasks=[]
    phase='核對指定分析任務'
    if(!await verifyTasks(get,user,lines)){lines.push('未證實 ANALYZE，停止查詢');continue}
    const me=await get(f.access_token,'me',{fields:'id'})
    need(me.id===page)
    detail='' 
   }
   const token=isIG?user:p.access_token
   need(token)
   phase=label+" 影片清單";const list=await get(token,isIG?ig+'/media':page+'/published_posts',{fields:isIG?'id,media_type,media_product_type,timestamp':'id,created_time,permalink_url,attachments{media_type,target}',limit:'25'})
   need(Array.isArray(list.data)&&list.data.length<=25)
   const ids=new Map()
   for(const item of list.data){
    if(isIG){need(item.media_type);if(item.media_type==='VIDEO'){need(!ids.has(item.id));ids.set(item.id,item)}}
    else for(const a of item.attachments?.data||[])if(a.media_type==='video'){need(!ids.has(a.target?.id));ids.set(a.target?.id,item)}
   }
   lines.push(label+' 首批辨識 '+ids.size+' 支影片'+(ids.size?'':'，觀看次數無法驗收'))

   const matched=new Set()
   for(const [id,item] of [...ids].slice(0,10)){
    const time=isIG?item.timestamp:item.created_time
    const minute=new Date(time).toISOString().slice(0,16)
    if(!['2026-12-28T10:01',isIG?'2026-12-29T10:01':'2026-12-29T10:00'].includes(minute))continue
    need([...ids.values()].filter(x=>new Date(x.created_time).toISOString().slice(0,16)===minute).length===1);need(!matched.has(minute));matched.add(minute)
    const metrics=[isIG?'views':'fb_reels_total_plays']
    need(typeof id==='string'&&/^\d{1,32}$/.test(id))
    const title=new Date(time).toISOString()+' · 48h '+new Date(Date.parse(time)+172800000).toISOString()+' · 末六碼 '+id.slice(-6)

    const u=!isIG&&URL.canParse(item.permalink_url)?new URL(item.permalink_url):null
    const path=u&&u.protocol==='https:'&&['www.facebook.com','facebook.com','m.facebook.com'].includes(u.hostname)?u.pathname.replace(/\/$/,''):''
    const kind=isIG?(item.media_product_type==='REELS'?'REELS':item.media_product_type==='FEED'?'FEED':'未識別'):(path==='/reel/'+id?'Reel 連結與 ID 相符':path.endsWith('/videos/'+id)?'一般影片連結':path.startsWith('/reel/')?'Reel 編號不符':'未識別')
    lines.push(title+' · '+kind);if(!['REELS','Reel 連結與 ID 相符'].includes(kind)){lines.push('類型未核實');continue}
    for(const metric of metrics)try{
     detail='';const v=await get(token,id+(isIG?'/insights':'/video_insights'),{metric})
     if(Array.isArray(v.data)&&!v.data.length){lines.push(metric+' · 空清單');continue}
     const m=v.data?.[0],n=m?.values?.[0]?.value
     const validID=m?.id===id+'/insights/'+metric+'/lifetime'||(!isIG&&m?.id===id+'/video_insights/'+metric+'/lifetime')
     const shape=String(m?.id||'').replaceAll(id,'VIDEO')
     detail=' · 指標筆數 '+(v.data?.length??'缺')+' · '+(m?.name===metric?'指標相符':'未確認指標')+' · '+(m?.period==='lifetime'?'lifetime':'期間不符')+' · '+(/^[a-zA-Z_\/]+$/.test(shape)&&shape.startsWith('VIDEO/')?shape.slice(0,80):'無可驗識別')+' · 數值筆數 '+(m?.values?.length??'缺')+' · '+typeof n
     need(!v.paging?.next&&v.data.length===1&&m.name===metric&&m.period==='lifetime'&&validID&&m.values.length===1&&Number.isSafeInteger(n)&&n>=0)
     lines.push(metric+' = '+n)
    }catch{lines.push(metric+' · 觀看次數未核實'+detail)}
   }
  }catch{lines.push(phase+' 未核實'+detail)}
 }
 if(!ended)show('本次查詢結束 '+new Date().toISOString()+'，非定時採樣。時間為 UTC。\n'+lines.join('\n'))
}
el('login').onclick=()=>{
 if(!safe()||used||ended)return
 used=true;el('login').disabled=true;show('等待本人授權')
 const deadline=Date.now()+300000
 let consumed=false
 window.FB.login(r=>{
  if(consumed||ended)return
  consumed=true
  const elapsed='（回傳耗時 '+Math.round((Date.now()-deadline+300000)/1000)+' 秒）'
  if(!safe())return show('診斷頁來源或勾選狀態變動，停止')
  if(Date.now()>=deadline)return show('超過五分鐘，停止'+elapsed)
  if(r?.status!=='connected')return show((r?.status==='not_authorized'?'SDK 未授權':r?.status==='unknown'?'SDK 無法確認登入狀態':!r?.status?'SDK 未提供狀態':'SDK 其他非連線狀態')+elapsed)
  if(typeof r.authResponse?.accessToken!=='string'||!r.authResponse.accessToken.trim())return show('SDK 已連線但缺少有效權杖'+elapsed)
  show('核對權限及測試帳號中')
  return read(r.authResponse.accessToken).catch(()=>{if(!ended)show(phase+' 未核實，已停止'+detail)})
 },{config_id:'1432009482132210'})
}
