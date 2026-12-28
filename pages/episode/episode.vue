<template>
  <view class="page" :class="themeClass">
    <!-- 顶部剧照背景（渐变淡出到纸色） -->
    <view class="hero">
      <image v-if="heroBg" class="hero-bg" :src="heroBg" mode="aspectFill" />
      <view class="hero-fade"></view>
      <view class="halftone"></view>
    </view>

    <view class="back" :style="{ top: statusBar + 12 + 'px' }" @click="back">
      <text class="back-arrow">‹</text>
    </view>

    <block v-if="ep">
      <!-- 正方形封面 -->
      <view class="cover">
        <image v-if="coverImg" class="cover-img" :src="coverImg" mode="aspectFill" />
        <text v-else class="cover-g">{{ (ep.title || '播').slice(0, 1) }}</text>
      </view>

      <!-- 标题与频道 -->
      <view class="meta">
        <text class="ep-title">{{ ep.title }}</text>
        <view class="ep-chan" @click="goChannel">
          <text class="ep-chan-t">{{ channel }} ›</text>
        </view>
      </view>

      <!-- 进度条 -->
      <view class="prog">
        <slider
          class="prog-slider"
          :value="sliderVal"
          :max="100"
          :activeColor="themeClass === 'theme-night' ? '#F0EADF' : '#141110'"
          :backgroundColor="themeClass === 'theme-night' ? '#3A342B' : '#E8E2D3'"
          block-size="16"
          @changing="onChanging"
          @change="onSeek"
        />
        <view class="prog-times">
          <text class="pt">{{ fmtSec(currentTime) }}</text>
          <text class="pt">{{ fmtSec(totalTime) }}</text>
        </view>
      </view>

      <!-- 控制区 -->
      <view class="ctrl">
        <view class="cbtn" hover-class="cbtn-hover" :hover-stay-time="60" @click="prev">
          <text class="cbtn-t">⏮</text>
        </view>
        <view class="play" hover-class="cbtn-hover" :hover-stay-time="60" @click="toggle">
          <text class="play-t">{{ playing ? '❚❚' : '▶' }}</text>
        </view>
        <view class="cbtn" hover-class="cbtn-hover" :hover-stay-time="60" @click="next">
          <text class="cbtn-t">⏭</text>
        </view>
      </view>

      <!-- 本期电影 -->
      <view v-if="movies.length" class="block">
        <view class="bhead">
          <view class="bx magenta"></view>
          <text class="bt">本期电影</text>
        </view>
        <scroll-view class="mscroll" scroll-x :enable-flex="true">
          <view class="mrow">
            <view
              v-for="mv in movies"
              :key="mv.id"
              class="mcard"
              hover-class="mcard-hover"
              :hover-stay-time="60"
              @click="goMovie(mv)"
            >
              <view class="mposter" :style="{ background: (mv.colors && mv.colors[0]) || '#ccc' }">
                <image v-if="mv.poster" class="mimg" :src="mv.poster" mode="aspectFill" />
                <text v-else class="mg">{{ (mv.title || '影').slice(0, 1) }}</text>
                <view v-if="mv.rating" class="mscore">
                  <text class="mscore-t">{{ mv.rating.toFixed(1) }}</text>
                </view>
              </view>
              <text class="mtitle">{{ mv.title }}</text>
              <text class="myear">{{ mv.year }}</text>
            </view>
          </view>
        </scroll-view>
      </view>

      <!-- 本期简介 -->
      <view v-if="ep.desc" class="block">
        <view class="bhead">
          <view class="bx cyan"></view>
          <text class="bt">本期简介</text>
        </view>
        <text class="ldesc" @click="goFullDesc">{{ shortDesc }}</text>
        <view v-if="longDesc" class="desc-more" hover-class="pressed" @click="goFullDesc">
          <view class="desc-pill">
            <text class="desc-pill-t">查看全部简介 ›</text>
          </view>
        </view>
      </view>
    </block>

    <!-- 兜底 -->
    <view v-if="!ep && !loading" class="fallback">
      <text class="fb-t">单集加载失败</text>
      <view class="fb-btn" hover-class="pressed" @click="load">重试</view>
    </view>
  </view>
