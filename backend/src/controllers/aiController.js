/**
 * ResQRoute — AI assistant controller.
 * Frontend → backend → (future: real AI API). The API key, when used, stays
 * on the backend only. Currently uses the safe rule-based triage service.
 */
const aiService = require("../services/aiService");
const { ok, asyncHandler } = require("../utils");

exports.chat = asyncHandler(async (req, res) => {
  const { message } = req.body || {};
  const result = aiService.chat(req.user.id, message || "");
  let doctor = null;
  if (result.specialist) {
    doctor = aiService.suggestDoctor(result.specialist);
  }
  return ok(res, {
    reply: result.reply,
    emergency: result.emergency,
    specialist: result.specialist,
    suggestedDoctor: doctor ? { id: doctor.id, name: doctor.name, specialization: doctor.specialization, distanceKm: doctor.distanceKm, available: doctor.available } : null,
    actions: result.actions,
    disclaimer: aiService.DISCLAIMER,
  });
});
