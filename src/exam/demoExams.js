// Built-in Demo Exams (THPTQG 2025+ & V-ACT ĐGNL)
// Uses crisp KaTeX LaTeX prompts + clean standalone diagrams + interactive clickable choices right on each question card!

import { defaultScoringConfig } from '../../shared/examEngine.mjs';

function buildDiagramSvg(kind) {
  if (kind === 'cubic') {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="260" height="176" viewBox="0 0 260 176">
      <rect x="0.5" y="0.5" width="259" height="175" rx="14" fill="#F8FAFC" stroke="#E2E8F0"/>
      <line x1="22" y1="112" x2="238" y2="112" stroke="#94A3B8" stroke-width="1.3"/>
      <line x1="92" y1="158" x2="92" y2="16" stroke="#94A3B8" stroke-width="1.3"/>
      <path d="M 42 154 C 66 36, 108 36, 128 88 C 148 140, 186 136, 212 26" fill="none" stroke="#2563EB" stroke-width="2.6" stroke-linecap="round"/>
      <circle cx="92" cy="58" r="4.5" fill="#2563EB"/>
      <circle cx="162" cy="122" r="4.5" fill="#0F172A"/>
      <text x="102" y="54" font-family="JetBrains Mono, monospace" font-size="11.5" font-weight="700" fill="#1D4ED8">CĐ (0; 2)</text>
      <text x="168" y="142" font-family="JetBrains Mono, monospace" font-size="11.5" font-weight="700" fill="#0F172A">CT (2; -2)</text>
    </svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }

  if (kind === 'oxyz') {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="260" height="176" viewBox="0 0 260 176">
      <rect x="0.5" y="0.5" width="259" height="175" rx="14" fill="#F8FAFC" stroke="#E2E8F0"/>
      <line x1="98" y1="116" x2="98" y2="26" stroke="#2563EB" stroke-width="1.9"/>
      <polygon points="98,20 94,30 102,30" fill="#2563EB"/>
      <line x1="98" y1="116" x2="222" y2="116" stroke="#2563EB" stroke-width="1.9"/>
      <polygon points="228,116 218,112 218,120" fill="#2563EB"/>
      <line x1="98" y1="116" x2="38" y2="156" stroke="#2563EB" stroke-width="1.9"/>
      <polygon points="33,160 44,158 38,150" fill="#2563EB"/>
      <polygon points="98,50 184,116 64,138" fill="rgba(37,99,235,0.12)" stroke="#1D4ED8" stroke-width="1.6" stroke-dasharray="4 3"/>
      <circle cx="98" cy="116" r="3.5" fill="#0F172A"/>
      <text x="106" y="32" font-family="JetBrains Mono, monospace" font-size="12.5" font-weight="700" fill="#1D4ED8">z</text>
      <text x="218" y="106" font-family="JetBrains Mono, monospace" font-size="12.5" font-weight="700" fill="#1D4ED8">y</text>
      <text x="22" y="156" font-family="JetBrains Mono, monospace" font-size="12.5" font-weight="700" fill="#1D4ED8">x</text>
      <text x="82" y="112" font-family="JetBrains Mono, monospace" font-size="11.5" fill="#475569">O</text>
      <text x="130" y="78" font-family="Inter, sans-serif" font-size="12" font-weight="700" fill="#1E40AF">(P)</text>
    </svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }

  if (kind === 'table') {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="156" viewBox="0 0 320 156">
      <rect x="0.5" y="0.5" width="319" height="155" rx="12" fill="#F8FAFC" stroke="#CBD5E1"/>
      <rect x="0.5" y="0.5" width="319" height="34" rx="12" fill="#EFF6FF"/>
      <line x1="0" y1="34" x2="320" y2="34" stroke="#CBD5E1"/>
      <line x1="96" y1="0" x2="96" y2="156" stroke="#E2E8F0"/>
      <line x1="208" y1="0" x2="208" y2="156" stroke="#E2E8F0"/>
      <text x="20" y="22" font-family="Inter, sans-serif" font-size="12" font-weight="700" fill="#1E293B">Năm</text>
      <text x="112" y="22" font-family="Inter, sans-serif" font-size="12" font-weight="700" fill="#1E293B">Điện mặt trời</text>
      <text x="226" y="22" font-family="Inter, sans-serif" font-size="12" font-weight="700" fill="#1E293B">Điện gió</text>
      <text x="24" y="64" font-family="JetBrains Mono, monospace" font-size="12.5" fill="#334155">2022</text>
      <text x="122" y="64" font-family="JetBrains Mono, monospace" font-size="12.5" fill="#0F172A">16,5 TWh</text>
      <text x="230" y="64" font-family="JetBrains Mono, monospace" font-size="12.5" fill="#0F172A">8,2 TWh</text>
      <line x1="0" y1="76" x2="320" y2="76" stroke="#E2E8F0"/>
      <text x="24" y="104" font-family="JetBrains Mono, monospace" font-size="12.5" fill="#334155">2023</text>
      <text x="122" y="104" font-family="JetBrains Mono, monospace" font-size="12.5" fill="#0F172A">19,8 TWh</text>
      <text x="230" y="104" font-family="JetBrains Mono, monospace" font-size="12.5" fill="#0F172A">11,4 TWh</text>
      <line x1="0" y1="116" x2="320" y2="116" stroke="#E2E8F0"/>
      <text x="24" y="142" font-family="JetBrains Mono, monospace" font-size="12.5" fill="#334155">2024</text>
      <text x="122" y="142" font-family="JetBrains Mono, monospace" font-size="12.5" font-weight="700" fill="#1D4ED8">24,0 TWh</text>
      <text x="230" y="142" font-family="JetBrains Mono, monospace" font-size="12.5" font-weight="700" fill="#1D4ED8">16,0 TWh</text>
    </svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }

  return null;
}

