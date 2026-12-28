<template>
  <view class="page" :class="themeClass">
    <view class="grain"></view>
    <view :style="{ height: statusBar + 'px' }"></view>

    <view class="head">
      <view class="back" hover-class="pressed" @click="back">
        <text class="back-t">‹</text>
      </view>
      <text class="head-t">个人主页</text>
      <view class="head-sp"></view>
    </view>

    <scroll-view class="body" scroll-y>
      <view class="hero">
        <button
          v-if="store.loggedIn"
          class="ava ava-btn"
          open-type="chooseAvatar"
          @chooseavatar="onAvatar"
        >
          <image v-if="store.avatar" class="ava-img" :src="store.avatar" mode="aspectFill" />
          <text v-else class="ava-t">{{ avatarChar }}</text>
        </button>
        <view v-else class="ava" @click="goAuth">
          <text class="ava-t">{{ avatarChar }}</text>
        </view>

        <text class="nick">{{ store.nickname }}</text>
        <view class="tags">
          <text class="tag">{{ providerName }}</text>
        </view>
        <text v-if="store.loggedIn" class="uid" @longpress="recover">ID · {{ store.userId }}</text>
        <text class="bio">{{ store.bio || '这个人很懒，还没有写签名' }}</text>
        <text v-if="store.loggedIn" class="ava-tip">点击头像可更换</text>
      </view>

      <view class="stats">
        <view class="stat s1" hover-class="stat-hover" @click="go('fav')">
          <text class="stat-n">{{ store.favorites.length }}</text>
          <text class="stat-l">收藏</text>
        </view>
        <view class="stat s2" hover-class="stat-hover" @click="go('review')">
          <text class="stat-n">{{ store.reviews.length }}</text>
          <text class="stat-l">影评</text>
        </view>
        <view class="stat s3" hover-class="stat-hover" @click="go('history')">
          <text class="stat-n">{{ store.history.length }}</text>
          <text class="stat-l">浏览</text>
        </view>
        <view class="stat s4">
          <text class="stat-n">{{ stats.total }}</text>
          <text class="stat-l">建档</text>
        </view>
      </view>

      <view class="info">
        <view class="row">
          <text class="row-k">登录方式</text>
          <text class="row-v">{{ store.loggedIn ? providerName : '未登录' }}</text>
        </view>
        <view v-if="store.account" class="row">
          <text class="row-k">登录昵称</text>
          <text class="row-v">{{ store.account }}</text>
        </view>
        <view class="row">
          <text class="row-k">云端状态</text>
          <text class="row-v" :class="{ ok: cloudState.online }">{{ syncText }}</text>
        </view>
      </view>

      <view v-if="store.loggedIn" class="logout" hover-class="logout-hover" @click="doLogout">
        <text class="logout-t">退出登录</text>
      </view>
      <view v-else class="login" hover-class="login-hover" @click="goAuth">
        <text class="login-t">登录 / 注册</text>
      </view>

      <text class="foot">退出后账号数据仍保存在云端，重新登录即可恢复</text>
    </scroll-view>
  </view>
</template>

<script>
import { store, logout, archiveStats, applyNativeTheme, saveProfile, syncFromCloud } from '@/store'
import { cloudState, callRemote } from '@/utils/cloud-data'

