<template>
  <view class="page" :class="themeClass">
    <view :style="{ height: statusBar + 'px' }"></view>

    <!-- 顶栏 -->
    <view class="nav">
      <view class="navback" hover-class="pressed" :hover-stay-time="60" @click="back">
        <text class="navback-t">‹</text>
      </view>
      <view class="navmid">
        <text class="navmid-cn">观影团</text>
        <text class="navmid-en">CINEPHILE CLUBS</text>
      </view>
    </view>

    <!-- 城市 -->
    <view class="citycard">
      <view class="city-l">
        <text class="city-name">{{ city }}</text>
        <text class="city-sub">{{ located ? '已定位 · ' : '' }}小萝卜报名 · 实时观影团名录</text>
      </view>
      <view class="city-acts">
        <view class="city-btn" hover-class="pressed" :hover-stay-time="60" @click="locate(true)">
          <text class="city-btn-t">{{ locating ? '定位中…' : '定位' }}</text>
        </view>
        <picker
          mode="multiSelector"
          :range="pickerRange"
          :value="pickerValue"
          @columnchange="onColumnChange"
          @change="onCityChange"
        >
          <view class="city-btn ghost" hover-class="pressed" :hover-stay-time="60">
            <text class="city-btn-t ghost-t">省市 ›</text>
          </view>
        </picker>
      </view>
    </view>

    <!-- 列表 -->
    <view class="card">
      <view class="cardhead">
        <text class="cardtitle">观影团</text>
        <text class="cardsub">{{ list.length }} 个</text>
      </view>

      <view v-if="loading" class="empty">
        <text class="empty-t">正在加载观影团…</text>
      </view>

      <block v-else>
        <view
          v-for="(c, i) in list"
          :key="c.id"
          class="clubitem"
          hover-class="pressed"
          :hover-stay-time="60"
          @click="openClub(c)"
        >
          <view class="cover">
            <image
              v-if="c.logo"
              class="cover-img"
              :src="c.logo"
              mode="aspectFill"
              @error="onImgErr(i)"
            />
            <text v-else class="cover-glyph">{{ c.name.slice(0, 1) }}</text>
          </view>
          <view class="info">
            <text class="info-name">{{ c.name }}</text>
            <view class="info-meta">
              <text class="meta-ele">活动 {{ c.events }}</text>
              <text class="meta-dot">·</text>
              <text class="meta-ele">会员 {{ c.members }}</text>
            </view>
          </view>
          <view class="badge"><text class="badge-t">{{ c.events > 500 ? '活跃' : '在营' }}</text></view>
        </view>

        <view v-if="!list.length" class="empty">
          <text class="empty-t">{{ city === '全国' ? '暂无观影团数据' : city + ' 暂无观影团收录' }}</text>
          <text class="empty-s">可以切换到附近城市，或在微信搜索「小萝卜报名」小程序查找</text>
        </view>
      </block>

      <text v-if="list.length" class="hint">数据实时来自小萝卜报名；微信搜索「小萝卜报名」小程序可查看观影团详情与活动报名。</text>
    </view>

    <view class="foot">SCREEN · CLUBS · 数据来源：小萝卜报名</view>
  </view>
</template>

<script>
import { getMovieClubs, nearestCity, PROVINCES } from '@/api/clubs'

export default {
  data() {
    return {
      statusBar: 0,
      provinces: PROVINCES,
      provinceNames: PROVINCES.map((g) => g.p),
      pickerValue: [0, 0],
      city: '全国',
      list: [],
      loading: false,
      locating: false,
      located: false
    }
  },
  computed: {
    // 选择器数据：[省份列表, 当前省的城市列表]
    pickerRange() {
      const g = this.provinces[this.pickerValue[0]] || this.provinces[0]
      return [this.provinceNames, g.cities]
    }
  },
  onLoad() {
    this.statusBar = uni.getSystemInfoSync().statusBarHeight || 0
    this.load()
    this.locate(false)
  },
  methods: {
    back() {
      uni.navigateBack({
        fail: () => uni.switchTab({ url: '/pages/index/index' })
      })
    },
    // 切换省份时，城市列回到第一个
    onColumnChange(e) {
      const { column, value } = e.detail
      if (column === 0) {
        this.pickerValue = [value, 0]
      } else {
        this.pickerValue = [this.pickerValue[0], value]
      }
    },
    onCityChange(e) {
      const v = e.detail.value
      this.pickerValue = v
      const g = this.provinces[v[0]]
      this.city = g.cities[v[1]]
      this.located = false
      this.load()
    },
    // 定位：成功后自动匹配最近的收录城市
    locate(manual) {
      if (this.locating) return
      this.locating = true
      uni.getLocation({
        type: 'gcj02',
        success: (res) => {
          const name = nearestCity(res.latitude, res.longitude)
          this.locating = false
          if (!name) {
            if (manual) uni.showToast({ title: '附近暂无收录城市，请手动选择', icon: 'none' })
            return
          }
          this.city = name
          this.located = true
          this.syncPicker(name)
          this.load()
          if (manual) uni.showToast({ title: '已定位到' + name.replace('市', ''), icon: 'none' })
        },
        fail: () => {
          this.locating = false
          if (manual) uni.showToast({ title: '定位失败，请手动选择城市', icon: 'none' })
        }
      })
    },
    // 定位结果同步到省/市选择器
    syncPicker(name) {
      for (let i = 0; i < this.provinces.length; i++) {
        const j = this.provinces[i].cities.indexOf(name)
        if (j > -1) {
          this.pickerValue = [i, j]
          return
        }
      }
    },
    onImgErr(i) {
      if (this.list[i]) this.list[i].logo = ''
    },
    // 进俱乐部详情页（实时抓取）
    openClub(c) {
      uni.navigateTo({
        url: '/pages/club/club?id=' + c.id + '&name=' + encodeURIComponent(c.name)
      })
    },
    async load() {
      this.loading = true
      try {
        const list = await getMovieClubs(this.city)
        this.list = list
      } finally {
        this.loading = false
      }
    }
  }
}
</script>

