<template>
  <view class="page" :class="themeClass" :style="{ paddingTop: statusBar + 'px' }">
    <view class="nav">
      <view class="nav-back" hover-class="pressed" @click="back">
        <text class="back-arrow">‹</text>
      </view>
      <text class="nav-title">豆瓣长评</text>
      <view class="nav-ph"></view>
    </view>
    <view class="sub">
      <text class="sub-t">{{ title }}</text>
      <text v-if="total" class="sub-n">共 {{ total }} 篇</text>
    </view>

    <view v-if="list.length" class="feed">
      <view
        v-for="(r, i) in list"
        :key="r.id || i"
        class="item"
        hover-class="item-hover"
        :hover-stay-time="60"
        @click="goFull(r)"
      >
        <view class="head">
          <view class="av" :style="{ background: r.color }">
            <image
              v-if="r.avatar"
              class="av-img"
              :src="r.avatar"
              mode="aspectFill"
              @error="onAvErr(i)"
            />
            <text v-else class="av-g">{{ r.initial }}</text>
          </view>
          <view class="meta">
            <text class="name">{{ r.name }}</text>
            <view class="row2">
              <text v-if="r.stars" class="stars">{{ starText(r.stars) }}</text>
              <text class="time">{{ r.time }}</text>
            </view>
          </view>
          <view v-if="r.votes" class="votes">
            <text class="votes-n">{{ r.votes }}</text>
            <text class="votes-k">有用</text>
          </view>
        </view>
        <text class="rtitle">{{ r.title }}</text>
        <image
          v-if="r.cover"
          class="rcover"
          :src="r.cover"
          mode="aspectFill"
          @error="onCoverErr(i)"
        />
        <text class="rtext">{{ r.text }}</text>
        <view class="divider"></view>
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

    <view v-else-if="!loading" class="empty">
      <text class="empty-t">还没有长评</text>
    </view>

    <view v-if="loading" class="loading">
      <text class="loading-t">加载中…</text>
    </view>
  </view>
</template>

<script>
import { fetchDoubanLongComments } from '@/api/movie'

const COUNT = 10

export default {
  data() {
    return {
      statusBar: 0,
      title: '',
      dbId: '',
      list: [],
      page: 1,
      total: 0,
      loading: false
    }
  },
  computed: {
    totalPages() {
      return this.total ? Math.ceil(this.total / COUNT) : 1
    }
  },
  onLoad(opt) {
    this.title = decodeURIComponent((opt && opt.title) || '')
    this.dbId = (opt && opt.dbId) || ''
    this.statusBar = uni.getSystemInfoSync().statusBarHeight || 0
    this.loadPage(1)
  },
  methods: {
    // 按页拉取：豆瓣接口用 start/count 翻页
    async loadPage(page) {
      if (this.loading || page < 1) return
      if (this.total && page > this.totalPages) return
      this.loading = true
      try {
        const d = await fetchDoubanLongComments(this.title, {
          start: (page - 1) * COUNT,
          count: COUNT,
          dbId: this.dbId
        })
        if (d.dbId) this.dbId = d.dbId
        this.total = d.total
        this.list = d.list || []
        this.page = page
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
    starText(n) {
      const s = Math.max(0, Math.min(5, Number(n) || 0))
      return '★'.repeat(s) + '☆'.repeat(5 - s)
    },
    onAvErr(i) {
      const r = this.list[i]
      if (r) r.avatar = ''
    },
    // 查看影评全文
    goFull(r) {
      if (!r || !r.id) {
        uni.showToast({ title: '该影评暂不支持查看全文', icon: 'none' })
        return
      }
      uni.navigateTo({
        url:
          '/pages/review-detail/review-detail?rid=' +
          r.id +
          '&title=' +
          encodeURIComponent(r.title || '') +
          '&name=' +
          encodeURIComponent(r.name || '') +
          '&avatar=' +
          encodeURIComponent(r.avatar || '') +
          '&stars=' +
          (r.stars || '') +
          '&time=' +
          encodeURIComponent(r.time || '') +
          '&votes=' +
          (r.votes || 0) +
          '&color=' +
          encodeURIComponent(r.color || '#FF2D7A')
      })
    },
    onCoverErr(i) {
      const r = this.list[i]
      if (r) r.cover = ''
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

.sub {
  padding: 0 30rpx 10rpx;
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}

.sub-t {
  font-size: 30rpx;
  font-weight: 800;
  color: $ink;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex: 1;
}

.sub-n {
  font-size: 22rpx;
  color: #9a9384;
  margin-left: 16rpx;
}

.feed {
  padding: 10rpx 30rpx 0;
}

.item {
  padding: 26rpx 0;
}

.item-hover {
  opacity: 0.9;
}

.head {
  display: flex;
  align-items: center;
}

.av {
  width: 72rpx;
  height: 72rpx;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  flex-shrink: 0;
}

.av-img {
  width: 100%;
  height: 100%;
}

.av-g {
  color: #fff;
  font-size: 30rpx;
  font-weight: 800;
}

.meta {
  flex: 1;
  margin-left: 18rpx;
  overflow: hidden;
}

.name {
  font-size: 28rpx;
  font-weight: 700;
  color: $ink;
}

.row2 {
  display: flex;
  align-items: center;
  margin-top: 4rpx;
}

.stars {
  font-size: 22rpx;
  color: #ffb400;
  margin-right: 12rpx;
}

.time {
  font-size: 22rpx;
  color: #9a9384;
}

.votes {
  background: $white;
  border-radius: 14rpx;
  padding: 8rpx 16rpx;
  text-align: center;
}

.votes-n {
  display: block;
  font-size: 24rpx;
  font-weight: 800;
  color: $ink;
}

.votes-k {
  font-size: 18rpx;
  color: #9a9384;
}

.rtitle {
  display: block;
  margin-top: 16rpx;
  font-size: 30rpx;
  font-weight: 800;
  color: $ink;
}

.rcover {
  display: block;
  margin-top: 16rpx;
  width: 100%;
  height: 300rpx;
  border: 3rpx solid $ink;
  border-radius: 14rpx;
}

.rtext {
  display: block;
  margin-top: 10rpx;
  font-size: 26rpx;
  line-height: 1.7;
  /* 跟随主题：浅色=墨字，夜间=米白字 */
  color: $ink;
  opacity: 0.78;
}

.divider {
  margin-top: 26rpx;
  height: 2rpx;
  background: $ink;
  opacity: 0.15;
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

/* 分页 */
.pager {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 30rpx 0 10rpx;
}

.pg {
  padding: 12rpx 26rpx;
  border: 3rpx solid $ink;
  border-radius: 99rpx;
  background: $white;
}

.pg-hover {
  background: $yellow;
}

.pg.off {
  opacity: 0.3;
}

.pg-t {
  font-size: 22rpx;
  font-weight: 800;
  color: $ink;
}

/* 午夜场：黄底 hover 时 $ink 已翻米白，锁回墨字 */
.theme-night .pg-hover .pg-t {
  color: #141110;
}

.pg-n {
  font-family: Menlo, Consolas, monospace;
  font-size: 22rpx;
  font-weight: 700;
  color: #9a9384;
}

.pressed {
  opacity: 0.8;
}
</style>
