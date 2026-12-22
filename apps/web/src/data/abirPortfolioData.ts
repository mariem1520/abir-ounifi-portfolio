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
  artifactStatus:
    | 'Source Code'
    | 'Poster & Benchmarks'
    | 'Prototype & Report'
    | 'Architecture & Report'
    | 'Report & Documentation';
  artifactNote: string;
  repoUrl: string;
  imageUrl?: string;
  imageCaption?: string;
  imageFit?: 'cover' | 'contain';
  gallery?: readonly { url: string; caption: string }[];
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
}

export interface VerifiedExperienceEntry {
  id: string;
  role: string;
  organization: string;
  location: string;
  period: string;
  badge: string;
  summary: string;
  highlights: readonly string[];
  linkedProjectId?: string;
}

export interface VerifiedCertificationItem {
  id: string;
  title: string;
  issuer: string;
  period: string;
  category: 'Medical Imaging' | 'AI & Data Science' | 'Regulatory & Clinical' | 'IoT & Software';
  credentialNote?: string;
}

export interface VerifiedClubItem {
  name: string;
  role: string;
  period: string;
}

export interface VerifiedActivityGroup {
  title: string;
  items: readonly string[];
}

export const PORTFOLIO_NAV_ITEMS: readonly PortfolioNavMeta[] = [
  { id: 'home', index: '01', label: 'Home / Hero', shortLabel: 'Home', tagline: 'Overview & P4 Neural Aura AI' },
  { id: 'about', index: '02', label: 'About', shortLabel: 'About', tagline: 'Biomedical profile, languages & PFE goal' },
  { id: 'education', index: '03', label: 'Education', shortLabel: 'Education', tagline: 'INTeK · National Engineering Degree' },
  { id: 'skills', index: '04', label: 'Technical Skills', shortLabel: 'Skills', tagline: 'Imaging, AI/ML, signals & embedded' },
  { id: 'projects', index: '05', label: 'Projects', shortLabel: 'Projects', tagline: '10 verified biomedical repositories' },
  { id: 'experience', index: '06', label: 'Experience', shortLabel: 'Experience', tagline: 'MICU & hospital clinical internships' },
  { id: 'achievements', index: '07', label: 'Achievements & Certifications', shortLabel: 'Achievements', tagline: '11 certifications, conferences & clubs' },
  { id: 'contact', index: '08', label: 'Contact', shortLabel: 'Contact', tagline: 'Email, CV PDF, GitHub & LinkedIn' },
] as const;

export const ABIR_VERIFIED_PROFILE = {
  fullName: 'Abir Ounifi',
  firstName: 'Abir',
  pronouns: 'she/her',
  headline: 'Final-Year Biomedical Engineering Student',
  subHeadline:
    'Biomedical Instrumentation · Medical Equipment · Embedded Systems · Medical Image Processing · Computer Vision',
  focusSummary: 'Medical AI · Computer Vision · Biomedical Signals · Embedded Systems',
  institution: 'National Institute of Technologies and Sciences of El Kef (INTeK)',
  university: 'University of Jendouba',
  degreeTitle: 'National Engineering Degree in Biomedical Engineering',
  educationPeriod: 'Sept. 2022 – Present',
  location: 'Le Kef, Tunisia',
  bio:
    'Final-year Biomedical Engineering student at the National Institute of Technologies and Sciences of El Kef (INTeK), University of Jendouba. Developed hands-on skills across biomedical instrumentation, medical equipment, physiological signal acquisition and processing, medical imaging, embedded systems, and applied medical AI.',
  internshipObjective:
    'Seeking a six-month Final Year Project (PFE) internship starting in February 2027 to contribute to research laboratories, biomedical engineering teams, and healthcare technology organizations.',
  availabilityWindow: '6-month PFE internship · Starting February 2027',
  email: 'ounifi.abir@intek.u-jendouba.tn',
  phone: '+216 92 825 280',
  phoneHref: 'tel:+21692825280',
  githubUrl: 'https://github.com/abirounifi',
  githubHandle: '@abirounifi',
  publicRepoCount: 10,
  // Resolved directly via Abir's supplied CV PDF embedded URI + GitHub profile + Dec 21 GitHub profile README
  linkedinUrl: 'https://www.linkedin.com/in/ounifi-abir-403a44253',
  linkedinDisplay: '/in/ounifi-abir-403a44253',
  cvUrl: '/cv/Abir-Ounifi-CV.pdf',
  cvFileName: 'Abir-Ounifi-CV.pdf',
  languages: [
    { name: 'Arabic', level: 'Native' },
    { name: 'French', level: 'Good proficiency' },
    { name: 'English', level: 'B2' },
  ] as const,
  personalSkills: ['Leadership', 'Teamwork', 'Stress management', 'Time management'] as const,
} as const;

