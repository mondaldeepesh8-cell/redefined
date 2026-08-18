/**
 * ResQRoute — AI health assistant service.
 *
 * A SAFE, rule-based triage assistant for the hackathon prototype.
 * It performs NO diagnosis and NO prescription. It asks clarifying questions,
 * gives general health guidance, suggests a specialist and escalates
 * emergency symptoms. The code is structured so a real LLM API (key kept on
 * the backend only) can be plugged into `chat()` later.
 */
const db = require("../models");

const DISCLAIMER =
  "I am a health guidance and triage assistant — not a doctor. I can help you understand your symptoms and find the right care, but a qualified healthcare professional should make all diagnosis and treatment decisions.";

const EMERGENCY_KEYWORDS = [
  "chest pain", "chest tightness", "breathing", "breathless", "breathlessness",
  "cannot breathe", "can't breathe", "unconscious", "unresponsive", "fainting",
  "fainted", "seizure", "convulsion", "fitting", "severe bleeding", "bleeding heavily",
  "blood in vomit", "vomiting blood", "stroke", "face droop", "slurred speech",
  "one side weak", "poison", "suicide", "overdose", "severe burn", "serious burn",
  "major accident", "severe injury", "neck injury", "not responding", "bluish lips",
  "turning blue", "high fever with rash", "severe dehydration", "can't keep water",
  "pale and sweaty", "cold clammy", "worsening fast",
];

const SPECIALIST_MAP = [
  { keywords: ["rash", "itching", "skin", "hives", "eczema", "acne"], specialist: "Dermatology", doctorSpecialization: "Dermatology" },
  { keywords: ["child", "baby", "kid", "infant", "vaccination"], specialist: "Pediatrics", doctorSpecialization: "Pediatrics" },
  { keywords: ["pregnant", "pregnancy", "period", "menstrual", "menstruation", "bleeding", "womb", "delivery"], specialist: "Gynecology", doctorSpecialization: "Gynecology" },
  { keywords: ["heart", "palpitation", "blood pressure", "bp", "cholesterol"], specialist: "Cardiology", doctorSpecialization: "Cardiology" },
  { keywords: ["joint", "knee", "back pain", "bone", "fracture", "sprain", "muscle", "shoulder"], specialist: "Orthopedics", doctorSpecialization: "Orthopedics" },
  { keywords: ["stomach", "abdomen", "diarrhoea", "diarrhea", "vomiting", "loose motion", "acidity"], specialist: "General Medicine", doctorSpecialization: "General Medicine" },
  { keywords: ["fever", "cough", "cold", "throat", "flu", "headache", "body ache", "tired", "weakness"], specialist: "General Medicine", doctorSpecialization: "General Physician" },
];

/** Very small in-memory conversation memory per user. */
const sessions = new Map();

/**
 * Chat entry point.
 * @param {string} userId
 * @param {string} message
 * @returns {{ reply: string, emergency: boolean, specialist: string|null, actions: object[] }}
 */
function chat(userId, message) {
  const text = (message || "").toLowerCase().trim();
  const session = sessions.get(userId) || { askedAbout: null, pendingSymptom: null };

  // 1) Emergency escalation — always takes priority.
  const emergencyHit = EMERGENCY_KEYWORDS.find((k) => text.includes(k));
  if (emergencyHit) {
    sessions.set(userId, { askedAbout: null, pendingSymptom: null });
    return {
      reply:
        `I understand this may be serious. Your description (${emergencyHit}) can indicate a medical emergency. ` +
        `Please do not wait — **seek emergency medical care immediately**. ` +
        `You can use the red EMERGENCY button in ResQRoute to book the nearest ambulance and find the closest hospital with an emergency bed. ` +
        `If possible, keep the patient's medicines and records handy.`,
      emergency: true,
      specialist: null,
      actions: ["Go to Emergency", "Book Ambulance"],
    };
  }

  // 2) If we asked a clarifying question, interpret the answer against it.
  if (session.pendingSymptom) {
    const symptom = session.pendingSymptom;
    sessions.set(userId, { askedAbout: null, pendingSymptom: null });
    const guidance = buildGuidance(symptom, text);
    return guidance;
  }

  // 3) Identify the main symptom.
  const symptom = identifySymptom(text);

  if (!symptom) {
    sessions.set(userId, { askedAbout: null, pendingSymptom: null });
    return {
      reply:
        `I'm here to help you find the right care. Could you tell me a little more about what you're feeling?\n\n` +
        `For example: "I have fever and cough for two days", "pain in my knee", "my child has a rash", or "I feel chest pain".`,
      emergency: false,
      specialist: null,
      actions: [],
    };
  }

  // 4) Ask one clarifying question before giving guidance (demo depth = 1).
  const question = clarifyingQuestion(symptom);
  if (question && !session.askedAbout) {
    sessions.set(userId, { askedAbout: symptom, pendingSymptom: symptom });
    return {
      reply: question,
      emergency: false,
      specialist: null,
      actions: [],
    };
  }

  // 5) Full guidance.
  sessions.set(userId, { askedAbout: null, pendingSymptom: null });
  return buildGuidance(symptom, text);
}

