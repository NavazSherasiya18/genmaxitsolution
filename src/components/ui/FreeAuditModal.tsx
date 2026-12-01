import React, { useState, useEffect } from 'react';
import { X, CheckCircle, ArrowRight, ShieldCheck, Sparkles, AlertCircle, Target } from 'lucide-react';
import confetti from 'canvas-confetti';
import { SubmissionHoneypot } from './SubmissionHoneypot';
import { FORM_LIMITS, SUBMISSION_SUCCESS, isLeadEmail, isLeadPhone, isLeadWebsite } from '../../config/formConfig';
import { useFormSubmission } from '../../hooks/useFormSubmission';

interface FreeAuditModalProps {
  isOpen: boolean;
  onClose: () => void;
  planId?: string;
  defaultService?: string;
}

// Dynamic Mapping: Primary Service Focus -> Contextual Top Goals
export const SERVICE_GOALS_MAP: Record<string, { label: string; goals: string[] }> = {
  'iot-logistics': {
    label: 'IoT fleet & cold-chain logistics platform',
    goals: [
      'Build a Connected Fleet Control Tower & GPS Telemetry Console',
      'Monitor Cold-Chain Thresholds, Door Events & Sustained Excursions',
      'Deploy a Mobile Driver App with Dispatch Replies & Digital POD',
      'Launch a Public Customer Shipment Tracking & Proof Portal',
    ],
  },
  'fintech-realestate': {
    label: 'Institutional real estate investment platform',
    goals: [
      'Build a Commercial Real Estate Acquisition & Underwriting Platform',
      'Model Multi-Scenario IRR, Sensitivity Matrices & Debt Schedules',
      'Implement Diligence Checklists, Data Rooms & IC Governance',
      'Launch a Read-Only Institutional LP Investor Portal',
    ],
  },
  'healthtech-saas': {
    label: 'Healthcare SaaS & hospital operations platform',
    goals: [
      'Build a Multi-Role Hospital & Clinic Operations Platform',
      'Connect Reception, Doctor Prescribing, Pharmacy & Billing',
      'Launch a Self-Service Patient Portal & Telehealth Flow',
      'Custom Clinical Dashboards, Stock Control & Audit Workflows',
    ],
  },
  'luxury-travel': {
    label: 'Luxury travel & villa booking platform',
    goals: [
      'Build a Luxury Villa & Resort Booking Platform',
      'Live Availability Calendar & Seasonal Pricing Engine',
      'Destination Showcase Pages & Multi-Step Reservation Flow',
      'Direct Hospitality Inquiries Without Third-Party OTA Fees',
    ],
  },
  'luxury-ecommerce': {
    label: 'Luxury e-commerce storefront',
    goals: [
      'Build a High-Craft Luxury E-Commerce Storefront',
      'Custom Product Galleries, Variants & Wishlist UX',
      'Editorial Collection Filtering & Search Architecture',
      'Fast Mobile Shopping & Streamlined INR Checkout',
    ],
  },
  'ecommerce-seo': {
    label: 'eCommerce SEO',
    goals: [
      'Rank High-Intent Category & Product Pages',
      'Scale Organic eCommerce Sales & Revenue',
      'Fix Duplicate Content & Faceted URL Indexing',
      'Optimize Product Schema & Rich Snippets',
      'Lower Customer Acquisition Cost (CAC)',
    ],
  },
  'local-seo': {
    label: 'Local SEO & Google Maps',
    goals: [
      'Rank in Google Maps 3-Pack',
      'Increase Inbound Phone Calls & Directions',
      'Optimize Google Business Profile (GBP)',
      'Fix NAP & Sync 60+ Local Citations',
      'Outrank Local Area Competitors',
    ],
  },
  'technical-seo': {
    label: 'Comprehensive SEO & Penalty Recovery',
    goals: [
      'Rank #1 for Competitive Industry Keywords',
      'Recover from Google Algorithm Penalty (Core/Spam)',
      'Fix Core Web Vitals & Crawlability Errors',
      'Audit & Disavow Toxic Backlink Profile',
      'Outrank High-Authority Domain Competitors',
    ],
  },
  'website-redesign': {
    label: 'Custom Website Redesign',
    goals: [
      'Modernize Outdated Brand Design & UX',
      'Achieve Sub-1.5s Load Time & 99+ PageSpeed',
      'Boost Visitor-to-Lead Conversion Rate (CRO)',
      '100% Mobile & Tablet Responsive Architecture',
      'Migrate Platform with Zero Ranking/Traffic Loss',
    ],
  },
  'wordpress-woocommerce': {
    label: 'WordPress / WooCommerce',
    goals: [
      'Build High-Converting Custom WooCommerce Store',
      'Fix Plugin Conflicts, Database Bloat & Core Web Vitals',
      'Custom Theme Development & Gutenberg Blocks',
      'Automate Payment Gateway & Inventory Sync',
      'Harden Enterprise WordPress Security',
    ],
  },
  'custom-web-engineering': {
    label: 'Custom Web / App Engineering',
    goals: [
      'Build Scalable Custom SaaS or Enterprise Web App',
      'Modernize Legacy PHP/CodeIgniter/Matx Codebase',
      'Database Optimization & High-Concurrency Architecture',
      'Integrate Custom 3rd-Party APIs & Payment Gateways',
      'End-to-End Enterprise Code Security & Audit',
    ],
  },
  'mobile-app-development': {
    label: 'iOS & Android Mobile Apps',
    goals: [
      'Build Native iOS & Android Apps from Scratch',
      'Pass App Store & Google Play Review Rapidly',
      'Optimize App Performance, UI & User Retention',
      'Real-Time Push Notifications & Offline Sync',
      'In-App Subscriptions & Monetization Architecture',
    ],
  },
  'ppc-management': {
    label: 'PPC Management & Paid Ads',
    goals: [
      'Reduce Cost-Per-Click (CPC) & Maximize ROAS',
      'Eliminate Ad Spend Waste on Non-Converting Keywords',
      'High-Converting Landing Page Design & A/B Testing',
      'Scale Google Search & Meta Remarketing Campaigns',
      'Accurate Server-Side Pixel & Conversion Tracking',
    ],
  },
  'reputation-management': {
    label: 'Online Reputation Management',
    goals: [
      'Suppress Negative Search Results & Unwanted Links',
      'Acquire 5-Star Reviews on Google & Trustpilot',
      'Protect Brand Equity & Executive Search Results',
      'Proactive Real-Time Sentiment Monitoring',
    ],
  },
  'software-ai-automation': {
    label: 'Custom Software, SaaS & AI Solutions',
    goals: [
      'Develop Custom Software, CRM, ERP or Multi-Tenant SaaS',
      'Deploy Grounded AI Chatbot or AI Automation Workflow',
      'Automate Cross-Tool Processes & Eliminate Manual Entry',
      'Build Reliable APIs, Webhooks & Third-Party Bridges',
    ],
  },
  'branding-creative': {
    label: 'Branding, Graphic & Video Creative',
    goals: [
      'Design Logo, Visual Identity & Brand Guidelines',
      'Create Social Media Templates & Ad Campaign Creatives',
      'Design Pitch Decks, Brochures, Catalogs & Print Assets',
      'Produce Edited Promo Videos & Motion Graphics',
    ],
  },
  'support-maintenance': {
    label: 'Website Maintenance, Speed & Security',
    goals: [
      'Accelerate Page Speed & Core Web Vitals (LCP/INP/CLS)',
      'Set Up Proactive Maintenance, Backups & Bug Fixes',
      'Harden Website Security, Clean Malware & Patch Core',
      'Execute Zero-Downtime Website Migration or DNS Setup',
    ],
  },
};

