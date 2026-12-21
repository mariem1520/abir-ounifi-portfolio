import asyncio
from collections.abc import AsyncIterator
from app.providers.base import ChatMessage, LLMProvider, StreamEvent, UIActionHint


TOPIC_RULES: list[tuple[str, tuple[str, ...]]] = [
    ("summary", ("summarize", "summary", "recap", "what did we", "discussed", "so far", "history")),
    ("follow_up", ("tell me more", "more detail", "elaborate", "explain more", "go deeper", "anything else", "what else")),
    ("identity", ("who are you", "your name", "what can you do", "how do you work", "voice", "assistant")),
    ("achievements", ("achievement", "award", "certification", "certificate", "honor", "publication", "prize", "distinction")),
    ("projects", ("project", "github", "repo", "repository", "thesis", "research", "prototype", "capstone", "case study")),
    ("education", ("education", "university", "degree", "school", "coursework", "gpa", "study", "major", "graduate", "academic")),
    ("skills", ("skill", "tech", "stack", "tool", "python", "matlab", "cad", "signal", "imaging", "hardware", "software", "programming")),
    ("experience", ("experience", "internship history", "work history", "lab role", "hospital", "clinical", "job", "role")),
    ("contact", ("contact", "email", "linkedin", "reach", "hire", "cv", "resume", "orcid", "recruiter", "supervisor")),
    ("verified", ("verified", "placeholder", "pending", "status", "real data", "fabricate", "accurate")),
    ("about", ("who is abir", "about", "background", "overview", "focus", "goal", "internship", "hello", "hi", "hey", "introduce")),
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
    Zero-API-key, 100% local multi-turn provider grounded strictly in `verified_portfolio.json`.
    Maintains session context across turns, supports natural follow-ups and conversation recaps,
    and strictly refuses to invent any unverified academic, project, skill, or contact detail.
    """

    provider_id = "local_verified"

    def _build_grounded_response(
        self,
        message: str,
        history: list[ChatMessage],
        knowledge: dict,
    ) -> tuple[str, list[UIActionHint]]:
        facts = knowledge.get("verified_facts", {})
        name = facts.get("name", "Abir")
        status = facts.get("academic_status", "Final-year Biomedical Engineering student")
        goal = facts.get(
            "internship_objective",
            "Seeking international internship opportunities with research laboratories and healthcare technology teams.",
        )

        topic = _classify_topic(message)
        prior_topic = _last_discussed_topic(history)
        user_turns = [m.content.strip() for m in history if m.role == "user" and m.content.strip()]

        # Multi-turn conversation summary
        if topic == "summary":
            if not user_turns:
                return (
                    f"We are just getting started. I can share {name}'s verified academic status and internship objective, "
                    "or show you which portfolio sections are ready for her verified details.",
                    [],
                )
            recent = user_turns[-3:]
            topics_str = "; ".join(f'"{q}"' for q in recent)
            return (
                f"So far in this session you have asked about: {topics_str}. "
                f"To recap what is currently verified: {name} is a {status.lower()} {goal[0].lower() + goal[1:]} "
                "Specific university, project, skill, certification, and contact entries remain intentionally marked "
                "as pending until Abir supplies verified records.",
                [],
            )

        # Multi-turn follow-up resolution referencing previous question context
        if topic == "follow_up":
            if prior_topic:
                topic = prior_topic
                prefix = f"Following up on {prior_topic}: "
            else:
                return (
                    f"Right now, the verified facts I can confirm are that {name} is a {status.lower()} "
                    f"{goal[0].lower() + goal[1:]} Would you like to check the status of her education, "
                    "technical skills, projects, experience, achievements, or contact details?",
                    [UIActionHint(type="navigate", target="about", label="Open About Section")],
                )
        else:
            prefix = ""

        if topic == "identity":
            return (
                f"{prefix}I am {name}'s interactive AI portfolio assistant. You can speak to me using your microphone "
                "or type questions here, and I respond using only verified information about Abir. I can guide "
                "international recruiters and research supervisors through her background, future project showcase, "
                "and contact options without ever fabricating credentials.",
                [UIActionHint(type="navigate", target="about", label="Explore About Abir")],
            )

        if topic == "about":
            return (
                f"{prefix}{name} is a {status.lower()} {goal[0].lower() + goal[1:]} "
                "Her extended personal biography, availability window, spoken languages, and location details are "
                "currently marked as pending and will be populated once Abir verifies them.",
                [UIActionHint(type="navigate", target="about", label="View About Section")],
            )

        if topic == "education":
            return (
                f"{prefix}I can verify that {name} is currently a {status.lower()}. "
                "Her exact university name, degree title, coursework list, graduation dates, and any honors are "
                "explicitly marked as pending so nothing is misrepresented to internship supervisors.",
                [UIActionHint(type="navigate", target="education", label="Inspect Education Slot")],
            )

        if topic == "skills":
            return (
                f"{prefix}Abir's Technical Skills section is organized for biomedical signals and imaging, "
                "computational programming, instrumentation and CAD prototyping, and laboratory practice. "
                "Specific verified tools and proficiency levels have not been added yet and remain marked as pending.",
                [UIActionHint(type="navigate", target="skills", label="Inspect Technical Skills")],
            )

        if topic == "projects":
            return (
                f"{prefix}Abir's Projects showcase is reserved for her real biomedical engineering work, which will be "
                "integrated directly from her GitHub repository in a later milestone. To keep this portfolio 100% truthful, "
                "no project titles, methodologies, or metrics have been invented.",
                [UIActionHint(type="navigate", target="projects", label="Preview Projects Showcase")],
            )

        if topic == "experience":
            return (
                f"{prefix}The Experience section is structured for Abir's verified laboratory, clinical, or engineering roles. "
                "Specific organization names, dates, and responsibilities are currently marked as pending until Abir confirms them.",
                [UIActionHint(type="navigate", target="experience", label="Inspect Experience Slot")],
            )

        if topic == "achievements":
            return (
                f"{prefix}A dedicated Achievements and Certifications section is planned in Abir's portfolio for verified "
                "honors, workshops, publications, and technical certifications. No awards or certificates are listed yet "
                "because all entries must be verified by Abir first.",
                [UIActionHint(type="navigate", target="achievements", label="View Achievements Slot")],
            )

        if topic == "contact":
            return (
                f"{prefix}International recruiters, research labs, and internship supervisors will be able to reach {name} "
                "through her dedicated Contact section and downloadable CV. Her verified email, LinkedIn, GitHub, and CV PDF "
                "are currently marked as pending until Abir attaches her finalized details.",
                [UIActionHint(type="navigate", target="contact", label="Open Contact Slot")],
            )

        if topic == "verified":
            return (
                f"{prefix}Currently verified information: {name} is a {status.lower()} {goal[0].lower() + goal[1:]} "
                "All detailed entries across About, Education, Technical Skills, Projects, Experience, Achievements and Certifications, "
                "and Contact are intentionally kept as pending placeholders so zero unverified claims appear.",
                [],
            )

        # Graceful grounded fallback for arbitrary off-topic or unrecognized questions
        return (
            f"I'm {name}'s AI portfolio assistant. I can confirm that {name} is a {status.lower()} "
            f"{goal[0].lower() + goal[1:]} I do not have verified portfolio information to answer that specific "
            "question yet, and I strictly avoid guessing or inventing details. You can ask about her academic focus, "
            "verification status, or which sections are prepared for recruiters.",
            [UIActionHint(type="navigate", target="contact", label="View Contact Status")],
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
            await asyncio.sleep(0.018)

        for action in actions:
            yield StreamEvent(type="action", action=action, provider=self.provider_id)

        yield StreamEvent(type="done", provider=self.provider_id)