function identifySymptom(text) {
  const checks = [
    { key: "fever", labels: ["fever", "temperature", "body hot"] },
    { key: "cough", labels: ["cough", "coughing"] },
    { key: "cold", labels: ["cold", "runny nose", "sneezing"] },
    { key: "sore throat", labels: ["sore throat", "throat pain", "throat"] },
    { key: "headache", labels: ["headache", "head ache", "migraine"] },
    { key: "diarrhoea", labels: ["diarrhoea", "diarrhea", "loose motion", "loose stool"] },
    { key: "vomiting", labels: ["vomiting", "vomit", "nausea"] },
    { key: "stomach pain", labels: ["stomach", "abdomen", "tummy", "belly"] },
    { key: "joint pain", labels: ["joint", "knee pain", "back pain", "bone", "shoulder"] },
    { key: "rash", labels: ["rash", "itching", "itchy", "skin", "hives"] },
    { key: "pregnancy", labels: ["pregnant", "pregnancy", "period", "menstrual"] },
    { key: "child", labels: ["child", "baby", "kid", "infant", "son", "daughter"] },
    { key: "heart", labels: ["heart", "palpitation", "chest", "bp", "blood pressure"] },
    { key: "weakness", labels: ["weakness", "tired", "fatigue", "dizzy", "dizziness", "vertigo"] },
    { key: "injury", labels: ["fracture", "sprain", "injury", "wound", "cut", "fall"] },
    { key: "diabetes", labels: ["diabetes", "sugar", "blood sugar"] },
  ];
  for (const c of checks) {
    if (c.labels.some((l) => text.includes(l))) return c.key;
  }
  return null;
}

function clarifyingQuestion(symptom) {
  const map = {
    fever: "How long have you had the fever, and do you have any other symptoms like cough, body ache or vomiting?",
    cough: "How long have you had the cough — and is it dry, or do you bring out phlegm? Any fever along with it?",
    "sore throat": "Does the throat pain come with fever or difficulty swallowing?",
    headache: "How long have you had the headache? Any vomiting, blurry vision or neck stiffness with it?",
    diarrhoea: "How many loose motions in a day, and are you able to drink enough water? Any blood in stool?",
    vomiting: "Are you able to keep water down? Any fever or stomach pain with it?",
    "stomach pain": "Where exactly is the pain — upper or lower abdomen — and how long has it lasted?",
    "joint pain": "Which joints hurt, and did the pain start after an injury or gradually?",
    rash: "Since when do you have the rash, and is it spreading or itchy?",
    heart: "Are you feeling chest pain or pressure right now, or is it palpitations?",
    injury: "Did the injury involve a fall or heavy impact? Can you move the area normally?",
    child: "How old is the child, and what symptoms are you noticing?",
    weakness: "Has the weakness come suddenly, or gradually over days?",
  };
  return map[symptom] || null;
}

