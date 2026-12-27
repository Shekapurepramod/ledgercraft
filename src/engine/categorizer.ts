import type { Category, TransactionType } from '../types/domain';

export const ALL_CATEGORIES: Category[] = [
  'Revenue',
  'Salary',
  'Cloud & SaaS',
  'Utilities',
  'Food & Dining',
  'Travel & Fuel',
  'Office & Supplies',
  'Marketing',
  'Rent',
  'Healthcare',
  'Subscriptions',
  'Taxes & GST',
  'Other'
];

interface Rule {
  category: Category;
  keywords: Array<{ term: string; weight: number }>;
  defaultGstRate: number;
  gstEligible: boolean;
}

const RULES: Rule[] = [
  {
    category: 'Revenue',
    keywords: [
      { term: 'invoice', weight: 3 },
      { term: 'client', weight: 2 },
      { term: 'retainer', weight: 3 },
      { term: 'settlement', weight: 2 },
      { term: 'milestone', weight: 3 },
      { term: 'consulting', weight: 2.5 },
      { term: 'payment received', weight: 3 }
    ],
    defaultGstRate: 18,
    gstEligible: true
  },
  {
    category: 'Salary',
    keywords: [
      { term: 'salary', weight: 3 },
      { term: 'payroll', weight: 3 },
      { term: 'freelance', weight: 2.5 },
      { term: 'contractor', weight: 2.5 },
      { term: 'stipend', weight: 2.5 },
      { term: 'wages', weight: 2.5 }
    ],
    defaultGstRate: 0,
    gstEligible: false
  },
  {
    category: 'Cloud & SaaS',
    keywords: [
      { term: 'aws', weight: 3 },
      { term: 'amazon web', weight: 3 },
      { term: 'google cloud', weight: 3 },
      { term: 'google workspace', weight: 3 },
      { term: 'azure', weight: 3 },
      { term: 'vercel', weight: 3 },
      { term: 'figma', weight: 2.5 },
      { term: 'notion', weight: 2.5 },
      { term: 'github', weight: 3 },
      { term: 'digitalocean', weight: 3 },
      { term: 'cloud', weight: 1.5 },
      { term: 'hosting', weight: 2 },
      { term: 'saas', weight: 2 }
    ],
    defaultGstRate: 18,
    gstEligible: true
  },
  {
    category: 'Utilities',
    keywords: [
      { term: 'msedcl', weight: 3 },
      { term: 'electricity', weight: 3 },
      { term: 'airtel', weight: 2.5 },
      { term: 'jiofiber', weight: 2.5 },
      { term: 'broadband', weight: 2.5 },
      { term: 'fiber', weight: 2 },
      { term: 'water bill', weight: 2.5 },
      { term: 'gas bill', weight: 2.5 },
      { term: 'bescom', weight: 3 }
    ],
    defaultGstRate: 18,
    gstEligible: true
  },
  {
    category: 'Food & Dining',
    keywords: [
      { term: 'zomato', weight: 3 },
      { term: 'swiggy', weight: 3 },
      { term: 'coffee', weight: 2.2 },
      { term: 'blue tokai', weight: 2.8 },
      { term: 'starbucks', weight: 2.8 },
      { term: 'restaurant', weight: 2.5 },
      { term: 'cafe', weight: 2 },
      { term: 'instamart', weight: 2.2 },
      { term: 'dining', weight: 2.2 },
      { term: 'lunch', weight: 1.8 }
    ],
    defaultGstRate: 5,
    gstEligible: false
  },
  {
    category: 'Travel & Fuel',
    keywords: [
      { term: 'uber', weight: 2.5 },
      { term: 'ola', weight: 2.5 },
      { term: 'rapido', weight: 2.5 },
      { term: 'indigo', weight: 3 },
      { term: 'airlines', weight: 2.5 },
      { term: 'irctc', weight: 3 },
      { term: 'hpcl', weight: 3 },
      { term: 'iocl', weight: 3 },
      { term: 'bpcl', weight: 3 },
      { term: 'petrol', weight: 2.5 },
      { term: 'fuel', weight: 2.5 },
      { term: 'hotel', weight: 2 },
      { term: 'travel', weight: 2 }
    ],
    defaultGstRate: 12,
    gstEligible: true
  },
  {
    category: 'Office & Supplies',
    keywords: [
      { term: 'staples', weight: 3 },
      { term: 'stationery', weight: 3 },
      { term: 'office', weight: 2 },
      { term: 'amazon business', weight: 2.5 },
      { term: 'furniture', weight: 2.5 },
      { term: 'reliance digital', weight: 2.5 },
      { term: 'croma', weight: 2.5 },
      { term: 'printer', weight: 2 }
    ],
    defaultGstRate: 18,
    gstEligible: true
  },
  {
    category: 'Marketing',
    keywords: [
      { term: 'linkedin ads', weight: 3 },
      { term: 'meta ads', weight: 3 },
      { term: 'google ads', weight: 3 },
      { term: 'campaign', weight: 2.2 },
      { term: 'marketing', weight: 2.5 },
      { term: 'sponsorship', weight: 2.5 },
      { term: 'ads', weight: 1.5 }
    ],
    defaultGstRate: 18,
    gstEligible: true
  },
  {
    category: 'Rent',
    keywords: [
      { term: 'rent', weight: 3 },
      { term: 'lease', weight: 2.5 },
      { term: 'coworking', weight: 3 },
      { term: 'wework', weight: 3 },
      { term: 'awfis', weight: 3 }
    ],
    defaultGstRate: 18,
    gstEligible: true
  },
  {
    category: 'Healthcare',
    keywords: [
      { term: 'apollo', weight: 3 },
      { term: 'pharmacy', weight: 3 },
      { term: 'diagnostics', weight: 3 },
      { term: 'hospital', weight: 3 },
      { term: 'clinic', weight: 2.5 },
      { term: 'health', weight: 2 },
      { term: 'medical', weight: 2.5 }
    ],
    defaultGstRate: 0,
    gstEligible: false
  },
  {
    category: 'Subscriptions',
    keywords: [
      { term: 'spotify', weight: 3 },
      { term: 'netflix', weight: 3 },
      { term: 'adobe', weight: 2.5 },
      { term: 'zoom', weight: 2.5 },
      { term: 'slack', weight: 2.5 },
      { term: 'subscription', weight: 2.5 },
      { term: 'renewal', weight: 2 }
    ],
    defaultGstRate: 18,
    gstEligible: true
  },
  {
    category: 'Taxes & GST',
    keywords: [
      { term: 'gst', weight: 3 },
      { term: 'challan', weight: 3 },
      { term: 'tds', weight: 3 },
      { term: 'income tax', weight: 3 },
      { term: 'advance tax', weight: 3 },
      { term: 'professional tax', weight: 3 }
    ],
    defaultGstRate: 0,
    gstEligible: false
  }
];

