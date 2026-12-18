import bcrypt from "bcryptjs";
import User from "../models/User.js";
import Question from "../models/Question.js";
import MockTest from "../models/MockTest.js";

const INITIAL_ENGLISH_QUESTIONS = [
  {
    questionText: "Which psychologist proposed the Socio-Cultural Theory of cognitive development emphasizing the Zone of Proximal Development (ZPD)?",
    options: ["Jean Piaget", "Lev Vygotsky", "B. F. Skinner", "Lawrence Kohlberg"],
    correctAnswer: 1,
    explanation: "Lev Vygotsky introduced the Zone of Proximal Development (ZPD), representing tasks a learner can accomplish with guided assistance.",
    language: "English",
    subject: "Child Development & Pedagogy",
    difficulty: "Easy"
  },
  {
    questionText: "According to Jean Piaget, during which stage do children develop conservation and logical operations on concrete objects?",
    options: ["Sensorimotor stage", "Pre-operational stage", "Concrete operational stage", "Formal operational stage"],
    correctAnswer: 2,
    explanation: "Children aged roughly 7–11 years enter the Concrete Operational stage and master conservation, reversibility, and classification.",
    language: "English",
    subject: "Child Development & Pedagogy",
    difficulty: "Easy"
  },
  {
    questionText: "In an inclusive classroom, a teacher should primarily focus on:",
    options: ["Segregating learners by ability", "Adapting pedagogy to diverse learning needs", "Lowering expectations for all students", "Using a single standardized textbook only"],
    correctAnswer: 1,
    explanation: "Inclusive education adapts teaching methods, materials, and assessments so all learners participate meaningfully together.",
    language: "English",
    subject: "Child Development & Pedagogy",
    difficulty: "Easy"
  },
  {
    questionText: "Which assessment approach is conducted continuously during instruction to diagnose gaps and improve learning?",
    options: ["Summative assessment", "Formative assessment", "Norm-referenced ranking", "Terminal examination"],
    correctAnswer: 1,
    explanation: "Formative assessment provides ongoing feedback during instruction so teachers and learners can adjust strategies immediately.",
    language: "English",
    subject: "Child Development & Pedagogy",
    difficulty: "Easy"
  },
  {
    questionText: "Howard Gardner's Theory of Multiple Intelligences suggests that:",
    options: ["Intelligence is fixed at birth and single-dimensional", "Learners possess distinct intelligences such as linguistic, spatial, and interpersonal", "Only logical-mathematical ability defines intelligence", "Musical ability cannot be nurtured in school"],
    correctAnswer: 1,
    explanation: "Gardner proposed multiple independent intelligences rather than a single general intelligence score.",
    language: "English",
    subject: "Child Development & Pedagogy",
    difficulty: "Medium"
  },
  {
    questionText: "When a teacher temporarily supports a child to solve a difficult puzzle and gradually withdraws help as mastery grows, it is called:",
    options: ["Conditioning", "Scaffolding", "Rote rehearsal", "Maturation"],
    correctAnswer: 1,
    explanation: "Scaffolding refers to structured, temporary support adjusted to a learner's current level of competence.",
    language: "English",
    subject: "Child Development & Pedagogy",
    difficulty: "Easy"
  },
  {
    questionText: "A student learns a poem out of genuine curiosity rather than for marks or prizes. This illustrates:",
    options: ["Extrinsic motivation", "Intrinsic motivation", "Avoidance learning", "Negative reinforcement"],
    correctAnswer: 1,
    explanation: "Intrinsic motivation arises from internal interest, enjoyment, and curiosity in the activity itself.",
    language: "English",
    subject: "Child Development & Pedagogy",
    difficulty: "Easy"
  },
  {
    questionText: "How should a constructivist teacher view learners' errors in mathematics?",
    options: ["As indicators of carelessness requiring punishment", "As windows into students' thinking processes", "As proof that the topic is too hard", "As mistakes to be ignored completely"],
    correctAnswer: 1,
    explanation: "Errors reveal misconceptions and reasoning patterns, helping teachers design targeted conceptual support.",
    language: "English",
    subject: "Child Development & Pedagogy",
    difficulty: "Medium"
  },
  {
    questionText: "According to Kohlberg, moral reasoning driven by avoiding punishment and seeking personal reward belongs to which level?",
    options: ["Pre-conventional level", "Conventional level", "Post-conventional level", "Autonomous level"],
    correctAnswer: 0,
    explanation: "Pre-conventional morality focuses on external consequences such as avoiding punishment and satisfying self-interest.",
    language: "English",
    subject: "Child Development & Pedagogy",
    difficulty: "Medium"
  },
  {
    questionText: "Dyscalculia is a specific learning difficulty primarily associated with:",
    options: ["Reading fluency", "Mathematical computation and number sense", "Fine motor handwriting", "Auditory discrimination"],
    correctAnswer: 1,
    explanation: "Dyscalculia affects understanding numbers, arithmetic facts, and mathematical reasoning.",
    language: "English",
    subject: "Child Development & Pedagogy",
    difficulty: "Easy"
  },
  {
    questionText: "Which principle of child development states that development proceeds from the center of the body outward?",
    options: ["Cephalocaudal principle", "Proximodistal principle", "Discontinuous principle", "Uniform rate principle"],
    correctAnswer: 1,
    explanation: "The proximodistal trend moves from the central axis (trunk) outward toward extremities (hands and fingers).",
    language: "English",
    subject: "Child Development & Pedagogy",
    difficulty: "Medium"
  },
  {
    questionText: "In NEP 2020, the foundational stage of school education covers ages:",
    options: ["3 to 8 years", "6 to 11 years", "8 to 14 years", "11 to 16 years"],
    correctAnswer: 0,
    explanation: "NEP 2020's 5+3+3+4 structure begins with a 5-year Foundational Stage for ages 3–8 (3 years preschool + Grades 1–2).",
    language: "English",
    subject: "Child Development & Pedagogy",
    difficulty: "Medium"
  },
  {
    questionText: "Which questioning technique best promotes divergent thinking in primary students?",
    options: ["Single-word recall questions", "Open-ended 'What if...' and multiple-solution questions", "Yes/No verification drills", "Chorus repetition of definitions"],
    correctAnswer: 1,
    explanation: "Open-ended questions invite multiple perspectives, creativity, and higher-order thinking.",
    language: "English",
    subject: "Child Development & Pedagogy",
    difficulty: "Easy"
  },
  {
    questionText: "Progressive education championed by John Dewey emphasizes:",
    options: ["Passive memorization of textbooks", "Learning by doing and democratic classroom participation", "Rigid examination-centric ranking", "Strict teacher-monologue instruction"],
    correctAnswer: 1,
    explanation: "Dewey advocated experiential learning connected to real life and collaborative inquiry.",
    language: "English",
    subject: "Child Development & Pedagogy",
    difficulty: "Easy"
  },
  {
    questionText: "Which of the following is an example of gender stereotyping in a school textbook?",
    options: ["Showing both boys and girls solving science experiments", "Portraying only men as engineers and only women as homemakers", "Depicting diverse careers across genders", "Using gender-neutral occupational terms"],
    correctAnswer: 1,
    explanation: "Restricting professions by gender reinforces harmful stereotypes.",
    language: "English",
    subject: "Child Development & Pedagogy",
    difficulty: "Easy"
  },
  {
    questionText: "In Bloom's Revised Taxonomy, which cognitive level represents the highest complexity?",
    options: ["Understanding", "Applying", "Analyzing", "Creating"],
    correctAnswer: 3,
    explanation: "Revised Bloom's Taxonomy orders cognitive processes from Remembering up to Evaluating and Creating.",
    language: "English",
    subject: "Child Development & Pedagogy",
    difficulty: "Medium"
  },
  {
    questionText: "Peer tutoring in a mixed-ability classroom benefits learners because it:",
    options: ["Eliminates the teacher's responsibility", "Builds collaborative communication and reinforces concepts for both tutor and tutee", "Prevents bright students from progressing", "Focuses only on silent copying"],
    correctAnswer: 1,
    explanation: "Explaining concepts to peers deepens conceptual clarity while providing supportive scaffolding.",
    language: "English",
    subject: "Child Development & Pedagogy",
    difficulty: "Easy"
  },
  {
    questionText: "A teacher notices a child with visual impairment struggling with board notes. What is the best immediate accommodation?",
    options: ["Ask the child to sit at the back", "Provide tactile/large-print resources, audio cues, and front-row seating", "Excuse the child from all classwork", "Tell parents to change schools"],
    correctAnswer: 1,
    explanation: "Assistive seating, large-print/tactile aids, and verbal descriptions ensure equitable access.",
    language: "English",
    subject: "Child Development & Pedagogy",
    difficulty: "Easy"
  },
  {
    questionText: "Which family and community factor acts as the primary agency of socialization for a young child?",
    options: ["Neighborhood library", "Family", "Print media", "Workplace"],
    correctAnswer: 1,
    explanation: "The family is the child's earliest and primary socializing institution, shaping values, language, and habits.",
    language: "English",
    subject: "Child Development & Pedagogy",
    difficulty: "Easy"
  },
  {
    questionText: "Diagnostic testing is specifically designed to:",
    options: ["Award annual scholarships", "Identify specific learning difficulties and their underlying causes", "Rank schools at the district level", "Replace all classroom activities"],
    correctAnswer: 1,
    explanation: "Diagnostic tests pinpoint exact conceptual gaps so remedial instruction can address them.",
    language: "English",
    subject: "Child Development & Pedagogy",
    difficulty: "Easy"
  },
  {
    questionText: "What is the place value difference between the two 6s in the number 4,62,865?",
    options: ["59,940", "59,400", "60,060", "54,000"],
    correctAnswer: 0,
    explanation: "The first 6 is at ten-thousands place (60,000) and the second 6 is at tens place (60). Difference = 60,000 - 60 = 59,940.",
    language: "English",
    subject: "Mathematics",
    difficulty: "Medium"
  },
  {
    questionText: "If the perimeter of a square garden is 64 meters, what is its area?",
    options: ["128 sq. m", "256 sq. m", "64 sq. m", "512 sq. m"],
    correctAnswer: 1,
    explanation: "Side = 64 / 4 = 16 m. Area = 16 × 16 = 256 sq. m.",
    language: "English",
    subject: "Mathematics",
    difficulty: "Easy"
  },
  {
    questionText: "Which fraction is the largest among 3/4, 5/8, 7/12, and 2/3?",
    options: ["5/8", "7/12", "2/3", "3/4"],
    correctAnswer: 3,
    explanation: "Converting to denominator 24: 3/4 = 18/24, 2/3 = 16/24, 5/8 = 15/24, 7/12 = 14/24. Thus 3/4 is largest.",
    language: "English",
    subject: "Mathematics",
    difficulty: "Medium"
  },
  {
    questionText: "A train departs at 08:45 AM and reaches its destination at 02:15 PM the same day. Total travel duration is:",
    options: ["5 hours 15 minutes", "5 hours 30 minutes", "6 hours 30 minutes", "4 hours 45 minutes"],
    correctAnswer: 1,
    explanation: "From 08:45 to 12:45 is 4 hours; from 12:45 to 14:15 is 1 hour 30 minutes. Total = 5 hours 30 minutes.",
    language: "English",
    subject: "Mathematics",
    difficulty: "Easy"
  },
  {
    questionText: "Which teaching aid is most effective for introducing fractions to Class IV learners?",
    options: ["Logarithm tables", "Fraction strips and paper-folding activities", "Algebraic identities chart", "Memorizing fraction definitions"],
    correctAnswer: 1,
    explanation: "Concrete visual manipulatives like fraction strips and folded paper help children see part-whole relationships.",
    language: "English",
    subject: "Mathematics",
    difficulty: "Easy"
  },
  {
    questionText: "The sum of the interior angles of a convex quadrilateral is always:",
    options: ["180°", "270°", "360°", "540°"],
    correctAnswer: 2,
    explanation: "A quadrilateral can be split into 2 triangles, so interior angle sum = 2 × 180° = 360°.",
    language: "English",
    subject: "Mathematics",
    difficulty: "Easy"
  },
  {
    questionText: "How many lines of symmetry does a regular hexagon have?",
    options: ["3", "4", "6", "12"],
    correctAnswer: 2,
    explanation: "A regular polygon with n sides has n lines of symmetry; a regular hexagon has 6.",
    language: "English",
    subject: "Mathematics",
    difficulty: "Medium"
  },
  {
    questionText: "According to Van Hiele's model of geometric thinking, at Level 0 (Visualization), children recognize shapes based on:",
    options: ["Formal deductive proofs", "Overall visual appearance", "Necessary and sufficient properties", "Axiomatic systems"],
    correctAnswer: 1,
    explanation: "At Van Hiele Level 0, learners identify shapes holistically by appearance (e.g., 'looks like a door').",
    language: "English",
    subject: "Mathematics",
    difficulty: "Medium"
  },
  {
    questionText: "Evaluate: (3/5) + (2/5) × (5/4)",
    options: ["5/4", "11/10", "1", "7/5"],
    correctAnswer: 1,
    explanation: "Following BODMAS: (2/5)×(5/4) = 1/2. Then 3/5 + 1/2 = 6/10 + 5/10 = 11/10.",
    language: "English",
    subject: "Mathematics",
    difficulty: "Medium"
  },
  {
    questionText: "Which of the following numbers is both a square number and a triangular number?",
    options: ["16", "25", "36", "49"],
    correctAnswer: 2,
    explanation: "36 = 6² and 36 = 1+2+3+4+5+6+7+8 (8th triangular number).",
    language: "English",
    subject: "Mathematics",
    difficulty: "Hard"
  },
  {
    questionText: "At the primary level, Environmental Studies (EVS) integrates concepts from:",
    options: ["Only Physics and Chemistry", "Science, Social Studies, and Environmental Education", "Only Geography and History", "Computer Science and Economics"],
    correctAnswer: 1,
    explanation: "NCF 2005 designed primary EVS (Classes III–V) as an integrated subject combining Science, Social Studies, and Environmental Education.",
    language: "English",
    subject: "Environmental Studies",
    difficulty: "Easy"
  },
  {
    questionText: "Which vitamin deficiency causes scurvy, characterized by bleeding gums?",
    options: ["Vitamin A", "Vitamin B1", "Vitamin C", "Vitamin D"],
    correctAnswer: 2,
    explanation: "Vitamin C (ascorbic acid) deficiency leads to scurvy.",
    language: "English",
    subject: "Environmental Studies",
    difficulty: "Easy"
  },
  {
    questionText: "Pitcher plant (Nepenthes) traps insects primarily because it grows in soil deficient in:",
    options: ["Potassium", "Nitrogen", "Calcium", "Magnesium"],
    correctAnswer: 1,
    explanation: "Insectivorous plants obtain supplementary nitrogen by digesting trapped insects.",
    language: "English",
    subject: "Environmental Studies",
    difficulty: "Medium"
  },
  {
    questionText: "Which gas makes up approximately 78% of Earth's atmosphere?",
    options: ["Oxygen", "Carbon dioxide", "Nitrogen", "Argon"],
    correctAnswer: 2,
    explanation: "Dry air contains roughly 78% nitrogen and 21% oxygen.",
    language: "English",
    subject: "Environmental Studies",
    difficulty: "Easy"
  },
  {
    questionText: "An EVS teacher takes students to a local water treatment plant. This pedagogical strategy is best described as:",
    options: ["Rote drill", "Field trip / experiential learning", "Dictation", "Summative grading"],
    correctAnswer: 1,
    explanation: "Field visits connect classroom concepts with real-world community observation.",
    language: "English",
    subject: "Environmental Studies",
    difficulty: "Easy"
  },
  {
    questionText: "Which traditional rainwater harvesting structure is famously used in Rajasthan?",
    options: ["Johad / Bawri", "Bamboo drip irrigation", "Karez", "Surangam"],
    correctAnswer: 0,
    explanation: "Johads and stepwells (bawris) are traditional water conservation systems in Rajasthan.",
    language: "English",
    subject: "Environmental Studies",
    difficulty: "Medium"
  },
  {
    questionText: "The Chipko Movement is historically associated with the conservation of:",
    options: ["Coral reefs", "Forests and trees", "Coal mines", "Urban highways"],
    correctAnswer: 1,
    explanation: "Villagers in Uttarakhand hugged trees to protect forests from commercial felling in the 1970s.",
    language: "English",
    subject: "Environmental Studies",
    difficulty: "Easy"
  },
  {
    questionText: "Which bird builds its nest high up on a tree using twigs and stones, while another bird lays eggs in a crow's nest?",
    options: ["Weaver bird and Sparrow", "Crow and Koel (Cuckoo)", "Tailorbird and Pigeon", "Woodpecker and Sunbird"],
    correctAnswer: 1,
    explanation: "The koel is a brood parasite that lays its eggs in a crow's nest.",
    language: "English",
    subject: "Environmental Studies",
    difficulty: "Easy"
  },
  {
    questionText: "In the water cycle, the process by which water vapor turns back into liquid droplets to form clouds is:",
    options: ["Evaporation", "Condensation", "Transpiration", "Percolation"],
    correctAnswer: 1,
    explanation: "Cooling water vapor condenses around atmospheric particles to form clouds.",
    language: "English",
    subject: "Environmental Studies",
    difficulty: "Easy"
  },
  {
    questionText: "Which of the following is a non-renewable source of energy?",
    options: ["Solar energy", "Wind energy", "Petroleum", "Tidal energy"],
    correctAnswer: 2,
    explanation: "Petroleum is a fossil fuel formed over millions of years and cannot be replenished on a human timescale.",
    language: "English",
    subject: "Environmental Studies",
    difficulty: "Easy"
  },
  {
    questionText: "In language teaching, Communicative Language Teaching (CLT) emphasizes:",
    options: ["Isolated memorization of grammar rules", "Meaningful interaction and real-life communication", "Word-for-word translation into mother tongue only", "Silent copying from the blackboard"],
    correctAnswer: 1,
    explanation: "CLT focuses on developing communicative competence through authentic, purposeful interaction.",
    language: "English",
    subject: "English Pedagogy",
    difficulty: "Easy"
  },
  {
    questionText: "Skimming a passage means:",
    options: ["Reading every word slowly for minor details", "Reading quickly to grasp the overall gist or main idea", "Looking up every word in a dictionary", "Reading aloud with correct stress"],
    correctAnswer: 1,
    explanation: "Skimming gives a rapid overview of a text's central theme, whereas scanning locates specific facts.",
    language: "English",
    subject: "English Pedagogy",
    difficulty: "Easy"
  },
  {
    questionText: "Which pair represents the receptive language skills?",
    options: ["Speaking and Writing", "Listening and Reading", "Listening and Speaking", "Reading and Writing"],
    correctAnswer: 1,
    explanation: "Listening and Reading involve receiving and comprehending language; Speaking and Writing are productive skills.",
    language: "English",
    subject: "English Pedagogy",
    difficulty: "Easy"
  },
  {
    questionText: "Choose the grammatically correct sentence:",
    options: ["Each of the students were given a certificate.", "Each of the students was given a certificate.", "Each of the student were given a certificate.", "Each of the students have given a certificate."],
    correctAnswer: 1,
    explanation: "'Each' takes a singular verb ('was').",
    language: "English",
    subject: "English Pedagogy",
    difficulty: "Medium"
  },
  {
    questionText: "A multilingual classroom resource strategy encourages teachers to:",
    options: ["Ban students' home languages strictly", "Use learners' home languages as a bridge to learn additional languages", "Assess only spelling accuracy", "Group students by accent"],
    correctAnswer: 1,
    explanation: "Using the mother tongue as a cognitive resource validates identity and accelerates second-language acquisition.",
    language: "English",
    subject: "English Pedagogy",
    difficulty: "Easy"
  },
  {
    questionText: "Identify the antonym of the word 'Benevolent':",
    options: ["Kind", "Generous", "Malevolent", "Compassionate"],
    correctAnswer: 2,
    explanation: "Benevolent means well-meaning and kind; its opposite is malevolent.",
    language: "English",
    subject: "English Pedagogy",
    difficulty: "Easy"
  },
  {
    questionText: "Realia in an English classroom refers to:",
    options: ["Abstract grammar rules", "Real everyday objects used as teaching aids", "Printed multiple-choice worksheets", "Digital attendance logs"],
    correctAnswer: 1,
    explanation: "Realia are authentic real-life objects brought into class to make vocabulary and concepts tangible.",
    language: "English",
    subject: "English Pedagogy",
    difficulty: "Medium"
  },
  {
    questionText: "Choose the correct passive form: 'The committee approved the proposal.'",
    options: ["The proposal is approved by the committee.", "The proposal was approved by the committee.", "The proposal has been approved by the committee.", "The committee was approved by the proposal."],
    correctAnswer: 1,
    explanation: "Simple past active ('approved') converts to simple past passive ('was approved').",
    language: "English",
    subject: "English Pedagogy",
    difficulty: "Easy"
  },
  {
    questionText: "A portfolio assessment in language learning contains:",
    options: ["Only the final exam mark sheet", "A purposeful collection of a student's work over time showing progress", "Only teacher attendance notes", "Unchecked rough drafts from one day"],
    correctAnswer: 1,
    explanation: "Portfolios document growth, reflection, and diverse writing/speaking artifacts across a term.",
    language: "English",
    subject: "English Pedagogy",
    difficulty: "Easy"
  },
  {
    questionText: "Which reading strategy helps learners locate a specific date or phone number inside a notice?",
    options: ["Extensive reading", "Scanning", "Reciting", "Paraphrasing"],
    correctAnswer: 1,
    explanation: "Scanning involves rapid eye movement to find a specific piece of information.",
    language: "English",
    subject: "English Pedagogy",
    difficulty: "Easy"
  }
];

