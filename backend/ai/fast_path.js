// ============================================================================
// FAST-PATH REGEX ROUTER — Xử lý siêu tốc < 5ms, 0 Token, 0 Latency
// Tự động phân tích câu lệnh tiếng Việt (đơn hoặc đa bước) bằng Regex Matcher
// ============================================================================

import { EMOTION_NAME_MAP } from './tool_registry.js';

/**
 * Trích xuất thời gian di chuyển (ms) từ số ("1 giây", "2s") hoặc từ chữ Tiếng Việt ("một giây", "nửa giây", "hai giây")
 */
function parseDurationMs(text, defaultMs = 1000) {
  const wordMatch = text.match(/(nửa|một|1|hai|2|ba|3|bốn|tư|4|năm|5|sáu|6|bảy|7|tám|8|chín|9|mười|10)\s*(?:giây|s|sec)/i);
  if (wordMatch) {
    const wordMap = {
      'nửa': 0.5,
      'một': 1, '1': 1,
      'hai': 2, '2': 2,
      'ba': 3, '3': 3,
      'bốn': 4, 'tư': 4, '4': 4,
      'năm': 5, '5': 5,
      'sáu': 6, '6': 6,
      'bảy': 7, '7': 7,
      'tám': 8, '8': 8,
      'chín': 9, '9': 9,
      'mười': 10, '10': 10,
    };
    const val = wordMap[wordMatch[1].toLowerCase()];
    if (val) return Math.round(val * 1000);
  }

  const digitMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:giây|s|sec)/i);
  if (digitMatch) {
    return Math.round(parseFloat(digitMatch[1]) * 1000);
  }

  return defaultMs;
}

/**
 * Danh sách các quy tắc khớp lệnh đơn lẻ
 */
