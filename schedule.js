/**
 * Dữ liệu lịch tập mặc định — Kế hoạch Lean Athletic 4 buổi/tuần
 * Ánh xạ theo Date.prototype.getDay():
 *   0 = Chủ nhật
 *   1 = Thứ 2
 *   2 = Thứ 3
 *   3 = Thứ 4
 *   4 = Thứ 5
 *   5 = Thứ 6
 *   6 = Thứ 7
 *
 * Bạn có thể tự chỉnh sửa tên bài, số hiệp (sets), mục tiêu (target),
 * thời gian nghỉ (restSeconds) hoặc ghi chú (note) ngay trong file này.
 * Lưu ý: Giữ nguyên `id` của bài tập nếu muốn giữ liên kết với lịch sử & PR cũ.
 */

window.GYM_SCHEDULE = {
  1: {
    day: 1,
    shortLabel: 'T2',
    fullLabel: 'Thứ 2',
    isRestDay: false,
    name: 'Thân trên A',
    subtitle: 'Sức mạnh kéo/đẩy & Lõi',
    exercises: [
      {
        id: 'warmup-upper-a',
        name: 'Khởi động động khớp vai & lưng',
        type: 'warmup',
        sets: 1,
        target: '5–7 phút',
        restSeconds: 0,
        restLabel: '—',
        note: 'Xoay khớp vai, mở ngực, xoay thân trên'
      },
      {
        id: 'machine-chest-press',
        name: 'Đẩy ngực máy (Machine Chest Press)',
        type: 'strength',
        sets: 3,
        target: '3 x 10–12',
        restSeconds: 75,
        restLabel: '75 giây',
        note: 'Gợi ý: 20–30 kg; hạ tạ chậm 2–3 giây'
      },
      {
        id: 'one-arm-db-row',
        name: 'Chèo tạ đơn một tay (One-Arm DB Row)',
        type: 'strength',
        sets: 3,
        target: '3 x 10–12/bên',
        restSeconds: 60,
        restLabel: '60 giây',
        note: 'Gợi ý: 8–12 kg; chống tay chắc lên ghế, giữ lưng phẳng'
      },
      {
        id: 'db-shoulder-press',
        name: 'Đẩy vai tạ đơn ngồi (DB Shoulder Press)',
        type: 'strength',
        sets: 3,
        target: '3 x 10–12',
        restSeconds: 75,
        restLabel: '60–75 giây',
        note: 'Gợi ý: 5–8 kg/bên; gồng bụng, không võng lưng dưới'
      },
      {
        id: 'lat-pulldown',
        name: 'Kéo xô máy rộng tay (Lat Pulldown)',
        type: 'strength',
        sets: 3,
        target: '3 x 12',
        restSeconds: 60,
        restLabel: '60 giây',
        note: 'Kéo thanh xuống ngang ngực trên, hạ vai'
      },
      {
        id: 'farmers-walk',
        name: "Đi bộ xách tạ đơn (Farmer's Walk)",
        type: 'timed',
        sets: 3,
        target: '3 x 30–40 giây',
        restSeconds: 60,
        restLabel: '60 giây',
        note: 'Gợi ý: 10–14 kg/bên; giữ thân thẳng, bước đều'
      },
      {
        id: 'rowing-machine',
        name: 'Conditioning: Máy chèo thuyền (Rowing Machine)',
        type: 'cardio',
        sets: 1,
        target: '10 phút',
        restSeconds: 0,
        restLabel: '—',
        note: 'Duy trì nhịp kéo đều, dứt khoát lực chân'
      }
    ]
  },

  2: {
    day: 2,
    shortLabel: 'T3',
    fullLabel: 'Thứ 3',
    isRestDay: false,
    name: 'Thân dưới A',
    subtitle: 'Chuỗi cơ sau & Thăng bằng',
    exercises: [
      {
        id: 'warmup-lower-a',
        name: 'Khởi động động hông, gối, cổ chân',
        type: 'warmup',
        sets: 1,
        target: '5–7 phút',
        restSeconds: 0,
        restLabel: '—',
        note: 'Mở khớp hông và squat không tạ 15 lần'
      },
      {
        id: 'goblet-squat',
        name: 'Goblet Squat với tạ đơn',
        type: 'strength',
        sets: 3,
        target: '3 x 10–12',
        restSeconds: 90,
        restLabel: '75–90 giây',
        note: 'Gợi ý: 10–14 kg; ôm tạ sát ngực, giữ thẳng lưng'
      },
      {
        id: 'db-rdl',
        name: 'Romanian Deadlift tạ đơn (DB RDL)',
        type: 'strength',
        sets: 3,
        target: '3 x 10–12',
        restSeconds: 75,
        restLabel: '75 giây',
        note: 'Gợi ý: 6–10 kg/bên; đẩy hông ra sau, giữ tạ sát đùi'
      },
      {
        id: 'db-lunges',
        name: 'Chùng chân tạ đơn (Dumbbell Lunges)',
        type: 'strength',
        sets: 3,
        target: '3 x 10/chân',
        restSeconds: 75,
        restLabel: '60–75 giây',
        note: 'Gợi ý: 4–6 kg/bên; giữ đầu gối hướng theo mũi chân'
      },
      {
        id: 'cable-woodchopper',
        name: 'Kéo cáp xoay eo (Cable Woodchopper)',
        type: 'strength',
        sets: 3,
        target: '3 x 12/bên',
        restSeconds: 60,
        restLabel: '45–60 giây',
        note: 'Tạ nhẹ; dùng lực cơ bụng xoay, giữ hông ổn định'
      },
      {
        id: 'cardio-incline-interval',
        name: 'Cardio biến tốc (Đi bộ dốc)',
        type: 'cardio',
        sets: 1,
        target: '12 phút',
        restSeconds: 0,
        restLabel: '—',
        note: 'Xen kẽ 1 phút dốc 10% nhanh / 1 phút dốc 5% chậm'
      }
    ]
  },

  3: {
    day: 3,
    shortLabel: 'T4',
    fullLabel: 'Thứ 4',
    isRestDay: true,
    name: 'Phục hồi chủ động',
    subtitle: 'Nghỉ tạ — Đi bộ & Giãn cơ',
    restActivity: 'Đi bộ & giãn cơ toàn thân (7.000–8.000 bước)',
    restNote: 'Không tập tạ; dành 10 phút giãn cơ đùi sau, gập hông và vai để phục hồi tốt nhất.',
    exercises: []
  },

  4: {
    day: 4,
    shortLabel: 'T5',
    fullLabel: 'Thứ 5',
    isRestDay: false,
    name: 'Thân trên B',
    subtitle: 'Ổn định vai & Nhịp độ nhanh',
    exercises: [
      {
        id: 'warmup-upper-b',
        name: 'Khởi động động khớp vai & cổ tay',
        type: 'warmup',
        sets: 1,
        target: '5–7 phút',
        restSeconds: 0,
        restLabel: '—',
        note: 'Làm ấm kỹ khớp vai trước khi đẩy tạ đơn'
      },
      {
        id: 'incline-db-press',
        name: 'Đẩy ngực trên tạ đơn (Incline DB Press)',
        type: 'strength',
        sets: 3,
        target: '3 x 10–12',
        restSeconds: 75,
        restLabel: '75 giây',
        note: 'Gợi ý: 6–10 kg/bên; ghế nghiêng 30 độ, kiểm soát tạ'
      },
      {
        id: 'seated-cable-row',
        name: 'Kéo lưng cáp ngồi (Seated Cable Row)',
        type: 'strength',
        sets: 3,
        target: '3 x 10–12',
        restSeconds: 75,
        restLabel: '75 giây',
        note: 'Ép sát hai bả vai, giữ 1 giây ở điểm cuối'
      },
      {
        id: 'db-lateral-raise',
        name: 'Dang vai ngang tạ đơn (DB Lateral Raise)',
        type: 'strength',
        sets: 3,
        target: '3 x 12–15',
        restSeconds: 60,
        restLabel: '60 giây',
        note: 'Gợi ý: 3–5 kg/bên; khuỷu tay hơi cong, không nhún vai'
      },
      {
        id: 'superset-arms',
        name: 'Superset Tay: Cuốn tạ đơn + Đẩy cáp dây thừng',
        type: 'strength',
        sets: 3,
        target: '3 x 12/bài',
        restSeconds: 60,
        restLabel: '60 giây',
        note: 'Tập liền hai bài rồi mới nghỉ để tăng cường độ'
      },
      {
        id: 'plank',
        name: 'Plank tiêu chuẩn hoặc Plank nghiêng',
        type: 'timed',
        sets: 3,
        target: '3 x 30–45 giây',
        restSeconds: 45,
        restLabel: '45 giây',
        note: 'Siết chặt bụng và mông, giữ cổ thẳng'
      },
      {
        id: 'rowing-interval',
        name: 'Conditioning: Máy chèo thuyền biến tốc',
        type: 'cardio',
        sets: 1,
        target: '10 phút',
        restSeconds: 0,
        restLabel: '—',
        note: '45 giây kéo nhanh / 45 giây kéo chậm phục hồi'
      }
    ]
  },

  5: {
    day: 5,
    shortLabel: 'T6',
    fullLabel: 'Thứ 6',
    isRestDay: false,
    name: 'Thân dưới B',
    subtitle: 'Sức bền chân & Thể lực',
    exercises: [
      {
        id: 'warmup-lower-b',
        name: 'Khởi động động hông & đầu gối',
        type: 'warmup',
        sets: 1,
        target: '5–7 phút',
        restSeconds: 0,
        restLabel: '—',
        note: 'Nâng cao gối nhẹ và ép dẻo đùi trước/sau'
      },
      {
        id: 'leg-press',
        name: 'Đạp đùi máy (Leg Press)',
        type: 'strength',
        sets: 3,
        target: '3–4 x 10–12',
        restSeconds: 90,
        restLabel: '90 giây',
        note: 'Gợi ý: 40–60 kg; không khóa cứng khớp gối khi duỗi'
      },
      {
        id: 'lying-leg-curl',
        name: 'Móc đùi sau máy (Lying Leg Curl)',
        type: 'strength',
        sets: 3,
        target: '3 x 12',
        restSeconds: 60,
        restLabel: '60 giây',
        note: 'Giữ hông dính sát mặt ghế, thả tạ chậm'
      },
      {
        id: 'db-reverse-lunge',
        name: 'Chùng chân lùi tạ đơn (DB Reverse Lunge)',
        type: 'strength',
        sets: 3,
        target: '3 x 10/chân',
        restSeconds: 75,
        restLabel: '60–75 giây',
        note: 'Gợi ý: 4–6 kg/bên; kiểm soát thăng bằng ở chân trụ'
      },
      {
        id: 'farmers-walk',
        name: "Đi bộ xách tạ đơn (Farmer's Walk)",
        type: 'timed',
        sets: 3,
        target: '3 x 30–40 giây',
        restSeconds: 60,
        restLabel: '60 giây',
        note: 'Giữ nhịp thở đều, không nín thở'
      },
      {
        id: 'cardio-endurance',
        name: 'Cardio sức bền (Đi bộ dốc / Đạp xe)',
        type: 'cardio',
        sets: 1,
        target: '15 phút',
        restSeconds: 0,
        restLabel: '—',
        note: 'Cường độ vừa, duy trì nhịp tim ổn định'
      }
    ]
  },

  6: {
    day: 6,
    shortLabel: 'T7',
    fullLabel: 'Thứ 7',
    isRestDay: true,
    name: 'Nghỉ phục hồi',
    subtitle: 'Nghỉ tập tạ hoàn toàn',
    restActivity: 'Nghỉ ngơi & tái tạo cơ bắp',
    restNote: 'Ngủ đủ 7–8 tiếng; có thể chơi thể thao nhẹ (cầu lông, bơi) nếu khỏe.',
    exercises: []
  },

  0: {
    day: 0,
    shortLabel: 'CN',
    fullLabel: 'Chủ nhật',
    isRestDay: true,
    name: 'Nghỉ phục hồi',
    subtitle: 'Nghỉ tập tạ hoàn toàn',
    restActivity: 'Nghỉ ngơi & chuẩn bị cho tuần mới',
    restNote: 'Ngủ đủ 7–8 tiếng; có thể chơi thể thao nhẹ (cầu lông, bơi) nếu khỏe.',
    exercises: []
  }
};

// Thứ tự hiển thị thanh chọn ngày trong tuần (T2 -> CN)
window.WEEK_DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];
