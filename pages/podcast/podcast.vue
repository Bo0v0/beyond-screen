<template>
  <view class="page" :class="themeClass">
    <view class="back" :style="{ top: statusBar + 10 + 'px' }" @click="back">
      <text class="back-arrow">←</text>
    </view>

    <block v-if="show">
      <!-- 节目头 -->
      <view class="hero">
        <view class="hero-art">
          <image v-if="show.image" class="hero-img" :src="show.image" mode="aspectFill" />
          <text v-else class="hero-g">播</text>
        </view>
        <view class="hero-info">
          <text class="hero-name">{{ show.title }}</text>
          <text class="hero-sub">{{ episodes.length }} 期节目 · 可在线收听</text>
        </view>
        <view class="halftone"></view>
      </view>

      <!-- 节目简介 -->
      <view v-if="show.desc" class="block">
        <view class="bhead">
          <view class="bx magenta"></view>
          <text class="bt">节目简介</text>
        </view>
        <text class="bdesc">{{ show.desc }}</text>
      </view>

      <!-- 集数列表 -->
      <view class="block">
        <view class="bhead">
          <view class="bx cyan"></view>
          <text class="bt">全部节目</text>
          <text class="bmore">{{ episodes.length }} 期</text>
        </view>
        <view
          v-for="(ep, i) in episodes"
          :key="i"
          class="ep"
          hover-class="ep-hover"
          :hover-stay-time="60"
          @click="playAt(i)"
        >
          <view class="ep-play" :class="{ on: i === cur && playing }">
            <text class="ep-play-t">{{ i === cur && playing ? '❚❚' : '▶' }}</text>
          </view>
          <view class="ep-body">
            <text class="ep-title">{{ ep.title }}</text>
            <view class="ep-tags" v-if="ep.movies && ep.movies.length">
              <text
                v-for="(mv, mi) in ep.movies"
                :key="mi"
                class="ep-tag"
                @click.stop="goMovie(mv)"
              >《{{ mv.title }}》</text>
            </view>
            <text class="ep-meta">{{ ep.date }}{{ ep.duration ? ' · ' + ep.duration : '' }}</text>
          </view>
          <view class="ep-info" hover-class="tag-hover" :hover-stay-time="60" @click.stop="goEpisode(i)">
            <text class="ep-info-t">详情</text>
          </view>
        </view>
        <view v-if="!episodes.length && !loading" class="empty">
          <text class="empty-t">暂无可播放的节目</text>
        </view>
      </view>
    </block>

    <!-- 播放器条 -->
    <view v-if="cur >= 0 && curEp" class="player" :style="{ bottom: 'calc(0px + env(safe-area-inset-bottom))' }">
      <image v-if="show && show.image" class="pl-art" :src="show.image" mode="aspectFill" />
      <view class="pl-mid">
        <text class="pl-title">{{ curEp.title }}</text>
        <slider
          class="pl-slider"
          :value="sliderVal"
          :max="100"
          block-size="14"
          :activeColor="themeClass === 'theme-night' ? '#F0EADF' : '#141110'"
          :backgroundColor="themeClass === 'theme-night' ? '#3A342B' : '#E8E2D3'"
          @change="onSeek"
          @changing="onChanging"
        />
        <text class="pl-time">{{ fmtSec(currentTime) }} / {{ fmtSec(totalTime) }}</text>
      </view>
      <view class="pl-btn" hover-class="pl-hover" @click="toggle">
        <text class="pl-btn-t">{{ playing ? '❚❚' : '▶' }}</text>
      </view>
    </view>

    <!-- 兜底 -->
    <view v-if="!show && !loading" class="fallback">
      <text class="fb-t">播客加载失败</text>
      <view class="fb-btn" hover-class="pressed" @click="loadEpisodes">重试</view>
    </view>
  </view>
</template>

<script>
import { getPodcastEpisodes, extractMovieTitles, searchMovies } from '@/api/movie'
import { player } from '@/utils/player'

