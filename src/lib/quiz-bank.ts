// Auto-generated curated quiz banks. Edit questions here.
export type BankItem = { id: string; q: string; options: Record<"A"|"B"|"C"|"D", string>; correct: "A"|"B"|"C"|"D"; explanation: string };

// Rubric-graded objection-handling items (free-form answer, AI scored against rubric).
export type RubricItem = {
  id: string;
  q: string;
  must_hit: string[];
  bonus: string[];
  red_flags: string[];
};

export const KB_BANK: BankItem[] = [
  {
    "id": "kb-1",
    "q": "A prospect asks, \"What exactly does JMAC do?\" What is the most accurate summary of JMAC's core identity?",
    "options": {
      "A": "We provide motivational coaching and frameworks for business owners to grow.",
      "B": "We are a marketing and sales implementation company that physically builds and installs systems.",
      "C": "We are a digital marketing agency that runs Facebook ads for businesses.",
      "D": "We are an operations consulting firm that improves internal factory processes."
    },
    "correct": "B",
    "explanation": "JMAC is an implementation company. They physically build and install systems; they do not just provide \"gyaan\" (knowledge/motivation)."
  },
  {
    "id": "kb-2",
    "q": "A business owner complains, \"My sales team is making calls, but my cash flow is unpredictable.\" According to JMAC, what is the real reason for this?",
    "options": {
      "A": "The market is down, and competitors are too strong.",
      "B": "The salespeople lack motivation and need a mindset workshop.",
      "C": "The business lacks clear systems, follow-ups, and measurement of daily work.",
      "D": "The product is priced too high for the current market."
    },
    "correct": "C",
    "explanation": "The problem isn't the salespeople; it's the lack of clear systems, strict follow-ups, and measurement of daily work."
  },
  {
    "id": "kb-3",
    "q": "What is JMAC's fundamental philosophy regarding business results?",
    "options": {
      "A": "\"Results are a mindset problem.\"",
      "B": "\"Results are an execution problem.\"",
      "C": "\"Results are a lead generation problem.\"",
      "D": "\"Results are a hiring problem.\""
    },
    "correct": "B",
    "explanation": "JMAC's core internal belief is: \"Results are not a mindset problem. Results are an execution problem.\""
  },
  {
    "id": "kb-4",
    "q": "When looking at a business's revenue, who is the ideal \"Best Customer\" for JMAC?",
    "options": {
      "A": "A startup founder looking to hit their first ₹50 Lakhs.",
      "B": "A solo entrepreneur with no team but high ambition.",
      "C": "A business owner doing ₹10 Crore+ annual revenue who is ready to implement.",
      "D": "A B2G (Business to Government) contractor doing ₹5 Crore."
    },
    "correct": "C",
    "explanation": "The ideal customer is aged 40-55, doing ₹10-20 Crore+ in revenue, with a team of 15-50 people, and is ready to implement systems."
  },
  {
    "id": "kb-5",
    "q": "Which of the following businesses is considered a RED FLAG and should NOT be sold to?",
    "options": {
      "A": "A 45-year-old owner of a ₹15 Crore manufacturing business.",
      "B": "A service business with 20 employees and 4 salespeople.",
      "C": "A startup with ₹50 Lakh revenue looking for a quick shortcut to growth.",
      "D": "A company that has a CRM but nobody uses it."
    },
    "correct": "C",
    "explanation": "JMAC strictly filters out startups under ₹1 Crore in revenue and those seeking shortcuts or motivation only."
  },
  {
    "id": "kb-6",
    "q": "How should JMAC salespeople describe the ultimate goal of a company's sales process?",
    "options": {
      "A": "Sales should be an art form that depends on talented individuals.",
      "B": "Sales should work like a factory: raw material goes in, process happens, finished product comes out.",
      "C": "Sales should be purely relationship-based and fluid.",
      "D": "Sales should only rely on old, repeat customers."
    },
    "correct": "B",
    "explanation": "JMAC uses the analogy that sales should work like a factory: raw materials (leads) go in, a process happens, and finished products (customers) come out."
  },
  {
    "id": "kb-7",
    "q": "A prospect asks, \"What will I get out of attending Profit Pro Max?\" What is the correct response?",
    "options": {
      "A": "A 4-month done-for-you lead generation service.",
      "B": "A 1-year one-on-one mentorship with Jitesh.",
      "C": "Clarity on funnel structures, sales system gaps, and an implementation roadmap.",
      "D": "An exclusive dinner networking opportunity with other ₹10 Crore+ founders."
    },
    "correct": "C",
    "explanation": "Profit Pro Max is an entry-level offline event that gives owners clarity on funnel structures, sales gaps, and an implementation roadmap."
  },
  {
    "id": "kb-8",
    "q": "What is the primary purpose of the Profit Pro Evening (PPE) product?",
    "options": {
      "A": "To train a batch of 10-12 companies on how to use a CRM.",
      "B": "To act as a premium, closed-room strategic dinner discussion for networking and high-level bottlenecks.",
      "C": "To run a 1-day mass event for entry-level startups.",
      "D": "To physically build landing pages and automate WhatsApp flows."
    },
    "correct": "B",
    "explanation": "PPE is a private dinner for high-revenue (₹10 Cr+) businesses focused on strategic peer discussions and relationship positioning."
  },
  {
    "id": "kb-9",
    "q": "A client wants JMAC to completely handle their lead generation, funnels, and performance marketing. Which program is the right fit?",
    "options": {
      "A": "Sales Implementation Program",
      "B": "Lead Generation Services",
      "C": "Profit Pro Max",
      "D": "Quantum"
    },
    "correct": "B",
    "explanation": "Lead Generation Services is a 4-month done-for-you service where JMAC handles the lead generation, funnel architecture, and campaign setup."
  },
  {
    "id": "kb-10",
    "q": "What is the core deliverable of the Sales Implementation Program?",
    "options": {
      "A": "Hiring support, CRM setup, and training the team on a 7-step sales dialogue over 4 months.",
      "B": "Running Facebook and Instagram ads for 4 months.",
      "C": "A 1-day interactive workbook session in a 5-star hotel.",
      "D": "Weekly one-on-one founder-level strategy sessions for a year."
    },
    "correct": "A",
    "explanation": "Sales Implementation Program is a 4-month program where JMAC installs a controlled sales department, sets up CRM, and trains the team."
  },
  {
    "id": "kb-11",
    "q": "Which product represents the highest tier of JMAC’s product ladder, reserved for deep strategic transformation?",
    "options": {
      "A": "Sales Implementation Program",
      "B": "Profit Pro Evening",
      "C": "Quantum",
      "D": "Lead Generation Services"
    },
    "correct": "C",
    "explanation": "Quantum is the 1-year, highly customized one-to-one mentorship program with founder Jitesh Manwani."
  },
  {
    "id": "kb-12",
    "q": "A prospect asks, \"How are you different from Rajeev Talreja?\" What is the approved sales response?",
    "options": {
      "A": "\"Rajeev Talreja's programs don't work; ours do.\"",
      "B": "\"Rajeev Talreja teaches business concepts. JMAC ensures those concepts are executed inside your company.\"",
      "C": "\"We focus on operations and HR, while he focuses on sales.\"",
      "D": "\"We are exactly the same, but we charge less.\""
    },
    "correct": "B",
    "explanation": "Rajeev Talreja teaches business concepts, whereas JMAC forces the execution of those concepts."
  },
  {
    "id": "kb-13",
    "q": "A prospect says, \"I am already working with Rahul Jain. Why do I need JMAC?\" How should you position JMAC?",
    "options": {
      "A": "\"Rahul Jain improves operations and internal processes. We handle marketing and sales execution. We are complementary.\"",
      "B": "\"You should stop working with him and only use JMAC.\"",
      "C": "\"Rahul Jain teaches theory; we do execution.\"",
      "D": "\"We also do operations, so you don't need both.\""
    },
    "correct": "A",
    "explanation": "Rahul Jain focuses on operations and internal processes, making his services complementary to JMAC's focus on revenue generation."
  },
  {
    "id": "kb-14",
    "q": "What analogy is best used to explain the difference between typical coaching programs and JMAC?",
    "options": {
      "A": "\"Coaching is the foundation; we are the roof.\"",
      "B": "\"Coaching is like reading a recipe; we are the ingredients.\"",
      "C": "\"Many people understand science. Engineering is where things actually get built.\"",
      "D": "\"Coaching is the hardware; we are the software.\""
    },
    "correct": "C",
    "explanation": "\"Many people understand science. Engineering is where things actually get built.\" Coaching is the science; JMAC is the engineering."
  },
  {
    "id": "kb-15",
    "q": "What is the JMAC policy on \"Proof of Implementation\" (POI)?",
    "options": {
      "A": "If a client says \"Yes, it is done\" on a call, we trust them and move to the next step.",
      "B": "Verbal updates are not accepted; mandatory proofs like CRM screenshots, call logs, and dashboard trackers are required.",
      "C": "Proof is only required at the very end of the 4-month program.",
      "D": "Proof is optional for Best Customers."
    },
    "correct": "B",
    "explanation": "Verbal updates are never accepted. JMAC demands physical proof like CRM screenshots and call logs to verify work."
  },
  {
    "id": "kb-16",
    "q": "What happens if a client in the Sales Implementation Program program consistently fails to submit their proof of implementation?",
    "options": {
      "A": "JMAC politely emails them every week until they reply.",
      "B": "Support is paused, the implementer calls the client's team directly, and the issue is escalated.",
      "C": "JMAC ignores it because the client has already paid.",
      "D": "JMAC refunds the client immediately."
    },
    "correct": "B",
    "explanation": "JMAC enforces accountability by pausing support, calling the client's team directly, and escalating to leadership."
  },
  {
    "id": "kb-17",
    "q": "What is \"LSP\" in the JMAC vocabulary?",
    "options": {
      "A": "Lead Sourcing Protocol",
      "B": "LeadSheet Pro, a custom CRM designed for Indian sales teams.",
      "C": "Local Sales Partner",
      "D": "Long-term Sales Plan"
    },
    "correct": "B",
    "explanation": "LSP stands for LeadSheet Pro, JMAC's custom CRM tailored for Indian sales teams."
  },
  {
    "id": "kb-18",
    "q": "A lead comes in from a company that sells specialized packaging to pharmaceutical factories. What business model is this?",
    "options": {
      "A": "B2C (Business to Consumer)",
      "B": "B2G (Business to Government)",
      "C": "B2B (Business to Business)",
      "D": "D2C (Direct to Consumer)"
    },
    "correct": "C",
    "explanation": "Selling industrial materials or packaging to another company (like a pharma factory) is a classic B2B model."
  },
  {
    "id": "kb-19",
    "q": "A lead is a franchise owner of a famous retail brand. What is the biggest mistake a salesperson can make during discovery?",
    "options": {
      "A": "Assuming the franchise owner is the end consumer of the retail product.",
      "B": "Asking how many walk-ins they get.",
      "C": "Treating them like a B2B business.",
      "D": "Suggesting they need a CRM."
    },
    "correct": "A",
    "explanation": "Salespeople often mistakenly assume the franchise owner is the end customer, when in reality, the end customer is the retail walk-in."
  },
  {
    "id": "kb-20",
    "q": "Why does JMAC strictly avoid working with B2G (Business to Government) companies?",
    "options": {
      "A": "Government companies do not have the budget for JMAC.",
      "B": "B2G involves tender-driven, compliance-heavy sales cycles where rules and processes are too different.",
      "C": "B2G companies do not use marketing or sales teams at all.",
      "D": "Government businesses are not allowed to hire private consultants."
    },
    "correct": "B",
    "explanation": "B2G is heavily tender-driven and compliance-heavy; the sales processes are too different from standard B2B/B2C models."
  },
  {
    "id": "kb-21",
    "q": "What is the \"Golden Rule for Sales Implementation\" before a salesperson can pitch a solution?",
    "options": {
      "A": "You must know the client's exact marketing budget.",
      "B": "You must clearly answer: What type of business is this, who is the real customer, and who is the customer's customer?",
      "C": "You must get them to pay a deposit on the first call.",
      "D": "You must know the names of their competitors."
    },
    "correct": "B",
    "explanation": "Before pitching, you must know: What type of business is this, who is the real customer, and who is the customer's customer."
  },
  {
    "id": "kb-22",
    "q": "According to the internal pipeline logic, what is the primary purpose of an Event (like Profit Pro Max)?",
    "options": {
      "A": "To make the majority of JMAC's yearly profit.",
      "B": "To act as a filtering and belief mechanism to qualify serious owners for implementation programs.",
      "C": "To provide a 100% complete solution so the client never needs help again.",
      "D": "To teach salespeople how to make cold calls."
    },
    "correct": "B",
    "explanation": "Events like Profit Pro Max are not the final product; they act as a \"filtering and belief mechanism\" to find serious owners for Sales Implementation Program / Lead Generation Services."
  },
  {
    "id": "kb-23",
    "q": "What is the designated communication policy for a \"Problem Customer\" who frequently delays payments and blames the team?",
    "options": {
      "A": "Call them daily to check on their mood.",
      "B": "Keep everything in written format; no verbal or off-record commitments.",
      "C": "Give them free upgrades to keep them happy.",
      "D": "Have the salesperson handle all their complaints directly."
    },
    "correct": "B",
    "explanation": "For Problem Customers, JMAC enforces strict policies and mandates written communication only, with no verbal commitments."
  },
  {
    "id": "kb-24",
    "q": "What is the core internal line every JMAC salesperson must memorize?",
    "options": {
      "A": "\"We inspire your team to sell more.\"",
      "B": "\"We don't teach sales. We build your sales department.\"",
      "C": "\"We are India's number one motivation company.\"",
      "D": "\"We guarantee a 10x ROI in 30 days.\""
    },
    "correct": "B",
    "explanation": "\"We don't teach sales. We build your sales department.\""
  },
  {
    "id": "kb-25",
    "q": "A business owner states, \"I have huge potential, but my growth is slow.\" According to JMAC, what is the fundamental rule of tracking this problem?",
    "options": {
      "A": "If you don't advertise, you can't grow.",
      "B": "If you don't have a good product, tracking doesn't matter.",
      "C": "If you don't measure something, you cannot improve it.",
      "D": "Tracking is only necessary for teams larger than 50 people."
    },
    "correct": "C",
    "explanation": "\"If you don't measure something, you cannot improve it.\""
  },
  {
    "id": "kb-26",
    "q": "In the JMAC vocabulary, what does \"Show, see, tell\" refer to?",
    "options": {
      "A": "The steps of a sales call.",
      "B": "The specific training style of JMAC.",
      "C": "A tool used for lead generation.",
      "D": "A feature in LeadSheet Pro."
    },
    "correct": "B",
    "explanation": "\"Show, see, tell\" is defined in the short words vocabulary as the training style of JMAC."
  },
  {
    "id": "kb-27",
    "q": "What is the typical structure of the Sales Implementation Program batches?",
    "options": {
      "A": "One-on-one sessions only.",
      "B": "Large stadium events with 500+ attendees.",
      "C": "Small batches of 10–12 companies with private WhatsApp groups.",
      "D": "Completely pre-recorded video modules with no live interaction."
    },
    "correct": "C",
    "explanation": "Sales Implementation Program runs in small batches of 10-12 companies with private WhatsApp groups for deep execution and proof reviews."
  },
  {
    "id": "kb-28",
    "q": "Why does JMAC charge a premium price compared to standard coaching programs?",
    "options": {
      "A": "Because they spend a lot on 5-star hotels.",
      "B": "Because they physically install systems, review numbers weekly, force execution, and build long-term assets.",
      "C": "Because they hire famous celebrity guest speakers.",
      "D": "Because they include the cost of Facebook ads in the fee."
    },
    "correct": "B",
    "explanation": "JMAC charges more because they install systems, track measurable KPIs, force execution, and build long-term business assets."
  },
  {
    "id": "kb-29",
    "q": "What does the abbreviation \"RCA\" stand for in JMAC terminology?",
    "options": {
      "A": "Recurring Client Account",
      "B": "Root Cause Analysis",
      "C": "Revenue Collection Agency",
      "D": "Regional Coaching Assistant"
    },
    "correct": "B",
    "explanation": "RCA stands for Root Cause Analysis."
  },
  {
    "id": "kb-30",
    "q": "If a client \"slows down\" and stops implementing the systems during their 4-month program, what is JMAC's internal culture response?",
    "options": {
      "A": "\"If a client slows down, JMAC pauses their contract.\"",
      "B": "\"If a client slows down, JMAC speeds up.\"",
      "C": "\"If a client slows down, it is the client's fault entirely.\"",
      "D": "\"If a client slows down, we downgrade them to a cheaper program.\""
    },
    "correct": "B",
    "explanation": "The internal culture statement dictates that \"If a client slows down, JMAC speeds up\" to force accountability and execution."
  }
];