// Helper to match service string to a service key
const findServiceKey = (serviceName?: string): string => {
  if (!serviceName) return 'ecommerce-seo';
  const lower = serviceName.toLowerCase();
  if (lower.includes('logistics') || lower.includes('fleet') || lower.includes('cold-chain') || lower.includes('iot') || lower.includes('aether')) {
    return 'iot-logistics';
  }
  if (lower.includes('real estate') || lower.includes('underwriting') || lower.includes('investment') || lower.includes('primus')) {
    return 'fintech-realestate';
  }
  if (lower.includes('health') || lower.includes('clinic') || lower.includes('hospital') || lower.includes('telehealth')) {
    return 'healthtech-saas';
  }
  if (lower.includes('villa') || lower.includes('travel') || lower.includes('hospitality')) {
    return 'luxury-travel';
  }
  if (lower.includes('luxury')) {
    return 'luxury-ecommerce';
  }
  if (lower.includes('maintenance') || lower.includes('speed') || lower.includes('security') || lower.includes('hosting') || lower.includes('migration') || lower.includes('bug fix') || lower.includes('technical support')) {
    return 'support-maintenance';
  }
  if (lower.includes('logo') || lower.includes('branding') || lower.includes('graphic') || lower.includes('creative') || lower.includes('video') || lower.includes('motion')) {
    return 'branding-creative';
  }
  if (lower.includes('ai ') || lower.includes('chatbot') || lower.includes('automation') || lower.includes('saas') || lower.includes('crm') || lower.includes('erp') || lower.includes('software') || lower.includes('third-party integration')) {
    return 'software-ai-automation';
  }
  if (lower.includes('meta ad') || lower.includes('linkedin ad') || lower.includes('youtube') || lower.includes('shopping') || lower.includes('remarketing') || lower.includes('microsoft') || lower.includes('tiktok') || lower.includes('snapchat') || lower.includes('ppc') || lower.includes('google ads') || lower.includes('paid')) {
    return 'ppc-management';
  }
  if (lower.includes('ecom') || lower.includes('store') || lower.includes('woo')) {
    if (lower.includes('word') || lower.includes('development')) return 'wordpress-woocommerce';
    if (lower.includes('design')) return 'website-redesign';
    return 'ecommerce-seo';
  }
  if (lower.includes('local') || lower.includes('maps') || lower.includes('gbp')) return 'local-seo';
  if (lower.includes('reputation') || lower.includes('orm') || lower.includes('review')) return 'reputation-management';
  if (lower.includes('seo') || lower.includes('audit') || lower.includes('social media management')) return 'technical-seo';
  if (lower.includes('word')) return 'wordpress-woocommerce';
  if (lower.includes('laravel') || lower.includes('codeigniter') || lower.includes('matx') || lower.includes('engineer') || lower.includes('react.js') || lower.includes('next.js') || lower.includes('node.js') || lower.includes('web application') || lower.includes('custom website development')) {
    return 'custom-web-engineering';
  }
  if (lower.includes('app') || lower.includes('mobile') || lower.includes('ios') || lower.includes('android') || lower.includes('flutter') || lower.includes('react native') || lower.includes('cross-platform')) {
    return 'mobile-app-development';
  }
  if (lower.includes('redesign') || lower.includes('design') || lower.includes('responsive') || lower.includes('landing page') || lower.includes('ui/ux')) {
    return 'website-redesign';
  }
  return 'ecommerce-seo';
};

