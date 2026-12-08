export const PROJECT_TYPE_OPTIONS = [
  'Website',
  'Mobile Application',
  'None',
];

export const WEBSITE_DELIVERY_STEPS = [
  'Requirement & Content Collection',
  'Domain & Hosting Setup',
  'UI/UX Design Approval',
  'Development & Integration',
  'Testing & Final Launch',
];

export const MOBILE_APP_DELIVERY_STEPS = [
  'Requirement & Feature Specification',
  'UI/UX Wireframes & Prototype Approval',
  'Frontend & API Integration',
  'Device Testing & QA',
  'App Store & Play Store Deployment',
];

export function buildDefaultTasks(projectType = 'Website') {
  if (projectType === 'None') return [];
  const steps =
    projectType === 'Mobile Application'
      ? MOBILE_APP_DELIVERY_STEPS
      : WEBSITE_DELIVERY_STEPS;
  return steps.map((title) => ({
    title,
    completed: false,
  }));
}

export function getTaskProgress(tasks = []) {
  if (!Array.isArray(tasks) || tasks.length === 0) {
    return {
      total: 0,
      completed: 0,
      percentage: 0,
      remainingTitles: [],
    };
  }

  const completed = tasks.filter((task) => task.completed).length;
  const total = tasks.length;
  const percentage = Math.round((completed / total) * 100);
  const remainingTitles = tasks
    .filter((task) => !task.completed)
    .map((task) => task.title);

  return {
    total,
    completed,
    percentage,
    remainingTitles,
  };
}
