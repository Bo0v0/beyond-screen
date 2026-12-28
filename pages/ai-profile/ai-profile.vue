<template>
  <view class="page" :class="themeClass">
    <view :style="{ height: statusBar + 'px' }"></view>

    <view class="head">
      <view class="back" hover-class="pressed" @click="back">
        <text class="back-arrow">‹</text>
      </view>
      <text class="head-t">观影画像</text>
      <view class="hold"></view>
    </view>

    <!-- 没有档案：只给一张引导卡 -->
    <view v-if="!store.archive.length" class="card guide">
      <text class="guide-t">先建档，才能生成画像</text>
      <text class="guide-s">在电影详情页把片子标记为想看 / 在看 / 已看，我们就能读出你的口味。</text>
      <view class="guide-btn" hover-class="pressed" @click="goArchive">
        <text class="guide-btn-t">去观影档案</text>
      </view>
    </view>

    <template v-else>
      <!-- 模块一：观影数据（本地统计） -->
      <view class="sec">
        <view class="sec-head">
          <text class="sec-t">观影数据</text>
          <text class="sec-s">{{ stats.total }} 部建档 · 本地统计</text>
        </view>

        <view v-for="c in charts" :key="c.key" class="card chart">
          <text class="chart-cap">{{ c.title }}</text>
          <view v-for="r in c.rows" :key="r.name" class="bar-row">
            <text class="bar-name">{{ r.name }}</text>
            <view class="bar-track">
              <view class="bar-fill" :class="'fill-' + c.fill" :style="{ width: r.pct + '%' }"></view>
            </view>
            <text class="bar-num">{{ r.count }}</text>
          </view>
          <text v-if="!c.rows.length" class="chart-nil">档案里还没有这部分信息</text>
        </view>
      </view>

      <!-- 模块二：AI 影迷画像 -->
      <view class="sec">
        <view class="sec-head">
          <text class="sec-t">影迷画像</text>
          <view class="gen" :class="{ off: generating }" hover-class="pressed" @click="generate">
            <text class="gen-t">{{ genText }}</text>
          </view>
        </view>

        <view class="card rep">
          <template v-if="report">
            <text class="rep-title">{{ report.title || '你的观影人格' }}</text>
            <view v-if="report.tags.length" class="tags">
              <view v-for="(t, i) in report.tags" :key="i" class="tag" :class="'tg-' + (i % 5)">
                <text class="tag-t">{{ t }}</text>
              </view>
            </view>
            <text v-if="report.summary" class="rep-sum">{{ report.summary }}</text>

            <view v-if="report.strengths.length" class="rep-list">
              <view v-for="(s, i) in report.strengths" :key="'s' + i" class="li">
                <view class="li-ic ok"><text class="li-ic-t">✓</text></view>
                <text class="li-t">{{ s }}</text>
              </view>
            </view>
            <view v-if="report.blindspots.length" class="rep-list">
              <view v-for="(s, i) in report.blindspots" :key="'b' + i" class="li">
                <view class="li-ic warn"><text class="li-ic-t">!</text></view>
                <text class="li-t">{{ s }}</text>
              </view>
            </view>

            <view v-if="report.next.length" class="next">
              <text class="next-cap">下一步可以看</text>
              <view
                v-for="(n, i) in report.next"
                :key="'n' + i"
                class="next-item"
                hover-class="pressed"
                @click="openNext(n)"
              >
                <text class="next-t">{{ n.title }}</text>
                <text class="next-r">{{ n.reason }}</text>
              </view>
            </view>

            <text v-if="savedAt" class="rep-time">更新于 {{ fmtTime(savedAt) }}</text>
          </template>
          <template v-else>
            <text class="rep-empty">
              按你的类型、年代与评分习惯，让 AI 写一份口味与观影人格分析。
            </text>
          </template>
        </view>
      </view>

      <!-- 模块三：同看推荐 -->
      <view class="sec">
        <view class="sec-head">
          <text class="sec-t">同看推荐</text>
          <text class="sec-s">和你看过的片子同场加映</text>
        </view>

        <view v-if="simState === 'loading'" class="card sim-tip">
          <text class="sim-tip-t">正在找关联影片…</text>
        </view>
        <view v-else-if="simState === 'fail'" class="card sim-tip">
          <text class="sim-tip-t">关联影片没找到，稍后再来看看</text>
        </view>
        <view v-else-if="!simList.length" class="card sim-tip">
          <text class="sim-tip-t">暂时没有新的关联影片</text>
        </view>
        <view
          v-for="m in simList"
          :key="m.id"
          class="card sim"
          hover-class="pressed"
          @click="openMovie(m)"
        >
          <view class="sim-art" :style="{ background: grad(m) }">
            <image v-if="m.poster" class="sim-img" :src="m.poster" mode="aspectFill" />
            <text v-else class="sim-g">{{ m.glyph || '影' }}</text>
          </view>
          <view class="sim-body">
            <text class="sim-t">{{ m.title }}</text>
            <text class="sim-m">{{ m.year }} · {{ m.rating ? m.rating + ' 分' : '暂无评分' }}</text>
            <text class="sim-r">因为你看过《{{ m.from }}》</text>
          </view>
        </view>
      </view>
    </template>
  </view>
