import type { Category, CategorizationRule, Account } from '@/types'

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'housing',       name: 'Housing',        icon: '🏠', color: '#4d9fff', subcategories: ['Rent','Mortgage','Insurance','Repairs','Utilities'], isSystem: true },
  { id: 'food',          name: 'Food & Dining',  icon: '🍔', color: '#ffa940', subcategories: ['Groceries','Restaurants','Coffee','Takeaway','Bars'], isSystem: true },
  { id: 'transport',     name: 'Transport',       icon: '🚗', color: '#a855f7', subcategories: ['Fuel','Public Transport','Parking','Car Insurance','Rideshare','Car Maintenance'], isSystem: true },
  { id: 'shopping',      name: 'Shopping',        icon: '🛍️', color: '#ff4d6a', subcategories: ['Clothing','Electronics','Home','Gifts','Books','Sports'], isSystem: true },
  { id: 'health',        name: 'Health',          icon: '💊', color: '#00e5a0', subcategories: ['Doctor','Pharmacy','Gym','Mental Health','Dental','Vision'], isSystem: true },
  { id: 'entertainment', name: 'Entertainment',   icon: '🎬', color: '#ff7a50', subcategories: ['Streaming','Cinema','Games','Music','Events','Hobbies'], isSystem: true },
  { id: 'subscriptions', name: 'Subscriptions',   icon: '📱', color: '#60a5fa', subcategories: ['Software','News','Memberships','Cloud Storage'], isSystem: true },
  { id: 'travel',        name: 'Travel',          icon: '✈️', color: '#34d399', subcategories: ['Flights','Hotels','Car Rental','Activities','Travel Insurance'], isSystem: true },
  { id: 'finance',       name: 'Finance',         icon: '💳', color: '#818cf8', subcategories: ['Bank Fees','Interest','Insurance','Investments','ATM'], isSystem: true },
  { id: 'income',        name: 'Income',          icon: '💰', color: '#00e5a0', subcategories: ['Salary','Freelance','Dividends','Refunds','Benefits','Gifts Received'], isSystem: true },
  { id: 'savings',       name: 'Savings',         icon: '🏦', color: '#00b87e', subcategories: ['Emergency Fund','Investments','Pension','Goal Transfer'], isSystem: true },
  { id: 'transfer',      name: 'Transfer',        icon: '↔️', color: '#6b7280', subcategories: ['Internal Transfer','Between Accounts'], isSystem: true },
  { id: 'other',         name: 'Other',           icon: '📦', color: '#94a3b8', subcategories: ['Miscellaneous','Unknown'], isSystem: true },
]