</template>

<script>
import { getPodcastEpisodes, findEpisodeMovies, getMovieBackdrop } from '@/api/movie'
import { player } from '@/utils/player'

export default {
  data() {
    return {
      statusBar: 0,
      feedUrl: '',
      idx: -1,
      loading: true,
      channel: '',
      artwork: '',
      backdrop: '',
      ep: null,
      episodes: [],
      movies: [],
      playing: false,
      currentTime: 0,
      totalTime: 0,
      dragging: false,
      dragVal: 0
    }
  },
  computed: {
    // hero 背景：本期电影剧照 > 单集封面 > 频道封面
    heroBg() {
      return this.backdrop || (this.ep && this.ep.image) || this.artwork || ''
    },
    // 正方形封面：单集封面 > 频道封面
    coverImg() {
      return (this.ep && this.ep.image) || this.artwork || ''
    },
    // 本期简介截断：超 200 字只显示前 200 字，全文页看完整
    shortDesc() {
      const d = (this.ep && this.ep.desc) || ''
      if (d.length > 200) return d.slice(0, 200) + '……'
      return d
    },
    longDesc() {
      const d = (this.ep && this.ep.desc) || ''
      return d.length > 200
    },
    sliderVal() {
      if (this.dragging) return this.dragVal
      if (!this.totalTime) return 0
      return Math.round((this.currentTime / this.totalTime) * 100)
    }
  },
  onLoad(opt) {
    this.statusBar = uni.getSystemInfoSync().statusBarHeight || 0
    this.feedUrl = opt && opt.feed ? decodeURIComponent(opt.feed) : ''
    this.idx = opt && opt.idx && !isNaN(Number(opt.idx)) ? Number(opt.idx) : -1
    this.load()
    this._unsub = player.on((s) => this.syncPlayer(s))
    // 轮询兜底：开发者工具里 onTimeUpdate 常不触发，直接定时读 currentTime
    this._poll = setInterval(() => {
      const s = player.info()
      if (this.ep && s.src === this.ep.audio) this.syncPlayer(s)
    }, 500)
  },
  onUnload() {
    // 离开单集页即停止播放，避免真机返回后音频还在后台响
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
      if (!this.ep || s.src !== this.ep.audio) return
      this.playing = s.playing
      this.currentTime = s.currentTime
      this.totalTime = s.duration || this.ep.seconds || 0
      // 加载/播放失败提示一次，不再重复弹
      if (s.errMsg && s.errMsg !== this._lastErr) {
        this._lastErr = s.errMsg
        uni.showToast({ title: '音频加载失败，请重试', icon: 'none' })
      }
    },
    async load() {
      this.loading = true
      const data = await getPodcastEpisodes(this.feedUrl)
      this.loading = false
      if (!data || this.idx < 0 || this.idx >= data.list.length) {
        uni.showToast({ title: '单集加载失败', icon: 'none' })
        return
      }
      this.channel = data.title
      this.artwork = data.image
      this.episodes = data.list
      this.ep = data.list[this.idx]
      await this.playCurrent(true)
    },
    // 播放当前集 + 拉取本期电影（isNew 用于区分首次进入）
    async playCurrent(auto) {
      if (!this.ep) return
      const s = player.info()
      if (auto && s.src === this.ep.audio) {
        this.playing = s.playing
        this.currentTime = s.currentTime
        this.totalTime = s.duration || this.ep.seconds || 0
      } else {
        player.play(this.ep.audio)
        this.playing = true
        this.currentTime = 0
        this.totalTime = this.ep.seconds || 0
      }
      // 本期电影：书名号提取 + TMDB 搜索（失败静默，板块隐藏）
      this.movies = []
      this.backdrop = ''
      const movies = await findEpisodeMovies(this.ep.title, this.ep.desc)
      if (movies.length) {
        this.movies = movies
        // hero 背景用主电影剧照（失败保持单集图/频道封面）
        const bg = await getMovieBackdrop(movies[0].id)
        if (bg) this.backdrop = bg
      }
    },
    // 上一集 / 下一集
    prev() {
      const i = Math.max(0, this.idx - 1)
      if (i !== this.idx) this.switchTo(i)
    },
    next() {
      const i = Math.min(this.episodes.length - 1, this.idx + 1)
      if (i !== this.idx && this.episodes[i]) this.switchTo(i)
    },
    async switchTo(i) {
      this.idx = i
      this.ep = this.episodes[i]
      this._lastErr = ''
      await this.playCurrent(false)
    },
    toggle() {
      if (!this.ep || !this.ep.audio) return
      this._lastErr = '' // 重试前清空错误标记，失败可再次提示
      player.toggle(this.ep.audio)
      this.playing = player.info().playing
    },
    onChanging(e) {
      this.dragging = true
      this.dragVal = e.detail.value
    },
    onSeek(e) {
      this.dragging = false
      player.seek(e.detail.value, this.ep ? this.ep.seconds : 0)
    },
    goFullDesc() {
      if (!this.ep) return
      uni.navigateTo({
        url:
          '/pages/episode-desc/episode-desc?feed=' +
          encodeURIComponent(this.feedUrl) +
          '&idx=' + this.idx
      })
    },
    // 频道胶囊 → 该频道节目页（看全部集数）
    goChannel() {
      if (!this.feedUrl) return
      uni.navigateTo({
        url: '/pages/podcast/podcast?feed=' + encodeURIComponent(this.feedUrl)
      })
    },
    goMovie(mv) {
      if (mv && mv.id) {
        uni.navigateTo({ url: '/pages/detail/detail?id=' + mv.id })
      }
    },
    fmtSec(n) {
      if (!n || isNaN(n)) return '0:00'
      const t = Math.floor(n)
      const m = Math.floor(t / 60)
      const s = ('0' + (t % 60)).slice(-2)
      return m + ':' + s
    }
  }
}
</script>

