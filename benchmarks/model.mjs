// Optional experiments use only a caller-provided, loopback, OpenAI-compatible endpoint.
export const model = process.env.DW_MODEL
export const temperature = 0.3
export async function complete(messages, {seed=41, limit=640, timeout=90000}={}) {
  if (!model || !process.env.DW_ENDPOINT) throw Error('Set DW_MODEL and DW_ENDPOINT to a local service')
  const base = new URL(process.env.DW_ENDPOINT)
  if (base.protocol !== 'http:' || !['127.0.0.1','[::1]'].includes(base.hostname) || base.username || base.password)
    throw Error('Expected a loopback HTTP server')
  const headers = {'content-type':'application/json'}
  if (process.env.DW_LOCAL_KEY) headers.authorization = 'Bearer '+process.env.DW_LOCAL_KEY
  const response = await fetch(new URL('/v1/chat/completions',base),{
    method:'POST', headers, redirect:'error', signal:AbortSignal.timeout(Math.max(1,Math.floor(timeout))),
    body:JSON.stringify({model,messages,max_tokens:limit,temperature,seed,stream:false,
      reasoning_effort:'none',chat_template_kwargs:{enable_thinking:false}})
  })
  if (!response.ok) throw Error('Local completion HTTP '+response.status)
  const json = await response.json()
  return {output:json.choices[0].message.content || '',tokens:json.usage?.total_tokens ?? null,
    input:json.usage?.prompt_tokens ?? null, completion:json.usage?.completion_tokens ?? null}
}

export function object(text) {
  const blocks=[...text.matchAll(/^```(?:json)?[ \t]*\r?\n([\s\S]*?)^```[ \t]*\r?$/gmi)]
  if (blocks.length > 1) throw Error('Ambiguous structured response')
  const value=JSON.parse(blocks.length ? blocks[0][1] : text.trim())
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('Expected a JSON object')
  return value
}
