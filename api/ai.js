/* AI 观影助手：调用 SenseNova OpenAI 兼容接口，返回 JSON 供前端渲染 */
import { AI_CONFIG } from '@/utils/config'
import { localMovies, searchMovies, getSimilar, getDiscovery, searchDoubanMovies } from '@/api/movie'
import { store } from '@/store'

const SYSTEM_PROMPT = [
  '你是「影外 BEYOND SCREEN」微信小程序里的 AI 观影助手，回答简洁、专业。',
  '你只能从【可用影片库】里推荐电影，绝对不能编造片名或 id。',
  '【可用影片库】由本地片库和 TMDB 实时检索结果合并而成，可能包含尚未在首页出现的新片，年份与评分以数据为准。',
  '如果用户问「类似《X》」，不要推荐 X 本身。',
  '回答用中文，2-4 句，最多 4 部推荐。',
  '你必须只输出 JSON，不要 markdown 代码块，不要多余解释，格式：',
  '{"reply":"给用户的回答，可含\\n分段","picks":[{"id":"影片id","reason":"一句话推荐理由"}]}',
  '如果用户只是闲聊、写短评或问概念，picks 返回空数组 []。'
].join('\n')

function tasteProfile() {
  const topN = (arr, n) => arr.slice(0, n).map((m) => m.title).filter(Boolean)
  const genreCount = {}
  const pool = store.archive.length ? store.archive : store.favorites
  pool.forEach((m) => {
    ;(m.genres || []).forEach((g) => {
      genreCount[g] = (genreCount[g] || 0) + 1
    })
  })
  const genres = Object.keys(genreCount)
    .sort((a, b) => genreCount[b] - genreCount[a])
    .slice(0, 3)
  return {
    favorites: topN(store.favorites, 8),
    watched: topN(store.archive.filter((m) => m.status === 'watched'), 8),
    watching: topN(store.archive.filter((m) => m.status === 'watching'), 5),
    want: topN(store.archive.filter((m) => m.status === 'want'), 5),
    topGenres: genres
  }
}

function briefOf(list) {
  return (list || []).map((m) => ({
    id: String(m.id),
    title: m.title,
    year: m.year,
    rating: m.rating,
    genres: m.genres,
    keywords: (m.keywords || []).slice(0, 4)
  }))
}

const GENRE_WORDS = [
  '科幻', '剧情', '悬疑', '喜剧', '动画', '冒险', '爱情', '惊悚',
  '动作', '恐怖', '犯罪', '家庭', '奇幻', '战争', '历史', '纪录'
]

const CAND_MAX = 30
const CAND_TTL = 3 * 60 * 1000
const candCache = new Map()

// 把电影按 id / 片名去重后追加到候选池（本地与 TMDB 的 id 体系不同，靠片名兜重）
function mergeInto(pool, seen, list) {
  ;(list || []).forEach((m) => {
    if (!m || m.id == null) return
    const key = String(m.id)
    const title = String(m.title || '').replace(/\s/g, '')
    if (seen.has(key) || (title && seen.has('t:' + title))) return
    seen.add(key)
    if (title) seen.add('t:' + title)
    pool.push(m)
  })
}

// 按提问实时组装候选片单：优先 TMDB 检索结果，再用本地片库补足
async function collectCandidates(question) {
  const q = String(question || '')
  const local = localMovies()
  const pool = []
  const seen = new Set()

  let title = ''
  const quoted = q.match(/《\s*(.+?)\s*》/)
  if (quoted) {
    title = quoted[1].trim()
  } else {
    const hit = local.find((m) => q.indexOf(m.title) > -1)
    if (hit) title = hit.title
  }

  const genre = GENRE_WORDS.find((g) => q.indexOf(g) > -1)
  const yearHit = q.match(/(19|20)\d{2}/)
  const wantNew = !yearHit && /新片|最新|最近上映|今年|上映/.test(q)

  if (title) {
    // 有明确片名：先找正主，再拿它的相似推荐
    const hits = await searchMovies(title)
    mergeInto(pool, seen, hits.slice(0, 6))
    const base = hits[0]
    if (base && base.id) {
      const similar = await getSimilar(base.id)
      mergeInto(pool, seen, similar.slice(0, 8))
    }
  } else if (genre || yearHit || wantNew) {
    // 类型/年份类提问：走 TMDB 发现接口，取实时片单
    const year = yearHit ? yearHit[0] : wantNew ? String(new Date().getFullYear()) : ''
    const sort = /冷门|小众/.test(q) ? '评分' : /高分|评分/.test(q) ? '评分' : '热度'
    try {
      const d = await getDiscovery({ genre: genre || '全部类型', sort, year })
      mergeInto(pool, seen, (d.list || []).slice(0, 12))
    } catch (e) {
      console.warn('[SCREEN] AI 候选检索失败，转为豆瓣检索：', e.message)
    }
  }

  // 不掺本地 mock：TMDB 检索为空时改用豆瓣条目，保证卡片都有真实封面
  if (!pool.length) {
    mergeInto(pool, seen, await searchDoubanMovies(title || q.replace(/[《》\s]/g, '')))
  }

  return pool.slice(0, CAND_MAX)
}

