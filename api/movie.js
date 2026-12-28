import { CONFIG, IMG } from '@/utils/config'
import { tmdb, douban, doubanJ, podcastShows, podcastRss, boxOffice, boxDaily } from '@/utils/request'
import { MOVIES } from '@/mock/data'

const PAGE_SIZE = 9

const PALETTE = [
  ['#FF2D7A', '#7B4DFF'],
  ['#11C8FF', '#7CBF3F'],
  ['#FFD400', '#FF2D7A'],
  ['#7B4DFF', '#11C8FF'],
  ['#7CBF3F', '#FFD400'],
  ['#B9A0FF', '#2B5BFF']
]

const GENRE_ID = {
  科幻: 878,
  剧情: 18,
  悬疑: 9648,
  喜剧: 35,
  动画: 16,
  冒险: 12,
  爱情: 10749,
  惊悚: 53,
  动作: 28,
  犯罪: 80,
  奇幻: 14,
  纪录: 99,
  恐怖: 27,
  家庭: 10751,
  战争: 10752,
  历史: 36
}

const TMDB_GENRE = {
  28: '动作',
  12: '冒险',
  16: '动画',
  35: '喜剧',
  80: '犯罪',
  99: '纪录',
  18: '剧情',
  10751: '家庭',
  14: '奇幻',
  36: '历史',
  27: '恐怖',
  10402: '音乐',
  9648: '悬疑',
  10749: '爱情',
  878: '科幻',
  53: '惊悚',
  10752: '战争',
  37: '西部'
}

const SORT_MAP = {
  热度: 'popularity.desc',
  评分: 'vote_average.desc',
  最新: 'primary_release_date.desc'
}

const offline = () => CONFIG.OFFLINE_MODE || !CONFIG.TMDB_API_KEY

function paletteOf(id) {
  const n = Math.abs(Number(id) || 0)
  return PALETTE[n % PALETTE.length]
}

function normalize(raw) {
  const genres = raw.genres
    ? raw.genres.map((g) => g.name)
    : (raw.genre_ids || []).map((id) => TMDB_GENRE[id]).filter(Boolean)
  return {
    id: raw.id,
    title: raw.title || raw.name || '未命名',
    originalTitle: (raw.original_title || raw.original_name || '').toUpperCase(),
    year: (raw.release_date || '').slice(0, 4) || '—',
    rating: raw.vote_average ? Number(raw.vote_average.toFixed(1)) : 0,
    votes: raw.vote_count || '—',
    runtime: raw.runtime || 0,
    genres,
    keywords: [],
    poster: IMG.poster(raw.poster_path),
    backdrop: IMG.backdrop(raw.backdrop_path),
    colors: paletteOf(raw.id),
    glyph: (raw.title || raw.name || '影').slice(0, 1),
    tagline: raw.tagline || '',
    overview: raw.overview || '暂无简介。',
    cast: [],
    stills: [],
    reviews: [],
    section: 'now'
  }
}

/* ---------------- 本地数据 ---------------- */

function localHome() {
  const now = MOVIES.filter((m) => m.section === 'now')
  const upcoming = MOVIES.filter((m) => m.section === 'upcoming')
  const trending = MOVIES.slice().sort((a, b) => b.rating - a.rating).slice(0, 6)
  return { hero: now.slice(0, 3), now, upcoming, trending }
}

function localDiscover({ genre, sort, minRating, year, page }) {
  let list = MOVIES.filter((m) => m.section === 'now')
  if (genre && genre !== '全部类型') list = list.filter((m) => m.genres.includes(genre))
  if (minRating) list = list.filter((m) => m.rating >= minRating)
  if (year === '2020 年代') list = list.filter((m) => Number(m.year) >= 2020)
  if (sort === '评分') list.sort((a, b) => b.rating - a.rating)
  else if (sort === '最新') list.sort((a, b) => Number(b.year) - Number(a.year))

  const start = (page - 1) * PAGE_SIZE
  return {
    list: list.slice(start, start + PAGE_SIZE),
    hasMore: start + PAGE_SIZE < list.length,
    totalPages: Math.max(1, Math.ceil(list.length / PAGE_SIZE)),
    total: list.length
  }
}

function localSearch(keyword) {
  const k = keyword.trim()
  if (!k) return []
  return MOVIES.filter(
    (m) =>
      m.title.includes(k) ||
      m.originalTitle.toLowerCase().includes(k.toLowerCase()) ||
      m.genres.some((g) => g.includes(k)) ||
      m.keywords.some((w) => w.includes(k))
  )
}

/* ---------------- 对外接口 ---------------- */

export async function getHome() {
  if (offline()) return localHome()
  try {
    const [nowRes, soonRes, trendRes] = await Promise.all([
      tmdb('/movie/now_playing', { region: 'CN', page: 1 }),
      tmdb('/movie/upcoming', { region: 'CN', page: 1 }),
      tmdb('/trending/movie/week')
    ])
    const now = (nowRes.results || []).map(normalize)
    const upcoming = (soonRes.results || []).map(normalize)
    const trending = (trendRes.results || []).slice(0, 6).map(normalize)
    return { hero: now.slice(0, 3), now, upcoming, trending }
  } catch (e) {
    console.warn('[SCREEN] 真实接口不可用，已降级到本地数据：', e.message)
    return localHome()
  }
}

export async function getDiscovery({ genre = '全部类型', sort = '热度', minRating = 0, year = '', page = 1 } = {}) {
  if (offline()) return localDiscover({ genre, sort, minRating, year, page })
  try {
    const data = await tmdb('/discover/movie', {
      page,
      sort_by: SORT_MAP[sort] || SORT_MAP['热度'],
      with_genres: GENRE_ID[genre] || undefined,
      'vote_average.gte': minRating || undefined,
      'primary_release_date.gte': year === '2020 年代' ? '2020-01-01' : undefined,
      'primary_release_year': /^\d{4}$/.test(String(year || '')) ? Number(year) : undefined,
      'vote_count.gte': sort === '评分' ? 800 : 100
    })
    return {
      list: (data.results || []).map(normalize),
      hasMore: page < (data.total_pages || 1),
      totalPages: data.total_pages || 1,
      total: data.total_results || 0
    }
  } catch (e) {
    console.warn('[SCREEN] 片库接口失败，已降级到本地数据：', e.message)
    return localDiscover({ genre, sort, minRating, year, page })
  }
}

// 按条件实时发现影片（AI 片单定制用）：多类型按「或」匹配，年代用区间
export async function discoverMovies({
  genres = [],
  yearFrom = 0,
  yearTo = 0,
  minRating = 0,
  sort = '热度',
  page = 1
} = {}) {
  if (offline()) return []
  const ids = (genres || []).map((g) => GENRE_ID[g]).filter(Boolean)
  try {
    const data = await tmdb('/discover/movie', {
      page,
      sort_by: SORT_MAP[sort] || SORT_MAP['热度'],
      with_genres: ids.length ? ids.join('|') : undefined,
      'vote_average.gte': minRating || undefined,
      'primary_release_date.gte': yearFrom ? yearFrom + '-01-01' : undefined,
      'primary_release_date.lte': yearTo ? yearTo + '-12-31' : undefined,
      'vote_count.gte': minRating >= 8 ? 500 : 200
    })
    return (data.results || []).map(normalize)
  } catch (e) {
    console.warn('[SCREEN] 片单发现失败：', e.message)
    return []
  }
}

