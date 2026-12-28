<template>
  <view class="page" :class="themeClass">
    <view class="back" :style="{ top: statusBar + 10 + 'px' }" @click="back">
      <text class="back-arrow">←</text>
    </view>
    <view :style="{ height: statusBar + 'px' }"></view>

    <view class="head">
      <text class="h1">播客搜索</text>
      <text class="hsub">PODCAST SEARCH</text>
    </view>

    <!-- 搜索框（放在频道之前，先搜后逛） -->
    <view class="searchbar">
      <text class="sicon">⌕</text>
      <input
        class="sinput"
        v-model="keyword"
        placeholder="搜单集标题 / 频道名"
        placeholder-class="sph"
        confirm-type="search"
      />
      <view v-if="keyword" class="sclear" @click="keyword = ''">
        <text class="sclear-t">✕</text>
      </view>
    </view>

    <!-- 频道区：横滑，点进频道看全部节目 -->
    <view class="chblock">
      <view class="chhead">
        <text class="chtitle">频道</text>
        <text class="chsub">CHANNELS</text>
      </view>
      <scroll-view class="chscroll" scroll-x :enable-flex="true">
        <view class="chrow">
          <view
            v-for="c in shownChannels"
            :key="c.feedUrl"
            class="chcard"
            hover-class="chcard-hover"
            :hover-stay-time="60"
            @click="openChannel(c)"
          >
            <view class="chcover">
              <image v-if="c.artwork" class="chimg" :src="c.artwork" mode="aspectFill" />
              <text v-else class="chg">播</text>
            </view>
            <text class="chname">{{ c.name }}</text>
          </view>
          <!-- 全部频道入口 -->
          <view class="chcard" hover-class="chcard-hover" :hover-stay-time="60" @click="goAllChannels">
            <view class="chcover all">
              <text class="all-t">全部</text>
              <text class="all-s">ALL ›</text>
            </view>
            <text class="chname">全部频道</text>
          </view>
        </view>
      </scroll-view>
    </view>

    <!-- 筛选：时长 -->
    <view class="frow">
      <text class="flabel">时长</text>
      <view class="fchips">
        <view
          v-for="d in durOptions"
          :key="d.label"
          class="chip"
          :class="{ on: dur === d.label }"
          @click="dur = d.label"
        >
          <text class="chip-t">{{ d.label }}</text>
        </view>
      </view>
    </view>

    <!-- 筛选：排序 -->
    <view class="frow">
      <text class="flabel">排序</text>
      <view class="fchips">
        <view
          v-for="s in sortOptions"
          :key="s"
          class="chip sortchip"
          :class="{ on: sortBy === s }"
          @click="sortBy = s"
        >
          <text class="chip-t">{{ s }}</text>
        </view>
      </view>
    </view>

    <text class="count">共 {{ filtered.length }} 期节目</text>

    <!-- 结果列表（分页展示，避免一次渲染几百条） -->
    <view class="list">
      <view
        v-for="(it, i) in pagedList"
        :key="it.feedUrl + '-' + it.idx"
        class="item"
        hover-class="item-hover"
        :hover-stay-time="60"
        @click="openEpisode(it)"
      >
        <view class="it-cover">
          <image v-if="it.artwork" class="it-img" :src="it.artwork" mode="aspectFill" />
          <text v-else class="it-g">播</text>
          <view class="it-play">
            <text class="it-play-t">▶</text>
          </view>
        </view>
        <view class="it-body">
          <text class="it-title">{{ it.title }}</text>
          <view class="it-meta">
            <text class="it-chan">{{ it.channel }}</text>
            <text v-if="it.duration" class="it-dur">{{ it.duration }}</text>
            <text class="it-date">{{ it.date }}</text>
          </view>
        </view>
        <text class="it-no">{{ (page - 1) * pageSize + i + 1 }}</text>
      </view>
    </view>

    <!-- 分页 -->
    <view v-if="filtered.length > pageSize" class="pager">
      <view class="pg-btn" :class="{ off: page <= 1 }" hover-class="pg-hover" @click="prevPage">
        <text class="pg-t">‹ 上一页</text>
      </view>
      <text class="pg-info">{{ page }} / {{ pageCount }}</text>
      <view
        class="pg-btn"
        :class="{ off: page >= pageCount }"
        hover-class="pg-hover"
        @click="nextPage"
      >
        <text class="pg-t">下一页 ›</text>
      </view>
    </view>

    <view v-if="!filtered.length && loaded" class="empty">
      <text class="empty-t">没有匹配的节目，换个关键词试试</text>
    </view>

    <view v-if="!loaded" class="loading">
      <text class="loading-t">正在拉取全部频道节目…</text>
    </view>
  </view>