function candidatesFor(question) {
  const key = String(question || '').trim()
  const hit = candCache.get(key)
  if (hit && Date.now() - hit.t < CAND_TTL) return Promise.resolve(hit.list)
  return collectCandidates(key).then((list) => {
    candCache.set(key, { t: Date.now(), list })
    if (candCache.size > 30) candCache.delete(candCache.keys().next().value)
    return list
  })
}

function jsonFrom(text) {
  let t = String(text || '').trim()
  const fence = t.match(/```(?:json)?([\s\S]*?)```/i)
  if (fence) t = fence[1].trim()
  const start = t.indexOf('{')
  const end = t.lastIndexOf('}')
  if (start < 0 || end <= start) return null
  try {
    return JSON.parse(t.slice(start, end + 1))
  } catch (e) {
    return null
  }
}

function parseReply(content, candidates) {
  const obj = jsonFrom(content)
  if (!obj) return { reply: String(content || '').trim(), picks: [] }
  const all = candidates || []
  const picks = (obj.picks || [])
    .map((p) => {
      const mv = all.find((m) => String(m.id) === String(p && p.id))
      return mv ? { ...mv, reason: String((p && p.reason) || '').slice(0, 60) } : null
    })
    .filter(Boolean)
    .slice(0, 4)
  return { reply: String(obj.reply || '').trim(), picks }
}

function buildMessages(question, history, candidates) {
  const sys = [
    SYSTEM_PROMPT,
    '【可用影片库】' + JSON.stringify(briefOf(candidates)),
    '【用户口味】' + JSON.stringify(tasteProfile())
  ].join('\n')
  const messages = [{ role: 'system', content: sys }]
  history.slice(-12).forEach((h) => {
    messages.push({
      role: h.role === 'ai' ? 'assistant' : 'user',
      content: String(h.text || '').slice(0, 1200)
    })
  })
  messages.push({ role: 'user', content: question })
  return messages
}

// 单次请求：对返回结构做兼容处理，空正文交给上层重试
function requestOnce(messages, maxTokens, temperature) {
  return new Promise((resolve, reject) => {
    uni.request({
      url: AI_CONFIG.BASE.replace(/\/+$/, '') + '/chat/completions',
      method: 'POST',
      timeout: AI_CONFIG.TIMEOUT || 30000,
      header: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + AI_CONFIG.KEY
      },
      data: {
        model: AI_CONFIG.MODEL,
        messages,
        temperature,
        // 该模型会先输出 reasoning，预留足够 tokens 避免正文被截断
        max_tokens: maxTokens,
        stream: false
      },
      success(res) {
        let body = res.data
        if (typeof body === 'string') {
          try {
            body = JSON.parse(body)
          } catch (e) {
            body = null
          }
        }
        if (res.statusCode < 200 || res.statusCode >= 300) {
          const msg = (body && body.error && body.error.message) || 'HTTP ' + res.statusCode
          const err = new Error(msg)
          err.status = res.statusCode
          const h = res.header || {}
          const ra = h['Retry-After'] || h['retry-after']
          if (ra) err.retryAfter = Number(ra) || 0
          reject(err)
          return
        }
        if (!body || !Array.isArray(body.choices) || !body.choices.length) {
          console.warn('[SCREEN] AI 响应结构异常:', String(res.data).slice(0, 200))
          resolve({ content: '', reasoning: '', finish: '' })
          return
        }
        const msg = body.choices[0].message || {}
        resolve({
          content: msg.content || '',
          reasoning: msg.reasoning || msg.reasoning_content || '',
          finish: body.choices[0].finish_reason || ''
        })
      },
      fail(e) {
        reject(new Error((e && e.errMsg) || '网络异常'))
      }
    })
  })
}