export async function getDetail(id) {
  const local = MOVIES.find((m) => String(m.id) === String(id))
  if (offline()) return local || MOVIES[0]

  // 软请求：失败返回 null，不抛异常（兼容不支持 allSettled 的小程序环境）
  const soft = async (p) => {
    try {
      return await p
    } catch (e) {
      console.warn('[SCREEN] 附加数据请求失败：', e.message)
      return null
    }
  }

  try {
    // 核心信息单独请求（响应小、成功率高），失败才走兜底
    const raw = await tmdb(`/movie/${id}`)
    const movie = normalize(raw)

    // 演职员 / 剧照 / 短评：并行各自请求，互不影响，
    // 任何一个挂了只缺对应板块，不会拖垮整页
    const [credits, images, reviews] = await Promise.all([
      soft(tmdb(`/movie/${id}/credits`)),
      soft(tmdb(`/movie/${id}/images`, { include_image_language: 'zh,en,null' })),
      soft(tmdb(`/movie/${id}/reviews`))
    ])

    if (credits) {
      // castTotal：演职员总数（演员+剧组），详情页「全部 N 人 ›」用
      movie.castTotal = ((credits.cast || []).length + (credits.crew || []).length) || 0
      const cast = (credits.cast || []).slice(0, 10).map((c) => ({
        name: c.name,
        pid: c.id,
        char: `饰 ${c.character || '—'}`,
        glyph: (c.name || '演').slice(0, 1),
        color: paletteOf(c.id)[0],
        avatar: IMG.profile(c.profile_path)
      }))
      const director = (credits.crew || []).find((c) => c.job === 'Director')
      if (director) {
        cast.unshift({
          name: director.name,
          pid: director.id,
          char: '导演',
          glyph: director.name.slice(0, 1),
          color: '#7B4DFF',
          avatar: IMG.profile(director.profile_path)
        })
      }
      movie.cast = cast
    }

    if (images) {
      // stillTotal：剧照总数，详情页「全部 N 张 ›」用（页面里只展示前 6 张）
      movie.stillTotal = (images.backdrops || []).length
      movie.stills = (images.backdrops || [])
        .slice(0, 6)
        .map((s) => ({ img: IMG.backdrop(s.file_path) }))
    }

    if (reviews) {
      movie.reviews = (reviews.results || []).slice(0, 4).map((r) => {
        const text = (r.content || '').replace(/\s+/g, ' ').trim()
        return {
          name: r.author || 'TMDB 用户',
          pid: '',
          initial: (r.author || 'T').slice(0, 1).toUpperCase(),
          color: paletteOf(r.id || 7)[0],
          text: text.length > 150 ? text.slice(0, 150) + '…' : text,
          time: (r.created_at || '').slice(0, 10),
          stars: r.rating ? Math.round(r.rating / 2) : null,
          source: 'TMDB'
        }
      })
    }

    // 豆瓣中文短评：失败只返回空列表，不影响整页
    const db = await fetchDoubanComments(movie.title || movie.originalTitle, { start: 0, count: 4 })
    if (db.list.length) {
      movie.reviews = [...db.list, ...(movie.reviews || [])].slice(0, 6)
      movie._dbId = db.dbId
      movie._dbTotal = db.total
    }

    return movie
  } catch (e) {
    // 兜底只认本地库中真实存在的 id，绝不冒充别的电影
    console.warn('[SCREEN] 详情接口失败：', e.message)
    return local || null
  }
}

export async function searchMovies(keyword) {
  if (offline()) return localSearch(keyword)
  try {
    const data = await tmdb('/search/movie', { query: keyword, page: 1 })
    return (data.results || []).map(normalize)
  } catch (e) {
    return localSearch(keyword)
  }
}

// 豆瓣中文短评：TMDB 短评覆盖率低，用豆瓣补足（搜标题 → 豆瓣 id → 热门短评）
const doubanIdCache = new Map()

/* ---------------- 电影原声带 OST（iTunes Search API） ---------------- */

const ostCache = new Map()
const ostTrackCache = new Map()

