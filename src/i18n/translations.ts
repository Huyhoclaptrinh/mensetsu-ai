import type { AppLang } from '../types';

export interface TranslationStrings {
  appName: string;
  appSubtitle: string;
  settings: string;
  setupTitle: string;
  setupSubtitle: string;
  interviewTypeLabel: string;
  typeBaito: string;
  typeBaitoDesc: string;
  typeShukatsu: string;
  typeShukatsuDesc: string;
  typeTech: string;
  typeTechDesc: string;
  typeFree: string;
  typeFreeDesc: string;
  jdSectionTitle: string;
  jdUrlPlaceholder: string;
  fetchJd: string;
  fetchingJd: string;
  jdFetchedSuccess: string;
  jdFetchFallbackError: string;
  jdTextPlaceholder: string;
  loadSampleJd: string;
  sampleBaito: string;
  sampleTech: string;
  interviewerConfigTitle: string;
  interviewLangLabel: string;
  langJa: string;
  langEn: string;
  levelLabel: string;
  levelN4N3: string;
  levelN2N1: string;
  levelKeigo: string;
  personaLabel: string;
  personaFriendly: string;
  personaStrict: string;
  personaProbing: string;
  voiceLabel: string;
  voiceFemale: string;
  voiceMale: string;
  speedLabel: string;
  startInterview: string;
  missingApiKeyBanner: string;
  openSettings: string;
  planningTitle: string;
  planningSubtitle: string;
  stageProgress: string;
  turnProgress: string;
  holdSpaceToSpeak: string;
  listeningNow: string;
  releaseToSend: string;
  aiThinking: string;
  aiSpeaking: string;
  replayAudio: string;
  showSubtitles: string;
  hideSubtitles: string;
  textFallbackPlaceholder: string;
  sendAnswer: string;
  endEarly: string;
  interviewCompletedTitle: string;
  viewDetailedReport: string;
  evaluatingTitle: string;
  evaluatingSubtitle: string;
  reportTitle: string;
  overallScore: string;
  passProbability: string;
  executiveSummary: string;
  strengthsTitle: string;
  improvementsTitle: string;
  correctionsTitle: string;
  colUserSaid: string;
  colBetterVersion: string;
  colExplanation: string;
  noCorrections: string;
  culturalTipsTitle: string;
  sampleAnswersTitle: string;
  newInterview: string;
  exportMarkdown: string;
  settingsTitle: string;
  geminiKeyLabel: string;
  geminiKeyHint: string;
  geminiModelLabel: string;
  backendUrlLabel: string;
  backendUrlHint: string;
  groqKeyLabel: string;
  groqKeyHint: string;
  ttsEngineLabel: string;
  sttEngineLabel: string;
  saveSettings: string;
  close: string;
  speechNotSupported: string;
  turnNoteLabel: string;
}