export const DEFAULT_RULES: CategorizationRule[] = [
  // Income
  { id: 'r_salary',     pattern: 'salary|payroll|wages|direct deposit|bacs credit|employer',     categoryId: 'income',        subcategory: 'Salary',           priority: 100, isExclude: false },
  { id: 'r_freelance',  pattern: 'invoice|freelance|consulting|contractor',                       categoryId: 'income',        subcategory: 'Freelance',        priority: 95  },
  { id: 'r_refund',     pattern: 'refund|cashback|reimbursement|reversal',                        categoryId: 'income',        subcategory: 'Refunds',          priority: 90  },
  // Transfers
  { id: 'r_transfer',   pattern: 'transfer|trf|internal|between accounts',                        categoryId: 'transfer',      subcategory: 'Internal Transfer', priority: 85, isExclude: true },
  { id: 'r_savings_t',  pattern: 'savings pot|savings account|marcus|chase saver|premium bonds',  categoryId: 'savings',       subcategory: 'Goal Transfer',    priority: 84, isExclude: true },
  // Housing
  { id: 'r_rent',       pattern: 'rent|landlord|letting agent|estate agent',                      categoryId: 'housing',       subcategory: 'Rent',             priority: 80  },
  { id: 'r_mortgage',   pattern: 'mortgage|halifax|nationwide|lloyds mortgage|barclays mortgage', categoryId: 'housing',       subcategory: 'Mortgage',         priority: 80  },
  { id: 'r_utilities',  pattern: 'electricity|gas|water|energy|british gas|eon|octopus|edf|severn trent|thames water|united utilities', categoryId: 'housing', subcategory: 'Utilities', priority: 75 },
  { id: 'r_council',    pattern: 'council tax|council rate',                                      categoryId: 'housing',       subcategory: 'Utilities',        priority: 75  },
  { id: 'r_broadband',  pattern: 'broadband|internet|virgin media|bt internet|sky broadband|bt group|talktalk', categoryId: 'housing', subcategory: 'Utilities', priority: 74 },
  // Food
  { id: 'r_grocery',    pattern: 'tesco|sainsbury|asda|morrisons|waitrose|lidl|aldi|co-op|costco|whole foods|m&s food|marks.*food|ocado|amazon fresh', categoryId: 'food', subcategory: 'Groceries', priority: 70 },
  { id: 'r_restaurant', pattern: 'restaurant|bistro|brasserie|tavern|nando|wagamama|pizza|burger king|mcdonalds|kfc|subway|costa|starbucks|cafe|caffe', categoryId: 'food', subcategory: 'Restaurants', priority: 65 },
  { id: 'r_coffee',     pattern: 'coffee|pret|greggs|nero|beany|artisan',                        categoryId: 'food',          subcategory: 'Coffee',           priority: 64  },
  { id: 'r_takeaway',   pattern: 'deliveroo|uber eats|just eat|door dash|takeaway|dominos|papa johns', categoryId: 'food',   subcategory: 'Takeaway',         priority: 63  },
  // Transport
  { id: 'r_fuel',       pattern: 'bp|shell|texaco|esso|fuel|petrol|diesel|total garage',          categoryId: 'transport',     subcategory: 'Fuel',             priority: 70  },
  { id: 'r_tfl',        pattern: 'tfl|transport for london|oyster|tube|london underground',       categoryId: 'transport',     subcategory: 'Public Transport', priority: 70  },
  { id: 'r_train',      pattern: 'trainline|national rail|great western|avanti|lner|tpe|southern rail|southeastern|crosscountry', categoryId: 'transport', subcategory: 'Public Transport', priority: 69 },
  { id: 'r_rideshare',  pattern: 'uber|lyft|bolt|addison lee|taxi|cab',                          categoryId: 'transport',     subcategory: 'Rideshare',        priority: 68  },
  { id: 'r_parking',    pattern: 'parking|car park|ncp|q-park|ringgo',                           categoryId: 'transport',     subcategory: 'Parking',          priority: 67  },
  { id: 'r_carinsure',  pattern: 'car insurance|auto insurance|direct line|admiral|aviva auto|confused',  categoryId: 'transport', subcategory: 'Car Insurance', priority: 66 },
  // Entertainment / Subscriptions
  { id: 'r_netflix',    pattern: 'netflix',                                                       categoryId: 'subscriptions', subcategory: 'Streaming',        priority: 80  },
  { id: 'r_spotify',    pattern: 'spotify',                                                       categoryId: 'subscriptions', subcategory: 'Music',            priority: 80  },
  { id: 'r_disney',     pattern: 'disney\\+|disneyplus|disney plus',                             categoryId: 'subscriptions', subcategory: 'Streaming',        priority: 80  },
  { id: 'r_prime',      pattern: 'amazon prime|prime video',                                      categoryId: 'subscriptions', subcategory: 'Streaming',        priority: 80  },
  { id: 'r_apple',      pattern: 'apple.com/bill|itunes|apple tv|apple one|apple music',          categoryId: 'subscriptions', subcategory: 'Streaming',        priority: 79  },
  { id: 'r_gym',        pattern: 'gym|leisure centre|fitness|puregym|david lloyd|nuffield|virgin active|anytime fitness|total fitness', categoryId: 'health', subcategory: 'Gym', priority: 75 },
  { id: 'r_gaming',     pattern: 'steam|playstation|xbox|nintendo|epic games|gaming',             categoryId: 'entertainment', subcategory: 'Games',            priority: 70  },
  { id: 'r_cinema',     pattern: 'odeon|vue|cineworld|picturehouse|cinema|imax',                  categoryId: 'entertainment', subcategory: 'Cinema',           priority: 70  },
  // Shopping
  { id: 'r_amazon',     pattern: 'amazon(?!.*prime)',                                             categoryId: 'shopping',      subcategory: 'Home',             priority: 60  },
  { id: 'r_ebay',       pattern: 'ebay',                                                          categoryId: 'shopping',      subcategory: 'Home',             priority: 60  },
  { id: 'r_clothing',   pattern: 'zara|h&m|primark|next|marks.*spencer|m&s clothing|asos|topshop|gap|uniqlo|nike|adidas', categoryId: 'shopping', subcategory: 'Clothing', priority: 60 },
  // Health
  { id: 'r_pharmacy',   pattern: 'pharmacy|chemist|boots|superdrug|lloyds pharmacy',              categoryId: 'health',        subcategory: 'Pharmacy',         priority: 70  },
  { id: 'r_doctor',     pattern: 'nhs|gp surgery|hospital|clinic|doctor|dentist|optician',       categoryId: 'health',        subcategory: 'Doctor',           priority: 70  },
  // Finance
  { id: 'r_bankfee',    pattern: 'monthly fee|account fee|bank charge|overdraft|service charge',  categoryId: 'finance',       subcategory: 'Bank Fees',        priority: 75  },
  { id: 'r_atm',        pattern: 'atm|cash machine|cashpoint|withdrawal',                         categoryId: 'finance',       subcategory: 'ATM',              priority: 74  },
  // Travel
  { id: 'r_flights',    pattern: 'british airways|easyjet|ryanair|virgin atlantic|emirates|flights|airbnb|booking.com|expedia|hotels.com|trivago', categoryId: 'travel', subcategory: 'Flights', priority: 70 },
]

export const DEFAULT_ACCOUNTS: Account[] = [
  { id: 'acc_default', name: 'Default Account', type: 'checking', currency: 'GBP', color: '#4d9fff' },
]

export const ACCOUNT_COLORS = [
  '#4d9fff','#00e5a0','#ffa940','#ff4d6a','#a855f7','#60a5fa','#34d399','#fb923c','#f472b6','#818cf8',
]

export const CURRENCY_OPTIONS = [
  { code: 'GBP', symbol: '£', name: 'British Pound' },
  { code: 'USD', symbol: '$', name: 'US Dollar' },
  { code: 'EUR', symbol: '€', name: 'Euro' },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar' },
  { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar' },
  { code: 'CHF', symbol: 'CHF', name: 'Swiss Franc' },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen' },
  { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar' },
  { code: 'NZD', symbol: 'NZ$', name: 'New Zealand Dollar' },
]

export const GOAL_ICONS = ['🏠','🚗','✈️','🎓','💍','👶','🏖️','💻','🎸','⛵','🏋️','🌍','🏥','📚','🎯','💎']
export const GOAL_COLORS = ['#4d9fff','#00e5a0','#ffa940','#ff4d6a','#a855f7','#60a5fa','#f472b6','#34d399']
