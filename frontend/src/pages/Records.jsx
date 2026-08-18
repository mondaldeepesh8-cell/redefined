import React, { useEffect, useState } from "react";
import { useApp } from "../context/AppContext.jsx";
import { recordService } from "../services";
import { Button, Card, EmptyState, Field, Modal, SectionHeading, SkeletonCards } from "../components/common/UI.jsx";
import { formatDateTime } from "../utils/format.js";

const TYPE_META = {
  consultation: { icon: "📋", label: "Consultation" },
  report: { icon: "🩸", label: "Report" },
  lab: { icon: "🧪", label: "Lab" },
  prescription: { icon: "🧾", label: "Prescription" },
};

export default function Records() {
  const { toast, lowInternet, queueAction } = useApp();
  const [records, setRecords] = useState(null);
  const [view, setView] = useState(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [form, setForm] = useState({ title: "", type: "report", content: "" });
  const [sending, setSending] = useState(false);

  const load = () => {
    recordService
      .list()
      .then(setRecords)
      .catch((e) => toast(e.message, "error"));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submitUpload = async () => {
    if (!form.title) {
      toast("Please add a title for the report.", "error");
      return;
    }
    if (lowInternet) {
      queueAction({ payload: { title: form.title, type: form.type, content: form.content } });
      toast("Low Internet Mode: report queued. It will upload when connected.", "info");
      setUploadOpen(false);
      setForm({ title: "", type: "report", content: "" });
      return;
    }
    setSending(true);
    try {
      await recordService.upload(form);
      toast("Report saved securely to your health records.", "success");
      setUploadOpen(false);
      setForm({ title: "", type: "report", content: "" });
      load();
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setSending(false);
    }
  };

  const download = (r) => {
    const text = `ResQRoute — Health record\nTitle: ${r.title}\nType: ${TYPE_META[r.type]?.label || r.type}\nDate: ${formatDateTime(r.date)}\n\n${r.content || ""}\n\nDemo record — hackathon prototype.`;
    const blob = new Blob([text], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `record-${r.id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <SectionHeading
        title="My Health Records"
        sub="Private and secure — only you and authorized doctors can view these"
        right={
          <Button size="sm" onClick={() => setUploadOpen(true)}>
            ⬆️ Upload Report
          </Button>
        }
      />

      <div className="banner banner-info">
        🔒 Your records are stored securely and only shared with doctors you consult.
      </div>

      {records ? (
        records.length === 0 ? (
          <EmptyState icon="🗂️" title="No health records yet." message="Upload a report or complete a consultation to get started." />
        ) : (
          <Card>
            {records.map((r) => (
              <div className="record-row" key={r.id}>
                <span className="record-ico">{TYPE_META[r.type]?.icon || "📄"}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <strong>{r.title}</strong>
                  <p className="small muted" style={{ margin: 0 }}>
                    {TYPE_META[r.type]?.label || r.type} · {formatDateTime(r.date)}
                  </p>
                </div>
                <Button size="sm" variant="secondary" onClick={() => setView(r)}>
                  View
                </Button>
                <Button size="sm" variant="ghost" onClick={() => download(r)}>
                  ⬇️
                </Button>
              </div>
            ))}
          </Card>
        )
      ) : (
        <SkeletonCards count={3} />
      )}

      {/* View modal */}
      <Modal open={!!view} onClose={() => setView(null)} title={view ? view.title : ""}>
        {view && (
          <div className="stack">
            <p className="small muted">
              {TYPE_META[view.type]?.label || view.type} · {formatDateTime(view.date)}
            </p>
            <p>{view.content || "No additional details."}</p>
            <div className="form-actions">
              <Button variant="secondary" onClick={() => download(view)}>
                ⬇️ Download
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Upload modal */}
      <Modal open={uploadOpen} onClose={() => setUploadOpen(false)} title="Upload Report">
        <Field label="Report title">
          <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Blood test report" />
        </Field>
        <Field label="Type">
          <select className="select" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
            <option value="report">Report</option>
            <option value="lab">Lab test</option>
            <option value="prescription">Prescription</option>
            <option value="consultation">Consultation</option>
          </select>
        </Field>
        <Field label="Notes">
          <textarea className="textarea" value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} placeholder="Any notes about this report…" />
        </Field>
        <p className="small muted">
          {lowInternet
            ? "🪫 Low Internet Mode: this report will be queued and uploaded automatically when your connection improves."
            : "In a real deployment you can attach scanned images/PDFs here."}
        </p>
        <div className="form-actions">
          <Button variant="secondary" onClick={() => setUploadOpen(false)}>
            Cancel
          </Button>
          <Button loading={sending} onClick={submitUpload}>
            {lowInternet ? "Queue Upload" : "Save Report"}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
