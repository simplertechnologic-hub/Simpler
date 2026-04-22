import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Layout from '@/components/Layout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { CalendarDays, ChevronLeft, ChevronRight, Plus, CheckCircle2, Pencil, Trash2, Clock, AlertCircle, Circle, User as UserIcon, Check } from 'lucide-react';
import { toast } from 'sonner';
import { tasksAPI, usersAPI } from '@/services/api';

const MONTHS = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const WEEKDAYS_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

const PRIORITY_META = {
  alta:  { label: 'Alta',  dot: 'bg-red-500',    border: 'border-red-200',    pill: 'bg-red-50 text-red-700 border-red-200' },
  media: { label: 'Média', dot: 'bg-amber-500',  border: 'border-amber-200',  pill: 'bg-amber-50 text-amber-700 border-amber-200' },
  baixa: { label: 'Baixa', dot: 'bg-emerald-500',border: 'border-emerald-200',pill: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
};

const STATUS_META = {
  pendente:     { label: 'Pendente',     pill: 'bg-slate-100 text-slate-700 border-slate-200' },
  em_andamento: { label: 'Em andamento', pill: 'bg-blue-50 text-blue-700 border-blue-200' },
  concluido:    { label: 'Concluído',    pill: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
};

const toLocalIsoInput = (date) => {
  // Format Date -> "yyyy-MM-ddTHH:mm" for datetime-local input
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const formatTime = (iso) => {
  if (!iso) return '';
  return new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
};

const isSameDay = (a, b) =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

const buildMonthGrid = (viewDate) => {
  const firstOfMonth = new Date(viewDate.getFullYear(), viewDate.getMonth(), 1);
  const startDay = firstOfMonth.getDay(); // 0=Sun
  const start = new Date(firstOfMonth);
  start.setDate(start.getDate() - startDay);
  const days = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    days.push(d);
  }
  return days;
};

const buildWeekGrid = (viewDate) => {
  const start = new Date(viewDate);
  start.setDate(start.getDate() - start.getDay());
  const days = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    days.push(d);
  }
  return days;
};

const Agenda = ({ user, onLogout }) => {
  const today = useMemo(() => new Date(), []);
  const [viewMode, setViewMode] = useState('month'); // month | week
  const [viewDate, setViewDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [tasks, setTasks] = useState([]);
  const [allMonthTasks, setAllMonthTasks] = useState([]); // used for calendar indicators
  const [filter, setFilter] = useState('day'); // day | today | overdue | next7 | mine | team
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [team, setTeam] = useState([]);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const fetchTeam = useCallback(async () => {
    try {
      const r = await usersAPI.getAll();
      setTeam(r.data || []);
    } catch (_) { setTeam([]); }
  }, []);

  const loadMonthTasks = useCallback(async () => {
    // Fetch all tasks in the currently viewed month (for calendar indicators + day list)
    try {
      const first = new Date(viewDate.getFullYear(), viewDate.getMonth(), 1);
      const last = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 0);
      const pad = (n) => String(n).padStart(2, '0');
      const from = `${first.getFullYear()}-${pad(first.getMonth() + 1)}-${pad(first.getDate())}`;
      const to = `${last.getFullYear()}-${pad(last.getMonth() + 1)}-${pad(last.getDate())}`;
      const r = await tasksAPI.list({ date_from: from, date_to: to });
      setAllMonthTasks(r.data || []);
    } catch (_) { setAllMonthTasks([]); }
  }, [viewDate]);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    try {
      let params = {};
      if (filter === 'today') params.filter = 'today';
      else if (filter === 'overdue') params.filter = 'overdue';
      else if (filter === 'next7') params.filter = 'next7';
      else if (filter === 'mine') params.filter = 'mine';
      else if (filter === 'team') { /* base role-scoped query, team == everything allowed */ }
      else if (filter === 'day') {
        const pad = (n) => String(n).padStart(2, '0');
        const d = `${selectedDate.getFullYear()}-${pad(selectedDate.getMonth() + 1)}-${pad(selectedDate.getDate())}`;
        params.date_from = d;
        params.date_to = d;
      }
      const r = await tasksAPI.list(params);
      setTasks(r.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [filter, selectedDate]);

  useEffect(() => { fetchTeam(); }, [fetchTeam]);
  useEffect(() => { loadMonthTasks(); }, [loadMonthTasks]);
  useEffect(() => { loadTasks(); }, [loadTasks]);

  // Auto-refresh every 60s to reflect team changes in near real-time
  useEffect(() => {
    const t = setInterval(() => { loadTasks(); loadMonthTasks(); }, 60000);
    return () => clearInterval(t);
  }, [loadTasks, loadMonthTasks]);

  const tasksByDay = useMemo(() => {
    const map = {};
    const nowIso = new Date().toISOString();
    allMonthTasks.forEach(t => {
      const d = (t.start_datetime || '').slice(0, 10);
      if (!d) return;
      const agg = map[d] || { count: 0, overdue: 0, hasAlta: false };
      agg.count += 1;
      if (t.status !== 'concluido' && t.start_datetime < nowIso) agg.overdue += 1;
      if (t.priority === 'alta') agg.hasAlta = true;
      map[d] = agg;
    });
    return map;
  }, [allMonthTasks]);

  const monthDays = useMemo(() => buildMonthGrid(viewDate), [viewDate]);
  const weekDays = useMemo(() => buildWeekGrid(viewDate), [viewDate]);

  const goPrev = () => {
    setViewDate(prev => {
      const d = new Date(prev);
      if (viewMode === 'month') d.setMonth(d.getMonth() - 1);
      else d.setDate(d.getDate() - 7);
      return d;
    });
  };
  const goNext = () => {
    setViewDate(prev => {
      const d = new Date(prev);
      if (viewMode === 'month') d.setMonth(d.getMonth() + 1);
      else d.setDate(d.getDate() + 7);
      return d;
    });
  };
  const goToday = () => {
    const now = new Date();
    setViewDate(now);
    setSelectedDate(now);
    setFilter('day');
  };

  const openCreate = () => {
    setEditing({
      title: '',
      description: '',
      start_datetime: toLocalIsoInput((() => { const d = new Date(selectedDate); d.setHours(9, 0, 0, 0); return d; })()),
      priority: 'media',
      status: 'pendente',
      assignee_id: user?.id || '',
    });
    setModalOpen(true);
  };
  const openEdit = (t) => {
    setEditing({
      id: t.id,
      title: t.title,
      description: t.description || '',
      start_datetime: toLocalIsoInput(new Date(t.start_datetime)),
      priority: t.priority,
      status: t.status,
      assignee_id: t.assignee_id || user?.id,
    });
    setModalOpen(true);
  };

  const saveTask = async () => {
    if (!editing?.title?.trim()) { toast.error('Título é obrigatório'); return; }
    if (!editing?.start_datetime) { toast.error('Data/hora é obrigatória'); return; }
    const payload = {
      title: editing.title.trim(),
      description: editing.description || '',
      start_datetime: new Date(editing.start_datetime).toISOString(),
      priority: editing.priority,
      status: editing.status,
      assignee_id: editing.assignee_id,
    };
    try {
      if (editing.id) {
        await tasksAPI.update(editing.id, payload);
        toast.success('Tarefa atualizada');
      } else {
        await tasksAPI.create(payload);
        toast.success('Tarefa criada');
      }
      setModalOpen(false);
      setEditing(null);
      loadTasks();
      loadMonthTasks();
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Erro ao salvar tarefa');
    }
  };

  const markComplete = async (t) => {
    try {
      await tasksAPI.complete(t.id);
      toast.success('Tarefa concluída');
      loadTasks();
      loadMonthTasks();
    } catch (e) {
      toast.error('Erro ao concluir');
    }
  };

  const removeTask = async () => {
    if (!confirmDelete) return;
    try {
      await tasksAPI.remove(confirmDelete.id);
      toast.success('Tarefa excluída');
      setConfirmDelete(null);
      loadTasks();
      loadMonthTasks();
    } catch (e) {
      toast.error('Erro ao excluir');
    }
  };

  const nowIso = new Date().toISOString();
  const sortedTasks = [...tasks].sort((a, b) => (a.start_datetime || '').localeCompare(b.start_datetime || ''));

  const selectedDayLabel = filter === 'day'
    ? selectedDate.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })
    : filter === 'today' ? 'Hoje'
    : filter === 'overdue' ? 'Atrasadas'
    : filter === 'next7' ? 'Próximos 7 dias'
    : filter === 'mine' ? 'Minhas tarefas'
    : 'Equipe';

  return (
    <Layout user={user} onLogout={onLogout}>
      <div className="p-4 sm:p-6 lg:p-8 animate-fade-in">
        {/* Header */}
        <div className="mb-6 flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2" data-testid="agenda-title">
              <CalendarDays className="w-6 h-6 text-blue-600" /> Agenda Inteligente
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">Tarefas, compromissos e lembretes em tempo real</p>
          </div>
          <Button onClick={openCreate} className="bg-blue-600 hover:bg-blue-700 text-white h-9 gap-2 text-xs font-semibold" data-testid="new-task-btn">
            <Plus className="w-4 h-4" /> Nova tarefa
          </Button>
        </div>

        {/* Calendar Card */}
        <Card className="border border-slate-200 shadow-sm mb-6" data-testid="calendar-card">
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
              <div className="flex items-center gap-1.5">
                <Button variant="outline" size="sm" className="h-8 w-8 p-0 border-slate-200" onClick={goPrev} data-testid="cal-prev"><ChevronLeft className="w-4 h-4" /></Button>
                <div className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-900 min-w-[140px] text-center">
                  {viewMode === 'month'
                    ? `${MONTHS[viewDate.getMonth()]} ${viewDate.getFullYear()}`
                    : `Sem. de ${weekDays[0].toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}`}
                </div>
                <Button variant="outline" size="sm" className="h-8 w-8 p-0 border-slate-200" onClick={goNext} data-testid="cal-next"><ChevronRight className="w-4 h-4" /></Button>
                <Button variant="outline" size="sm" className="h-8 px-2.5 text-xs border-slate-200 ml-1" onClick={goToday} data-testid="cal-today">Hoje</Button>
              </div>
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                <button onClick={() => setViewMode('month')} className={`px-3 py-1 text-xs font-semibold rounded-md ${viewMode === 'month' ? 'bg-white shadow text-slate-900' : 'text-slate-600'}`} data-testid="view-month">Mensal</button>
                <button onClick={() => setViewMode('week')} className={`px-3 py-1 text-xs font-semibold rounded-md ${viewMode === 'week' ? 'bg-white shadow text-slate-900' : 'text-slate-600'}`} data-testid="view-week">Semanal</button>
              </div>
            </div>

            {/* Weekday header */}
            <div className="grid grid-cols-7 gap-1 mb-1">
              {WEEKDAYS_SHORT.map(w => (
                <div key={w} className="text-[11px] font-bold uppercase tracking-wider text-slate-400 text-center py-1">{w}</div>
              ))}
            </div>

            {/* Grid */}
            <div className="grid grid-cols-7 gap-1">
              {(viewMode === 'month' ? monthDays : weekDays).map((d, idx) => {
                const key = d.toISOString().slice(0, 10);
                const meta = tasksByDay[key];
                const inMonth = viewMode === 'week' || d.getMonth() === viewDate.getMonth();
                const isToday = isSameDay(d, today);
                const isSelected = filter === 'day' && isSameDay(d, selectedDate);
                return (
                  <button
                    key={idx}
                    onClick={() => { setSelectedDate(d); setFilter('day'); if (viewMode === 'month' && d.getMonth() !== viewDate.getMonth()) setViewDate(new Date(d)); }}
                    className={`relative text-left p-2 ${viewMode === 'month' ? 'h-16 sm:h-20' : 'h-24'} rounded-lg border transition-all ${
                      isSelected ? 'border-blue-500 bg-blue-50 ring-2 ring-blue-500/20' :
                      isToday ? 'border-blue-300 bg-blue-50/50' :
                      'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                    } ${!inMonth ? 'opacity-40' : ''}`}
                    data-testid={`cal-day-${key}`}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`text-xs font-semibold ${isToday ? 'text-blue-700' : 'text-slate-900'}`}>{d.getDate()}</span>
                      {meta?.overdue > 0 && (
                        <AlertCircle className="w-3 h-3 text-red-500" strokeWidth={2.5} />
                      )}
                    </div>
                    {meta && (
                      <div className="mt-1 flex flex-wrap gap-0.5">
                        {meta.hasAlta && <span className="w-1.5 h-1.5 rounded-full bg-red-500" />}
                        <span className="text-[10px] font-semibold text-slate-600">{meta.count} {meta.count === 1 ? 'tarefa' : 'tarefas'}</span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2 mb-4" data-testid="filters-row">
          {[
            { v: 'day', l: 'Dia selecionado' },
            { v: 'today', l: 'Hoje' },
            { v: 'overdue', l: 'Atrasadas' },
            { v: 'next7', l: 'Próximos 7 dias' },
            { v: 'mine', l: 'Minhas' },
            { v: 'team', l: 'Equipe' },
          ].map(f => (
            <button
              key={f.v}
              onClick={() => setFilter(f.v)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                filter === f.v ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
              }`}
              data-testid={`filter-${f.v}`}
            >
              {f.l}
            </button>
          ))}
        </div>

        {/* Task list */}
        <Card className="border border-slate-200 shadow-sm" data-testid="task-list-card">
          <CardContent className="p-0">
            <div className="px-5 py-3 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 capitalize">{selectedDayLabel}</h3>
                <p className="text-[11px] text-slate-500">{sortedTasks.length} {sortedTasks.length === 1 ? 'tarefa' : 'tarefas'}</p>
              </div>
            </div>
            {loading ? (
              <div className="text-center py-12 text-sm text-slate-400">Carregando...</div>
            ) : sortedTasks.length === 0 ? (
              <div className="text-center py-12">
                <CalendarDays className="w-10 h-10 text-slate-300 mx-auto mb-2" strokeWidth={1.5} />
                <p className="text-sm text-slate-500">Nenhuma tarefa neste filtro</p>
                <Button variant="outline" size="sm" className="mt-3" onClick={openCreate}>
                  <Plus className="w-3.5 h-3.5 mr-1" /> Criar agora
                </Button>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100" data-testid="task-list">
                {sortedTasks.map(t => {
                  const pMeta = PRIORITY_META[t.priority] || PRIORITY_META.media;
                  const sMeta = STATUS_META[t.status] || STATUS_META.pendente;
                  const isOverdue = t.status !== 'concluido' && t.start_datetime < nowIso;
                  const isDone = t.status === 'concluido';
                  return (
                    <li key={t.id} className={`p-4 flex items-start gap-3 hover:bg-slate-50 transition-colors ${isOverdue ? 'bg-red-50/40' : ''}`} data-testid={`task-${t.id}`}>
                      <div className={`w-1 self-stretch rounded-full ${pMeta.dot}`} />
                      <button
                        onClick={() => !isDone && markComplete(t)}
                        className={`mt-0.5 w-5 h-5 rounded-full border-2 flex-shrink-0 flex items-center justify-center transition ${
                          isDone ? 'bg-emerald-500 border-emerald-500' : 'border-slate-300 hover:border-emerald-500'
                        }`}
                        title={isDone ? 'Concluída' : 'Marcar como concluída'}
                        data-testid={`task-complete-${t.id}`}
                      >
                        {isDone ? <Check className="w-3 h-3 text-white" /> : <Circle className="w-3 h-3 text-transparent" />}
                      </button>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className={`text-sm font-semibold ${isDone ? 'line-through text-slate-400' : 'text-slate-900'}`}>{t.title}</h4>
                          {t.task_type === 'visita' && (
                            <Badge className="text-[10px] px-1.5 py-0 bg-blue-50 text-blue-700 border-blue-200" variant="outline">Visita</Badge>
                          )}
                          {t.source === 'pipeline' && (
                            <Badge className="text-[10px] px-1.5 py-0 bg-indigo-50 text-indigo-700 border-indigo-200" variant="outline">Pipeline</Badge>
                          )}
                          <Badge className={`text-[10px] px-1.5 py-0 ${pMeta.pill}`} variant="outline">{pMeta.label}</Badge>
                          <Badge className={`text-[10px] px-1.5 py-0 ${sMeta.pill}`} variant="outline">{sMeta.label}</Badge>
                          {isOverdue && (
                            <Badge className="text-[10px] px-1.5 py-0 bg-red-50 text-red-700 border-red-200" variant="outline">Atrasada</Badge>
                          )}
                        </div>
                        {(t.client_name || t.property_name) && (
                          <p className="text-[11px] text-slate-600 mt-1">
                            {t.client_name && <span className="font-medium">{t.client_name}</span>}
                            {t.property_name && <span className="text-slate-500"> · {t.property_name}</span>}
                          </p>
                        )}
                        {t.description && <p className="text-xs text-slate-500 mt-1 line-clamp-2">{t.description}</p>}
                        <div className="flex items-center gap-3 mt-1.5 text-[11px] text-slate-500">
                          <span className="inline-flex items-center gap-1"><Clock className="w-3 h-3" /> {new Date(t.start_datetime).toLocaleDateString('pt-BR')} · {formatTime(t.start_datetime)}</span>
                          <span className="inline-flex items-center gap-1"><UserIcon className="w-3 h-3" /> {t.assignee_name || '—'}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        {!isDone && (
                          <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-emerald-600 hover:bg-emerald-50" onClick={() => markComplete(t)} title="Concluir" data-testid={`task-done-${t.id}`}>
                            <CheckCircle2 className="w-4 h-4" />
                          </Button>
                        )}
                        <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-slate-600 hover:bg-slate-100" onClick={() => openEdit(t)} title="Editar" data-testid={`task-edit-${t.id}`}>
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-red-600 hover:bg-red-50" onClick={() => setConfirmDelete(t)} title="Excluir" data-testid={`task-delete-${t.id}`}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Create/Edit Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-md" data-testid="task-modal">
          <DialogHeader>
            <DialogTitle>{editing?.id ? 'Editar tarefa' : 'Nova tarefa'}</DialogTitle>
          </DialogHeader>
          {editing && (
            <div className="space-y-3">
              <div>
                <Label htmlFor="title">Título</Label>
                <Input id="title" value={editing.title} onChange={e => setEditing({ ...editing, title: e.target.value })} data-testid="task-title-input" />
              </div>
              <div>
                <Label htmlFor="desc">Descrição</Label>
                <Textarea id="desc" rows={3} value={editing.description} onChange={e => setEditing({ ...editing, description: e.target.value })} data-testid="task-desc-input" />
              </div>
              <div>
                <Label htmlFor="dt">Data e hora</Label>
                <Input id="dt" type="datetime-local" value={editing.start_datetime} onChange={e => setEditing({ ...editing, start_datetime: e.target.value })} data-testid="task-date-input" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Prioridade</Label>
                  <select
                    value={editing.priority}
                    onChange={e => setEditing({ ...editing, priority: e.target.value })}
                    className="h-9 w-full rounded-md border border-slate-200 bg-white text-sm px-2"
                    data-testid="task-priority-input"
                  >
                    <option value="baixa">Baixa</option>
                    <option value="media">Média</option>
                    <option value="alta">Alta</option>
                  </select>
                </div>
                <div>
                  <Label>Status</Label>
                  <select
                    value={editing.status}
                    onChange={e => setEditing({ ...editing, status: e.target.value })}
                    className="h-9 w-full rounded-md border border-slate-200 bg-white text-sm px-2"
                    data-testid="task-status-input"
                  >
                    <option value="pendente">Pendente</option>
                    <option value="em_andamento">Em andamento</option>
                    <option value="concluido">Concluído</option>
                  </select>
                </div>
              </div>
              <div>
                <Label>Responsável</Label>
                <select
                  value={editing.assignee_id || ''}
                  onChange={e => setEditing({ ...editing, assignee_id: e.target.value })}
                  className="h-9 w-full rounded-md border border-slate-200 bg-white text-sm px-2"
                  data-testid="task-assignee-input"
                >
                  <option value={user?.id}>{user?.name} (eu)</option>
                  {team.filter(m => m.id !== user?.id).map(m => (
                    <option key={m.id} value={m.id}>{m.name} · {m.role}</option>
                  ))}
                </select>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancelar</Button>
            <Button className="bg-blue-600 hover:bg-blue-700" onClick={saveTask} data-testid="task-save-btn">Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <AlertDialog open={!!confirmDelete} onOpenChange={(o) => !o && setConfirmDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir tarefa</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir "{confirmDelete?.title}"? Essa ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction className="bg-red-600 hover:bg-red-700" onClick={removeTask} data-testid="task-confirm-delete">Excluir</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Layout>
  );
};

export default Agenda;
