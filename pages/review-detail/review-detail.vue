<template>
  <view class="page" :class="themeClass" :style="{ paddingTop: statusBar + 'px' }">
    <view class="nav">
      <view class="nav-back" hover-class="pressed" @click="back">
        <text class="back-arrow">‹</text>
      </view>
      <text class="nav-title">影评</text>
      <view class="nav-ph"></view>
    </view>

    <view v-if="meta.title" class="head">
      <text class="htitle">{{ meta.title }}</text>
      <view class="hauthor">
        <view class="hav" :style="{ background: meta.color || '#FF2D7A' }">
          <image v-if="meta.avatar" class="hav-img" :src="meta.avatar" mode="aspectFill" />
          <text v-else class="hav-g">{{ (meta.name || '豆').slice(0, 1) }}</text>
        </view>
        <view class="hinfo">
          <text class="hname">{{ meta.name || '豆瓣网友' }}</text>
          <text class="hsub">{{ meta.stars ? starText(meta.stars) + ' · ' : '' }}{{ meta.time || '' }}</text>
        </view>
        <text v-if="meta.votes" class="hvotes">{{ meta.votes }} 有用</text>
      </view>
    </view>

    <!-- 剧透预警：全文/标题里出现「剧透」字样时置顶提醒 -->
    <view v-if="spoiler" class="spoiler-tip">
      <text class="sp-t">本影评含有剧透，请谨慎阅读</text>
    </view>

    <view class="article">
      <template v-if="parts.length">
        <template v-for="(p, pi) in parts">
          <rich-text v-if="p.type === 'text'" :key="'t' + pi" :nodes="p.html"></rich-text>
          <image
            v-else
            :key="'i' + pi"
            class="art-img"
            :src="p.src"
            mode="widthFix"
            @click="preview(pi)"
          />
        </template>
      </template>
      <view v-else-if="!loading" class="empty">
        <text class="empty-t">全文加载失败，请检查网络</text>
        <view class="retry" hover-class="pressed" @click="load"><text class="retry-t">重新加载</text></view>
      </view>
    </view>

    <view v-if="loading" class="loading">
      <text class="loading-t">加载中…</text>
    </view>
  </view>
</template>

<script>
import { getDoubanReviewFull } from '@/api/movie'

