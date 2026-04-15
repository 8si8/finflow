import type { Transaction, Account, SavingsGoal } from '@/types'
import { generateId, hashTransaction } from '@/lib/utils'
import { format, subMonths, addDays } from 'date-fns'

function rnd(min: number, max: number, dp = 2) {
  return parseFloat((Math.random() * (max - min) + min).toFixed(dp))
}
function pick<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)] }
function dateStr(d: Date) { return format(d, 'yyyy-MM-dd') }

const MERCHANTS = {
  food: ['Tesco','Sainsbury\'s','Waitrose','ALDI','Ocado','Deliveroo','Uber Eats','Pret A Manger','Nando\'s','Wagamama','Greggs','Costa Coffee','Starbucks','Pizza Express','Honest Burger'],
  transport: ['TfL Oyster','Trainline','Shell Fuel','BP Petrol','Uber','Lime Scooter','National Rail'],
  shopping: ['Amazon','ASOS','Zara','H&M','IKEA','Apple Store','John Lewis','Boots','Superdrug'],
  subscriptions: ['Netflix','Spotify','Disney+','Amazon Prime','Apple One','Sky TV','BT Broadband','Gym Membership','Adobe Creative','GitHub Pro'],
  health: ['PureGym','NHS Pharmacy','Boots Pharmacy','Dental Practice','Specsavers'],
  entertainment: ['Odeon Cinema','Vue Cinemas','Steam','PlayStation Store','Ticketmaster'],
  finance: ['Bank Fee','ATM Withdrawal'],
  income: ['EMPLOYER PAYROLL','Freelance Invoice','Bank Interest'],
  housing: ['Landlord Rent','British Gas','Thames Water','Council Tax','Octopus Energy'],
}

function genTransaction(date: Date, merchant: string, amount: number, category: string, type: 'debit'|'credit', accountId: string, accountName: string): Transaction {
  const desc = type === 'credit' ? `${merchant} CREDIT` : merchant.toUpperCase()
  const hash = hashTransaction(dateStr(date), desc, amount)
  return {
    id: generateId(),
    date: dateStr(date),
    description: desc,
    merchant,
    amount,
    type,
    category,
    accountId,
    accountName,
    source: 'demo_data',
    excluded: category === 'transfer',
    isRecurring: ['subscriptions','housing'].includes(category),
    tags: [],
    rawDescription: desc,
    hash,
  }
}