export const FreeAuditModal: React.FC<FreeAuditModalProps> = ({
  isOpen,
  onClose,
  defaultService = 'eCommerce SEO',
  planId = '',
}) => {
  const initialKey = findServiceKey(defaultService);
  const [selectedServiceKey, setSelectedServiceKey] = useState<string>(initialKey);

  const [formData, setFormData] = useState({
    websiteUrl: '',
    fullName: '',
    email: '',
    phone: '',
    serviceInterest: SERVICE_GOALS_MAP[initialKey]?.label || 'eCommerce SEO',
    targetGoal: SERVICE_GOALS_MAP[initialKey]?.goals[0] || 'Rank High-Intent Category & Product Pages',
  });

  const { submit, isSubmitting, submissionError, clearSubmissionError } = useFormSubmission('freeAudit');
  const [submitted, setSubmitted] = useState<typeof formData | null>(null);
  const [validationError, setValidationError] = useState('');
  const errorMsg = validationError || submissionError;

  // Preserve an unfinished draft when reopening the same audit.
  useEffect(() => {
    const key = findServiceKey(defaultService);
    const service = SERVICE_GOALS_MAP[key];
    setSelectedServiceKey(key);
    setFormData((prev) => ({ ...prev, serviceInterest: service.label, targetGoal: service.goals[0] }));
  }, [defaultService, planId]);

  // Dynamic Service Focus Change Handler
  const handleServiceChange = (newServiceKey: string) => {
    setSelectedServiceKey(newServiceKey);
    const service = SERVICE_GOALS_MAP[newServiceKey];
    const newGoals = service?.goals || [];
    const defaultGoalForNewService = newGoals[0] || 'Rank #1 on Google';

    setFormData((prev) => ({
      ...prev,
      serviceInterest: service?.label || newServiceKey,
      targetGoal: defaultGoalForNewService, // Automatically updates Top Goal properly!
    }));
  };

  if (!isOpen) return null;

  const currentGoals = SERVICE_GOALS_MAP[selectedServiceKey]?.goals || [];

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    clearSubmissionError();
    setValidationError('');

    if (!isLeadWebsite(formData.websiteUrl.trim())) {
      setValidationError('Please enter a valid website URL or business domain.');
      return;
    }
    if (!formData.fullName.trim()) {
      setValidationError('Please enter your name.');
      return;
    }
    if (!isLeadEmail(formData.email.trim())) {
      setValidationError('Please enter a valid work or personal email address.');
      return;
    }
    if (!isLeadPhone(formData.phone.trim())) {
      setValidationError('Please enter a phone or WhatsApp number with 7 to 15 digits.');
      return;
    }

    if (!currentGoals.includes(formData.targetGoal)) {
      setValidationError('Please choose a goal for your selected service.');
      return;
    }
    if (!await submit(e.currentTarget, { ...formData, planId })) return;
    setSubmitted(formData);
    const service = SERVICE_GOALS_MAP[initialKey];
    setSelectedServiceKey(initialKey);
    setFormData({ websiteUrl: '', fullName: '', email: '', phone: '', serviceInterest: service.label, targetGoal: service.goals[0] });
    try {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#6366F1', '#22D3EE', '#A78BFA'],
      });
    } catch {
      // The receipt is independent of the visual effect.
    }
  };

  const handleClose = () => {
    if (isSubmitting) return;
    setSubmitted(null);
    onClose();
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 dark:bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
      onClick={handleClose}
    >
      <div 
        className="genmax-card relative max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-x-hidden overflow-y-auto overscroll-contain rounded-2xl p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Ambient Top Glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-24 bg-gradient-to-b from-indigo-500/15 to-transparent blur-2xl pointer-events-none" />

        {/* Close Button */}
        <button
          onClick={handleClose}
          disabled={isSubmitting}
          className="absolute top-4 right-4 p-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors cursor-pointer"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        {submitted ? (
          <div className="py-6 text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-emerald-50 dark:bg-cyan-500/10 border border-emerald-200 dark:border-cyan-500/30 flex items-center justify-center text-emerald-600 dark:text-cyan-400">
              <CheckCircle className="w-9 h-9" />
            </div>
            <h3 className="text-2xl font-bold font-heading text-slate-900 dark:text-white mb-2">
              Audit Request Received
            </h3>
            <p role="status" className="text-sm text-slate-600 dark:text-slate-300 mb-6 leading-relaxed">
              {SUBMISSION_SUCCESS}
            </p>

            <div className="genmax-card genmax-card-soft p-4 rounded-xl text-left mb-6 space-y-2 text-xs text-slate-600 dark:text-slate-400">
              <div className="flex justify-between">
                <span>Primary Service:</span>
                <span className="text-slate-900 dark:text-slate-200 font-medium">{submitted.serviceInterest}</span>
              </div>
              <div className="flex justify-between">
                <span>Top Target Goal:</span>
                <span className="text-indigo-600 dark:text-cyan-400 font-medium">{submitted.targetGoal}</span>
              </div>
              <div className="flex justify-between">
                <span>Contact Email:</span>
                <span className="text-slate-900 dark:text-slate-200 font-medium break-all">{submitted.email}</span>
              </div>
              <div className="flex justify-between">
                <span>Target SLA:</span>
                <span className="text-emerald-600 dark:text-emerald-400 font-medium">Under 2 Hours</span>
              </div>
            </div>

            <button
              onClick={handleClose}
              className="w-full py-3 px-6 text-sm font-semibold rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 text-white hover:opacity-95 transition-opacity cursor-pointer"
            >
              Done & Return to Site
            </button>
          </div>
        ) : (
          <div>
            <div className="mb-6">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-cyan-400 uppercase tracking-wider mb-2">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Zero Cost · 100% Confidential</span>
              </div>
              <h2 className="text-2xl font-bold font-heading text-slate-900 dark:text-white">
                Request Your Free SEO & Website Audit
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
                Receive an actionable 25-point breakdown covering technical crawlability, Core Web Vitals, backlink health, and competitor gaps.
              </p>
            </div>

            {errorMsg && (
              <div role="alert" className="mb-4 p-3 rounded-lg bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4" aria-busy={isSubmitting}>
              <SubmissionHoneypot />
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Website URL / Domain *
                </label>
                <input
                  type="text"
                  required
                  disabled={isSubmitting}
                  maxLength={FORM_LIMITS.websiteUrl}
                  placeholder="e.g. yourcompany.com"
                  value={formData.websiteUrl}
                  onChange={(e) => setFormData({ ...formData, websiteUrl: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/90 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-indigo-500 dark:focus:border-cyan-400 focus:ring-1 focus:ring-indigo-500 transition-colors"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Your Name *
                  </label>
                  <input
                    type="text"
                    required
                    disabled={isSubmitting}
                    maxLength={FORM_LIMITS.name}
                    placeholder="Full Name"
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/90 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-indigo-500 dark:focus:border-cyan-400 transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Phone / WhatsApp *
                  </label>
                  <input
                    type="tel"
                    required
                    disabled={isSubmitting}
                    maxLength={FORM_LIMITS.phone}
                    placeholder="+91 99383 07637"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/90 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-indigo-500 dark:focus:border-cyan-400 transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Work Email Address *
                </label>
                <input
                  type="email"
                  required
                  disabled={isSubmitting}
                  maxLength={FORM_LIMITS.email}
                  placeholder="name@company.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/90 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-indigo-500 dark:focus:border-cyan-400 transition-colors"
                />
              </div>

              {/* DYNAMIC FIELD PAIR: Primary Service Focus & Top Goal */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Primary Service Focus
                  </label>
                  <select
                    disabled={isSubmitting}
                    value={selectedServiceKey}
                    onChange={(e) => handleServiceChange(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/90 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 dark:focus:border-cyan-400 transition-colors cursor-pointer"
                  >
                    {Object.entries(SERVICE_GOALS_MAP).map(([key, item]) => (
                      <option key={key} value={key}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Top Goal
                    </label>
                    <span className="text-[10px] text-indigo-600 dark:text-cyan-400 font-medium inline-flex items-center gap-0.5">
                      <Target className="w-2.5 h-2.5" />
                      <span>Dynamic</span>
                    </span>
                  </div>
                  <select
                    disabled={isSubmitting}
                    value={formData.targetGoal}
                    onChange={(e) => setFormData({ ...formData, targetGoal: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/90 border border-indigo-200 dark:border-indigo-500/40 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 dark:focus:border-cyan-400 transition-colors cursor-pointer shadow-2xs"
                  >
                    {currentGoals.map((goal, idx) => (
                      <option key={idx} value={goal}>
                        {goal}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3 px-6 rounded-xl genmax-action text-white font-semibold text-sm hover:opacity-95 active:scale-[0.99] transition-all flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/25 disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? (
                    <div role="status" aria-label="Submitting audit request" className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <>
                      <span>Generate My Free Audit Report</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>

              <div className="flex items-center justify-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                <ShieldCheck className="w-3.5 h-3.5 text-indigo-600 dark:text-cyan-400" />
                <span>Zero obligation · No credit card required · NDA protected</span>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
