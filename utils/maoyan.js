import { CONFIG } from '@/utils/config'
import { getBoxOffice } from '@/api/movie'

// 猫眼购票跳转：先用片名把影片对到猫眼条目，再跳小程序 / 复制 H5 链接兜底

// 片名归一化：去书名号、标点、空白，便于猫眼片名与 TMDB 中文名对齐
export function normTitle(t) {
  return String(t || '')
    .replace(/[《》〈〉「」『』【】\[\]()（）"'"'“”‘’·・:：!！?？,，.。、\-—_\s]/g, '')
    .toLowerCase()
}

// 当前影片 → 猫眼影片 id（在映片按片名匹配票房榜，命中不到返回空串）
export async function resolveMaoyanId(title) {
  const k = normTitle(title)
  if (!k) return ''
  try {
    const list = await getBoxOffice()
    if (!list || !list.length) return ''
    const exact = list.find((b) => normTitle(b.nm) === k)
    if (exact && exact.id) return String(exact.id)
    // 副标题差异（「复仇者联盟5」↔「复仇者联盟5：毁灭日」）用包含匹配，取片名长度最接近的
    const part = list
      .filter((b) => {
        const n = normTitle(b.nm)
        return n && (n.indexOf(k) >= 0 || k.indexOf(n) >= 0)
      })
      .sort((a, b) => Math.abs(normTitle(a.nm).length - k.length) - Math.abs(normTitle(b.nm).length - k.length))
    return part.length && part[0].id ? String(part[0].id) : ''
  } catch (e) {
    return ''
  }
}

// 猫眼 H5 影片购票页（含选座 / 场次）
export function maoyanMovieUrl(id) {
  return id ? 'https://m.maoyan.com/asgard/movie/' + id : ''
}

// 猫眼 H5 按片名搜索页（拿不到影片 id 时的兜底）
export function maoyanSearchUrl(title) {
  return 'https://m.maoyan.com/search?keyword=' + encodeURIComponent(String(title || ''))
}

// 复制该片购票链接（有 id 复制影片页，没有则复制搜索页）
export async function copyMaoyanTicket(movie) {
  const m = movie || {}
  const id = await resolveMaoyanId(m.title)
  const url = id ? maoyanMovieUrl(id) : maoyanSearchUrl(m.title)
  uni.setClipboardData({
    data: url,
    success: () => {
      uni.showToast({
        title: id ? '已复制该片购票链接，去浏览器打开' : '已复制猫眼搜索链接，去浏览器打开',
        icon: 'none'
      })
    }
  })
}

// 打开猫眼小程序：能对上影片就直达该片购票页，跳不过去退首页，再不行复制链接
export async function openMaoyanTicket(movie) {
  const m = movie || {}
  const appid = (CONFIG && CONFIG.MAOYAN_APPID) || ''
  if (!appid || typeof uni.navigateToMiniProgram !== 'function') {
    return copyMaoyanTicket(m)
  }

  uni.showLoading({ title: '正在打开猫眼…', mask: true })
  const id = await resolveMaoyanId(m.title)
  uni.hideLoading()

  const tpl = (CONFIG && CONFIG.MAOYAN_MOVIE_PATH) || ''
  const path = id && tpl ? tpl.replace('{id}', id) : ''

  // 用户在小程序弹窗里点「取消」不算失败，不弹复制提示
  const onFail = (fallback) => (err) => {
    const msg = (err && (err.errMsg || err.message)) || ''
    if (/cancel/i.test(msg)) return
    if (fallback) return fallback()
    copyMaoyanTicket(m)
  }

  const jump = (p, onFailCb) => {
    const opt = { appId: appid, success: () => {}, fail: onFailCb }
    if (p) opt.path = p
    uni.navigateToMiniProgram(opt)
  }

  if (path) {
    jump(path, onFail(() => jump('', onFail())))
    return
  }
  jump('', onFail())
}
