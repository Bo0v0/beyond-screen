<template>
  <view class="page" :class="themeClass">
    <view class="grain"></view>
    <view :style="{ height: statusBar + 'px' }"></view>

    <view class="head">
      <view class="back" hover-class="pressed" @click="back">
        <text class="back-t">‹</text>
      </view>
      <text class="head-t">登录 / 注册</text>
      <view class="head-sp"></view>
    </view>

    <scroll-view class="body" scroll-y>
      <view class="brand">
        <view class="brand-en">
          <image class="bl w15" src="/static/deco/l_s.png" mode="aspectFit" />
          <image class="bl w19" src="/static/deco/l_c.png" mode="aspectFit" />
          <image class="bl w13" src="/static/deco/l_r.png" mode="aspectFit" />
          <image class="bl w15" src="/static/deco/l_e1.png" mode="aspectFit" />
          <image class="bl w19" src="/static/deco/l_e2.png" mode="aspectFit" />
          <image class="bl w17" src="/static/deco/l_n.png" mode="aspectFit" />
        </view>
        <text class="brand-s">登录后收藏、影评、档案与对话都会跟着账号走</text>
      </view>

      <!-- 账号登录 / 注册 -->
      <view class="card">
        <view class="tabs">
          <view class="tab" :class="{ on: mode === 'login' }" @click="setMode('login')">
            <text class="tab-t">登录</text>
          </view>
          <view class="tab" :class="{ on: mode === 'reg' }" @click="setMode('reg')">
            <text class="tab-t">注册</text>
          </view>
        </view>

        <view class="field">
          <text class="label">昵称</text>
          <input
            v-model="form.nickname"
            class="input"
            :placeholder="mode === 'reg' ? '昵称唯一，注册后用它登录' : '输入注册时的昵称'"
            placeholder-class="ph"
            maxlength="20"
            @input="clearMsg"
          />
        </view>
        <view class="field">
          <text class="label">密码</text>
          <input
            v-model="form.password"
            class="input"
            password
            placeholder="至少 6 位"
            placeholder-class="ph"
            maxlength="32"
            @input="clearMsg"
          />
        </view>

        <view class="go" :class="{ gooff: !canGo }" hover-class="go-hover" @click="submit">
          <text class="go-t">{{ busy ? '处理中…' : mode === 'login' ? '登录' : '注册并登录' }}</text>
        </view>
        <text class="hint">{{ msg }}</text>
      </view>

      <!-- 第三方 -->
      <view class="card">
        <text class="card-t">其他方式</text>
        <view class="third wx" hover-class="third-hover" @click="openWx">
          <image class="wx-ic" src="/static/icons/wx.png" mode="aspectFit" />
          <view class="third-body">
            <text class="third-t">微信一键登录</text>
            <text class="third-s">首次登录选头像昵称，之后一键进入</text>
          </view>
          <text class="third-chev">›</text>
        </view>
      </view>

      <text class="foot">账号信息与观影数据都保存在云端数据库</text>
    </scroll-view>

    <!-- 微信登录：先补全头像和昵称 -->
    <view v-if="wxPanel" class="mask" @click="wxPanel = false">
      <view class="wx-card" @click.stop>
        <view class="wx-head">
          <text class="wx-t">完善微信资料</text>
          <text class="wx-x" @click="wxPanel = false">✕</text>
        </view>

        <button class="wx-avatar-btn" open-type="chooseAvatar" @chooseavatar="onWxAvatar">
          <image v-if="wxAvatar" class="wx-avatar" :src="wxAvatar" mode="aspectFill" />
          <text v-else class="wx-avatar-ph">选择头像</text>
        </button>

        <view class="field">
          <text class="label">昵称</text>
          <input
            v-model="wxNick"
            class="input"
            type="nickname"
            placeholder="点击使用微信昵称"
            placeholder-class="ph"
            maxlength="20"
          />
        </view>

        <view class="go" hover-class="go-hover" @click="confirmWx">
          <text class="go-t">{{ busy ? '登录中…' : '微信登录' }}</text>
        </view>
        <text class="hint">{{ msg }}</text>
      </view>
    </view>
  </view>
</template>

<script>
import { callRemote, getDeviceUid } from '@/utils/cloud-data'
import { store, adoptUser } from '@/store'