export default {
  data() {
    return {
      statusBar: 0,
      feedUrl: '',
      autoIdx: -1,
      show: null,
      episodes: [],
      loading: true,
      cur: -1,
      playing: false,
      currentTime: 0,
      totalTime: 0,
      dragging: false,
      dragVal: 0
    }
  },
  computed: {
    curEp() {
      return this.cur >= 0 ? this.episodes[this.cur] : null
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
    // 支持从热门单集/搜索页直达某一集：加载完自动播放
    if (opt && opt.idx && !isNaN(Number(opt.idx))) {
      this.autoIdx = Number(opt.idx)
    }
    this.loadEpisodes()
    // 订阅全局播放器状态（与单集详情页共享同一个音频实例）
    this._unsub = player.on((s) => this.syncPlayer(s))
    // 轮询兜底：开发者工具里 onTimeUpdate 常不触发，直接定时读 currentTime
    this._poll = setInterval(() => {
      const s = player.info()
      const cur = this.episodes[this.cur]
      if (cur && s.src === cur.audio) this.syncPlayer(s)
    }, 500)
  },
  onUnload() {
    // 离开页面即停止播放，避免真机返回后音频还在后台响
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
      const cur = this.episodes[this.cur]
      if (!cur || s.src !== cur.audio) return
      this.playing = s.playing
      this.currentTime = s.currentTime
      this.totalTime = s.duration || cur.seconds || 0
    },
    async loadEpisodes() {
      this.loading = true
      const data = await getPodcastEpisodes(this.feedUrl)
      this.loading = false
      if (data) {
        this.show = { title: data.title, image: data.image, desc: data.desc }
        // 每集从标题提取《》电影名，做成本期电影标签（不再发额外请求）
        this.episodes = data.list.map((ep) => ({
          ...ep,
          movies: extractMovieTitles(ep.title, 2).map((t) => ({ title: t }))
        }))
        if (this.autoIdx >= 0 && this.autoIdx < this.episodes.length) {
          this.playAt(this.autoIdx)
          this.autoIdx = -1
        }
      } else {
        uni.showToast({ title: '节目加载失败', icon: 'none' })
      }
    },
    playAt(i) {
      const ep = this.episodes[i]
      if (!ep || !ep.audio) return
      player.play(ep.audio)
      this.cur = i
      this.playing = true
      this.currentTime = 0
      this.totalTime = ep.seconds || 0
    },
    toggle() {
      if (this.cur < 0) return
      player.toggle(this.episodes[this.cur].audio)
    },
    onChanging(e) {
      this.dragging = true
      this.dragVal = e.detail.value
    },
    onSeek(e) {
      this.dragging = false
      player.seek(e.detail.value, this.totalTime)
    },
    goEpisode(i) {
      const ep = this.episodes[i]
      if (!ep) return
      uni.navigateTo({
        url:
          '/pages/episode/episode?feed=' +
          encodeURIComponent(this.feedUrl) +
          '&idx=' + i +
          '&cur=' + this.cur
      })
    },
    goMovie(mv) {
      // 标签只带片名；若无 id 则按片名搜 TMDB 懒解析，命中第一结果
      if (mv.id) {
        uni.navigateTo({ url: '/pages/detail/detail?id=' + mv.id })
        return
      }
      uni.showLoading({ title: '查找中', icon: 'none' })
      searchMovies(mv.title)
        .then((list) => {
          uni.hideLoading()
          const hit = list && list.length ? list[0] : null
          if (hit && hit.id) {
            mv.id = hit.id
            uni.navigateTo({ url: '/pages/detail/detail?id=' + hit.id })
          } else {
            uni.showToast({ title: '未找到该影片', icon: 'none' })
          }
        })
        .catch(() => {
          uni.hideLoading()
          uni.showToast({ title: '查找失败', icon: 'none' })
        })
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
  padding-bottom: 220rpx;
}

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
  font-size: 34rpx;
  font-weight: 900;
  color: $ink;
}

/* 节目头 */
.hero {
  position: relative;
  display: flex;
  align-items: center;
  padding: 130rpx 36rpx 30rpx;
  background: linear-gradient(150deg, #7b4dff 0%, #ff2d7a 100%);
  overflow: hidden;
}

.halftone {
  position: absolute;
  right: -40rpx;
  top: 40rpx;
  width: 260rpx;
  height: 260rpx;
  border-radius: 50%;
  background-image: radial-gradient(rgba(255, 255, 255, 0.35) 2.5rpx, transparent 2.5rpx);
  background-size: 16rpx 16rpx;
}

.hero-art {
  flex: none;
  width: 150rpx;
  height: 150rpx;
  border: 4rpx solid $ink;
  border-radius: 20rpx;
  overflow: hidden;
  background: $yellow;
  display: flex;
  align-items: center;
  justify-content: center;
  transform: rotate(-3deg);
  box-shadow: 6rpx 6rpx 0 rgba(20, 17, 16, 0.85);
}

.hero-img {
  width: 100%;
  height: 100%;
}

.hero-g {
  font-size: 64rpx;
  font-weight: 900;
  color: $ink;
}

.hero-info {
  margin-left: 26rpx;
  min-width: 0;
}

.hero-name {
  display: block;
  font-size: 36rpx;
  font-weight: 900;
  color: $white;
  letter-spacing: -1rpx;
}

.hero-sub {
  display: block;
  margin-top: 10rpx;
  font-family: $font-mono;
  font-size: 20rpx;
  font-weight: 700;
  color: rgba(255, 255, 255, 0.85);
}

/* 简介 */
.block {
  padding: 24rpx 36rpx 0;
}

.bhead {
  display: flex;
  align-items: center;
  margin-bottom: 16rpx;
}

.bx {
  width: 14rpx;
  height: 26rpx;
  background: $magenta;
  border: 2rpx solid $ink;
  transform: rotate(8deg);
  margin-right: 14rpx;
}

.bx.cyan {
  background: $cyan;
}

.bt {
  font-size: 30rpx;
  font-weight: 900;
  color: $ink;
}

.bmore {
  margin-left: auto;
  font-size: 20rpx;
  font-weight: 900;
  color: $violet;
}

.bdesc {
  display: block;
  font-size: 23rpx;
  font-weight: 600;
  line-height: 1.7;
  color: #6b6455;
  background: $white;
  border: $bd-thin;
  border-radius: 16rpx;
  padding: 22rpx;
  box-shadow: 4rpx 4rpx 0 rgba(20, 17, 16, 0.85);
}

/* 集数列表 */
.ep {
  display: flex;
  align-items: center;
  background: $white;
  border: $bd-thin;
  border-radius: 16rpx;
  padding: 22rpx;
  margin-bottom: 18rpx;
  box-shadow: 4rpx 4rpx 0 rgba(20, 17, 16, 0.85);
}

.ep-hover {
  transform: translate(2rpx, 2rpx);
  box-shadow: 2rpx 2rpx 0 rgba(20, 17, 16, 0.85);
}

.ep-play {
  flex: none;
  width: 64rpx;
  height: 64rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  background: $yellow;
  border: 3rpx solid $ink;
  border-radius: 14rpx;
  transform: rotate(-3deg);
}

.ep-play.on {
  background: $magenta;
}

.ep-play-t {
  font-size: 26rpx;
  font-weight: 900;
  color: $ink;
}

.ep-body {
  flex: 1;
  min-width: 0;
  margin: 0 18rpx;
}

.ep-title {
  display: block;
  font-size: 26rpx;
  font-weight: 900;
  line-height: 1.4;
  color: $ink;
}

.ep-tags {
  display: flex;
  flex-wrap: wrap;
  margin-top: 10rpx;
}

.ep-tag {
  font-size: 18rpx;
  font-weight: 900;
  color: $magenta;
  background: rgba(255, 45, 122, 0.08);
  border: 2rpx solid $magenta;
  border-radius: 999rpx;
  padding: 4rpx 14rpx;
  margin: 0 10rpx 8rpx 0;
}

.tag-hover {
  opacity: 0.7;
}

.ep-meta {
  display: block;
  margin-top: 6rpx;
  font-size: 20rpx;
  font-weight: 700;
  color: $gray-1;
}

.ep-info {
  flex: none;
  background: $ink;
  border-radius: 999rpx;
  padding: 10rpx 22rpx;
}

.ep-info-t {
  font-size: 19rpx;
  font-weight: 900;
  color: $yellow;
}

.empty {
  padding: 80rpx 0;
  text-align: center;
}

.empty-t {
  font-size: 26rpx;
  color: $gray-1;
}

/* 播放器条 */
.player {
  position: fixed;
  left: 0;
  right: 0;
  display: flex;
  align-items: center;
  background: $white;
  border-top: $bd-thin;
  padding: 20rpx 28rpx;
  z-index: 30;
}

.pl-art {
  flex: none;
  width: 84rpx;
  height: 84rpx;
  border: 3rpx solid $ink;
  border-radius: 14rpx;
}

.pl-mid {
  flex: 1;
  min-width: 0;
  margin: 0 22rpx;
}

.pl-title {
  display: block;
  font-size: 22rpx;
  font-weight: 900;
  color: $ink;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.pl-slider {
  margin: 10rpx 0 0;
}

.pl-time {
  font-family: $font-mono;
  font-size: 18rpx;
  font-weight: 700;
  color: $gray-1;
}

.pl-btn {
  flex: none;
  width: 96rpx;
  height: 96rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  background: $ink;
  border: 3rpx solid $ink;
  border-radius: 50%;
}

.pl-hover {
  transform: scale(0.94);
}

.pl-btn-t {
  font-size: 32rpx;
  font-weight: 900;
  color: $yellow;
}

/* 兜底 */
.fallback {
  padding: 160rpx 36rpx 0;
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

.pressed {
  transform: translate(2rpx, 2rpx);
}

/* ===== 午夜场校正 ===== */
/* 头图上的频道名误用了 $white（夜间翻成深卡色，渐变上看不清）→ 锁白字；
   副标题写死的白 85% 在暗紫段偏弱 → 提亮一档 */
.theme-night .hero-name {
  color: #fff;
}
.theme-night .hero-sub {
  color: rgba(255, 255, 255, 0.95);
}
/* 黄底封面框：$ink 描边/占位字夜间翻米白 → 锁墨 */
.theme-night .hero-art {
  border-color: #141110;
  box-shadow: 6rpx 6rpx 0 rgba(240, 234, 223, 0.25);
}
.theme-night .hero-g {
  color: #141110;
}
/* 黄底/品红底播放钮：$ink 图标和描边夜间翻米白 → 锁墨 */
.theme-night .ep-play {
  border-color: #141110;
}
.theme-night .ep-play-t {
  color: #141110;
}
/* "详情"胶囊：$ink 底夜间翻米白底 → 换深底 + 米白描边，黄字保留 */
.theme-night .ep-info {
  background: $paper;
  box-shadow: inset 0 0 0 2rpx $ink;
}
/* 播放器大圆钮：同上锁深底（自带 $ink 描边夜间即米白轮廓） */
.theme-night .pl-btn {
  background: #141110;
}
/* 节目简介正文：写死的深灰 → 米白系 */
.theme-night .bdesc {
  color: #cfc7b8;
}
/* 兜底按钮：黄底 $ink 字/描边夜间翻米白 → 锁墨 */
.theme-night .fb-btn {
  color: #141110;
  border-color: #141110;
}
/* 写死的深色硬投影 → 低透明度米白 */
.theme-night .back,
.theme-night .bdesc,
.theme-night .ep,
.theme-night .fb-btn {
  box-shadow: 4rpx 4rpx 0 rgba(240, 234, 223, 0.25);
}
.theme-night .ep-hover {
  box-shadow: 2rpx 2rpx 0 rgba(240, 234, 223, 0.25);
}
</style>
