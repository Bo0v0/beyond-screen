import { CONFIG } from './config'

function baseURL() {
  return CONFIG.PROXY
    ? CONFIG.PROXY.replace(/\/+$/, '') + '/3'
    : CONFIG.TMDB_BASE.replace(/\/+$/, '')
}

// 统一的 TMDB 请求封装：超时、错误码、语言
// 注意：undefined 参数必须剔除，否则会被序列化成 "undefined" 字符串传给 TMDB，
// 导致 discover 带上非法筛选值、返回 200 但 0 条结果
export function tmdb(path, params = {}) {
  return new Promise((resolve, reject) => {
    if (!CONFIG.TMDB_API_KEY) {
      reject(new Error('TMDB_API_KEY 未配置'))
      return
    }
    const data = {
      api_key: CONFIG.TMDB_API_KEY,
      language: 'zh-CN',
      ...params
    }
    Object.keys(data).forEach((k) => {
      if (data[k] === undefined || data[k] === null || data[k] === '') delete data[k]
    })
    uni.request({
      url: baseURL() + path,
      method: 'GET',
      timeout: CONFIG.TIMEOUT,
      data,
      success(res) {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data)
        } else {
          reject(new Error('TMDB HTTP ' + res.statusCode))
        }
      },
      fail(err) {
        reject(new Error(err.errMsg || '网络请求失败'))
      }
    })
  })
}

/* #ifdef H5 */
// H5 端的代理 /db 响应不带 CORS 头，XHR 会被浏览器拦下；
// 豆瓣接口原生支持 callback，改用 JSONP（script 标签不受同源限制）取数据
function jsonp(url, params = {}) {
  return new Promise((resolve, reject) => {
    const name = 'SCREEN_JSONP_' + Date.now() + '_' + Math.floor(Math.random() * 100000)
    const qs = Object.keys(params)
      .filter((k) => params[k] !== undefined && params[k] !== null && params[k] !== '')
      .map((k) => encodeURIComponent(k) + '=' + encodeURIComponent(params[k]))
      .join('&')
    const script = document.createElement('script')
    let timer = setTimeout(() => {
      done()
      reject(new Error('JSONP 超时'))
    }, CONFIG.TIMEOUT)
    function done() {
      clearTimeout(timer)
      delete window[name]
      if (script.parentNode) script.parentNode.removeChild(script)
    }
    window[name] = (data) => {
      done()
      resolve(data)
    }
    script.onerror = () => {
      done()
      reject(new Error('JSONP 失败'))
    }
    script.src =
      url + (url.indexOf('?') >= 0 ? '&' : '?') + (qs ? qs + '&' : '') + 'callback=' + name
    document.head.appendChild(script)
  })
}
/* #endif */

// 豆瓣网页端 j 接口封装（经代理 /dj/ 路由，用于长评全文）
export function doubanJ(path, params = {}) {
  return new Promise((resolve, reject) => {
    if (!CONFIG.PROXY) {
      reject(new Error('PROXY 未配置'))
      return
    }
    uni.request({
      url: CONFIG.PROXY.replace(/\/+$/, '') + '/dj' + path,
      method: 'GET',
      timeout: CONFIG.TIMEOUT,
      data: params,
      success(res) {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data)
        } else {
          reject(new Error('豆瓣 HTTP ' + res.statusCode))
        }
      },
      fail(err) {
        reject(new Error(err.errMsg || '网络请求失败'))
      }
    })
  })
}

// 猫眼热映票房榜（经代理 /boxoffice 路由，返回正在上映电影：片名/海报/评分/想看/场次）
export function boxOffice() {
  return new Promise((resolve, reject) => {
    if (!CONFIG.PROXY) {
      reject(new Error('PROXY 未配置'))
      return
    }
    uni.request({
      url: CONFIG.PROXY.replace(/\/+$/, '') + '/boxoffice',
      method: 'GET',
      timeout: CONFIG.TIMEOUT,
      success(res) {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data)
        } else {
          reject(new Error('猫眼 HTTP ' + res.statusCode))
        }
      },
      fail(err) {
        reject(new Error(err.errMsg || '网络请求失败'))
      }
    })
  })
}