export function createDemoExams() {
  const thptQuestions = [
    {
      id: 'demo-thpt-p1-1',
      number: 1,
      sectionKey: 'PHAN_1',
      type: 'mcq',
      topic: 'Hàm số',
      answer: 'B',
      promptText:
        'Cho hàm số $y = x^3 - 3x^2 + 2$ có đồ thị như hình bên. Giá trị cực tiểu của hàm số đã cho bằng:',
      choices: ['A. $2$', 'B. $-2$', 'C. $0$', 'D. $-1$'],
      diagramImage: buildDiagramSvg('cubic'),
      explanation:
        "Ta có $y' = 3x^2 - 6x = 0 \\iff x = 0$ hoặc $x = 2$. Giá trị cực tiểu tại $x = 2$ là $y(2) = 8 - 12 + 2 = -2$.",
    },
    {
      id: 'demo-thpt-p1-2',
      number: 2,
      sectionKey: 'PHAN_1',
      type: 'mcq',
      topic: 'Tích phân',
      answer: 'C',
      promptText:
        'Tính giá trị của tích phân xác định $I = \\int_0^{\\pi/2} \\sin(2x)\\,dx$.',
      choices: ['A. $I = 0$', 'B. $I = 2$', 'C. $I = 1$', 'D. $I = \\frac{1}{2}$'],
      explanation:
        '$I = \\left[-\\frac{1}{2}\\cos(2x)\\right]_0^{\\pi/2} = -\\frac{1}{2}(-1 - 1) = 1$.',
    },
    {
      id: 'demo-thpt-p1-3',
      number: 3,
      sectionKey: 'PHAN_1',
      type: 'mcq',
      topic: 'Oxyz',
      answer: 'A',
      promptText:
        'Trong không gian $Oxyz$, cho mặt phẳng $(P): 2x - 3y + z - 5 = 0$. Vectơ nào dưới đây là một vectơ pháp tuyến của $(P)$?',
      choices: [
        'A. $\\overrightarrow{n}_1 = (2; -3; 1)$',
        'B. $\\overrightarrow{n}_2 = (2; 3; 1)$',
        'C. $\\overrightarrow{n}_3 = (2; -3; -5)$',
        'D. $\\overrightarrow{n}_4 = (-2; -3; 1)$',
      ],
      diagramImage: buildDiagramSvg('oxyz'),
      explanation:
        'Mặt phẳng $(P): 2x - 3y + z - 5 = 0$ có một vectơ pháp tuyến là $\\overrightarrow{n} = (2; -3; 1)$.',
    },
    {
      id: 'demo-thpt-p1-4',
      number: 4,
      sectionKey: 'PHAN_1',
      type: 'mcq',
      topic: 'Lượng giác',
      answer: 'D',
      promptText:
        'Số nghiệm thực của phương trình $\\cos(2x) = \\frac{1}{2}$ thuộc đoạn $[0; \\pi]$ là:',
      choices: ['A. $1$', 'B. $4$', 'C. $3$', 'D. $2$'],
      explanation:
        '$\\cos 2x = \\frac{1}{2} \\iff x = \\pm \\frac{\\pi}{6} + k\\pi$. Trên $[0; \\pi]$ có 2 nghiệm là $x = \\frac{\\pi}{6}$ và $x = \\frac{5\\pi}{6}$.',
    },
    {
      id: 'demo-thpt-p1-5',
      number: 5,
      sectionKey: 'PHAN_1',
      type: 'mcq',
      topic: 'Mũ & Logarit',
      answer: 'B',
      promptText: 'Tập nghiệm $S$ của bất phương trình $\\log_2(x - 1) < 3$ là:',
      choices: [
        'A. $S = (-\\infty; 9)$',
        'B. $S = (1; 9)$',
        'C. $S = (1; 7)$',
        'D. $S = (0; 9)$',
      ],
      explanation:
        'Điều kiện $x > 1$. Bất phương trình $\\iff x - 1 < 2^3 = 8 \\iff x < 9$. Vậy $S = (1; 9)$.',
    },
    {
      id: 'demo-thpt-p1-6',
      number: 6,
      sectionKey: 'PHAN_1',
      type: 'mcq',
      topic: 'Xác suất',
      answer: 'C',
      promptText:
        'Một nhóm học tập gồm $5$ học sinh nam và $4$ học sinh nữ. Chọn ngẫu nhiên $2$ học sinh từ nhóm. Xác suất để chọn được $1$ nam và $1$ nữ bằng:',
      choices: [
        'A. $\\frac{4}{9}$',
        'B. $\\frac{5}{18}$',
        'C. $\\frac{5}{9}$',
        'D. $\\frac{2}{9}$',
      ],
      explanation:
        'Không gian mẫu $C_9^2 = 36$. Số cách chọn 1 nam, 1 nữ là $5 \\times 4 = 20 \\implies P = \\frac{20}{36} = \\frac{5}{9}$.',
    },
    // Part II: True/False (Progressive 0.1 / 0.25 / 0.5 / 1.0)
    {
      id: 'demo-thpt-p2-1',
      number: 1,
      sectionKey: 'PHAN_2',
      type: 'true_false',
      topic: 'Hàm số',
      answer: { a: true, b: false, c: true, d: true },
      promptText:
        'Cho hàm số $y = \\frac{x^2 - 2x + 2}{x - 1}$ có đồ thị $(C)$. Xét tính đúng sai của các mệnh đề sau:',
      subItems: [
        'a) Tập xác định của hàm số là $D = \\mathbb{R} \\setminus \\{1\\}$.',
        'b) Đồ thị $(C)$ có đường tiệm cận đứng là đường thẳng $x = -1$.',
        'c) Đồ thị $(C)$ có đường tiệm cận xiên là đường thẳng $y = x - 1$.',
        'd) Hàm số đạt cực tiểu tại điểm $x = 2$.',
      ],
      explanation:
        'Viết lại $y = x - 1 + \\frac{1}{x - 1}$. TCĐ là $x = 1$ (nên ý b sai), TCX là $y = x - 1$, $y\' = 0 \\iff x = 0$ (CĐ) hoặc $x = 2$ (CT).',
    },
    {
      id: 'demo-thpt-p2-2',
      number: 2,
      sectionKey: 'PHAN_2',
      type: 'true_false',
      topic: 'Oxyz',
      answer: { a: true, b: true, c: false, d: true },
      promptText:
        'Trong không gian $Oxyz$, cho hai điểm $A(1; 0; 2)$, $B(3; 2; 0)$ và mặt phẳng $(P): x + y - z + 1 = 0$. Xét các khẳng định sau:',
      subItems: [
        'a) Tọa độ trung điểm $I$ của đoạn thẳng $AB$ là $I(2; 1; 1)$.',
        'b) Độ dài đoạn thẳng $AB$ bằng $2\\sqrt{3}$.',
        'c) Đường thẳng $AB$ song song với mặt phẳng $(P)$.',
        'd) Điểm $I$ không nằm trên mặt phẳng $(P)$.',
      ],
      diagramImage: buildDiagramSvg('oxyz'),
      explanation:
        '$\\overrightarrow{AB} = (2; 2; -2)$ cùng phương $\\overrightarrow{n}_P = (1; 1; -1)$ nên $AB \\perp (P)$ (ý c sai). Thay $I(2;1;1)$ vào $(P)$ được $3 \\neq 0$.',
    },
    // Part III: Short answer
    {
      id: 'demo-thpt-p3-1',
      number: 1,
      sectionKey: 'PHAN_3',
      type: 'short_answer',
      topic: 'Tích phân',
      answer: '12.5',
      promptText:
        'Tính diện tích hình phẳng giới hạn bởi đường thẳng $y = x$, trục hoành và đường thẳng $x = 5$, tức là tính tích phân $I = \\int_0^5 x\\,dx$. (Nhập dạng số thập phân, chấp nhận `12,5` hoặc `12.5`)',
      explanation: '$I = \\left.\\frac{x^2}{2}\\right|_0^5 = \\frac{25}{2} = 12{,}5$.',
    },
    {
      id: 'demo-thpt-p3-2',
      number: 2,
      sectionKey: 'PHAN_3',
      type: 'short_answer',
      topic: 'Oxyz',
      answer: '3',
      promptText:
        'Trong không gian $Oxyz$, tính khoảng cách từ điểm $M(1; 2; 3)$ đến mặt phẳng $(Q): 2x - y + 2z + 3 = 0$.',
      diagramImage: buildDiagramSvg('oxyz'),
      explanation:
        '$d(M, (Q)) = \\frac{|2\\cdot 1 - 2 + 2\\cdot 3 + 3|}{\\sqrt{2^2 + (-1)^2 + 2^2}} = \\frac{9}{3} = 3$.',
    },
    {
      id: 'demo-thpt-p3-3',
      number: 3,
      sectionKey: 'PHAN_3',
      type: 'short_answer',
      topic: 'Xác suất',
      answer: '0.75',
      promptText:
        'Hai xạ thủ cùng bắn độc lập vào bia. Xác suất bắn trúng của mỗi người đều bằng $0{,}5$. Tính xác suất để có ít nhất một người bắn trúng bia.',
      explanation:
        'Xác suất cả hai cùng trượt là $0{,}5 \\times 0{,}5 = 0{,}25 \\implies P = 1 - 0{,}25 = 0{,}75$.',
    },
  ];

  const vactQuestions = [
    {
      id: 'demo-vact-tv-1',
      number: 1,
      sectionKey: 'TIENG_VIET',
      type: 'mcq',
      topic: 'Tiếng Việt',
      lockedGroup: 'tv-passage-1',
      answer: 'B',
      promptText:
        'Trong câu: "Lập luận khoa học đòi hỏi tư duy _____ và dẫn chứng kiểm chứng được", từ nào điền vào chỗ trống chính xác nhất về chính tả và ngữ nghĩa?',
      choices: ['A. chính chắn', 'B. chín chắn', 'C. chín chắnng', 'D. chỉnh chán'],
      explanation: 'Từ "chín chắn" mang nghĩa trưởng thành, suy nghĩ thấu đáo — dùng chuẩn ngữ cảnh.',
    },
    {
      id: 'demo-vact-tv-2',
      number: 2,
      sectionKey: 'TIENG_VIET',
      type: 'mcq',
      topic: 'Tiếng Việt',
      lockedGroup: 'tv-passage-1',
      answer: 'C',
      promptText:
        'Câu văn "Nắng cuối thu trải vàng giòn tan trên mái ngói" sử dụng nổi bật biện pháp tu từ nào?',
      choices: [
        'A. Hoán dụ',
        'B. Nói quá',
        'C. Ẩn dụ chuyển đổi cảm giác',
        'D. Điệp ngữ',
      ],
      explanation: 'Câu sử dụng phép ẩn dụ chuyển đổi cảm giác ("nắng... giòn tan").',
    },
    {
      id: 'demo-vact-tv-3',
      number: 3,
      sectionKey: 'TIENG_VIET',
      type: 'mcq',
      topic: 'Tiếng Việt',
      lockedGroup: 'tv-passage-1',
      answer: 'A',
      promptText: 'Câu nào dưới đây mắc lỗi ngữ pháp thiếu chủ ngữ?',
      choices: [
        'A. Qua tác phẩm đã phản ánh sâu sắc đời sống nông thôn.',
        'B. Tác phẩm đã phản ánh sâu sắc đời sống nông thôn.',
        'C. Nhà văn đã khắc họa chân thực số phận con người.',
        'D. Đọc xong trang cuối, tôi vẫn còn nhiều suy tư.',
      ],
      explanation: 'Dùng "Qua tác phẩm..." biến danh ngữ thành trạng ngữ nên câu thiếu chủ ngữ.',
    },
    {
      id: 'demo-vact-en-1',
      number: 4,
      sectionKey: 'TIENG_ANH',
      type: 'mcq',
      topic: 'Tiếng Anh',
      lockedGroup: 'en-passage-1',
      answer: 'C',
      promptText:
        'Choose the best option: "Not only _____ the hypothesis, but it also revealed an unexpected thermal effect."',
      choices: [
        'A. the experiment confirmed',
        'B. confirmed the experiment',
        'C. did the experiment confirm',
        'D. was the experiment confirm',
      ],
      explanation: '"Not only" đầu câu yêu cầu đảo ngữ: "Not only did the experiment confirm...".',
    },
    {
      id: 'demo-vact-en-2',
      number: 5,
      sectionKey: 'TIENG_ANH',
      type: 'mcq',
      topic: 'Tiếng Anh',
      lockedGroup: 'en-passage-1',
      answer: 'A',
      promptText:
        '"Coastal wetlands help mitigate storm surges during extreme weather events." The word "mitigate" is closest in meaning to:',
      choices: ['A. alleviate', 'B. intensify', 'C. overlook', 'D. provoke'],
      explanation: '"Mitigate" = làm dịu đi, giảm nhẹ (= alleviate).',
    },
    {
      id: 'demo-vact-en-3',
      number: 6,
      sectionKey: 'TIENG_ANH',
      type: 'mcq',
      topic: 'Tiếng Anh',
      lockedGroup: 'en-passage-1',
      answer: 'D',
      promptText:
        '"_____ the tight deadline, the research team verified every dataset before publication."',
      choices: ['A. Although', 'B. Even though', 'C. Because', 'D. Despite'],
      explanation: 'Despite + cụm danh từ ("the tight deadline").',
    },
    {
      id: 'demo-vact-math-1',
      number: 7,
      sectionKey: 'TOAN_HOC',
      type: 'mcq',
      topic: 'Toán học',
      answer: 'B',
      promptText:
        'Cho cấp số nhân $(u_n)$ có số hạng đầu $u_1 = 3$ và công bội $q = 2$. Giá trị của $u_5$ bằng:',
      choices: ['A. $24$', 'B. $48$', 'C. $96$', 'D. $32$'],
      explanation: '$u_5 = u_1 \\cdot q^4 = 3 \\cdot 2^4 = 48$.',
    },
    {
      id: 'demo-vact-math-2',
      number: 8,
      sectionKey: 'TOAN_HOC',
      type: 'mcq',
      topic: 'Toán học',
      answer: 'A',
      promptText:
        'Biết cặp số thực $(x; y)$ thỏa mãn đồng thời $x + y = 10$ và $2x - y = 5$. Tính tích $P = xy$.',
      choices: ['A. $25$', 'B. $24$', 'C. $21$', 'D. $16$'],
      explanation: 'Cộng 2 phương trình được $3x = 15 \\implies x = 5, y = 5 \\implies P = 25$.',
    },
    {
      id: 'demo-vact-math-3',
      number: 9,
      sectionKey: 'TOAN_HOC',
      type: 'mcq',
      topic: 'Toán học',
      answer: 'D',
      promptText:
        'Trung bình cộng của $5$ số là $14$. Nếu thêm vào tập hợp đó số $26$ thì trung bình cộng của cả $6$ số bằng:',
      choices: ['A. $15$', 'B. $17$', 'C. $18$', 'D. $16$'],
      explanation: 'Tổng 5 số là $70$; thêm $26$ thành $96$, chia $6$ được $16$.',
    },
    {
      id: 'demo-vact-sci-1',
      number: 10,
      sectionKey: 'TU_DUY_KHOA_HOC',
      type: 'mcq',
      topic: 'Tư duy khoa học',
      lockedGroup: 'sci-table-1',
      answer: 'C',
      promptText:
        'Dựa vào bảng sản lượng năng lượng tái tạo (2022–2024) bên cạnh. Năm 2024, sản lượng điện gió chiếm bao nhiêu phần trăm tổng sản lượng hai nguồn này?',
      choices: ['A. $35\\%$', 'B. $45\\%$', 'C. $40\\%$', 'D. $32\\%$'],
      diagramImage: buildDiagramSvg('table'),
      explanation: 'Năm 2024: Tổng = $24{,}0 + 16{,}0 = 40{,}0$ TWh. Tỉ trọng điện gió = $16/40 = 40\\%$.',
    },
    {
      id: 'demo-vact-sci-2',
      number: 11,
      sectionKey: 'TU_DUY_KHOA_HOC',
      type: 'mcq',
      topic: 'Tư duy khoa học',
      lockedGroup: 'sci-table-1',
      answer: 'B',
      promptText:
        'Giả sử mệnh đề "Nếu trời mưa thì mặt sân ướt" là đúng. Mệnh đề nào sau đây chắc chắn đúng theo quy tắc suy luận logic?',
      choices: [
        'A. Nếu mặt sân ướt thì trời đang mưa.',
        'B. Nếu mặt sân không ướt thì trời không mưa.',
        'C. Nếu trời không mưa thì mặt sân không ướt.',
        'D. Trời mưa hoặc mặt sân không ướt.',
      ],
      explanation: 'Mệnh đề phản đảo của $P \\Rightarrow Q$ là $\\neg Q \\Rightarrow \\neg P$.',
    },
    {
      id: 'demo-vact-sci-3',
      number: 12,
      sectionKey: 'TU_DUY_KHOA_HOC',
      type: 'mcq',
      topic: 'Tư duy khoa học',
      lockedGroup: 'sci-table-1',
      answer: 'A',
      promptText:
        'Dựa vào bảng số liệu năng lượng tái tạo (2022–2024), nhận định nào sau đây là CHÍNH XÁC?',
      choices: [
        'A. Sản lượng điện gió tăng trưởng nhanh hơn điện mặt trời cả về lượng tuyệt đối lẫn tỉ lệ %.',
        'B. Tổng sản lượng năm 2023 vượt mốc 35 TWh.',
        'C. Điện mặt trời tăng gấp đôi sau hai năm.',
        'D. Tỉ trọng điện mặt trời tăng đều qua từng năm.',
      ],
      diagramImage: buildDiagramSvg('table'),
      explanation: 'Điện gió tăng $+7{,}8$ TWh ($+95\\%$), nhanh hơn điện mặt trời $+7{,}5$ TWh ($+45\\%$).',
    },
  ];

  return [
    {
      id: 'demo-exam-thptqg-2025',
      title: 'Đề thi thử Toán THPTQG 2025 — Chuẩn 3 phần (Demo)',
      subtitle: 'Hàm số · Tích phân · Oxyz · Lượng giác · Xác suất · Công thức KaTeX sắc nét',
      preset: 'thptqg',
      course_id: 'luyen-de-thptqg',
      durationMinutes: 90,
      isDemo: true,
      scoring: defaultScoringConfig('thptqg'),
      questions: thptQuestions,
      pdfPages: [],
      created_at: '2026-12-16T08:00:00+07:00',
      updated_at: '2026-12-16T08:00:00+07:00',
      user_id: null,
    },
    {
      id: 'demo-exam-vact-2025',
      title: 'Đề mẫu ĐGNL ĐHQG TP.HCM — V-ACT 4 phần (Demo)',
      subtitle: 'Tiếng Việt · Tiếng Anh · Toán học · Tư duy khoa học · Thang 1200',
      preset: 'vact',
      course_id: 'v-act',
      durationMinutes: 150,
      isDemo: true,
      scoring: defaultScoringConfig('vact'),
      questions: vactQuestions,
      pdfPages: [],
      created_at: '2026-12-16T08:30:00+07:00',
      updated_at: '2026-12-16T08:30:00+07:00',
      user_id: null,
    },
  ];
}

