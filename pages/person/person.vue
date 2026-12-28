<template>
  <view class="page" :class="themeClass">
    <view v-if="person" class="back" :style="{ top: statusBar + 10 + 'px' }" @click="back">
      <text class="back-arrow">←</text>
    </view>

    <block v-if="person">
      <!-- 头部：相册首图背景 + 头像 + 姓名 -->
      <view class="hero">
        <image v-if="heroBg" class="hero-bg" :src="heroBg" mode="aspectFill" />
        <view v-if="heroBg" class="hero-shade"></view>
        <view class="halftone"></view>
        <view class="ring"></view>
        <view class="av-wrap">
          <view class="av" :style="{ background: tint }">
            <image v-if="person.avatar" class="av-img" :src="person.avatar" mode="aspectFill" />
            <text v-else class="av-g">{{ person.name.slice(0, 1) }}</text>
          </view>
        </view>
        <text class="mono-tag">PERSON PROFILE / 影人资料</text>
        <text class="name">{{ person.name }}</text>
        <view class="chips">
          <text v-if="person.dept" class="chip chip-dept">{{ person.dept }}</text>
          <text v-if="person.birthday" class="chip">{{ person.birthday }}</text>
          <text v-if="person.place" class="chip">{{ person.place }}</text>
        </view>
      </view>

      <!-- 简介 -->
      <view class="block">
        <view class="bhead">
          <view class="bx magenta"></view>
          <text class="bt">简介</text>
        </view>
        <text class="bio" @click="goBio">{{ shortBio }}</text>
        <view v-if="longBio" class="bio-more" hover-class="pressed" @click="goBio">
          <view class="bio-pill">
            <text class="bio-more-t">查看全部简介 ›</text>
          </view>
        </view>
      </view>

      <!-- 影人相册 -->
      <view v-if="person.photos && person.photos.length" class="block">
        <view class="bhead">
          <view class="bx lilac"></view>
          <text class="bt">影人相册</text>
          <text class="bmore" @click="goPhotos">全部照片 ›</text>
        </view>
        <scroll-view class="album" scroll-x :enable-flex="true">
          <view class="album-inner">
            <view
              v-for="(ph, pi) in person.photos"
              :key="pi"
              class="album-item"
              @click="previewAlbumAt(pi)"
            >
              <image class="album-img" :src="ph" mode="aspectFill" />
            </view>
          </view>
        </scroll-view>
      </view>

      <!-- 代表作（自绘格子，不用组件） -->
      <view v-if="person.works && person.works.length" class="block">
        <view class="bhead">
          <view class="bx cyan"></view>
          <text class="bt">代表作品</text>
          <text v-if="person.worksTotal > person.works.length" class="bmore" @click="goWorks">全部 {{ person.worksTotal }} 部 ›</text>
        </view>
        <view class="works">
          <view
            v-for="(w, i) in person.works"
            :key="(w.id || '') + i"
            class="wk"
            hover-class="wk-hover"
            :hover-stay-time="60"
            @click="openMovie(w)"
          >
            <view class="wk-poster" :style="{ background: w.colors && w.colors[0] || '#7B4DFF' }">
              <image
                v-if="w.poster"
                class="wk-img"
                :src="w.poster"
                mode="aspectFill"
                @error="onPosterErr(w)"
              />
              <text v-else class="wk-g">{{ (w.title || '影').slice(0, 1) }}</text>
              <view v-if="w.rating" class="wk-rate">
                <text class="wk-rate-t">{{ w.rating }}</text>
              </view>
            </view>
            <text class="wk-t">{{ w.title }}</text>
            <text class="wk-y">{{ w.year }}</text>
          </view>
        </view>
      </view>
    </block>

    <!-- 兜底：离线或接口失败 -->
    <view v-else class="fallback">
      <text class="fb-glyph">🎬</text>
      <text class="fb-t">影人资料需要联网获取</text>
      <text class="fb-s">当前为离线演示模式，请连接网络后重试</text>
      <view class="fb-btn" hover-class="pressed" @click="back">返回</view>
    </view>
  </view>
</template>

<script>
import { getPerson } from '@/api/movie'

