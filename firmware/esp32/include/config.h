#ifndef CONFIG_H
#define CONFIG_H

#include <Arduino.h>
#include <WiFi.h>

// ================= ĐỊNH DANH THIẾT BỊ XE IOT (BẢO MẬT PHẦN CỨNG) =================
#if __has_include("config_secret.h")
  #include "config_secret.h"
#endif

// Các giá trị mặc định mẫu khi push lên Git (Không bao giờ ghi đè bí mật thật)
#ifndef VEHICLE_CODE
  #define VEHICLE_CODE "YOUR_CAR_CODE"
#endif

#ifndef VEHICLE_PIN
  #define VEHICLE_PIN  "YOUR_PIN_CODE"
#endif

#ifndef SECRET_WIFI_SSID
  #define SECRET_WIFI_SSID "YOUR_WIFI_SSID"
#endif

#ifndef SECRET_WIFI_PASS
  #define SECRET_WIFI_PASS "YOUR_WIFI_PASS"
#endif

// ================= CẤU HÌNH MẠNG & SERVER =================
const char* const WIFI_SSID = SECRET_WIFI_SSID;
const char* const WIFI_PASS = SECRET_WIFI_PASS;
const char* const WS_HOST   = "192.168.1.22"; // IP mặc định dự phòng của máy chủ nếu không tìm thấy UDP
const int         WS_PORT   = 3000;
const int         UDP_DISCOVERY_PORT = 41234;

// Cấu hình IP Tĩnh (Static IP) cố định cho ESP32
const IPAddress LOCAL_IP(192, 168, 1, 200);
const IPAddress GATEWAY(192, 168, 1, 1);
const IPAddress SUBNET(255, 255, 255, 0);
const IPAddress PRIMARY_DNS(8, 8, 8, 8);
const IPAddress SECONDARY_DNS(8, 8, 4, 4);

// Cấu hình Watchdog Timer (Timeout tính bằng giây)
#define WDT_TIMEOUT_SEC 5

// Công tắc tính năng cảm biến
#define ENABLE_ULTRASONIC              true
#define ENABLE_ULTRASONIC_AUTO_REVERSE true
#define ENABLE_BATTERY_MONITOR         true

// Cấu hình Pin LiPo 2S (2 cell nối tiếp: Đầy 100% = 8.4V, Định danh = 7.4V, Cạn an toàn 0% = 6.4V)
// Hệ số cầu phân áp module 0-25V: R1=30k, R2=7.5k -> hệ số nhân = (30 + 7.5) / 7.5 = 5.0
// (Có thể tinh chỉnh BATTERY_CALIBRATION_FACTOR nếu đồng hồ VOM lệch nhẹ do sai số điện trở module)
const float BATTERY_2S_MAX_VOLT        = 8.40f;
const float BATTERY_2S_MIN_VOLT        = 6.40f;
const float BATTERY_DIVIDER_RATIO      = 5.00f;
const float BATTERY_CALIBRATION_FACTOR = 1.00f;

// Cấu hình tự động lùi tránh vật cản (Ultrasonic Auto-Reverse Avoidance)
const float ULTRASONIC_ALARM_DIST_CM      = 7.0f;    // Ngưỡng báo động lùi khẩn cấp (7cm)
const float ULTRASONIC_SAFE_DIST_CM       = 20.0f;   // Ngưỡng an toàn ngắt lùi (20cm)
const int   AUTO_REVERSE_PWM              = -204;    // Xung PWM lùi (80% của 255 = 204)
const unsigned long AUTO_REVERSE_MAX_TIME_MS = 3000; // Thời gian lùi tối đa (3000ms)

// Cấu hình chế độ Bám theo vật thể (Follow Mode)
#define ENABLE_FOLLOW_MODE true
const float FOLLOW_IDEAL_MIN_CM = 20.0f;  // Khoảng cách lý tưởng tối thiểu (20cm)
const float FOLLOW_IDEAL_MAX_CM = 30.0f;  // Khoảng cách lý tưởng tối đa (30cm)
const float FOLLOW_FAR_CM       = 40.0f;  // Xa hơn → tiến nhanh
const float FOLLOW_LOST_CM      = 100.0f; // Mất mục tiêu → dừng (>1m)
const int   FOLLOW_MAX_PWM      = 178;    // Tốc độ tiến tối đa khi bám theo (70% của 255)


// ================= CẤU HÌNH PINOUT ESP32 =================
// 1. Động cơ (Motor Driver Pins)
#define PIN_MOTOR_L_PWM  25
#define PIN_MOTOR_L_IN1  26
#define PIN_MOTOR_L_IN2  27

#define PIN_MOTOR_R_PWM  14
#define PIN_MOTOR_R_IN3  12
#define PIN_MOTOR_R_IN4  13

// LEDC PWM Settings (20kHz siêu âm - triệt tiêu tiếng e e kêu rít động cơ)
const int PWM_FREQ       = 20000;
const int PWM_RESOLUTION = 8; // 8-bit (0-255)

// 2. Cảm biến khoảng cách (HC-SR04)
#define PIN_TRIG  18
#define PIN_ECHO  19

// 3. Đo điện áp Pin (ADC)
#define PIN_BATTERY_ADC 34

// 4. Nhận tín hiệu S.BUS
#define PIN_RC_SBUS_RX 16

// ================= THỜI GIAN TIMEOUT (MS) =================
const unsigned long WEB_FAILSAFE_TIMEOUT_MS  = 1500;
const unsigned long SBUS_FAILSAFE_TIMEOUT_MS = 500;

// ================= CẤU TRÚC DỮ LIỆU CHUNG =================
struct ControlCommand {
  float x;          // -1.0 đến 1.0
  float y;          // -1.0 đến 1.0
  int speedLimit;   // % (20-100)
  unsigned long lastCmdTime;
};

struct RCState {
  int ch1;          // Steering (Quay trái/phải, 1000-2000)
  int ch2;          // Extra / Auxiliary
  int ch3;          // Throttle (Tiến/lùi, 1000-2000)
  int ch4;          // Extra / Servo
  int ch5;          // Auxiliary switch
  int ch6;          // Mode switch (Bật/Tắt S.BUS, 1000-2000)
  bool isRcMode;
  bool isFailsafe;
  bool isFrameLost;
  unsigned long lastValidTime;
};

struct TelemetryData {
  float batteryPercentage;
  float batteryVoltage;
  float distance;
  float temperature;
  int rssi;
  int speed;
  int latency;
  bool isRcMode;
  int rcThrottle;
  int rcSteer;
};

#endif // CONFIG_H
