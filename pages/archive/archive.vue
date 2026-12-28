<template>
  <view class="page" :class="themeClass">
    <view :style="{ height: statusBar + 'px' }"></view>

    <view class="head">
      <view class="back" @click="back">
        <text class="back-arrow">‹</text>
      </view>
      <text class="head-t">观影档案</text>
      <view class="hold"></view>
    </view>

    <view class="hero">
      <view class="hero-l">
        <text class="hero-n">{{ stats.total }}</text>
        <text class="hero-l2">部已建档</text>
      </view>
      <view class="hero-r">
        <view class="hr-row">
          <text class="hr-k">已看</text>
          <text class="hr-v">{{ stats.count.watched }}</text>
        </view>
        <view class="hr-row">
          <text class="hr-k">在看</text>
          <text class="hr-v">{{ stats.count.watching }}</text>
        </view>
        <view class="hr-row">
          <text class="hr-k">想看</text>
          <text class="hr-v">{{ stats.count.want }}</text>
        </view>
      </view>
    </view>

    <view class="sync" :class="{ ok: cloudState.online }">
      <view class="sync-dot"></view>
      <text class="sync-t">{{ syncText }}</text>
    </view>

    <!-- 观影画像：按档案里的类型偏好画雷达图 -->
    <view class="prof">
      <view class="prof-head">
        <text class="prof-t">观影画像</text>
        <text class="prof-s">{{ profile.length >= 3 ? '按类型偏好计算' : '数据不足' }}</text>
      </view>
      <canvas v-if="profile.length >= 3" id="radar" type="2d" class="radar"></canvas>
      <view v-else class="prof-empty">
        <text class="prof-empty-t">至少标记 3 部不同类型的电影，才能画出你的观影画像</text>
      </view>
      <view v-if="profile.length >= 3" class="legend">
        <view v-for="g in profile" :key="g.name" class="lg" :class="{ zero: !g.count }">
          <view class="lg-dot"></view>
          <text class="lg-t">{{ g.name }} · {{ g.count }} 部</text>
        </view>
      </view>
    </view>

    <view class="tabs">
      <view
        v-for="t in tabs"
        :key="t.k"
        class="tab"
        :class="{ on: tab === t.k }"
        @click="tab = t.k"
      >
        <text class="tab-t">{{ t.label }} {{ stats.count[t.k] }}</text>
      </view>
    </view>

    <view v-if="list.length" class="list">
      <view
        v-for="m in list"
        :key="m.id"
        class="item"
        hover-class="item-hover"
        :hover-stay-time="60"
        @click="open(m)"
      >
        <view class="art" :style="{ background: grad(m) }">
          <image v-if="m.poster" class="art-img" :src="m.poster" mode="aspectFill" />
          <text v-else class="art-g">{{ m.glyph || '影' }}</text>
        </view>
        <view class="body">
          <view class="b-top">
            <text class="b-title">{{ m.title }}</text>
            <view class="b-score" :class="'sc-' + m.status">
              <text class="b-score-t">{{ scoreText(m) }}</text>
            </view>
          </view>
          <text class="b-meta">{{ m.year }} · {{ (m.genres || []).join(' / ') || '暂无类型' }}</text>
          <view v-if="m.status === 'watching'" class="prog">
            <view class="prog-track">
              <view class="prog-fill" :style="{ width: (m.progress || 0) + '%' }"></view>
            </view>
            <text class="prog-t">{{ m.progress || 0 }}%</text>
          </view>
        </view>
        <view
          class="del"
          hover-class="del-hover"
          :hover-stay-time="60"
          @click.stop="onRemove(m)"
        >
          <text class="del-t">✕</text>
        </view>
      </view>
    </view>

    <view v-else class="empty">
      <text class="empty-t">{{ emptyTitle }}</text>
      <text class="empty-s">进电影详情页，点底部「档案」标记想看 / 在看 / 已看</text>
      <view class="empty-act">
        <image class="deco empty-arrow" src="/static/deco/arrow.png" mode="aspectFit" />
        <view class="empty-btn" hover-class="pressed" @click="goDiscover">去片库逛逛</view>
      </view>
    </view>
  </view>
</template>

