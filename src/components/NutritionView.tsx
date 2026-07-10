import React, { useState, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { queryLocalNutritionAI, queryAICoach } from '../services/aiService';
import { 
  MessageSquare, 
  Camera, 
  Trash2, 
  Activity
} from 'lucide-react';

export const NutritionView: React.FC = () => {
  const { 
    user, 
    foodLogs, 
    nutritionChat, 
    updateUserProfile, 
    addMealLog, 
    deleteMealLog, 
    addChatMsg, 
    geminiApiKey 
  } = useApp();

  const [activeSubTab, setActiveSubTab] = useState<'coach' | 'tracker' | 'mess'>('coach');

  // Profile Edit fields
  const [age, setAge] = useState(user?.age || 21);
  const [gender, setGender] = useState<'male' | 'female' | 'other'>(user?.gender || 'male');
  const [height, setHeight] = useState(user?.height || 175);
  const [weight, setWeight] = useState(user?.weight || 70);
  const [activityLevel, setActivityLevel] = useState(user?.activityLevel || 'moderately_active');
  const [goal, setGoal] = useState(user?.goal || 'lose_weight');

  // Food Tracker input
  const [foodText, setFoodText] = useState('');
  const [scanning, setScanning] = useState(false);
  const [parsedMeals, setParsedMeals] = useState<any[]>([]);
  const [parsedFeedback, setParsedFeedback] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Mess Menu select
  const [selectedMess, setSelectedMess] = useState('FAST');
  const [messQueryResponse, setMessQueryResponse] = useState('');
  const [messQueryLoading, setMessQueryLoading] = useState(false);

  // Chat interface message
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateUserProfile({
      age,
      gender,
      height,
      weight,
      activityLevel,
      goal
    });
  };

  // Chat Submission
  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const userMsg = chatInput.trim();
    addChatMsg('nutrition', 'user', userMsg);
    setChatInput('');
    setChatLoading(true);

    // Scroll to bottom
    setTimeout(() => chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);

    try {
      const response = await queryAICoach('nutrition', userMsg, user, {
        foodLogs,
        apiKey: geminiApiKey
      });
      addChatMsg('nutrition', 'ai', response);
    } catch (err) {
      addChatMsg('nutrition', 'ai', "Sorry, I had trouble processing that request. Please check your connection.");
    } finally {
      setChatLoading(false);
      setTimeout(() => chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
    }
  };

  // Parse Text Input
  const handleEstimateText = () => {
    if (!foodText.trim()) return;
    setScanning(true);
    setParsedMeals([]);
    setParsedFeedback('');

    setTimeout(() => {
      const result = queryLocalNutritionAI(foodText, user, foodLogs);
      setParsedMeals(result.meals);
      setParsedFeedback(result.text);
      setScanning(false);
    }, 1200);
  };

  // Simulate Camera Scan on image upload
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setScanning(true);
    setParsedMeals([]);
    setParsedFeedback('');

    // Simulate scanning delay
    setTimeout(() => {
      // Generate realistic mock items based on file name or default to Biryani / eggs
      const fName = file.name.toLowerCase();
      let matchedItems = "biryani";
      if (fName.includes('egg') || fName.includes('breakfast')) {
        matchedItems = "2 eggs and bread";
      } else if (fName.includes('naan') || fName.includes('chicken') || fName.includes('karahi')) {
        matchedItems = "chicken karahi and naan";
      } else if (fName.includes('burger') || fName.includes('fastfood')) {
        matchedItems = "burger and fries";
      }

      const result = queryLocalNutritionAI(`I ate ${matchedItems}`, user, foodLogs);
      setParsedMeals(result.meals);
      setParsedFeedback(`📸 **Meal Photo Scanned Successfully!**\n\nEstimated objects detected in your plate: *${matchedItems}*\n\n` + result.text);
      setScanning(false);
    }, 2000);
  };

  const handleAddParsedToHistory = () => {
    if (parsedMeals.length === 0) return;
    parsedMeals.forEach(meal => {
      addMealLog(
        meal.mealName,
        meal.calories,
        meal.protein,
        meal.carbs,
        meal.fats,
        "Logged via AI scanner"
      );
    });
    // Reset tracker UI state
    setParsedMeals([]);
    setParsedFeedback('');
    setFoodText('');
    
    // Add a chat msg showing logging
    addChatMsg('nutrition', 'ai', `Successfully logged your meals into today's ledger!`);
    setActiveSubTab('tracker');
  };

  // Cafeteria Menu Recommendation
  const handleAskMessPlan = async () => {
    setMessQueryLoading(true);
    setMessQueryResponse('');
    
    const menuItems = selectedMess === 'FAST'
      ? 'FAST Cafeteria Menu today: Chicken Biryani, Samosa, Chai, Chicken Burger, Salad, Raita'
      : 'NUST Hostel Mess Menu today: Chicken Karahi with Naan, White Rice, Daal Mash, Paratha, Omelette';

    try {
      const prompt = `Give recommendation for my goal from this menu. ${menuItems}`;
      const response = await queryAICoach('nutrition', prompt, user, {
        foodLogs,
        apiKey: geminiApiKey
      });
      setMessQueryResponse(response);
    } catch (err) {
      setMessQueryResponse("Couldn't compile AI suggestions. Please try again.");
    } finally {
      setMessQueryLoading(false);
    }
  };

  const todayStr = new Date().toLocaleDateString('en-US');
  const todaysLogs = foodLogs.filter(f => f.date === todayStr);

  return (
    <div className="animate-fade-in">
      {/* Sub Tabs */}
      <div className="tab-header">
        <button 
          className={`tab-btn ${activeSubTab === 'coach' ? 'active' : ''}`}
          onClick={() => setActiveSubTab('coach')}
        >
          AI Chat Coach
        </button>
        <button 
          className={`tab-btn ${activeSubTab === 'tracker' ? 'active' : ''}`}
          onClick={() => setActiveSubTab('tracker')}
        >
          Daily Food Log
        </button>
        <button 
          className={`tab-btn ${activeSubTab === 'mess' ? 'active' : ''}`}
          onClick={() => setActiveSubTab('mess')}
        >
          Cafeteria Support
        </button>
      </div>

      <div className="grid-main">
        {/* LEFT COLUMN: ACTIVE VIEW SUB-PANEL */}
        <div>
          {activeSubTab === 'coach' && (
            /* CHAT COACH */
            <div className="chat-container">
              <div className="chat-header">
                <div className="avatar" style={{ background: 'var(--primary-gradient)' }}>
                  <MessageSquare size={16} />
                </div>
                <div>
                  <h4 style={{ fontSize: '15px', color: 'var(--text-primary)' }}>AI Nutrition Coach</h4>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Online • Pacing weight goals</span>
                </div>
              </div>

              <div className="chat-messages">
                {nutritionChat.map(msg => (
                  <div 
                    key={msg.id} 
                    className={`message-bubble ${msg.sender === 'user' ? 'message-user' : 'message-ai'}`}
                    style={{ whiteSpace: 'pre-line' }}
                  >
                    {msg.text}
                    <div style={{ fontSize: '9px', textAlign: 'right', marginTop: '4px', opacity: 0.7 }}>
                      {msg.timestamp}
                    </div>
                  </div>
                ))}
                
                {chatLoading && (
                  <div className="message-bubble message-ai" style={{ display: 'flex', gap: '4px', padding: '12px' }}>
                    <span className="dot" style={{ animation: 'bounce 0.6s infinite' }}>•</span>
                    <span className="dot" style={{ animation: 'bounce 0.6s infinite 0.2s' }}>•</span>
                    <span className="dot" style={{ animation: 'bounce 0.6s infinite 0.4s' }}>•</span>
                  </div>
                )}
                
                <div ref={chatBottomRef} />
              </div>

              <form onSubmit={handleSendChat} className="chat-input-area">
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="Ask nutrition questions e.g. 'Is paratha good for lunch?'" 
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  disabled={chatLoading}
                />
                <button type="submit" className="btn btn-primary" disabled={chatLoading}>
                  Send
                </button>
              </form>
            </div>
          )}

          {activeSubTab === 'tracker' && (
            /* FOOD TRACKER */
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              {/* Tracker Panel */}
              <div className="card">
                <h3 style={{ fontSize: '18px', marginBottom: '16px' }}>AI Food Estimator</h3>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '20px' }}>
                  Log items by typing or uploading a plate photograph. The AI automatically scans calories and macro targets.
                </p>

                <div className="form-group">
                  <textarea 
                    className="form-textarea" 
                    rows={3}
                    placeholder="e.g. I ate 1 plate of chicken biryani and a glass of raita" 
                    value={foodText}
                    onChange={(e) => setFoodText(e.target.value)}
                  />
                </div>

                <div style={{ display: 'flex', gap: '12px' }}>
                  <button className="btn btn-primary" style={{ flex: 1 }} onClick={handleEstimateText} disabled={scanning}>
                    {scanning ? 'Estimating...' : 'Estimate Nutrition'}
                  </button>
                  
                  <input 
                    type="file" 
                    accept="image/*" 
                    style={{ display: 'none' }} 
                    ref={fileInputRef}
                    onChange={handleImageUpload}
                  />
                  <button 
                    type="button" 
                    className="btn btn-secondary" 
                    style={{ gap: '8px' }} 
                    onClick={() => fileInputRef.current?.click()}
                    disabled={scanning}
                  >
                    <Camera size={18} /> Upload Image
                  </button>
                </div>
              </div>

              {/* Scanning Loader & Results */}
              {scanning && (
                <div className="card animate-scale-in" style={{ textAlign: 'center', padding: '40px' }}>
                  <div className="avatar animate-pulse-glow" style={{ margin: '0 auto 16px', background: 'var(--primary-glow)', color: 'var(--primary)' }}>
                    <Activity size={24} />
                  </div>
                  <h4>AI Scanning Food Profile...</h4>
                  <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '6px' }}>Calculating exact macros and calorie breakdowns based on university standards.</p>
                </div>
              )}

              {parsedFeedback && (
                <div className="card animate-scale-in" style={{ borderLeft: '4px solid var(--primary)', background: 'var(--bg-surface-elevated)' }}>
                  <div style={{ whiteSpace: 'pre-line', fontSize: '14px', lineHeight: '1.6' }}>
                    {parsedFeedback}
                  </div>
                  {parsedMeals.length > 0 && (
                    <button className="btn btn-primary" style={{ width: '100%', marginTop: '20px' }} onClick={handleAddParsedToHistory}>
                      Add to Today's History Log
                    </button>
                  )}
                </div>
              )}

              {/* Today's Log History */}
              <div className="card">
                <h3 style={{ fontSize: '18px', marginBottom: '16px' }}>Today's Meal Ledger</h3>
                
                {todaysLogs.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '24px 0', color: 'var(--text-muted)', fontSize: '13px' }}>
                    No meals logged today.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {todaysLogs.map(log => (
                      <div key={log.id} className="flex-between" style={{ padding: '12px', backgroundColor: 'var(--bg-surface-elevated)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                        <div>
                          <div style={{ fontWeight: '600', color: 'var(--text-primary)', fontSize: '14px' }}>{log.mealName}</div>
                          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
                            P: {log.protein}g • C: {log.carbs}g • F: {log.fats}g
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                          <span style={{ fontWeight: '700', color: 'var(--text-primary)', fontSize: '14px' }}>{log.calories} kcal</span>
                          <button className="btn-icon" style={{ width: '28px', height: '28px' }} onClick={() => deleteMealLog(log.id)}>
                            <Trash2 size={12} color="var(--danger)" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeSubTab === 'mess' && (
            /* MESS / CAFETERIA SUPPORT */
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              <div className="card">
                <h3 style={{ fontSize: '18px', marginBottom: '16px' }}>Select Canteen Menu</h3>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '20px' }}>
                  Analyze daily university options. The AI will recommend exactly what portions to eat or skip to stay inside your goal structure.
                </p>

                <div className="form-group">
                  <label className="form-label">University Mess/Cafeteria</label>
                  <select 
                    className="form-select"
                    value={selectedMess}
                    onChange={(e) => {
                      setSelectedMess(e.target.value);
                      setMessQueryResponse('');
                    }}
                  >
                    <option value="FAST">FAST Canteen (Burgers, Biryani, Chai)</option>
                    <option value="NUST">NUST Hostel Mess (Karahi, Roti, Daal, Rice)</option>
                  </select>
                </div>

                <div className="card" style={{ background: 'var(--bg-surface-elevated)', padding: '16px', marginBottom: '20px' }}>
                  <h4 style={{ fontSize: '14px', marginBottom: '10px' }}>Today's Menu Items:</h4>
                  {selectedMess === 'FAST' ? (
                    <ul style={{ fontSize: '13px', color: 'var(--text-secondary)', paddingLeft: '20px', lineHeight: '1.8' }}>
                      <li>Chicken Biryani (Rs. 180)</li>
                      <li>Samosa & Chai (Rs. 80)</li>
                      <li>Chicken Burger (Rs. 220)</li>
                      <li>Fresh Green Salad & Raita (Rs. 60)</li>
                    </ul>
                  ) : (
                    <ul style={{ fontSize: '13px', color: 'var(--text-secondary)', paddingLeft: '20px', lineHeight: '1.8' }}>
                      <li>Chicken Karahi with Tandoori Naan (Rs. 250)</li>
                      <li>White Rice with Daal Mash (Rs. 120)</li>
                      <li>Morning Omelette & Paratha (Rs. 150)</li>
                    </ul>
                  )}
                </div>

                <button className="btn btn-primary" style={{ width: '100%' }} onClick={handleAskMessPlan} disabled={messQueryLoading}>
                  {messQueryLoading ? 'Analyzing Menu...' : 'Ask AI for Menu Recommendation'}
                </button>
              </div>

              {messQueryResponse && (
                <div className="card animate-scale-in" style={{ borderLeft: '4px solid var(--success)', background: 'var(--bg-surface-elevated)' }}>
                  <div style={{ whiteSpace: 'pre-line', fontSize: '14px', lineHeight: '1.6' }}>
                    {messQueryResponse}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: USER DIET TARGET PROFILE SETTINGS */}
        <div>
          <h3 style={{ fontSize: '20px', fontFamily: 'var(--font-title)', marginBottom: '16px' }}>Diet Coach Settings</h3>
          
          <div className="card">
            <form onSubmit={handleSaveProfile} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="form-group">
                <label className="form-label">Goal Option</label>
                <select className="form-select" value={goal} onChange={(e) => setGoal(e.target.value as any)}>
                  <option value="lose_weight">Lose Weight (Fat Loss)</option>
                  <option value="maintain_weight">Maintain Weight</option>
                  <option value="gain_weight">Gain Weight (Muscle building)</option>
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className="form-group">
                  <label className="form-label">Age</label>
                  <input type="number" className="form-input" value={age} onChange={(e) => setAge(Number(e.target.value))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Gender</label>
                  <select className="form-select" value={gender} onChange={(e) => setGender(e.target.value as any)}>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className="form-group">
                  <label className="form-label">Height (cm)</label>
                  <input type="number" className="form-input" value={height} onChange={(e) => setHeight(Number(e.target.value))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Weight (kg)</label>
                  <input type="number" className="form-input" value={weight} onChange={(e) => setWeight(Number(e.target.value))} />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Activity Level</label>
                <select className="form-select" value={activityLevel} onChange={(e) => setActivityLevel(e.target.value as any)}>
                  <option value="sedentary">Sedentary (No exercise)</option>
                  <option value="lightly_active">Lightly Active (1-2 days/week)</option>
                  <option value="moderately_active">Moderately Active (3-4 days/week)</option>
                  <option value="very_active">Very Active (Heavy sports/gym)</option>
                </select>
              </div>

              <button type="submit" className="btn btn-secondary" style={{ width: '100%', marginTop: '8px' }}>
                Save Profile & Calc Targets
              </button>
            </form>

            {/* Target values display */}
            <div style={{ marginTop: '24px', borderTop: '1px solid var(--border-color)', paddingTop: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <h4 style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>Calculated Daily Targets:</h4>
              <div className="flex-between" style={{ fontSize: '13px' }}>
                <span>Calories:</span>
                <span style={{ fontWeight: '700' }}>{user?.dailyCalorieTarget} kcal</span>
              </div>
              <div className="flex-between" style={{ fontSize: '13px' }}>
                <span>Protein:</span>
                <span style={{ fontWeight: '700' }}>{user?.dailyProteinTarget} g</span>
              </div>
              <div className="flex-between" style={{ fontSize: '13px' }}>
                <span>Carbohydrates:</span>
                <span style={{ fontWeight: '700' }}>{user?.dailyCarbTarget} g</span>
              </div>
              <div className="flex-between" style={{ fontSize: '13px' }}>
                <span>Fats:</span>
                <span style={{ fontWeight: '700' }}>{user?.dailyFatTarget} g</span>
              </div>
              <div className="flex-between" style={{ fontSize: '13px' }}>
                <span>Water intake:</span>
                <span style={{ fontWeight: '700' }}>{user?.dailyWaterTarget} ml</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