</template>

<script>
import { store, archiveStats } from '@/store'
import { getSimilar, findTmdbByTitle } from '@/api/movie'
import { analyzeTaste } from '@/api/ai'

const DECADES = ['1980前', '1980s', '1990s', '2000s', '2010s', '2020s']

const RATING_BUCKETS = [
  { name: '未评分', test: (r) => !r },
  { name: '6 分以下', test: (r) => r > 0 && r <= 6 },
  { name: '6-7 分', test: (r) => r > 6 && r <= 7 },
  { name: '7-8 分', test: (r) => r > 7 && r <= 8 },
  { name: '8-9 分', test: (r) => r > 8 && r <= 9 },
  { name: '9-10 分', test: (r) => r > 9 }
]

export default {
  data() {
    return {
      statusBar: 0,
      store,
      report: null,
      savedAt: 0,
      generating: false,
      simState: 'loading',
      simList: []
    }
  },
  computed: {
    cacheKey() {
      return 'screen_taste_report_v1_' + store.userId
    },
    genText() {
      if (this.generating) return '生成中…'
      return this.report ? '重新生成' : '生成画像'
    },
    stats() {
      return archiveStats()
    },
    genreBars() {
      const map = {}
      store.archive.forEach((m) => {
        ;(m.genres || []).forEach((g) => {
          map[g] = (map[g] || 0) + 1
        })
      })
      const rows = Object.keys(map)
        .map((name) => ({ name, count: map[name] }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5)
      return this.withPct(rows)
    },
    decadeBars() {
      const map = {}
      store.archive.forEach((m) => {
        const y = Number(m.year)
        if (!y || isNaN(y)) return
        let name = '2020s'
        if (y < 1980) name = '1980前'
        else if (y < 1990) name = '1980s'
        else if (y < 2000) name = '1990s'
        else if (y < 2010) name = '2000s'
        else if (y < 2020) name = '2010s'
        map[name] = (map[name] || 0) + 1
      })
      const rows = DECADES.filter((n) => map[n]).map((name) => ({ name, count: map[name] }))
      return this.withPct(rows)
    },
    ratingBars() {
      const rows = RATING_BUCKETS.map((b) => ({
        name: b.name,
        count: store.archive.filter((m) => b.test(m.myRating || 0)).length
      })).filter((r) => r.count)
      return this.withPct(rows)
    },
    charts() {
      return [
        { key: 'genre', title: '类型偏好 · Top5', rows: this.genreBars, fill: 'a' },
        { key: 'decade', title: '年代分布', rows: this.decadeBars, fill: 'b' },
        { key: 'rating', title: '我的评分分布', rows: this.ratingBars, fill: 'c' }
      ]
    }
  },
  onLoad() {
    this.statusBar = uni.getSystemInfoSync().statusBarHeight || 0
    // 有缓存先展示，避免每次进来都消耗 token
    const cached = uni.getStorageSync(this.cacheKey)
    if (cached && cached.data) {
      this.report = cached.data
      this.savedAt = cached.at || 0
    }
    this.loadSimilar()
  },
  methods: {
    // 条形宽度：按最大值百分比，最少 12% 保证可见
    withPct(rows) {
      const max = rows.reduce((mx, r) => Math.max(mx, r.count), 0) || 1
      return rows.map((r) => ({ ...r, pct: Math.max(12, Math.round((r.count / max) * 100)) }))
    },
    grad(m) {
      const c = m.colors || ['#FF2D7A', '#7B4DFF']
      return `linear-gradient(150deg, ${c[0]} 0%, ${c[1]} 100%)`
    },
    fmtTime(ts) {
      const d = new Date(ts || Date.now())
      const p = (n) => String(n).padStart(2, '0')
      return p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes())
    },
    back() {
      if (getCurrentPages().length > 1) {
        uni.navigateBack()
      } else {
        uni.switchTab({ url: '/pages/mine/mine' })
      }
    },
    goArchive() {
      uni.navigateTo({ url: '/pages/archive/archive' })
    },
    openMovie(m) {
      if (!m || !m.id) return
      uni.navigateTo({ url: '/pages/detail/detail?id=' + m.id })
    },
    // 画像是 AI 生成的，片名先换成 TMDB id 再进详情
    async openNext(n) {
      const t = await findTmdbByTitle(n.title)
      if (t && t.id) uni.navigateTo({ url: '/pages/detail/detail?id=' + t.id })
      else uni.showToast({ title: '暂未找到这部片', icon: 'none' })
    },
    async generate() {
      if (this.generating) return
      this.generating = true
      const profile = {
        total: this.stats.total,
        watched: this.stats.count.watched,
        watching: this.stats.count.watching,
        want: this.stats.count.want,
        genres: this.genreBars.map((g) => ({ name: g.name, count: g.count })),
        decades: this.decadeBars.map((g) => ({ name: g.name, count: g.count })),
        ratings: this.ratingBars.map((g) => ({ name: g.name, count: g.count })),
        recent: store.archive.slice(0, 5).map((m) => m.title)
      }
      try {
        const data = await analyzeTaste(profile)
        this.report = data
        this.savedAt = Date.now()
        uni.setStorageSync(this.cacheKey, { at: this.savedAt, data })
      } catch (e) {
        const msg =
          e && e.status === 429
            ? 'AI 有点忙，稍后再试'
            : (e && e.message) || '画像生成失败'
        uni.showToast({ title: msg, icon: 'none' })
      } finally {
        this.generating = false
      }
    },
    // 同看推荐：已看 / 在看优先，不够用想看补，逐个拿相似片
    async loadSimilar() {
      const seeds = []
      const seedIds = {}
      const push = (m) => {
        if (seeds.length >= 3 || seedIds[String(m.id)]) return
        seedIds[String(m.id)] = 1
        seeds.push(m)
      }
      store.archive.filter((m) => m.status === 'watched' || m.status === 'watching').forEach(push)
      store.archive.filter((m) => m.status === 'want').forEach(push)
      if (!seeds.length) {
        this.simState = 'fail'
        return
      }

      this.simState = 'loading'
      // 任何一部取推荐失败都不影响其他种子
      const settled = await Promise.all(
        seeds.map((s) =>
          getSimilar(s.id).then(
            (list) => ({ seed: s, list: list || [] }),
            () => ({ seed: s, list: [] })
          )
        )
      )

      const inArchive = {}
      store.archive.forEach((m) => {
        inArchive[String(m.id)] = 1
      })
      const seen = {}
      const picked = []
      settled.forEach((r) => {
        r.list.forEach((m) => {
          if (picked.length >= 6 || !m || m.id == null) return
          const k = String(m.id)
          if (seen[k] || inArchive[k]) return
          seen[k] = 1
          picked.push({
            id: m.id,
            title: m.title,
            year: m.year,
            rating: m.rating,
            poster: m.poster || '',
            colors: m.colors,
            glyph: m.glyph,
            from: r.seed.title
          })
        })
      })
      this.simList = picked
      this.simState = picked.length ? 'done' : 'fail'
    }
  }
}
</script>