</template>

<script>
import { getPodcastEpisodesGrouped, getPodcastShows } from '@/api/movie'

export default {
  data() {
    return {
      statusBar: 0,
      keyword: '',
      dur: '不限',
      sortBy: '最新',
      page: 1,
      pageSize: 10,
      channels: [],
      groups: [],
      loaded: false
    }
  },
  computed: {
    // 频道横滑区只显示前 8 个，其余去全部频道页看
    shownChannels() {
      return (this.channels || []).slice(0, 8)
    },
    durOptions() {
      return [
        { label: '不限', min: 0, max: Infinity },
        { label: '30 分钟内', min: 0, max: 1800 },
        { label: '30-60 分钟', min: 1800, max: 3600 },
        { label: '1 小时以上', min: 3600, max: Infinity }
      ]
    },
    sortOptions() {
      return ['最新', '最长']
    },
    filtered() {
      const kw = this.keyword.trim().toLowerCase()
      const dOpt = this.durOptions.find((d) => d.label === this.dur) || this.durOptions[0]
      let list = []
      this.groups.forEach((g) => {
        g.episodes.forEach((ep, idx) => {
          if (kw) {
            const hit =
              ep.title.toLowerCase().indexOf(kw) >= 0 ||
              g.channel.toLowerCase().indexOf(kw) >= 0
            if (!hit) return
          }
          const sec = ep.seconds || 0
          if (this.dur !== '不限') {
            // 无时长信息的集数只在「不限」下展示
            if (!sec) return
            if (sec < dOpt.min || sec >= dOpt.max) return
          }
          list.push({
            feedUrl: g.feedUrl,
            channel: g.channel,
            artwork: g.artwork,
            idx,
            title: ep.title,
            duration: ep.duration,
            date: ep.date,
            seconds: ep.seconds,
            ts: ep.ts
          })
        })
      })
      if (this.sortBy === '最长') {
        list.sort((a, b) => (b.seconds || 0) - (a.seconds || 0))
      } else {
        // RSS 本身按时间倒序，交错合并时保持各频道新旧顺序
        list.sort((a, b) => (b.ts || 0) - (a.ts || 0))
      }
      return list
    },
    pageCount() {
      return Math.max(1, Math.ceil(this.filtered.length / this.pageSize))
    },
    pagedList() {
      const start = (this.page - 1) * this.pageSize
      return this.filtered.slice(start, start + this.pageSize)
    }
  },
  watch: {
    // 切筛选条件回到顶部，避免停留在长列表中部
    keyword() {
      this.page = 1
      uni.pageScrollTo({ scrollTop: 0, duration: 0 })
    },
    dur() {
      this.page = 1
    },
    sortBy() {
      this.page = 1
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
    prevPage() {
      if (this.page <= 1) return
      this.page -= 1
      uni.pageScrollTo({ scrollTop: 0, duration: 0 })
    },
    nextPage() {
      if (this.page >= this.pageCount) return
      this.page += 1
      uni.pageScrollTo({ scrollTop: 0, duration: 0 })
    },
    openChannel(c) {
      if (!c || !c.feedUrl) return
      uni.navigateTo({
        url: '/pages/podcast/podcast?feed=' + encodeURIComponent(c.feedUrl)
      })
    },
    goAllChannels() {
      uni.navigateTo({ url: '/pages/channels/channels' })
    },
    async load() {
      // 频道清单（轻量）先出，单集全量后到
      getPodcastShows().then((shows) => {
        if (shows) this.channels = shows
      })
      this.groups = await getPodcastEpisodesGrouped()
      this.loaded = true
      if (!this.groups.length) {
        uni.showToast({ title: '节目加载失败', icon: 'none' })
      }
    },
    openEpisode(ep) {
      if (!ep || !ep.feedUrl) return
      uni.navigateTo({
        url:
          '/pages/episode/episode?feed=' +
          encodeURIComponent(ep.feedUrl) +
          '&idx=' + ep.idx
      })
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
  padding: 140rpx 36rpx 0;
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

/* 频道横滑区 */
.chblock {
  padding: 30rpx 0 6rpx;
}

.chhead {
  display: flex;
  align-items: baseline;
  padding: 0 36rpx;
  margin-bottom: 16rpx;
}

.chtitle {
  font-size: 28rpx;
  font-weight: 900;
  color: $ink;
  margin-right: 12rpx;
}

.chsub {
  font-family: $font-mono;
  font-size: 17rpx;
  font-weight: 800;
  color: #b3ab9c;
}

.chscroll {
  width: 100%;
}

.chrow {
  display: flex;
  padding: 8rpx 36rpx 6rpx;
}

.chcard {
  flex: none;
  width: 150rpx;
  margin-right: 18rpx;
}

.chcard:last-child {
  margin-right: 0;
}

.chcard-hover {
  transform: translate(2rpx, 2rpx);
}

.chcover {
  width: 150rpx;
  height: 150rpx;
  border: 4rpx solid $ink;
  border-radius: 20rpx;
  overflow: hidden;
  background: $yellow;
  display: flex;
  align-items: center;
  justify-content: center;
  transform: rotate(-2deg);
  box-shadow: 4rpx 4rpx 0 rgba(20, 17, 16, 0.85);
}

.chimg {
  width: 100%;
  height: 100%;
}

.chg {
  font-size: 48rpx;
  font-weight: 900;
  color: $ink;
  opacity: 0.5;
}

.chname {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  margin-top: 10rpx;
  font-size: 20rpx;
  font-weight: 900;
  line-height: 1.35;
  color: $ink;
}

/* 「全部频道」入口卡 */
.chcover.all {
  background: $ink;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8rpx;
}

.all-t {
  font-size: 34rpx;
  font-weight: 900;
  color: $yellow;
  letter-spacing: 2rpx;
}

.all-s {
  font-family: $font-mono;
  font-size: 17rpx;
  font-weight: 800;
  color: $white;
}

/* 搜索框 */
.searchbar {
  display: flex;
  align-items: center;
  margin: 24rpx 36rpx 0;
  background: $white;
  border: 4rpx solid $ink;
  border-radius: 999rpx;
  padding: 16rpx 26rpx;
  box-shadow: 4rpx 4rpx 0 rgba(20, 17, 16, 0.85);
}

.sicon {
  font-size: 34rpx;
  font-weight: 900;
  color: $ink;
}

.sinput {
  flex: 1;
  margin-left: 16rpx;
  font-size: 26rpx;
  font-weight: 700;
  color: $ink;
}

.sph {
  color: #b3ab9c;
}

.sclear {
  flex: none;
  width: 44rpx;
  height: 44rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  background: $magenta;
  border: 3rpx solid $ink;
  border-radius: 50%;
}

.sclear-t {
  font-size: 20rpx;
  font-weight: 900;
  color: $white;
}

/* 筛选行 */
.frow {
  display: flex;
  align-items: center;
  margin-top: 22rpx;
  padding: 0 36rpx;
}

.flabel {
  flex: none;
  font-size: 22rpx;
  font-weight: 900;
  color: #8a8377;
  margin-right: 14rpx;
}

.fchips {
  display: flex;
}

.chip {
  flex: none;
  padding: 10rpx 20rpx;
  background: $white;
  border: 3rpx solid $ink;
  border-radius: 999rpx;
  margin-right: 12rpx;
}

.chip:last-child {
  margin-right: 0;
}

.chip.on {
  background: $yellow;
  box-shadow: 3rpx 3rpx 0 rgba(20, 17, 16, 0.85);
}

.chip-t {
  font-size: 20rpx;
  font-weight: 900;
  color: $ink;
  white-space: nowrap;
}

.sortchip.on {
  background: $violet;
}

.sortchip.on .chip-t {
  color: $white;
}

.count {
  display: block;
  padding: 24rpx 36rpx 0;
  font-family: $font-mono;
  font-size: 19rpx;
  font-weight: 800;
  color: #b3ab9c;
}

/* 结果列表 */
.list {
  padding: 16rpx 36rpx 0;
}

.item {
  display: flex;
  align-items: center;
  background: $white;
  border: 4rpx solid $ink;
  border-radius: 16rpx;
  padding: 20rpx;
  margin-bottom: 18rpx;
  box-shadow: 4rpx 4rpx 0 rgba(20, 17, 16, 0.85);
}

.item-hover {
  transform: translate(2rpx, 2rpx);
  box-shadow: 2rpx 2rpx 0 rgba(20, 17, 16, 0.85);
}

.it-cover {
  position: relative;
  flex: none;
  width: 110rpx;
  height: 110rpx;
  border: 3rpx solid $ink;
  border-radius: 14rpx;
  overflow: hidden;
  background: $violet;
  display: flex;
  align-items: center;
  justify-content: center;
}

.it-img {
  width: 100%;
  height: 100%;
}

.it-g {
  font-size: 40rpx;
  font-weight: 900;
  color: rgba(255, 255, 255, 0.7);
}

.it-play {
  position: absolute;
  right: 6rpx;
  bottom: 6rpx;
  width: 40rpx;
  height: 40rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  background: $yellow;
  border: 2rpx solid $ink;
  border-radius: 50%;
}

.it-play-t {
  font-size: 16rpx;
  font-weight: 900;
  color: $ink;
  margin-left: 2rpx;
}

.it-body {
  flex: 1;
  min-width: 0;
  margin: 0 18rpx;
}

.it-title {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  font-size: 24rpx;
  font-weight: 900;
  line-height: 1.4;
  color: $ink;
}

.it-meta {
  display: flex;
  align-items: center;
  margin-top: 10rpx;
}

.it-chan {
  flex: none;
  max-width: 55%;
  font-size: 19rpx;
  font-weight: 900;
  color: $violet;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.it-dur {
  flex: none;
  margin-left: 12rpx;
  font-size: 18rpx;
  font-weight: 700;
  color: #8a8377;
}

.it-date {
  flex: none;
  margin-left: 12rpx;
  font-family: $font-mono;
  font-size: 17rpx;
  color: #b3ab9c;
}

.it-no {
  flex: none;
  font-family: $font-mono;
  font-size: 24rpx;
  font-weight: 800;
  color: #d8d0bf;
}

/* 分页 */
.pager {
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 10rpx 36rpx 50rpx;
}

.pg-btn {
  padding: 14rpx 26rpx;
  border: $bd-thin;
  border-radius: 999rpx;
  background: $white;
  box-shadow: $shadow-xs;
}

.pg-btn.off {
  opacity: 0.35;
  box-shadow: none;
}

.pg-hover {
  transform: translate(2rpx, 2rpx);
  box-shadow: none;
}

.pg-t {
  font-size: 23rpx;
  font-weight: 800;
  color: $ink;
}

.pg-info {
  margin: 0 28rpx;
  font-family: $font-mono;
  font-size: 22rpx;
  font-weight: 700;
  color: #8a8377;
}

.empty {
  padding: 100rpx 0;
  text-align: center;
}

.empty-t {
  font-size: 26rpx;
  color: #8a8377;
}

.loading {
  padding: 100rpx 0;
  text-align: center;
}

.loading-t {
  font-size: 26rpx;
  font-weight: 700;
  color: #8a8377;
}
</style>