export default {
  data() {
    return {
      statusBar: 0,
      rid: '',
      html: '',
      spoiler: false,
      loading: false,
      meta: {
        title: '',
        name: '',
        avatar: '',
        stars: null,
        time: '',
        votes: 0,
        color: '#FF2D7A'
      }
    }
  },
  onLoad(opt) {
    opt = opt || {}
    this.rid = opt.rid || ''
    this.meta.title = decodeURIComponent(opt.title || '')
    this.meta.name = decodeURIComponent(opt.name || '')
    this.meta.avatar = decodeURIComponent(opt.avatar || '')
    this.meta.stars = opt.stars ? Number(opt.stars) : null
    this.meta.time = decodeURIComponent(opt.time || '')
    this.meta.votes = Number(opt.votes) || 0
    this.meta.color = decodeURIComponent(opt.color || '#FF2D7A')
    this.statusBar = uni.getSystemInfoSync().statusBarHeight || 0
    this.load()
  },
  computed: {
    // 正文拆成 文字段/图片段 交替：rich-text 内部节点不能绑事件，
    // 图片用真实 image 组件渲染才能点击放大
    parts() {
      if (!this.html) return []
      const out = []
      const re = /<img[^>]*src="([^"]*)"[^>]*>/gi
      let last = 0
      let m
      const pushText = (seg) => {
        if (seg && seg.replace(/<[^>]*>/g, '').trim()) out.push({ type: 'text', html: seg })
      }
      while ((m = re.exec(this.html))) {
        pushText(this.html.slice(last, m.index))
        out.push({ type: 'img', src: m[1] })
        last = m.index + m[0].length
      }
      pushText(this.html.slice(last))
      return out
    },
    imgs() {
      return this.parts.filter((p) => p.type === 'img').map((p) => p.src)
    }
  },
  methods: {
    async load() {
      if (this.loading || !this.rid) return
      this.loading = true
      try {
        const html = await getDoubanReviewFull(this.rid)
        this.html = html
        // 从标题或正文中检出「剧透」提示（豆瓣影评惯用词），置顶预警
        this.spoiler = /剧透/.test((this.meta.title || '') + (html || ''))
      } finally {
        this.loading = false
      }
    },
    // 点击正文图片：全屏预览（左右滑动切换所有配图）
    preview(pi) {
      const p = this.parts[pi]
      if (!p || p.type !== 'img') return
      uni.previewImage({ urls: this.imgs, current: p.src })
    },
    starText(n) {
      const s = Math.max(0, Math.min(5, Number(n) || 0))
      return '★'.repeat(s) + '☆'.repeat(5 - s)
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
  padding-bottom: 80rpx;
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
  background: $ink;
  display: flex;
  align-items: center;
  justify-content: center;
}

.back-arrow {
  color: $paper;
  font-size: 40rpx;
  margin-top: -6rpx;
}

.nav-title {
  font-size: 34rpx;
  font-weight: 800;
  color: $ink;
  letter-spacing: 2rpx;
}

.nav-ph {
  width: 64rpx;
}

.head {
  padding: 10rpx 36rpx 0;
}

.htitle {
  display: block;
  font-family: $font-serif;
  font-size: 40rpx;
  font-weight: 900;
  letter-spacing: 1rpx;
  line-height: 1.5;
  color: $ink;
}

.hauthor {
  display: flex;
  align-items: center;
  margin-top: 24rpx;
}

.hav {
  width: 72rpx;
  height: 72rpx;
  border-radius: 50%;
  border: 3rpx solid $ink;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
}

.hav-img {
  width: 100%;
  height: 100%;
}

.hav-g {
  font-size: 30rpx;
  font-weight: 900;
  color: rgba(255, 255, 255, 0.9);
}

.hinfo {
  flex: 1;
  min-width: 0;
  margin-left: 18rpx;
}

.hname {
  display: block;
  font-size: 26rpx;
  font-weight: 800;
  color: $ink;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.hsub {
  display: block;
  margin-top: 4rpx;
  font-size: 22rpx;
  color: #9a9384;
}

.hvotes {
  flex: none;
  font-family: $font-mono;
  font-size: 22rpx;
  font-weight: 800;
  color: #8a8377;
}

/* 剧透预警条：黄底墨字写死，两个主题都清晰 */
.spoiler-tip {
  margin: 24rpx 36rpx 0;
  background: $yellow;
  border: 3rpx solid #141110;
  border-radius: 16rpx;
  box-shadow: 5rpx 5rpx 0 #141110;
  padding: 16rpx 24rpx;
}

.sp-t {
  font-size: 24rpx;
  font-weight: 800;
  color: #141110;
}

.article {
  margin: 30rpx 36rpx 0;
  background: var(--white, #fff);
  border: 3rpx solid $ink;
  border-radius: 22rpx;
  box-shadow: 8rpx 8rpx 0 $ink;
  padding: 36rpx 32rpx;
  font-family: $font-serif;
  font-size: 28rpx;
  line-height: 1.9;
  /* 跟随主题：浅色=墨字，夜间=米白字 */
  color: $ink;
  opacity: 0.88;
}

.art-img {
  width: 100%;
  margin: 24rpx auto;
  border-radius: 14rpx;
  border: 3rpx solid $ink;
}

.empty {
  padding: 60rpx 0;
  text-align: center;
}

.empty-t {
  font-size: 26rpx;
  color: #9a9384;
}

.retry {
  display: inline-flex;
  margin-top: 24rpx;
  background: $ink;
  border-radius: 999rpx;
  padding: 14rpx 44rpx;
}

.retry-t {
  font-size: 24rpx;
  font-weight: 800;
  color: $paper;
}

.loading {
  padding: 60rpx 0;
  text-align: center;
}

.loading-t {
  font-size: 26rpx;
  color: #9a9384;
}

.pressed {
  opacity: 0.85;
}
</style>
