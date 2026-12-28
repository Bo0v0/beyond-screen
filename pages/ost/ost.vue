<template>
  <view class="page" :class="themeClass">
    <!-- 专辑封面模糊背景 -->
    <view class="bg-wrap">
      <image v-if="cover" class="bg-img" :src="cover" mode="aspectFill" />
      <view class="bg-tint"></view>
      <view class="bg-fade"></view>
    </view>

    <view class="nav" :style="{ paddingTop: statusBar + 'px' }">
      <view class="back" @click="back">
        <text class="back-arrow">‹</text>
      </view>
      <text class="nav-t">OST 播放</text>
      <view class="nav-r"></view>
    </view>

    <view class="content">
      <!-- 黑胶唱片 -->
      <view class="vinyl-wrap">
        <view class="vinyl-groove g1"></view>
        <view class="vinyl-groove g2"></view>
        <view class="vinyl-groove g3"></view>
        <view class="vinyl" :class="{ spin: playing }">
          <image v-if="cover" class="vinyl-img" :src="cover" mode="aspectFill" />
          <view class="vinyl-sheen"></view>
          <view class="vinyl-hole"></view>
        </view>
        <view class="vinyl-shadow"></view>
      </view>

      <view class="meta">
        <text class="album-name">{{ name || '原声带' }}</text>
        <text class="album-artist">{{ artist }}</text>
      </view>

      <!-- 进度 -->
      <view class="prog">
        <slider
          class="prog-slider"
          :value="sliderVal"
          :max="100"
          activeColor="#FFD400"
          backgroundColor="rgba(255,255,255,0.28)"
          block-size="16"
          @changing="onChanging"
          @change="onSeek"
        />
        <view class="prog-times">
          <text class="pt">{{ fmtDur(currentTime) }}</text>
          <text class="pt">0:30</text>
        </view>
      </view>

      <!-- 控制区 -->
      <view class="ctrl">
        <view class="cbtn" hover-class="cbtn-hover" :hover-stay-time="60" @click="prev">
          <text class="cbtn-t">⏮</text>
        </view>
        <view class="play" hover-class="cbtn-hover" :hover-stay-time="60" @click="toggle">
          <view v-if="playing" class="ico-pause">
            <view class="ico-bar"></view>
            <view class="ico-bar"></view>
          </view>
          <view v-else class="ico-play"></view>
        </view>
        <view class="cbtn" hover-class="cbtn-hover" :hover-stay-time="60" @click="next">
          <text class="cbtn-t">⏭</text>
        </view>
      </view>

      <!-- 曲目列表 -->
      <view class="block">
        <view class="bhead">
          <view class="bx"></view>
          <text class="bt">曲目列表</text>
          <text v-if="tracks.length" class="bmore">{{ tracks.length }} 首</text>
        </view>
        <view v-if="loading" class="state">
          <text class="state-t">正在加载曲目…</text>
        </view>
        <view
          v-for="(t, i) in tracks"
          :key="i"
          class="trk"
          :class="{ on: i === curIdx }"
          hover-class="trk-hover"
          :hover-stay-time="60"
          @click="playTrack(i)"
        >
          <text class="trk-no">{{ i === curIdx && playing ? '▶' : t.no || i + 1 }}</text>
          <view class="trk-body">
            <text class="trk-name">{{ t.name }}</text>
            <text class="trk-album">{{ t.album || t.artist }}</text>
          </view>
          <text class="trk-dur">{{ fmtDur(t.dur) }}</text>
        </view>
        <view v-if="!loading && !tracks.length" class="state">
          <text class="state-t">没有可试听的曲目</text>
        </view>
      </view>

      <text class="note">音频来自 Apple Music 30 秒试听片段</text>
    </view>
  </view>
</template>

<script>
import { getOstTracks } from '@/api/movie'
import { player } from '@/utils/player'

