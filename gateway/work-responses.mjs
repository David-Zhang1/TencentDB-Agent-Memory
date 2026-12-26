// Only fixed categories leave this parser. Never log metadata or response data.
export function media(headers){
 const s=String(headers['content-type']||'').split(';')[0].trim().toLowerCase()
 return !s?'missing':s==='text/event-stream'?'sse':s==='application/json'?'json':s==='text/html'?'html':s==='application/octet-stream'?'binary':'other'
}
export async function relayEvents(stream,deliver,trace){
 const category=media(stream.headers)
 trace('media_'+category)
 if(category==='html'||!['identity',''].includes(String(stream.headers['content-encoding']||'').trim().toLowerCase()))throw Error('unsupported_format')
 const decoder=new TextDecoder('utf-8',{fatal:true})
 let pending='',started=false,completed=false
 for await(const chunk of stream){
  pending+=decoder.decode(chunk,{stream:true})
  if(pending.length>8388608)throw Error('frame_limit')
  if(!started&&/^\s*[<{[]/.test(pending))throw Error('non_sse')
  let sep
  while((sep=/\r?\n\r?\n/.exec(pending))){
   const raw=pending.slice(0,sep.index)
   pending=pending.slice(sep.index+sep[0].length)
   const lines=raw.split(/\r?\n/)
   const payload=lines.filter(l=>l.startsWith('data:')).map(l=>l.slice(5).trimStart()).join('\n')
   if(!payload){if(lines.some(l=>l&&!l.startsWith(':')&&!l.startsWith('retry:')))throw Error('invalid_frame');continue}
   if(payload==='[DONE]'){if(!completed)throw Error('missing_completed');continue}
   const obj=JSON.parse(payload)
   const kind=obj?.type
   if(kind==='error'||kind==='response.failed'||kind==='response.incomplete'||obj?.error)throw Error('upstream_event_error')
   if(typeof kind!=='string'||!kind.startsWith('response.'))throw Error('invalid_event')
   if(!started){trace('sse_validated');started=true}
   if(kind==='response.completed'){
    if(obj.response?.status!=='completed'||obj.response?.error)throw Error('completion_invalid')
    completed=true;trace('response_completed')
   }
   await deliver(Buffer.from(raw+'\n\n'),completed,obj)
   if(completed)return
  }
 }
 throw Error('missing_completed')
}