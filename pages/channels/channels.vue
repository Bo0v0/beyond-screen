<template>
  <view class="page" :class="themeClass">
    <view class="back" :style="{ top: statusBar + 10 + 'px' }" @click="back">
      <text class="back-arrow">←</text>
    </view>
    <view :style="{ height: statusBar + 'px' }"></view>

    <view class="head">
      <text class="h1">全部频道</text>
      <text class="hsub">ALL CHANNELS · {{ list.length }}</text>
    </view>

    <!-- 片库式横条卡：左封面 + 右最近三期 + 下部信息 -->
    <view class="list">
      <view
        v-for="g in list"
        :key="g.feedUrl"
        class="card"
        hover-class="card-hover"
        :hover-stay-time="60"
        @click="openChannel(g)"
      >
        <view class="ctop">
          <view class="cleft">
            <image v-if="g.artwork" class="cpic" :src="g.artwork" mode="aspectFill" />
            <text v-else class="cg">播</text>
          </view>
          <view class="cright">
            <text class="crt">最近节目</text>
            <view
              v-for="(ep, i) in g.episodes.slice(0, 3)"
              :key="i"
              class="eprow"
              hover-class="eprow-hover"
              :hover-stay-time="60"
              @click.stop="openEp(g, i)"
            >
              <view class="epno">
                <text class="epno-t">{{ i + 1 }}</text>
              </view>
              <text class="ept">{{ ep.title }}</text>
            </view>
            <!-- 统计：总期数 + 最近更新（RSS 无关注人数，不造假数据） -->
            <view class="stat">
              <text class="stat-t">共 {{ g.episodes.length }} 期</text>
              <text v-if="g.episodes.length && g.episodes[0].date" class="stat-t">· 更新至 {{ shortDate(g.episodes[0].date) }}</text>
            </view>
          </view>
        </view>
        <view class="cbody">
          <view class="cnav">
            <text class="cname">{{ g.channel }}</text>
            <text v-if="g.artist" class="cmeta">{{ g.artist }}</text>
          </view>
          <text v-if="g.desc" class="cdesc">{{ g.desc }}</text>
        </view>
      </view>
    </view>

    <view v-if="!list.length" class="loading">
      <text class="loading-t">正在加载频道…</text>
    </view>
  </view>
</template>

<script>
import { getPodcastEpisodesGrouped, getPodcastShows } from '@/api/movie'

export default {
  data() {
    return {
      statusBar: 0,
      list: []
    }
  },
  onLoad() {
    this.statusBar = uni.getSystemInfoSync().statusBarHeight || 0
    this.load()
  },
  methods: {
    back() {
      uni.navigateBack()
    },
    async load() {
      const [groups, shows] = await Promise.all([
        getPodcastEpisodesGrouped(),
        getPodcastShows()
      ])
      if (!groups.length) return
      const artistMap = {}
      ;(shows || []).forEach((s) => {
        artistMap[s.feedUrl] = s.artist || ''
      })
      this.list = groups.map((g) => ({
        ...g,
        artist: artistMap[g.feedUrl] || ''
      }))
    },
    openChannel(g) {
      if (!g || !g.feedUrl) return
      uni.navigateTo({
        url: '/pages/podcast/podcast?feed=' + encodeURIComponent(g.feedUrl)
      })
    },
    openEp(g, idx) {
      if (!g || !g.feedUrl) return
      uni.navigateTo({
        url:
          '/pages/episode/episode?feed=' +
          encodeURIComponent(g.feedUrl) +
          '&idx=' + idx
      })
    },
    // 「11 Nov 2025」→「2025-11-06」样式截取
    shortDate(d) {
      if (!d) return ''
      return d.trim().split(' ').slice(-1)[0]
    }
  }
}
</script>

<style lang="scss">
.page {
  min-height: 100vh;
  background: $paper;
  padding-bottom: 60rpx;
}

