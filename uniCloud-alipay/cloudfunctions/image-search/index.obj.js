'use strict'
/* 云对象：拍照识电影
   客户端上传图片到云存储 → 换临时地址 → 调 SerpApi Google Lens 识别 → 返回片名与链接 */

// 在 serpapi.com 注册获取（免费 100 次/月）
const SERPAPI_KEY = 'PUT_YOUR_SERPAPI_KEY_HERE'

const https = require('https')
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36'
const MAX_ITEMS = 8

function get(url) {
  return new Promise((resolve, reject) => {
    https
      .get(url, {
        headers: { 'user-agent': UA, accept: 'application/json' },
        timeout: 20000
      }, (res) => {
        let b = ''
        res.on('data', (d) => (b += d))
        res.on('end', () => {
          try {
            resolve(JSON.parse(b))
          } catch (e) {
            reject(new Error('识别服务返回异常'))
          }
        })
      })
      .on('timeout', function () {
        this.destroy(new Error('识别超时，请重试'))
      })
      .on('error', reject)
  })
}

// 片名清洗：去掉站点后缀与宣传语，保留结尾的年份标记
function cleanTitle(raw) {
  let s = String(raw == null ? '' : raw).trim()
  if (!s) return ''
  // 「 - 豆瓣」「 | 豆瓣电影」这类站点后缀
  s = s.replace(/\s*[-–—|丨]\s*豆瓣.*$/g, '')
  // 括号里的站点名
  s = s.replace(/\s*[（(]\s*豆瓣\s*[)）]/g, '')
  const ym = s.match(/^(.*?)[\s\-–—|]*[（(](\d{4})[)）]\s*$/)
  if (ym) {
    const name = ym[1].trim().replace(/[\s\-–—|]+$/, '')
    s = (name || ym[1].trim()) + ' (' + ym[2] + ')'
  } else {
    // 没有年份：只丢弃带空格的尾部「- 宣传语」，避免误伤 Spider-Man 这类连字符片名
    s = s.replace(/\s+[-–—|｜]\s*[^\-–—|｜]{1,40}$/g, '')
  }
  return s.trim().slice(0, 80)
}

function sourceOf(link) {
  const l = String(link || '').toLowerCase()
  if (l.indexOf('douban.com') > -1) return '豆瓣'
  if (l.indexOf('themoviedb.org') > -1) return 'TMDB'
  if (l.indexOf('imdb.com') > -1) return 'IMDb'
  return '网页'
}

// 疑似电影：来自影视站点，或标题带豆瓣 / 年份标记
function isMovieLike(item) {
  const link = String((item && item.link) || '').toLowerCase()
  if (link.indexOf('douban.com') > -1) return true
  if (link.indexOf('themoviedb.org') > -1) return true
  if (link.indexOf('imdb.com') > -1) return true
  const t = String((item && item.title) || '')
  if (/[（(]\s*豆瓣\s*[)）]/.test(t)) return true
  if (/- 豆瓣/.test(t)) return true
  if (/[（(]\s*(19|20)\d{2}\s*[)）]/.test(t)) return true
  return false
}

// 社交/电商/视频站点的结果通常只是同款海报或讨论帖，片名不可靠
const JUNK_HOSTS = [
  'youtube.com',
  'facebook.com',
  'instagram.com',
  'pinterest',
  'twitter.com',
  'x.com',
  'reddit.com',
  'amazon.',
  'ebay.',
  'etsy.com',
  'aliexpress',
  'taobao.com',
  'jd.com',
  'linkedin.com'
]

function isJunk(link) {
  const l = String(link || '').toLowerCase()
  return JUNK_HOSTS.some((h) => l.indexOf(h) > -1)
}

// 影视资料站优先，维基次之，其余最后
function rankOf(link) {
  const l = String(link || '').toLowerCase()
  if (l.indexOf('douban.com') > -1) return 0
  if (l.indexOf('themoviedb.org') > -1) return 0
  if (l.indexOf('imdb.com') > -1) return 0
  if (l.indexOf('wikipedia.org') > -1) return 1
  return 2
}

module.exports = {
  async search({ uid, fileID } = {}) {
    try {
      const id = String(fileID == null ? '' : fileID).trim()
      if (!id) return { ok: false, msg: '缺少图片地址' }
      if (!SERPAPI_KEY || SERPAPI_KEY === 'PUT_YOUR_SERPAPI_KEY_HERE') {
        return { ok: false, msg: '尚未配置 SerpApi key' }
      }

      // 云存储 fileID → https 临时地址，SerpApi 需要公网可直接访问的图片链接
      let imageUrl = ''
      try {
        const r = await uniCloud.getTempFileURL({ fileList: [id] })
        const f = r && r.fileList && r.fileList[0]
        imageUrl = (f && (f.tempFileURL || f.tempFileUrl)) || ''
      } catch (e) {
        imageUrl = ''
      }
      if (!imageUrl) return { ok: false, msg: '图片地址获取失败' }

      const url =
        'https://serpapi.com/search.json?engine=google_lens' +
        '&url=' + encodeURIComponent(imageUrl) +
        '&api_key=' + encodeURIComponent(SERPAPI_KEY)
      const d = await get(url)

      if (d && d.error) return { ok: false, msg: String(d.error) }

      let raw = Array.isArray(d && d.visual_matches) ? d.visual_matches : []
      if (!raw.length) raw = Array.isArray(d && d.text_results) ? d.text_results : []
      if (!raw.length) return { ok: true, list: [] }

      // 先按来源可靠度排序，再清洗片名去重，避免红人/购物链接排在前面
      const ranked = raw
        .filter((it) => it && isMovieLike(it) && !isJunk(it.link))
        .map((it) => ({ it, rank: rankOf(it.link) }))
        .sort((a, b) => a.rank - b.rank)

      const seen = {}
      const list = []
      for (let i = 0; i < ranked.length && list.length < MAX_ITEMS; i++) {
        const item = ranked[i].it
        const title = cleanTitle(item.title)
        if (!title) continue
        const key = title.toLowerCase()
        if (seen[key]) continue
        seen[key] = 1
        list.push({
          title,
          link: String(item.link || ''),
          source: sourceOf(item.link),
          thumbnail: String(item.thumbnail || '')
        })
      }
      return { ok: true, list }
    } catch (e) {
      return { ok: false, msg: String((e && e.message) || '识别失败') }
    }
  }
}
