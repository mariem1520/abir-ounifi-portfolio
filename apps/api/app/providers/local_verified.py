import asyncio
from collections.abc import AsyncIterator
from app.providers.base import ChatMessage, LLMProvider, StreamEvent, UIActionHint


class LocalVerifiedProvider(LLMProvider):
    """
    Zero-API-key deterministic provider grounded strictly in `verified_portfolio.json`.
    Ensures the portfolio assistant works reliably out of the box without paid credentials
    and never fabricates unverified academic or personal information.
    """

    provider_id = "local_verified"

    def _build_grounded_response(self, message: str, knowledge: dict) -> tuple[str, list[UIActionHint]]:
        q = message.lower().strip()
        facts = knowledge.get("verified_facts", {})
        name = facts.get("name", "Abir")
        status = facts.get("academic_status", "Final-year Biomedical Engineering student")
        goal = facts.get("internship_objective", "Seeking international internship opportunities.")

        if any(k in q for k in ("who", "about", "overview", "focus", "goal", "internship", "hello", "hi")):
            return (
                f"Hello — I'm {name}'s AI portfolio assistant. {name} is a {status.lower()} "
                f"{goal[0].lower() + goal[1:]} "
                "Detailed biographical notes, university records, and availability dates are currently marked as "
                "placeholders and will appear here as soon as Abir adds verified information.",
                [UIActionHint(type="navigate", target="about", label="Preview About Section")],
            )

        if any(k in q for k in ("project", "research", "thesis", "publication", "lab")):
            return (
                f"The Academic Projects and Research Interests sections are structured and ready for {name}'s "
                "verified case studies, methodologies, and outcomes. Because I only report verified information, "
                "I will not invent project titles or lab results—those entries are currently marked as [PLACEHOLDER] "
                "until Abir populates them.",
                [UIActionHint(type="navigate", target="projects", label="Inspect Projects Structure")],
            )

        if any(k in q for k in ("skill", "tech", "tool", "python", "matlab", "education", "university", "gpa", "experience")):
            return (
                f"I can confirm that {name} is a {status.lower()}. Specific verified coursework, technical skill "
                "proficiencies, and laboratory or industry experience entries have not been populated yet and are "
                "explicitly labeled as [PLACEHOLDER] so nothing is misrepresented to recruiters.",
                [UIActionHint(type="navigate", target="skills", label="Inspect Skills Matrix")],
            )

        if any(k in q for k in ("cv", "resume", "contact", "email", "linkedin", "reach", "hire")):
            return (
                f"Dedicated CV / Resume and Contact sections are prepared for international recruiters and "
                f"internship supervisors to reach {name}. Direct email, professional profile links, and the final "
                "downloadable CV PDF are currently marked as [PLACEHOLDER] awaiting Abir's verified files.",
                [UIActionHint(type="navigate", target="contact", label="Open Contact Slot")],
            )

        if any(k in q for k in ("verified", "placeholder", "data", "status")):
            return (
                f"Currently verified facts: {name} is a {status.lower()} seeking international internship "
                "opportunities. All remaining portfolio sections (About, Education, Technical Skills, Academic Projects, "
                "Research Interests, Experience, CV, and Contact) intentionally use clearly flagged [PLACEHOLDER] "
                "entries so zero information is fabricated.",
                [],
            )

        return (
            f"I'm {name}'s AI portfolio assistant. I can confirm that {name} is a {status.lower()} "
            "seeking international internship opportunities. For your specific question, Abir hasn't added "
            "verified details to this portfolio yet—I strictly avoid guessing or fabricating credentials.",
            [UIActionHint(type="navigate", target="contact", label="View Contact Placeholders")],
        )

    async def stream_reply(
        self,
        user_message: str,
        history: list[ChatMessage],
        knowledge: dict,
    ) -> AsyncIterator[StreamEvent]:
        _ = history
        reply_text, actions = self._build_grounded_response(user_message, knowledge)
        words = reply_text.split(" ")

        for idx, word in enumerate(words):
            suffix = " " if idx < len(words) - 1 else ""
            yield StreamEvent(type="token", content=f"{word}{suffix}")
            await asyncio.sleep(0.022)

        for action in actions:
            yield StreamEvent(type="action", action=action)

        yield StreamEvent(type="done")