function buildGuidance(symptom, originalText) {
  const spec = SPECIALIST_MAP.find((s) => s.keywords.includes(symptom)) || null;
  const suggestions = [
    "Rest and drink plenty of fluids.",
    "Monitor your temperature and symptoms through the day.",
    "Book a video consultation with a doctor from home instead of travelling.",
    "Check hospital bed availability on ResQRoute before travelling anywhere.",
  ];

  let reply = "";
  switch (symptom) {
    case "fever":
      reply =
        "A fever with or without cough is very common. For the first 2–3 days you can rest, take fluids, and use paracetamol only if the fever is high (above 100°F) — but please confirm the right dose with a doctor or pharmacist. " +
        "Watch for danger signs: very high fever with rash, confusion, difficulty breathing, or inability to drink water — these need urgent care.";
      break;
    case "cough":
    case "cold":
    case "sore throat":
      reply =
        "Cough and cold usually settle with rest, warm fluids and steam inhalation. Avoid cold drinks and dusty places. " +
        "See a doctor if the cough lasts more than a week, brings blood, or comes with high fever or breathing difficulty.";
      break;
    case "headache":
      reply =
        "Most headaches settle with rest and water. A sudden severe headache, headache with vomiting, neck stiffness or blurry vision needs urgent medical review.";
      break;
    case "diarrhoea":
    case "vomiting":
    case "stomach pain":
      reply =
        "For stomach complaints the most important thing is to keep drinking water and ORS to avoid dehydration. Eat light food. " +
        "Seek urgent care if there is blood in stool/vomit, severe pain, or you cannot keep any water down.";
      break;
    case "joint pain":
      reply =
        "Joint or bone pain that started after an injury may need an X-ray. Pain that started gradually can often be managed with rest, hot/cold packs and gentle movement. An orthopedic doctor can guide you.";
      break;
    case "rash":
      reply =
        "Skin rashes have many causes — a dermatologist can look at photos during a video consultation and guide treatment, which is very convenient if you live far from a clinic.";
      break;
    case "pregnancy":
      reply =
        "For pregnancy and women's health concerns, please consult a gynecologist. Regular antenatal check-ups are important. If there is heavy bleeding or severe abdominal pain, seek emergency care.";
      break;
    case "child":
      reply =
        "For children, please consult a pediatrician. If a child has high fever with rash, breathing difficulty, fits, or is unusually sleepy, seek urgent care immediately.";
      break;
    case "heart":
      reply =
        "Heart-related symptoms should always be taken seriously. Chest pain or pressure, especially with sweating or breathlessness, is an emergency — press the EMERGENCY button now. For ongoing blood pressure or cholesterol concerns, a cardiologist can help over video consultation.";
      break;
    case "weakness":
      reply =
        "Weakness or dizziness can come from many causes — dehydration, low sugar, anaemia, or other conditions. Sudden weakness on one side of the body or face is an emergency (possible stroke) — seek urgent care.";
      break;
    case "injury":
      reply =
        "For injuries, keep the area still, apply ice to reduce swelling, and see a doctor if you cannot move it normally or there is severe pain or deformity. An orthopedist can assess you over video first.";
      break;
    case "diabetes":
      reply =
        "For diabetes and blood sugar concerns, regular monitoring and a doctor's follow-up are essential. If you feel extremely weak, sweaty or confused, check your sugar and seek urgent care if it is very low or very high.";
      break;
    default:
      reply =
        "Based on what you've told me, I'd suggest rest, fluids and monitoring for now. If symptoms persist for more than a couple of days, a doctor's consultation is the right next step.";
  }

  const specialistLabel = spec ? spec.specialist : null;
  return {
    reply: `${reply}\n\n${DISCLAIMER}`,
    emergency: false,
    specialist: specialistLabel,
    actions: specialistLabel ? ["Book Consultation"] : [],
  };
}

/** Suggest a nearby specialist doctor from demo data (optional helper). */
function suggestDoctor(specialistLabel) {
  if (!specialistLabel) return null;
  const match =
    db.find("doctors", (d) => d.specialization === specialistLabel && d.available)[0] ||
    db.find("doctors", (d) => d.specialization === specialistLabel)[0] ||
    db.find("doctors", (d) => d.available)[0];
  return match || null;
}

module.exports = { chat, suggestDoctor, DISCLAIMER };
