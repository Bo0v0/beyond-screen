// 云对象：实时搜索 B 站拉片视频
// 部署：HBuilderX 中右键此目录 → 上传并部署（云端）
// 依赖：无（Node 内置 https/crypto），阿里云版空间免费额度即可
const https = require('https')
const crypto = require('crypto')

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

// wbi 混淆表（B 站公开的固定表）
const TAB = [
  46, 47, 18, 2, 53, 8, 23, 32, 15, 50, 10, 31, 58, 3, 45, 35, 27, 43, 5, 49, 33,
  9, 42, 19, 29, 28, 14, 39, 12, 38, 41, 13, 37, 48, 7, 16, 24, 55, 40, 61, 26,
  17, 0, 1, 60, 51, 30, 4, 22, 25, 54, 21, 56, 59, 6, 63, 57, 62, 11, 36, 20, 34,
  44, 52
]

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

function req(url, headers = {}) {
  return new Promise((resolve, reject) => {
    https
      .get(
        url,
        {
          headers: {
            'user-agent': UA,
            accept: 'application/json, text/plain, */*',
            ...headers
          },
          timeout: 8000
        },
        (res) => {
          let b = ''
          res.on('data', (d) => (b += d))
          res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: b }))
        }
      )
      .on('timeout', function () { this.destroy(new Error('timeout')) })
      .on('error', reject)
  })
}

function cleanTitle(t) {
  return String(t || '').replace(/<em class="keyword">|<\/em>/g, '')
}

function fmtDur(sec) {
  const s = Number(sec) || 0
  const m = Math.floor(s / 60)
  return m + ':' + ('0' + (s % 60)).slice(-2)
}

async function getWbiKey(cookie) {
  const h = cookie ? { cookie } : {}
  const r = await req('https://api.bilibili.com/x/web-interface/nav', h)
  const j = JSON.parse(r.body)
  const img = j && j.data && j.data.wbi_img
  if (!img) throw new Error('nav: 拿不到 wbi key')
  const raw =
    img.img_url.split('/').pop().split('.')[0] + img.sub_url.split('/').pop().split('.')[0]
  return TAB.map((i) => raw[i]).join('').slice(0, 32)
}

module.exports = {
  // 返回 { ok, list, msg }；opt: { order, duration } 为 B 站官方搜索筛选参数，由前端用户选择
  async search(title, opt = {}) {
    const kw = String(title || '').trim()
    if (!kw) return { ok: false, list: [], msg: 'empty keyword' }
    try {
      return { ok: true, list: await doSearch(kw, opt), msg: '' }
    } catch (e) {
      return { ok: false, list: [], msg: e.message }
    }
  }
}

async function doSearch(kw, opt) {
  // 1. 访问 B 站首页拿 buvid3 cookie（拿不到就无 cookie 继续）
  let cookie = ''
  try {
    const home = await req('https://www.bilibili.com/')
    const setc = ((home.headers['set-cookie'] || [])).join('; ')
    cookie =
      (setc.match(/[^;]+=[^;]+/g) || []).filter((c) => /buvid3|b_nut|buvid4/.test(c)).join('; ') || ''
  } catch (e) {}

  const wbiKey = await getWbiKey(cookie)

  // 2. 直接搜用户给的关键词（不加任何后缀），用户选的官方筛选参数原样透传
  //    order: '' 综合 / click 最多播放 / pubdate 最新发布；duration: 0 全部 / 1 十分钟内 / 2 十到三十 / 3 三十以上
  const attempt = async (useCookie, referer) => {
    const params = {
      keyword: kw,
      page: 1,
      search_type: 'video',
      wts: Math.floor(Date.now() / 1000)
    }
    if (opt.order) params.order = opt.order
    if (opt.duration) params.duration = opt.duration
    const qs = Object.keys(params)
      .sort()
      .map((k) => k + '=' + encodeURIComponent(params[k]))
      .join('&')
    const sign = crypto.createHash('md5').update(qs + wbiKey).digest('hex')
    const h = { referer }
    if (useCookie && cookie) h.cookie = cookie
    const r = await req(
      'https://api.bilibili.com/x/web-interface/search/type?' + qs + '&w_rid=' + sign,
      h
    )
    if (!r.body.startsWith('{')) throw new Error('search: 风控页 status=' + r.status)
    const j = JSON.parse(r.body)
    if (j.code !== 0) throw new Error('search: code=' + j.code)
    return (j.data && j.data.result) || []
  }

  // 组合 A：buvid3 + search referer → 退避重试 3 次；失败换组合 B：无 cookie + www referer
  let items = []
  const combos = [
    { useCookie: true, referer: 'https://search.bilibili.com/' },
    { useCookie: false, referer: 'https://www.bilibili.com/' }
  ]
  for (const cfg of combos) {
    for (let t = 0; t < 3; t++) {
      try {
        items = await attempt(cfg.useCookie, cfg.referer)
        break
      } catch (e) {
        items = []
        if (t < 2) await sleep(3000 * (t + 1))
      }
    }
    if (items.length) break
  }
  if (!items.length) throw new Error('search: 所有组合均被风控')

  // 3. 用户搜什么就给什么，只滤掉开头就是预告/正式预告的条目，返回 20 条
  //    搜索结果自带 aid/play/duration，无需逐条 view，快且稳
  const list = []
  for (const v of items) {
    if (!v.bvid || list.length >= 20) continue
    const t = cleanTitle(v.title)
    if (/^预告|正式预告|trailer\b/i.test(t)) continue
    list.push({
      bvid: v.bvid,
      aid: v.aid,
      title: t.slice(0, 60),
      author: v.author || '',
      play: v.play || 0,
      duration:
        typeof v.duration === 'number' ? fmtDur(v.duration) : String(v.duration || ''),
      pic: 'https:' + (v.pic || '').replace(/^https?:/, ''),
      // B 站官方分区（供前端按分区筛选）
      tid: v.typeid || 0,
      tname: v.typename || ''
    })
  }
  return list
}
