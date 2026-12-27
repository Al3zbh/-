const env = k => Deno.env.get(k)
const cors = {'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'content-type,x-admin-password'}
const out = (b, status = 200) => new Response(JSON.stringify(b), {status, headers:{...cors,'Content-Type':'application/json'}})
const db = async (path, method = 'GET', body) => {
  const key = env('SUPABASE_SERVICE_ROLE_KEY')
  const r = await fetch(env('SUPABASE_URL') + '/rest/v1/' + path, {method, body: body && JSON.stringify(body),
    headers:{apikey:key, Authorization:'Bearer ' + key, 'Content-Type':'application/json'}})
  if (!r.ok) { const e = new Error(await r.text()); e.status = r.status; throw e }
  return method === 'GET' ? r.json() : null
}
async function ai(prompt) {
  const messages = [{role:'user', content:prompt}]
  for (let k = 0; k < 3; k++) {
    const r = await fetch('https://api.anthropic.com/v1/messages', {method:'POST',
      headers:{'x-api-key':env('ANTHROPIC_API_KEY'), 'anthropic-version':'2023-06-01', 'content-type':'application/json'},
      body:JSON.stringify({model:env('AI_MODEL') || 'claude-sonnet-5-6', max_tokens:8000, messages,
        tools:[{type:'web_search_20250305', name:'web_search', max_uses:6}]})})
    const d = await r.json()
    if (!r.ok) throw new Error(d.error?.message || 'AI error')
    if (d.stop_reason === 'pause_turn') { messages.push({role:'assistant', content:d.content}); continue }
    const t = d.content.filter(c => c.type === 'text').map(c => c.text).join('')
    return JSON.parse(t.slice(t.indexOf('<json>') + 6, t.lastIndexOf('</json>')))
  }
  throw new Error('AI did not finish')
}
const norm = s => String(s).toLowerCase().replace(/[\u064B-\u065F]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[^a-z0-9\u0621-\u064A]+/g,' ').trim()
const similar = (a, b) => { const x = new Set(norm(a).split(' ')), y = new Set(norm(b).split(' ')); const n = [...x].filter(w => y.has(w)).length; return n / (x.size + y.size - n) >= 0.6 }
const clean = s => String(s).replace(/[<>]/g, '')
function valid(c) {
  const [type,, d, text, a, right] = c
  if (!text || !(d >= 1 && d <= 8.5)) return false
  if (type === 'text') return Array.isArray(a) && a.length > 0
  if (type === 'near') return a > 0 && Number.isFinite(right)
  if (type === 'one') return Array.isArray(a) && a.length === 4 && new Set(a).size === 4 && Array.isArray(right) && right.length === 1 && Number.isInteger(right[0]) && right[0] >= 0 && right[0] < 4
  if (type === 'multi') return Array.isArray(a) && a.length === 4 && new Set(a).size === 4 && Array.isArray(right) && right.length >= 2 && right.every(i => Number.isInteger(i) && i >= 0 && i < 4) && new Set(right).size === right.length
}
Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', {headers:cors})
  try {
    const pass = env('ADMIN_PASSWORD') || ''
    if (pass.length < 12 || req.headers.get('x-admin-password') !== encodeURIComponent(pass)) {
      await new Promise(r => setTimeout(r, 1500)); return out({error:'كلمة المرور خاطئة أو أقصر من 12 حرفاً'}, 401) }
    const b = await req.json()
    if (b.action === 'list') return out({rows: await db('questions?status=eq.pending&order=id&limit=500')})
    if (b.action === 'review') { await db('questions?id=eq.' + Number(b.id), 'PATCH', {status: b.ok ? 'approved' : 'rejected'}); return out({}) }
    if (b.action !== 'generate') return out({error:'طلب غير معروف'}, 400)
    const n = Math.min(10, Math.max(1, Math.floor(b.n) || 1)), d = Math.min(8.5, Math.max(1, Number(b.difficulty) || 3))
    const category = clean(b.category).slice(0, 40)
    const allCategories = category === 'all'
    const categoryList = ['كرة قدم','تاريخ','جغرافيا','سينما','أنيميشن','معلومات عامة','علوم','الثقافة السعودية','الثقافة العربية','معالم']
    const since = new Date(Date.now() - 864e5).toISOString()
    const used = (await db('gen_log?select=n&created_at=gte.' + since)).reduce((s, x) => s + x.n, 0)
    if (used + n > Number(env('DAILY_LIMIT') || 200)) return out({error:'بلغت حد التوليد خلال 24 ساعة'}, 429)
    await db('gen_log', 'POST', {n})
    const have = (await db('questions?select=q&limit=5000' + (allCategories ? '' : '&category=eq.' + encodeURIComponent(category)))).map(x => x.q[3])
    have.push(...(Array.isArray(b.existing) ? b.existing.slice(0, 300).map(String) : []))
    const made = (await ai(`اكتب ${n} أسئلة مسابقات ممتعة (ليست مدرسية) بالعربية لجلسة أصدقاء. الفئة: ${allCategories ? 'وزّع الأسئلة بالتوازن على هذه الفئات: ' + categoryList.join('، ') + '، واكتب اسم الفئة الصحيح في العنصر نفسه' : category}. الصعوبة: ${d} من 8.5. النوع: ${clean(b.type)}.
تحقق من كل حقيقة بالبحث ولا تعتمد على الذاكرة. إجابة واحدة لا تحتمل الخلاف. ما يتغير مع الوقت حدد له الموسم أو السنة.
لا تكرر هذه الأسئلة ولو بصياغة أخرى: ${JSON.stringify(have)}
أعد المصفوفة بين <json> و </json>، وكل عنصر أحد هذه الأشكال:
["one",الفئة,الصعوبة,السؤال,[4 خيارات],[رقم الصحيح من 0],تفسير قصير]
["multi",الفئة,الصعوبة,السؤال,[4 خيارات],[أرقام كل الإجابات الصحيحة، اثنتان أو أكثر],تفسير قصير]
["text",الفئة,الصعوبة,السؤال,[كل الصيغ المقبولة: عربي، إنجليزي، اسم كامل ومختصر],0,تفسير]
["near",الفئة,الصعوبة,السؤال الرقمي,هامش التقارب,القيمة الصحيحة,تفسير]`))
      .filter(c => Array.isArray(c) && valid(c)).slice(0, n)
      .map(c => c.map(v => typeof v === 'string' ? clean(v) : Array.isArray(v) ? v.map(x => typeof x === 'string' ? clean(x) : x) : v))
      .filter(c => allCategories ? categoryList.includes(c[1]) : c[1] === category)
    made.forEach(c => { if (!allCategories) c[1] = category; if (c[0] === 'one') { const good = c[4][c[5][0]]; c[4].sort(() => Math.random() - .5); c[5] = [c[4].indexOf(good)] } })
    if (!made.length) return out({added:0, rejected:['لم ينتج النموذج سؤالاً صالحاً']})
    const checks = await ai(`أنت مدقق صارم. تحقق من كل سؤال بالبحث بشكل مستقل. ارفض إن كانت الإجابة خاطئة أو غير مؤكدة، أو السؤال غامض، أو له أكثر من إجابة، أو معلومة متغيرة بلا تاريخ، أو صيغة مقبولة خاطئة، أو مكرر دلالياً مع: ${JSON.stringify(have)}
الأسئلة: ${JSON.stringify(made)}
أعد بين <json> و </json>: [{"i":رقم السؤال من 0,"ok":true/false,"reason":"","source":"رابط المصدر"}]`)
    let added = 0; const rejected = []
    for (const [i, q] of made.entries()) {
      const v = checks.find(x => x.i === i)
      if (!v?.ok || !/^https:\/\//.test(v.source)) { rejected.push(q[3] + ': ' + (v?.reason || 'لم يتم التحقق')); continue }
      if (have.some(h => similar(h, q[3]))) { rejected.push(q[3] + ': مكرر'); continue }
      try { await db('questions', 'POST', {q, category:q[1], norm:norm(q[3]), source:v.source}); added++; have.push(q[3]) }
      catch (e) { if (e.status !== 409) throw e; rejected.push(q[3] + ': مكرر') }
    }
    return out({added, rejected})
  } catch (e) { return out({error:e.message}, 500) }
})
