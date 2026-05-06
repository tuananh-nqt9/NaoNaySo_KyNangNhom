/* ============================================================
   NÃO NẢY SỐ — script.js
   Cấu trúc:
   1. State (biến toàn cục)
   2. Dữ liệu Demo
   3. Setup & Render danh sách câu hỏi
   4. Điều chỉnh thời gian
   5. Khởi động game
   6. Load câu hỏi
   7. Timer & Blur
   8. Hành động game (Đúng / Sai / Lộ đáp án / Tiếp)
   9. Kết thúc game
   10. Helpers (showScreen, showToast, Confetti)
============================================================ */


/* ============================================================
   1. STATE — biến toàn cục
============================================================ */
let questions    = [];   // danh sách câu hỏi
let currentQ     = 0;   // index câu hiện tại
let totalTime    = 30;  // giây mỗi câu
let timeLeft     = 30;  // giây còn lại
let timerInterval = null;
let score        = 0;
let correctCount = 0;
let revealed     = false; // đã lộ đáp án chưa


/* ============================================================
   2. DỮ LIỆU DEMO
============================================================ */
const DEMO_DATA = [
  { img: '', answer: 'DIGITAL MARKETING', hint: 'Chiến lược marketing trên nền tảng số', emoji: '📱' },
  { img: '', answer: 'CONTENT CREATOR',   hint: 'Người tạo ra nội dung số',              emoji: '🎬' },
  { img: '', answer: 'SEO',               hint: 'Tối ưu hóa công cụ tìm kiếm',           emoji: '🔍' },
  { img: '', answer: 'VIRAL MARKETING',   hint: 'Lan truyền như virus trong cộng đồng',   emoji: '🦠' },
  { img: '', answer: 'BRAND IDENTITY',    hint: 'Nhận diện thương hiệu độc đáo',          emoji: '🎨' },
];

// Màu confetti
const CONFETTI_COLORS = ['#00f5d4', '#ff006e', '#ffd60a', '#7209b7', '#ffffff', '#ff4d00'];

// Các mức blur theo % thời gian còn lại
const BLUR_STEPS = [
  { pct: 100, cls: 'blur-20' },
  { pct: 80,  cls: 'blur-15' },
  { pct: 60,  cls: 'blur-10' },
  { pct: 40,  cls: 'blur-6'  },
  { pct: 20,  cls: 'blur-3'  },
  { pct: 5,   cls: 'blur-0'  },
];


/* ============================================================
   3. SETUP & RENDER DANH SÁCH CÂU HỎI
============================================================ */

/** Khởi động app lần đầu */
function init() {
  if (questions.length === 0) {
    questions = [{ img: '', answer: '', hint: '', emoji: '🧠' }];
  }
  renderQList();
}

/** Nạp câu hỏi demo */
function loadDemo() {
  questions = DEMO_DATA.map((d, i) => ({ ...d, id: i }));
  renderQList();
  showToast('🎲 Đã nạp 5 câu demo!');
}

/** Render toàn bộ danh sách câu hỏi */
function renderQList() {
  const list = document.getElementById('qList');
  list.innerHTML = '';

  questions.forEach((q, i) => {
    list.innerHTML += `
      <div class="q-item" id="qitem-${i}">

        <div class="q-num">${String(i + 1).padStart(2, '0')}</div>

        <div class="q-inputs">

          <div class="q-label">🖼 Hình ảnh (URL hoặc upload)</div>
          <div class="upload-row">
            <input
              class="q-img-input"
              id="imgurl-${i}"
              placeholder="Dán link ảnh vào đây..."
              value="${q.img || ''}"
              oninput="updateQ(${i}, 'img', this.value)"
            />
            <span class="or-text">hoặc</span>
            <label class="file-upload-btn">
              📁 Upload
              <input type="file" accept="image/*" onchange="handleUpload(${i}, this)" />
            </label>
            <img
              class="img-preview-thumb"
              id="thumb-${i}"
              src="${q.img || ''}"
              style="display:${q.img ? 'block' : 'none'}"
            />
          </div>

          <div class="q-label">💬 Emoji gợi ý (tùy chọn)</div>
          <input
            class="q-ans-input"
            style="width:90px"
            placeholder="🧠"
            value="${q.emoji || ''}"
            oninput="updateQ(${i}, 'emoji', this.value)"
          />

          <div class="q-label">📝 Gợi ý / Hint</div>
          <input
            class="q-ans-input"
            placeholder="Gợi ý ngắn cho người chơi..."
            value="${q.hint || ''}"
            oninput="updateQ(${i}, 'hint', this.value)"
          />

          <div class="q-label">✅ Đáp án</div>
          <input
            class="q-ans-input"
            placeholder="Đáp án chính xác..."
            value="${q.answer || ''}"
            oninput="updateQ(${i}, 'answer', this.value)"
          />

        </div><!-- /q-inputs -->

        <button class="btn-del" onclick="deleteQ(${i})">✕</button>

      </div><!-- /q-item -->
    `;
  });
}

