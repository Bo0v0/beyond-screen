// 全局音频播放器单例：播客页与单集详情页共用一个 InnerAudioContext，
// 避免两页各自实例化导致音频叠加。内部维护状态，页面通过 on() 订阅刷新 UI。

let audio = null
const listeners = new Set()

const state = {
  src: '',
  playing: false,
  currentTime: 0,
  duration: 0,
  errMsg: ''
}

function ensure() {
  if (audio) return audio
  audio = uni.createInnerAudioContext()
  audio.obeyMuteSwitch = false
  // 关键兜底：设置 src 后自动等 canplay 再播，
  // 避免部分环境里「刚设 src 立即 play()」被丢弃导致不发声
  audio.autoplay = true

  audio.onPlay(() => {
    state.playing = true
    emit()
  })
  audio.onPause(() => {
    state.playing = false
    emit()
  })
  audio.onStop(() => {
    state.playing = false
    emit()
  })
  audio.onEnded(() => {
    state.playing = false
    state.currentTime = 0
    emit()
  })
  audio.onError((err) => {
    state.playing = false
    state.errMsg = (err && err.errMsg) || 'audio error'
    emit()
  })
  audio.onTimeUpdate(() => {
    state.currentTime = audio.currentTime || 0
    if (audio.duration) state.duration = audio.duration
    emit()
  })
  return audio
}

function emit() {
  listeners.forEach((fn) => {
    try {
      fn(Object.assign({}, state))
    } catch (e) {
      // 页面已卸载等场景忽略
    }
  })
}

export const player = {
  // 播放指定音频（切换 src 自动重置进度）
  play(src) {
    const a = ensure()
    if (state.src !== src) {
      if (state.src) a.stop()
      a.src = src
      state.src = src
      state.currentTime = 0
      state.duration = 0
    }
    a.play()
  },
  pause() {
    if (audio) audio.pause()
  },
  toggle(src) {
    if (!audio || state.src !== src) {
      this.play(src)
    } else if (state.playing) {
      this.pause()
    } else {
      audio.play()
    }
  },
  seek(pct, fallbackTotal) {
    if (!audio) return
    const total = state.duration || fallbackTotal || 0
    if (total) audio.seek((pct / 100) * total)
  },
  info() {
    return Object.assign({}, state)
  },
  // 页面订阅状态变化，返回解绑函数（onUnload 时调用）
  on(fn) {
    listeners.add(fn)
    return () => listeners.delete(fn)
  }
}
