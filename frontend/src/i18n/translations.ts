export type Language = 'ar' | 'en';

export const translations = {
  ar: {
    brand: {
      name: "F.B.C CONSULTING",
      subtitle: "استشارات التطوير والاستثمار العقاري",
      tagline: "BUILD BETTER TOMORROW",
      keywords: "INSIGHT | INVESTMENT | GROWTH",
      keywordsAr: "رؤية استراتيجية | استثمار مستدام | نمو مؤسسي",
    },
    nav: {
      home: "الرئيسية",
      about: "عن F.B.C",
      expertise: "مجالات الخبرة",
      approach: "منهجيتنا",
      cgios: "منظومة CGI-OS™",
      portfolio: "ملف الأعمال",
      contact: "تواصل معنا",
      login: "تسجيل الدخول",
      createAccount: "إنشاء حساب",
      langSwitch: "English",
      menuOpen: "فتح القائمة",
      menuClose: "إغلاق القائمة"
    },
    intro: {
      skip: "تخطي المقدمة",
      loading: "جاري التحميل..."
    },
    hero: {
      badge: "INSIGHT | INVESTMENT | GROWTH",
      slogan: "BUILD BETTER TOMORROW",
      brandName: "F.B.C CONSULTING",
      headline: "اكتشف أين تتسرب إيراداتك، وكيف توقفها",
      subheadline: "بناء أعمال أفضل، تحقيق نمو مستدام.",
      subtext: "نساعدك على اكتشاف فرص النمو، وتحسين كفاءة أعمالك، واتخاذ قرارات استثمارية أكثر ذكاءً من خلال حلول استشارية مبنية على التحليل والخبرة.",
      primaryBtn: "احجز جلسة تشخيص",
      exploreBtn: "استكشف منهجيتنا",
      scrollHint: "اكتشف مسار النمو"
    },
    about: {
      badge: "عن F.B.C",
      title: "BEYOND CONSULTING. TOWARDS MEASURABLE GROWTH.",
      titleAr: "ما وراء الاستشارات التقليدية.. نحو نمو ملموس وقابل للقياس",
      p1: "تركز F.B.C على مساعدة المؤسسات والشركات العقارية على فهم أداء أعمالها التجاري بعمق، ورصد الاختناقات ومواضع تسريب الإيرادات، وتصميم مسارات تنفيذية واضحة تضمن استدامة الأرباح.",
      p2: "معظم المطورين وشركات التسويق العقاري يمتلكون بالفعل أنظمة CRM وميزانيات تسويقية نشطة وفرق مبيعات — ومع ذلك، تظل الإدارة تفتقر إلى الرؤية الدقيقة: أين يُفقد العائد تحديداً؟ هنا تكمن قوة حلولنا التشخيصية المتقدمة.",
      principlesBadge: "المبادئ الاستراتيجية الثلاثة لـ F.B.C",
      principle1: {
        title: "INSIGHT",
        titleAr: "الرؤية العميقة",
        desc: "فهم الجذور الحقيقية للاختناقات التجارية وراء أرقام الـ CRM الظاهرية."
      },
      principle2: {
        title: "INVESTMENT",
        titleAr: "الاستثمار الموجه",
        desc: "توجيه الإنفاق التسويقي وموارد فريق المبيعات نحو القنوات الأعلى عائداً."
      },
      principle3: {
        title: "GROWTH",
        titleAr: "النمو المستدام",
        desc: "بناء منظومة تجارية قابلة للتوسع تحقق إيرادات يمكن التنبؤ بها بدقة."
      }
    },
    expertise: {
      badge: "القطاعات الموثقة",
      title: "مجالات الخبرة والقطاعات المخدومة",
      subtitle: "حلول استشارية متخصصة ومصممة للقطاعات الموثقة في ملف أعمالنا الرسمي والتي تدير عمليات بيعية واستثمارية نشطة.",
      sectors: [
        {
          id: "developers",
          title: "المطورون العقاريون",
          titleEn: "Real Estate Developers",
          desc: "تشخيص تجاري شامل للمشروعات الكبرى، وتدقيق مسار العميل من الحجز المبدئي حتى توقيع العقد، وإيقاف تسريب الإيرادات في التدفقات النقدية.",
          tag: "Property Developers & Master Planners"
        },
        {
          id: "brokerages",
          title: "شركات الوساطة والتسويق العقاري",
          titleEn: "Real Estate Brokerages",
          desc: "تسريع وتيرة حركة الصفقات (Deal Velocity)، ورفع معدل تحويل الـ Leads، ومضاعفة إنتاجية مسؤولي المبيعات عبر شبكات التسويق.",
          tag: "Brokerage Networks & Sales Agencies"
        },
        {
          id: "enterprises",
          title: "المؤسسات التجارية والاستثمارية",
          titleEn: "Commercial & Investment Enterprises",
          desc: "تدقيق القمع البيعي للشركات الاستثمارية، وربط ميزانيات الاستحواذ بالعائد الفعلي على الاستثمار، وضمان دقة التنبؤ المالي المستقبلي.",
          tag: "Commercial Holdings & Investment Funds"
        }
      ]
    },
    approach: {
      badge: "منهجية العمل",
      title: "OUR APPROACH TO BUSINESS GROWTH",
      titleAr: "منهجيتنا لتحقيق نمو الأعمال المستدام",
      subtitle: "Insight. Intelligence. Performance.",
      subtitleAr: "الرؤية. الذكاء التجاري. الأداء.",
      intro: "لا نعتمد على الافتراضات أو التقارير النظرية؛ منهجيتنا تحول البيانات الخام إلى ذكاء تجاري تنفيذي يمكن الإدارة من اتخاذ قرارات دقيقة وسريعة.",
      steps: [
        {
          num: "01",
          step: "Input → Diagnose → Score",
          nameAr: "المدخلات ← التشخيص ← النتيجة القياسية",
          desc: "استيعاب بيانات الـ CRM، وميزانيات التسويق، وسجلات نشاط فريق المبيعات، ومراحل خط الصفقات لتشخيص الأداء ومنح المؤسسة Commercial Growth Score موحد.",
          highlight: "تقييم شامل لمحرك الإيرادات"
        },
        {
          num: "02",
          step: "Root Cause → Prioritize → Recommend",
          nameAr: "الجذور ← ترتيب الأولويات ← التوصيات التنفيذية",
          desc: "تحديد مواضع تسريب الإيرادات بدقة، وترتيب الاختناقات بحسب درجة تأثيرها المالي، وتقديم خطة توصيات تنفيذية محددة للقيادة.",
          highlight: "معالجة الأسباب الجذرية لا الأعراض"
        },
        {
          num: "03",
          step: "Execute → KPI Dashboard → Re-Diagnose",
          nameAr: "التنفيذ ← لوحة المؤشرات ← إعادة التشخيص الدوري",
          desc: "تنفيذ التوصيات ومتابعتها عبر مؤشرات الأداء الحية على لوحة القيادة التنفيذية، وإعادة الفحص الدوري لسد فجوات الأداء المتكررة.",
          highlight: "مساءلة مستمرة وتحسين متواصل"
        }
      ]
    },
    cgios: {
      badge: "نظام التشغيل التجاري المعتمد",
      title: "CGI-OS™ — Commercial Growth Intelligence",
      subtitle: "منظومة ذكاء النمو التجاري المقدمة بالتعاون مع FAIR BEST",
      quote: "نظام الـ CRM يسجل ما حدث بالفعل.. أما CGI-OS™ فيكشف لك أين ولماذا تتسرب الإيرادات، وما الذي ينبغي فعله بالضبط.",
      leakageHeading: "أين تتسرب الإيرادات؟ (4 Revenue Leakage Points)",
      leakagePoints: [
        {
          id: "leak-1",
          title: "جودة العملاء والمتابعة (Lead Quality & Follow-Up)",
          desc: "دخول عملاء غير مؤهلين لخط الصفقات وبطء المتابعة مما يسمح للعملاء بالبرود والابتعاد قبل التحويل."
        },
        {
          id: "leak-2",
          title: "إنتاجية فريق المبيعات (Salesperson Productivity)",
          desc: "انخفاض معدلات النشاط اليومي، وتفاوت التواصل، وتقادم الصفقات مما يؤدي لتباطؤ الإغلاق وهبوط مخرجات الفريق."
        },
        {
          id: "leak-3",
          title: "نسب التحويل وعائد المصادر (Conversion & Source ROI)",
          desc: "هبوط التحويل بين مراحل القمع، والإنفاق على مصادر إعلانية ضعيفة المردود يستنزف ميزانيات التسويق والمبيعات."
        },
        {
          id: "leak-4",
          title: "خط الصفقات والتنبؤ المالي (Pipeline & Revenue Forecast)",
          desc: "ركود الصفقات وعدم دقة التنبؤ المالي يحرم القيادة من الرؤية الواضحة للتدفقات النقدية المستقبلية."
        }
      ],
      modulesHeading: "وحدات الذكاء التنفيذي (Executive Intelligence Modules)",
      modules: [
        {
          num: "01",
          title: "جودة العملاء ومصادر الجذب",
          titleEn: "Lead & Source Quality",
          desc: "تقييم جودة الـ Leads بحسب القناة والحملة ورصد مصادر التحويل الحقيقي مقابل الميزانيات المهدورة."
        },
        {
          num: "02",
          title: "المتابعة وإنتاجية المبيعات",
          titleEn: "Follow-Up & Sales Productivity",
          desc: "تتبع سرعة الاستجابة، ومعدل تكرار التواصل، وكشف فجوات الإنتاجية الفردية للمسؤولين."
        },
        {
          num: "03",
          title: "ذكاء خط الصفقات والتحويل",
          titleEn: "Pipeline & Conversion Intelligence",
          desc: "مراقبة تقادم المراحل البيعية وسرعة دوران الصفقات لاكتشاف أين تتعطل الفرص."
        },
        {
          num: "04",
          title: "التنبؤ بالإيرادات ورصد التسريب",
          titleEn: "Forecast & Revenue Leakage",
          desc: "مقارنة المستهدف بالفعلي، ورفع دقة التوقع المالي، ورسم خريطة التسريب عبر القمع كاملاً."
        }
      ]
    },
    portfolio: {
      badge: "ملف الأعمال التنفيذي",
      title: "OUR PORTFOLIO & ENGAGEMENT HIGHLIGHTS",
      titleAr: "أبرز ملامح ملف الأعمال ونموذج التعاقد",
      subtitle: "How F.B.C & CGI-OS™ Create Tangible Enterprise Value",
      subtitleAr: "كيف تخلق F.B.C بالشراكة مع FAIR BEST قيمة تجارية حقيقية وملموسة",
      phasesHeading: "نموذج التعاقد الميداني (Engagement Model)",
      phases: [
        {
          phase: "Phase 1",
          name: "التشخيص التجاري (Commercial Diagnostic)",
          time: "جلسة تنفيذية من 30 إلى 45 دقيقة",
          desc: "جلسة مكثفة لتقييم محرك الإيرادات، وتحديد أولويات التحرك، واستلام Commercial Growth Score وخريطة Revenue Leakage Map."
        },
        {
          phase: "Phase 2",
          name: "التجربة الاسترشادية المدفوعة (14-Day Paid Pilot)",
          time: "14 يوماً من العمل الميداني المباشر",
          desc: "ربط البيانات الحية حتى 3 مشروعات أو وحدات عمل، وتدقيق سجلات 90 يوماً سابقة، واستلام لوحة المؤشرات وخطة العمل التنفيذية."
        },
        {
          phase: "Phase 3",
          name: "التطبيق الكامل للأنظمة (Full Implementation)",
          time: "تطبيق مؤسسي شامل",
          desc: "تفعيل كافة وحدات الذكاء التجاري، وتشغيل لوحات قياس الأداء وتوصيات الأولويات الدورية."
        },
        {
          phase: "Phase 4",
          name: "ذكاء الإيرادات الدوري (Monthly Revenue Intelligence)",
          time: "شراكة استشارية مستمرة",
          desc: "إعادة تشخيص مستمرة، ومتابعة دقيقة لمؤشرات الـ KPIs، وتحديث دوري لتوقعات الإيرادات وضمان المساءلة التجارية."
        }
      ],
      valueHeading: "ما الذي تجنيه القيادة التنفيذية؟",
      values: [
        {
          title: "تشخيص أسرع للفاقد",
          desc: "معرفة أين تتسرب الإيرادات بالضبط دون انتظار أسابيع من التقارير المجزأة."
        },
        {
          title: "أولويات واضحة للحسم",
          desc: "تحديد الاختناقات الأكثر تأثيراً للبدء بمعالجتها فوراً وتوجيه الفريق بكفاءة."
        },
        {
          title: "مساءلة ورؤية متكاملة",
          desc: "رؤية تجارية شاملة عبر المبيعات والتسويق مع تحديد مسؤولية واضحة لكل مرحلة."
        }
      ],
      downloadDocTitle: "تحميل الملف التعريفي الأصلي للشركة",
      downloadDocSubtitle: "يمكنك تنزيل الوثيقة الرسمية الأصلية (CGI-OS™ Commercial Growth Intelligence Deck) بصيغة PDF",
      downloadBtn: "تحميل ملف الشركة (PDF)"
    },
    mustasharak: {
      triggerTitle: "مستشارك الذكي",
      triggerBadge: "متصل الآن",
      chatHeader: "مستشارك | MUSTASHARAK AI",
      chatSubtitle: "المستشار التجاري الذكي لـ F.B.C",
      welcomeGreeting: "أهلاً بيك! أنا مستشارك من F.B.C.",
      welcomeBody: "أقدر أساعدك تفهم تحديات البيزنس بتاعك، وتكتشف فرص جديدة لتحسين الأداء والنمو التجاري. احكيلي عن شركتك أو اسألني عن أي حاجة شاغلة بالك.",
      inputPlaceholder: "اكتب استفسارك هنا (مثال: عندي مشكلة في تحويل الـ Leads لمبيعات)...",
      send: "إرسال",
      newChat: "محادثة جديدة",
      copy: "نسخ الرد",
      copied: "تم النسخ!",
      thinking: "مستشارك يحلل سؤالك...",
      suggestedTitle: "أسئلة مقترحة للبدء:",
      prompts: [
        "عندي مشكلة في المبيعات.",
        "عايز أطور أداء شركتي.",
        "إزاي أحسن أداء فريق المبيعات؟",
        "عايز أفهم خدمات F.B.C.",
        "Explain CGI-OS™ to me."
      ],
      disclaimer: "مستشارك يقدم استشارات مبنية على منهجية F.B.C الموثقة. متاح مجاناً لكافة الزوار دون الحاجة لتسجيل مسبق."
    },
    cta: {
      title: "YOUR NEXT STAGE OF GROWTH STARTS HERE.",
      titleAr: "مرحلتك القادمة من النمو تبدأ من هنا",
      description: "Let's understand your business, identify opportunities, and build a clearer path forward.",
      descAr: "دعنا نفحص محرك أعمالك التجاري، ونحدد مواضع التسريب بدقة، ونبني معاً مساراً واضحاً نحو نمو مستدام وقابل للقياس.",
      createAccountBtn: "إنشاء حسابك الآن",
      contactBtn: "تواصل مع F.B.C مباشرة"
    },
    footer: {
      aboutText: "F.B.C استشارات التطوير العقاري وإدارة النمو التجاري. نقدم حلولاً استراتيجية وتشخيصاً تنفيذياً مبنياً على البيانات لتحقيق أفضل عائد على الاستثمار.",
      quickLinks: "روابط سريعة",
      contactTitle: "معلومات التواصل الرسمية",
      phone: "+20 1015494200",
      email: "executive@fairbest.com",
      portal: "cgi-os.fairbest.com",
      website: "www.fairbest.com",
      social: "@cgi-os.fairbest",
      rights: "جميع الحقوق محفوظة © 2026 لشركة F.B.C — Real Estate Consulting بالتعاون مع FAIR BEST.",
      disclaimer: "CGI-OS™ هي علامة ومنهجية تجارية مرخصة. تم تصميم هذا الموقع بأعلى معايير الحماية والأداء."
    },
    auth: {
      loginTitle: "تسجيل الدخول",
      loginSubtitle: "الوصول إلى بوابة العملاء ومؤشرات الأداء التنفيذية",
      registerTitle: "إنشاء حساب جديد",
      registerSubtitle: "سجل بيانات مؤسستك للتحضير لمرحلة الفحص التشخيصي المتقدم",
      fullName: "الاسم بالكامل",
      fullNamePlaceholder: "أدخل اسمك الكريم",
      phone: "رقم الهاتف / الواتساب",
      phonePlaceholder: "+20 1XXXXXXXXX",
      email: "البريد الإلكتروني المهني",
      emailPlaceholder: "name@company.com",
      password: "كلمة المرور",
      confirmPassword: "تأكيد كلمة المرور",
      rememberMe: "تذكر بياناتي",
      submitLogin: "دخول إلى النظام",
      submitRegister: "إنشاء الحساب والمتابعة",
      haveAccount: "لديك حساب بالفعل؟ تسجيل الدخول",
      noAccount: "ليس لديك حساب؟ أنشئ حسابك الآن",
      close: "إغلاق",
      phaseNote: "ملاحظة: سيتم تفعيل استبيان التقييم التجاري الموسع والفحص الميداني داخل لوحة التحكم بعد تأكيد الحساب."
    }
  },
  en: {
    brand: {
      name: "F.B.C CONSULTING",
      subtitle: "Consulting",
      tagline: "BUILD BETTER TOMORROW",
      keywords: "INSIGHT | INVESTMENT | GROWTH",
      keywordsAr: "INSIGHT | INVESTMENT | GROWTH",
    },
    nav: {
      home: "Home",
      about: "About",
      expertise: "Expertise",
      approach: "Our Approach",
      cgios: "CGI-OS™",
      portfolio: "Portfolio",
      contact: "Contact",
      login: "Login",
      createAccount: "Create Account",
      langSwitch: "العربية",
      menuOpen: "Open Menu",
      menuClose: "Close Menu"
    },
    intro: {
      skip: "Skip Intro",
      loading: "Loading..."
    },
    hero: {
      badge: "INSIGHT | INVESTMENT | GROWTH",
      slogan: "BUILD BETTER TOMORROW",
      brandName: "F.B.C CONSULTING",
      headline: "Discover Where Your Revenue Leaks, and How to Stop It",
      subheadline: "Building Better Business, Creating Sustainable Growth.",
      subtext: "We help organizations identify untapped growth opportunities, optimize commercial efficiency, and make sharper investment decisions through analytical rigor and proven expertise.",
      primaryBtn: "Book Diagnostic Session",
      exploreBtn: "Explore Our Methodology",
      scrollHint: "Discover The Growth Pathway"
    },
    about: {
      badge: "About F.B.C",
      title: "BEYOND CONSULTING. TOWARDS MEASURABLE GROWTH.",
      titleAr: "BEYOND CONSULTING. TOWARDS MEASURABLE GROWTH.",
      p1: "F.B.C is focused on helping organizations understand their business performance, identify commercial constraints, and build clearer pathways toward sustainable growth.",
      p2: "Most real-estate developers and brokerages already have CRM systems, marketing spend, and active sales teams. Yet management still cannot answer: Where exactly is revenue being lost? CRM tools report activity — CGI-OS™ reveals why revenue is leaking and what to do about it.",
      principlesBadge: "Three Core Brand Principles",
      principle1: {
        title: "INSIGHT",
        titleAr: "INSIGHT",
        desc: "Diagnosing root commercial constraints that standard CRM dashboards fail to surface."
      },
      principle2: {
        title: "INVESTMENT",
        titleAr: "INVESTMENT",
        desc: "Allocating sales team energy and marketing capital exclusively toward high-conversion channels."
      },
      principle3: {
        title: "GROWTH",
        titleAr: "GROWTH",
        desc: "Constructing scalable commercial engines that deliver predictable, sustained revenue."
      }
    },
    expertise: {
      badge: "Documented Sectors",
      title: "Documented Business Sectors & Expertise",
      subtitle: "Tailored consulting solutions for organizations managing active sales pipelines and revenue operations.",
      sectors: [
        {
          id: "developers",
          title: "Real Estate Developers",
          titleEn: "Real Estate Developers",
          desc: "Full commercial diagnostic for residential and mixed-use developers, mapping revenue leakage from reservation to contract execution.",
          tag: "Property Developers & Master Planners"
        },
        {
          id: "brokerages",
          title: "Real Estate Brokerages",
          titleEn: "Real Estate Brokerages",
          desc: "Pipeline deal velocity acceleration, lead qualification auditing, and salesperson productivity index for brokerage networks.",
          tag: "Brokerage Networks & Sales Agencies"
        },
        {
          id: "enterprises",
          title: "Commercial & Investment Enterprises",
          titleEn: "Commercial & Investment Enterprises",
          desc: "Comprehensive funnel auditing and channel ROI ranking for organizations with active enterprise sales teams.",
          tag: "Commercial Holdings & Investment Funds"
        }
      ]
    },
    approach: {
      badge: "Our Methodology",
      title: "OUR APPROACH TO BUSINESS GROWTH",
      titleAr: "OUR APPROACH TO BUSINESS GROWTH",
      subtitle: "Insight. Intelligence. Performance.",
      subtitleAr: "Insight. Intelligence. Performance.",
      intro: "We replace assumptions with structured diagnostic rigor. Our commercial intelligence framework transforms fragmented CRM data into high-conviction executive decisions.",
      steps: [
        {
          num: "01",
          step: "Input → Diagnose → Score",
          nameAr: "Input → Diagnose → Score",
          desc: "Raw CRM data, marketing spend, sales activity and pipeline records are ingested. CGI-OS diagnoses commercial performance and assigns a Commercial Growth Score.",
          highlight: "Comprehensive Revenue Engine Assessment"
        },
        {
          num: "02",
          step: "Root Cause → Prioritize → Recommend",
          nameAr: "Root Cause → Prioritize → Recommend",
          desc: "The system identifies where revenue is leaking, ranks constraints by impact, and surfaces precise, actionable recommendations for the executive team.",
          highlight: "Root-Cause Clarity Over Symptoms"
        },
        {
          num: "03",
          step: "Execute → KPI Dashboard → Re-Diagnose",
          nameAr: "Execute → KPI Dashboard → Re-Diagnose",
          desc: "Recommendations are executed, tracked against KPIs on the executive dashboard, and the cycle re-diagnoses continuously to close recurring performance gaps.",
          highlight: "Continuous Performance Accountability"
        }
      ]
    },
    cgios: {
      badge: "Proprietary Methodology",
      title: "CGI-OS™ — Commercial Growth Intelligence",
      subtitle: "Commercial Growth Intelligence Operating System Presented by FAIR BEST",
      quote: "Your CRM records what happened. CGI-OS™ reveals why revenue is leaking — and what to do about it.",
      leakageHeading: "Where Revenue Leaks (4 Core Friction Points)",
      leakagePoints: [
        {
          id: "leak-1",
          title: "Lead Quality & Follow-Up",
          desc: "Unqualified leads enter the pipeline and slow follow-up allows prospects to go cold before conversion."
        },
        {
          id: "leak-2",
          title: "Salesperson Productivity",
          desc: "Low activity rates, inconsistent outreach, and pipeline aging erode deal velocity and team output."
        },
        {
          id: "leak-3",
          title: "Conversion & Source ROI",
          desc: "Poor stage-to-stage conversion and underperforming lead sources drain marketing and sales budgets."
        },
        {
          id: "leak-4",
          title: "Pipeline & Revenue Forecast",
          desc: "Stagnant pipeline stages and inaccurate forecasts leave management without reliable revenue visibility."
        }
      ],
      modulesHeading: "Executive Intelligence Modules",
      modules: [
        {
          num: "01",
          title: "Lead & Source Quality",
          titleEn: "Lead & Source Quality",
          desc: "Score lead quality by source, channel, and campaign. Identify which sources drive conversion vs. wasted spend."
        },
        {
          num: "02",
          title: "Follow-Up & Sales Productivity",
          titleEn: "Follow-Up & Sales Productivity",
          desc: "Track response time, follow-up frequency, and rep activity levels to expose productivity gaps."
        },
        {
          num: "03",
          title: "Pipeline & Conversion Intelligence",
          titleEn: "Pipeline & Conversion Intelligence",
          desc: "Monitor pipeline aging, stage conversion rates, and deal velocity to detect where opportunities stall."
        },
        {
          num: "04",
          title: "Forecast & Revenue Leakage",
          titleEn: "Forecast & Revenue Leakage",
          desc: "Target vs. actual tracking, revenue forecast accuracy, and leakage mapping across the full commercial funnel."
        }
      ]
    },
    portfolio: {
      badge: "Portfolio & Deliverables",
      title: "OUR PORTFOLIO & ENGAGEMENT HIGHLIGHTS",
      titleAr: "OUR PORTFOLIO & ENGAGEMENT HIGHLIGHTS",
      subtitle: "How F.B.C & CGI-OS™ Create Tangible Enterprise Value",
      subtitleAr: "How F.B.C & CGI-OS™ Create Tangible Enterprise Value",
      phasesHeading: "The 4-Phase Engagement Model",
      phases: [
        {
          phase: "Phase 1",
          name: "Commercial Diagnostic",
          time: "30–45 Minute Executive Session",
          desc: "Receive your quantified Commercial Growth Score and visual Revenue Leakage Map with immediate top priorities."
        },
        {
          phase: "Phase 2",
          name: "14-Day Paid Pilot",
          time: "14 Days Live Implementation",
          desc: "Live data integration across up to 3 projects, 90-day historical CRM audit, Executive Dashboard, and prioritized action plan."
        },
        {
          phase: "Phase 3",
          name: "Full Implementation",
          time: "Enterprise Rollout",
          desc: "Deploy all intelligence modules, activate real-time dashboards, scoring models, and priority recommendation loops."
        },
        {
          phase: "Phase 4",
          name: "Monthly Revenue Intelligence",
          time: "Continuous Retainer",
          desc: "Ongoing re-diagnosis, KPI tracking, forward forecast updates, and commercial performance accountability."
        }
      ],
      valueHeading: "What Management Gets",
      values: [
        {
          title: "Faster Diagnosis",
          desc: "Identify exactly where revenue is leaking without waiting weeks for manual analysis or fragmented reports."
        },
        {
          title: "Clearer Priorities",
          desc: "Know which constraints to fix first. CGI-OS surfaces the highest-impact commercial actions for your team."
        },
        {
          title: "Accountability & Visibility",
          desc: "Full commercial visibility across sales, pipeline, and conversion with clear ownership at every stage."
        }
      ],
      downloadDocTitle: "Download Original Company Profile",
      downloadDocSubtitle: "Access the complete 12-page official CGI-OS™ Commercial Growth Intelligence presentation (PDF format)",
      downloadBtn: "Download Company Profile (PDF)"
    },
    mustasharak: {
      triggerTitle: "MUSTASHARAK AI",
      triggerBadge: "Online",
      chatHeader: "MUSTASHARAK AI — مستشارك",
      chatSubtitle: "F.B.C Business Consultant & Commercial Growth Assistant",
      welcomeGreeting: "Welcome! I am Mustasharak from F.B.C.",
      welcomeBody: "I am here to help you examine your business challenges, identify bottlenecks, and discover structured paths toward commercial growth. Tell me about your company or ask me any question.",
      inputPlaceholder: "Type your message (e.g., We have many leads but low closing rates)...",
      send: "Send",
      newChat: "New Conversation",
      copy: "Copy Response",
      copied: "Copied!",
      thinking: "Mustasharak is analyzing...",
      suggestedTitle: "Suggested conversation starters:",
      prompts: [
        "عندي مشكلة في المبيعات.",
        "عايز أطور أداء شركتي.",
        "إزاي أحسن أداء فريق المبيعات؟",
        "عايز أفهم خدمات F.B.C.",
        "Explain CGI-OS™ to me."
      ],
      disclaimer: "Mustasharak provides consulting insights grounded in F.B.C's official methodology. Available freely without registration."
    },
    cta: {
      title: "YOUR NEXT STAGE OF GROWTH STARTS HERE.",
      titleAr: "YOUR NEXT STAGE OF GROWTH STARTS HERE.",
      description: "Let's understand your business and explore new opportunities for growth.",
      descAr: "Let's understand your business and explore new opportunities for growth.",
      createAccountBtn: "Create Your Account",
      contactBtn: "Contact F.B.C Directly"
    },
    footer: {
      aboutText: "F.B.C is a premier real estate consulting and commercial growth intelligence firm, helping developers and brokerages diagnose revenue constraints and build scalable growth systems.",
      quickLinks: "Quick Navigation",
      contactTitle: "Official Contact Information",
      phone: "+20 1015494200",
      email: "executive@fairbest.com",
      portal: "cgi-os.fairbest.com",
      website: "www.fairbest.com",
      social: "@cgi-os.fairbest",
      rights: "All Rights Reserved © 2026 F.B.C — Real Estate Consulting in collaboration with FAIR BEST.",
      disclaimer: "CGI-OS™ is a proprietary methodology. Preserved under official corporate governance."
    },
    auth: {
      loginTitle: "Client Login",
      loginSubtitle: "Access your executive dashboard and commercial analytics",
      registerTitle: "Create Account",
      registerSubtitle: "Register your organization to prepare for advanced commercial diagnostics",
      fullName: "Full Name",
      fullNamePlaceholder: "Enter your full name",
      phone: "Phone / WhatsApp",
      phonePlaceholder: "+20 1XXXXXXXXX",
      email: "Work Email Address",
      emailPlaceholder: "name@company.com",
      password: "Password",
      confirmPassword: "Confirm Password",
      rememberMe: "Remember my credentials",
      submitLogin: "Sign In",
      submitRegister: "Create Account & Proceed",
      haveAccount: "Already have an account? Sign In",
      noAccount: "Don't have an account? Create One",
      close: "Close",
      phaseNote: "Note: In-depth commercial assessment questionnaires and diagnostic workflows will be unlocked inside your dashboard after account verification."
    }
  }
};
