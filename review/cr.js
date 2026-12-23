class Denied extends Error {
}
;
const randomInt = (n) => Math.floor(Math.random() * n);
const norm = (s) => s.normalize("NFKC").trim().toLowerCase();
function decide(text, rules, recent = false) {
  if (!text.trim() || /退款|客訴|投訴|退費|受傷|過敏|報警|詐騙|人工|真人|不要回|停止|取消訂閱|stop|退訂|封鎖/i.test(
    norm(text)
  ))
    return { reason: "\u9700\u4EBA\u5DE5\u8655\u7406" };
  if (recent) return { reason: "\u540C\u4E00\u4EBA 24 \u5C0F\u6642\u5167\u5DF2\u8655\u7406" };
  let hits = rules.filter(
    (r) => r.enabled && r.words.some(
      (w) => r.exact ? norm(text) === norm(w) : norm(text).includes(norm(w))
    )
  );
  if (!hits.length) hits = rules.filter((r) => r.enabled && r.all);
  if (hits.length !== 1)
    return { reason: hits.length ? "\u591A\u689D\u898F\u5247\u885D\u7A81" : "\u6C92\u6709\u7B26\u5408\u898F\u5247" };
  return {
    reason: "\u7B26\u5408\u898F\u5247",
    reply: hits[0].replies?.length ? hits[0].replies[randomInt(hits[0].replies.length)] : hits[0].reply,
    rule: hits[0].id,
    privateReply: hits[0].privateReplies?.length ? hits[0].privateReplies[randomInt(hits[0].privateReplies.length)] : hits[0].privateReply || "",
    steps: hits[0].steps || []
  };
}
function makeRule(c, d) {
  const all = d.all === true && c.endsWith("\u7559\u8A00");
  const privateReply = c.endsWith("\u7559\u8A00") && typeof d.privateReply === "string" ? d.privateReply.trim() : "";
  if (privateReply.length > 500) throw new Denied();
  const words = typeof d.words === "string" ? [
    ...new Set(
      d.words.split(/[,，、\n]/).map(norm).filter(Boolean)
    )
  ] : [];
  if (!all && !words.length || words.length > 20 || words.some((x) => x.length > 60))
    throw new Denied();
  const raw = d.replies !== void 0 ? d.replies : [d.reply];
  if (!Array.isArray(raw) || !raw.length || raw.length > 20 || raw.some((v) => typeof v !== "string" || !v.trim() || v.length > 500))
    throw new Denied();
  const replies = raw.map((v) => v.trim());
  if (new Set(replies.map(norm)).size !== replies.length)
    return { warning: "\u56DE\u8986\u6709\u91CD\u8907\u6587\u6848\uFF0C\u8ACB\u4FEE\u6539\u6216\u79FB\u9664\u91CD\u8907\u7684\u5167\u5BB9\u3002" };
  const variants = c.endsWith("\u7559\u8A00") ? d.privateReplies ?? (privateReply ? [privateReply] : []) : [];
  if (!Array.isArray(variants) || variants.length > 20 || variants.some((v) => typeof v !== "string" || !v.trim() || v.length > 500))
    throw new Denied();
  const privateReplies = variants.map((v) => v.trim());
  if (new Set(privateReplies.map(norm)).size !== privateReplies.length)
    return { warning: "\u53E6\u767C\u79C1\u8A0A\u6587\u6848\u91CD\u8907\uFF0C\u8ACB\u4FEE\u6539\u3002" };
  const input = d.steps ?? [];
  if (!Array.isArray(input) || input.length > 10 || input.some(
    (x) => !Number.isSafeInteger(x?.minutes) || x.minutes < 1 || x.minutes >= 1440 || typeof x.text !== "string" || !x.text.trim() || x.text.length > 500
  ))
    throw new Denied();
  if (input.length && c.endsWith("\u7559\u8A00") && !privateReplies.length)
    return { warning: "\u8ACB\u5148\u65B0\u589E\u7559\u8A00\u5F8C\u7684\u9996\u5247\u79C1\u8A0A\u3002" };
  const steps = input.map((x) => ({
    minutes: x.minutes,
    text: x.text.trim()
  }));
  if (steps.reduce((n, x) => n + x.minutes, 0) >= 1440)
    return { warning: "\u8DDF\u9032\u9593\u9694\u5408\u8A08\u9808\u5C11\u65BC 24 \u5C0F\u6642\u3002" };
  return {
    rule: {
      id: d.id || randomUUID(),
      words: all ? [] : words,
      all,
      privateReply: privateReplies[0] || "",
      exact: d.exact === true,
      reply: replies[0],
      replies,
      privateReplies,
      steps,
      enabled: true
    }
  };
}
function checks(token,ig){
 const page='1547322701800014'
 if(ig.id!=='17841411281495111'||ig.username!=='yingshu_studio_test')return
 const req=async(path,key,body)=>{
  const r=await fetch('https://graph.facebook.com/v25.0/'+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+key,...(body?{'Content-Type':'application/json'}:{})},credentials:'omit',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(15000),body:body?JSON.stringify(body):undefined})
  const x=await r.json()
  if(x.error||!r.ok)throw Error('Meta #'+(x.error?.code||r.status)+' · '+(x.error?.error_subcode||0)+' '+String(x.error?.message||'').replace(/[0-9]{6,}|[a-zA-Z0-9_-]{45,}/g,'…').slice(0,140))
  return x
 }
 const hash=async v=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v))),b=>b.toString(16).padStart(2,'0')).join('')
 const gate=(ok,msg)=>{if(!ok)throw Error(msg)}
 const report=el('report'),ack=el('ack'),once=el('once')
 let current
 async function read(i){
 const name=i?'Instagram':'Facebook',account=i?ig.id:page
 report.textContent=name+' · 核對權限'
 const grants=(await req('me/permissions?limit=100',token)).data.filter(g=>g.status==='granted').map(g=>g.permission)
 const need=i?['instagram_manage_comments','instagram_manage_messages']:['pages_manage_engagement','pages_messaging','pages_read_user_content']
 const missing=need.filter(n=>!grants.includes(n))
 report.textContent+=' · '+(missing.length?'缺少 '+missing.join(', '):need.join(' + '))
 const owner=await req(page+'?fields=id,access_token,instagram_business_account{id}',token)
 const pt=owner.access_token
 gate(pt&&owner.id===page&&owner.instagram_business_account?.id===ig.id,'資產不符')
 const posts=(await req(account+(i?'/media?fields=id,caption':'/posts?fields=id,message')+'&limit=10',pt)).data.filter(x=>(x.caption||x.message||'').trim()==='映序功能測試，無需回覆')
 gate(posts.length===1,'貼文符合 '+posts.length+' 筆')
 const cs=await req(posts[0].id+'/comments?fields=id,'+(i?'text,username,timestamp':'message,created_time')+'&limit=25',pt)
 gate(cs.data.length===1&&!cs.paging?.next,'無法唯一核對')
 const c=cs.data[0],text=i?c.text:c.message,time=new Date(i?c.timestamp:c.created_time)
 gate(await hash(i?c.username:c.id.split('_').pop())===(i?'90ab47c3a04f5ba25ee9b4ab2adc0be7b747b7a518c30c918e1797ebb663926d':'807eb9ac9eb8e0f6c03c487ca5fd0e9819390a932798751b0a8cdc9902a5e028'),'來源未核對')
 gate(i?text==='測試':/^😢{1,2}$/u.test(text),'原文不符')
 gate(time>=new Date('2026-12-23T00:35:00+08:00')&&time<new Date('2026-12-23T02:00:00+08:00'),'時間不符')
 report.textContent+='\n測試貼文 · 唯一指定留言「'+text+'」 · '+time.toLocaleTimeString('zh-TW',{timeZone:'Asia/Taipei'})
 const path=c.id+(i?'/replies':'/comments')
 gate((await req(path+'?fields=id&limit=2',pt)).data.length===0,'已有公開回覆，禁止重送')
 gate(!missing.length,'權限不足')
 const {rule}=makeRule(name+' 留言',{id:'test',words:text,exact:true,reply:'收到您的測試留言，謝謝！',privateReply:'這是映序測試中心的留言私訊測試，無需回覆。'})
 const plan=decide(text,[rule])
 gate(plan.reply&&plan.privateReply,'無符合規則')
 report.textContent+=' · 尚未回覆 · 精確符合'
 return {i,account,id:c.id,path,pt,plan}
 }
 function lock(v){el('fb').disabled=el('ig').disabled=v;once.disabled=true}
 el('checks').hidden=false
 for(const [i,id] of ['fb','ig'].entries())el(id).onclick=async()=>{
 lock(true);current=null;ack.textContent=''
 try{current=await read(i)}catch(e){ack.textContent=e.message}
 lock(false);once.disabled=!current
 }
 once.onclick=async()=>{
 if(!current)return
 const old=current;current=null;lock(true);ack.textContent='重新檢查留言…'
 try{
 const m=await read(old.i)
 gate(m.id===old.id,'留言已變更')
 ack.textContent='送出公開回覆…'
 const a=await req(m.path,m.pt,{message:m.plan.reply})
 gate(a.id,'公開回覆未確認')
 ack.textContent='公開回覆 · Meta 已接收'
 const receipt=await req(m.account+'/messages',m.pt,{recipient:{comment_id:m.id},message:{text:m.plan.privateReply}})
 gate(receipt.message_id,'私訊未確認')
 ack.textContent+='\n留言私訊 · Meta 已接收'
 const r=await req(m.path+'?fields=id&limit=10',m.pt)
 if(r.data.some(x=>x.id===a.id))ack.textContent+='\n原留言下已核實公開回覆'
 }catch(e){ack.textContent+='\n停止 · '+e.message}
 lock(false)
 }
}
