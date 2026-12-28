'use strict'
/* 云对象：用户影片数据（收藏 / 观影档案 / 影评 / 浏览历史）
   所有读写经云对象完成，客户端不直连数据库 */

const db = uniCloud.database()
const crypto = require('crypto')
// 小程序 AppID / AppSecret：secret 需要自己填（微信公众平台 → 开发管理 → 开发设置）
// 不填也能用，但微信账号只能在本机保持，换设备会变成另一个账号
let wxConf = {}
try {
  wxConf = require('./wx-config.json')
} catch (e) {
  wxConf = {}
}
const ARCHIVE = 'movie-archive'
const FAVORITE = 'movie-favorite'
const REVIEW = 'movie-review'
const HISTORY = 'movie-history'
const CHAT = 'movie-chat'
const USER = 'movie-user'
const MAX_PULL = 100
const MAX_HISTORY = 30
const MAX_CHAT_MSGS = 60

function pickUid(v) {
  const uid = String(v == null ? '' : v).trim()
  return /^[A-Za-z0-9_-]{6,64}$/.test(uid) ? uid : ''
}

// 用登录 code 换 openid：同一微信在不同设备上才会落到同一个账号。
// 直接用 Node 的 https 请求，避免不同云厂商 httpclient 实现差异；
// 返回 { openid, error }，error 会回传给客户端控制台，方便定位。
function httpsGetJson(url) {
  return new Promise((resolve, reject) => {
    const req = require('https').get(url, { timeout: 6000 }, (res) => {
      let body = ''
      res.setEncoding('utf8')
      res.on('data', (c) => {
        body += c
      })
      res.on('end', () => {
        try {
          resolve(JSON.parse(body))
        } catch (e) {
          reject(new Error('响应不是 JSON：' + body.slice(0, 100)))
        }
      })
    })
    req.on('timeout', () => req.destroy(new Error('请求微信接口超时')))
    req.on('error', reject)
  })
}

async function code2openid(code) {
  const appid = String(wxConf.appid || '').trim()
  const secret = String(wxConf.secret || '').trim()
  if (!appid) return { openid: '', error: '缺少 appid' }
  if (!secret) return { openid: '', error: '未配置 AppSecret' }
  if (!code) return { openid: '', error: '缺少登录 code' }
  const url =
    'https://api.weixin.qq.com/sns/jscode2session' +
    '?appid=' + encodeURIComponent(appid) +
    '&secret=' + encodeURIComponent(secret) +
    '&js_code=' + encodeURIComponent(code) +
    '&grant_type=authorization_code'
  try {
    const d = await httpsGetJson(url)
    if (d.openid) return { openid: d.openid, error: '' }
    const msg = String(d.errcode || '') + ' ' + String(d.errmsg || '未返回 openid')
    console.warn('[user-data] code2session 未返回 openid：', msg)
    return { openid: '', error: msg }
  } catch (e) {
    console.warn('[user-data] code2session 请求失败：', e.message)
    return { openid: '', error: e.message }
  }
}

function str(v, max) {
  return String(v == null ? '' : v).slice(0, max)
}

function num(v, min, max, def) {
  const n = Number(v)
  if (!isFinite(n)) return def
  return Math.min(max, Math.max(min, n))
}

function now() {
  return Date.now()
}

/* 账号体系：
   - 密码只存 salt+sha256，不存明文
   - 账号 uid 由账号名推导，换设备登录也能拿回自己的数据
   - 头像等资料存 movie-user，客户端按 uid 读写 */
function hash(s) {
  return crypto.createHash('sha256').update(String(s)).digest('hex')
}

function uidOf(account) {
  return 'U_' + hash('sc:' + account).slice(0, 16)
}

function publicUser(d) {
  return {
    uid: d.uid,
    account: d.account || '',
    nickname: d.nickname || '',
    avatar: d.avatar || '',
    bio: d.bio || '',
    provider: d.provider || 'password',
    douban_id: d.douban_id || ''
  }
}

