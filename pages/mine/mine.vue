<template>
  <view class="page" :class="themeClass">
    <view class="grain"></view>
    <view :style="{ height: statusBar + 'px' }"></view>

    <view class="top">
      <image class="deco top-swirl" src="/static/deco/swirl.png" mode="aspectFit" />
      <view class="avatar" @click="onAvatarTap">
        <image v-if="store.avatar" class="avatar-img" :src="store.avatar" mode="aspectFill" />
        <text v-else class="avatar-t">{{ avatarChar }}</text>
      </view>
      <view class="profile">
        <view class="name-row">
          <text class="name">{{ store.nickname }}</text>
          <text v-if="providerName" class="badge">{{ providerName }}</text>
        </view>
        <text v-if="store.loggedIn" class="uid">ID · {{ store.userId }}</text>
        <view v-else class="login-entry" hover-class="login-hover" @click="goAuth">
          <text class="login-t">登录 / 注册</text>
          <text class="login-chev">›</text>
        </view>
        <text class="cloud" :class="{ ok: cloudState.online }">☁ {{ syncText }}</text>
      </view>
    </view>

    <view class="stats">
      <view class="stat s1" hover-class="stat-hover" @click="go('fav')">
        <view class="stat-top">
          <image class="stat-ic" src="/static/icons/ic_fav.png" mode="aspectFit" />
          <text class="stat-n">{{ store.favorites.length }}</text>
        </view>
        <text class="stat-l">收藏</text>
      </view>
      <view class="stat s2" hover-class="stat-hover" @click="go('review')">
        <view class="stat-top">
          <image class="stat-ic" src="/static/icons/ic_review.png" mode="aspectFit" />
          <text class="stat-n">{{ store.reviews.length }}</text>
        </view>
        <text class="stat-l">影评</text>
      </view>
      <view class="stat s3" hover-class="stat-hover" @click="go('history')">
        <view class="stat-top">
          <image class="stat-ic" src="/static/icons/ic_eye.png" mode="aspectFit" />
          <text class="stat-n">{{ store.history.length }}</text>
        </view>
        <text class="stat-l">浏览</text>
      </view>
    </view>

    <view class="arc-card" hover-class="arc-hover" :hover-stay-time="60" @click="goArchive">
      <view class="arc-head">
        <view class="arc-hl">
          <text class="arc-title">观影档案</text>
          <text class="arc-sub">已建档 {{ stats.total }} 部</text>
        </view>
        <text class="arc-more">全部 ›</text>
      </view>
      <view class="arc-nums">
        <view class="an">
          <text class="an-n">{{ stats.count.watched }}</text>
          <text class="an-l">已看</text>
        </view>
        <view class="an">
          <text class="an-n">{{ stats.count.watching }}</text>
          <text class="an-l">在看</text>
        </view>
        <view class="an">
          <text class="an-n">{{ stats.count.want }}</text>
          <text class="an-l">想看</text>
        </view>
      </view>
      <view v-if="stats.total" class="arc-genres">
        <block v-if="stats.genres.length">
          <view v-for="g in stats.genres" :key="g.name" class="ag">
            <text class="ag-k">{{ g.name }}</text>
            <view class="ag-track">
              <view class="ag-fill" :style="{ width: g.pct + '%' }"></view>
            </view>
            <text class="ag-v">{{ g.count }}</text>
          </view>
          <text class="arc-tip">口味偏好 TOP3</text>
        </block>
        <text v-else class="arc-tip">档案里还没有类型信息</text>
      </view>
      <view v-else class="arc-empty-wrap">
        <image class="wanted" src="/static/deco/wanted.png" mode="aspectFit" />
        <text class="arc-empty">还没有建档，去电影详情页点底部「档案」</text>
      </view>
    </view>

    <view class="theme-card">
      <view class="tc-head">
        <text class="tc-title">界面主题</text>
        <text class="tc-cur">当前 · {{ currentTheme.name }}</text>
      </view>
      <view class="tc-list">
        <view
          v-for="t in themes"
          :key="t.id"
          class="tc-item"
          :class="{ on: t.id === store.theme }"
          hover-class="tc-hover"
          :hover-stay-time="60"
          @click="pickTheme(t)"
        >
          <view class="tc-dots">
            <view v-for="c in t.swatch" :key="c" class="tc-dot" :style="{ background: c }"></view>
          </view>
          <view class="tc-body">
            <text class="tc-name">{{ t.name }}</text>
            <text class="tc-desc">{{ t.desc }}</text>
          </view>
          <text class="tc-check">{{ t.id === store.theme ? '✓' : '' }}</text>
        </view>
      </view>
      <text class="tc-note">切换即时生效；当前主题保留，更多主题陆续加入</text>
    </view>

    <view class="menu">
      <view class="menu-item" hover-class="mi-hover" @click="go('fav')">
        <image class="mi-img" src="/static/icons/m_fav.png" mode="aspectFit" />
        <text class="mi-t">我的收藏</text>
        <text class="mi-c">{{ store.favorites.length }}</text>
        <text class="mi-chev">›</text>
      </view>
      <view class="menu-item" hover-class="mi-hover" @click="go('review')">
        <image class="mi-img" src="/static/icons/m_review.png" mode="aspectFit" />
        <text class="mi-t">我的影评</text>
        <text class="mi-c">{{ store.reviews.length }}</text>
        <text class="mi-chev">›</text>
      </view>
      <view class="menu-item" hover-class="mi-hover" @click="goArchive">
        <image class="mi-img" src="/static/icons/m_arc.png" mode="aspectFit" />
        <text class="mi-t">观影档案</text>
        <text class="mi-c">{{ stats.total }}</text>
        <text class="mi-chev">›</text>
      </view>
      <view class="menu-item" hover-class="mi-hover" @click="go('history')">
        <image class="mi-img" src="/static/icons/m_hist.png" mode="aspectFit" />
        <text class="mi-t">浏览历史</text>
        <text class="mi-c">{{ store.history.length }}</text>
        <text class="mi-chev">›</text>
      </view>
    </view>

    <view class="cache" hover-class="cache-hover" @click="clearCache">
      <text class="cache-t">清理缓存</text>
      <text class="cache-s">草稿 / AI 画像等临时数据 · {{ cacheSize }}</text>
    </view>

    <view class="ver">
      <text class="ver-t">SCREEN v1.0 · POP ART / MEMPHIS</text>
    </view>
  </view>
