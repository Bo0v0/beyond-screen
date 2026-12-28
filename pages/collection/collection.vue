<template>
  <view class="page" :class="themeClass">
    <view :style="{ height: statusBar + 'px' }"></view>

    <view class="head">
      <view class="back" @click="back">
        <text class="back-arrow">‹</text>
      </view>
      <text class="head-t">我的</text>
      <view class="hold"></view>
    </view>

    <view class="tabs">
      <view class="tab" :class="{ on: tab === 'fav' }" @click="tab = 'fav'">
        <text class="tab-t">收藏 {{ store.favorites.length }}</text>
      </view>
      <view class="tab" :class="{ on: tab === 'review' }" @click="tab = 'review'">
        <text class="tab-t">影评 {{ store.reviews.length }}</text>
      </view>
      <view class="tab" :class="{ on: tab === 'history' }" @click="tab = 'history'">
        <text class="tab-t">历史 {{ store.history.length }}</text>
      </view>
    </view>

    <!-- 收藏 -->
    <view v-if="tab === 'fav'">
      <view v-if="store.favorites.length" class="grid">
        <view v-for="m in store.favorites" :key="m.id" class="cell">
          <poster-card :movie="m" @pick="open" />
        </view>
      </view>
      <view v-else class="empty">
        <text class="empty-t">还没有收藏</text>
        <text class="empty-s">去首页或片库点个收藏吧</text>
      </view>
    </view>

    <!-- 影评：按影片分类，同一部片的多篇影评归到一组 -->
    <view v-else-if="tab === 'review'">
      <view v-if="store.reviews.length" class="rev-list">
        <view
          v-for="g in reviewGroups"
          :key="g.key"
          class="rgroup"
          hover-class="rgroup-hover"
          @click="openGroup(g)"
        >
          <view class="rgroup-head">
            <text class="rgroup-t">{{ g.title }}</text>
            <text class="rgroup-s">{{ g.count }} 篇影评 · 最近 {{ g.recent }}</text>
            <text class="rgroup-chev">›</text>
          </view>
          <view class="tl">
            <view v-for="r in g.items" :key="r.ukey" class="tl-item">
              <view class="tl-dot" :class="{ hot: r.hot }"></view>
              <view class="tl-card">
                <view class="rev-top">
                  <text class="rev-tag" :class="{ hot: r.hot }">{{ r.tag }}</text>
                  <text class="rev-rate">{{ r.rate }}</text>
                  <text class="rev-time">{{ r.time }}</text>
                </view>
                <text class="rev-text">{{ r.text }}</text>
              </view>
            </view>
          </view>
          <view v-if="g.hidden > 0" class="tl-more" @click.stop="toggleGroup(g)">
            <text class="tl-more-t">{{ g.open ? '收起' : '展开剩余 ' + g.hidden + ' 篇' }}</text>
            <text class="tl-more-chev">{{ g.open ? '︿' : '﹀' }}</text>
          </view>
        </view>
      </view>
      <view v-else class="empty">
        <text class="empty-t">还没有影评</text>
        <text class="empty-s">进电影详情，点「写影评」试试</text>
      </view>
    </view>

    <!-- 浏览历史：按日期分组 -->
    <view v-else>
      <view v-if="store.history.length" class="his-bar">
        <text class="his-bar-t">共 {{ store.history.length }} 条</text>
        <view class="his-clear" hover-class="his-clear-hover" @click="clearAll">
          <text class="his-clear-t">清除全部</text>
        </view>
      </view>
      <view v-if="store.history.length" class="his-list">
        <view v-for="g in groups" :key="g.key" class="his-group">
          <view class="his-date">
            <text class="his-date-t">{{ g.label }}</text>
            <text class="his-date-c">{{ g.list.length }} 部</text>
            <view class="his-del" hover-class="his-del-hover" @click.stop="delDay(g)">
              <text class="his-del-t">删除</text>
            </view>
          </view>
          <view v-for="m in g.list" :key="m.id" class="his" @click="open(m.id)">
            <view class="his-art" :style="{ background: grad(m) }">
              <image
                v-if="m.poster && !broken[m.id]"
                class="his-pic"
                :src="m.poster"
                mode="aspectFill"
                lazy-load
                @error="markBroken(m.id)"
              />
              <text v-else class="his-g">{{ m.glyph }}</text>
            </view>
            <view class="his-body">
              <text class="his-t">{{ m.title }}</text>
              <text class="his-m">{{ m.year }} · {{ (m.genres || []).join(' / ') }}</text>
            </view>
            <text class="his-r">{{ m.rating || '—' }}</text>
          </view>
        </view>
      </view>
      <view v-else class="empty">
        <text class="empty-t">还没有浏览记录</text>
        <text class="empty-s">看过的电影会自动出现在这里</text>
      </view>
    </view>
  </view>