export const ABIR_SKILL_GROUPS: readonly VerifiedSkillGroup[] = [
  {
    id: 'medical-imaging-cv',
    title: 'Medical Imaging & Computer Vision',
    pillarTag: 'SEGMENTATION · ENHANCEMENT · CV',
    verifiedItems: [
      'Medical image preprocessing & enhancement',
      'Image filtering & speckle denoising',
      'Semantic segmentation',
      'Image quality assessment (PSNR, SSIM, CNR)',
      'OpenCV',
      'NumPy',
      'Matplotlib',
      'scikit-image',
      'YOLOv11',
      'MediaPipe FaceMesh',
    ],
  },
  {
    id: 'dl-ml',
    title: 'Deep Learning & Machine Learning',
    pillarTag: 'PYTORCH · XGBOOST · ARCHITECTURES',
    verifiedItems: [
      'PyTorch & Torchvision',
      'CNN, Encoder-Decoder, Transformer, LWANet & DeepLabV3+',
      'Model training, fine-tuning & temporal consistency',
      'Performance evaluation (Dice, mIoU, F1, Sensitivity)',
      'Scikit-learn',
      'XGBoost',
      'Support Vector Machines (SVM)',
      'Fuzzy logic & genetic algorithms',
      'LangChain & Groq API (LLaMA 3.3)',
    ],
  },
  {
    id: 'signal-processing',
    title: 'Biomedical Signal Processing & Clinical Data',
    pillarTag: 'EOG · PPG · ICU TELEMETRY',
    verifiedItems: [
      'Signal filtering & preprocessing',
      'Noise reduction & feature extraction',
      'Statistical analysis',
      'EOG acquisition (Ag/AgCl, AD620AN, AD8232)',
      'Optical HR & SpO₂ biosensing (MAX30102)',
      'PhysioNet 2019 clinical time-series',
      'EDAN multiparameter monitor Ethernet acquisition',
    ],
  },
  {
    id: 'embedded-systems',
    title: 'Embedded Systems & Medical Prototyping',
    pillarTag: 'STM32 · JETSON · RPI 5 · ARDUINO',
    verifiedItems: [
      'STM32 (STM32F429I-DISC1, CubeMX, CubeIDE, CubeMonitor, ADC/DMA, USB HID)',
      'NVIDIA Jetson Nano',
      'Raspberry Pi 5 & Pi Camera',
      'Arduino Uno / Uno R4',
      'I²C, UART, Bluetooth HC-05, HC-SR04 Ultrasonic, ADXL345',
      'IoT & Wireless Telemetry',
    ],
  },
  {
    id: 'programming-computing',
    title: 'Programming, Frameworks & Deployment',
    pillarTag: 'PYTHON · C/C++ · MATLAB · EDGE',
    verifiedItems: [
      'Python',
      'C / C++',
      'MATLAB & MATLAB App Designer',
      'JavaScript, HTML5, CSS3',
      'Streamlit',
      'Django',
      'SQLite',
      'Linux',
      'Git & GitHub',
      'ONNX',
      'TensorRT',
    ],
  },
  {
    id: 'simulation-automation-clinical',
    title: 'Simulation, Automation & Clinical Standards',
    pillarTag: 'CIRCUIT SIM · ISO 13485 / 14971',
    verifiedItems: [
      'Multisim',
      'ISIS (Proteus)',
      'PSIM',
      'ModelSim',
      'TIA Portal',
      'ISO 13485 & ISO 14971 (SkillMed Training)',
      'Hospital Preventive Maintenance & Hemodialysis Equipment Exposure',
    ],
  },
];

