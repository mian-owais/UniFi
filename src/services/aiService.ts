import type { UserProfile, BudgetConfig, Transaction, FoodLog } from '../types';

interface NutritionParseResult {
  text: string;
  meals: {
    mealName: string;
    calories: number;
    protein: number;
    carbs: number;
    fats: number;
  }[];
}

// Local Database of common university food items in South Asia/Global student diets
const FOOD_DATABASE: { [key: string]: { name: string; calories: number; protein: number; carbs: number; fats: number } } = {
  naan: { name: 'Naan Bread (1 pc)', calories: 260, protein: 8, carbs: 52, fats: 3 },
  roti: { name: 'Tandoori Roti (1 pc)', calories: 120, protein: 4, carbs: 24, fats: 1 },
  chapati: { name: 'Chapati (1 pc)', calories: 110, protein: 3.5, carbs: 22, fats: 1 },
  paratha: { name: 'Paratha (1 pc)', calories: 290, protein: 5, carbs: 38, fats: 13 },
  rice: { name: 'White Rice (1 plate/cup)', calories: 200, protein: 4, carbs: 45, fats: 0.5 },
  biryani: { name: 'Chicken Biryani (1 plate)', calories: 480, protein: 18, carbs: 65, fats: 14 },
  pulao: { name: 'Chicken Pulao (1 plate)', calories: 410, protein: 15, carbs: 55, fats: 10 },
  karahi: { name: 'Chicken Karahi (1 portion)', calories: 350, protein: 28, carbs: 6, fats: 22 },
  daal: { name: 'Daal/Lentils (1 bowl)', calories: 180, protein: 8, carbs: 26, fats: 4 },
  dahl: { name: 'Daal/Lentils (1 bowl)', calories: 180, protein: 8, carbs: 26, fats: 4 },
  sabzi: { name: 'Mixed Vegetables (1 portion)', calories: 140, protein: 3, carbs: 16, fats: 7 },
  egg: { name: 'Egg (1 pc)', calories: 75, protein: 6, carbs: 0.6, fats: 5 },
  bread: { name: 'White/Brown Bread (1 slice)', calories: 70, protein: 2.5, carbs: 13, fats: 0.8 },
  milk: { name: 'Milk (1 glass)', calories: 120, protein: 6, carbs: 10, fats: 6 },
  samosa: { name: 'Samosa (1 pc)', calories: 250, protein: 3.5, carbs: 28, fats: 13 },
  chai: { name: 'Chai/Tea with Milk & Sugar', calories: 90, protein: 2, carbs: 12, fats: 4 },
  salad: { name: 'Fresh Salad Green', calories: 25, protein: 0.8, carbs: 5, fats: 0.1 },
  raita: { name: 'Yogurt Raita', calories: 60, protein: 3, carbs: 5, fats: 3 },
  apple: { name: 'Apple (Medium)', calories: 95, protein: 0.5, carbs: 25, fats: 0.3 },
  banana: { name: 'Banana (Medium)', calories: 105, protein: 1.3, carbs: 27, fats: 0.3 },
  burger: { name: 'Chicken Burger (1 pc)', calories: 380, protein: 22, carbs: 40, fats: 14 },
  pizza: { name: 'Pizza Slice (1 slice)', calories: 280, protein: 12, carbs: 32, fats: 10 },
  kabab: { name: 'Seekh Kabab (1 skewer)', calories: 160, protein: 18, carbs: 2, fats: 9 },
  kebab: { name: 'Seekh Kabab (1 skewer)', calories: 160, protein: 18, carbs: 2, fats: 9 },
  tikka: { name: 'Chicken Tikka (1 pc)', calories: 220, protein: 30, carbs: 2, fats: 8 },
  water: { name: 'Water', calories: 0, protein: 0, carbs: 0, fats: 0 }
};

