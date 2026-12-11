'use client';

import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import {
  Sparkles, HeartHandshake, HardHat,
  MapPin, ShieldAlert, CheckCircle2, Star, User, LogOut,
  Clock, X, Loader2, Bell, CheckCheck, FileText,
  Settings, ChevronDown, ChevronUp, Filter, CheckCircle, AlertTriangle, Trash2, HelpCircle, AlertOctagon, ArrowLeft, ArrowRight, Check,
  Mail, Phone, Briefcase, Search, Copy, Bookmark, Wrench, Zap
} from 'lucide-react';

const SLOVENIAN_CITIES = [
  'Ljubljana', 'Maribor', 'Celje', 'Kranj', 'Koper', 'Novo mesto',
  'Velenje', 'Nova Gorica', 'Ptuj', 'Murska Sobota', 'Slovenska Bistrica',
  'Oplotnica', 'Domžale', 'Kamnik', 'Škofja Loka', 'Izola', 'Postojna', 'Slovenj Gradec'
];

const SERVICE_CATEGORIES = [
  'Vodovod in ogrevanje',
  'Elektroinštalacije',
  'Slikopleskarstvo in fasaderstvo',
  'Mizarstvo in montaža pohištva',
  'Keramičarstvo in talne obloge',
  'Zidarstvo in gradbena dela',
  'Krovstvo in kleparstvo',
  'Urejanje okolice in vrtnarjenje',
  'Čiščenje in vzdrževanje',
  'Selitve in prevozi',
  'Ključavničarstvo in okna/vrata',
  'Hišna popravila (hišnik)',
];

const CITY_GPS: Record<string, { lat: number; lon: number }> = {
  'Izola': { lat: 45.5369, lon: 13.6619 },
  'Koper': { lat: 45.5481, lon: 13.7302 },
  'Nova Gorica': { lat: 45.9560, lon: 13.6484 },
  'Postojna': { lat: 45.7744, lon: 14.2153 },
  'Škofja Loka': { lat: 46.1655, lon: 14.3063 },
  'Kranj': { lat: 46.2389, lon: 14.3556 },
  'Ljubljana': { lat: 46.0569, lon: 14.5058 },
  'Domžale': { lat: 46.1377, lon: 14.5937 },
  'Kamnik': { lat: 46.2259, lon: 14.6121 },
  'Novo mesto': { lat: 45.8040, lon: 15.1689 },
  'Slovenj Gradec': { lat: 46.5103, lon: 15.0804 },
  'Velenje': { lat: 46.3592, lon: 15.1103 },
  'Celje': { lat: 46.2397, lon: 15.2677 },
  'Oplotnica': { lat: 46.3878, lon: 15.4467 },
  'Slovenska Bistrica': { lat: 46.3928, lon: 15.5744 },
  'Maribor': { lat: 46.5547, lon: 15.6459 },
  'Ptuj': { lat: 46.4201, lon: 15.8702 },
  'Murska Sobota': { lat: 46.6625, lon: 16.1664 },
};

function projectToSimpleMaps(lat: number, lon: number): { x: number; y: number } {
  const x = 90.9 + (lon - 13.522763280110672) * 288.6254;
  const y = 600.4 - (lat - 45.49565304922817) * 416.5784;
  return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
}