</template>

<script>
import { store, archiveStats, syncFromCloud, fetchArchiveStats, setTheme, applyNativeTheme } from '@/store'
import { cloudState } from '@/utils/cloud-data'
import { THEMES, themeById } from '@/utils/themes'

export default {
  data() {
    return { statusBar: 0, store, cloudState, remoteStats: null, themes: THEMES, cacheSize: '' }
  },
  computed: {
    avatarChar() {
      return (store.nickname || '影').slice(0, 1)
    },
    providerName() {
      return { wechat: '微信', douban: '豆瓣', password: '账号' }[store.provider] || ''
    },
    currentTheme() {
      return themeById(store.theme)
    },
    stats() {
      const local = archiveStats()
      const remote = this.remoteStats
      if (!remote) return local
      // 云端类型偏好算不出来时，用本地档案的类型兜底
      if (!remote.genres || !remote.genres.length) {
        return { ...remote, genres: local.genres }
      }
      return remote
    },
    syncText() {
      if (cloudState.syncing) return '同步中…'
      if (cloudState.online) return '云端已同步'
      if (cloudState.pending) return cloudState.pending + ' 条待同步'
      return '离线缓存'
    }
  },
  onLoad() {
    this.statusBar = uni.getSystemInfoSync().statusBarHeight || 0
  },
  onShow() {
    applyNativeTheme(store.theme)
    this.refreshCloud()
    this.readCacheSize()
  },
  methods: {
    readCacheSize() {
      try {
        const info = uni.getStorageInfoSync()
        this.cacheSize = (info.currentSize || 0) + ' KB'
      } catch (e) {
        this.cacheSize = ''
      }
    },
    // 只清临时缓存，收藏 / 影评 / 档案等业务数据不动
    clearCache() {
      uni.showModal({
        title: '清理缓存',
        content: '删除影评草稿、AI 画像缓存等临时数据，收藏和档案不受影响',
        success: (r) => {
          if (!r.confirm) return
          try {
            const info = uni.getStorageInfoSync()
            ;(info.keys || []).forEach((k) => {
              if (/^screen_draft_|^screen_taste_report_v1_/.test(k)) {
                uni.removeStorageSync(k)
              }
            })
          } catch (e) {
            /* 读取失败时直接跳过 */
          }
          this.readCacheSize()
          uni.showToast({ title: '缓存已清理', icon: 'none' })
        }
      })
    },
    async refreshCloud() {
      const ok = await syncFromCloud()
      if (!ok) return
      const s = await fetchArchiveStats()
      if (s) this.remoteStats = s
    },
    goArchive() {
      uni.navigateTo({ url: '/pages/archive/archive' })
    },
    goAuth() {
      uni.navigateTo({ url: '/pages/auth/auth' })
    },
    goProfile() {
      uni.navigateTo({ url: '/pages/profile/profile' })
    },
    // 已登录进个人主页，未登录先去登录
    onAvatarTap() {
      if (store.loggedIn) this.goProfile()
      else this.goAuth()
    },
    pickTheme(t) {
      if (t.id === store.theme) return
      setTheme(t.id)
      uni.showToast({ title: '已切换：' + t.name, icon: 'none' })
    },
    go(tab) {
      uni.navigateTo({ url: '/pages/collection/collection?tab=' + tab })
    }
  }
}
</script>