// 猫眼每日票房榜（经代理 /boxdaily 路由，返回昨日票房 + 总票房金额，单位：万）
export function boxDaily() {
  return new Promise((resolve, reject) => {
    if (!CONFIG.PROXY) {
      reject(new Error('PROXY 未配置'))
      return
    }
    uni.request({
      url: CONFIG.PROXY.replace(/\/+$/, '') + '/boxdaily',
      method: 'GET',
      timeout: CONFIG.TIMEOUT,
      success(res) {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data)
        } else {
          reject(new Error('猫眼 HTTP ' + res.statusCode))
        }
      },
      fail(err) {
        reject(new Error(err.errMsg || '网络请求失败'))
      }
    })
  })
}

// 精选电影播客清单（经代理 /podcasts 路由，Worker 内置数据，规避 Apple 限流）
export function podcastShows() {
  return new Promise((resolve, reject) => {
    if (!CONFIG.PROXY) {
      reject(new Error('PROXY 未配置'))
      return
    }
    uni.request({
      url: CONFIG.PROXY.replace(/\/+$/, '') + '/podcasts',
      method: 'GET',
      timeout: CONFIG.TIMEOUT,
      success(res) {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data)
        } else {
          reject(new Error('播客 HTTP ' + res.statusCode))
        }
      },
      fail(err) {
        reject(new Error(err.errMsg || '网络请求失败'))
      }
    })
  })
}

// 播客 RSS 拉取（经代理 /rss 路由，返回 XML 文本）
export function podcastRss(feedUrl) {
  return new Promise((resolve, reject) => {
    // 优先走云函数抓取：小程序端直连第三方 RSS 域名会被域名白名单拦截
    const viaProxy = () => {
      if (!CONFIG.PROXY) {
        reject(new Error('PROXY 未配置'))
        return
      }
      uni.request({
        url: CONFIG.PROXY.replace(/\/+$/, '') + '/rss?u=' + encodeURIComponent(feedUrl),
        method: 'GET',
        timeout: CONFIG.TIMEOUT,
        success(res) {
          if (res.statusCode >= 200 && res.statusCode < 300) {
            resolve(typeof res.data === 'string' ? res.data : JSON.stringify(res.data))
          } else {
            reject(new Error('RSS HTTP ' + res.statusCode))
          }
        },
        fail(err) {
          reject(new Error(err.errMsg || '网络请求失败'))
        }
      })
    }
    if (typeof uniCloud === 'undefined' || !uniCloud.callFunction) {
      viaProxy()
      return
    }
    uniCloud.callFunction({
      name: 'podcast-rss',
      data: { url: feedUrl },
      success(res) {
        const r = res && res.result
        if (r && r.code === 0 && r.xml) resolve(r.xml)
        else viaProxy()
      },
      fail() {
        viaProxy()
      }
    })
  })
}

// 豆瓣移动端接口封装（经代理 /db/ 路由，获取中文短评）
export function douban(path, params = {}) {
  if (!CONFIG.PROXY) {
    return Promise.reject(new Error('PROXY 未配置'))
  }
  const url = CONFIG.PROXY.replace(/\/+$/, '') + '/db' + path
  /* #ifdef H5 */
  // H5：/db 响应无 CORS 头，走 JSONP
  return jsonp(url, params)
  /* #endif */
  /* #ifndef H5 */
  return new Promise((resolve, reject) => {
    uni.request({
      url,
      method: 'GET',
      timeout: CONFIG.TIMEOUT,
      data: params,
      success(res) {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data)
        } else {
          reject(new Error('豆瓣 HTTP ' + res.statusCode))
        }
      },
      fail(err) {
        reject(new Error(err.errMsg || '网络请求失败'))
      }
    })
  })
  /* #endif */
}
