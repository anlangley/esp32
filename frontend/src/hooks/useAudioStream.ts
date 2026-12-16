import { useState, useRef, useCallback } from 'react';
import type { CameraConfig } from '../types/control';

/**
 * Hook quản lý luồng âm thanh trực tiếp từ IP Camera (IP Webcam Android).
 * Tự động thử lần lượt các định dạng: đường dẫn cấu hình -> /audio.wav -> /audio.opus -> /audio.aac.
 */
export function useAudioStream(cameraConfig: CameraConfig) {
  const [audioState, setAudioState] = useState<'off' | 'connecting' | 'playing' | 'error'>('off');
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const toggleAudio = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (audioState === 'playing' || audioState === 'connecting') {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      setAudioState('off');
      return;
    }

    setAudioState('connecting');
    audio.muted = false;

    const candidates = Array.from(
      new Set([cameraConfig.audioPath || '/audio.wav', '/audio.wav', '/audio.opus', '/audio.aac'])
    );

    for (const candidatePath of candidates) {
      const liveAudioUrl = `http://${cameraConfig.ip}:${cameraConfig.port}${candidatePath}?live=${Date.now()}`;
      try {
        audio.pause();
        audio.src = liveAudioUrl;
        audio.load();
        await audio.play();
        setAudioState('playing');
        return;
      } catch (err) {
        console.warn(`[AudioStream] Không phát được ${candidatePath}, thử định dạng tiếp theo...`, err);
      }
    }

    console.error('[AudioStream] Tất cả định dạng âm thanh đều thất bại.');
    setAudioState('error');
  }, [audioState, cameraConfig]);

  return { audioState, audioRef, toggleAudio };
}
