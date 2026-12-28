<template>
  <view class="page" :class="themeClass">
    <view :style="{ height: statusBar + 'px' }"></view>

    <!-- 顶栏 -->
    <view class="nav">
      <view class="navback" hover-class="pressed" :hover-stay-time="60" @click="back">
        <text class="navback-t">‹</text>
      </view>
      <view class="navmid">
        <text class="navmid-cn">票房</text>
        <text class="navmid-en">BOX OFFICE</text>
      </view>
    </view>

    <!-- 分栏 -->
    <view class="tabs">
      <view
        v-for="t in tabs"
        :key="t.k"
        class="tab"
        :class="{ on: tab === t.k }"
        hover-class="pressed"
        :hover-stay-time="60"
        @click="tab = t.k"
      >
        <text class="tab-t">{{ t.label }}</text>
      </view>
    </view>

    <!-- ============ 票房榜 ============ -->
    <block v-if="tab === 'rank'">
      <!-- 大盘 -->
      <view class="market">
        <view class="market-l">
          <text class="market-date">{{ todayDot }}</text>
          <text class="market-label">昨日大盘</text>
        </view>
        <view class="market-r">
          <text class="market-num">{{ marketNum }}</text>
          <text class="market-unit">{{ marketUnit }}</text>
        </view>
      </view>

      <!-- 图表 -->
      <view class="card">
        <view class="cardhead">
          <text class="cardtitle">票房走势</text>
          <view class="seg">
            <view
              v-for="t in boxTabs"
              :key="t.k"
              class="segitem"
              :class="{ on: boxMode === t.k }"
              @click="switchBoxMode(t.k)"
            >
              <text class="segitem-t">{{ t.label }}</text>
            </view>
          </view>
        </view>
        <view class="charts">
          <qiun-data-charts
            v-if="boxList.length"
            :key="boxMode"
            :type="chartType"
            :chartData="chartData"
            :opts="chartOpts"
            :canvas2d="true"
            @getIndex="onChartTap"
          />
          <view v-else class="charts-empty">
            <text class="charts-empty-t">票房数据加载中…</text>
          </view>
        </view>
        <text class="hint">单位：{{ boxMode === 'pct' ? '%' : boxUnit }} · 数据来源：猫眼专业版 · 点击{{ boxMode === 'pct' ? '环形' : '柱条' }}查看影片</text>
      </view>

      <!-- 表格 -->
      <view class="card">
        <view class="cardhead">
          <text class="cardtitle">票房排名</text>
          <text class="cardsub">TOP {{ boxList.length }}</text>
        </view>
        <view class="thead">
          <text class="th th-rank">#</text>
          <text class="th th-name">影片</text>
          <text class="th th-y">昨日(万)</text>
          <text class="th th-total">累计</text>
          <text class="th th-pct">占比</text>
        </view>
        <view
          v-for="(b, i) in boxTable"
          :key="b.id || b.nm"
          class="trow"
          hover-class="pressed"
          :hover-stay-time="60"
          @click="openBox(b)"
        >
          <text class="td-rank" :class="'rk' + (i < 3 ? i + 1 : 0)">{{ i + 1 }}</text>
          <view class="td-name">
            <text class="td-title">{{ b.nm }}</text>
            <text class="td-sub">{{ b.date }} 上映</text>
          </view>
          <text class="td-y">{{ b.yBox ? Math.round(b.yBox) : '—' }}</text>
          <text class="td-total">{{ fmtWan(b.totalBox) }}</text>
          <text class="td-pct">{{ pctOf(b) }}</text>
        </view>
        <view v-if="!boxList.length" class="empty">
          <text class="empty-t">票房数据加载中…</text>
        </view>
      </view>
    </block>

    <!-- ============ 上映日历 ============ -->
    <block v-else>
      <view class="card calcard">
        <view class="cardhead">
          <text class="cardtitle">上映日历</text>
          <text class="cardsub">RELEASE CALENDAR</text>
        </view>
        <!-- 第三方组件：uni-calendar（uni-ui 官方，插入模式） -->
        <uni-calendar
          :insert="true"
          :lunar="false"
          :show-month="false"
          :selected="calSelected"
          @change="onCalChange"
        />
      </view>

      <view class="card">
        <view class="cardhead">
          <text class="cardtitle">{{ dayLabel }} 上映</text>
          <text class="cardsub">{{ dayList.length }} 部</text>
        </view>
        <view v-if="!dayList.length" class="empty">
          <text class="empty-t">这一天暂无待映影片</text>
          <text class="empty-s">换个日期看看</text>
        </view>
        <view
          v-for="m in dayList"
          :key="m.id"
          class="dayitem"
          hover-class="pressed"
          :hover-stay-time="60"
          @click="openMovie(m)"
        >
          <view class="dayposter" :style="{ background: (m.colors && m.colors[0]) || '#ccc' }">
            <image v-if="m.poster" class="dayimg" :src="m.poster" mode="aspectFill" />
            <text v-else class="dayglyph">{{ m.glyph }}</text>
          </view>
          <view class="dayinfo">
            <text class="daytitle">{{ m.title }}</text>
            <text class="daymeta">{{ (m.genres || []).join(' / ') || '类型待定' }}</text>
            <text class="daymeta2">{{ m.originalTitle }}</text>
          </view>
          <text class="dayrate" :class="{ wait: !m.rating }">{{ m.rating ? m.rating.toFixed(1) : '待映' }}</text>
        </view>
      </view>
    </block>

    <view class="foot">SCREEN · BOX OFFICE · 数据来源猫眼专业版</view>
  </view>