<style lang="scss">
.page {
  min-height: 100vh;
  background: $paper;
  padding-bottom: 60rpx;
}

/* ---------- 顶部剧照背景 ---------- */
.hero {
  position: relative;
  height: 380rpx;
  background: linear-gradient(150deg, #ffd400 0%, #ff2d7a 100%);
  overflow: hidden;
}
.hero-bg {
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
/* 剧照向下渐变消失到纸色背景 */
.hero-fade {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    180deg,
    rgba(20, 17, 16, 0.18) 0%,
    rgba(20, 17, 16, 0.05) 38%,
    $paper 100%
  );
}
.halftone {
  position: absolute;
  right: -40rpx;
  top: 40rpx;
  width: 260rpx;
  height: 260rpx;
  border-radius: 50%;
  background-image: radial-gradient(rgba(255, 255, 255, 0.4) 2.5rpx, transparent 2.5rpx);
  background-size: 16rpx 16rpx;
  opacity: 0.5;
}

/* ---------- 返回 ---------- */
.back {
  position: fixed;
  left: 24rpx;
  z-index: 20;
  width: 72rpx;
  height: 72rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  background: $white;
  border: $bd-thin;
  border-radius: 50%;
  box-shadow: 4rpx 4rpx 0 rgba(20, 17, 16, 0.85);
}
.back-arrow {
  font-size: 40rpx;
  font-weight: 900;
  color: $ink;
  margin-top: -4rpx;
}

/* ---------- 正方形封面 ---------- */
.cover {
  position: relative;
  z-index: 5;
  width: 320rpx;
  height: 320rpx;
  margin: -120rpx auto 0;
  background: $white;
  border: $bd-thin;
  border-radius: 18rpx;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 6rpx 6rpx 0 rgba(20, 17, 16, 0.85);
}
.cover-img {
  width: 100%;
  height: 100%;
}
.cover-g {
  font-size: 110rpx;
  font-weight: 900;
  color: rgba(20, 17, 16, 0.25);
}

/* ---------- 标题 ---------- */
.meta {
  margin-top: 34rpx;
  padding: 0 40rpx;
}
.ep-title {
  display: block;
  text-align: center;
  font-size: 32rpx;
  font-weight: 900;
  line-height: 1.4;
  color: $ink;
  letter-spacing: -1rpx;
  word-break: break-all;
}
.ep-chan {
  display: flex;
  justify-content: center;
  margin-top: 14rpx;
}
.ep-chan-t {
  font-size: 22rpx;
  font-weight: 900;
  color: $white;
  background: $violet;
  border: 3rpx solid $ink;
  border-radius: 999rpx;
  padding: 6rpx 22rpx;
  transform: rotate(-2deg);
}

/* ---------- 进度条 ---------- */
.prog {
  margin: 40rpx 36rpx 0;
}
.prog-times {
  display: flex;
  justify-content: space-between;
  margin-top: -2rpx;
}
.pt {
  font-size: 20rpx;
  font-family: $font-mono;
  font-weight: 700;
  color: $gray-1;
}

/* ---------- 控制区 ---------- */
.ctrl {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: center;
  gap: 64rpx;
  margin-top: 22rpx;
}
.cbtn {
  width: 92rpx;
  height: 92rpx;
  background: $white;
  border: $bd-thin;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 4rpx 4rpx 0 rgba(20, 17, 16, 0.85);
}
.cbtn-hover {
  transform: translate(2rpx, 2rpx);
  box-shadow: 2rpx 2rpx 0 rgba(20, 17, 16, 0.85);
}
.cbtn-t {
  font-size: 36rpx;
  color: $ink;
}
.play {
  width: 148rpx;
  height: 148rpx;
  background: $yellow;
  border: $bd-thin;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 6rpx 6rpx 0 rgba(20, 17, 16, 0.85);
}
.play-t {
  font-size: 48rpx;
  color: $ink;
}

/* ---------- 板块 ---------- */
.block {
  padding: 40rpx 36rpx 0;
}
.bhead {
  display: flex;
  align-items: center;
  margin-bottom: 18rpx;
}
.bx {
  width: 14rpx;
  height: 26rpx;
  background: $magenta;
  border: 2rpx solid $ink;
  transform: rotate(8deg);
  margin-right: 14rpx;
}
.bx.magenta {
  background: $magenta;
}
.bx.cyan {
  background: $cyan;
}
.bt {
  font-size: 30rpx;
  font-weight: 900;
  color: $ink;
}

/* 本期电影 */
.mscroll {
  width: 100%;
}
.mrow {
  display: flex;
  padding: 8rpx 0 6rpx;
}
.mcard {
  flex: none;
  width: 180rpx;
  margin-right: 20rpx;
}
.mcard:last-child {
  margin-right: 0;
}
.mcard-hover {
  transform: translate(2rpx, 2rpx);
}
.mposter {
  position: relative;
  width: 180rpx;
  height: 252rpx;
  border: 4rpx solid $ink;
  border-radius: 16rpx;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  transform: rotate(-2deg);
  box-shadow: 4rpx 4rpx 0 rgba(20, 17, 16, 0.85);
}
.mimg {
  width: 100%;
  height: 100%;
}
.mg {
  font-size: 60rpx;
  font-weight: 900;
  color: rgba(255, 255, 255, 0.8);
}
.mscore {
  position: absolute;
  right: 10rpx;
  top: 10rpx;
  background: $yellow;
  border: 3rpx solid $ink;
  border-radius: 10rpx;
  padding: 2rpx 10rpx;
  transform: rotate(6deg);
}
.mscore-t {
  font-family: $font-mono;
  font-size: 20rpx;
  font-weight: 800;
  color: $ink;
}
.mtitle {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  margin-top: 12rpx;
  font-size: 21rpx;
  font-weight: 900;
  line-height: 1.4;
  color: $ink;
  min-height: 58rpx;
}
.myear {
  display: block;
  margin-top: 4rpx;
  font-family: $font-mono;
  font-size: 17rpx;
  font-weight: 700;
  color: #b3ab9c;
}

/* 简介 */
.ldesc {
  display: block;
  font-size: 23rpx;
  font-weight: 600;
  line-height: 1.75;
  color: #6b6455;
  background: $white;
  border: $bd-thin;
  border-radius: 16rpx;
  padding: 22rpx;
  box-shadow: 4rpx 4rpx 0 rgba(20, 17, 16, 0.85);
  word-break: break-all;
}
.desc-more {
  margin-top: 18rpx;
  display: block;
}
.desc-pill {
  display: inline-flex;
  background: $ink;
  border-radius: 999rpx;
  padding: 12rpx 34rpx;
}
.desc-pill-t {
  font-size: 20rpx;
  font-weight: 900;
  color: $yellow;
}
.pressed {
  transform: translate(2rpx, 2rpx);
}

/* 兜底 */
.fallback {
  padding: 200rpx 36rpx 0;
  text-align: center;
}
.fb-t {
  display: block;
  font-size: 28rpx;
  font-weight: 700;
  color: $gray-1;
}
.fb-btn {
  display: inline-block;
  margin-top: 30rpx;
  padding: 16rpx 60rpx;
  background: $yellow;
  border: $bd-thin;
  border-radius: 999rpx;
  box-shadow: 4rpx 4rpx 0 rgba(20, 17, 16, 0.85);
  font-size: 26rpx;
  font-weight: 900;
  color: $ink;
}

/* ===== 午夜场校正 ===== */
/* 频道胶囊：$white 字夜间翻成深卡色，亮紫底上发糊 → 锁墨字（描边保持米白勾轮廓） */
.theme-night .ep-chan-t {
  color: #141110;
}
/* 黄底播放大钮：$ink 图标/描边夜间翻米白 → 锁墨 */
.theme-night .play {
  border-color: #141110;
}
.theme-night .play-t {
  color: #141110;
}
/* 电影卡黄角标：黄底 $ink 分数/描边夜间翻米白 → 锁墨 */
.theme-night .mscore {
  border-color: #141110;
}
.theme-night .mscore-t {
  color: #141110;
}
/* 封面占位字：写死的深灰 → 米白 */
.theme-night .cover-g {
  color: rgba(240, 234, 223, 0.3);
}
/* 本期简介正文：写死的深灰 → 米白系 */
.theme-night .ldesc {
  color: #cfc7b8;
}
/* "查看全部简介" pill：$ink 底夜间翻米白底 → 换深底 + 米白描边，黄字保留 */
.theme-night .desc-pill {
  background: $paper;
  box-shadow: inset 0 0 0 2rpx $ink;
}
/* 兜底按钮：黄底 $ink 字/描边夜间翻米白 → 锁墨 */
.theme-night .fb-btn {
  color: #141110;
  border-color: #141110;
}
/* 写死的深色硬投影 → 低透明度米白 */
.theme-night .back,
.theme-night .cbtn,
.theme-night .mposter,
.theme-night .ldesc,
.theme-night .fb-btn {
  box-shadow: 4rpx 4rpx 0 rgba(240, 234, 223, 0.25);
}
.theme-night .cover,
.theme-night .play {
  box-shadow: 6rpx 6rpx 0 rgba(240, 234, 223, 0.25);
}
.theme-night .cbtn-hover {
  box-shadow: 2rpx 2rpx 0 rgba(240, 234, 223, 0.25);
}
</style>