const COMMAND_RULES = [
  {
    name: 'moveForward',
    pattern: /(?:\btiến\b|\bđi tới\b|\blái tới\b|\bchạy tới\b|\blên phía trước\b|\btiến lên\b|\btiến tới\b|\bchạy lên\b|\bđi lên\b|\btiến về phía trước\b)/i,
    extract: (text) => {
      const speedMatch = text.match(/(?:tốc độ|speed)\s*(\d+)/i);
      return {
        speed: speedMatch ? parseInt(speedMatch[1]) : 50,
        duration_ms: parseDurationMs(text, 1000),
      };
    },
    reply: 'Dạ Bố AN, con đang cho xe tiến lên ạ! 🚗',
  },
  {
    name: 'moveBackward',
    pattern: /(?:\blùi\b|\bđi lùi\b|\bchạy lùi\b|\blùi lại\b|\bquay lại\b|\bde xe\b|\bthụt lùi\b)/i,
    extract: (text) => {
      const speedMatch = text.match(/(?:tốc độ|speed)\s*(\d+)/i);
      return {
        speed: speedMatch ? parseInt(speedMatch[1]) : 50,
        duration_ms: parseDurationMs(text, 1000),
      };
    },
    reply: 'Dạ Bố AN, con đang cho xe lùi lại ạ! 🔙',
  },
  {
    name: 'turnLeft',
    pattern: /(?:\brẽ trái\b|\bquay trái\b|\bsang trái\b|\bxoay trái\b|\bbẻ trái\b|\bcua trái\b|\brẽ qua trái\b)/i,
    extract: (text) => {
      const speedMatch = text.match(/(?:tốc độ|speed)\s*(\d+)/i);
      return {
        speed: speedMatch ? parseInt(speedMatch[1]) : 40,
        duration_ms: parseDurationMs(text, 800),
      };
    },
    reply: 'Dạ Bố AN, con đang cho xe rẽ trái ạ! ⬅️',
  },
  {
    name: 'turnRight',
    pattern: /(?:\brẽ phải\b|\bquay phải\b|\bsang phải\b|\bxoay phải\b|\bbẻ phải\b|\bcua phải\b|\brẽ qua phải\b)/i,
    extract: (text) => {
      const speedMatch = text.match(/(?:tốc độ|speed)\s*(\d+)/i);
      return {
        speed: speedMatch ? parseInt(speedMatch[1]) : 40,
        duration_ms: parseDurationMs(text, 800),
      };
    },
    reply: 'Dạ Bố AN, con đang cho xe rẽ phải ạ! ➡️',
  },
  {
    name: 'driveCircle',
    pattern: /(?:\bvòng tròn\b|\bđi vòng tròn\b|\bxoay vòng tròn\b|\bchạy vòng tròn\b|\blái vòng tròn\b)/i,
    extract: (text) => ({
      duration_ms: parseDurationMs(text, 3500),
    }),
    reply: 'Dạ Bố AN, con đang cho xe chạy vòng tròn đây ạ! 🔄',
  },
  {
    name: 'driveZigzag',
    pattern: /(?:\bziczac\b|\bđi ziczac\b|\bchạy ziczac\b|\blái ziczac\b)/i,
    extract: () => ({}),
    reply: 'Dạ Bố AN, con đang cho xe chạy lượn ziczac đây ạ! 〰️',
  },
  {
    name: 'stop',
    pattern: /(?:\bdừng\b|\bstop\b|\bngừng\b|\bphanh\b|\bthôi\b|\bđứng lại\b|\bngưng\b|\btắt xe\b|\bphanh lại\b)/i,
    extract: () => ({}),
    reply: 'Dạ Bố AN, con đã phanh dừng xe lại rồi ạ! 🛑',
  },
  {
    name: 'readBattery',
    pattern: /(?:\bmức pin\b|\bnăng lượng\b|\bđiện áp\b|\bcòn bao nhiêu % pin\b|\bxem pin\b|\bkiểm tra pin\b|\bpin\b|\bbattery\b)/i,
    extract: () => ({}),
    reply: null,
  },
  {
    name: 'readDistance',
    pattern: /(?:\bkhoảng cách\b|\bvật cản\b|\bsiêu âm\b|\bchướng ngại\b|\bphía trước\b|\bđo khoảng cách\b|\bxem khoảng cách\b)/i,
    extract: () => ({}),
    reply: null,
  },
  {
    name: 'captureImage',
    pattern: /(?:\bchụp ảnh\b|\bchụp hình\b|\bchụp lại\b|\bcapture\b|\bscreenshot\b)/i,
    extract: () => ({ label: 'voice_capture' }),
    reply: 'Dạ Bố AN, con đang chụp ảnh ạ! 📸',
  },
  {
    name: 'flashLight',
    pattern: /(?:\bbật đèn\b|\bmở đèn\b|\bđèn pha\b|\bflash on\b|\bbật flash\b|\btắt đèn\b|\boff đèn\b|\btắt flash\b)/i,
    extract: (text) => ({ enable: !/tắt/i.test(text) }),
    reply: (params) => params.enable ? 'Dạ Bố AN, con đã bật đèn pha rồi ạ! 💡' : 'Dạ Bố AN, con đã tắt đèn pha rồi ạ! 🌑',
  },
  {
    name: 'beep',
    pattern: /(?:\bbấm còi\b|\bbáo hiệu\b|\bcòi\b|\bbeep\b|\bbíp\b|\bhorn\b)/i,
    extract: () => ({ duration_ms: 300 }),
    reply: 'Dạ Bố AN, con bấm còi đây ạ! 📢 Bíp bíp!',
  },
  // ==================== BẬT / TẮT CÁC MODE XỬ LÝ ẢNH (COMPUTER VISION) ====================
  {
    name: 'setVisionMode',
    pattern: /(?:toàn bộ|tất cả|hết|full)\s*(?:chế độ|mode|thuật toán)?\s*(?:xử lý ảnh|cv|thị giác|camera)/i,
    extract: (text) => ({ preset: /(?:tắt|off|ngắt|hủy)/i.test(text) ? 'all_off' : 'all_on' }),
    reply: (p) => p.preset === 'all_on'
      ? 'Dạ Bố AN, con đã BẬT toàn bộ các thuật toán Xử lý ảnh (Gamma/CLAHE, Khử rung, Freespace, Optical Flow và Hợp nhất đa nguồn OR) rồi ạ! 👁️✨'
      : 'Dạ Bố AN, con đã đưa các chế độ Xử lý ảnh về mặc định rồi ạ! 🔄',
  },
  {
    name: 'setVisionMode',
    pattern: /(?:\btiền xử lý\b|\bpreprocess\b|\bbù sáng\b|\bgamma\b|\bclahe\b|\btăng cường ảnh\b)/i,
    extract: (text) => ({ ENABLE_PREPROCESS: !/(?:tắt|off|ngắt|hủy)/i.test(text) }),
    reply: (p) => `Dạ Bố AN, con đã ${p.ENABLE_PREPROCESS ? 'BẬT' : 'TẮT'} chế độ Tiền xử lý thích nghi (Bù sáng Gamma & CLAHE) rồi ạ! ☀️`,
  },
  {
    name: 'setVisionMode',
    pattern: /(?:\bkhử rung\b|\bchống rung\b|\bổn định ảnh\b|\bstabilizer\b|\bstabilization\b)/i,
    extract: (text) => ({ ENABLE_STABILIZER: !/(?:tắt|off|ngắt|hủy)/i.test(text) }),
    reply: (p) => `Dạ Bố AN, con đã ${p.ENABLE_STABILIZER ? 'BẬT' : 'TẮT'} chế độ Ổn định & Khử rung ảnh (Lucas-Kanade RANSAC) rồi ạ! 📷`,
  },
  {
    name: 'setVisionMode',
    pattern: /(?:\blọc mờ\b|\blọc nhòe\b|\bblur filter\b|\bkhóa phanh khi mờ\b)/i,
    extract: (text) => ({ ENABLE_BLUR_FILTER: !/(?:tắt|off|ngắt|hủy)/i.test(text) }),
    reply: (p) => `Dạ Bố AN, con đã ${p.ENABLE_BLUR_FILTER ? 'BẬT' : 'TẮT'} bộ lọc khung hình mờ (Blur Filter) rồi ạ! 🔍`,
  },
  {
    name: 'setVisionMode',
    pattern: /(?:\bfreespace\b|\bsàn trống\b|\bphân đoạn sàn\b|\bphân đoạn mặt sàn\b|\bvật cản sàn\b)/i,
    extract: (text) => ({ ENABLE_FREESPACE: !/(?:tắt|off|ngắt|hủy)/i.test(text) }),
    reply: (p) => `Dạ Bố AN, con đã ${p.ENABLE_FREESPACE ? 'BẬT' : 'TẮT'} chế độ Phân đoạn mặt sàn (Freespace Histogram 2D) rồi ạ! 🟣`,
  },
  {
    name: 'setVisionMode',
    pattern: /(?:\bdòng quang học\b|\boptical flow\b|\bfarneback\b|\bchế độ flow\b|\bbật flow\b|\btắt flow\b)/i,
    extract: (text) => ({ ENABLE_FLOW: !/(?:tắt|off|ngắt|hủy)/i.test(text) }),
    reply: (p) => `Dạ Bố AN, con đã ${p.ENABLE_FLOW ? 'BẬT' : 'TẮT'} chế độ Dòng quang học (Optical Flow Farneback) rồi ạ! 🌊`,
  },
  {
    name: 'setVisionMode',
    pattern: /(?:\botsu\b|\badaptive\b|\bnhị phân hóa\b|\bphân ngưỡng\b)/i,
    extract: (text) => {
      if (/otsu/i.test(text)) return { LANE_THRESHOLD_MODE: 'otsu' };
      if (/adaptive|thích nghi|cục bộ/i.test(text)) return { LANE_THRESHOLD_MODE: 'adaptive' };
      return { LANE_THRESHOLD_MODE: 'auto' };
    },
    reply: (p) => `Dạ Bố AN, con đã chuyển chế độ Phân ngưỡng nhị phân sang "${p.LANE_THRESHOLD_MODE.toUpperCase()}" rồi ạ! 🎚️`,
  },
  {
    name: 'setVisionMode',
    pattern: /(?:\bhợp nhất\b|\bfusion\b|\bđa nguồn\b|\bbiểu quyết\b|\bchế độ or\b|\bchế độ vote\b|\bchỉ dùng yolo\b|\byolo only\b)/i,
    extract: (text) => {
      if (/vote|biểu quyết/i.test(text)) return { FUSION_MODE: 'vote' };
      if (/chỉ dùng yolo|yolo only|tắt hợp nhất/i.test(text)) return { FUSION_MODE: 'yolo_only' };
      return { FUSION_MODE: 'or', ENABLE_FREESPACE: true };
    },
    reply: (p) => `Dạ Bố AN, con đã chuyển chế độ Hợp nhất cảm biến (Sensor Fusion) sang "${p.FUSION_MODE.toUpperCase()}" rồi ạ! 🔗`,
  },
  // ==================== BẬT / TẮT CÁC CHẾ ĐỘ XE & GIAO DIỆN ====================
  {
    name: 'setCarMode',
    pattern: /(?:\bbám theo\b|\bđi theo\b|\bfollow mode\b|\bchế độ follow\b|\bchế độ bám\b|\btheo đuôi\b)/i,
    extract: (text) => ({ mode: 'follow', enabled: !/(?:tắt|off|ngắt|hủy|dừng)/i.test(text) }),
    reply: (p) => `Dạ Bố AN, con đã ${p.enabled ? 'BẬT' : 'TẮT'} chế độ Bám theo vật thể (Follow Mode) rồi ạ! 🎯`,
  },
  {
    name: 'setCarMode',
    pattern: /(?:\bchế độ demo\b|\bgame demo\b|\bmô phỏng 2d\b|\bbật demo\b|\btắt demo\b|\bxe ảo\b)/i,
    extract: (text) => ({ mode: 'demo', enabled: !/(?:tắt|off|ngắt|hủy|thoát)/i.test(text) }),
    reply: (p) => `Dạ Bố AN, con đã ${p.enabled ? 'BẬT chế độ Demo mô phỏng 2D' : 'TẮT chế độ Demo để về Camera thật'} rồi ạ! 🎮`,
  },
  {
    name: 'setCarMode',
    pattern: /(?:\bchế độ fpv\b|\bbuồng lái fpv\b|\bbật fpv\b|\btắt fpv\b|\bthoát fpv\b|\bmàn hình fpv\b)/i,
    extract: (text) => ({ mode: 'fpv', enabled: !/(?:tắt|off|ngắt|hủy|thoát)/i.test(text) }),
    reply: (p) => `Dạ Bố AN, con đã ${p.enabled ? 'chuyển sang giao diện Buồng lái FPV' : 'quay về giao diện Desktop Dashboard'} rồi ạ! 🖥️`,
  },
  {
    name: 'setCarMode',
    pattern: /(?:\byolo\b|\bnhận diện vật thể\b|\bnhận diện ai\b|\bai vision\b)/i,
    extract: (text) => ({ mode: 'yolo', enabled: !/(?:tắt|off|ngắt|hủy)/i.test(text) }),
    reply: (p) => `Dạ Bố AN, con đã ${p.enabled ? 'BẬT' : 'TẮT'} nhận diện AI YOLOv8 rồi ạ! 🤖`,
  },
  {
    name: 'setCarMode',
    pattern: /(?:\bbảng hud\b|\bthông số cv\b|\bbảng thông số\b|\btelemetry hud\b|\bbật hud\b|\btắt hud\b|\bẩn hud\b)/i,
    extract: (text) => ({ mode: 'hud', enabled: !/(?:tắt|off|ẩn|đóng)/i.test(text) }),
    reply: (p) => `Dạ Bố AN, con đã ${p.enabled ? 'HIỂN THỊ' : 'ẨN'} bảng thông số CV Telemetry HUD rồi ạ! 📊`,
  },
  {
    name: 'setCarMode',
    pattern: /(?:\bloa camera\b|\bâm thanh camera\b|\bmic camera\b|\bbật loa\b|\btắt loa\b)/i,
    extract: (text) => ({ mode: 'audio', enabled: !/(?:tắt|off|ngắt)/i.test(text) }),
    reply: (p) => `Dạ Bố AN, con đã ${p.enabled ? 'BẬT' : 'TẮT'} âm thanh trực tiếp từ IP Camera rồi ạ! 🔊`,
  },
  {
    name: 'setCarMode',
    pattern: /(?:\bxoay camera\b|\bxoay hình\b|\blật camera\b|\bquay camera\b)/i,
    extract: (text) => {
      const degMatch = text.match(/(0|90|180|270)/);
      return { mode: 'rotation', value: degMatch ? parseInt(degMatch[1], 10) : -1 };
    },
    reply: (p) => p.value >= 0
      ? `Dạ Bố AN, con đã xoay Camera sang góc ${p.value}° rồi ạ! 🔄`
      : 'Dạ Bố AN, con đã xoay góc Camera thêm 90° rồi ạ! 🔄',
  },
  {
    name: 'setCarMode',
    pattern: /(?:đặt tốc độ|chỉnh tốc độ|giới hạn tốc độ|tốc độ tối đa|set speed)\s*(\d+)?/i,
    extract: (text) => {
      const m = text.match(/(\d+)/);
      const spd = m ? Math.min(100, Math.max(10, parseInt(m[1], 10))) : 100;
      return { mode: 'speed_limit', value: spd };
    },
    reply: (p) => `Dạ Bố AN, con đã đặt giới hạn tốc độ xe ở mức ${p.value}% rồi ạ! ⚡`,
  },
  {
    name: 'changeEmotion',
    pattern: /(?:\bbiểu cảm\b|\bđổi\b|\bmặt\b|\bcảm xúc\b|\bchuyển\b|\bthay đổi\b)/i,
    extract: (text) => {
      const normalized = text.trim().toLowerCase();
      // Sắp xếp các từ khóa tiếng Việt theo độ dài giảm dần để match từ dài hơn trước
      const sortedEntries = Object.entries(EMOTION_NAME_MAP).sort((a, b) => b[0].length - a[0].length);
      for (const [vnName, emotionKey] of sortedEntries) {
        if (normalized.includes(vnName)) {
          return { emotion: emotionKey };
        }
      }
      return { emotion: 'neutral' };
    },
    reply: (params) => {
      const vnEntry = Object.entries(EMOTION_NAME_MAP).find(([, key]) => key === params.emotion);
      const label = vnEntry ? vnEntry[0] : params.emotion;
      return `Dạ Bố AN, con đã đổi biểu cảm sang "${label}" rồi ạ! 😊`;
    },
  },
];