<style lang="scss" scoped>
.page {
  min-height: 100vh;
  padding-bottom: calc(40rpx + var(--window-bottom, 0px));
}

.top {
  position: relative;
  display: flex;
  align-items: center;
  padding: 40rpx 36rpx 0;
}

/* 花体线：放在头部右侧留白处（素材库·Swirls 花体线） */
.top-swirl {
  right: 18rpx;
  top: 44rpx;
  width: 300rpx;
  height: 122rpx;
  opacity: 0.26;
}

.avatar {
  position: relative;
  width: 128rpx;
  height: 128rpx;
  border-radius: 50%;
  border: $bd;
  background: $magenta;
  box-shadow: $shadow-sm;
  transform: rotate(-3deg);
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
  overflow: hidden;
}

.avatar-img {
  width: 100%;
  height: 100%;
  display: block;
}

.avatar-t {
  font-size: 52rpx;
  font-weight: 900;
  color: #fff;
  -webkit-text-stroke: 2px #141110;
}

.profile {
  margin-left: 26rpx;
}

.name-row {
  display: flex;
  align-items: center;
}

.badge {
  margin-left: 12rpx;
  padding: 2rpx 10rpx;
  border: $bd-thin;
  background: $mint;
  font-size: 17rpx;
  font-weight: 900;
  line-height: 1.5;
  color: $ink;
}

.login-entry {
  display: inline-flex;
  align-items: center;
  margin-top: 10rpx;
  padding: 4rpx 14rpx;
  border: $bd-thin;
  background: $yellow;
}

.login-hover {
  background: #f0dc7a;
}

.login-t {
  font-size: 21rpx;
  font-weight: 900;
  color: $ink;
}

.login-chev {
  margin-left: 8rpx;
  font-size: 24rpx;
  font-weight: 900;
  color: $ink;
}

.name {
  display: block;
  font-size: 40rpx;
  font-weight: 900;
  letter-spacing: 1rpx;
  color: $ink;
}

.uid {
  display: block;
  margin-top: 10rpx;
  font-family: $font-mono;
  font-size: 19rpx;
  font-weight: 700;
  letter-spacing: 1rpx;
  color: #9a9384;
}

.cloud {
  display: block;
  margin-top: 8rpx;
  font-family: $font-mono;
  font-size: 17rpx;
  font-weight: 700;
  color: #b3ab9c;
}

.cloud.ok {
  color: $mint;
}

.stats {
  position: relative;
  display: flex;
  margin: 40rpx 36rpx 0;
  border: $bd;
  border-radius: 30rpx;
  box-shadow: $shadow-sm;
}