.back {
  position: fixed;
  left: 24rpx;
  z-index: 20;
  width: 72rpx;
  height: 72rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  background: $white;
  border: $bd-thin;
  border-radius: 50%;
  box-shadow: 4rpx 4rpx 0 rgba(20, 17, 16, 0.85);
}

.back-arrow {
  font-size: 34rpx;
  font-weight: 900;
  color: $ink;
}

.head {
  padding: 140rpx 36rpx 20rpx;
}

.h1 {
  display: block;
  font-size: 52rpx;
  font-weight: 900;
  color: $ink;
  letter-spacing: -2rpx;
}

.hsub {
  font-family: $font-mono;
  font-size: 20rpx;
  font-weight: 800;
  color: #b3ab9c;
}

/* 片库式横条卡 */
.list {
  padding: 10rpx 36rpx 0;
}

.card {
  background: $white;
  border: $bd-thin;
  border-radius: 18rpx;
  padding: 22rpx;
  margin-bottom: 24rpx;
  box-shadow: 5rpx 5rpx 0 rgba(20, 17, 16, 0.85);
}

.card-hover {
  transform: translate(2rpx, 2rpx);
  box-shadow: 3rpx 3rpx 0 rgba(20, 17, 16, 0.85);
}

/* 上部：左封面 + 右单集列表 */
.ctop {
  display: flex;
  align-items: stretch;
}

.cleft {
  flex: none;
  width: 220rpx;
  height: 220rpx;
  border: 3rpx solid $ink;
  border-radius: 14rpx;
  overflow: hidden;
  background: $yellow;
  display: flex;
  align-items: center;
  justify-content: center;
}

.cpic {
  width: 100%;
  height: 100%;
}

.cg {
  font-size: 56rpx;
  font-weight: 900;
  color: $ink;
  opacity: 0.5;
}

.cright {
  flex: 1;
  min-width: 0;
  margin-left: 20rpx;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.crt {
  font-family: $font-mono;
  font-size: 17rpx;
  font-weight: 800;
  color: #b3ab9c;
  letter-spacing: 2rpx;
  margin-bottom: 12rpx;
}

.eprow {
  display: flex;
  align-items: center;
  margin-bottom: 10rpx;
}

.eprow:last-child {
  margin-bottom: 0;
}

.eprow-hover {
  opacity: 0.7;
}

.epno {
  flex: none;
  width: 36rpx;
  height: 36rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  background: $yellow;
  border: 2rpx solid $ink;
  border-radius: 8rpx;
  transform: rotate(-3deg);
  margin-right: 12rpx;
}

.epno-t {
  font-family: $font-mono;
  font-size: 17rpx;
  font-weight: 800;
  color: $ink;
}

.ept {
  flex: 1;
  min-width: 0;
  font-size: 20rpx;
  font-weight: 900;
  line-height: 1.35;
  color: $ink;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
}

/* 统计行 */
.stat {
  display: flex;
  align-items: center;
  margin-top: 14rpx;
  flex-wrap: wrap;
}

.stat-t {
  font-family: $font-mono;
  font-size: 18rpx;
  font-weight: 800;
  color: $magenta;
  margin-right: 10rpx;
}

/* 下部：频道名 / 主播 / 简介 */
.cbody {
  margin-top: 18rpx;
}

/* 频道名与主播同行 */
.cnav {
  display: flex;
  align-items: baseline;
}

.cname {
  font-size: 30rpx;
  font-weight: 900;
  color: $ink;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.cmeta {
  flex: none;
  margin-left: 14rpx;
  font-size: 20rpx;
  font-weight: 700;
  color: $violet;
}

.cdesc {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  margin-top: 10rpx;
  font-size: 21rpx;
  font-weight: 600;
  line-height: 1.6;
  color: #8a8377;
}

.loading {
  padding: 120rpx 0;
  text-align: center;
}

.loading-t {
  font-size: 26rpx;
  font-weight: 700;
  color: #8a8377;
}
</style>
