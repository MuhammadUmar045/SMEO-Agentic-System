import React from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  BrainCircuit,
  TrendingUp,
  PackageSearch,
  MessageSquare,
  Zap,
  ArrowRight,
  LayoutDashboard,
} from 'lucide-react';
import './LandingPage.css';

const features = [
  {
    icon: <ShieldCheck size={28} />,
    title: 'User Authentication',
    description:
      'Secure login and role-based access powered by Supabase enterprise-grade authentication.',
    color: '#a78bfa', // violet
  },
  {
    icon: <BrainCircuit size={28} />,
    title: 'Planner Agent',
    description:
      'AI-driven orchestration that breaks complex goals into actionable tasks and delegates to specialized agents.',
    color: '#38bdf8', // sky-blue
  },
  {
    icon: <TrendingUp size={28} />,
    title: 'Finance Intelligent Agent',
    description:
      'Automated bookkeeping, cash-flow forecasting, and financial insights tailored for SMEs.',
    color: '#34d399', // emerald
  },
  {
    icon: <PackageSearch size={28} />,
    title: 'Inventory Agent',
    description:
      'Real-time stock tracking, reorder alerts, and demand prediction to keep your supply chain lean.',
    color: '#fb923c', // orange
  },
  {
    icon: <MessageSquare size={28} />,
    title: 'Communication Agent',
    description:
      'Smart email drafting, follow-ups, and stakeholder communication handled autonomously.',
    color: '#f472b6', // pink
  },
];

export default function LandingPage() {
  return (
    <div className="landing">
      {/* ───────── Ambient glow blobs ───────── */}
      <div className="glow glow--purple" />
      <div className="glow glow--blue" />

      {/* ───────── Navbar ───────── */}
      <nav className="navbar">
        <div className="navbar__brand">
          <span className="navbar__logo">
            <Zap size={20} />
          </span>
          <span className="navbar__name">SME Agentic AI</span>
        </div>
        <Link to="/signin" className="navbar__cta">
          Sign In
          <ArrowRight size={16} />
        </Link>
      </nav>

      {/* ───────── Hero ───────── */}
      <header className="hero">
        <span className="hero__badge">
          <BrainCircuit size={16} />
          Next-Gen Agentic AI System
        </span>

        <h1 className="hero__title">
          Agentic AI System for
          <br />
          Automated <span className="hero__highlight">SMEO</span>
        </h1>

        <p className="hero__subtitle">
          Small &amp; Medium Enterprise Operations — automated end-to-end.
          <br />
          Intelligent agents that plan, manage finances, track inventory, and
          communicate — so you can focus on growth.
        </p>

        <Link to="/dashboard" className="hero__button">
          Get Started Now
          <ArrowRight size={18} />
        </Link>
      </header>

      {/* ───────── Feature Cards ───────── */}
      <section className="features">
        <div className="features__grid">
          {features.map((f, i) => (
            <div className="card" key={i}>
              <span className="card__icon" style={{ color: f.color }}>
                {f.icon}
              </span>
              <h3 className="card__title">{f.title}</h3>
              <p className="card__desc">{f.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ───────── Footer ───────── */}
      <footer className="footer">
        &copy; 2026 Agentic AI System for Automated SMEO. Built for
        high-performance SMEs.
      </footer>
    </div>
  );
}
