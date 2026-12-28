<template>
  <view class="page" :class="themeClass">
    <view class="back" :style="{ top: statusBar + 10 + 'px' }" @click="back">
      <text class="back-arrow">←</text>
    </view>

    <block v-if="loaded">
      <view class="head">
        <text class="mono-tag">EPISODE NOTES / 本期简介</text>
        <text class="title">{{ epTitle }}</text>
        <view class="meta">
          <text class="chan">{{ channel }}</text>
          <text class="wc">全文 {{ descLen }} 字</text>
        </view>
      </view>

      <view class="card">
        <text class="body">{{ fullDesc }}</text>
      </view>
    </block>

    <view v-else class="fallback">
      <text class="fb-t">简介加载失败</text>
      <view class="fb-btn" hover-class="pressed" @click="load">重试</view>
    </view>
  </view>
</template>

<script>
import { getPodcastEpisodes } from '@/api/movie'

export default {
  data() {
    return {
      statusBar: 0,
      feedUrl: '',
      idx: -1,
      loaded: false,
      channel: '',
      epTitle: '',
      fullDesc: ''
    }
  },
  computed: {
    descLen() {
      return (this.fullDesc || '').length
    }
  },
  onLoad(opt) {
    this.statusBar = uni.getSystemInfoSync().statusBarHeight || 0
    this.feedUrl = opt && opt.feed ? decodeURIComponent(opt.feed) : ''
    this.idx = opt && opt.idx && !isNaN(Number(opt.idx)) ? Number(opt.idx) : -1
    this.load()
  },
  methods: {
    back() {
      uni.navigateBack()
    },
    async load() {
      const data = await getPodcastEpisodes(this.feedUrl)
      if (!data || this.idx < 0 || this.idx >= data.list.length) {
        uni.showToast({ title: '简介加载失败', icon: 'none' })
        return
      }
      const ep = data.list[this.idx]
      this.channel = data.title
      this.epTitle = ep.title
      this.fullDesc = ep.desc || '本期节目暂无文字简介'
      this.loaded = true
    }
  }
}
</script>

<style lang="scss">
.page {
  min-height: 100vh;
  background: $paper;
  padding-bottom: 80rpx;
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

.head {
  padding: 150rpx 36rpx 0;
}

.mono-tag {
  font-family: $font-mono;
  font-size: 20rpx;
  font-weight: 800;
  color: $magenta;
  letter-spacing: 2rpx;
}

.title {
  display: block;
  margin-top: 16rpx;
  font-size: 42rpx;
  font-weight: 900;
  line-height: 1.4;
  color: $ink;
  letter-spacing: -1rpx;
}

.meta {
  display: flex;
  align-items: center;
  margin-top: 18rpx;
}

.chan {
  font-size: 22rpx;
  font-weight: 900;
  color: $white;
  background: $violet;
  border: 3rpx solid $ink;
  border-radius: 999rpx;
  padding: 6rpx 20rpx;
  transform: rotate(-2deg);
  margin-right: 16rpx;
}

.wc {
  font-family: $font-mono;
  font-size: 19rpx;
  font-weight: 700;
  color: #b3ab9c;
}

.card {
  margin: 30rpx 36rpx 0;
  background: $white;
  border: $bd-thin;
  border-radius: 20rpx;
  padding: 34rpx 30rpx;
  box-shadow: 6rpx 6rpx 0 rgba(20, 17, 16, 0.85);
}

.body {
  display: block;
  font-size: 25rpx;
  font-weight: 600;
  line-height: 1.85;
  color: #3d382e;
  word-break: break-all;
}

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
/* 频道胶囊：$white 字夜间翻成深卡色，亮紫底上发糊 → 锁墨字（描边保持米白勾轮廓） */
.theme-night .chan {
  color: #141110;
}
/* 阅读页正文：写死的深墨色在深卡上隐身 → 米白系，保证长文阅读对比 */
.theme-night .body {
  color: #e5dfd2;
}
/* 兜底按钮：黄底 $ink 字/描边夜间翻米白 → 锁墨 */
.theme-night .fb-btn {
  color: #141110;
  border-color: #141110;
}
/* 写死的深色硬投影 → 低透明度米白 */
.theme-night .back,
.theme-night .fb-btn {
  box-shadow: 4rpx 4rpx 0 rgba(240, 234, 223, 0.25);
}
.theme-night .card {
  box-shadow: 6rpx 6rpx 0 rgba(240, 234, 223, 0.25);
}
</style>
