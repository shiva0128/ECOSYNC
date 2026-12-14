import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  initialBids,
  initialCategories,
  initialDisposalLogs,
  initialRequirements,
  initialSavedAnalyses,
  sandboxUsers,
} from '../data/seedData';
import type {
  Bid,
  CalculatorInputs,
  Category,
  DisposalLog,
  PublicImpactStats,
  Requirement,
  SavedAnalysis,
  UserProfile,
  UserRole,
} from '../types/ecosync';
import { calculateSavings } from '../utils/savingsCalculator';

export interface ActionResult {
  error?: string;
  needsEmailConfirmation?: boolean;
}

interface SandboxState {
  currentUserId: string | null;
  users: UserProfile[];
  categories: Category[];
  requirements: Requirement[];
  bids: Bid[];
  disposalLogs: DisposalLog[];
  savedAnalyses: SavedAnalysis[];
}

interface DataContextType {
  isDemoMode: boolean;
  isSupabaseConfigured: boolean;
  isLoading: boolean;
  currentUser: UserProfile | null;
  users: UserProfile[];
  recyclers: UserProfile[];
  categories: Category[];
  activeCategories: Category[];
  requirements: Requirement[];
  bids: Bid[];
  disposalLogs: DisposalLog[];
  savedAnalyses: SavedAnalysis[];
  publicStats: PublicImpactStats;
  login: (email: string, password: string) => Promise<ActionResult>;
  signup: (name: string, email: string, password: string, role: Exclude<UserRole, 'Admin' | 'Verifier'>) => Promise<ActionResult>;
  sendPasswordReset: (email: string) => Promise<ActionResult>;
  logout: () => Promise<void>;
  enterDemoMode: (initialRole?: UserRole | 'Guest') => void;
  exitDemoMode: () => void;
  setDemoRole: (role: UserRole | 'Guest') => void;
  setPartnerVerification: (userId: string, isVerified: boolean, notes?: string) => Promise<ActionResult>;
  setStaffRole: (userId: string, newRole: UserRole) => Promise<ActionResult>;
  addCategory: (category: Omit<Category, 'id'>) => Promise<ActionResult>;
  updateCategory: (categoryId: string, updates: Partial<Omit<Category, 'id'>>) => Promise<ActionResult>;
  toggleCategoryActive: (categoryId: string, isActive: boolean) => Promise<ActionResult>;
  postRequirement: (category: Category, inputValues: CalculatorInputs) => Promise<ActionResult>;
  cancelRequirement: (requirementId: string) => Promise<ActionResult>;
  saveAnalysis: (
    title: string,
    category: Category,
    inputValues: CalculatorInputs,
    horizonYears: number,
    notes?: string
  ) => Promise<ActionResult>;
  deleteSavedAnalysis: (analysisId: string) => Promise<ActionResult>;
  submitBid: (
    requirementId: string,
    pricePerUnit: number,
    deliveryTimelineDays: number,
    warrantyYears: number,
    vendorNotes?: string
  ) => Promise<ActionResult>;
  acceptBid: (requirementId: string, bidId: string, recyclerId: string) => Promise<ActionResult>;
  updateDisposalStatus: (logId: string, status: DisposalLog['status']) => Promise<ActionResult>;
  issueCertificate: (logId: string) => Promise<ActionResult>;
  refreshData: () => Promise<void>;
}

const SANDBOX_STORAGE_KEY = 'ecosync_demo_sandbox_v1';
const DataContext = createContext<DataContextType | undefined>(undefined);

function createInitialSandboxState(): SandboxState {
  return {
    currentUserId: null,
    users: structuredClone(sandboxUsers),
    categories: structuredClone(initialCategories),
    requirements: structuredClone(initialRequirements),
    bids: structuredClone(initialBids),
    disposalLogs: structuredClone(initialDisposalLogs),
    savedAnalyses: structuredClone(initialSavedAnalyses),
  };
}

function mapProfile(row: Record<string, any>): UserProfile {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role as UserRole,
    isVerified: Boolean(row.is_verified),
    verifiedAt: row.verified_at ?? null,
    verifiedBy: row.verified_by ?? null,
    verifiedByName: null,
    verificationNotes: row.verification_notes ?? null,
    rating: Number(row.rating ?? 5.0),
    createdAt: row.created_at,
  };
}

