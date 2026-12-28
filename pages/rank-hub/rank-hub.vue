<template>
  <view class="page" :class="themeClass" :style="{ paddingTop: statusBar + 'px' }">
    <view class="nav">
      <view class="nav-back" hover-class="pressed" @click="back">
        <text class="back-arrow">‹</text>
      </view>
      <text class="nav-title">所有榜单</text>
      <view class="nav-ph"></view>
    </view>
    <view class="sub">
      <text class="sub-t">ALL RANKINGS</text>
      <text class="sub-n">数据来自豆瓣</text>
    </view>

    <view v-for="g in groups" :key="g.name" class="group">
      <view class="ghead">
        <view class="gdots"><text class="gdots-t">{{ g.en }}</text></view>
        <text class="gtitle">{{ g.name }}</text>
      </view>
      <view class="grid">
        <view
          v-for="r in g.ranks"
          :key="r.key"
          class="card"
          hover-class="card-hover"
          :hover-stay-time="60"
          :style="{ background: r.color }"
          @click="openRank(r)"
        >
          <image v-if="r.cover" class="cover" :src="r.cover" mode="aspectFill" @error="onCoverError(r)" />
          <view class="shade"></view>
          <view class="info">
            <text class="name">{{ r.name }}</text>
            <text class="en">{{ r.en }}</text>
            <text v-if="r.topTitle" class="top">No.1 {{ r.topTitle }}</text>
            <text v-else class="top">加载中…</text>
          </view>
          <view class="go"><text class="go-t">→</text></view>
        </view>
      </view>
    </view>

    <view class="foot">RANKINGS · DOUBAN DATA</view>
  </view>
</template>

<script>
import { RANK_GROUPS, getRankCover } from '@/api/movie'

export default {
  data() {
    return {
      statusBar: 0,
      groups: RANK_GROUPS.map((g) => ({
        name: g.name,
        en: g.en,
        ranks: g.ranks.map((r) => ({ ...r, cover: '', topTitle: '' }))
      }))
    }
  },
  onLoad() {
    this.statusBar = uni.getSystemInfoSync().statusBarHeight || 0
    this.loadCovers()
  },
  methods: {
    // 并行拉每个榜单第 1 部电影的海报当封面
    async loadCovers() {
      const jobs = []
      this.groups.forEach((g, gi) => {
        g.ranks.forEach((r, ri) => {
          jobs.push(
            getRankCover(r).then(({ cover, topTitle }) => {
              // 直接改数组元素保证响应式
              this.groups[gi].ranks[ri].cover = cover
              this.groups[gi].ranks[ri].topTitle = topTitle
            })
          )
        })
      })
      await Promise.all(jobs)
    },
    // 封面加载失败（代理/CDN 偶发 4xx）时退回色块底，避免留一张空白图
    onCoverError(r) {
      r.cover = ''
    },
    openRank(r) {
      let url = '/pages/rank/rank?title=' + encodeURIComponent(r.name)
      if (r.tmdb) url += '&tmdb=' + encodeURIComponent(r.tmdb)
      else if (r.col) url += '&col=' + r.col
      else url += '&cat=' + encodeURIComponent(r.cat || '热门') + '&type=' + encodeURIComponent(r.type || '全部')
      uni.navigateTo({ url })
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
}

.nav-ph {
  width: 64rpx;
}

.sub {
  padding: 0 30rpx 8rpx;
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}

.sub-t {
  font-size: 22rpx;
  font-weight: 800;
  letter-spacing: 3rpx;
  color: #9a9384;
}

.sub-n {
  font-size: 20rpx;
  color: #b3ab9c;
}

.group {
  padding: 10rpx 30rpx 0;
}

.ghead {
  display: flex;
  align-items: center;
  margin: 22rpx 0 18rpx;
}

.gdots {
  background: #141110;
  border-radius: 8rpx;
  padding: 4rpx 10rpx;
  transform: rotate(-3deg);
}

.gdots-t {
  font-size: 16rpx;
  font-weight: 800;
  letter-spacing: 2rpx;
  color: #ffd400;
}

.gtitle {
  margin-left: 14rpx;
  font-size: 30rpx;
  font-weight: 900;
  color: #141110;
}

.grid {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-start;
}

.card {
  position: relative;
  width: 330rpx;
  height: 220rpx;
  margin-right: 30rpx;
  border: 4rpx solid #141110;
  border-radius: 24rpx;
  overflow: hidden;
  margin-bottom: 22rpx;
  box-shadow: 6rpx 6rpx 0 rgba(20, 17, 16, 0.9);
}

.card-hover {
  transform: translate(3rpx, 3rpx);
  opacity: 0.9;
}

.card:nth-child(2n) {
  margin-right: 0;
}

.cover {
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
}

.shade {
  position: absolute;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  background: linear-gradient(180deg, rgba(20, 17, 16, 0.08) 20%, rgba(20, 17, 16, 0.78) 100%);
}

.info {
  position: absolute;
  left: 20rpx;
  right: 20rpx;
  bottom: 16rpx;
}

.name {
  display: block;
  font-size: 28rpx;
  font-weight: 900;
  color: #fff;
  text-shadow: 3rpx 3rpx 0 rgba(20, 17, 16, 0.8);
}

.en {
  display: block;
  margin-top: 4rpx;
  font-size: 15rpx;
  font-weight: 800;
  letter-spacing: 2rpx;
  color: rgba(255, 255, 255, 0.85);
}

.top {
  display: block;
  margin-top: 8rpx;
  font-size: 18rpx;
  font-weight: 700;
  color: #ffd400;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.go {
  position: absolute;
  right: 14rpx;
  top: 12rpx;
  width: 44rpx;
  height: 44rpx;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.9);
  border: 3rpx solid #141110;
  display: flex;
  align-items: center;
  justify-content: center;
}

.go-t {
  font-size: 22rpx;
  font-weight: 900;
  color: #141110;
}

.foot {
  text-align: center;
  padding: 36rpx 0 20rpx;
  font-size: 16rpx;
  font-weight: 700;
  letter-spacing: 3rpx;
  color: #b3ab9c;
}

.pressed {
  opacity: 0.8;
}
</style>
