import React from 'react';
import { ArrowRight, Atom, BrainCircuit, Gamepad2, LifeBuoy, Sparkles, TrendingUp } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { GAMES } from '../data/games';
import { SYLLABUS_COUNTS } from '../data/syllabus';
import { t } from '../data/i18n';

const HERO_BG = '/src/assets/images/hero_space_nebula_1797965558941.jpg';
const OBSERVATORY_BG = '/src/assets/images/banner_space_observatory_1797965559661.jpg';
const RESCUE_EMBLEM = '/src/assets/images/emblem_rescue_mission_1797965558494.jpg';

export function LandingPage() {
  const { setRoute, openGame, signInAsDemo, state } = useApp();
  const lang = state.preferences.language;

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: '#060b1c', color: '#f1f5ff' }}>
      {/* Clean 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 border-b border-slate-800/80" style={{ backgroundColor: 'rgba(6, 11, 28, 0.92)' }}>
        <div className="max-w-[1280px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setRoute('landing')}
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            {t(lang, 'brand')}
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300" aria-label="Primary navigation">
            <button type="button" onClick={() => setRoute('topics')} className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              107 Topics
            </button>
            <button type="button" onClick={() => setRoute('games')} className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Games
            </button>
            <button type="button" onClick={() => setRoute('galaxy')} className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Galaxy Map
            </button>
            <button type="button" onClick={() => setRoute('rescue')} className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Rescue Mission
            </button>
            <button type="button" onClick={() => setRoute('about')} className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              About
            </button>
          </nav>

          <button
            type="button"
            onClick={() => setRoute('auth')}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-sky-400 text-slate-950 hover:bg-sky-300 transition-colors whitespace-nowrap shrink-0"
          >
            Sign In
          </button>
        </div>
      </header>

      {/* Hero Section with Generated Key Art Backdrop */}
      <section className="relative overflow-hidden border-b border-slate-800/70">
        <img
          src={HERO_BG}
          alt="Ringed turquoise exoplanet and scientific satellite in deep navy space"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div
          className="absolute inset-0"
          style={{ background: 'linear-gradient(90deg, rgba(6,11,28,0.92) 0%, rgba(6,11,28,0.72) 48%, rgba(6,11,28,0.22) 100%)' }}
        />

        <div className="relative max-w-[1280px] mx-auto px-6 py-20 lg:py-28">
          <div className="max-w-2xl space-y-6">
            <p className="text-sm font-medium text-sky-300">
              EduPlay AI – Level Up Every Learner
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.08]" style={{ textWrap: 'balance' }}>
              {t(lang, 'heroHeadline')}
            </h1>
            <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-xl">
              {t(lang, 'heroSubtitle')}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                data-start="true"
                onClick={() => signInAsDemo('student-c')}
                className="px-6 py-3 rounded-xl text-sm font-semibold bg-sky-400 text-slate-950 hover:bg-sky-300 transition-colors flex items-center gap-2 whitespace-nowrap"
              >
                <span>{t(lang, 'startLearning')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setRoute('games')}
                className="px-6 py-3 rounded-xl text-sm font-semibold border border-slate-500/70 text-white hover:bg-white/10 transition-colors whitespace-nowrap"
              >
                {t(lang, 'exploreGames')}
              </button>
              <button
                type="button"
                onClick={() => signInAsDemo('teacher-1')}
                className="px-6 py-3 rounded-xl text-sm font-semibold border border-slate-700 text-slate-200 hover:bg-white/5 transition-colors whitespace-nowrap"
              >
                {t(lang, 'teacherDashboard')}
              </button>
              <button
                type="button"
                onClick={() => signInAsDemo('admin-1')}
                className="px-5 py-3 rounded-xl text-sm font-semibold border border-slate-800 text-slate-300 hover:bg-white/5 transition-colors whitespace-nowrap"
              >
                Admin Demo
              </button>
            </div>

            <p className="text-xs text-slate-400 pt-2">
              {SYLLABUS_COUNTS.physics} Physics · {SYLLABUS_COUNTS.chemistry} Chemistry · {SYLLABUS_COUNTS.mathematics} Mathematics topics · 8 playable games · English & తెలుగు
            </p>
          </div>
        </div>
      </section>

      {/* Core Value Strip */}
      <section className="max-w-[1280px] mx-auto w-full px-6 py-16 space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 space-y-2">
            <BrainCircuit className="w-6 h-6 text-sky-400" />
            <h2 className="font-display text-lg font-bold text-white">Shared AI Learning Engine</h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Every answer, hint, attempt, and response time feeds one transparent Sense → Analyse → Adapt → Motivate profile.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 space-y-2">
            <Atom className="w-6 h-6 text-violet-400" />
            <h2 className="font-display text-lg font-bold text-white">All 107 Visual Topic Labs</h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Select any topic from Units & Dimensions to 3D Geometry to manipulate live equations, curves, optics, and molecular models.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 space-y-2">
            <TrendingUp className="w-6 h-6 text-emerald-400" />
            <h2 className="font-display text-lg font-bold text-white">Teacher Intelligence</h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Spot students needing extra support early with explainable evidence, custom mission builder, and PDF/CSV reports.
            </p>
          </div>
        </div>

        {/* 4-Step Adaptive Intelligence Loop */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { step: '01 · Sense', title: 'Track Gameplay Signals', desc: 'Accuracy, response time, attempts, hints & topic depth.' },
            { step: '02 · Analyse', title: 'Detect Learning Gaps', desc: 'Spotting repeated mistakes, strong subjects & trends.' },
            { step: '03 · Adapt', title: 'Personalise Every Next Step', desc: 'Difficulty shifts, 4-tier hints & AI Rescue Missions.' },
            { step: '04 · Motivate', title: 'Reward Consistent Growth', desc: 'Galactic XP, badges, streaks & Progress Passports.' },
          ].map((item) => (
            <div key={item.step} className="rounded-2xl border border-slate-800/90 bg-slate-950/60 p-5 space-y-1.5">
              <p className="text-[11px] font-mono-num font-semibold text-sky-400">{item.step}</p>
              <h3 className="font-display text-sm font-bold text-white">{item.title}</h3>
              <p className="text-xs text-slate-400 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Standout Innovation: AI Rescue Mission Showcase */}
      <section className="max-w-[1280px] mx-auto w-full px-6 pb-16">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-4 flex justify-center">
            <img
              src={RESCUE_EMBLEM}
              alt="Rescue spacecraft emblem projecting stabilizing beam"
              referrerPolicy="no-referrer"
              className="w-56 h-56 rounded-2xl object-cover border border-sky-400/30"
            />
          </div>
          <div className="lg:col-span-8 space-y-4">
            <p className="text-xs font-semibold text-amber-300">Featured Hackathon Demo Flow</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white" style={{ textWrap: 'balance' }}>
              The AI Rescue Mission — See How EduPlay AI Understands a Student
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed max-w-2xl">
              We don’t just make students play educational games. We make every game understand the student. Watch repeated mistakes trigger a personalized mini-game, progressive hints, mistake explanation, reassessment, and updated Teacher Dashboard insights.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={() => setRoute('rescue')}
                className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-amber-400 text-slate-950 hover:bg-amber-300 transition-colors flex items-center gap-2"
              >
                <LifeBuoy className="w-4 h-4" />
                <span>Launch Rescue Demo</span>
              </button>
              <button
                type="button"
                onClick={() => setRoute('twin')}
                className="px-5 py-2.5 rounded-xl text-sm font-semibold border border-slate-700 text-slate-100 hover:bg-white/5 transition-colors flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4" />
                <span>Inspect AI Learning Twin</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 8 Games Preview Grid */}
      <section className="max-w-[1280px] mx-auto w-full px-6 pb-16 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">Eight Playable Planet Games</h2>
            <p className="text-sm text-slate-400 mt-1">Click any world to launch directly into gameplay.</p>
          </div>
          <button type="button" onClick={() => setRoute('galaxy')} className="text-sm font-semibold text-sky-400 hover:text-sky-300">
            Open 3D Galaxy Map →
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {GAMES.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => openGame(g.id)}
              className="rounded-2xl border border-slate-800 bg-slate-900/60 hover:border-slate-600 p-5 text-left transition-colors space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <div className="w-8 h-8 rounded-full" style={{ background: `radial-gradient(circle at 30% 30%, ${g.ringColor}, ${g.color})` }} />
                <Gamepad2 className="w-4 h-4 text-slate-500" />
              </div>
              <div>
                <p className="text-[11px] text-slate-400">{g.planetName}</p>
                <h3 className="font-display font-bold text-white mt-0.5">{g.title}</h3>
                <p className="text-xs text-slate-400 mt-1 line-clamp-2">{g.subtitle}</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Observatory Banner */}
      <section className="max-w-[1280px] mx-auto w-full px-6 pb-20">
        <div className="relative rounded-2xl overflow-hidden border border-slate-800 h-64 sm:h-72">
          <img
            src={OBSERVATORY_BG}
            alt="Space Academy Observatory overlooking a curved planet horizon"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#060b1c]/90 via-[#060b1c]/55 to-transparent flex items-center p-8 lg:p-12">
            <div className="max-w-lg space-y-3">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">Ready to Explore All 107 STEM Topics?</h2>
              <p className="text-sm text-slate-200">
                Try Demo Student accounts (Aarav, Kavya, Rohan) or register your own learner and educator workspace.
              </p>
              <button
                type="button"
                onClick={() => setRoute('topics')}
                className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-white text-slate-950 hover:bg-slate-200 transition-colors"
              >
                Browse Topic Labs
              </button>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-800/80 py-6 px-6 text-center text-xs text-slate-500">
        EduPlay AI – Level Up Every Learner · Prototype uses clearly labeled synthetic demo data when live accounts or AI keys are absent.
      </footer>
    </div>
  );
}