<style lang="scss" scoped>
.page {
  min-height: 100vh;
  padding-bottom: 60rpx;
}

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18rpx 30rpx 0;
}

.back {
  width: 66rpx;
  height: 66rpx;
  border: $bd;
  border-radius: 50%;
  background: $white;
  box-shadow: $shadow-xs;
  display: flex;
  align-items: center;
  justify-content: center;
}

.back-arrow {
  font-size: 42rpx;
  font-weight: 900;
  color: $ink;
  line-height: 1;
  margin-top: -6rpx;
}

.head-t {
  font-size: 32rpx;
  font-weight: 900;
  letter-spacing: 2rpx;
  color: $ink;
}

.hold {
  width: 66rpx;
}

/* 通用白卡 */
.card {
  border: $bd;
  border-radius: 28rpx;
  background: $white;
  box-shadow: $shadow-sm;
}

/* 空态引导 */
.guide {
  margin: 60rpx $pad 0;
  padding: 40rpx 34rpx;
  display: flex;
  flex-direction: column;
}

.guide-t {
  font-size: 34rpx;
  font-weight: 900;
  letter-spacing: 1rpx;
  color: $ink;
}

.guide-s {
  margin-top: 16rpx;
  font-size: 23rpx;
  line-height: 1.7;
  color: $ink;
  opacity: 0.6;
}

