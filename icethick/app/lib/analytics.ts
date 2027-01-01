// Google Analytics utility functions
type AnalyticsValue = string | number | Date | Record<string, unknown>;
type ClarityFunction = ((...args: AnalyticsValue[]) => void) & { q?: AnalyticsValue[][] };

declare global {
  interface Window {
    dataLayer: unknown[];
    gtag: (...args: AnalyticsValue[]) => void;
    clarity?: ClarityFunction;
  }
}

export const GA_TRACKING_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
export const CLARITY_PROJECT_ID = process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID;

const initializeGoogleAnalytics = () => {
  if (!GA_TRACKING_ID) return;
  if (typeof window === 'undefined') return;

  const existingScript = document.querySelector(`script[src*="googletagmanager.com/gtag/js"]`);
  if (existingScript) return;

  window.dataLayer = window.dataLayer || [];
  // gtag.js only processes Arguments objects; a plain array is silently ignored.
  window.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer.push(arguments);
  };

  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_TRACKING_ID}`;
  document.head.appendChild(script);

  window.gtag('js', new Date());
  window.gtag('config', GA_TRACKING_ID, { send_page_view: false });
  trackPageView(window.location.pathname);
};

const initializeClarity = () => {
  if (!CLARITY_PROJECT_ID || typeof window === 'undefined') return;

  const existingScript = document.querySelector('script[data-clarity-project]');
  if (existingScript) return;

  if (!window.clarity) {
    const clarity: ClarityFunction = (...args) => {
      clarity.q?.push(args);
    };
    clarity.q = [];
    window.clarity = clarity;
  }

  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.clarity.ms/tag/${encodeURIComponent(CLARITY_PROJECT_ID)}`;
  script.dataset.clarityProject = CLARITY_PROJECT_ID;
  document.head.appendChild(script);
};

// Analytics scripts are initialized only after the visitor grants consent.
export const initializeAnalytics = () => {
  initializeGoogleAnalytics();
  initializeClarity();
};

let lastPage = '';

// Track page views. Map addresses hold coordinates, so only the path is sent, here and with later events.
export const trackPageView = (path: string) => {
  if (!GA_TRACKING_ID || typeof window === 'undefined' || !window.gtag || path === lastPage) return;
  lastPage = path;
  window.gtag('set', { page_location: window.location.origin + path });
  window.gtag('event', 'page_view');
};

// Track custom events
export const trackEvent = (
  action: string,
  category: string,
  label?: string,
  value?: number
) => {
  if (GA_TRACKING_ID && typeof window !== 'undefined' && window.gtag) {
    window.gtag('event', action, {
      event_category: category,
      event_label: label,
      value: value,
    });
  }
};

// Track report submission
export const trackReportSubmission = (listedLake: string | undefined, thickness: number) => {
  // A typed name can hold anything, so only names from our own lake list are sent.
  trackEvent('submit_report', 'Reports', listedLake ?? 'Unlisted lake', thickness);
};

// Report form funnel: started, step reached, failed. Never include coordinates or notes.
export const trackReportStep = (step: string) => {
  trackEvent('report_step', 'Reports', step);
};

// Track lake search. Typed text can hold an address or coordinates, so only the result count is sent.
export const trackLakeSearch = (resultCount: number) => {
  trackEvent('search_lake', 'Search', resultCount ? 'Found' : 'Nothing found', resultCount);
};

// Track location usage
export const trackLocationUsage = () => {
  trackEvent('use_location', 'Location', 'GPS');
};

// Check if user has consented to analytics
export const hasAnalyticsConsent = (): boolean => {
  if (typeof window === 'undefined') return false;
  return localStorage.getItem('ice-relay-analytics-consent') === 'accepted';
};

// Initialize analytics if consent was previously given
export const initializeIfConsented = () => {
  if (hasAnalyticsConsent()) {
    initializeAnalytics();
  }
};
