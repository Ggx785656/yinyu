/* 英语学习 · App 内更新
 *
 * 在 App（Capacitor）里：读取线上 update.json，对比本机版本号，
 * 有新版本就调用原生插件下载安装包并唤起系统安装界面。
 * 在浏览器（网页版）里：提示"网页版始终是最新内容"，不显示更新按钮。
 */
(function () {
  'use strict';

  var UPDATE_JSON_URL = 'https://ggx785656.github.io/yinyu/update.json';

  function plugins() { return (window.Capacitor && window.Capacitor.Plugins) || {}; }
  function updater() { return plugins().SelfUpdate || null; }
  function isApp() { return !!updater(); }

  // 样式随脚本注入，任何引入本文件的页面都能直接用
  function injectStyles() {
    if (document.getElementById('updStyles')) return;
    var css = '' +
      '.upd-banner{background:linear-gradient(135deg,#1a73e8,#7627bb);color:#fff;padding:11px 16px;text-align:center;' +
      'font-size:14px;font-weight:600;box-shadow:0 2px 10px rgba(0,0,0,.18);position:relative;z-index:1200}' +
      '.upd-banner a{color:#fff;background:rgba(255,255,255,.22);border-radius:20px;padding:4px 14px;margin-left:8px;' +
      'text-decoration:none;font-weight:700;white-space:nowrap}' +
      '.upd-banner a:hover{background:rgba(255,255,255,.34)}' +
      '.upd-card{background:#fff;border-radius:16px;padding:22px;box-shadow:0 8px 30px rgba(0,0,0,.15)}' +
      '.upd-head{display:flex;align-items:center;gap:14px;margin-bottom:14px}' +
      '.upd-head h2{font-size:1.25em;color:#202124;margin:0}' +
      '.upd-icon{width:52px;height:52px;border-radius:14px;display:flex;align-items:center;justify-content:center;' +
      'font-size:26px;background:linear-gradient(135deg,#1a73e8,#7627bb);flex:0 0 auto}' +
      '.upd-cur{font-size:13px;color:#5f6368;margin-top:3px}' +
      '.upd-status{font-size:15px;font-weight:600;color:#c5221f;margin:10px 0}' +
      '.upd-notes{background:#f8f9fa;border-left:4px solid #1a73e8;border-radius:8px;padding:12px 14px;margin:10px 0;' +
      'font-size:13.5px;color:#3c4043;line-height:1.75}' +
      '.upd-notes ul{margin:8px 0 0;padding-left:20px}' +
      '.upd-notes li{margin-bottom:4px}' +
      '.upd-ver{font-size:14px;font-weight:600;color:#1a73e8}' +
      '.upd-bar{height:10px;background:#e8eaed;border-radius:6px;overflow:hidden;margin:12px 0}' +
      '.upd-bar-in{height:100%;width:0;background:linear-gradient(90deg,#1a73e8,#7627bb);transition:width .25s}' +
      '.upd-actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:14px}' +
      '.upd-btn{border:2px solid #1a73e8;background:#fff;color:#1a73e8;border-radius:9px;padding:9px 18px;' +
      'font-size:14px;font-weight:700;cursor:pointer;font-family:inherit}' +
      '.upd-btn:hover{background:#e8f0fe}' +
      '.upd-btn.primary{background:#1a73e8;color:#fff}' +
      '.upd-btn.primary:hover{background:#1557b0;border-color:#1557b0}' +
      '.upd-btn:disabled{opacity:.55;cursor:default}' +
      '.upd-tip{font-size:12.5px;color:#5f6368;line-height:1.75;margin-top:12px;background:#e8f0fe;' +
      'border-left:3px solid #1a73e8;border-radius:6px;padding:9px 12px}' +
      '.upd-tip:empty{display:none}';
    var style = document.createElement('style');
    style.id = 'updStyles';
    style.textContent = css;
    (document.head || document.documentElement).appendChild(style);
  }

  function fetchLatest() {
    return fetch(UPDATE_JSON_URL + '?t=' + Date.now(), { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  }

  function fmtSize(bytes) {
    if (!bytes) return '';
    return (bytes / 1048576).toFixed(1) + ' MB';
  }

  function fmtDate(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }

  var STATUS = {
    idle: '点下面的按钮检查是否有新版本',
    checking: '正在检查更新…',
    latest: '已经是最新版本',
    available: '发现新版本',
    downloading: '正在下载…',
    error: '检查更新失败'
  };

  function buildUI(root) {
    root.innerHTML =
      '<div class="upd-card">' +
      '  <div class="upd-head">' +
      '    <div class="upd-icon">🔄</div>' +
      '    <div>' +
      '      <h2>应用更新</h2>' +
      '      <div class="upd-cur" id="updCurrent">当前版本：读取中…</div>' +
      '    </div>' +
      '  </div>' +
      '  <div class="upd-status" id="updStatus">' + STATUS.idle + '</div>' +
      '  <div class="upd-notes" id="updNotes" style="display:none"></div>' +
      '  <div class="upd-bar" id="updBar" style="display:none"><div class="upd-bar-in" id="updBarIn"></div></div>' +
      '  <div class="upd-actions">' +
      '    <button class="upd-btn primary" id="updCheck">检查更新</button>' +
      '    <button class="upd-btn" id="updInstall" style="display:none">立即更新</button>' +
      '    <button class="upd-btn" id="updPerm" style="display:none">去授权</button>' +
      '  </div>' +
      '  <div class="upd-tip" id="updTip"></div>' +
      '</div>';

    var el = function (id) { return root.querySelector('#' + id); };
    var state = { latest: null, current: null, busy: false };

    function setStatus(text) { el('updStatus').textContent = text; }
    function setTip(html) { el('updTip').innerHTML = html || ''; }
    function showNotes(app) {
      var box = el('updNotes');
      var lines = [];
      if (app.versionName) {
        lines.push('<div class="upd-ver">最新版本：<b>v' + app.versionName + '</b>' +
          (app.size ? '　·　' + fmtSize(app.size) : '') +
          (app.releasedAt ? '　·　' + fmtDate(app.releasedAt) : '') + '</div>');
      }
      if (app.notes && app.notes.length) {
        lines.push('<ul>' + app.notes.map(function (n) { return '<li>' + n + '</li>'; }).join('') + '</ul>');
      }
      box.innerHTML = lines.join('');
      box.style.display = lines.length ? 'block' : 'none';
    }

    function resetButtons() {
      el('updCheck').disabled = false;
      el('updInstall').style.display = 'none';
      el('updPerm').style.display = 'none';
      el('updBar').style.display = 'none';
    }

    function init() {
      if (!isApp()) {
        el('updCurrent').textContent = '当前使用：网页版';
        setStatus('网页版打开的就是最新内容，不需要更新。');
        el('updCheck').style.display = 'none';
        setTip('把本站「添加到主屏幕」也能当 App 用；安卓用户可下载安装包获得完全离线的版本。');
        return;
      }
      updater().getVersionInfo().then(function (info) {
        state.current = info;
        el('updCurrent').textContent = '当前版本：v' + info.versionName + '（' + info.versionCode + '）';
        if (!info.canInstall) {
          el('updPerm').style.display = 'inline-block';
          setTip('首次更新需要允许「安装未知应用」，点「去授权」打开系统开关即可。');
        }
      }).catch(function (e) {
        el('updCurrent').textContent = '当前版本：读取失败';
      });
    }

    function check() {
      if (state.busy) return;
      state.busy = true;
      el('updCheck').disabled = true;
      el('updInstall').style.display = 'none';
      setStatus(STATUS.checking);
      setTip('');

      fetchLatest().then(function (data) {
        state.latest = data.app || {};
        var latestCode = Number(state.latest.versionCode || 0);
        var curCode = Number((state.current && state.current.versionCode) || 0);

        if (latestCode > curCode) {
          setStatus(STATUS.available + ' v' + state.latest.versionName);
          showNotes(state.latest);
          el('updInstall').style.display = 'inline-block';
          el('updInstall').textContent = '立即更新（' + fmtSize(state.latest.size) + '）';
        } else {
          setStatus(STATUS.latest + '（v' + ((state.current && state.current.versionName) || '?') + '）');
          el('updNotes').style.display = 'none';
          setTip('内容更新会自动随版本发布，也可以随时回来点一次检查。');
        }
      }).catch(function (err) {
        setStatus(STATUS.error);
        setTip('请检查网络后重试。' + (err && err.message ? '（' + err.message + '）' : ''));
      }).then(function () {
        state.busy = false;
        el('updCheck').disabled = false;
        el('updCheck').textContent = '再次检查';
      });
    }

    function install() {
      if (!state.latest || !state.latest.apkUrl) return;
      el('updInstall').disabled = true;
      el('updCheck').disabled = true;
      setStatus(STATUS.downloading + ' 0%');
      el('updBar').style.display = 'block';
      el('updBarIn').style.width = '0%';

      updater().downloadAndInstall({
        url: state.latest.apkUrl,
        sha256: state.latest.sha256 || ''
      }).then(function () {
        setStatus('安装包已就绪，请在系统弹窗中点「安装」');
        setTip('安装完成后打开 App 即是最新版本，学习记录会保留。');
      }).catch(function (err) {
        var msg = (err && (err.message || err.errorMessage)) || '未知错误';
        setStatus('更新未完成');
        if (/未知应用|权限|permission/i.test(msg)) {
          el('updPerm').style.display = 'inline-block';
          setTip('需要先允许「安装未知应用」，点「去授权」打开系统开关，然后重新点「立即更新」。');
        } else {
          setTip('失败原因：' + msg + '　可稍后重试或到网页下载安装包。');
        }
        el('updInstall').disabled = false;
        el('updCheck').disabled = false;
      });
    }

    el('updCheck').addEventListener('click', check);
    el('updInstall').addEventListener('click', install);
    el('updPerm').addEventListener('click', function () {
      updater().openInstallSettings().catch(function () {});
    });

    // 原生事件
    if (isApp()) {
      var U = updater();
      if (U.addListener) {
        U.addListener('downloadProgress', function (d) {
          var pct = (d && d.percent) || 0;
          setStatus(STATUS.downloading + ' ' + pct + '%');
          el('updBarIn').style.width = pct + '%';
        });
        U.addListener('installPermissionRequired', function () {
          el('updPerm').style.display = 'inline-block';
          setTip('请在系统设置中允许本应用「安装未知应用」，然后回到这里重新点「立即更新」。');
        });
        U.addListener('installStarted', function () {
          setStatus('已唤起系统安装界面');
        });
        U.addListener('downloadFailed', function () { /* 由 catch 分支统一提示 */ });
      }
    }

    init();

    // 打开页面时自动检查一次
    if (isApp()) window.setTimeout(check, 400);
  }

  // 首页顶部静默检查：有新版本时插入一条提示
  function silentCheckBanner() {
    if (!isApp()) return;
    fetchLatest().then(function (data) {
      var app = data.app || {};
      var latestCode = Number(app.versionCode || 0);
      return updater().getVersionInfo().then(function (info) {
        if (latestCode <= Number(info.versionCode || 0)) return;
        var bar = document.createElement('div');
        bar.className = 'upd-banner';
        bar.innerHTML = '🎉 发现新版本 v' + app.versionName + '　' +
          '<a href="' + bannerHref() + '">查看并更新</a>';
        document.body.insertBefore(bar, document.body.firstChild);
      });
    }).catch(function () { /* 静默失败，不打扰用户 */ });
  }

  function bannerHref() {
    var p = window.location.pathname;
    if (/\/高中\//.test(p)) return '../更新.html';
    return '更新.html';
  }

  window.YinyuUpdate = { isApp: isApp, check: fetchLatest, mount: buildUI };

  injectStyles();

  // 首页自动挂横幅
  document.addEventListener('DOMContentLoaded', function () {
    injectStyles();
    var p = window.location.pathname;
    if (/(\/|\/index\.html|\/start\.html)$/i.test(p)) silentCheckBanner();
  });
})();