export const ABIR_VERIFIED_PROJECTS: readonly VerifiedProjectItem[] = [
  {
    id: 'sepsis-defender',
    repoName: 'Sepsis-early-detection',
    title: 'SepsisDefender — Early Sepsis Detection',
    subtitle:
      'ICU clinical monitoring prototype combining EDAN patient-monitor Ethernet acquisition with XGBoost early sepsis risk estimation',
    category: 'ai-ml',
    domainTags: ['AI / ML', 'ICU Clinical Data', 'Signal Acquisition'],
    featured: true,
    period: 'June–August 2026',
    collaboration:
      'MICU Hospital Internship · Abir Ounifi (M’hamed Bourguiba Regional Hospital, Le Kef)',
    artifactStatus: 'Source Code',
    artifactNote:
      'Full Python codebase (7 modules) + original EDAN Demo-mode hospital bench setup photograph mirrored locally. (CV lists internship as June–August 2026; GitHub README notes June–July 2026.)',
    repoUrl: 'https://github.com/abirounifi/Sepsis-early-detection',
    imageUrl: '/images/projects/sepsis-defender.jpg',
    imageCaption:
      'Original hospital MICU bench setup showing the EDAN multiparameter monitor (Demo mode) interfaced over Ethernet with the SepsisDefender interface.',
    imageFit: 'cover',
    overview:
      'Developed during a Biomedical Engineering internship in the Medical Intensive Care Unit of M’hamed Bourguiba Regional Hospital (Le Kef, Tunisia). SepsisDefender acquires physiological parameters from an EDAN multiparameter monitor via Ethernet, performs clinical time-series preprocessing and feature analysis, and runs an XGBoost classifier trained on the PhysioNet/CinC Challenge 2019 dataset with an interactive risk visualization interface.',
    objectives: [
      'Acquire real-time physiological measurements from an EDAN patient monitor over Ethernet communication.',
      'Preprocess clinical and physiological time-series records from PhysioNet 2019 for supervised risk estimation.',
      'Train and evaluate an XGBoost model for early sepsis warning.',
      'Provide an interactive visualization interface for live risk monitoring and alerting.',
    ],
    architecture: [
      'Ethernet patient-monitor acquisition (`get-data-from-edan.py`) interfacing with the EDAN multiparameter monitor.',
      'Clinical dataset preprocessing and splitting (`prepare_data.py`, `split_dataset.py`).',
      'XGBoost training and evaluation pipeline (`XGboost_model.py`, `model_test.py`, `septic_choc.py`).',
      'Interactive risk-monitoring dashboard (`SepsisDefender.py` / Streamlit workflow).',
    ],
    technologies: [
      'Python',
      'XGBoost',
      'Streamlit',
      'PhysioNet 2019 Dataset',
      'EDAN Patient Monitor',
      'Ethernet Communication',
    ],
    verifiedResults: [
      'Evaluated at decision threshold 0.3854 on PhysioNet 2019 validation records.',
      'Detected 96.1% of septic patients in evaluation (high early-warning sensitivity).',
      'Transparently reported a 69.1% false-alarm rate per patient, highlighting the need for threshold tuning and local clinical cohort validation.',
    ],
    limitations:
      'Missing values and varying measurement frequencies in training data, high false-alarm rate (69.1%), and requirement for prospective validation on local hospital cohorts.',
    disclaimer:
      'Educational and research prototype — not a certified medical device and not intended for clinical diagnosis.',
  },
  {
    id: 'surgical-jetson',
    repoName: 'Surgical-Instrument-Segmentation-with-Jetson-Nano',
    title: 'Surgical Instrument Segmentation (Jetson Nano)',
    subtitle:
      'Comparative study of lightweight deep learning segmentation architectures on EndoVis 2018 endoscopic video targeting NVIDIA Jetson Nano',
    category: 'medical-imaging',
    domainTags: ['Medical Imaging', 'Edge AI', 'PyTorch', 'Jetson Nano'],
    featured: true,
    period: '2026–2027 (GBM3)',
    collaboration:
      'GBM3 Semester Project (INTeK) · Abir Ounifi, Farah Zouari, Farah Maghraoui, Sirine Melki · Sup.: Dr. Anouar Ben Khalifa',
    artifactStatus: 'Poster & Benchmarks',
    artifactNote:
      'Includes the full English INTeK academic research poster (mirrored locally) and EndoVis 2018 experimental benchmark table; model training code is not yet uploaded to the public repo.',
    repoUrl: 'https://github.com/abirounifi/Surgical-Instrument-Segmentation-with-Jetson-Nano',
    imageUrl: '/images/projects/jetson-segmentation-poster.jpg',
    imageCaption:
      'Official INTeK GBM3 English research poster detailing the EndoVis 2018 surgical instrument segmentation benchmarks and Jetson Nano embedded pipeline.',
    imageFit: 'contain',
    overview:
      'Final-year (GBM3) biomedical engineering team study investigating lightweight semantic segmentation architectures for endoscopic surgical instruments on the EndoVis 2018 Robotic Scene Segmentation Challenge, emphasizing temporal mask consistency across consecutive video frames and deployment preparation for NVIDIA Jetson Nano.',
    objectives: [
      'Compare lightweight semantic segmentation architectures (LWANet, DeepLabV3+MobileNetV3, ShuffleNetV2–SegFormer–ConvGRU, and U-Net–ConvLSTM per CV & poster workflow).',
      'Prevent video data leakage via sequential dataset splitting alongside preprocessing and augmentation.',
      'Evaluate mask quality using Dice Score, mIoU, pixel accuracy, and inter-frame temporal stability.',
      'Design an embedded video inference pipeline targeting NVIDIA Jetson Nano.',
    ],
    architecture: [
      'Endoscopic video acquisition and frame preprocessing / augmentation on EndoVis 2018.',
      'Comparative PyTorch evaluation across LWANet (MobileNetV2 + attention blocks), DeepLabV3+MobileNetV3, ShuffleNetV2–SegFormer–ConvGRU, and U-Net–ConvLSTM.',
      '3-level temporal stabilization (ConvGRU propagation, clip temporal loss, EMA & optical-flow post-processing).',
      'Embedded video processing pipeline prepared for NVIDIA Jetson Nano (ONNX / TensorRT optimization target).',
    ],
    technologies: [
      'Python',
      'PyTorch',
      'OpenCV',
      'LWANet',
      'DeepLabV3+ / MobileNetV3',
      'ShuffleNetV2 / SegFormer / ConvGRU',
      'EndoVis 2018',
      'NVIDIA Jetson Nano',
    ],
    verifiedResults: [
      'LWANet achieved 95.12% Dice and 90.69% IoU / mIoU in reported project experiments.',
      'ShuffleNetV2 + SegFormer + ConvGRU achieved 85.72% Dice and 75.00% IoU / mIoU with temporal stabilization.',
      'DeepLabV3+ MobileNetV3 obtained 42.37% Dice and 35.44% IoU / mIoU in baseline comparison.',
    ],
    limitations:
      'README notes direct comparison across models requires identical evaluation conditions; full on-device Jetson Nano FPS/latency benchmarking remains ongoing work.',
    disclaimer: 'Academic biomedical computer-vision research project (INTeK GBM3, 2026–2027).',
  },
  {
    id: 'suture-ai',
    repoName: 'SutureAI-Wound-Detection-and-Planning',
    title: 'SutureAI — Wound Detection & Suture Planning',
    subtitle:
      'Seven-architecture PyTorch wound classification benchmark paired with skeletonization-based geometric suture entry/exit planning',
    category: 'medical-imaging',
    domainTags: ['Medical Imaging', 'PyTorch', 'Deep Learning'],
    featured: true,
    period: 'Dec 2026',
    collaboration: 'Biomedical AI Project · Abir Ounifi',
    artifactStatus: 'Source Code',
    artifactNote:
      'Complete 3.7 MB PyTorch / Google Colab Jupyter Notebook (`SutureAI_Wound_Detection.ipynb`), detailed README, and 7 experimental figures (dashboard, suture-planning comparison, and wound-detection output mirrored locally).',
    repoUrl: 'https://github.com/abirounifi/SutureAI-Wound-Detection-and-Planning',
    imageUrl: '/images/projects/suture-ai-dashboard.jpg',
    imageCaption:
      'SutureAI evaluation dashboard comparing 7 PyTorch deep learning architectures (Encoder-Decoder, CNN, LSTM, BiLSTM, GRU, BiGRU, Transformer) on synthetic wound data.',
    imageFit: 'cover',
    gallery: [
      {
        url: '/images/projects/suture-ai-planning.jpg',
        caption:
          'Ground-truth synthetic wounds (top) vs. predicted masks and geometric suture entry/exit points (bottom) across 4 test images (average IoU 0.46).',
      },
      {
        url: '/images/projects/suture-ai-detection.jpg',
        caption:
          'SutureAI web visualization showing detected wound contours (green), proposed entry points (blue), exit points (red), and coordinate connections (yellow).',
      },
    ],
    overview:
      'End-to-end PyTorch and OpenCV research prototype exploring automatic wound detection and geometric suture-point calculation using synthetic wound imagery. Implements and compares seven deep learning architectures (Encoder-Decoder, CNN, LSTM, BiLSTM, GRU, BiGRU, and Transformer) on a synthetically generated dataset (2,200 images split 1,500/300/400), followed by sliding-window mask reconstruction, skeletonization, and perpendicular entry/exit coordinate estimation.',
    objectives: [
      'Programmatically generate synthetic wound datasets (linear, curved, V-shaped, Y-shaped incisions) with illumination, texture, blur, noise, and 15% label-noise variations.',
      'Implement and compare seven PyTorch architectures (Encoder-Decoder, CNN, LSTM, BiLSTM, GRU, BiGRU, Transformer) on 32×32 skin/wound patches.',
      'Reconstruct full-image wound masks via sliding-window inference (stride 8 px, threshold 0.60) and extract central branches via skeletonization.',
      'Calculate geometric suture entry/exit points (28 px spacing) and display contours and coordinates in an interactive visualization interface.',
    ],
    architecture: [
      'Programmatic synthetic skin/wound generator with ground-truth binary masks (OpenCV, NumPy).',
      'Unified PyTorch training harness (AdamW, lr=0.001, early stopping, Cross-Entropy + reconstruction loss for Encoder-Decoder).',
      'Sliding-window detection map -> binary mask -> scikit-image skeletonization -> branch extraction -> perpendicular suture entry/exit point geometry.',
    ],
    technologies: [
      'Python',
      'PyTorch',
      'Google Colab',
      'OpenCV',
      'Scikit-learn',
      'scikit-image',
      'Pandas',
      'Matplotlib',
      'CUDA',
    ],
    verifiedResults: [
      'Author-reported best patch-level score among the 7 architectures (Encoder-Decoder on synthetic data; not independently validated): 83.2% F1 / 83.1% accuracy in the dashboard screenshot (83.10% F1, 82.99% accuracy, 82.13% precision, and 84.10% recall in the README table).',
      'Full-image sliding-window segmentation reported an average IoU of 0.46 (range 0.38–0.51) across 4 synthetic test images, producing 20–34 illustrative candidate suture points per image.',
    ],
    limitations:
      'Trained and evaluated strictly on synthetic wound images; all metrics (including the reported 83.2% / 83.10% F1-score) are author-reported project results and have NOT been independently or clinically validated. Boundary IoU (0.38–0.51) shows real-tissue validation and segmentation refinement are required.',
    disclaimer:
      'Educational research prototype on synthetic data — not independently validated, not a medical device, and must never guide real surgical procedures.',
  },
  {
    id: 'smart-glass-rpi5',
    repoName: 'Smart-Glass-for-Blind-People-bas-sur-Raspberry-Pi-5',
    title: 'AI Smart Glasses for Visually Impaired Mobility',
    subtitle:
      'Raspberry Pi 5 assistive wearable combining YOLOv11 vision, ultrasonic ranging, ADXL345 fall detection, Bluetooth audio, and WhatsApp/Twilio alerts',
    category: 'embedded-systems',
    domainTags: ['Embedded AI', 'Computer Vision', 'Assistive IoT'],
    featured: true,
    period: '2025–2026',
    collaboration: 'Biomedical Engineering Project · Abir Ounifi (INTeK, University of Jendouba)',
    artifactStatus: 'Architecture & Report',
    artifactNote:
      'Detailed technical documentation and hardware wiring/system architecture diagram mirrored locally (source code not yet uploaded to GitHub).',
    repoUrl: 'https://github.com/abirounifi/Smart-Glass-for-Blind-People-bas-sur-Raspberry-Pi-5',
    imageUrl: '/images/projects/smart-glass-architecture.jpg',
    imageCaption:
      'System wiring and hardware architecture diagram (Raspberry Pi 5, Camera Pi Module 2, HC-SR04 ultrasonic sensor, ADXL345 accelerometer, buzzer, power bank, and wireless earbuds).',
    imageFit: 'contain',
    overview:
      'Embedded AI assistive mobility prototype built around Raspberry Pi 5 to support visually impaired navigation and personal safety. Integrates real-time YOLOv11 object detection via Raspberry Pi Camera, HC-SR04 ultrasonic distance sensing, ADXL345 fall detection, Bluetooth earbud audio alerts, and WhatsApp/Twilio emergency fall notifications.',
    objectives: [
      'Run real-time object and obstacle detection using YOLOv11 and OpenCV on Raspberry Pi 5.',
      'Measure short-range obstacle distance via an HC-SR04 ultrasonic sensor.',
      'Detect sudden falls using an ADXL345 accelerometer and send WhatsApp/Twilio emergency alerts.',
      'Deliver clear real-time audio feedback through Bluetooth earbuds.',
    ],
    architecture: [
      'Camera Pi Module 2 -> Raspberry Pi 5 running YOLOv11 + OpenCV inference.',
      'GPIO sensor fusion: HC-SR04 ultrasonic ranging (1 kΩ / 2 kΩ divider) + I²C ADXL345 fall sensing + buzzer.',
      'Bluetooth wireless earbud audio guidance + WhatsApp/Twilio fall alert integration.',
    ],
    technologies: [
      'Raspberry Pi 5',
      'Python',
      'YOLOv11',
      'OpenCV',
      'HC-SR04 Ultrasonic',
      'ADXL345 Accelerometer',
      'Bluetooth Audio',
      'WhatsApp & Twilio API',
    ],
    verifiedResults: [
      'Object detection throughput: approximately 22 FPS.',
      'Obstacle detection accuracy: 92% below 1 meter and 88% at 2 meters.',
      'Detection latency: ~0.45 s below 1 meter and ~0.70 s at 2 meters.',
      'Fall alert response time: approximately 5 seconds during prototype testing.',
    ],
    limitations:
      'Requires broader validation across challenging lighting and complex outdoor scenes, false-fall suppression, and power/ergonomics optimization.',
    disclaimer:
      'Educational assistive engineering prototype — not a certified medical device or replacement for established mobility aids.',
  },
  {
    id: 'eye-mouse-eog',
    repoName: 'Eye-Movement-Based-Mouse-Control-System',
    title: 'Eye-Movement Mouse Control (EOG + Vision)',
    subtitle:
      'Dual-modality assistive HCI combining AD620AN/STM32F429I-DISC1 Electrooculography acquisition with MediaPipe FaceMesh gaze tracking',
    category: 'signal-processing',
    domainTags: ['Biomedical Signals', 'STM32 Embedded', 'Assistive HCI'],
    featured: true,
    period: '2025–2026 (PS4)',
    collaboration:
      'Semester Project 4 (PS4, INTeK) · Abir Ounifi, Mahrez Mighri, Balkiss Bahrini, Farah Zouari · Sup.: Dr. Radhia Garraoui & Dr. Anouar Ben Khalifa',
    artifactStatus: 'Report & Documentation',
    artifactNote:
      'Technical README + complete 40-page French/English-abstract academic report PDF (`rapport-PS4-pfa.pdf`, 7.9 MB). Source code is not uploaded in the repository.',
    repoUrl: 'https://github.com/abirounifi/Eye-Movement-Based-Mouse-Control-System',
    overview:
      'Hands-free assistive human-computer interaction project investigating two complementary eye-controlled cursor paradigms: physiological Electrooculography (EOG) acquisition and conditioning on STM32 hardware (12-bit ADC with circular DMA), and an RGB webcam computer-vision alternative using MediaPipe FaceMesh 478 facial/iris landmarks.',
    objectives: [
      'Acquire horizontal EOG bio-potentials (15–200 µV/°, 0–30 Hz) using Ag/AgCl surface electrodes.',
      'Condition signals with an AD620AN instrumentation amplifier (G≈500, CMRR >100 dB) and analog high/low-pass filtering.',
      'Digitize and process signals on STM32F429I-DISC1 (1 kHz 12-bit ADC + DMA, STM32CubeMX/CubeIDE/CubeMonitor, USB HID & UART).',
      'Implement a camera-based MediaPipe FaceMesh gaze tracker sending UART commands to STM32 for reliable real-time cursor control.',
    ],
    architecture: [
      'Analog EOG chain: Ag/AgCl electrodes -> AD620AN / AD8232 stage -> 0.05–30 Hz conditioning -> STM32 PA0 (ADC1_IN0).',
      'Embedded firmware: STM32F429I-DISC1 (Embedded C, circular DMA, threshold saccade detection, USB HID / UART 115200 baud).',
      'Vision fallback: Python + MediaPipe FaceMesh iris ratios (landmarks 468 & 473) with 8-frame moving-average smoothing.',
    ],
    technologies: [
      'EOG Biosignals',
      'STM32F429I-DISC1',
      'AD620AN & AD8232',
      'STM32CubeMX / CubeIDE / CubeMonitor',
      'Embedded C (ADC/DMA/UART/USB HID)',
      'Python',
      'MediaPipe FaceMesh',
    ],
    verifiedResults: [
      'Verified live EOG saccade peaks on STM32CubeMonitor while transparently documenting analog AD8232 high-pass noise limiting standalone EOG classification.',
      'MediaPipe FaceMesh RGB camera pipeline achieved functional real-time cursor control across horizontal gaze directions (LEFT, RIGHT, CENTER) via PC-to-STM32 UART.',
    ],
    limitations:
      'AD8232 analog filtering noise limited standalone EOG directional classification; upward gaze and blink clicks remained lighting-sensitive in the RGB branch.',
    disclaimer: 'Academic assistive technology engineering project (INTeK PS4, 2025–2026).',
  },
  {
    id: 'carotid-ultrasound',
    repoName: 'Carotid-Ultrasound-Image-Processing',
    title: 'Carotid Ultrasound Image Processing',
    subtitle:
      'Quantitative Python denoising & edge-detection application benchmarking Gaussian vs. Median filters across 84 ultrasound images (PSNR, SSIM, CNR)',
    category: 'medical-imaging',
    domainTags: ['Medical Imaging', 'Quantitative Analysis', 'Python'],
    featured: true,
    period: '2026',
    collaboration: 'Biomedical Engineering Project · Abir Ounifi',
    artifactStatus: 'Source Code',
    artifactNote:
      'Python source codebase (`src/`) + README benchmarks + CV verification of 84-image evaluation and edge-detection analysis.',
    repoUrl: 'https://github.com/abirounifi/Carotid-Ultrasound-Image-Processing',
    overview:
      'Desktop Python medical image processing application built to enhance carotid artery ultrasound imagery. Evaluates Gaussian and median speckle-denoising filters across 84 ultrasound images using objective quality metrics (PSNR, SSIM, CNR) and incorporates edge-detection and contour-based stenosis exploration inside an interactive Tkinter GUI.',
    objectives: [
      'Preprocess and reduce speckle noise in carotid artery ultrasound scans.',
      'Quantitatively benchmark Gaussian vs. median denoising across 84 images using PSNR, SSIM, and CNR.',
      'Implement edge-detection techniques and contour analysis for preliminary stenosis exploration.',
    ],
    architecture: [
      'Ultrasound image ingestion and preprocessing (`OpenCV`, `NumPy`, `Pillow`).',
      'Filter comparison, edge detection, and PSNR/SSIM/CNR metric engine (`scikit-image`, `Matplotlib`).',
      'Interactive `Tkinter` visualization GUI with side-by-side comparison.',
    ],
    technologies: [
      'Python',
      'OpenCV',
      'NumPy',
      'scikit-image',
      'Matplotlib',
      'Pillow (PIL)',
      'Tkinter',
      'Edge Detection',
    ],
    verifiedResults: [
      'Evaluated Gaussian and median denoising across 84 carotid ultrasound images (per CV).',
      'On the README reference scan: Gaussian achieved 36.46 dB PSNR and 0.9615 SSIM vs. 34.64 dB PSNR and 0.9323 SSIM for Median, both with 1.94 CNR.',
    ],
    limitations:
      'Edge/contour-based stenosis exploration is preliminary and requires broader annotated clinical validation.',
    disclaimer: 'Academic medical imaging project — not intended for clinical diagnosis.',
  },
  {
    id: 'heartnova-arduino',
    repoName: 'Heart-Rate-Monitoring-and-Anomaly-Detection-System',
    title: 'HeartNova — Heart Rate & SpO₂ Monitor',
    subtitle:
      'Arduino + MAX30102 optical vital-signs prototype with I²C LCD readout, HC-05 Bluetooth telemetry, and tachycardia/bradycardia/hypoxia alerts',
    category: 'embedded-systems',
    domainTags: ['Embedded Instrumentation', 'Optical Biosensing', 'Bluetooth'],
    featured: false,
    period: '2024–2025 (PS2)',
    collaboration:
      'PS2 Team Project (INTeK, 1st Year Eng. Cycle) · Abir Ounifi, Sirine Melki, Farah Maghraoui, Emna Louati · Sup.: Dr. Hiba Helali',
    artifactStatus: 'Prototype & Report',
    artifactNote:
      'Original physical breadboard prototype photo mirrored locally + 55-page academic report (`rapport_PS2.pdf`) containing full Embedded C/C++ firmware. (GitHub report uses Arduino UNO; CV references Arduino Uno R4.)',
    repoUrl: 'https://github.com/abirounifi/Heart-Rate-Monitoring-and-Anomaly-Detection-System',
    imageUrl: '/images/projects/heartnova-prototype.jpg',
    imageCaption:
      'Original physical HeartNova breadboard prototype (Arduino UNO, MAX30102 optical PPG sensor, 16×2 I²C LCD, HC-05 Bluetooth, red LED & active buzzer).',
    imageFit: 'cover',
    overview:
      'Collaborative first-year engineering-cycle hardware prototype for real-time heart rate (BPM) and blood oxygen saturation (SpO₂) monitoring. Reads optical PPG signals from a MAX30102 sensor over I²C, displays live measurements on a 16×2 LCD, transmits wirelessly via HC-05 Bluetooth, and triggers red LED and active buzzer alarms on bradycardia (<60 BPM), tachycardia (>100 BPM), or hypoxia (<95% SpO₂).',
    objectives: [
      'Measure real-time heart rate (BPM) and SpO₂ non-invasively via MAX30102 optical sensing.',
      'Display live measurements on a 16×2 I²C LCD and stream telemetry wirelessly via Bluetooth HC-05.',
      'Trigger immediate visual (LED) and audible (5-second active buzzer) alerts for abnormal vital signs.',
    ],
    architecture: [
      'Optical PPG acquisition (MAX30102 red 660 nm & IR 880 nm LEDs over I²C) processed in Embedded C/C++.',
      'Threshold anomaly classifier driving LED + buzzer alarms and 16×2 I²C LCD status display.',
      'SoftwareSerial UART link to HC-05 Bluetooth module (9600 baud).',
    ],
    technologies: [
      'Arduino Uno / Uno R4',
      'Embedded C/C++',
      'MAX30102 Optical PPG',
      'I²C 16×2 LCD',
      'Bluetooth HC-05',
      'UART',
    ],
    verifiedResults: [
      'Delivered working physical prototype verified in report screenshots for normal rhythm (78 BPM), bradycardia alert (50 BPM), normal SpO₂, and hypoxia alarm.',
    ],
    limitations:
      'Educational threshold-based prototype; MAX30102 stabilization takes several seconds and requires clinical calibration for diagnostic accuracy.',
    disclaimer: 'Educational biomedical instrumentation prototype — not a certified medical device.',
  },
  {
    id: 'mediagent-llm',
    repoName: 'MediAgent',
    title: 'MediAgent — Multi-Agent Biomedical Assistant',
    subtitle:
      'Three-agent LLM workflow coordinating symptom analysis, medical knowledge retrieval, and structured health guidance in Streamlit',
    category: 'ai-ml',
    domainTags: ['Biomedical AI', 'Multi-Agent LLM', 'Python'],
    featured: false,
    period: '2026',
    collaboration: 'Biomedical AI Project · Abir Ounifi',
    artifactStatus: 'Source Code',
    artifactNote: 'Python application source (`mediagent/`) + technical README.',
    repoUrl: 'https://github.com/abirounifi/MediAgent',
    overview:
      'Multi-agent biomedical assistant built with Python, Streamlit, LangChain, and Groq API (LLaMA 3.3). Coordinates three specialized agents—symptom analysis, medical knowledge retrieval, and recommendation synthesis—to convert user-reported symptoms into structured educational guidance.',
    objectives: [
      'Decompose symptom intake into specialized collaborating AI agents.',
      'Combine symptom parsing, medical knowledge lookup, and structured health recommendation synthesis.',
      'Provide a clean interactive Streamlit interface.',
    ],
    architecture: [
      'Agent 1: Symptom analysis agent extracting structured indicators from user text.',
      'Agent 2: Medical knowledge retrieval agent surfacing relevant clinical context.',
      'Agent 3: Recommendation synthesis agent powered by LangChain + Groq LLaMA 3.3.',
    ],
    technologies: ['Python 3.11', 'Streamlit', 'LangChain', 'Groq API (LLaMA 3.3)', 'python-dotenv'],
    verifiedResults: ['Functional 3-agent orchestration pipeline and interactive Streamlit UI.'],
    limitations: 'Educational multi-agent prototype dependent on external Groq API credentials.',
    disclaimer:
      'Educational project — does not replace professional medical advice, diagnosis, or treatment.',
  },
  {
    id: 'medimaint-web',
    repoName: 'MediMaint',
    title: 'MediMaint — Hospital Equipment Maintenance App',
    subtitle:
      'Preventive maintenance web application with 6-department medical device tracking, overdue scheduling alerts, and rule-based risk scoring',
    category: 'clinical-web',
    domainTags: ['Clinical Engineering', 'Preventive Maintenance', 'Web App'],
    featured: false,
    period: '2026',
    collaboration: 'Clinical Engineering Web Project · Abir Ounifi',
    artifactStatus: 'Source Code',
    artifactNote: 'Complete front-end web codebase (`HTML5`, `CSS3`, `JavaScript`) + structured README.',
    repoUrl: 'https://github.com/abirounifi/MediMaint',
    overview:
      'Browser-based application supporting hospital biomedical engineering teams in tracking medical equipment across six clinical departments (Cardiology, ER, ICU, Radiology, Pediatrics, Operating Room), scheduling preventive maintenance, flagging overdue inspections, and computing rule-based failure risk.',
    objectives: [
      'Track hospital equipment status and maintenance logs across clinical departments.',
      'Automatically calculate upcoming maintenance deadlines and highlight critical alerts.',
      'Score failure risk via transparent rule-based heuristics on recorded faults.',
    ],
    architecture: [
      'Multi-page web interface (`index.html`, `equipements.html`, `alertes.html`, `fiche.html`).',
      'Simulated hospital inventory (`data.js`) covering ECGs, ventilators, monitors, defibrillators, ultrasound, pumps, and incubators.',
      'Scheduling and rule-based failure-risk engine (`prediction.js`).',
    ],
    technologies: ['HTML5', 'CSS3', 'JavaScript', 'Rule-Based Risk Scoring', 'Preventive Maintenance'],
    verifiedResults: [
      'Zero-backend interactive prototype with department dashboards, equipment sheets, and alert workflows.',
    ],
    limitations:
      'Operates on simulated inventory records and rule-based heuristics rather than a live hospital CMMS database.',
    disclaimer:
      'Educational clinical-engineering prototype — not a certified hospital maintenance safety system.',
  },
  {
    id: 'diabetes-matlab-svm',
    repoName: 'Diabetes-Prediction-Application-with-MATLAB',
    title: 'Diabetes Prediction App (MATLAB + SVM)',
    subtitle:
      'Interactive MATLAB App Designer desktop GUI powered by a Support Vector Machine classifier trained on Pima Indians Diabetes features',
    category: 'ai-ml',
    domainTags: ['Medical ML', 'MATLAB', 'SVM'],
    featured: false,
    period: '2024–2025 (PS1)',
    collaboration:
      'PS1 Team Project (INTeK, 1st Year Eng. Cycle) · Abir Ounifi, Afef Habbachi, Nada Bouali · Sup.: Dr. Ahmed Chefi & Dr. Zeineb Chebbi',
    artifactStatus: 'Report & Documentation',
    artifactNote:
      'Technical README + 39-page academic report (`rapport_PS1.pdf`) including complete MATLAB App Designer source code in annexes.',
    repoUrl: 'https://github.com/abirounifi/Diabetes-Prediction-Application-with-MATLAB',
    overview:
      'First-year engineering-cycle academic team project building a MATLAB App Designer interface that accepts 8 clinical and demographic inputs (pregnancies, glucose, blood pressure, skin thickness, insulin, BMI, Diabetes Pedigree Function, age) and executes a trained Support Vector Machine (SVM) model on the Pima Indians Diabetes dataset.',
    objectives: [
      'Analyze and visualize diabetes risk features alongside epidemiological context.',
      'Train a supervised binary SVM classifier for diabetic vs. non-diabetic prediction.',
      'Package the model inside an accessible MATLAB App Designer desktop UI.',
    ],
    architecture: [
      'CSV dataset ingestion, distribution analysis, and preprocessing in MATLAB.',
      'Supervised SVM binary model (`svmDiabetesModel.mat`) integrated into `diabetes_prediction_app`.',
    ],
    technologies: [
      'MATLAB',
      'MATLAB App Designer',
      'Support Vector Machine (SVM)',
      'Pima Indians Diabetes Dataset',
    ],
    verifiedResults: [
      'Delivered functional MATLAB desktop interface evaluating patient parameters with color-coded risk indicator lamp.',
    ],
    limitations:
      'Academic prototype; report identifies multi-population expansion and advanced ML validation as future improvements.',
    disclaimer: 'Educational medical ML prototype — predictions are not a medical diagnosis.',
  },
];