export default {
  data() {
    return {
      statusBar: 20,
      cid: 0,
      name: '',
      artist: '',
      cover: '',
      tracks: [],
      loading: false,
      playing: false,
      curIdx: -1,
      currentTime: 0,
      dragging: false,
      dragVal: 0
    }
  },
  computed: {
    sliderVal() {
      if (this.dragging) return this.dragVal
      if (!this.playing && !this.currentTime) return 0
      // 试听片段最长 30 秒
      return Math.min(100, Math.round((this.currentTime / 30) * 100))
    }
  },
  onLoad(opt) {
    this.statusBar = uni.getSystemInfoSync().statusBarHeight || 0
    this.cid = Number(opt && opt.cid) || 0
    this.name = (opt && decodeURIComponent(opt.name || '')) || ''
    this.artist = (opt && decodeURIComponent(opt.artist || '')) || ''
    this.cover = (opt && decodeURIComponent(opt.cover || '')) || ''
    this.load()
    this._unsub = player.on((s) => this.syncPlayer(s))
    // 轮询兜底：开发者工具里 onTimeUpdate 常不触发
    this._poll = setInterval(() => {
      this.syncPlayer(player.info())
    }, 500)
  },
  onUnload() {
    // 离开原声页即停止试听，避免真机返回后音频还在后台响
    player.pause()
    if (this._unsub) {
      this._unsub()
      this._unsub = null
    }
    if (this._poll) {
      clearInterval(this._poll)
      this._poll = null
    }
  },
  methods: {
    back() {
      uni.navigateBack()
    },
    syncPlayer(s) {
      // 实时计算当前曲目下标（player.info 非响应式，不能用 computed）
      const i = this.tracks.findIndex((t) => t.preview === s.src)
      this.curIdx = i
      if (i < 0) {
        this.playing = false
        return
      }
      this.playing = s.playing
      this.currentTime = s.currentTime
    },
    async load() {
      if (!this.cid) {
        uni.showToast({ title: '专辑信息缺失', icon: 'none' })
        setTimeout(() => uni.navigateBack(), 1200)
        return
      }
      this.loading = true
      const list = await getOstTracks(this.cid)
      this.loading = false
      this.tracks = (list || []).filter((t) => t.preview)
      if (!this.tracks.length) return
      // 自动播放第一首；若正播本专辑某曲目则维持原状态
      const s = player.info()
      if (!this.tracks.some((t) => t.preview === s.src)) {
        player.play(this.tracks[0].preview)
        this.currentTime = 0
      } else {
        this.playing = s.playing
      }
    },
    playTrack(i) {
      const t = this.tracks[i]
      if (!t || !t.preview) return
      if (player.info().src === t.preview) {
        player.pause()
        return
      }
      player.play(t.preview)
      this.currentTime = 0
    },
    toggle() {
      const i = this.curIdx
      if (i < 0) {
        if (this.tracks.length) this.playTrack(0)
        return
      }
      player.toggle(this.tracks[i].preview)
    },
    prev() {
      const i = this.curIdx
      const target = i <= 0 ? this.tracks.length - 1 : i - 1
      if (target >= 0) this.playTrack(target)
    },
    next() {
      const i = this.curIdx
      const target = i < 0 || i >= this.tracks.length - 1 ? 0 : i + 1
      if (this.tracks.length) this.playTrack(target)
    },
    onChanging(e) {
      this.dragging = true
      this.dragVal = e.detail.value
    },
    onSeek(e) {
      this.dragging = false
      player.seek(e.detail.value, 30)
    },
    fmtDur(sec) {
      const n = Number(sec) || 0
      return Math.floor(n / 60) + ':' + ('0' + Math.floor(n % 60)).slice(-2)
    }
  }
}
</script>

<style lang="scss">
.page {
  min-height: 100vh;
  background: #141110;
  position: relative;
}

/* ---------- 封面模糊背景 ---------- */
.bg-wrap {
  position: fixed;
  inset: 0;
  z-index: 0;
  overflow: hidden;
}
.bg-img {
  width: 120%;
  height: 120%;
  margin-left: -10%;
  margin-top: -10%;
  filter: blur(70rpx) saturate(1.35) brightness(0.62);
  transform: scale(1.15);
}
.bg-tint {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, rgba(10, 8, 8, 0.35) 0%, rgba(10, 8, 8, 0.72) 46%, #141110 88%);
}
.bg-fade {
  position: absolute;
  inset: 0;
  background: radial-gradient(ellipse 120% 60% at 50% -10%, rgba(255, 212, 0, 0.12), transparent 60%);
}

/* ---------- 顶栏 ---------- */
.nav {
  display: flex;
  align-items: center;
  padding: 12rpx 30rpx 20rpx;
  position: relative;
  z-index: 10;
}
.back {
  width: 64rpx;
  height: 64rpx;
  background: rgba(255, 255, 255, 0.14);
  border: 2rpx solid rgba(255, 255, 255, 0.5);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  backdrop-filter: blur(10rpx);
}
.back-arrow {
  font-size: 44rpx;
  font-weight: 900;
  color: #ffffff;
  margin-top: -6rpx;
}
.nav-t {
  flex: 1;
  text-align: center;
  font-size: 28rpx;
  font-weight: 800;
  letter-spacing: 3rpx;
  color: rgba(255, 255, 255, 0.92);
}
.nav-r {
  width: 64rpx;
}

.content {
  position: relative;
  z-index: 5;
  padding: 10rpx 36rpx 60rpx;
}

/* ---------- 黑胶唱片 ---------- */
.vinyl-wrap {
  position: relative;
  width: 480rpx;
  height: 480rpx;
  margin: 40rpx auto 0;
}
.vinyl-shadow {
  position: absolute;
  left: 30rpx;
  right: 30rpx;
  bottom: 6rpx;
  height: 60rpx;
  border-radius: 50%;
  background: radial-gradient(ellipse at center, rgba(0, 0, 0, 0.55), transparent 70%);
}
/* 唱片纹理纹路 */
.vinyl-groove {
  position: absolute;
  border-radius: 50%;
  border: 1rpx solid rgba(255, 255, 255, 0.10);
}
.g1 {
  inset: 14rpx;
}
.g2 {
  inset: 40rpx;
  border-color: rgba(255, 255, 255, 0.07);
}
.g3 {
  inset: 66rpx;
  border-color: rgba(255, 255, 255, 0.05);
}
.vinyl {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  overflow: hidden;
  border: 6rpx solid rgba(255, 255, 255, 0.16);
  background: #2a2624;
  animation: spin 9s linear infinite;
  animation-play-state: paused;
  box-shadow: 0 24rpx 60rpx rgba(0, 0, 0, 0.6);
}
.vinyl.spin {
  animation-play-state: running;
}
@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}
.vinyl-img {
  width: 100%;
  height: 100%;
  border-radius: 50%;
}
/* 旋转高光 */
.vinyl-sheen {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.18) 0%, transparent 38%, transparent 62%, rgba(255, 255, 255, 0.10) 100%);
}
.vinyl-hole {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  width: 40rpx;
  height: 40rpx;
  border-radius: 50%;
  background: #141110;
  border: 5rpx solid rgba(255, 255, 255, 0.75);
}

