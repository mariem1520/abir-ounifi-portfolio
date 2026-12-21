export type PortfolioSectionId =
  | 'home'
  | 'about'
  | 'education'
  | 'skills'
  | 'projects'
  | 'experience'
  | 'achievements'
  | 'contact';

export interface PortfolioNavMeta {
  id: PortfolioSectionId;
  index: string;
  label: string;
  shortLabel: string;
  tagline: string;
}

export type ProjectDomainCategory =
  | 'all'
  | 'ai-ml'
  | 'medical-imaging'
  | 'signal-processing'
  | 'embedded-systems'
  | 'clinical-web';

export interface VerifiedProjectItem {
  id: string;
  repoName: string;
  title: string;
  subtitle: string;
  category: Exclude<ProjectDomainCategory, 'all'>;
  domainTags: readonly string[];
  featured: boolean;
  period: string;
  collaboration: string;
  artifactStatus: 'Source Code' | 'Prototype & Report' | 'Report & Documentation' | 'README Summary';
  artifactNote: string;
  repoUrl: string;
  imageUrl?: string;
  imageCaption?: string;
  overview: string;
  objectives: readonly string[];
  architecture: readonly string[];
  technologies: readonly string[];
  verifiedResults: readonly string[];
  limitations: string;
  disclaimer: string;
}

export interface VerifiedSkillGroup {
  id: string;
  title: string;
  pillarTag: string;
  verifiedItems: readonly string[];
  pendingNote: string;
}

export interface VerifiedExperienceEntry {
  id: string;
  verified: boolean;
  role: string;
  organization: string;
  location: string;
  period: string;
  summary: string;
  highlights: readonly string[];
  linkedProjectId?: string;
}

export const PORTFOLIO_NAV_ITEMS: readonly PortfolioNavMeta[] = [
  { id: 'home', index: '01', label: 'Home / Hero', shortLabel: 'Home', tagline: 'Overview & P4 Neural Aura AI' },
  { id: 'about', index: '02', label: 'About', shortLabel: 'About', tagline: 'Biomedical profile & PFE objective' },
  { id: 'education', index: '03', label: 'Education', shortLabel: 'Education', tagline: 'INTeK · Université de Jendouba' },
  { id: 'skills', index: '04', label: 'Technical Skills', shortLabel: 'Skills', tagline: 'AI/ML, imaging, signals & embedded' },
  { id: 'projects', index: '05', label: 'Projects', shortLabel: 'Projects', tagline: '10 verified GitHub repositories' },
  { id: 'experience', index: '06', label: 'Experience', shortLabel: 'Experience', tagline: 'Clinical ICU & engineering internships' },
  { id: 'achievements', index: '07', label: 'Achievements & Certifications', shortLabel: 'Achievements', tagline: 'Honors, awards & certifications' },
  { id: 'contact', index: '08', label: 'Contact', shortLabel: 'Contact', tagline: 'GitHub, LinkedIn & internship inquiries' },
] as const;

export const ABIR_VERIFIED_PROFILE = {
  fullName: 'Abir Ounifi',
  firstName: 'Abir',
  pronouns: 'she/her',
  headline: 'Final-Year Biomedical Engineering Student',
  focusSummary: 'AI/ML · Medical Imaging · Biomedical Signal Processing · Embedded Systems',
  institution: 'Institut National des Technologies et des Sciences du Kef (INTeK)',
  university: 'Université de Jendouba',
  location: 'Tunisia',
  internshipObjective:
    'Seeking an international PFE (End-of-Studies) internship with research laboratories, biomedical engineering teams, and healthcare technology organizations.',
  githubUrl: 'https://github.com/abirounifi',
  githubHandle: '@abirounifi',
  publicRepoCount: 10,
  // Supplied LinkedIn URL kept intact per instructions; discrepancy with GitHub blog slug explicitly flagged below
  linkedinUrl: 'https://www.linkedin.com/in/abir-ounifi-403a44253',
  githubDisplayedLinkedin: 'https://www.linkedin.com/in/ounifi-abir-403a44253',
  linkedinDiscrepancyNote:
    'Pending confirmation: supplied URL uses /in/abir-ounifi-403a44253 while GitHub profile lists www.linkedin.com/in/ounifi-abir-403a44253.',
  pendingFields: {
    extendedBio: '[PENDING] Extended personal narrative, research motivation, and career vision.',
    availabilityWindow: '[PENDING] Confirmed PFE internship start date and duration.',
    languages: '[PENDING] Verified spoken languages and proficiency levels (e.g., English, French, Arabic).',
    degreeExactTitle: '[PENDING] Official diploma title, start year, expected graduation date, and coursework transcript.',
    email: '[PENDING] Direct verified email address for international recruiters and lab supervisors.',
    cvPdf: '[PENDING] Finalized downloadable international CV / Resume PDF.',
    orcid: '[PENDING] Optional ORCID / Google Scholar profile link.',
  },
} as const;