// KOMPONENTA: ISKALNI SPUDSTNI MENI ZA IZBIRO KRAJA (filtrira ob vnosu npr. "N" -> Novo mesto, Nova Gorica)
function CitySearchSelect({
  value,
  onChange,
  includeAllOption = false,
  allLabel = 'Vsi kraji',
  showPinIcon = false,
  className = '',
}: {
  value: string;
  onChange: (val: string) => void;
  includeAllOption?: boolean;
  allLabel?: string;
  showPinIcon?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery('');
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const q = query.trim().toLowerCase();
  const matchingCities = SLOVENIAN_CITIES.filter((c) => c.toLowerCase().includes(q)).sort((a, b) => {
    if (!q) return 0;
    const aStarts = a.toLowerCase().startsWith(q) ? 0 : 1;
    const bStarts = b.toLowerCase().startsWith(q) ? 0 : 1;
    return aStarts - bStarts || a.localeCompare(b, 'sl');
  });

  const displayLabel = value === 'ALL' ? allLabel : value;

  return (
    <div ref={wrapperRef} className={`relative ${className}`}>
      <div
        onClick={() => {
          setOpen(true);
          setQuery('');
          setTimeout(() => inputRef.current?.focus(), 0);
        }}
        className="flex items-center justify-between gap-1.5 px-3 py-2 rounded-xl border border-zinc-200 bg-white text-sm text-zinc-800 cursor-pointer hover:border-zinc-300 transition"
      >
        <div className="flex items-center gap-1.5 flex-1 min-w-0">
          {showPinIcon && <MapPin className="w-4 h-4 text-[#235d39] shrink-0" />}
          {open ? (
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  if (matchingCities.length > 0) {
                    onChange(matchingCities[0]);
                    setOpen(false);
                    setQuery('');
                  } else if (includeAllOption && allLabel.toLowerCase().includes(q)) {
                    onChange('ALL');
                    setOpen(false);
                    setQuery('');
                  }
                } else if (e.key === 'Escape') {
                  setOpen(false);
                  setQuery('');
                }
              }}
              placeholder={displayLabel}
              className="w-full bg-transparent border-0 p-0 text-sm font-medium text-zinc-900 placeholder:text-zinc-400 focus:ring-0 focus:outline-none"
            />
          ) : (
            <span className="font-medium truncate">{displayLabel}</span>
          )}
        </div>
        <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
      </div>

      {open && (
        <div className="absolute left-0 mt-1.5 w-full min-w-[200px] max-h-56 overflow-y-auto bg-white rounded-xl border border-zinc-200 shadow-lg z-50 py-1">
          {includeAllOption && (!q || allLabel.toLowerCase().includes(q)) && (
            <button
              type="button"
              onClick={() => {
                onChange('ALL');
                setOpen(false);
                setQuery('');
              }}
              className={`w-full px-3 py-2 text-left text-xs sm:text-sm flex items-center justify-between hover:bg-zinc-50 ${
                value === 'ALL' ? 'font-semibold text-[#235d39] bg-[#235d39]/5' : 'text-zinc-700'
              }`}
            >
              <span>{allLabel}</span>
              {value === 'ALL' && <Check className="w-3.5 h-3.5 text-[#235d39]" />}
            </button>
          )}

          {matchingCities.length === 0 ? (
            <div className="px-3 py-2.5 text-xs text-zinc-400">Ni najdenih krajev.</div>
          ) : (
            matchingCities.map((c) => {
              const isSelected = value === c;
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => {
                    onChange(c);
                    setOpen(false);
                    setQuery('');
                  }}
                  className={`w-full px-3 py-2 text-left text-xs sm:text-sm flex items-center justify-between hover:bg-zinc-50 ${
                    isSelected ? 'font-semibold text-[#235d39] bg-[#235d39]/5' : 'text-zinc-700'
                  }`}
                >
                  <span>{c}</span>
                  {isSelected && <Check className="w-3.5 h-3.5 text-[#235d39]" />}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

interface Profile {
  id: string;
  email: string;
  role: 'user' | 'contractor';
  full_name: string;
  company_name?: string;
  tax_id?: string;
  city: string;
  phone?: string;
  bio: string;
  skills: string[];
  available_for_neighbor_help: boolean;
  is_verified: boolean;
  is_registered?: boolean;
  created_at: string;
}

const TEST_COMPANIES: Profile[] = [
  {
    id: 'test-company-1',
    email: '',
    role: 'contractor',
    full_name: '',
    company_name: 'Vodovod in ogrevanje Novak s.p.',
    tax_id: '54829103',
    city: 'Oplotnica',
    phone: '',
    bio: 'Hitra popravila vodovodnih inštalacij, menjava ventilov, sifonov, bojlerjev in radiatorjev v Oplotnici ter okolici.',
    skills: ['Vodovod in ogrevanje', 'Hišna popravila (hišnik)'],
    available_for_neighbor_help: false,
    is_verified: false,
    is_registered: false,
    created_at: '2026-01-10T10:00:00Z',
  },
  {
    id: 'test-company-2',
    email: '',
    role: 'contractor',
    full_name: '',
    company_name: 'Elektro Kovač d.o.o.',
    tax_id: '73910482',
    city: 'Slovenska Bistrica',
    phone: '',
    bio: 'Elektroinštalacije v stanovanjskih hišah, menjava varovalk, vtičnic, stikal in priklop gospodinjskih aparatov.',
    skills: ['Elektroinštalacije', 'Hišna popravila (hišnik)'],
    available_for_neighbor_help: false,
    is_verified: false,
    is_registered: false,
    created_at: '2026-01-12T10:00:00Z',
  },
  {
    id: 'test-company-3',
    email: '',
    role: 'contractor',
    full_name: '',
    company_name: 'Slikopleskarstvo Horvat s.p.',
    tax_id: '39201845',
    city: 'Maribor',
    phone: '',
    bio: 'Beljenje stanovanj, glajenje sten (kitanje), sanacija vlage in plesni ter barvanje lesenih napuščev.',
    skills: ['Slikopleskarstvo in fasaderstvo'],
    available_for_neighbor_help: false,
    is_verified: false,
    is_registered: false,
    created_at: '2026-01-14T10:00:00Z',
  },
  {
    id: 'test-company-4',
    email: '',
    role: 'contractor',
    full_name: '',
    company_name: 'Mizarstvo in montaža Zupan s.p.',
    tax_id: '81047293',
    city: 'Ljubljana',
    phone: '',
    bio: 'Montaža kuhinj in pohištva po meri, polaganje laminata in parketa ter popravilo notranjih vrat.',
    skills: ['Mizarstvo in montaža pohištva', 'Keramičarstvo in talne obloge'],
    available_for_neighbor_help: false,
    is_verified: false,
    is_registered: false,
    created_at: '2026-01-15T10:00:00Z',
  },
  {
    id: 'test-company-5',
    email: '',
    role: 'contractor',
    full_name: '',
    company_name: 'Zeleni vrt Krajnc s.p.',
    tax_id: '62940173',
    city: 'Celje',
    phone: '',
    bio: 'Košnja trave, obrezovanje žive meje in sadnega drevja, čiščenje dvorišč ter odvoz zelenega odpada.',
    skills: ['Urejanje okolice in vrtnarjenje', 'Čiščenje in vzdrževanje'],
    available_for_neighbor_help: false,
    is_verified: false,
    is_registered: false,
    created_at: '2026-01-16T10:00:00Z',
  },
];

interface FollowUpQuestion {
  question: string;
  options: string[];
}

interface AIAnalysis {
  isRelevant: boolean;
  rejectionMessage?: string;
  needsFollowUp?: boolean;
  questions?: FollowUpQuestion[];
  title: string;
  summary: string;
  category: string;
  riskLevel: 'low' | 'medium' | 'high';
  riskReason?: string;
  safetyChecklist?: string[];
  difficulty: string;
  activeTime: string;
  totalTime: string;
  tools: string[];
  materials: string[];
  steps: string[];
  commonMistakes?: string[];
  neighborSummary?: string;
  contractorSummary?: string;
}

interface Offer {
  id: string;
  request_id: string;
  provider_id: string;
  offer_type: 'neighbor' | 'contractor';
  price: number | null;
  availability: string;
  message: string;
  status: 'pending' | 'accepted' | 'rejected';
  created_at: string;
  provider?: Profile;
}

interface RequestItem {
  id: string;
  user_id: string;
  title: string;
  description: string;
  category: string;
  city: string;
  image_url: string | null;
  service_level: 'diy' | 'neighbor' | 'contractor' | 'both';
  risk_level: 'low' | 'medium' | 'high';
  ai_analysis: AIAnalysis;
  status: 'open' | 'assigned' | 'completed' | 'cancelled';
  selected_offer_id: string | null;
  created_at: string;
  author?: Profile;
  offers?: Offer[];
}

interface Review {
  id: string;
  request_id: string;
  reviewer_id: string;
  reviewee_id: string;
  rating: number;
  tags: string[];
  comment: string;
  created_at: string;
  reviewer?: Profile;
}

type TabKey =
  | 'new'
  | 'my_projects'
  | 'my_plans'
  | 'my_offers'
  | 'neighbor_feed'
  | 'contractor_feed'
  | 'contractors_list'
  | 'profile';

interface NotificationItem {
  id: string;
  user_id: string;
  title: string;
  message: string;
  link_tab: TabKey;
  is_read: boolean;
  created_at: string;
}

function formatPlanForClipboard(plan: AIAnalysis): string {
  const lines: string[] = [];
  lines.push(`${plan.title.toUpperCase()} (${plan.category})`);
  if (plan.summary) lines.push(plan.summary);
  lines.push(`Zahtevnost: ${plan.difficulty} | Aktivno delo: ${plan.activeTime} | Skupni čas: ${plan.totalTime}`);
  lines.push('');

  if (plan.safetyChecklist && plan.safetyChecklist.length > 0) {
    lines.push('VARNOSTNI UKREPI:');
    plan.safetyChecklist.forEach((s) => lines.push(`! ${s}`));
    lines.push('');
  }

  if (plan.tools && plan.tools.length > 0) {
    lines.push('POTREBNO ORODJE:');
    plan.tools.forEach((t) => lines.push(`- ${t}`));
    lines.push('');
  }

  if (plan.materials && plan.materials.length > 0) {
    lines.push('POTREBEN MATERIAL:');
    plan.materials.forEach((m) => lines.push(`- ${m}`));
    lines.push('');
  }

  if (plan.steps && plan.steps.length > 0) {
    lines.push('NAVODILA ZA IZVEDBO:');
    plan.steps.forEach((step, idx) => lines.push(`${idx + 1}. ${step}`));
    lines.push('');
  }

  if (plan.commonMistakes && plan.commonMistakes.length > 0) {
    lines.push('POGOSTE NAPAKE (NA KAJ PAZITI):');
    plan.commonMistakes.forEach((m) => lines.push(`- ${m}`));
  }

  return lines.join('\n').trim();
}

export default function KdoZnaApp() {
  const [currentUser, setCurrentUser] = useState<Profile | null>(null);
  const [allProfiles, setAllProfiles] = useState<Record<string, Profile>>({});
  const [allReviews, setAllReviews] = useState<Review[]>([]);
  const [loadingAuth, setLoadingAuth] = useState(true);

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const notifDropdownRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const [activeTab, setActiveTab] = useState<TabKey>('new');
  const [cityFilter, setCityFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [directorySearch, setDirectorySearch] = useState<string>('');
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [viewedProfileId, setViewedProfileId] = useState<string | null>(null);

  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [regRole, setRegRole] = useState<'user' | 'contractor'>('user');
  const [regName, setRegName] = useState('');
  const [regCompany, setRegCompany] = useState('');
  const [regTaxId, setRegTaxId] = useState('');
  const [regCity, setRegCity] = useState('Oplotnica');
  const [regPhone, setRegPhone] = useState('');
  const [regCategories, setRegCategories] = useState<string[]>([]);
  const [regAgreed, setRegAgreed] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [description, setDescription] = useState('');
  const [city, setCity] = useState('Oplotnica');
  const [analyzing, setAnalyzing] = useState(false);
  const [followUpQuestions, setFollowUpQuestions] = useState<FollowUpQuestion[]>([]);
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [userAnswers, setUserAnswers] = useState<Record<number, string>>({});
  const [aiResult, setAiResult] = useState<AIAnalysis | null>(null);
  const [rejectionWarning, setRejectionWarning] = useState<string | null>(null);

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedPlanIds, setExpandedPlanIds] = useState<Record<string, boolean>>({});
  const [savingDiyPlan, setSavingDiyPlan] = useState(false);
  const [savedDiySuccess, setSavedDiySuccess] = useState(false);

  const [planPublishTargets, setPlanPublishTargets] = useState<Record<string, { neighbor: boolean; contractor: boolean }>>({});
  const [publishingPlanId, setPublishingPlanId] = useState<string | null>(null);

  const [publishNeighbors, setPublishNeighbors] = useState(false);
  const [publishContractors, setPublishContractors] = useState(false);
  const [publishing, setPublishing] = useState(false);

  const [requests, setRequests] = useState<RequestItem[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  const [offeringRequestId, setOfferingRequestId] = useState<string | null>(null);
  const [offerPrice, setOfferPrice] = useState('');
  const [offerAvailability, setOfferAvailability] = useState('Danes popoldne ali jutri');
  const [offerMessage, setOfferMessage] = useState('');
  const [submittingOffer, setSubmittingOffer] = useState(false);

  const [reviewModal, setReviewModal] = useState<{ requestId: string; targetUser: Profile; isContractor: boolean } | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTags, setReviewTags] = useState<string[]>([]);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const [editName, setEditName] = useState('');
  const [editCompany, setEditCompany] = useState('');
  const [editCity, setEditCity] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editSkills, setEditSkills] = useState('');
  const [editCategories, setEditCategories] = useState<string[]>([]);
  const [editNeighborAvailable, setEditNeighborAvailable] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (notifDropdownRef.current && !notifDropdownRef.current.contains(e.target as Node)) {
        setShowNotifications(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setShowUserMenu(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    checkUser();
    fetchAllData();
  }, []);

  useEffect(() => {
    if (currentUser) {
      fetchNotifications(currentUser.id);
    } else {
      setNotifications([]);
    }
  }, [currentUser]);

  async function checkUser() {
    setLoadingAuth(true);
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .single();
      if (profile) {
        setCurrentUser(profile);
        setCity(profile.city);
        syncEditFields(profile);
        if (profile.role === 'contractor') {
          setActiveTab('contractor_feed');
        }
      }
    }
    setLoadingAuth(false);
  }

  function syncEditFields(p: Profile) {
    setEditName(p.full_name || '');
    setEditCompany(p.company_name || '');
    setEditCity(p.city || 'Ljubljana');
    setEditPhone(p.phone || '');
    setEditBio(p.bio || '');
    const skillsArr = p.skills || [];
    if (p.role === 'contractor') {
      setEditCategories(skillsArr.filter((s) => SERVICE_CATEGORIES.includes(s)));
      setEditSkills(skillsArr.filter((s) => !SERVICE_CATEGORIES.includes(s)).join(', '));
    } else {
      setEditCategories([]);
      setEditSkills(skillsArr.join(', '));
    }
    setEditNeighborAvailable(p.available_for_neighbor_help);
  }

  function toggleCategorySelection(cat: string, list: string[], setter: (val: string[]) => void) {
    if (list.includes(cat)) {
      setter(list.filter((c) => c !== cat));
    } else {
      setter([...list, cat]);
    }
  }

  async function handleCopyPlan(plan: AIAnalysis, keyId: string) {
    try {
      const text = formatPlanForClipboard(plan);
      await navigator.clipboard.writeText(text);
      setCopiedId(keyId);
      setTimeout(() => {
        setCopiedId((prev) => (prev === keyId ? null : prev));
      }, 2500);
    } catch {
      alert('Kopiranje ni uspelo.');
    }
  }

  async function fetchNotifications(userId: string) {
    const { data } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(20);
    if (data) {
      setNotifications(data as NotificationItem[]);
    }
  }

  async function createNotification(
    targetUserId: string,
    title: string,
    message: string,
    linkTab: TabKey
  ) {
    await supabase.from('notifications').insert([
      {
        user_id: targetUserId,
        title,
        message,
        link_tab: linkTab,
        is_read: false,
      },
    ]);
  }

  async function handleMarkNotificationRead(notif: NotificationItem) {
    if (!notif.is_read) {
      await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', notif.id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === notif.id ? { ...n, is_read: true } : n))
      );
    }
    setShowNotifications(false);
    const targetTab = (notif.link_tab as string) === 'my_requests' ? 'my_projects' : notif.link_tab;
    setActiveTab(targetTab);
  }

  async function handleMarkAllRead() {
    if (!currentUser) return;
    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', currentUser.id)
      .eq('is_read', false);
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
  }

  async function fetchAllData() {
    setLoadingData(true);
    const { data: profilesData } = await supabase.from('profiles').select('*');
    const profMap: Record<string, Profile> = {};
    (profilesData || []).forEach((p: Profile) => {
      profMap[p.id] = { ...p, is_registered: true };
    });
    setAllProfiles(profMap);

    const { data: reviewsData } = await supabase
      .from('reviews')
      .select('*')
      .order('created_at', { ascending: false });
    const enrichedReviews = (reviewsData || []).map((r: Review) => ({
      ...r,
      reviewer: profMap[r.reviewer_id],
    }));
    setAllReviews(enrichedReviews);

    const { data: reqData } = await supabase
      .from('requests')
      .select('*')
      .order('created_at', { ascending: false });

    const { data: offData } = await supabase
      .from('offers')
      .select('*')
      .order('created_at', { ascending: true });

    const enrichedRequests: RequestItem[] = (reqData || []).map((req: RequestItem) => {
      const reqOffers = (offData || [])
        .filter((o: Offer) => o.request_id === req.id)
        .map((o: Offer) => ({
          ...o,
          provider: profMap[o.provider_id],
        }));
      return {
        ...req,
        author: profMap[req.user_id],
        offers: reqOffers,
      };
    });

    setRequests(enrichedRequests);
    setLoadingData(false);
  }

  function getUserRatingStats(userId: string) {
    const userReviews = allReviews.filter((r) => r.reviewee_id === userId);
    if (userReviews.length === 0) return { avg: null, count: 0, reviews: [] };
    const sum = userReviews.reduce((acc, r) => acc + r.rating, 0);
    return {
      avg: (sum / userReviews.length).toFixed(1),
      count: userReviews.length,
      reviews: userReviews,
    };
  }

  function getCombinedContractors(): Profile[] {
    const registeredContractors = Object.values(allProfiles)
      .filter((p) => p.role === 'contractor')
      .map((p) => ({ ...p, is_registered: true }));

    const registeredTaxIds = new Set(
      registeredContractors.map((c) => c.tax_id?.trim()).filter(Boolean)
    );
    const registeredNames = new Set(
      registeredContractors
        .map((c) => (c.company_name || c.full_name).trim().toLowerCase())
        .filter(Boolean)
    );

    const unRegisteredTestCompanies = TEST_COMPANIES.filter((tc) => {
      if (tc.tax_id && registeredTaxIds.has(tc.tax_id.trim())) return false;
      const tcName = (tc.company_name || tc.full_name).trim().toLowerCase();
      if (registeredNames.has(tcName)) return false;
      return true;
    }).map((tc) => ({ ...tc, is_registered: false }));

    return [...registeredContractors, ...unRegisteredTestCompanies];
  }

  function findProfileById(id: string): Profile | undefined {
    if (allProfiles[id]) return allProfiles[id];
    return TEST_COMPANIES.find((tc) => tc.id === id);
  }

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAuthError('');
    setAuthSubmitting(true);

    try {
      if (authMode === 'login') {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: authEmail,
          password: authPassword,
        });
        if (error) throw error;
        if (data.user) {
          await checkUser();
          await fetchAllData();
          setShowAuthModal(false);
        }
      } else {
        if (!regAgreed) {
          throw new Error('Potrditi morate pogoje uporabe.');
        }
        if (regRole === 'contractor') {
          if (!regCompany || !regTaxId) {
            throw new Error('Vnesite naziv podjetja in davčno številko.');
          }
          if (regCategories.length === 0) {
            throw new Error('Izberite vsaj eno kategorijo storitev.');
          }
        }

        const { data, error } = await supabase.auth.signUp({
          email: authEmail,
          password: authPassword,
        });
        if (error) throw error;

        if (data.user) {
          const newProfile = {
            id: data.user.id,
            email: authEmail,
            role: regRole,
            full_name: regName,
            company_name: regRole === 'contractor' ? regCompany : null,
            tax_id: regRole === 'contractor' ? regTaxId : null,
            city: regCity,
            phone: regPhone,
            bio: regRole === 'contractor' ? `Izvajalec storitev (${regCompany}).` : 'Član skupnosti kdo zna?.',
            skills: regRole === 'contractor' ? regCategories : [],
            available_for_neighbor_help: regRole === 'user',
            is_verified: regRole === 'contractor',
          };

          const { error: profError } = await supabase.from('profiles').insert([newProfile]);
          if (profError) throw profError;

          await createNotification(
            data.user.id,
            'Dobrodošli na kdo zna?!',
            'Vaš profil je ustvarjen.',
            regRole === 'contractor' ? 'contractor_feed' : 'new'
          );

          await checkUser();
          await fetchAllData();
          setShowAuthModal(false);
        }
      }
    } catch (err: any) {
      setAuthError(err.message || 'Napaka pri prijavi.');
    } finally {
      setAuthSubmitting(false);
    }
  }

  async function handleLogout() {
    setShowUserMenu(false);
    await supabase.auth.signOut();
    setCurrentUser(null);
    setActiveTab('new');
  }

  async function handleInitialAnalyze() {
    if (!description.trim()) return;

    if (!currentUser) {
      const guestUsed = localStorage.getItem('kdozna_guest_ai_used');
      if (guestUsed === 'true') {
        setAuthMode('register');
        setShowAuthModal(true);
        return;
      }
    }

    setAnalyzing(true);
    setRejectionWarning(null);
    setFollowUpQuestions([]);
    setCurrentQuestionIdx(0);
    setUserAnswers({});
    setAiResult(null);
    setSavedDiySuccess(false);
    setPublishNeighbors(false);
    setPublishContractors(false);

    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ description }),
      });

      const data: AIAnalysis & { error?: string } = await res.json();
      if (!res.ok) {
        alert(data.error || 'Napaka pri AI analizi.');
        return;
      }

      if (data.isRelevant === false) {
        if (!currentUser) {
          localStorage.setItem('kdozna_guest_ai_used', 'true');
        }
        setRejectionWarning(
          data.rejectionMessage ||
            'Platforma kdo zna? je namenjena izključno popravilom in opravilom doma.'
        );
        return;
      }

      if (data.needsFollowUp && data.questions && data.questions.length > 0) {
        setFollowUpQuestions(data.questions);
        setCurrentQuestionIdx(0);
      } else {
        if (!currentUser) {
          localStorage.setItem('kdozna_guest_ai_used', 'true');
        }
        setAiResult(data);
        if (data.riskLevel === 'high') {
          setPublishNeighbors(false);
          setPublishContractors(true);
        }
      }
    } catch (err) {
      alert('Napaka pri povezavi s strežnikom.');
    } finally {
      setAnalyzing(false);
    }
  }

  function handleAnswerStep(answerValue?: string) {
    const updatedAnswers = { ...userAnswers };
    if (answerValue !== undefined) {
      updatedAnswers[currentQuestionIdx] = answerValue;
      setUserAnswers(updatedAnswers);
    }

    if (currentQuestionIdx < followUpQuestions.length - 1) {
      setCurrentQuestionIdx((prev) => prev + 1);
    } else {
      handleFollowUpSubmit(false, updatedAnswers);
    }
  }

  async function handleFollowUpSubmit(skipQuestions = false, finalAnswersMap?: Record<number, string>) {
    setAnalyzing(true);
    const answersSource = finalAnswersMap || userAnswers;

    const qaPairs = skipQuestions
      ? [{ question: 'Podrobnosti', answer: 'Standardna izvedba.' }]
      : followUpQuestions.map((q, idx) => ({
          question: q.question,
          answer: answersSource[idx]?.trim() || 'Ni navedeno',
        }));

    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ description, followUpAnswers: qaPairs }),
      });

      const data: AIAnalysis & { error?: string } = await res.json();
      if (!res.ok) {
        alert(data.error || 'Napaka pri AI analizi.');
        return;
      }

      if (!currentUser) {
        localStorage.setItem('kdozna_guest_ai_used', 'true');
      }

      setFollowUpQuestions([]);
      setCurrentQuestionIdx(0);
      setAiResult(data);
      if (data.riskLevel === 'high') {
        setPublishNeighbors(false);
        setPublishContractors(true);
      }
    } catch (err) {
      alert('Napaka pri povezavi s strežnikom.');
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleSavePrivateDiyPlan() {
    if (!currentUser) {
      setShowAuthModal(true);
      return;
    }
    if (!aiResult || savedDiySuccess) return;

    setSavingDiyPlan(true);
    try {
      const cleanSummary = (aiResult.summary || aiResult.contractorSummary || aiResult.title).trim();

      const { error } = await supabase.from('requests').insert([
        {
          user_id: currentUser.id,
          title: aiResult.title,
          description: cleanSummary,
          category: aiResult.category,
          city: city,
          image_url: null,
          service_level: 'diy',
          risk_level: aiResult.riskLevel || 'low',
          ai_analysis: aiResult,
          status: 'open',
        },
      ]);

      if (error) throw error;

      setSavedDiySuccess(true);
      await fetchAllData();
    } catch (err: any) {
      alert('Napaka pri shranjevanju: ' + err.message);
    } finally {
      setSavingDiyPlan(false);
    }
  }

  async function handlePublishSelected() {
    if (!currentUser) {
      setShowAuthModal(true);
      return;
    }
    if (!aiResult) return;

    const effectiveNeighbors = aiResult.riskLevel === 'high' ? false : publishNeighbors;
    const effectiveContractors = publishContractors;

    if (!effectiveNeighbors && !effectiveContractors) {
      alert('Izberite Sosede ali Mojstre.');
      return;
    }

    const level: 'neighbor' | 'contractor' | 'both' =
      effectiveNeighbors && effectiveContractors
        ? 'both'
        : effectiveNeighbors
        ? 'neighbor'
        : 'contractor';

    setPublishing(true);
    try {
      const cleanSummary = (aiResult.summary || aiResult.contractorSummary || aiResult.title).trim();

      const { error } = await supabase.from('requests').insert([
        {
          user_id: currentUser.id,
          title: aiResult.title,
          description: cleanSummary,
          category: aiResult.category,
          city: city,
          image_url: null,
          service_level: level,
          risk_level: aiResult.riskLevel || 'low',
          ai_analysis: aiResult,
          status: 'open',
        },
      ]);

      if (error) throw error;

      const profilesList = Object.values(allProfiles);
      for (const prof of profilesList) {
        if (prof.id === currentUser.id) continue;
        if (prof.city !== city) continue;

        if ((level === 'neighbor' || level === 'both') && prof.role === 'user' && prof.available_for_neighbor_help) {
          await createNotification(
            prof.id,
            `Nova sosedska prošnja (${city})`,
            `${currentUser.full_name}: ${aiResult.title}`,
            'neighbor_feed'
          );
        } else if ((level === 'contractor' || level === 'both') && prof.role === 'contractor') {
          await createNotification(
            prof.id,
            `Novo povpraševanje (${city})`,
            aiResult.title,
            'contractor_feed'
          );
        }
      }

      setDescription('');
      setFollowUpQuestions([]);
      setCurrentQuestionIdx(0);
      setUserAnswers({});
      setAiResult(null);
      setSavedDiySuccess(false);
      setPublishNeighbors(false);
      setPublishContractors(false);
      await fetchAllData();
      await fetchNotifications(currentUser.id);
      setActiveTab('my_projects');
    } catch (err: any) {
      alert('Napaka pri objavi: ' + err.message);
    } finally {
      setPublishing(false);
    }
  }

  async function handlePublishSavedPlan(req: RequestItem) {
    if (!currentUser) return;
    const selection = planPublishTargets[req.id] || { neighbor: false, contractor: false };
    const effectiveNeighbor = req.risk_level === 'high' ? false : selection.neighbor;
    const effectiveContractor = selection.contractor;

    if (!effectiveNeighbor && !effectiveContractor) return;

    const level: 'neighbor' | 'contractor' | 'both' =
      effectiveNeighbor && effectiveContractor
        ? 'both'
        : effectiveNeighbor
        ? 'neighbor'
        : 'contractor';

    setPublishingPlanId(req.id);
    try {
      const { error } = await supabase
        .from('requests')
        .update({ service_level: level })
        .eq('id', req.id);

      if (error) throw error;

      const profilesList = Object.values(allProfiles);
      for (const prof of profilesList) {
        if (prof.id === currentUser.id) continue;
        if (prof.city !== req.city) continue;

        if ((level === 'neighbor' || level === 'both') && prof.role === 'user' && prof.available_for_neighbor_help) {
          await createNotification(
            prof.id,
            `Nova sosedska prošnja (${req.city})`,
            `${currentUser.full_name}: ${req.title}`,
            'neighbor_feed'
          );
        } else if ((level === 'contractor' || level === 'both') && prof.role === 'contractor') {
          await createNotification(
            prof.id,
            `Novo povpraševanje (${req.city})`,
            req.title,
            'contractor_feed'
          );
        }
      }

      await fetchAllData();
      setActiveTab('my_projects');
    } catch (err: any) {
      alert('Napaka pri objavi: ' + err.message);
    } finally {
      setPublishingPlanId(null);
    }
  }

  async function handleDeleteRequest(reqId: string) {
    if (!confirm('Trajno izbrišem ta vnos?')) return;
    try {
      const { error } = await supabase
        .from('requests')
        .delete()
        .eq('id', reqId);

      if (error) throw error;
      await fetchAllData();
    } catch (err: any) {
      alert('Napaka pri brisanju: ' + err.message);
    }
  }

  async function handleSubmitOffer(req: RequestItem) {
    if (!currentUser) return;
    setSubmittingOffer(true);
    try {
      const isContractor = currentUser.role === 'contractor';
      const { error } = await supabase.from('offers').insert([
        {
          request_id: req.id,
          provider_id: currentUser.id,
          offer_type: isContractor ? 'contractor' : 'neighbor',
          price: isContractor ? Number(offerPrice) || 0 : null,
          availability: offerAvailability,
          message: offerMessage,
          status: 'pending',
        },
      ]);

      if (error) throw error;

      const senderName = isContractor && currentUser.company_name ? currentUser.company_name : currentUser.full_name;
      await createNotification(
        req.user_id,
        isContractor ? `Nova ponudba (${offerPrice} €)` : 'Sosed ponuja pomoč!',
        `${senderName} • ${req.title}`,
        'my_projects'
      );

      setOfferingRequestId(null);
      setOfferPrice('');
      setOfferMessage('');
      await fetchAllData();
    } catch (err: any) {
      alert('Napaka pri oddaji ponudbe: ' + err.message);
    } finally {
      setSubmittingOffer(false);
    }
  }

  async function handleDeleteOffer(offerId: string) {
    if (!confirm('Umaknem oddano ponudbo?')) return;
    try {
      const { error } = await supabase
        .from('offers')
        .delete()
        .eq('id', offerId);

      if (error) throw error;
      await fetchAllData();
    } catch (err: any) {
      alert('Napaka pri umiku ponudbe: ' + err.message);
    }
  }

  async function handleSelectOffer(req: RequestItem, offer: Offer) {
    try {
      await supabase
        .from('requests')
        .update({ status: 'assigned', selected_offer_id: offer.id })
        .eq('id', req.id);

      await supabase
        .from('offers')
        .update({ status: 'accepted' })
        .eq('id', offer.id);

      await supabase
        .from('offers')
        .update({ status: 'rejected' })
        .eq('request_id', req.id)
        .neq('id', offer.id);

      await createNotification(
        offer.provider_id,
        'Izbrani ste bili!',
        req.title,
        'my_offers'
      );

      await fetchAllData();
    } catch (err: any) {
      alert('Napaka pri izbiri ponudnika: ' + err.message);
    }
  }

  async function handleCompleteProject(req: RequestItem, acceptedOffer?: Offer) {
    try {
      const { error } = await supabase
        .from('requests')
        .update({ status: 'completed' })
        .eq('id', req.id);

      if (error) throw error;

      if (acceptedOffer) {
        await createNotification(
          acceptedOffer.provider_id,
          'Projekt zaključen',
          `Oddajte oceno za: ${req.title}`,
          'my_offers'
        );
      }

      await fetchAllData();
    } catch (err: any) {
      alert('Napaka pri zaključku projekta: ' + err.message);
    }
  }

  async function handleSubmitReview(e: React.FormEvent) {
    e.preventDefault();
    if (!currentUser || !reviewModal) return;
    setSubmittingReview(true);
    try {
      const { error } = await supabase.from('reviews').insert([
        {
          request_id: reviewModal.requestId,
          reviewer_id: currentUser.id,
          reviewee_id: reviewModal.targetUser.id,
          rating: reviewRating,
          tags: reviewTags,
          comment: reviewComment,
        },
      ]);

      if (error) throw error;

      const reviewerName = currentUser.company_name || currentUser.full_name;
      await createNotification(
        reviewModal.targetUser.id,
        `Nova ocena (${reviewRating} ★)`,
        `${reviewerName}: "${reviewComment}"`,
        'profile'
      );

      setReviewModal(null);
      setReviewRating(5);
      setReviewTags([]);
      setReviewComment('');
      await fetchAllData();
    } catch (err: any) {
      alert('Napaka pri oddaji ocene: ' + err.message);
    } finally {
      setSubmittingReview(false);
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!currentUser) return;
    if (currentUser.role === 'contractor' && editCategories.length === 0) {
      alert('Izberite vsaj eno kategorijo storitev.');
      return;
    }

    setSavingProfile(true);
    try {
      const parsedExtraSkills = editSkills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const finalSkills =
        currentUser.role === 'contractor'
          ? Array.from(new Set([...editCategories, ...parsedExtraSkills]))
          : parsedExtraSkills;

      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: editName,
          company_name: currentUser.role === 'contractor' ? editCompany : null,
          city: editCity,
          phone: editPhone,
          bio: editBio,
          skills: finalSkills,
          available_for_neighbor_help: editNeighborAvailable,
        })
        .eq('id', currentUser.id);

      if (error) throw error;
      await checkUser();
      await fetchAllData();
      alert('Shranjeno.');
    } catch (err: any) {
      alert('Napaka: ' + err.message);
    } finally {
      setSavingProfile(false);
    }
  }

  function AIPlanDetails({ plan, copyKey }: { plan: AIAnalysis; copyKey?: string }) {
    const isCopied = copyKey ? copiedId === copyKey : false;

    return (
      <div className="space-y-4 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-zinc-50 border border-zinc-100 text-xs text-zinc-700">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-medium">
            <span className="inline-flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-[#235d39]" /> {plan.difficulty}
            </span>
            <span className="text-zinc-300">•</span>
            <span className="inline-flex items-center gap-1.5">
              <Wrench className="w-3.5 h-3.5 text-zinc-400" /> {plan.activeTime} dela
            </span>
            <span className="text-zinc-300">•</span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-zinc-400" /> {plan.totalTime} skupaj
            </span>
          </div>

          {copyKey && (
            <button
              type="button"
              onClick={() => handleCopyPlan(plan, copyKey)}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium border transition ${
                isCopied
                  ? 'bg-[#235d39] text-white border-[#235d39]'
                  : 'bg-white text-zinc-700 border-zinc-200 hover:border-[#235d39]/60'
              }`}
            >
              {isCopied ? <><Check className="w-3.5 h-3.5" /> Kopirano</> : <><Copy className="w-3.5 h-3.5 text-[#235d39]" /> Kopiraj</>}
            </button>
          )}
        </div>

        {(plan.riskLevel === 'high' || plan.riskLevel === 'medium') && (
          <div
            className={`p-3.5 rounded-xl border space-y-1 text-xs ${
              plan.riskLevel === 'high'
                ? 'bg-red-50 border-red-200 text-red-950'
                : 'bg-amber-50 border-amber-200 text-amber-950'
            }`}
          >
            <div className="flex items-center gap-2 font-bold">
              <ShieldAlert
                className={`w-4 h-4 shrink-0 ${
                  plan.riskLevel === 'high' ? 'text-red-600' : 'text-amber-600'
                }`}
              />
              <span>{plan.riskLevel === 'high' ? 'Varnostno opozorilo' : 'Previdnost pred začetkom'}</span>
            </div>
            {plan.riskReason && <p className="leading-relaxed">{plan.riskReason}</p>}
            {plan.safetyChecklist && plan.safetyChecklist.length > 0 && (
              <ul className="list-disc list-inside space-y-0.5 pt-0.5 font-medium">
                {plan.safetyChecklist.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="bg-zinc-50/80 p-3.5 rounded-xl border border-zinc-100">
            <div className="font-semibold text-zinc-900 text-xs mb-1.5">Orodje</div>
            <ul className="list-disc list-inside text-zinc-700 space-y-1 text-xs">
              {(plan.tools || []).map((t, i) => <li key={i}>{t}</li>)}
            </ul>
          </div>
          <div className="bg-zinc-50/80 p-3.5 rounded-xl border border-zinc-100">
            <div className="font-semibold text-zinc-900 text-xs mb-1.5">Material</div>
            <ul className="list-disc list-inside text-zinc-700 space-y-1 text-xs">
              {(plan.materials || []).map((m, i) => <li key={i}>{m}</li>)}
            </ul>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="font-semibold text-zinc-900 text-xs">
            {plan.riskLevel === 'high' ? 'Do prihoda mojstra' : 'Koraki izvedbe'}
          </div>
          <ol className="list-decimal list-inside space-y-2 text-zinc-700 text-xs sm:text-sm leading-relaxed">
            {(plan.steps || []).map((s, i) => <li key={i}>{s}</li>)}
          </ol>
        </div>

        {plan.commonMistakes && plan.commonMistakes.length > 0 && (
          <div className="p-3 rounded-xl bg-amber-50/60 border border-amber-200/70 space-y-1">
            <div className="flex items-center gap-1.5 font-semibold text-amber-950 text-xs">
              <AlertOctagon className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span>Na kaj paziti</span>
            </div>
            <ul className="list-disc list-inside text-xs text-amber-900 space-y-0.5">
              {plan.commonMistakes.map((mistake, idx) => (
                <li key={idx}>{mistake}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    );
  }

  function UserBadge({ profile }: { profile?: Profile }) {
    if (!profile) return <span className="text-zinc-500">Neznan</span>;
    const stats = getUserRatingStats(profile.id);
    const displayName = profile.role === 'contractor' && profile.company_name ? profile.company_name : profile.full_name;

    return (
      <button
        type="button"
        onClick={() => setViewedProfileId(profile.id)}
        className="inline-flex items-center gap-1.5 text-left hover:underline font-medium text-zinc-900"
      >
        <span>{displayName}</span>
        {profile.is_verified && (
          <CheckCircle2 className="w-3.5 h-3.5 text-[#235d39] shrink-0" />
        )}
        <span className="inline-flex items-center gap-0.5 text-xs font-normal text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded-full">
          <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
          {stats.avg ? `${stats.avg} (${stats.count})` : 'Nov'}
        </span>
      </button>
    );
  }

  function ContactInfoBar({ profile }: { profile?: Profile }) {
    if (!profile || (!profile.email && !profile.phone)) return null;
    return (
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-700 bg-white px-3 py-2 rounded-xl border border-zinc-200/80">
        {profile.email && (
          <a
            href={`mailto:${profile.email}`}
            className="inline-flex items-center gap-1.5 text-[#235d39] hover:underline font-medium"
          >
            <Mail className="w-3.5 h-3.5 shrink-0" />
            {profile.email}
          </a>
        )}
        {profile.phone && (
          <a
            href={`tel:${profile.phone.replace(/\s+/g, '')}`}
            className="inline-flex items-center gap-1.5 text-[#235d39] hover:underline font-medium"
          >
            <Phone className="w-3.5 h-3.5 shrink-0" />
            {profile.phone}
          </a>
        )}
      </div>
    );
  }

  function CityFilterBar({ showSearch = false, showCategories = false }: { showSearch?: boolean; showCategories?: boolean }) {
    return (
      <div className="bg-white rounded-2xl border border-zinc-200 p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-sm text-zinc-600 flex-1 min-w-[200px]">
            <div className="flex items-center gap-1.5">
              <Filter className="w-4 h-4 text-zinc-400 shrink-0" />
              <CitySearchSelect
                value={cityFilter}
                onChange={setCityFilter}
                includeAllOption
                allLabel="Vsi kraji"
                className="min-w-[155px]"
              />
            </div>

            {showCategories && (
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="px-2.5 py-2 rounded-xl border border-zinc-200 text-xs sm:text-sm font-medium text-zinc-900 bg-white focus:ring-0"
              >
                <option value="ALL">Vse kategorije</option>
                {SERVICE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            )}
          </div>

          {currentUser && (
            <button
              type="button"
              onClick={() => setCityFilter(cityFilter !== currentUser.city ? currentUser.city : 'ALL')}
              className="text-xs font-medium px-2.5 py-1.5 rounded-xl bg-zinc-100 text-zinc-700 hover:bg-zinc-200 transition"
            >
              {cityFilter !== currentUser.city ? currentUser.city : 'Vsi kraji'}
            </button>
          )}
        </div>

        {showSearch && (
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={directorySearch}
              onChange={(e) => setDirectorySearch(e.target.value)}
              placeholder="Išči..."
              className="w-full pl-8 pr-3 py-2 rounded-xl border border-zinc-200 text-xs sm:text-sm bg-zinc-50 focus:bg-white focus:border-[#235d39] focus:outline-none"
            />
          </div>
        )}
      </div>
    );
  }

  // ZEMLJEVID SLOVENIJE: PRIKAŽE KROGCE ZA VSE KRAJE, IME PA SAMO ZA IZBRANI KRAJ
  function SloveniaCommunityMap() {
    const profilesList = Object.values(allProfiles);
    const allContractorsList = getCombinedContractors();
    const totalNeighbors = profilesList.filter((p) => p.role === 'user' && p.available_for_neighbor_help).length;
    const totalContractors = allContractorsList.length;

    const cityStats: Record<string, { neighbors: number; contractors: number }> = {};
    SLOVENIAN_CITIES.forEach((c) => {
      cityStats[c] = { neighbors: 0, contractors: 0 };
    });

    profilesList.forEach((p) => {
      if (p.role === 'user' && p.available_for_neighbor_help) {
        if (!cityStats[p.city]) cityStats[p.city] = { neighbors: 0, contractors: 0 };
        cityStats[p.city].neighbors += 1;
      }
    });

    allContractorsList.forEach((c) => {
      if (!cityStats[c.city]) cityStats[c.city] = { neighbors: 0, contractors: 0 };
      cityStats[c.city].contractors += 1;
    });

    const getRadius = (count: number) => Math.min(34, 15 + Math.sqrt(count) * 6.5);

    // Če izbrani kraj nima nobenega krogca, vseeno pokažemo njegovo točko in ime na zemljevidu
    const selectedStats = cityStats[city] || { neighbors: 0, contractors: 0 };
    const selectedHasCircles = selectedStats.neighbors > 0 || selectedStats.contractors > 0;
    const selectedGps = CITY_GPS[city];

    return (
      <div className="bg-white rounded-2xl border border-zinc-200 p-4 sm:p-5 space-y-3 shadow-xs">
        <p className="text-center text-sm sm:text-base font-semibold text-zinc-800">
          Poiščite pomoč{' '}
          <span className="text-[#235d39]">{totalNeighbors} sosedov</span> ali{' '}
          <span className="text-amber-600">{totalContractors} mojstrov</span> za vaš naslednji projekt.
        </p>

        <div className="relative w-full overflow-hidden rounded-xl bg-zinc-50/60">
          <svg
            viewBox="0 0 1000 660"
            className="w-full h-auto max-h-[360px] select-none touch-manipulation"
            role="img"
            aria-label="Zemljevid Slovenije"
          >
            <image
              href="/slovenia.svg"
              x="0"
              y="0"
              width="1000"
              height="660"
              opacity="0.30"
            />

            {/* Krogci za vse kraje, kjer imamo mojstre ali sosede */}
            {Object.entries(CITY_GPS).map(([cityName, gps]) => {
              const stats = cityStats[cityName] || { neighbors: 0, contractors: 0 };
              const hasNeighbors = stats.neighbors > 0;
              const hasContractors = stats.contractors > 0;
              if (!hasNeighbors && !hasContractors) return null;

              const coords = projectToSimpleMaps(gps.lat, gps.lon);
              const isSelected = city === cityName;
              const nRadius = hasNeighbors ? getRadius(stats.neighbors) : 0;
              const cRadius = hasContractors ? getRadius(stats.contractors) : 0;

              return (
                <g
                  key={cityName}
                  onClick={() => setCity(cityName)}
                  className="cursor-pointer"
                >
                  <circle cx={coords.x} cy={coords.y} r="28" fill="transparent" />

                  {hasNeighbors && (
                    <g>
                      <circle
                        cx={hasContractors ? coords.x - nRadius * 0.72 : coords.x}
                        cy={coords.y}
                        r={nRadius}
                        fill="#235d39"
                        fillOpacity="0.95"
                        stroke="#ffffff"
                        strokeWidth={isSelected ? '3' : '2'}
                      />
                      <text
                        x={hasContractors ? coords.x - nRadius * 0.72 : coords.x}
                        y={coords.y}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill="#ffffff"
                        fontSize={nRadius > 20 ? '17' : '14'}
                        fontWeight="bold"
                      >
                        {stats.neighbors}
                      </text>
                    </g>
                  )}

                  {hasContractors && (
                    <g>
                      <circle
                        cx={hasNeighbors ? coords.x + cRadius * 0.72 : coords.x}
                        cy={coords.y}
                        r={cRadius}
                        fill="#d97706"
                        fillOpacity="0.95"
                        stroke="#ffffff"
                        strokeWidth={isSelected ? '3' : '2'}
                      />
                      <text
                        x={hasNeighbors ? coords.x + cRadius * 0.72 : coords.x}
                        y={coords.y}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill="#ffffff"
                        fontSize={cRadius > 20 ? '17' : '14'}
                        fontWeight="bold"
                      >
                        {stats.contractors}
                      </text>
                    </g>
                  )}

                  {/* Ime kraja se prikaže SAMO za izbrani kraj */}
                  {isSelected && (
                    <text
                      x={coords.x}
                      y={coords.y + Math.max(nRadius, cRadius, 10) + 18}
                      textAnchor="middle"
                      fill="#18181b"
                      fontSize="16"
                      fontWeight="700"
                    >
                      {cityName}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Če izbrani kraj nima nobenega krogca, vseeno prikaži njegovo oznako in ime */}
            {!selectedHasCircles && selectedGps && (() => {
              const coords = projectToSimpleMaps(selectedGps.lat, selectedGps.lon);
              return (
                <g>
                  <circle cx={coords.x} cy={coords.y} r="15" fill="#235d39" fillOpacity="0.18" />
                  <circle cx={coords.x} cy={coords.y} r="7" fill="#235d39" stroke="#ffffff" strokeWidth="2.5" />
                  <text
                    x={coords.x}
                    y={coords.y + 22}
                    textAnchor="middle"
                    fill="#18181b"
                    fontSize="16"
                    fontWeight="700"
                  >
                    {city}
                  </text>
                </g>
              );
            })()}
          </svg>
        </div>
      </div>
    );
  }

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const myPublishedProjects = currentUser
    ? requests.filter((r) => r.user_id === currentUser.id && r.service_level !== 'diy')
    : [];
  const myPrivatePlans = currentUser
    ? requests.filter((r) => r.user_id === currentUser.id && r.service_level === 'diy')
    : [];

  const mySubmittedOffers = currentUser
    ? requests.flatMap((req) =>
        (req.offers || [])
          .filter((o) => o.provider_id === currentUser.id)
          .map((offer) => ({ req, offer }))
      )
    : [];
  const myOffersCount = mySubmittedOffers.length;

  function selectTab(tab: TabKey) {
    setActiveTab(tab);
    setShowUserMenu(false);
    setDirectorySearch('');
    setCategoryFilter('ALL');
  }

  if (loadingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50 text-zinc-400">
        <Loader2 className="w-5 h-5 animate-spin text-[#235d39]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 font-sans">
      {/* ZGORNJA NAVIGACIJA */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-zinc-200/80">
        <div className="max-w-3xl mx-auto px-4 h-16 flex items-center justify-between">
          <button
            onClick={() => selectTab(currentUser?.role === 'contractor' ? 'contractor_feed' : 'new')}
            className="flex items-center focus:outline-none hover:opacity-90 transition"
            title="Domov"
          >
            <img
              src="/kdozna.svg"
              alt="kdo zna?"
              className="h-9 w-auto object-contain"
            />
          </button>

          <nav className="flex items-center gap-2 text-sm">
            {!currentUser ? (
              <button
                onClick={() => { setAuthMode('login'); setShowAuthModal(true); }}
                className="px-4 py-2 rounded-xl bg-[#235d39] text-white font-medium hover:bg-[#1b482c] transition"
              >
                Prijava
              </button>
            ) : (
              <>
                {currentUser.role === 'user' && (
                  <button
                    onClick={() => selectTab('new')}
                    className={`px-3.5 py-2 rounded-xl font-medium transition ${
                      activeTab === 'new'
                        ? 'bg-[#235d39] text-white'
                        : 'bg-zinc-100 text-zinc-900 hover:bg-zinc-200'
                    }`}
                  >
                    + Nov projekt
                  </button>
                )}

                {/* OBVESTILA */}
                <div className="relative" ref={notifDropdownRef}>
                  <button
                    onClick={() => {
                      setShowNotifications(!showNotifications);
                      setShowUserMenu(false);
                      if (!showNotifications && currentUser) {
                        fetchNotifications(currentUser.id);
                      }
                    }}
                    className={`relative p-2 rounded-xl transition ${
                      showNotifications ? 'bg-zinc-200 text-zinc-900' : 'text-zinc-600 hover:bg-zinc-100'
                    }`}
                    title="Obvestila"
                  >
                    <Bell className="w-4 h-4" />
                    {unreadCount > 0 && (
                      <span className="absolute top-0.5 right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center leading-none">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                  </button>

                  {showNotifications && (
                    <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl border border-zinc-200 shadow-xl z-50 overflow-hidden">
                      <div className="px-4 py-3 border-b border-zinc-100 flex items-center justify-between">
                        <span className="font-bold text-sm">Obvestila</span>
                        {unreadCount > 0 && (
                          <button
                            onClick={handleMarkAllRead}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#235d39] hover:text-[#1b482c]"
                          >
                            <CheckCheck className="w-3.5 h-3.5" /> Prebrano
                          </button>
                        )}
                      </div>

                      <div className="max-h-80 overflow-y-auto divide-y divide-zinc-100">
                        {notifications.length === 0 ? (
                          <div className="p-6 text-center text-xs text-zinc-400">
                            Ni novih obvestil.
                          </div>
                        ) : (
                          notifications.map((notif) => (
                            <button
                              key={notif.id}
                              onClick={() => handleMarkNotificationRead(notif)}
                              className={`w-full text-left px-4 py-3 hover:bg-zinc-50 transition flex items-start gap-2.5 ${
                                !notif.is_read ? 'bg-[#235d39]/5' : ''
                              }`}
                            >
                              <span
                                className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                                  !notif.is_read ? 'bg-[#235d39]' : 'bg-transparent'
                                }`}
                              />
                              <div className="flex-1 min-w-0">
                                <div className="text-xs font-bold text-zinc-900 truncate">
                                  {notif.title}
                                </div>
                                <p className="text-xs text-zinc-500 mt-0.5 line-clamp-2">
                                  {notif.message}
                                </p>
                              </div>
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* UPORABNIŠKI MENI */}
                <div className="relative" ref={userMenuRef}>
                  <button
                    onClick={() => {
                      setShowUserMenu(!showUserMenu);
                      setShowNotifications(false);
                    }}
                    className={`inline-flex items-center gap-1 p-2 rounded-xl transition ${
                      showUserMenu ? 'bg-zinc-200 text-zinc-900' : 'text-zinc-700 hover:bg-zinc-100'
                    }`}
                    title="Meni"
                  >
                    <User className="w-4 h-4" />
                    <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
                  </button>

                  {showUserMenu && (
                    <div className="absolute right-0 mt-2 w-60 bg-white rounded-2xl border border-zinc-200 shadow-xl z-50 overflow-hidden py-1.5">
                      <div className="px-4 py-2.5 border-b border-zinc-100">
                        <div className="text-xs font-bold text-zinc-900 truncate">
                          {currentUser.company_name || currentUser.full_name}
                        </div>
                        <div className="text-[11px] text-zinc-400 truncate">{currentUser.city}</div>
                      </div>

                      {currentUser.role === 'user' ? (
                        <>
                          <button
                            onClick={() => selectTab('my_projects')}
                            className={`w-full px-4 py-2.5 text-left text-sm flex items-center justify-between hover:bg-zinc-50 ${
                              activeTab === 'my_projects' ? 'font-semibold text-[#235d39] bg-[#235d39]/5' : 'text-zinc-700'
                            }`}
                          >
                            <span className="flex items-center gap-2">
                              <FileText className="w-4 h-4 text-zinc-400" /> Moji projekti
                            </span>
                            <span className="text-xs text-zinc-400">{myPublishedProjects.length}</span>
                          </button>

                          <button
                            onClick={() => selectTab('my_plans')}
                            className={`w-full px-4 py-2.5 text-left text-sm flex items-center justify-between hover:bg-zinc-50 ${
                              activeTab === 'my_plans' ? 'font-semibold text-[#235d39] bg-[#235d39]/5' : 'text-zinc-700'
                            }`}
                          >
                            <span className="flex items-center gap-2">
                              <Bookmark className="w-4 h-4 text-zinc-400" /> Moji načrti
                            </span>
                            <span className="text-xs text-zinc-400">{myPrivatePlans.length}</span>
                          </button>

                          <button
                            onClick={() => selectTab('my_offers')}
                            className={`w-full px-4 py-2.5 text-left text-sm flex items-center justify-between hover:bg-zinc-50 ${
                              activeTab === 'my_offers' ? 'font-semibold text-[#235d39] bg-[#235d39]/5' : 'text-zinc-700'
                            }`}
                          >
                            <span className="flex items-center gap-2">
                              <Briefcase className="w-4 h-4 text-zinc-400" /> Moje ponudbe
                            </span>
                            <span className="text-xs text-zinc-400">{myOffersCount}</span>
                          </button>

                          <button
                            onClick={() => selectTab('neighbor_feed')}
                            className={`w-full px-4 py-2.5 text-left text-sm flex items-center gap-2 hover:bg-zinc-50 ${
                              activeTab === 'neighbor_feed' ? 'font-semibold text-[#235d39] bg-[#235d39]/5' : 'text-zinc-700'
                            }`}
                          >
                            <HeartHandshake className="w-4 h-4 text-[#235d39]" /> Medsosedska pomoč
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            onClick={() => selectTab('contractor_feed')}
                            className={`w-full px-4 py-2.5 text-left text-sm flex items-center gap-2 hover:bg-zinc-50 ${
                              activeTab === 'contractor_feed' ? 'font-semibold text-[#235d39] bg-[#235d39]/5' : 'text-zinc-700'
                            }`}
                          >
                            <HardHat className="w-4 h-4 text-amber-600" /> Povpraševanja strank
                          </button>

                          <button
                            onClick={() => selectTab('my_offers')}
                            className={`w-full px-4 py-2.5 text-left text-sm flex items-center justify-between hover:bg-zinc-50 ${
                              activeTab === 'my_offers' ? 'font-semibold text-[#235d39] bg-[#235d39]/5' : 'text-zinc-700'
                            }`}
                          >
                            <span className="flex items-center gap-2">
                              <Briefcase className="w-4 h-4 text-zinc-400" /> Moje ponudbe
                            </span>
                            <span className="text-xs text-zinc-400">{myOffersCount}</span>
                          </button>
                        </>
                      )}

                      <div className="my-1 border-t border-zinc-100" />

                      <button
                        onClick={() => selectTab('contractors_list')}
                        className={`w-full px-4 py-2.5 text-left text-sm flex items-center gap-2 hover:bg-zinc-50 ${
                          activeTab === 'contractors_list' ? 'font-semibold text-[#235d39] bg-[#235d39]/5' : 'text-zinc-700'
                        }`}
                      >
                        <HardHat className="w-4 h-4 text-amber-600" /> Seznam mojstrov
                      </button>

                      <div className="my-1 border-t border-zinc-100" />

                      <button
                        onClick={() => selectTab('profile')}
                        className={`w-full px-4 py-2.5 text-left text-sm flex items-center gap-2 hover:bg-zinc-50 ${
                          activeTab === 'profile' ? 'font-semibold text-[#235d39] bg-[#235d39]/5' : 'text-zinc-700'
                        }`}
                      >
                        <Settings className="w-4 h-4 text-zinc-400" /> Moj račun
                      </button>

                      <button
                        onClick={handleLogout}
                        className="w-full px-4 py-2.5 text-left text-sm flex items-center gap-2 text-red-600 hover:bg-red-50"
                      >
                        <LogOut className="w-4 h-4" /> Odjava
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}
          </nav>
        </div>
      </header>

      {/* GLAVNA VSEBINA */}
      <main className="max-w-3xl mx-auto px-4 py-6">
        {/* 1. ZAVIHEK: NOV PROJEKT */}
        {activeTab === 'new' && currentUser?.role !== 'contractor' && (
          <div className="space-y-5">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
              Kaj je treba popraviti ali urediti?
            </h1>

            <div className="bg-white rounded-2xl border border-zinc-200 p-4 sm:p-5 shadow-xs space-y-4">
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Npr.: Pod kuhinjskim koritom kaplja sifon, ali pa: Rad bi pobelil dnevno sobo..."
                className="w-full resize-none border-0 focus:ring-0 text-base placeholder:text-zinc-400 p-0"
              />

              <div className="pt-3 border-t border-zinc-100 flex flex-wrap items-center justify-between gap-3">
                <CitySearchSelect
                  value={city}
                  onChange={setCity}
                  showPinIcon
                  className="min-w-[185px]"
                />

                <button
                  onClick={handleInitialAnalyze}
                  disabled={analyzing || !description.trim()}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#235d39] text-white text-sm font-medium hover:bg-[#1b482c] disabled:opacity-40 transition"
                >
                  {analyzing && followUpQuestions.length === 0 ? (
                    <><Loader2 className="w-4 h-4 animate-spin" /> Analiziram...</>
                  ) : (
                    <><Sparkles className="w-4 h-4 text-emerald-200" /> Analiziraj z AI</>
                  )}
                </button>
              </div>
            </div>

            {followUpQuestions.length === 0 && !aiResult && !rejectionWarning && (
              <SloveniaCommunityMap />
            )}

            {rejectionWarning && (
              <div className="p-4 rounded-2xl bg-red-50 border border-red-200 flex items-start gap-3 text-sm text-red-900">
                <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                <p>{rejectionWarning}</p>
              </div>
            )}

            {/* KORAK 2: ZAPOREDNA PODVPRAŠANJA */}
            {followUpQuestions.length > 0 && (() => {
              const currentQ = followUpQuestions[currentQuestionIdx];
              const isLastQuestion = currentQuestionIdx === followUpQuestions.length - 1;

              return (
                <div className="bg-white rounded-2xl border border-[#235d39]/40 p-5 space-y-4 shadow-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#235d39]">
                      Vprašanje {currentQuestionIdx + 1} / {followUpQuestions.length}
                    </span>

                    <div className="flex items-center gap-1">
                      {followUpQuestions.map((_, i) => (
                        <span
                          key={i}
                          className={`h-1.5 w-6 rounded-full transition ${
                            i <= currentQuestionIdx ? 'bg-[#235d39]' : 'bg-zinc-200'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="text-base font-bold text-zinc-900">
                      {currentQ.question}
                    </div>

                    {currentQ.options && currentQ.options.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {currentQ.options.map((opt, optIdx) => {
                          const isSelected = userAnswers[currentQuestionIdx] === opt;
                          return (
                            <button
                              key={optIdx}
                              type="button"
                              disabled={analyzing}
                              onClick={() => handleAnswerStep(opt)}
                              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium border transition ${
                                isSelected
                                  ? 'bg-[#235d39] text-white border-[#235d39]'
                                  : 'bg-zinc-50 text-zinc-800 border-zinc-200 hover:border-[#235d39] hover:bg-[#235d39]/5'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    <input
                      type="text"
                      disabled={analyzing}
                      value={userAnswers[currentQuestionIdx] || ''}
                      onChange={(e) =>
                        setUserAnswers((prev) => ({ ...prev, [currentQuestionIdx]: e.target.value }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAnswerStep();
                        }
                      }}
                      placeholder="Ali vpišite svoj odgovor..."
                      className="w-full px-3.5 py-2 rounded-xl border border-zinc-200 bg-white text-xs sm:text-sm focus:border-[#235d39] focus:ring-0"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-2 border-t border-zinc-100">
                    <div className="flex items-center gap-3">
                      {currentQuestionIdx > 0 && (
                        <button
                          type="button"
                          disabled={analyzing}
                          onClick={() => setCurrentQuestionIdx((prev) => prev - 1)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500 hover:text-zinc-900"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" /> Nazaj
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={analyzing}
                        onClick={() => handleFollowUpSubmit(true)}
                        className="text-xs text-zinc-400 hover:text-zinc-700"
                      >
                        Preskoči
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={analyzing}
                      onClick={() => handleAnswerStep()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#235d39] text-white text-xs sm:text-sm font-medium hover:bg-[#1b482c] disabled:opacity-50 transition"
                    >
                      {analyzing ? (
                        <><Loader2 className="w-4 h-4 animate-spin" /> Pripravljam...</>
                      ) : isLastQuestion ? (
                        <><Sparkles className="w-4 h-4 text-emerald-200" /> Pripravi načrt</>
                      ) : (
                        <>Naprej <ArrowRight className="w-4 h-4" /></>
                      )}
                    </button>
                  </div>
                </div>
              );
            })()}

            {/* KONČNI AI REZULTAT */}
            {aiResult && aiResult.steps && (
              <div className="bg-white rounded-2xl border border-zinc-200 p-5 space-y-5 shadow-xs">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg sm:text-xl font-bold text-zinc-900">{aiResult.title}</h2>
                    {aiResult.summary && (
                      <p className="text-sm text-zinc-600 mt-1 leading-relaxed">{aiResult.summary}</p>
                    )}
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold shrink-0 ${
                      aiResult.riskLevel === 'high'
                        ? 'bg-red-100 text-red-800'
                        : aiResult.riskLevel === 'medium'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-[#235d39]/10 text-[#235d39]'
                    }`}
                  >
                    {aiResult.riskLevel === 'high'
                      ? 'Visoko tveganje'
                      : aiResult.riskLevel === 'medium'
                      ? 'Previdnost'
                      : 'Varno'}
                  </span>
                </div>

                <AIPlanDetails plan={aiResult} copyKey="current-analysis" />

                {/* SPODNJA VRSTICA AKCIJ */}
                <div className="pt-4 border-t border-zinc-100 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {savedDiySuccess ? (
                      <button
                        type="button"
                        onClick={() => selectTab('my_plans')}
                        className="p-3 rounded-xl border border-[#235d39]/30 bg-[#235d39]/10 text-[#235d39] text-xs font-semibold flex items-center justify-center gap-1.5"
                      >
                        <CheckCircle2 className="w-4 h-4" /> Shranjeno →
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleSavePrivateDiyPlan}
                        disabled={savingDiyPlan}
                        className="p-3 rounded-xl border border-zinc-200 bg-white hover:border-zinc-300 text-zinc-800 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                      >
                        <Bookmark className="w-4 h-4 text-[#235d39]" />
                        <span>{savingDiyPlan ? 'Shranjujem...' : 'Shrani načrt'}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={aiResult.riskLevel === 'high'}
                      onClick={() => setPublishNeighbors(!publishNeighbors)}
                      className={`p-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                        aiResult.riskLevel === 'high'
                          ? 'opacity-40 cursor-not-allowed bg-zinc-50 border-zinc-200 text-zinc-400'
                          : publishNeighbors
                          ? 'border-[#235d39] bg-[#235d39]/10 text-[#235d39]'
                          : 'border-zinc-200 bg-white hover:border-zinc-300 text-zinc-800'
                      }`}
                    >
                      <HeartHandshake className="w-4 h-4 text-[#235d39]" />
                      <span>Objavi sosedom</span>
                      {publishNeighbors && aiResult.riskLevel !== 'high' && <Check className="w-3.5 h-3.5" />}
                    </button>

                    <button
                      type="button"
                      onClick={() => setPublishContractors(!publishContractors)}
                      className={`p-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                        publishContractors
                          ? 'border-amber-500 bg-amber-50 text-amber-900'
                          : 'border-zinc-200 bg-white hover:border-zinc-300 text-zinc-800'
                      }`}
                    >
                      <HardHat className="w-4 h-4 text-amber-600" />
                      <span>Objavi mojstrom</span>
                      {publishContractors && <Check className="w-3.5 h-3.5" />}
                    </button>
                  </div>

                  {(publishNeighbors || publishContractors) && (
                    <button
                      type="button"
                      onClick={handlePublishSelected}
                      disabled={publishing}
                      className="w-full py-3 rounded-xl bg-[#235d39] text-white font-semibold text-sm hover:bg-[#1b482c] transition"
                    >
                      {publishing
                        ? 'Objavljam...'
                        : !currentUser
                        ? 'Prijavi se in objavi'
                        : publishNeighbors && publishContractors
                        ? `Objavi sosedom in mojstrom (${city})`
                        : publishNeighbors
                        ? `Objavi sosedom (${city})`
                        : `Objavi mojstrom (${city})`}
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 2. ZAVIHEK: MOJI PROJEKTI */}
        {activeTab === 'my_projects' && currentUser && (
          <div className="space-y-4">
            <h1 className="text-xl font-bold">Moji projekti ({myPublishedProjects.length})</h1>

            {myPublishedProjects.length === 0 ? (
              <div className="bg-white rounded-2xl border border-zinc-200 p-8 text-center text-sm text-zinc-500">
                Nimate še objavljenih projektov.
              </div>
            ) : (
              myPublishedProjects.map((req) => {
                const acceptedOffer = req.offers?.find((o) => o.status === 'accepted');
                const alreadyReviewed = allReviews.some(
                  (rev) => rev.request_id === req.id && rev.reviewer_id === currentUser.id
                );
                const isPlanExpanded = !!expandedPlanIds[req.id];
                const hasNeighborTag = req.service_level === 'neighbor' || req.service_level === 'both';
                const hasContractorTag = req.service_level === 'contractor' || req.service_level === 'both';

                return (
                  <div key={req.id} className="bg-white rounded-2xl border border-zinc-200 p-5 space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 text-xs text-zinc-500">
                          <span>{req.city}</span>
                          <span>•</span>
                          <span className="font-medium text-zinc-700">
                            {req.status === 'open' ? 'Odprto' : req.status === 'assigned' ? 'V izvajanju' : 'Zaključeno ✓'}
                          </span>
                          {hasNeighborTag && (
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#235d39]/10 text-[#235d39]">
                              Sosed
                            </span>
                          )}
                          {hasContractorTag && (
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-100 text-amber-800">
                              Mojster
                            </span>
                          )}
                        </div>
                        <h2 className="text-lg font-bold mt-1">{req.title}</h2>
                        <p className="text-sm text-zinc-600 mt-1 whitespace-pre-line">{req.description}</p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDeleteRequest(req.id)}
                        className="p-2 rounded-xl text-zinc-400 hover:text-red-600 hover:bg-red-50 transition shrink-0"
                        title="Izbriši"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {req.ai_analysis && req.ai_analysis.steps && (
                      <div className="pt-2 border-t border-zinc-100 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedPlanIds((prev) => ({ ...prev, [req.id]: !isPlanExpanded }))
                            }
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-100 hover:bg-zinc-200/80 text-zinc-800 text-xs font-medium transition"
                          >
                            <span>{isPlanExpanded ? 'Skrij načrt' : 'Prikaži načrt'}</span>
                            {isPlanExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleCopyPlan(req.ai_analysis, `proj-${req.id}`)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition ${
                              copiedId === `proj-${req.id}`
                                ? 'bg-[#235d39] text-white border-[#235d39]'
                                : 'bg-white text-zinc-700 border-zinc-200 hover:border-[#235d39]/50'
                            }`}
                          >
                            {copiedId === `proj-${req.id}` ? (
                              <><Check className="w-3.5 h-3.5" /> Kopirano</>
                            ) : (
                              <><Copy className="w-3.5 h-3.5 text-[#235d39]" /> Kopiraj načrt</>
                            )}
                          </button>
                        </div>

                        {isPlanExpanded && (
                          <div className="pt-1">
                            <AIPlanDetails plan={req.ai_analysis} />
                          </div>
                        )}
                      </div>
                    )}

                    <div className="pt-3 border-t border-zinc-100 space-y-2.5">
                      <div className="text-xs font-semibold text-zinc-400">
                        Ponudbe ({req.offers?.length || 0})
                      </div>

                      {(!req.offers || req.offers.length === 0) ? (
                        <p className="text-xs text-zinc-400">Čakamo na prve ponudbe...</p>
                      ) : (
                        req.offers.map((offer) => (
                          <div
                            key={offer.id}
                            className={`p-3.5 rounded-xl border text-sm space-y-2 ${
                              offer.status === 'accepted'
                                ? 'border-[#235d39] bg-[#235d39]/5'
                                : 'border-zinc-200 bg-zinc-50/50'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <UserBadge profile={offer.provider} />
                              {offer.offer_type === 'contractor' ? (
                                <span className="font-bold text-base">{offer.price} €</span>
                              ) : (
                                <span className="text-xs font-medium text-[#235d39] bg-[#235d39]/10 px-2 py-0.5 rounded-full">
                                  Brezplačno
                                </span>
                              )}
                            </div>

                            <p className="text-zinc-700 text-xs sm:text-sm">{offer.message}</p>

                            <ContactInfoBar profile={offer.provider} />

                            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                              <span className="text-xs text-zinc-500 flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5" /> {offer.availability}
                              </span>

                              <div className="flex flex-wrap items-center gap-2">
                                {req.status === 'open' && (
                                  <button
                                    type="button"
                                    onClick={() => handleSelectOffer(req, offer)}
                                    className="px-3 py-1.5 rounded-xl bg-[#235d39] text-white text-xs font-medium hover:bg-[#1b482c]"
                                  >
                                    Izberi
                                  </button>
                                )}

                                {offer.status === 'accepted' && (
                                  <span className="text-xs font-semibold text-[#235d39]">✓ Izbran</span>
                                )}

                                {offer.status === 'accepted' && req.status === 'assigned' && (
                                  <button
                                    type="button"
                                    onClick={() => handleCompleteProject(req, acceptedOffer)}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#235d39] text-white text-xs font-medium hover:bg-[#1b482c]"
                                  >
                                    <CheckCircle className="w-3.5 h-3.5" /> Zaključi
                                  </button>
                                )}

                                {offer.status === 'accepted' && req.status === 'completed' && offer.provider && (
                                  !alreadyReviewed ? (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setReviewModal({
                                          requestId: req.id,
                                          targetUser: offer.provider!,
                                          isContractor: offer.offer_type === 'contractor',
                                        })
                                      }
                                      className="px-3 py-1.5 rounded-xl bg-amber-500 text-white text-xs font-medium hover:bg-amber-600"
                                    >
                                      Oceni
                                    </button>
                                  ) : (
                                    <span className="text-xs text-zinc-400">Ocenjeno ✓</span>
                                  )
                                )}
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* 3. ZAVIHEK: MOJI NAČRTI */}
        {activeTab === 'my_plans' && currentUser && (
          <div className="space-y-4">
            <h1 className="text-xl font-bold">Moji načrti ({myPrivatePlans.length})</h1>

            {myPrivatePlans.length === 0 ? (
              <div className="bg-white rounded-2xl border border-zinc-200 p-8 text-center text-sm text-zinc-500">
                Nimate še shranjenih načrtov.
              </div>
            ) : (
              myPrivatePlans.map((planReq) => {
                const isPlanExpanded = !!expandedPlanIds[planReq.id];
                const selection = planPublishTargets[planReq.id] || { neighbor: false, contractor: false };
                const canSelectNeighbor = planReq.risk_level !== 'high';
                const hasSelection = (canSelectNeighbor && selection.neighbor) || selection.contractor;

                return (
                  <div key={planReq.id} className="bg-white rounded-2xl border border-zinc-200 p-5 space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 text-xs text-zinc-500">
                          <span>{planReq.city}</span>
                          <span>•</span>
                          <span>{planReq.category}</span>
                        </div>
                        <h2 className="text-lg font-bold mt-1">{planReq.title}</h2>
                        <p className="text-sm text-zinc-600 mt-1 whitespace-pre-line">{planReq.description}</p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDeleteRequest(planReq.id)}
                        className="p-2 rounded-xl text-zinc-400 hover:text-red-600 hover:bg-red-50 transition shrink-0"
                        title="Izbriši"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {planReq.ai_analysis && planReq.ai_analysis.steps && (
                      <div className="pt-2 border-t border-zinc-100 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedPlanIds((prev) => ({ ...prev, [planReq.id]: !isPlanExpanded }))
                            }
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-100 hover:bg-zinc-200/80 text-zinc-800 text-xs font-medium transition"
                          >
                            <span>{isPlanExpanded ? 'Skrij načrt' : 'Prikaži načrt'}</span>
                            {isPlanExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleCopyPlan(planReq.ai_analysis, `plan-${planReq.id}`)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition ${
                              copiedId === `plan-${planReq.id}`
                                ? 'bg-[#235d39] text-white border-[#235d39]'
                                : 'bg-white text-zinc-700 border-zinc-200 hover:border-[#235d39]/50'
                            }`}
                          >
                            {copiedId === `plan-${planReq.id}` ? (
                              <><Check className="w-3.5 h-3.5" /> Kopirano</>
                            ) : (
                              <><Copy className="w-3.5 h-3.5 text-[#235d39]" /> Kopiraj načrt</>
                            )}
                          </button>
                        </div>

                        {isPlanExpanded && (
                          <div className="pt-1">
                            <AIPlanDetails plan={planReq.ai_analysis} />
                          </div>
                        )}
                      </div>
                    )}

                    <div className="pt-3 border-t border-zinc-100 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={!canSelectNeighbor}
                          onClick={() =>
                            setPlanPublishTargets((prev) => ({
                              ...prev,
                              [planReq.id]: { ...selection, neighbor: !selection.neighbor },
                            }))
                          }
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition ${
                            !canSelectNeighbor
                              ? 'opacity-40 cursor-not-allowed bg-zinc-50 border-zinc-200 text-zinc-400'
                              : selection.neighbor
                              ? 'bg-[#235d39]/10 border-[#235d39] text-[#235d39]'
                              : 'bg-white border-zinc-200 text-zinc-700 hover:border-zinc-300'
                          }`}
                        >
                          <HeartHandshake className="w-3.5 h-3.5" />
                          <span>Sosedom</span>
                          {selection.neighbor && canSelectNeighbor && <Check className="w-3.5 h-3.5" />}
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setPlanPublishTargets((prev) => ({
                              ...prev,
                              [planReq.id]: { ...selection, contractor: !selection.contractor },
                            }))
                          }
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition ${
                            selection.contractor
                              ? 'bg-amber-50 border-amber-500 text-amber-800'
                              : 'bg-white border-zinc-200 text-zinc-700 hover:border-zinc-300'
                          }`}
                        >
                          <HardHat className="w-3.5 h-3.5 text-amber-600" />
                          <span>Mojstrom</span>
                          {selection.contractor && <Check className="w-3.5 h-3.5" />}
                        </button>
                      </div>

                      {hasSelection && (
                        <button
                          type="button"
                          disabled={publishingPlanId === planReq.id}
                          onClick={() => handlePublishSavedPlan(planReq)}
                          className="px-4 py-1.5 rounded-xl bg-[#235d39] text-white text-xs font-medium hover:bg-[#1b482c] disabled:opacity-50 transition"
                        >
                          {publishingPlanId === planReq.id ? 'Objavljam...' : 'Objavi projekt'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* 4. ZAVIHEK: MOJE PONUDBE */}
        {activeTab === 'my_offers' && currentUser && (
          <div className="space-y-4">
            <h1 className="text-xl font-bold">Moje ponudbe ({myOffersCount})</h1>

            {mySubmittedOffers.length === 0 ? (
              <div className="bg-white rounded-2xl border border-zinc-200 p-8 text-center text-sm text-zinc-500">
                Nimate še oddanih ponudb.
              </div>
            ) : (
              mySubmittedOffers.map(({ req, offer }) => {
                const alreadyReviewed = allReviews.some(
                  (rev) => rev.request_id === req.id && rev.reviewer_id === currentUser.id
                );

                return (
                  <div
                    key={offer.id}
                    className={`bg-white rounded-2xl border p-5 space-y-3 ${
                      offer.status === 'accepted' ? 'border-[#235d39]' : 'border-zinc-200'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5 text-xs text-zinc-500 mb-0.5">
                          <span>{req.city}</span>
                          <span>•</span>
                          <UserBadge profile={req.author} />
                        </div>
                        <h2 className="text-lg font-bold">{req.title}</h2>
                      </div>

                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                          offer.status === 'accepted'
                            ? 'bg-[#235d39]/15 text-[#235d39]'
                            : offer.status === 'rejected'
                            ? 'bg-zinc-100 text-zinc-500'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {offer.status === 'accepted'
                          ? req.status === 'completed'
                            ? 'Zaključeno ✓'
                            : 'Izbrani ste!'
                          : offer.status === 'rejected'
                          ? 'Zavrnjeno'
                          : 'V čakanju'}
                      </span>
                    </div>

                    <p className="text-sm text-zinc-600 whitespace-pre-line">{req.description}</p>

                    <div className="p-3 rounded-xl bg-zinc-50 border border-zinc-100 space-y-1.5 text-xs sm:text-sm">
                      <div className="flex items-center justify-between">
                        <span className="text-zinc-500">{offer.availability}</span>
                        {offer.offer_type === 'contractor' ? (
                          <span className="font-bold text-zinc-900">{offer.price} €</span>
                        ) : (
                          <span className="text-xs font-medium text-[#235d39]">Brezplačna pomoč</span>
                        )}
                      </div>
                      <p className="text-zinc-700">{offer.message}</p>
                    </div>

                    {offer.status === 'accepted' && (
                      <ContactInfoBar profile={req.author} />
                    )}

                    <div className="flex items-center justify-between pt-1">
                      {offer.status === 'pending' && (
                        <button
                          type="button"
                          onClick={() => handleDeleteOffer(offer.id)}
                          className="text-xs font-medium text-red-600 hover:underline"
                        >
                          Umakni ponudbo
                        </button>
                      )}

                      {offer.status === 'accepted' && req.author && req.status === 'completed' && (
                        !alreadyReviewed ? (
                          <button
                            type="button"
                            onClick={() =>
                              setReviewModal({
                                requestId: req.id,
                                targetUser: req.author!,
                                isContractor: false,
                              })
                            }
                            className="px-3.5 py-1.5 rounded-xl bg-amber-500 text-white text-xs font-medium hover:bg-amber-600"
                          >
                            Oceni naročnika
                          </button>
                        ) : (
                          <span className="text-xs text-zinc-400">Ocenjeno ✓</span>
                        )
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* 5. ZAVIHEK: MEDSOSEDSKA POMOČ */}
        {activeTab === 'neighbor_feed' && currentUser?.role === 'user' && (
          <div className="space-y-4">
            <h1 className="text-xl font-bold">Medsosedska pomoč</h1>

            <CityFilterBar />

            {(() => {
              const filtered = requests.filter(
                (r) =>
                  (r.service_level === 'neighbor' || r.service_level === 'both') &&
                  r.user_id !== currentUser.id &&
                  (cityFilter === 'ALL' || r.city === cityFilter)
              );

              if (filtered.length === 0) {
                return (
                  <div className="bg-white rounded-2xl border border-zinc-200 p-8 text-center text-sm text-zinc-500">
                    Trenutno ni odprtih prošenj.
                  </div>
                );
              }

              return filtered.map((req) => {
                const myOffer = req.offers?.find((o) => o.provider_id === currentUser.id);
                const alreadyReviewed = allReviews.some(
                  (rev) => rev.request_id === req.id && rev.reviewer_id === currentUser.id
                );

                return (
                  <div key={req.id} className="bg-white rounded-2xl border border-zinc-200 p-5 space-y-3">
                    <div>
                      <div className="flex items-center gap-1.5 text-xs text-zinc-500 mb-0.5">
                        <UserBadge profile={req.author} />
                        <span>•</span>
                        <span>{req.city}</span>
                      </div>
                      <h2 className="text-lg font-bold">{req.title}</h2>
                      <p className="text-sm text-zinc-600 mt-1 whitespace-pre-line">{req.description}</p>
                    </div>

                    {myOffer ? (
                      <div className="p-3 rounded-xl bg-[#235d39]/5 border border-[#235d39]/30 text-sm space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-[#235d39] text-xs sm:text-sm">
                            {myOffer.status === 'accepted'
                              ? req.status === 'completed'
                                ? 'Zaključeno ✓'
                                : 'Izbrani ste!'
                              : 'Ponudba oddana ✓'}
                          </span>

                          {myOffer.status === 'pending' && (
                            <button
                              type="button"
                              onClick={() => handleDeleteOffer(myOffer.id)}
                              className="text-xs font-medium text-red-600 hover:underline"
                            >
                              Umakni
                            </button>
                          )}
                        </div>

                        {myOffer.status === 'accepted' && req.author && (
                          <>
                            <ContactInfoBar profile={req.author} />
                            {req.status === 'completed' && !alreadyReviewed && (
                              <button
                                type="button"
                                onClick={() =>
                                  setReviewModal({
                                    requestId: req.id,
                                    targetUser: req.author!,
                                    isContractor: false,
                                  })
                                }
                                className="px-3 py-1.5 rounded-xl bg-amber-500 text-white text-xs font-medium hover:bg-amber-600"
                              >
                                Oceni naročnika
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    ) : req.status === 'open' ? (
                      offeringRequestId === req.id ? (
                        <div className="pt-3 border-t border-zinc-100 space-y-2.5">
                          <input
                            type="text"
                            value={offerAvailability}
                            onChange={(e) => setOfferAvailability(e.target.value)}
                            placeholder="Kdaj imate čas?"
                            className="w-full px-3 py-2 rounded-xl border border-zinc-200 text-sm"
                          />
                          <textarea
                            rows={2}
                            value={offerMessage}
                            onChange={(e) => setOfferMessage(e.target.value)}
                            placeholder="Sporočilo sosedu..."
                            className="w-full px-3 py-2 rounded-xl border border-zinc-200 text-sm"
                          />
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => handleSubmitOffer(req)}
                              disabled={submittingOffer || !offerMessage.trim()}
                              className="px-4 py-2 rounded-xl bg-[#235d39] text-white text-xs sm:text-sm font-medium hover:bg-[#1b482c]"
                            >
                              {submittingOffer ? 'Pošiljam...' : 'Potrdi pomoč'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setOfferingRequestId(null)}
                              className="px-3 py-2 rounded-xl border border-zinc-200 text-xs sm:text-sm"
                            >
                              Prekliči
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => { setOfferingRequestId(req.id); setOfferMessage(''); }}
                          className="px-4 py-2 rounded-xl bg-[#235d39] text-white text-xs sm:text-sm font-medium hover:bg-[#1b482c]"
                        >
                          Ponudi pomoč
                        </button>
                      )
                    ) : (
                      <span className="text-xs text-zinc-400">Oddano.</span>
                    )}
                  </div>
                );
              });
            })()}
          </div>
        )}

        {/* 6. ZAVIHEK: POVPRAŠEVANJA ZA MOJSTRE */}
        {activeTab === 'contractor_feed' && currentUser?.role === 'contractor' && (
          <div className="space-y-4">
            <h1 className="text-xl font-bold">Povpraševanja strank</h1>

            <CityFilterBar />

            {(() => {
              const filtered = requests.filter(
                (r) =>
                  (r.service_level === 'contractor' || r.service_level === 'both') &&
                  (cityFilter === 'ALL' || r.city === cityFilter)
              );

              if (filtered.length === 0) {
                return (
                  <div className="bg-white rounded-2xl border border-zinc-200 p-8 text-center text-sm text-zinc-500">
                    Trenutno ni objavljenih povpraševanj.
                  </div>
                );
              }

              return filtered.map((req) => {
                const myOffer = req.offers?.find((o) => o.provider_id === currentUser.id);
                const alreadyReviewed = allReviews.some(
                  (rev) => rev.request_id === req.id && rev.reviewer_id === currentUser.id
                );

                return (
                  <div key={req.id} className="bg-white rounded-2xl border border-zinc-200 p-5 space-y-3">
                    <div>
                      <div className="flex items-center gap-1.5 text-xs text-zinc-500 mb-0.5">
                        <span className="font-medium text-[#235d39]">{req.category}</span>
                        <span>•</span>
                        <span>{req.city}</span>
                        <span>•</span>
                        <UserBadge profile={req.author} />
                      </div>
                      <h2 className="text-lg font-bold">{req.title}</h2>
                      <p className="text-sm text-zinc-600 mt-1 whitespace-pre-line">{req.description}</p>
                    </div>

                    {myOffer ? (
                      <div className="p-3 rounded-xl bg-zinc-50 border border-zinc-200 text-sm space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-xs sm:text-sm">
                            {myOffer.status === 'accepted'
                              ? `Izbrani ste! (${myOffer.price} €)`
                              : `Oddana ponudba: ${myOffer.price} €`}
                          </span>

                          {myOffer.status === 'pending' && (
                            <button
                              type="button"
                              onClick={() => handleDeleteOffer(myOffer.id)}
                              className="text-xs font-medium text-red-600 hover:underline"
                            >
                              Umakni
                            </button>
                          )}
                        </div>

                        {myOffer.status === 'accepted' && req.author && (
                          <>
                            <ContactInfoBar profile={req.author} />
                            {req.status === 'completed' && !alreadyReviewed && (
                              <button
                                type="button"
                                onClick={() =>
                                  setReviewModal({
                                    requestId: req.id,
                                    targetUser: req.author!,
                                    isContractor: false,
                                  })
                                }
                                className="px-3 py-1.5 rounded-xl bg-amber-500 text-white text-xs font-medium hover:bg-amber-600"
                              >
                                Oceni stranko
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    ) : req.status === 'open' ? (
                      offeringRequestId === req.id ? (
                        <div className="pt-3 border-t border-zinc-100 space-y-2.5">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <input
                              type="number"
                              value={offerPrice}
                              onChange={(e) => setOfferPrice(e.target.value)}
                              placeholder="Cena v €"
                              className="px-3 py-2 rounded-xl border border-zinc-200 text-sm"
                            />
                            <input
                              type="text"
                              value={offerAvailability}
                              onChange={(e) => setOfferAvailability(e.target.value)}
                              placeholder="Termin"
                              className="px-3 py-2 rounded-xl border border-zinc-200 text-sm"
                            />
                          </div>
                          <textarea
                            rows={2}
                            value={offerMessage}
                            onChange={(e) => setOfferMessage(e.target.value)}
                            placeholder="Opis ponudbe..."
                            className="w-full px-3 py-2 rounded-xl border border-zinc-200 text-sm"
                          />
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => handleSubmitOffer(req)}
                              disabled={submittingOffer || !offerPrice || !offerMessage.trim()}
                              className="px-4 py-2 rounded-xl bg-[#235d39] text-white text-xs sm:text-sm font-medium hover:bg-[#1b482c]"
                            >
                              {submittingOffer ? 'Pošiljam...' : 'Pošlji ponudbo'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setOfferingRequestId(null)}
                              className="px-3 py-2 rounded-xl border border-zinc-200 text-xs sm:text-sm"
                            >
                              Prekliči
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => { setOfferingRequestId(req.id); setOfferPrice(''); setOfferMessage(''); }}
                          className="px-4 py-2 rounded-xl bg-[#235d39] text-white text-xs sm:text-sm font-medium hover:bg-[#1b482c]"
                        >
                          Oddaj ponudbo
                        </button>
                      )
                    ) : (
                      <span className="text-xs text-zinc-400">Oddano.</span>
                    )}
                  </div>
                );
              });
            })()}
          </div>
        )}

        {/* 7. ZAVIHEK: SEZNAM MOJSTROV */}
        {activeTab === 'contractors_list' && currentUser && (
          <div className="space-y-4">
            <h1 className="text-xl font-bold">Seznam mojstrov</h1>

            <CityFilterBar showSearch showCategories />

            {(() => {
              const query = directorySearch.trim().toLowerCase();
              const contractors = getCombinedContractors().filter((p) => {
                if (cityFilter !== 'ALL' && p.city !== cityFilter) return false;
                if (categoryFilter !== 'ALL' && !(p.skills || []).includes(categoryFilter)) return false;
                if (!query) return true;
                const isReg = p.is_registered !== false;
                const haystack = `${p.company_name || ''} ${isReg ? p.full_name : ''} ${p.city} ${p.bio || ''} ${(p.skills || []).join(' ')}`.toLowerCase();
                return haystack.includes(query);
              });

              if (contractors.length === 0) {
                return (
                  <div className="bg-white rounded-2xl border border-zinc-200 p-8 text-center text-sm text-zinc-500">
                    Ni najdenih podjetij.
                  </div>
                );
              }

              return (
                <div className="grid grid-cols-1 gap-3">
                  {contractors.map((contractor) => {
                    const isRegistered = contractor.is_registered !== false;
                    const stats = isRegistered ? getUserRatingStats(contractor.id) : { avg: null, count: 0, reviews: [] };

                    return (
                      <div
                        key={contractor.id}
                        className={`rounded-2xl border p-5 space-y-3 ${
                          isRegistered
                            ? 'bg-white border-[#235d39]/30 shadow-xs'
                            : 'bg-white/80 border-zinc-200'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setViewedProfileId(contractor.id)}
                                className="text-base font-bold text-zinc-900 hover:underline text-left"
                              >
                                {contractor.company_name || contractor.full_name}
                              </button>

                              {isRegistered ? (
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#235d39] bg-[#235d39]/10 px-2 py-0.5 rounded-full">
                                  <CheckCircle2 className="w-3 h-3" /> Registriran
                                </span>
                              ) : (
                                <span className="text-[11px] font-medium text-zinc-500 bg-zinc-100 px-2 py-0.5 rounded-full">
                                  Še ni registriran
                                </span>
                              )}

                              {isRegistered && (
                                <span className="inline-flex items-center gap-0.5 text-xs font-medium text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full">
                                  <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                                  {stats.avg ? `${stats.avg} (${stats.count})` : 'Nov'}
                                </span>
                              )}
                            </div>

                            <div className="text-xs text-zinc-500 flex flex-wrap items-center gap-1.5 mt-1">
                              <span>{contractor.city}</span>
                              {isRegistered && contractor.company_name && contractor.full_name && (
                                <>
                                  <span>•</span>
                                  <span>{contractor.full_name}</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        {contractor.bio && (
                          <p className="text-sm text-zinc-600">{contractor.bio}</p>
                        )}

                        {contractor.skills && contractor.skills.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {contractor.skills.map((skill, idx) => (
                              <span
                                key={idx}
                                className="px-2.5 py-0.5 rounded-lg bg-amber-50 text-amber-900 text-xs font-medium"
                              >
                                {skill}
                              </span>
                            ))}
                          </div>
                        )}

                        {isRegistered && (
                          <ContactInfoBar profile={contractor} />
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        )}

        {/* 8. ZAVIHEK: MOJ RAČUN */}
        {activeTab === 'profile' && currentUser && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h1 className="text-xl font-bold">Moj račun</h1>
              <button
                onClick={() => setViewedProfileId(currentUser.id)}
                className="text-xs sm:text-sm text-[#235d39] font-medium hover:underline"
              >
                Javni profil →
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="bg-white rounded-2xl border border-zinc-200 p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-zinc-500 mb-1">Ime in priimek</label>
                  <input
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-zinc-200 text-sm"
                  />
                </div>

                {currentUser.role === 'contractor' && (
                  <div>
                    <label className="block text-xs font-medium text-zinc-500 mb-1">Podjetje / s.p.</label>
                    <input
                      type="text"
                      required
                      value={editCompany}
                      onChange={(e) => setEditCompany(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-zinc-200 text-sm"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-zinc-500 mb-1">Kraj</label>
                  <CitySearchSelect
                    value={editCity}
                    onChange={setEditCity}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-500 mb-1">Telefon</label>
                  <input
                    type="text"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    placeholder="041 123 456"
                    className="w-full px-3 py-2 rounded-xl border border-zinc-200 text-sm"
                  />
                </div>
              </div>

              {currentUser.role === 'contractor' && (
                <div className="space-y-2">
                  <label className="block text-xs font-medium text-zinc-500">Kategorije storitev</label>
                  <div className="flex flex-wrap gap-1.5">
                    {SERVICE_CATEGORIES.map((cat) => {
                      const selected = editCategories.includes(cat);
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => toggleCategorySelection(cat, editCategories, setEditCategories)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition ${
                            selected
                              ? 'bg-[#235d39] text-white border-[#235d39]'
                              : 'bg-zinc-50 text-zinc-700 border-zinc-200 hover:border-zinc-300'
                          }`}
                        >
                          {selected ? `✓ ${cat}` : cat}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-zinc-500 mb-1">Predstavitev</label>
                <textarea
                  rows={3}
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-500 mb-1">
                  {currentUser.role === 'contractor' ? 'Dodatne specializacije (vejica)' : 'Veščine in orodje (vejica)'}
                </label>
                <input
                  type="text"
                  value={editSkills}
                  onChange={(e) => setEditSkills(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 text-sm"
                />
              </div>

              {currentUser.role === 'user' && (
                <label className="flex items-center gap-2.5 pt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editNeighborAvailable}
                    onChange={(e) => setEditNeighborAvailable(e.target.checked)}
                    className="rounded border-zinc-300 text-[#235d39] focus:ring-[#235d39]"
                  />
                  <span className="text-sm text-zinc-700">Prejemaj prošnje za medsosedsko pomoč</span>
                </label>
              )}

              <button
                type="submit"
                disabled={savingProfile}
                className="px-5 py-2.5 rounded-xl bg-[#235d39] text-white text-sm font-medium hover:bg-[#1b482c]"
              >
                {savingProfile ? 'Shranjujem...' : 'Shrani'}
              </button>
            </form>
          </div>
        )}
      </main>

      {/* MODAL: PRIJAVA IN REGISTRACIJA */}
      {showAuthModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">
                {authMode === 'login' ? 'Prijava' : 'Registracija'}
              </h2>
              <button onClick={() => setShowAuthModal(false)} className="text-zinc-400 hover:text-zinc-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1 p-1 bg-zinc-100 rounded-xl text-sm">
              <button
                type="button"
                onClick={() => { setAuthMode('login'); setAuthError(''); }}
                className={`py-1.5 rounded-lg font-medium transition ${authMode === 'login' ? 'bg-white shadow-xs' : 'text-zinc-500'}`}
              >
                Prijava
              </button>
              <button
                type="button"
                onClick={() => { setAuthMode('register'); setAuthError(''); }}
                className={`py-1.5 rounded-lg font-medium transition ${authMode === 'register' ? 'bg-white shadow-xs' : 'text-zinc-500'}`}
              >
                Registracija
              </button>
            </div>

            {authError && (
              <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs">{authError}</div>
            )}

            <form onSubmit={handleAuthSubmit} className="space-y-3">
              {authMode === 'register' && (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setRegRole('user')}
                      className={`p-3 rounded-xl border text-left text-xs ${
                        regRole === 'user' ? 'border-[#235d39] bg-[#235d39]/5 font-semibold' : 'border-zinc-200'
                      }`}
                    >
                      <User className="w-4 h-4 mb-1 text-[#235d39]" />
                      Fizična oseba
                    </button>
                    <button
                      type="button"
                      onClick={() => setRegRole('contractor')}
                      className={`p-3 rounded-xl border text-left text-xs ${
                        regRole === 'contractor' ? 'border-[#235d39] bg-[#235d39]/5 font-semibold' : 'border-zinc-200'
                      }`}
                    >
                      <HardHat className="w-4 h-4 mb-1 text-amber-600" />
                      Podjetje / s.p.
                    </button>
                  </div>

                  <input
                    type="text"
                    required
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="Ime in priimek"
                    className="w-full px-3 py-2 rounded-xl border border-zinc-200 text-sm"
                  />

                  {regRole === 'contractor' && (
                    <>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          required
                          value={regCompany}
                          onChange={(e) => setRegCompany(e.target.value)}
                          placeholder="Naziv podjetja"
                          className="px-3 py-2 rounded-xl border border-zinc-200 text-sm"
                        />
                        <input
                          type="text"
                          required
                          value={regTaxId}
                          onChange={(e) => setRegTaxId(e.target.value)}
                          placeholder="Davčna št."
                          className="px-3 py-2 rounded-xl border border-zinc-200 text-sm"
                        />
                      </div>

                      <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto p-2 rounded-xl border border-zinc-200 bg-zinc-50/60">
                        {SERVICE_CATEGORIES.map((cat) => {
                          const selected = regCategories.includes(cat);
                          return (
                            <button
                              key={cat}
                              type="button"
                              onClick={() => toggleCategorySelection(cat, regCategories, setRegCategories)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition ${
                                selected
                                  ? 'bg-[#235d39] text-white border-[#235d39]'
                                  : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-300'
                              }`}
                            >
                              {selected ? `✓ ${cat}` : cat}
                            </button>
                          );
                        })}
                      </div>
                    </>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <CitySearchSelect
                      value={regCity}
                      onChange={setRegCity}
                    />
                    <input
                      type="text"
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      placeholder="Telefon"
                      className="px-3 py-2 rounded-xl border border-zinc-200 text-sm"
                    />
                  </div>
                </>
              )}

              <input
                type="email"
                required
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                placeholder="E-pošta"
                className="w-full px-3 py-2 rounded-xl border border-zinc-200 text-sm"
              />
              <input
                type="password"
                required
                minLength={6}
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                placeholder="Geslo"
                className="w-full px-3 py-2 rounded-xl border border-zinc-200 text-sm"
              />

              {authMode === 'register' && (
                <label className="flex items-start gap-2 text-xs text-zinc-600 pt-1">
                  <input
                    type="checkbox"
                    checked={regAgreed}
                    onChange={(e) => setRegAgreed(e.target.checked)}
                    className="mt-0.5 rounded border-zinc-300 text-[#235d39]"
                  />
                  <span>
                    {regRole === 'user'
                      ? 'Strinjam se s pogoji uporabe in brezplačno medsosedsko pomočjo.'
                      : 'Potrjujem registrirano dejavnost za opravljanje storitev.'}
                  </span>
                </label>
              )}

              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full py-2.5 rounded-xl bg-[#235d39] text-white text-sm font-medium hover:bg-[#1b482c]"
              >
                {authSubmitting ? 'Počakajte...' : authMode === 'login' ? 'Prijavi se' : 'Registriraj se'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: JAVNI PROFIL UPORABNIKA / PODJETJA */}
      {viewedProfileId && (() => {
        const prof = findProfileById(viewedProfileId);
        if (!prof) return null;
        const isRegistered = prof.is_registered !== false;
        const stats = isRegistered ? getUserRatingStats(prof.id) : { avg: null, count: 0, reviews: [] };

        return (
          <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl max-h-[85vh] overflow-y-auto">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#235d39]">
                      {prof.role === 'contractor' ? 'Podjetje / s.p.' : 'Član'}
                    </span>
                    {prof.role === 'contractor' && (
                      isRegistered ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#235d39] bg-[#235d39]/10 px-2 py-0.5 rounded-full">
                          <CheckCircle2 className="w-3 h-3" /> Registriran
                        </span>
                      ) : (
                        <span className="text-[11px] font-medium text-zinc-500 bg-zinc-100 px-2 py-0.5 rounded-full">
                          Še ni registriran
                        </span>
                      )
                    )}
                  </div>
                  <h2 className="text-xl font-bold mt-0.5">
                    {prof.role === 'contractor' && prof.company_name ? prof.company_name : prof.full_name}
                  </h2>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    {prof.city} {isRegistered && prof.role === 'contractor' && prof.full_name ? `• ${prof.full_name}` : ''}
                  </p>
                </div>
                <button onClick={() => setViewedProfileId(null)} className="text-zinc-400 hover:text-zinc-600">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {isRegistered && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-zinc-50 border border-zinc-100 text-sm">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                  <span className="font-bold">{stats.avg || 'Brez ocen'}</span>
                  <span className="text-xs text-zinc-500">({stats.count})</span>
                </div>
              )}

              {isRegistered && prof.role === 'contractor' && (
                <ContactInfoBar profile={prof} />
              )}

              {prof.bio && <p className="text-sm text-zinc-700">{prof.bio}</p>}

              {prof.skills && prof.skills.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {prof.skills.map((s, idx) => (
                    <span
                      key={idx}
                      className={`px-2.5 py-0.5 rounded-lg text-xs font-medium ${
                        prof.role === 'contractor'
                          ? 'bg-amber-50 text-amber-900'
                          : 'bg-zinc-100 text-zinc-700'
                      }`}
                    >
                      {s}
                    </span>
                  ))}
                </div>
              )}

              {isRegistered && (
                <div className="pt-3 border-t border-zinc-100 space-y-2.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                    Mnenja ({stats.count})
                  </h3>
                  {stats.reviews.length === 0 ? (
                    <p className="text-xs text-zinc-400">Še brez ocen.</p>
                  ) : (
                    stats.reviews.map((rev) => (
                      <div key={rev.id} className="p-3 rounded-xl border border-zinc-100 bg-zinc-50/50 text-xs space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold">{rev.reviewer?.full_name || 'Uporabnik'}</span>
                          <span className="text-amber-600 font-bold">{'★'.repeat(rev.rating)}</span>
                        </div>
                        {rev.tags && rev.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {rev.tags.map((t, i) => (
                              <span key={i} className="px-2 py-0.5 rounded bg-[#235d39]/10 text-[#235d39] text-[11px]">{t}</span>
                            ))}
                          </div>
                        )}
                        {rev.comment && <p className="text-zinc-600 pt-0.5">{rev.comment}</p>}
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* MODAL: ODDAJA OCENE */}
      {reviewModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleSubmitReview} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Oceni sodelovanje</h2>
              <button type="button" onClick={() => setReviewModal(null)} className="text-zinc-400">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-zinc-600">
              <strong>{reviewModal.targetUser.company_name || reviewModal.targetUser.full_name}</strong>
            </p>

            <div className="flex gap-2 justify-center py-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setReviewRating(star)}
                  className="p-1"
                >
                  <Star className={`w-7 h-7 ${star <= reviewRating ? 'fill-amber-400 text-amber-400' : 'text-zinc-300'}`} />
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(reviewModal.isContractor
                ? ['Držal se je cene', 'Kakovostno delo', 'Točen prihod', 'Čisto za sabo']
                : ['Prijazen', 'Točen', 'Zanesljiv', 'Dobra komunikacija']
              ).map((tag) => {
                const active = reviewTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() =>
                      setReviewTags(active ? reviewTags.filter((t) => t !== tag) : [...reviewTags, tag])
                    }
                    className={`px-2.5 py-1 rounded-xl text-xs border transition ${
                      active ? 'bg-[#235d39] text-white border-[#235d39]' : 'border-zinc-200 text-zinc-600'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>

            <textarea
              rows={3}
              required
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="Kratek komentar..."
              className="w-full px-3 py-2 rounded-xl border border-zinc-200 text-sm"
            />

            <button
              type="submit"
              disabled={submittingReview}
              className="w-full py-2.5 rounded-xl bg-[#235d39] text-white text-sm font-medium hover:bg-[#1b482c]"
            >
              {submittingReview ? 'Oddajam...' : 'Oddaj oceno'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}