.guide-btn {
  margin-top: 30rpx;
  height: 84rpx;
  border: $bd-thin;
  border-radius: 999rpx;
  background: $yellow;
  box-shadow: $shadow-xs;
  display: flex;
  align-items: center;
  justify-content: center;
}

.guide-btn-t {
  font-size: 26rpx;
  font-weight: 900;
  color: $ink;
}

/* 区块 */
.sec {
  margin-top: 40rpx;
}

.sec-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  padding: 0 $pad 16rpx;
}

.sec-t {
  font-size: 30rpx;
  font-weight: 900;
  letter-spacing: 2rpx;
  color: $ink;
}

.sec-s {
  font-size: 19rpx;
  color: $ink;
  opacity: 0.45;
}

/* 模块一：条形图 */
.chart {
  margin: 0 $pad 18rpx;
  padding: 24rpx 26rpx 20rpx;
}

.chart-cap {
  display: block;
  margin-bottom: 16rpx;
  font-family: $font-mono;
  font-size: 19rpx;
  font-weight: 700;
  letter-spacing: 2rpx;
  color: $ink;
  opacity: 0.55;
}

.bar-row {
  display: flex;
  align-items: center;
  margin-bottom: 14rpx;
}

.bar-row:last-child {
  margin-bottom: 0;
}