export const ABIR_VERIFIED_EXPERIENCE: readonly VerifiedExperienceEntry[] = [
  {
    id: 'micu-internship-2026',
    role: 'Biomedical Engineering Intern',
    organization: 'Medical Intensive Care Unit (MICU) — M’hamed Bourguiba Regional Hospital',
    location: 'Le Kef, Tunisia',
    period: 'June – August 2026',
    badge: 'MICU CLINICAL INTERNSHIP',
    summary:
      'Bridged clinical ICU instrumentation with applied machine learning, building SepsisDefender while gaining direct exposure to intensive care and hemodialysis medical equipment.',
    highlights: [
      'Developed an XGBoost-based application (SepsisDefender) for early sepsis prediction using clinical and physiological data from PhysioNet 2019 (96.1% sensitivity at threshold 0.3854; 69.1% false-alarm rate documented transparently).',
      'Acquired physiological measurements from an EDAN multiparameter patient monitor through Ethernet communication and built the preprocessing, feature analysis, model training, and visualization pipeline.',
      'Gained practical clinical experience with biomedical equipment including patient monitoring systems, hemodialysis equipment, and hospital preventive maintenance.',
    ],
    linkedProjectId: 'sepsis-defender',
  },
  {
    id: 'biomed-dept-internship-2025',
    role: 'Biomedical Engineering Intern',
    organization: 'Biomedical Engineering Department — M’hamed Bourguiba Regional Hospital',
    location: 'Le Kef, Tunisia',
    period: 'June 2025',
    badge: 'HOSPITAL ENGINEERING',
    summary:
      'Hands-on hospital clinical engineering observation internship focused on medical device operation, hospital maintenance workflows, and multi-department clinical instrumentation.',
    highlights: [
      'Observed the operation, preventive/corrective maintenance, and clinical applications of medical equipment across multiple hospital departments.',
    ],
  },
];

