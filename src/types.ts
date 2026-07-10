export interface UserProfile {
  name: string;
  email: string;
  age: number;
  gender: 'male' | 'female' | 'other';
  height: number; // in cm
  weight: number; // in kg
  activityLevel: 'sedentary' | 'lightly_active' | 'moderately_active' | 'very_active';
  goal: 'lose_weight' | 'gain_weight' | 'maintain_weight';
  dailyCalorieTarget: number;
  dailyProteinTarget: number; // in g
  dailyCarbTarget: number; // in g
  dailyFatTarget: number; // in g
  dailyWaterTarget: number; // in ml
}

export interface Member {
  id: string;
  name: string;
  email: string;
}

export interface ExpenseSplit {
  memberId: string;
  amount: number;
  percentage?: number;
}

export interface Expense {
  id: string;
  amount: number;
  description: string;
  date: string;
  time: string;
  payerId: string;
  splitType: 'equal' | 'custom' | 'percentage';
  splits: ExpenseSplit[];
  category: string;
  groupName: string;
}

export interface Group {
  id: string;
  name: string;
  inviteCode: string;
  members: Member[];
  expenses: Expense[];
}

export interface BudgetCategory {
  id: string;
  name: string;
  allocated: number;
  spent: number;
}

export interface BudgetConfig {
  monthlyAllowance: number;
  fixedSavingsGoal: number;
  fixedExpenses: number;
  categories: BudgetCategory[];
}

export interface Transaction {
  id: string;
  amount: number;
  description: string;
  date: string;
  time: string;
  category: string;
  groupName?: string;
  type: 'income' | 'expense';
}

export interface FoodLog {
  id: string;
  mealName: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  date: string;
  rating: 'A' | 'B' | 'C' | 'D' | 'F';
  notes?: string;
}

export interface MessMenuItem {
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
}

export interface MessMenu {
  day: string;
  items: MessMenuItem[];
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
}

export interface SystemNotification {
  id: string;
  title: string;
  message: string;
  date: string;
  type: 'payment' | 'budget' | 'health' | 'summary';
  read: boolean;
}
