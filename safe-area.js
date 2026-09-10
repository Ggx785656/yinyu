/* 英语学习 · 系统栏安全区适配（App 专用）
 *
 * 安卓 15 起，targetSdk 35 的应用会被强制 edge-to-edge：窗口内容绘制到状态栏下方，
 * 于是网页里 position:fixed;top:0 的顶部导航会被信号/电量图标压住，点不到。
 *
 * 原生侧已经退出该强制行为（styles.xml 的 windowOptOutEdgeToEdgeEnforcement），
 * 本文件是兜底：向原生查询系统栏实际占用的高度，若内容确实被覆盖，
 * 就把顶部导航和页面内容整体下移，保证按钮可点。
 * 浏览器里没有该插件，本文件不做任何事。
 */
(function () {
  'use strict';

  function plugin() {
    var C = window.Capacitor;
    if (!C || !C.Plugins) return null;
    var P = C.Plugins.SelfUpdate;
    return (P && typeof P.getSafeArea === 'function') ? P : null;
  }

  function ready(fn) {
    if (document.body) fn();
    else document.addEventListener('DOMContentLoaded', fn);
  }

  function apply(d) {
    var top = Number((d && d.topPx) || 0);
    var bottom = Number((d && d.bottomPx) || 0);
    if (!top && !bottom) return;

    ready(function () {
      var root = document.documentElement;

      if (top > 0) {
        var navs = document.querySelectorAll('.top-nav');
        for (var i = 0; i < navs.length; i++) {
          var nav = navs[i];
          if (nav.getAttribute('data-safe-top') === '1') continue;
          var baseH = nav.getBoundingClientRect().height;
          nav.setAttribute('data-safe-top', '1');
          nav.style.boxSizing = 'border-box';
          nav.style.paddingTop = top + 'px';
          nav.style.height = (baseH + top) + 'px';
        }
        // 页面内容整体下移，避免被导航/状态栏压住（用标记保证只做一次，不累加）
        if (document.body.getAttribute('data-safe-body-top') !== '1') {
          document.body.setAttribute('data-safe-body-top', '1');
          var basePt = parseFloat(getComputedStyle(document.body).paddingTop) || 0;
          document.body.style.paddingTop = (basePt + top) + 'px';
        }
        root.style.setProperty('--sat', top + 'px');
      }

      if (bottom > 0) {
        var bars = document.querySelectorAll('.mobile-actions, .bottom-bar, .action-bar, .tab-bar');
        for (var j = 0; j < bars.length; j++) {
          var el = bars[j];
          if (el.getAttribute('data-safe-bottom') === '1') continue;
          var baseHB = el.getBoundingClientRect().height;
          el.setAttribute('data-safe-bottom', '1');
          el.style.boxSizing = 'border-box';
          el.style.paddingBottom = bottom + 'px';
          if (baseHB > 0) el.style.height = (baseHB + bottom) + 'px';
        }
        if (document.body.getAttribute('data-safe-body-bottom') !== '1') {
          document.body.setAttribute('data-safe-body-bottom', '1');
          var basePb = parseFloat(getComputedStyle(document.body).paddingBottom) || 0;
          document.body.style.paddingBottom = (basePb + bottom) + 'px';
        }
        root.style.setProperty('--sab', bottom + 'px');
      }
    });
  }

  function run(retry) {
    var P = plugin();
    if (!P) {
      // Capacitor 桥可能还没注入，稍后再试一次
      if (retry) window.setTimeout(function () { run(false); }, 350);
      return;
    }
    P.getSafeArea().then(apply).catch(function () { /* 失败则保持原样 */ });
  }

  run(true);

  // 屏幕旋转 / 窗口尺寸变化后重新测量
  window.addEventListener('resize', function () {
    if (!plugin()) return;
    window.setTimeout(function () { run(false); }, 150);
  });
})();