export const SIP_BANK: BankItem[] = [
  {
    "id": "sip-1",
    "q": "Positioning — Prospect: \"Is this just another sales course or training video library?\"",
    "options": {
      "A": "Yes, it's a recorded course you complete at your own pace",
      "B": "No — it's a 4-month implementation program where we work WITH you to install the systems, not just teach",
      "C": "It's mainly a motivational bootcamp to fire up your team",
      "D": "It's a one-time 2-day workshop with handouts"
    },
    "correct": "B",
    "explanation": "Lead with \"This is NOT a course — it's an implementation program.\" We implement everything alongside you over 4 months. Our USP is systems, not motivation."
  },
  {
    "id": "sip-2",
    "q": "Duration & promise — Prospect: \"How long does it run, and what result am I paying for?\"",
    "options": {
      "A": "12 months of training to triple your turnover",
      "B": "6 weeks to fix your marketing",
      "C": "A 4-month implementation program, with the goal of doubling your profits within 12 months",
      "D": "It runs until you cancel — there's no fixed length"
    },
    "correct": "C",
    "explanation": "4 months to BUILD the system; the promise is to double profits in 12 months — a sales process on auto-pilot, a team that hits targets without you chasing, and clear ROI on every marketing rupee."
  },
  {
    "id": "sip-3",
    "q": "Time commitment — Prospect: \"How much of my week does this take?\"",
    "options": {
      "A": "Two 90-minute online calls per week (4:00–5:30 PM), plus one full-day offline session each month",
      "B": "Daily 2-hour calls, Monday to Saturday",
      "C": "Just one 30-minute call a month",
      "D": "Whatever you can manage — it's fully self-paced"
    },
    "correct": "A",
    "explanation": "Two weekly online calls (90 min each, 4–5:30 PM): one for Implementation & Strategy, one for Live Implementation. Plus one full-day offline session per month."
  },
  {
    "id": "sip-4",
    "q": "Who teaches — Prospect: \"Will I learn from Jitesh directly, or a junior trainer?\"",
    "options": {
      "A": "A rotating panel of guest speakers",
      "B": "Pre-recorded videos only — no live teaching",
      "C": "Jitesh Manwani personally takes both weekly online sessions",
      "D": "A junior coach runs everything; Jitesh appears once"
    },
    "correct": "C",
    "explanation": "Jitesh personally takes both weekly calls — you learn directly from him twice a week. MBA, 14 years' experience, 30,000+ entrepreneurs trained, trusted by ITC, Tata International, TBZ."
  },
  {
    "id": "sip-5",
    "q": "Offline sessions — Prospect: \"How many offline sessions, who can come, extra cost?\"",
    "options": {
      "A": "One session total, owner only, ₹10,000 extra",
      "B": "Four full-day sessions (one a month) — free for owner + 2 team members; additional members ~₹2,000 each, paid to the hotel",
      "C": "Weekly offline sessions, free for unlimited members",
      "D": "There are no offline sessions"
    },
    "correct": "B",
    "explanation": "4 full-day sessions (9:30 AM–5:30 PM), one per month. Free for owner + 2 team members; extras ~₹2,000/person paid to the hotel. City shared after enrollment."
  },
  {
    "id": "sip-6",
    "q": "Eligibility — Prospect: \"My business does about ₹70 lakh a year. Good fit?\"",
    "options": {
      "A": "Yes, any size can join",
      "B": "Not yet — this is built for businesses that have already crossed ₹1 Crore turnover",
      "C": "Yes, but only if you pay double",
      "D": "Only businesses below ₹1 Crore are accepted"
    },
    "correct": "B",
    "explanation": "Be upfront — designed for businesses past the ₹1 Crore mark. If they're still building to that, it isn't the right fit yet."
  },
  {
    "id": "sip-7",
    "q": "Eligibility — Prospect: \"We run on government tenders, and one line is a tobacco product. Will this work?\"",
    "options": {
      "A": "Yes, the strategies apply equally to tenders and any product",
      "B": "No — not for government/tender-driven (B2G) businesses, and we don't work with products that harm people (tobacco, alcohol, cigarettes)",
      "C": "Yes for the tobacco line, no for the tenders",
      "D": "Yes, but only the offline sessions apply"
    },
    "correct": "B",
    "explanation": "Two disqualifiers — B2G/tender businesses run on compliance, a different playbook; and we don't work with tobacco/alcohol or anything that damages health."
  },
  {
    "id": "sip-8",
    "q": "Risk / guarantee — Prospect: \"What if I join and it isn't for me?\"",
    "options": {
      "A": "No refunds under any circumstances",
      "B": "Leave any time in 4 months for a full refund",
      "C": "30-day money-back guarantee — inside it you get 1 personal 1:1 call (45 min), 7 online sessions, and 1 full-day offline session, then you decide",
      "D": "Refunds only if your revenue doesn't double"
    },
    "correct": "C",
    "explanation": "No-pressure trial — in 30 days you experience real value, then make an informed choice. \"Alignment is discovered, not assumed.\""
  },
  {
    "id": "sip-9",
    "q": "What's included — Prospect: \"Beyond the calls, what tangible stuff do I get?\"",
    "options": {
      "A": "Only a PDF workbook and a WhatsApp broadcast list",
      "B": "A Hiring Funnel, a SIM-based CRM, a Sales Call Analyzer, a Client Portal, and a private WhatsApp support group — plus calls, offline training and 1:1 support",
      "C": "A motivational poster pack and email templates",
      "D": "Access to a Facebook group of past students"
    },
    "correct": "B",
    "explanation": "Systems, not motivation — Hiring Funnel, SIM-based CRM (auto call logging & recording), Sales Call Analyzer, Client Portal, and a private WhatsApp group with your team + Jitesh."
  },
  {
    "id": "sip-10",
    "q": "Investment — Prospect: \"What's the total fee? I don't see a price on the website.\"",
    "options": {
      "A": "Quote a fixed price immediately to close fast",
      "B": "Tell them it's free",
      "C": "The fee isn't listed publicly — it's shared on the Clarity Call once we understand their business and fit. A few costs (CRM, ad spend) are separate, paid to third parties",
      "D": "Say the price changes daily so they must decide now"
    },
    "correct": "C",
    "explanation": "Investment is discussed on the Clarity Call after checking fit. Be transparent that the CRM and Meta ad spend sit outside the fee. Next step is always: book the Clarity Call."
  },
  {
    "id": "sip-11",
    "q": "Investment — Prospect: \"Is the CRM included in the price?\"",
    "options": {
      "A": "No — the SIM-based CRM is third-party, ~₹15,000 for 10 users, paid directly to the provider. We set it up and customize it as part of the program",
      "B": "Yes, fully included with unlimited users",
      "C": "There is no CRM in this program",
      "D": "The CRM costs ₹15,000 per user per month"
    },
    "correct": "A",
    "explanation": "SIM-based CRM is third-party, ~₹15,000 for 10 users, paid to the provider — we install and customize it. (Hiring ad spend on Meta, ~₹5,000–7,000 per candidate, is also separate.)"
  },
  {
    "id": "sip-12",
    "q": "Objection — Prospect: \"If I train a salesperson and they quit, my money's wasted, right?\"",
    "options": {
      "A": "Yes, once someone leaves that slot is gone",
      "B": "No — a new joiner on your sales team is treated as a new batch entry, so your training investment is never wasted",
      "C": "You'd have to buy the program again",
      "D": "Only the owner's training is protected"
    },
    "correct": "B",
    "explanation": "New joiners count as a new batch entry. The systems stay in your business and new people get trained into them — attrition doesn't waste your investment."
  },
  {
    "id": "sip-13",
    "q": "Accountability — Prospect: \"How do you ensure my team implements, not just attends?\"",
    "options": {
      "A": "We trust them to self-report at the end",
      "B": "We don't track implementation — that's on you",
      "C": "Implementation is verified, not assumed: your team submits proof via structured forms, our team reviews it, and the Sales Call Analyzer records and checks real calls against the training",
      "D": "We send a monthly motivational email"
    },
    "correct": "C",
    "explanation": "\"Execution is measured, not assumed.\" Proof via forms we review, plus the Sales Call Analyzer confirms training is used on real calls. AI-assisted guidance removes guesswork."
  },
  {
    "id": "sip-14",
    "q": "Objection — Prospect: \"Why 4 months? A 2-day workshop would be faster and cheaper.\"",
    "options": {
      "A": "A workshop covers everything a program does, just compressed",
      "B": "Sales is behavior change, not information transfer. Mastering ~14 skill areas needs the learn→attempt→fail→correct→retry→internalize cycle, which can't be crammed into a weekend",
      "C": "4 months is just to spread out payments",
      "D": "Honestly, a workshop is the better option"
    },
    "correct": "B",
    "explanation": "A workshop hands out notes; a 4-month program builds a transformed team. ~14 skill areas, each needing repetition and live correction over weeks. Behavior change takes time."
  },
  {
    "id": "sip-15",
    "q": "Owner buy-in — Prospect: \"Can I just enroll my team and stay out of it myself?\"",
    "options": {
      "A": "Yes, just send your team; the owner isn't needed",
      "B": "Yes, owners are discouraged from attending",
      "C": "No — we work with the business owner AND the sales team. The owner must be present in sessions and accountable for the team's performance",
      "D": "Only the owner attends; the team doesn't join"
    },
    "correct": "C",
    "explanation": "This works because the owner is involved, not just the team. If an owner wants to fully outsource it to staff, it isn't the right fit."
  }
];

