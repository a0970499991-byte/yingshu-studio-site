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
 const ids=[page,ig.id],names=['Facebook','Instagram'],mins=[Date.parse('2026-12-23T01:41:00+08:00'),Date.parse('2026-12-23T01:40:00+08:00')]
 const reply='映序測試回覆成功', locked=new Set()
 const req=async(path,key,body)=>{
  const r=await fetch('https://graph.facebook.com/v25.0/'+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+key,...(body?{'Content-Type':'application/json'}:{})},credentials:'omit',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(15000),body:body?JSON.stringify(body):undefined})
  const x=await r.json()
  if(body && x.error){el('ack').textContent='Meta #'+Number(x.error.code)+' / '+Number(x.error.error_subcode||0)+' '+String(x.error.message).replace(/[0-9]{6,}|[a-zA-Z0-9_-]{45,}/g,'…').slice(0,230);return null}
  if(x.error||!r.ok)throw Number(x.error?.code||r.status)
  return x
 }
 const inspectOne=async i=>{
  const p=await req(page+'?fields=id,access_token',token)
  if(!p.access_token||p.id!==page)throw 1
  const pt=p.access_token, me=await req('me?fields=id,instagram_business_account{id}',pt)
  if(me.id!==page||me.instagram_business_account?.id!==ig.id)throw 2
  const grants=await req('me/permissions?limit=100',token)
  try{p.tasks=(await req('me/accounts?fields=id,tasks&limit=100&filtering='+encodeURIComponent(JSON.stringify([{field:'id',operator:'EQUAL',value:page}])),token)).data.find(a=>a.id===page)?.tasks}catch(e){p.taskError=Number(e)}
  const roles=['instagram_basic','instagram_manage_messages','pages_read_engagement','pages_show_list','business_management']
  const stats=roles.map(n=>n+' · '+(grants.data.find(g=>g.permission===n)?.status||'未列出'))
  stats.push('專頁與 IG 身分相符 · MESSAGING '+(p.tasks?.includes('MESSAGING')?'具備':p.taskError?'無法查詢 #'+p.taskError:'未列出'))
  const hits=new Map()
  for(const [label,path] of [['粉專',page],['IG',ig.id],['主要',page],['其他',page],['要求',page]]){
    try{
     const folder=({'主要':'inbox','其他':'other','要求':'requests'})[label]
     const url=path+'/conversations?platform=instagram&fields=id,updated_time&limit=25'+(folder?'&folder='+folder:'')
     const x=await req(url,pt)
     stats.push(label+' · '+x.data.length+' 筆')
     for(const c of x.data)hits.set(c.id,c)
    }catch(e){stats.push(label+' · #'+Number(e))}
  }
  el('report').textContent=stats.join('\n')
  if(!p.tasks?.includes('MESSAGING')||hits.size!==1)return null
  const c=[...hits.values()][0]
  const x=await req(encodeURIComponent(c.id)+'?fields=messages.limit(1){id,message,from,to,created_time}',pt)
  const m=x.messages?.data?.[0],when=Date.parse(m?.created_time)
  if(!m?.id||m.message!=='測試'||!(when>=mins[1]&&when<mins[1]+60000))return null
  if(!/^\d+$/.test(m.from?.id)||ids.includes(m.from.id)||m.to?.data?.length!==1||m.to.data[0].id!==ig.id)return null
  if(Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(m.from.username||''))),b=>b.toString(16).padStart(2,'0')).join('')!=='c88ab870562917fc407e91df6234dadc7b14761c6b5fa103780c685214b18730')return null
  const {rule}=makeRule('Instagram 私訊',{id:'only',words:'測試',exact:true,reply})
  return decide(m.message,[rule]).reply===reply?{id:m.id,sender:m.from.id,pt}:null
 }
 el('checks').hidden=false
 let candidate=null,used=false
 el('scan').onclick=async()=>{
  el('once').disabled=el('scan').disabled=true
  candidate=null
  try{
   candidate=await inspectOne(1)
   el('ack').textContent=candidate?'唯一符合 IG 01:40 測試訊息 · 完整關鍵字符合':'無法驗證指定訊息 · 禁止送出'
   el('once').disabled=used||!candidate
  }catch(e){el('ack').textContent='無法驗證 #'+Number(e)}
  el('scan').disabled=false
 }
 el('once').onclick=async()=>{
  if(used||!candidate)return
  used=true;el('ack').textContent='重新核對寄件者與最新訊息…'
  el('once').disabled=el('scan').disabled=true
  try{
   const m=await inspectOne(1)
   if(!m||m.id!==candidate.id||m.sender!==candidate.sender||Date.now()<mins[1]||Date.now()>=mins[1]+23*3600000)throw 3
   const a=await req(ig.id+'/messages',m.pt,{recipient:{id:m.sender},message:{text:reply}})
   if(!a)return;el('ack').textContent=a.message_id?'Instagram · Meta 已接收一次':'未確認，不重試'
  }catch(e){el('ack').textContent='未確認，不重試 #'+Number(e)}
 }
}