// 网关限流（429）时退避重试，避免一次抖动就掉到本地兜底
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function requestWithRetry(messages, maxTokens, temperature) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await requestOnce(messages, maxTokens, temperature)
    } catch (e) {
      const limited = e && e.status === 429
      if (!limited || attempt >= 2) throw e
      const sec = (e.retryAfter || 4) * (attempt + 1)
      await sleep(sec * 1000)
    }
  }
}

// history: [{ role:'user'|'ai', text }]，最多传最近 6 轮
export async function chatWithAI({ question, history = [] }) {
  const candidates = await candidatesFor(question)
  const messages = buildMessages(question, history, candidates)
  let out = await requestWithRetry(messages, 1500, 0.7)
  if (!out.content) {
    // 正文被 reasoning 吃掉时，降低随机性、放开长度再试一次
    console.warn('[SCREEN] AI 正文为空 finish=' + out.finish + '，重试一次')
    const retry = messages.concat([
      { role: 'user', content: '请直接输出最终 JSON 答案，不要输出思考过程。' }
    ])
    out = await requestWithRetry(retry, 3500, 0.3)
  }
  if (out.content) return parseReply(out.content, candidates)
  // 少数兼容网关会把答案塞在 reasoning 里，兜底解析一次
  const obj = jsonFrom(out.reasoning)
  if (obj && obj.reply) return parseReply(JSON.stringify(obj), candidates)
  throw new Error('AI 返回为空')
}

/* ---------------- 影迷画像 ---------------- */
const TASTE_PROMPT = [
  '你是中文资深影评人，擅长从一个人的观影档案里读出他的口味与观影人格。',
  '请根据用户提供的统计数据，写一份「影迷画像」，判断要具体、不要空话。',
  '你必须只输出严格 JSON，不要 markdown 代码块，不要多余解释，格式：',
  '{"title":"一句话称号，10字内","tags":["3-5个口味标签，每个2-6字"],"summary":"120-200字的口味与观影人格分析","strengths":["2-3条优势，每条20字内"],"blindspots":["2-3条盲区或待拓展，每条20字内"],"next":[{"title":"片名","reason":"15字内推荐理由"}]}',
  'summary 用第二人称「你」，next 给 3 部真实存在的电影，不能编造片名。'
].join('\n')

// profile: { total, watched, watching, want, genres, decades, ratings, recent }
export async function analyzeTaste(profile) {
  const messages = [
    { role: 'system', content: TASTE_PROMPT },
    { role: 'user', content: '我的观影档案：' + JSON.stringify(profile) }
  ]
  let out = await requestWithRetry(messages, 1200, 0.6)
  if (!out.content) {
    // 正文被 reasoning 吃掉时，明确要求直接给最终 JSON 再试一次
    console.warn('[SCREEN] 画像正文为空 finish=' + out.finish + '，重试一次')
    const retry = messages.concat([{ role: 'user', content: '请直接输出最终 JSON' }])
    out = await requestWithRetry(retry, 2500, 0.3)
  }
  const obj = jsonFrom(out.content) || jsonFrom(out.reasoning)
  if (!obj) throw new Error('画像解析失败')
  const list = (arr, key) =>
    Array.isArray(arr) ? arr.filter((x) => x && String(x[key] || '').trim()) : []
  return {
    title: String(obj.title || ''),
    tags: Array.isArray(obj.tags) ? obj.tags.map((t) => String(t)).slice(0, 5) : [],
    summary: String(obj.summary || ''),
    strengths: Array.isArray(obj.strengths) ? obj.strengths.map((t) => String(t)) : [],
    blindspots: Array.isArray(obj.blindspots) ? obj.blindspots.map((t) => String(t)) : [],
    next: list(obj.next, 'title')
      .slice(0, 3)
      .map((x) => ({ title: String(x.title), reason: String(x.reason || '') }))
  }
}