export function generateDemoData(): { transactions: Transaction[], accounts: Account[], goals: SavingsGoal[] } {
  const accounts: Account[] = [
    { id: 'acc_current', name: 'Current Account', type: 'checking', institution: 'Barclays', currency: 'GBP', color: '#4d9fff' },
    { id: 'acc_visa',    name: 'Visa Credit Card', type: 'credit_card', institution: 'Chase', currency: 'GBP', color: '#ffa940' },
  ]

  const transactions: Transaction[] = []
  const today = new Date()

  for (let m = 0; m < 6; m++) {
    const monthStart = subMonths(today, m)
    const month = monthStart.getMonth()
    const year = monthStart.getFullYear()

    // Salary - 25th of month
    const salaryDate = new Date(year, month, 25)
    transactions.push(genTransaction(salaryDate, 'EMPLOYER PAYROLL', rnd(3800,4200), 'income', 'credit', 'acc_current', 'Current Account'))

    // Occasional freelance
    if (Math.random() > 0.6) {
      transactions.push(genTransaction(addDays(salaryDate, 3), 'Freelance Invoice', rnd(400,1200), 'income', 'credit', 'acc_current', 'Current Account'))
    }

    // Rent - 1st
    transactions.push(genTransaction(new Date(year, month, 1), 'Landlord Rent', 1450, 'housing', 'debit', 'acc_current', 'Current Account'))
    // Utilities
    transactions.push(genTransaction(new Date(year, month, 3), 'Octopus Energy', rnd(85,130), 'housing', 'debit', 'acc_current', 'Current Account'))
    transactions.push(genTransaction(new Date(year, month, 5), 'Thames Water', 42, 'housing', 'debit', 'acc_current', 'Current Account'))
    transactions.push(genTransaction(new Date(year, month, 6), 'Council Tax', 180, 'housing', 'debit', 'acc_current', 'Current Account'))
    transactions.push(genTransaction(new Date(year, month, 7), 'BT Broadband', 45, 'housing', 'debit', 'acc_current', 'Current Account'))

    // Subscriptions
    transactions.push(genTransaction(new Date(year, month, 2), 'Netflix', 17.99, 'subscriptions', 'debit', 'acc_visa', 'Visa Credit Card'))
    transactions.push(genTransaction(new Date(year, month, 4), 'Spotify', 10.99, 'subscriptions', 'debit', 'acc_visa', 'Visa Credit Card'))
    transactions.push(genTransaction(new Date(year, month, 8), 'Disney+', 7.99, 'subscriptions', 'debit', 'acc_visa', 'Visa Credit Card'))
    transactions.push(genTransaction(new Date(year, month, 10), 'Amazon Prime', 8.99, 'subscriptions', 'debit', 'acc_visa', 'Visa Credit Card'))
    transactions.push(genTransaction(new Date(year, month, 12), 'Adobe Creative', 54.99, 'subscriptions', 'debit', 'acc_visa', 'Visa Credit Card'))
    transactions.push(genTransaction(new Date(year, month, 15), 'PureGym', 24.99, 'health', 'debit', 'acc_current', 'Current Account'))
    transactions.push(genTransaction(new Date(year, month, 1), 'GitHub Pro', 3.99, 'subscriptions', 'debit', 'acc_visa', 'Visa Credit Card'))

    // Groceries (weekly ish)
    for (let w = 0; w < 4; w++) {
      const d = new Date(year, month, 1 + w * 7 + Math.floor(Math.random()*3))
      const merchant = pick(['Tesco','Sainsbury\'s','Waitrose','ALDI','Ocado'])
      transactions.push(genTransaction(d, merchant, rnd(45,130), 'food', 'debit', pick(['acc_current','acc_visa']), d.getDate()%2===0?'Current Account':'Visa Credit Card'))
    }

    // Coffee (several per week)
    for (let c = 0; c < rnd(6,14,0); c++) {
      const d = addDays(new Date(year, month, 1), Math.floor(Math.random()*28))
      transactions.push(genTransaction(d, pick(['Costa Coffee','Starbucks','Pret A Manger','Greggs']), rnd(3.5,8.5), 'food', 'debit', 'acc_visa', 'Visa Credit Card'))
    }

    // Restaurants
    for (let r = 0; r < rnd(2,5,0); r++) {
      const d = addDays(new Date(year, month, 1), Math.floor(Math.random()*28))
      transactions.push(genTransaction(d, pick(['Nando\'s','Wagamama','Pizza Express','Honest Burger','Dishoom']), rnd(25,75), 'food', 'debit', 'acc_visa', 'Visa Credit Card'))
    }

    // Deliveroo
    for (let del = 0; del < rnd(2,6,0); del++) {
      const d = addDays(new Date(year, month, 1), Math.floor(Math.random()*28))
      transactions.push(genTransaction(d, pick(['Deliveroo','Uber Eats','Just Eat']), rnd(18,45), 'food', 'debit', 'acc_visa', 'Visa Credit Card'))
    }

    // Transport
    for (let t = 0; t < rnd(8,20,0); t++) {
      const d = addDays(new Date(year, month, 1), Math.floor(Math.random()*28))
      transactions.push(genTransaction(d, pick(['TfL Oyster','Uber','Lime Scooter']), rnd(2,25), 'transport', 'debit', 'acc_current', 'Current Account'))
    }
    if (Math.random() > 0.5) {
      const d = addDays(new Date(year, month, 1), Math.floor(Math.random()*28))
      transactions.push(genTransaction(d, 'Trainline', rnd(35,120), 'transport', 'debit', 'acc_current', 'Current Account'))
    }

    // Shopping
    for (let s = 0; s < rnd(1,4,0); s++) {
      const d = addDays(new Date(year, month, 1), Math.floor(Math.random()*28))
      transactions.push(genTransaction(d, pick(MERCHANTS.shopping), rnd(20,200), 'shopping', 'debit', pick(['acc_current','acc_visa']), 'Visa Credit Card'))
    }

    // Entertainment
    if (Math.random() > 0.4) {
      const d = addDays(new Date(year, month, 1), Math.floor(Math.random()*28))
      transactions.push(genTransaction(d, pick(['Odeon Cinema','Steam','PlayStation Store','Ticketmaster']), rnd(12,80), 'entertainment', 'debit', 'acc_visa', 'Visa Credit Card'))
    }

    // Visa card payment (transfer)
    transactions.push(genTransaction(new Date(year, month, 22), 'VISA CARD PAYMENT', rnd(300,700), 'transfer', 'debit', 'acc_current', 'Current Account'))
    transactions.push(genTransaction(new Date(year, month, 22), 'VISA CARD PAYMENT', rnd(300,700), 'transfer', 'credit', 'acc_visa', 'Visa Credit Card'))
  }

  const goals: SavingsGoal[] = [
    {
      id: 'goal_house',
      name: 'House Deposit',
      targetAmount: 40000,
      currentAmount: 14500,
      targetDate: format(addDays(today, 730), 'yyyy-MM-dd'),
      monthlyContribution: 800,
      icon: '🏠',
      color: '#4d9fff',
      status: 'on_track',
      notes: 'Saving for a 10% deposit on a £400k property',
      createdAt: format(subMonths(today, 8), 'yyyy-MM-dd'),
    },
    {
      id: 'goal_holiday',
      name: 'Japan Holiday',
      targetAmount: 4500,
      currentAmount: 2100,
      targetDate: format(addDays(today, 180), 'yyyy-MM-dd'),
      monthlyContribution: 400,
      icon: '✈️',
      color: '#ffa940',
      status: 'on_track',
      notes: '3 weeks in Japan',
      createdAt: format(subMonths(today, 5), 'yyyy-MM-dd'),
    },
    {
      id: 'goal_emergency',
      name: 'Emergency Fund',
      targetAmount: 12000,
      currentAmount: 8700,
      targetDate: format(addDays(today, 240), 'yyyy-MM-dd'),
      monthlyContribution: 350,
      icon: '🏥',
      color: '#00e5a0',
      status: 'ahead',
      notes: '3 months expenses buffer',
      createdAt: format(subMonths(today, 12), 'yyyy-MM-dd'),
    },
  ]

  return { transactions, accounts, goals }
}