</template>

<script>
import PosterCard from '@/components/poster-card/poster-card.vue'
import { store, syncFromCloud, removeHistoryItems, clearHistory } from '@/store'
import { searchMovies } from '@/api/movie'

export default {
  components: { PosterCard },
  data() {
    return {
      statusBar: 0,
      tab: 'fav',
      broken: {},
      openMap: {},
      store
    }
  },
  computed: {
    // 影评按影片分组：同一部片的多篇（含重写）收在一组，最近的排最前
    reviewGroups() {
      const map = {}
      const out = []
      ;(store.reviews || []).forEach((r, i) => {
        const k = String(r.movieId || r.title || '')
        if (!map[k]) {
          map[k] = { key: k, movieId: r.movieId, title: r.title || '未命名影片', list: [] }
          out.push(map[k])
        }
        map[k].list.push(r)
      })
      // 列表项全部转成纯字段，模板里不再调用方法或做下标取值
      out.forEach((g) => {
        g.count = g.list.length
        // 组标题只显示最近日期
        g.recent = String((g.list[0] && g.list[0].time) || '').slice(0, 10)
        // 旧影评可能没存 movieId，用标题从收藏/历史/档案里反查一下
        if (!g.movieId) g.movieId = this.idByTitle(g.title)
        const all = g.list.map((r, i) => ({
          ukey: String(r.id || '') + '_' + i,
          tag: i === 0 ? '最新' : '往期',
          hot: i === 0,
          rate: r.rating || '—',
          time: this.fullTime(r),
          text: this.preview(r.content)
        }))
        // 时间轴只默认展示最近 3 篇，更多折叠
        g.all = all
        g.hidden = Math.max(0, all.length - 3)
        g.open = !!this.openMap[g.key]
        g.items = g.open ? all : all.slice(0, 3)
      })
      return out
    },
    // 浏览历史按日期分组：今天 / 昨天 / M月D日，组内按时间倒序
    groups() {
      const map = {}
      const out = []
      ;[...store.history]
        .sort((a, b) => (b.viewed_at || 0) - (a.viewed_at || 0))
        .forEach((m) => {
          const key = this.dayKey(m.viewed_at)
          if (!map[key]) {
            map[key] = { key, label: this.dayLabel(m.viewed_at), list: [] }
            out.push(map[key])
          }
          map[key].list.push(m)
        })
      return out
    }
  },
  onLoad(opt) {
    this.statusBar = uni.getSystemInfoSync().statusBarHeight || 0
    if (opt.tab) this.tab = opt.tab
  },
  // 下拉刷新：重新拉一次云端，保证多设备看到的是最新数据
  async onPullDownRefresh() {
    await syncFromCloud()
    uni.stopPullDownRefresh()
    uni.showToast({ title: '已刷新', icon: 'none' })
  },
  methods: {
    // 精确到秒：新影评存了 ts；旧影评只有日期时按原样显示
    fullTime(r) {
      if (r && r.ts) {
        const d = new Date(r.ts)
        const p = (n) => String(n).padStart(2, '0')
        return (
          d.getFullYear() +
          '-' +
          p(d.getMonth() + 1) +
          '-' +
          p(d.getDate()) +
          ' ' +
          p(d.getHours()) +
          ':' +
          p(d.getMinutes()) +
          ':' +
          p(d.getSeconds())
        )
      }
      return String((r && r.time) || '')
    },
    // 展开/收起某部片的多篇影评
    toggleGroup(g) {
      this.openMap = { ...this.openMap, [g.key]: !this.openMap[g.key] }
    },
    // 删除某一天的浏览记录：先二次确认，再同步删云端
    delDay(g) {
      if (!g || !g.list.length) return
      uni.showModal({
        title: '删除浏览记录',
        content: '确定删除「' + g.label + '」的 ' + g.list.length + ' 条浏览记录吗？删除后不可恢复。',
        confirmText: '删除',
        confirmColor: '#FF2D7A',
        success: (res) => {
          if (!res.confirm) return
          removeHistoryItems(g.list.map((m) => m.id))
          uni.showToast({ title: '已删除', icon: 'none' })
        }
      })
    },
    // 清除全部浏览记录：二次确认后连同云端一起清空
    clearAll() {
      if (!store.history.length) return
      uni.showModal({
        title: '清除全部浏览记录',
        content: '确定清空全部 ' + store.history.length + ' 条浏览记录吗？此操作不可恢复。',
        confirmText: '清除',
        confirmColor: '#FF2D7A',
        success: (res) => {
          if (!res.confirm) return
          clearHistory()
          uni.showToast({ title: '已清除全部记录', icon: 'none' })
        }
      })
    },
    dayKey(ts) {
      if (!ts) return 'old'
      const d = new Date(ts)
      return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate()
    },
    dayLabel(ts) {
      if (!ts) return '更早'
      const d = new Date(ts)
      const now = new Date()
      const same = (a, b) =>
        a.getFullYear() === b.getFullYear() &&
        a.getMonth() === b.getMonth() &&
        a.getDate() === b.getDate()
      if (same(d, now)) return '今天'
      if (same(d, new Date(now.getTime() - 86400000))) return '昨天'
      const md = d.getMonth() + 1 + '月' + d.getDate() + '日'
      return d.getFullYear() === now.getFullYear() ? md : d.getFullYear() + '年' + md
    },
    grad(m) {
      const c = m.colors || ['#7B4DFF', '#11C8FF']
      return `linear-gradient(150deg, ${c[0]} 0%, ${c[1]} 100%)`
    },
    // 封面加载失败（如豆瓣图床 403）时退回色块 + 首字
    markBroken(id) {
      this.broken = { ...this.broken, [id]: true }
    },
    preview(content = '') {
      const plain = content
        .replace(/[#>*`\-]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
      return plain.length > 90 ? plain.slice(0, 90) + '…' : plain
    },
    // 收藏格子抛的是电影对象，历史/影评传的是 id，两种都兼容
    open(m) {
      const id = m && typeof m === 'object' ? m.id : m
      if (!id) return
      uni.navigateTo({
        url: '/pages/detail/detail?id=' + id,
        fail: (err) => {
          uni.showToast({ title: '打开失败：' + ((err && err.errMsg) || '未知原因'), icon: 'none' })
        }
      })
    },
    // 按片名在本地数据里找影片 id，兜底旧影评缺失 movieId 的情况
    idByTitle(title) {
      if (!title) return ''
      const pools = [store.favorites, store.history, store.archive]
      for (let i = 0; i < pools.length; i++) {
        const hit = (pools[i] || []).find((m) => m && m.title === title && m.id)
        if (hit) return hit.id
      }
      return ''
    },
    // 分组点击：优先用已存的影片 id；旧影评没 id 时按片名搜一次再进
    async openGroup(g) {
      if (!g) return
      let id = g.movieId
      if (!id && g.title) {
        uni.showLoading({ title: '查找影片…' })
        id = await this.idBySearch(g.title)
        uni.hideLoading()
      }
      if (!id) return uni.showToast({ title: '没找到这部片的详情入口', icon: 'none' })
      this.open(id)
    },
    // 片名兜底：本地没有就去 TMDB 搜一次
    async idBySearch(title) {
      try {
        const list = await searchMovies(title)
        const hit = (list || []).find((m) => m.title === title) || (list || [])[0]
        return hit && hit.id ? hit.id : ''
      } catch (err) {
        return ''
      }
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
  padding-bottom: 50rpx;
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

.tabs {
  display: flex;
  margin: 26rpx 32rpx 0;
  border: $bd;
  border-radius: 20rpx;
  overflow: hidden;
  box-shadow: $shadow-xs;
}

.tab {
  flex: 1;
  background: $white;
  padding: 18rpx 0;
  display: flex;
  align-items: center;
  justify-content: center;
}

.tab + .tab {
  border-left: $bd;
}

.tab.on {
  background: $yellow;
}

.tab-t {
  font-size: 22rpx;
  font-weight: 900;
  letter-spacing: 1rpx;
  color: $ink;
}

/* 收藏格 */
.grid {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-start;
  padding: 32rpx 36rpx 0;
}

.cell {
  width: 210rpx;
  margin-right: 24rpx;
  margin-bottom: 36rpx;
}

.cell:nth-child(3n) {
  margin-right: 0;
}

/* 影评列表 */
.rev-list {
  padding: 30rpx 32rpx 0;
}

/* 影评：按影片分组 */
.rgroup {
  margin-bottom: 30rpx;
}

.rgroup-hover {
  opacity: 0.86;
}

.rgroup-head {
  display: flex;
  align-items: center;
  padding: 0 6rpx 14rpx;
}

.rgroup-t {
  font-size: 28rpx;
  font-weight: 900;
  color: $ink;
  max-width: 360rpx;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.rgroup-s {
  flex: 1;
  margin-left: 12rpx;
  font-size: 18rpx;
  font-weight: 700;
  color: $gray-1;
}

.rgroup-chev {
  font-size: 26rpx;
  font-weight: 900;
  color: $magenta;
}

/* 影评时间轴：竖线 + 节点，默认展示最近 3 篇 */
.tl {
  padding: 4rpx 0 0;
}

.tl-item {
  position: relative;
  padding-left: 36rpx;
}

.tl-item::before {
  content: '';
  position: absolute;
  left: 7rpx;
  top: 30rpx;
  bottom: -6rpx;
  width: 3rpx;
  background: #ded6c4;
}

.tl-item:last-child::before {
  content: none;
}

.tl-dot {
  position: absolute;
  left: 0;
  top: 20rpx;
  width: 17rpx;
  height: 17rpx;
  border-radius: 50%;
  border: 3rpx solid $ink;
  background: $white;
}

.tl-dot.hot {
  background: $magenta;
}

.tl-card {
  border: $bd;
  border-radius: 24rpx;
  background: $white;
  box-shadow: $shadow-sm;
  padding: 18rpx 22rpx;
  margin-bottom: 16rpx;
}

/* 展开更多 */
.tl-more {
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 2rpx 0 6rpx 36rpx;
  padding: 12rpx 0;
  border: 3rpx dashed #ded6c4;
  border-radius: 16rpx;
}

.tl-more-t {
  font-size: 20rpx;
  font-weight: 900;
  color: #8a8374;
}

.tl-more-chev {
  margin-left: 8rpx;
  font-size: 18rpx;
  color: #8a8374;
}

.rev-top {
  display: flex;
  align-items: center;
}

.rev-tag {
  padding: 2rpx 10rpx;
  border: $bd-thin;
  background: $paper;
  font-family: $font-mono;
  font-size: 17rpx;
  font-weight: 800;
  color: $ink;
}

.rev-tag.hot {
  background: $mint;
}

.rev-rate {
  margin-left: 12rpx;
  font-family: $font-mono;
  font-size: 21rpx;
  font-weight: 800;
  background: $yellow;
  border: 3rpx solid $ink;
  border-radius: 8rpx;
  padding: 1rpx 10rpx;
}

.rev-time {
  margin-left: auto;
  font-family: $font-mono;
  font-size: 17rpx;
  color: #b3ab9c;
  font-weight: 700;
}

.rev-text {
  display: block;
  margin-top: 12rpx;
  font-size: 23rpx;
  line-height: 1.8;
  color: #4a443d;
}

/* 历史列表 */
.his-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 24rpx 32rpx 4rpx;
}

.his-bar-t {
  font-family: $font-mono;
  font-size: 19rpx;
  font-weight: 700;
  color: #9a9384;
}

.his-clear {
  padding: 8rpx 20rpx;
  border: $bd-thin;
  border-radius: 99rpx;
  background: $white;
}

.his-clear-hover {
  background: $yellow;
}

.his-clear-t {
  font-size: 19rpx;
  font-weight: 900;
  color: $ink;
}

.his-list {
  padding: 16rpx 32rpx 0;
}

/* 日期分组标题 */
.his-date {
  display: flex;
  align-items: baseline;
  margin: 10rpx 0 16rpx;
}

.his-group + .his-group .his-date {
  margin-top: 32rpx;
}

.his-date-t {
  font-family: $font-mono;
  font-size: 22rpx;
  font-weight: 900;
  letter-spacing: 2rpx;
  color: $ink;
}

.his-date-c {
  margin-left: 12rpx;
  font-family: $font-mono;
  font-size: 17rpx;
  font-weight: 700;
  color: #9a9384;
}

/* 每天一组：右侧删除按钮 */
.his-del {
  margin-left: auto;
  padding: 6rpx 16rpx;
  border: $bd-thin;
  border-radius: 99rpx;
  background: $white;
}

.his-del-hover {
  background: $yellow;
}

.his-del-t {
  font-size: 18rpx;
  font-weight: 900;
  color: $ink;
}

.his {
  display: flex;
  align-items: center;
  padding: 18rpx;
  border: $bd;
  border-radius: 26rpx;
  background: $white;
  box-shadow: $shadow-xs;
  margin-bottom: 20rpx;
}

.his-art {
  width: 72rpx;
  height: 100rpx;
  border: 4rpx solid $ink;
  border-radius: 12rpx;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.his-pic {
  width: 100%;
  height: 100%;
  display: block;
}

.his-g {
  font-size: 32rpx;
  font-weight: 900;
  color: #fff;
  -webkit-text-stroke: 1px #141110;
}

.his-body {
  flex: 1;
  min-width: 0;
  margin-left: 18rpx;
}

.his-t {
  display: block;
  font-size: 25rpx;
  font-weight: 800;
  color: $ink;
}

.his-m {
  display: block;
  margin-top: 6rpx;
  font-family: $font-mono;
  font-size: 18rpx;
  font-weight: 700;
  color: #9a9384;
}

.his-r {
  margin-left: 12rpx;
  font-family: $font-mono;
  font-size: 24rpx;
  font-weight: 800;
  background: $magenta;
  color: #fff;
  border: 3rpx solid $ink;
  border-radius: 8rpx;
  padding: 2rpx 10rpx;
  flex: none;
}

/* 空态 */
.empty {
  padding: 140rpx 0;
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
  margin-top: 12rpx;
  font-size: 21rpx;
  color: #9a9384;
}
</style>
