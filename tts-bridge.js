/* 英语学习 · 语音合成桥接（App 专用垫片）
 *
 * 背景：安卓 WebView 不自带语音合成引擎，所以网页里 `window.speechSynthesis`
 * 不存在，站内的单词朗读、音标发音会提示"浏览器不支持语音合成"。
 * 浏览器（Chrome / Edge / Safari）本身支持，本文件不会生效。
 *
 * 做法：在 App 内安装一个兼容垫片，用安卓原生 TTS 实现 Web Speech API 的
 * 常用子集（speak / cancel / getVoices / SpeechSynthesisUtterance），
 * 这样站内所有 speak() 调用无需修改即可正常发音。
 */
(function () {
  'use strict';

  var FALLBACK_LANGS = ['en-GB', 'en-US', 'en'];

  function install() {
    // 浏览器原生已支持 → 不介入
    if (typeof window.speechSynthesis !== 'undefined' && window.speechSynthesis) return true;

    var Cap = window.Capacitor;
    var TTS = Cap && Cap.Plugins && Cap.Plugins.TextToSpeech;
    if (!TTS) return false; // 不在 App 内，或插件未注册

    var voices = [
      { 'default': false, lang: 'en-GB', localService: true, name: 'Android 英式英语 (en-GB)', voiceURI: 'android-en-GB' },
      { 'default': true, lang: 'en-US', localService: true, name: 'Android 美式英语 (en-US)', voiceURI: 'android-en-US' },
      { 'default': false, lang: 'zh-CN', localService: true, name: 'Android 中文 (zh-CN)', voiceURI: 'android-zh-CN' }
    ];

    var warned = false;

    function Utterance(text) {
      this.text = text == null ? '' : String(text);
      this.lang = 'en-US';
      this.rate = 1;
      this.pitch = 1;
      this.volume = 1;
      this.voice = null;
      this.onstart = null;
      this.onend = null;
      this.onerror = null;
      this.onpause = null;
      this.onresume = null;
      this.onboundary = null;
    }

    function clamp(v, lo, hi, dflt) {
      v = parseFloat(v);
      if (isNaN(v)) return dflt;
      return Math.min(hi, Math.max(lo, v));
    }

    function fire(u, name, arg) {
      var fn = u && u[name];
      if (typeof fn === 'function') {
        try { fn.call(u, arg); } catch (e) { /* 页面回调异常不影响朗读 */ }
      }
    }

    function notifyUnavailable() {
      if (warned) return;
      warned = true;
      try {
        alert('朗读需要手机里的「文字转语音(TTS)」引擎。\n\n' +
              '请在 设置 → 辅助功能/语言与输入 → 文字转语音 中启用或安装一个语音引擎（如 Google 语音服务），然后重试。');
      } catch (e) { /* ignore */ }
      if (TTS.openInstall) { try { TTS.openInstall().catch(function () {}); } catch (e) {} }
    }

    // 依次尝试：请求语言 → en-GB → en-US → 引擎默认语言
    function speakWithFallback(u, opts, attempt) {
      TTS.speak(opts).then(function () {
        fire(u, 'onend', { type: 'end' });
      }).catch(function () {
        if (attempt === 0) {
          var next = {};
          for (var k in opts) if (Object.prototype.hasOwnProperty.call(opts, k)) next[k] = opts[k];
          next.lang = 'en-GB';
          if (next.lang === opts.lang) next.lang = 'en-US';
          speakWithFallback(u, next, 1);
        } else if (attempt === 1) {
          var noLang = {};
          for (var k2 in opts) if (Object.prototype.hasOwnProperty.call(opts, k2)) noLang[k2] = opts[k2];
          delete noLang.lang;
          speakWithFallback(u, noLang, 2);
        } else {
          fire(u, 'onerror', { error: 'synthesis-unavailable' });
          notifyUnavailable();
        }
      });
    }

    var synth = {
      speaking: false,
      pending: false,
      paused: false,
      onvoiceschanged: null,

      speak: function (utterance) {
        var u = utterance || {};
        var opts = {
          text: u.text == null ? '' : String(u.text),
          lang: u.lang || 'en-US',
          rate: clamp(u.rate, 0.1, 2, 1),
          pitch: clamp(u.pitch, 0.1, 2, 1),
          volume: clamp(u.volume, 0, 1, 1),
          // 与浏览器一致：多次调用依次排队朗读（页面里"连读两个词"依赖此行为）
          queueStrategy: 1
        };
        if (u.voice && u.voice.lang) opts.lang = u.voice.lang;

        this.speaking = true;
        fire(u, 'onstart', { type: 'start' });
        speakWithFallback(u, opts, 0);
        return undefined;
      },

      cancel: function () {
        this.speaking = false;
        try { TTS.stop().catch(function () {}); } catch (e) {}
      },

      pause: function () { try { TTS.stop().catch(function () {}); } catch (e) {} },
      resume: function () { /* 原生引擎不支持真正的暂停/续播，忽略 */ },

      getVoices: function () { return voices; }
    };

    window.SpeechSynthesisUtterance = window.SpeechSynthesisUtterance || Utterance;
    try {
      Object.defineProperty(window, 'speechSynthesis', {
        value: synth, writable: true, configurable: true, enumerable: true
      });
    } catch (e) {
      window.speechSynthesis = synth;
    }

    // 通知页面语音列表已就绪
    window.setTimeout(function () {
      try { if (typeof synth.onvoiceschanged === 'function') synth.onvoiceschanged(); } catch (e) {}
    }, 0);

    return true;
  }

  if (!install()) {
    // Capacitor 注入的桥可能在 <head> 阶段尚未就绪，稍后再试一次
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { install(); });
    } else {
      window.setTimeout(install, 0);
    }
  }
})();