/** Thêm câu hỏi mới */
function addQuestion() {
  questions.push({ img: '', answer: '', hint: '', emoji: '🧠' });
  renderQList();
  document.getElementById('qList').scrollTop = 99999;
}

/** Xóa câu hỏi */
function deleteQ(i) {
  if (questions.length <= 1) {
    showToast('❗ Cần ít nhất 1 câu hỏi!');
    return;
  }
  questions.splice(i, 1);
  renderQList();
}

/** Cập nhật field của câu hỏi */
function updateQ(i, field, val) {
  questions[i][field] = val;
}

/** Upload ảnh từ máy */
function handleUpload(i, input) {
  const file = input.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (e) => {
    questions[i].img = e.target.result;

    const thumb    = document.getElementById(`thumb-${i}`);
    const urlInput = document.getElementById(`imgurl-${i}`);

    if (thumb)    { thumb.src = e.target.result; thumb.style.display = 'block'; }
    if (urlInput) { urlInput.value = '[Ảnh đã upload]'; }

    showToast('✅ Đã upload ảnh!');
  };
  reader.readAsDataURL(file);
}


/* ============================================================
   4. ĐIỀU CHỈNH THỜI GIAN
============================================================ */
function changeTime(delta) {
  totalTime = Math.max(10, Math.min(120, totalTime + delta));
  document.getElementById('timeDisplay').textContent = totalTime;
}


/* ============================================================
   5. KHỞI ĐỘNG GAME
============================================================ */
function startGame() {
  // Lọc các câu có đáp án
  const valid = questions.filter(q => q.answer.trim());
  if (valid.length === 0) {
    showToast('❗ Cần ít nhất 1 câu có đáp án!');
    return;
  }
  questions = valid;

  // Reset state
  currentQ     = 0;
  score        = 0;
  correctCount = 0;

  document.getElementById('scoreVal').textContent = '0';
  document.getElementById('bonusVal').textContent = '+0';

  showScreen('game');
  setupDots();
  loadQuestion();
}


/* ============================================================
   6. LOAD CÂU HỎI
============================================================ */

/** Thiết lập dots tiến độ */
function setupDots() {
  const dotsEl = document.getElementById('qDots');
  dotsEl.innerHTML = questions.map((_, i) =>
    `<div class="q-dot" id="dot-${i}"></div>`
  ).join('');
  document.getElementById('qTotal').textContent = questions.length;
}

/** Load câu hỏi mới */
function loadQuestion() {
  revealed = false;
  const q = questions[currentQ];

  // Cập nhật header
  document.getElementById('qCurrent').textContent = currentQ + 1;

  // Cập nhật dots
  questions.forEach((_, i) => {
    const dot = document.getElementById(`dot-${i}`);
    if (!dot) return;
    dot.className = 'q-dot' +
      (i < currentQ  ? ' done'    :
       i === currentQ ? ' current' : '');
  });

  // Reset overlay & trạng thái
  document.getElementById('revealOverlay').classList.remove('show');
  document.getElementById('imgPanel').classList.remove('revealed');

  // Gợi ý
  document.getElementById('hintContent').innerHTML =
    q.hint || 'Quan sát kỹ hình ảnh và liên tưởng...';

  // Ảnh hoặc placeholder emoji
  const img         = document.getElementById('gameImg');
  const placeholder = document.getElementById('imgPlaceholder');

  if (q.img && q.img.length > 5) {
    img.src            = q.img;
    img.style.display  = 'block';
    img.className      = 'game-img blur-20';
    placeholder.style.display = 'none';
  } else {
    img.style.display           = 'none';
    placeholder.style.display   = 'flex';
    placeholder.style.filter    = 'blur(20px) brightness(0.6)';
    placeholder.innerHTML = `
      <span style="font-size:80px">${q.emoji || '🧠'}</span>
      <span class="img-placeholder-text">ĐOÁN TỪ KHÓA</span>
    `;
  }

  // Status ban đầu
  setStatus('⏳ Hình đang dần rõ... Giơ tay khi biết đáp án!', 'rgba(255,255,255,0.6)');

  // Bắt đầu đếm ngược
  startTimer();
}