const MULTILINGUAL_SAMPLE_QUESTIONS = [
  {
    questionText: "बाल केंद्रित शिक्षा (Child-Centered Education) का मुख्य उद्देश्य क्या है?",
    options: ["केवल पाठ्यक्रम को समय पर पूरा करना", "बच्चे की रुचियों, क्षमताओं और अनुभवों को केंद्र में रखना", "कठोर अनुशासन लागू करना", "केवल रटने की प्रवृत्ति को बढ़ावा देना"],
    correctAnswer: 1,
    explanation: "बाल केंद्रित शिक्षा में शिक्षण प्रक्रिया बच्चे की जिज्ञासा, आवश्यकता और सक्रिय सहभागिता पर आधारित होती है।",
    language: "Hindi",
    subject: "Child Development & Pedagogy",
    difficulty: "Easy"
  },
  {
    questionText: "एनसीएफ 2005 (NCF 2005) के अनुसार शिक्षक की भूमिका क्या है?",
    options: ["तानाशाह", "सुगमकर्ता (Facilitator)", "केवल व्याख्याता", "कठोर परीक्षक"],
    correctAnswer: 1,
    explanation: "NCF 2005 शिक्षक को ज्ञान निर्माण में एक सुगमकर्ता (Facilitator) के रूप में देखता है।",
    language: "Hindi",
    subject: "Child Development & Pedagogy",
    difficulty: "Easy"
  },
  {
    questionText: "पियाजे के संज्ञानात्मक विकास सिद्धांत में 'वस्तु स्थायित्व' (Object Permanence) किस अवस्था में विकसित होता है?",
    options: ["संवेदी-गामक अवस्था", "पूर्व-संक्रियात्मक अवस्था", "मूर्त संक्रियात्मक अवस्था", "औपचारिक संक्रियात्मक अवस्था"],
    correctAnswer: 0,
    explanation: "वस्तु स्थायित्व संवेदी-गामक अवस्था (जन्म से 2 वर्ष) के दौरान विकसित होता है।",
    language: "Hindi",
    subject: "Child Development & Pedagogy",
    difficulty: "Medium"
  },
  {
    questionText: "यदि एक आयत की लंबाई 12 सेमी और चौड़ाई 8 सेमी है, तो उसका परिमाप क्या होगा?",
    options: ["20 सेमी", "40 सेमी", "96 सेमी", "32 सेमी"],
    correctAnswer: 1,
    explanation: "आयत का परिमाप = 2 × (लंबाई + चौड़ाई) = 2 × (12 + 8) = 40 सेमी।",
    language: "Hindi",
    subject: "Mathematics",
    difficulty: "Easy"
  },
  {
    questionText: "प्राथमिक स्तर पर भाषा शिक्षण में मातृभाषा के प्रयोग को क्यों प्रोत्साहित किया जाता है?",
    options: ["यह बच्चों को सहज अभिव्यक्ति और अवधारणात्मक समझ में मदद करती है", "इससे अन्य भाषाएं सीखना असंभव हो जाता है", "यह केवल समय बचाती है", "इससे व्याकरण की आवश्यकता समाप्त हो जाती है"],
    correctAnswer: 0,
    explanation: "मातृभाषा बच्चों को बिना झिझक अपने विचार रखने और नए ज्ञान को जोड़ने का मजबूत आधार देती है।",
    language: "Hindi",
    subject: "Hindi Pedagogy",
    difficulty: "Easy"
  },
  {
    questionText: "গঠনমূলক শ্রেণিকক্ষে (Constructivist Classroom) শিক্ষার্থীরা কীভাবে জ্ঞান অর্জন করে?",
    options: ["শুধুমাত্র মুখস্থ করে", "নিজস্ব অভিজ্ঞতা ও সক্রিয় অনুসন্ধানের মাধ্যমে", "শিক্ষকের নোট হুবহু কপি করে", "নীরব বসে থেকে"],
    correctAnswer: 1,
    explanation: "গঠনবাদী দৃষ্টিভঙ্গিতে শিক্ষার্থীরা হাতে-কলমে কাজ, আলোচনা ও পূর্বজ্ঞানের সঙ্গে সংযোগ ঘটিয়ে জ্ঞান নির্মাণ করে।",
    language: "Bengali",
    subject: "Child Development & Pedagogy",
    difficulty: "Easy"
  },
  {
    questionText: "শিশুর ভাষা বিকাশে কোন পরিবেশটি সবচেয়ে সহায়ক?",
    options: ["সমৃদ্ধ কথোপকথন ও গল্প বলার পরিবেশ", "শুধুমাত্র কঠিন ব্যাকরণের নিয়ম মুখস্থ করা", "কথা বলতে নিষেধ করা", "কেবল নকল লেখা"],
    correctAnswer: 0,
    explanation: "অর্থবহ শ্রবণ ও কথোপকথনের সুযোগ শিশুর শব্দভান্ডার ও বাক্যগঠন দক্ষতা দ্রুত বাড়ায়।",
    language: "Bengali",
    subject: "Bengali Pedagogy",
    difficulty: "Easy"
  },
  {
    questionText: "একটি ত্রিভুজের তিনটি কোণের সমষ্টি কত ডিগ্রি?",
    options: ["৯০°", "১৮০°", "২৭০°", "৩৬০°"],
    correctAnswer: 1,
    explanation: "যেকোনো সমতলীয় ত্রিভুজের তিনটি অন্তঃকোণের সমষ্টি সর্বদা ১৮০°।",
    language: "Bengali",
    subject: "Mathematics",
    difficulty: "Easy"
  },
  {
    questionText: "নিরবচ্ছিন্ন ও সামগ্রিক মূল্যায়ন (CCE)-এর মূল লক্ষ্য কী?",
    options: ["শুধুমাত্র বার্ষিক পরীক্ষার নম্বর যাচাই", "শিক্ষার্থীর পাঠ্য ও সহ-পাঠ্য উভয় ক্ষেত্রের ধারাবাহিক বিকাশ পর্যবেক্ষণ", "শিক্ষার্থীদের মধ্যে ভয় সৃষ্টি করা", "কেবল মেধাবীদের তালিকা তৈরি"],
    correctAnswer: 1,
    explanation: "CCE শিক্ষার্থীর জ্ঞানীয়, আবেগীয় ও মনোপেশীজ ক্ষেত্রের সার্বিক অগ্রগতি নিরবচ্ছিন্নভাবে মূল্যায়ন করে।",
    language: "Bengali",
    subject: "Child Development & Pedagogy",
    difficulty: "Medium"
  },
  {
    questionText: "পরিবেশ বিদ্যা (EVS) শিক্ষণে 'প্রকল্প পদ্ধতি' (Project Method) কেন কার্যকর?",
    options: ["এতে বাস্তব সমস্যার সমাধানে শিক্ষার্থীরা সক্রিয়ভাবে যুক্ত হয়", "এতে কোনো প্রস্তুতির প্রয়োজন হয় না", "এটি কেবল মুখস্থ বিদ্যা বাড়ায়", "এতে দলগত কাজ নিষিদ্ধ"],
    correctAnswer: 0,
    explanation: "প্রকল্প পদ্ধতিতে শিক্ষার্থীরা পর্যবেক্ষণ, তথ্য সংগ্রহ ও দলগত সহযোগিতার মাধ্যমে বাস্তব অভিজ্ঞতা লাভ করে।",
    language: "Bengali",
    subject: "Environmental Studies",
    difficulty: "Easy"
  }
];

