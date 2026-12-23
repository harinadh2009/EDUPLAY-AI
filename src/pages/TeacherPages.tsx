import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardPlus,
  Download,
  FileSpreadsheet,
  GraduationCap,
  HeartHandshake,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ALL_TOPICS } from '../data/syllabus';
import {
  computeSubjectProgress,
  computeSupportCategory,
  computeTopicMasteries,
  evaluateAchievements,
} from '../engine/learningEngine';
import { DifficultyLevel } from '../types/eduplay';
import { exportClassCsv, exportClassReportPdf, exportStudentPassportPdf } from '../utils/exportPdf';

function supportColor(cat: string): string {
  if (cat === 'On Track') return 'var(--status-ok)';
  if (cat === 'Needs More Practice') return 'var(--status-warn)';
  return 'var(--status-alert)';
}

export function TeacherDashboardPage() {
  const { state, setRoute, launchRescueForTopic, showToast } = useApp();
  const students = useMemo(() => state.users.filter((u) => u.role === 'student'), [state.users]);

  const enriched = useMemo(
    () =>
      students.map((s) => ({
        user: s,
        support: computeSupportCategory(state.events, s.id),
        masteries: computeTopicMasteries(state.events, s.id),
      })),
    [students, state.events],
  );

  const avgAccuracy = enriched.length
    ? Math.round(enriched.reduce((acc, item) => acc + item.support.accuracy, 0) / enriched.length)
    : 0;
  const needingSupport = enriched.filter((e) => e.support.category !== 'On Track').length;

  const chartData = enriched.map((e) => ({
    name: e.user.name.split(' ')[0],
    accuracy: e.support.accuracy,
    xp: Math.round(e.user.xp / 10),
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold flex items-center gap-1.5" style={{ color: 'var(--accent)' }}>
            <GraduationCap className="w-3.5 h-3.5" /> Teacher Intelligence · Demo Cohort Estimates
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight mt-1">
            Class Command Dashboard
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Early learning difficulty cues highlight where supportive practice may help most. Indicators are rule-based demo estimates, not academic diagnoses.
          </p>
        </div>
        <div className="flex flex-wrap sm:flex-nowrap shrink-0 gap-2">
          <button
            type="button"
            onClick={() => exportClassReportPdf(students, state.events)}
            className="btn-primary px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" /> Class PDF Report
          </button>
          <button
            type="button"
            onClick={() => exportClassCsv(students, state.events)}
            className="btn-secondary px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 whitespace-nowrap"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" /> Export CSV
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="surface-card p-5 space-y-1">
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Registered Students</p>
          <p className="font-mono-num text-2xl font-bold">{students.length}</p>
          <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>Active cohort</p>
        </div>
        <div className="surface-card p-5 space-y-1">
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Cohort Accuracy</p>
          <p className="font-mono-num text-2xl font-bold">{avgAccuracy}%</p>
          <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>Across recorded events</p>
        </div>
        <div className="surface-card p-5 space-y-1">
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Needs Attention</p>
          <p className="font-mono-num text-2xl font-bold" style={{ color: needingSupport > 0 ? 'var(--status-warn)' : 'var(--status-ok)' }}>
            {needingSupport}
          </p>
          <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>Suggested review</p>
        </div>
        <div className="surface-card p-5 space-y-1">
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Assigned Missions</p>
          <p className="font-mono-num text-2xl font-bold">{state.customMissions.length}</p>
          <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>Custom teacher quests</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 surface-card p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold">Early Learning Difficulty Detection</h2>
            <button type="button" onClick={() => setRoute('mission-builder')} className="btn-secondary px-3 py-1.5 rounded-lg text-xs">
              Assign Mission
            </button>
          </div>
          <div className="space-y-3">
            {enriched.map(({ user, support }) => (
              <div key={user.id} className="surface-alt p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-sm">
                      {user.name} <span className="text-xs font-normal" style={{ color: 'var(--text-muted)' }}>· {user.grade ?? 'Student'} · Lv {user.level}</span>
                    </p>
                    <p className="text-xs font-semibold mt-0.5" style={{ color: supportColor(support.category) }}>
                      {support.category}
                    </p>
                  </div>
                  <div className="text-right font-mono-num text-xs">
                    <p className="font-bold">{support.accuracy}% acc</p>
                    <p style={{ color: 'var(--text-muted)' }}>{support.hintRate} hints/q</p>
                  </div>
                </div>
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  {support.evidence[0]}
                </p>
                {support.weakestTopic && support.category !== 'On Track' && (
                  <button
                    type="button"
                    onClick={() => {
                      launchRescueForTopic(
                        support.weakestTopic!.topicId,
                        `Teacher-assigned supportive review for ${user.name}.`,
                        support.weakestTopic!.masteryScore,
                      );
                      showToast(`Supportive Rescue queued for ${support.weakestTopic!.topicTitle}.`, 'success');
                    }}
                    className="btn-primary px-3 py-1.5 rounded-lg text-xs inline-flex items-center gap-1.5"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" /> Recommend Practice: {support.weakestTopic.topicTitle}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 surface-card p-6 space-y-3">
          <h2 className="font-display text-lg font-bold">Student Accuracy Comparison</h2>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Accuracy % vs scaled XP (÷10)</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: 10 }} />
                <Bar dataKey="accuracy" name="Accuracy %" fill="#38bdf8" radius={[6, 6, 0, 0]} />
                <Bar dataKey="xp" name="XP (÷10)" fill="#a78bfa" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}

export function StudentManagementPage() {
  const { state, signInAsDemo } = useApp();
  const [filter, setFilter] = useState<'all' | 'On Track' | 'Needs More Practice' | 'Additional Support Recommended'>('all');
  const students = useMemo(() => state.users.filter((u) => u.role === 'student'), [state.users]);

  const rows = useMemo(
    () =>
      students
        .map((s) => ({
          user: s,
          support: computeSupportCategory(state.events, s.id),
        }))
        .filter((r) => filter === 'all' || r.support.category === filter),
    [students, state.events, filter],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold flex items-center gap-1.5" style={{ color: 'var(--accent)' }}>
            <Users className="w-3.5 h-3.5" /> Student Roster
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight mt-1">Student Management</h1>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(['all', 'On Track', 'Needs More Practice', 'Additional Support Recommended'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className="px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors"
              style={{
                borderColor: filter === cat ? 'var(--accent)' : 'var(--border-subtle)',
                backgroundColor: filter === cat ? 'var(--accent-soft)' : 'var(--bg-surface-alt)',
                color: filter === cat ? 'var(--accent)' : 'var(--text-secondary)',
              }}
            >
              {cat === 'all' ? 'All Students' : cat}
            </button>
          ))}
        </div>
      </div>

      <div className="surface-card p-5 overflow-x-auto">
        <table className="w-full text-sm text-left border-collapse">
          <thead>
            <tr className="border-b text-xs" style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}>
              <th className="py-2.5 pr-4">Student</th>
              <th className="py-2.5 pr-4">Grade</th>
              <th className="py-2.5 pr-4">XP / Level</th>
              <th className="py-2.5 pr-4">Accuracy</th>
              <th className="py-2.5 pr-4">Indicator</th>
              <th className="py-2.5 text-right">Preview</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ user, support }) => (
              <tr key={user.id} className="border-b last:border-b-0" style={{ borderColor: 'var(--border-subtle)' }}>
                <td className="py-3 pr-4">
                  <p className="font-semibold">{user.name}</p>
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{user.email}{user.isDemo ? ' · Demo' : ''}</p>
                </td>
                <td className="py-3 pr-4 text-xs" style={{ color: 'var(--text-secondary)' }}>{user.grade ?? '—'}</td>
                <td className="py-3 pr-4 font-mono-num text-xs">{user.xp} XP · Lv {user.level}</td>
                <td className="py-3 pr-4 font-mono-num text-xs">{support.accuracy}%</td>
                <td className="py-3 pr-4 text-xs font-semibold" style={{ color: supportColor(support.category) }}>
                  {support.category}
                </td>
                <td className="py-3 text-right">
                  <button type="button" onClick={() => signInAsDemo(user.id)} className="btn-secondary px-3 py-1 rounded-lg text-xs">
                    Open as Student
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function MissionBuilderPage() {
  const { state, currentUser, addCustomMission } = useApp();
  const students = state.users.filter((u) => u.role === 'student');

  const [title, setTitle] = useState('Vectors & Force Equilibrium Check');
  const [subject, setSubject] = useState<'physics' | 'chemistry' | 'mathematics' | 'coding'>('physics');
  const [topicId, setTopicId] = useState('phy-kinematics');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('intermediate');
  const [targetQuestions, setTargetQuestions] = useState(5);
  const [assignedTo, setAssignedTo] = useState('all');

  const filteredTopics = ALL_TOPICS.filter((t) => subject === 'coding' || t.subject === subject);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const topic = ALL_TOPICS.find((t) => t.id === topicId);
    addCustomMission({
      title: title.trim() || 'Guided Practice Mission',
      subject,
      topicId,
      topicTitle: topic?.title ?? topicId,
      difficulty,
      targetQuestions,
      assignedTo,
      createdBy: currentUser?.name ?? 'Dr. Meera Iyer',
      customQuestions: [],
    });
    setTitle('');
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold flex items-center gap-1.5" style={{ color: 'var(--accent)' }}>
          <ClipboardPlus className="w-3.5 h-3.5" /> Teacher Assignment Studio
        </p>
        <h1 className="font-display text-3xl font-bold tracking-tight mt-1">Mission Builder</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
          Assign targeted syllabus missions to the whole class or an individual learner.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <form onSubmit={handleCreate} className="lg:col-span-6 surface-card p-6 space-y-4">
          <h2 className="font-display text-lg font-bold">Create New Mission</h2>
          <div className="space-y-1.5">
            <label className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>Mission Title</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Chemical Equilibrium Mastery Check"
              className="w-full px-3.5 py-2.5 rounded-xl text-sm border outline-none"
              style={{ backgroundColor: 'var(--bg-surface-alt)', borderColor: 'var(--border-subtle)' }}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>Subject</label>
              <select
                value={subject}
                onChange={(e) => {
                  const s = e.target.value as typeof subject;
                  setSubject(s);
                  const first = ALL_TOPICS.find((t) => s === 'coding' || t.subject === s);
                  if (first) setTopicId(first.id);
                }}
                className="w-full px-3 py-2.5 rounded-xl text-sm border"
                style={{ backgroundColor: 'var(--bg-surface-alt)', borderColor: 'var(--border-subtle)' }}
              >
                <option value="physics">Physics</option>
                <option value="chemistry">Chemistry</option>
                <option value="mathematics">Mathematics</option>
                <option value="coding">Coding</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>Difficulty</label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
                className="w-full px-3 py-2.5 rounded-xl text-sm border"
                style={{ backgroundColor: 'var(--bg-surface-alt)', borderColor: 'var(--border-subtle)' }}
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>Syllabus Topic</label>
            <select
              value={topicId}
              onChange={(e) => setTopicId(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl text-sm border"
              style={{ backgroundColor: 'var(--bg-surface-alt)', borderColor: 'var(--border-subtle)' }}
            >
              {filteredTopics.map((t) => (
                <option key={t.id} value={t.id}>{t.title}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>Target Questions</label>
              <input
                type="number"
                min={2}
                max={20}
                value={targetQuestions}
                onChange={(e) => setTargetQuestions(Number(e.target.value) || 5)}
                className="w-full px-3 py-2.5 rounded-xl text-sm border font-mono-num"
                style={{ backgroundColor: 'var(--bg-surface-alt)', borderColor: 'var(--border-subtle)' }}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>Assign To</label>
              <select
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl text-sm border"
                style={{ backgroundColor: 'var(--bg-surface-alt)', borderColor: 'var(--border-subtle)' }}
              >
                <option value="all">All Students</option>
                {students.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
          </div>

          <button type="submit" className="btn-primary w-full py-2.5 rounded-xl text-sm">
            Publish Mission
          </button>
        </form>

        <div className="lg:col-span-6 surface-card p-6 space-y-4">
          <h2 className="font-display text-lg font-bold">Active Assigned Missions ({state.customMissions.length})</h2>
          <div className="space-y-3">
            {state.customMissions.map((m) => {
              const target = m.assignedTo === 'all'
                ? 'Whole Class'
                : state.users.find((u) => u.id === m.assignedTo)?.name ?? m.assignedTo;
              return (
                <div key={m.id} className="surface-alt p-4 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-sm">{m.title}</h3>
                    <span className="text-[11px] font-mono-num" style={{ color: 'var(--status-ok)' }}>{m.status}</span>
                  </div>
                  <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    {m.topicTitle} · {m.subject} · {m.difficulty} · {m.targetQuestions} questions
                  </p>
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    Assigned to {target} · By {m.createdBy}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ParentSummaryPage() {
  const { state } = useApp();
  const students = state.users.filter((u) => u.role === 'student');
  const [selectedId, setSelectedId] = useState(students[2]?.id ?? students[0]?.id ?? 'student-c');
  const student = students.find((s) => s.id === selectedId) ?? students[0];

  const subjects = useMemo(() => (student ? computeSubjectProgress(state.events, student.id) : []), [state.events, student]);
  const support = useMemo(() => (student ? computeSupportCategory(state.events, student.id) : null), [state.events, student]);
  const masteries = useMemo(() => (student ? computeTopicMasteries(state.events, student.id) : []), [state.events, student]);
  const achievements = useMemo(
    () => (student ? evaluateAchievements(student, state.events, state.sessions, state.rescueMissions) : []),
    [student, state.events, state.sessions, state.rescueMissions],
  );

  if (!student || !support) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold flex items-center gap-1.5" style={{ color: 'var(--accent)' }}>
            <HeartHandshake className="w-3.5 h-3.5" /> Family-Friendly Snapshot
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight mt-1">Parent Progress Summary</h1>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={student.id}
            onChange={(e) => setSelectedId(e.target.value)}
            className="px-3 py-2 rounded-xl text-xs border"
            style={{ backgroundColor: 'var(--bg-surface-alt)', borderColor: 'var(--border-subtle)' }}
          >
            {students.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => exportStudentPassportPdf(student, masteries, achievements, state.sessions.filter((s) => s.userId === student.id))}
            className="btn-primary px-4 py-2 rounded-xl text-xs flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" /> PDF
          </button>
        </div>
      </div>

      <div className="surface-card p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-4" style={{ borderColor: 'var(--border-subtle)' }}>
          <div>
            <h2 className="font-display text-2xl font-bold">{student.name}</h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              {student.grade ?? 'Student'} · {student.streak}-day learning streak · Level {student.level}
            </p>
          </div>
          <div className="surface-alt px-4 py-2 text-xs font-semibold" style={{ color: supportColor(support.category) }}>
            {support.category}
          </div>
        </div>

        <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          This week, {student.name} has accumulated <strong className="font-mono-num">{student.xp} XP</strong> with an average accuracy of <strong className="font-mono-num">{support.accuracy}%</strong> across recorded missions.
          {support.weakestTopic
            ? ` Encouraging 10 minutes of visual review in ${support.weakestTopic.topicTitle} will help build confidence before the next class.`
            : ' Steady progress across all explored subjects.'}
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {subjects.map((s) => (
            <div key={s.subject} className="surface-alt p-4 space-y-1">
              <p className="text-xs font-semibold">{s.label}</p>
              <p className="font-mono-num text-xl font-bold">{s.accuracy}%</p>
              <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{s.attempts} tries</p>
            </div>
          ))}
        </div>

        <div className="space-y-1.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
          {support.evidence.map((line, i) => (
            <p key={i} className="flex items-start gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: 'var(--accent)' }} />
              {line}
            </p>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ReportsPage() {
  const { state } = useApp();
  const students = state.users.filter((u) => u.role === 'student');

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold flex items-center gap-1.5" style={{ color: 'var(--accent)' }}>
          <Download className="w-3.5 h-3.5" /> Export Center
        </p>
        <h1 className="font-display text-3xl font-bold tracking-tight mt-1">Reports & Exports</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
          Generate downloadable PDFs and CSV spreadsheets from current session and demo cohort data.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="surface-card p-6 flex flex-col gap-3">
          <h2 className="font-display text-lg font-bold">Class Analytics PDF</h2>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Printable report covering all {students.length} students, accuracy rates, support indicators, and evidence lines.
          </p>
          <button
            type="button"
            onClick={() => exportClassReportPdf(students, state.events)}
            className="btn-primary mt-auto px-4 py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" /> Download Class PDF
          </button>
        </div>

        <div className="surface-card p-6 flex flex-col gap-3">
          <h2 className="font-display text-lg font-bold">Class Data CSV</h2>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Structured spreadsheet export ready for Excel, Google Sheets, or LMS grading imports.
          </p>
          <button
            type="button"
            onClick={() => exportClassCsv(students, state.events)}
            className="btn-secondary mt-auto px-4 py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" /> Download CSV
          </button>
        </div>

        <div className="surface-card p-6 flex flex-col gap-3">
          <h2 className="font-display text-lg font-bold">Individual Student Passports</h2>
          <div className="space-y-2 mt-auto">
            {students.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() =>
                  exportStudentPassportPdf(
                    s,
                    computeTopicMasteries(state.events, s.id),
                    evaluateAchievements(s, state.events, state.sessions, state.rescueMissions),
                    state.sessions.filter((sess) => sess.userId === s.id),
                  )
                }
                className="btn-secondary w-full px-3 py-2 rounded-lg text-xs flex items-center justify-between"
              >
                <span>{s.name}</span>
                <Download className="w-3.5 h-3.5" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
