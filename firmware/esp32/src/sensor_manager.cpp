#include "sensor_manager.h"

#if ENABLE_ULTRASONIC
static volatile uint32_t s_echoStartTime = 0;
static volatile uint32_t s_echoDuration = 0;
static volatile bool     s_newDistanceAvailable = false;
static float            s_cachedDistance = 999.0f;

// ISR xử lý ngắt bắt cạnh xung ECHO (100% Non-blocking, loại bỏ pulseIn)
static void IRAM_ATTR echoIsrHandler() {
  uint32_t now = micros();
  if (digitalRead(PIN_ECHO) == HIGH) {
    s_echoStartTime = now;
  } else {
    if (s_echoStartTime > 0) {
      s_echoDuration = now - s_echoStartTime;
      s_newDistanceAvailable = true;
      s_echoStartTime = 0;
    }
  }
}
#endif

void initSensorManager() {
#if ENABLE_ULTRASONIC
  pinMode(PIN_TRIG, OUTPUT);
  pinMode(PIN_ECHO, INPUT);
  digitalWrite(PIN_TRIG, LOW);

  // Đăng ký ngắt CHANGE cho chân ECHO để đo độ rộng xung hoàn toàn không block CPU
  attachInterrupt(digitalPinToInterrupt(PIN_ECHO), echoIsrHandler, CHANGE);
#endif

#if ENABLE_BATTERY_MONITOR
  pinMode(PIN_BATTERY_ADC, INPUT);
  analogReadResolution(12);
  analogSetPinAttenuation(PIN_BATTERY_ADC, ADC_11db); // Dải đo chuẩn 0 - 3.1V (tương ứng 0 - 15.5V qua cầu chia 5)
#endif
}

void triggerUltrasonicMeasure() {
#if ENABLE_ULTRASONIC
  digitalWrite(PIN_TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(PIN_TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(PIN_TRIG, LOW);
#endif
}

float readDistanceNonBlocking() {
#if ENABLE_ULTRASONIC
  static unsigned long s_lastValidReadMs = 0;
  if (s_newDistanceAvailable) {
    s_newDistanceAvailable = false;
    uint32_t duration = s_echoDuration;
    s_lastValidReadMs = millis();

    if (duration == 0 || duration > 35000) {
      s_cachedDistance = 999.0f;
    } else {
      s_cachedDistance = (float)duration * 0.0343f / 2.0f;
    }
  } else if (millis() - s_lastValidReadMs > 300) {
    // Không nhận được xung ECHO > 300ms (rút dây / cảm biến lỗi): bỏ giá trị cũ,
    // tránh xe kẹt mãi ở chế độ tự lùi vì khoảng cách "đóng băng" ở mức 5cm.
    s_cachedDistance = 999.0f;
  }
  return s_cachedDistance;
#else
  return 999.0f;
#endif
}

float readBatteryVoltage() {
#if ENABLE_BATTERY_MONITOR
  static float s_smoothedVolt = 0.0f;

  // Lấy mẫu 16 lần bằng analogReadMilliVolts (sử dụng dữ liệu hiệu chuẩn eFuse tại nhà máy của ESP32,
  // chính xác hơn rất nhiều so với analogRead() * 3.3 / 4095 vốn bị sai số phi tuyến ~0.2-0.4V)
  uint32_t sumMv = 0;
  for (int i = 0; i < 16; i++) {
    sumMv += analogReadMilliVolts(PIN_BATTERY_ADC);
  }
  float pinVoltage = (sumMv / 16.0f) / 1000.0f; // Đổi mV -> V tại chân GPIO 34
  float measuredVolt = pinVoltage * BATTERY_DIVIDER_RATIO * BATTERY_CALIBRATION_FACTOR;

  // Nếu chân ADC hở hoặc chưa cấp nguồn vào module (< 1.0V) -> trả về 0.0V
  if (measuredVolt < 1.0f) {
    s_smoothedVolt = 0.0f;
    return 0.0f;
  }

  // Bộ lọc thông thấp EMA (alpha = 0.25) chống nhảy số điện áp khi động cơ đề-pa sụt áp tức thời
  if (s_smoothedVolt < 1.0f) {
    s_smoothedVolt = measuredVolt;
  } else {
    s_smoothedVolt = 0.75f * s_smoothedVolt + 0.25f * measuredVolt;
  }
  return s_smoothedVolt;
#else
  return BATTERY_2S_MAX_VOLT;
#endif
}