export interface ClassificationResult {
  category: Category;
  confidence: number;
  suggestedGstEligible: boolean;
  suggestedGstRate: number;
}

export function classifyTransaction(
  text: string,
  type: TransactionType,
  hint?: string
): ClassificationResult {
  if (hint) {
    const normalizedHint = hint.trim().toLowerCase();
    const matched = ALL_CATEGORIES.find((c) => c.toLowerCase() === normalizedHint);
    if (matched) {
      const rule = RULES.find((r) => r.category === matched);
      return {
        category: matched,
        confidence: 0.99,
        suggestedGstEligible: rule?.gstEligible ?? false,
        suggestedGstRate: rule?.defaultGstRate ?? 0
      };
    }
  }

  const lower = text.toLowerCase();
  if (type === 'income') {
    const hasSalary = lower.includes('salary') || lower.includes('payroll');
    return {
      category: hasSalary ? 'Salary' : 'Revenue',
      confidence: 0.88,
      suggestedGstEligible: !hasSalary,
      suggestedGstRate: hasSalary ? 0 : 18
    };
  }

  let bestRule: Rule | null = null;
  let bestScore = 0;

  for (const rule of RULES) {
    if (rule.category === 'Revenue') continue;
    let score = 0;
    for (const kw of rule.keywords) {
      if (lower.includes(kw.term)) {
        score += kw.weight;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestRule = rule;
    }
  }

  if (!bestRule || bestScore === 0) {
    return {
      category: 'Other',
      confidence: 0.35,
      suggestedGstEligible: false,
      suggestedGstRate: 0
    };
  }

  const confidence = Math.min(0.97, 0.52 + bestScore * 0.14);
  return {
    category: bestRule.category,
    confidence: Number(confidence.toFixed(2)),
    suggestedGstEligible: bestRule.gstEligible,
    suggestedGstRate: bestRule.defaultGstRate
  };
}
