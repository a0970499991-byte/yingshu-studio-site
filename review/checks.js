'use strict'
function checks(token,ig){
 const page='1547322701800014'
 if(ig.id!=='17841411281495111'||ig.username!=='yingshu_studio_test')return
 const box=document.getElementById('checks'),result=document.getElementById('report')
 box.hidden=false
 const get=async(path,key=token)=>{
  const r=await fetch('https://graph.facebook.com/v25.0/'+path,{method:'GET',headers:{Authorization:'Bearer '+key},redirect:'error',credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(15000)})
  const json=await r.json()
  if(!r.ok||json.error)throw Error('HTTP '+r.status+' · Meta #'+Number(json.error?.code)+(Number(json.error?.code)===190?' 登入憑證失效，請重新授權':/permission|granted|access to/i.test(json.error?.message||'')?' 權限不足':/metric/i.test(json.error?.message||'')?' 指標不適用':''))
  return json
 }
 const names=['流量洞察','留言','私訊','影片發布資格']
 const scopes=[['read_insights','instagram_manage_insights'],['pages_read_engagement','pages_read_user_content','pages_manage_engagement','instagram_manage_comments'],['pages_messaging','instagram_manage_messages','instagram_basic','pages_show_list','pages_read_engagement','business_management'],['pages_manage_posts','instagram_content_publish']]
 const buttons=Array.from(box.querySelectorAll('button'))
 const count=x=>{if(!Array.isArray(x.data))throw Error();return x.data.length+(x.paging?.next?' 以上':'')}
 const metric=x=>{
  const m=x.data?.[0],v=m?.total_value?.value??m?.values?.at(-1)?.value
  return typeof v==='number'?m.name+' = '+v:'API 成功，尚無數值'
 }
 buttons.forEach((button,i)=>button.onclick=async()=>{
  buttons.forEach(b=>b.disabled=true)
  const rows=[names[i]+'　·　Meta Graph API v25.0　·　GET']
  const render=()=>{result.textContent=rows.join('\n')}
  render()
  const run=async(label,fn)=>{try{rows.push(label+'　'+await fn())}catch(e){rows.push(label+'　'+(/^HTTP \d+ · Meta #\d+/.test(e.message)?e.message:'未能核實'))}render()}
  try{
   await run('登入權限',async()=>{
    const grants=(await get('me/permissions?limit=100')).data
    return scopes[i].map(s=>s+' '+(grants.find(g=>g.permission===s)?.status||'未列出')).join(' · ')
   })
   let pt
   await run('測試粉專',async()=>{
    const a=await get(page+'?fields=id,access_token')
    if(a.id!==page||!a.access_token)throw Error()
    pt=a.access_token
    return '已取得專頁授權'
   })
   const fb=path=>{if(!pt)throw Error();return get(page+(path.startsWith('?')?'':'/')+path,pt)}
   const insta=path=>get(ig.id+'/'+path,pt||token)
   if(i===0){
    await run('Facebook 過去一日',async()=>metric(await fb('insights?metric=page_post_engagements&period=day&date_preset=yesterday')))
    await run('Instagram 過去一日',async()=>metric(await insta('insights?metric=views&period=day&metric_type=total_value&since='+Math.floor(Date.now()/1000-86400)+'&until='+Math.floor(Date.now()/1000))))
    await run('Facebook 影片',async()=>count(await fb('videos?fields=id&limit=25')))
    await run('Instagram 媒體',async()=>count(await insta('media?fields=id&limit=25')))
   }else if(i===1){
    for(const [label,load] of [['Facebook',()=>fb('posts?fields=id&limit=10')],['Instagram',()=>insta('media?fields=id&limit=10')]]){
     await run(label,async()=>{
      const r=await load()
      if(!r.data?.length)return '沒有可驗收留言的貼文'
      let num=0,identified=0,diag=''
      for(const post of r.data.slice(0,10)){
       if(!pt||!/^\d+(_\d+)?$/.test(post.id))throw Error()
       const comments=await get(post.id+'/comments?fields=id,from{id}&limit=25',pt)
       if(!Array.isArray(comments.data))throw Error()
       const sample=comments.data[0]
       if(label==='Facebook'&&!diag&&sample&&/^\d+(_\d+)?$/.test(sample.id)){
        const state=x=>!x?'無匹配':x.from?.id?'有 ID':!Object.hasOwn(x,'from')?'缺 from':x.from==null?'from 為空':'缺 ID'
        const check=async fn=>{try{return state(await fn())}catch(e){return e.message.startsWith('HTTP ')?e.message:'查詢失敗'}}
        const plain=await check(async()=>(await get(post.id+'/comments?fields=id,from&limit=25',pt)).data.find(x=>x.id===sample.id))
        const direct=await check(async()=>{const x=await get(sample.id+'?fields=id,from{id}',pt);return x.id===sample.id?x:null})
        diag='\nFacebook 同一則留言 · 展開欄位 '+state(sample)+' · 原欄位 '+plain+' · 單筆 '+direct
       }
       num+=comments.data.length
       identified+=comments.data.filter(c=>c.from?.id).length
      }
      return count(r)+' 則內容 · 樣本留言 '+num+' · 可識別 '+identified+diag

     })
    }
   }else if(i===2){
    for(const [label,platform] of [['Facebook','messenger'],['Instagram','instagram']])await run(label,async()=>count(await fb('conversations?platform='+platform+'&fields=id&limit=25'))+' 筆對話（僅計數）')
    if(rows.some(row=>row.startsWith('Instagram　0 筆')))rows.push('IG API 可見對話為零，無法推定原生收件匣為空。請核對應用程式角色和訊息存取。')
   }else{
    await run('Facebook 影片端點（唯讀）',async()=>count(await fb('videos?fields=id&limit=1'))+' 筆樣本')
    await run('Facebook 粉專身分',async()=>{const a=await fb('?fields=id');return a.id===page?'相符':'無法確認'})
    await run('Instagram 發布配額',async()=>{
     const a=(await get(ig.id+'/content_publishing_limit?fields=quota_usage,config',token)).data[0]
     if(typeof a.quota_usage!=='number')throw Error()
     return '已用 '+a.quota_usage+' / '+(a.config?.quota_total??'未知')
    })
    rows.push('未上傳、未建立容器、未發布。配額與權限無法證明發布成功。')
   }
  }finally{render();buttons.forEach(b=>b.disabled=false)}
 })
}