export async function ensureAdminAndSeedData() {
  const adminEmail = (process.env.ADMIN_EMAIL || "admin@ctetportal.in")
    .trim()
    .toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || "Admin@12345";
  const adminName = process.env.ADMIN_NAME || "CTET Portal Administrator";

  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    const passwordHash = await bcrypt.hash(adminPassword, 10);
    admin = await User.create({
      name: adminName,
      email: adminEmail,
      passwordHash,
      role: "admin",
      preferredLanguage: "English"
    });
    console.log(`Seeded admin account: ${adminEmail}`);
  }

  if (process.env.SEED_DEMO_DATA !== "true") {
    return;
  }

  // Create a sample student account if none exists yet for quick testing
  const studentCount = await User.countDocuments({ role: "student" });
  if (studentCount === 0) {
    const studentHash = await bcrypt.hash("Student@123", 10);
    await User.create({
      name: "Aarav Sharma",
      email: "student@ctetportal.in",
      phone: "9876543210",
      passwordHash: studentHash,
      role: "student",
      preferredLanguage: "English"
    });
  }

  const existingQuestionCount = await Question.countDocuments();
  if (existingQuestionCount === 0) {
    const englishDocs = await Question.insertMany(
      INITIAL_ENGLISH_QUESTIONS.map((q) => ({
        ...q,
        isVerified: true,
        createdBy: admin._id
      }))
    );

    const multiDocs = await Question.insertMany(
      MULTILINGUAL_SAMPLE_QUESTIONS.map((q) => ({
        ...q,
        isVerified: true,
        createdBy: admin._id
      }))
    );

    const hindiIds = multiDocs
      .filter((q) => q.language === "Hindi")
      .map((q) => q._id);
    const bengaliIds = multiDocs
      .filter((q) => q.language === "Bengali")
      .map((q) => q._id);

    await MockTest.create([
      {
        title: "CTET Paper I Full Mock Test - 1 (50 Questions)",
        description:
          "Comprehensive 50-question CTET Paper I practice examination covering Child Development & Pedagogy, Mathematics, EVS, and English Pedagogy. +1 mark per correct answer, no negative marking.",
        language: "English",
        questions: englishDocs.map((q) => q._id),
        duration: 40,
        totalMarks: 50,
        marksPerQuestion: 1,
        negativeMarking: 0,
        tabViolationLimit: 3,
        published: true,
        createdBy: admin._id
      },
      {
        title: "CTET हिंदी अभ्यास मॉक टेस्ट - 1",
        description:
          "बाल विकास, गणित और हिंदी शिक्षण शास्त्र पर आधारित अभ्यास परीक्षा।",
        language: "Hindi",
        questions: hindiIds,
        duration: 10,
        totalMarks: hindiIds.length,
        marksPerQuestion: 1,
        negativeMarking: 0,
        tabViolationLimit: 3,
        published: true,
        createdBy: admin._id
      },
      {
        title: "CTET বাংলা মক টেস্ট - ১ (প্রাথমিক স্তর)",
        description:
          "শিশু বিকাশ, বাংলা শিক্ষণ পদ্ধতি, গণিত এবং পরিবেশ বিদ্যা ভিত্তিক মক টেস্ট।",
        language: "Bengali",
        questions: bengaliIds,
        duration: 10,
        totalMarks: bengaliIds.length,
        marksPerQuestion: 1,
        negativeMarking: 0,
        tabViolationLimit: 3,
        published: true,
        createdBy: admin._id
      }
    ]);

    console.log(
      `Seeded ${englishDocs.length + multiDocs.length} CTET questions and 3 published mock tests.`
    );
  }
}

// Allow running `npm run seed` directly
if (process.argv[1]?.endsWith("seed.js")) {
  import("dotenv/config").then(async () => {
    const { connectDB, disconnectDB } = await import("./db.js");
    await connectDB();
    await ensureAdminAndSeedData();
    await disconnectDB();
    process.exit(0);
  });
}
