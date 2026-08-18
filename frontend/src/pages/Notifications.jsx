import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext.jsx";
import { notificationService } from "../services";
import { NotificationCard } from "../components/cards/Cards.jsx";
import { Button, EmptyState, SectionHeading, SkeletonCards } from "../components/common/UI.jsx";

export default function Notifications() {
  const { toast, refreshNotifs } = useApp();
  const navigate = useNavigate();
  const [list, setList] = useState(null);

  const load = () => {
    notificationService
      .list()
      .then(setList)
      .catch((e) => toast(e.message, "error"));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const open = async (n) => {
    if (!n.read) {
      try {
        await notificationService.markRead(n.id);
        load();
        refreshNotifs();
      } catch (e) {
        /* ignore */
      }
    }
    if (n.link) navigate(n.link);
  };

  const markAll = async () => {
    try {
      await notificationService.markAllRead();
      load();
      refreshNotifs();
      toast("All notifications marked as read.", "success");
    } catch (e) {
      toast(e.message, "error");
    }
  };

  return (
    <div>
      <SectionHeading
        title="Notifications"
        sub="Medicine, appointment, ambulance & care updates"
        right={
          <Button size="sm" variant="secondary" onClick={markAll}>
            Mark all read
          </Button>
        }
      />

      {list ? (
        list.length === 0 ? (
          <EmptyState icon="🔔" title="No notifications yet." message="You'll see care updates here — reminders, confirmations and alerts." />
        ) : (
          <div className="stack">
            {list.map((n) => (
              <NotificationCard key={n.id} notification={n} onOpen={open} />
            ))}
          </div>
        )
      ) : (
        <SkeletonCards count={4} />
      )}
    </div>
  );
}
