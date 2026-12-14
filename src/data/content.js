// Fit-test scoring: SCORES[question][option] -> points (max 10)
export const SCORES = [[2, 2, 0], [2, 2, 0], [0, 1, 2], [2, 2, 0], [2, 1, 0]]

export const SOCIALS = [
  { l: 'Website', h: 'youssefguba.me', url: 'https://youssefguba.me' },
  { l: 'LinkedIn', h: '/in/youssefguba', url: 'https://www.linkedin.com/in/youssefguba' },
  { l: 'YouTube', h: '@youssefguba', url: 'https://www.youtube.com/@youssefguba' },
  { l: 'TikTok', h: '@youssefguba', url: 'https://www.tiktok.com/@youssefguba' },
  { l: 'Instagram', h: '@youssef_guba', url: 'https://www.instagram.com/youssef_guba' },
  { l: 'X', h: '@youssef_guba', url: 'https://x.com/youssef_guba' },
  { l: 'Facebook', h: '/youssefguba', url: 'https://www.facebook.com/youssefguba' },
  { l: 'All links', h: 'linktr.ee/youssefguba', url: 'https://linktr.ee/youssefguba' },
]

// Event photos shown in the About section (files live in /public/events).
// Position tunes the 4:3 crop so the speaker stays in frame.
export const SHOT_IMAGES = [
  { src: '/events/event-1.webp', w: 1200, h: 900, pos: '50% 60%' },
  { src: '/events/event-2.webp', w: 1200, h: 800, pos: '45% 45%' },
  { src: '/events/event-3.webp', w: 1200, h: 676, pos: '53% 45%' },
  { src: '/events/event-4-future.webp', w: 1200, h: 900, pos: '27% 55%' },
  { src: '/events/event-5.webp', w: 900, h: 600, pos: '15% 50%' },
  { src: '/events/event-6.webp', w: 900, h: 579, pos: '50% 45%' },
  { src: '/events/event-7.webp', w: 900, h: 507, pos: '68% 40%' },
  { src: '/events/event-8.webp', w: 900, h: 600, pos: '50% 40%' },
  { src: '/events/event-9.webp', w: 900, h: 600, pos: '52% 50%' },
  { src: '/events/event-10.webp', w: 900, h: 600, pos: '50% 50%' },
  { src: '/events/event-11.webp', w: 900, h: 352, pos: '47% 60%' },
]

// Workshop price and seats. Update `booked` as people register; the early-bird
// price switches to the regular price once the first `earlySeats` are taken.
export const WORKSHOP = {
  seats: 30, booked: 0, earlySeats: 10, price: 8000, earlyPrice: 5000,
  mapUrl: 'https://maps.app.goo.gl/ojgEgacsd8ky9iRy8', // MQR, Cairo
  whatsappUrl: 'https://wa.me/201140141939', // organizers' WhatsApp
  instapayUrl: 'https://ipn.eg/S/youssefgubacib/instapay/8fXReV', // payment link shown on /apply
  instapayUser: 'youssefgubacib@instapay',
}


// TV interviews shown under the event photos (YouTube IDs, from youssefguba.me).
export const MEDIA_VIDEOS = ['tDbyyI0LtOs', 'vrCJTxWRwcw', 'Y2g2ahPgI1E', 'CrqqrQsR4Xk']

// Companies Youssef has worked with. `fill` = logo has its own background and fills the tile.
export const CLIENT_LOGOS = [
  { src: '/logos/abwaab.webp', name: 'Abwaab' },
  { src: '/logos/google-developers.webp', name: 'Google Developers' },
  { src: '/logos/instant-plus.webp', name: 'Instant Plus' },
  { src: '/logos/eyouth.webp', name: 'EYouth' },
  { src: '/logos/jmskef.webp', name: 'JMSKEF' },
  { src: '/logos/rowad-misr-digital.webp', name: 'رواد مصر الرقمية' },
  { src: '/logos/almadrasa.webp', name: 'Almadrasa', fill: true },
  { src: '/logos/digital-harbor.webp', name: 'Digital Harbor', fill: true },
  { src: '/logos/dotpy.webp', name: 'DOTPY', fill: true },
  { src: '/logos/learn-it.webp', name: 'LEARN IT', fill: true },
]

// Words in the about paragraphs that link out.
export const ABOUT_LINKS = {
  GSV: 'https://asugsvsummit.com/gsv-150?0314f8e3_page=2',
}