// 只允许白名单字段进库，防止客户端塞脏数据
function cleanSnapshot(s) {
  const o = s && typeof s === 'object' ? s : {}
  const genres = Array.isArray(o.genres) ? o.genres.slice(0, 5).map((g) => str(g, 20)) : []
  const colors = Array.isArray(o.colors) ? o.colors.slice(0, 3).map((c) => str(c, 20)) : []
  return {
    id: str(o.id, 40),
    title: str(o.title, 120),
    year: str(o.year, 10),
    rating: num(o.rating, 0, 10, 0),
    genres,
    colors,
    glyph: str(o.glyph, 4) || '影',
    poster: str(o.poster, 500)
  }
}

// AI 会话消息：只保留渲染卡片需要的字段
function cleanRec(r) {
  const o = r && typeof r === 'object' ? r : {}
  return {
    id: str(o.id, 40),
    title: str(o.title, 120),
    year: str(o.year, 10),
    rating: num(o.rating, 0, 10, 0),
    genres: Array.isArray(o.genres) ? o.genres.slice(0, 3).map((g) => str(g, 20)) : [],
    colors: Array.isArray(o.colors) ? o.colors.slice(0, 2).map((c) => str(c, 20)) : [],
    glyph: str(o.glyph, 4) || '影',
    reason: str(o.reason, 60)
  }
}

function cleanMsg(m) {
  const o = m && typeof m === 'object' ? m : {}
  return {
    id: num(o.id, 0, 999999, 0),
    role: o.role === 'me' ? 'me' : 'ai',
    paras: Array.isArray(o.paras) ? o.paras.slice(0, 12).map((p) => str(p, 2000)) : [],
    recs: Array.isArray(o.recs) ? o.recs.slice(0, 8).map(cleanRec) : []
  }
}

function archiveDoc(uid, item) {
  const snap = cleanSnapshot(item.snapshot || item)
  const status = ['want', 'watching', 'watched'].indexOf(item.status) > -1 ? item.status : 'want'
  const progress = status === 'watched' ? 100 : num(item.progress, 0, 100, 0)
  return {
    uid,
    movie_id: snap.id,
    status,
    progress,
    rating: num(item.rating, 0, 10, 0),
    snapshot: snap,
    updated_at: num(item.updated_at, 0, 9999999999999, now())
  }
}

async function upsert(col, where, doc) {
  const r = await col.where(where).update(doc)
  if (!r || !r.updated) await col.add({ ...doc, created_at: now() })
  return true
}