// Local AI Engine - Nutrition Chat & Parsing Heuristics
export const queryLocalNutritionAI = (
  text: string, 
  profile: UserProfile | null, 
  foodLogs: FoodLog[]
): NutritionParseResult => {
  const query = text.toLowerCase();
  
  // 1. Check if user is asking for menu recommendation
  if (query.includes('menu') || query.includes('mess') || query.includes('today\'s menu') || query.includes('cafeteria')) {
    let responseText = "📋 **AI University Mess Recommendations:**\n\n";
    
    // Parse menu items if mentioned in query, else use default demo
    let menuItems = ['chicken karahi', 'rice', 'naan', 'salad', 'daal'];
    const foundItems = Object.keys(FOOD_DATABASE).filter(k => query.includes(k));
    if (foundItems.length > 0) {
      menuItems = foundItems;
    }

    const currentGoal = profile?.goal || 'lose_weight';
    responseText += `Based on your goal to **${currentGoal.replace('_', ' ')}**:\n\n`;

    if (currentGoal === 'lose_weight') {
      responseText += `✔️ **Choose:**\n`;
      if (menuItems.includes('salad')) responseText += `- **Fresh Salad**: Unlimited portions, high fiber, very low calorie.\n`;
      if (menuItems.includes('karahi') || menuItems.includes('tikka') || menuItems.includes('kabab')) {
        responseText += `- **Chicken Tikka/Karahi**: Great protein source. Consume 1/2 plate, avoid excessive oily gravy.\n`;
      }
      if (menuItems.includes('roti') || menuItems.includes('chapati')) {
        responseText += `- **Tandoori Roti**: Better than paratha/naan. Stick to 1 Roti.\n`;
      } else if (menuItems.includes('naan')) {
        responseText += `- **Naan**: High calorie. Limit to 1/2 naan.\n`;
      }
      
      responseText += `\n❌ **Avoid/Limit:**\n`;
      if (menuItems.includes('rice') || menuItems.includes('biryani')) {
        responseText += `- **White Rice / Biryani**: High glycemic carbs. Limit to 4-5 tablespoons or skip completely today.\n`;
      }
      if (menuItems.includes('paratha')) {
        responseText += `- **Paratha**: Fried in oil, too many calories. Skip.\n`;
      }
    } else {
      // Gain weight / Muscle building
      responseText += `✔️ **Choose:**\n`;
      if (menuItems.includes('biryani') || menuItems.includes('rice')) responseText += `- **Chicken Biryani/Rice**: Excellent carb loading source. Eat a full portion.\n`;
      if (menuItems.includes('karahi') || menuItems.includes('kabab') || menuItems.includes('tikka')) responseText += `- **Chicken Dishes**: High protein. Eat 1-1.5 servings for muscle recovery.\n`;
      if (menuItems.includes('naan') || menuItems.includes('paratha')) responseText += `- **Naan or Paratha**: Helps reach your surplus calorie targets. Eat 1.5 - 2 pcs.\n`;
    }

    responseText += `\n💡 *Tip: Remember to log your meals afterwards to track remaining macro budget!*`;
    
    return { text: responseText, meals: [] };
  }

  // 2. Parse meal log descriptions
  const detectedMeals: any[] = [];
  let detectedText = "";
  
  // Clean query separators
  const words = query.replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g, " ").split(/\s+/);
  
  // Search for food keys
  Object.keys(FOOD_DATABASE).forEach(key => {
    if (query.includes(key)) {
      // Try to estimate quantity
      let quantity = 1;
      
      // Look for numbers preceding the keyword
      const keyIndex = words.indexOf(key);
      if (keyIndex > 0) {
        const prevWord = words[keyIndex - 1];
        if (!isNaN(Number(prevWord))) {
          quantity = Number(prevWord);
        } else if (prevWord === 'one' || prevWord === 'a' || prevWord === 'an') {
          quantity = 1;
        } else if (prevWord === 'two') {
          quantity = 2;
        } else if (prevWord === 'three') {
          quantity = 3;
        } else if (prevWord === 'four') {
          quantity = 4;
        } else if (prevWord === 'half' || prevWord === '1/2') {
          quantity = 0.5;
        }
      }
      
      const dbFood = FOOD_DATABASE[key];
      detectedMeals.push({
        mealName: quantity > 1 ? `${quantity}x ${dbFood.name}` : dbFood.name,
        calories: Math.round(dbFood.calories * quantity),
        protein: Math.round(dbFood.protein * quantity),
        carbs: Math.round(dbFood.carbs * quantity),
        fats: Math.round(dbFood.fats * quantity)
      });
    }
  });

  if (detectedMeals.length > 0) {
    const totalCal = detectedMeals.reduce((sum, m) => sum + m.calories, 0);
    const totalProt = detectedMeals.reduce((sum, m) => sum + m.protein, 0);
    const totalCarb = detectedMeals.reduce((sum, m) => sum + m.carbs, 0);
    const totalFat = detectedMeals.reduce((sum, m) => sum + m.fats, 0);
    
    const calorieTarget = profile?.dailyCalorieTarget || 2000;
    const proteinTarget = profile?.dailyProteinTarget || 150;

    let targetStatusMsg = "";
    if (profile?.goal === 'lose_weight') {
      const remainingCal = Math.max(0, calorieTarget - foodLogs.reduce((sum, f) => sum + f.calories, 0) - totalCal);
      targetStatusMsg = `This represents **${Math.round((totalCal / calorieTarget) * 100)}%** of your daily budget (${calorieTarget} kcal). You have **${remainingCal} kcal** left for today.`;
    } else {
      const accumulatedCal = foodLogs.reduce((sum, f) => sum + f.calories, 0) + totalCal;
      targetStatusMsg = `Current progress: **${accumulatedCal} / ${calorieTarget} kcal** consumed. Keep going to hit your calorie surplus targets!`;
    }

    detectedText = `🥦 **Parsed Meal Log:**\n\n`;
    detectedMeals.forEach(m => {
      detectedText += `- **${m.mealName}**: ${m.calories} kcal (P: ${m.protein}g, C: ${m.carbs}g, F: ${m.fats}g)\n`;
    });
    detectedText += `\n🔥 **Total Nutrition:**\n`;
    detectedText += `- **Calories:** ${totalCal} kcal\n`;
    detectedText += `- **Protein:** ${totalProt}g / ${proteinTarget}g target\n`;
    detectedText += `- **Carbs:** ${totalCarb}g\n`;
    detectedText += `- **Fats:** ${totalFat}g\n\n`;
    detectedText += `${targetStatusMsg}\n\n`;
    detectedText += `*Would you like me to log these meals to your daily history? (Click "Add to Log" in the tracker below)*`;

    return { text: detectedText, meals: detectedMeals };
  }

  // 3. Fallback conversation responses
  let fallbackText = "";
  if (query.includes('hi') || query.includes('hello') || query.includes('hey')) {
    fallbackText = `Hello! I am your AI Nutrition Coach. How can I help you manage your weight goals today?\n\nYou can:\n1. Log a meal (e.g., "I ate 2 eggs and 1 naan")\n2. Ask for a cafeteria menu review (e.g., "What should I eat from: biryani, salad, chai?")\n3. Request advice on muscle building or fat loss.`;
  } else if (query.includes('protein')) {
    fallbackText = `Protein is critical for muscle retention and satiety, especially during a weight loss goal. Your target is **${profile?.dailyProteinTarget || 150}g** per day. Try adding egg whites, chicken breast, or lentils (daal) to your meals to hit this target without overloading fats!`;
  } else if (query.includes('water')) {
    fallbackText = `Your daily water target is **${profile?.dailyWaterTarget || 3000} ml**. Staying hydrated is key to healthy metabolism and helps curb false hunger cues. Drink a glass of water before every major university class!`;
  } else {
    fallbackText = `I understand! To help you best, describe what you ate (e.g., "biryani and salad") or ask a nutritional question. I will calculate calories and macros based on your target weight goals.`;
  }

  return { text: fallbackText, meals: [] };
};