</template>

<script>
import { getBoxDaily, getUpcomingCN, searchMovies } from '@/api/movie'

export default {
  data() {
    return {
      statusBar: 0,
      tab: 'rank',
      tabs: [
        { k: 'rank', label: '票房榜' },
        { k: 'cal', label: '上映日历' }
      ],
      todayDot: '',
      // 猫眼每日票房
      boxTabs: [
        { k: 'y', label: '昨日' },
        { k: 'total', label: '累计' },
        { k: 'pct', label: '占比' }
      ],
      boxMode: 'y',
      boxList: [],
      boxShown: [],
      boxUnit: '万元',
      boxChart: { categories: [], series: [] },
      boxOpts: {
        color: ['#FF2D7A'],
        padding: [12, 52, 8, 8],
        legend: { show: false },
        // bar 为横向条形图：xAxis 是数值轴，yAxis 是片名分类轴
        xAxis: {
          boundaryGap: 'justify',
          disableGrid: false,
          min: 0,
          splitNumber: 3,
          gridType: 'dash',
          dashLength: 4,
          gridColor: '#E8E2D3',
          fontSize: 9
        },
        yAxis: { disableGrid: true, fontSize: 10 },
        extra: {
          bar: {
            type: 'group',
            width: 16,
            seriesGap: 2,
            categoryGap: 4,
            barBorderCircle: true
          }
        }
      },
      // 占比环形图
      ringShown: [],
      ringChart: { series: [{ data: [] }] },
      ringOpts: {
        color: ['#FF2D7A', '#FFD400', '#11C8FF', '#7B4DFF', '#7CBF3F', '#FC8452', '#B3AB9C'],
        padding: [8, 8, 8, 8],
        dataLabel: false,
        legend: {
          show: true,
          position: 'right',
          float: 'center',
          fontSize: 10,
          lineHeight: 20,
          itemGap: 6,
          borderWidth: 0
        },
        extra: {
          ring: {
            ringWidth: 26,
            activeOpacity: 0.6,
            activeRadius: 6,
            offsetAngle: -20,
            border: true,
            borderWidth: 2,
            borderColor: '#FFFFFF'
          }
        }
      },
      // 上映日历
      upcoming: [],
      calMap: {},
      calSelected: [],
      calDay: ''
    }
  },
  computed: {
    // 榜单表：切到「累计票房」时按累计金额降序，否则保持猫眼昨日榜顺序
    boxTable() {
      if (this.boxMode !== 'total') return this.boxList
      return this.boxList
        .slice()
        .sort((a, b) => (Number(b.totalBox) || 0) - (Number(a.totalBox) || 0))
    },
    chartType() {
      return this.boxMode === 'pct' ? 'ring' : 'bar'
    },
    chartData() {
      return this.boxMode === 'pct' ? this.ringChart : this.boxChart
    },
    chartOpts() {
      return this.boxMode === 'pct' ? this.ringOpts : this.boxOpts
    },
    marketSum() {
      return this.boxList.reduce((s, b) => s + (Number(b.yBox) || 0), 0)
    },
    marketNum() {
      const v = this.marketSum
      if (v >= 10000) return (v / 10000).toFixed(2)
      return String(Math.round(v))
    },
    marketUnit() {
      return this.marketSum >= 10000 ? '亿元' : '万元'
    },
    dayList() {
      return this.calMap[this.calDay] || []
    },
    dayLabel() {
      if (!this.calDay) return '—'
      const p = this.calDay.split('-')
      return p[1] + '月' + p[2] + '日'
    }
  },
  onLoad() {
    this.statusBar = uni.getSystemInfoSync().statusBarHeight || 0
    const d = new Date()
    this.todayDot =
      d.getFullYear() + '.' + this.pad(d.getMonth() + 1) + '.' + this.pad(d.getDate())
    this.loadAll()
  },
  methods: {
    pad(n) {
      return n < 10 ? '0' + n : '' + n
    },
    back() {
      uni.navigateBack({
        fail: () => uni.switchTab({ url: '/pages/index/index' })
      })
    },
    async loadAll() {
      const [box, upcoming] = await Promise.all([getBoxDaily(), getUpcomingCN()])
      this.boxList = box || []
      this.upcoming = upcoming || []
      this.buildBoxChart()
      this.buildCalendar()
    },
    switchBoxMode(k) {
      if (this.boxMode === k) return
      this.boxMode = k
      this.buildBoxChart()
    },
    // 构建条形图（末位在前，第 1 名在最上方）+ 占比环形图
    buildBoxChart() {
      const key = this.boxMode === 'total' ? 'totalBox' : 'yBox'
      const base =
        this.boxMode === 'total'
          ? this.boxList
              .slice()
              .sort((a, b) => (Number(b.totalBox) || 0) - (Number(a.totalBox) || 0))
          : this.boxList
      const list = base.slice(0, 7).reverse()
      const raw = list.map((b) => Number(b[key]) || 0)
      const max = Math.max.apply(null, raw.concat([0]))
      // 累计票房常达数亿：超过 1 亿（10000 万）改用「亿」，避免刻度数字过长
      const useYi = max >= 10000
      this.boxUnit = useYi ? '亿元' : '万元'
      this.boxShown = list
      this.boxChart = {
        categories: list.map((b) => b.nm),
        series: [
          {
            name: this.boxMode === 'total' ? '累计票房' : '昨日票房',
            data: raw.map((v) => (useYi ? Number((v / 10000).toFixed(2)) : Math.round(v)))
          }
        ]
      }
      // 环形图：昨日票房占比，前 6 名 + 其他
      const total = this.boxList.reduce((s, b) => s + (Number(b.yBox) || 0), 0)
      const top = this.boxList.slice(0, 6)
      const rest = this.boxList.slice(6).reduce((s, b) => s + (Number(b.yBox) || 0), 0)
      const ring = top.map((b) => ({
        name: b.nm,
        value: total ? Number((((Number(b.yBox) || 0) / total) * 100).toFixed(1)) : 0
      }))
      if (rest > 0 && total) ring.push({ name: '其他', value: Number(((rest / total) * 100).toFixed(1)) })
      this.ringShown = top
      this.ringChart = { series: [{ data: ring }] }
    },
    // 条形图点柱条 / 环形图点扇区 → 进详情
    onChartTap(e) {
      let i = -1
      if (e && e.currentIndex !== undefined) {
        i = typeof e.currentIndex === 'number' ? e.currentIndex : e.currentIndex.detail
      }
      const list = this.boxMode === 'pct' ? this.ringShown : this.boxShown
      const b = list[i]
      if (b) this.openBox(b)
    },
    fmtWan(v) {
      const n = Number(v) || 0
      if (!n) return '—'
      return n >= 10000 ? (n / 10000).toFixed(2) + '亿' : Math.round(n) + '万'
    },
    pctOf(b) {
      const sum = this.marketSum
      if (!sum) return '—'
      return (((Number(b.yBox) || 0) / sum) * 100).toFixed(1) + '%'
    },
    // 待映影片按上映日期分组，日历上打点显示当日片数
    buildCalendar() {
      const map = {}
      ;(this.upcoming || []).forEach((m) => {
        const d = m.releaseDate
        if (!d) return
        if (!map[d]) map[d] = []
        map[d].push(m)
      })
      Object.keys(map).forEach((k) => map[k].sort((a, b) => (b.rating || 0) - (a.rating || 0)))
      this.calMap = map
      const todayKey = this.todayKey()
      const dates = Object.keys(map)
        .filter((d) => d >= todayKey)
        .sort()
      this.calSelected = dates.map((d) => ({ date: d, info: map[d].length + '部' }))
      this.calDay = dates[0] || todayKey
    },
    todayKey() {
      const d = new Date()
      return d.getFullYear() + '-' + this.pad(d.getMonth() + 1) + '-' + this.pad(d.getDate())
    },
    onCalChange(e) {
      if (e && e.fulldate) this.calDay = e.fulldate
    },
    // 猫眼片名与 TMDB 片名不一定一致，用搜索兜底
    async openBox(b) {
      if (!b || !b.nm) return
      uni.showLoading({ title: '查找中…' })
      try {
        const list = await searchMovies(b.nm)
        uni.hideLoading()
        if (list && list.length) {
          uni.navigateTo({ url: '/pages/detail/detail?id=' + list[0].id })
        } else {
          uni.showToast({ title: '未找到该片详情', icon: 'none' })
        }
      } catch (e) {
        uni.hideLoading()
        uni.showToast({ title: '未找到该片详情', icon: 'none' })
      }
    },
    openMovie(m) {
      if (m && m.id) uni.navigateTo({ url: '/pages/detail/detail?id=' + m.id })
    }
  }
}
</script>

