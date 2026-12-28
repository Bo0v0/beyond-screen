import { reactive } from 'vue'
import { callRemote, cloudReady, queueOp, flushQueue, setUid, getUid, getDeviceUid } from '@/utils/cloud-data'
import { themeById } from '@/utils/themes'

const KEY = 'screen_state_v1'

function load() {
  try {
    return uni.getStorageSync(KEY) || {}
  } catch (e) {
    return {}
  }
}

const saved = load()

export const store = reactive({
  nickname: (saved.user && saved.user.nickname) || '影迷',
  userId: (saved.user && saved.user.uid) || 'SCREEN_2024',
  avatar: (saved.user && saved.user.avatar) || '',
  bio: (saved.user && saved.user.bio) || '',
  provider: (saved.user && saved.user.provider) || '',
  account: (saved.user && saved.user.account) || '',
  loggedIn: !!(saved.user && saved.user.uid && saved.user.provider && saved.user.provider !== 'local'),
  user: saved.user || null,
  favorites: saved.favorites || [],
  reviews: dedupeReviews(saved.reviews || []),
  history: saved.history || [],
  archive: saved.archive || [],
  theme: themeById(saved.theme || 'pop').id
})

function persist() {
  uni.setStorageSync(KEY, {
    favorites: store.favorites,
    reviews: store.reviews,
    history: store.history,
    archive: store.archive,
    theme: store.theme,
    user: store.user
  })
}

function brief(movie) {
  return {
    id: movie.id,
    title: movie.title,
    year: movie.year,
    rating: movie.rating,
    genres: movie.genres || [],
    colors: movie.colors || ['#FF2D7A', '#7B4DFF'],
    glyph: movie.glyph || '影',
    poster: movie.poster || ''
  }
}

/* ---------------- 云端同步 ---------------- */
// 写操作：本地已生效，云端失败就入队，等恢复网络后补交
function sync(method, data) {
  if (!cloudReady()) {
    queueOp(method, data)
    return
  }
  callRemote(method, data).then((r) => {
    if (!r.ok) queueOp(method, data)
  })
}

function archiveDoc(m) {
  return {
    movie_id: String(m.id),
    status: m.status,
    progress: m.progress,
    rating: m.myRating || 0,
    snapshot: brief(m),
    updated_at: m.updatedAt || Date.now()
  }
}

function reviewDoc(r) {
  return {
    movie_id: String(r.movieId || ''),
    title: r.title,
    content: r.content,
    rating: r.rating,
    time: r.time
  }
}

function toLocalArchive(d) {
  const s = d.snapshot || {}
  return {
    id: String(s.id || d.movie_id || ''),
    title: s.title || '',
    year: s.year || '',
    rating: s.rating || 0,
    genres: s.genres || [],
    colors: s.colors || ['#FF2D7A', '#7B4DFF'],
    glyph: s.glyph || '影',
    poster: s.poster || '',
    status: d.status || 'want',
    progress: d.progress || 0,
    myRating: d.rating || 0,
    updatedAt: d.updated_at || 0
  }
}

function toLocalReview(d) {
  return {
    id: d._id || d.created_at || Date.now(),
    movieId: d.movie_id || '',
    title: d.title || '',
    content: d.content || '',
    rating: d.rating || 0,
    time: d.time || ''
  }
}

// 合并：云端在前，本地多出来的补在后面，避免离线新增被覆盖
function mergeById(remote, local) {
  const map = {}
  remote.forEach((m) => {
    if (m && m.id) map[String(m.id)] = m
  })
  local.forEach((m) => {
    if (m && m.id && !map[String(m.id)]) map[String(m.id)] = m
  })
  return Object.keys(map).map((k) => map[k])
}