/* ---------- 专辑信息 ---------- */
.meta {
  margin-top: 44rpx;
}
.album-name {
  display: block;
  text-align: center;
  font-size: 36rpx;
  font-weight: 900;
  color: #ffffff;
  text-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.5);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.album-artist {
  display: block;
  text-align: center;
  margin-top: 12rpx;
  font-size: 24rpx;
  letter-spacing: 2rpx;
  color: rgba(255, 255, 255, 0.62);
}

/* ---------- 进度条 ---------- */
.prog {
  margin-top: 48rpx;
}
.prog-times {
  display: flex;
  justify-content: space-between;
  margin-top: -2rpx;
}
.pt {
  font-size: 20rpx;
  color: rgba(255, 255, 255, 0.5);
}

/* ---------- 控制区 ---------- */
.ctrl {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: center;
  gap: 64rpx;
  margin-top: 34rpx;
}
.cbtn {
  width: 92rpx;
  height: 92rpx;
  background: rgba(255, 255, 255, 0.12);
  border: 2rpx solid rgba(255, 255, 255, 0.35);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}
.cbtn-hover {
  opacity: 0.75;
  transform: scale(0.96);
}
.cbtn-t {
  font-size: 36rpx;
  color: #ffffff;
}
.play {
  width: 148rpx;
  height: 148rpx;
  background: #ffd400;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 14rpx 44rpx rgba(255, 212, 0, 0.35);
}
/* 播放/暂停图标用 CSS 画，避免 ⏸ 在部分机型被渲染成彩色方块 */
.ico-play {
  width: 0;
  height: 0;
  border-style: solid;
  border-width: 28rpx 0 28rpx 46rpx;
  border-color: transparent transparent transparent #141110;
  margin-left: 10rpx;
}
.ico-pause {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 16rpx;
}
.ico-bar {
  width: 14rpx;
  height: 56rpx;
  background: #141110;
  border-radius: 6rpx;
}

/* ---------- 曲目列表 ---------- */
.block {
  margin-top: 64rpx;
}
.bhead {
  display: flex;
  flex-direction: row;
  align-items: center;
  margin-bottom: 20rpx;
  gap: 12rpx;
}
.bx {
  width: 18rpx;
  height: 18rpx;
  border-radius: 4rpx;
  background: #ff2d7a;
}
.bt {
  font-size: 28rpx;
  font-weight: 900;
  letter-spacing: 2rpx;
  color: rgba(255, 255, 255, 0.92);
}
.bmore {
  font-size: 22rpx;
  color: rgba(255, 255, 255, 0.5);
}
.state {
  padding: 30rpx 0;
}
.state-t {
  font-size: 24rpx;
  color: rgba(255, 255, 255, 0.5);
}
.trk {
  display: flex;
  flex-direction: row;
  align-items: center;
  background: rgba(255, 255, 255, 0.10);
  border: 2rpx solid rgba(255, 255, 255, 0.14);
  border-radius: 18rpx;
  padding: 18rpx 22rpx;
  margin-bottom: 14rpx;
  backdrop-filter: blur(14rpx);
}
.trk.on {
  background: rgba(255, 212, 0, 0.92);
  border-color: rgba(255, 212, 0, 0.92);
}
.trk-hover {
  opacity: 0.8;
}
.trk-no {
  width: 56rpx;
  font-size: 24rpx;
  font-weight: 800;
  color: #ff2d7a;
}
.trk.on .trk-no {
  color: #141110;
}
.trk-body {
  flex: 1;
  overflow: hidden;
}
.trk-name {
  display: block;
  font-size: 26rpx;
  font-weight: 800;
  color: #ffffff;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.trk.on .trk-name {
  color: #141110;
}
.trk-album {
  display: block;
  font-size: 18rpx;
  color: rgba(255, 255, 255, 0.42);
  margin-top: 3rpx;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.trk.on .trk-album {
  color: rgba(20, 17, 16, 0.55);
}
.trk-dur {
  font-size: 22rpx;
  color: rgba(255, 255, 255, 0.5);
  margin-left: 16rpx;
}
.trk.on .trk-dur {
  color: rgba(20, 17, 16, 0.6);
}
.note {
  display: block;
  text-align: center;
  margin-top: 44rpx;
  font-size: 20rpx;
  color: rgba(255, 255, 255, 0.4);
}
</style>
