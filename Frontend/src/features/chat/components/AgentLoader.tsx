import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, Bug, Zap, Sparkles, Brain, Cpu, CheckCircle2, LucideIcon } from 'lucide-react';

interface AgentStep {
  id: number;
  label: string;
  icon: LucideIcon;
  desc: string;
}

const AGENT_STEPS: AgentStep[] = [
  { id: 1, label: 'Initializing Agent Graph',   icon: Cpu,          desc: 'Setting up agent memory and execution graph' },
  { id: 2, label: 'Security Auditor',           icon: Shield,       desc: 'Scanning for vulnerabilities and secrets exposure' },
  { id: 3, label: 'Bug Detector',               icon: Bug,          desc: 'Identifying logic flaws and edge cases' },
  { id: 4, label: 'Performance Analyzer',       icon: Zap,          desc: 'Profiling complexity and resource usage' },
  { id: 5, label: 'Clean Code Architect',       icon: Sparkles,     desc: 'Applying SOLID principles and conventions' },
  { id: 6, label: 'Synthesizing Results',       icon: Brain,        desc: 'Merging multi-agent findings' },
];

export const AgentLoader: React.FC = () => {
  const [currentStep, setCurrentStep] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentStep((prev) => (prev < AGENT_STEPS.length - 1 ? prev + 1 : prev));
    }, 2600);
    return () => clearInterval(interval);
  }, []);

  return (
    <div style={{
      width: '100%', maxWidth: '580px', margin: '0 auto',
      background: 'var(--surface-overlay)',
      border: '1px solid var(--border-default)',
      borderRadius: 'var(--radius-xl)',
      padding: '2rem',
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* Ambient glow */}
      <div style={{
        position: 'absolute', top: '-60px', left: '-60px',
        width: '200px', height: '200px',
        background: 'radial-gradient(circle, rgba(124,58,237,0.12) 0%, transparent 70%)',
        pointerEvents: 'none',
      }} />
      <div style={{
        position: 'absolute', bottom: '-60px', right: '-60px',
        width: '180px', height: '180px',
        background: 'radial-gradient(circle, rgba(79,70,229,0.08) 0%, transparent 70%)',
        pointerEvents: 'none',
      }} />

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.75rem', position: 'relative' }}>
        <div style={{ position: 'relative', flexShrink: 0 }}>
          <div style={{
            width: '3rem', height: '3rem', borderRadius: '12px',
            background: 'linear-gradient(135deg, var(--accent-600), var(--indigo-600))',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 0 24px var(--accent-glow)',
          }}>
            <Brain size={20} color="#fff" />
          </div>
          {/* Ping ring */}
          <motion.div
            animate={{ scale: [1, 1.5, 1], opacity: [0.4, 0, 0.4] }}
            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
            style={{
              position: 'absolute', inset: '-4px',
              borderRadius: '16px',
              border: '2px solid var(--accent-500)',
            }}
          />
        </div>
        <div>
          <h2 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)' }}>
            Running AI Agent Pipeline
          </h2>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
            Specialized agents are reviewing your code…
          </p>
        </div>
      </div>

      {/* Indeterminate progress bar */}
      <div style={{
        width: '100%', height: '3px',
        background: 'var(--surface-subtle)',
        borderRadius: '9999px',
        overflow: 'hidden',
        marginBottom: '1.5rem',
      }}>
        <motion.div
          animate={{ x: ['-100%', '200%'] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
          style={{
            height: '100%', width: '40%',
            background: 'linear-gradient(90deg, transparent, var(--accent-500), var(--indigo-400), transparent)',
            borderRadius: '9999px',
          }}
        />
      </div>

      {/* Steps */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        {AGENT_STEPS.map((step, index) => {
          const isCompleted = index < currentStep;
          const isActive    = index === currentStep;
          const Icon        = step.icon;

          return (
            <motion.div
              key={step.id}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: isActive || isCompleted ? 1 : 0.4, x: 0 }}
              transition={{ duration: 0.3, delay: index * 0.05 }}
              style={{
                display: 'flex', alignItems: 'center', gap: '0.75rem',
                padding: '0.625rem 0.875rem',
                borderRadius: 'var(--radius-md)',
                background: isActive ? 'var(--accent-glow)' : 'transparent',
                border: isActive ? '1px solid var(--border-accent)' : '1px solid transparent',
                transition: 'all 0.25s',
              }}
            >
              {/* Status indicator */}
              <div style={{ width: '1.25rem', height: '1.25rem', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {isCompleted ? (
                  <CheckCircle2 size={18} color="var(--success)" />
                ) : isActive ? (
                  <div className="spinner" style={{ width: '1rem', height: '1rem' }} />
                ) : (
                  <div style={{
                    width: '8px', height: '8px', borderRadius: '50%',
                    background: 'var(--surface-subtle)', border: '1px solid var(--border-strong)',
                  }} />
                )}
              </div>

              {/* Icon */}
              <Icon
                size={14}
                color={isCompleted ? 'var(--success)' : isActive ? 'var(--accent-400)' : 'var(--text-muted)'}
              />

              {/* Text */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <span style={{
                  fontSize: '0.8125rem',
                  fontWeight: isActive ? 600 : 500,
                  color: isCompleted ? 'var(--text-secondary)' : isActive ? 'var(--accent-300)' : 'var(--text-muted)',
                }}>
                  {step.label}
                </span>
                <AnimatePresence>
                  {isActive && (
                    <motion.p
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      style={{ fontSize: '0.725rem', color: 'var(--text-muted)', marginTop: '0.1rem' }}
                    >
                      {step.desc}
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};

export default AgentLoader;