export default {
  data() {
    return {
      statusBar: 0,
      dbId: '',
      person: null
    }
  },
  computed: {
    // 简介截断：超 110 字只显示前 110 字，点进全文页看完整
    shortBio() {
      const bio = (this.person && this.person.bio) || ''
      if (bio.length > 110) return bio.slice(0, 110) + '……'
      return bio
    },
    longBio() {
      const bio = (this.person && this.person.bio) || ''
      return bio.length > 110
    },
    tint() {
      return ['#FFD400', '#FF2D7A', '#11C8FF', '#7B4DFF', '#7CBF3F'][
        Math.abs(Number(this.person && this.person.id) || 0) % 5
      ]
    },
    // 头部背景：相册第一张（没有则保持纯渐变）
    heroBg() {
      return (this.person && this.person.photos && this.person.photos[0]) || ''
    }
  },
  onLoad(opt) {
    opt = opt || {}
    this.dbId = opt.dbId || ''
    this.statusBar = uni.getSystemInfoSync().statusBarHeight || 0
    this.load(opt.id || '', this.dbId)
  },
  methods: {
    async load(id, dbId) {
      this.person = await getPerson(id, dbId)
    },
    openMovie(m) {
      if (m && m.id) {
        uni.navigateTo({ url: '/pages/detail/detail?id=' + m.id })
      }
    },
    onPosterErr(w) {
      w.poster = ''
    },
    // 相册预览：从当前点击的图开始，可左右滑动
    previewAlbumAt(pi) {
      uni.previewImage({ urls: this.person.photos, current: this.person.photos[pi] })
    },
    previewAlbum() {
      uni.previewImage({ urls: this.person.photos, current: this.person.photos[0] })
    },
    goPhotos() {
      uni.navigateTo({
        url:
          '/pages/person-photos/person-photos?id=' +
          this.person.id +
          '&dbId=' +
          (this.dbId || '') +
          '&name=' +
          encodeURIComponent(this.person.name || '')
      })
    },
    goBio() {
      if (!this.longBio) return
      uni.navigateTo({
        url:
          '/pages/person-bio/person-bio?id=' +
          this.person.id +
          '&name=' +
          encodeURIComponent(this.person.name || '')
      })
    },
    goWorks() {
      uni.navigateTo({
        url:
          '/pages/person-works/person-works?id=' +
          this.person.id +
          '&name=' +
          encodeURIComponent(this.person.name || '') +
          '&total=' +
          (this.person.worksTotal || 0)
      })
    },
    back() {
      if (getCurrentPages().length > 1) {
        uni.navigateBack()
      } else {
        uni.switchTab({ url: '/pages/index/index' })
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.page {
  min-height: 100vh;
  background: $paper;
  padding-bottom: 80rpx;
}

.back {
  position: absolute;
  left: 30rpx;
  z-index: 20;
  width: 72rpx;
  height: 72rpx;
  border-radius: 50%;
  background: $white;
  border: $bd;
  box-shadow: $shadow-sm;
  display: flex;
  align-items: center;
  justify-content: center;
}

.back-arrow {
  font-size: 34rpx;
  font-weight: 900;
  color: $ink;
}

/* 头部 */
.hero {
  position: relative;
  padding: 160rpx 40rpx 44rpx;
  overflow: hidden;
  background: linear-gradient(150deg, #ffd400 0%, #ff2d7a 100%);
}

/* 相册首图背景 + 遮罩（保证姓名和 chips 可读） */
.hero-bg {
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
}

.hero-shade {
  position: absolute;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  background: linear-gradient(180deg, rgba(20, 17, 16, 0.3) 0%, rgba(20, 17, 16, 0.72) 100%);
}

.halftone {
  position: absolute;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  background-image: radial-gradient(rgba(20, 17, 16, 0.55) 1.4px, transparent 1.5px);
  background-size: 8px 8px;
  opacity: 0.16;
}

.ring {
  position: absolute;
  right: -110rpx;
  top: -110rpx;
  width: 340rpx;
  height: 340rpx;
  border-radius: 50%;
  border: 18rpx solid rgba(20, 17, 16, 0.12);
}

.av-wrap {
  position: relative;
  width: 200rpx;
  margin-bottom: 26rpx;
}

.av {
  width: 200rpx;
  height: 200rpx;
  border-radius: 50%;
  border: $bd;
  box-shadow: $shadow;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}

.av-img {
  width: 100%;
  height: 100%;
}

.av-g {
  font-size: 90rpx;
  font-weight: 900;
  color: $ink;
}

.mono-tag {
  position: relative;
  display: inline-block;
  font-family: $font-mono;
  font-size: 18rpx;
  font-weight: 800;
  letter-spacing: 3rpx;
  background: $ink;
  color: $yellow;
  padding: 6rpx 16rpx;
  border-radius: 999rpx;
}

.name {
  position: relative;
  display: block;
  margin-top: 22rpx;
  font-size: 60rpx;
  font-weight: 900;
  letter-spacing: -2rpx;
  color: $ink;
  text-shadow: 5rpx 5rpx 0 rgba(255, 255, 255, 0.85);
}

.chips {
  position: relative;
  margin-top: 20rpx;
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
}

.chip {
  font-size: 21rpx;
  font-weight: 700;
  background: rgba(255, 255, 255, 0.9);
  border: 2rpx solid $ink;
  border-radius: 999rpx;
  padding: 6rpx 18rpx;
}

/* 内容块 */
.block {
  padding: 36rpx 30rpx 0;
}

.bhead {
  display: flex;
  align-items: center;
  gap: 12rpx;
  margin-bottom: 20rpx;
}

.bx {
  width: 16rpx;
  height: 16rpx;
  background: $ink;
  transform: rotate(8deg);
}

.bx.magenta {
  background: $magenta;
}

.bx.cyan {
  background: $cyan;
}

.bx.lilac {
  background: #b9a0ff;
}

.bmore {
  margin-left: auto;
  font-size: 22rpx;
  font-weight: 700;
  color: #8a8377;
}

/* 影人相册 */
.album {
  width: 100%;
  white-space: nowrap;
}

.album-inner {
  display: flex;
}

.album-item {
  width: 300rpx;
  height: 200rpx;
  margin-right: 20rpx;
  flex: none;
  border: 3rpx solid $ink;
  border-radius: 16rpx;
  overflow: hidden;
  box-shadow: 5rpx 5rpx 0 rgba(20, 17, 16, 0.8);
}

.album-img {
  width: 100%;
  height: 100%;
}

.bio-more {
  display: block;
  margin-top: 16rpx;
}

.bio-pill {
  display: inline-flex;
  background: #141110;
  border-radius: 999rpx;
  padding: 12rpx 32rpx;
}

.bio-more-t {
  font-size: 22rpx;
  font-weight: 800;
  color: #ffd400;
}

.chip-dept {
  background: $ink;
  color: $yellow;
  border-color: $ink;
}

.bt {
  font-size: 30rpx;
  font-weight: 900;
  letter-spacing: 1rpx;
}

.bio {
  display: block;
  font-family: $font-serif;
  font-size: 26rpx;
  line-height: 1.9;
  color: #3a352d;
}

/* 代表作品网格（自绘） */
.works {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-start;
  padding-top: 0;
}

.wk {
  width: 210rpx;
  margin-right: 24rpx;
  margin-bottom: 28rpx;
}

.wk:nth-child(3n) {
  margin-right: 0;
}

.wk-hover {
  transform: translate(3rpx, 3rpx);
  opacity: 0.88;
}

.wk-poster {
  position: relative;
  height: 300rpx;
  border: $bd;
  border-radius: 20rpx;
  overflow: hidden;
  box-shadow: $shadow-sm;
  display: flex;
  align-items: center;
  justify-content: center;
}

.wk-img {
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
}

.wk-g {
  font-size: 84rpx;
  font-weight: 900;
  color: rgba(255, 255, 255, 0.92);
  -webkit-text-stroke: 2px #141110;
}

.wk-rate {
  position: absolute;
  top: 10rpx;
  right: 10rpx;
  background: $yellow;
  border: 3rpx solid $ink;
  border-radius: 10rpx;
  padding: 2rpx 10rpx;
}

.wk-rate-t {
  font-family: $font-mono;
  font-size: 19rpx;
  font-weight: 800;
  color: $ink;
}

.wk-t {
  display: block;
  margin-top: 12rpx;
  font-size: 24rpx;
  font-weight: 800;
  color: $ink;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.wk-y {
  display: block;
  margin-top: 4rpx;
  font-size: 19rpx;
  font-family: $font-mono;
  color: #8a8377;
}

/* 兜底 */
.fallback {
  padding: 220rpx 60rpx 0;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.fb-glyph {
  font-size: 90rpx;
}

.fb-t {
  margin-top: 30rpx;
  font-size: 30rpx;
  font-weight: 900;
}

.fb-s {
  margin-top: 14rpx;
  font-size: 22rpx;
  color: #8a8377;
}

.fb-btn {
  margin-top: 50rpx;
  padding: 18rpx 70rpx;
  background: $ink;
  color: $yellow;
  font-size: 26rpx;
  font-weight: 900;
  border-radius: 999rpx;
  box-shadow: 6rpx 6rpx 0 $magenta;
}

.pressed {
  transform: translate(4rpx, 4rpx);
  opacity: 0.9;
}

/* 午夜场：反色标签 / 按钮换成深底 + 米白描边 */
.theme-night .mono-tag,
.theme-night .chip-dept,
.theme-night .fb-btn {
  background: $paper;
  color: $yellow;
  box-shadow: inset 0 0 0 2rpx $ink;
}

/* 午夜场补充：写死的浅色底 / 深灰字 / 深色投影，按病根逐条翻 */
.theme-night .hero {
  border-color: rgba(240, 234, 223, 0.12);
}
.theme-night .name {
  text-shadow: none;
}
/* 白底 chip 夜间深底，文字继承米白 */
.theme-night .chip {
  background: rgba(24, 21, 15, 0.9);
}
.theme-night .album-item {
  box-shadow: 5rpx 5rpx 0 rgba(240, 234, 223, 0.25);
}
/* 简介展开 pill 跟随既有深底方案 */
.theme-night .bio-pill {
  background: $paper;
  box-shadow: inset 0 0 0 2rpx $ink;
}
/* 简介正文：写死的深灰 → 米白系 */
.theme-night .bio {
  color: #cfc7b8;
}
/* 代表作品评分贴：黄底 + $ink（夜间米白）→ 锁墨 */
.theme-night .wk-rate {
  border-color: #141110;
}
.theme-night .wk-rate-t {
  color: #141110;
}
</style>
