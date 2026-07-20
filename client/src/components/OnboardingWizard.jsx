import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext.jsx';

const STEPS = [
  {
    id: 'welcome',
    title: "Welcome to SignalHire",
    subtitle: "Let's get you set up in 60 seconds.",
    content: ({ user }) => (
      <div className="onboard-welcome">
        <div className="onboard-avatar">{user?.name?.slice(0,1) || 'U'}</div>
        <h3>Hi {user?.name?.split(' ')[0] || 'there'} 👋</h3>
        <p>SignalHire uses adaptive AI to simulate real interviews and give you
           honest, specific feedback — not generic tips. Here is what to expect.</p>
        <div className="onboard-feature-pills">
          {['Adaptive questions', 'Live feedback', 'Skill tracking', 'Code editor'].map(f => (
            <span key={f} className="micro-pill">{f}</span>
          ))}
        </div>
      </div>
    )
  },
  {
    id: 'role',
    title: "What role are you targeting?",
    subtitle: "This personalizes your questions from session one.",
    field: 'targetRole',
    options: ['Frontend', 'Backend', 'Full Stack', 'DevOps Engineer', 'Data Analyst',
              'ML Engineer', 'Product Manager', 'QA Engineer', 'Security Engineer',
              'Cloud Architect', 'Mobile Developer'],
  },
  {
    id: 'level',
    title: "What is your current level?",
    subtitle: "Be honest — harder isn't always better for learning.",
    field: 'targetLevel',
    options: ['Beginner', 'Intermediate', 'Advanced'],
    descriptions: {
      'Beginner': 'Less than 1 year of experience, learning the fundamentals',
      'Intermediate': '1-3 years, comfortable with core concepts and some production work',
      'Advanced': '3+ years, leading systems, architecture decisions, mentoring',
    }
  },
  {
    id: 'goal',
    title: "What is your main goal?",
    subtitle: "We will prioritize your practice plan accordingly.",
    field: 'practiceGoal',
    options: ['Get a job at FAANG/top tech', 'Switch companies', 'First tech job',
              'Improve technical skills', 'Prepare for promotion', 'Explore interview styles'],
  },
  {
    id: 'ready',
    title: "You are all set.",
    subtitle: "Your first interview session is ready to launch.",
    isLast: true,
  }
];

export default function OnboardingWizard({ onComplete }) {
  const { user, updateProfile } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [selections, setSelections] = useState({
    targetRole: user?.preferredRole || 'Full Stack',
    targetLevel: user?.experienceLevel || 'Intermediate',
    practiceGoal: '',
  });

  const current = STEPS[step];
  const isLast = step === STEPS.length - 1;
  const canAdvance = !current.field || selections[current.field];

  const handleNext = () => {
    if (isLast) {
      // Save selections to profile
      updateProfile({
        preferredRole: selections.targetRole,
        experienceLevel: selections.targetLevel,
        practiceGoal: selections.practiceGoal,
        onboardingCompleted: true,
      });
      localStorage.setItem('sh_onboarded', 'true');
      onComplete?.();
      navigate('/setup', {
        state: {
          role: selections.targetRole,
          level: selections.targetLevel,
        }
      });
    } else {
      setStep(s => s + 1);
    }
  };

  return (
    <div className="onboarding-overlay">
      <motion.div className="onboarding-card glass-panel"
        initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>

        {/* Progress bar */}
        <div className="onboard-progress">
          {STEPS.map((s, i) => (
            <div key={s.id} className={`onboard-step-dot ${i <= step ? 'active' : ''}`} />
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div key={step} initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.25 }}>

            <span className="section-kicker">Step {step + 1} of {STEPS.length}</span>
            <h2>{current.title}</h2>
            <p className="onboard-subtitle">{current.subtitle}</p>

            {current.content && <current.content user={user} />}

            {current.field && (
              <div className="onboard-options">
                {current.options.map(opt => (
                  <button key={opt} type="button"
                    className={`onboard-option ${selections[current.field] === opt ? 'selected' : ''}`}
                    onClick={() => setSelections(s => ({ ...s, [current.field]: opt }))}>
                    <strong>{opt}</strong>
                    {current.descriptions?.[opt] && (
                      <span>{current.descriptions[opt]}</span>
                    )}
                  </button>
                ))}
              </div>
            )}

            {current.isLast && (
              <div className="onboard-ready">
                <div className="onboard-summary">
                  <p>Role: <strong>{selections.targetRole}</strong></p>
                  <p>Level: <strong>{selections.targetLevel}</strong></p>
                  <p>Goal: <strong>{selections.practiceGoal || 'General practice'}</strong></p>
                </div>
                <p className="muted-copy">
                  Your first session will be pre-configured for your role and level.
                  You can change everything before launching.
                </p>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        <div className="onboard-actions">
          {step > 0 && (
            <button type="button" className="ghost-button"
              onClick={() => setStep(s => s - 1)}>← Back</button>
          )}
          <button type="button" className="primary-button"
            disabled={!canAdvance} onClick={handleNext}>
            {isLast ? 'Launch first interview →' : 'Continue →'}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
