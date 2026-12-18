import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AgendaView } from './components/AgendaView';
import { BacklogSidebar } from './components/BacklogSidebar';
import { BlockModal } from './components/BlockModal';
import { CommandPalette } from './components/CommandPalette';
import { FocusTimerOverlay } from './components/FocusTimerOverlay';
import { Header } from './components/Header';
import { InsightsDrawer } from './components/InsightsDrawer';
import { RemindersPopover } from './components/RemindersPopover';
import { ShortcutsModal } from './components/ShortcutsModal';
import { ToastContainer } from './components/ToastContainer';
import { WeeklyGrid } from './components/WeeklyGrid';
import { useTimeblockStore, type CreateBlockInput } from './hooks/useTimeblockStore';
import type { BacklogTask, TimeBlock, ViewMode } from './types';
import {
  addDays,
  clamp,
  getBlockStartTimestamp,
  getMondayOfWeek,
  getNowMinutes,
  getTodayKey,
  GRID_END_MINUTES,
  GRID_START_MINUTES,
  snapMinutes,
} from './utils/date';

export const App: React.FC = () => {
  const store = useTimeblockStore();

  const [weekStart, setWeekStart] = useState<Date>(() => getMondayOfWeek(new Date()));
  const [viewMode, setViewMode] = useState<ViewMode>(() =>
    typeof window !== 'undefined' && window.innerWidth < 640 ? 'agenda' : 'weekly'
  );
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [remindersOpen, setRemindersOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [insightsOpen, setInsightsOpen] = useState(false);

  // Focus Mode state
  const [focusBlock, setFocusBlock] = useState<TimeBlock | null>(null);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBlock, setEditingBlock] = useState<TimeBlock | null>(null);
  const [draftDate, setDraftDate] = useState<string>(() => getTodayKey());
  const [draftStartMinutes, setDraftStartMinutes] = useState<number>(9 * 60);
  const [draftDurationMinutes, setDraftDurationMinutes] = useState<number>(60);

  // Currently dragged backlog task
  const [draggingBacklogTask, setDraggingBacklogTask] = useState<BacklogTask | null>(null);

  const openCreateModal = useCallback(
    (date?: string, startMinutes?: number, durationMinutes = 60) => {
      setEditingBlock(null);
      setDraftDate(date ?? getTodayKey());
      setDraftDurationMinutes(durationMinutes);
      if (startMinutes !== undefined) {
        setDraftStartMinutes(startMinutes);
      } else {
        const nextSlot = clamp(
          snapMinutes(getNowMinutes() + 15, 30),
          GRID_START_MINUTES,
          GRID_END_MINUTES - 60
        );
        setDraftStartMinutes(nextSlot);
      }
      setModalOpen(true);
    },
    []
  );

  const openEditModal = useCallback((block: TimeBlock) => {
    setEditingBlock(block);
    setDraftDate(block.date);
    setDraftStartMinutes(block.startMinutes);
    setDraftDurationMinutes(block.durationMinutes);
    setModalOpen(true);
  }, []);

  const handleSaveBlock = useCallback(
    (input: CreateBlockInput, existingId?: string) => {
      if (existingId) {
        store.updateBlock(existingId, {
          title: input.title,
          category: input.category,
          date: input.date,
          startMinutes: input.startMinutes,
          durationMinutes: input.durationMinutes,
          notes: input.notes ?? '',
          reminderMinutes: input.reminderMinutes ?? null,
          completed: input.completed ?? false,
          reminderDismissed: false,
        });
      } else {
        store.addBlock(input);
      }
    },
    [store]
  );

  const handleQuickScheduleTask = useCallback(
    (task: BacklogTask) => {
      const today = getTodayKey();
      const start = clamp(
        snapMinutes(Math.max(getNowMinutes() + 15, 9 * 60), 30),
        GRID_START_MINUTES,
        GRID_END_MINUTES - task.durationMinutes
      );
      store.scheduleBacklogTask(task.id, today, start);
      if (window.innerWidth < 1024) {
        setSidebarOpen(false);
      }
    },
    [store]
  );

  const handleSelectBlockById = useCallback(
    (id: string) => {
      const found = store.blocks.find((b) => b.id === id);
      if (found) openEditModal(found);
    },
    [store.blocks, openEditModal]
  );

  const startFocusOnBestBlock = useCallback(() => {
    const today = getTodayKey();
    const nowMin = getNowMinutes();
    const todayIncomplete = store.blocks
      .filter((b) => b.date === today && !b.completed)
      .sort((a, b) => a.startMinutes - b.startMinutes);

    const active = todayIncomplete.find(
      (b) => nowMin >= b.startMinutes && nowMin < b.startMinutes + b.durationMinutes
    );
    const upcoming = todayIncomplete.find((b) => b.startMinutes >= nowMin);
    const fallback = store.blocks.find((b) => !b.completed);

    const target = active ?? upcoming ?? todayIncomplete[0] ?? fallback;
    if (target) {
      setFocusBlock(target);
    } else {
      store.pushToast({
        title: 'No incomplete blocks to focus on',
        description: 'Create a new time block first to start a focus session.',
        type: 'info',
      });
    }
  }, [store]);

  // Badge count: missed (last 24h) + upcoming (next 24h)
  const activeReminderCount = useMemo(() => {
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;
    return store.blocks.filter((b) => {
      if (b.completed || b.reminderMinutes === null || b.reminderDismissed) return false;
      const triggerTs = getBlockStartTimestamp(b.date, b.startMinutes) - b.reminderMinutes * 60_000;
      return triggerTs >= now - dayMs && triggerTs <= now + dayMs;
    }).length;
  }, [store.blocks]);

  // Global keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;

      // Command Palette: Ctrl+K / Cmd+K (works anywhere)
      if (mod && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((o) => !o);
        return;
      }

      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      // Undo / Redo when not typing
      if (mod && !isTyping) {
        const lower = e.key.toLowerCase();
        if (lower === 'z' && !e.shiftKey) {
          e.preventDefault();
          store.undo();
          return;
        }
        if ((lower === 'z' && e.shiftKey) || lower === 'y') {
          e.preventDefault();
          store.redo();
          return;
        }
      }

      if (e.key === 'Escape') {
        if (paletteOpen) setPaletteOpen(false);
        else if (modalOpen) setModalOpen(false);
        else if (shortcutsOpen) setShortcutsOpen(false);
        else if (insightsOpen) setInsightsOpen(false);
        else if (remindersOpen) setRemindersOpen(false);
        return;
      }

      if (isTyping || mod || e.altKey) return;

      const key = e.key.toLowerCase();
      if (key === 'n') {
        e.preventDefault();
        openCreateModal();
      } else if (key === 't') {
        e.preventDefault();
        setWeekStart(getMondayOfWeek(new Date()));
      } else if (key === 'w') {
        e.preventDefault();
        setViewMode('weekly');
      } else if (key === 'a') {
        e.preventDefault();
        setViewMode('agenda');
      } else if (key === 'i') {
        e.preventDefault();
        setInsightsOpen((o) => !o);
      } else if (key === 'b') {
        e.preventDefault();
        setSidebarOpen((o) => !o);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setWeekStart((prev) => addDays(prev, -7));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setWeekStart((prev) => addDays(prev, 7));
      } else if (e.key === '?') {
        e.preventDefault();
        setShortcutsOpen((o) => !o);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    paletteOpen,
    modalOpen,
    shortcutsOpen,
    insightsOpen,
    remindersOpen,
    openCreateModal,
    store,
  ]);

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#f8f8f7] text-zinc-900 dark:bg-[#09090b] dark:text-zinc-100">
      <Header
        weekStart={weekStart}
        viewMode={viewMode}
        theme={store.theme}
        reminderCount={activeReminderCount}
        remindersOpen={remindersOpen}
        sidebarOpen={sidebarOpen}
        onPrevWeek={() => setWeekStart((prev) => addDays(prev, -7))}
        onNextWeek={() => setWeekStart((prev) => addDays(prev, 7))}
        onToday={() => setWeekStart(getMondayOfWeek(new Date()))}
        onChangeView={setViewMode}
        onToggleTheme={store.toggleTheme}
        onToggleReminders={() => setRemindersOpen((o) => !o)}
        onToggleSidebar={() => setSidebarOpen((o) => !o)}
        onNewBlock={() => openCreateModal()}
        onResetDemo={store.resetDemoData}
        onClearWeek={() => store.clearWeek(weekStart)}
        onExport={store.exportSchedule}
        onImport={store.importSchedule}
        onOpenShortcuts={() => setShortcutsOpen(true)}
        onOpenCommandPalette={() => setPaletteOpen(true)}
        onOpenInsights={() => setInsightsOpen(true)}
        remindersPopover={
          <RemindersPopover
            open={remindersOpen}
            blocks={store.blocks}
            settings={store.notificationSettings}
            onClose={() => setRemindersOpen(false)}
            onSelectBlock={openEditModal}
            onToggleComplete={store.toggleBlockComplete}
            onDismissReminder={store.dismissBlockReminder}
            onToggleSound={store.toggleSound}
            onToggleBrowser={store.toggleBrowserNotifications}
            onTestReminder={store.triggerTestReminder}
          />
        }
      />

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <BacklogSidebar
          open={sidebarOpen}
          tasks={store.backlog}
          blocks={store.blocks}
          weekStart={weekStart}
          onCloseMobile={() => setSidebarOpen(false)}
          onAddTask={store.addBacklogTask}
          onDeleteTask={store.deleteBacklogTask}
          onQuickSchedule={handleQuickScheduleTask}
          onDragStartTask={setDraggingBacklogTask}
          onDragEndTask={() => setDraggingBacklogTask(null)}
        />

        <main className="min-w-0 flex-1 overflow-hidden">
          {viewMode === 'weekly' ? (
            <WeeklyGrid
              weekStart={weekStart}
              blocks={store.blocks}
              draggingBacklogTask={draggingBacklogTask}
              onCreateAtSlot={(date, startMinutes, durationMinutes) =>
                openCreateModal(date, startMinutes, durationMinutes ?? 60)
              }
              onSelectBlock={openEditModal}
              onToggleComplete={store.toggleBlockComplete}
              onMoveBlock={(id, date, startMinutes) =>
                store.updateBlock(id, { date, startMinutes, reminderDismissed: false })
              }
              onResizeBlock={(id, durationMinutes) =>
                store.updateBlock(id, { durationMinutes })
              }
              onScheduleBacklogTask={store.scheduleBacklogTask}
            />
          ) : (
            <AgendaView
              weekStart={weekStart}
              blocks={store.blocks}
              onSelectBlock={openEditModal}
              onToggleComplete={store.toggleBlockComplete}
              onCreateAtDate={(date) => openCreateModal(date)}
              onStartFocus={(block) => setFocusBlock(block)}
            />
          )}
        </main>
      </div>

      <BlockModal
        open={modalOpen}
        editingBlock={editingBlock}
        defaultDate={draftDate}
        defaultStartMinutes={draftStartMinutes}
        defaultDurationMinutes={draftDurationMinutes}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveBlock}
        onDelete={store.deleteBlock}
        onDeleteSeries={store.deleteSeries}
        onDuplicate={store.duplicateBlock}
        onToggleComplete={store.toggleBlockComplete}
        onStartFocus={(block) => setFocusBlock(block)}
      />

      <FocusTimerOverlay
        block={focusBlock}
        onClose={() => setFocusBlock(null)}
        onCompleteBlock={(id) => {
          const target = store.blocks.find((b) => b.id === id);
          if (target && !target.completed) {
            store.toggleBlockComplete(id);
          }
        }}
        onTimerFinished={store.notifyFocusComplete}
      />

      <CommandPalette
        open={paletteOpen}
        blocks={store.blocks}
        theme={store.theme}
        viewMode={viewMode}
        canUndo={store.canUndo}
        canRedo={store.canRedo}
        onClose={() => setPaletteOpen(false)}
        onQuickCreate={(input) => {
          store.addBlock({
            title: input.title,
            category: input.category,
            date: input.date,
            startMinutes: input.startMinutes,
            durationMinutes: 60,
            reminderMinutes: 15,
          });
        }}
        onNewBlockModal={() => openCreateModal()}
        onSelectBlock={openEditModal}
        onStartFocus={startFocusOnBestBlock}
        onOpenInsights={() => setInsightsOpen(true)}
        onChangeView={setViewMode}
        onToday={() => setWeekStart(getMondayOfWeek(new Date()))}
        onToggleTheme={store.toggleTheme}
        onUndo={store.undo}
        onRedo={store.redo}
        onExport={store.exportSchedule}
        onResetDemo={store.resetDemoData}
        onOpenShortcuts={() => setShortcutsOpen(true)}
      />

      <InsightsDrawer
        open={insightsOpen}
        weekStart={weekStart}
        blocks={store.blocks}
        onClose={() => setInsightsOpen(false)}
      />

      <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />

      <ToastContainer
        toasts={store.toasts}
        onDismiss={store.dismissToast}
        onSelectBlock={handleSelectBlockById}
      />
    </div>
  );
};

export default App;