export const ABIR_SKILL_GROUPS: readonly VerifiedSkillGroup[] = [
  {
    id: 'ai-ml-imaging',
    title: 'AI / ML & Medical Imaging',
    pillarTag: 'DEEP LEARNING · COMPUTER VISION',
    verifiedItems: [
      'Python (3.11)',
      'XGBoost',
      'Support Vector Machines (SVM)',
      'YOLOv11',
      'OpenCV',
      'scikit-image',
      'MediaPipe FaceMesh',
      'LangChain & Groq API (LLaMA 3.3)',
      'PSNR / SSIM / CNR Image Evaluation',
      'Encoder-Decoder / CNN / LSTM / Transformer Exploration',
    ],
    pendingNote: '[PENDING] Additional deep-learning frameworks (e.g., PyTorch/TensorFlow proficiency levels) awaiting verification.',
  },
  {
    id: 'signal-processing',
    title: 'Biomedical Signal Processing & Clinical Data',
    pillarTag: 'BIOSIGNALS · PHYSIOLOGICAL DATA',
    verifiedItems: [
      'Electrooculography (EOG) Signal Acquisition',
      'Ag/AgCl Electrodes & AD620AN Instrumentation Amplification',
      'Analog Conditioning & Digital Filtering',
      'PhysioNet Clinical Time-Series Preparation',
      'EDAN Multiparameter Monitor Ethernet Acquisition',
      'Heart Rate & SpO₂ Optical Biosensing (MAX30102)',
    ],
    pendingNote: '[PENDING] Additional biosignal modalities (e.g., ECG/EEG coursework labs) awaiting verification.',
  },
  {
    id: 'embedded-systems',
    title: 'Embedded Systems & Medical Prototyping',
    pillarTag: 'STM32 · RASPBERRY PI · ARDUINO',
    verifiedItems: [
      'STM32F429I-DISC1 (STM32CubeMX, STM32CubeIDE, Embedded C)',
      'USB Human Interface Device (HID)',
      'Raspberry Pi 5 & Raspberry Pi Camera',
      'NVIDIA Jetson Nano (Edge Medical AI Target)',
      'Arduino UNO & Embedded C/C++',
      'I²C, UART, Bluetooth HC-05, HC-SR04 Ultrasonic, ADXL345 Accelerometer',
    ],
    pendingNote: '[PENDING] PCB design / CAD tools (e.g., KiCad, SolidWorks) awaiting verification.',
  },
  {
    id: 'software-clinical',
    title: 'Scientific Computing, Apps & Clinical Engineering',
    pillarTag: 'MATLAB · WEB · CLINICAL TOOLS',
    verifiedItems: [
      'MATLAB & MATLAB App Designer',
      'NumPy, Matplotlib, Pillow (PIL), Tkinter',
      'Streamlit',
      'HTML5, CSS3, JavaScript',
      'Hospital Preventive Maintenance Workflows & Risk Heuristics',
      'Git & GitHub Documentation',
    ],
    pendingNote: '[PENDING] Clinical regulatory standards (ISO 13485 / IEC 62304) and additional certifications awaiting verification.',
  },
];

