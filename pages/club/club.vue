<template>
  <view class="page" :class="themeClass">
    <view :style="{ height: statusBar + 'px' }"></view>

    <view class="nav">
      <view class="navback" hover-class="pressed" :hover-stay-time="60" @click="back">
        <text class="navback-t">‹</text>
      </view>
      <view class="navmid">
        <text class="navmid-cn">{{ (club && club.name) || '观影团' }}</text>
        <text class="navmid-en">CLUB · LIVE</text>
      </view>
    </view>

    <view v-if="loading" class="empty">
      <text class="empty-t">正在加载观影团…</text>
    </view>

    <block v-else>
      <!-- 资料 -->
      <view v-if="club" class="hero">
        <view class="hero-top">
          <view class="avatar">
            <image
              v-if="club.logo && !logoErr"
              class="avatar-img"
              :src="club.logo"
              mode="aspectFill"
              @error="logoErr = true"
            />
            <text v-else class="avatar-glyph">{{ club.name.slice(0, 1) }}</text>
          </view>
          <view class="hero-info">
            <text class="hero-name">{{ club.name }}</text>
            <text class="hero-city">{{ club.city || '—' }}</text>
            <view class="hero-stats">
              <view class="stat">
                <text class="stat-num">{{ club.events }}</text>
                <text class="stat-label">活动</text>
              </view>
              <view class="stat">
                <text class="stat-num">{{ club.members }}</text>
                <text class="stat-label">会员</text>
              </view>
            </view>
          </view>
        </view>
        <text v-if="club.desc" class="hero-desc">{{ club.desc }}</text>

        <view class="jump" hover-class="pressed" :hover-stay-time="60" @click="openWeapp">
          <text class="jump-t">打开小萝卜报名 ›</text>
          <text class="jump-s">在小程序内看完整介绍与报名</text>
        </view>
      </view>

      <!-- 联系方式 -->
      <view v-if="club" class="card">
        <view class="cardhead">
          <text class="cardtitle">加入 / 联系</text>
          <text class="cardsub">CONTACT</text>
        </view>
        <view v-if="club.official" class="row">
          <text class="row-k">公众号</text>
          <text class="row-v">{{ club.official }}</text>
          <view class="row-btn" hover-class="pressed" @click="copy(club.official)">
            <text class="row-btn-t">复制</text>
          </view>
        </view>
        <view v-if="club.wechat" class="row">
          <text class="row-k">微信号</text>
          <text class="row-v">{{ club.wechat }}</text>
          <view class="row-btn" hover-class="pressed" @click="copy(club.wechat)">
            <text class="row-btn-t">复制</text>
          </view>
        </view>
        <view v-if="club.phone" class="row">
          <text class="row-k">电话</text>
          <text class="row-v">{{ club.phone }}</text>
          <view class="row-btn" hover-class="pressed" @click="call(club.phone)">
            <text class="row-btn-t">拨打</text>
          </view>
        </view>
        <text class="hint">复制公众号名或微信号后，到微信搜索即可关注 / 加好友，进群看排期与接龙。</text>
      </view>

      <!-- 活动时间轴：时间 + 活动 + 海报 + 简介 -->
      <view class="card">
        <view class="cardhead">
          <text class="cardtitle">活动时间轴</text>
          <text class="cardsub">{{ events.length }} 场 · TIMELINE</text>
        </view>

        <timeline
          v-if="timelineData.length"
          :timeline-data="timelineData"
          theme-color="#FF2D7A"
          @item-click="openEvent"
        />

        <view v-else class="empty">
          <text class="empty-t">暂无进行中的活动</text>
          <text class="empty-s">可关注公众号查看往期</text>
        </view>
      </view>

      <text class="src">数据实时来自小萝卜报名 · 报名请前往其小程序</text>
    </block>

    <view class="foot">SCREEN · CLUB · 数据来源：小萝卜报名</view>
  </view>
</template>

<script>
import { getClubDetail, getClubEvents } from '@/api/clubs'
import Timeline from '@/components/timeline/timeline.vue'

