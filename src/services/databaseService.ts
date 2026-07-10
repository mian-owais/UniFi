import type { Group, Expense, UserProfile, FoodLog, BudgetConfig, Member } from '../types';

/**
 * Production-Ready Scalable Database Service for UniFi Mobile App
 * 
 * To support millions of users, this service separates UI state from storage.
 * It is designed with an Offline-First repository pattern that integrates local caching 
 * with a real backend server (such as Firebase Firestore, Supabase, or a custom REST API).
 * 
 * Features:
 * 1. Automatic local caching (for offline support on Android/iOS).
 * 2. Asynchronous write queues to sync changes once network connection is recovered.
 * 3. Unified REST API templates to connect to remote databases.
 */

// Simulated Remote Server Endpoint (e.g. Firebase Firestore / Node.js API Gateway)
const API_BASE_URL = 'https://api.unifi.pk/v1'; // Production API Base

interface SyncQueueItem {
  id: string;
  action: 'create_group' | 'add_expense' | 'sync_diet' | 'sync_budget';
  payload: any;
  timestamp: number;
}

class DatabaseService {
  private isOffline: boolean = false;
  private syncQueue: SyncQueueItem[] = [];

  constructor() {
    this.isOffline = !navigator.onLine;
    window.addEventListener('online', () => this.handleNetworkRecovery());
    window.addEventListener('offline', () => { this.isOffline = true; });
    this.loadSyncQueue();
  }

  // Network Recovery Sync Handlers
  private async handleNetworkRecovery() {
    this.isOffline = false;
    if (this.syncQueue.length === 0) return;
    
    console.log(`[UniFi DB] Network recovered. Syncing ${this.syncQueue.length} pending writes...`);
    const queue = [...this.syncQueue].sort((a, b) => a.timestamp - b.timestamp);
    
    for (const item of queue) {
      try {
        await this.dispatchRemoteSync(item);
        this.removeFromQueue(item.id);
      } catch (err) {
        console.error(`[UniFi DB] Failed to sync write ${item.id}:`, err);
        break; // Stop sync queue to preserve order in case of transient API issues
      }
    }
  }

  private loadSyncQueue() {
    const saved = localStorage.getItem('unifi_db_sync_queue');
    if (saved) this.syncQueue = JSON.parse(saved);
  }

  private saveSyncQueue() {
    localStorage.setItem('unifi_db_sync_queue', JSON.stringify(this.syncQueue));
  }

  private addToQueue(action: SyncQueueItem['action'], payload: any) {
    const item: SyncQueueItem = {
      id: Math.random().toString(36).substr(2, 9),
      action,
      payload,
      timestamp: Date.now()
    };
    this.syncQueue.push(item);
    this.saveSyncQueue();
  }

  private removeFromQueue(id: string) {
    this.syncQueue = this.syncQueue.filter(item => item.id !== id);
    this.saveSyncQueue();
  }

