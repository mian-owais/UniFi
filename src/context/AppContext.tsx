import React, { createContext, useContext, useState, useEffect } from 'react';
import type { 
  UserProfile, 
  Group, 
  Expense, 
  Transaction, 
  FoodLog, 
  SystemNotification, 
  ChatMessage, 
  BudgetConfig
} from '../types';

interface AppContextType {
  user: UserProfile | null;
  groups: Group[];
  transactions: Transaction[];
  foodLogs: FoodLog[];
  notifications: SystemNotification[];
  nutritionChat: ChatMessage[];
  financialChat: ChatMessage[];
  budgetConfig: BudgetConfig;
  theme: 'dark' | 'light';
  geminiApiKey: string;
  
  // Auth Functions
  signIn: (email: string, name?: string) => Promise<boolean>;
  signUp: (email: string, name: string) => Promise<boolean>;
  signOut: () => void;
  
  // Group Functions
  createGroup: (name: string, members: string[]) => void;
  joinGroupWithCode: (code: string) => Promise<boolean>;
  addExpenseToGroup: (groupId: string, expense: Omit<Expense, 'id' | 'date' | 'time'>) => void;
  settleMemberDebt: (groupId: string, debtorId: string, creditorId: string, amount: number) => void;
  sendReminder: (debtorName: string, creditorName: string, amount: number) => void;
  
  // Budget & Expense Functions
  addPersonalTransaction: (transaction: Omit<Transaction, 'id' | 'date' | 'time'>) => void;
  updateBudgetConfig: (config: Partial<BudgetConfig>) => void;
  triggerAdaptiveBudget: (overspentAmount: number, categoryName: string) => void;
  
  // Nutrition Functions
  updateUserProfile: (profile: Partial<UserProfile>) => void;
  addMealLog: (mealName: string, calories: number, protein: number, carbs: number, fats: number, notes?: string) => void;
  deleteMealLog: (id: string) => void;
  
  // Notifications
  addNotification: (title: string, message: string, type: SystemNotification['type']) => void;
  markNotificationAsRead: (id: string) => void;
  clearAllNotifications: () => void;
  
  // Chat Functions
  addChatMsg: (chatType: 'nutrition' | 'financial', sender: 'user' | 'ai', text: string) => void;
  clearChatHistory: (chatType: 'nutrition' | 'financial') => void;
  
  // Settings & Utilities
  toggleTheme: () => void;
  setApiKey: (key: string) => void;
  resetDataToDemo: () => void;
  getSimplifiedDebts: (groupId: string) => { debtorId: string; debtorName: string; creditorId: string; creditorName: string; amount: number }[];
}

const AppContext = createContext<AppContextType | undefined>(undefined);