export const ABIR_CERTIFICATIONS: readonly VerifiedCertificationItem[] = [
  {
    id: 'cert-nvidia-dl',
    title: 'Getting Started with Deep Learning',
    issuer: 'NVIDIA',
    period: '2025',
    category: 'AI & Data Science',
  },
  {
    id: 'cert-siemens-ct-basics',
    title: 'CT Essentials: CT Basics',
    issuer: 'Siemens Healthineers Academy',
    period: '2026',
    category: 'Medical Imaging',
  },
  {
    id: 'cert-siemens-ct-iq',
    title: 'CT Essentials: CT Image Quality',
    issuer: 'Siemens Healthineers Academy',
    period: '2026',
    category: 'Medical Imaging',
  },
  {
    id: 'cert-siemens-contrast',
    title: 'Contrast Media in CT: Fundamentals for Hybrid Imaging Technologists',
    issuer: 'Siemens Healthineers Academy',
    period: '2026',
    category: 'Medical Imaging',
  },
  {
    id: 'cert-canon-spectral-ct',
    title: 'Spectral CT in Modern Radiology',
    issuer: 'Canon Medical Academy',
    period: '2026',
    category: 'Medical Imaging',
  },
  {
    id: 'cert-skillmed-iso',
    title: 'ISO 13485 and ISO 14971',
    issuer: 'SkillMed',
    period: '2026',
    category: 'Regulatory & Clinical',
    credentialNote: 'Medical device quality management & risk management standards',
  },
  {
    id: 'cert-cdoss-iot',
    title: 'Internet of Things (IoT) Certification',
    issuer: 'CDOSS',
    period: '2025–2027',
    category: 'IoT & Software',
    credentialNote: 'License ID: CDOSS-CIOT-111501115 (verified on cdoss.org)',
  },
  {
    id: 'cert-intek-genomics',
    title: 'Training in Data Science Applied to Cancer Genomics',
    issuer: 'INTeK',
    period: '2025',
    category: 'AI & Data Science',
  },
  {
    id: 'cert-ieeextreme',
    title: 'IEEExtreme 19.0 Programming Competition — UniPy Team',
    issuer: 'IEEE',
    period: '2025',
    category: 'IoT & Software',
  },
  {
    id: 'cert-flutter',
    title: 'Mobile Application Development with Flutter',
    issuer: 'Tunivisions Club, INTeK',
    period: '2025',
    category: 'IoT & Software',
  },
  {
    id: 'cert-efe-green',
    title: 'Green Business Model Canvas — Ready For Tomorrow (Participation)',
    issuer: 'EFE Tunisia',
    period: '2025',
    category: 'Regulatory & Clinical',
  },
];

