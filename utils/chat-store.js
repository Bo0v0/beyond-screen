/* AI 会话仓：会话列表 / 消息持久化 / 云端同步
   - 本地 storage 是主渲染数据源，云端只做备份与跨设备恢复
   - 每次写入后异步调用 user-data 云对象的 saveChat；失败由 cloud-data 自动进离线队列
   - 会话结构：{ id, title, created_at, updated_at, msgs:[{ id, role, paras, recs }] } */
import { reactive } from 'vue'
import { callRemote, syncNow } from '@/utils/cloud-data'

const KEY = 'sc_chats_v1'
const CUR_KEY = 'sc_chats_cur_v1'
const MAX_SESSIONS = 30
const MAX_MSGS = 60

export const chatState = reactive({
  sessions: [],
  currentId: ''
})

function safeGet(key, def) {
  try {
    const v = uni.getStorageSync(key)
    return v === '' || v === null || v === undefined ? def : v
  } catch (e) {
    return def
  }
}

function safeSet(key, val) {
  try {
    uni.setStorageSync(key, val)
  } catch (e) {
    /* 存储写失败不影响主流程 */
  }
}

// 只保留卡片需要的字段，控制单条消息体积
function slimRec(r) {
  const o = r || {}
  return {
    id: String(o.id == null ? '' : o.id),
    title: String(o.title || '').slice(0, 120),
    year: String(o.year || ''),
    rating: Number(o.rating) || 0,
    genres: Array.isArray(o.genres) ? o.genres.slice(0, 3) : [],
    colors: Array.isArray(o.colors) ? o.colors.slice(0, 2) : [],
    glyph: String(o.glyph || '影').slice(0, 2),
    reason: String(o.reason || '').slice(0, 60)
  }
}

function slimMsg(m) {
  const o = m || {}
  return {
    id: Number(o.id) || 0,
    role: o.role === 'me' ? 'me' : 'ai',
    paras: Array.isArray(o.paras) ? o.paras.slice(0, 12).map((p) => String(p)) : [],
    recs: Array.isArray(o.recs) ? o.recs.slice(0, 8).map(slimRec) : []
  }
}

function slimSession(s) {
  return {
    id: s.id,
    title: s.title,
    created_at: s.created_at,
    updated_at: s.updated_at,
    msgs: (s.msgs || []).slice(-MAX_MSGS).map(slimMsg)
  }
}

function persist() {
  safeSet(KEY, chatState.sessions.slice(0, MAX_SESSIONS))
  safeSet(CUR_KEY, chatState.currentId)
}

// 启动时读取本地会话
export function loadLocal() {
  const arr = safeGet(KEY, [])
  chatState.sessions = Array.isArray(arr) ? arr : []
  const cur = safeGet(CUR_KEY, '')
  const exist = chatState.sessions.some((s) => s.id === cur)
  chatState.currentId = exist ? cur : (chatState.sessions[0] ? chatState.sessions[0].id : '')
  return chatState.sessions
}

export function currentChat() {
  return chatState.sessions.find((s) => s.id === chatState.currentId) || chatState.sessions[0] || null
}

export function createSession() {
  const t = Date.now()
  const s = {
    id: 'c' + t.toString(36) + Math.random().toString(36).slice(2, 6),
    title: '新对话',
    created_at: t,
    updated_at: t,
    msgs: []
  }
  chatState.sessions.unshift(s)
  chatState.currentId = s.id
  persist()
  return s
}

export function pickChat(id) {
  if (!chatState.sessions.some((s) => s.id === id)) return null
  chatState.currentId = id
  persist()
  return currentChat()
}

// 消息变动后调用：刷新时间、首条提问作标题、落盘并同步云端
export function touchChat(session, titleFromUser) {
  if (!session) return
  session.updated_at = Date.now()
  if (titleFromUser && (!session.title || session.title === '新对话')) {
    session.title = String(titleFromUser).replace(/\s+/g, ' ').trim().slice(0, 18)
  }
  chatState.sessions.sort((a, b) => (b.updated_at || 0) - (a.updated_at || 0))
  persist()
  syncNow('saveChat', { session: slimSession(session) })
}

export function removeChat(id) {
  const i = chatState.sessions.findIndex((s) => s.id === id)
  if (i < 0) return
  chatState.sessions.splice(i, 1)
  if (chatState.currentId === id) {
    chatState.currentId = chatState.sessions[0] ? chatState.sessions[0].id : ''
  }
  persist()
  syncNow('removeChat', { session_id: id })
}

// 云端会话合并：同 id 取 updated_at 较新的那一份
export async function pullCloud() {
  const res = await callRemote('listChats', {})
  if (!res || !res.ok || !res.data) return false
  const list = res.data.sessions || []
  let changed = false
  list.forEach((cs) => {
    if (!cs || !cs.id) return
    const local = chatState.sessions.find((s) => s.id === cs.id)
    if (!local) {
      chatState.sessions.push({
        id: cs.id,
        title: cs.title || '新对话',
        created_at: cs.created_at || 0,
        updated_at: cs.updated_at || 0,
        msgs: Array.isArray(cs.msgs) ? cs.msgs : []
      })
      changed = true
    } else if ((cs.updated_at || 0) > (local.updated_at || 0)) {
      local.title = cs.title || local.title
      local.updated_at = cs.updated_at
      local.msgs = Array.isArray(cs.msgs) ? cs.msgs : local.msgs
      changed = true
    }
  })
  if (changed) {
    chatState.sessions.sort((a, b) => (b.updated_at || 0) - (a.updated_at || 0))
    chatState.sessions = chatState.sessions.slice(0, MAX_SESSIONS)
    if (!chatState.currentId) chatState.currentId = chatState.sessions[0].id
    persist()
  }
  return changed
}