<script>
import { store, archiveStats, removeArchive } from '@/store'
import { cloudState } from '@/utils/cloud-data'

export default {
  data() {
    return {
      statusBar: 0,
      tab: 'want',
      store,
      cloudState,
      tabs: [
        { k: 'want', label: '想看' },
        { k: 'watching', label: '在看' },
        { k: 'watched', label: '已看' }
      ]
    }
  },
  computed: {
    stats() {
      return archiveStats()
    },
    list() {
      return store.archive.filter((m) => m.status === this.tab)
    },
    emptyTitle() {
      const map = { want: '还没有想看的电影', watching: '没有正在看的电影', watched: '还没有看完的电影' }
      return map[this.tab]
    },
    syncText() {
      if (cloudState.syncing) return '正在同步…'
      if (cloudState.online) return '云端已同步 · 换设备登录可恢复'
      if (cloudState.pending) return '离线缓存 · ' + cloudState.pending + ' 条待同步'
      return '离线缓存模式'
    },
    // 类型偏好：取实际偏好的前几位，不足 6 个时用常见类型补 0，保证雷达图形状完整
    profile() {
      const map = {}
      store.archive.forEach((m) => {
        (m.genres || []).slice(0, 2).forEach((g) => {
          map[g] = (map[g] || 0) + 1
        })
      })
      const names = Object.keys(map).sort((a, b) => map[b] - map[a])
      const base = ['剧情', '科幻', '悬疑', '喜剧', '动作', '爱情']
      base.forEach((g) => {
        if (names.length < 6 && names.indexOf(g) < 0) names.push(g)
      })
      const list = names.slice(0, 6).map((name) => ({ name, count: map[name] || 0 }))
      const max = list.reduce((mx, g) => Math.max(mx, g.count), 0) || 1
      return list.map((g) => ({ ...g, pct: g.count / max }))
    }
  },
  watch: {
    profile() {
      // 新建 canvas 后要等一帧再查节点
      this.$nextTick(() => setTimeout(() => this.drawRadar(true), 60))
    },
    themeClass() {
      // 换肤只重绘终态，不重播动画
      this.$nextTick(() => setTimeout(() => this.drawRadar(false), 60))
    }
  },
  onLoad(opt) {
    this.statusBar = uni.getSystemInfoSync().statusBarHeight || 0
    if (opt && opt.tab) this.tab = opt.tab
  },
  onReady() {
    this.drawRadar(true)
  },
  methods: {
    // 用 canvas 2d 手绘雷达图：不依赖第三方图表库，配色跟随主题
    // animate=true 时做入场动画：网格缩放淡入 → 数据多边形自圆心展开 → 数据点/标签浮现
    drawRadar(animate) {
      const list = this.profile
      if (list.length < 3) return
      // 作废旧动画，避免多次进出页面时两段动画抢着画同一块画布
      const token = (this._radarToken = (this._radarToken || 0) + 1)
      uni
        .createSelectorQuery()
        .in(this)
        .select('#radar')
        .fields({ node: true, size: true })
        .exec((res) => {
          const info = res && res[0]
          if (!info || !info.node) return
          const canvas = info.node
          const ctx = canvas.getContext('2d')
          const dpr = uni.getSystemInfoSync().pixelRatio || 2
          const w = info.width
          const h = info.height
          // 个别机型首帧还没布局完，尺寸拿到 0 时重试几次
          if (!w || !h) {
            if ((this._radarRetry = (this._radarRetry || 0) + 1) <= 3) {
              setTimeout(() => this.drawRadar(animate), 120)
            }
            return
          }
          this._radarRetry = 0
          canvas.width = w * dpr
          canvas.height = h * dpr
          ctx.scale(dpr, dpr)

          const night = this.themeClass === 'theme-night'
          const ink = night ? '#F0EADF' : '#141110'
          const accent = night ? '#11C8FF' : '#FF2D7A'
          const cx = w / 2
          const cy = h / 2
          const R = Math.min(w, h) / 2 - 30
          const n = list.length
          const angle = (i) => -Math.PI / 2 + (Math.PI * 2 * i) / n
          const point = (i, r) => [cx + Math.cos(angle(i)) * r, cy + Math.sin(angle(i)) * r]
          // 各类型落到圆心外的半径：0 部的类型收在圆心，直观呈现偏好缺口
          const radii = list.map((g) => (g.count ? R * Math.max(0.16, g.pct) : 0))

          const clamp = (t) => (t < 0 ? 0 : t > 1 ? 1 : t)
          const easeOut = (t) => 1 - Math.pow(1 - t, 3)

          const render = (p) => {
            ctx.clearRect(0, 0, w, h)

            // 1) 网格：从 0.72 倍半径放大到 1 倍，同时淡入
            const gp = easeOut(clamp(p / 0.42))
            const gR = R * (0.72 + 0.28 * gp)
            ctx.strokeStyle = ink
            ctx.lineWidth = 1
            ;[0.4, 0.7, 1].forEach((k) => {
              ctx.globalAlpha = (k === 1 ? 0.55 : 0.22) * gp
              ctx.beginPath()
              for (let i = 0; i < n; i++) {
                const [x, y] = point(i, gR * k)
                i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)
              }
              ctx.closePath()
              ctx.stroke()
            })

            // 轴线
            ctx.globalAlpha = 0.22 * gp
            for (let i = 0; i < n; i++) {
              const [x, y] = point(i, gR)
              ctx.beginPath()
              ctx.moveTo(cx, cy)
              ctx.lineTo(x, y)
              ctx.stroke()
            }

            // 2) 数据多边形：顶点半径从 0 拉开到终值
            const dp = easeOut(clamp((p - 0.16) / 0.64))
            if (dp > 0) {
              ctx.beginPath()
              radii.forEach((r, i) => {
                const [x, y] = point(i, r * dp)
                i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)
              })
              ctx.closePath()
              ctx.fillStyle = accent
              ctx.globalAlpha = 0.26 * dp
              ctx.fill()
              ctx.globalAlpha = dp
              ctx.lineWidth = 2.5
              ctx.strokeStyle = accent
              ctx.stroke()

              // 3) 数据点：多边形基本到位后弹出
              const dotP = easeOut(clamp((p - 0.7) / 0.3))
              if (dotP > 0) {
                ctx.fillStyle = accent
                ctx.globalAlpha = dotP
                list.forEach((g, i) => {
                  if (!g.count) return
                  const [x, y] = point(i, radii[i] * dp)
                  ctx.beginPath()
                  ctx.arc(x, y, 3 * dotP, 0, Math.PI * 2)
                  ctx.fill()
                })
              }
            }

            // 4) 轴标签最后浮现
            const lp = easeOut(clamp((p - 0.52) / 0.48))
            if (lp > 0) {
              ctx.globalAlpha = lp
              ctx.fillStyle = ink
              ctx.font = '700 11px sans-serif'
              ctx.textAlign = 'center'
              ctx.textBaseline = 'middle'
              list.forEach((g, i) => {
                const [x, y] = point(i, R + 20)
                ctx.fillText(g.name, x, y)
              })
            }

            ctx.globalAlpha = 1
          }

          if (!animate) {
            render(1)
            return
          }

          // 小程序 canvas 2d 节点自带 requestAnimationFrame，H5 环境回退到全局
          const raf =
            typeof canvas.requestAnimationFrame === 'function'
              ? (cb) => canvas.requestAnimationFrame(cb)
              : (cb) => setTimeout(cb, 16)
          const DURATION = 780
          const start = Date.now()
          const step = () => {
            if (this._radarToken !== token) return
            const p = clamp((Date.now() - start) / DURATION)
            render(p)
            if (p < 1) raf(step)
          }
          raf(step)
        })
    },
    grad(m) {
      const c = m.colors || ['#FF2D7A', '#7B4DFF']
      return `linear-gradient(150deg, ${c[0]} 0%, ${c[1]} 100%)`
    },
    scoreText(m) {
      if (m.status === 'watched' && m.myRating) return m.myRating + '分'
      return { want: '想看', watching: '在看', watched: '已看' }[m.status] || '档案'
    },
    open(m) {
      uni.navigateTo({ url: '/pages/detail/detail?id=' + m.id })
    },
    onRemove(m) {
      uni.showModal({
        title: '移除档案',
        content: '确定把《' + (m.title || '这部电影') + '》从观影档案中移除？',
        confirmColor: '#FF2D7A',
        success: (res) => {
          if (res.confirm) {
            removeArchive(m.id)
            uni.showToast({ title: '已移除', icon: 'none' })
          }
        }
      })
    },
    goDiscover() {
      uni.switchTab({ url: '/pages/discovery/discovery' })
    },
    back() {
      if (getCurrentPages().length > 1) {
        uni.navigateBack()
      } else {
        uni.switchTab({ url: '/pages/mine/mine' })
      }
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

/* 观影画像 */
.prof {
  margin: 24rpx 32rpx 0;
  padding: 24rpx 24rpx 16rpx;
  border: $bd;
  border-radius: 28rpx;
  background: $white;
  box-shadow: $shadow-sm;
}

.prof-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}

