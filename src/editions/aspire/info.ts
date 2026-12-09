// Plain-language explanations for the practitioner dashboard ("?" popups).
// Draft wording for review by Mel and Odessa: edit freely, keep each part to 1 to 3 sentences.
// Numbers here must match the rules in summary.ts and config.ts.

export const ASPIRE_INFO = {
  whatChanged: {
    title: "What changed",
    what: "For each area, PulseKey compares the patient's last 3 check-ins with their check-ins around the last visit (or the start of the period you choose). Scores are patient-reported, 0 to 10.",
    interpret: "Little change: under 0.75 points. Modest improvement or decline: 0.75 to 2.5 points. Improved or declined markedly: 2.5 points or more. For stress, lower is better. Not enough data means fewer than 2 check-ins to compare.",
    action: "Use it to decide what to ask about at the visit. Open \"All trends, data & score checks\" to see the exact check-ins behind each line.",
  },
  appointments: {
    title: "Appointments",
    what: "Patients booked today and tomorrow, so you can review their check-ins before the visit. Select a patient to open their summary.",
    interpret: "\"To review\" counts concerns, changes outside the presenting concern, or a PulseKey check-in that is due. In the pilot, appointments would be entered by the clinic or synced from the booking system.",
    action: "Before each visit, open the patient and read \"What changed\". It should take under 2 minutes.",
  },
  crossSymptom: {
    title: "Change outside the presenting concern",
    what: "Shown when another area improved while the presenting concern stayed about the same or got worse, or when another area improved markedly.",
    interpret: "It is an observation from what the patient reported. It does not mean a treatment, supplement or remedy caused the change.",
    action: "Ask the patient about it. Patients often do not connect improvements in one area with their plan, so this helps avoid concluding too early that a plan is not working.",
  },
  adherence: {
    title: "Supplement adherence",
    what: "The share of tracked care plan items the patient logged as taken or done as agreed, over the selected period. Only items with \"Track adherence\" switched on are counted.",
    interpret: "It is self-reported. A low number can mean missed doses or simply that the patient did not log it.",
    action: "If adherence is low, ask what got in the way (cost, timing, forgetting, side effects) before changing the plan.",
  },
  checkIns: {
    title: "Check-ins completed",
    what: "Check-ins the patient completed, out of the check-ins expected for the cadence you set (daily, every 3 days or weekly) during the period.",
    interpret: "Patients are told check-ins are not required every day. A lower number is not a failure, but trends are less certain with fewer check-ins.",
    action: "If a patient checks in rarely, consider a lighter cadence or fewer questions rather than more reminders.",
  },
  pulseKeyWeekly: {
    title: "PulseKey weekly minimum",
    what: "PulseKey (the voice and drawing check-in) must be completed at least once every 7 days. Shows when it was last done.",
    interpret: "\"Due now\" means 7 days have passed. The patient is asked to complete PulseKey first at their next check-in.",
    action: "No action needed in most cases. If it stays overdue, mention it at the next visit.",
  },
  pulseKeyCheckIn: {
    title: "Voice and drawing check-in",
    what: "The patient answers short voice prompts and draws freely with Monai, mentAImage's AI wellness companion. Monai offers the patient a short AI reflection on the drawing. Drawing gives patients another way to express stress that can be hard to put into words.",
    interpret: "You see the drawing and Monai's reflection as context, next to what the patient reported. The reflection is a wellness prompt, not a diagnosis or clinical assessment. This demo shows counts only.",
    action: "Use it to start a conversation at the visit, for example by asking what the drawing means to the patient. All clinical decisions stay with you.",
  },
  priority: {
    title: "Requires attention or follow-up",
    what: "Your patients, ordered so the ones with something new appear first. In the pilot, clinic staff with access could also use this list to triage.",
    interpret: "Order: patient-reported concerns first, then areas that declined, then changes outside the presenting concern, then patients with few recent check-ins. \"Nothing new\" means no flags since the last visit.",
    action: "Start at the top. Select a patient to see their chart and what changed.",
  },
  scoreCheck: {
    title: "Score check at visit",
    what: "Record the total score of a validated questionnaire (PSS-10 or Copenhagen Burnout Inventory, personal burnout) that the patient completes during the visit. It takes about 2 to 3 minutes.",
    interpret: "These scores are used to check how well PulseKey scores match established questionnaires over time. They are not used to diagnose, and the patient does not see a comparison.",
    action: "Enter only the total score, at each visit if possible. Consistency matters more than frequency.",
  },
  wellness: {
    title: "Wellness tools",
    what: "The breathing, grounding, relaxation and mindfulness exercises already in the PulseKey app. The patient sees only the tools you choose here and in the lifestyle library, so the list stays short. Tools you add show as New for the patient.",
    interpret: "Use counts cover the last 30 days. Uses of tools you have since removed are counted separately.",
    action: "Choose at least 5 tools in total at each visit, across wellness and lifestyle. You can change them at the next visit or any time from here.",
  },
} as const;