.stat {
  flex: 1;
  padding: 24rpx 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.stat + .stat {
  border-left: $bd;
}

.stat-hover {
  opacity: 0.86;
}

.s1 {
  background: $yellow;
  border-radius: 28rpx 0 0 28rpx;
}

.s2 {
  background: $cyan;
}

.s3 {
  background: $mint;
  border-radius: 0 28rpx 28rpx 0;
}

.stat-top {
  display: flex;
  align-items: center;
}

.stat-ic {
  width: 38rpx;
  height: 38rpx;
  margin-right: 8rpx;
}

.stat-n {
  font-family: $font-mono;
  font-size: 42rpx;
  font-weight: 800;
  line-height: 1;
  color: $ink;
}

.stat-l {
  margin-top: 8rpx;
  width: 100%;
  text-align: center;
  font-size: 19rpx;
  font-weight: 900;
  letter-spacing: 2rpx;
  color: $ink;
}

/* 观影档案卡 */
.arc-card {
  margin: 26rpx 36rpx 0;
  padding: 26rpx;
  border: $bd;
  border-radius: 30rpx;
  background: $white;
  box-shadow: $shadow-sm;
}

.arc-hover {
  transform: translate(4rpx, 4rpx);
  box-shadow: none;
}

.arc-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.arc-hl {
  display: flex;
  align-items: baseline;
}

.arc-title {
  font-size: 28rpx;
  font-weight: 900;
  letter-spacing: 1rpx;
  color: $ink;
}

.arc-sub {
  margin-left: 14rpx;
  font-family: $font-mono;
  font-size: 18rpx;
  font-weight: 700;
  color: #9a9384;
}

.arc-more {
  font-size: 21rpx;
  font-weight: 800;
  color: $magenta;
}

.arc-nums {
  display: flex;
  margin-top: 20rpx;
  border: $bd-thin;
  border-radius: 18rpx;
  overflow: hidden;
}

.an {
  flex: 1;
  padding: 16rpx 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  background: $paper;
}

.an + .an {
  border-left: $bd-thin;
}

.an-n {
  font-family: $font-mono;
  font-size: 32rpx;
  font-weight: 900;
  line-height: 1;
  color: $ink;
}

.an-l {
  margin-top: 8rpx;
  font-size: 18rpx;
  font-weight: 900;
  color: #6d6659;
}

.arc-genres {
  margin-top: 20rpx;
}

.ag {
  display: flex;
  align-items: center;
  margin-bottom: 10rpx;
}

.ag-k {
  width: 110rpx;
  font-size: 20rpx;
  font-weight: 800;
  color: $ink;
}

.ag-track {
  flex: 1;
  height: 14rpx;
  border: 3rpx solid $ink;
  border-radius: 999rpx;
  background: $paper;
  overflow: hidden;
}

.ag-fill {
  height: 100%;
  background: $violet;
}

.ag-v {
  width: 40rpx;
  text-align: right;
  font-family: $font-mono;
  font-size: 18rpx;
  font-weight: 800;
  color: #6d6659;
}

.arc-tip {
  display: block;
  margin-top: 6rpx;
  font-family: $font-mono;
  font-size: 16rpx;
  letter-spacing: 2rpx;
  color: #b3ab9c;
}

/* 未建档：贴一张 WANTED 剪报（素材库·复古报纸拼贴） */
.arc-empty-wrap {
  margin-top: 18rpx;
}

.wanted {
  display: block;
  width: 232rpx;
  height: 88rpx;
  margin-bottom: 12rpx;
  transform: rotate(-2deg);
}

.arc-empty {
  display: block;
  font-size: 20rpx;
  color: #9a9384;
}

.menu {
  margin: 40rpx 36rpx 0;
  border: $bd;
  border-radius: 30rpx;
  overflow: hidden;
  background: $white;
  box-shadow: $shadow-sm;
}

.menu-item {
  display: flex;
  align-items: center;
  padding: 26rpx 26rpx;
}

.menu-item + .menu-item {
  border-top: 4rpx solid $ink;
}

.mi-hover {
  background: $yellow;
}

.mi-img {
  width: 48rpx;
  height: 48rpx;
  flex: none;
}

.mi-t {
  margin-left: 20rpx;
  font-size: 25rpx;
  font-weight: 800;
  color: $ink;
  letter-spacing: 1rpx;
}

.mi-c {
  margin-left: auto;
  font-family: $font-mono;
  font-size: 21rpx;
  font-weight: 800;
  color: #9a9384;
}

.mi-chev {
  margin-left: 10rpx;
  font-size: 34rpx;
  color: $ink;
  line-height: 1;
}

/* 主题选择 */
.theme-card {
  margin: 40rpx 36rpx 0;
  border: $bd;
  border-radius: 30rpx;
  background: $white;
  box-shadow: $shadow-sm;
  overflow: hidden;
}

.tc-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 24rpx 26rpx 18rpx;
}