export const T = {
  en: {
    langBtn: 'عربي', langAria: 'Switch to Arabic', themeAria: 'Toggle light and dark mode',
    nav: { forYou: 'Is it for you?', learn: 'What you’ll learn', about: 'About', results: 'Results', apply: 'Apply now', aria: 'Sections' },
    hero: {
      badge: 'WORKSHOP | AI FOR LEADERS',
      t1: 'A new AI tool every day and no idea where to start?', t2: 'In two days, you’ll know what really makes a difference in your work, and get ahead of everyone around you.',
      sub: 'A hands-on workshop for leaders, managers, business owners and CEOs, where you learn to use AI well in your daily work.',
      cta: 'Apply for a seat',
      ask: 'Contact us on WhatsApp',
      // Ready message filled in when a visitor opens WhatsApp from the site.
      waMessage: 'Hi 👋\nI’m interested in the AI for Leaders workshop, and I’d like to know how I can get more out of AI in my work and improve how I manage and make decisions.\nCould you share the workshop details and how to sign up?',
      // Built from WORKSHOP and details.info (see src/lib/workshop-facts.js), so dates, place and seats stay in sync.
      facts: {
        days: (days, month) => `${days.join(' & ')} ${month}`,
        place: (format, place) => `${format} in ${place}`,
        seats: (n) => `Only ${n} seats`,
        refund: 'Full refund',
      },
      photoAlt: 'Portrait of Youssef Guba',
    },
    video: {
      badge: 'WATCH', title: 'Want to know more about the workshop?',
      sub: 'Watch this short video. I walk you through what we’ll cover and who it’s for.',
      cta: 'See what you’ll learn', aria: 'Workshop intro video', placeholder: 'Intro video coming soon',
    },
    forYou: {
      badge: 'IS IT FOR YOU?', title: 'This workshop is for you if:',
      items: [
        'Your day goes to emails: following up and replying.',
        'You tried AI tools, got generic answers, and never felt the real value.',
        'You have lots of tools and no system that keeps things organized.',
        'Reports eat your week. You move numbers between sheets and emails instead of making decisions.',
        'You’re not sure what’s safe. You worry about sharing company data with AI and don’t know what to do.',
      ],
    },
    learn: {
      badge: 'WHAT YOU’LL LEARN', title: 'What will you learn in the course?',
      items: [
        'How to make AI handle the repetitive tasks that eat your day.',
        'How to schedule recurring tasks in your work so they run even while you’re away or asleep.',
        'How to connect AI to your work safely.',
        'The difference between the tools, and which tool fits which kind of work.',
        'More about Claude and Codex, and how to use them properly in your work.',
        'How to build an app and a website for your business with Vibe Coding.',
      ],
    },
    after: {
      badge: 'AFTER THE SESSION', title: 'What you get after the session',
      sub: 'The workshop ends. The support doesn’t.',
      items: [
        { h: 'AI leaders community', b: 'Connect with leaders like you who share the same interest, and stay on top of the latest AI updates together.' },
        { h: 'AI news, shared', b: 'Get news and updates about AI shared with you, so you never miss what matters.' },
        { h: 'My Skills list', b: 'Get the list of the Skills I use in my work every day. They help me build apps and websites, edit videos, run deep research, and a lot more.' },
      ],
    },
    about: {
      photoAlt: 'Youssef Guba speaking at a podium',
      clients: 'Companies that trusted me and worked with me',
      badge: 'WHO I AM', t1: 'I’m Youssef Guba.', t2: '8 years of experience in Software Engineering.',
      paras: [
        'I’m a Senior Software Engineer at Abwaab, one of the largest EdTech platforms in the region, ranked by GSV among the 150 fastest-growing startups in the world for 2025/2026.',
        'I was selected as the best developer leader at Google Developers across the Middle East and North Africa for 2019/2020.',
        'I’ve taught AI and software development at many companies, and I speak at tech events across the region.',
        'Every day, I use AI and automation to run my work, and this workshop gives you that same system.',
      ],
      shots: [
        { cap: 'TALK | DEVFEST 6 OCTOBER', alt: 'Youssef speaking on stage at DevFest 6 October with a slide titled Impact of AI' },
        { cap: 'TALK | HEALTH SUMMIT', alt: 'Youssef presenting prompting techniques from a podium at a health summit' },
        { cap: 'TALK | YLY', alt: 'Youssef presenting to a full university hall' },
        { cap: 'AI SESSION | FUTURE UNIVERSITY', alt: 'Youssef speaking on stage at Future University during an AI session' },
        { alt: 'Youssef speaking to a full hall at a Google Developer Groups event' },
        { alt: 'Youssef on stage giving a Career Talk to a packed university hall' },
        { alt: 'Youssef presenting a talk on the Future of Tech Jobs' },
        { alt: 'Youssef leading a session at College Way in front of a whiteboard' },
        { alt: 'Youssef presenting Why Develop Mobile Apps at a university event' },
        { alt: 'Youssef on stage at PlanIT with a slide titled How to Leave An Impact' },
        { alt: 'Youssef presenting to a large audience in a lecture room' },
      ],
      media: {
        title: 'TV interviews',
        play: 'Play video',
        items: [
          { cap: 'TV | SADA EL BALAD', t: 'Young Egyptian wins the best software leader award' },
          { cap: 'TV | SADA EL BALAD', t: 'Second interview with Eng. Youssef Ahmed' },
          { cap: 'TV | HADRET EL MOWATEN', t: 'Youssef Guba on Hadret El Mowaten with Sayed Ali' },
          { cap: 'TV | AL HAYAH', t: 'Youssef Guba on the show Qessat Nagah (A Success Story)' },
        ],
      },
    },
    num: {
      badge: 'BY THE NUMBERS',
      items: [
        { v: '250+', l: 'Lectures delivered' }, { v: '50+', l: 'Talks' },
        { v: '1000+', l: 'Trainees' }, { v: '60K+', l: 'Followers' },
      ],
    },
    sticky: { cta: 'Book now', currency: 'EGP', instead: 'instead of', perks: '+ all benefits' },
    details: {
      badge: 'WORKSHOP DETAILS', title: 'Price & dates',
      info: [{ k: 'Dates', v: [{ d: 'Tuesday, 29 Dec', h: '6–10 PM' }, { d: 'Wednesday, 30 Dec', h: '5–10 PM' }] }, { k: 'Format', v: 'In-person' }, { k: 'Seats', v: '30 only' }, { k: 'Location', v: 'MQR, Cairo', map: 'Open in Google Maps' }],
      early: (n) => `Early-bird price · first ${n} people`,
      regular: 'Workshop price',
      currency: 'EGP',
      instead: 'instead of',
      save: (n) => `You save ${n} EGP`,
      cta: 'Book your seat',
      refund: { text: 'Full refund guarantee if you don’t benefit from the workshop.', link: 'Refund policy' },
    },
    refund: {
      pageTitle: 'Refund policy · AI for Leaders Workshop', back: 'Back to the workshop', badge: 'REFUND POLICY',
      title: 'Full refund if you don’t benefit',
      sub: 'Attend and judge for yourself. If you feel you didn’t get value worth what you paid, submit a refund request within 48 hours of the end of the workshop.',
      after: {
        title: 'Refund request after the workshop',
        deadlineLabel: 'Request deadline',
        deadline: 'Friday, 1 January 2027, 10 PM Cairo time',
        body: [
          'We review your request within 48 hours only to confirm your booking, payment and attendance. You judge whether you benefited; you don’t have to prove that you didn’t.',
          'Once your booking, payment and attendance are confirmed, we refund the full amount you paid within 72 hours, with no fees deducted. With the refund, the community membership that comes with the ticket ends.',
        ],
        contact: { pre: 'Send your request on the', link: 'organizers’ WhatsApp', post: 'with your booking number.' },
      },
      before: {
        title: 'Cancelling before the workshop',
        body: ['Full refund until Sunday, 27 December 2026, 6 PM Cairo time (48 hours before the start). After that, you can transfer your ticket to someone who fits the workshop’s audience, in coordination with the organizers.'],
      },
    },
    faq: {
      badge: 'BEFORE YOU BOOK', title: 'Questions before booking',
      items: [
        { q: 'Do I need prior experience with AI tools?', a: 'No, you don’t need any prior experience. We start from the basics step by step; what matters is that you have a business or work you want to apply it to. You’ll apply it yourself or guide your team with what you learned.' },
        { q: 'Is there a guarantee on the session?', a: 'There’s a full refund guarantee if you don’t benefit from the workshop.' },
        { q: 'Is there a certificate of attendance?', a: 'The workshop doesn’t come with an accredited certificate, but what you’ll learn inside it is hands-on experience from more than 8 years in software.' },
        { q: 'What if I need to cancel or get a refund?', a: 'Full refund up to 48 hours before the start; after that you can transfer your ticket to a suitable person. And if you attend and don’t benefit, request a refund within 48 hours.', link: { text: 'Dates and steps', href: '/refund' } },
        { q: 'Have another question?', a: 'You can message me on', link: { text: 'WhatsApp', whatsapp: true } },
      ],
    },
    tst: {
      badge: 'TESTIMONIALS', title: 'What people say',
      items: [
        { q: 'Not everyone who understands can explain, and not everyone who can explain gives everything they know with generosity and care. Youssef is one of the few who does both. May God bless his knowledge and his work.', n: 'Ahmed El-Hagry', r: 'Managing Director @ Overseas Gas', img: '/testimonials/ahmed-elhagry.webp', url: 'https://www.linkedin.com/company/69194285/' },
        { q: 'I can say with full confidence that Youssef is excellent at what he does. He knows his field really well and knows how to teach and guide people. His experience shows in how he explains: he makes even the hardest topics simple and gets the details across clearly. What I liked most is that he never holds back information, and he’s always ready to share as much of his experience as he can, give advice and help.', n: 'Ahmad Elesily', r: 'Software Engineer', img: '/testimonials/ahmad-elesily.webp' },
        { q: 'Youssef is one of the sharpest people I’ve met in software, and he has a simple way of getting ideas across. The way I work with AI improved a lot after just one session with him, and, thank God, I now get better results for my company.', n: 'Mahmoud Lashin', r: 'Co-Founder @ JMS', img: '/testimonials/mahmoud-lashin.webp', featured: true },
      ],
    },
    apply: {
      badge: 'APPLY', t1: 'Ready to get', t2: 'your hours back?',
      sub: 'Seats are limited so everyone gets hands-on help. Fill in the short form and I’ll reply within [N] days.',
      cta: 'Open the application form', note: '30 seats · Tue 29 Dec, 6–10 PM & Wed 30 Dec, 5–10 PM · 5000 EGP early bird',
    },
    form: {
      badge: 'APPLICATION', title: 'Apply for a seat',
      sub: 'It takes about 2 minutes. I read every application myself and reply on WhatsApp.',
      back: 'Back to the workshop', optional: 'Optional', pageTitle: 'Apply · AI for Leaders Workshop',
      summary: { price: 'Price', dates: 'Dates', place: 'Location', refund: 'Refund', refundText: 'Full refund up to 48 hours before the start, or if you attend and don’t benefit.', refundLink: 'Read the policy' },
      groups: { you: 'About you', work: 'Your work', ai: 'You and AI', more: 'Almost done', pay: 'Pay now (optional)', payFree: 'Payment' },
      promo: { label: 'Promo code', ph: 'CODE', apply: 'Apply', checking: 'Checking…', remove: 'Remove', newPrice: 'New price:', amount: (n) => `${n} EGP`, free: 'Your code covers the full price. There’s nothing to pay and no screenshot to attach.' },
      pay: {
        // Pay-now sentence with the amount highlighted, then the "not ready to pay" line on its own.
        intro: { pre: 'Want to lock in your seat now? Send', amount: (n) => `${n} EGP`, post: 'with InstaPay and attach a screenshot of the transfer.' },
        skip: 'Not ready to pay yet? Just send the form and I’ll message you the payment details on WhatsApp.',
        open: 'Pay with InstaPay', user: 'InstaPay address', copy: 'Copy', copied: 'Copied',
        proof: 'Payment screenshot', choose: 'Choose an image', change: 'Change image', remove: 'Remove',
        hint: 'JPG, PNG or WebP, up to 5 MB.',
      },
      fields: {
        full_name: { label: 'Full name', ph: 'Your name' },
        phone: { label: 'Phone (WhatsApp)', ph: '01xxxxxxxxx', hint: 'I’ll contact you on this number.' },
        email: { label: 'Email', ph: 'you@company.com' },
        job_title: { label: 'Job title', ph: 'e.g. CEO, Marketing Manager' },
        company: { label: 'Company', ph: 'Company name' },
        ai_experience: { label: 'How much do you use AI today?', options: { never: 'Never used it', tried: 'Tried ChatGPT a bit', weekly: 'Every week', daily: 'Every day' } },
        pain_point: { label: 'Which task eats most of your time that you want AI to take over? This helps me give you the best learning experience.', ph: 'e.g. Replying to client emails and building the weekly sales report' },
        source: { label: 'How did you hear about the workshop?', options: { linkedin: 'LinkedIn', facebook: 'Facebook', instagram: 'Instagram', friend: 'A friend or colleague', other: 'Other' } },
      },
      errors: { required: 'Please fill this in', email: 'Enter a valid email', phone: 'Enter a valid phone number', choose: 'Pick one', short: 'Tell me a bit more', proofType: 'Use a JPG, PNG or WebP image', proofSize: 'The image must be 5 MB or smaller' },
      submit: 'Send application', sending: 'Sending…',
      failed: 'Something went wrong and your application wasn’t sent. Please try again.',
      privacy: 'Your details are only used to contact you about this workshop.',
      done: {
        badge: 'RECEIVED', title: (n) => `Thanks, ${n}!`,
        body: 'Your application is in. I’ll message you on WhatsApp to confirm your seat and send you the payment details.',
        bodyPaid: 'Your application and payment receipt are in. I’ll check the transfer and reach out on WhatsApp soon to confirm your seat.',
        bodyFree: 'Your application is in, and your code covers the full price. I’ll reach out on WhatsApp soon to confirm your seat.',
        cta: 'Back to the workshop',
      },
    },
    foot: { follow: 'Follow my work' },
  },
  ar: {
    langBtn: 'EN', langAria: 'Switch to English', themeAria: 'تبديل الوضع الفاتح والداكن',
    nav: { forYou: 'ليك ولا لأ؟', learn: 'هتتعلم إيه', about: 'مين أنا', results: 'النتائج', apply: 'قدّم دلوقتي', aria: 'الأقسام' },
    hero: {
      badge: 'ورشة | AI للقادة',
      t1: 'كل يوم أداة AI جديدة ومش عارف تبدأ منين؟', t2: 'في يومين هتعرف إيه اللي يفرق في شغلك بجد، وتسبق اللي حواليك.',
      sub: 'ورشة عملية للقادة والمديرين وأصحاب البيزنس والـ CEOs، هتتعلم فيها تستخدم الـ AI صح في شغلك اليومي.',
      cta: 'احجز مكانك',
      ask: 'تواصل معنا على الواتساب',
      // Ready message filled in when a visitor opens WhatsApp from the site.
      waMessage: 'أهلًا 👋\nأنا مهتم بورشة AI for Leaders، وحابب أعرف إزاي أقدر أستفيد من الـ AI بشكل أكبر في شغلي وأطوّر طريقة إدارتي واتخاذ قراراتي.\nممكن أعرف تفاصيل الورشة وطريقة الاشتراك؟',
      // Built from WORKSHOP and details.info (see src/lib/workshop-facts.js), so dates, place and seats stay in sync.
      facts: {
        days: (days, month) => `${days.join(' و')} ${month}`,
        place: (format, place) => `${format} في ${place}`,
        seats: (n) => `${n} مقعد بس`,
        refund: 'استرداد كامل',
      },
      photoAlt: 'صورة يوسف جوبا',
    },
    video: {
      badge: 'شوف الفيديو', title: 'لو حابب تعرف أكتر عن الورشة',
      sub: 'اتفرج على الفيديو القصير ده. هشرحلك هنتعلم إيه في الورشة ومين اللي هيستفيد منها.',
      cta: 'شوف هتتعلم إيه', aria: 'فيديو تعريفي بالورشة', placeholder: 'الفيديو التعريفي قريب',
    },
    forYou: {
      badge: 'ليك ولا لأ؟', title: 'ورشة العمل دي ليك لو:',
      items: [
        'يومك بيروح في الإيميلات ومتابعتها والرد عليها.',
        'جرّبت AI tools وبتطلعلك كلام عام ومش قادر تلمس فايدتها الحقيقية.',
        'أدوات كتير ومفيش system ينظّملك الدنيا.',
        'التقارير بتاكل أسبوعك، بتنقل أرقام بين sheets وإيميلات بدل ما تاخد قرارات.',
        'مش متأكد إيه الآمن، قلقان تشارك بيانات الشركة مع الـ AI ومش عارف تعمل إيه.',
      ],
    },
    learn: {
      badge: 'المحتوى', title: 'هتتعلم إيه في الورشة؟',
      items: [
        'هتتعلم إزاي تخلّي الـ AI يعمل المهام المتكررة اللي بتاكل يومك.',
        'هتتعلم إزاي تجدول مهام متكررة في شغلك حتى وانت مش موجود ونايم.',
        'هتتعلم أكتر إزاي تربط الـ AI بشغلك بشكل آمن.',
        'هتتعلم الفرق ما بين كل الأدوات، وكل أداة مناسبة لأنهي نوع من الشغل.',
        'هتتعلم أكتر عن Claude و Codex وإزاي تستخدمهم في شغلك بشكل سليم.',
        'هتتعلم إزاي تبني تطبيق وموقع لشغلك بالـ Vibe Coding.',
      ],
    },
    after: {
      badge: 'بعد الورشة', title: 'هتاخد إيه بعد الورشة',
      sub: 'الورشة بتخلص، لكن الدعم مبيخلصش.',
      items: [
        { h: 'مجتمع قادة الـ AI', b: 'اتواصل مع قادة زيك بيشاركوك نفس الاهتمام، وتابعوا مع بعض آخر تحديثات الـ AI.' },
        { h: 'أخبار الـ AI أول بأول', b: 'هتوصلك أخبار وتحديثات الـ AI أول بأول، عشان مفيش حاجة مهمة تفوتك.' },
        { h: 'قائمة الـ Skills بتاعتي', b: 'هتاخد قائمة بأشهر الـ Skills اللي بستخدمها في شغلي بشكل يومي، واللي بتساعدني أبني تطبيقات ومواقع، وأعمل مونتاج للفيديوهات، وبحث معمّق، وحاجات أكتر بكتير.' },
      ],
    },
    about: {
      photoAlt: 'يوسف جوبا بيتكلم من على المنصة',
      clients: 'شركات وثقت فيّا واشتغلت معاها',
      badge: 'مين أنا', t1: 'أنا يوسف جوبا.', t2: 'خبرة 8 سنوات في مجال الـ Software Engineering.',
      paras: [
        'أنا Senior Software Engineer في ابواب، من أكبر منصات الـ EdTech في المنطقة، وتم تصنيفها من أفضل 150 شركة ناشئة نموًا في العالم من GSV لعامي 2025/2026.',
        'تم اختياري كأفضل قائد للمبرمجين في Google Developers على مستوى منطقة الشرق الأوسط وشمال أفريقيا لعام 2019/2020.',
        'درّست الـ AI وتطوير البرمجيات في شركات كتير، وبحاضر في فعاليات تقنية في المنطقة.',
        'كل يوم بستخدم الـ AI والـ automation في إدارة شغلي، والورشة دي بتديك نفس الـ system.',
      ],
      shots: [
        { cap: 'TALK | DEVFEST 6 OCTOBER', alt: 'يوسف بيتكلم على المسرح في DevFest 6 October وعلى الشاشة سلايد Impact of AI' },
        { cap: 'TALK | HEALTH SUMMIT', alt: 'يوسف بيقدّم تقنيات الـ prompting من على المنصة في مؤتمر صحي' },
        { cap: 'TALK | YLY', alt: 'يوسف بيقدّم قدام قاعة جامعة مليانة' },
        { cap: 'AI SESSION | FUTURE UNIVERSITY', alt: 'يوسف بيتكلم على المسرح في جامعة المستقبل في سيشن عن الـ AI' },
        { alt: 'يوسف بيتكلم قدام قاعة مليانة في إيفنت Google Developer Groups' },
        { alt: 'يوسف على المسرح بيقدّم Career Talk في قاعة جامعة مليانة' },
        { alt: 'يوسف بيقدّم talk عن مستقبل وظايف التكنولوجيا' },
        { alt: 'يوسف بيقدّم سيشن في College Way قدام السبورة' },
        { alt: 'يوسف بيقدّم Why Develop Mobile Apps في إيفنت جامعي' },
        { alt: 'يوسف على المسرح في PlanIT وعلى الشاشة How to Leave An Impact' },
        { alt: 'يوسف بيقدّم قدام جمهور كبير في قاعة محاضرات' },
      ],
      media: {
        title: 'لقاءات تلفزيونية',
        play: 'شغّل الفيديو',
        items: [
          { cap: 'TV | صدى البلد', t: 'شاب مصري حاصل على جائزة أفضل قائد للبرمجيات' },
          { cap: 'TV | صدى البلد', t: 'اللقاء الثاني مع المهندس يوسف أحمد' },
          { cap: 'TV | حضرة المواطن', t: 'لقاء يوسف جوبا في حضرة المواطن مع سيد علي' },
          { cap: 'TV | قناة الحياة', t: 'يوسف جوبا في برنامج قصة نجاح' },
        ],
      },
    },
    num: {
      badge: 'بالأرقام',
      items: [
        { v: '+250', l: 'محاضرة اتقدّمت' }, { v: '+50', l: 'Talk' },
        { v: '+1000', l: 'متدرّب' }, { v: '+60K', l: 'متابع' },
      ],
    },
    sticky: { cta: 'احجز دلوقتي', currency: 'جنيه', instead: 'بدل', perks: '+ كل المميزات' },
    details: {
      badge: 'تفاصيل الورشة', title: 'السعر والمواعيد',
      info: [{ k: 'المواعيد', v: [{ d: 'الثلاثاء 29 ديسمبر', h: 'من 6 لـ 10 مساءً' }, { d: 'الأربعاء 30 ديسمبر', h: 'من 5 لـ 10 مساءً' }] }, { k: 'الشكل', v: 'حضوري' }, { k: 'عدد المقاعد', v: '30 بس' }, { k: 'المكان', v: 'MQR، القاهرة', map: 'افتح على الخريطة' }],
      early: (n) => `سعر الـ Early bird · لأول ${n} أشخاص`,
      regular: 'سعر الورشة',
      currency: 'جنيه',
      instead: 'بدلًا من',
      save: (n) => `كده انت وفّرت ${n} جنيه`,
      cta: 'احجز مكانك',
      refund: { text: 'ضمان استرداد كامل في حالة عدم الاستفادة من الوركشوب.', link: 'سياسة الاسترداد' },
    },
    refund: {
      pageTitle: 'سياسة الاسترداد · ورشة AI for Leaders', back: 'ارجع للورشة', badge: 'سياسة الاسترداد',
      title: 'ضمان استرداد كامل لو ما استفدتش',
      sub: 'احضر وقيّم بنفسك. لو شايف إنك ما خرجتش بقيمة تستحق المبلغ، قدّم طلب استرداد خلال 48 ساعة من نهاية الورشة.',
      after: {
        title: 'طلب الاسترداد بعد الورشة',
        deadlineLabel: 'آخر موعد للطلب',
        deadline: 'الجمعة 1 يناير 2027، الساعة 10 مساءً بتوقيت القاهرة',
        body: [
          'بنراجع الطلب خلال 48 ساعة للتأكد من الحجز والدفع والحضور بس. إنت اللي تقيّم استفادتك؛ مش مطلوب تثبت إنك ما استفدتش.',
          'بعد ما نتأكد من الحجز والدفع والحضور، بنرجّع لك المبلغ اللي دفعته كامل خلال 72 ساعة، من غير خصم مصاريف. ومع الاسترداد، عضويتك في الكوميونتي اللي مع التذكرة بتنتهي.',
        ],
        contact: { pre: 'ابعت طلبك على', link: 'واتساب التنظيم', post: 'مع رقم الحجز.' },
      },
      before: {
        title: 'الإلغاء قبل الورشة',
        body: ['استرداد كامل لحد الأحد 27 ديسمبر 2026، الساعة 6 مساءً بتوقيت القاهرة (قبل البداية 48 ساعة). بعد كده تقدر تنقل التذكرة لشخص مناسب لجمهور الورشة بالتنسيق مع التنظيم.'],
      },
    },
    faq: {
      badge: 'قبل ما تحجز', title: 'أسئلة قبل الحجز',
      items: [
        { q: 'محتاج خبرة في التعامل مع أدوات الذكاء الاصطناعي قبل كده؟', a: 'لأ، مش محتاج أي خبرة سابقة. هنبدأ من الأساسيات خطوة بخطوة، والمهم يكون عندك بيزنس أو شغل عايز تطبّق عليه. هتطبّق بنفسك أو توجّه فريقك باللي اتعلّمته.' },
        { q: 'هل في ضمان على السيشن؟', a: 'في ضمان استرداد كامل في حالة عدم الاستفادة من الوركشوب' },
        { q: 'هل في شهادة على حضور السيشن؟', a: 'الوركشوب مش بيكون ليها شهادة مُعتمدة لكن اللي هتدرسه جواها خبرة عملية من واقع خبرة اكثر من ٨ سنوات في البرمجيات' },
        { q: 'لو محتاج ألغي أو أسترد فلوسي؟', a: 'استرداد كامل لحد 48 ساعة قبل البداية؛ بعدها ممكن تنقل التذكرة لشخص مناسب. ولو حضرت وما استفدتش، اطلب الاسترداد خلال 48 ساعة.', link: { text: 'المواعيد والخطوات', href: '/refund' } },
        { q: 'لو عندك سؤال تاني؟', a: 'تقدر تبعتلي على', link: { text: 'الواتساب', whatsapp: true } },
      ],
    },
    tst: {
      badge: 'آراء', title: 'الناس بتقول إيه',
      items: [
        { q: 'مش كل الفاهمين بيعرفوا يشرحوا، ومش كل اللي بيعرفوا يشرحوا بيدّوا كل اللي عندهم بحب. يوسف من القليلين اللي بيعملوا الاتنين. ربنا يبارك له في علمه وشغله.', n: 'أحمد الحجري', r: 'Managing Director @ Overseas Gas', img: '/testimonials/ahmed-elhagry.webp', url: 'https://www.linkedin.com/company/69194285/' },
        { q: 'أقدر أقول بكل ثقة إن يوسف شاطر جدًا في شغله، وفاهم مجاله كويس أوي، وبيعرف يعلّم ويوجّه اللي قدامه. خبرته بتبان في طريقة شرحه، حتى أصعب الحاجات بيعرف يبسّطها ويوصّل تفاصيلها بوضوح. وأكتر حاجة عجبتني فيه إنه مبيبخلش عليك بمعلومة، ودايمًا مستعد يشاركك من خبرته على قد ما يقدر وينصحك ويساعدك.', n: 'أحمد العسيلي', r: 'Software Engineer', img: '/testimonials/ahmad-elesily.webp' },
        { q: 'يوسف من أشطر الناس اللي قابلتها في الـ Software، وعنده طريقة بسيطة لتوصيل المعلومة، طريقتي وتعاملي مع الـ AI اتحسنوا بشكل كبير بعد سيشن واحدة معاه، وبقيت بفضل الله بطلّع نتائج أفضل للشركة عندي.', n: 'محمود لاشين', r: 'Co-Founder @ JMS', img: '/testimonials/mahmoud-lashin.webp', featured: true },
      ],
    },
    apply: {
      badge: 'التقديم', t1: 'جاهز تواكب تطور الـ AI', t2: 'وتسبق اللي حواليك؟',
      sub: 'المقاعد محدودة عشان كل واحد ياخد مساعدة عملية. املأ الفورم القصير وهرد عليك علطول.',
      cta: 'افتح فورم التقديم', note: '30 مقعد · الثلاثاء 29 ديسمبر من 6 لـ 10 مساءً، والأربعاء 30 ديسمبر من 5 لـ 10 مساءً · 5000 جنيه للـ Early bird',
    },
    form: {
      badge: 'التقديم', title: 'قدّم على مقعد',
      back: 'ارجع لصفحة الورشة', optional: 'اختياري', pageTitle: 'التقديم · ورشة AI for Leaders',
      summary: { price: 'السعر', dates: 'المواعيد', place: 'المكان', refund: 'الاسترداد', refundText: 'استرداد كامل لحد 48 ساعة قبل البداية، أو لو حضرت وما استفدتش.', refundLink: 'اقرا السياسة' },
      groups: { you: 'عنك', work: 'شغلك', ai: 'انت والـ AI', more: 'خلاص قربنا', pay: 'ادفع دلوقتي (اختياري)', payFree: 'الدفع' },
      promo: { label: 'كود الخصم', ph: 'CODE', apply: 'تطبيق', checking: 'بنتأكد…', remove: 'شيل', newPrice: 'السعر الجديد:', amount: (n) => `${n} جنيه`, free: 'الكود بتاعك مغطي السعر كله. مش محتاج تدفع حاجة ولا ترفع صورة تحويل.' },
      pay: {
        // Pay-now sentence with the amount highlighted, then the "not ready to pay" line on its own.
        intro: { pre: 'لو عايز تأكد مقعدك من دلوقتي، حوّل', amount: (n) => `${n} جنيه`, post: 'على InstaPay وارفع سكرين شوت للتحويل.' },
        skip: 'مش جاهز تدفع دلوقتي؟ ابعت الطلب وأنا هبعتلك تفاصيل الدفع على واتساب.',
        open: 'ادفع بـ InstaPay', user: 'عنوان InstaPay', copy: 'نسخ', copied: 'اتنسخ',
        proof: 'صورة التحويل', choose: 'اختار صورة', change: 'غيّر الصورة', remove: 'شيل',
        hint: 'JPG أو PNG أو WebP، لحد 5 ميجا.',
      },
      fields: {
        full_name: { label: 'الاسم بالكامل', ph: 'اسمك' },
        phone: { label: 'رقم الموبايل (واتساب)', ph: '01xxxxxxxxx', hint: 'هتواصل معاك على الرقم ده.' },
        email: { label: 'الإيميل', ph: 'you@company.com' },
        job_title: { label: 'المسمى الوظيفي', ph: 'مثلًا: CEO، مدير تسويق' },
        company: { label: 'اسم الشركة', ph: 'اسم الشركة' },
        ai_experience: { label: 'بتستخدم الـ AI قد إيه دلوقتي؟', options: { never: 'عمري ما استخدمته', tried: 'جربت ChatGPT شوية', weekly: 'كل أسبوع', daily: 'كل يوم' } },
        pain_point: { label: 'إيه المهمة اللي بتاخد أغلب وقتك وعايز الـ AI يشيلها عنك، عشان نوفّرلك أفضل تجربة تعلّم؟', ph: 'مثلًا: الرد على إيميلات العملاء وتجهيز تقرير المبيعات كل أسبوع' },
        source: { label: 'عرفت الورشة منين؟', options: { linkedin: 'LinkedIn', facebook: 'Facebook', instagram: 'Instagram', friend: 'صاحب أو زميل', other: 'مكان تاني' } },
      },
      errors: { required: 'الخانة دي مطلوبة', email: 'اكتب إيميل صحيح', phone: 'اكتب رقم موبايل صحيح', choose: 'اختار واحدة', short: 'اكتب تفاصيل أكتر شوية', proofType: 'استخدم صورة JPG أو PNG أو WebP', proofSize: 'الصورة لازم تكون 5 ميجا أو أقل' },
      submit: 'ابعت الطلب', sending: 'بيتبعت…',
      failed: 'حصلت مشكلة والطلب ماتبعتش. جرّب تاني.',
      privacy: 'بياناتك هتستخدم بس عشان أتواصل معاك بخصوص الورشة.',
      done: {
        badge: 'وصلني', title: (n) => `شكرًا يا ${n}!`,
        body: 'وصلني طلبك. هكلمك على واتساب أأكد مقعدك وأبعتلك تفاصيل الدفع.',
        bodyPaid: 'طلبك وصورة التحويل وصلوني. هراجع التحويل وهكلمك على واتساب قريب عشان نأكد مقعدك.',
        bodyFree: 'طلبك وصلني، والكود بتاعك مغطي السعر كله. هكلمك على واتساب قريب عشان نأكد مقعدك.',
        cta: 'ارجع لصفحة الورشة',
      },
    },
    foot: { follow: 'تابع شغلي' },
  },
}