// Local AI Engine - Finance & Budgeting Coach Heuristics
export const queryLocalFinanceAI = (
  text: string,
  _profile: UserProfile | null,
  budget: BudgetConfig,
  _transactions: Transaction[]
): string => {
  const query = text.toLowerCase();
  const allowance = budget.monthlyAllowance;
  const spentTotal = budget.categories.reduce((sum, c) => sum + c.spent, 0);
  const remainingTotal = Math.max(0, allowance - budget.fixedSavingsGoal - budget.fixedExpenses - spentTotal);
  
  // 1. "Can I afford to..."
  if (query.includes('afford') || query.includes('can i buy') || query.includes('should i spend')) {
    // Attempt to parse money amounts from query
    const moneyMatch = query.match(/(?:rs\.?|rupees|rs|usd|\$)\s*(\d+(?:,\d+)*)|\b(\d+)\s*(?:rs|rupees)\b/);
    let amountRequested = 500; // default estimate
    if (moneyMatch) {
      amountRequested = Number((moneyMatch[1] || moneyMatch[2]).replace(/,/g, ''));
    }

    let category = "Fast food"; // Default fallback category
    if (query.includes('mess')) category = "Mess";
    else if (query.includes('canteen') || query.includes('cafeteria') || query.includes('cafe')) category = "Cafeteria";
    else if (query.includes('metro') || query.includes('uber') || query.includes('fuel') || query.includes('transport') || query.includes('bike')) category = "Transport";
    else if (query.includes('dress') || query.includes('shirt') || query.includes('shopping')) category = "Shopping";
    else if (query.includes('movie') || query.includes('party') || query.includes('game') || query.includes('cinema') || query.includes('entertainment')) category = "Entertainment";

    const budgetCat = budget.categories.find(c => c.name.toLowerCase() === category.toLowerCase());
    if (!budgetCat) {
      return `Your remaining unallocated pocket money balance is Rs. ${remainingTotal.toLocaleString()}. You can afford this Rs. ${amountRequested.toLocaleString()} purchase, but verify it fits in your miscellaneous savings plan!`;
    }

    const catRemaining = Math.max(0, budgetCat.allocated - budgetCat.spent);
    
    if (amountRequested <= catRemaining) {
      return `✅ **Yes! You can afford this.**\n\nYour remaining budget in the **"${budgetCat.name}"** category is **Rs. ${catRemaining.toLocaleString()}**. This purchase of Rs. ${amountRequested.toLocaleString()} will leave you with Rs. ${(catRemaining - amountRequested).toLocaleString()} for the rest of the month. Go ahead!`;
    } else {
      const difference = amountRequested - catRemaining;
      return `⚠️ **Caution: This will exceed your category budget.**\n\nYour remaining budget for **"${budgetCat.name}"** is only **Rs. ${catRemaining.toLocaleString()}**. Spending Rs. ${amountRequested.toLocaleString()} will exceed it by **Rs. ${difference.toLocaleString()}**.\n\nIf you proceed, UniFi's **Adaptive Budgeting** will automatically reduce other categories (e.g., Shopping or Entertainment) to absorb the blow and protect your Rs. ${budget.fixedSavingsGoal.toLocaleString()} monthly savings target!`;
    }
  }

  // 2. Weekly / Daily remaining budget queries
  if (query.includes('spend this week') || query.includes('weekly limit') || query.includes('daily budget') || query.includes('how much can i spend')) {
    const daysRemaining = 30 - new Date().getDate(); // approximate days left in month
    const weeksRemaining = Math.max(1, Math.ceil(daysRemaining / 7));
    const dailyLimit = Math.round(remainingTotal / Math.max(1, daysRemaining));
    const weeklyLimit = Math.round(remainingTotal / weeksRemaining);

    return `💰 **Your Smart Spending Allowances:**\n\n- **Remaining Pocket Money (Safe to spend):** Rs. ${remainingTotal.toLocaleString()}\n- **Daily Spending Limit:** Rs. ${dailyLimit.toLocaleString()} / day\n- **Weekly Spending Limit:** Rs. ${weeklyLimit.toLocaleString()} / week\n\n*These limits protect your savings goal of Rs. ${budget.fixedSavingsGoal.toLocaleString()} and your fixed expenses of Rs. ${budget.fixedExpenses.toLocaleString()}.*`;
  }

  // 3. overspending breakdown
  if (query.includes('overspent') || query.includes('why did i') || query.includes('biggest expense') || query.includes('overspending')) {
    const overspentCats = budget.categories.filter(c => c.spent > c.allocated);
    const sortedCats = [...budget.categories].sort((a, b) => b.spent - a.spent);
    const highestCat = sortedCats[0];

    let breakdown = `📊 **Expense Diagnostics:**\n\n`;
    breakdown += `Your single largest expense category is **"${highestCat.name}"** with a total spend of **Rs. ${highestCat.spent.toLocaleString()}** (allocated: Rs. ${highestCat.allocated.toLocaleString()}).\n\n`;

    if (overspentCats.length > 0) {
      breakdown += `🚨 **Overspent Categories:**\n`;
      overspentCats.forEach(c => {
        breakdown += `- **${c.name}**: Exceeded by Rs. ${(c.spent - c.allocated).toLocaleString()}\n`;
      });
      breakdown += `\n💡 *UniFi has dynamically resized other envelopes to compensate. Avoid food deliveries or shopping runs to normalize cash flow.*`;
    } else {
      breakdown += `👍 Excellent news! None of your budgets are currently blown. You are pacing well to hit your monthly savings target of Rs. ${budget.fixedSavingsGoal.toLocaleString()}.`;
    }

    return breakdown;
  }

  // 4. "How can I save..."
  if (query.includes('save') || query.includes('savings target')) {
    const targetMatch = query.match(/(?:rs\.?|rupees|rs|usd|\$)\s*(\d+(?:,\d+)*)|\b(\d+)\s*(?:rs|rupees)\b/);
    let saveTarget = 10000;
    if (targetMatch) {
      saveTarget = Number((targetMatch[1] || targetMatch[2]).replace(/,/g, ''));
    }

    const monthlyPotential = budget.fixedSavingsGoal;
    const monthsNeeded = Math.ceil(saveTarget / Math.max(1, monthlyPotential));

    return `🎯 **Savings Strategy for Rs. ${saveTarget.toLocaleString()}:**\n\n1. **Monthly savings rate:** Rs. ${monthlyPotential.toLocaleString()} (based on your profile config).\n2. **Time to achieve:** Approx **${monthsNeeded} months**.\n3. **Pro Tip:** To speed this up, try reducing your **Shopping** or **Entertainment** allocations in the Budget tab, or transfer leftover daily balances directly into your Savings Vault!`;
  }

  // 5. General Fallbacks
  if (query.includes('hi') || query.includes('hello') || query.includes('hey')) {
    return `Hello! I am your UniFi Financial Coach. I monitor your pockets so you don't go broke during semester exams. Ask me things like:\n\n- "Can I afford to spend Rs. 800?"\n- "How much money can I spend this week?"\n- "What's my biggest expense category?"`;
  }

  return `I understand. Based on your current financials, your remaining balance is Rs. ${remainingTotal.toLocaleString()} and your savings goal is Rs. ${budget.fixedSavingsGoal.toLocaleString()}. Ask a specific budget or saving question, and I will analyze your transactions to help you out!`;
};

