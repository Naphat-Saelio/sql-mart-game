import { useCallback, useEffect, useRef, useState } from 'react';
import type { CheatEventType, CheatLogEntry, CheatSummary } from '../types/game';
import { soundManager } from '../utils/sound';

const INITIAL_SUMMARY: CheatSummary = {
  tabSwitchCount: 0,
  copyPasteCount: 0,
  rightClickDevtoolsCount: 0,
  fullscreenExitCount: 0,
  totalCheatCount: 0,
  logs: [],
};

interface UseAntiCheatOptions {
  enabled: boolean;
}

export function useAntiCheat({ enabled }: UseAntiCheatOptions) {
  const [summary, setSummary] = useState<CheatSummary>(INITIAL_SUMMARY);
  const [activeWarning, setActiveWarning] = useState<string | null>(null);

  const summaryRef = useRef<CheatSummary>(INITIAL_SUMMARY);
  const lastTabSwitchAtRef = useRef<number>(0);
  const wasFullscreenRef = useRef<boolean>(false);

  const recordViolation = useCallback((type: CheatEventType, detail: string) => {
    const entry: CheatLogEntry = {
      type,
      detail,
      timestamp: new Date().toISOString(),
    };

    soundManager.playWarning();
    setActiveWarning(detail);

    setSummary((prev) => {
      const next: CheatSummary = {
        tabSwitchCount: prev.tabSwitchCount + (type === 'TAB_SWITCH' ? 1 : 0),
        copyPasteCount: prev.copyPasteCount + (type === 'COPY_PASTE' ? 1 : 0),
        rightClickDevtoolsCount:
          prev.rightClickDevtoolsCount + (type === 'RIGHT_CLICK_DEVTOOLS' ? 1 : 0),
        fullscreenExitCount: prev.fullscreenExitCount + (type === 'FULLSCREEN_EXIT' ? 1 : 0),
        totalCheatCount: prev.totalCheatCount + 1,
        logs: [...prev.logs, entry],
      };
      summaryRef.current = next;
      return next;
    });
  }, []);

  const resetAntiCheat = useCallback(() => {
    summaryRef.current = INITIAL_SUMMARY;
    setSummary(INITIAL_SUMMARY);
    setActiveWarning(null);
    lastTabSwitchAtRef.current = 0;
    wasFullscreenRef.current = Boolean(document.fullscreenElement);
  }, []);

  const dismissWarning = useCallback(() => {
    setActiveWarning(null);
  }, []);

  useEffect(() => {
    if (!enabled) return;

    wasFullscreenRef.current = Boolean(document.fullscreenElement);

    const handleTabSwitch = (sourceDetail: string) => {
      const now = Date.now();
      if (now - lastTabSwitchAtRef.current < 800) {
        return;
      }
      lastTabSwitchAtRef.current = now;
      recordViolation('TAB_SWITCH', sourceDetail);
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        handleTabSwitch('ตรวจพบการสลับแท็บหรือย่อหน้าจอระหว่างทำแบบทดสอบ');
      }
    };

    const onWindowBlur = () => {
      handleTabSwitch('ตรวจพบการเปลี่ยนหน้าต่างออกจากหน้าต่างข้อสอบ');
    };

    const onCopy = (e: ClipboardEvent) => {
      e.preventDefault();
      recordViolation('COPY_PASTE', 'ไม่อนุญาตให้คัดลอก (Copy) ข้อความระหว่างทำแบบทดสอบ');
    };

    const onCut = (e: ClipboardEvent) => {
      e.preventDefault();
      recordViolation('COPY_PASTE', 'ไม่อนุญาตให้ตัด (Cut) ข้อความระหว่างทำแบบทดสอบ');
    };

    const onPaste = (e: ClipboardEvent) => {
      e.preventDefault();
      recordViolation('COPY_PASTE', 'ไม่อนุญาตให้วาง (Paste) โค้ดจากภายนอกระหว่างทำแบบทดสอบ');
    };

    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      recordViolation('RIGHT_CLICK_DEVTOOLS', 'ไม่อนุญาตให้คลิกขวาระหว่างทำแบบทดสอบ');
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toUpperCase();
      const isCtrlOrMeta = e.ctrlKey || e.metaKey;

      if (key === 'F12') {
        e.preventDefault();
        recordViolation('RIGHT_CLICK_DEVTOOLS', 'ไม่อนุญาตให้เปิด Developer Tools (F12)');
        return;
      }

      if (isCtrlOrMeta && e.shiftKey && ['I', 'J', 'C'].includes(key)) {
        e.preventDefault();
        recordViolation('RIGHT_CLICK_DEVTOOLS', `ไม่อนุญาตให้ใช้คีย์ลัด Developer Tools (${key})`);
        return;
      }

      if (isCtrlOrMeta && key === 'U') {
        e.preventDefault();
        recordViolation('RIGHT_CLICK_DEVTOOLS', 'ไม่อนุญาตให้ดู Source Code (Ctrl+U)');
      }
    };

    const onFullscreenChange = () => {
      const isNowFullscreen = Boolean(document.fullscreenElement);
      if (wasFullscreenRef.current && !isNowFullscreen) {
        recordViolation('FULLSCREEN_EXIT', 'ตรวจพบการออกจากโหมดเต็มจอ (Fullscreen) ระหว่างสอบ');
      }
      wasFullscreenRef.current = isNowFullscreen;
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('blur', onWindowBlur);
    document.addEventListener('copy', onCopy);
    document.addEventListener('cut', onCut);
    document.addEventListener('paste', onPaste);
    document.addEventListener('contextmenu', onContextMenu);
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('fullscreenchange', onFullscreenChange);

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('blur', onWindowBlur);
      document.removeEventListener('copy', onCopy);
      document.removeEventListener('cut', onCut);
      document.removeEventListener('paste', onPaste);
      document.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
    };
  }, [enabled, recordViolation]);

  return {
    cheatSummary: summary,
    getLatestCheatSummary: () => summaryRef.current,
    activeWarning,
    dismissWarning,
    resetAntiCheat,
  };
}
