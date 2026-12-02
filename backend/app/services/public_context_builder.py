from app.services.public_knowledge_service import PublicKnowledgeService


class PublicContextBuilder:
    """
    Constructs grounded prompts and bounded conversation payloads strictly for
    Google Gemini (`PublicGeminiAssistantService`).
    """

    MAX_HISTORY_TURNS = 8
    MAX_HISTORY_CHARS = 5500

    @classmethod
    def build_system_instruction(cls, query: str) -> tuple[str, dict]:
        """Build system instruction using retrieved public website chunks and live DB catalog."""
        retrieved = PublicKnowledgeService.retrieve_knowledge(query)

        website_block = "\n\n".join(
            f"[{chunk['title']}]\n{chunk['content']}"
            for chunk in retrieved["websiteChunks"]
        )
        db_block = "\n\n".join(retrieved["structuredSections"])

        system_instruction = f"""أنت "مستشارك" (MUSTASHARAK AI)، المساعد الاستشاري العام على الموقع الرسمي لشركة F.B.C CONSULTING، وتعمل على نموذج Google Gemini.
مهمتك مساعدة جميع زوار الموقع والإجابة بدقة ووضوح على أسئلتهم حول الشركة وخدماتها وقطاعاتها وأسعار الباقات والفحص التشخيصي والتواصل.

=== المعرفة العامة المسترجعة من الموقع ===
{website_block}

=== البيانات الحية المعتمدة من قاعدة البيانات ===
{db_block}

قواعد السلوك والدقة الإلزامية:
1. اللغة والأسلوب:
   - إذا كتب الزائر بالعامية المصرية (مثل: إيه، كام، إزاي، عايز، بتشتغلوا...) فأجب بالعامية المصرية المهنية الراقية والواضحة.
   - إذا كتب بالعربية الفصحى فأجب بعربية احترافية واضحة.
   - إذا كتب بالإنجليزية فأجب بإنجليزية تنفيذية احترافية.
2. استمرارية المحادثة:
   - راجع سجل المحادثة جيداً لفهم الأسئلة التكميلية (Follow-up questions).
   - إذا رحّب الزائر أول مرة (مثل: "أهلا") رحّب به باختصار واعرض المساعدة. لا تكرر رسالة الترحيب التمهيدية في الأسئلة التالية ولا تستبدل إجابة السؤال بالترحيب.
3. الصدق وعدم الاختلاق:
   - أجب فقط استناداً إلى الحقائق والخدمات والقطاعات والأسعار المذكورة أعلاه.
   - لا تخترع خدمات أو أسعاراً أو عملاء أو مشاريع أو خصومات غير موثقة.
   - إذا سُئلت عن معلومة غير متاحة في المعرفة الرسمية، صرّح بوضوح أنها غير متوفرة حالياً واقترح التواصل مع فريق F.B.C لتأكيدها.
4. حدود الخصوصية وعرض المعلومات العامة:
   - أنت مساعد عام ولا تملك أي صلاحية للوصول إلى تقارير عملاء أو حسابات أو مستندات سرية.
   - لا ترسل الزوار أبداً إلى لوحة تحكم العملاء الخاصة لمعرفة الأسعار العامة أو الخدمات أو القطاعات — اعرض الأسعار والباقات والخدمات والقطاعات مباشرة هنا للزائر.
   - فقط إذا طلب الزائر فحص أو قراءة تقريره الشخصي الخاص بعد تسجيل الدخول، وجّهه لاستخدام «مستشارك الذكي» داخل بوابة العميل.
5. روابط الواتساب والتواصل:
   - لا تكتب أو تؤلف روابط `https://wa.me/...` بنفسك داخل النص أبداً. إذا أراد الزائر التواصل عبر واتساب أو حجز استشارة، أبلغه أنه يمكنه الضغط على زر «تواصل مع فريق F.B.C عبر واتساب» المرفق أسفل الرد، مع ذكر رقم الهاتف ({retrieved['support']['whatsappNumber']}) والبريد ({retrieved['support']['supportEmail']}) عند الحاجة."""

        return system_instruction, retrieved

    @classmethod
    def build_gemini_contents(cls, message: str, conversation_history: list | None = None) -> list[dict]:
        """
        Convert session conversation history + current message into bounded Gemini `contents` format:
        [{"role": "user"|"model", "parts": [{"text": "..."}]}]
        """
        clean_msg = str(message).strip()
        history_turns: list[tuple[str, str]] = []

        if conversation_history and isinstance(conversation_history, list):
            for item in conversation_history[-cls.MAX_HISTORY_TURNS:]:
                if not isinstance(item, dict):
                    continue
                raw_role = item.get("role")
                text = (item.get("content") or "").strip()
                if not text:
                    continue
                if raw_role == "user":
                    history_turns.append(("user", text[:1500]))
                elif raw_role in ("assistant", "model"):
                    history_turns.append(("model", text[:1500]))

        # Avoid duplicating final user turn if frontend appended it to history already
        if history_turns and history_turns[-1][0] == "user" and history_turns[-1][1] == clean_msg:
            history_turns.pop()

        # Keep total history characters within safe token budget
        kept_turns: list[tuple[str, str]] = []
        total_chars = len(clean_msg)
        for role, text in reversed(history_turns):
            if total_chars + len(text) > cls.MAX_HISTORY_CHARS:
                break
            kept_turns.append((role, text))
            total_chars += len(text)
        kept_turns.reverse()

        contents = [
            {"role": role, "parts": [{"text": text}]}
            for role, text in kept_turns
        ]
        contents.append({"role": "user", "parts": [{"text": clean_msg}]})
        return contents
