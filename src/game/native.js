import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { App } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';

const HAPTICS_KEY = 'sr3d_haptics';

export class NativeBridge {
  constructor() {
    this.isNative = Capacitor.isNativePlatform();
    this.hasWebVibrate = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
    this.supported = this.isNative || this.hasWebVibrate;
    try {
      this.hapticsEnabled = localStorage.getItem(HAPTICS_KEY) !== '0';
    } catch {
      this.hapticsEnabled = true;
    }
    this.lastCoinHaptic = 0;
  }

  async init(onBackButton) {
    if (!this.isNative) return;
    try {
      await StatusBar.setOverlaysWebView({ overlay: true });
      await StatusBar.setStyle({ style: Style.Dark });
      await StatusBar.hide();
    } catch {}

    try {
      App.addListener('backButton', ({ canGoBack }) => {
        if (typeof onBackButton === 'function') {
          const handled = onBackButton();
          if (handled) return;
        }
        if (!canGoBack) {
          App.exitApp();
        }
      });
    } catch {}
  }

  toggleHaptics() {
    this.hapticsEnabled = !this.hapticsEnabled;
    try {
      localStorage.setItem(HAPTICS_KEY, this.hapticsEnabled ? '1' : '0');
    } catch {}
    if (this.hapticsEnabled) this.impact('light');
    return this.hapticsEnabled;
  }

  impact(level = 'light') {
    if (!this.hapticsEnabled || !this.supported) return;
    if (this.isNative) {
      const style =
        level === 'heavy'
          ? ImpactStyle.Heavy
          : level === 'medium'
            ? ImpactStyle.Medium
            : ImpactStyle.Light;
      Haptics.impact({ style }).catch(() => {});
      return;
    }
    if (this.hasWebVibrate) {
      const ms = level === 'heavy' ? 28 : level === 'medium' ? 16 : 9;
      try { navigator.vibrate(ms); } catch {}
    }
  }

  coinTick() {
    if (!this.hapticsEnabled || !this.supported) return;
    const now = performance.now();
    if (now - this.lastCoinHaptic < 85) return;
    this.lastCoinHaptic = now;
    this.impact('light');
  }

  notify(type = 'success') {
    if (!this.hapticsEnabled || !this.supported) return;
    if (this.isNative) {
      const map = {
        success: NotificationType.Success,
        warning: NotificationType.Warning,
        error: NotificationType.Error
      };
      Haptics.notification({ type: map[type] || NotificationType.Success }).catch(() => {});
      return;
    }
    if (this.hasWebVibrate) {
      const pat = type === 'error' ? [35, 30, 50] : type === 'warning' ? [20, 25, 20] : [14, 20, 14];
      try { navigator.vibrate(pat); } catch {}
    }
  }
}
