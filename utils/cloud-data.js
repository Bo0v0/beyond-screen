/* 云端数据通道：统一封装 user-data 云对象调用
   - 本地 storage 始终是主渲染数据源，云端只做持久化与跨设备同步
   - 断网/云函数未部署时自动降级为离线缓存，写操作进队列待重试
   - uid 为本地生成的设备标识；接入 uni-id 后改由 token 解析即可平滑替换 */
import { reactive } from 'vue'

const UID_KEY = 'sc_uid_v1'
const QUEUE_KEY = 'sc_sync_queue_v1'
const MAX_QUEUE = 60
const OBJ_NAME = 'user-data'

export const cloudState = reactive({
  online: false, // 最近一次云调用是否成功
  syncing: false, // 正在请求云端
  syncedAt: 0, // 最近同步成功时间
  pending: 0 // 待重试的离线写操作数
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

// 本机稳定 uid，首次生成后固定
export function getUid() {
  let uid = safeGet(UID_KEY, '')
  if (!uid) {
    uid = 'SC_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
    safeSet(UID_KEY, uid)
  }
  return uid
}

// 设备身份：微信登录专用，生成后永不改变（退出登录也不会变）
const DEVICE_KEY = 'screen_device_uid'

export function getDeviceUid() {
  let uid = safeGet(DEVICE_KEY, '')
  if (!/^[A-Za-z0-9_-]{6,64}$/.test(uid)) {
    uid = getUid()
    safeSet(DEVICE_KEY, uid)
  }
  return uid
}

// 登录成功后切换到账号 uid，后续读写都挂在这个账号下
export function setUid(uid) {
  const v = String(uid == null ? '' : uid).trim()
  if (!/^[A-Za-z0-9_-]{6,64}$/.test(v)) return false
  safeSet(UID_KEY, v)
  return true
}

export function cloudReady() {  return typeof uniCloud !== 'undefined' && !!uniCloud.importObject
}

let proxy = null
function getProxy() {
  if (!cloudReady()) return null
  if (!proxy) proxy = uniCloud.importObject(OBJ_NAME, { customUI: true })
  return proxy
}

// 统一云调用：永不抛异常，失败返回 { ok:false }
export function callRemote(method, data = {}, timeout = 6000) {
  const p = getProxy()
  if (!p || typeof p[method] !== 'function') {
    return Promise.resolve({ ok: false, offline: true })
  }
  cloudState.syncing = true
  let timer = null
  const timeoutPromise = new Promise((resolve) => {
    timer = setTimeout(() => resolve({ ok: false, timeout: true }), timeout)
  })
  let invoke = null
  try {
    invoke = p[method]({ ...data, uid: getUid() })
  } catch (e) {
    // 云对象未重新部署时方法不存在，这里同步抛错，兜住避免页面无响应
    clearTimeout(timer)
    cloudState.syncing = false
    cloudState.online = false
    return Promise.resolve({ ok: false, error: (e && e.message) || 'cloud error' })
  }
  return Promise.race([invoke, timeoutPromise])
    .then((res) => {
      if (timer) clearTimeout(timer)
      const ok = !!(res && res.ok)
      cloudState.online = ok
      cloudState.syncing = false
      if (ok) cloudState.syncedAt = Date.now()
      return res || { ok: false }
    })
    .catch((e) => {
      if (timer) clearTimeout(timer)
      cloudState.online = false
      cloudState.syncing = false
      console.warn('[SCREEN] 云调用失败:', method, (e && e.message) || e)
      return { ok: false, error: (e && e.message) || 'cloud error' }
    })
}

/* ---------------- 离线写队列 ---------------- */
function readQueue() {
  const q = safeGet(QUEUE_KEY, [])
  return Array.isArray(q) ? q : []
}

function writeQueue(q) {
  cloudState.pending = q.length
  safeSet(QUEUE_KEY, q)
}

export function queueOp(method, data) {
  const q = readQueue()
  q.push({ method, data })
  if (q.length > MAX_QUEUE) q.splice(0, q.length - MAX_QUEUE)
  writeQueue(q)
}

// 写操作：先云端，失败入队
export function syncNow(method, data) {
  if (!cloudReady()) {
    queueOp(method, data)
    return Promise.resolve({ ok: false, offline: true })
  }
  return callRemote(method, data).then((r) => {
    if (!r.ok) queueOp(method, data)
    return r
  })
}

// 重试队列：仅在云端可用时执行，保持顺序以贴合操作先后
export async function flushQueue() {
  const q = readQueue()
  if (!q.length) return 0
  const rest = []
  let done = 0
  for (let i = 0; i < q.length; i++) {
    const r = await callRemote(q[i].method, q[i].data)
    if (!r.ok) {
      rest.push(q[i])
      // 云端不可用时立刻停止，避免整队逐个等待超时
      for (let j = i + 1; j < q.length; j++) rest.push(q[j])
      break
    }
    done += 1
  }
  writeQueue(rest)
  return done
}

cloudState.pending = readQueue().length
