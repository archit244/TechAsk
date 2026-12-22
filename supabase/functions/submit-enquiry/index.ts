import { createClient } from 'npm:@supabase/supabase-js@2.110.0'
const origins = new Set(['https://techask.in', 'https://www.techask.in'])
const hostnames = new Set(['techask.in', 'www.techask.in'])
Deno.serve(async (req: Request) => {
  const origin = req.headers.get('origin') || ''
  const headers = {
    'Access-Control-Allow-Origin': origins.has(origin) ? origin : 'null',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  }
  const reply = (status: number) => new Response(JSON.stringify({ ok: status === 200 }), {
    status, headers: { ...headers, 'Content-Type': 'application/json' },
  })
  if (!origins.has(origin)) return reply(403)
  if (req.method === 'OPTIONS') return new Response('ok', { headers })
  if (req.method !== 'POST') return reply(405)
  try {
    const raw = await req.text()
    if (raw.length > 8192) return reply(413)
    const body = JSON.parse(raw)
    const type = body?.type
    if (!['lead', 'course'].includes(type) || typeof body.token !== 'string' || body.token.length > 2048 || !body.token) return reply(400)
    const limits: Record<string, number> = type === 'lead'
      ? { full_name: 200, email: 254, phone_number: 10, company_name: 200, budget: 100 }
      : { full_name: 200, email: 254, phone_number: 10, course_interest: 200, qualification: 200, how_heard: 200 }
    const data: Record<string, string | null> = {}
    for (const [name, max] of Object.entries(limits)) {
      const value = body.data?.[name]
      if (typeof value !== 'string' || !value.trim() || value.trim().length > max) return reply(400)
      data[name] = value.trim()
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email as string) || !/^\d{10}$/.test(data.phone_number as string)) return reply(400)
    if (type === 'course') {
      const message = body.data?.message
      if (message != null && (typeof message !== 'string' || message.length > 2000)) return reply(400)
      data.message = message?.trim() || null
    }
    const secret = Deno.env.get('TURNSTILE_SECRET_KEY')
    const url = Deno.env.get('SUPABASE_URL')
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    if (!secret || !url || !serviceKey) return reply(500)
    const check = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST', body: new URLSearchParams({ secret, response: body.token }),
    })
    if (!check.ok) return reply(503)
    const result = await check.json()
    if (!result.success || !hostnames.has(result.hostname) || result.action !== type) return reply(403)
    const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })
    const { error } = await db.from(type === 'lead' ? 'leads' : 'course_enquiries').insert(data)
    return reply(error ? 500 : 200)
  } catch {
    return reply(400)
  }
})
