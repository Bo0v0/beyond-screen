'use strict'
// 电影原声带搜索：转发 iTunes Search API（30s 试听，免鉴权）
// 走云函数通道可绕开微信开发者工具对 itunes.apple.com 的客户端拦截

const https = require('https')

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36'

function get(url) {
  return new Promise((resolve, reject) => {
    https
      .get(url, {
        headers: { 'user-agent': UA, accept: 'application/json' },
        timeout: 10000
      }, (res) => {
        let b = ''
        res.on('data', (d) => (b += d))
        res.on('end', () => {
          try {
            resolve(JSON.parse(b))
          } catch (e) {
            reject(new Error('bad json: ' + b.slice(0, 40)))
          }
        })
      })
      .on('timeout', function () {
        this.destroy(new Error('timeout'))
      })
      .on('error', reject)
  })
}

function cov(u, size) {
  return String(u || '').replace('100x100bb', (size || 400) + 'x' + (size || 400) + 'bb')
}

module.exports = {
  // search(term, mode): mode='album' 搜专辑（返回 cid/cover/count），默认搜单曲
  async search(term, mode) {
    const t = String(term || '').trim()
    if (!t) return { ok: false, list: [], msg: 'empty term' }
    try {
      const entity = mode === 'album' ? 'album' : 'song'
      const d = await get(
        'https://itunes.apple.com/search?term=' + encodeURIComponent(t) +
        '&entity=' + entity + '&limit=12&media=music'
      )
      let list
      if (mode === 'album') {
        list = (d.results || [])
          .filter((a) => a.collectionId)
          .map((a) => ({
            cid: a.collectionId,
            name: a.collectionName || '',
            artist: a.artistName || '',
            cover: cov(a.artworkUrl100, 500),
            count: a.trackCount || 0,
            genre: a.primaryGenreName || ''
          }))
      } else {
        list = (d.results || [])
          .filter((s) => s.previewUrl)
          .map((s) => ({
            name: s.trackName || '',
            artist: s.artistName || '',
            album: s.collectionName || '',
            cover: cov(s.artworkUrl100, 400),
            dur: s.trackTimeMillis ? Math.round(s.trackTimeMillis / 1000) : 0,
            preview: s.previewUrl,
            genre: s.primaryGenreName || ''
          }))
      }
      return { ok: true, list, msg: '' }
    } catch (e) {
      return { ok: false, list: [], msg: String(e && e.message) }
    }
  },

  // 专辑曲目（按 trackNumber 排序，只返回带试听的）
  async tracks(cid) {
    const id = Number(cid)
    if (!id) return { ok: false, list: [], msg: 'bad cid' }
    try {
      const d = await get(
        'https://itunes.apple.com/lookup?id=' + id + '&entity=song&limit=50'
      )
      const list = (d.results || [])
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
      return { ok: true, list, msg: '' }
    } catch (e) {
      return { ok: false, list: [], msg: String(e && e.message) }
    }
  }
}
