import { createContext, useContext, useState } from "react";

const TRANSLATIONS = {
  English: {
    portalTitle: "Education Hub",
    portalSubtitle: "Central Teacher Eligibility Test — Practice & Assessment System",
    welcomeBack: "Welcome",
    chooseLanguage: "Interface Language",
    availableTests: "Available Central Teacher Eligibility Test Mock Tests",
    previousResults: "Previous Examination Results",
    totalAttempted: "Attempted Tests",
    averageScore: "Average Score",
    bestScore: "Best Percentage",
    questionsLabel: "Questions",
    marksLabel: "Marks",
    minutesLabel: "Minutes",
    startTest: "Start Test",
    noTestsAvailable: "No published mock tests available for this language filter.",
    noResultsYet: "You have not attempted any mock test yet. Start your first test above!",
    timeRemaining: "Time Remaining",
    questionPrefix: "Question",
    previousBtn: "Previous",
    nextBtn: "Save & Next",
    markReviewBtn: "Mark for Review",
    unmarkReviewBtn: "Unmark Review",
    clearResponseBtn: "Clear Response",
    submitTestBtn: "Submit Mock Test",
    questionPalette: "Question Palette",
    answeredLegend: "Answered",
    notAnsweredLegend: "Not Answered",
    reviewLegend: "Marked for Review",
    answeredReviewLegend: "Answered & Marked",
    notVisitedLegend: "Not Visited",
    confirmSubmitTitle: "Submit Mock Test?",
    confirmSubmitDesc: "Please review your attempt summary before final submission.",
    cancelBtn: "Resume Test",
    confirmSubmitBtn: "Confirm & Submit",
    tabWarningTitle: "Tab Switch Detected!",
    tabWarningBody: "Switching tabs or minimizing the exam window is monitored.",
    resultTitle: "Examination Result & Answer Review",
    totalQuestions: "Total Questions",
    attempted: "Attempted",
    correct: "Correct",
    incorrect: "Incorrect",
    unanswered: "Unanswered",
    marksObtained: "Marks Obtained",
    percentage: "Percentage",
    timeTaken: "Time Taken",
    correctBadge: "Correct Answer",
    yourAnswerBadge: "Your Answer",
    explanationLabel: "Explanation",
    backToDashboard: "Back to Dashboard",
    logout: "Logout",
    positiveRule: "Correct: +1 | No Negative Marking",
    viewReview: "View Review",
    questionBankNav: "Question Bank",
    practiceTitle: "Question Bank Practice",
    practiceSubtitle: "Choose any option to instantly see whether your answer is Right or Wrong.",
    openPracticeBtn: "Practice Question Bank",
    rightLabel: "Right",
    wrongLabel: "Wrong"
  },
  Hindi: {
    portalTitle: "Education Hub",
    portalSubtitle: "केंद्रीय शिक्षक पात्रता परीक्षा (Central Teacher Eligibility Test) — अभ्यास प्रणाली",
    welcomeBack: "स्वागत है",
    chooseLanguage: "अपनी भाषा चुनें",
    availableTests: "उपलब्ध मॉक टेस्ट",
    previousResults: "पिछले परीक्षा परिणाम",
    totalAttempted: "कुल दिए गए टेस्ट",
    averageScore: "औसत स्कोर",
    bestScore: "सर्वश्रेष्ठ प्रतिशत",
    questionsLabel: "प्रश्न",
    marksLabel: "अंक",
    minutesLabel: "मिनट",
    startTest: "परीक्षा शुरू करें",
    noTestsAvailable: "इस भाषा में कोई प्रकाशित मॉक टेस्ट उपलब्ध नहीं है।",
    noResultsYet: "आपने अभी तक कोई मॉक टेस्ट नहीं दिया है। ऊपर से अपनी पहली परीक्षा शुरू करें!",
    timeRemaining: "शेष समय",
    questionPrefix: "प्रश्न",
    previousBtn: "पिछला",
    nextBtn: "सहेजें और अगला",
    markReviewBtn: "समीक्षा के लिए चिह्नित करें",
    unmarkReviewBtn: "चिह्न हटाएं",
    clearResponseBtn: "उत्तर साफ़ करें",
    submitTestBtn: "मॉक टेस्ट सबमिट करें",
    questionPalette: "प्रश्न पैलेट",
    answeredLegend: "उत्तर दिया गया",
    notAnsweredLegend: "उत्तर नहीं दिया गया",
    reviewLegend: "समीक्षा हेतु चिह्नित",
    answeredReviewLegend: "उत्तरित एवं चिह्नित",
    notVisitedLegend: "देखा नहीं गया",
    confirmSubmitTitle: "क्या आप टेस्ट सबमिट करना चाहते हैं?",
    confirmSubmitDesc: "अंतिम सबमिशन से पहले अपने प्रयासों का सारांश देखें।",
    cancelBtn: "परीक्षा जारी रखें",
    confirmSubmitBtn: "पुष्टि करें और सबमिट करें",
    tabWarningTitle: "टैब बदलना पकड़ा गया!",
    tabWarningBody: "परीक्षा के दौरान टैब बदलना या विंडो छोड़ना वर्जित है।",
    resultTitle: "परीक्षा परिणाम एवं उत्तर समीक्षा",
    totalQuestions: "कुल प्रश्न",
    attempted: "प्रयास किए गए",
    correct: "सही उत्तर",
    incorrect: "गलत उत्तर",
    unanswered: "अनुत्तरित",
    marksObtained: "प्राप्त अंक",
    percentage: "प्रतिशत",
    timeTaken: "लिया गया समय",
    correctBadge: "सही उत्तर",
    yourAnswerBadge: "आपका उत्तर",
    explanationLabel: "व्याख्या",
    backToDashboard: "डैशबोर्ड पर वापस जाएं",
    logout: "लॉग आउट",
    positiveRule: "सही उत्तर: +1 | कोई नकारात्मक अंकन नहीं",
    viewReview: "समीक्षा देखें",
    questionBankNav: "प्रश्न बैंक",
    practiceTitle: "प्रश्न बैंक अभ्यास",
    practiceSubtitle: "किसी भी विकल्प को चुनें और तुरंत देखें कि आपका उत्तर सही है या गलत।",
    openPracticeBtn: "प्रश्न बैंक अभ्यास खोलें",
    rightLabel: "सही",
    wrongLabel: "गलत"
  },
  Bengali: {
    portalTitle: "Education Hub",
    portalSubtitle: "কেন্দ্রীয় শিক্ষক যোগ্যতা পরীক্ষা (Central Teacher Eligibility Test) — অনুশীলন ব্যবস্থা",
    welcomeBack: "স্বাগতম",
    chooseLanguage: "আপনার ভাষা নির্বাচন করুন",
    availableTests: "উপলব্ধ মক টেস্টসমূহ",
    previousResults: "পূর্ববর্তী পরীক্ষার ফলাফল",
    totalAttempted: "মোট প্রদত্ত পরীক্ষা",
    averageScore: "গড় নম্বর",
    bestScore: "সর্বোচ্চ শতাংশ",
    questionsLabel: "টি প্রশ্ন",
    marksLabel: "নম্বর",
    minutesLabel: "মিনিট",
    startTest: "পরীক্ষা শুরু করুন",
    noTestsAvailable: "এই ভাষায় কোনো প্রকাশিত মক টেস্ট উপলব্ধ নেই।",
    noResultsYet: "আপনি এখনও কোনো মক টেস্ট দেননি। উপরের তালিকা থেকে প্রথম পরীক্ষা শুরু করুন!",
    timeRemaining: "সময় বাকি",
    questionPrefix: "প্রশ্ন",
    previousBtn: "পূর্ববর্তী",
    nextBtn: "সংরক্ষণ ও পরবর্তী",
    markReviewBtn: "রিভিউয়ের জন্য চিহ্নিত করুন",
    unmarkReviewBtn: "চিহ্ন সরান",
    clearResponseBtn: "উত্তর মুছুন",
    submitTestBtn: "মক টেস্ট সাবমিট করুন",
    questionPalette: "প্রশ্ন প্যালেট",
    answeredLegend: "উত্তর দেওয়া হয়েছে",
    notAnsweredLegend: "উত্তর দেওয়া হয়নি",
    reviewLegend: "রিভিউয়ের জন্য চিহ্নিত",
    answeredReviewLegend: "উত্তরিত ও চিহ্নিত",
    notVisitedLegend: "দেখা হয়নি",
    confirmSubmitTitle: "মক টেস্ট সাবমিট করবেন?",
    confirmSubmitDesc: "চূড়ান্ত সাবমিটের আগে আপনার উত্তরের সারাংশ দেখে নিন।",
    cancelBtn: "পরীক্ষা চালিয়ে যান",
    confirmSubmitBtn: "নিশ্চিত ও সাবমিট করুন",
    tabWarningTitle: "ট্যাব পরিবর্তন শনাক্ত হয়েছে!",
    tabWarningBody: "পরীক্ষা চলাকালীন অন্য ট্যাবে যাওয়া বা উইন্ডো পরিবর্তন করা নিষিদ্ধ।",
    resultTitle: "পরীক্ষার ফলাফল ও উত্তর রিভিউ",
    totalQuestions: "মোট প্রশ্ন",
    attempted: "উত্তর প্রদত্ত",
    correct: "সঠিক উত্তর",
    incorrect: "ভুল উত্তর",
    unanswered: "উত্তর দেওয়া হয়নি",
    marksObtained: "প্রাপ্ত নম্বর",
    percentage: "শতাংশ",
    timeTaken: "ব্যয়িত সময়",
    correctBadge: "সঠিক উত্তর",
    yourAnswerBadge: "আপনার উত্তর",
    explanationLabel: "ব্যাখ্যা",
    backToDashboard: "ড্যাশবোর্ডে ফিরে যান",
    logout: "লগ আউট",
    positiveRule: "সঠিক উত্তর: +১ | কোনো নেগেটিভ মার্কিং নেই",
    viewReview: "রিভিউ দেখুন",
    questionBankNav: "প্রশ্ন ব্যাংক",
    practiceTitle: "প্রশ্ন ব্যাংক অনুশীলন",
    practiceSubtitle: "যেকোনো একটি বিকল্প বেছে নিন এবং সঙ্গে সঙ্গে দেখুন আপনার উত্তর সঠিক নাকি ভুল।",
    openPracticeBtn: "প্রশ্ন ব্যাংক অনুশীলন করুন",
    rightLabel: "সঠিক",
    wrongLabel: "ভুল"
  }
};

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(() => {
    const saved = localStorage.getItem("ctet_ui_language");
    return TRANSLATIONS[saved] ? saved : "English";
  });

  const setLanguage = (lang) => {
    if (TRANSLATIONS[lang]) {
      setLanguageState(lang);
      localStorage.setItem("ctet_ui_language", lang);
    }
  };

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        t: TRANSLATIONS[language] || TRANSLATIONS.English,
        supportedLanguages: ["English", "Hindi", "Bengali"]
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useLanguage must be used inside LanguageProvider");
  }
  return ctx;
}