function mapCategory(row: Record<string, any>): Category {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    archetype: row.archetype,
    legacyName: row.legacy_name,
    upgradeName: row.upgrade_name,
    unitLabel: row.unit_label || 'unit',
    specs: row.specs || {},
    userInputSchema: Array.isArray(row.user_input_schema) ? row.user_input_schema : [],
    unitCost: Number(row.unit_cost ?? 0),
    lifespanYears: Number(row.lifespan_years ?? 10),
    legacyMaintCostYr: Number(row.legacy_maint_cost_yr ?? 0),
    upgradeMaintCostYr: Number(row.upgrade_maint_cost_yr ?? 0),
    ewasteBreakdown: row.ewaste_breakdown || {
      totalKg: 0,
      metalsKg: 0,
      plasticsKg: 0,
      hazardousKg: 0,
      hazardTags: [],
    },
    isActive: Boolean(row.is_active),
  };
}

function mapRequirement(row: Record<string, any>, profileMap: Map<string, UserProfile>): Requirement {
  const org = profileMap.get(row.org_id);
  return {
    id: row.id,
    orgId: row.org_id,
    orgName: org?.name ?? 'Organization',
    orgVerified: Boolean(org?.isVerified),
    categoryId: row.category_id ?? null,
    categorySnapshot: row.category_snapshot,
    inputValues: row.input_values || { quantity: 1 },
    projectedMetrics: row.projected_metrics,
    status: row.status,
    datePosted: String(row.created_at || '').split('T')[0],
  };
}

function mapBid(row: Record<string, any>, profileMap: Map<string, UserProfile>): Bid {
  const vendor = profileMap.get(row.vendor_id);
  return {
    id: row.id,
    requirementId: row.requirement_id,
    vendorId: row.vendor_id,
    vendorName: vendor?.name ?? 'Vendor',
    vendorVerified: Boolean(vendor?.isVerified),
    pricePerUnit: Number(row.price_per_unit),
    totalAmount: Number(row.total_amount),
    deliveryTimelineDays: Number(row.delivery_timeline_days),
    warrantyYears: Number(row.warranty_years ?? 0),
    vendorNotes: row.vendor_notes ?? null,
    rating: Number(vendor?.rating ?? 5.0),
    status: row.status,
    dateSubmitted: String(row.created_at || '').split('T')[0],
  };
}

function mapDisposalLog(row: Record<string, any>, profileMap: Map<string, UserProfile>): DisposalLog {
  const org = profileMap.get(row.org_id);
  const recycler = profileMap.get(row.recycler_id);
  return {
    id: row.id,
    requirementId: row.requirement_id,
    orgId: row.org_id,
    orgName: org?.name ?? 'Organization',
    recyclerId: row.recycler_id,
    recyclerName: recycler?.name ?? 'Recycler',
    recyclerVerified: Boolean(recycler?.isVerified),
    categoryName: row.category_name,
    quantity: Number(row.quantity),
    ewasteBreakdown: row.ewaste_breakdown || {
      totalKg: Number(row.toxic_waste_diverted_kg ?? 0),
      metalsKg: 0,
      plasticsKg: 0,
      hazardousKg: 0,
      hazardTags: [],
    },
    toxicWasteDivertedKg: Number(row.toxic_waste_diverted_kg ?? 0),
    status: row.status,
    certificateIssued: Boolean(row.certificate_issued),
    certificateCode: row.certificate_code ?? null,
    lastUpdated: String(row.last_updated || '').split('T')[0],
  };
}

