<template>
  <view class="page" :class="themeClass" :style="{ paddingTop: statusBar + 'px' }">
    <view class="nav">
      <view class="back" hover-class="pressed" @click="goBack">
        <text class="back-arrow">‹</text>
      </view>
      <view class="nav-title">
        <text class="nav-t">{{ title }}</text>
        <text class="nav-badge">豆瓣短评</text>
      </view>
    </view>

    <view class="head-card">
      <view class="hc-l">
        <text class="hc-num">{{ totalText }}</text>
        <text class="hc-sub">条短评</text>
      </view>
      <view class="hc-r">
        <text class="hc-loaded">本页 {{ pool.length }} 条</text>
        <text class="hc-src">数据源：豆瓣</text>
      </view>
    </view>

    <view class="filter-bar">
      <view class="seg">
        <view
          class="seg-item"
          :class="{ on: mode === 'hot' }"
          hover-class="pressed"
          @click="setMode('hot')"
        >
          <text class="seg-t">热门</text>
        </view>
        <view
          class="seg-item"
          :class="{ on: mode === 'new' }"
          hover-class="pressed"
          @click="setMode('new')"
        >
          <text class="seg-t">最新</text>
        </view>
      </view>
      <scroll-view class="stars" scroll-x show-scrollbar="false">
        <view class="stars-row">
          <view
            v-for="s in starOptions"
            :key="s.v"
            class="chip"
            :class="{ on: star === s.v, 'chip-gold': s.v === 5, 'chip-ink': s.v !== 5 && s.v !== 0 }"
            hover-class="pressed"
            @click="setStar(s.v)"
          >
            <text class="chip-t">{{ s.label }}</text>
            <text v-if="s.c" class="chip-n">{{ s.c }}</text>
          </view>
        </view>
      </scroll-view>
    </view>

    <view v-if="filtered.length" class="cmts">
      <view v-for="(r, i) in filtered" :key="r.name + r.time + i" class="cmt">
        <view class="c-av" :style="{ background: r.color }">
          <image
            v-if="r.avatar"
            class="c-av-img"
            :src="r.avatar"
            mode="aspectFill"
            @error="onAvErr(r)"
          />
          <text v-else class="c-init">{{ r.initial }}</text>
        </view>
        <view class="c-body">
          <view class="c-top">
            <text class="c-name">{{ r.name }}</text>
            <text v-if="r.stars" class="c-stars">{{ starText(r.stars) }}</text>
            <text class="c-time">{{ r.time }}</text>
          </view>
          <text class="c-text">{{ r.text }}</text>
          <view class="c-foot">
            <view class="c-votes">
              <text class="c-votes-t">👍 {{ r.votes }} 有用</text>
            </view>
          </view>
        </view>
      </view>
    </view>

    <view v-if="loading" class="state">
      <text class="state-t">加载中…</text>
    </view>
    <view v-else-if="!filtered.length && tried" class="state">
      <text class="state-t">{{ star ? '这个星级下没有短评，换个筛选试试' : '没有找到短评，看看别的电影吧' }}</text>
    </view>

    <!-- 分页 -->
    <view v-if="totalPages > 1" class="pager">
      <view class="pg" :class="{ off: page <= 1 }" hover-class="pg-hover" @click="goPage(page - 1)">
        <text class="pg-t">‹ 上一页</text>
      </view>
      <text class="pg-n">{{ page }} / {{ totalPages }}</text>
      <view
        class="pg"
        :class="{ off: page >= totalPages }"
        hover-class="pg-hover"
        @click="goPage(page + 1)"
      >
        <text class="pg-t">下一页 ›</text>
      </view>
    </view>
  </view>
</template>

<script>
import { fetchDoubanComments } from '@/api/movie'

const PAGE = 20
const MAX_PAGES = 15