<style lang="scss">
.page {
  min-height: 100vh;
  background: $paper;
  padding-bottom: 40rpx;
}

.nav {
  display: flex;
  align-items: center;
  padding: 16rpx 28rpx 8rpx;
}
.navback {
  width: 68rpx;
  height: 68rpx;
  background: var(--white, #fff);
  border: 3rpx solid $ink;
  border-radius: 999rpx;
  box-shadow: 4rpx 4rpx 0 rgba(20, 17, 16, 0.9);
  display: flex;
  align-items: center;
  justify-content: center;
}
.navback-t {
  font-size: 44rpx;
  font-weight: 900;
  line-height: 1;
  color: $ink;
  margin-top: -6rpx;
}
.navmid {
  flex: 1;
  margin-left: 20rpx;
  display: flex;
  flex-direction: column;
}
.navmid-cn {
  font-size: 34rpx;
  font-weight: 900;
  letter-spacing: 4rpx;
  color: $ink;
}
.navmid-en {
  font-size: 16rpx;
  font-weight: 800;
  letter-spacing: 3rpx;
  color: rgba(20, 17, 16, 0.45);
}

.citycard {
  margin: 20rpx 28rpx 8rpx;
  padding: 24rpx 28rpx;
  background: $yellow;
  border: $bd;
  border-radius: 20rpx;
  box-shadow: 6rpx 6rpx 0 rgba(20, 17, 16, 0.9);
  display: flex;
  align-items: center;
}
.city-l {
  flex: 1;
  display: flex;
  flex-direction: column;
}
.city-name {
  font-size: 40rpx;
  font-weight: 900;
  letter-spacing: 2rpx;
  color: $ink;
}
.city-sub {
  margin-top: 6rpx;
  font-size: 18rpx;
  font-weight: 700;
  color: rgba(20, 17, 16, 0.6);
}
.city-acts {
  flex: none;
  display: flex;
  align-items: center;
}
.city-btn {
  padding: 10rpx 20rpx;
  background: $ink;
  border: 3rpx solid $ink;
  border-radius: 999rpx;
}
.city-btn.ghost {
  margin-left: 12rpx;
  background: var(--white, #fff);
}
.city-btn-t {
  font-size: 20rpx;
  font-weight: 900;
  color: $yellow;
}
.city-btn-t.ghost-t {
  color: $ink;
}

.card {
  margin: 20rpx 28rpx 0;
  padding: 24rpx 24rpx 20rpx;
  background: var(--white, #fff);
  border: $bd;
  border-radius: 20rpx;
  box-shadow: 6rpx 6rpx 0 rgba(20, 17, 16, 0.9);
}
.cardhead {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 12rpx;
}
.cardtitle {
  font-size: 30rpx;
  font-weight: 900;
  letter-spacing: 2rpx;
  color: $ink;
}
.cardsub {
  font-size: 18rpx;
  font-weight: 800;
  letter-spacing: 1rpx;
  color: rgba(20, 17, 16, 0.45);
}

.clubitem {
  display: flex;
  align-items: center;
  padding: 18rpx 0;
  border-bottom: 2rpx dashed rgba(20, 17, 16, 0.15);
}
.clubitem:last-of-type {
  border-bottom: none;
}
.cover {
  width: 88rpx;
  height: 88rpx;
  flex: none;
  border: 3rpx solid $ink;
  border-radius: 16rpx;
  background: $cyan;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}
.cover-img {
  width: 100%;
  height: 100%;
}
.cover-glyph {
  font-size: 40rpx;
  font-weight: 900;
  color: $ink;
}
.info {
  flex: 1;
  margin-left: 20rpx;
  display: flex;
  flex-direction: column;
}
.info-name {
  font-size: 28rpx;
  font-weight: 900;
  color: $ink;
}
.info-meta {
  margin-top: 8rpx;
  display: flex;
  align-items: center;
}
.meta-ele {
  font-size: 19rpx;
  font-weight: 700;
  color: rgba(20, 17, 16, 0.5);
}
.meta-dot {
  margin: 0 8rpx;
  font-size: 19rpx;
  color: rgba(20, 17, 16, 0.3);
}
.badge {
  flex: none;
  padding: 6rpx 14rpx;
  background: $yellow;
  border: 2rpx solid $ink;
  border-radius: 999rpx;
  transform: rotate(-2deg);
}
.badge-t {
  font-size: 17rpx;
  font-weight: 900;
  color: $ink;
}

.empty {
  padding: 40rpx 0;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.empty-t {
  font-size: 24rpx;
  font-weight: 800;
  color: rgba(20, 17, 16, 0.55);
}
.empty-s {
  margin-top: 8rpx;
  font-size: 20rpx;
  color: rgba(20, 17, 16, 0.35);
}

.hint {
  margin-top: 16rpx;
  font-size: 18rpx;
  line-height: 1.6;
  color: rgba(20, 17, 16, 0.45);
}

.foot {
  margin-top: 36rpx;
  text-align: center;
  font-size: 17rpx;
  font-weight: 800;
  letter-spacing: 2rpx;
  color: rgba(20, 17, 16, 0.3);
}
</style>
