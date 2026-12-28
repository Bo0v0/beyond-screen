<script>
import { syncFromCloud, applyNativeTheme, store } from '@/store'

export default {
  onLaunch() {
    console.log('[SCREEN] app launch')
    // 恢复上次选择的主题（tabBar 颜色 + 页面底色）
    applyNativeTheme(store.theme)
    // 启动后异步拉取云端个人数据并补交离线操作，失败不影响本地使用
    setTimeout(() => {
      syncFromCloud()
    }, 600)
  },
  onShow() {},
  onHide() {}
}
</script>

<style lang="scss">
/* 胶片颗粒 / 纸纤维叠层（base64 内联，见文件内注释） */
@import './styles/texture.scss';

page {
  /* 主题变量默认值：波普纸感 */
  --ink: #141110;
  --paper: #FBF8F0;
  --white: #FFFFFF;
  --magenta: #FF2D7A;
  --cyan: #11C8FF;
  --yellow: #FFD400;
  --violet: #7B4DFF;
  --mint: #7CBF3F;
  --lilac: #B9A0FF;
  --blue: #2B5BFF;
  --gray-1: #8A8377;
  --gray-2: #C9C2B4;

  background-color: var(--paper);
  color: var(--ink);
  font-family: $font-sans;
  font-size: 26rpx;
  -webkit-font-smoothing: antialiased;
  /* 去掉小程序默认的点击灰块，按压反馈统一交给 .pressed */
  -webkit-tap-highlight-color: transparent;
}

/* 表单控件默认不继承字体，这里单独指定 */
input,
textarea {
  font-family: $font-sans;
}

/* 页面根节点跟随主题（背景色由主题变量决定，深色主题才不会露出白底） */
.page {
  background-color: var(--paper);
  color: var(--ink);
}

/* ===== 主题配色 =====
   新增主题：在这里加同名 .theme-{id} 即可，变量名与上面的默认值保持一致 */

/* 午夜场 · 深色放映厅 */
.theme-night {
  --ink: #F0EADF;
  --paper: #0D0C0A;
  --white: #18150F;
  --magenta: #FF4D6D;
  --cyan: #3FD6FF;
  --yellow: #FFD24A;
  --violet: #A88CFF;
  --mint: #A8D96B;
  --lilac: #C9B6FF;
  --blue: #7C9BFF;
  --gray-1: #938B7D;
  --gray-2: #35312A;
  --shadow-ink: rgba(240, 234, 223, 0.16);
}

/* ===== 胶片颗粒 / 纸纤维叠层 ===== */

/* ===== 手绘素材点缀 ===== */
.deco {
  position: absolute;
  pointer-events: none;
}

.theme-night .deco {
  filter: invert(1);
}

view,
text,
scroll-view,
swiper,
swiper-item,
image,
input,
textarea {
  box-sizing: border-box;
}

/* 通用按压反馈：所有 hover-class="pressed" 的按钮/卡片共用 */
.pressed {
  transform: translate(6rpx, 6rpx);
  box-shadow: none !important;
  transition: transform 0.12s cubic-bezier(0.2, 0.8, 0.3, 1), box-shadow 0.12s ease;
}

/* 图片淡入，避免封面加载完成时的硬切换 */
image {
  transition: opacity 0.18s ease;
}

/* 输入光标跟随主题色 */
input,
textarea {
  caret-color: var(--magenta);
}

/* 底部安全区工具类：固定底栏加这个类即可避开 Home 指示条 */
.safe-bottom {
  padding-bottom: constant(safe-area-inset-bottom);
  padding-bottom: env(safe-area-inset-bottom);
}

/* #ifdef H5 */
/* H5：手机宽度下保持原样；桌面浏览器切成宽屏自适应，内容区居中 */
body {
  background: #e9e3d6;
}

uni-app {
  display: block;
  min-height: 100vh;
}

/* 让页面里的偏移装饰以内容列为参照 */
uni-page-wrapper {
  position: relative;
}

/* 手机/平板：满宽；桌面：内容最大 1100px 居中，像正常网页 */
@media (min-width: 900px) {
  uni-app,
  uni-page-wrapper {
    max-width: 1100px;
    margin-left: auto;
    margin-right: auto;
  }

  uni-app {
    box-shadow: 0 0 40px rgba(20, 17, 16, 0.12);
  }

  /* 首页背景色块原本是 fixed，桌面下会跑到内容列外面 */
  .blob {
    position: absolute;
  }

  /* 桌面一行能放下更多海报：把卡片收窄，避免整屏只有两三张 */
  .pc {
    width: 158rpx;
  }

  .pc.pc-row {
    width: 150rpx;
  }

  .uni-tabbar-bottom,
  .uni-tabbar {
    max-width: 1100px;
    left: 0;
    right: 0;
    margin: 0 auto;
  }
}
/* #endif */
</style>
