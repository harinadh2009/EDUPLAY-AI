import { jsPDF } from 'jspdf';
import {
  Achievement,
  GameSession,
  GameplayEvent,
  TopicMastery,
  UserAccount,
} from '../types/eduplay';
import { computeSupportCategory } from '../engine/learningEngine';

export function exportStudentPassportPdf(
  user: UserAccount,
  masteries: TopicMastery[],
  achievements: Achievement[],
  sessions: GameSession[],
): void {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header band
  doc.setFillColor(10, 18, 42);
  doc.rect(0, 0, pageWidth, 38, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(20);
  doc.text('EduPlay AI - Learning Progress Passport', 16, 18);
  doc.setFontSize(10);
  doc.setTextColor(186, 230, 253);
  doc.text('Explore knowledge. Complete missions. Level up your mind.', 16, 27);
  if (user.isDemo) {
    doc.text('DEMO DATA ESTIMATE - FICTIONAL PROFILE', pageWidth - 16, 27, { align: 'right' });
  }

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(14);
  doc.text(`Student: ${user.name}`, 16, 52);
  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Grade: ${user.grade ?? 'STEM Explorer'}  |  Level ${user.level}  |  ${user.xp} Galactic XP  |  ${user.streak}-day Streak`,
    16,
    60,
  );
  doc.text(`Generated: ${new Date().toLocaleDateString()}  |  Completed Sessions: ${sessions.length}`, 16, 67);

  let y = 82;
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(12);
  doc.text('Topic Mastery Summary', 16, y);
  y += 8;

  doc.setFontSize(9.5);
  if (masteries.length === 0) {
    doc.setTextColor(100, 116, 139);
    doc.text('No topics practiced yet.', 16, y);
    y += 8;
  } else {
    for (const m of masteries.slice(0, 14)) {
      if (y > 265) {
        doc.addPage();
        y = 24;
      }
      doc.setTextColor(30, 41, 59);
      doc.text(`${m.topicTitle} (${m.subject})`, 16, y);
      doc.text(`${m.accuracy}% acc  |  Mastery ${m.masteryScore}/100  |  ${m.attempts} tries`, pageWidth - 16, y, {
        align: 'right',
      });
      y += 6.5;
    }
  }

  y += 8;
  if (y > 250) {
    doc.addPage();
    y = 24;
  }
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(12);
  doc.text('Earned Achievements', 16, y);
  y += 8;
  doc.setFontSize(9.5);
  const unlocked = achievements.filter((a) => a.unlocked);
  if (unlocked.length === 0) {
    doc.setTextColor(100, 116, 139);
    doc.text('No achievements unlocked yet.', 16, y);
  } else {
    for (const a of unlocked) {
      doc.setTextColor(15, 118, 110);
      doc.text(`• ${a.title} (+${a.xpBonus} XP) - ${a.description}`, 16, y);
      y += 6.5;
    }
  }

  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'Note: Adaptive scores are rule-based demo estimates, not validated academic diagnoses.',
    16,
    285,
  );

  doc.save(`EduPlay_Passport_${user.name.replace(/\s+/g, '_')}.pdf`);
}

export function exportClassReportPdf(students: UserAccount[], events: GameplayEvent[]): void {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFillColor(10, 18, 42);
  doc.rect(0, 0, pageWidth, 34, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.text('EduPlay AI - Teacher Class Analytics Report', 16, 17);
  doc.setFontSize(9);
  doc.setTextColor(186, 230, 253);
  doc.text(`Students: ${students.length}  |  Generated: ${new Date().toLocaleDateString()}`, 16, 26);

  let y = 48;
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(11);
  doc.text('Student Progress & Supportive Indicators (Demo Estimates)', 16, y);
  y += 10;

  doc.setFontSize(9);
  for (const s of students) {
    const info = computeSupportCategory(events, s.id);
    if (y > 265) {
      doc.addPage();
      y = 24;
    }
    doc.setTextColor(15, 23, 42);
    doc.text(`${s.name} (${s.grade ?? 'Student'})`, 16, y);
    doc.text(`Lv ${s.level} | ${s.xp} XP | ${info.accuracy}% Acc | ${info.category}`, pageWidth - 16, y, {
      align: 'right',
    });
    y += 5.5;
    doc.setTextColor(100, 116, 139);
    doc.text(`Evidence: ${info.evidence[0] ?? 'On track'}`, 20, y);
    y += 9;
  }

  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text('Support indicators are transparent heuristic cues for teacher review, not automated diagnoses.', 16, 285);
  doc.save('EduPlay_Class_Report.pdf');
}

export function exportClassCsv(students: UserAccount[], events: GameplayEvent[]): void {
  const header = ['Name', 'Email', 'Grade', 'Level', 'XP', 'Streak', 'AccuracyPct', 'SupportCategory', 'DemoData'];
  const rows = students.map((s) => {
    const info = computeSupportCategory(events, s.id);
    return [
      `"${s.name}"`,
      `"${s.email}"`,
      `"${s.grade ?? ''}"`,
      s.level,
      s.xp,
      s.streak,
      info.accuracy,
      `"${info.category}"`,
      s.isDemo ? 'Yes' : 'No',
    ].join(',');
  });
  const csv = [header.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'EduPlay_Class_Analytics.csv';
  a.click();
  URL.revokeObjectURL(url);
}