.tc-title {
  font-size: 25rpx;
  font-weight: 900;
  letter-spacing: 1rpx;
  color: $ink;
}

.tc-cur {
  font-family: $font-mono;
  font-size: 19rpx;
  font-weight: 700;
  color: $gray-1;
}

.tc-item {
  display: flex;
  align-items: center;
  padding: 22rpx 26rpx;
  border-top: $bd-thin;
}

.tc-item.on {
  background: $paper;
}

.tc-hover {
  background: $yellow;
}

.tc-dots {
  display: flex;
  flex: none;
}

.tc-dot {
  width: 24rpx;
  height: 24rpx;
  border: 3rpx solid $ink;
  border-radius: 8rpx;
}

.tc-dot + .tc-dot {
  margin-left: 6rpx;
}

.tc-body {
  margin-left: 20rpx;
  display: flex;
  flex-direction: column;
}

.tc-name {
  font-size: 24rpx;
  font-weight: 900;
  color: $ink;
}

.tc-desc {
  margin-top: 4rpx;
  font-size: 19rpx;
  color: $gray-1;
}

.tc-check {
  margin-left: auto;
  font-family: $font-mono;
  font-size: 26rpx;
  font-weight: 900;
  color: $ink;
}

.tc-note {
  display: block;
  padding: 16rpx 26rpx 22rpx;
  border-top: $bd-thin;
  font-family: $font-mono;
  font-size: 18rpx;
  color: $gray-1;
}

/* 清理缓存：轻量文字入口，不抢菜单的视觉层级 */
.cache {
  margin: 26rpx 36rpx 0;
  padding: 18rpx 22rpx;
  border: $bd-thin;
  border-radius: 14rpx;
  background: $white;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.cache-hover {
  opacity: 0.7;
}

.cache-t {
  font-size: 22rpx;
  font-weight: 900;
  color: $ink;
  letter-spacing: 1rpx;
}

.cache-s {
  font-family: $font-mono;
  font-size: 17rpx;
  font-weight: 700;
  color: $gray-1;
}

.ver {
  padding: 60rpx 0 30rpx;
  display: flex;
  justify-content: center;
}

.ver-t {
  font-family: $font-mono;
  font-size: 17rpx;
  font-weight: 700;
  letter-spacing: 3rpx;
  color: #b3ab9c;
}

/* 午夜场：亮色图标块里的字符改用深色 */
.theme-night .i1 .mi-g,
.theme-night .i2 .mi-g,
.theme-night .i4 .mi-g {
  color: #10100e;
}

/* 午夜场：选中态与按压缩放改用低透明度米白，避免亮黄底 + 米白字 */
.theme-night .tc-item.on {
  background: rgba(240, 234, 223, 0.07);
}

.theme-night .tc-hover,
.theme-night .mi-hover {
  background: rgba(240, 234, 223, 0.1);
}

/* ===== 午夜场扫尾（浅色主题不受影响） ===== */
/* 三张统计磁贴（收藏黄 / 影评青 / 浏览薄荷绿）：$ink 数字+文字夜间翻米白，彩底上看不清
   → 统一锁回墨色（病根1），保持「墨字彩底」观感 */
.theme-night .stat-n,
.theme-night .stat-l,
.theme-night .login-t,
.theme-night .login-chev {
  color: #141110;
}
.theme-night .login-entry {
  border-color: #141110;
}
/* 档案卡里写死的深灰小字 → 米白系（病根3） */
.theme-night .an-l,
.theme-night .ag-v {
  color: #cfc7b8;
}
</style>