function cleanTitleForOst(t) {
  return String(t || '')
    .replace(/[（(].*?[)）]/g, '')
    .replace(/[''":：.!?！？]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function itunesGet(path) {
  return new Promise((resolve, reject) => {
    uni.request({
      url: 'https://itunes.apple.com' + path,
      method: 'GET',
      timeout: 12000,
      success: (r) => resolve(r.data),
      fail: (e) => reject(new Error((e && e.errMsg) || 'request fail'))
    })
  })
}

function normAlbums(list) {
  return (list || [])
    .filter((a) => a.cid)
    .sort((a, b) => (b.genre === 'Soundtrack') - (a.genre === 'Soundtrack'))
    .slice(0, 8)
    .map((a) => ({
      ...a,
      name: String(a.name || '').replace(/\s*\(\s*(Original Motion Picture )?Soundtrack\s*\)\s*$/i, ''),
      genre: undefined
    }))
}

// 原声带专辑列表（英文精确片名优先，中文片名兜底）
export async function getMovieOstAlbums(title, originalTitle) {
  const en = cleanTitleForOst(originalTitle)
  const zh = cleanTitleForOst(title)
  const tries = []
  if (en && en.toLowerCase() !== zh.toLowerCase()) tries.push(en)
  if (zh) tries.push(zh)
  for (const t of tries) {
    if (ostCache.has(t)) return ostCache.get(t)
    let raw = null

    // 1. 云函数通道（需在 HBuilderX 部署 ost-search 云对象）
    try {
      const res = await uniCloud.importObject('ost-search', { customUI: true }).search(t, 'album')
      if (res && res.ok && res.list && res.list.length) raw = res.list
    } catch (e) {
      console.warn('[SCREEN] OST 专辑·云函数通道失败:', e.message)
    }

    // 2. 降级：小程序直连 iTunes（真机开发版可用）
    if (!raw) {
      try {
        const d = await itunesGet('/search?term=' + encodeURIComponent(t) + '&entity=album&limit=12&media=music')
        raw = ((d && d.results) || []).map((a) => ({
          cid: a.collectionId,
          name: a.collectionName || '',
          artist: a.artistName || '',
          cover: (a.artworkUrl100 || '').replace('100x100bb', '500x500bb'),
          count: a.trackCount || 0,
          genre: a.primaryGenreName || ''
        }))
      } catch (e) {
        console.warn('[SCREEN] OST 专辑·直连失败:', e.message)
      }
    }

    const list = normAlbums(raw)
    ostCache.set(t, list)
    if (list.length) return list
  }
  return []
}

// 专辑曲目列表（cid 可跳转外链，trackNumber 排序）
export async function getOstTracks(cid) {
  const id = Number(cid)
  if (!id) return []
  if (ostTrackCache.has(id)) return ostTrackCache.get(id)
  let list = []
  try {
    const res = await uniCloud.importObject('ost-search', { customUI: true }).tracks(id)
    if (res && res.ok && res.list) list = res.list
  } catch (e) {
    console.warn('[SCREEN] OST 曲目·云函数通道失败:', e.message)
  }
  if (!list.length) {
    try {
      const d = await itunesGet('/lookup?id=' + id + '&entity=song&limit=50')
      list = ((d && d.results) || [])
        .filter((s) => s.wrapperType === 'track' && s.previewUrl)
        .sort((a, b) => (a.trackNumber || 0) - (b.trackNumber || 0))
        .map((s) => ({
          name: s.trackName || '',
          artist: s.artistName || '',
          album: s.collectionName || '',
          dur: s.trackTimeMillis ? Math.round(s.trackTimeMillis / 1000) : 0,
          preview: s.previewUrl,
          no: s.trackNumber || 0
        }))
    } catch (e) {
      console.warn('[SCREEN] OST 曲目·直连失败:', e.message)
    }
  }
  ostTrackCache.set(id, list)
  return list
}

function doubanImg(u) {
  // 豆瓣 img2 节点常被 CDN 直接 403（img1/img3/img9 正常），统一换到 img1
  const src = u ? String(u).replace(/\/\/img2\.doubanio\.com\//, '//img1.doubanio.com/') : ''
  return src ? CONFIG.PROXY.replace(/\/+$/, '') + '/dimg?u=' + encodeURIComponent(src) : ''
}

// 取影片横版剧照（最多 3 张，供片库列表轮播；失败返回空数组）
export async function getMovieStills(id) {
  if (offline() || !id) return []
  try {
    const d = await tmdb(`/movie/${id}/images`, { include_image_language: 'zh,en,null' })
    return (d.backdrops || [])
      .filter((s) => s && s.file_path)
      .slice(0, 3)
      .map((s) => IMG.backdrop(s.file_path))
  } catch (e) {
    return []
  }
}

// 取影片全部剧照（供剧照瀑布流页，返回 url + 宽高比；失败返回空数组）
export async function getMovieAllStills(id) {
  if (offline() || !id) return []
  try {
    const d = await tmdb(`/movie/${id}/images`, { include_image_language: 'zh,en,null' })
    return (d.backdrops || [])
      .filter((s) => s && s.file_path)
      .map((s) => ({ url: IMG.backdrop(s.file_path), w: s.width, h: s.height }))
  } catch (e) {
    return []
  }
}

// TMDB 剧组部门 → 中文分组（演职员页用，数组顺序即展示顺序；en 是分组标题的英文，参考豆瓣双语表头）
const CREW_DEPTS = [
  { key: 'directing', label: '导演', en: 'Director', depts: ['Directing'] },
  { key: 'writing', label: '编剧', en: 'Screenwriter', depts: ['Writing'] },
  { key: 'production', label: '制片', en: 'Producer', depts: ['Production'] },
  { key: 'sound', label: '音乐 / 音效', en: 'Music', depts: ['Sound'] },
  { key: 'camera', label: '摄影', en: 'Cinematography', depts: ['Camera'] },
  { key: 'editing', label: '剪辑', en: 'Editor', depts: ['Editing'] },
  { key: 'art', label: '美术', en: 'Art', depts: ['Art'] },
  { key: 'costume', label: '服装 / 化妆', en: 'Costume & Make-Up', depts: ['Costume & Make-Up'] },
  { key: 'vfx', label: '视觉特效', en: 'Visual Effects', depts: ['Visual Effects'] },
  { key: 'lighting', label: '灯光', en: 'Lighting', depts: ['Lighting'] },
  { key: 'crew', label: '其他剧组', en: 'Crew', depts: ['Crew'] }
]

// 单人代表作：取其参演影片按热度排序去重后的前 3 部片名（失败返回空）
async function personKnownWorks(pid) {
  try {
    const d = await tmdb(`/person/${pid}/movie_credits`)
    const mine = (d.cast || [])
      .filter((x) => x.title)
      .sort((a, b) => (b.popularity || 0) - (a.popularity || 0))
    const seen = {}
    const out = []
    for (const m of mine) {
      if (seen[m.title]) continue
      seen[m.title] = 1
      out.push(m.title)
      if (out.length >= 3) break
    }
    return out
  } catch (e) {
    return []
  }
}

// 取影片完整演职员（供演职员页：全阵容列表 + 剧组按部门分组 + 重点人物代表作；失败返回空）
export async function getMovieCredits(id) {
  const empty = { cast: [], crewGroups: [], total: 0 }
  if (offline() || !id) return empty
  try {
    const d = await tmdb(`/movie/${id}/credits`)
    // name（zh-CN 请求）+ original_name 组成「中文名 + 原名」双语展示，参考豆瓣
    const cast = (d.cast || []).map((c) => ({
      name: c.name,
      en: c.original_name && c.original_name !== c.name ? c.original_name : '',
      pid: c.id,
      char: c.character || '',
      glyph: (c.name || '演').slice(0, 1),
      color: paletteOf(c.id)[0],
      avatar: IMG.profile(c.profile_path),
      works: []
    }))
    const crew = d.crew || []
    const mapCrew = (c) => ({
      name: c.name,
      en: c.original_name && c.original_name !== c.name ? c.original_name : '',
      pid: c.id,
      job: c.job || '',
      glyph: (c.name || '剧').slice(0, 1),
      color: paletteOf(c.id)[0],
      avatar: IMG.profile(c.profile_path),
      works: []
    })
    const crewGroups = CREW_DEPTS.map((g) => ({
      key: g.key,
      label: g.label,
      en: g.en,
      list: crew.filter((c) => g.depts.includes(c.department)).map(mapCrew)
    })).filter((g) => g.list.length)
    // 不在标准部门里的人收进「其他」，一个不漏
    const known = {}
    CREW_DEPTS.forEach((g) => g.depts.forEach((x) => (known[x] = 1)))
    const rest = crew.filter((c) => !known[c.department])
    if (rest.length) {
      crewGroups.push({ key: 'rest', label: '其他', en: 'Others', list: rest.map(mapCrew) })
    }
    // 代表作：只给「导演/编剧全员 + 前 12 位演员」拉，其余人不拉，
    // 一次进这页最多多 ~20 个并行请求，控制量
    const want = {}
    cast.slice(0, 12).forEach((c) => (want[c.pid] = 1))
    const dw = (crewGroups.find((g) => g.key === 'directing') || {}).list || []
    const ww = (crewGroups.find((g) => g.key === 'writing') || {}).list || []
    dw.concat(ww).slice(0, 8).forEach((c) => (want[c.pid] = 1))
    const pids = Object.keys(want)
    const lists = await Promise.all(pids.map((p) => personKnownWorks(p)))
    const worksMap = {}
    pids.forEach((p, i) => (worksMap[p] = lists[i]))
    cast.forEach((c) => { if (worksMap[c.pid] && worksMap[c.pid].length) c.works = worksMap[c.pid] })
    crewGroups.forEach((g) =>
      g.list.forEach((m) => { if (worksMap[m.pid] && worksMap[m.pid].length) m.works = worksMap[m.pid] })
    )
    return { cast, crewGroups, total: cast.length + crew.length }
  } catch (e) {
    return empty
  }
}

// 标题 → 豆瓣条目 id（带缓存，同片不重复搜索）
export async function resolveDoubanId(title) {
  if (!title) return null
  if (doubanIdCache.has(title)) return doubanIdCache.get(title)
  const s = await douban('/search/subjects', { q: title, limit: 8 })
  const items = (s.subjects && s.subjects.items) || []
  const match =
    items.find((it) => it.target && it.target.title === title) ||
    items.find((it) => it.target && (it.target.title || '').indexOf(title) >= 0)
  if (!match || !match.target || !match.target.id) return null
  doubanIdCache.set(title, match.target.id)
  return match.target.id
}

// 关键词 → 豆瓣电影条目（带真实封面，供 AI 推荐与兜底使用）
export async function searchDoubanMovies(keyword) {
  const q = String(keyword || '').trim()
  if (!q || offline() || !CONFIG.PROXY) return []
  try {
    const s = await douban('/search/subjects', { q, limit: 8 })
    const items = (s.subjects && s.subjects.items) || []
    return items
      .map((it) => (it && it.target ? it.target : null))
      .filter((t) => t && t.title && t.id)
      .filter((t) => !t.target_type || t.target_type === 'movie')
      .map((t) => ({
        id: String(t.id),
        title: t.title,
        originalTitle: (t.original_title || '').toUpperCase(),
        year: String(t.year || '').slice(0, 4) || '—',
        rating: (t.rating && t.rating.value) || 0,
        // card_subtitle 形如「美国 英国 / 剧情 科幻 / 导演 / 主演」
        genres: ((t.card_subtitle || '').split(' / ')[1] || '')
          .split(' ')
          .filter(Boolean)
          .slice(0, 3),
        poster: doubanImg((t.pic && (t.pic.large || t.pic.normal)) || t.cover_url),
        colors: paletteOf(t.id || 0),
        glyph: String(t.title || '影').slice(0, 1),
        db: true
      }))
      .filter((m) => m.poster)
  } catch (e) {
    console.warn('[SCREEN] 豆瓣搜索失败：', e.message)
    return []
  }
}

// 分页取豆瓣短评：返回 { list, total, dbId }
export async function fetchDoubanComments(title, opt = {}) {
  const { start = 0, count = 20, dbId = '' } = opt
  if (offline() || !CONFIG.PROXY) return { list: [], total: 0, dbId: '' }
  try {
    const id = dbId || (await resolveDoubanId(title))
    if (!id) return { list: [], total: 0, dbId: '' }
    const d = await douban(`/movie/${id}/interests`, { count, start })
    const list = (d.interests || [])
      .filter((it) => it.comment)
      .map((it) => {
        const name = (it.user && it.user.name) || '豆瓣网友'
        const text = (it.comment || '').trim()
        return {
          name,
          avatar: doubanImg(it.user && it.user.avatar),
          initial: name.slice(0, 1),
          color: paletteOf(it.id || id)[0],
          text: text.length > 300 ? text.slice(0, 300) + '…' : text,
          time: (it.create_time || '').slice(0, 10),
          ts: it.create_time || '',
          stars: (it.rating && it.rating.value) || null,
          votes: it.vote_count || 0,
          source: '豆瓣'
        }
      })
    return { list, total: d.total || 0, dbId: id }
  } catch (e) {
    console.warn('[SCREEN] 豆瓣短评失败：', e.message)
    return { list: [], total: 0, dbId: '' }
  }
}

/* ---------------- 豆瓣扩展功能：榜单 / 预告片 / 长评 ---------------- */

// 豆瓣预告片视频走专用代理（vt.doubanio.com CDN，带 Referer 防盗链）
function doubanVid(u) {
  return u ? CONFIG.PROXY.replace(/\/+$/, '') + '/dvid?u=' + encodeURIComponent(u) : ''
}

// 豆瓣榜单：category ∈ {热门, 最新, 豆瓣高分, 冷门佳片}（非「热门」才传）
// type ∈ {全部, 华语, 欧美, 韩国, 日本}（非「全部」才传）
export async function getDoubanRank(category = '热门', type = '全部', start = 0, limit = 24) {
  if (offline() || !CONFIG.PROXY) return []
  try {
    const params = { start, limit }
    if (category !== '热门') params.category = category
    if (type !== '全部') params.type = type
    const d = await douban('/subject/recent_hot/movie', params)
    return (d.items || d.subjects || [])
      .filter((it) => it && it.title)
      .map((it) => ({
        id: it.id || '',
        title: it.title,
        originalTitle: (it.original_title || '').toUpperCase(),
        year: ((it.card_subtitle || '').split(' / ')[0]) || (it.year || '').slice(0, 4) || '—',
        rating: (it.rating && it.rating.value) || 0,
        // recent_hot 的封面在 pic.large，主题榜单在 cover_url
        poster: doubanImg(
          (it.pic && (it.pic.large || it.pic.normal)) || it.cover_url || (it.cover && it.cover.url)
        ),
        colors: paletteOf(it.id || 0)
      }))
  } catch (e) {
    console.warn('[SCREEN] 豆瓣榜单失败：', e.message)
    return []
  }
}

// 豆瓣主题榜单（subject_collection）：Top250 / 一周口碑榜等
export async function getRankCollection(colId, start = 0, limit = 24) {
  if (offline() || !CONFIG.PROXY) return []
  try {
    const d = await douban(`/subject_collection/${colId}/items`, { start, limit })
    return (d.subject_collection_items || [])
      .filter((it) => it && it.title)
      .map((it) => ({
        id: it.id || '',
        title: it.title,
        originalTitle: (it.original_title || '').toUpperCase(),
        year: ((it.card_subtitle || '').split(' / ')[0]) || '—',
        rating: (it.rating && it.rating.value) || 0,
        poster: doubanImg(it.cover_url),
        colors: paletteOf(it.id || 0)
      }))
  } catch (e) {
    console.warn('[SCREEN] 豆瓣主题榜单失败：', e.message)
    return []
  }
}

// TMDB 官方榜单（IMDb 高分榜 / 全球热门榜），字段结构与豆瓣榜单条目一致；
// 自带 TMDB id，点进详情无需反查
export async function getTmdbRank(path, page = 1) {
  if (offline()) return []
  try {
    const d = await tmdb(path, { page })
    return (d.results || []).map((it) => {
      const m = normalize(it)
      return {
        id: m.id,
        title: m.title,
        year: m.year,
        rating: m.rating,
        poster: m.poster,
        overview: m.overview,
        colors: m.colors,
        _tmdb: true
      }
    })
  } catch (e) {
    console.warn('[SCREEN] TMDB 榜单失败：', e.message)
    return []
  }
}

// 全部榜单定义（所有榜单页 / 首页入口共用）
// col = 豆瓣主题榜单接口；cat/type = recent_hot 接口的分类与地区参数；tmdb = TMDB 官方榜单
export const RANK_GROUPS = [
  {
    name: '权威榜单',
    en: 'OFFICIAL',
    ranks: [
      { key: 'imdb', name: 'IMDb 高分榜', en: 'IMDb TOP RATED', color: '#F5C518', tmdb: '/movie/top_rated' },
      { key: 'global', name: '全球热门榜', en: 'GLOBAL POPULAR', color: '#FF6B2D', tmdb: '/movie/popular' },
      { key: 'top250', name: '豆瓣 Top 250', en: 'DOUBAN TOP 250', color: '#FF2D7A', col: 'movie_top250' },
      { key: 'weekly', name: '一周口碑榜', en: 'WEEKLY BEST', color: '#7B4DFF', col: 'movie_weekly_best' }
    ]
  },
  {
    name: '分类榜单',
    en: 'CATEGORIES',
    ranks: [
      { key: 'hot', name: '热门电影榜', en: 'HOT MOVIES', color: '#11C8FF', cat: '热门', type: '全部' },
      { key: 'latest', name: '最新电影榜', en: 'LATEST', color: '#FFD400', cat: '最新', type: '全部' },
      { key: 'high', name: '豆瓣高分榜', en: 'HIGH RATED', color: '#7CBF3F', cat: '豆瓣高分', type: '全部' },
      { key: 'niche', name: '冷门佳片榜', en: 'HIDDEN GEMS', color: '#B9A0FF', cat: '冷门佳片', type: '全部' }
    ]
  },
  {
    name: '地区精选',
    en: 'BY REGION',
    ranks: [
      { key: 'cn', name: '华语电影榜', en: 'CHINESE', color: '#FF2D7A', cat: '热门', type: '华语' },
      { key: 'west', name: '欧美电影榜', en: 'WESTERN', color: '#7B4DFF', cat: '热门', type: '欧美' },
      { key: 'kr', name: '韩国电影榜', en: 'KOREAN', color: '#11C8FF', cat: '热门', type: '韩国' },
      { key: 'jp', name: '日本电影榜', en: 'JAPANESE', color: '#FFD400', cat: '热门', type: '日本' }
    ]
  }
]

// 取某个榜单的封面（用榜单第 1 部电影的海报）
export async function getRankCover(rank) {
  try {
    const items = rank.tmdb
      ? await getTmdbRank(rank.tmdb, 1)
      : rank.col
        ? await getRankCollection(rank.col, 0, 1)
        : await getDoubanRank(rank.cat || '热门', rank.type || '全部', 0, 1)
    const first = items[0] || null
    let cover = (first && first.poster) || ''
    const topTitle = (first && first.title) || ''
    // 豆瓣封面缺失时用 TMDB 同名海报兜底
    if (!cover && topTitle) {
      const hit = await findTmdbByTitle(topTitle)
      if (hit && hit.poster) cover = hit.poster
    }
    return { cover, topTitle }
  } catch (e) {
    return { cover: '', topTitle: '' }
  }
}

// 豆瓣标题 → TMDB 电影（榜单条目点进详情用）
export async function findTmdbByTitle(title) {
  if (offline() || !title) return null
  try {
    const d = await tmdb('/search/movie', { query: title, page: 1 })
    const hit = (d.results || [])[0]
    return hit ? normalize(hit) : null
  } catch (e) {
    return null
  }
}

// 豆瓣预告片列表（需要豆瓣条目 id）
export async function getDoubanTrailers(dbId) {
  if (offline() || !CONFIG.PROXY || !dbId) return []
  try {
    const d = await douban(`/movie/${dbId}/trailers`)
    return (d.trailers || [])
      .filter((t) => t && t.video_url)
      .map((t, i) => ({
        title: t.title || '预告片 ' + (i + 1),
        video: doubanVid(t.video_url),
        cover: doubanImg(t.cover_url),
        runtime: t.runtime || ''
      }))
  } catch (e) {
    console.warn('[SCREEN] 豆瓣预告片失败：', e.message)
    return []
  }
}

// 豆瓣长评：返回 { list, total, dbId }
export async function fetchDoubanLongComments(title, opt = {}) {
  const { start = 0, count = 10, dbId = '' } = opt
  if (offline() || !CONFIG.PROXY) return { list: [], total: 0, dbId: '' }
  try {
    const id = dbId || (await resolveDoubanId(title))
    if (!id) return { list: [], total: 0, dbId: '' }
    const d = await douban(`/movie/${id}/reviews`, { start, count })
    const list = (d.reviews || []).map((r) => {
      const author = r.author || r.user || {}
      const name = author.name || '豆瓣网友'
      const abs = (r.abstract || '').trim()
      // 影评正文配图（列表接口自带 photos），取第一张作卡片封面；结构不符时留空
      const ps = (r.photos || []).filter((p) => p && p.image && (p.image.large || p.image.normal))
      const cover = ps.length ? doubanImg((ps[0].image.large || ps[0].image.normal).url) : ''
      return {
        id: r.id || '',
        title: r.title || '无标题影评',
        name,
        avatar: doubanImg(author.avatar),
        initial: name.slice(0, 1),
        color: paletteOf(r.id || id)[0],
        stars: (r.rating && r.rating.value) || (r.rating && r.rating.stars ? Math.round(r.rating.stars / 10) : null),
        votes: r.useful_count || 0,
        cover,
        text: abs.length > 400 ? abs.slice(0, 400) + '…' : abs || '（摘要为空，点击查看原文）',
        time: (r.create_time || '').slice(0, 10)
      }
    })
    return { list, total: d.total || 0, dbId: id }
  } catch (e) {
    console.warn('[SCREEN] 豆瓣长评失败：', e.message)
    return { list: [], total: 0, dbId: '' }
  }
}

// 豆瓣长评全文：返回可直接给 rich-text 渲染的 HTML（图片走代理、自适应宽度）
export async function getDoubanReviewFull(reviewId) {
  if (offline() || !CONFIG.PROXY || !reviewId) return ''
  try {
    /* #ifdef H5 */
    // H5 端 /dj 网页接口没有 CORS 头，改用 /db 的 review 接口（支持 JSONP，正文在 content）
    const d = await douban(`/review/${reviewId}`)
    /* #endif */
    /* #ifndef H5 */
    const d = await doubanJ(`/review/${reviewId}/full`)
    /* #endif */
    let html = (d && (d.body || d.content)) || ''
    // 去脚本标签；图片重写 src 到代理并限制宽度
    html = html
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<img([^>]*)>/gi, (m, attrs) => {
        const srcM = attrs.match(/src="([^"]*)"/i)
        let src = srcM ? srcM[1] : ''
        if (/^https?:\/\/([a-z0-9-]+\.)?doubanio\.com\//.test(src)) {
          src = doubanImg(src)
        }
        return '<img src="' + src + '" style="max-width:100%;height:auto;display:block;margin:16px auto;" alt="">'
      })
      .replace(/<a\s/gi, '<a style="color:#2b5bff;" ')
    return html
  } catch (e) {
    console.warn('[SCREEN] 长评全文失败：', e.message)
    return ''
  }
}

const PERSON_DEPT = {
  Directing: '导演',
  Acting: '演员',
  Writing: '编剧',
  Production: '制片',
  Camera: '摄影',
  Sound: '配乐',
  Art: '美术',
  Editing: '剪辑',
  'Visual Effects': '视效',
  Costume: '服装'
}

// 豆瓣影人生活照：movie credits 端点按名字匹配影人 id → photos 端点取横版照片
const personDbIdCache = new Map()

// 名字 → 豆瓣影人 id（有缓存）
async function matchDoubanPerson(dbId, name, latin) {
  const key = dbId + '|' + name
  if (personDbIdCache.has(key)) return personDbIdCache.get(key)
  const cr = await douban(`/movie/${dbId}/credits`)
  const items = cr.items || []
  const hit =
    items.find((it) => it.name === name) ||
    items.find((it) => latin && (it.latin_name === latin || it.name === latin))
  if (!hit || !hit.id) {
    personDbIdCache.set(key, '')
    return ''
  }
  personDbIdCache.set(key, hit.id)
  return hit.id
}

export async function fetchDoubanPersonPhotos(dbId, name, latin) {
  if (!dbId || !name) return []
  try {
    const cid = await matchDoubanPerson(dbId, name, latin)
    if (!cid) return []
    const p = await douban(`/celebrity/${cid}/photos`, { count: 30 })
    const urls = (p.photos || [])
      .filter((x) => x.image && x.image.large && x.image.large.url)
      .filter((x) => x.image.large.width > x.image.large.height)
      .slice(0, 8)
      .map((x) => doubanImg(x.image.large.url))
    return urls
  } catch (e) {
    console.warn('[SCREEN] 豆瓣影人照片失败：', e.message)
    return []
  }
}

// 影人全部照片分页（豆瓣优先；供照片浏览页使用；项含 url/w/h 供瀑布流）
export async function getPersonPhotoPage(dbId, name, latin, { start = 0, count = 20 } = {}) {
  if (offline() || !CONFIG.PROXY || !dbId || !name) return { list: [], total: 0, source: '' }
  try {
    const cid = await matchDoubanPerson(dbId, name, latin)
    if (!cid) return { list: [], total: 0, source: '' }
    const p = await douban(`/celebrity/${cid}/photos`, { start, count })
    const list = (p.photos || [])
      .filter((x) => x.image && x.image.large && x.image.large.url)
      .map((x) => ({
        url: doubanImg(x.image.large.url),
        w: x.image.large.width || 600,
        h: x.image.large.height || 400
      }))
    return { list, total: p.total || 0, source: '豆瓣' }
  } catch (e) {
    console.warn('[SCREEN] 豆瓣影人照片分页失败：', e.message)
    return { list: [], total: 0, source: '' }
  }
}

// TMDB 兜底：影人全部可用照片（头像 + tagged 图，张数有限；项含 url/w/h）
export async function getTmdbPersonPhotos(id) {
  if (offline()) return { list: [], total: 0, source: '' }
  try {
    const [imgs, tagged] = await Promise.all([
      tmdb(`/person/${id}/images`),
      tmdb(`/person/${id}/tagged_images`).catch(() => null)
    ])
    const list = [
      ...((imgs && imgs.profiles) || [])
        .filter((p) => p.file_path)
        .map((p) => ({ url: IMG.profile(p.file_path), w: p.width || 400, h: p.height || 600 })),
      ...((tagged && tagged.results) || [])
        .filter((p) => p.file_path)
        .map((p) => ({ url: IMG.backdrop(p.file_path), w: p.width || 1280, h: p.height || 720 }))
    ]
    const seen = new Set()
    const uniq = list.filter((x) => (seen.has(x.url) ? false : (seen.add(x.url), true)))
    return { list: uniq.slice(0, 20), total: 0, source: 'TMDB' }
  } catch (e) {
    return { list: [], total: 0, source: '' }
  }
}

export async function getPerson(id, dbId) {
  if (offline()) return null
  // 软请求：相册失败只影响相册板块
  const soft = async (p) => {
    try {
      return await p
    } catch (e) {
      return null
    }
  }
  try {
    const raw = await tmdb(`/person/${id}`, { append_to_response: 'movie_credits' })
    const [imgsRes, taggedRes, dbPhotos] = await Promise.all([
      soft(tmdb(`/person/${id}/images`)),
      soft(tmdb(`/person/${id}/tagged_images`)),
      // 豆瓣生活照（需要详情页传来的豆瓣电影 id 才能匹配，失败返回空数组）
      soft(fetchDoubanPersonPhotos(dbId, raw.name, raw.original_name))
    ])
    // 相册：豆瓣生活照优先 → TMDB 横版（tagged 活动照 → 热门代表作剧照）→ 竖版头像兜底
    const taggedLand = ((taggedRes && taggedRes.results) || [])
      .filter((p) => p.file_path && p.aspect_ratio >= 1.2)
      .map((p) => p.file_path)
    // 取 4 部最热门的出演作品，各拉 1~2 张横版剧照
    const topCast = (raw.movie_credits?.cast || [])
      .filter((c) => c && c.id)
      .sort((a, b) => (b.popularity || 0) - (a.popularity || 0))
      .slice(0, 4)
    const stillsRes = await Promise.all(
      topCast.map((c) => soft(tmdb(`/movie/${c.id}/images`, { include_image_language: 'zh,en,null' })))
    )
    const stills = stillsRes
      .map((r) => (r && r.backdrops ? r.backdrops.map((b) => b.file_path) : []))
      .flat()
      .filter(Boolean)
    const tmdbPhotos = [...taggedLand, ...stills].slice(0, 8).map((fp) => IMG.backdrop(fp))
    let photos = [...(dbPhotos || []), ...tmdbPhotos].slice(0, 8)
    if (photos.length < 3) {
      photos = photos.concat(
        (imgsRes && imgsRes.profiles || [])
          .filter((p) => p.file_path)
          .slice(0, 6)
          .map((p) => IMG.profile(p.file_path))
      )
    }
    // cast + crew 合并后按电影 id 去重（同一电影多条 crew 职位会重复）
    const seen = new Map()
    for (const it of [...(raw.movie_credits?.cast || []), ...(raw.movie_credits?.crew || [])]) {
      if (!it || !it.id) continue
      if (!seen.has(it.id) || (it.popularity || 0) > (seen.get(it.id).popularity || 0)) {
        seen.set(it.id, it)
      }
    }
    const works = [...seen.values()]
      .sort((a, b) => (b.popularity || 0) - (a.popularity || 0))
      .slice(0, 12)
      .map(normalize)
    return {
      id: raw.id,
      name: raw.name || '未知影人',
      avatar: IMG.profile(raw.profile_path),
      birthday: raw.birthday || '',
      place: raw.place_of_birth || '',
      dept: PERSON_DEPT[raw.known_for_department] || raw.known_for_department || '',
      bio: raw.biography || '暂无介绍。',
      // 影人相册（横版剧照/活动照为主，竖版头像兜底）
      photos,
      worksTotal: seen.size,
      works
    }
  } catch (e) {
    return null
  }
}

// 影人全部作品：出演 / 参与制作 两组（全量，供作品页使用）
export async function getPersonCredits(id) {
  if (offline()) return null
  try {
    const raw = await tmdb(`/person/${id}/movie_credits`)
    const mk = (arr, withJob) =>
      (arr || [])
        .filter((it) => it && it.poster_path)
        .sort((a, b) =>
          (b.release_date || '').localeCompare(a.release_date || '') ||
          (b.popularity || 0) - (a.popularity || 0)
        )
        .map((it) => {
          const m = normalize(it)
          if (withJob) m.job = it.job || ''
          return m
        })
    // crew 按电影去重，多个职位拼成「导演 / 编剧」
    const crewSeen = new Map()
    for (const it of raw.crew || []) {
      if (!it || !it.id || !it.poster_path) continue
      const prev = crewSeen.get(it.id)
      if (prev) {
        if (it.job && prev.job.indexOf(it.job) < 0) prev.job += ' / ' + it.job
      } else {
        crewSeen.set(it.id, { ...it })
      }
    }
    return { cast: mk(raw.cast, false), crew: mk([...crewSeen.values()], true) }
  } catch (e) {
    console.warn('[SCREEN] 影人作品接口失败：', e.message)
    return null
  }
}

export async function getSimilar(id) {
  const local = MOVIES.find((m) => String(m.id) === String(id))
  const fallback = local ? recommend(local, 4) : MOVIES.slice(0, 4)
  if (offline()) return fallback
  try {
    const data = await tmdb(`/movie/${id}/recommendations`, { page: 1 })
    const list = (data.results || [])
      .filter((m) => m.poster_path || m.backdrop_path)
      .map(normalize)
    return list.length ? list.slice(0, 6) : fallback
  } catch (e) {
    return fallback
  }
}

/* ---------------- 电影播客电台（Apple Podcasts 中文源） ---------------- */

let podcastShowsCache = null
const podcastEpCache = new Map()

function stripCdata(s) {
  if (s == null) return ''
  return s.replace(/^\s*<!\[CDATA\[/, '').replace(/\]\]>\s*$/, '').trim()
}

function tagText(xml, tag) {
  const re = new RegExp('<' + tag + '(\\s[^>]*)?>([\\s\\S]*?)</' + tag + '>')
  const m = xml.match(re)
  return m ? stripCdata(m[2]) : ''
}

// 时长规范化：秒数或 h:mm:ss 都转成「X 小时 Y 分」
// 时长字符串 → 秒数（支持 纯秒 / SS / MM:SS / HH:MM:SS；失败 0）
function parseDurSec(raw) {
  const s = (raw || '').trim()
  if (!s) return 0
  if (/^\d+$/.test(s)) return Number(s)
  const p = s.split(':').map(Number)
  if (p.length >= 2 && p.every((x) => !isNaN(x))) {
    return p.length === 3
      ? p[0] * 3600 + p[1] * 60 + p[2]
      : p[0] * 60 + p[1]
  }
  return 0
}

function fmtDur(raw) {
  const s = (raw || '').trim()
  if (!s) return ''
  if (/^\d+$/.test(s)) {
    const n = Number(s)
    const h = Math.floor(n / 3600)
    const m = Math.round((n % 3600) / 60)
    return h ? h + ' 小时 ' + m + ' 分' : m + ' 分钟'
  }
  const p = s.split(':').map(Number)
  if (p.length >= 2 && p.every((x) => !isNaN(x))) {
    if (p.length === 3) return p[0] + ' 小时 ' + p[1] + ' 分'
    return p[0] + ' 分钟'
  }
  return s
}

// 播客 Shownotes 是 HTML 富文本，清洗成纯文本（p/br 转换行，去样式与标签，解码实体）
function cleanHtml(s) {
  if (!s) return ''
  return s
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

// 解析播客 RSS：频道信息 + 剧集列表（音频统一走 /audio 代理）
function parsePodcastRss(xml) {
  const items = xml.match(/<item>[\s\S]*?<\/item>/g) || []
  const list = items
    .map((it) => {
      const enc = (it.match(/<enclosure[^>]*>/) || [''])[0]
      const url = ((enc.match(/url="([^"]+)"/) || [])[1] || '').replace(/&amp;/g, '&')
      const durationRaw = tagText(it, 'itunes:duration')
      const pubDate = tagText(it, 'pubDate')
      return {
        title: tagText(it, 'title') || '未命名节目',
        rawAudio: url,
        audio: url ? CONFIG.PROXY.replace(/\/+$/, '') + '/audio?u=' + encodeURIComponent(url) : '',
        // 单集自身封面（多数 RSS 没有，没有则回落频道封面）
        image: ((it.match(/<itunes:image[^>]*href="([^"]+)"/) || [])[1] || '').replace(/&amp;/g, '&'),
        duration: fmtDur(durationRaw),
        seconds: parseDurSec(durationRaw),
        date: pubDate.replace(/^[A-Za-z]+,\s*/, '').slice(0, 11),
        ts: Date.parse(pubDate) || 0,
        desc: cleanHtml(tagText(it, 'itunes:summary') || tagText(it, 'description'))
      }
    })
    .filter((e) => e.rawAudio)

  const ch = (xml.match(/<channel>[\s\S]*?<\/channel>/) || [''])[0]
  return {
    title: tagText(ch, 'title') || '电影播客',
    image: (ch.match(/<itunes:image[^>]*href="([^"]+)"/) || [])[1] || '',
    desc: cleanHtml(tagText(ch, 'description')),
    list
  }
}

// 电影播客节目列表（Worker 内置精选清单；失败返回 null）
export async function getPodcastShows() {
  if (podcastShowsCache) return podcastShowsCache
  if (offline() || !CONFIG.PROXY) return null
  try {
    const d = await podcastShows()
    const shows = (d.list || [])
      .filter((r) => r.feedUrl)
      .map((r) => ({
        name: r.name || '未命名播客',
        artist: r.artist || '',
        feedUrl: r.feedUrl,
        artwork: (r.artwork || '').replace(/^http:/, 'https:'),
        trackCount: r.trackCount || 0
      }))
    if (!shows.length) return null
    podcastShowsCache = shows
    return shows
  } catch (e) {
    console.warn('[SCREEN] 播客清单失败：', e.message)
    return null
  }
}

// 电影横版剧照第一张（单集详情页 hero 背景用；失败返回空串）
export async function getMovieBackdrop(id) {
  if (offline() || !id) return ''
  try {
    const d = await tmdb(`/movie/${id}/images`, { include_image_language: 'zh,en,null' })
    const bd = (d.backdrops || []).find((s) => s && s.file_path)
    return bd ? IMG.backdrop(bd.file_path) : ''
  } catch (e) {
    return ''
  }
}

// 单集文本 → 书名号电影名（标题优先，不足再取简介）
export function extractMovieTitles(text, limit) {
  const out = []
  const re = /《([^《》]{1,30})》/g
  let m
  while ((m = re.exec(text || '')) !== null) {
    const name = m[1].trim()
    if (name && out.indexOf(name) < 0) out.push(name)
    if (out.length >= (limit || 4)) break
  }
  return out
}

// 本期电影：单集标题/简介中提取书名号片名，并发搜 TMDB（最多 3 部，未命中跳过）
export async function findEpisodeMovies(title, desc) {
  const names = extractMovieTitles(title, 2)
  if (names.length < 3) {
    extractMovieTitles(desc, 4).forEach((n) => {
      if (names.indexOf(n) < 0 && names.length < 3) names.push(n)
    })
  }
  if (!names.length) return []
  const results = await Promise.all(
    names.map(async (n) => {
      try {
        const list = await searchMovies(n)
        return list && list.length ? list[0] : null
      } catch (e) {
        return null
      }
    })
  )
  const seen = {}
  return results.filter((mv) => mv && mv.id && !seen[mv.id] && (seen[mv.id] = true))
}

// 拉取频道单集（limit 只取前 N 个频道，不传全量；单频道失败跳过不拖垮整体）
export async function getPodcastEpisodesGrouped(limit) {
  const shows = await getPodcastShows()
  if (!shows) return []
  const used = limit ? shows.slice(0, limit) : shows
  const results = await Promise.all(
    used.map(async (s) => {
      const data = await getPodcastEpisodes(s.feedUrl)
      if (!data) return null
      return {
        channel: data.title || s.name,
        artwork: data.image || s.artwork,
        feedUrl: s.feedUrl,
        episodes: data.list
      }
    })
  )
  return results.filter(Boolean)
}

// 某个播客的剧集列表（feedUrl；失败返回 null）
export async function getPodcastEpisodes(feedUrl) {
  if (!feedUrl) return null
  if (podcastEpCache.has(feedUrl)) return podcastEpCache.get(feedUrl)
  if (offline() || !CONFIG.PROXY) return null
  try {
    const xml = await podcastRss(feedUrl)
    const data = parsePodcastRss(xml)
    if (!data.list.length) return null
    podcastEpCache.set(feedUrl, data)
    return data
  } catch (e) {
    console.warn('[SCREEN] 播客剧集拉取失败：', e.message)
    return null
  }
}

/* ---------------- 待映日历（中国院线 upcoming） ---------------- */

let upcomingCache = null

// 中国院线待映影片（TMDB upcoming，region=CN，取前 2 页；按 releaseDate 供上映日历分组）
export async function getUpcomingCN() {
  if (upcomingCache) return upcomingCache
  if (offline()) return []
  try {
    const [a, b] = await Promise.all([
      tmdb('/movie/upcoming', { region: 'CN', page: 1 }),
      tmdb('/movie/upcoming', { region: 'CN', page: 2 })
    ])
    const raw = (a.results || []).concat(b.results || [])
    const seen = {}
    const list = []
    raw.forEach((r) => {
      if (!r || !r.release_date || seen[r.id]) return
      seen[r.id] = 1
      list.push({ ...normalize(r), releaseDate: r.release_date })
    })
    upcomingCache = list
    return list
  } catch (e) {
    console.warn('[SCREEN] 待映日历获取失败：', e.message)
    return []
  }
}

/* ---------------- 影院正在上映（中国院线） ---------------- */

let nowPlayingCache = null

// 中国院线正在上映（TMDB now_playing，region=CN；进程内缓存）
export async function getNowPlayingCN() {
  if (nowPlayingCache) return nowPlayingCache
  if (offline()) return null
  try {
    const data = await tmdb('/movie/now_playing', { region: 'CN', page: 1 })
    const list = (data.results || []).slice(0, 12).map(normalize)
    if (!list.length) return null
    nowPlayingCache = list
    return list
  } catch (e) {
    console.warn('[SCREEN] 正在热映获取失败：', e.message)
    return null
  }
}

// 猫眼热映票房榜（Worker /boxoffice 代理；带缓存）
let boxOfficeCache = null

export async function getBoxOffice() {
  if (boxOfficeCache) return boxOfficeCache
  if (offline() || !CONFIG.PROXY) return []
  try {
    const d = await boxOffice()
    const list = (d.list || [])
      .filter((b) => b && b.nm)
      .map((b) => ({
        id: b.id,
        nm: b.nm,
        img: b.img || '',
        sc: b.sc || 0,
        snum: b.snum || 0,
        showInfo: b.showInfo || '',
        rt: b.rt || '',
        pubDesc: b.pubDesc || '',
        cat: b.cat || '',
        dur: b.dur || 0
      }))
    boxOfficeCache = list
    return list
  } catch (e) {
    console.warn('[SCREEN] 猫眼票房榜失败：', e.message)
    return []
  }
}

// 猫眼每日票房榜（真实票房金额，供首页图表可视化；带缓存）
let boxDailyCache = null

export async function getBoxDaily() {
  if (boxDailyCache) return boxDailyCache
  if (offline() || !CONFIG.PROXY) return []
  try {
    const d = await boxDaily()
    const list = (d.list || [])
      .filter((b) => b && b.nm)
      .map((b) => ({
        rank: b.rank || 0,
        id: b.id,
        nm: b.nm,
        date: b.date || '',
        totalBox: b.totalBox || 0,
        yBox: b.yBox || 0,
        actors: b.actors || ''
      }))
    boxDailyCache = list
    return list
  } catch (e) {
    console.warn('[SCREEN] 猫眼每日票房失败：', e.message)
    return []
  }
}

/* ---------------- 内容推荐算法（基于类型 + 关键词） ---------------- */

const overlap = (a = [], b = []) => a.filter((x) => b.includes(x)).length

export function recommend(movie, limit = 3, exclude = []) {
  if (!movie) return []
  const ex = new Set([String(movie.id), ...exclude.map(String)])
  return MOVIES.filter((m) => !ex.has(String(m.id)))
    .map((m) => ({
      movie: m,
      score:
        overlap(m.genres, movie.genres) * 3 +
        overlap(m.keywords, movie.keywords) * 2 +
        (m.rating >= 8.5 ? 0.6 : 0)
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || b.movie.rating - a.movie.rating)
    .slice(0, limit)
    .map((x) => x.movie)
}

export function getLocalMovie(id) {
  return MOVIES.find((m) => String(m.id) === String(id)) || null
}

export function localMovies() {
  return MOVIES
}