export default {
  data() {
    return {
      statusBar: 0,
      mode: 'login',
      busy: false,
      msg: '',
      wxPanel: false,
      wxAvatar: '',
      wxNick: '',
      form: { password: '', nickname: '' }
    }
  },
  onLoad() {
    this.statusBar = uni.getSystemInfoSync().statusBarHeight || 0
    if (store.loggedIn) this.form.nickname = store.nickname
  },
  computed: {
    // 表单没填完整时按钮置灰，提交前也能一眼看出还差什么
    canGo() {
      return this.form.nickname.trim().length >= 2 && this.form.password.length >= 6
    }
  },
  methods: {
    back() {
      uni.navigateBack()
    },
    // 切换登录/注册时清掉上一次的错误提示，避免「填对了还挂着红字」
    setMode(m) {
      this.mode = m
      this.msg = ''
    },
    clearMsg() {
      if (this.msg) this.msg = ''
    },
    async submit() {
      if (this.busy) return
      const f = this.form
      const nick = f.nickname.trim()
      if (!nick) return this.tip(this.mode === 'reg' ? '请填写昵称' : '请输入昵称')
      if (this.mode === 'reg' && nick.length < 2) return this.tip('昵称至少 2 个字')
      if (f.password.length < 6) return this.tip('密码至少 6 位')
      this.busy = true
      this.msg = ''
      const method = this.mode === 'login' ? 'login' : 'register'
      const r = await callRemote(method, {
        nickname: nick,
        password: f.password
      })
      this.busy = false
      if (!r || !r.ok) return this.tip((r && (r.msg || r.error)) || '登录失败，请稍后重试')
      this.done(r.user, this.mode === 'reg' ? '注册成功' : '已登录')
    },
    openWx() {
      if (this.busy) return
      // 本机登录过微信：直接用缓存的账号回登，不再让用户选头像昵称
      const cached = this.wxCached()
      if (cached && cached.uid) {
        this.quickWx(cached)
        return
      }
      this.wxNick = ''
      this.wxAvatar = ''
      this.msg = ''
      this.wxPanel = true
    },
    wxCached() {
      try {
        return uni.getStorageSync('screen_wx_user') || null
      } catch (e) {
        return null
      }
    },
    rememberWx(user) {
      if (!user || !user.uid) return
      try {
        uni.setStorageSync('screen_wx_user', {
          uid: user.uid,
          nickname: user.nickname || '',
          avatar: user.avatar || ''
        })
      } catch (e) {
        /* 缓存失败不影响登录 */
      }
    },
    // 老用户一键回登：不带昵称头像，云端按 account_uid 找回原账号
    quickWx(cached) {
      this.busy = true
      this.msg = ''
      uni.login({
        provider: 'weixin',
        success: async (res) => {
          if (!res.code) {
            this.busy = false
            this.tip('微信未返回登录凭证，请重试')
            return
          }
          const r = await callRemote('wxLogin', {
            code: res.code,
            account_uid: cached.uid,
            device_uid: getDeviceUid()
          })
          this.busy = false
          if (!r || !r.ok) {
            // 云端找不到原账号：退回首次登录的资料补全
            this.wxNick = cached.nickname || ''
            this.wxAvatar = cached.avatar || ''
            this.wxPanel = true
            return
          }
          this.rememberWx(r.user)
          console.log('[SCREEN] wx login', r.user && r.user.uid, r.mode, r.wxError || '')
          this.done(r.user, r.mode === 'openid' ? '微信登录成功·跨设备同步已开启' : '微信登录成功·仅本机')
        },
        fail: () => {
          this.busy = false
          this.tip('微信登录失败，请重试')
        }
      })
    },
    // 微信头像选择：转 base64 一并交给云对象保存
    onWxAvatar(e) {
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
        /* 读取失败时退回临时路径 */
      }
      this.wxAvatar = src
    },
    confirmWx() {
      if (this.busy) return
      const nick = this.wxNick.trim()
      if (!nick) return this.tip('请先填写昵称')
      this.busy = true
      this.msg = ''
      uni.login({
        provider: 'weixin',
        success: async (res) => {
          if (!res.code) {
            this.busy = false
            return this.tip('微信未返回登录凭证，请重试')
          }
          const r = await callRemote('wxLogin', {
            code: res.code,
            nickname: nick,
            avatar: this.wxAvatar,
            device_uid: getDeviceUid()
          })
          this.busy = false
          if (!r || !r.ok) {
            const why = r.offline ? '云服务未连接' : r.timeout ? '请求超时' : r.msg || r.error || '未知错误'
            return this.tip('微信登录失败：' + why)
          }
          this.rememberWx(r.user)
          console.log('[SCREEN] wx login', r.user && r.user.uid, r.mode, r.wxError || '')
          this.done(r.user, r.mode === 'openid' ? '微信登录成功·跨设备同步已开启' : '微信登录成功·仅本机')
        },
        fail: (e) => {
          this.busy = false
          this.tip('微信登录未完成：' + ((e && e.errMsg) || '请稍后重试'))
        }
      })
    },
    async done(user, text) {
      uni.showLoading({ title: '同步中…', mask: true })
      try {
        await adoptUser(user, { migrate: true })
      } finally {
        uni.hideLoading()
      }
      uni.showToast({ title: text, icon: 'none' })
      setTimeout(() => uni.navigateBack(), 500)
    },
    tip(t) {
      this.msg = t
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
  color: $ink;
  letter-spacing: 2rpx;
}

.head-sp {
  width: 64rpx;
}

.body {
  height: calc(100vh - 84rpx);
  padding: 0 32rpx;
  box-sizing: border-box;
}

.brand {
  padding: 40rpx 0 28rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
}

/* 报头：与首页一致的复古拼贴字母 SCREEN */
.brand-en {
  display: flex;
  align-items: center;
  height: 72rpx;
}

.bl {
  height: 72rpx;
  flex: none;
  margin-right: 4rpx;
}

.bl.w13 {
  width: 35rpx;
}

.bl.w15 {
  width: 40rpx;
}

.bl.w17 {
  width: 47rpx;
}

.bl.w19 {
  width: 52rpx;
}

.brand-s {
  margin-top: 12rpx;
  font-size: 20rpx;
  color: #9a9384;
  text-align: center;
}

.card {
  border: $bd;
  background: $white;
  box-shadow: $shadow-sm;
  padding: 24rpx;
  margin-bottom: 24rpx;
}

.card-t {
  display: block;
  font-size: 22rpx;
  font-weight: 900;
  letter-spacing: 2rpx;
  color: $ink;
  margin-bottom: 16rpx;
}

.tabs {
  display: flex;
  border: $bd-thin;
  margin-bottom: 20rpx;
}

.tab {
  flex: 1;
  height: 68rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  background: $paper;
}

.tab.on {
  background: $yellow;
}

.tab-t {
  font-size: 24rpx;
  font-weight: 900;
  color: $ink;
}

.field {
  margin-bottom: 18rpx;
}

.label {
  display: block;
  font-size: 20rpx;
  font-weight: 900;
  color: $ink;
  margin-bottom: 8rpx;
  letter-spacing: 1rpx;
}

.input {
  width: 100%;
  height: 80rpx;
  padding: 0 18rpx;
  box-sizing: border-box;
  border: $bd-thin;
  background: $paper;
  font-size: 24rpx;
  color: $ink;
}

.ph {
  color: #a8a091;
}

.go {
  height: 88rpx;
  background: $magenta;
  border: $bd;
  box-shadow: $shadow-xs;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: 8rpx;
  transition: opacity 0.15s ease;
}

.gooff {
  opacity: 0.45;
}

.go-hover {
  transform: translate(4rpx, 4rpx);
  box-shadow: none;
}

.go-t {
  font-size: 26rpx;
  font-weight: 900;
  letter-spacing: 2rpx;
  color: $white;
}

.hint {
  display: block;
  min-height: 30rpx;
  margin-top: 12rpx;
  font-size: 20rpx;
  color: $magenta;
}

.third {
  display: flex;
  align-items: center;
  padding: 18rpx;
  border: $bd-thin;
  margin-bottom: 18rpx;
  background: $paper;
}

.third-hover {
  background: #f1ece0;
}

.wx-ic {
  width: 60rpx;
  height: 60rpx;
  flex: none;
}

.third-body {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 0 16rpx;
}

.third-t {
  font-size: 24rpx;
  font-weight: 900;
  color: $ink;
}

.third-s {
  margin-top: 6rpx;
  font-size: 18rpx;
  color: #9a9384;
}

.third-chev {
  font-size: 28rpx;
  font-weight: 900;
  color: $ink;
}

.foot {
  display: block;
  text-align: center;
  font-size: 18rpx;
  color: #a8a091;
  padding: 8rpx 0 40rpx;
}

/* 微信资料补全弹层 */
.mask {
  position: fixed;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  background: rgba(20, 17, 16, 0.55);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 99;
}

.wx-card {
  width: 600rpx;
  padding: 30rpx;
  background: $paper;
  border: $bd;
  box-shadow: $shadow;
}

.wx-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20rpx;
}

.wx-t {
  font-size: 28rpx;
  font-weight: 900;
  letter-spacing: 2rpx;
  color: $ink;
}

.wx-x {
  font-size: 26rpx;
  font-weight: 900;
  color: $ink;
  padding: 4rpx 8rpx;
}

.wx-avatar-btn {
  width: 160rpx;
  height: 160rpx;
  margin: 0 auto 24rpx;
  padding: 0;
  border-radius: 50%;
  border: $bd;
  background: $white;
  box-shadow: $shadow-xs;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}

.wx-avatar-btn::after {
  border: none;
}

.wx-avatar {
  width: 100%;
  height: 100%;
  display: block;
}

.wx-avatar-ph {
  font-size: 20rpx;
  font-weight: 900;
  color: #9a9384;
}
</style>