export const LGS_BANK: BankItem[] = [
  {
    "id": "lgs-1",
    "q": "The two models — Prospect: \"What's the actual difference between the Ad-Based and Outreach-Based options?\"",
    "options": {
      "A": "Both are the same; the name is just marketing",
      "B": "Ad-Based is a done-for-you ad funnel (Facebook/Instagram/Google); Outreach-Based is a dedicated resource doing LinkedIn Sales Navigator prospecting for B2B",
      "C": "Ad-Based is cheaper coaching; Outreach-Based is expensive coaching",
      "D": "Ad-Based is for LinkedIn; Outreach-Based is for Instagram"
    },
    "correct": "B",
    "explanation": "Ad-Based = a complete DFY lead-gen system (ads → landing page → automated follow-up), best for broad/B2C-style demand. Outreach-Based = one dedicated person doing daily Sales Navigator prospecting to build a B2B pipeline. Match the model to how they sell."
  },
  {
    "id": "lgs-2",
    "q": "Service, not a course — Prospect: \"So this is training where I learn to run ads myself?\"",
    "options": {
      "A": "Yes, you complete modules and run everything yourself",
      "B": "No — it's a service. Ad-Based is 100% done-for-you; Outreach-Based gives you a dedicated resource. You approve and give inputs; we do the work",
      "C": "It's a motivational program, not hands-on",
      "D": "Yes, it's a self-paced video library"
    },
    "correct": "B",
    "explanation": "\"This is a SERVICE, not a course.\" In Ad-Based we build the funnels, creatives, automation and run the ads. In Outreach-Based, a JMAC resource does the prospecting daily. Their job is to approve and give inputs."
  },
  {
    "id": "lgs-3",
    "q": "Duration & promise — Prospect: \"How long does it run and what's the result?\"",
    "options": {
      "A": "12 months, guaranteed to triple revenue",
      "B": "A 4-month service, with the goal of 2X your quality leads (Ad-Based) or 2X your pipeline (Outreach-Based) in 12 months",
      "C": "1 month quick fix",
      "D": "Ongoing forever with no end date"
    },
    "correct": "B",
    "explanation": "4-month service to build the engine; the goal is to double leads/pipeline within 12 months. Frame it as building a system, not buying one-off leads."
  },
  {
    "id": "lgs-4",
    "q": "Who does the outreach work — Prospect: \"For the outreach model, who actually does the LinkedIn work — me or my team?\"",
    "options": {
      "A": "You do it all yourself using our templates",
      "B": "A dedicated resource from JMAC does the daily prospecting, messaging, and tracking; your team assigns one coordinator who learns the system alongside to continue after",
      "C": "It's fully automated bots, no humans",
      "D": "Jitesh personally sends every message"
    },
    "correct": "B",
    "explanation": "It's a dedicated-resource model — our person is embedded doing 20–30 mins of structured prospecting daily. You provide a coordinator who learns the full system so it continues after the 4 months."
  },
  {
    "id": "lgs-5",
    "q": "Ad spend — Prospect: \"Is the advertising budget included in the fee?\"",
    "options": {
      "A": "Yes, unlimited ad spend is included",
      "B": "No — ad spend is separate from the service fee, decided mutually on the strategy call based on your goals, and you keep full control of the budget",
      "C": "Yes, ₹50,000/month is included",
      "D": "There's no ad spend at all"
    },
    "correct": "B",
    "explanation": "Be clear and upfront — the service fee covers the work; ad spend is paid by them to the platform. The amount depends on their goals/audience/scale and is agreed on the strategy call. They control it."
  },
  {
    "id": "lgs-6",
    "q": "Sales Navigator — Prospect: \"Do I need anything extra for the outreach option?\"",
    "options": {
      "A": "No, everything is included",
      "B": "Yes — an active LinkedIn Sales Navigator subscription (Core or Advanced) is required and is not included in the service fee",
      "C": "Yes, you need to buy ads too",
      "D": "You just need a basic LinkedIn account"
    },
    "correct": "B",
    "explanation": "Outreach runs on Sales Navigator (advanced filters, lead lists, InMail). They need their own active Core/Advanced subscription — it's separate from our fee."
  },
  {
    "id": "lgs-7",
    "q": "What's included (Ad-Based) — Prospect: \"What do I actually get in the ad-based service?\"",
    "options": {
      "A": "Just a strategy PDF",
      "B": "15+ done-for-you deliverables: strategy call with JM, lead magnet, landing page, ad creatives, full ad management, lead nurturing + automation, Lead Sheet Pro, performance tracking, competitor benchmarking, and more",
      "C": "Only ad creatives",
      "D": "A WhatsApp group and nothing else"
    },
    "correct": "B",
    "explanation": "It's a full system — strategy → lead magnet → landing page → creatives → ad management → quality-lead filtering → WhatsApp/email follow-up automation → Lead Sheet Pro → tracking. 15+ DFY inclusions, not a single deliverable."
  },
  {
    "id": "lgs-8",
    "q": "Quality of leads — Prospect: \"How do you make sure I get quality leads and not junk?\"",
    "options": {
      "A": "We don't filter — you get whatever comes in",
      "B": "Quality-focused targeting, messaging tuned to repel low-quality leads, Lead Sheet Pro scoring and filtering, auto-qualifying questions, and nurturing leads until they're offer-ready",
      "C": "We guarantee every lead will buy",
      "D": "We just send more leads to make up for bad ones"
    },
    "correct": "B",
    "explanation": "Quality is engineered, not hoped for — targeting + messaging repels bad-fit leads, then Lead Sheet Pro scores and filters, auto-qualifying questions sort them, and nurturing warms them before they reach you."
  },
  {
    "id": "lgs-9",
    "q": "Follow-up system — Prospect: \"My leads currently die in my inbox. What happens after a lead comes in?\"",
    "options": {
      "A": "Nothing — follow-up is on you",
      "B": "A DFY nurture system kicks in: WhatsApp flows, email sequences, a 14–21 day follow-up cadence, voice-note scripts, and hot-lead extraction — all automated (WhatsApp API, CRM, alerts, lead recycling)",
      "C": "We call each lead for you personally",
      "D": "You get a list and a reminder email once"
    },
    "correct": "B",
    "explanation": "This is exactly the gap we close — leads get nurtured automatically over 14–21 days across WhatsApp and email, hot leads get flagged for you, and nothing slips because automation handles alerts and recycling."
  },
  {
    "id": "lgs-10",
    "q": "Outreach output — Prospect: \"Realistically, how many meetings can I expect from the outreach model?\"",
    "options": {
      "A": "50 meetings a week",
      "B": "Around 2–3 meetings booked per week, driven by weekly KPIs: ~50 leads saved, 30 connection requests, 20 follow-ups, and 5 meaningful conversations",
      "C": "We can't predict anything",
      "D": "One meeting a month"
    },
    "correct": "B",
    "explanation": "Set honest, system-based expectations — the weekly engine targets ~50 saved leads, 30 requests, 20 follow-ups, 5 real conversations, leading to roughly 2–3 booked meetings/week. It compounds over the 4 months."
  },
  {
    "id": "lgs-11",
    "q": "Eligibility (Ad-Based) — Prospect: \"I run a ₹3 Cr business and just want consistent leads. Am I a fit?\"",
    "options": {
      "A": "No, you're too small",
      "B": "Yes — Ad-Based is built for businesses doing roughly ₹1–50 Cr that want consistent, done-for-you lead generation and are ready to scale",
      "C": "Only if you're above ₹50 Cr",
      "D": "Only B2B businesses qualify"
    },
    "correct": "B",
    "explanation": "₹1–50 Cr is the sweet spot for Ad-Based — owners tired of unreliable agencies or DIY marketing who want a predictable, done-for-you system."
  },
  {
    "id": "lgs-12",
    "q": "Which model for B2B — Prospect: \"I sell to manufacturers and OEMs, and Facebook ads have never worked for me. Which option fits?\"",
    "options": {
      "A": "Ad-Based — run more Facebook ads",
      "B": "Outreach-Based — LinkedIn Sales Navigator prospecting is built for B2B, high-ticket sales, and businesses where social ads don't work",
      "C": "Neither applies to B2B",
      "D": "Both work identically for B2B"
    },
    "correct": "B",
    "explanation": "When the buyer is another company (OEMs, manufacturers, enterprises) and ads fall flat, Outreach-Based is the right call — it targets decision-makers directly on LinkedIn instead of relying on ad demand."
  },
  {
    "id": "lgs-13",
    "q": "Not-for — Prospect: \"I'm a brand-new startup still figuring out product-market fit — should I jump in?\"",
    "options": {
      "A": "Yes, this is ideal for brand-new startups",
      "B": "Not yet — Ad-Based isn't for pre-product-market-fit startups or those expecting overnight results without involvement; similarly, Outreach isn't for B2C/consumer businesses",
      "C": "Yes, but only the outreach model",
      "D": "Yes, results come overnight"
    },
    "correct": "B",
    "explanation": "Be upfront about fit. Ad-Based needs product-market fit and owner involvement. Outreach is B2B only — not for B2C. Honest disqualification builds trust and avoids refunds later."
  },
  {
    "id": "lgs-14",
    "q": "Guarantee — Prospect: \"What if it isn't working out for me early on?\"",
    "options": {
      "A": "No refunds at all",
      "B": "There's a 30-day money-back guarantee — full refund, no questions asked, if you're not satisfied within the first 30 days",
      "C": "Refund only if leads don't double",
      "D": "Refunds only after 4 months"
    },
    "correct": "B",
    "explanation": "Position it as zero-risk: 30 days, full refund, no questions asked. It lets a serious prospect start without fear while systems ramp up."
  },
  {
    "id": "lgs-15",
    "q": "Next step & scarcity — Prospect: \"Okay, what's the price and how do I start?\"",
    "options": {
      "A": "Quote a fixed price and push them to pay now",
      "B": "The price isn't listed publicly — the next step is a call with a JMAC representative (7000079000) / strategy call to design the right fit. Seats are limited to 20 businesses per batch, and the first 10 applications get a personal strategy call",
      "C": "Tell them it's free",
      "D": "Say prices rise every hour so they must decide instantly"
    },
    "correct": "B",
    "explanation": "Investment is discussed on the call after confirming model and fit. Use the genuine scarcity (20 per batch; first 10 applications get a personal strategy call — with JM for outreach) to drive action without false pressure."
  }
];