export const TRANSLATIONS: Record<AppLang, TranslationStrings> = {
  vi: {
    appName: 'Mensetsu AI',
    appSubtitle: 'Luyện phỏng vấn tiếng Nhật sát thực tế • 0đ',
    settings: 'Cài đặt API',
    setupTitle: 'Cấu hình buổi phỏng vấn',
    setupSubtitle: 'Dán link tuyển dụng (JD), chọn tính cách nhà tuyển dụng và bắt đầu luyện nói ngay.',
    interviewTypeLabel: 'Loại phỏng vấn',
    typeBaito: 'Baito (Làm thêm)',
    typeBaitoDesc: 'Konbini, quán ăn, siêu thị, lịch ca làm & tình huống khách hàng',
    typeShukatsu: 'Shukatsu (Chính thức)',
    typeShukatsuDesc: 'Gakuchika, động lực ứng tuyển, văn hóa công ty Nhật',
    typeTech: 'Kỹ thuật (Tech / IT)',
    typeTechDesc: 'Dự án, kiến trúc hệ thống, xử lý sự cố & teamwork',
    typeFree: 'Tự do',
    typeFreeDesc: 'Luyện phản xạ tự nhiên theo mô tả tùy chỉnh',
    jdSectionTitle: 'Thông tin công việc (JD)',
    jdUrlPlaceholder: 'Dán link Baitoru, TownWork, Indeed, LinkedIn... (tùy chọn)',
    fetchJd: 'Đọc JD',
    fetchingJd: 'Đang bóc tách...',
    jdFetchedSuccess: 'Đã lấy nội dung JD qua Jina Reader!',
    jdFetchFallbackError: 'Trang web chặn bot hoặc lỗi CORS. Hãy copy & dán văn bản JD trực tiếp vào ô bên dưới.',
    jdTextPlaceholder: 'Dán mô tả công việc (JD), yêu cầu ứng viên, mức lương, địa điểm... tại đây',
    loadSampleJd: 'Dùng JD mẫu:',
    sampleBaito: 'Baito Konbini',
    sampleTech: 'Frontend Engineer (Tokyo)',
    interviewerConfigTitle: 'Cấu hình người phỏng vấn',
    interviewLangLabel: 'Ngôn ngữ phỏng vấn',
    langJa: 'Tiếng Nhật (ja-JP)',
    langEn: 'Tiếng Anh (en-US)',
    levelLabel: 'Trình độ ngôn ngữ',
    levelN4N3: 'N4–N3 (Chậm, dễ hiểu)',
    levelN2N1: 'N2–N1 (Tự nhiên)',
    levelKeigo: 'Kính ngữ chuẩn (Keigo)',
    personaLabel: 'Tính cách phỏng vấn',
    personaFriendly: 'Thân thiện',
    personaStrict: 'Nghiêm khắc',
    personaProbing: 'Hỏi xoáy sâu',
    voiceLabel: 'Giọng đọc AI',
    voiceFemale: 'Nữ (Nanami)',
    voiceMale: 'Nam (Keita)',
    speedLabel: 'Tốc độ nói',
    startInterview: 'Bắt đầu phỏng vấn',
    missingApiKeyBanner: 'Bạn chưa nhập Gemini API Key (miễn phí tại Google AI Studio).',
    openSettings: 'Nhập API Key',
    planningTitle: 'Đang lập kịch bản phỏng vấn...',
    planningSubtitle: 'AI đang đọc JD và thiết kế 5–6 chặng câu hỏi sát với công việc này.',
    stageProgress: 'Chặng',
    turnProgress: 'Lượt',
    holdSpaceToSpeak: 'Giữ phím Space (hoặc nút Micro) để nói',
    listeningNow: 'Đang nghe giọng nói của bạn...',
    releaseToSend: 'Thả phím để gửi câu trả lời',
    aiThinking: 'Người phỏng vấn đang phản hồi...',
    aiSpeaking: 'Người phỏng vấn đang nói...',
    replayAudio: 'Nghe lại',
    showSubtitles: 'Hiện phụ đề',
    hideSubtitles: 'Ẩn phụ đề',
    textFallbackPlaceholder: 'Hoặc nhập / chỉnh sửa câu trả lời bằng bàn phím...',
    sendAnswer: 'Gửi',
    endEarly: 'Kết thúc sớm',
    interviewCompletedTitle: 'Buổi phỏng vấn đã kết thúc!',
    viewDetailedReport: 'Xem đánh giá chi tiết',
    evaluatingTitle: 'Đang chấm điểm & sửa lỗi...',
    evaluatingSubtitle: 'Phân tích kính ngữ, độ khớp JD, tác phong văn hóa Nhật và viết bài mẫu.',
    reportTitle: 'Báo cáo đánh giá phỏng vấn',
    overallScore: 'Điểm tổng quan',
    passProbability: 'Khả năng đậu ước tính',
    executiveSummary: 'Nhận xét tổng quát',
    strengthsTitle: 'Điểm mạnh',
    improvementsTitle: 'Cần cải thiện',
    correctionsTitle: 'Sửa lỗi ngôn ngữ & kính ngữ',
    colUserSaid: 'Bạn đã nói',
    colBetterVersion: 'Cách nói tự nhiên / đúng kính ngữ hơn',
    colExplanation: 'Giải thích',
    noCorrections: 'Không có lỗi ngôn ngữ đáng kể nào được ghi nhận!',
    culturalTipsTitle: 'Tác phong & Văn hóa phỏng vấn Nhật',
    sampleAnswersTitle: 'Gợi ý câu trả lời mẫu',
    newInterview: 'Phỏng vấn buổi mới',
    exportMarkdown: 'Tải báo cáo (.md)',
    settingsTitle: 'Cài đặt API & Giọng nói',
    geminiKeyLabel: 'Gemini API Key (Bắt buộc — Free Tier)',
    geminiKeyHint: 'Lưu trực tiếp trong trình duyệt (localStorage). Lấy miễn phí tại aistudio.google.com.',
    geminiModelLabel: 'Model Gemini',
    backendUrlLabel: 'Backend URL (Tùy chọn — Giai đoạn 2)',
    backendUrlHint: 'Dùng FastAPI trên Hugging Face Spaces / localhost:8000 để bật Edge TTS và Scrape không CORS.',
    groqKeyLabel: 'Groq API Key (Tùy chọn — Whisper STT)',
    groqKeyHint: 'Dùng whisper-large-v3 miễn phí nếu muốn nhận diện giọng nói chính xác hơn Web Speech API.',
    ttsEngineLabel: 'Công nghệ đọc giọng (TTS)',
    sttEngineLabel: 'Công nghệ nghe giọng (STT)',
    saveSettings: 'Lưu cài đặt',
    close: 'Đóng',
    speechNotSupported: 'Trình duyệt không hỗ trợ Web Speech API. Hãy dùng Chrome/Edge hoặc nhập văn bản bên dưới.',
    turnNoteLabel: 'Ghi chú điều phối (AI)',
  },
  en: {
    appName: 'Mensetsu AI',
    appSubtitle: 'Realistic Japanese & Multilingual Interview Simulator • Free',
    settings: 'API Settings',
    setupTitle: 'Configure Your Interview',
    setupSubtitle: 'Paste a job link (JD), customize your interviewer, and start practicing live.',
    interviewTypeLabel: 'Interview Type',
    typeBaito: 'Baito (Part-time)',
    typeBaitoDesc: 'Convenience store, restaurant, shifts & customer scenarios',
    typeShukatsu: 'Shukatsu (Full-time)',
    typeShukatsuDesc: 'Self-PR, motivation, company culture & career goals',
    typeTech: 'Technical (Tech / IT)',
    typeTechDesc: 'Projects, architecture, troubleshooting & teamwork',
    typeFree: 'Free Practice',
    typeFreeDesc: 'Open-ended conversation based on your custom prompt',
    jdSectionTitle: 'Job Description (JD)',
    jdUrlPlaceholder: 'Paste Baitoru, TownWork, Indeed, LinkedIn URL... (optional)',
    fetchJd: 'Fetch JD',
    fetchingJd: 'Extracting...',
    jdFetchedSuccess: 'JD extracted via Jina Reader!',
    jdFetchFallbackError: 'Site blocked scraping or CORS error. Please copy & paste the JD text below.',
    jdTextPlaceholder: 'Paste job description, requirements, schedule, location... here',
    loadSampleJd: 'Load sample JD:',
    sampleBaito: 'Konbini Baito',
    sampleTech: 'Frontend Engineer (Tokyo)',
    interviewerConfigTitle: 'Interviewer Settings',
    interviewLangLabel: 'Interview Language',
    langJa: 'Japanese (ja-JP)',
    langEn: 'English (en-US)',
    levelLabel: 'Language Level',
    levelN4N3: 'N4–N3 (Clear & Simple)',
    levelN2N1: 'N2–N1 (Natural)',
    levelKeigo: 'Formal Keigo (Business)',
    personaLabel: 'Interviewer Persona',
    personaFriendly: 'Friendly',
    personaStrict: 'Strict',
    personaProbing: 'Probing / Deep Dive',
    voiceLabel: 'AI Voice',
    voiceFemale: 'Female (Nanami)',
    voiceMale: 'Male (Keita)',
    speedLabel: 'Speaking Speed',
    startInterview: 'Start Interview',
    missingApiKeyBanner: 'Please add your free Gemini API Key from Google AI Studio to begin.',
    openSettings: 'Add API Key',
    planningTitle: 'Building your interview plan...',
    planningSubtitle: 'Analyzing the JD to generate 5–6 tailored interview stages.',
    stageProgress: 'Stage',
    turnProgress: 'Turn',
    holdSpaceToSpeak: 'Hold Spacebar (or Mic button) to speak',
    listeningNow: 'Listening to your answer...',
    releaseToSend: 'Release to send answer',
    aiThinking: 'Interviewer is thinking...',
    aiSpeaking: 'Interviewer is speaking...',
    replayAudio: 'Replay',
    showSubtitles: 'Show subtitles',
    hideSubtitles: 'Hide subtitles',
    textFallbackPlaceholder: 'Or type / edit your answer here...',
    sendAnswer: 'Send',
    endEarly: 'End Early',
    interviewCompletedTitle: 'Interview Completed!',
    viewDetailedReport: 'View Detailed Report',
    evaluatingTitle: 'Evaluating your performance...',
    evaluatingSubtitle: 'Checking Keigo, JD fit, Japanese etiquette, and crafting model answers.',
    reportTitle: 'Interview Evaluation Report',
    overallScore: 'Overall Score',
    passProbability: 'Estimated Pass Likelihood',
    executiveSummary: 'Executive Summary',
    strengthsTitle: 'Strengths',
    improvementsTitle: 'Areas to Improve',
    correctionsTitle: 'Language & Keigo Corrections',
    colUserSaid: 'What You Said',
    colBetterVersion: 'More Natural / Proper Expression',
    colExplanation: 'Explanation',
    noCorrections: 'No major language issues detected!',
    culturalTipsTitle: 'Japanese Interview Etiquette & Tips',
    sampleAnswersTitle: 'Model Sample Answers',
    newInterview: 'Start New Interview',
    exportMarkdown: 'Export Report (.md)',
    settingsTitle: 'API & Voice Settings',
    geminiKeyLabel: 'Gemini API Key (Required — Free Tier)',
    geminiKeyHint: 'Stored locally in your browser (localStorage). Free at aistudio.google.com.',
    geminiModelLabel: 'Gemini Model',
    backendUrlLabel: 'Backend URL (Optional — Phase 2)',
    backendUrlHint: 'FastAPI server on Hugging Face Spaces / localhost:8000 for Edge TTS & CORS-free scraping.',
    groqKeyLabel: 'Groq API Key (Optional — Whisper STT)',
    groqKeyHint: 'Free whisper-large-v3 for higher speech recognition accuracy.',
    ttsEngineLabel: 'Text-to-Speech Engine (TTS)',
    sttEngineLabel: 'Speech-to-Text Engine (STT)',
    saveSettings: 'Save Settings',
    close: 'Close',
    speechNotSupported: 'Web Speech API is not supported in this browser. Use Chrome/Edge or type below.',
    turnNoteLabel: 'Controller Note (AI)',
  },
  ja: {
    appName: 'Mensetsu AI',
    appSubtitle: 'リアルな日本語面接シミュレーター • 無料',
    settings: 'API設定',
    setupTitle: '面接の設定',
    setupSubtitle: '求人リンクまたは募集要項を入力し、面接官のタイプを選んで練習を始めましょう。',
    interviewTypeLabel: '面接タイプ',
    typeBaito: 'アルバイト面接',
    typeBaitoDesc: 'コンビニ・飲食店・シフト確認・接客シチュエーション',
    typeShukatsu: '就活・中途面接',
    typeShukatsuDesc: '自己紹介・志望動機・ガクチカ・逆質問',
    typeTech: '技術面接 (IT/エンジニア)',
    typeTechDesc: '開発経験・設計・トラブル対応・チーム開発',
    typeFree: 'フリー練習',
    typeFreeDesc: '自由なテーマで会話の練習',
    jdSectionTitle: '求人情報 (JD)',
    jdUrlPlaceholder: 'バイトル・タウンワーク・Indeed等のURLを貼り付け（任意）',
    fetchJd: '求人を取得',
    fetchingJd: '取得中...',
    jdFetchedSuccess: 'Jina Readerで求人内容を取得しました！',
    jdFetchFallbackError: 'サイト側でブロックされたかCORSエラーです。下の欄に直接貼り付けてください。',
    jdTextPlaceholder: '仕事内容、応募資格、シフト条件、勤務地などを貼り付けてください',
    loadSampleJd: 'サンプル求人:',
    sampleBaito: 'コンビニバイト',
    sampleTech: 'フロントエンド開発',
    interviewerConfigTitle: '面接官の設定',
    interviewLangLabel: '面接の言語',
    langJa: '日本語 (ja-JP)',
    langEn: '英語 (en-US)',
    levelLabel: '日本語レベル',
    levelN4N3: 'N4〜N3（やさしくゆっくり）',
    levelN2N1: 'N2〜N1（自然な会話）',
    levelKeigo: 'ビジネス敬語（本番仕様）',
    personaLabel: '面接官のタイプ',
    personaFriendly: '親しみやすい',
    personaStrict: '厳しめ',
    personaProbing: '深掘り型',
    voiceLabel: '音声',
    voiceFemale: '女性 (Nanami)',
    voiceMale: '男性 (Keita)',
    speedLabel: '話す速度',
    startInterview: '面接を開始する',
    missingApiKeyBanner: 'Gemini APIキーが未設定です（Google AI Studioで無料取得できます）。',
    openSettings: 'APIキーを設定',
    planningTitle: '面接シナリオを作成中...',
    planningSubtitle: '求人内容に合わせて5〜6段階の質問プランを自動設計しています。',
    stageProgress: 'ステップ',
    turnProgress: 'ターン',
    holdSpaceToSpeak: 'スペースキー（またはマイクボタン）を押しながら話す',
    listeningNow: '音声を認識中...',
    releaseToSend: 'キーを離して送信',
    aiThinking: '面接官が考えています...',
    aiSpeaking: '面接官が話しています...',
    replayAudio: 'もう一度聞く',
    showSubtitles: '字幕を表示',
    hideSubtitles: '字幕を隠す',
    textFallbackPlaceholder: 'またはテキストで回答を入力・編集...',
    sendAnswer: '送信',
    endEarly: '面接を終了',
    interviewCompletedTitle: '面接が終了しました！',
    viewDetailedReport: '詳細レポートを見る',
    evaluatingTitle: '面接結果を分析中...',
    evaluatingSubtitle: '敬語・内容・日本式マナーを採点し、改善アドバイスを作成しています。',
    reportTitle: '面接評価レポート',
    overallScore: '総合スコア',
    passProbability: '合格可能性',
    executiveSummary: '総評',
    strengthsTitle: '良かった点',
    improvementsTitle: '改善ポイント',
    correctionsTitle: '日本語・敬語の添削',
    colUserSaid: 'あなたの発言',
    colBetterVersion: 'より自然・適切な表現',
    colExplanation: '解説',
    noCorrections: '大きな言語ミスはありませんでした！',
    culturalTipsTitle: '日本の面接マナー・アドバイス',
    sampleAnswersTitle: '模範解答の例',
    newInterview: '新しい面接を始める',
    exportMarkdown: 'レポートを保存 (.md)',
    settingsTitle: 'API・音声設定',
    geminiKeyLabel: 'Gemini APIキー（必須・無料枠あり）',
    geminiKeyHint: 'ブラウザのlocalStorageにのみ保存されます。aistudio.google.comで無料発行可能。',
    geminiModelLabel: 'Geminiモデル',
    backendUrlLabel: 'バックエンドURL（任意・Phase 2）',
    backendUrlHint: 'Edge TTSやCORS回避スクレイピングを使う場合のFastAPIサーバーURL。',
    groqKeyLabel: 'Groq APIキー（任意・Whisper STT）',
    groqKeyHint: 'より高精度な音声認識（whisper-large-v3）を使いたい場合に入力。',
    ttsEngineLabel: '音声読み上げ (TTS)',
    sttEngineLabel: '音声認識 (STT)',
    saveSettings: '保存する',
    close: '閉じる',
    speechNotSupported: 'このブラウザはWeb Speech APIに対応していません。Chrome/Edgeを使うかテキスト入力をご利用ください。',
    turnNoteLabel: '進行メモ (AI)',
  },
};

export const SAMPLE_JDS = {
  baito: `【コンビニスタッフ募集・セブンイレブン新宿西口店】
■ 仕事内容：レジ接客、品出し、清掃、揚げ物調理、宅急便受付など
■ 時給：1,250円〜（深夜22時以降は1,563円〜）
■ シフト：週2日〜、1日3時間〜OK！土日祝・年末年始に入れる方大歓迎！
■ 応募資格：日本語で日常会話ができる方（留学生歓迎・未経験OK）
■ アクセス：新宿駅西口より徒歩5分、交通費一部支給`,
  tech: `【Frontend Engineer (React / TypeScript) — Tokyo Tech Startup】
■ Role: Build and maintain a B2B SaaS analytics dashboard using React, TypeScript, and Tailwind CSS.
■ Requirements:
  - 2+ years of frontend development experience (React / Next.js)
  - Experience collaborating with backend engineers (REST / GraphQL) and UI designers
  - Business-level Japanese (N2+) or strong communication in bilingual team
■ Nice to have: Performance optimization, automated testing, CI/CD
■ Work style: Hybrid (2 days/week in Shibuya office)`,
};
