import { useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { tasksAPI } from '@/services/api';

const TRIGGER_LABELS = {
  '1h': { label: 'em 1 hora', type: 'info' },
  '10m': { label: 'em 10 minutos', type: 'warning' },
  'due': { label: 'agora', type: 'warning' },
  'overdue': { label: 'ATRASADA', type: 'error' },
};

/**
 * Polls /api/tasks/reminders every 60s and shows in-app toasts when:
 * - task due in 1h, 10min, now (at time), or is overdue.
 * Backend marks reminders_sent to avoid duplicates per-session/per-browser.
 */
export default function ReminderWatcher() {
  const timerRef = useRef(null);

  useEffect(() => {
    const check = async () => {
      try {
        const r = await tasksAPI.reminders();
        const triggers = r.data.reminders || [];
        triggers.forEach(({ task, trigger }) => {
          const meta = TRIGGER_LABELS[trigger];
          if (!meta) return;
          const time = new Date(task.start_datetime).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
          const msg = `${task.title} · ${time}`;
          const description = trigger === 'overdue'
            ? 'Tarefa atrasada. Atualize o status.'
            : `Tarefa ${meta.label}`;
          const fn = toast[meta.type] || toast;
          fn(msg, { description, duration: 8000 });
        });
      } catch (_) { /* silent */ }
    };
    // Initial delayed run + periodic
    const first = setTimeout(check, 3000);
    timerRef.current = setInterval(check, 60000);
    return () => {
      clearTimeout(first);
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  return null;
}
