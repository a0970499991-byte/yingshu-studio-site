'use strict'
const el=id=>document.getElementById(id)
const show=text=>{el('status').textContent=text}
const configs={read:'1532926248763034',support:'1723243932838043',publish:'2397521767733885'}
const version='v25.0'
el('test').onchange=()=>{el('load').disabled=!el('test').checked}
el('clear').onclick=()=>location.replace(location.pathname)
el('load').onclick=()=>{
 if(!el('test').checked||location.origin!=='https://a0970499991-byte.github.io')return
 el('load').disabled=el('test').disabled=true
 show('正在載入 SDK…')
 const sdk=document.createElement('script')
 sdk.src='https://connect.facebook.net/zh_TW/sdk.js'
 sdk.onerror=()=>show('無法載入 Meta SDK，請確認瀏覽器設定後重新整理。')
 window.fbAsyncInit=()=>{
  window.FB.init({appId:'1544115784249761',version,status:false,cookie:false,xfbml:false,autoLogAppEvents:false})
  el('login').disabled=false
  show('請按「使用 Facebook 授權」，僅選測試資產。')
 }
 document.head.append(sdk)
}
async function inspect(token){
 const q=new URLSearchParams({fields:'id,name,instagram_business_account{id,username}'})
 const response=await fetch('https://graph.facebook.com/'+version+'/1547322701800014?'+q,{
  method:'GET',headers:{Authorization:'Bearer '+token},credentials:'omit',cache:'no-store',
  redirect:'error',signal:AbortSignal.timeout(15000)
 })
 if(!response.ok)throw Error()
 const page=await response.json()
 if(page?.id!=='1547322701800014'||page.name!=='映序 Studio 測試中心')return show('測試粉專不符，已停止。')
 const ig=page.instagram_business_account
 if(ig && (!ig.id || ig.username!=='yingshu_studio_test'))return show('測試 IG 不符，已停止。')
 if(ig && typeof checks==='function')checks(token,ig)
 show('Facebook 已授權 · '+page.name+'\n'+(ig?.id&&ig?.username?'Instagram 已連結 · @'+ig.username:'尚未取得 Instagram 專業帳號，請檢查與測試粉專的連結及授權。'))
}
el('login').onclick=()=>{
 if(!el('test').checked||!window.FB)return
 el('login').disabled=true
 el('purpose').disabled=true
 show('等待官方授權…')
 window.FB.login(result=>{
  if(!result?.authResponse?.accessToken){
   show('未完成授權。可重新整理後再試。')
   return
  }
  inspect(result.authResponse.accessToken).catch(()=>show('無法確認測試資產，請檢查應用程式角色和權限。'))
 },{config_id:configs[el('purpose').value]||configs.read})
}
