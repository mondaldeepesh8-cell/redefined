import React, { useEffect, useMemo, useState } from "react";
import { useApp } from "../context/AppContext.jsx";
import { medicineService, reminderService } from "../services";
import { Button, Card, EmptyState, Field, Modal, SectionHeading, SkeletonCards, StatusBadge } from "../components/common/UI.jsx";
import { MedicineCard } from "../components/cards/Cards.jsx";
import { cx, formatDate, formatDateTime } from "../utils/format.js";

const TIME_OPTIONS = ["06:00", "09:00", "12:00", "15:00", "18:00", "21:00"];

function todayDayIndex(startDate) {
  const start = new Date(`${startDate}T00:00:00`);
  return Math.floor((Date.now() - start.getTime()) / 86400000) + 1;
}

export default function Medicines() {
  const { toast } = useApp();
  const [medicines, setMedicines] = useState(null);
  const [prescriptions, setPrescriptions] = useState(null);
  const [reminders, setReminders] = useState(null);
  const [reminderModal, setReminderModal] = useState(null);
  const [form, setForm] = useState({ medicineName: "", dose: "1 dose", times: ["09:00"], durationDays: 5 });
  const [sending, setSending] = useState(false);

  const loadAll = () => {
    setMedicines(null);
    Promise.all([medicineService.list(), medicineService.prescriptions(), reminderService.list()])
      .then(([m, p, r]) => {
        setMedicines(m);
        setPrescriptions(p);
        setReminders(r);
      })
      .catch((e) => toast(e.message, "error"));
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleTime = (t) => {
    setForm((f) => {
      const has = f.times.includes(t);
      if (has) return { ...f, times: f.times.filter((x) => x !== t) };
      if (f.times.length >= 3) {
        toast("You can set up to 3 dose times.", "info");
        return f;
      }
      return { ...f, times: [...f.times, t].sort() };
    });
  };

  const createReminder = async () => {
    if (!form.medicineName || form.times.length === 0) {
      toast("Please add the medicine name and at least one time.", "error");
      return;
    }
    setSending(true);
    try {
      await reminderService.create(form);
      toast("Reminder set! ResQRoute will help you stay on track.", "success");
      setReminderModal(null);
      setForm({ medicineName: "", dose: "1 dose", times: ["09:00"], durationDays: 5 });
      setReminders(await reminderService.list());
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setSending(false);
    }
  };

  const confirmDose = async (reminder, day, time) => {
    try {
      await reminderService.confirm(reminder.id, day, time);
      toast(`${reminder.medicineName} marked as taken. Well done! 💪`, "success");
      setReminders(await reminderService.list());
    } catch (e) {
      toast(e.message, "error");
    }
  };

  const downloadPrescription = (p) => {
    const text = `ResQRoute — Digital Prescription\nDoctor: ${p.doctor ? p.doctor.name : ""}\nDate: ${formatDateTime(p.date)}\nDiagnosis: ${p.diagnosis || ""}\n\nMedicines:\n${p.items
      .map((i) => `• ${i.name} — ${i.dose}, ${i.frequency}, ${i.duration}. ${i.instructions}`)
      .join("\n")}\n\nAdvice: ${p.advice || ""}\n\nThis is a demo prescription for the hackathon prototype.`;
    const blob = new Blob([text], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `prescription-${p.id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const loading = medicines === null || prescriptions === null || reminders === null;

  return (
    <div>
      <SectionHeading
        title="My Medicines"
        sub="Digital prescriptions, reminders and adherence"
      />

      {loading ? (
        <SkeletonCards count={2} />
      ) : (
        <>
          {/* Prescriptions */}
          <h3 style={{ fontSize: 18, margin: "8px 0" }}>🧾 Prescriptions</h3>
          {prescriptions.length === 0 ? (
            <EmptyState icon="🧾" title="No prescriptions yet." message="After a consultation, your doctor's digital prescription appears here." />
          ) : (
            <div className="stack">
              {prescriptions.map((p) => (
                <Card key={p.id} title={`Prescription — ${p.doctor ? p.doctor.name : ""}`} sub={`${formatDateTime(p.date)}`}>
                  {p.diagnosis && <p className="small"><strong>Diagnosis:</strong> {p.diagnosis}</p>}
                  <div className="stack" style={{ gap: 6, marginTop: 8 }}>
                    {p.items.map((it) => (
                      <div key={it.id || it.name} className="row-between" style={{ background: "#f8fafc", borderRadius: 10, padding: "8px 12px" }}>
                        <div>
                          <strong>{it.name}</strong>
                          <p className="small muted" style={{ margin: 0 }}>
                            {it.dose} · {it.frequency} · {it.duration}
                          </p>
                        </div>
                        <Button size="sm" variant="secondary" onClick={() => downloadPrescription(p)}>
                          ⬇️ Download
                        </Button>
                      </div>
                    ))}
                  </div>
                  {p.advice && <p className="small muted" style={{ marginTop: 8 }}>💡 {p.advice}</p>}
                </Card>
              ))}
            </div>
          )}

          {/* Medicines */}
          <h3 style={{ fontSize: 18, margin: "22px 0 10px" }}>💊 Current medicines</h3>
          {medicines.length === 0 ? (
            <EmptyState icon="💊" title="No medicines added yet." message="Your doctor's prescriptions will appear here." />
          ) : (
            <div className="grid">
              {medicines.map((m) => (
                <MedicineCard key={m.id} medicine={m} onSetReminder={() => setReminderModal({ ...m })} />
              ))}
            </div>
          )}

          {/* Reminders */}
          <h3 style={{ fontSize: 18, margin: "22px 0 10px" }}>⏰ Reminders & adherence</h3>
          {reminders.length === 0 ? (
            <EmptyState icon="⏰" title="No reminders set." message='Tap "Set Reminder" on a medicine to get started.' />
          ) : (
            <div className="stack">
              {reminders.map((r) => {
                const dayIdx = todayDayIndex(r.startDate);
                const todaySlots = r.slots.filter((s) => s.day === dayIdx);
                return (
                  <Card key={r.id} title={r.medicineName} sub={`${r.dose} · ${r.times.join(", ")} · ${r.durationDays} days (from ${formatDate(r.startDate)})`}>
                    {r.hasPendingMissed && (
                      <div className="banner banner-danger" role="alert" style={{ marginTop: 4 }}>
                        ⚠️ You haven't confirmed your scheduled medicine. Please take it if due and mark it as taken.
                      </div>
                    )}
                    <div className="adherence-wrap">
                      <div className="row-between small">
                        <span>Adherence: <strong>{r.adherence === null ? "—" : `${r.adherence}%`}</strong></span>
                        <span>
                          ✅ {r.taken} taken · ❌ {r.missed} missed · ⏳ {r.upcoming.length} upcoming
                        </span>
                      </div>
                      <div className="adherence-bar" style={{ marginTop: 6 }}>
                        <div className="adherence-fill" style={{ width: `${r.adherence === null ? 0 : r.adherence}%` }} />
                      </div>
                    </div>

                    {/* Today's doses */}
                    <p className="small" style={{ margin: "12px 0 6px", fontWeight: 700 }}>
                      Today's doses:
                    </p>
                    <div className="dose-grid">
                      {todaySlots.map((s) => (
                        <button
                          key={s.time}
                          className={cx("dose-cell", s.status)}
                          disabled={s.status === "taken"}
                          onClick={() => confirmDose(r, s.day, s.time)}
                          style={{ cursor: s.status === "taken" ? "default" : "pointer" }}
                        >
                          {s.time}
                          <br />
                          {s.status === "taken" ? "✅ Taken" : s.status === "missed" ? "❌ Missed — tap to mark" : "⏳ Tap when taken"}
                        </button>
                      ))}
                    </div>

                    <details style={{ marginTop: 10 }}>
                      <summary className="small" style={{ cursor: "pointer", fontWeight: 700 }}>
                        View full schedule
                      </summary>
                      <div className="dose-grid">
                        {r.slots.map((s, i) => (
                          <span key={i} className={cx("dose-cell", s.status)}>
                            Day {s.day} · {s.time}
                          </span>
                        ))}
                      </div>
                    </details>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Set reminder modal */}
      <Modal open={!!reminderModal} onClose={() => setReminderModal(null)} title="Set Reminder">
        {reminderModal && (
          <div>
            <Field label="Medicine">
              <input className="input" value={form.medicineName} onChange={(e) => setForm({ ...form, medicineName: e.target.value })} placeholder={reminderModal.name} />
            </Field>
            <Field label="Dose">
              <input className="input" value={form.dose} onChange={(e) => setForm({ ...form, dose: e.target.value })} placeholder="e.g. 1 tablet" />
            </Field>
            <Field label="Dose times (select up to 3)">
              <div className="chip-row">
                {TIME_OPTIONS.map((t) => (
                  <button key={t} className={cx("chip", form.times.includes(t) && "chip-active")} onClick={() => toggleTime(t)}>
                    {t}
                  </button>
                ))}
              </div>
            </Field>
            <Field label="Duration (days)">
              <input className="input" type="number" min={1} max={30} value={form.durationDays} onChange={(e) => setForm({ ...form, durationDays: Number(e.target.value) })} />
            </Field>
            <div className="form-actions">
              <Button variant="secondary" onClick={() => setReminderModal(null)}>
                Cancel
              </Button>
              <Button loading={sending} onClick={createReminder}>
                Save Reminder
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
