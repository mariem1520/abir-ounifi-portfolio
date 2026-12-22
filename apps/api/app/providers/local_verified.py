import asyncio
from collections.abc import AsyncIterator
from app.providers.base import ChatMessage, LLMProvider, StreamEvent, UIActionHint


TOPIC_RULES: list[tuple[str, tuple[str, ...]]] = [
    ("summary", ("summarize", "summary", "recap", "what did we", "discussed", "so far", "history", "recruiter brief")),
    ("proj_sepsis", ("sepsis", "sepsisdefender", "edan", "physionet", "xgboost")),
    ("proj_jetson", ("jetson", "surgical", "instrument", "endoscopic", "endovis", "lwanet", "deeplab", "segformer", "segmentation")),
    ("proj_suture", ("suture", "sutureai", "wound", "skeletonization")),
    ("proj_smart_glass", ("smart glass", "blind", "visually impaired", "raspberry", "yolo", "ultrasonic", "fall detection", "twilio", "whatsapp")),
    ("proj_eog", ("eog", "eye", "mouse", "stm32", "ad620", "ad8232", "mediapipe", "facemesh", "gaze")),
    ("proj_ultrasound", ("carotid", "ultrasound", "psnr", "ssim", "cnr", "stenosis", "84 images")),
    ("proj_heartnova", ("heartnova", "heart-nova", "heart rate", "spo2", "max30102", "arduino", "bluetooth")),
    ("proj_mediagent", ("mediagent", "multi-agent", "langchain", "groq", "llama", "symptom")),
    ("proj_medimaint", ("medimaint", "maintenance", "hospital web")),
    ("proj_diabetes", ("diabetes", "pima", "matlab", "svm")),
    ("follow_up", ("tell me more", "more detail", "elaborate", "explain more", "go deeper", "anything else", "what else")),
    ("identity", ("who are you", "your name", "what can you do", "how do you work", "voice", "assistant", "llm", "generative")),
    ("achievements", ("certification", "certificate", "nvidia", "siemens", "canon", "skillmed", "iso 13485", "iso 14971", "cdoss", "achievement", "award", "conference", "cyberworlds", "club", "ieee", "enactus", "ieeextreme")),
    ("experience", ("experience", "hospital", "icu", "micu", "bourguiba", "hemodialysis", "internship history", "work history", "clinical role")),
    ("contact", ("contact", "email", "linkedin", "phone", "reach", "hire", "cv", "resume", "pdf", "download", "recruiter", "supervisor")),
    ("languages", ("language", "french", "english", "arabic", "b2", "speak")),
    ("projects", ("project", "github", "repo", "repository", "embedded", "signal", "imaging", "portfolio", "work", "showcase")),
    ("education", ("education", "university", "intek", "jendouba", "degree", "school", "coursework", "gpa", "study", "major", "graduate", "academic", "gbm")),
    ("skills", ("skill", "tech", "stack", "tool", "python", "pytorch", "onnx", "tensorrt", "django", "multisim", "hardware", "software", "programming")),
    ("about", ("who is abir", "about", "background", "overview", "focus", "goal", "pfe", "internship", "february", "2027", "hello", "hi", "hey", "introduce")),
]


def _classify_topic(text: str) -> str | None:
    q = text.lower().strip()
    for topic, keywords in TOPIC_RULES:
        if any(k in q for k in keywords):
            return topic
    return None


def _last_discussed_topic(history: list[ChatMessage]) -> str | None:
    for msg in reversed(history):
        if msg.role == "user":
            t = _classify_topic(msg.content)
            if t and t not in ("follow_up", "summary"):
                return t
    return None