export default {
  data() {
    return {
      statusBar: 0,
      title: '',
      dbId: '',
      pool: [],
      total: 0,
      page: 1,
      mode: 'hot',
      star: 0,
      loading: false,
      tried: false
    }
  },
  computed: {
    totalText() {
      return this.total ? this.total.toLocaleString() : ''
    },
    totalPages() {
      const byTotal = Math.ceil((this.total || 0) / PAGE) || 1
      return Math.min(byTotal, MAX_PAGES)
    },
    filtered() {
      const base = this.star
        ? this.pool.filter((r) => r.stars === this.star)
        : this.pool.slice()
      if (this.mode === 'hot') {
        base.sort((a, b) => (b.votes || 0) - (a.votes || 0))
      } else {
        base.sort((a, b) => (b.ts || '').localeCompare(a.ts || ''))
      }
      return base
    },
    starOptions() {
      const opts = [{ v: 0, label: '全部', c: this.pool.length }]
      for (let v = 5; v >= 1; v--) {
        const c = this.pool.filter((r) => r.stars === v).length
        opts.push({ v, label: v + '★', c })
      }
      return opts
    }
  },
  onLoad(opt) {
    this.title = decodeURIComponent(opt.title || '')
    this.dbId = opt.dbId || ''
    this.statusBar = uni.getSystemInfoSync().statusBarHeight || 0
    this.loadPage(1)
  },
  methods: {
    // 按页拉取：每页 20 条，星级/排序在当前页内生效
    async loadPage(page) {
      if (this.loading || page < 1) return
      if (page > this.totalPages && this.total) return
      this.loading = true
      try {
        const db = await fetchDoubanComments(this.title, {
          start: (page - 1) * PAGE,
          count: PAGE,
          dbId: this.dbId
        })
        if (db.dbId) this.dbId = db.dbId
        if (db.total) this.total = db.total
        this.pool = db.list || []
        this.page = page
        this.tried = true
      } finally {
        this.loading = false
      }
    },
    goPage(page) {
      if (page < 1) return
      if (this.total && page > this.totalPages) return
      this.loadPage(page)
      uni.pageScrollTo({ scrollTop: 0, duration: 200 })
    },
    setMode(m) {
      this.mode = m
    },
    setStar(v) {
      this.star = v
    },
    starText(n) {
      const s = Math.max(0, Math.min(5, Number(n) || 0))
      return '★'.repeat(s) + '☆'.repeat(5 - s)
    },
    onAvErr(r) {
      r.avatar = ''
    },
    goBack() {
      uni.navigateBack({
        fail: () => uni.switchTab({ url: '/pages/index/index' })
      })
    }
  }
}
</script>

<style lang="scss" scoped>
.page {
  min-height: 100vh;
  background: $paper;
  padding-bottom: 60rpx;
}

.nav {
  display: flex;
  align-items: center;
  gap: 16rpx;
  padding: 16rpx 24rpx;
}

.back {
  width: 64rpx;
  height: 64rpx;
  border: 4rpx solid $ink;
  border-radius: 20rpx;
  background: $white;
  box-shadow: 6rpx 6rpx 0 $ink;
  display: flex;
  align-items: center;
  justify-content: center;
}

.back-arrow {
  font-size: 40rpx;
  font-weight: 900;
  line-height: 1;
  color: $ink;
}

.nav-title {
  display: flex;
  align-items: center;
  gap: 12rpx;
  min-width: 0;
}

.nav-t {
  font-size: 34rpx;
  font-weight: 900;
  letter-spacing: -1rpx;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 420rpx;
}

.nav-badge {
  flex: none;
  font-size: 18rpx;
  font-weight: 800;
  background: $ink;
  color: $yellow;
  padding: 4rpx 12rpx;
  border-radius: 8rpx;
  transform: rotate(-3deg);
}

.head-card {
  margin: 10rpx 24rpx 0;
  border: 4rpx solid $ink;
  border-radius: 24rpx;
  background: $yellow;
  box-shadow: 8rpx 8rpx 0 $ink;
  padding: 22rpx 26rpx;
  display: flex;
  align-items: center;
}

.hc-l {
  flex: 1;
  display: flex;
  align-items: baseline;
  gap: 8rpx;
}

.hc-num {
  font-size: 44rpx;
  font-weight: 900;
  letter-spacing: -2rpx;
}

.hc-sub {
  font-size: 20rpx;
  font-weight: 700;
}

.hc-r {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 6rpx;
}

.hc-loaded {
  font-size: 20rpx;
  font-weight: 800;
  background: $white;
  border: 3rpx solid $ink;
  border-radius: 999rpx;
  padding: 2rpx 14rpx;
}

.hc-src {
  font-size: 18rpx;
  font-weight: 700;
  color: #6b5f22;
}

.filter-bar {
  position: sticky;
  top: 0;
  z-index: 5;
  background: $paper;
  padding: 20rpx 24rpx 8rpx;
  border-bottom: 4rpx solid $ink;
}

.seg {
  display: flex;
  gap: 0;
  border: 4rpx solid $ink;
  border-radius: 999rpx;
  background: $white;
  overflow: hidden;
  width: 340rpx;
}

.seg-item {
  flex: 1;
  display: flex;
  justify-content: center;
  padding: 12rpx 0;
}

.seg-item.on {
  background: $ink;
}