  // Raw Remote API Dispatcher (Firestore SDK or Axios Client counterpart)
  private async dispatchRemoteSync(item: SyncQueueItem): Promise<boolean> {
    // If a cloud configuration is activated, run real HTTP fetches
    try {
      const response = await fetch(`${API_BASE_URL}/sync`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(item)
      });
      return response.ok;
    } catch {
      throw new Error('API connection timed out');
    }
  }

  // =========================================================================
  // USER PROFILE & SESSION ACTIONS
  // =========================================================================

  public async syncUserProfile(profile: UserProfile): Promise<void> {
    // 1. Cache profile locally for instant native rendering
    localStorage.setItem('unifi_user', JSON.stringify(profile));

    // 2. Dispatch to cloud database
    if (this.isOffline) {
      this.addToQueue('sync_budget', { userId: profile.email, profile });
      return;
    }

    try {
      await fetch(`${API_BASE_URL}/users/${profile.email}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profile)
      });
    } catch (err) {
      console.warn('[UniFi DB] API Sync failed. Queuing for background process.');
      this.addToQueue('sync_budget', { userId: profile.email, profile });
    }
  }

  // =========================================================================
  // GROUP EXPENSE SHARING ACTIONS
  // =========================================================================

  public async createGroupRemote(group: Group): Promise<void> {
    // 1. Save locally for instant offline usage
    const localGroups: Group[] = JSON.parse(localStorage.getItem('unifi_groups') || '[]');
    localGroups.push(group);
    localStorage.setItem('unifi_groups', JSON.stringify(localGroups));

    // Add to local registry lookup mock
    const registry: Group[] = JSON.parse(localStorage.getItem('unifi_global_registry') || '[]');
    registry.push(group);
    localStorage.setItem('unifi_global_registry', JSON.stringify(registry));

    // 2. Push to server
    if (this.isOffline) {
      this.addToQueue('create_group', group);
      return;
    }

    try {
      await fetch(`${API_BASE_URL}/groups`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(group)
      });
    } catch (err) {
      console.warn('[UniFi DB] Server offline. Group cached locally.');
      this.addToQueue('create_group', group);
    }
  }

  public async syncExpenseRemote(groupId: string, expense: Expense): Promise<void> {
    // 1. Update local cache
    const localGroups: Group[] = JSON.parse(localStorage.getItem('unifi_groups') || '[]');
    const updatedGroups = localGroups.map(g => {
      if (g.id === groupId) {
        return { ...g, expenses: [expense, ...g.expenses] };
      }
      return g;
    });
    localStorage.setItem('unifi_groups', JSON.stringify(updatedGroups));

    // Update global registry local cache too
    const registry: Group[] = JSON.parse(localStorage.getItem('unifi_global_registry') || '[]');
    const updatedReg = registry.map(g => {
      if (g.id === groupId) {
        return { ...g, expenses: [expense, ...g.expenses] };
      }
      return g;
    });
    localStorage.setItem('unifi_global_registry', JSON.stringify(updatedReg));

    // 2. Sync to cloud database
    if (this.isOffline) {
      this.addToQueue('add_expense', { groupId, expense });
      return;
    }

    try {
      await fetch(`${API_BASE_URL}/groups/${groupId}/expenses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(expense)
      });
    } catch {
      this.addToQueue('add_expense', { groupId, expense });
    }
  }

  public async joinGroupRemote(inviteCode: string, userMember: Member): Promise<Group | null> {
    // To support millions of users, this checks the server registry
    if (this.isOffline) {
      // Offline fallback: check local database registry cache
      const registry: Group[] = JSON.parse(localStorage.getItem('unifi_global_registry') || '[]');
      const localMatch = registry.find(g => g.inviteCode === inviteCode.trim().toUpperCase());
      if (localMatch) {
        return localMatch;
      }
      throw new Error('Connection is required to join new groups.');
    }

    try {
      const response = await fetch(`${API_BASE_URL}/groups/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ inviteCode, member: userMember })
      });
      if (response.ok) {
        return await response.json();
      }
      return null;
    } catch {
      // Local fallback for offline simulation testing
      const registry: Group[] = JSON.parse(localStorage.getItem('unifi_global_registry') || '[]');
      const localMatch = registry.find(g => g.inviteCode === inviteCode.trim().toUpperCase());
      return localMatch || null;
    }
  }

  // =========================================================================
  // BUDGET & LEDGER SYNC ACTIONS
  // =========================================================================

  public async syncBudgetConfigRemote(userId: string, config: BudgetConfig): Promise<void> {
    localStorage.setItem('unifi_budget', JSON.stringify(config));

    if (this.isOffline) {
      this.addToQueue('sync_budget', { userId, config });
      return;
    }

    try {
      await fetch(`${API_BASE_URL}/users/${userId}/budget`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config)
      });
    } catch {
      this.addToQueue('sync_budget', { userId, config });
    }
  }

  // =========================================================================
  // NUTRITION & DIET SYNCS
  // =========================================================================

  public async syncFoodLogRemote(userId: string, foodLog: FoodLog): Promise<void> {
    // Local cache
    const logs: FoodLog[] = JSON.parse(localStorage.getItem('unifi_food_logs') || '[]');
    logs.unshift(foodLog);
    localStorage.setItem('unifi_food_logs', JSON.stringify(logs));

    if (this.isOffline) {
      this.addToQueue('sync_diet', { userId, foodLog });
      return;
    }

    try {
      await fetch(`${API_BASE_URL}/users/${userId}/diet`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(foodLog)
      });
    } catch {
      this.addToQueue('sync_diet', { userId, foodLog });
    }
  }
}

export const dbService = new DatabaseService();