module.exports = {
  // 连通性探测
  async ping() {
    return { ok: true, ts: now() }
  },

  // 拉取全量个人数据（用于启动时合并到本地）
  async pull({ uid }) {
    const u = pickUid(uid)
    if (!u) return { ok: false, msg: 'uid required' }
    const [arc, fav, rev, his] = await Promise.all([
      db.collection(ARCHIVE).where({ uid: u }).orderBy('updated_at', 'desc').limit(MAX_PULL).get(),
      db.collection(FAVORITE).where({ uid: u }).orderBy('created_at', 'desc').limit(MAX_PULL).get(),
      db.collection(REVIEW).where({ uid: u }).orderBy('created_at', 'desc').limit(MAX_PULL).get(),
      db.collection(HISTORY).where({ uid: u }).orderBy('viewed_at', 'desc').limit(MAX_PULL).get()
    ])
    return {
      ok: true,
      data: {
        archive: arc.data || [],
        favorites: fav.data || [],
        reviews: rev.data || [],
        history: his.data || []
      }
    }
  },

  /* ---------------- 观影档案 ---------------- */
  async saveArchive({ uid, item }) {
    const u = pickUid(uid)
    if (!u) return { ok: false, msg: 'uid required' }
    if (!item || !item.movie_id) return { ok: false, msg: 'movie_id required' }
    const doc = archiveDoc(u, item)
    await upsert(db.collection(ARCHIVE), { uid: u, movie_id: doc.movie_id }, doc)
    return { ok: true, data: { movie_id: doc.movie_id } }
  },

  async removeArchive({ uid, movie_id }) {
    const u = pickUid(uid)
    if (!u) return { ok: false, msg: 'uid required' }
    await db.collection(ARCHIVE).where({ uid: u, movie_id: str(movie_id, 40) }).remove()
    return { ok: true }
  },

  // 服务端聚合：档案概览 + 类型偏好 Top3
  async stats({ uid }) {
    const u = pickUid(uid)
    if (!u) return { ok: false, msg: 'uid required' }
    const col = db.collection(ARCHIVE)
    const [want, watching, watched, all] = await Promise.all([
      col.where({ uid: u, status: 'want' }).count(),
      col.where({ uid: u, status: 'watching' }).count(),
      col.where({ uid: u, status: 'watched' }).count(),
      col.where({ uid: u }).count()
    ])
    let genres = []
    try {
      const $ = db.command.aggregate
      const res = await col
        .aggregate()
        .match({ uid: u })
        .unwind('$snapshot.genres')
        .group({ _id: '$snapshot.genres', count: $.sum(1) })
        .sort({ count: -1 })
        .limit(3)
        .end()
      genres = (res.list || [])
        .filter((x) => x && x._id)
        .map((x) => ({ name: x._id, count: x.count }))
    } catch (e) {
      genres = []
    }
    // 部分云空间对嵌套数组 unwind 不生效（不报错但返回空列表），用普通查询兜底
    if (!genres.length && (all.total || 0) > 0) {
      const res = await col.where({ uid: u }).limit(200).get()
      const map = {}
      ;(res.data || []).forEach((d) => {
        const gs = (d.snapshot && d.snapshot.genres) || []
        gs.slice(0, 2).forEach((g) => {
          map[g] = (map[g] || 0) + 1
        })
      })
      genres = Object.keys(map)
        .map((name) => ({ name, count: map[name] }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 3)
    }
    const max = genres.length ? genres[0].count || 1 : 1
    genres.forEach((g) => {
      g.pct = Math.max(12, Math.round((g.count / max) * 100))
    })
    return {
      ok: true,
      data: {
        total: all.total || 0,
        count: { want: want.total || 0, watching: watching.total || 0, watched: watched.total || 0 },
        genres
      }
    }
  },

  /* ---------------- 收藏 ---------------- */
  async saveFavorite({ uid, item }) {
    const u = pickUid(uid)
    if (!u) return { ok: false, msg: 'uid required' }
    const snap = cleanSnapshot(item)
    if (!snap.id) return { ok: false, msg: 'movie id required' }
    await upsert(
      db.collection(FAVORITE),
      { uid: u, movie_id: snap.id },
      { uid: u, movie_id: snap.id, snapshot: snap, created_at: now() }
    )
    return { ok: true }
  },

  async removeFavorite({ uid, movie_id }) {
    const u = pickUid(uid)
    if (!u) return { ok: false, msg: 'uid required' }
    await db.collection(FAVORITE).where({ uid: u, movie_id: str(movie_id, 40) }).remove()
    return { ok: true }
  },

  /* ---------------- 影评 ---------------- */
  async addReview({ uid, review }) {
    const u = pickUid(uid)
    if (!u) return { ok: false, msg: 'uid required' }
    const r = review || {}
    if (!str(r.title, 120)) return { ok: false, msg: 'title required' }
    const doc = {
      uid: u,
      movie_id: str(r.movie_id, 40),
      title: str(r.title, 120),
      content: str(r.content, 5000),
      rating: num(r.rating, 0, 10, 0),
      time: str(r.time, 20),
      created_at: now()
    }
    const res = await db.collection(REVIEW).add(doc)
    return { ok: true, data: { id: res.id } }
  },

  /* ---------------- 浏览历史 ---------------- */
  async addHistory({ uid, item }) {
    const u = pickUid(uid)
    if (!u) return { ok: false, msg: 'uid required' }
    const snap = cleanSnapshot(item)
    if (!snap.id) return { ok: false, msg: 'movie id required' }
    const col = db.collection(HISTORY)
    await col.where({ uid: u, movie_id: snap.id }).remove()
    await col.add({ uid: u, movie_id: snap.id, snapshot: snap, viewed_at: now() })
    // 只保留最近 30 条
    const extra = await col
      .where({ uid: u })
      .orderBy('viewed_at', 'desc')
      .skip(MAX_HISTORY)
      .limit(100)
      .field({ _id: true })
      .get()
    if (extra.data && extra.data.length) {
      await col
        .where({ _id: db.command.in(extra.data.map((d) => d._id)) })
        .remove()
    }
    return { ok: true }
  },

  async clearHistory({ uid }) {
    const u = pickUid(uid)
    if (!u) return { ok: false, msg: 'uid required' }
    await db.collection(HISTORY).where({ uid: u }).remove()
    return { ok: true }
  },

  // 按影片删除某天的浏览记录（客户端按日期分组后传 id 列表）
  async removeHistory({ uid, ids }) {
    const u = pickUid(uid)
    if (!u) return { ok: false, msg: 'uid required' }
    const list = Array.isArray(ids) ? ids.slice(0, 100).map((x) => str(x, 40)) : []
    if (!list.length) return { ok: false, msg: 'ids required' }
    await db
      .collection(HISTORY)
      .where({ uid: u, movie_id: db.command.in(list) })
      .remove()
    return { ok: true, removed: list.length }
  },

  /* ---------------- AI 对话 ---------------- */
  async saveChat({ uid, session }) {
    const u = pickUid(uid)
    if (!u) return { ok: false, msg: 'uid required' }
    const s = session && typeof session === 'object' ? session : {}
    const id = str(s.id, 40)
    if (!id) return { ok: false, msg: 'session id required' }
    const doc = {
      uid: u,
      session_id: id,
      title: str(s.title, 24) || '新对话',
      msgs: (Array.isArray(s.msgs) ? s.msgs : []).slice(-MAX_CHAT_MSGS).map(cleanMsg),
      created_at: num(s.created_at, 0, 9999999999999, now()),
      updated_at: num(s.updated_at, 0, 9999999999999, now())
    }
    await upsert(db.collection(CHAT), { uid: u, session_id: id }, doc)
    return { ok: true, data: { id } }
  },

  // 会话列表：按更新时间倒序，含消息体（体量受 MAX_CHAT_MSGS 限制）
  async listChats({ uid }) {
    const u = pickUid(uid)
    if (!u) return { ok: false, msg: 'uid required' }
    const res = await db
      .collection(CHAT)
      .where({ uid: u })
      .orderBy('updated_at', 'desc')
      .limit(30)
      .get()
    const sessions = (res.data || []).map((d) => ({
      id: d.session_id,
      title: d.title,
      created_at: d.created_at,
      updated_at: d.updated_at,
      msgs: d.msgs || []
    }))
    return { ok: true, data: { sessions } }
  },

  async removeChat({ uid, session_id }) {
    const u = pickUid(uid)
    if (!u) return { ok: false, msg: 'uid required' }
    await db.collection(CHAT).where({ uid: u, session_id: str(session_id, 40) }).remove()
    return { ok: true }
  },

  /* ---------------- 账号 ---------------- */
  // 昵称即账号：昵称唯一，注册后用它登录，不再让用户另写账号名
  async register({ nickname, password }) {
    const nick = str(nickname, 20).trim()
    if (nick.length < 2) return { ok: false, msg: '昵称至少 2 个字' }
    const pwd = String(password == null ? '' : password)
    if (pwd.length < 6) return { ok: false, msg: '密码至少 6 位' }
    const col = db.collection(USER)
    const dup = await col.where({ nickname: nick }).count()
    if (dup && dup.total) return { ok: false, msg: '该昵称已被使用，换一个吧' }
    const uid = uidOf(nick)
    const same = await col.where({ uid }).limit(1).get()
    if ((same.data || []).length) return { ok: false, msg: '该昵称已被使用，换一个吧' }
    const doc = {
      uid,
      account: nick,
      pwd: hash(pwd + '#' + uid),
      nickname: nick,
      avatar: '',
      bio: '',
      provider: 'password',
      douban_id: '',
      created_at: now(),
      updated_at: now()
    }
    await col.add(doc)
    return { ok: true, user: publicUser(doc) }
  },

  async login({ nickname, account, password }) {
    const name = str(nickname || account, 20).trim()
    const pwd = String(password == null ? '' : password)
    if (!name || !pwd) return { ok: false, msg: '请输入昵称和密码' }
    const col = db.collection(USER)
    let d = null
    const byUid = await col.where({ uid: uidOf(name) }).limit(1).get()
    d = (byUid.data || [])[0]
    if (!d) {
      // 兼容旧账号：账号名与昵称不同、或注册后改过昵称
      const cmd = db.command
      const byName = await col
        .where(cmd.or([{ account: name.toLowerCase() }, { nickname: name }]))
        .limit(1)
        .get()
      d = (byName.data || [])[0]
    }
    if (!d) return { ok: false, msg: '昵称不存在，先去注册' }
    if (d.pwd && d.pwd !== hash(pwd + '#' + d.uid)) return { ok: false, msg: '密码不正确' }
    await col.where({ uid: d.uid }).update({ updated_at: now() })
    return { ok: true, user: publicUser(d) }
  },

  // 列出云端其它身份下还有数据的 uid，供「找回旧账号」选择
  async uidList({ uid }) {
    const me = pickUid(uid)
    if (!me) return { ok: false, msg: 'uid required' }
    const map = {}
    for (const c of [ARCHIVE, FAVORITE, REVIEW, HISTORY]) {
      try {
        const r = await db.collection(c).field({ uid: true }).limit(300).get()
        ;(r.data || []).forEach((d) => {
          const k = d.uid || ''
          if (!k || k === me) return
          map[k] = (map[k] || 0) + 1
        })
      } catch (e) {
        /* 单个集合读失败不影响其它集合 */
      }
    }
    const list = Object.keys(map)
      .map((u) => ({ uid: u, count: map[u] }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6)
    return { ok: true, data: { list } }
  },

  // 把旧身份下的全部记录挂到当前账号
  async mergeUid({ uid, from }) {
    const to = pickUid(uid)
    const src = str(from, 64).trim()
    if (!to || !src || src === to) return { ok: false, msg: '旧账号 ID 无效' }
    let moved = 0
    for (const c of [ARCHIVE, FAVORITE, REVIEW, HISTORY, CHAT]) {
      try {
        const r = await db.collection(c).where({ uid: src }).update({ uid: to })
        moved += (r && r.updated) || 0
      } catch (e) {
        /* 忽略单表异常，继续迁移其它集合 */
      }
    }
    return { ok: true, data: { moved } }
  },

  // 微信登录：优先用 code2session 换 openid 做账号 uid，
  // 这样手机和电脑登录同一个微信会落到同一个账号；
  // 没配 secret 时退回设备 uid（只在本机稳定）
  async wxLogin({ uid, code, nickname, avatar, account_uid, device_uid }) {
    const wx = await code2openid(code)
    const openid = wx.openid
    const wxError = openid ? '' : wx.error
    const wxUid = openid ? 'WX_' + openid : ''
    const cachedUid = pickUid(account_uid)
    const device = pickUid(device_uid)
    const current = pickUid(uid)
    const u = wxUid || cachedUid || device || current
    if (!u) return { ok: false, msg: 'uid required' }
    const col = db.collection(USER)
    const res = await col.where({ uid: u }).limit(1).get()
    let old = (res.data || [])[0]

    // 有 openid 时，把本机旧账号（设备 uid / 上次登录 uid）并进这个微信账号，
    // 手机和电脑各自登录一次，两端的旧数据都会汇到同一个 WX_ uid
    if (wxUid) {
      const legacy = [cachedUid, device, current].filter((x) => x && x !== wxUid)
      for (const f of legacy) {
        const lr = await col.where({ uid: f }).limit(1).get()
        const lu = (lr.data || [])[0]
        if (!lu) continue
        if (!old) {
          await col.where({ uid: f }).update({ uid: wxUid, provider: 'wechat', updated_at: now() })
          old = { ...lu, uid: wxUid }
        }
        try {
          await this.migrate({ uid: wxUid, from_uid: f })
        } catch (e) {
          console.warn('[user-data] 旧账号数据合并失败：', e.message)
        }
      }
    }

    if (old) {
      const patch = { provider: 'wechat', updated_at: now() }
      if (nickname) patch.nickname = str(nickname, 20)
      if (avatar) patch.avatar = str(avatar, 300000)
      if (openid) patch.wx_openid = openid
      await col.where({ uid: u }).update(patch)
      return { ok: true, mode: openid ? 'openid' : 'device', wxError, user: publicUser({ ...old, ...patch }) }
    }
    // 没有 openid 又找不到缓存账号：让客户端回到补全资料流程
    if (cachedUid && !wxUid) return { ok: false, msg: '账号不存在' }
    const doc = {
      uid: u,
      account: '',
      pwd: '',
      nickname: str(nickname, 20) || '微信影迷',
      avatar: str(avatar, 300000),
      bio: '',
      provider: 'wechat',
      douban_id: '',
      wx_openid: openid,
      wx_code_at: now(),
      created_at: now(),
      updated_at: now()
    }
    await col.add(doc)
    return { ok: true, mode: openid ? 'openid' : 'device', wxError, user: publicUser(doc) }
  },

  async saveProfile({ uid, nickname, avatar, bio }) {
    const u = pickUid(uid)
    if (!u) return { ok: false, msg: 'uid required' }
    const patch = { updated_at: now() }
    if (nickname != null) patch.nickname = str(nickname, 20)
    if (avatar != null) patch.avatar = str(avatar, 300000)
    if (bio != null) patch.bio = str(bio, 120)
    const col = db.collection(USER)
    const r = await col.where({ uid: u }).update(patch)
    if (!r || !r.updated) {
      await col.add({
        uid: u,
        account: '',
        pwd: '',
        nickname: patch.nickname || '影迷',
        avatar: patch.avatar || '',
        bio: patch.bio || '',
        provider: 'local',
        douban_id: '',
        created_at: now(),
        updated_at: now()
      })
    }
    const res = await col.where({ uid: u }).limit(1).get()
    return { ok: true, user: publicUser((res.data || [])[0] || { uid: u }) }
  },

  async getProfile({ uid }) {
    const u = pickUid(uid)
    if (!u) return { ok: false, msg: 'uid required' }
    const res = await db.collection(USER).where({ uid: u }).limit(1).get()
    const d = (res.data || [])[0]
    return { ok: true, user: d ? publicUser(d) : null }
  },

  // 登录后把本机临时 uid 的数据迁到账号 uid 名下
  async migrate({ uid, from_uid }) {
    const to = pickUid(uid)
    const from = pickUid(from_uid)
    if (!to || !from || to === from) return { ok: true, moved: 0 }
    const cols = [ARCHIVE, FAVORITE, REVIEW, HISTORY, CHAT]
    let moved = 0
    for (const name of cols) {
      const r = await db.collection(name).where({ uid: from }).update({ uid: to })
      moved += (r && r.updated) || 0
    }
    return { ok: true, moved }
  }
}