<style lang="scss" scoped>
.page {
  min-height: 100vh;
  padding-bottom: calc(48rpx + var(--window-bottom, 0px));
  background: $paper;
}

/* ---------------- 顶栏 ---------------- */
.nav {
  display: flex;
  align-items: center;
  padding: 16rpx 28rpx 8rpx;
}

.navback {
  width: 68rpx;
  height: 68rpx;
  border: $bd-thin;
  border-radius: 50%;
  background: $white;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: $shadow-xs;
}

.navback-t {
  font-size: 44rpx;
  font-weight: 900;
  line-height: 1;
  color: $ink;
  margin-top: -8rpx;
}

.navmid {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.navmid-cn {
  font-size: 40rpx;
  font-weight: 900;
  letter-spacing: 6rpx;
  color: $ink;
}

.navmid-en {
  font-family: $font-mono;
  font-size: 18rpx;
  letter-spacing: 4rpx;
  color: $gray-1;
}

/* ---------------- 分栏 ---------------- */
.tabs {
  display: flex;
  margin: 16rpx 28rpx 4rpx;
  border: $bd-thin;
  border-radius: 999rpx;
  overflow: hidden;
  background: $white;
  box-shadow: $shadow-xs;
}

.tab {
  flex: 1;
  height: 76rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}

.tab.on {
  background: $ink;
}

.tab-t {
  font-size: 26rpx;
  font-weight: 900;
  color: $ink;
}

.tab.on .tab-t {
  color: $yellow;
}

/* ---------------- 大盘 ---------------- */
.market {
  margin: 24rpx 28rpx 0;
  padding: 28rpx 32rpx;
  background: $yellow;
  border: $bd;
  border-radius: 20rpx;
  box-shadow: $shadow-sm;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
}

.market-l {
  display: flex;
  flex-direction: column;
}

.market-date {
  font-family: $font-mono;
  font-size: 22rpx;
  font-weight: 700;
  color: $ink;
}

.market-label {
  margin-top: 8rpx;
  font-size: 26rpx;
  font-weight: 900;
  color: $ink;
}

.market-r {
  display: flex;
  align-items: baseline;
}

.market-num {
  font-family: $font-mono;
  font-size: 62rpx;
  font-weight: 900;
  line-height: 1;
  color: $ink;
}

.market-unit {
  margin-left: 8rpx;
  font-size: 24rpx;
  font-weight: 900;
  color: $ink;
}

/* ---------------- 卡片 ---------------- */
.card {
  margin: 24rpx 28rpx 0;
  padding: 24rpx 24rpx 20rpx;
  background: $white;
  border: $bd;
  border-radius: 20rpx;
  box-shadow: $shadow-sm;
}

.cardhead {
  display: flex;
  align-items: center;
  padding-bottom: 16rpx;
  border-bottom: 3rpx dashed rgba(20, 17, 16, 0.25);
}

.cardtitle {
  font-size: 30rpx;
  font-weight: 900;
  letter-spacing: 2rpx;
  color: $ink;
}

.cardsub {
  margin-left: auto;
  font-family: $font-mono;
  font-size: 18rpx;
  letter-spacing: 2rpx;
  color: $gray-1;
}

/* 图表切换 */
.seg {
  margin-left: auto;
  display: flex;
  border: 3rpx solid $ink;
  border-radius: 999rpx;
  overflow: hidden;
}

.segitem {
  padding: 6rpx 22rpx;
  background: $white;
}

.segitem.on {
  background: $ink;
}

.segitem-t {
  font-size: 18rpx;
  font-weight: 900;
  color: $ink;
}

.segitem.on .segitem-t {
  color: $yellow;
}

.charts {
  height: 470rpx;
  padding: 10rpx 4rpx 0;
}

.charts-empty {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.charts-empty-t {
  font-size: 24rpx;
  color: $gray-1;
}

.hint {
  display: block;
  margin-top: 8rpx;
  font-family: $font-mono;
  font-size: 17rpx;
  color: $gray-2;
}

/* ---------------- 表格 ---------------- */
.thead {
  display: flex;
  align-items: center;
  padding: 16rpx 0 10rpx;
}

.th {
  font-size: 18rpx;
  font-weight: 900;
  color: $gray-1;
}

.th-rank {
  width: 48rpx;
}

.th-name {
  flex: 1;
}

.th-y {
  width: 116rpx;
  text-align: right;
}

.th-total {
  width: 128rpx;
  text-align: right;
}

.th-pct {
  width: 96rpx;
  text-align: right;
}

.trow {
  display: flex;
  align-items: center;
  padding: 20rpx 0;
  border-top: 2rpx solid rgba(20, 17, 16, 0.1);
}

.td-rank {
  width: 48rpx;
  font-family: $font-mono;
  font-size: 26rpx;
  font-weight: 900;
  color: $gray-1;
}

.td-rank.rk1 {
  color: $magenta;
}

.td-rank.rk2 {
  color: $violet;
}

.td-rank.rk3 {
  color: $mint;
}

.td-name {
  flex: 1;
  padding-right: 12rpx;
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.td-title {
  font-size: 24rpx;
  font-weight: 900;
  color: $ink;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.td-sub {
  margin-top: 4rpx;
  font-family: $font-mono;
  font-size: 16rpx;
  color: $gray-2;
}

.td-y {
  width: 116rpx;
  text-align: right;
  font-family: $font-mono;
  font-size: 24rpx;
  font-weight: 900;
  color: $magenta;
}

.td-total {
  width: 128rpx;
  text-align: right;
  font-family: $font-mono;
  font-size: 21rpx;
  font-weight: 700;
  color: $ink;
}

.td-pct {
  width: 96rpx;
  text-align: right;
  font-family: $font-mono;
  font-size: 21rpx;
  color: $gray-1;
}

.empty {
  padding: 48rpx 0;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.empty-t {
  font-size: 24rpx;
  font-weight: 900;
  color: $ink;
}

.empty-s {
  margin-top: 8rpx;
  font-size: 20rpx;
  color: $gray-1;
}

/* ---------------- 上映日历 ---------------- */
.calcard {
  padding-bottom: 8rpx;
  overflow: hidden;
}

/* uni-calendar 波普化改造（覆盖组件内部样式） */
.calcard :deep(.uni-calendar__content) {
  background: transparent;
}

.calcard :deep(.uni-calendar__header) {
  height: 88rpx;
  border-bottom: 3rpx dashed rgba(20, 17, 16, 0.35);
}

.calcard :deep(.uni-calendar__header-text) {
  width: auto;
  min-width: 240rpx;
  font-family: $font-mono;
  font-size: 28rpx;
  font-weight: 900;
  letter-spacing: 3rpx;
  color: $ink;
}

.calcard :deep(.uni-calendar__header-btn-box) {
  width: 62rpx;
  height: 62rpx;
  border: 3rpx solid $ink;
  border-radius: 50%;
  background: $yellow;
  box-shadow: 3rpx 3rpx 0 rgba(20, 17, 16, 0.85);
}

.calcard :deep(.uni-calendar__header-btn) {
  width: 14rpx;
  height: 14rpx;
  border-left: 4rpx solid $ink;
  border-top: 4rpx solid $ink;
}

.calcard :deep(.uni-calendar__backtoday) {
  top: 50%;
  transform: translateY(-50%);
  height: 46rpx;
  line-height: 42rpx;
  padding: 0 18rpx;
  font-size: 18rpx;
  font-weight: 900;
  color: $ink;
  background: $cyan;
  border: 3rpx solid $ink;
  border-radius: 999rpx;
}

/* 星期栏：黑底米色字 */
.calcard :deep(.uni-calendar__weeks-day) {
  height: 58rpx;
  background: $ink;
  border-bottom: 3rpx solid $ink;
}

.calcard :deep(.uni-calendar__weeks-day-text) {
  font-size: 20rpx;
  font-weight: 900;
  letter-spacing: 2rpx;
  color: $paper;
}

.calcard :deep(.uni-calendar__weeks) {
  align-items: center;
}

.calcard :deep(.uni-calendar-item__weeks-box) {
  padding: 6rpx 0;
}

/* 单元格宽度改成百分比，避免 7 列固定 100rpx 撑出右侧 */
.calcard :deep(.uni-calendar-item__weeks-box-item) {
  width: 100%;
  height: 90rpx;
}

/* 日期：等宽数字 */
.calcard :deep(.uni-calendar-item__weeks-box-text) {
  font-family: $font-mono;
  font-size: 24rpx;
  font-weight: 900;
  color: $ink;
}

.calcard :deep(.uni-calendar-item__weeks-lunar-text) {
  font-size: 16rpx;
  color: $gray-1;
}

/* 今天：黄底黑字 */
.calcard :deep(.uni-calendar-item--isDay) {
  background-color: $yellow !important;
  color: $ink !important;
  opacity: 1 !important;
  border-radius: 14rpx;
}

.calcard :deep(.uni-calendar-item--isDay-text) {
  color: $ink !important;
  font-weight: 900;
}

/* 选中：品红底白字 */
.calcard :deep(.uni-calendar-item--checked) {
  background-color: $magenta !important;
  color: $white !important;
  opacity: 1 !important;
  border-radius: 14rpx;
}

/* 有影片的日期：青色打点 */
.calcard :deep(.uni-calendar-item__weeks-box-circle) {
  background-color: $cyan;
  border: 2rpx solid $ink;
}

/* 日期下方的「N部」 */
.calcard :deep(.uni-calendar-item--extra) {
  color: $magenta;
  font-weight: 900;
  opacity: 1;
}

.dayitem {
  display: flex;
  align-items: center;
  padding: 20rpx 0;
  border-top: 2rpx solid rgba(20, 17, 16, 0.1);
}

.dayposter {
  width: 108rpx;
  height: 154rpx;
  flex: none;
  border: 3rpx solid $ink;
  border-radius: 10rpx;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 3rpx 3rpx 0 rgba(20, 17, 16, 0.85);
}

.dayimg {
  width: 100%;
  height: 100%;
}

.dayglyph {
  font-size: 44rpx;
  font-weight: 900;
  color: $ink;
  opacity: 0.5;
}

.dayinfo {
  flex: 1;
  min-width: 0;
  padding: 0 18rpx;
  display: flex;
  flex-direction: column;
}

.daytitle {
  font-size: 26rpx;
  font-weight: 900;
  color: $ink;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.daymeta {
  margin-top: 8rpx;
  font-size: 20rpx;
  color: $gray-1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.daymeta2 {
  margin-top: 4rpx;
  font-family: $font-mono;
  font-size: 16rpx;
  color: $gray-2;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dayrate {
  font-family: $font-mono;
  font-size: 26rpx;
  font-weight: 900;
  color: $magenta;
}

.dayrate.wait {
  font-size: 20rpx;
  color: $gray-2;
}

.foot {
  margin: 36rpx 0 12rpx;
  text-align: center;
  font-family: $font-mono;
  font-size: 18rpx;
  letter-spacing: 2rpx;
  color: $gray-2;
}

/* 午夜场：反色底块换成深底 + 米白描边，避免米白底配米白字 */
.theme-night .tab.on,
.theme-night .segitem.on {
  background: $paper;
  box-shadow: inset 0 0 0 2rpx $ink;
}
</style>