// 影评去重：本地 id 是时间戳，云端 id 是数据库 _id，
// 同一条影评合并时会变成两条，按内容签名收敛成一条
function dedupeReviews(list) {
  const seen = new Set()
  return (list || []).filter((r) => {
    if (!r) return false
    const key = [r.movieId, r.title, r.time, r.content].join('|')
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

// 首次使用云端为空：把本地旧数据整批迁上去
async function migrateToCloud() {
  const tasks = []
  store.archive.forEach((m) => tasks.push(['saveArchive', { item: archiveDoc(m) }]))
  store.favorites.forEach((m) => tasks.push(['saveFavorite', { item: brief(m) }]))
  store.reviews.forEach((r) => tasks.push(['addReview', { review: reviewDoc(r) }]))
  store.history.forEach((m) => tasks.push(['addHistory', { item: brief(m) }]))
  for (let i = 0; i < tasks.length; i++) {
    if (i >= 60) {
      tasks.slice(60).forEach((t) => queueOp(t[0], t[1]))
      break
    }
    const r = await callRemote(tasks[i][0], tasks[i][1])
    if (!r.ok) queueOp(tasks[i][0], tasks[i][1])
  }
}

// 启动/登录后调用：先补交离线操作，再拉云端合并
export async function syncFromCloud() {
  if (!cloudReady()) return false
  await flushQueue()
  const r = await callRemote('pull', {}, 8000)
  if (!r || !r.ok) return false
  const d = r.data || {}
  const remoteArchive = d.archive || []
  const remoteFav = d.favorites || []
  const remoteRev = d.reviews || []
  const remoteHis = d.history || []
  const empty =
    !remoteArchive.length && !remoteFav.length && !remoteRev.length && !remoteHis.length

  if (empty) {
    if (store.archive.length || store.favorites.length || store.reviews.length || store.history.length) {
      await migrateToCloud()
    }
    return true
  }

  if (remoteArchive.length) {
    store.archive = mergeById(remoteArchive.map(toLocalArchive), store.archive)
  }
  if (remoteFav.length) {
    const fav = remoteFav.map((x) => brief(x.snapshot || {})).filter((m) => m.id)
    store.favorites = mergeById(fav, store.favorites)
  }
  if (remoteRev.length) {
    const rev = dedupeReviews(remoteRev.map(toLocalReview).filter((r) => r.title))
    store.reviews = dedupeReviews(mergeById(rev, store.reviews))
  }
  if (remoteHis.length) {
    const his = remoteHis
      .map((x) => ({ ...brief(x.snapshot || {}), viewed_at: x.viewed_at || 0 }))
      .filter((m) => m.id)
    store.history = mergeById(his, store.history).slice(0, 30)
  }
  persist()
  return true
}

// 云端档案概览（服务端聚合），失败时调用方回退 archiveStats()
export async function fetchArchiveStats() {
  const r = await callRemote('stats', {}, 6000)
  return r && r.ok ? r.data : null
}

/* ---------------- 收藏 ---------------- */
export function isFavorite(id) {
  return store.favorites.some((m) => String(m.id) === String(id))
}

export function toggleFavorite(movie) {
  const i = store.favorites.findIndex((m) => String(m.id) === String(movie.id))
  if (i > -1) {
    store.favorites.splice(i, 1)
  } else {
    store.favorites.unshift(brief(movie))
  }
  persist()
  if (i === -1) sync('saveFavorite', { item: brief(movie) })
  else sync('removeFavorite', { movie_id: String(movie.id) })
  return i === -1
}

/* ---------------- 浏览历史 ---------------- */
export function addHistory(movie) {
  if (!movie) return
  const item = { ...brief(movie), viewed_at: Date.now() }
  store.history = store.history.filter((m) => String(m.id) !== String(movie.id))
  store.history.unshift(item)
  if (store.history.length > 30) store.history.length = 30
  persist()
  sync('addHistory', { item })
}

export function clearHistory() {
  store.history.splice(0, store.history.length)
  persist()
  sync('clearHistory', {})
}

// 删除指定影片的浏览记录（按天分组时传当天的 id 列表）
export function removeHistoryItems(ids) {
  const set = (ids || []).map((x) => String(x))
  if (!set.length) return
  store.history = store.history.filter((m) => set.indexOf(String(m.id)) === -1)
  persist()
  sync('removeHistory', { ids: set })
}

/* ---------------- 影评 ---------------- */
export function addReview({ movieId, title, content, rating }) {
  const d = new Date()
  const p = (n) => String(n).padStart(2, '0')
  const review = {
    id: d.getTime(),
    movieId,
    title,
    content,
    rating,
    // 精确到秒，影评时间轴要显示到秒
    ts: d.getTime(),
    time:
      d.getFullYear() +
      '-' +
      p(d.getMonth() + 1) +
      '-' +
      p(d.getDate()) +
      ' ' +
      p(d.getHours()) +
      ':' +
      p(d.getMinutes()) +
      ':' +
      p(d.getSeconds())
  }
  store.reviews.unshift(review)
  persist()
  sync('addReview', { review: reviewDoc(review) })
  return review
}

/* ---------------- 观影档案 ---------------- */
// status: want 想看 / watching 在看 / watched 已看
// progress: 0-100（在看有意义）；myRating: 0-10 我的评分，0 表示未评
export const ARCHIVE_LABELS = { want: '想看', watching: '在看', watched: '已看' }

export function getArchive(id) {
  return store.archive.find((m) => String(m.id) === String(id)) || null
}

export function setArchive(movie, patch) {
  if (!movie || !movie.id) return null
  const i = store.archive.findIndex((m) => String(m.id) === String(movie.id))
  const base = i > -1 ? store.archive[i] : { ...brief(movie), status: 'want', progress: 0, myRating: 0 }
  const next = { ...base, ...patch, updatedAt: Date.now() }
  if (typeof next.progress !== 'number') next.progress = 0
  if (typeof next.myRating !== 'number') next.myRating = 0
  if (i > -1) store.archive.splice(i, 1, next)
  else store.archive.unshift(next)
  persist()
  sync('saveArchive', { item: archiveDoc(next) })
  return next
}

export function removeArchive(id) {
  const i = store.archive.findIndex((m) => String(m.id) === String(id))
  if (i > -1) {
    store.archive.splice(i, 1)
    persist()
    sync('removeArchive', { movie_id: String(id) })
  }
}

// 本地档案概览：总数、各状态数量、类型偏好 Top3
export function archiveStats() {
  const list = store.archive
  const count = { want: 0, watching: 0, watched: 0 }
  const genreMap = {}
  list.forEach((m) => {
    if (count[m.status] !== undefined) count[m.status] += 1
    ;(m.genres || []).slice(0, 2).forEach((g) => {
      genreMap[g] = (genreMap[g] || 0) + 1
    })
  })
  const genres = Object.keys(genreMap)
    .map((name) => ({ name, count: genreMap[name] }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 3)
  if (genres.length) {
    const max = genres[0].count || 1
    genres.forEach((g) => {
      g.pct = Math.max(12, Math.round((g.count / max) * 100))
    })
  }
  return { total: list.length, count, genres }
}

/* ---------------- 界面主题 ---------------- */
// 主题色由 CSS 变量驱动（见 App.vue 的 .theme-xxx），这里只负责原生 tabBar / 页面底色
export function applyNativeTheme(id) {
  const t = themeById(id)
  try {
    uni.setTabBarStyle({
      color: t.tab.color,
      selectedColor: t.tab.selected,
      backgroundColor: t.tab.bg,
      borderStyle: t.tab.border
    })
  } catch (e) {
    /* 非 tab 页调用会失败，忽略 */
  }
  try {
    uni.setBackgroundColor({
      backgroundColor: t.paper,
      backgroundColorTop: t.paper,
      backgroundColorBottom: t.paper
    })
  } catch (e) {
    /* 部分平台不支持，忽略 */
  }
}

export function setTheme(id) {
  const t = themeById(id)
  if (store.theme === t.id) return t
  store.theme = t.id
  persist()
  applyNativeTheme(t.id)
  return t
}

/* ---------------- 账号与个人资料 ---------------- */
// 把云端返回的 user 落到 store + 本地缓存，并切换当前数据 uid
// 登录后必须立刻拉一次云端，否则本地清空过的列表要等下次启动才回来，
// 看起来就像「换了一个空账号」
export async function adoptUser(user, { migrate } = {}) {
  if (!user || !user.uid) return null
  const oldUid = getUid()
  setUid(user.uid)
  const u = {
    uid: user.uid,
    nickname: user.nickname || '影迷',
    avatar: user.avatar || '',
    bio: user.bio || '',
    provider: user.provider || 'password',
    account: user.account || ''
  }
  store.user = u
  store.nickname = u.nickname
  store.userId = u.uid
  store.avatar = u.avatar
  store.bio = u.bio
  store.provider = u.provider
  store.account = u.account
  store.loggedIn = true
  persist()
  if (migrate && oldUid && oldUid !== u.uid) {
    await callRemote('migrate', { from_uid: oldUid })
  }
  // 拉回该账号名下的收藏 / 影评 / 历史 / 档案
  await syncFromCloud()
  return u
}

// 同步昵称 / 头像 / 签名，云端失败不阻塞本地展示
export function saveProfile(patch) {
  if (!store.user) store.user = { uid: getUid() }
  Object.assign(store.user, patch)
  if (patch.nickname != null) store.nickname = patch.nickname
  if (patch.avatar != null) store.avatar = patch.avatar
  if (patch.bio != null) store.bio = patch.bio
  persist()
  return callRemote('saveProfile', patch)
}

export function logout() {
  store.user = null
  store.loggedIn = false
  store.nickname = '影迷'
  store.avatar = ''
  store.bio = ''
  store.provider = ''
  store.account = ''
  store.userId = 'SCREEN_2024'
  // 退出后回到「设备身份」而不是随机 uid：
  // 微信账号本来就挂在设备 uid 下，随机 uid 会让下次微信登录被当成新账号
  setUid(getDeviceUid())
  // 本机只保留访客态；账号数据仍可从云端拉回
  store.favorites = []
  store.reviews = []
  store.history = []
  store.archive = []
  persist()
  return Promise.resolve(true)
}
