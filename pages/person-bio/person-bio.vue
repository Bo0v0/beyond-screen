<template>
  <view class="page" :class="themeClass" :style="{ paddingTop: statusBar + 'px' }">
    <view class="nav">
      <view class="nav-back" hover-class="pressed" @click="back">
        <text class="back-arrow">‹</text>
      </view>
      <text class="nav-title">{{ name || '影人简介' }}</text>
      <view class="nav-ph"></view>
    </view>
    <view class="sub">
      <text class="sub-t">完整简介</text>
      <text v-if="chars" class="sub-n">{{ chars }} 字</text>
    </view>

    <view v-if="bio" class="card">
      <text class="bio">{{ bio }}</text>
    </view>

    <view v-else-if="!loading" class="empty">
      <text class="empty-t">简介加载失败</text>
      <view class="retry" hover-class="pressed" @click="load">
        <text class="retry-t">重新加载</text>
      </view>
    </view>

    <view v-if="loading" class="loading">
      <text class="loading-t">加载中…</text>
    </view>
  </view>
</template>

<script>
import { getPerson } from '@/api/movie'

export default {
  data() {
    return {
      statusBar: 0,
      id: '',
      name: '',
      bio: '',
      loading: false
    }
  },
  computed: {
    chars() {
      return this.bio ? this.bio.length : 0
    }
  },
  onLoad(opt) {
    opt = opt || {}
    this.id = opt.id || ''
    this.name = decodeURIComponent(opt.name || '')
    this.statusBar = uni.getSystemInfoSync().statusBarHeight || 0
    this.load()
  },
  methods: {
    async load() {
      if (this.loading || !this.id) return
      this.loading = true
      try {
        const p = await getPerson(this.id)
        this.bio = (p && p.bio) || ''
      } finally {
        this.loading = false
      }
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
  background: var(--paper, #FBF8F0);
  padding-bottom: 60rpx;
}

.nav {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 88rpx;
  padding: 0 30rpx;
}

.nav-back {
  width: 64rpx;
  height: 64rpx;
  border-radius: 50%;
  background: #141110;
  display: flex;
  align-items: center;
  justify-content: center;
}

.back-arrow {
  color: #fbf8f0;
  font-size: 40rpx;
  margin-top: -6rpx;
}

.nav-title {
  font-size: 34rpx;
  font-weight: 800;
  color: #141110;
  letter-spacing: 2rpx;
  max-width: 460rpx;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.nav-ph {
  width: 64rpx;
}

.sub {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6rpx 36rpx 0;
}

.sub-t {
  font-size: 22rpx;
  color: #9a9384;
}

.sub-n {
  font-size: 22rpx;
  font-weight: 700;
  color: #6b6455;
}

.card {
  margin: 24rpx 36rpx 0;
  background: #fffdf8;
  border: 3rpx solid #141110;
  border-radius: 20rpx;
  box-shadow: 6rpx 6rpx 0 rgba(20, 17, 16, 0.7);
  padding: 36rpx 34rpx;
}

.bio {
  display: block;
  font-family: $font-serif;
  font-size: 27rpx;
  line-height: 1.9;
  color: #3b352c;
  text-align: justify;
}

.empty,
.loading {
  padding: 120rpx 0;
  text-align: center;
}

.empty-t,
.loading-t {
  font-size: 26rpx;
  color: #9a9384;
}

.retry {
  display: inline-flex;
  margin-top: 24rpx;
  background: #141110;
  border-radius: 999rpx;
  padding: 14rpx 44rpx;
}

.retry-t {
  font-size: 24rpx;
  font-weight: 800;
  color: #fbf8f0;
}

.pressed {
  opacity: 0.85;
}

/* 午夜场：简介卡是写死的浅色底，翻深卡 + 米白正文，与全局观感一致 */
.theme-night .sub-n {
  color: #b3ab9c;
}
.theme-night .card {
  background: var(--white, #18150f);
  border-color: rgba(240, 234, 223, 0.9);
  box-shadow: 6rpx 6rpx 0 rgba(240, 234, 223, 0.25);
}
.theme-night .bio {
  color: #cfc7b8;
}
</style>
