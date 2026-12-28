'use strict'

// 播客 RSS 抓取：小程序端直连第三方 RSS 域名会被微信的域名白名单拦住，
// 交给云函数抓取后把 XML 文本回传给客户端（客户端仍用原来的解析逻辑）。
const http = require('http')
const https = require('https')
const { URL } = require('url')

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36'

// 单次最多回传的字节数（约 180KB），防止大 RSS 拖慢首屏
const MAX_BYTES = 180 * 1024

function fetchText(url, depth) {
  const d = depth || 0
  return new Promise((resolve, reject) => {
    if (d > 3) {
      reject(new Error('重定向次数过多'))
      return
    }
    let u
    try {
      u = new URL(url)
    } catch (e) {
      reject(new Error('非法的 RSS 地址'))
      return
    }
    if (u.protocol !== 'http:' && u.protocol !== 'https:') {
      reject(new Error('仅支持 http/https'))
      return
    }
    const lib = u.protocol === 'https:' ? https : http
    const req = lib.get(
      {
        hostname: u.hostname,
        path: u.pathname + u.search,
        headers: {
          'User-Agent': UA,
          Accept: 'application/rss+xml, application/xml, text/xml, */*',
          // 不要压缩，避免云端拿到 gzip 二进制后无法直接转文本
          'Accept-Encoding': 'identity'
        }
      },
      (res) => {
        const code = res.statusCode || 0
        if ([301, 302, 303, 307, 308].indexOf(code) > -1 && res.headers.location) {
          res.resume()
          const next = new URL(res.headers.location, u).toString()
          resolve(fetchText(next, d + 1))
          return
        }
        if (code < 200 || code >= 300) {
          res.resume()
          reject(new Error('RSS 源站 HTTP ' + code))
          return
        }
        const chunks = []
        let bytes = 0
        let done = false
        res.on('data', (c) => {
          if (done) return
          chunks.push(c)
          bytes += c.length
          const text = Buffer.concat(chunks).toString('utf8')
          const items = (text.match(/<\/item>/g) || []).length
          // 只要前 16 集：集数够了或体积超限就掐断连接，避免整档几百 KB 拖慢加载
          if (items >= 16 || bytes >= MAX_BYTES) {
            done = true
            res.destroy()
            // 补上闭合标签，保证客户端能解析频道信息
            resolve(text + '\n</channel></rss>')
          }
        })
        res.on('end', () => {
          if (done) return
          done = true
          resolve(Buffer.concat(chunks).toString('utf8'))
        })
        res.on('error', () => {
          if (!done) reject(new Error('RSS 读取中断'))
        })
      }
    )
    req.setTimeout(15000, () => req.destroy(new Error('RSS 抓取超时')))
    req.on('error', (e) => reject(e))
  })
}

exports.main = async (event) => {
  const url = (event && event.url) || ''
  if (!/^https?:\/\//i.test(url)) {
    return { code: 1, msg: '缺少 RSS 地址' }
  }
  try {
    const xml = await fetchText(url, 0)
    if (!xml || xml.length < 50) return { code: 2, msg: 'RSS 内容为空' }
    return { code: 0, xml }
  } catch (e) {
    return { code: 2, msg: (e && e.message) || '抓取失败' }
  }
}
