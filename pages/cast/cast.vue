<template>
  <view class="page" :class="themeClass" :style="{ paddingTop: statusBar + 'px' }">
    <view class="nav">
      <view class="nav-back" hover-class="pressed" @click="back">
        <text class="back-arrow">‹</text>
      </view>
      <text class="nav-title">{{ title || '演职员' }}</text>
      <view class="nav-ph"></view>
    </view>
    <view class="sub">
      <text class="sub-t">全部演职员</text>
      <text v-if="total" class="sub-n">{{ total }} 人</text>
    </view>

    <view v-if="loading" class="loading">
      <text class="loading-t">加载中…</text>
    </view>

    <template v-else>
      <!-- 分组统一循环：导演 → 演员 → 其他剧组（豆瓣顺序） -->
      <view v-for="g in sections" :key="g.key" class="sec">
        <view class="sec-head">
          <text class="sec-t">{{ g.label }} {{ g.en }}</text>
          <text class="sec-n">{{ g.list.length }} 人</text>
        </view>
        <view
          v-for="(m, i) in g.list"
          :key="g.key + '-' + m.pid + '-' + i"
          class="row"
          hover-class="row-hover"
          :hover-stay-time="60"
          @click="goPerson(m)"
        >
          <view class="pav" :style="{ background: m.color }">
            <image v-if="m.avatar" class="pimg" :src="m.avatar" mode="aspectFill" />
            <text v-else class="pglyph">{{ m.glyph }}</text>
          </view>
          <view class="rbody">
            <view class="nameline">
              <text class="rname">{{ m.name }}</text>
              <text v-if="m.en" class="ren">{{ m.en }}</text>
            </view>
            <text class="rrole">{{ g.isCast ? (m.char ? '演员 (饰 ' + m.char + ')' : '演员') : m.job }}</text>
            <text v-if="m.works && m.works.length" class="rworks">代表作： {{ m.works.join(' / ') }}</text>
          </view>
        </view>
      </view>

      <view v-if="!sections.length" class="empty">
        <text class="empty-t">暂无演职员信息</text>
      </view>
      <view v-else class="end">
        <text class="end-t">— 到底了 —</text>
      </view>
    </template>
  </view>
</template>

<script>
import { getMovieCredits } from '@/api/movie'

export default {
  data() {
    return {
      statusBar: 0,
      movieId: '',
      dbId: '',
      title: '',
      cast: [],
      crewGroups: [],
      total: 0,
      loading: false
    }
  },
  onLoad(opt) {
    opt = opt || {}
    this.movieId = opt.id || ''
    this.dbId = opt.dbId || ''
    this.title = decodeURIComponent(opt.title || '')
    this.statusBar = uni.getSystemInfoSync().statusBarHeight || 0
    this.load()
  },
  computed: {
    // 展示顺序：导演 → 演员 → 其余剧组分组（豆瓣顺序）
    sections() {
      const s = []
      const dg = this.crewGroups.find((g) => g.key === 'directing')
      if (dg) s.push(dg)
      if (this.cast.length) {
        s.push({ key: 'cast', label: '演员', en: 'Cast', list: this.cast, isCast: true })
      }
      this.crewGroups
        .filter((g) => g.key !== 'directing')
        .forEach((g) => s.push(g))
      return s
    }
  },
  methods: {
    async load() {
      if (this.loading || !this.movieId) return
      this.loading = true
      try {
        const r = await getMovieCredits(this.movieId)
        this.cast = r.cast
        this.crewGroups = r.crewGroups
        this.total = r.total
      } finally {
        this.loading = false
      }
    },
    // 进影人页：带豆瓣条目 id，影人页可用它匹配豆瓣影人拿生活照
    goPerson(c) {
      if (!c || !c.pid) return
      uni.navigateTo({
        url: '/pages/person/person?id=' + c.pid + '&dbId=' + this.dbId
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
  background: var(--ink, #141110);
  display: flex;
  align-items: center;
  justify-content: center;
}

.back-arrow {
  color: var(--paper, #FBF8F0);
  font-size: 40rpx;
  margin-top: -6rpx;
}

.nav-title {
  font-size: 34rpx;
  font-weight: 800;
  color: var(--ink, #141110);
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
  color: var(--ink, #141110);
}

/* 分区块：豆瓣式「中文 English」表头 + 虚线分隔 */
.sec {
  margin-top: 30rpx;
  padding-top: 24rpx;
  border-top: 4rpx dotted rgba(154, 147, 132, 0.6);
}

.sec:first-of-type {
  border-top: none;
}

.sec-head {
  display: flex;
  align-items: baseline;
  padding: 0 36rpx 18rpx;
}

.sec-t {
  font-size: 30rpx;
  font-weight: 900;
  color: var(--ink, #141110);
}

.sec-n {
  margin-left: auto;
  font-size: 20rpx;
  font-weight: 700;
  color: #9a9384;
}

/* 人物行：左矩形头像 + 右三行文字 */
.row {
  display: flex;
  align-items: center;
  padding: 16rpx 36rpx;
}

.row-hover {
  background: rgba(154, 147, 132, 0.12);
}

.pav {
  width: 120rpx;
  height: 156rpx;
  border-radius: 12rpx;
  border: 3rpx solid var(--ink, #141110);
  overflow: hidden;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
}

.pimg {
  width: 100%;
  height: 100%;
}

.pglyph {
  font-size: 40rpx;
  font-weight: 900;
  color: var(--paper, #FBF8F0);
}

.rbody {
  flex: 1;
  min-width: 0;
  margin-left: 24rpx;
  display: flex;
  flex-direction: column;
}

.nameline {
  display: flex;
  align-items: baseline;
}

.rname {
  font-size: 28rpx;
  font-weight: 800;
  color: var(--ink, #141110);
  max-width: 400rpx;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ren {
  margin-left: 12rpx;
  font-size: 20rpx;
  color: #9a9384;
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.rrole {
  margin-top: 6rpx;
  font-size: 22rpx;
  color: #9a9384;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.rworks {
  margin-top: 4rpx;
  font-size: 22rpx;
  color: #9a9384;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.loading,
.empty {
  padding: 80rpx 0;
  text-align: center;
}

.loading-t,
.empty-t {
  font-size: 24rpx;
  color: #9a9384;
}

.end {
  padding: 40rpx 0 0;
  text-align: center;
}

.end-t {
  font-size: 24rpx;
  color: #9a9384;
}
</style>