export default {
  data() {
    return { statusBar: 0, store, cloudState }
  },
  computed: {
    avatarChar() {
      return (store.nickname || '影').slice(0, 1)
    },
    providerName() {
      return { wechat: '微信登录', douban: '豆瓣绑定', password: '账号密码', local: '访客' }[
        store.provider
      ] || '访客'
    },
    stats() {
      return archiveStats()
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
  },
  methods: {
    back() {
      uni.navigateBack()
    },
    goAuth() {
      uni.navigateTo({ url: '/pages/auth/auth' })
    },
    go(tab) {
      uni.navigateTo({ url: '/pages/collection/collection?tab=' + tab })
    },
    // 更换头像：转 base64 存库，换设备也能显示
    async onAvatar(e) {
      const temp = e.detail && e.detail.avatarUrl
      if (!temp) return
      let src = temp
      try {
        if (typeof wx !== 'undefined' && wx.getFileSystemManager) {
          const b64 = wx.getFileSystemManager().readFileSync(temp, 'base64')
          if (b64) {
            const png = /\.png$/i.test(temp)
            src = 'data:image/' + (png ? 'png' : 'jpeg') + ';base64,' + b64
          }
        }
      } catch (err) {
        /* 读取失败时退回临时路径，至少本次可见 */
      }
      uni.showLoading({ title: '保存中…' })
      const r = await saveProfile({ avatar: src })
      uni.hideLoading()
      uni.showToast({ title: r && r.ok ? '头像已保存' : '已保存到本地', icon: 'none' })
    },
    // 长按 ID：找回之前身份下的云端数据（登录方式变更会生成新 uid）
    async recover() {
      const r = await callRemote('uidList', {})
      if (!r || !r.ok) return uni.showToast({ title: '读取失败，请稍后重试', icon: 'none' })
      const list = (r.data && r.data.list) || []
      if (!list.length) return uni.showToast({ title: '没有找到其它账号的数据', icon: 'none' })
      uni.showActionSheet({
        itemList: list.map((x) => x.uid + '（' + x.count + ' 条）'),
        success: (s) => {
          const pick = list[s.tapIndex]
          if (!pick) return
          uni.showModal({
            title: '找回旧账号数据',
            content: '把 ' + pick.uid + ' 下的 ' + pick.count + ' 条记录合并到当前账号？',
            success: async (m) => {
              if (!m.confirm) return
              uni.showLoading({ title: '合并中…' })
              const mr = await callRemote('mergeUid', { from: pick.uid }, 12000)
              if (!mr || !mr.ok) {
                uni.hideLoading()
                return uni.showToast({ title: '合并失败', icon: 'none' })
              }
              await syncFromCloud()
              uni.hideLoading()
              uni.showToast({ title: '已合并 ' + ((mr.data && mr.data.moved) || 0) + ' 条', icon: 'none' })
            }
          })
        }
      })
    },
    doLogout() {
      uni.showModal({
        title: '退出登录',
        content: '退出后本机恢复访客状态，账号数据仍保存在云端',
        success: (res) => {
          if (!res.confirm) return
          logout()
          uni.showToast({ title: '已退出登录', icon: 'none' })
          setTimeout(() => uni.navigateBack(), 400)
        }
      })
    }
  }
}
</script>

<style lang="scss" scoped>
.page {
  min-height: 100vh;
}

.head {
  display: flex;
  align-items: center;
  padding: 20rpx 28rpx 0;
}

.back {
  width: 64rpx;
  height: 64rpx;
  border: $bd;
  background: $yellow;
  box-shadow: $shadow-xs;
  display: flex;
  align-items: center;
  justify-content: center;
}

.back-t {
  font-size: 34rpx;
  font-weight: 900;
  line-height: 1;
  color: $ink;
}

.head-t {
  flex: 1;
  text-align: center;
  font-size: 28rpx;
  font-weight: 900;
  letter-spacing: 2rpx;
  color: $ink;
}

.head-sp {
  width: 64rpx;
}

.body {
  height: calc(100vh - 84rpx);
  padding: 0 32rpx;
  box-sizing: border-box;
}

/* 资料区 */
.hero {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 44rpx 0 30rpx;
}

.ava {
  position: relative;
  width: 168rpx;
  height: 168rpx;
  border-radius: 50%;
  border: $bd;
  background: $magenta;
  box-shadow: $shadow-sm;
  transform: rotate(-3deg);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.ava-btn {
  margin: 0;
  padding: 0;
  line-height: 1;
  box-sizing: border-box;
}

.ava-btn::after {
  border: none;
}

.ava-img {
  width: 100%;
  height: 100%;
  display: block;
}

.ava-t {
  font-size: 68rpx;
  font-weight: 900;
  color: #fff;
  -webkit-text-stroke: 2px #141110;
}

.nick {
  margin-top: 22rpx;
  font-size: 40rpx;
  font-weight: 900;
  letter-spacing: 1rpx;
  color: $ink;
}

.tags {
  display: flex;
  align-items: center;
  margin-top: 14rpx;
}

.tag {
  padding: 4rpx 14rpx;
  border: $bd-thin;
  background: $mint;
  font-size: 18rpx;
  font-weight: 900;
  color: $ink;
}

.uid {
  margin-top: 14rpx;
  font-family: $font-mono;
  font-size: 19rpx;
  font-weight: 700;
  letter-spacing: 1rpx;
  color: #9a9384;
}

.bio {
  margin-top: 12rpx;
  font-size: 22rpx;
  color: #8a8374;
  text-align: center;
  padding: 0 40rpx;
}

.ava-tip {
  margin-top: 10rpx;
  font-size: 18rpx;
  color: #b3ab9c;
}

/* 统计 */
.stats {
  display: flex;
  border: $bd;
  border-radius: 26rpx;
  box-shadow: $shadow-sm;
  margin-bottom: 24rpx;
}

.stat {
  flex: 1;
  padding: 22rpx 0;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.stat + .stat {
  border-left: $bd;
}

.s1 {
  background: $yellow;
  border-radius: 24rpx 0 0 24rpx;
}

.s2 {
  background: $cyan;
}

.s3 {
  background: $mint;
}

.s4 {
  background: $white;
  border-radius: 0 24rpx 24rpx 0;
}

.stat-hover {
  opacity: 0.75;
}

.stat-n {
  font-family: $font-mono;
  font-size: 40rpx;
  font-weight: 800;
  line-height: 1;
  color: $ink;
}

.stat-l {
  margin-top: 8rpx;
  font-size: 19rpx;
  font-weight: 900;
  letter-spacing: 2rpx;
  color: $ink;
}

/* 账号信息 */
.info {
  border: $bd;
  background: $white;
  box-shadow: $shadow-sm;
  padding: 6rpx 24rpx;
  margin-bottom: 26rpx;
}

.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18rpx 0;
}

.row + .row {
  border-top: 2rpx dashed #ded6c4;
}

.row-k {
  font-size: 22rpx;
  font-weight: 900;
  color: $ink;
}

.row-v {
  font-size: 22rpx;
  color: #8a8374;
  max-width: 380rpx;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.row-v.ok {
  color: $mint;
}

/* 退出 / 登录 */
.logout {
  height: 92rpx;
  border: $bd;
  background: $magenta;
  box-shadow: $shadow-xs;
  display: flex;
  align-items: center;
  justify-content: center;
}

.logout-hover {
  transform: translate(4rpx, 4rpx);
  box-shadow: none;
}

.logout-t {
  font-size: 26rpx;
  font-weight: 900;
  letter-spacing: 3rpx;
  color: $white;
}

.login {
  height: 92rpx;
  border: $bd;
  background: $yellow;
  box-shadow: $shadow-xs;
  display: flex;
  align-items: center;
  justify-content: center;
}

.login-hover {
  transform: translate(4rpx, 4rpx);
  box-shadow: none;
}

.login-t {
  font-size: 26rpx;
  font-weight: 900;
  letter-spacing: 3rpx;
  color: $ink;
}

.foot {
  display: block;
  text-align: center;
  font-size: 18rpx;
  color: #a8a091;
  padding: 18rpx 0 44rpx;
}
</style>
