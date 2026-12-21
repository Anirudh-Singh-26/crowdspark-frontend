/**
 * Lightweight (~1.2 KB) Hero cold-start fallback & localStorage cache.
 * Keeps the upper Hero section instantly populated while a sleeping backend
 * (e.g. Render free tier) wakes up, then seamlessly swaps to live MongoDB data.
 */

const STORAGE_KEY = "fundora_hero_snapshot_v1";

export const DEFAULT_HERO_FALLBACK = {
  source: "fallback",
  metrics: {
    totalRaised: 2499118,
    totalCampaigns: 54,
    uniqueSupporters: 21,
    activeCount: 25,
    halfwayFunded: 29,
  },
  leadingCategory: {
    name: "Health",
    raised: 614814,
    count: 11,
  },
  spotlight: {
    _id: null,
    title: "Community Heart Screening & ECG Camps",
    description:
      "Brings portable ECG machines, blood-pressure monitors, cholesterol testing kits, and volunteer cardiologists to 10 low-income housing clusters for free early-detection heart checkups.",
    category: "Health",
    image:
      "https://res.cloudinary.com/dylqbeify/image/upload/v1797778069/crowdspark_campaigns/seed_health_world_heart_day.jpg",
    raisedAmount: 138600,
    goalAmount: 165000,
    status: "active",
    deadline: null,
  },
  heroQueue: [
    {
      _id: null,
      title: "Riverside Community Kitchen & Meal Relief",
      image:
        "https://res.cloudinary.com/dylqbeify/image/upload/v1797778083/crowdspark_campaigns/seed_community_download_2.jpg",
      raisedAmount: 102500,
      goalAmount: 125000,
      status: "active",
      deadline: null,
    },
    {
      _id: null,
      title: "ABC Early Literacy & Chalkboard Drive",
      image:
        "https://res.cloudinary.com/dylqbeify/image/upload/v1797778059/crowdspark_campaigns/seed_education_bright_future.jpg",
      raisedAmount: 93600,
      goalAmount: 120000,
      status: "active",
      deadline: null,
    },
  ],
};

function sanitizeCampaign(c) {
  if (!c || !c.title) return null;
  return {
    _id: c._id ? String(c._id) : null,
    title: String(c.title),
    description: c.description ? String(c.description) : "",
    category: c.category ? String(c.category) : "General",
    image: c.image ? String(c.image) : "",
    raisedAmount: Number(c.raisedAmount) || 0,
    goalAmount: Number(c.goalAmount) || 0,
    status: c.status || "active",
    deadline: c.deadline || null,
  };
}

export function readHeroSnapshot() {
  if (typeof window === "undefined") return DEFAULT_HERO_FALLBACK;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_HERO_FALLBACK;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.metrics || !parsed.spotlight?.title) {
      return DEFAULT_HERO_FALLBACK;
    }
    return {
      source: "cache",
      metrics: {
        totalRaised: Number(parsed.metrics.totalRaised) || 0,
        totalCampaigns: Number(parsed.metrics.totalCampaigns) || 0,
        uniqueSupporters: Number(parsed.metrics.uniqueSupporters) || 0,
        activeCount: Number(parsed.metrics.activeCount) || 0,
        halfwayFunded: Number(parsed.metrics.halfwayFunded) || 0,
      },
      leadingCategory: parsed.leadingCategory?.name
        ? {
            name: String(parsed.leadingCategory.name),
            raised: Number(parsed.leadingCategory.raised) || 0,
            count: Number(parsed.leadingCategory.count) || 0,
          }
        : null,
      spotlight: sanitizeCampaign(parsed.spotlight) || DEFAULT_HERO_FALLBACK.spotlight,
      heroQueue: Array.isArray(parsed.heroQueue)
        ? parsed.heroQueue.map(sanitizeCampaign).filter(Boolean).slice(0, 2)
        : [],
    };
  } catch {
    return DEFAULT_HERO_FALLBACK;
  }
}

export function saveHeroSnapshot({
  metrics,
  leadingCategory,
  spotlight,
  heroQueue,
}) {
  if (typeof window === "undefined" || !spotlight) return;
  try {
    const payload = {
      savedAt: Date.now(),
      metrics: {
        totalRaised: Number(metrics?.totalRaised) || 0,
        totalCampaigns: Number(metrics?.totalCampaigns) || 0,
        uniqueSupporters: Number(metrics?.uniqueSupporters) || 0,
        activeCount: Number(metrics?.activeCount) || 0,
        halfwayFunded: Number(metrics?.halfwayFunded) || 0,
      },
      leadingCategory: leadingCategory
        ? {
            name: String(leadingCategory.name),
            raised: Number(leadingCategory.raised) || 0,
            count: Number(leadingCategory.count) || 0,
          }
        : null,
      spotlight: sanitizeCampaign(spotlight),
      heroQueue: (heroQueue || []).map(sanitizeCampaign).filter(Boolean).slice(0, 2),
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