export const ABIR_VERIFIED_PROJECTS: readonly VerifiedProjectItem[] = [
  {
    id: 'sepsis-defender',
    repoName: 'Sepsis-early-detection',
    title: 'SepsisDefender — Early Sepsis Detection',
    subtitle: 'ICU clinical monitoring prototype combining EDAN patient-monitor Ethernet acquisition with XGBoost risk estimation',
    category: 'ai-ml',
    domainTags: ['AI / ML', 'ICU Clinical Data', 'Signal Acquisition'],
    featured: true,
    period: 'June–July 2026',
    collaboration: 'Hospital Summer Internship · Abir Ounifi (MICU, M’hamed Bourguiba Regional Hospital, Kef)',
    artifactStatus: 'Source Code',
    artifactNote: 'Full Python codebase (7 modules, ~80 KB) + verified hardware setup photo in repository.',
    repoUrl: 'https://github.com/abirounifi/Sepsis-early-detection',
    imageUrl: 'https://raw.githubusercontent.com/abirounifi/Sepsis-early-detection/main/image/mywork.png',
    imageCaption: 'Physical Ethernet connection between the EDAN multiparameter patient monitor and SepsisDefender.',
    overview:
      'Developed during a summer biomedical engineering internship in the Medical Intensive Care Unit of M’hamed Bourguiba Regional Hospital (Kef, Tunisia). SepsisDefender acquires physiological measurements from an EDAN multiparameter monitor over Ethernet, prepares clinical time-series features, and runs an XGBoost classifier trained on the PhysioNet/Computing in Cardiology Challenge 2019 dataset to display live parameters and early sepsis risk alerts.',
    objectives: [
      'Acquire physiological parameters from an EDAN multiparameter patient monitor over Ethernet.',
      'Preprocess clinical time-series records for supervised sepsis risk estimation.',
      'Train and evaluate an XGBoost classifier on PhysioNet/CinC Challenge 2019 data.',
      'Display patient measurements, estimated risk, and early warnings in a monitoring interface.',
    ],
    architecture: [
      'Ethernet acquisition script (`get-data-from-edan.py`) interfacing with the EDAN patient monitor.',
      'Dataset preparation and splitting pipeline (`prepare_data.py`, `split_dataset.py`).',
      'XGBoost training and evaluation modules (`XGboost_model.py`, `model_test.py`, `septic_choc.py`).',
      'Monitoring and alert interface (`SepsisDefender.py`).',
    ],
    technologies: ['Python', 'XGBoost', 'PhysioNet 2019 Dataset', 'EDAN Patient Monitor', 'Ethernet Communication'],
    verifiedResults: [
      'Decision threshold evaluated at 0.3854.',
      'Detected 96.1% of septic patients in evaluation (strong early-detection sensitivity).',
      'Reported a 69.1% false-alarm rate per patient, transparently identifying threshold and local-data optimization needs.',
    ],
    limitations:
      'Missing values and varying measurement frequencies in the training dataset, high false-alarm rate (69.1%), and need for validation on local hospital cohorts.',
    disclaimer: 'Educational and research prototype — not a certified medical device and not for clinical diagnosis.',
  },
  {
    id: 'smart-glass-rpi5',
    repoName: 'Smart-Glass-for-Blind-People-bas-sur-Raspberry-Pi-5',
    title: 'AI Smart Glasses for Visually Impaired Mobility',
    subtitle: 'Raspberry Pi 5 assistive wearable combining YOLOv11 object detection, ultrasonic ranging, fall detection, and audio feedback',
    category: 'embedded-systems',
    domainTags: ['Embedded AI', 'Computer Vision', 'Assistive Tech'],
    featured: true,
    period: '2025–2026',
    collaboration: 'Biomedical Engineering Project · Abir Ounifi (INTeK, Université de Jendouba)',
    artifactStatus: 'Prototype & Report',
    artifactNote: 'Detailed technical documentation + physical hardware prototype photo (source code not yet uploaded to repository).',
    repoUrl: 'https://github.com/abirounifi/Smart-Glass-for-Blind-People-bas-sur-Raspberry-Pi-5',
    imageUrl:
      'https://raw.githubusercontent.com/abirounifi/Smart-Glass-for-Blind-People-bas-sur-Raspberry-Pi-5/main/image/prototype.jpeg',
    imageCaption: 'Physical prototype of the Raspberry Pi 5 Smart Glass assistive mobility system.',
    overview:
      'An embedded AI biomedical assistive prototype built around a Raspberry Pi 5 to support visually impaired mobility and safety. It fuses real-time YOLOv11 computer vision from a Raspberry Pi Camera, HC-SR04 ultrasonic obstacle distance measurement, and ADXL345 accelerometer fall detection, communicating hazards via wireless earbuds.',
    objectives: [
      'Detect and identify surrounding objects in real time using YOLOv11 on Raspberry Pi 5.',
      'Measure nearby obstacle distances via an HC-SR04 ultrasonic sensor.',
      'Monitor motion for potential falls using an ADXL345 accelerometer.',
      'Deliver accessible audio alerts through wireless earbuds and explore emergency fall notifications.',
    ],
    architecture: [
      'Image acquisition via Raspberry Pi Camera feeding YOLOv11 + OpenCV inference.',
      'Parallel HC-SR04 ultrasonic obstacle ranging and ADXL345 fall-event sensing.',
      'Wireless earbud audio feedback module communicating detected objects and hazards.',
    ],
    technologies: ['Raspberry Pi 5', 'Python', 'YOLOv11', 'OpenCV', 'HC-SR04 Ultrasonic', 'ADXL345 Accelerometer', 'Wireless Audio'],
    verifiedResults: [
      'Object detection throughput: approximately 22 FPS.',
      'Obstacle detection accuracy: 92% below 1 meter and 88% at 2 meters.',
      'Detection latency: ~0.45 s below 1 meter and ~0.70 s at 2 meters.',
      'Fall alert response time: approximately 5 seconds during prototype testing.',
    ],
    limitations:
      'Requires broader testing across varied lighting and complex environments, reduced false fall triggers, and portability/power optimization.',
    disclaimer: 'Educational biomedical engineering prototype — not a certified medical device or replacement for established mobility aids.',
  },
  {
    id: 'eye-mouse-eog',
    repoName: 'Eye-Movement-Based-Mouse-Control-System',
    title: 'Eye-Movement Mouse Control (EOG + Vision)',
    subtitle: 'Dual-modality assistive HCI exploring STM32/AD620AN Electrooculography acquisition and MediaPipe FaceMesh gaze tracking',
    category: 'signal-processing',
    domainTags: ['Biomedical Signals', 'STM32 Embedded', 'Assistive HCI'],
    featured: true,
    period: '2025–2026',
    collaboration: 'Semester Project 4 (PS4) · INTeK · Supervised by Dr. Radhia Garraoui & Dr. Ben Khalifa Anouar',
    artifactStatus: 'Report & Documentation',
    artifactNote: 'Detailed technical README + complete academic report PDF (`rapport-PS4-pfa.pdf`, 7.9 MB). README notes source code is not uploaded.',
    repoUrl: 'https://github.com/abirounifi/Eye-Movement-Based-Mouse-Control-System',
    overview:
      'Hands-free assistive human-computer interaction project investigating two complementary paradigms for eye-controlled cursor movement: physiological Electrooculography (EOG) acquisition/conditioning on STM32 hardware, and an RGB camera computer-vision fallback using MediaPipe FaceMesh iris landmarks.',
    objectives: [
      'Acquire EOG bio-potentials using Ag/AgCl electrodes placed around the eyes.',
      'Amplify and filter weak EOG signals with an AD620AN instrumentation amplifier and analog conditioning stage.',
      'Digitize and process signals on an STM32F429I-DISC1 microcontroller for USB HID cursor control.',
      'Evaluate RGB camera gaze tracking via MediaPipe FaceMesh as a low-noise alternative.',
    ],
    architecture: [
      'Analog front-end: Ag/AgCl electrodes → AD620AN instrumentation amplifier → analog filtering.',
      'Embedded processing target: STM32F429I-DISC1 (STM32CubeMX, STM32CubeIDE, Embedded C, USB HID).',
      'Computer-vision branch: Python + MediaPipe FaceMesh tracking facial and iris landmarks for real-time cursor movement.',
    ],
    technologies: ['EOG Biosignals', 'STM32F429I-DISC1', 'AD620AN', 'STM32CubeMX / CubeIDE', 'Embedded C', 'USB HID', 'Python', 'MediaPipe FaceMesh'],
    verifiedResults: [
      'Camera-based MediaPipe FaceMesh pipeline demonstrated functional real-time cursor control across primary gaze directions.',
      'EOG experiments documented practical biosignal noise and baseline stability challenges in analog acquisition.',
    ],
    limitations: 'Noise sensitivity affected EOG stability; source code is not currently published in the repository.',
    disclaimer: 'Academic assistive technology research project (INTeK PS4, 2025–2026).',
  },
  {
    id: 'carotid-ultrasound',
    repoName: 'Carotid-Ultrasound-Image-Processing',
    title: 'Carotid Ultrasound Image Processing',
    subtitle: 'Python speckle-denoising benchmark (Gaussian vs. Median) with PSNR/SSIM/CNR evaluation and stenosis contour exploration',
    category: 'medical-imaging',
    domainTags: ['Medical Imaging', 'Python GUI', 'Ultrasound'],
    featured: true,
    period: '2026',
    collaboration: 'Biomedical Engineering Project · Abir Ounifi',
    artifactStatus: 'Source Code',
    artifactNote: 'Python source directory (`src/`) + README with quantitative image quality benchmarks.',
    repoUrl: 'https://github.com/abirounifi/Carotid-Ultrasound-Image-Processing',
    overview:
      'Digital image processing application designed to enhance carotid artery visualization in ultrasound imaging. Provides an interactive Tkinter GUI to load ultrasound scans, apply and benchmark Gaussian vs. median denoising filters using standard image quality metrics, and explore contour-based carotid stenosis detection.',
    objectives: [
      'Reduce speckle and noise in carotid artery ultrasound scans.',
      'Quantitatively compare Gaussian and median filtering using PSNR, SSIM, and CNR.',
      'Provide an interactive GUI to load images, apply filters, and inspect contour-based stenosis cues.',
    ],
    architecture: [
      'Image loading & preprocessing pipeline in Python (`OpenCV`, `NumPy`, `Pillow`).',
      'Filter comparison and metric computation (`scikit-image`, `Matplotlib`).',
      'Interactive desktop visualization interface (`Tkinter`) with preliminary contour-based stenosis module.',
    ],
    technologies: ['Python', 'OpenCV', 'NumPy', 'scikit-image', 'Matplotlib', 'Pillow (PIL)', 'Tkinter'],
    verifiedResults: [
      'Gaussian filter achieved PSNR 36.46 dB and SSIM 0.9615 on the reported test scan.',
      'Median filter achieved PSNR 34.64 dB and SSIM 0.9323 on the same test scan.',
      'Both filters obtained a Contrast-to-Noise Ratio (CNR) of 1.94.',
    ],
    limitations: 'Contour-based stenosis detection is preliminary and requires broader clinical validation.',
    disclaimer: 'Academic medical imaging project — not intended for clinical diagnosis.',
  },
  {
    id: 'heartnova-arduino',
    repoName: 'Heart-Rate-Monitoring-and-Anomaly-Detection-System',
    title: 'HeartNova — Heart Rate & SpO₂ Monitor',
    subtitle: 'Arduino UNO + MAX30102 optical vital-signs prototype with I²C LCD display, HC-05 Bluetooth telemetry, and anomaly alerts',
    category: 'embedded-systems',
    domainTags: ['Embedded Instrumentation', 'Optical Biosensing', 'Bluetooth'],
    featured: true,
    period: '2024–2025',
    collaboration: 'PS2 Team Project (INTeK) · Abir Ounifi, Sirine Melki, Farah Maghraoui, Emna Louati · Sup.: Dr. Hiba Helali',
    artifactStatus: 'Prototype & Report',
    artifactNote: 'Detailed README + physical prototype photo (`prototype.png`) + PS2 academic report (`rapport_PS2.pdf`).',
    repoUrl: 'https://github.com/abirounifi/Heart-Rate-Monitoring-and-Anomaly-Detection-System',
    imageUrl:
      'https://raw.githubusercontent.com/abirounifi/Heart-Rate-Monitoring-and-Anomaly-Detection-System/main/prototype.png',
    imageCaption: 'Physical HeartNova embedded prototype (Arduino UNO, MAX30102, I²C LCD, HC-05 Bluetooth, LED & buzzer).',
    overview:
      'Collaborative second-semester biomedical engineering hardware prototype for real-time heart rate (BPM) and blood oxygen saturation (SpO₂) monitoring using an Arduino UNO and MAX30102 optical sensor, displaying live values locally on a 16×2 I²C LCD, transmitting wirelessly over Bluetooth HC-05, and triggering visual/audible alerts on abnormal thresholds.',
    objectives: [
      'Measure real-time heart rate (BPM) and SpO₂ via a MAX30102 optical sensor.',
      'Display live measurements on a 16×2 I²C LCD and stream data wirelessly via HC-05 Bluetooth.',
      'Trigger immediate red LED and active buzzer alerts when readings fall outside thresholds.',
    ],
    architecture: [
      'Optical PPG acquisition (MAX30102 over I²C) processed in Embedded C/C++ on Arduino UNO.',
      'Threshold-based anomaly detection driving local LED/buzzer alarms and LCD status readout.',
      'UART serial wireless link via HC-05 Bluetooth module.',
    ],
    technologies: ['Arduino UNO', 'Embedded C/C++', 'MAX30102 Sensor', 'I²C 16×2 LCD', 'Bluetooth HC-05', 'UART'],
    verifiedResults: [
      'Integrated physical prototype demonstrating live HR/SpO₂ readout, wireless Bluetooth transmission, and visual/audible anomaly alerting.',
    ],
    limitations: 'Educational threshold-based hardware prototype; requires clinical calibration for medical accuracy.',
    disclaimer: 'Intended for educational and experimental purposes — not a certified medical device.',
  },
  {
    id: 'mediagent-llm',
    repoName: 'MediAgent',
    title: 'MediAgent — Multi-Agent Biomedical Assistant',
    subtitle: 'Three-agent LLM workflow coordinating symptom analysis, medical knowledge retrieval, and structured health guidance',
    category: 'ai-ml',
    domainTags: ['Biomedical AI', 'Multi-Agent LLM', 'Python'],
    featured: true,
    period: '2026',
    collaboration: 'Biomedical AI Project · Abir Ounifi',
    artifactStatus: 'Source Code',
    artifactNote: 'Python application source (`mediagent/`) + technical README.',
    repoUrl: 'https://github.com/abirounifi/MediAgent',
    overview:
      'Multi-agent biomedical assistant built with Python, Streamlit, LangChain, and Groq API (LLaMA 3.3). Orchestrates three specialized agents—symptom analysis, medical information retrieval, and recommendation synthesis—to turn user-reported symptoms into structured health guidance.',
    objectives: [
      'Decompose symptom intake into specialized collaborating AI agents.',
      'Combine symptom parsing, medical knowledge retrieval, and structured health guidance.',
      'Provide a clean interactive web interface using Streamlit.',
    ],
    architecture: [
      'Agent 1: Symptom analysis agent parsing user-described symptoms.',
      'Agent 2: Medical knowledge retrieval agent surfacing relevant reference context.',
      'Agent 3: Recommendation agent generating structured health guidance via LangChain + Groq LLaMA 3.3.',
    ],
    technologies: ['Python 3.11', 'Streamlit', 'LangChain', 'Groq API (LLaMA 3.3)', 'python-dotenv'],
    verifiedResults: [
      'Functional 3-agent orchestration pipeline and interactive Streamlit interface.',
    ],
    limitations: 'Educational multi-agent prototype dependent on external Groq LLM API configuration.',
    disclaimer: 'Educational project — does not replace professional medical advice, diagnosis, or treatment.',
  },
  {
    id: 'medimaint-web',
    repoName: 'MediMaint',
    title: 'MediMaint — Hospital Equipment Maintenance App',
    subtitle: 'Preventive maintenance management web app with department tracking, scheduling alerts, and rule-based failure-risk scoring',
    category: 'clinical-web',
    domainTags: ['Clinical Engineering', 'Preventive Maintenance', 'Web App'],
    featured: false,
    period: '2026',
    collaboration: 'Clinical Engineering Web Project · Abir Ounifi',
    artifactStatus: 'Source Code',
    artifactNote: 'Complete front-end web codebase (`HTML5`, `CSS3`, `JavaScript`, ~74 KB) + structured README.',
    repoUrl: 'https://github.com/abirounifi/MediMaint',
    overview:
      'Web application supporting hospital biomedical engineering teams in organizing preventive maintenance schedules, monitoring medical devices across six clinical departments (Cardiology, ER, ICU, Radiology, Pediatrics, Operating Room), surfacing overdue alerts, and scoring failure risk via rule-based heuristics.',
    objectives: [
      'Track hospital equipment status and maintenance history across clinical departments.',
      'Automatically compute upcoming maintenance dates and alert staff to critical deadlines.',
      'Estimate equipment failure risk using transparent rule-based scoring on recorded faults.',
    ],
    architecture: [
      'Multi-page browser architecture (`index.html`, `equipements.html`, `alertes.html`, `fiche.html`).',
      'Simulated clinical inventory store (`data.js`) covering ECGs, ventilators, monitors, defibrillators, ultrasound, pumps, and incubators.',
      'Maintenance scheduling and rule-based risk engine (`prediction.js`).',
    ],
    technologies: ['HTML5', 'CSS3', 'JavaScript', 'Rule-Based Risk Scoring', 'Clinical Inventory Workflows'],
    verifiedResults: [
      'Self-contained zero-backend prototype supporting dashboard views, equipment detail sheets, maintenance alerts, and department filtering.',
    ],
    limitations: 'Uses simulated equipment records and rule-based heuristics rather than a live hospital database or validated ML model.',
    disclaimer: 'Educational biomedical engineering prototype — not a certified hospital maintenance safety system.',
  },
  {
    id: 'diabetes-matlab-svm',
    repoName: 'Diabetes-Prediction-Application-with-MATLAB',
    title: 'Diabetes Prediction App (MATLAB + SVM)',
    subtitle: 'Interactive MATLAB App Designer desktop interface powered by an SVM binary classifier on Pima Indians Diabetes data',
    category: 'ai-ml',
    domainTags: ['Medical ML', 'MATLAB', 'SVM'],
    featured: false,
    period: '2024–2025',
    collaboration: 'PS1 Team Project (INTeK) · Abir Ounifi, Afef Habbachi, Nada Bouali · Sup.: Dr. Ahmed Chefi & Dr. Zeineb Chebbi',
    artifactStatus: 'Report & Documentation',
    artifactNote: 'Detailed README + academic project report PDF (`rapport_PS1.pdf`).',
    repoUrl: 'https://github.com/abirounifi/Diabetes-Prediction-Application-with-MATLAB',
    overview:
      'First-semester biomedical engineering academic team project developing an interactive MATLAB App Designer interface that accepts 8 clinical and demographic features (pregnancies, glucose, blood pressure, skin thickness, insulin, BMI, Diabetes Pedigree Function, age) and runs a Support Vector Machine (SVM) trained on the Pima Indians Diabetes dataset.',
    objectives: [
      'Explore and visualize clinical diabetes risk parameters.',
      'Train a supervised SVM classifier for diabetic vs. non-diabetic prediction.',
      'Integrate the trained model into an accessible MATLAB App Designer GUI.',
    ],
    architecture: [
      'Dataset ingestion & feature preprocessing in MATLAB on the 8-feature Pima Indians Diabetes dataset.',
      'Supervised SVM binary classification model integrated into MATLAB App Designer UI.',
    ],
    technologies: ['MATLAB', 'MATLAB App Designer', 'Support Vector Machine (SVM)', 'Pima Indians Diabetes Dataset'],
    verifiedResults: [
      'Delivered an interactive MATLAB GUI application evaluating patient parameters through the trained SVM classifier.',
    ],
    limitations: 'Academic prototype; README notes further multi-metric evaluation and population diversity expansion as future work.',
    disclaimer: 'Educational and research prototype — predictions are not a medical diagnosis.',
  },
  {
    id: 'suture-ai',
    repoName: 'SutureAI-Wound-Detection-and-Planning',
    title: 'SutureAI — Wound Detection & Suture Planning',
    subtitle: 'Deep learning benchmark comparing 7 architectures for automatic wound detection and suture-point calculation (synthetic demo)',
    category: 'medical-imaging',
    domainTags: ['Medical Imaging', 'Deep Learning', 'Surgical AI'],
    featured: false,
    period: 'Dec 2026',
    collaboration: 'Deep Learning Demonstration · Abir Ounifi',
    artifactStatus: 'README Summary',
    artifactNote: 'Public repository currently contains a concise README summary only; implementation code is not yet uploaded.',
    repoUrl: 'https://github.com/abirounifi/SutureAI-Wound-Detection-and-Planning',
    overview:
      'Demonstration project exploring automatic wound detection and suture-point calculation with deep learning, comparing 7 model architectures (including Encoder-Decoder, CNN, GRU, LSTM, and Transformer variants) on synthetic data.',
    objectives: [
      'Automatically detect wound boundaries and compute candidate suture placement points.',
      'Benchmark 7 deep learning architectures on synthetic demonstration data.',
    ],
    architecture: [
      'Comparative deep learning study across Encoder-Decoder, CNN, GRU, LSTM, and Transformer architectures (synthetic demo dataset).',
    ],
    technologies: ['Deep Learning', 'Encoder-Decoder', 'CNN', 'GRU / LSTM', 'Transformer'],
    verifiedResults: [
      'Repository README reports a best F1 score of 83.2% across 7 compared models on synthetic demonstration data.',
    ],
    limitations: 'Trained/evaluated on synthetic demonstration data; source code and detailed evaluation notebooks are not yet published in this repository.',
    disclaimer: 'Synthetic demonstration summary — not validated for clinical surgical use.',
  },
  {
    id: 'surgical-jetson',
    repoName: 'Surgical-Instrument-Segmentation-with-Jetson-Nano',
    title: 'Surgical Instrument Segmentation (Jetson Nano)',
    subtitle: 'Lightweight deep learning segmentation of surgical instruments in endoscopic images targeting NVIDIA Jetson Nano',
    category: 'medical-imaging',
    domainTags: ['Medical Imaging', 'Edge AI', 'Jetson Nano'],
    featured: false,
    period: 'Dec 2026',
    collaboration: 'Edge Medical AI Exploration · Abir Ounifi',
    artifactStatus: 'README Summary',
    artifactNote: 'Public repository currently contains a brief README overview only; source code and metrics are not yet uploaded.',
    repoUrl: 'https://github.com/abirounifi/Surgical-Instrument-Segmentation-with-Jetson-Nano',
    overview:
      'Edge medical imaging project focusing on lightweight deep-learning neural networks for segmenting surgical instruments in endoscopic imagery targeting NVIDIA Jetson Nano embedded hardware.',
    objectives: [
      'Segment surgical instruments in endoscopic imagery using lightweight neural architectures.',
      'Target embedded inference constraints on NVIDIA Jetson Nano.',
    ],
    architecture: [
      'Lightweight endoscopic segmentation neural network targeting NVIDIA Jetson Nano deployment.',
    ],
    technologies: ['Deep Learning', 'Endoscopic Image Segmentation', 'Lightweight Neural Networks', 'NVIDIA Jetson Nano'],
    verifiedResults: [
      '[PENDING] Detailed quantitative metrics and implementation source code have not yet been uploaded to this repository.',
    ],
    limitations: 'Currently published as a concise concept/overview README without uploaded model weights or benchmark code.',
    disclaimer: 'Research/educational edge-AI concept summary.',
  },
];