function mapSavedAnalysis(row: Record<string, any>): SavedAnalysis {
  return {
    id: row.id,
    orgId: row.org_id,
    title: row.title,
    categoryId: row.category_id ?? null,
    categorySnapshot: row.category_snapshot,
    inputValues: row.input_values || {},
    projectedMetrics: row.projected_metrics,
    horizonYears: Number(row.horizon_years ?? 5),
    notes: row.notes ?? null,
    createdAt: String(row.created_at || ''),
    updatedAt: String(row.updated_at || ''),
  };
}

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isDemoMode, setIsDemoMode] = useState<boolean>(() => {
    return sessionStorage.getItem(SANDBOX_STORAGE_KEY) !== null;
  });

  const [sandbox, setSandbox] = useState<SandboxState>(() => {
    const saved = sessionStorage.getItem(SANDBOX_STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as Partial<SandboxState>;
        const defaults = createInitialSandboxState();
        return {
          ...defaults,
          ...parsed,
          savedAnalyses: parsed.savedAnalyses ?? defaults.savedAnalyses,
        };
      } catch {
        return createInitialSandboxState();
      }
    }
    return createInitialSandboxState();
  });

  // Live Supabase state
  const [isLoading, setIsLoading] = useState<boolean>(isSupabaseConfigured);
  const [liveUser, setLiveUser] = useState<UserProfile | null>(null);
  const [liveUsers, setLiveUsers] = useState<UserProfile[]>([]);
  const [liveCategories, setLiveCategories] = useState<Category[]>(
    isSupabaseConfigured ? [] : initialCategories
  );
  const [liveRequirements, setLiveRequirements] = useState<Requirement[]>([]);
  const [liveBids, setLiveBids] = useState<Bid[]>([]);
  const [liveDisposalLogs, setLiveDisposalLogs] = useState<DisposalLog[]>([]);
  const [liveSavedAnalyses, setLiveSavedAnalyses] = useState<SavedAnalysis[]>([]);
  const [publicStats, setPublicStats] = useState<PublicImpactStats>({
    eWasteRecycledKg: 0,
    co2PreventedTons: 0,
    electricityMoneySavedInr: 0,
    partnerCount: 0,
    completedUpgrades: 0,
  });

  useEffect(() => {
    if (isDemoMode) {
      sessionStorage.setItem(SANDBOX_STORAGE_KEY, JSON.stringify(sandbox));
    }
  }, [isDemoMode, sandbox]);

  const loadLivePublicData = useCallback(async () => {
    if (!supabase) {
      setLiveCategories(initialCategories);
      return;
    }
    const [catRes, statsRes] = await Promise.all([
      supabase.from('categories').select('*').order('created_at', { ascending: true }),
      supabase.rpc('get_public_impact_stats'),
    ]);
    if (!catRes.error && catRes.data) {
      setLiveCategories(catRes.data.map(mapCategory));
    }
    if (!statsRes.error && statsRes.data && typeof statsRes.data === 'object') {
      const s = statsRes.data as Record<string, unknown>;
      setPublicStats({
        eWasteRecycledKg: Number(s.eWasteRecycledKg ?? 0),
        co2PreventedTons: Number(s.co2PreventedTons ?? 0),
        electricityMoneySavedInr: Number(s.electricityMoneySavedInr ?? 0),
        partnerCount: Number(s.partnerCount ?? 0),
        completedUpgrades: Number(s.completedUpgrades ?? 0),
      });
    }
  }, []);

  const loadLiveSessionData = useCallback(
    async (userId: string | null) => {
      if (!supabase) {
        setIsLoading(false);
        return;
      }
      setIsLoading(true);
      try {
        await loadLivePublicData();

        if (!userId) {
          setLiveUser(null);
          setLiveUsers([]);
          setLiveRequirements([]);
          setLiveBids([]);
          setLiveDisposalLogs([]);
          setLiveSavedAnalyses([]);
          return;
        }

        const [profilesRes, reqsRes, bidsRes, logsRes] = await Promise.all([
          supabase.from('profiles').select('*').order('created_at', { ascending: true }),
          supabase.from('requirements').select('*').order('created_at', { ascending: false }),
          supabase.from('bids').select('*').order('created_at', { ascending: false }),
          supabase.from('disposal_logs').select('*').order('last_updated', { ascending: false }),
        ]);

        const rawProfiles = (profilesRes.data || []).map(mapProfile);
        const nameLookup = new Map(rawProfiles.map((p) => [p.id, p.name]));
        const mappedProfiles = rawProfiles.map((p) => ({
          ...p,
          verifiedByName: p.verifiedBy ? nameLookup.get(p.verifiedBy) ?? null : null,
        }));
        const profileMap = new Map(mappedProfiles.map((p) => [p.id, p]));
        const me = profileMap.get(userId) || null;

        setLiveUser(me);
        setLiveUsers(mappedProfiles);
        setLiveRequirements((reqsRes.data || []).map((r) => mapRequirement(r, profileMap)));
        setLiveBids((bidsRes.data || []).map((b) => mapBid(b, profileMap)));
        setLiveDisposalLogs((logsRes.data || []).map((l) => mapDisposalLog(l, profileMap)));

        if (me?.role === 'Organization') {
          const { data: savedRows } = await supabase
            .from('saved_analyses')
            .select('*')
            .order('created_at', { ascending: false });
          setLiveSavedAnalyses((savedRows || []).map(mapSavedAnalysis));
        } else {
          setLiveSavedAnalyses([]);
        }
      } finally {
        setIsLoading(false);
      }
    },
    [loadLivePublicData]
  );

  useEffect(() => {
    if (!supabase) {
      setIsLoading(false);
      return;
    }

    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      loadLiveSessionData(data.session?.user.id ?? null);
    });

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      loadLiveSessionData(session?.user.id ?? null);
    });

    return () => {
      mounted = false;
      authListener.subscription.unsubscribe();
    };
  }, [loadLiveSessionData]);

  const refreshData = useCallback(async () => {
    if (isDemoMode || !supabase) return;
    const { data } = await supabase.auth.getSession();
    await loadLiveSessionData(data.session?.user.id ?? null);
  }, [isDemoMode, loadLiveSessionData]);

  // Auth actions
  const login = async (email: string, password: string): Promise<ActionResult> => {
    if (!supabase) {
      return {
        error:
          'Supabase is not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local, or use Guest Demo Mode.',
      };
    }
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) return { error: error.message };
    setIsDemoMode(false);
    sessionStorage.removeItem(SANDBOX_STORAGE_KEY);
    await loadLiveSessionData(data.user?.id ?? null);
    return {};
  };

  const signup = async (
    name: string,
    email: string,
    password: string,
    role: Exclude<UserRole, 'Admin' | 'Verifier'>
  ): Promise<ActionResult> => {
    if (!supabase) {
      return {
        error:
          'Supabase is not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local, or use Guest Demo Mode.',
      };
    }
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          name: name.trim(),
          role,
        },
      },
    });
    if (error) return { error: error.message };

    if (!data.session) {
      return { needsEmailConfirmation: true };
    }

    setIsDemoMode(false);
    sessionStorage.removeItem(SANDBOX_STORAGE_KEY);
    await loadLiveSessionData(data.session.user.id);
    return {};
  };

  const sendPasswordReset = async (email: string): Promise<ActionResult> => {
    if (!supabase) {
      return { error: 'Supabase is not configured yet.' };
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: window.location.origin + import.meta.env.BASE_URL,
    });
    if (error) return { error: error.message };
    return {};
  };

  const logout = async () => {
    if (isDemoMode) {
      setSandbox((prev) => ({ ...prev, currentUserId: null }));
      return;
    }
    if (supabase) {
      await supabase.auth.signOut();
    }
    setLiveUser(null);
  };

  // Demo mode actions
  const enterDemoMode = (initialRole: UserRole | 'Guest' = 'Guest') => {
    const fresh = createInitialSandboxState();
    if (initialRole !== 'Guest') {
      const target =
        fresh.users.find((u) => u.role === initialRole && u.isVerified) ||
        fresh.users.find((u) => u.role === initialRole);
      fresh.currentUserId = target?.id ?? null;
    }
    setSandbox(fresh);
    setIsDemoMode(true);
  };

  const exitDemoMode = () => {
    setIsDemoMode(false);
    sessionStorage.removeItem(SANDBOX_STORAGE_KEY);
  };

  const setDemoRole = (role: UserRole | 'Guest') => {
    if (!isDemoMode) return;
    setSandbox((prev) => {
      if (role === 'Guest') return { ...prev, currentUserId: null };
      const target =
        prev.users.find((u) => u.role === role && u.isVerified) ||
        prev.users.find((u) => u.role === role);
      return { ...prev, currentUserId: target?.id ?? null };
    });
  };

  // Active state views depending on Live vs Sandbox mode
  const currentUser = useMemo(() => {
    if (isDemoMode) {
      return sandbox.users.find((u) => u.id === sandbox.currentUserId) || null;
    }
    return liveUser;
  }, [isDemoMode, sandbox.users, sandbox.currentUserId, liveUser]);

  const users = isDemoMode ? sandbox.users : liveUsers;
  const categories = isDemoMode ? sandbox.categories : liveCategories;
  const activeCategories = useMemo(() => categories.filter((c) => c.isActive), [categories]);
  const requirements = isDemoMode ? sandbox.requirements : liveRequirements;
  const bids = isDemoMode ? sandbox.bids : liveBids;
  const disposalLogs = isDemoMode ? sandbox.disposalLogs : liveDisposalLogs;
  const savedAnalyses = useMemo(() => {
    if (!currentUser || currentUser.role !== 'Organization') return [];
    const list = isDemoMode ? (sandbox.savedAnalyses ?? []) : liveSavedAnalyses;
    return list.filter((item) => item.orgId === currentUser.id);
  }, [currentUser, isDemoMode, sandbox.savedAnalyses, liveSavedAnalyses]);

  const recyclers = useMemo(() => {
    return users
      .filter((u) => u.role === 'Recycler')
      .sort((a, b) => Number(b.isVerified) - Number(a.isVerified) || a.name.localeCompare(b.name));
  }, [users]);

  // Admin / Verifier: Trust badge toggle
  const setPartnerVerification = async (
    userId: string,
    isVerified: boolean,
    notes?: string
  ): Promise<ActionResult> => {
    if (!currentUser || (currentUser.role !== 'Admin' && currentUser.role !== 'Verifier')) {
      return { error: 'Only Admins or Verifiers can manage Verified badges.' };
    }
    if (isDemoMode) {
      setSandbox((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === userId
            ? {
                ...u,
                isVerified,
                verifiedAt: isVerified ? new Date().toISOString() : null,
                verifiedBy: isVerified ? currentUser.id : null,
                verifiedByName: isVerified ? currentUser.name : null,
                verificationNotes: notes ?? u.verificationNotes ?? null,
              }
            : u
        ),
        requirements: prev.requirements.map((r) =>
          r.orgId === userId ? { ...r, orgVerified: isVerified } : r
        ),
        bids: prev.bids.map((b) =>
          b.vendorId === userId ? { ...b, vendorVerified: isVerified } : b
        ),
        disposalLogs: prev.disposalLogs.map((l) =>
          l.recyclerId === userId ? { ...l, recyclerVerified: isVerified } : l
        ),
      }));
      return {};
    }
    if (!supabase) return { error: 'Supabase not configured.' };
    const { error } = await supabase.rpc('set_partner_verification', {
      p_user_id: userId,
      p_is_verified: isVerified,
      p_notes: notes ?? null,
    });
    if (error) return { error: error.message };
    await refreshData();
    return {};
  };

  // Admin: Delegate Verifier / Admin staff roles
  const setStaffRole = async (userId: string, newRole: UserRole): Promise<ActionResult> => {
    if (!currentUser || currentUser.role !== 'Admin') {
      return { error: 'Only Admins can assign or revoke staff roles.' };
    }
    if (userId === currentUser.id && newRole !== 'Admin') {
      return { error: 'You cannot remove your own Admin role.' };
    }
    if (isDemoMode) {
      setSandbox((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === userId
            ? {
                ...u,
                role: newRole,
                isVerified: newRole === 'Admin' || newRole === 'Verifier' ? true : u.isVerified,
                verifiedAt:
                  newRole === 'Admin' || newRole === 'Verifier'
                    ? new Date().toISOString()
                    : u.verifiedAt,
                verifiedBy:
                  newRole === 'Admin' || newRole === 'Verifier' ? currentUser.id : u.verifiedBy,
                verifiedByName:
                  newRole === 'Admin' || newRole === 'Verifier'
                    ? currentUser.name
                    : u.verifiedByName,
              }
            : u
        ),
      }));
      return {};
    }
    if (!supabase) return { error: 'Supabase not configured.' };
    const { error } = await supabase.rpc('set_staff_role', {
      p_user_id: userId,
      p_new_role: newRole,
    });
    if (error) return { error: error.message };
    await refreshData();
    return {};
  };

  // Admin: Goods management
  const addCategory = async (categoryData: Omit<Category, 'id'>): Promise<ActionResult> => {
    if (!currentUser || currentUser.role !== 'Admin') {
      return { error: 'Only Admins can add new goods categories.' };
    }
    if (isDemoMode) {
      const newCategory: Category = {
        ...categoryData,
        id: 'cat_' + Math.random().toString(36).substring(2, 9),
      };
      setSandbox((prev) => ({ ...prev, categories: [...prev.categories, newCategory] }));
      return {};
    }
    if (!supabase) return { error: 'Supabase not configured.' };
    const { error } = await supabase.from('categories').insert({
      slug: categoryData.slug,
      name: categoryData.name,
      archetype: categoryData.archetype,
      legacy_name: categoryData.legacyName,
      upgrade_name: categoryData.upgradeName,
      unit_label: categoryData.unitLabel,
      specs: categoryData.specs,
      user_input_schema: categoryData.userInputSchema,
      unit_cost: categoryData.unitCost,
      lifespan_years: categoryData.lifespanYears,
      legacy_maint_cost_yr: categoryData.legacyMaintCostYr,
      upgrade_maint_cost_yr: categoryData.upgradeMaintCostYr,
      ewaste_breakdown: categoryData.ewasteBreakdown,
      is_active: categoryData.isActive,
      created_by: currentUser.id,
    });
    if (error) return { error: error.message };
    await refreshData();
    return {};
  };

  const updateCategory = async (
    categoryId: string,
    updates: Partial<Omit<Category, 'id'>>
  ): Promise<ActionResult> => {
    if (!currentUser || currentUser.role !== 'Admin') {
      return { error: 'Only Admins can update goods categories.' };
    }
    if (isDemoMode) {
      setSandbox((prev) => ({
        ...prev,
        categories: prev.categories.map((c) => (c.id === categoryId ? { ...c, ...updates } : c)),
      }));
      return {};
    }
    if (!supabase) return { error: 'Supabase not configured.' };
    const payload: Record<string, any> = {};
    if (updates.name !== undefined) payload.name = updates.name;
    if (updates.legacyName !== undefined) payload.legacy_name = updates.legacyName;
    if (updates.upgradeName !== undefined) payload.upgrade_name = updates.upgradeName;
    if (updates.unitLabel !== undefined) payload.unit_label = updates.unitLabel;
    if (updates.specs !== undefined) payload.specs = updates.specs;
    if (updates.userInputSchema !== undefined) payload.user_input_schema = updates.userInputSchema;
    if (updates.unitCost !== undefined) payload.unit_cost = updates.unitCost;
    if (updates.lifespanYears !== undefined) payload.lifespan_years = updates.lifespanYears;
    if (updates.legacyMaintCostYr !== undefined) payload.legacy_maint_cost_yr = updates.legacyMaintCostYr;
    if (updates.upgradeMaintCostYr !== undefined) payload.upgrade_maint_cost_yr = updates.upgradeMaintCostYr;
    if (updates.ewasteBreakdown !== undefined) payload.ewaste_breakdown = updates.ewasteBreakdown;
    if (updates.isActive !== undefined) payload.is_active = updates.isActive;

    const { error } = await supabase.from('categories').update(payload).eq('id', categoryId);
    if (error) return { error: error.message };
    await refreshData();
    return {};
  };

  const toggleCategoryActive = async (categoryId: string, isActive: boolean): Promise<ActionResult> => {
    return updateCategory(categoryId, { isActive });
  };

  // Organization: Save calculator analysis snapshot for future reuse
  const saveAnalysis = async (
    title: string,
    category: Category,
    inputValues: CalculatorInputs,
    horizonYears: number,
    notes?: string
  ): Promise<ActionResult> => {
    if (!currentUser || currentUser.role !== 'Organization') {
      return { error: 'Only registered Organization accounts can save analysis reports.' };
    }
    const trimmedTitle = title.trim() || `${category.name} Upgrade Analysis`;
    const calc = calculateSavings(category, inputValues, horizonYears);
    const projectedMetrics = {
      annualSavings: calc.annualSavings,
      breakevenYears: calc.breakevenYears,
      co2OffsetTons: calc.co2OffsetTons,
      eWasteWeightKg: calc.eWasteWeightKg,
      eWasteBreakdown: calc.eWasteBreakdown,
      capex: calc.capex,
      fiveYearSavings: calc.fiveYearSavings,
    };

    if (isDemoMode) {
      const nowIso = new Date().toISOString();
      const newSaved: SavedAnalysis = {
        id: 'sa_' + Math.random().toString(36).substring(2, 9),
        orgId: currentUser.id,
        title: trimmedTitle,
        categoryId: category.id,
        categorySnapshot: structuredClone(category),
        inputValues: { ...inputValues },
        projectedMetrics,
        horizonYears: calc.horizonYears,
        notes: notes?.trim() || null,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      setSandbox((prev) => ({
        ...prev,
        savedAnalyses: [newSaved, ...(prev.savedAnalyses ?? [])],
      }));
      return {};
    }

    if (!supabase) return { error: 'Supabase not configured.' };

    const { error } = await supabase.from('saved_analyses').insert({
      org_id: currentUser.id,
      title: trimmedTitle,
      category_id: category.id,
      category_snapshot: category,
      input_values: inputValues,
      projected_metrics: projectedMetrics,
      horizon_years: calc.horizonYears,
      notes: notes?.trim() || null,
    });
    if (error) return { error: error.message };
    await refreshData();
    return {};
  };

  const deleteSavedAnalysis = async (analysisId: string): Promise<ActionResult> => {
    if (!currentUser || currentUser.role !== 'Organization') {
      return { error: 'Only registered Organization accounts can delete saved analyses.' };
    }

    if (isDemoMode) {
      setSandbox((prev) => ({
        ...prev,
        savedAnalyses: (prev.savedAnalyses ?? []).filter(
          (item) => !(item.id === analysisId && item.orgId === currentUser.id)
        ),
      }));
      return {};
    }

    if (!supabase) return { error: 'Supabase not configured.' };

    const { error } = await supabase
      .from('saved_analyses')
      .delete()
      .eq('id', analysisId)
      .eq('org_id', currentUser.id);
    if (error) return { error: error.message };
    await refreshData();
    return {};
  };

  // Organization: Post requirement (snapshots category & metrics)
  const postRequirement = async (
    category: Category,
    inputValues: CalculatorInputs
  ): Promise<ActionResult> => {
    if (!currentUser || currentUser.role !== 'Organization') {
      return { error: 'Please sign in as an Organization to post requirements.' };
    }
    const calc = calculateSavings(category, inputValues);
    const projectedMetrics = {
      annualSavings: calc.annualSavings,
      breakevenYears: calc.breakevenYears,
      co2OffsetTons: calc.co2OffsetTons,
      eWasteWeightKg: calc.eWasteWeightKg,
      eWasteBreakdown: calc.eWasteBreakdown,
      capex: calc.capex,
      fiveYearSavings: calc.fiveYearSavings,
    };

    if (isDemoMode) {
      const newReq: Requirement = {
        id: 'r_' + Math.random().toString(36).substring(2, 9),
        orgId: currentUser.id,
        orgName: currentUser.name,
        orgVerified: currentUser.isVerified,
        categoryId: category.id,
        categorySnapshot: structuredClone(category),
        inputValues: { ...inputValues },
        projectedMetrics,
        status: 'Open',
        datePosted: new Date().toISOString().split('T')[0],
      };
      setSandbox((prev) => ({ ...prev, requirements: [newReq, ...prev.requirements] }));
      return {};
    }
    if (!supabase) return { error: 'Supabase not configured.' };

    const { error } = await supabase.from('requirements').insert({
      org_id: currentUser.id,
      category_id: category.id,
      category_snapshot: category,
      input_values: inputValues,
      projected_metrics: projectedMetrics,
      status: 'Open',
    });
    if (error) return { error: error.message };
    await refreshData();
    return {};
  };

  const cancelRequirement = async (requirementId: string): Promise<ActionResult> => {
    if (!currentUser || currentUser.role !== 'Organization') {
      return { error: 'Only Organizations can cancel requirements.' };
    }
    if (isDemoMode) {
      setSandbox((prev) => ({
        ...prev,
        requirements: prev.requirements.map((r) =>
          r.id === requirementId && r.orgId === currentUser.id && (r.status === 'Open' || r.status === 'Bidding')
            ? { ...r, status: 'Cancelled' }
            : r
        ),
        bids: prev.bids.map((b) =>
          b.requirementId === requirementId && b.status === 'Pending' ? { ...b, status: 'Rejected' } : b
        ),
      }));
      return {};
    }
    if (!supabase) return { error: 'Supabase not configured.' };
    const { error } = await supabase
      .from('requirements')
      .update({ status: 'Cancelled' })
      .eq('id', requirementId);
    if (error) return { error: error.message };
    await refreshData();
    return {};
  };

  // Vendor: Submit bid
  const submitBid = async (
    requirementId: string,
    pricePerUnit: number,
    deliveryTimelineDays: number,
    warrantyYears: number,
    vendorNotes?: string
  ): Promise<ActionResult> => {
    if (!currentUser || currentUser.role !== 'Vendor') {
      return { error: 'Only signed-in Vendors can submit bids.' };
    }
    if (pricePerUnit <= 0 || deliveryTimelineDays < 1) {
      return { error: 'Unit price and delivery timeline must be positive.' };
    }
    if (isDemoMode) {
      const req = sandbox.requirements.find((r) => r.id === requirementId);
      if (!req || (req.status !== 'Open' && req.status !== 'Bidding')) {
        return { error: 'This requirement is no longer accepting bids.' };
      }
      if (sandbox.bids.some((b) => b.requirementId === requirementId && b.vendorId === currentUser.id)) {
        return { error: 'You have already submitted a bid for this requirement.' };
      }
      const qty = Math.max(1, req.inputValues.quantity || 1);
      const newBid: Bid = {
        id: 'b_' + Math.random().toString(36).substring(2, 9),
        requirementId,
        vendorId: currentUser.id,
        vendorName: currentUser.name,
        vendorVerified: currentUser.isVerified,
        pricePerUnit,
        totalAmount: Math.round(pricePerUnit * qty),
        deliveryTimelineDays,
        warrantyYears,
        vendorNotes: vendorNotes || null,
        rating: currentUser.rating,
        status: 'Pending',
        dateSubmitted: new Date().toISOString().split('T')[0],
      };
      setSandbox((prev) => ({
        ...prev,
        bids: [newBid, ...prev.bids],
        requirements: prev.requirements.map((r) =>
          r.id === requirementId && r.status === 'Open' ? { ...r, status: 'Bidding' } : r
        ),
      }));
      return {};
    }
    if (!supabase) return { error: 'Supabase not configured.' };
    const { error } = await supabase.rpc('submit_bid', {
      p_requirement_id: requirementId,
      p_price_per_unit: pricePerUnit,
      p_delivery_timeline_days: deliveryTimelineDays,
      p_warranty_years: warrantyYears,
      p_vendor_notes: vendorNotes ?? null,
    });
    if (error) return { error: error.message };
    await refreshData();
    return {};
  };

  // Organization: Accept bid + choose specific Recycler
  const acceptBid = async (
    requirementId: string,
    bidId: string,
    recyclerId: string
  ): Promise<ActionResult> => {
    if (!currentUser || currentUser.role !== 'Organization') {
      return { error: 'Only Organizations can accept bids.' };
    }
    if (!recyclerId) {
      return { error: 'Please select a Recycler for legacy hardware disposal.' };
    }

    if (isDemoMode) {
      const req = sandbox.requirements.find((r) => r.id === requirementId);
      const bid = sandbox.bids.find((b) => b.id === bidId && b.requirementId === requirementId);
      const recycler = sandbox.users.find((u) => u.id === recyclerId && u.role === 'Recycler');
      if (!req || req.orgId !== currentUser.id || (req.status !== 'Open' && req.status !== 'Bidding')) {
        return { error: 'Requirement cannot be fulfilled.' };
      }
      if (!bid || bid.status !== 'Pending') {
        return { error: 'Selected bid is no longer pending.' };
      }
      if (!recycler) {
        return { error: 'Please choose a valid registered Recycler.' };
      }

      const qty = Math.max(1, req.inputValues.quantity || 1);
      const newLog: DisposalLog = {
        id: 'dl_' + Math.random().toString(36).substring(2, 9),
        requirementId,
        orgId: currentUser.id,
        orgName: currentUser.name,
        recyclerId: recycler.id,
        recyclerName: recycler.name,
        recyclerVerified: recycler.isVerified,
        categoryName: req.categorySnapshot.name,
        quantity: qty,
        ewasteBreakdown: req.projectedMetrics.eWasteBreakdown,
        toxicWasteDivertedKg: req.projectedMetrics.eWasteWeightKg,
        status: 'Dismantling',
        certificateIssued: false,
        certificateCode: null,
        lastUpdated: new Date().toISOString().split('T')[0],
      };

      setSandbox((prev) => ({
        ...prev,
        requirements: prev.requirements.map((r) =>
          r.id === requirementId ? { ...r, status: 'Fulfilled' } : r
        ),
        bids: prev.bids.map((b) =>
          b.requirementId === requirementId
            ? { ...b, status: b.id === bidId ? 'Accepted' : 'Rejected' }
            : b
        ),
        disposalLogs: [newLog, ...prev.disposalLogs],
      }));
      return {};
    }

    if (!supabase) return { error: 'Supabase not configured.' };
    const { error } = await supabase.rpc('accept_bid', {
      p_requirement_id: requirementId,
      p_bid_id: bidId,
      p_recycler_id: recyclerId,
    });
    if (error) return { error: error.message };
    await refreshData();
    return {};
  };

  // Recycler: Update disposal status
  const updateDisposalStatus = async (
    logId: string,
    status: DisposalLog['status']
  ): Promise<ActionResult> => {
    if (!currentUser || currentUser.role !== 'Recycler') {
      return { error: 'Only Recyclers can update disposal status.' };
    }
    if (isDemoMode) {
      setSandbox((prev) => ({
        ...prev,
        disposalLogs: prev.disposalLogs.map((l) =>
          l.id === logId && l.recyclerId === currentUser.id
            ? { ...l, status, lastUpdated: new Date().toISOString().split('T')[0] }
            : l
        ),
      }));
      return {};
    }
    if (!supabase) return { error: 'Supabase not configured.' };
    const { error } = await supabase.from('disposal_logs').update({ status }).eq('id', logId);
    if (error) return { error: error.message };
    await refreshData();
    return {};
  };

  // Recycler: Issue ESG certificate
  const issueCertificate = async (logId: string): Promise<ActionResult> => {
    if (!currentUser || currentUser.role !== 'Recycler') {
      return { error: 'Only Recyclers can issue ESG certificates.' };
    }
    if (isDemoMode) {
      const code = 'CERT-' + logId.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 8);
      setSandbox((prev) => ({
        ...prev,
        disposalLogs: prev.disposalLogs.map((l) =>
          l.id === logId && l.recyclerId === currentUser.id && l.status === 'Recycled'
            ? {
                ...l,
                certificateIssued: true,
                certificateCode: code,
                lastUpdated: new Date().toISOString().split('T')[0],
              }
            : l
        ),
      }));
      return {};
    }
    if (!supabase) return { error: 'Supabase not configured.' };
    const { error } = await supabase
      .from('disposal_logs')
      .update({ certificate_issued: true })
      .eq('id', logId);
    if (error) return { error: error.message };
    await refreshData();
    return {};
  };

  return (
    <DataContext.Provider
      value={{
        isDemoMode,
        isSupabaseConfigured,
        isLoading,
        currentUser,
        users,
        recyclers,
        categories,
        activeCategories,
        requirements,
        bids,
        disposalLogs,
        savedAnalyses,
        publicStats,
        login,
        signup,
        sendPasswordReset,
        logout,
        enterDemoMode,
        exitDemoMode,
        setDemoRole,
        setPartnerVerification,
        setStaffRole,
        addCategory,
        updateCategory,
        toggleCategoryActive,
        postRequirement,
        cancelRequirement,
        saveAnalysis,
        deleteSavedAnalysis,
        submitBid,
        acceptBid,
        updateDisposalStatus,
        issueCertificate,
        refreshData,
      }}
    >
      {children}
    </DataContext.Provider>
  );
};

export const useData = () => {
  const ctx = useContext(DataContext);
  if (!ctx) {
    throw new Error('useData must be used within a DataProvider');
  }
  return ctx;
};