export function createStarterVaultItems() {
  return [
    {
      id: 'vault-formula-oxyz-dist',
      kind: 'formula',
      title: 'Khoảng cách từ điểm đến mặt phẳng trong Oxyz',
      topic: 'Oxyz',
      mastery: 'reviewing',
      latex: 'd(M, (P)) = \\frac{|Ax_0 + By_0 + Cz_0 + D|}{\\sqrt{A^2 + B^2 + C^2}}',
      note: 'Luôn nhớ đặt trị tuyệt đối trên tử số và kiểm tra hệ số D đã chuyển về cùng một vế Ax + By + Cz + D = 0 chưa.',
      cropImage: null,
      wrongAnswer: null,
      correctAnswer: 'd(M, (P)) = |Ax₀ + By₀ + Cz₀ + D| / √(A² + B² + C²)',
      sourceExamTitle: 'Công thức trọng tâm 12',
      created_at: '2026-12-15T19:00:00+07:00',
      updated_at: '2026-12-15T19:00:00+07:00',
      user_id: null,
    },
    {
      id: 'vault-formula-trig-double',
      kind: 'formula',
      title: 'Công thức hạ bậc & nhân đôi Lượng giác',
      topic: 'Lượng giác',
      mastery: 'mastered',
      latex: '\\cos 2x = 2\\cos^2 x - 1 = 1 - 2\\sin^2 x \\implies \\sin^2 x = \\frac{1 - \\cos 2x}{2}',
      note: 'Dùng rất nhiều khi giải phương trình lượng giác và tính nguyên hàm bậc chẵn của sin, cos.',
      cropImage: null,
      wrongAnswer: null,
      correctAnswer: 'sin²x = (1 − cos2x)/2; cos²x = (1 + cos2x)/2',
      sourceExamTitle: 'Công thức trọng tâm 11–12',
      created_at: '2026-12-15T19:30:00+07:00',
      updated_at: '2026-12-15T19:30:00+07:00',
      user_id: null,
    },
    {
      id: 'vault-mistake-sample-1',
      kind: 'mistake',
      title: 'Quên điều kiện xác định của bất phương trình Logarit',
      topic: 'Mũ & Logarit',
      mastery: 'frequent_error',
      latex: '\\log_2(x - 1) < 3 \\iff 0 < x - 1 < 2^3 \\iff 1 < x < 9',
      note: 'Hay chọn nhầm (−∞; 9) vì quên chặn điều kiện x − 1 > 0. Luôn viết điều kiện đầu tiên!',
      cropImage: null,
      wrongAnswer: 'A',
      correctAnswer: 'B',
      sourceExamId: 'demo-exam-thptqg-2025',
      sourceQuestionId: 'demo-thpt-p1-5',
      sourceExamTitle: 'Đề thi thử Toán THPTQG 2025 (Demo)',
      created_at: '2026-12-16T09:00:00+07:00',
      updated_at: '2026-12-16T09:00:00+07:00',
      user_id: null,
    },
  ];
}
