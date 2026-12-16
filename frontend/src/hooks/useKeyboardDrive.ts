import { useEffect, useRef } from 'react';
import type { ControlCommand } from '../types/control';

/**
 * Hook xử lý điều khiển xe bằng bàn phím (WASD + Arrow + Unikey).
 * Chỉ gửi lệnh khi trạng thái phím thay đổi; việc giữ kết nối khi ấn giữ phím
 * do heartbeat trong useCarWebSocket đảm nhiệm (300ms), tránh spam 20 lệnh/giây.
 */
export function useKeyboardDrive(
  handleCommandChange: (cmd: ControlCommand) => void,
  speedLimit: number
) {
  const pressedKeysRef = useRef({ w: false, a: false, s: false, d: false });

  useEffect(() => {
    const getDirectionFromEvent = (e: KeyboardEvent): 'w' | 'a' | 's' | 'd' | null => {
      const k = e.key ? e.key.toLowerCase() : '';
      const c = e.code || '';

      if (c === 'KeyW' || c === 'ArrowUp' || k === 'w' || k === 'ư' || k === 'arrowup') return 'w';
      if (c === 'KeyA' || c === 'ArrowLeft' || k === 'a' || k === 'arrowleft') return 'a';
      if (c === 'KeyS' || c === 'ArrowDown' || k === 's' || k === 'arrowdown') return 's';
      if (c === 'KeyD' || c === 'ArrowRight' || k === 'd' || k === 'arrowright') return 'd';
      return null;
    };

    const sendCurrentDriveCommand = () => {
      const keys = pressedKeysRef.current;
      const x = (keys.d ? 1 : 0) - (keys.a ? 1 : 0);
      const y = (keys.w ? 1 : 0) - (keys.s ? 1 : 0);
      handleCommandChange({ x, y, speedLimit });
    };

    const isTyping = (e: KeyboardEvent) =>
      e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isTyping(e)) return;
      const dir = getDirectionFromEvent(e);
      if (!dir) return;
      e.preventDefault();
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      if (!pressedKeysRef.current[dir]) {
        pressedKeysRef.current[dir] = true;
        sendCurrentDriveCommand();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (isTyping(e)) return;
      const dir = getDirectionFromEvent(e);
      if (!dir) return;
      e.preventDefault();
      pressedKeysRef.current[dir] = false;
      sendCurrentDriveCommand();
    };

    // Mất focus cửa sổ (Alt+Tab) khi đang giữ phím -> keyup không bao giờ tới -> phải tự dừng xe
    const handleBlur = () => {
      const keys = pressedKeysRef.current;
      if (keys.w || keys.a || keys.s || keys.d) {
        pressedKeysRef.current = { w: false, a: false, s: false, d: false };
        handleCommandChange({ x: 0, y: 0, speedLimit });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
    // handleCommandChange is stable (useCallback) so not needed in deps
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [speedLimit]);
}