/**
 * Phân tích câu nói thành một hoặc nhiều Tool Calls (hỗ trợ câu ghép đa bước).
 * Ví dụ: "tiến 2 giây rồi rẽ trái và chụp ảnh"
 *
 * @param {string} userText - Câu nói của người dùng
 * @returns {object} { matched: boolean, tool_calls: [], reply: string }
 */
export function tryFastPath(userText) {
  if (!userText || typeof userText !== 'string') return null;

  const text = userText.trim().toLowerCase();
  if (text.length === 0) return null;

  // Nếu câu chứa các từ điều kiện/phức tạp -> Bỏ qua Fast-Path, nhường cho Gemini LLM xử lý trình tự
  const conditionalKeywords = /(?:gặp|nếu|đến khi|cho đến khi|khi nào|cho tới khi|thì mới|đến lúc)/i;
  if (conditionalKeywords.test(text)) {
    console.log(`[FAST-PATH] ⚠️ Phát hiện câu điều kiện/phức tạp -> Bỏ qua Fast-Path, chuyển cho Gemini LLM.`);
    return null;
  }

  // Tách câu theo các từ nối chuỗi hành động (sau đó, rồi, và, dấu phẩy, dấu chấm)
  const segments = text.split(/(?:sau đó|rồi|và|,|\.)+/gi).map(s => s.trim()).filter(Boolean);

  const matchedCalls = [];
  const replyParts = [];

  for (const segment of segments) {
    for (const rule of COMMAND_RULES) {
      if (rule.pattern.test(segment)) {
        const params = rule.extract(segment);
        matchedCalls.push({ tool: rule.name, params });

        let replyText = typeof rule.reply === 'function' ? rule.reply(params) : rule.reply;
        if (replyText) replyParts.push(replyText);
        break; // Mỗi segment chỉ lấy 1 tool phù hợp nhất
      }
    }
  }

  if (matchedCalls.length > 0) {
    return {
      matched: true,
      tier: 1,
      tool_calls: matchedCalls,
      reply: replyParts.join(' ') || '⚡ Đã thực thi chuỗi lệnh!',
    };
  }

  // Không khớp quy tắc nào
  return null;
}
