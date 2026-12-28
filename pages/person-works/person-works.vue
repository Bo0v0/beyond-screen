<template>
  <view class="page" :class="themeClass" :style="{ paddingTop: statusBar + 'px' }">
    <view class="nav">
      <view class="nav-back" hover-class="pressed" @click="back">
        <text class="back-arrow">‹</text>
      </view>
      <text class="nav-title">{{ name || '全部作品' }}</text>
      <view class="nav-ph"></view>
    </view>
    <view class="sub">
      <text class="sub-t">全部影视作品</text>
      <text v-if="flat.length" class="sub-n">{{ flat.length }} 部</text>
    </view>

    <!-- 筛选：身份 + 排序 -->
    <view class="filters">
      <view class="seg">
        <text
          v-for="t in tabs"
          :key="t.key"
          class="seg-item"
          :class="{ on: tab === t.key }"
          @click="tab = t.key"
        >{{ t.label }}</text>
      </view>
      <view class="seg">
        <text
          v-for="s in sorts"
          :key="s.key"
          class="seg-item"
          :class="{ on: sort === s.key }"
          @click="sort = s.key"
        >{{ s.label }}</text>
      </view>
    </view>

    <view v-if="flat.length" class="works">
      <view
        v-for="w in flat"
        :key="(w.id || '') + w.role"
        class="wk"
        hover-class="wk-hover"
        :hover-stay-time="60"
        @click="openMovie(w)"
      >
        <view class="wk-poster" :style="{ background: w.colors && w.colors[0] || '#7B4DFF' }">
          <image v-if="w.poster" class="wk-img" :src="w.poster" mode="aspectFill" @error="onPosterErr(w)" />
          <text v-else class="wk-g">{{ (w.title || '影').slice(0, 1) }}</text>
          <view v-if="w.rating" class="wk-rate">
            <text class="wk-rate-t">{{ w.rating }}</text>
          </view>
        </view>
        <text class="wk-t">{{ w.title }}</text>
        <text class="wk-y">{{ w.year }}<text v-if="w.role"> · {{ w.role }}</text></text>
      </view>
    </view>

    <view v-else-if="!loading" class="empty">
      <text class="empty-t">作品列表加载失败</text>
      <view class="retry" hover-class="pressed" @click="load"><text class="retry-t">重新加载</text></view>
    </view>

    <view v-if="loading" class="loading">
      <text class="loading-t">加载中…</text>
    </view>
  </view>
</template>

<script>
import { getPersonCredits } from '@/api/movie'

export default {
  data() {
    return {
      statusBar: 0,
      id: '',
      name: '',
      credits: null,
      loading: false,
      tab: 'all',
      sort: 'time',
      tabs: [
        { key: 'all', label: '全部' },
        { key: 'cast', label: '出演' },
        { key: 'crew', label: '制作' }
      ],
      sorts: [
        { key: 'time', label: '时间' },
        { key: 'rating', label: '评分' }
      ]
    }
  },
  computed: {
    // 合并 + 筛选后的扁平列表（全部模式按电影去重，出演优先；标注身份）
    flat() {
      if (!this.credits) return []
      const cast = (this.credits.cast || []).map((m) => ({ ...m, role: '出演' }))
      const crew = (this.credits.crew || []).map((m) => ({ ...m, role: m.job || '制作' }))
      let list
      if (this.tab === 'cast') list = cast
      else if (this.tab === 'crew') list = crew
      else {
        const seen = new Map()
        for (const it of [...cast, ...crew]) {
          if (!it.id) continue
          const prev = seen.get(it.id)
          if (!prev) seen.set(it.id, it)
          else if (it.role !== '出演' && prev.role === '出演') prev.role = it.role
        }
        list = [...seen.values()]
      }
      if (this.sort === 'rating') {
        list = list.slice().sort((a, b) => (b.rating || 0) - (a.rating || 0))
      } else {
        list = list.slice().sort((a, b) =>
          (b.year || '').localeCompare(a.year || '') ||
          (b.rating || 0) - (a.rating || 0)
        )
      }
      return list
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
        this.credits = await getPersonCredits(this.id)
      } finally {
        this.loading = false
      }
    },
    openMovie(m) {
      if (m && m.id) {
        uni.navigateTo({ url: '/pages/detail/detail?id=' + m.id })
      }
    },
    onPosterErr(w) {
      w.poster = ''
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

/* 筛选栏 */
.filters {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18rpx 36rpx 6rpx;
}

.seg {
  display: flex;
  background: #efe9da;
  border: 3rpx solid #141110;
  border-radius: 999rpx;
  overflow: hidden;
}

.seg-item {
  padding: 10rpx 24rpx;
  font-size: 22rpx;
  font-weight: 800;
  color: #6b6455;
}

.seg-item.on {
  background: #141110;
  color: #ffd400;
}

.works {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-start;
  padding: 16rpx 36rpx 0;
}

.wk {
  width: 210rpx;
  margin-right: 21rpx;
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
  border: 3rpx solid #141110;
  border-radius: 20rpx;
  overflow: hidden;
  box-shadow: 5rpx 5rpx 0 rgba(20, 17, 16, 0.55);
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
  background: #ffd400;
  border: 3rpx solid #141110;
  border-radius: 10rpx;
  padding: 2rpx 10rpx;
}

.wk-rate-t {
  font-family: monospace;
  font-size: 19rpx;
  font-weight: 800;
  color: #141110;
}

.wk-t {
  display: block;
  margin-top: 12rpx;
  font-size: 24rpx;
  font-weight: 800;
  color: #141110;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.wk-y {
  display: block;
  margin-top: 4rpx;
  font-size: 19rpx;
  font-family: monospace;
  color: #8a8377;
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

/* 午夜场：作品名/人数、海报描边是写死的深色，翻米白系；
   筛选栏（静态米色底 + 深字）本身可读，不动 */
.theme-night .sub-n {
  color: #b3ab9c;
}
.theme-night .wk-poster {
  border-color: rgba(240, 234, 223, 0.85);
  box-shadow: 5rpx 5rpx 0 rgba(240, 234, 223, 0.25);
}
.theme-night .wk-t {
  color: #f0eadf;
}
</style>