class LocalVerifiedProvider(LLMProvider):
    """
    Deterministic verified-knowledge engine (NOT a generative LLM).
    Zero API keys, zero cost, grounded strictly in `verified_portfolio.json`
    built from Abir Ounifi's supplied CV and public GitHub repositories.
    """

    provider_id = "local_verified"

    def _build_grounded_response(
        self,
        message: str,
        history: list[ChatMessage],
        knowledge: dict,
    ) -> tuple[str, list[UIActionHint]]:
        facts = knowledge.get("verified_facts", {})
        name = facts.get("name", "Abir Ounifi")
        institution = facts.get(
            "institution",
            "National Institute of Technologies and Sciences of El Kef (INTeK), University of Jendouba, Tunisia",
        )
        email = facts.get("email", "ounifi.abir@intek.u-jendouba.tn")

        topic = _classify_topic(message)
        prior_topic = _last_discussed_topic(history)
        user_turns = [m.content.strip() for m in history if m.role == "user" and m.content.strip()]

        if topic == "summary":
            recap_prefix = ""
            if user_turns:
                recent = "; ".join(f'"{q}"' for q in user_turns[-3:])
                recap_prefix = f"Building on our discussion ({recent}): "
            return (
                f"{recap_prefix}{name} is a final-year Biomedical Engineering student at {institution} "
                "seeking a 6-month international PFE internship starting in February 2027. "
                "Her verified profile combines two hospital internships at M’hamed Bourguiba Regional Hospital (MICU & Biomedical Engineering Dept.), "
                "10 public GitHub projects across medical imaging, PyTorch deep learning, biosignals, and embedded systems, "
                "plus 11 technical certifications including NVIDIA Deep Learning, Siemens Healthineers & Canon CT Academy, and ISO 13485/14971.",
                [
                    UIActionHint(type="navigate", target="projects", label="Explore 10 Projects"),
                    UIActionHint(type="navigate", target="contact", label="Email & Download CV"),
                ],
            )

        if topic == "follow_up":
            if prior_topic:
                topic = prior_topic
                prefix = "Continuing on that topic: "
            else:
                return (
                    f"{name} is a final-year Biomedical Engineering student at {institution} seeking a 6-month PFE internship starting February 2027. "
                    "Would you like to inspect her hospital ICU internships, medical imaging projects, certifications, or download her CV?",
                    [
                        UIActionHint(type="navigate", target="projects", label="Explore Projects"),
                        UIActionHint(type="navigate", target="achievements", label="View 11 Certifications"),
                    ],
                )
        else:
            prefix = ""

        if topic == "proj_sepsis":
            return (
                f"{prefix}SepsisDefender is a clinical monitoring prototype Abir built during her June–August 2026 MICU internship "
                "at M’hamed Bourguiba Regional Hospital in Le Kef, Tunisia. It acquires live parameters from an EDAN patient monitor over Ethernet "
                "and runs a Python XGBoost model trained on PhysioNet 2019 with an interactive risk interface—achieving 96.1% sensitivity at threshold 0.3854 "
                "while honestly reporting a 69.1% false-alarm rate as an educational research prototype.",
                [
                    UIActionHint(type="open_project", target="sepsis-defender", label="Open SepsisDefender Details"),
                    UIActionHint(type="navigate", target="experience", label="View Hospital Internships"),
                ],
            )

        if topic == "proj_jetson":
            return (
                f"{prefix}For her 2026–2027 final-year GBM3 project supervised by Dr. Anouar Ben Khalifa, Abir and her team compared lightweight PyTorch "
                "architectures on EndoVis 2018 endoscopic video targeting NVIDIA Jetson Nano—including LWANet (95.12% Dice, 90.69% IoU), "
                "ShuffleNetV2 + SegFormer + ConvGRU (85.72% Dice, 75.00% IoU), DeepLabV3+ MobileNetV3 (42.37% Dice, 35.44% IoU), and U-Net–ConvLSTM—"
                "with sequential splitting to prevent video data leakage and temporal mask stabilization.",
                [UIActionHint(type="open_project", target="surgical-jetson", label="Open Jetson Segmentation")],
            )

        if topic == "proj_suture":
            return (
                f"{prefix}SutureAI is a PyTorch and OpenCV educational research prototype comparing 7 deep learning architectures—Encoder-Decoder, CNN, LSTM, BiLSTM, GRU, BiGRU, "
                "and Transformer—on synthetic wound images, followed by sliding-window mask reconstruction, skeletonization, and geometric suture entry/exit planning. "
                "The repository reports Encoder-Decoder as the top architecture (83.2% F1 in the dashboard / 83.10% F1 and 82.99% accuracy in the README table, with 0.46 average test IoU); "
                "all metrics are author-reported on synthetic data and are not independently or clinically validated.",
                [UIActionHint(type="open_project", target="suture-ai", label="Open SutureAI Details")],
            )

        if topic == "proj_smart_glass":
            return (
                f"{prefix}Abir's AI Smart Glasses prototype uses a Raspberry Pi 5, YOLOv11, OpenCV, an HC-SR04 ultrasonic sensor, "
                "an ADXL345 accelerometer, Bluetooth earbud audio alerts, and WhatsApp/Twilio fall notifications. "
                "Prototype documentation reports roughly 22 FPS object detection, 92% obstacle accuracy under 1 meter, 88% at 2 meters, and ~5-second fall alerts.",
                [UIActionHint(type="open_project", target="smart-glass-rpi5", label="Open Smart Glass Details")],
            )

        if topic == "proj_eog":
            return (
                f"{prefix}In her 2025–2026 INTeK PS4 project, Abir's team engineered an EOG signal acquisition chain using Ag/AgCl electrodes, "
                "an AD620AN instrumentation amplifier, and an STM32F429I-DISC1 board (12-bit ADC + DMA), alongside a MediaPipe FaceMesh RGB camera gaze tracker "
                "that delivered functional real-time cursor control across horizontal gaze directions via PC-to-STM32 UART.",
                [UIActionHint(type="open_project", target="eye-mouse-eog", label="Open EOG Mouse Project")],
            )

        if topic == "proj_ultrasound":
            return (
                f"{prefix}Her Carotid Ultrasound Image Processing application in Python evaluates Gaussian and median speckle-denoising filters "
                "across 84 ultrasound images using PSNR, SSIM, and CNR metrics alongside edge-detection techniques. "
                "On the reference scan, Gaussian filtering achieved 36.46 dB PSNR and 0.9615 SSIM versus 34.64 dB and 0.9323 for median filtering, both at 1.94 CNR.",
                [UIActionHint(type="open_project", target="carotid-ultrasound", label="Open Carotid Ultrasound")],
            )

        if topic == "proj_heartnova":
            return (
                f"{prefix}HeartNova is a 2024–2025 INTeK team embedded hardware prototype built with Arduino (Uno / Uno R4), a MAX30102 optical heart-rate "
                "and SpO2 sensor, a 16x2 I2C LCD display, HC-05 Bluetooth wireless telemetry, and red LED plus buzzer alerts for abnormal vital signs.",
                [UIActionHint(type="open_project", target="heartnova-arduino", label="Open HeartNova Details")],
            )

        if topic == "proj_mediagent":
            return (
                f"{prefix}MediAgent is a Python multi-agent biomedical assistant built with Streamlit, LangChain, and Groq's LLaMA 3.3 API, "
                "coordinating symptom analysis, medical retrieval, and structured guidance agents as an educational prototype.",
                [UIActionHint(type="open_project", target="mediagent-llm", label="Open MediAgent Details")],
            )

        if topic == "proj_medimaint":
            return (
                f"{prefix}MediMaint is a browser-based hospital equipment maintenance app in HTML5, CSS3, and JavaScript "
                "tracking medical devices across six clinical departments with automated maintenance schedules and rule-based failure-risk scoring.",
                [UIActionHint(type="open_project", target="medimaint-web", label="Open MediMaint Details")],
            )

        if topic == "proj_diabetes":
            return (
                f"{prefix}Her Diabetes Prediction Application is a 2024–2025 INTeK PS1 team project built with MATLAB, MATLAB App Designer, "
                "and a binary Support Vector Machine trained on the 8-feature Pima Indians Diabetes dataset.",
                [UIActionHint(type="open_project", target="diabetes-matlab-svm", label="Open Diabetes SVM Project")],
            )

        if topic == "identity":
            return (
                f"{prefix}I am {name}'s interactive portfolio assistant, powered by a deterministic verified-knowledge engine—not a generative LLM—so "
                "every answer comes strictly from Abir's verified CV and public GitHub repositories. I can answer by voice or text and navigate you directly to any section or project.",
                [
                    UIActionHint(type="navigate", target="about", label="About Abir"),
                    UIActionHint(type="navigate", target="projects", label="View Projects"),
                ],
            )

        if topic == "languages":
            return (
                f"{prefix}According to her verified CV, Abir speaks Arabic (Native), French (Good proficiency — authored her technical INTeK engineering reports in French), "
                "and English (B2 — authored all GitHub technical documentation and her GBM3 surgical segmentation poster in English).",
                [UIActionHint(type="navigate", target="about", label="Open About Section")],
            )

        if topic == "about":
            return (
                f"{prefix}{name} is a final-year Biomedical Engineering student at {institution} (Sept. 2022–Present). "
                "Her skills span biomedical instrumentation, medical equipment, physiological signals, medical imaging, embedded systems, and applied medical AI. "
                "She is seeking a six-month Final Year Project (PFE) internship starting in February 2027.",
                [
                    UIActionHint(type="navigate", target="about", label="Open About Section"),
                    UIActionHint(type="navigate", target="contact", label="Download CV & Contact"),
                ],
            )

        if topic == "education":
            return (
                f"{prefix}{name} has been pursuing the National Engineering Degree in Biomedical Engineering at the National Institute of Technologies "
                "and Sciences of El Kef (INTeK), University of Jendouba since September 2022. Her verified engineering-cycle projects span PS1, PS2, PS4, and GBM3 "
                "(2026–2027), with her 6-month PFE internship targeted for February 2027.",
                [UIActionHint(type="navigate", target="education", label="Open Education Section")],
            )

        if topic == "skills":
            return (
                f"{prefix}Abir's verified technical stack covers Python, C/C++, MATLAB, JavaScript, PyTorch, Torchvision, Scikit-learn, XGBoost, OpenCV, "
                "ONNX, TensorRT, Streamlit, Django, SQLite, Linux, and Git; embedded platforms including STM32, NVIDIA Jetson Nano, Raspberry Pi 5, and Arduino; "
                "plus Multisim, ISIS, PSIM, ModelSim, TIA Portal, and ISO 13485/14971 training.",
                [UIActionHint(type="navigate", target="skills", label="Open Technical Skills")],
            )

        if topic == "projects":
            return (
                f"{prefix}Abir has 10 original public biomedical engineering projects on GitHub. Standout highlights include SepsisDefender (ICU XGBoost + EDAN monitor), "
                "Surgical Instrument Segmentation on Jetson Nano (EndoVis 2018, LWANet 95.12% Dice), SutureAI (7-model PyTorch notebook), "
                "Raspberry Pi 5 YOLOv11 Smart Glasses, Carotid Ultrasound Analysis (84 images), STM32/AD620AN EOG Mouse Control, HeartNova, MediAgent, MediMaint, and MATLAB SVM Diabetes Prediction.",
                [UIActionHint(type="navigate", target="projects", label="Open Projects Showcase")],
            )

        if topic == "experience":
            return (
                f"{prefix}Abir completed two hospital biomedical engineering internships at M’hamed Bourguiba Regional Hospital in Le Kef, Tunisia: "
                "first in the Biomedical Engineering Department (June 2025) observing hospital equipment operation and maintenance across clinical departments, "
                "and second in the Medical Intensive Care Unit (June–August 2026), where she built SepsisDefender on an EDAN monitor and gained hands-on exposure to patient monitors, hemodialysis systems, and preventive maintenance.",
                [
                    UIActionHint(type="navigate", target="experience", label="Open Experience Section"),
                    UIActionHint(type="open_project", target="sepsis-defender", label="Inspect SepsisDefender"),
                ],
            )

        if topic == "achievements":
            return (
                f"{prefix}Abir holds 11 verified certifications and trainings—including NVIDIA Getting Started with Deep Learning (2025), "
                "three Siemens Healthineers Academy CT certificates (2026), Canon Medical Academy Spectral CT (2026), SkillMed ISO 13485 & ISO 14971 (2026), "
                "CDOSS IoT Certification (2025–2027), INTeK Data Science for Cancer Genomics, and IEEExtreme 19.0—alongside active IEEE INTeK and Biomedical Engineering Club membership "
                "and participation in Cyberworlds CW2023 and technical visits to Sofemed and NOVATION City.",
                [UIActionHint(type="navigate", target="achievements", label="Open Certifications & Clubs")],
            )

        if topic == "contact":
            return (
                f"{prefix}Recruiters and research supervisors can email Abir directly at {email}, download her verified 2-page CV PDF directly from the Contact section, "
                "inspect her 10 repositories at github.com/abirounifi, or connect on LinkedIn at linkedin.com/in/ounifi-abir-403a44253. "
                "She is seeking a 6-month international PFE internship starting February 2027.",
                [UIActionHint(type="navigate", target="contact", label="Open Contact & Download CV")],
            )

        return (
            f"I'm {name}'s portfolio assistant, grounded strictly in her verified CV and public GitHub repositories. "
            "I don't have verified information on that specific detail—feel free to ask about her hospital internships, medical imaging and embedded projects, "
            "11 technical certifications, education at INTeK, or download her CV in the Contact section.",
            [
                UIActionHint(type="navigate", target="projects", label="Browse Projects"),
                UIActionHint(type="navigate", target="contact", label="Contact & CV PDF"),
            ],
        )

    async def stream_reply(
        self,
        user_message: str,
        history: list[ChatMessage],
        knowledge: dict,
    ) -> AsyncIterator[StreamEvent]:
        reply_text, actions = self._build_grounded_response(user_message, history, knowledge)
        words = reply_text.split(" ")

        for idx, word in enumerate(words):
            suffix = " " if idx < len(words) - 1 else ""
            yield StreamEvent(type="token", content=f"{word}{suffix}", provider=self.provider_id)
            await asyncio.sleep(0.014)

        for action in actions:
            yield StreamEvent(type="action", action=action, provider=self.provider_id)

        yield StreamEvent(type="done", provider=self.provider_id)