.prof-t {
  font-size: 30rpx;
  font-weight: 900;
  letter-spacing: 2rpx;
  color: $ink;
}

.prof-s {
  font-size: 20rpx;
  color: $ink;
  opacity: 0.5;
}

.radar {
  display: block;
  width: 520rpx;
  height: 400rpx;
  margin: 8rpx auto 0;
  animation: radar-in 520ms cubic-bezier(0.22, 0.9, 0.3, 1) both;
}

@keyframes radar-in {
  from {
    opacity: 0;
    transform: scale(0.94);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

.prof-empty {
  padding: 40rpx 20rpx;
  display: flex;
  justify-content: center;
}

.prof-empty-t {
  font-size: 22rpx;
  line-height: 1.6;
  color: $ink;
  opacity: 0.5;
  text-align: center;
}

.legend {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  animation: legend-in 420ms ease-out 320ms both;
}

@keyframes legend-in {
  from {
    opacity: 0;
    transform: translateY(8rpx);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.lg {
  display: flex;
  align-items: center;
  margin: 10rpx 14rpx 0;
}

.lg-dot {
  width: 12rpx;
  height: 12rpx;
  border-radius: 50%;
  background: $magenta;
  margin-right: 8rpx;
}

.lg-t {
  font-size: 22rpx;
  color: $ink;
  opacity: 0.72;
  font-family: $font-mono;
}

.theme-night .lg-dot {
  background: $cyan;
}

.lg.zero {
  opacity: 0.38;
}

/* 概览卡 */
.hero {
  display: flex;
  align-items: stretch;
  margin: 30rpx 32rpx 0;
  border: $bd;
  border-radius: 28rpx;
  overflow: hidden;
  background: $yellow;
  box-shadow: $shadow-sm;
}

.hero-l {
  width: 236rpx;
  padding: 26rpx 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border-right: $bd;
}

.hero-n {
  font-family: $font-mono;
  font-size: 76rpx;
  font-weight: 900;
  line-height: 1;
  color: $ink;
}

.hero-l2 {
  margin-top: 8rpx;
  font-size: 19rpx;
  font-weight: 900;
  letter-spacing: 2rpx;
  color: $ink;
}

.hero-r {
  flex: 1;
  padding: 18rpx 24rpx;
  display: flex;
  flex-direction: column;
  justify-content: center;
  background: $paper;
}

.hr-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6rpx 0;
}

.hr-k {
  font-size: 21rpx;
  font-weight: 800;
  color: #6d6659;
}

.hr-v {
  font-family: $font-mono;
  font-size: 26rpx;
  font-weight: 900;
  color: $ink;
}

.sync {
  display: flex;
  align-items: center;
  margin: 16rpx 36rpx 0;
}

.sync-dot {
  width: 12rpx;
  height: 12rpx;
  border-radius: 50%;
  background: #c9c2b4;
  border: 2rpx solid $ink;
}

.sync.ok .sync-dot {
  background: $mint;
}

.sync-t {
  margin-left: 10rpx;
  font-family: $font-mono;
  font-size: 17rpx;
  font-weight: 700;
  color: #9a9384;
}

/* 分段 */
.tabs {
  display: flex;
  margin: 22rpx 32rpx 0;
  border: $bd;
  border-radius: 20rpx;
  overflow: hidden;
  box-shadow: $shadow-xs;
}

.tab {
  flex: 1;
  padding: 18rpx 0;
  background: $white;
  display: flex;
  align-items: center;
  justify-content: center;
}

.tab + .tab {
  border-left: $bd;
}

.tab.on {
  background: $magenta;
}

.tab-t {
  font-size: 22rpx;
  font-weight: 900;
  letter-spacing: 1rpx;
  color: $ink;
}

.tab.on .tab-t {
  color: #fff;
}

/* 列表 */
.list {
  padding: 28rpx 32rpx 0;
}

.item {
  display: flex;
  align-items: center;
  padding: 20rpx;
  margin-bottom: 20rpx;
  border: $bd;
  border-radius: 26rpx;
  background: $white;
  box-shadow: $shadow-xs;
}

.item-hover {
  transform: translate(4rpx, 4rpx);
  box-shadow: none;
}

.art {
  width: 104rpx;
  height: 146rpx;
  flex: none;
  border: $bd-thin;
  border-radius: 14rpx;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}

.art-img {
  width: 100%;
  height: 100%;
}

.art-g {
  font-size: 42rpx;
  font-weight: 900;
  color: #fff;
  -webkit-text-stroke: 1px #141110;
}

.body {
  flex: 1;
  min-width: 0;
  margin-left: 20rpx;
}

.b-top {
  display: flex;
  align-items: center;
}

.b-title {
  flex: 1;
  min-width: 0;
  font-size: 27rpx;
  font-weight: 900;
  color: $ink;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.b-score {
  margin-left: 12rpx;
  padding: 2rpx 12rpx;
  border: 3rpx solid $ink;
  border-radius: 8rpx;
  background: $gray-2;
  flex: none;
}

.b-score.sc-want {
  background: $yellow;
}

.b-score.sc-watching {
  background: $cyan;
}

.b-score.sc-watched {
  background: $mint;
}

.b-score-t {
  font-family: $font-mono;
  font-size: 18rpx;
  font-weight: 900;
  color: $ink;
}

.b-meta {
  display: block;
  margin-top: 8rpx;
  font-family: $font-mono;
  font-size: 18rpx;
  font-weight: 700;
  color: #9a9384;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.prog {
  display: flex;
  align-items: center;
  margin-top: 14rpx;
}

.prog-track {
  flex: 1;
  height: 14rpx;
  border: 3rpx solid $ink;
  border-radius: 999rpx;
  background: $paper;
  overflow: hidden;
}

.prog-fill {
  height: 100%;
  background: $magenta;
}

.prog-t {
  margin-left: 10rpx;
  font-family: $font-mono;
  font-size: 18rpx;
  font-weight: 800;
  color: $magenta;
}

.del {
  width: 52rpx;
  height: 52rpx;
  margin-left: 12rpx;
  flex: none;
  border: 3rpx solid $ink;
  border-radius: 50%;
  background: $white;
  display: flex;
  align-items: center;
  justify-content: center;
}

.del-hover {
  background: $magenta;
}

.del-t {
  font-size: 22rpx;
  font-weight: 900;
  color: $ink;
  line-height: 1;
}

/* 空态 */
.empty {
  padding: 120rpx 60rpx 0;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.empty-t {
  font-size: 28rpx;
  font-weight: 900;
  color: $ink;
}

.empty-s {
  margin-top: 14rpx;
  font-size: 21rpx;
  line-height: 1.7;
  color: #9a9384;
  text-align: center;
}

/* 手绘箭头：指向「去片库逛逛」（素材库·手绘箭头） */
.empty-act {
  position: relative;
  margin-top: 36rpx;
}

.empty-arrow {
  left: -112rpx;
  top: 4rpx;
  width: 104rpx;
  height: 76rpx;
  transform: rotate(-4deg);
  opacity: 0.55;
}

.empty-btn {
  padding: 0 44rpx;
  height: 84rpx;
  border: $bd;
  border-radius: 999rpx;
  background: $yellow;
  box-shadow: $shadow-sm;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 25rpx;
  font-weight: 900;
  letter-spacing: 2rpx;
  color: $ink;
}
</style>