export const ABIR_VERIFIED_EXPERIENCE: readonly VerifiedExperienceEntry[] = [
  {
    id: 'micu-internship-2026',
    verified: true,
    role: 'Summer Biomedical Engineering Intern',
    organization: 'Medical Intensive Care Unit (MICU) — M’hamed Bourguiba Regional Hospital',
    location: 'Kef, Tunisia',
    period: 'June–July 2026',
    summary:
      'Designed and prototyped SepsisDefender inside a hospital intensive care setting, bridging clinical bedside hardware communication with machine learning risk estimation.',
    highlights: [
      'Implemented Ethernet physiological parameter acquisition from an EDAN multiparameter patient monitor.',
      'Prepared clinical time-series inputs and trained an XGBoost sepsis early-risk model on the PhysioNet/CinC Challenge 2019 dataset.',
      'Built the Python SepsisDefender visualization and early-warning prototype (96.1% sensitivity at threshold 0.3854; documented 69.1% false-alarm rate and clinical validation requirements).',
    ],
    linkedProjectId: 'sepsis-defender',
  },
  {
    id: 'exp-pending-slot',
    verified: false,
    role: '[PENDING] Additional Laboratory, Clinical, or Engineering Experience',
    organization: '[PENDING] Organization / Laboratory Name',
    location: '[PENDING] Location',
    period: '[PENDING] Dates',
    summary:
      'Reserved slot for any additional verified clinical internships, research lab attachments, or biomedical engineering roles Abir wishes to add.',
    highlights: [
      '[PENDING] Verified responsibilities, instrumentation, and measurable engineering outcomes.',
    ],
  },
];

export const ABIR_ACHIEVEMENTS_SLOTS = [
  {
    id: 'ach-pending-1',
    verified: false,
    category: 'Certifications & Technical Training',
    title: '[PENDING] Verified Certifications & Specialized Courses',
    issuer: '[PENDING] Issuing Organization',
    period: '[PENDING] Year',
    note: 'No certifications or awards are currently listed on Abir’s public GitHub profile. Verified certificates (AI/ML, medical imaging, embedded systems, or clinical engineering) will appear here once supplied.',
  },
  {
    id: 'ach-pending-2',
    verified: false,
    category: 'Academic Honors & Distinctions',
    title: '[PENDING] Honors, Competitions & Publications',
    issuer: '[PENDING] Institution / Conference',
    period: '[PENDING] Year',
    note: 'Reserved strictly for verified academic distinctions, biomedical competitions, posters, or scientific publications.',
  },
] as const;
