// TDAM classifies compact as auxiliary. No text or history is sent to the memory service.
export function compactAllowed(body,existing){
 return Boolean(existing&&Array.isArray(body?.input)&&body.input.length&&
  typeof body.model==='string'&&/^gpt-[a-z0-9.-]+$/i.test(body.model)&&!body.stream)
}
export function auxiliary(b,h){
 return h['x-openai-memgen-request']==='true'||['system','memory_consolidation'].includes(b.client_metadata?.thread_source)
}
export function serialize(){
 let tail=Promise.resolve()
 return async task=>{
  const previous=tail
  let release
  tail=new Promise(f=>release=f)
  try{await previous;return await task()}finally{release()}
 }
}