// Main Unified AI Dispatcher
export const queryAICoach = async (
  chatType: 'nutrition' | 'financial',
  message: string,
  userProfile: UserProfile | null,
  appState: {
    foodLogs?: FoodLog[];
    budget?: BudgetConfig;
    transactions?: Transaction[];
    apiKey?: string;
  }
): Promise<string> => {
  // If Gemini API Key is configured, run live Google Cloud queries
  if (appState.apiKey) {
    try {
      const systemContext = chatType === 'nutrition' 
        ? `You are an expert AI Nutrition and Diet Coach for university students. 
           User Profile: Name: ${userProfile?.name}, Age: ${userProfile?.age}, Gender: ${userProfile?.gender}, Height: ${userProfile?.height}cm, Weight: ${userProfile?.weight}kg, Goal: ${userProfile?.goal.replace('_', ' ')}.
           Daily targets: Calories: ${userProfile?.dailyCalorieTarget}kcal, Protein: ${userProfile?.dailyProteinTarget}g, Carbs: ${userProfile?.dailyCarbTarget}g, Fats: ${userProfile?.dailyFatTarget}g.
           Current meal history: ${JSON.stringify(appState.foodLogs || [])}.
           Provide highly contextual, encouraging, and nutritionally accurate student-friendly feedback. Keep it under 150 words. Do not use complex layout formatting other than clean bold text or markdown bullet points.`
        : `You are a Smart AI Personal Finance Coach for university students.
           User Profile: Name: ${userProfile?.name}.
           Monthly allowance: Rs. ${appState.budget?.monthlyAllowance}, Savings target: Rs. ${appState.budget?.fixedSavingsGoal}, Fixed expenses: Rs. ${appState.budget?.fixedExpenses}.
           Category spending progress: ${JSON.stringify(appState.budget?.categories || [])}.
           Recent transactions: ${JSON.stringify(appState.transactions?.slice(0, 10) || [])}.
           Evaluate their financial context. Provide actionable, concise, and smart budgeting guidance. Advise on daily spending limits or budget splits. Limit response to 150 words. Use emojis where helpful.`;

      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${appState.apiKey}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [{ text: `${systemContext}\n\nUser Message: ${message}` }]
            }
          ],
          generationConfig: {
            maxOutputTokens: 300,
            temperature: 0.7
          }
        })
      });

      if (!response.ok) {
        throw new Error('Gemini API call failed');
      }

      const json = await response.json();
      const aiReply = json.candidates?.[0]?.content?.parts?.[0]?.text;
      if (aiReply) return aiReply.trim();
    } catch (err) {
      console.warn("Gemini Cloud connection failed. Falling back to offline engine:", err);
      // Fall through to offline heuristic
    }
  }

  // Offline Engine fallback
  if (chatType === 'nutrition') {
    return queryLocalNutritionAI(message, userProfile, appState.foodLogs || []).text;
  } else {
    return queryLocalFinanceAI(message, userProfile, appState.budget || { monthlyAllowance: 25000, fixedSavingsGoal: 5000, fixedExpenses: 7500, categories: [] }, appState.transactions || []);
  }
};