export const ABIR_CLUBS: readonly VerifiedClubItem[] = [
  { name: 'IEEE INTeK Student Branch', role: 'Member', period: '2025–Present' },
  { name: 'Biomedical Engineering Club (INTeK)', role: 'Member', period: '2024–Present' },
  { name: 'LEO Club El Kef — Acropolis', role: 'Member', period: '2024–Present' },
  { name: 'Enactus — Limite-less (INTeK)', role: 'Member', period: '2025–Present' },
  { name: 'Tunivisions (INTeK)', role: 'Member', period: '2025–Present' },
];

export const ABIR_ACTIVITIES: readonly VerifiedActivityGroup[] = [
  {
    title: 'Scientific Conferences',
    items: [
      '22nd International Conference on Cyberworlds (CW2023), Sousse, Tunisia — Oct. 3–5, 2023',
      'Scientific Conference, Hotel Dar Ismail, Tabarka, Tunisia — Dec. 6–7, 2024',
    ],
  },
  {
    title: 'Technical & Industrial Visits',
    items: [
      'Study visit to NOVATION City, Sousse, Tunisia (2026)',
      'Technical visit to Sofemed (2025)',
    ],
  },
  {
    title: 'Seminars, Workshops & Biomedical Engineering Days',
    items: [
      'Seminar on Medical Imaging and Computer-Aided Diagnosis (Feb. 2026)',
      'Entrepreneurship Training Session (2026) & Workshop on Aromatic and Medicinal Plants (INTeK)',
      'Biomedical Engineering Day — INTeK: Participant across 1st, 2nd, 3rd & 4th Editions (2022–2025)',
    ],
  },
];
