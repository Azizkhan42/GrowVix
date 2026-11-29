import { useState, useEffect, useCallback } from 'react';
import {
  Play,
  X,
  ChevronLeft,
  ChevronRight,
  SkipBack,
  SkipForward,
  LayoutDashboard,
  Users,
  Lightbulb,
  PenTool,
  CalendarDays,
  Send,
  BarChart3,
  ArrowRight,
  CheckCircle,
  Sparkles,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';

const DEMO_STEPS = [
  {
    id: 'welcome',
    title: 'Welcome to GrowVix',
    description:
      "GrowVix is your AI-powered social media marketing assistant. Analyze competitors, generate engaging content, plan campaigns, and manage social media from one platform.",
    icon: Sparkles,
    highlight: null,
  },
  {
    id: 'dashboard',
    title: 'Dashboard',
    description:
      "Your marketing dashboard gives you a business performance overview with social media statistics, AI-powered insights, and recent activity at a glance.",
    icon: LayoutDashboard,
    highlight: 'dashboard',
  },
  {
    id: 'competitors',
    title: 'Competitor Analysis',
    description:
      "Add competitors, analyze their profiles, discover their strategies, and review engagement and content performance to stay ahead.",
    icon: Users,
    highlight: 'competitors',
  },
  {
    id: 'insights',
    title: 'AI Insights',
    description:
      "Analyze your marketing performance, discover opportunities, and generate actionable recommendations to improve your strategy.",
    icon: Lightbulb,
    highlight: 'insights',
  },
  {
    id: 'content-generator',
    title: 'AI Content Generation',
    description:
      "Enter a topic, select a social media platform, generate marketing captions and relevant images, then review and edit your content before publishing.",
    icon: PenTool,
    highlight: 'content-generator',
  },
  {
    id: 'content-calendar',
    title: 'Content Calendar',
    description:
      "Organize your content, plan marketing campaigns, manage publishing dates, and review upcoming content all in one place.",
    icon: CalendarDays,
    highlight: 'content-calendar',
  },
  {
    id: 'scheduler',
    title: 'Social Media Scheduler',
    description:
      "Connect your supported social accounts, schedule posts in advance, publish content, and monitor publishing status.",
    icon: Send,
    highlight: 'scheduler',
  },
  {
    id: 'analytics',
    title: 'Analytics',
    description:
      "Review your social media performance, analyze engagement, monitor audience growth, and understand your marketing results.",
    icon: BarChart3,
    highlight: 'analytics',
  },
  {
    id: 'get-started',
    title: 'Get Started',
    description:
      "You're ready to grow with GrowVix!",
    icon: CheckCircle,
    highlight: null,
    isFinal: true,
  },
];

export default function WatchDemo({ isOpen, onClose, onComplete }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);

  const step = DEMO_STEPS[currentStep];
  const progress = ((currentStep + 1) / DEMO_STEPS.length) * 100;
  const isFirst = currentStep === 0;
  const isLast = currentStep === DEMO_STEPS.length - 1;

  // Close on Escape
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
      if (e.key === 'ArrowRight' && !isLast) {
        nextStep();
      }
      if (e.key === 'ArrowLeft' && !isFirst) {
        prevStep();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose, isFirst, isLast]);

  const nextStep = () => {
    if (isLast) {
      completeDemo();
      return;
    }
    setIsAnimating(true);
    setTimeout(() => {
      setCurrentStep((prev) => prev + 1);
      setIsAnimating(false);
    }, 150);
  };

  const prevStep = () => {
    if (isFirst) return;
    setIsAnimating(true);
    setTimeout(() => {
      setCurrentStep((prev) => prev - 1);
      setIsAnimating(false);
    }, 150);
  };

  const completeDemo = () => {
    onClose();
    if (onComplete) {
      onComplete();
    } else {
      navigate('/dashboard');
    }
  };

  const skipDemo = () => {
    onClose();
  };

  const Icon = step.icon || Sparkles;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm transition-opacity"
        onClick={skipDemo}
      />
      {/* Modal */}
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 lg:p-8"
      >
        <div
          className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-app-border overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-300"
        >
          {/* Close button */}
          <button
            onClick={skipDemo}
            className="absolute top-4 right-4 z-10 p-2 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 transition-colors"
            aria-label="Close demo"
          >
            <X size={20} />
          </button>

          {/* Progress indicator */}
          <div className="px-6 py-3 border-b border-app-border">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-semibold text-slate-900">
                Step {currentStep + 1} of {DEMO_STEPS.length}
              </span>
              <span className="text-sm text-slate-500 font-medium">
                {isLast ? 'Get Started' : step.title}
              </span>
            </div>
            <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-violet-500 to-blue-500 rounded-full transition-all duration-500 ease-out"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          {/* Step content */}
          <div className="px-6 py-8">
            <div
              className={`transition-opacity duration-300 ease-in-out ${
                isAnimating ? 'opacity-0' : 'opacity-100'
              }`}
            >
              {/* Icon */}
              <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-gradient-to-br from-violet-100 to-blue-100 text-violet-600 mb-6">
                <Icon size={28} />
              </div>

              {/* Title */}
              <h2 className="text-2xl font-bold text-slate-900 mb-3">
                {step.title}
              </h2>

              {/* Description */}
              <p className="text-slate-600 text-lg leading-relaxed mb-8">
                {step.description}
              </p>

              {/* Highlight preview for actual modules */}
              {step.highlight && (
                <div className="rounded-2xl border border-dashed border-violet-200 bg-violet-50 p-5 mb-8">
                  <div className="flex items-start gap-3">
                    <Icon size={18} className="text-violet-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-violet-800">
                        {step.title}
                      </p>
                      <p className="text-xs text-violet-600 mt-0.5">
                        Click "Navigate to {step.title}" to explore this module.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Final step content */}
              {step.isFinal && (
                <div className="bg-gradient-to-br from-violet-500 to-blue-500 rounded-2xl p-6 text-white text-center">
                  <CheckCircle size={32} className="mx-auto mb-4 text-white/90" />
                  <h3 className="text-xl font-bold mb-2">You&rsquo;re ready to grow with GrowVix!</h3>
                  <p className="text-violet-100 text-sm mb-6">
                    Start using your AI-powered marketing platform.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-3 justify-center">
                    <button
                      onClick={() => {
                        navigate('/dashboard');
                        onClose();
                      }}
                      className="flex items-center justify-center gap-2 bg-white text-violet-600 px-5 py-2.5 rounded-xl font-semibold hover:bg-violet-50 transition-colors"
                    >
                      <ArrowRight size={16} /> Explore Dashboard
                    </button>
                    <button
                      onClick={() => {
                        navigate('/content-generator');
                        onClose();
                      }}
                      className="flex items-center justify-center gap-2 border border-white/30 bg-white/10 px-5 py-2.5 rounded-xl font-semibold text-white hover:bg-white/20 transition-colors backdrop-blur-sm"
                    >
                      <PenTool size={16} /> Start Creating Content
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Navigation controls */}
          <div className="px-6 py-4 border-t border-app-border flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={prevStep}
                disabled={isFirst}
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-slate-500 bg-slate-50 hover:bg-slate-100 disabled:opacity-50 disabled:pointer-events-none transition-colors"
              >
                <ChevronLeft size={14} /> Previous
              </button>

              {!isLast && (
                <button
                  onClick={skipDemo}
                  className="text-sm font-medium text-slate-500 hover:text-violet-700 underline"
                >
                  Skip Demo
                </button>
              )}
            </div>

            <div className="flex items-center gap-3">
              {!isLast ? (
                <button
                  onClick={nextStep}
                  className="flex items-center gap-2 gradient-brand text-white px-5 py-2.5 rounded-xl font-semibold hover:opacity-95 transition-all disabled:opacity-50 disabled:pointer-events-none"
                >
                  Next <ChevronRight size={16} />
                </button>
              ) : (
                <button
                  onClick={completeDemo}
                  className="gradient-brand flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-white hover:opacity-95 transition-all"
                >
                  Get Started <ArrowRight size={16} />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
