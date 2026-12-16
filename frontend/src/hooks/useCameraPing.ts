import { useState, useEffect } from 'react';
import type { CameraConfig, TelemetryData } from '../types/control';

/**
 * Hook đo ping camera để ước tính FPS và RSSI.
 * Tách từ App.tsx dòng 74-75, 257-293.
 */
export function useCameraPing(
  cameraConfig: CameraConfig,
  isDemoMode: boolean,
  setTelemetry: React.Dispatch<React.SetStateAction<TelemetryData>>
) {
  const [realFps, setRealFps] = useState(0);
  const [realCameraRssi, setRealCameraRssi] = useState(-100);

  // Measure Real Camera Ping & FPS
  useEffect(() => {
    if (!cameraConfig.ip || !cameraConfig.port || isDemoMode) return;

    let isMounted = true;
    const measurePing = () => {
      const img = new Image();
      const startTime = Date.now();
      let settled = false;

      const report = (rssi: number, fps: number) => {
        if (!isMounted || settled) return;
        settled = true;
        clearTimeout(timeoutId);
        setRealCameraRssi(rssi);
        setRealFps(fps);
        setTelemetry(prev =>
          prev.cameraRssi === rssi && prev.cameraFps === fps ? prev : { ...prev, cameraRssi: rssi, cameraFps: fps }
        );
      };

      // Camera không phản hồi trong 2.5s -> coi như OFFLINE
      const timeoutId = setTimeout(() => {
        img.src = '';
        report(-100, 0);
      }, 2500);

      const handleLoad = () => {
        const latency = Date.now() - startTime;
        if (latency > 400) report(-88, 12);
        else if (latency > 150) report(-72, 20);
        else if (latency > 80) report(-62, 24);
        else report(-48, 30);
      };

      img.onload = handleLoad;
      // Lỗi tải ảnh = camera tắt / sai IP -> OFFLINE (trước đây bị tính nhầm là sóng "Tuyệt vời")
      img.onerror = () => report(-100, 0);
      img.src = `http://${cameraConfig.ip}:${cameraConfig.port}/shot.jpg?t=${Date.now()}`;
    };

    measurePing();
    const interval = setInterval(measurePing, 2000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [cameraConfig, isDemoMode, setTelemetry]);

  return { realFps, realCameraRssi };
}