.seg-t {
  font-size: 24rpx;
  font-weight: 900;
}

.seg-item.on .seg-t {
  color: $yellow;
}

.stars {
  margin-top: 16rpx;
  white-space: nowrap;
}

.stars-row {
  display: inline-flex;
  gap: 12rpx;
  padding-bottom: 8rpx;
}

.chip {
  display: inline-flex;
  align-items: center;
  gap: 6rpx;
  border: 3rpx solid $ink;
  border-radius: 999rpx;
  background: $white;
  padding: 8rpx 22rpx;
}

.chip.on {
  background: $ink;
  .chip-t,
  .chip-n {
    color: $yellow;
  }
}

.chip-gold {
  background: $yellow;
}

.chip-ink {
  background: #efeadd;
}

.chip-t {
  font-size: 22rpx;
  font-weight: 800;
}

.chip-n {
  font-size: 18rpx;
  font-weight: 700;
  color: #9a9384;
}

.cmts {
  padding: 24rpx 24rpx 0;
  display: flex;
  flex-direction: column;
  gap: 20rpx;
}

.cmt {
  display: flex;
  gap: 18rpx;
  border: 4rpx solid $ink;
  border-radius: 20rpx;
  background: $white;
  box-shadow: 6rpx 6rpx 0 $ink;
  padding: 24rpx;
}

.c-av {
  flex: none;
  width: 72rpx;
  height: 72rpx;
  border-radius: 50%;
  border: 4rpx solid $ink;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.c-av-img {
  width: 100%;
  height: 100%;
}

.c-init {
  font-size: 26rpx;
  font-weight: 900;
  color: #fff;
}

.c-body {
  flex: 1;
  min-width: 0;
}

.c-top {
  display: flex;
  align-items: center;
  gap: 12rpx;
}

.c-name {
  font-size: 26rpx;
  font-weight: 800;
  max-width: 220rpx;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.c-stars {
  font-size: 20rpx;
  color: #ff9d00;
  letter-spacing: 1rpx;
}

.c-time {
  margin-left: auto;
  font-size: 20rpx;
  color: #9a9384;
  font-weight: 600;
}

.c-text {
  display: block;
  margin-top: 12rpx;
  font-size: 26rpx;
  line-height: 1.7;
  color: #333;
  word-break: break-all;
}

.c-foot {
  margin-top: 14rpx;
  display: flex;
}

.c-votes {
  display: inline-flex;
}

.c-votes-t {
  font-size: 18rpx;
  font-weight: 800;
  color: $ink;
  background: $paper;
  border: 2rpx solid $ink;
  border-radius: 999rpx;
  padding: 4rpx 16rpx;
}

.state {
  padding: 40rpx 0;
  display: flex;
  justify-content: center;
}

.state-t {
  font-size: 22rpx;
  font-weight: 700;
  color: #9a9384;
}

/* 分页 */
.pager {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 24rpx 24rpx 10rpx;
}

.pg {
  padding: 12rpx 26rpx;
  border: $bd;
  border-radius: 99rpx;
  background: $white;
  box-shadow: $shadow-xs;
}

.pg-hover {
  background: $yellow;
}

.pg.off {
  opacity: 0.3;
}

.pg-t {
  font-size: 22rpx;
  font-weight: 900;
  color: $ink;
}

.pg-n {
  font-family: $font-mono;
  font-size: 22rpx;
  font-weight: 700;
  color: #9a9384;
}

.pressed {
  opacity: 0.75;
}

/* 午夜场：反色标签换成深底 + 米白描边，黄字依旧可读 */
.theme-night .nav-badge,
.theme-night .chip.on {
  background: $paper;
  box-shadow: inset 0 0 0 2rpx $ink;
}

/* 午夜场补充（$ink 夜间翻米白引发的连锁）：
   黄底汇总卡锁墨字墨描边；分段/筛选选中态锁深底防米白底米白字；
   金色 chip 未选中锁墨字；短评正文写死的 #333 换浅字 */
.theme-night .head-card {
  border-color: #141110;
  box-shadow: 8rpx 8rpx 0 #141110;
}
.theme-night .head-card .hc-num,
.theme-night .head-card .hc-sub {
  color: #141110;
}
.theme-night .seg-item.on {
  background: #141110;
}
.theme-night .chip-gold {
  color: #141110;
  border-color: #141110;
}
.theme-night .chip-ink {
  background: #2a2620;
}
.theme-night .c-text {
  color: #e5dfd2;
}
.theme-night .pg-hover .pg-t {
  color: #141110;
}
</style>