/* ============================================================
   7. TIMER & BLUR
============================================================ */

/** Bắt đầu đếm ngược */
function startTimer() {
  clearInterval(timerInterval);
  timeLeft = totalTime;
  updateTimebar(100);

  timerInterval = setInterval(() => {
    timeLeft--;
    const pct = (timeLeft / totalTime) * 100;

    updateTimebar(pct);
    updateBlur(pct);

    // Vùng nguy hiểm
    const wrap = document.getElementById('timebarWrap');
    if (pct < 25) wrap.classList.add('timebar-danger');
    else          wrap.classList.remove('timebar-danger');

    if (timeLeft <= 0) {
      clearInterval(timerInterval);
      timeUp();
    }
  }, 1000);
}

/** Cập nhật UI thanh thời gian */
function updateTimebar(pct) {
  document.getElementById('timebarFill').style.width = pct + '%';
  document.getElementById('timebarLabel').textContent = Math.max(0, timeLeft) + 's';

  // Màu thanh theo mức thời gian
  const fill = document.getElementById('timebarFill');
  if (pct > 50)      fill.style.background = 'linear-gradient(90deg, var(--neon), var(--gold))';
  else if (pct > 25) fill.style.background = 'linear-gradient(90deg, var(--gold), #ff4d00)';
  else               fill.style.background = 'linear-gradient(90deg, var(--hot), #ff0000)';
}

/** Cập nhật mức blur của ảnh */
function updateBlur(pct) {
  const q           = questions[currentQ];
  const img         = document.getElementById('gameImg');
  const placeholder = document.getElementById('imgPlaceholder');

  // Tìm bước blur phù hợp
  const blurMap = {
    'blur-20': '20px', 'blur-15': '15px', 'blur-10': '10px',
    'blur-6':  '6px',  'blur-3':  '3px',  'blur-0':  '0px',
  };

  for (let i = BLUR_STEPS.length - 1; i >= 0; i--) {
    if (pct <= BLUR_STEPS[i].pct) {
      const cls = BLUR_STEPS[i].cls;
      if (q.img && q.img.length > 5) {
        img.className = 'game-img ' + cls;
      } else {
        placeholder.style.filter = `blur(${blurMap[cls]}) brightness(${cls === 'blur-0' ? 1 : 0.8})`;
      }
      break;
    }
  }

  // Cập nhật bonus
  document.getElementById('bonusVal').textContent = '+' + calcBonus(pct);
}

/** Tính điểm bonus theo % thời gian còn lại */
function calcBonus(pct) {
  if (pct > 80) return 100;
  if (pct > 60) return 75;
  if (pct > 40) return 50;
  if (pct > 20) return 25;
  return 10;
}

/** Xóa hoàn toàn blur */
function clearBlur() {
  const q           = questions[currentQ];
  const img         = document.getElementById('gameImg');
  const placeholder = document.getElementById('imgPlaceholder');

  if (q.img && q.img.length > 5) {
    img.className = 'game-img blur-0';
  } else {
    placeholder.style.filter = 'blur(0px) brightness(1)';
  }
}

/** Hết giờ */
function timeUp() {
  if (revealed) return;
  setStatus('⏰ Hết giờ! Không ai trả lời được câu này.', 'var(--hot)');
  clearBlur();
}


/* ============================================================
   8. HÀNH ĐỘNG GAME
============================================================ */

/** Trả lời ĐÚNG */
function markCorrect() {
  if (revealed) return;

  clearInterval(timerInterval);
  const pct   = (timeLeft / totalTime) * 100;
  const bonus = calcBonus(pct);

  score        += bonus;
  correctCount += 1;

  document.getElementById('scoreVal').textContent = score;
  setStatus(
    `🎉 <strong style="color:var(--neon)">ĐÚNG RỒI!</strong> +${bonus} điểm 🔥`,
    'var(--neon)'
  );

  triggerReveal('🎉');
  fireConfetti(60);
  clearBlur();
}

