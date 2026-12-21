import asyncio
from collections.abc import AsyncIterator
from app.providers.base import ChatMessage, LLMProvider, StreamEvent, UIActionHint


TOPIC_RULES: list[tuple[str, tuple[str, ...]]] = [
    ("summary", ("summarize", "summary", "recap", "what did we", "discussed", "so far", "history")),
    ("proj_sepsis", ("sepsis", "sepsisdefender", "edan", "icu", "bourguiba", "physionet", "xgboost")),
    ("proj_smart_glass", ("smart glass", "blind", "visually impaired", "raspberry", "yolo", "ultrasonic", "fall detection")),
    ("proj_eog", ("eog", "eye", "mouse", "stm32", "ad620", "mediapipe", "facemesh", "gaze")),
    ("proj_ultrasound", ("carotid", "ultrasound", "psnr", "ssim", "cnr", "stenosis")),
    ("proj_heartnova", ("heartnova", "heart rate", "spo2", "max30102", "arduino", "bluetooth")),
    ("proj_mediagent", ("mediagent", "multi-agent", "langchain", "groq", "llama", "symptom")),
    ("proj_medimaint", ("medimaint", "maintenance", "equipment", "hospital web")),
    ("proj_diabetes", ("diabetes", "pima", "matlab", "svm")),
    ("proj_suture", ("suture", "wound", "surgical", "jetson", "endoscopic")),
    ("follow_up", ("tell me more", "more detail", "elaborate", "explain more", "go deeper", "anything else", "what else")),
    ("identity", ("who are you", "your name", "what can you do", "how do you work", "voice", "assistant")),
    ("achievements", ("achievement", "award", "certification", "certificate", "honor", "publication", "prize", "distinction")),
    ("experience", ("experience", "hospital", "internship history", "work history", "clinical role")),
    ("projects", ("project", "github", "repo", "repository", "embedded", "signal", "imaging", "portfolio", "work", "showcase")),
    ("education", ("education", "university", "intek", "jendouba", "degree", "school", "coursework", "gpa", "study", "major", "graduate", "academic")),
    ("skills", ("skill", "tech", "stack", "tool", "python", "hardware", "software", "programming")),
    ("contact", ("contact", "email", "linkedin", "reach", "hire", "cv", "resume", "orcid", "recruiter", "supervisor")),
    ("verified", ("verified", "placeholder", "pending", "status", "real data", "fabricate", "accurate")),
    ("about", ("who is abir", "about", "background", "overview", "focus", "goal", "pfe", "internship", "hello", "hi", "hey", "introduce")),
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
    Zero-API-key, 100% local multi-turn provider grounded strictly in `verified_portfolio.json`
    (hydrated directly from Abir Ounifi's public GitHub profile and repositories).
    Never invents GPA, dates, awards, email, or unpublished project claims.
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
        institution = facts.get("institution", "INTeK, Université de Jendouba, Tunisia")
        goal = facts.get(
            "internship_objective",
            "Seeking an international PFE internship with research laboratories and healthcare technology organizations.",
        )

        topic = _classify_topic(message)
        prior_topic = _last_discussed_topic(history)
        user_turns = [m.content.strip() for m in history if m.role == "user" and m.content.strip()]

        if topic == "summary":
            if not user_turns:
                return (
                    f"We are just getting started. Ask me about {name}'s biomedical engineering profile, her MICU hospital internship, "
                    "her 10 verified GitHub projects across AI/ML, medical imaging, biosignals, and embedded systems, or her contact links.",
                    [UIActionHint(type="navigate", target="projects", label="Explore Projects")],
                )
            recent = user_turns[-3:]
            topics_str = "; ".join(f'"{q}"' for q in recent)
            return (
                f"So far in this session you have asked about: {topics_str}. "
                f"To recap: {name} is a final-year Biomedical Engineering student at {institution}, {goal[0].lower() + goal[1:]} "
                "Her verified GitHub highlights include SepsisDefender, Raspberry Pi 5 Smart Glasses, EOG Eye-Movement Mouse Control, "
                "Carotid Ultrasound Processing, HeartNova, and MediAgent, while unverified personal details remain transparently marked as pending.",
                [UIActionHint(type="navigate", target="projects", label="View All Projects")],
            )

        if topic == "follow_up":
            if prior_topic:
                topic = prior_topic
                prefix = "Continuing on that topic: "
            else:
                return (
                    f"{name} is a final-year Biomedical Engineering student at {institution} with 10 verified public GitHub repositories "
                    "spanning AI/ML, medical imaging, biomedical signal processing, and embedded systems. Which project or section would you like to inspect next?",
                    [
                        UIActionHint(type="navigate", target="projects", label="Explore Projects"),
                        UIActionHint(type="navigate", target="skills", label="View Technical Skills"),
                    ],
                )
        else:
            prefix = ""

        # Specific verified project deep-dives
        if topic == "proj_sepsis":
            return (
                f"{prefix}SepsisDefender is a biomedical engineering prototype Abir developed during her June–July 2026 summer internship "
                "in the Medical Intensive Care Unit of M’hamed Bourguiba Regional Hospital in Kef, Tunisia. "
                "It acquires physiological parameters from an EDAN multiparameter patient monitor over Ethernet and runs a Python XGBoost model "
                "trained on PhysioNet 2019 data, achieving 96.1% sensitivity at threshold 0.3854 while honestly reporting a 69.1% false-alarm rate "
                "as an educational non-clinical research prototype.",
                [
                    UIActionHint(type="open_project", target="sepsis-defender", label="Open SepsisDefender Details"),
                    UIActionHint(type="navigate", target="experience", label="View MICU Experience"),
                ],
            )

        if topic == "proj_smart_glass":
            return (
                f"{prefix}Abir's Smart Glass for Blind People prototype uses a Raspberry Pi 5, YOLOv11, OpenCV, an HC-SR04 ultrasonic sensor, "
                "and an ADXL345 accelerometer to provide wireless audio alerts for visually impaired mobility. "
                "Her technical documentation reports roughly 22 FPS object detection, 92% obstacle accuracy under 1 meter, 88% at 2 meters, "
                "and about 5-second fall-alert response during prototype testing.",
                [UIActionHint(type="open_project", target="smart-glass-rpi5", label="Open Smart Glass Details")],
            )

        if topic == "proj_eog":
            return (
                f"{prefix}For her 2025–2026 INTeK PS4 project, Abir designed an Eye-Movement-Based Mouse Control System exploring both "
                "Electrooculography acquisition—using Ag/AgCl electrodes, an AD620AN instrumentation amplifier, and an STM32F429I-DISC1 board—"
                "and a camera-based Python MediaPipe FaceMesh alternative that achieved functional real-time cursor control across primary gaze directions.",
                [UIActionHint(type="open_project", target="eye-mouse-eog", label="Open EOG Mouse Project")],
            )

        if topic == "proj_ultrasound":
            return (
                f"{prefix}Her Carotid Ultrasound Image Processing project in Python benchmarks Gaussian and median denoising filters using "
                "OpenCV, NumPy, scikit-image, and a Tkinter GUI. On the reported test scan, Gaussian filtering reached 36.46 dB PSNR and "
                "0.9615 SSIM versus 34.64 dB and 0.9323 for median filtering, both with 1.94 CNR, alongside preliminary contour-based stenosis exploration.",
                [UIActionHint(type="open_project", target="carotid-ultrasound", label="Open Carotid Ultrasound")],
            )

        if topic == "proj_heartnova":
            return (
                f"{prefix}HeartNova is a 2024–2025 INTeK team hardware project combining an Arduino UNO, MAX30102 optical heart-rate and SpO2 sensor, "
                "a 16x2 I2C LCD display, HC-05 Bluetooth telemetry, and LED plus buzzer anomaly alerting.",
                [UIActionHint(type="open_project", target="heartnova-arduino", label="Open HeartNova Details")],
            )

        if topic == "proj_mediagent":
            return (
                f"{prefix}MediAgent is a Python multi-agent biomedical assistant built with Streamlit, LangChain, and Groq's LLaMA 3.3 API. "
                "It coordinates three specialized agents—symptom analysis, medical knowledge retrieval, and health recommendation synthesis—as an educational prototype.",
                [UIActionHint(type="open_project", target="mediagent-llm", label="Open MediAgent Details")],
            )

        if topic == "proj_medimaint":
            return (
                f"{prefix}MediMaint is a browser-based hospital equipment maintenance application built with HTML5, CSS3, and JavaScript. "
                "It tracks medical devices across six simulated hospital departments, calculates maintenance schedules, and provides rule-based failure-risk scoring.",
                [UIActionHint(type="open_project", target="medimaint-web", label="Open MediMaint Details")],
            )

        if topic == "proj_diabetes":
            return (
                f"{prefix}Her Diabetes Prediction Application is a 2024–2025 INTeK team project built with MATLAB, MATLAB App Designer, "
                "and a Support Vector Machine trained on the 8-feature Pima Indians Diabetes dataset.",
                [UIActionHint(type="open_project", target="diabetes-matlab-svm", label="Open Diabetes SVM Project")],
            )

        if topic == "proj_suture":
            return (
                f"{prefix}Abir's GitHub also includes two recent medical-AI README summaries: SutureAI (comparing 7 deep learning architectures for "
                "wound detection and suture planning with 83.2% best F1 on synthetic demo data) and Surgical Instrument Segmentation targeting NVIDIA Jetson Nano. "
                "Both repositories currently contain README summaries without uploaded source code yet.",
                [UIActionHint(type="navigate", target="projects", label="Browse All 10 Projects")],
            )

        if topic == "identity":
            return (
                f"{prefix}I am {name}'s interactive AI portfolio assistant. You can talk to me via microphone or text, and I answer strictly from "
                "verified information in Abir's portfolio and public GitHub repositories—and I can navigate you directly to any section or project detail view.",
                [
                    UIActionHint(type="navigate", target="about", label="About Abir"),
                    UIActionHint(type="navigate", target="projects", label="View Projects"),
                ],
            )

        if topic == "about":
            return (
                f"{prefix}{name} is a final-year Biomedical Engineering student at {institution}. "
                f"Her verified technical pillars span AI and machine learning, medical imaging, biomedical signal processing, and embedded systems, "
                f"and she is {goal[0].lower() + goal[1:]} Extended biographical notes, availability dates, and spoken languages are still marked as pending.",
                [
                    UIActionHint(type="navigate", target="about", label="Open About Section"),
                    UIActionHint(type="navigate", target="projects", label="Explore 10 Projects"),
                ],
            )

        if topic == "education":
            return (
                f"{prefix}{name} is a final-year Biomedical Engineering student at the Institut National des Technologies et des Sciences du Kef "
                "(INTeK), Université de Jendouba, Tunisia, where she has completed academic engineering projects across PS1, PS2, and PS4. "
                "Her exact formal diploma title, enrollment dates, GPA, and full coursework transcript remain transparently marked as pending.",
                [UIActionHint(type="navigate", target="education", label="Open Education Section")],
            )

        if topic == "skills":
            return (
                f"{prefix}Across her verified GitHub projects, Abir has worked with Python, XGBoost, SVM, YOLOv11, OpenCV, scikit-image, "
                "MediaPipe FaceMesh, LangChain, MATLAB and App Designer, STM32F429I-DISC1 with Embedded C, AD620AN EOG conditioning, "
                "Raspberry Pi 5, Arduino UNO with MAX30102 and Bluetooth HC-05, and HTML/CSS/JavaScript.",
                [UIActionHint(type="navigate", target="skills", label="Open Technical Skills")],
            )

        if topic == "projects":
            return (
                f"{prefix}Abir has 10 original public biomedical engineering repositories on GitHub. Flagship highlights include SepsisDefender "
                "(ICU XGBoost + EDAN monitor), Raspberry Pi 5 YOLOv11 Smart Glasses, STM32/AD620AN EOG + MediaPipe Mouse Control, "
                "Carotid Ultrasound Image Processing, HeartNova (Arduino SpO2/HR), MediAgent, MediMaint, and a MATLAB SVM Diabetes App. "
                "Would you like to inspect any specific project?",
                [UIActionHint(type="navigate", target="projects", label="Open Projects Showcase")],
            )

        if topic == "experience":
            return (
                f"{prefix}Abir's verified clinical experience includes a June–July 2026 summer biomedical engineering internship in the Medical "
                "Intensive Care Unit of M’hamed Bourguiba Regional Hospital in Kef, Tunisia, where she developed the SepsisDefender prototype "
                "interfacing an EDAN patient monitor with XGBoost risk estimation. Any additional roles are marked as pending.",
                [
                    UIActionHint(type="navigate", target="experience", label="Open Experience Section"),
                    UIActionHint(type="open_project", target="sepsis-defender", label="Inspect SepsisDefender"),
                ],
            )

        if topic == "achievements":
            return (
                f"{prefix}A dedicated Achievements and Certifications section is ready in Abir's portfolio. Because no awards, certificates, "
                "or publications are listed on her public GitHub profile yet, those entries remain honestly marked as pending until Abir verifies them.",
                [UIActionHint(type="navigate", target="achievements", label="Open Achievements Section")],
            )

        if topic == "contact":
            return (
                f"{prefix}Recruiters and research supervisors can inspect Abir's repositories on GitHub at github.com/abirounifi or open her "
                "LinkedIn profile from the Contact section. Her direct email address and downloadable CV PDF are currently marked as pending, "
                "and a small LinkedIn URL slug discrepancy between the supplied link and GitHub is flagged for confirmation.",
                [UIActionHint(type="navigate", target="contact", label="Open Contact Section")],
            )

        if topic == "verified":
            return (
                f"{prefix}Verified data in this portfolio comes directly from Abir Ounifi's public GitHub profile and 10 public repositories: "
                "her name, INTeK Université de Jendouba affiliation, MICU hospital summer internship, and all documented project tools and metrics. "
                "Unverified details—such as direct email, CV PDF, GPA, languages, and certifications—remain explicitly flagged as pending.",
                [UIActionHint(type="navigate", target="about", label="Review Verified Profile")],
            )

        return (
            f"I'm {name}'s AI portfolio assistant. I have verified details on her final-year Biomedical Engineering profile at INTeK, "
            "her MICU hospital internship, and her 10 public GitHub projects across AI/ML, medical imaging, biosignals, and embedded systems. "
            "I don't have verified information to answer that specific question yet—feel free to ask about any of her projects or open the portfolio sections.",
            [
                UIActionHint(type="navigate", target="projects", label="Browse Projects"),
                UIActionHint(type="navigate", target="contact", label="Open Contact"),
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
            await asyncio.sleep(0.016)

        for action in actions:
            yield StreamEvent(type="action", action=action, provider=self.provider_id)

        yield StreamEvent(type="done", provider=self.provider_id)