export const PPM_BANK: BankItem[] = [
  {
    "id": "ppm-1",
    "q": "Opening the call — You've just got the lead on the line. What's the right opener?",
    "options": {
      "A": "\"Sir, do you want to grow your sales? We have an amazing program.\"",
      "B": "Introduce yourself from Team Jitesh Manwani, remind them they submitted their name/number/email on the website for the Profit Pro one-day program, then ask if they'd be interested in implementation support to set up their sales team and systems",
      "C": "Immediately quote the fee and ask them to register",
      "D": "Ask them to call back when they're free"
    },
    "correct": "B",
    "explanation": "Anchor the call in their own action — they enquired. \"Aapne humari website par Profit Pro one-day program ke liye details submit kiye the.\" It earns the right to ask questions and removes the \"cold call\" feeling."
  },
  {
    "id": "ppm-2",
    "q": "Before pitching anything — The lead says \"Yes, tell me more.\" What do you do first?",
    "options": {
      "A": "Launch straight into the full Profit Pro pitch",
      "B": "Spend 2–3 minutes understanding their business with a few questions first, so you don't give them generic information",
      "C": "Send them the WhatsApp details and hang up",
      "D": "Tell them the price so they can decide quickly"
    },
    "correct": "B",
    "explanation": "\"Explain karne se pehle main aapke business ko 2–3 minutes samajh loon, taaki main aapko generic information na doon.\" Discovery before pitch — it lets you tie the workshop to their real problem later."
  },
  {
    "id": "ppm-3",
    "q": "The discovery questions — What's the correct sequence of things to understand before bridging to Profit Pro?",
    "options": {
      "A": "Fee → seat availability → venue",
      "B": "Product/service → who their customers are → current sales challenge → impact of that challenge → their goal for the next 3–6 months",
      "C": "Just ask \"what's your budget?\"",
      "D": "Only ask whether they're the decision-maker"
    },
    "correct": "B",
    "explanation": "Five-step flow — what they sell, who they sell to (B2B/B2C/distributors), their biggest sales challenge, the impact of it on the business, and what they'd want to improve in 3–6 months. This is the spine of the whole call."
  },
  {
    "id": "ppm-4",
    "q": "Clarifying the customer — How should you frame the \"who are your customers?\" question?",
    "options": {
      "A": "\"Are your customers rich or poor?\"",
      "B": "Offer examples — do they sell B2B to companies, B2C to individual customers, or through distributors/dealers — then repeat back what they say",
      "C": "Skip it; it doesn't matter",
      "D": "Assume they're B2C and move on"
    },
    "correct": "B",
    "explanation": "Give the lead easy rails to answer (B2B / B2C / distributors), then mirror it back: \"So your main customers are [type].\" Confirming you understood builds trust and sharpens your bridge."
  },
  {
    "id": "ppm-5",
    "q": "While they're explaining their challenge — The lead starts describing their sales problem. What do you do?",
    "options": {
      "A": "Interrupt to start pitching the solution",
      "B": "Pause, let them speak fully, and do not interrupt",
      "C": "Cut in with the fee",
      "D": "Change the subject to the 4-month program"
    },
    "correct": "B",
    "explanation": "The script says it explicitly — \"Pause. Let them speak. Do not interrupt.\" The more they talk about their pain, the easier the close. Listen first."
  },
  {
    "id": "ppm-6",
    "q": "What Profit Pro actually is — Lead: \"What kind of thing is this — some motivational seminar?\"",
    "options": {
      "A": "\"Yes, it's a motivational seminar to pump you up.\"",
      "B": "\"No — it's a one-day practical sales implementation workshop for business owners on how to set up their sales team and sales systems for better conversions, follow-ups, and profits. Not a motivation seminar.\"",
      "C": "\"It's a 4-month coaching course.\"",
      "D": "\"It's just a networking event.\""
    },
    "correct": "B",
    "explanation": "\"Ye normal motivation seminar nahi hai.\" Position it as practical and implementation-oriented — clear direction on setting up sales systems, not hype."
  },
  {
    "id": "ppm-7",
    "q": "How Profit Pro relates to the 4-month program — Lead: \"Is this the same as your big program?\"",
    "options": {
      "A": "\"Yes, it's exactly the same thing.\"",
      "B": "\"Profit Pro is the one-day workshop where you understand the full sales system. After it, you can either implement it yourself, or apply for our 4-month Sales Implementation Program if you want handholding.\"",
      "C": "\"No, they're completely unrelated.\"",
      "D": "\"You have to buy both together.\""
    },
    "correct": "B",
    "explanation": "Profit Pro comes first — understand the method in one day, then choose: DIY or take our 4-month implementation support. Don't blur the two; the workshop is the entry point."
  },
  {
    "id": "ppm-8",
    "q": "\"What exactly will I get in one day?\"",
    "options": {
      "A": "A motivational pep talk and free snacks",
      "B": "Clarity on structuring your sales team, what roles you need, designing your sales pipeline, tracking leads, improving follow-ups, increasing conversions, reducing owner dependency, running weekly sales reviews, and spotting where sales leakage is happening",
      "C": "Just a recording you can watch later",
      "D": "A list of leads to call"
    },
    "correct": "B",
    "explanation": "Be specific — name the concrete takeaways (team structure, roles, pipeline, lead tracking, follow-ups, conversions, owner dependency, weekly reviews, sales leakage). Specificity sells a one-day workshop."
  },
  {
    "id": "ppm-9",
    "q": "\"Will you also do the implementation for me?\"",
    "options": {
      "A": "\"Yes, the one-day workshop includes full implementation in your company.\"",
      "B": "\"Profit Pro is the one-day workshop to understand the system. If you want handholding to implement it, that's our separate 4-month Sales Implementation Program. First step is to attend Profit Pro, then decide.\"",
      "C": "\"No, we never do implementation.\"",
      "D": "\"Implementation is automatic, you don't need to do anything.\""
    },
    "correct": "B",
    "explanation": "Don't over-promise. The workshop = understanding; implementation help = the 4-month program. Keep the next step simple: attend Profit Pro first, then choose."
  },
  {
    "id": "ppm-10",
    "q": "\"What is the fee?\"",
    "options": {
      "A": "Apologize for the cost and offer a discount immediately",
      "B": "State the investment clearly, explain it's a full-day live workshop with practical, implementation-oriented training on sales systems, conversions, team structure, follow-ups and profit — not just knowledge but clear direction — then ask \"Should I book your seat?\"",
      "C": "Dodge the question and send details instead",
      "D": "Say the price changes daily"
    },
    "correct": "B",
    "explanation": "Say the number confidently, immediately wrap it in value (full-day, practical, clear direction to set up their system), then ask for the seat. Price → value → close."
  },
  {
    "id": "ppm-11",
    "q": "\"Just send me the details\"",
    "options": {
      "A": "Send the WhatsApp details and end the call",
      "B": "Before sending, ask what their main area of interest is (more leads, quality leads, follow-up, conversion, repeat business, owner dependency, profit), send the relevant points highlighted, and set a specific callback time to confirm the seat",
      "C": "Refuse to send anything until they pay",
      "D": "Send a generic brochure with no follow-up"
    },
    "correct": "B",
    "explanation": "\"Details bhejne se pehle ek cheez confirm karna chahunga — aapka main interest kis area mein hai?\" Tailor what you send, and lock a callback time so the lead doesn't go cold."
  },
  {
    "id": "ppm-12",
    "q": "\"I'm busy right now\"",
    "options": {
      "A": "\"Okay, bye.\" and hang up",
      "B": "Give a 20-second context of what Profit Pro is, then offer two specific callback times — \"today evening ya tomorrow morning?\"",
      "C": "Keep talking for 10 minutes anyway",
      "D": "Tell them to call back whenever"
    },
    "correct": "B",
    "explanation": "Respect their time but keep control — quick context, then a this-or-that callback choice. Two specific options beat \"whenever is fine,\" which leads nowhere."
  },
  {
    "id": "ppm-13",
    "q": "\"I'm not interested\"",
    "options": {
      "A": "Apologize and end the call immediately",
      "B": "Diagnose gently — ask whether it's a timing issue or that improving the sales system isn't a current priority — and handle each accordingly (send details if timing; probe owner-dependency/follow-up if priority)",
      "C": "Argue with them about why they're wrong",
      "D": "Hang up and mark them dead"
    },
    "correct": "B",
    "explanation": "\"Just for my understanding — timing issue hai, ya abhi priority nahi hai?\" Find the real reason before letting go. A timing \"no\" stays warm; a priority \"no\" opens one more relevant question."
  },
  {
    "id": "ppm-14",
    "q": "Bridging to the workshop — How should you connect their answers to Profit Pro?",
    "options": {
      "A": "Give the same generic pitch to everyone",
      "B": "Reference their exact stated challenge — \"especially because aapne bola ki [their challenge]\" — and link Profit Pro directly to solving it",
      "C": "Ignore what they said and read the brochure aloud",
      "D": "Talk only about Jitesh's achievements"
    },
    "correct": "B",
    "explanation": "The bridge is personalized: tie the workshop to the specific problem they named in discovery. \"Jo aap bata rahe ho, isi exact problem ke liye Profit Pro designed hai.\" That's why discovery comes first."
  },
  {
    "id": "ppm-15",
    "q": "Closing the registration — Lead is interested. What's the final step?",
    "options": {
      "A": "Say \"great, see you there\" and end the call",
      "B": "Share the details on WhatsApp — date, time, venue, investment, what they'll learn, and the seat-confirmation process — then send the payment/registration link and stay connected to complete the registration",
      "C": "Wait for them to find the link themselves",
      "D": "Tell them to register next week"
    },
    "correct": "B",
    "explanation": "Don't leave it hanging — send the full details (date, time, venue, investment, learnings, confirmation), then the payment/registration link, and stay on it until registration is done. A close isn't closed until the seat is booked."
  }
];

export const BANKS: Record<string, BankItem[]> = { kb: KB_BANK, sip: SIP_BANK, lgs: LGS_BANK, ppm: PPM_BANK };