.bar-name {
  width: 132rpx;
  flex: none;
  font-size: 21rpx;
  font-weight: 700;
  color: $ink;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bar-track {
  flex: 1;
  height: 26rpx;
  margin-right: 14rpx;
  border: 3rpx solid $ink;
  border-radius: 999rpx;
  background: $paper;
  overflow: hidden;
}

.bar-fill {
  height: 100%;
  border-radius: 999rpx;
}

.fill-a {
  background: $magenta;
}

.fill-b {
  background: $cyan;
}

.fill-c {
  background: $violet;
}

.bar-num {
  width: 46rpx;
  flex: none;
  text-align: right;
  font-family: $font-mono;
  font-size: 20rpx;
  font-weight: 800;
  color: $ink;
}

.chart-nil {
  display: block;
  padding: 10rpx 0;
  font-size: 21rpx;
  color: $ink;
  opacity: 0.4;
}

/* 模块二：画像 */
.gen {
  padding: 10rpx 22rpx;
  border: 3rpx solid $ink;
  border-radius: 999rpx;
  background: $mint;
  box-shadow: 4rpx 4rpx 0 $ink;
}

.gen.off {
  background: $paper;
  opacity: 0.5;
}

.gen-t {
  font-size: 20rpx;
  font-weight: 900;
  color: $ink;
}

.rep {
  margin: 0 $pad;
  padding: 30rpx 28rpx;
}

.rep-empty {
  display: block;
  font-size: 23rpx;
  line-height: 1.8;
  color: $ink;
  opacity: 0.55;
}

.rep-title {
  display: block;
  font-size: 42rpx;
  font-weight: 900;
  line-height: 1.3;
  letter-spacing: 1rpx;
  color: $ink;
}

.tags {
  display: flex;
  flex-wrap: wrap;
  margin-top: 18rpx;
}

.tag {
  padding: 8rpx 18rpx;
  margin: 0 12rpx 12rpx 0;
  border: 3rpx solid $ink;
  border-radius: 999rpx;
}

.tg-0 {
  background: $magenta;
}

.tg-1 {
  background: $cyan;
}

.tg-2 {
  background: $yellow;
}

.tg-3 {
  background: $mint;
}

.tg-4 {
  background: $violet;
}

.tag-t {
  font-size: 20rpx;
  font-weight: 900;
  color: $ink;
}

.rep-sum {
  display: block;
  margin-top: 10rpx;
  font-size: 23rpx;
  line-height: 1.9;
  color: $ink;
}

.rep-list {
  margin-top: 18rpx;
  padding-top: 18rpx;
  border-top: 2rpx dashed rgba(20, 17, 16, 0.18);
}

.li {
  display: flex;
  align-items: flex-start;
  margin-bottom: 12rpx;
}

.li:last-child {
  margin-bottom: 0;
}

.li-ic {
  width: 34rpx;
  height: 34rpx;
  flex: none;
  margin: 2rpx 12rpx 0 0;
  border: 3rpx solid $ink;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.li-ic.ok {
  background: $mint;
}

.li-ic.warn {
  background: $yellow;
}

.li-ic-t {
  font-size: 20rpx;
  font-weight: 900;
  line-height: 1;
  color: $ink;
}

.li-t {
  flex: 1;
  font-size: 22rpx;
  line-height: 1.7;
  color: $ink;
}

.next {
  margin-top: 18rpx;
  padding-top: 18rpx;
  border-top: 2rpx dashed rgba(20, 17, 16, 0.18);
}

.next-cap {
  display: block;
  margin-bottom: 12rpx;
  font-family: $font-mono;
  font-size: 18rpx;
  font-weight: 700;
  letter-spacing: 2rpx;
  color: $ink;
  opacity: 0.5;
}

.next-item {
  padding: 16rpx 18rpx;
  margin-bottom: 12rpx;
  border: 3rpx solid $ink;
  border-radius: 16rpx;
  background: $paper;
}

.next-item:last-child {
  margin-bottom: 0;
}

.next-t {
  display: block;
  font-size: 24rpx;
  font-weight: 900;
  color: $ink;
}

.next-r {
  display: block;
  margin-top: 6rpx;
  font-size: 20rpx;
  line-height: 1.5;
  color: $ink;
  opacity: 0.55;
}

.rep-time {
  display: block;
  margin-top: 20rpx;
  text-align: right;
  font-family: $font-mono;
  font-size: 17rpx;
  color: $ink;
  opacity: 0.4;
}

/* 模块三：同看推荐 */
.sim-tip {
  margin: 0 $pad;
  padding: 36rpx 28rpx;
  display: flex;
  justify-content: center;
}

.sim-tip-t {
  font-size: 21rpx;
  color: $ink;
  opacity: 0.45;
}

.sim {
  display: flex;
  align-items: center;
  margin: 0 $pad 16rpx;
  padding: 16rpx;
}

.sim-art {
  width: 104rpx;
  height: 148rpx;
  flex: none;
  border: 4rpx solid $ink;
  border-radius: 14rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.sim-img {
  width: 100%;
  height: 100%;
  display: block;
}

.sim-g {
  font-size: 40rpx;
  font-weight: 900;
  color: #fff;
  -webkit-text-stroke: 1px #141110;
}

.sim-body {
  flex: 1;
  min-width: 0;
  margin-left: 20rpx;
}

.sim-t {
  display: block;
  font-size: 26rpx;
  font-weight: 900;
  color: $ink;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.sim-m {
  display: block;
  margin-top: 8rpx;
  font-family: $font-mono;
  font-size: 19rpx;
  font-weight: 700;
  color: $ink;
  opacity: 0.55;
}

.sim-r {
  display: block;
  margin-top: 10rpx;
  font-size: 20rpx;
  color: $ink;
  opacity: 0.45;
}
</style>