const WEEK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

export default {
  components: { Timeline },
  data() {
    return {
      statusBar: 0,
      id: '',
      club: null,
      events: [],
      loading: true,
      logoErr: false
    }
  },
  computed: {
    // 插件「多功能日志时间轴」数据格式：time / version / title / content / highlight / tags / images
    timelineData() {
      return this.events.map((e) => {
        const d = new Date(e.start)
        const ok = !isNaN(d.getTime())
        const ymd = ok
          ? d.getFullYear() + '-' + this.pad(d.getMonth() + 1) + '-' + this.pad(d.getDate())
          : ''
        const tags = [{ text: this.statusText(e.status), type: 'feature', color: '#FF2D7A' }]
        if (e.price) tags.push({ text: '¥' + e.price, type: 'other', color: '#7B4DFF' })
        tags.push({ text: e.joined + '/' + e.total, type: 'optimization', color: '#141110' })
        return {
          time: ymd,
          version: ok ? WEEK[d.getDay()] + ' ' + this.pad(d.getHours()) + ':' + this.pad(d.getMinutes()) : '',
          title: e.title,
          content: [e.place, e.desc].filter(Boolean).join(' · '),
          highlight: e.status !== 'SUCCESS',
          collapsed: true,
          tags,
          images: e.poster ? [{ url: e.poster }] : [],
          links: []
        }
      })
    }
  },
  onLoad(options) {
    this.statusBar = uni.getSystemInfoSync().statusBarHeight || 0
    this.id = (options && options.id) || ''
    this.load()
  },
  methods: {
    back() {
      uni.navigateBack({
        fail: () => uni.switchTab({ url: '/pages/index/index' })
      })
    },
    async load() {
      if (!this.id) {
        this.loading = false
        return
      }
      this.loading = true
      const [club, events] = await Promise.all([getClubDetail(this.id), getClubEvents(this.id)])
      this.club = club
      this.events = events || []
      this.loading = false
    },
    pad(n) {
      return n < 10 ? '0' + n : '' + n
    },
    statusText(s) {
      if (s === 'SUCCESS') return '已结束'
      if (s === 'WAITING_FOR_SHIPPING') return '待发货'
      return '报名中'
    },
    copy(t) {
      uni.setClipboardData({
        data: t,
        success: () => uni.showToast({ title: '已复制，去微信搜索', icon: 'none' })
      })
    },
    call(p) {
      const n = String(p).replace(/[^\d]/g, '')
      if (n) uni.makePhoneCall({ phoneNumber: n })
    },
    // 点击活动卡：跳到小萝卜报名的该俱乐部页（活动报名入口在其页面内）
    openEvent() {
      this.openWeapp()
    },
    // 跳转到小萝卜报名小程序内的俱乐部页
    openWeapp() {
      uni.navigateToMiniProgram({
        appId: 'wx7ce5b8ce4b97b06b',
        path: 'pages/orgcover/orgcover?orgId=' + this.id,
        fail: () => {
          uni.showToast({ title: '跳转失败，请在微信搜索「小萝卜报名」', icon: 'none' })
        }
      })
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
  font-size: 32rpx;
  font-weight: 900;
  letter-spacing: 2rpx;
  color: $ink;
}
.navmid-en {
  font-size: 16rpx;
  font-weight: 800;
  letter-spacing: 3rpx;
  color: rgba(20, 17, 16, 0.45);
}

.hero {
  margin: 20rpx 28rpx 0;
  padding: 26rpx;
  background: $yellow;
  border: $bd;
  border-radius: 20rpx;
  box-shadow: 6rpx 6rpx 0 rgba(20, 17, 16, 0.9);
}
.hero-top {
  display: flex;
  align-items: center;
}
.avatar {
  width: 128rpx;
  height: 128rpx;
  flex: none;
  border: 4rpx solid $ink;
  border-radius: 20rpx;
  background: $cyan;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}
.avatar-img {
  width: 100%;
  height: 100%;
}
.avatar-glyph {
  font-size: 56rpx;
  font-weight: 900;
  color: $ink;
}
.hero-info {
  flex: 1;
  margin-left: 24rpx;
  display: flex;
  flex-direction: column;
}
.hero-name {
  font-size: 36rpx;
  font-weight: 900;
  color: $ink;
}
.hero-city {
  margin-top: 6rpx;
  font-size: 20rpx;
  font-weight: 700;
  color: rgba(20, 17, 16, 0.6);
}
.hero-stats {
  margin-top: 12rpx;
  display: flex;
}
.stat {
  margin-right: 30rpx;
  display: flex;
  flex-direction: column;
}
.stat-num {
  font-size: 30rpx;
  font-weight: 900;
  color: $ink;
}
.stat-label {
  font-size: 17rpx;
  font-weight: 700;
  color: rgba(20, 17, 16, 0.55);
}
.hero-desc {
  margin-top: 18rpx;
  font-size: 21rpx;
  line-height: 1.6;
  color: rgba(20, 17, 16, 0.75);
}
.jump {
  margin-top: 20rpx;
  padding: 18rpx 22rpx;
  background: $ink;
  border-radius: 16rpx;
  display: flex;
  flex-direction: column;
}
.jump-t {
  font-size: 26rpx;
  font-weight: 900;
  letter-spacing: 1rpx;
  color: $yellow;
}
.jump-s {
  margin-top: 4rpx;
  font-size: 17rpx;
  color: rgba(255, 255, 255, 0.6);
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
  font-size: 28rpx;
  font-weight: 900;
  letter-spacing: 2rpx;
  color: $ink;
}
.cardsub {
  font-size: 17rpx;
  font-weight: 800;
  letter-spacing: 1rpx;
  color: rgba(20, 17, 16, 0.45);
}

.row {
  display: flex;
  align-items: center;
  padding: 14rpx 0;
  border-bottom: 2rpx dashed rgba(20, 17, 16, 0.12);
}
.row-k {
  width: 110rpx;
  font-size: 21rpx;
  font-weight: 800;
  color: rgba(20, 17, 16, 0.55);
}
.row-v {
  flex: 1;
  font-size: 23rpx;
  font-weight: 700;
  color: $ink;
}
.row-btn {
  flex: none;
  padding: 6rpx 16rpx;
  background: $yellow;
  border: 2rpx solid $ink;
  border-radius: 999rpx;
}
.row-btn-t {
  font-size: 17rpx;
  font-weight: 900;
  color: $ink;
}

.empty {
  padding: 50rpx 0;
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
  margin-top: 14rpx;
  font-size: 18rpx;
  line-height: 1.6;
  color: rgba(20, 17, 16, 0.45);
}
.card :deep(.timeline-container) {
  /* 覆盖插件默认的整屏容器与主题变量，融入波普卡片 */
  --theme-primary: #FF2D7A;
  --theme-primary-light: rgba(255, 45, 122, 0.8);
  --theme-page-bg: transparent;
  --theme-card-bg: #FFFFFF;
  --theme-title: #141110;
  --theme-text: rgba(20, 17, 16, 0.66);
  --theme-bg-light: rgba(255, 45, 122, 0.06);
  --theme-tag-shadow: rgba(255, 45, 122, 0.15);
  padding: 0;
  min-height: 0;
  background: transparent;
}
.card :deep(.timeline-card) {
  border: 3rpx solid $ink;
  box-shadow: 5rpx 5rpx 0 rgba(20, 17, 16, 0.85);
}
.card :deep(.timeline-year) {
  padding: 20rpx 0 16rpx;
}
.card :deep(.timeline-image) {
  border: 2rpx solid $ink;
}
.card :deep(.timeline-item) {
  padding-bottom: 30rpx;
}

.src {
  display: block;
  margin: 20rpx 28rpx 0;
  font-size: 17rpx;
  color: rgba(20, 17, 16, 0.4);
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
