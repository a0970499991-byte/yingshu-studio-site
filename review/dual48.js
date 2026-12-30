'use strict'
const el=id=>document.getElementById(id),show=x=>el('status').textContent=x
const page='595542460313465'
const safe=()=>location.href==='https://a0970499991-byte.github.io/yingshu-studio-site/review/dual48.html'&&window.top===window&&el('test').checked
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
  const v=await r.json();if(!r.ok||v.error){detail=' HTTP '+r.status+(Number.isInteger(v.error?.code)?' Meta #'+v.error.code:'');throw Error()};need(!ended&&v&&!v.error);return v
 }
 const grants=await get(user,'me/permissions',{limit:'100'})
 const missing='pages_show_list pages_read_engagement pages_manage_engagement read_insights instagram_basic instagram_manage_insights'.split(' ').filter(p=>!grants.data.some(x=>x.permission===p&&x.status==='granted'))
 if(missing.length)return show('未確認授權，停止讀取：'+missing.join(', '))
 phase='核對指定粉專及 IG 連結'
 const p=await get(user,page,{fields:'id,instagram_business_account{id,username}'})
 need(p.id===page&&/^\d{5,30}$/.test(p.instagram_business_account?.id)&&p.instagram_business_account.username==='brunch667')
 const ig=p.instagram_business_account.id
 const lines=['指定兩個帳號相符。僅顯示本次首批資料。']
 for(const isIG of [false,true]){
  const label=isIG?'Instagram':'Facebook'
  try{
   phase=label+' 讀取粉專權杖';detail=''
   if(!isIG){
    const f=await get(user,page,{fields:'id,access_token'})
    need(f.id===page&&f.access_token)
    p.access_token=f.access_token;p.tasks=[]
    phase='核對指定分析任務'
    try{
     const accounts=await get(user,'me/accounts',{fields:'id,tasks',limit:'100'})
     const matched=accounts.data.filter(x=>x.id===page)
     if(matched.length===1&&Array.isArray(matched[0].tasks))p.tasks=matched[0].tasks
    }catch{}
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

   if(!isIG&&ids.size&&!(Array.isArray(p.tasks)&&p.tasks.includes('ANALYZE'))){
    lines.push('Facebook 分析任務未核實，未讀取觀看次數');continue
   }
   const matched=new Set()
   for(const [id,item] of [...ids].slice(0,10)){
    const time=isIG?item.timestamp:item.created_time
    const minute=new Date(time).toISOString().slice(0,16)
    if(!['2026-12-28T10:01',isIG?'2026-12-29T10:01':'2026-12-29T10:00'].includes(minute))continue
    need(!matched.has(minute));matched.add(minute)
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
  if(!safe()||Date.now()>=deadline||r?.status!=='connected'||!r.authResponse?.accessToken)return show('未完成有效授權')
  show('核對權限及測試帳號中')
  return read(r.authResponse.accessToken).catch(()=>{if(!ended)show(phase+' 未核實，已停止'+detail)})
 },{config_id:'1432009482132210'})
}