// Core Heuristic Macro Calculator
export const calculateTargets = (
  gender: string,
  age: number,
  height: number,
  weight: number,
  activity: string,
  goal: string
) => {
  // BMR (Mifflin-St Jeor)
  let bmr = 0;
  if (gender === 'male') {
    bmr = 10 * weight + 6.25 * height - 5 * age + 5;
  } else {
    bmr = 10 * weight + 6.25 * height - 5 * age - 161;
  }

  // TDEE Multipliers
  let multiplier = 1.2;
  if (activity === 'lightly_active') multiplier = 1.375;
  if (activity === 'moderately_active') multiplier = 1.55;
  if (activity === 'very_active') multiplier = 1.725;

  let tdee = Math.round(bmr * multiplier);

  // Goal adjustment
  let calorieTarget = tdee;
  if (goal === 'lose_weight') {
    calorieTarget = Math.round(tdee - 500); // 500 kcal deficit
  } else if (goal === 'gain_weight') {
    calorieTarget = Math.round(tdee + 400); // surplus
  }

  // Macro Splitting
  // Protein: 2.0g per kg for gain, 1.8g for maintain, 2.2g for lose (helps satiety)
  let proteinTarget = Math.round(weight * (goal === 'lose_weight' ? 2.2 : goal === 'gain_weight' ? 2.0 : 1.8));
  // Fats: 25% of total calories
  let fatTarget = Math.round((calorieTarget * 0.25) / 9);
  // Carbs: Remaining calories
  let carbTarget = Math.round((calorieTarget - (proteinTarget * 4 + fatTarget * 9)) / 4);
  // Water: 35ml per kg of bodyweight + exercise adjustments
  let waterTarget = Math.round(weight * 35 + (activity !== 'sedentary' ? 500 : 0));

  return {
    dailyCalorieTarget: calorieTarget,
    dailyProteinTarget: proteinTarget,
    dailyCarbTarget: carbTarget,
    dailyFatTarget: fatTarget,
    dailyWaterTarget: waterTarget
  };
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [groups, setGroups] = useState<Group[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [foodLogs, setFoodLogs] = useState<FoodLog[]>([]);
  const [notifications, setNotifications] = useState<SystemNotification[]>([]);
  const [nutritionChat, setNutritionChat] = useState<ChatMessage[]>([]);
  const [financialChat, setFinancialChat] = useState<ChatMessage[]>([]);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [geminiApiKey, setGeminiApiKey] = useState<string>('');
  
  const [budgetConfig, setBudgetConfig] = useState<BudgetConfig>({
    monthlyAllowance: 25000,
    fixedSavingsGoal: 5000,
    fixedExpenses: 7500,
    categories: [
      { id: '1', name: 'Mess', allocated: 6000, spent: 0 },
      { id: '2', name: 'Cafeteria', allocated: 3000, spent: 0 },
      { id: '3', name: 'Fast food', allocated: 4000, spent: 0 },
      { id: '4', name: 'Transport', allocated: 2500, spent: 0 },
      { id: '5', name: 'Shopping', allocated: 3000, spent: 0 },
      { id: '6', name: 'Entertainment', allocated: 1500, spent: 0 },
      { id: '7', name: 'Miscellaneous', allocated: 1000, spent: 0 }
    ]
  });

  // Sync variables on startup
  useEffect(() => {
    const savedUser = localStorage.getItem('unifi_user');
    const savedGroups = localStorage.getItem('unifi_groups');
    const savedTransactions = localStorage.getItem('unifi_transactions');
    const savedFoodLogs = localStorage.getItem('unifi_food_logs');
    const savedNotifications = localStorage.getItem('unifi_notifications');
    const savedNutriChat = localStorage.getItem('unifi_nutri_chat');
    const savedFinChat = localStorage.getItem('unifi_fin_chat');
    const savedBudget = localStorage.getItem('unifi_budget');
    const savedTheme = localStorage.getItem('unifi_theme');
    const savedApiKey = localStorage.getItem('unifi_api_key');

    if (savedUser) setUser(JSON.parse(savedUser));
    if (savedGroups) setGroups(JSON.parse(savedGroups));
    if (savedTransactions) setTransactions(JSON.parse(savedTransactions));
    if (savedFoodLogs) setFoodLogs(JSON.parse(savedFoodLogs));
    if (savedNotifications) setNotifications(JSON.parse(savedNotifications));
    if (savedNutriChat) setNutritionChat(JSON.parse(savedNutriChat));
    if (savedFinChat) setFinancialChat(JSON.parse(savedFinChat));
    if (savedBudget) setBudgetConfig(JSON.parse(savedBudget));
    if (savedTheme) {
      setTheme(savedTheme as 'dark' | 'light');
      document.body.className = savedTheme === 'light' ? 'light-theme' : '';
    } else {
      document.body.className = ''; // Default dark theme
    }
    if (savedApiKey) setGeminiApiKey(savedApiKey);
  }, []);

  // Save changes helper
  const saveItem = (key: string, value: any) => {
    localStorage.setItem(key, JSON.stringify(value));
  };

  // Auth Functions
  const signIn = async (email: string, name?: string): Promise<boolean> => {
    const defaultProfile: UserProfile = {
      name: name || email.split('@')[0],
      email: email,
      age: 21,
      gender: 'male',
      height: 175,
      weight: 70,
      activityLevel: 'moderately_active',
      goal: 'lose_weight',
      ...calculateTargets('male', 21, 175, 70, 'moderately_active', 'lose_weight')
    };
    
    setUser(defaultProfile);
    saveItem('unifi_user', defaultProfile);
    
    // Seed initial demo data for new login if local storage empty
    if (!localStorage.getItem('unifi_groups') || JSON.parse(localStorage.getItem('unifi_groups') || '[]').length === 0) {
      loadSeedData(defaultProfile.name);
    }
    
    addNotification(
      'Welcome to UniFi!', 
      `Glad to have you back, ${defaultProfile.name}. Let's crash your targets today!`, 
      'summary'
    );
    return true;
  };

  const signUp = async (email: string, name: string): Promise<boolean> => {
    return signIn(email, name);
  };

  const signOut = () => {
    setUser(null);
    localStorage.removeItem('unifi_user');
    // Keep local storage items or clear? Usually keep, or wipe session variables
  };

  // Notifications
  const addNotification = (title: string, message: string, type: SystemNotification['type']) => {
    const newNotif: SystemNotification = {
      id: Math.random().toString(36).substr(2, 9),
      title,
      message,
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      type,
      read: false
    };
    setNotifications(prev => {
      const updated = [newNotif, ...prev];
      saveItem('unifi_notifications', updated);
      return updated;
    });
  };

  const markNotificationAsRead = (id: string) => {
    setNotifications(prev => {
      const updated = prev.map(n => n.id === id ? { ...n, read: true } : n);
      saveItem('unifi_notifications', updated);
      return updated;
    });
  };

  const clearAllNotifications = () => {
    setNotifications([]);
    saveItem('unifi_notifications', []);
  };

  // Groups and Expenses Splitting
  const createGroup = (name: string, memberNames: string[]) => {
    const inviteCode = 'UF-' + Math.random().toString(36).substr(2, 4).toUpperCase();
    const newGroup: Group = {
      id: Math.random().toString(36).substr(2, 9),
      name,
      inviteCode,
      members: [
        { id: 'me', name: user?.name || 'Ahmad', email: user?.email || 'ahmad@unifi.pk' },
        ...memberNames.map((mName, idx) => ({
          id: `m-${idx}-${Math.random().toString(36).substr(2, 4)}`,
          name: mName,
          email: `${mName.toLowerCase().replace(' ', '')}@unifi.pk`
        }))
      ],
      expenses: []
    };
    setGroups(prev => {
      const updated = [...prev, newGroup];
      saveItem('unifi_groups', updated);
      return updated;
    });

    const globalReg = JSON.parse(localStorage.getItem('unifi_global_registry') || '[]');
    globalReg.push(newGroup);
    localStorage.setItem('unifi_global_registry', JSON.stringify(globalReg));

    addNotification('Group Created', `New sharing group "${name}" initialized with invite code ${inviteCode}. Ready to split bills!`, 'payment');
  };

  const joinGroupWithCode = async (code: string): Promise<boolean> => {
    const cleanCode = code.trim().toUpperCase();
    const globalReg: Group[] = JSON.parse(localStorage.getItem('unifi_global_registry') || '[]');
    
    const targetGroup = globalReg.find(g => g.inviteCode === cleanCode);
    if (!targetGroup) return false;

    const alreadyMember = targetGroup.members.some(m => m.id === 'me' || m.email === user?.email);
    let updatedGroup = { ...targetGroup };
    
    if (!alreadyMember && user) {
      const newMember = {
        id: 'me',
        name: user.name,
        email: user.email
      };
      
      const matchIndex = updatedGroup.members.findIndex(
        m => m.name.toLowerCase() === user.name.toLowerCase() || m.email.toLowerCase() === user.email.toLowerCase()
      );
      
      if (matchIndex !== -1) {
        updatedGroup.members[matchIndex] = {
          ...updatedGroup.members[matchIndex],
          id: 'me',
          email: user.email
        };
      } else {
        updatedGroup.members.push(newMember);
      }

      const updatedReg = globalReg.map(g => g.id === targetGroup.id ? updatedGroup : g);
      localStorage.setItem('unifi_global_registry', JSON.stringify(updatedReg));
    }

    setGroups(prev => {
      if (prev.some(g => g.id === targetGroup.id)) return prev;
      const updated = [...prev, updatedGroup];
      saveItem('unifi_groups', updated);
      return updated;
    });

    addNotification('Joined Group', `You have successfully joined "${targetGroup.name}" using invite code.`, 'payment');
    return true;
  };

  const addExpenseToGroup = (groupId: string, expenseData: Omit<Expense, 'id' | 'date' | 'time'>) => {
    const now = new Date();
    const newExpense: Expense = {
      ...expenseData,
      id: Math.random().toString(36).substr(2, 9),
      date: now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      time: now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
    };

    setGroups(prev => {
      const updated = prev.map(group => {
        if (group.id === groupId) {
          // If expense was paid by user or user owes, we add to financial transactions
          const myShareObj = newExpense.splits.find(s => s.memberId === 'me');
          const myShare = myShareObj ? myShareObj.amount : 0;
          const userIsPayer = newExpense.payerId === 'me';
          
          if (userIsPayer && myShare < newExpense.amount) {
            // User paid, friends owe. Let's record personal cash outflow but mark split
            addPersonalTransaction({
              amount: newExpense.amount,
              description: `Paid for ${newExpense.description} (Group: ${group.name})`,
              category: 'Miscellaneous',
              type: 'expense',
              groupName: group.name
            });
          } else if (!userIsPayer && myShare > 0) {
            // Friends paid, user owes.
            // Recorded as pending transaction.
            addPersonalTransaction({
              amount: myShare,
              description: `Owe for ${newExpense.description} (Group: ${group.name})`,
              category: 'Miscellaneous',
              type: 'expense',
              groupName: group.name
            });
          }

          // Trigger a notification
          const payerName = group.members.find(m => m.id === newExpense.payerId)?.name || 'Someone';
          addNotification(
            'New Group Expense',
            `${payerName} added Rs. ${newExpense.amount.toLocaleString()} for "${newExpense.description}" in ${group.name}. Your share: Rs. ${myShare.toLocaleString()}.`,
            'payment'
          );

          return {
            ...group,
            expenses: [newExpense, ...group.expenses]
          };
        }
        return group;
      });
      saveItem('unifi_groups', updated);
      return updated;
    });
  };

  const settleMemberDebt = (groupId: string, debtorId: string, creditorId: string, amount: number) => {
    const now = new Date();
    // Simulate settlement by adding a counter-expense to nullify the balance
    const settlementExpense: Expense = {
      id: Math.random().toString(36).substr(2, 9),
      amount: amount,
      description: `Settlement: Debt cleared`,
      date: now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      time: now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
      payerId: debtorId,
      splitType: 'custom',
      splits: [
        { memberId: creditorId, amount: amount }
      ],
      category: 'Settlement',
      groupName: ''
    };

    setGroups(prev => {
      const updated = prev.map(group => {
        if (group.id === groupId) {
          const debtorName = group.members.find(m => m.id === debtorId)?.name || 'Someone';
          const creditorName = group.members.find(m => m.id === creditorId)?.name || 'Someone';
          
          if (debtorId === 'me') {
            // User paid someone back
            addPersonalTransaction({
              amount: amount,
              description: `Settlement to ${creditorName}`,
              category: 'Miscellaneous',
              type: 'expense'
            });
          } else if (creditorId === 'me') {
            // Someone paid user back
            addPersonalTransaction({
              amount: amount,
              description: `Settlement from ${debtorName}`,
              category: 'Miscellaneous',
              type: 'income'
            });
          }

          addNotification(
            'Settlement Recorded',
            `${debtorName} paid Rs. ${amount.toLocaleString()} to ${creditorName} in ${group.name}.`,
            'payment'
          );

          return {
            ...group,
            expenses: [settlementExpense, ...group.expenses]
          };
        }
        return group;
      });
      saveItem('unifi_groups', updated);
      return updated;
    });
  };

  const sendReminder = (debtorName: string, creditorName: string, amount: number) => {
    addNotification(
      'Reminder Sent',
      `Payment reminder of Rs. ${amount.toLocaleString()} sent to ${debtorName} from ${creditorName}.`,
      'payment'
    );
  };

  // Splitwise Debts Simplifier Algorithm
  const getSimplifiedDebts = (groupId: string) => {
    const group = groups.find(g => g.id === groupId);
    if (!group) return [];

    const balances: { [memberId: string]: number } = {};
    group.members.forEach(m => {
      balances[m.id] = 0;
    });

    group.expenses.forEach(exp => {
      // Payer gets positive balance credit
      balances[exp.payerId] = (balances[exp.payerId] || 0) + exp.amount;
      // Splitees get negative balance debit
      exp.splits.forEach(split => {
        balances[split.memberId] = (balances[split.memberId] || 0) - split.amount;
      });
    });

    // Separate debtors and creditors
    const debtors: { id: string; name: string; amount: number }[] = [];
    const creditors: { id: string; name: string; amount: number }[] = [];

    Object.keys(balances).forEach(id => {
      const balance = balances[id];
      const member = group.members.find(m => m.id === id);
      if (!member) return;

      // Small roundoffs
      if (Math.abs(balance) < 1) return;

      if (balance < 0) {
        debtors.push({ id, name: member.name, amount: -balance });
      } else if (balance > 0) {
        creditors.push({ id, name: member.name, amount: balance });
      }
    });

    const simplifiedDebts: {
      debtorId: string;
      debtorName: string;
      creditorId: string;
      creditorName: string;
      amount: number;
    }[] = [];

    let dIdx = 0;
    let cIdx = 0;

    // Greedy matching algorithm
    while (dIdx < debtors.length && cIdx < creditors.length) {
      const debtor = debtors[dIdx];
      const creditor = creditors[cIdx];

      const minVal = Math.min(debtor.amount, creditor.amount);
      
      simplifiedDebts.push({
        debtorId: debtor.id,
        debtorName: debtor.name,
        creditorId: creditor.id,
        creditorName: creditor.name,
        amount: Math.round(minVal)
      });

      debtor.amount -= minVal;
      creditor.amount -= minVal;

      if (Math.abs(debtor.amount) < 1) dIdx++;
      if (Math.abs(creditor.amount) < 1) cIdx++;
    }

    return simplifiedDebts;
  };

  // Personal Budgeting & Transactions
  const addPersonalTransaction = (txData: Omit<Transaction, 'id' | 'date' | 'time'>) => {
    const now = new Date();
    const newTx: Transaction = {
      ...txData,
      id: Math.random().toString(36).substr(2, 9),
      date: now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      time: now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
    };

    setTransactions(prev => {
      const updated = [newTx, ...prev];
      saveItem('unifi_transactions', updated);
      return updated;
    });

    // If it's an expense, update corresponding budget category
    if (newTx.type === 'expense') {
      setBudgetConfig(prev => {
        const updatedCats = prev.categories.map(cat => {
          if (cat.name.toLowerCase() === newTx.category.toLowerCase()) {
            const newSpent = cat.spent + newTx.amount;
            
            // Send warning alert triggers
            const ratio = newSpent / cat.allocated;
            if (ratio >= 1.0) {
              addNotification(
                'Budget Blown!', 
                `Oops! You have exceeded your allocated budget of Rs. ${cat.allocated} for ${cat.name}. Adaptive Budgeting active.`, 
                'budget'
              );
              // Recalculate remaining budget structure
              setTimeout(() => triggerAdaptiveBudget(newSpent - cat.allocated, cat.name), 200);
            } else if (ratio >= 0.85) {
              addNotification(
                'Budget Warning', 
                `Heads up! You have spent ${Math.round(ratio * 100)}% of your Rs. ${cat.allocated} budget for ${cat.name}.`, 
                'budget'
              );
            }

            return { ...cat, spent: newSpent };
          }
          return cat;
        });

        const updatedConfig = { ...prev, categories: updatedCats };
        saveItem('unifi_budget', updatedConfig);
        return updatedConfig;
      });
    }
  };

  const updateBudgetConfig = (config: Partial<BudgetConfig>) => {
    setBudgetConfig(prev => {
      const updated = { ...prev, ...config };
      saveItem('unifi_budget', updated);
      return updated;
    });
    addNotification('Budget Updated', 'Your monthly pocket money settings and spending allocations have been saved.', 'budget');
  };

  const triggerAdaptiveBudget = (overspentAmount: number, categoryName: string) => {
    setBudgetConfig(prev => {
      // Find other categories that have remaining budget to absorb the blow
      const availableFunds = prev.categories
        .filter(c => c.name !== categoryName && c.allocated > c.spent)
        .reduce((sum, c) => sum + (c.allocated - c.spent), 0);

      if (availableFunds <= 0) {
        addNotification(
          'Critical Finance Alert',
          'Your entire allowance is depleted! Recommend locking down non-essential purchases.',
          'budget'
        );
        return prev;
      }

      // Deduct from remaining categories proportionally
      const updatedCats = prev.categories.map(cat => {
        if (cat.name !== categoryName && cat.allocated > cat.spent) {
          const remaining = cat.allocated - cat.spent;
          const shareOfLoss = (remaining / availableFunds) * overspentAmount;
          const newAllocated = Math.max(cat.spent, Math.round(cat.allocated - shareOfLoss));
          return { ...cat, allocated: newAllocated };
        }
        return cat;
      });

      const updatedConfig = { ...prev, categories: updatedCats };
      saveItem('unifi_budget', updatedConfig);
      
      addNotification(
        'Adaptive Budgeting Applied',
        `Adjusted budgets across other categories to absorb Rs. ${overspentAmount.toLocaleString()} overspend in "${categoryName}".`,
        'budget'
      );
      
      return updatedConfig;
    });
  };

  // Nutrition Functions
  const updateUserProfile = (profile: Partial<UserProfile>) => {
    setUser(prev => {
      if (!prev) return null;
      const combined = { ...prev, ...profile };
      // Recalculate daily targets based on new specs
      const targets = calculateTargets(
        combined.gender,
        combined.age,
        combined.height,
        combined.weight,
        combined.activityLevel,
        combined.goal
      );
      const updated = { ...combined, ...targets };
      saveItem('unifi_user', updated);
      return updated;
    });
    addNotification('Profile Saved', 'Your physiological profile and daily nutritional targets have been recalculated.', 'health');
  };

  const addMealLog = (mealName: string, calories: number, protein: number, carbs: number, fats: number, notes?: string) => {
    const today = new Date().toLocaleDateString('en-US');
    const newLog: FoodLog = {
      id: Math.random().toString(36).substr(2, 9),
      mealName,
      calories,
      protein,
      carbs,
      fats,
      date: today,
      rating: calories > 600 && protein < 20 ? 'D' : protein > 25 ? 'A' : 'B',
      notes
    };

    setFoodLogs(prev => {
      const updated = [newLog, ...prev];
      saveItem('unifi_food_logs', updated);
      return updated;
    });

    // Check targets and trigger health notifications
    const todaysLogs = [newLog, ...foodLogs.filter(f => f.date === today)];
    const totalCal = todaysLogs.reduce((sum, f) => sum + f.calories, 0);
    const targetCal = user?.dailyCalorieTarget || 2000;

    if (totalCal > targetCal) {
      addNotification(
        'Calorie Limit Exceeded',
        `You've consumed ${totalCal} kcal, exceeding your daily limit of ${targetCal} kcal.`,
        'health'
      );
    } else if (totalCal >= targetCal * 0.9) {
      addNotification(
        'Calorie Target Approaching',
        `Almost at your daily goal! Spent ${totalCal} / ${targetCal} kcal.`,
        'health'
      );
    }
  };

  const deleteMealLog = (id: string) => {
    setFoodLogs(prev => {
      const updated = prev.filter(log => log.id !== id);
      saveItem('unifi_food_logs', updated);
      return updated;
    });
  };

  // Chat Functions
  const addChatMsg = (chatType: 'nutrition' | 'financial', sender: 'user' | 'ai', text: string) => {
    const newMsg: ChatMessage = {
      id: Math.random().toString(36).substr(2, 9),
      sender,
      text,
      timestamp: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
    };

    if (chatType === 'nutrition') {
      setNutritionChat(prev => {
        const updated = [...prev, newMsg];
        saveItem('unifi_nutri_chat', updated);
        return updated;
      });
    } else {
      setFinancialChat(prev => {
        const updated = [...prev, newMsg];
        saveItem('unifi_fin_chat', updated);
        return updated;
      });
    }
  };

  const clearChatHistory = (chatType: 'nutrition' | 'financial') => {
    if (chatType === 'nutrition') {
      setNutritionChat([]);
      saveItem('unifi_nutri_chat', []);
    } else {
      setFinancialChat([]);
      saveItem('unifi_fin_chat', []);
    }
  };

  // Settings
  const toggleTheme = () => {
    setTheme(prev => {
      const nextTheme = prev === 'dark' ? 'light' : 'dark';
      document.body.className = nextTheme === 'light' ? 'light-theme' : '';
      localStorage.setItem('unifi_theme', nextTheme);
      return nextTheme;
    });
  };

  const setApiKey = (key: string) => {
    setGeminiApiKey(key);
    localStorage.setItem('unifi_api_key', key);
  };

  // Seed Data Loader
  const loadSeedData = (username: string) => {
    // 1. Seed Groups
    const seedGroups: Group[] = [
      {
        id: 'group-1',
        name: 'Hostel Room 204',
        inviteCode: 'UF-R204',
        members: [
          { id: 'me', name: username, email: 'user@unifi.pk' },
          { id: 'u-1', name: 'Usman K.', email: 'usman@unifi.pk' },
          { id: 'u-2', name: 'Ali Raza', email: 'ali@unifi.pk' },
          { id: 'u-3', name: 'Bilal Khan', email: 'bilal@unifi.pk' }
        ],
        expenses: [
          {
            id: 'exp-1',
            amount: 2000,
            description: 'Room Internet Router',
            date: 'Jul 5, 2026',
            time: '12:30 PM',
            payerId: 'u-3', // Bilal
            splitType: 'equal',
            splits: [
              { memberId: 'me', amount: 500 },
              { memberId: 'u-1', amount: 500 },
              { memberId: 'u-2', amount: 500 },
              { memberId: 'u-3', amount: 500 }
            ],
            category: 'Services',
            groupName: 'Hostel Room 204'
          },
          {
            id: 'exp-2',
            amount: 3200,
            description: 'Dinner at Savour Foods',
            date: 'Jul 7, 2026',
            time: '09:15 PM',
            payerId: 'me', // User paid
            splitType: 'custom',
            splits: [
              { memberId: 'me', amount: 800 },
              { memberId: 'u-1', amount: 1000 },
              { memberId: 'u-2', amount: 800 },
              { memberId: 'u-3', amount: 600 }
            ],
            category: 'Food',
            groupName: 'Hostel Room 204'
          }
        ]
      },
      {
        id: 'group-2',
        name: 'Uni Commute Pool',
        inviteCode: 'UF-COMM',
        members: [
          { id: 'me', name: username, email: 'user@unifi.pk' },
          { id: 'u-4', name: 'Zainab Bibi', email: 'zainab@unifi.pk' },
          { id: 'u-5', name: 'Hamza Awan', email: 'hamza@unifi.pk' }
        ],
        expenses: [
          {
            id: 'exp-3',
            amount: 1500,
            description: 'Weekly Fuel Refill',
            date: 'Jul 8, 2026',
            time: '04:00 PM',
            payerId: 'u-4', // Zainab
            splitType: 'percentage',
            splits: [
              { memberId: 'me', amount: 450, percentage: 30 },
              { memberId: 'u-4', amount: 600, percentage: 40 },
              { memberId: 'u-5', amount: 450, percentage: 30 }
            ],
            category: 'Transport',
            groupName: 'Uni Commute Pool'
          }
        ]
      }
    ];
    setGroups(seedGroups);
    saveItem('unifi_groups', seedGroups);
    localStorage.setItem('unifi_global_registry', JSON.stringify(seedGroups));

    // 2. Seed Personal Transactions
    const seedTxs: Transaction[] = [
      {
        id: 'tx-1',
        amount: 25000,
        description: 'Monthly Pocket Money (Parent Allowance)',
        date: 'Jul 1, 2026',
        time: '09:00 AM',
        category: 'Allowance',
        type: 'income'
      },
      {
        id: 'tx-2',
        amount: 8000,
        description: 'Part-Time Teaching Assistantship',
        date: 'Jul 4, 2026',
        time: '02:00 PM',
        category: 'Part-time',
        type: 'income'
      },
      {
        id: 'tx-3',
        amount: 4500,
        description: 'University Monthly Mess Payment',
        date: 'Jul 2, 2026',
        time: '10:00 AM',
        category: 'Mess',
        type: 'expense'
      },
      {
        id: 'tx-4',
        amount: 1200,
        description: 'Metro Card Recharge',
        date: 'Jul 3, 2026',
        time: '03:15 PM',
        category: 'Transport',
        type: 'expense'
      },
      {
        id: 'tx-5',
        amount: 2000,
        description: 'Gym Apparel Shopping',
        date: 'Jul 6, 2026',
        time: '06:30 PM',
        category: 'Shopping',
        type: 'expense'
      },
      {
        id: 'tx-6',
        amount: 2800,
        description: 'Weekly Cafeteria Purchases',
        date: 'Jul 8, 2026',
        time: '01:10 PM',
        category: 'Cafeteria',
        type: 'expense'
      }
    ];
    setTransactions(seedTxs);
    saveItem('unifi_transactions', seedTxs);

    // 3. Update budget spending ratios from txs
    setBudgetConfig(prev => {
      const updatedCats = prev.categories.map(c => {
        if (c.name === 'Mess') return { ...c, spent: 4500 };
        if (c.name === 'Transport') return { ...c, spent: 1200 };
        if (c.name === 'Shopping') return { ...c, spent: 2000 };
        if (c.name === 'Cafeteria') return { ...c, spent: 2800 };
        return c;
      });
      const updated = { ...prev, categories: updatedCats };
      saveItem('unifi_budget', updated);
      return updated;
    });

    // 4. Seed Diet
    const today = new Date().toLocaleDateString('en-US');
    const yesterday = new Date(Date.now() - 86400000).toLocaleDateString('en-US');
    
    const seedFood: FoodLog[] = [
      {
        id: 'food-1',
        mealName: '2 Boiled Eggs & Whole Wheat Toast',
        calories: 310,
        protein: 20,
        carbs: 25,
        fats: 14,
        date: yesterday,
        rating: 'A',
        notes: 'Breakfast - high protein and moderate complex carbs'
      },
      {
        id: 'food-2',
        mealName: 'Mess Chicken Saalan with Tandoori Roti & Salad',
        calories: 580,
        protein: 32,
        carbs: 65,
        fats: 18,
        date: yesterday,
        rating: 'A',
        notes: 'Lunch - good balance of protein, lower fat choice'
      },
      {
        id: 'food-3',
        mealName: 'Tikka Boti (2 skewers) with Raita & half Naan',
        calories: 490,
        protein: 38,
        carbs: 35,
        fats: 15,
        date: yesterday,
        rating: 'A',
        notes: 'Dinner - delicious high-protein barbecue!'
      },
      {
        id: 'food-4',
        mealName: 'Cafeteria Samosa & Chai',
        calories: 340,
        protein: 4,
        carbs: 45,
        fats: 16,
        date: today,
        rating: 'D',
        notes: 'Snack - high simple carbs and saturated fat. Try to avoid.'
      }
    ];
    setFoodLogs(seedFood);
    saveItem('unifi_food_logs', seedFood);

    // 5. Seed Notifications
    const seedNotifs: SystemNotification[] = [
      {
        id: 'notif-1',
        title: 'Cafeteria Budget Approaching Limit',
        message: 'You have spent Rs. 2,800 out of Rs. 3,000 (93%) in Cafeteria. Consider cutting back on snack spending.',
        date: 'Jul 8',
        type: 'budget',
        read: false
      },
      {
        id: 'notif-2',
        title: 'Expense Reminder',
        message: 'Usman K. sent you a payment reminder of Rs. 500 for "Room Internet Router". Due soon!',
        date: 'Jul 7',
        type: 'payment',
        read: false
      },
      {
        id: 'notif-3',
        title: 'Weekly Health Summary',
        message: 'Great job! You achieved your protein target of 154g/day on 5 out of the last 7 days.',
        date: 'Jul 6',
        type: 'summary',
        read: true
      }
    ];
    setNotifications(seedNotifs);
    saveItem('unifi_notifications', seedNotifs);

    // 6. Seed Chats
    const seedNutriChat: ChatMessage[] = [
      { id: 'nc-1', sender: 'ai', text: `Hi there! I am your AI Nutrition Coach. I have loaded your targets: Daily Calories: ${user?.dailyCalorieTarget || 2000} kcal, Protein: ${user?.dailyProteinTarget || 154}g. Let me know what you ate or upload your mess menu!`, timestamp: '09:00 AM' },
      { id: 'nc-2', sender: 'user', text: 'I had 1 plate of biryani and a glass of milk today.', timestamp: '12:45 PM' },
      { id: 'nc-3', sender: 'ai', text: 'Nice! A standard plate of chicken biryani (approx 300g) contains about 500 kcal, 18g protein, 72g carbs, and 16g fats. A glass of milk adds 150 kcal, 8g protein, 12g carbs, and 8g fats. Total: 650 kcal, 26g protein. This is a solid lunch, but check your dinner to balance carbs since biryani is heavy on rice!', timestamp: '12:46 PM' }
    ];
    setNutritionChat(seedNutriChat);
    saveItem('unifi_nutri_chat', seedNutriChat);

    const seedFinChat: ChatMessage[] = [
      { id: 'fc-1', sender: 'ai', text: 'Hello! I am your UniFi AI Financial Coach. I can help analyze your expenses, budget alerts, and split debts. Ask me anything, like: "Can I afford to eat out today?"', timestamp: '10:00 AM' },
      { id: 'fc-2', sender: 'user', text: 'Can I afford a Rs. 1500 steak dinner tonight?', timestamp: '10:30 AM' },
      { id: 'fc-3', sender: 'ai', text: 'Let me review your details: Your remaining pocket money is Rs. 21,300, and your savings target of Rs. 5,000 is safe. However, your "Fast food" budget only has Rs. 500 remaining for the month. Spending Rs. 1,500 would blow that budget by Rs. 1,000. If you go ahead, my adaptive budgeting engine will deduct Rs. 200 from Shopping and Rs. 800 from Entertainment. If you accept that, enjoy the steak!', timestamp: '10:31 AM' }
    ];
    setFinancialChat(seedFinChat);
    saveItem('unifi_fin_chat', seedFinChat);
  };

  const resetDataToDemo = () => {
    if (user) {
      loadSeedData(user.name);
      addNotification('Demo Data Reset', 'Mock transactions, expenses, diet logs, and chats have been re-seeded.', 'summary');
    }
  };

  return (
    <AppContext.Provider value={{
      user,
      groups,
      transactions,
      foodLogs,
      notifications,
      nutritionChat,
      financialChat,
      budgetConfig,
      theme,
      geminiApiKey,
      
      signIn,
      signUp,
      signOut,
      
      createGroup,
      joinGroupWithCode,
      addExpenseToGroup,
      settleMemberDebt,
      sendReminder,
      
      addPersonalTransaction,
      updateBudgetConfig,
      triggerAdaptiveBudget,
      
      updateUserProfile,
      addMealLog,
      deleteMealLog,
      
      addNotification,
      markNotificationAsRead,
      clearAllNotifications,
      
      addChatMsg,
      clearChatHistory,
      
      toggleTheme,
      setApiKey,
      resetDataToDemo,
      getSimplifiedDebts
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