/** Trả lời SAI */
function markWrong() {
  if (revealed) return;

  // Flash đỏ panel ảnh
  const panel = document.getElementById('imgPanel');
  panel.classList.add('wrong-flash');
  setTimeout(() => panel.classList.remove('wrong-flash'), 500);

  setStatus(
    '❌ Sai rồi! Cơ hội cho các <strong style="color:var(--gold)">bộ não còn lại</strong>...',
    'var(--hot)'
  );
}

/** Lộ đáp án thủ công */
function revealAnswer() {
  if (revealed) return;

  clearInterval(timerInterval);
  clearBlur();
  triggerReveal('👁');
  setStatus('💡 Đáp án đã được lộ diện!', 'var(--gold)');
}

/** Hiển thị overlay đáp án */
function triggerReveal(emoji) {
  revealed = true;

  const q = questions[currentQ];
  document.getElementById('revealEmoji').textContent  = emoji;
  document.getElementById('revealAnswer').textContent = q.answer.toUpperCase();
  document.getElementById('revealOverlay').classList.add('show');
  document.getElementById('imgPanel').classList.add('revealed');
}

/** Sang câu tiếp theo */
function nextQuestion() {
  if (currentQ < questions.length - 1) {
    currentQ++;
    document.getElementById('revealOverlay').classList.remove('show');
    setTimeout(loadQuestion, 300);
  } else {
    endGame();
  }
}

/** Thoát game về trang chủ */
function exitGame() {
  clearInterval(timerInterval);
  goHome();
}


/* ============================================================
   9. KẾT THÚC GAME
============================================================ */
function endGame() {
  clearInterval(timerInterval);
  showScreen('results');

  // Thống kê
  document.getElementById('rTotal').textContent   = questions.length;
  document.getElementById('rCorrect').textContent = correctCount;
  document.getElementById('rScore').textContent   = score;

  // Nhận xét theo tỉ lệ đúng
  const pct  = Math.round((correctCount / questions.length) * 100);
  const msgs = [
    [90, '🔥 THIÊN TÀI! Não nảy số đỉnh của đỉnh!'],
    [70, '⚡ SIÊU PHẢN XẠ! Cả lớp nể phục rồi!'],
    [50, '👏 Không tệ! Lần sau sẽ nhanh hơn!'],
    [0,  '💪 Cứ thử lại! Não cần warming up thôi!'],
  ];
  const msg = msgs.find(([threshold]) => pct >= threshold);
  document.getElementById('resultSubtitle').textContent = msg[1];

  fireConfetti(120);
}

/** Chơi lại từ đầu (giữ nguyên câu hỏi) */
function restartGame() {
  currentQ     = 0;
  score        = 0;
  correctCount = 0;

  document.getElementById('scoreVal').textContent = '0';
  document.getElementById('bonusVal').textContent = '+0';

  showScreen('game');
  setupDots();
  loadQuestion();
}

/** Về trang chủ */
function goHome() {
  clearInterval(timerInterval);
  showScreen('home');
  renderQList();
}


/* ============================================================
   10. HELPERS
============================================================ */

/** Chuyển màn hình */
function showScreen(name) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById('screen-' + name).classList.add('active');
  window.scrollTo(0, 0);
}

/** Toast thông báo */
function showToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2500);
}

/** Cập nhật status message */
function setStatus(html, color) {
  const el = document.getElementById('statusMsg');
  el.innerHTML   = html;
  el.style.color = color;
}

/** Bắn confetti */
function fireConfetti(count = 60) {
  const box = document.getElementById('confettiBox');
  box.innerHTML = '';

  for (let i = 0; i < count; i++) {
    const el       = document.createElement('div');
    el.className   = 'confetti-piece';
    const color    = CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)];
    const x        = Math.random() * 100;
    const size     = 6 + Math.random() * 10;
    const duration = 1.5 + Math.random() * 2;
    const delay    = Math.random() * 1.2;
    const isCircle = Math.random() > 0.5;

    el.style.cssText = `
      left: ${x}vw;
      background: ${color};
      width: ${size}px;
      height: ${size}px;
      border-radius: ${isCircle ? '50%' : '2px'};
      animation: confettiFall ${duration}s ${delay}s ease-in forwards;
    `;
    box.appendChild(el);
  }

  // Dọn dẹp sau 4 giây
  setTimeout(() => { box.innerHTML = ''; }, 4000);
}


/* ============================================================
   KHỞI CHẠY
============================================================ */
init();
