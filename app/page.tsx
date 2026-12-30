'use client';

import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import {
  SLOVENIAN_CITIES,
  SLOVENIAN_REGIONS,
  getRegionForCity,
  REGION_CENTER_GPS,
  SLOVENIAN_POSTAL_CODES,
  getPostalCodesForRegion,
  calculateDistanceKm,
  getCoordinatesForLocation,
} from '@/lib/slovenia-data';
import {
  Sparkles, HeartHandshake, HardHat,
  MapPin, ShieldAlert, CheckCircle2, Star, User, LogOut,
  Clock, X, Loader2, Bell, CheckCheck, FileText,
  Settings, ChevronDown, ChevronUp, Filter, CheckCircle, AlertTriangle, Trash2, HelpCircle, AlertOctagon, ArrowLeft, ArrowRight, Check,
  Mail, Phone, Briefcase, Search, Copy, Bookmark, Wrench, RotateCcw, Ban
} from 'lucide-react';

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

function getCityGps(cityName: string): { lat: number; lon: number } {
  if (CITY_GPS[cityName]) return CITY_GPS[cityName];
  const fromPostal = getCoordinatesForLocation(cityName);
  if (fromPostal) return fromPostal;
  const region = getRegionForCity(cityName);
  return REGION_CENTER_GPS[region] || { lat: 46.0569, lon: 14.5058 };
}

function projectToSimpleMaps(lat: number, lon: number): { x: number; y: number } {
  const x = 90.9 + (lon - 13.522763280110672) * 288.6254;
  const y = 600.4 - (lat - 45.49565304922817) * 416.5784;
  return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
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
  service_regions?: string[];
  service_radius_km?: number;
  available_for_neighbor_help: boolean;
  is_verified: boolean;
  is_registered?: boolean;
  maticna?: string;
  postal_code?: string;
  legal_form?: string;
  created_at: string;
}

interface AjpesRow {
  id: string;
  maticna: string;
  company_name: string;
  postal_code: string | null;
  city: string | null;
  legal_form: string | null;
  skills: string[] | null;
  is_claimed: boolean;
  created_at: string;
}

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
  urgency?: 'urgent' | 'this_week' | 'flexible';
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
  if (plan.summary) {
    lines.push(plan.summary);
  }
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

function ajpesRowToProfile(row: AjpesRow): Profile {
  const cityClean = row.city || 'Ljubljana';
  return {
    id: row.id,
    email: '',
    role: 'contractor',
    full_name: '',
    company_name: row.company_name,
    tax_id: '',
    maticna: row.maticna,
    postal_code: row.postal_code || '',
    legal_form: row.legal_form || '',
    city: cityClean,
    phone: '',
    bio: row.legal_form ? `${row.legal_form} (iz poslovnega registra AJPES)` : 'Podjetje iz poslovnega registra AJPES.',
    skills: row.skills || [],
    service_regions: [getRegionForCity(row.postal_code || cityClean)],
    service_radius_km: 30,
    available_for_neighbor_help: false,
    is_verified: false,
    is_registered: false,
    created_at: row.created_at,
  };
}

// ISKALNI IZBIRNIK VSEH URADNIH POŠTNIH ŠTEVILK IN POŠT
function CitySearchSelect({
  value,
  onChange,
  fullWidth = false,
}: {
  value: string;
  onChange: (newCity: string) => void;
  fullWidth?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapperRef = useRef<HTMLDivElement>(null);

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

  const trimmed = query.trim().toLowerCase();

  const filteredPostal = trimmed
    ? SLOVENIAN_POSTAL_CODES.filter(
        (p) =>
          p.code.startsWith(trimmed) ||
          p.name.toLowerCase().includes(trimmed)
      ).slice(0, 50)
    : SLOVENIAN_POSTAL_CODES.slice(0, 80);

  return (
    <div className={`relative ${fullWidth ? 'w-full' : ''}`} ref={wrapperRef}>
      <div
        onClick={() => setOpen(true)}
        className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-zinc-200 text-sm text-zinc-700 bg-white hover:border-[#235d39]/50 transition cursor-text ${
          fullWidth ? 'w-full' : ''
        }`}
      >
        <MapPin className="w-4 h-4 text-[#235d39] shrink-0" />
        <input
          type="text"
          value={open ? query : value}
          onFocus={() => {
            setOpen(true);
            setQuery('');
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!open) setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && filteredPostal.length > 0) {
              e.preventDefault();
              onChange(filteredPostal[0].name);
              setOpen(false);
              setQuery('');
            } else if (e.key === 'Escape') {
              setOpen(false);
              setQuery('');
            }
          }}
          placeholder={`${value} (ime ali poštna št.)`}
          aria-label="Izberi ali poišči pošto oziroma poštno številko"
          className={`${
            fullWidth ? 'flex-1 w-full' : 'w-44 sm:w-52'
          } bg-transparent border-0 focus:ring-0 focus:outline-none text-sm font-medium text-zinc-900 placeholder:text-zinc-900 p-0`}
        />
        <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
      </div>

      {open && (
        <div
          className={`absolute left-0 mt-1.5 max-h-60 overflow-y-auto bg-white rounded-xl border border-zinc-200 shadow-lg z-40 py-1 ${
            fullWidth ? 'w-full' : 'w-72'
          }`}
        >
          {filteredPostal.length === 0 ? (
            <div className="px-3 py-2 text-xs text-zinc-500">
              Ni najdene pošte za &raquo;{query}&laquo;.
            </div>
          ) : (
            filteredPostal.map((p) => {
              const isSelected = p.name === value;
              return (
                <button
                  key={p.code}
                  type="button"
                  onClick={() => {
                    onChange(p.name);
                    setOpen(false);
                    setQuery('');
                  }}
                  className={`w-full text-left px-3 py-2 text-sm flex items-center justify-between hover:bg-zinc-50 transition ${
                    isSelected ? 'font-semibold text-[#235d39] bg-[#235d39]/5' : 'text-zinc-700'
                  }`}
                >
                  <span className="truncate">
                    {p.code} {p.name}
                  </span>
                  <span className="text-[10px] text-zinc-400 ml-2 shrink-0">
                    {p.region}
                  </span>
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

function UrgencyBadge({ urgency }: { urgency?: string }) {
  if (urgency === 'urgent') {
    return (
      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-red-100 text-red-700">
        Nujno
      </span>
    );
  }
  if (urgency === 'this_week') {
    return (
      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800">
        V tem tednu
      </span>
    );
  }
  return (
    <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-zinc-100 text-zinc-600">
      Po dogovoru
    </span>
  );
}

const AJPES_PAGE_SIZE = 30;

export default function KdoZnaApp() {
  // Avtentikacija in profili
  const [currentUser, setCurrentUser] = useState<Profile | null>(null);
  const [allProfiles, setAllProfiles] = useState<Record<string, Profile>>({});
  const [allReviews, setAllReviews] = useState<Review[]>([]);
  const [loadingAuth, setLoadingAuth] = useState(true);

  // Podjetja iz Supabase tabele ajpes_companies (dinamično iskanje + paginacija)
  const [ajpesTotalCount, setAjpesTotalCount] = useState<number>(0);
  const [ajpesFilteredCount, setAjpesFilteredCount] = useState<number>(0);
  const [ajpesCompanies, setAjpesCompanies] = useState<Profile[]>([]);
  const [loadingAjpes, setLoadingAjpes] = useState<boolean>(false);
  const [ajpesPage, setAjpesPage] = useState<number>(0);
  const [ajpesHasMore, setAjpesHasMore] = useState<boolean>(false);
  const [claimingAjpesId, setClaimingAjpesId] = useState<string | null>(null);

  // Spustna menija v glavi
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const notifDropdownRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  // Navigacija in filtri
  const [activeTab, setActiveTab] = useState<TabKey>('new');
  const [cityFilter, setCityFilter] = useState<string>('ALL');
  const [regionFilter, setRegionFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [directorySearch, setDirectorySearch] = useState<string>('');
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [viewedProfile, setViewedProfile] = useState<Profile | null>(null);

  // Registracija / Prijava polja
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [regRole, setRegRole] = useState<'user' | 'contractor'>('user');
  const [regName, setRegName] = useState('');
  const [regCompany, setRegCompany] = useState('');
  const [regTaxId, setRegTaxId] = useState('');
  const [regCity, setRegCity] = useState('Oplotnica');
  const [regPhone, setRegPhone] = useState('');
  const [regCategories, setRegCategories] = useState<string[]>([]);
  const [regRegions, setRegRegions] = useState<string[]>(['Podravska']);
  const [regRadiusKm, setRegRadiusKm] = useState<number>(30);
  const [regAgreed, setRegAgreed] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // Vnos nove težave, zaporedna podvprašanja in AI diagnostika
  const [description, setDescription] = useState('');
  const [city, setCity] = useState('Oplotnica');
  const [projectUrgency, setProjectUrgency] = useState<'urgent' | 'this_week' | 'flexible'>('flexible');
  const [analyzing, setAnalyzing] = useState(false);
  const [followUpQuestions, setFollowUpQuestions] = useState<FollowUpQuestion[]>([]);
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [userAnswers, setUserAnswers] = useState<Record<number, string>>({});
  const [aiResult, setAiResult] = useState<AIAnalysis | null>(null);
  const [rejectionWarning, setRejectionWarning] = useState<string | null>(null);

  // Shranjevanje, kopiranje in razpiranje načrtov
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedPlanIds, setExpandedPlanIds] = useState<Record<string, boolean>>({});
  const [savingDiyPlan, setSavingDiyPlan] = useState(false);
  const [savedDiySuccess, setSavedDiySuccess] = useState(false);

  // Izbira prejemnikov objave pri shranjenih načrtih (v zavihku Moji načrti)
  const [planPublishTargets, setPlanPublishTargets] = useState<
    Record<string, { neighbor: boolean; contractor: boolean; urgency: 'urgent' | 'this_week' | 'flexible' }>
  >({});
  const [publishingPlanId, setPublishingPlanId] = useState<string | null>(null);

  // Izbira prejemnikov objave pri novem projektu
  const [publishNeighbors, setPublishNeighbors] = useState(false);
  const [publishContractors, setPublishContractors] = useState(false);
  const [publishing, setPublishing] = useState(false);

  // Seznam vseh oglasov iz baze
  const [requests, setRequests] = useState<RequestItem[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  // Oddaja ponudbe
  const [offeringRequestId, setOfferingRequestId] = useState<string | null>(null);
  const [offerPrice, setOfferPrice] = useState('');
  const [offerAvailability, setOfferAvailability] = useState('Danes popoldne ali jutri');
  const [offerMessage, setOfferMessage] = useState('');
  const [submittingOffer, setSubmittingOffer] = useState(false);

  // Oddaja ocene
  const [reviewModal, setReviewModal] = useState<{ requestId: string; targetUser: Profile; isContractor: boolean } | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTags, setReviewTags] = useState<string[]>([]);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  // Urejanje lastnega profila
  const [editName, setEditName] = useState('');
  const [editCompany, setEditCompany] = useState('');
  const [editCity, setEditCity] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editSkills, setEditSkills] = useState('');
  const [editCategories, setEditCategories] = useState<string[]>([]);
  const [editRegions, setEditRegions] = useState<string[]>([]);
  const [editRadiusKm, setEditRadiusKm] = useState<number>(30);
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
    fetchAjpesTotalCount();
  }, []);

  useEffect(() => {
    if (currentUser) {
      fetchNotifications(currentUser.id);
    } else {
      setNotifications([]);
    }
  }, [currentUser]);

  // Ko je uporabnik na seznamu mojstrov ali spremeni filter, naloži ustrezna podjetja iz ajpes_companies
  useEffect(() => {
    if (activeTab !== 'contractors_list') return;
    const timer = setTimeout(() => {
      fetchAjpesCompanies(0, true);
    }, 250);
    return () => clearTimeout(timer);
  }, [activeTab, cityFilter, regionFilter, categoryFilter, directorySearch]);

  function matchesCityOrPostalFilter(targetCity: string, filterVal: string): boolean {
    if (filterVal === 'ALL') return true;
    if (/^\d{4}$/.test(filterVal)) {
      const info = SLOVENIAN_POSTAL_CODES.find((p) => p.code === filterVal);
      if (!info) return false;
      return (
        targetCity.toLowerCase() === info.name.toLowerCase() ||
        targetCity.includes(filterVal)
      );
    }
    return targetCity.toLowerCase() === filterVal.toLowerCase();
  }

  async function fetchAjpesTotalCount() {
    const { count } = await supabase
      .from('ajpes_companies')
      .select('*', { count: 'exact', head: true })
      .eq('is_claimed', false);
    if (typeof count === 'number') {
      setAjpesTotalCount(count);
    }
  }

  async function fetchAjpesCompanies(pageIndex: number, reset = false) {
    setLoadingAjpes(true);
    try {
      const from = pageIndex * AJPES_PAGE_SIZE;
      const to = from + AJPES_PAGE_SIZE - 1;

      let query = supabase
        .from('ajpes_companies')
        .select('*', { count: 'exact' })
        .eq('is_claimed', false);

      if (cityFilter !== 'ALL') {
        if (/^\d{4}$/.test(cityFilter)) {
          query = query.eq('postal_code', cityFilter);
        } else {
          query = query.ilike('city', `%${cityFilter}%`);
        }
      } else if (regionFilter !== 'ALL') {
        const codesInRegion = getPostalCodesForRegion(regionFilter).map((p) => p.code);
        if (codesInRegion.length > 0 && codesInRegion.length <= 120) {
          query = query.in('postal_code', codesInRegion);
        }
      }

      if (categoryFilter !== 'ALL') {
        query = query.contains('skills', [categoryFilter]);
      }

      const trimmedSearch = directorySearch.trim();
      if (trimmedSearch) {
        query = query.or(
          `company_name.ilike.%${trimmedSearch}%,city.ilike.%${trimmedSearch}%,postal_code.ilike.%${trimmedSearch}%`
        );
      }

      const { data, count, error } = await query
        .order('company_name', { ascending: true })
        .range(from, to);

      if (error) {
        console.error('Napaka pri branju ajpes_companies:', error);
        return;
      }

      const mapped = ((data || []) as AjpesRow[]).map(ajpesRowToProfile);
      setAjpesCompanies((prev) => (reset ? mapped : [...prev, ...mapped]));
      setAjpesPage(pageIndex);
      if (typeof count === 'number') {
        setAjpesFilteredCount(count);
        setAjpesHasMore(from + mapped.length < count);
      } else {
        setAjpesHasMore(mapped.length === AJPES_PAGE_SIZE);
      }
    } finally {
      setLoadingAjpes(false);
    }
  }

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
      setEditRegions(
        p.service_regions && p.service_regions.length > 0
          ? p.service_regions
          : [getRegionForCity(p.city || 'Ljubljana')]
      );
      setEditRadiusKm(p.service_radius_km || 30);
    } else {
      setEditCategories([]);
      setEditSkills(skillsArr.join(', '));
      setEditRegions([]);
      setEditRadiusKm(30);
    }
    setEditNeighborAvailable(p.available_for_neighbor_help);
  }

  function toggleSelection(item: string, list: string[], setter: (val: string[]) => void) {
    if (list.includes(item)) {
      setter(list.filter((c) => c !== item));
    } else {
      setter([...list, item]);
    }
  }

  // Prevzem profila podjetja iz AJPES registra
  function handleClaimProfile(company: Profile) {
    setViewedProfile(null);
    setAuthMode('register');
    setRegRole('contractor');
    setRegCompany(company.company_name || '');
    setRegTaxId(company.tax_id || '');
    setClaimingAjpesId(company.id.startsWith('ajpes-') ? company.id : null);
    const matchedCity = SLOVENIAN_CITIES.find(
      (c) => c.toLowerCase() === (company.city || '').toLowerCase()
    ) || company.city || 'Ljubljana';
    setRegCity(matchedCity);
    setRegRegions([getRegionForCity(company.postal_code || matchedCity)]);
    setRegRadiusKm(30);
    setRegCategories(company.skills || []);
    setAuthError('');
    setShowAuthModal(true);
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
      alert('Kopiranje ni uspelo. Poskusite ročno označiti besedilo.');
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

  // Pametno pošiljanje obvestil glede na REGIJO ali RADIJ (km) in KATEGORIJO del
  async function notifyMatchingUsers(
    projectCity: string,
    projectTitle: string,
    projectCategory: string,
    level: 'neighbor' | 'contractor' | 'both'
  ) {
    if (!currentUser) return;
    const projectRegion = getRegionForCity(projectCity);
    const projectCoords = getCoordinatesForLocation(projectCity);
    const profilesList = Object.values(allProfiles);

    for (const prof of profilesList) {
      if (prof.id === currentUser.id) continue;

      const profRegions =
        prof.service_regions && prof.service_regions.length > 0
          ? prof.service_regions
          : [getRegionForCity(prof.city)];

      const matchesRegion = profRegions.includes(projectRegion);

      const profCoords = getCoordinatesForLocation(prof.city);
      const profRadius = prof.service_radius_km || 30;
      const isWithinRadius =
        projectCoords && profCoords
          ? calculateDistanceKm(projectCoords.lat, projectCoords.lon, profCoords.lat, profCoords.lon) <= profRadius
          : false;

      const matchesLocation = matchesRegion || isWithinRadius;

      if (
        (level === 'neighbor' || level === 'both') &&
        prof.role === 'user' &&
        prof.available_for_neighbor_help &&
        matchesRegion
      ) {
        await createNotification(
          prof.id,
          `Nova sosedska prošnja (${projectCity})`,
          `${currentUser.full_name} potrebuje pomoč: ${projectTitle}`,
          'neighbor_feed'
        );
      }

      const matchesCategory =
        (prof.skills || []).length === 0 ||
        (prof.skills || []).some(
          (skill) =>
            projectCategory.toLowerCase().includes(skill.toLowerCase()) ||
            skill.toLowerCase().includes(projectCategory.toLowerCase())
        );

      if (
        (level === 'contractor' || level === 'both') &&
        prof.role === 'contractor' &&
        matchesLocation &&
        matchesCategory
      ) {
        await createNotification(
          prof.id,
          `Novo povpraševanje (${projectCity})`,
          `Projekt v vašem območju in kategoriji: ${projectTitle}`,
          'contractor_feed'
        );
      }
    }
  }

  // Prijava / Registracija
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
            throw new Error('Za registracijo podjetja vnesite naziv podjetja in davčno številko.');
          }
          if (regCategories.length === 0) {
            throw new Error('Izberite vsaj eno kategorijo storitev, ki jih opravljate.');
          }
          if (regRegions.length === 0) {
            throw new Error('Izberite vsaj eno regijo delovanja.');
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
            bio: regRole === 'contractor' ? `Registriran izvajalec storitev (${regCompany}).` : 'Član skupnosti kdo zna?.',
            skills: regRole === 'contractor' ? regCategories : [],
            service_regions: regRole === 'contractor' ? regRegions : [],
            service_radius_km: regRole === 'contractor' ? regRadiusKm : 30,
            available_for_neighbor_help: regRole === 'user',
            is_verified: regRole === 'contractor',
          };

          const { error: profError } = await supabase.from('profiles').insert([newProfile]);
          if (profError) throw profError;

          // Če je podjetje prevzelo obstoječi AJPES profil, ga označimo kot prevzetega
          if (regRole === 'contractor' && claimingAjpesId) {
            await supabase
              .from('ajpes_companies')
              .update({ is_claimed: true })
              .eq('id', claimingAjpesId);
            setClaimingAjpesId(null);
            await fetchAjpesTotalCount();
          }

          await createNotification(
            data.user.id,
            'Dobrodošli na kdo zna?!',
            'Vaš profil je uspešno ustvarjen. Zdaj lahko objavite projekt ali pomagate drugim.',
            regRole === 'contractor' ? 'contractor_feed' : 'new'
          );

          await checkUser();
          await fetchAllData();
          setShowAuthModal(false);
        }
      }
    } catch (err: any) {
      setAuthError(err.message || 'Napaka pri prijavi/registraciji.');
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

  // 1. korak: Začetna AI analiza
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
    setProjectUrgency('flexible');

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
            'Platforma kdo zna? je specializirana izključno za popravila doma, opravila v okolici in pomoč mojstrov. Vnesite opis težave ali projekta.'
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
    } catch {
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
      ? [{ question: 'Dodatne podrobnosti', answer: 'Uporabnik nima dodatnih podatkov; pripravi tehnični načrt za standardno izvedbo.' }]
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
        alert(data.error || 'Napaka pri končni AI analizi.');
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
    } catch {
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
          urgency: projectUrgency,
          ai_analysis: aiResult,
          status: 'open',
        },
      ]);

      if (error) throw error;

      setSavedDiySuccess(true);
      await fetchAllData();
    } catch (err: any) {
      alert('Napaka pri shranjevanju načrta: ' + err.message);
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
      alert('Izberite vsaj eno možnost objave (Sosedje ali Mojstri).');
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
          urgency: projectUrgency,
          ai_analysis: aiResult,
          status: 'open',
        },
      ]);

      if (error) throw error;

      await notifyMatchingUsers(city, aiResult.title, aiResult.category, level);

      setDescription('');
      setFollowUpQuestions([]);
      setCurrentQuestionIdx(0);
      setUserAnswers({});
      setAiResult(null);
      setSavedDiySuccess(false);
      setPublishNeighbors(false);
      setPublishContractors(false);
      setProjectUrgency('flexible');
      await fetchAllData();
      await fetchNotifications(currentUser.id);
      setActiveTab('my_projects');
    } catch (err: any) {
      alert('Napaka pri objavi projekta: ' + err.message);
    } finally {
      setPublishing(false);
    }
  }

  async function handlePublishSavedPlan(req: RequestItem) {
    if (!currentUser) return;
    const selection = planPublishTargets[req.id] || { neighbor: false, contractor: false, urgency: 'flexible' };
    const effectiveNeighbor = req.risk_level === 'high' ? false : selection.neighbor;
    const effectiveContractor = selection.contractor;

    if (!effectiveNeighbor && !effectiveContractor) {
      alert('Označite vsaj eno možnost (Sosedom ali Mojstrom).');
      return;
    }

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
        .update({ service_level: level, urgency: selection.urgency || 'flexible', status: 'open' })
        .eq('id', req.id);

      if (error) throw error;

      await notifyMatchingUsers(req.city, req.title, req.category, level);

      await fetchAllData();
      setActiveTab('my_projects');
    } catch (err: any) {
      alert('Napaka pri objavi načrta: ' + err.message);
    } finally {
      setPublishingPlanId(null);
    }
  }

  async function handleReopenProject(req: RequestItem) {
    if (!confirm('Želite ponovno odpreti ta projekt in preklicati trenutnega izvajalca?')) return;
    try {
      const acceptedOffer = req.offers?.find((o) => o.status === 'accepted');

      await supabase
        .from('requests')
        .update({ status: 'open', selected_offer_id: null })
        .eq('id', req.id);

      await supabase
        .from('offers')
        .update({ status: 'pending' })
        .eq('request_id', req.id);

      if (acceptedOffer) {
        await createNotification(
          acceptedOffer.provider_id,
          'Projekt ponovno odprt',
          `Naročnik je ponovno odprl projekt "${req.title}".`,
          'my_offers'
        );
      }

      await fetchAllData();
    } catch (err: any) {
      alert('Napaka pri ponovnem odpiranju: ' + err.message);
    }
  }

  async function handleCancelProject(req: RequestItem) {
    if (!confirm('Želite preklicati ta projekt? Projekt ne bo več viden drugim.')) return;
    try {
      await supabase
        .from('requests')
        .update({ status: 'cancelled' })
        .eq('id', req.id);
      await fetchAllData();
    } catch (err: any) {
      alert('Napaka pri preklicu projekta: ' + err.message);
    }
  }

  async function handleDeleteRequest(reqId: string) {
    if (!confirm('Ali ste prepričani, da želite trajno izbrisati ta vnos?')) {
      return;
    }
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
        isContractor ? `Nova ponudba mojstra (${offerPrice} €)` : 'Sosed ponuja brezplačno pomoč!',
        `${senderName} se je odzval na projekt "${req.title}".`,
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
    if (!confirm('Ali želite umakniti in izbrisati svojo oddano ponudbo?')) {
      return;
    }
    try {
      const { error } = await supabase
        .from('offers')
        .delete()
        .eq('id', offerId);

      if (error) throw error;
      await fetchAllData();
    } catch (err: any) {
      alert('Napaka pri brisanju ponudbe: ' + err.message);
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
        '🎉 Naročnik vas je izbral!',
        `Izbrani ste bili za projekt "${req.title}".`,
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
          'Projekt zaključen – oddajte oceno',
          `Naročnik je označil delo "${req.title}" kot zaključeno. Zdaj lahko ocenite sodelovanje.`,
          'my_offers'
        );
      }

      await fetchAllData();
    } catch (err: any) {
      alert('Napaka pri zaključevanju projekta: ' + err.message);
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
        `Prejeli ste novo oceno (${reviewRating} ★)`,
        `${reviewerName} je ocenil vaše sodelovanje: "${reviewComment}"`,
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
    if (currentUser.role === 'contractor') {
      if (editCategories.length === 0) {
        alert('Izberite vsaj eno kategorijo storitev, ki jih opravljate.');
        return;
      }
      if (editRegions.length === 0) {
        alert('Izberite vsaj eno regijo delovanja.');
        return;
      }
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
          service_regions: currentUser.role === 'contractor' ? editRegions : [],
          service_radius_km: currentUser.role === 'contractor' ? editRadiusKm : 30,
          available_for_neighbor_help: editNeighborAvailable,
        })
        .eq('id', currentUser.id);

      if (error) throw error;
      await checkUser();
      await fetchAllData();
      alert('Profil je bil uspešno posodobljen!');
    } catch (err: any) {
      alert('Napaka pri shranjevanju profila: ' + err.message);
    } finally {
      setSavingProfile(false);
    }
  }

  function AIPlanDetails({ plan, copyKey }: { plan: AIAnalysis; copyKey?: string }) {
    const isCopied = copyKey ? copiedId === copyKey : false;

    return (
      <div className="space-y-4 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="grid grid-cols-3 gap-2 flex-1 min-w-[240px]">
            <div className="p-2.5 rounded-xl bg-zinc-50 border border-zinc-100">
              <div className="text-[10px] text-zinc-500">Zahtevnost</div>
              <div className="text-xs sm:text-sm font-bold text-zinc-900 mt-0.5">{plan.difficulty}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-zinc-50 border border-zinc-100">
              <div className="text-[10px] text-zinc-500">Aktivno delo</div>
              <div className="text-xs sm:text-sm font-bold text-zinc-900 mt-0.5">{plan.activeTime}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-zinc-50 border border-zinc-100">
              <div className="text-[10px] text-zinc-500">Skupni čas</div>
              <div className="text-xs sm:text-sm font-bold text-zinc-900 mt-0.5">{plan.totalTime}</div>
            </div>
          </div>

          {copyKey && (
            <button
              type="button"
              onClick={() => handleCopyPlan(plan, copyKey)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium border transition shrink-0 ${
                isCopied
                  ? 'bg-[#235d39] text-white border-[#235d39]'
                  : 'bg-white text-zinc-800 border-zinc-200 hover:border-[#235d39]/60'
              }`}
            >
              {isCopied ? (
                <>
                  <Check className="w-3.5 h-3.5" /> Kopirano
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-[#235d39]" /> Kopiraj načrt
                </>
              )}
            </button>
          )}
        </div>

        {(plan.riskLevel === 'high' || plan.riskLevel === 'medium') && (
          <div
            className={`p-3.5 rounded-xl border space-y-1.5 text-xs ${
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
              <span>
                {plan.riskLevel === 'high'
                  ? 'STROGO VARNOSTNO OPOZORILO'
                  : 'VARNOSTNI UKREPI PRED ZAČETKOM'}
              </span>
            </div>
            {plan.riskReason && <p className="leading-relaxed">{plan.riskReason}</p>}
            {plan.safetyChecklist && plan.safetyChecklist.length > 0 && (
              <ul className="list-disc list-inside space-y-1 pt-0.5 font-medium">
                {plan.safetyChecklist.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="bg-zinc-50 p-3.5 rounded-xl border border-zinc-100">
            <div className="font-bold text-zinc-900 text-xs sm:text-sm mb-2">Potrebno orodje:</div>
            <ul className="list-disc list-inside text-zinc-700 space-y-1 text-xs">
              {(plan.tools || []).map((t, i) => <li key={i}>{t}</li>)}
            </ul>
          </div>
          <div className="bg-zinc-50 p-3.5 rounded-xl border border-zinc-100">
            <div className="font-bold text-zinc-900 text-xs sm:text-sm mb-2">Potreben material:</div>
            <ul className="list-disc list-inside text-zinc-700 space-y-1 text-xs">
              {(plan.materials || []).map((m, i) => <li key={i}>{m}</li>)}
            </ul>
          </div>
        </div>

        <div>
          <div className="font-bold text-zinc-900 text-xs sm:text-sm mb-2">
            {plan.riskLevel === 'high' ? 'Kaj narediti do prihoda mojstra:' : 'Navodila za izvedbo (korak za korakom):'}
          </div>
          <ol className="list-decimal list-inside space-y-2 text-zinc-700 text-xs sm:text-sm leading-relaxed">
            {(plan.steps || []).map((s, i) => <li key={i}>{s}</li>)}
          </ol>
        </div>

        {plan.commonMistakes && plan.commonMistakes.length > 0 && (
          <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/80 space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-amber-950 text-xs">
              <AlertOctagon className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Na kaj paziti (pogoste napake):</span>
            </div>
            <ul className="list-disc list-inside text-xs text-amber-900 space-y-1">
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
    if (!profile) return <span className="text-zinc-500">Neznan uporabnik</span>;
    const stats = getUserRatingStats(profile.id);
    const displayName = profile.role === 'contractor' && profile.company_name ? profile.company_name : profile.full_name;

    return (
      <button
        type="button"
        onClick={() => setViewedProfile(profile)}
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

  function ContactInfoBar({ profile, label }: { profile?: Profile; label?: string }) {
    if (!profile || (!profile.email && !profile.phone)) return null;
    return (
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-700 bg-white px-3 py-2 rounded-lg border border-zinc-200/80">
        {label && <span className="font-semibold text-zinc-900">{label}:</span>}
        {profile.email && (
          <a
            href={`mailto:${profile.email}`}
            className="inline-flex items-center gap-1 text-[#235d39] hover:underline font-medium"
          >
            <Mail className="w-3.5 h-3.5 shrink-0" />
            {profile.email}
          </a>
        )}
        {profile.phone && (
          <a
            href={`tel:${profile.phone.replace(/\s+/g, '')}`}
            className="inline-flex items-center gap-1 text-[#235d39] hover:underline font-medium"
          >
            <Phone className="w-3.5 h-3.5 shrink-0" />
            {profile.phone}
          </a>
        )}
      </div>
    );
  }

  function CityFilterBar({
    showSearch = false,
    showCategories = false,
    showRegions = true,
  }: {
    showSearch?: boolean;
    showCategories?: boolean;
    showRegions?: boolean;
  }) {
    return (
      <div className="bg-white rounded-2xl border border-zinc-200 p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-sm text-zinc-600 flex-1 min-w-[200px]">
            <Filter className="w-4 h-4 text-zinc-400 shrink-0" />

            {showRegions && (
              <select
                value={regionFilter}
                onChange={(e) => {
                  setRegionFilter(e.target.value);
                  setCityFilter('ALL');
                }}
                className="px-2.5 py-1.5 rounded-xl border border-zinc-200 text-xs sm:text-sm font-medium text-zinc-900 bg-zinc-50 focus:ring-0"
              >
                <option value="ALL">Vse regije</option>
                {SLOVENIAN_REGIONS.map((reg) => (
                  <option key={reg} value={reg}>{reg}</option>
                ))}
              </select>
            )}

            <select
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl border border-zinc-200 text-xs sm:text-sm font-medium text-zinc-900 bg-zinc-50 focus:ring-0 max-w-[230px]"
            >
              <option value="ALL">Vse poštne številke</option>
              {getPostalCodesForRegion(regionFilter).map((p) => (
                <option key={p.code} value={p.code}>
                  {p.code} {p.name}
                </option>
              ))}
            </select>

            {showCategories && (
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-xl border border-zinc-200 text-xs sm:text-sm font-medium text-zinc-900 bg-zinc-50 focus:ring-0 max-w-[210px]"
              >
                <option value="ALL">Vse kategorije del</option>
                {SERVICE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            )}
          </div>

          {currentUser && (
            <div className="flex items-center gap-1.5">
              {regionFilter !== getRegionForCity(currentUser.city) ? (
                <button
                  type="button"
                  onClick={() => {
                    setRegionFilter(getRegionForCity(currentUser.city));
                    setCityFilter('ALL');
                  }}
                  className="text-xs font-medium px-2.5 py-1.5 rounded-lg bg-[#235d39]/10 text-[#235d39] hover:bg-[#235d39]/20 transition"
                >
                  Moja regija
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setRegionFilter('ALL');
                    setCityFilter('ALL');
                  }}
                  className="text-xs font-medium px-2.5 py-1.5 rounded-lg bg-zinc-100 text-zinc-600 hover:bg-zinc-200 transition"
                >
                  Vse regije
                </button>
              )}
            </div>
          )}
        </div>

        {showSearch && (
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={directorySearch}
              onChange={(e) => setDirectorySearch(e.target.value)}
              placeholder="Išči po imenu podjetja, občini ali poštni številki..."
              className="w-full pl-8 pr-3 py-2 rounded-xl border border-zinc-200 text-xs sm:text-sm bg-zinc-50 focus:bg-white focus:border-[#235d39] focus:outline-none"
            />
          </div>
        )}
      </div>
    );
  }

  function SloveniaCommunityMap() {
    const profilesList = Object.values(allProfiles);
    const registeredContractors = profilesList.filter((p) => p.role === 'contractor');

    const totalNeighbors = profilesList.filter((p) => p.role === 'user' && p.available_for_neighbor_help).length;
    const totalContractors = registeredContractors.length + ajpesTotalCount;

    const cityStats: Record<string, { neighbors: number; contractors: number }> = {};

    profilesList.forEach((p) => {
      if (p.role === 'user' && p.available_for_neighbor_help) {
        if (!cityStats[p.city]) cityStats[p.city] = { neighbors: 0, contractors: 0 };
        cityStats[p.city].neighbors += 1;
      }
    });

    registeredContractors.forEach((c) => {
      if (!cityStats[c.city]) cityStats[c.city] = { neighbors: 0, contractors: 0 };
      cityStats[c.city].contractors += 1;
    });

    const mapCities = Array.from(new Set([...Object.keys(cityStats), city]));
    const getRadius = (count: number) => Math.min(34, 15 + Math.sqrt(count) * 6.5);
    const selectedStats = cityStats[city] || { neighbors: 0, contractors: 0 };

    return (
      <div className="bg-white rounded-2xl border border-zinc-200 p-4 sm:p-5 space-y-4 shadow-xs">
        <div className="text-center">
          <h2 className="text-base sm:text-lg font-bold text-zinc-900 leading-snug">
            Poiščite pomoč{' '}
            <span className="text-[#235d39] underline decoration-[#235d39]/30 underline-offset-4">
              {totalNeighbors} {totalNeighbors === 1 ? 'soseda' : 'sosedov'}
            </span>{' '}
            ali{' '}
            <span className="text-amber-600 underline decoration-amber-600/30 underline-offset-4">
              {totalContractors.toLocaleString('sl-SI')} mojstrov
            </span>{' '}
            za vaš naslednji projekt.
          </h2>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-zinc-50 border border-zinc-100 text-xs">
          <div className="flex items-center gap-3 sm:gap-4">
            <span className="inline-flex items-center gap-1.5 font-medium text-zinc-700">
              <span className="w-3 h-3 rounded-full bg-[#235d39] inline-block" />
              Sosedje
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium text-zinc-700">
              <span className="w-3 h-3 rounded-full bg-amber-600 inline-block" />
              Registrirani mojstri
            </span>
          </div>

          <div className="text-zinc-700 font-medium">
            <span>
              <strong>{city}:</strong>{' '}
              <span className="text-[#235d39]">{selectedStats.neighbors} sosedov</span>,{' '}
              <span className="text-amber-600">{selectedStats.contractors} reg. mojstrov</span>
            </span>
          </div>
        </div>

        <div className="relative w-full overflow-hidden rounded-xl bg-gradient-to-b from-zinc-50/70 to-zinc-100/50 border border-zinc-100">
          <svg
            viewBox="0 0 1000 660"
            className="w-full h-auto max-h-[380px] select-none touch-manipulation"
            role="img"
            aria-label="Zemljevid Slovenije s številom sosedov in mojstrov"
          >
            <image
              href="/slovenia.svg"
              x="0"
              y="0"
              width="1000"
              height="660"
              opacity="0.32"
            />

            {mapCities.map((cityName) => {
              const stats = cityStats[cityName] || { neighbors: 0, contractors: 0 };
              const hasNeighbors = stats.neighbors > 0;
              const hasContractors = stats.contractors > 0;
              const isSelected = city === cityName;

              if (!hasNeighbors && !hasContractors && !isSelected) return null;

              const gps = getCityGps(cityName);
              const coords = projectToSimpleMaps(gps.lat, gps.lon);
              const nRadius = hasNeighbors ? getRadius(stats.neighbors) : 0;
              const cRadius = hasContractors ? getRadius(stats.contractors) : 0;

              return (
                <g
                  key={cityName}
                  onClick={() => setCity(cityName)}
                  className="cursor-pointer"
                >
                  <circle cx={coords.x} cy={coords.y} r="28" fill="transparent" />

                  {!hasNeighbors && !hasContractors && isSelected && (
                    <g>
                      <circle cx={coords.x} cy={coords.y} r="15" fill="#235d39" fillOpacity="0.18" />
                      <circle cx={coords.x} cy={coords.y} r="7.5" fill="#235d39" stroke="#ffffff" strokeWidth="2.5" />
                    </g>
                  )}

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

                  {isSelected && (
                    <text
                      x={coords.x}
                      y={coords.y + Math.max(nRadius, cRadius, 12) + 19}
                      textAnchor="middle"
                      fill="#18181b"
                      fontSize="16.5"
                      fontWeight="700"
                    >
                      {cityName}
                    </text>
                  )}
                </g>
              );
            })}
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
    setRegionFilter('ALL');
    setCityFilter('ALL');
  }

  if (loadingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50 text-zinc-500">
        <Loader2 className="w-6 h-6 animate-spin mr-2 text-[#235d39]" /> Nalaganje kdo zna?...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 font-sans">
      {/* ZGORNJA NAVIGACIJA */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-zinc-200">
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
                Prijava / Registracija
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

                {/* OBVESTILA (ZVONČEK) */}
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
                      <div className="px-4 py-3 border-b border-zinc-100 flex items-center justify-between bg-zinc-50/70">
                        <span className="font-bold text-sm">Obvestila ({unreadCount} novih)</span>
                        {unreadCount > 0 && (
                          <button
                            onClick={handleMarkAllRead}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#235d39] hover:text-[#1b482c]"
                          >
                            <CheckCheck className="w-3.5 h-3.5" /> Označi prebrano
                          </button>
                        )}
                      </div>

                      <div className="max-h-80 overflow-y-auto divide-y divide-zinc-100">
                        {notifications.length === 0 ? (
                          <div className="p-6 text-center text-xs text-zinc-500">
                            Trenutno nimate nobenih obvestil.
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
                                <p className="text-xs text-zinc-600 mt-0.5 line-clamp-2">
                                  {notif.message}
                                </p>
                                <span className="text-[10px] text-zinc-400 mt-1 block">
                                  {new Date(notif.created_at).toLocaleString('sl-SI', {
                                    day: '2-digit',
                                    month: '2-digit',
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}
                                </span>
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
                    title="Uporabniški meni"
                  >
                    <User className="w-4 h-4" />
                    <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
                  </button>

                  {showUserMenu && (
                    <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl border border-zinc-200 shadow-xl z-50 overflow-hidden py-1.5">
                      <div className="px-4 py-2.5 border-b border-zinc-100">
                        <div className="text-xs font-bold text-zinc-900 truncate">
                          {currentUser.company_name || currentUser.full_name}
                        </div>
                        <div className="text-[11px] text-zinc-500 truncate">{currentUser.city}</div>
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
                            <span className="text-xs bg-zinc-100 px-2 py-0.5 rounded-full text-zinc-600">
                              {myPublishedProjects.length}
                            </span>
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
                            <span className="text-xs bg-zinc-100 px-2 py-0.5 rounded-full text-zinc-600">
                              {myPrivatePlans.length}
                            </span>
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
                            <span className="text-xs bg-zinc-100 px-2 py-0.5 rounded-full text-zinc-600">
                              {myOffersCount}
                            </span>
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
                            <span className="text-xs bg-zinc-100 px-2 py-0.5 rounded-full text-zinc-600">
                              {myOffersCount}
                            </span>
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
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Kaj je treba popraviti ali urediti?</h1>
              <p className="text-sm text-zinc-500 mt-1">
                Opišite težavo ali projekt. AI vas bo vprašal še za nekaj mer, nato pa pripravil navodila, popis materiala in možnost shranjevanja ali objave sosedom in mojstrom.
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-zinc-200 p-4 sm:p-5 shadow-sm space-y-4">
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Npr.: Pod kuhinjskim koritom kaplja PVC sifon, ali pa: Rad bi pobelil dnevno sobo..."
                className="w-full resize-none border-0 focus:ring-0 text-base placeholder:text-zinc-400 p-0"
              />

              <div className="pt-3 border-t border-zinc-100 flex flex-wrap items-center justify-between gap-3">
                <CitySearchSelect value={city} onChange={setCity} />

                <button
                  onClick={handleInitialAnalyze}
                  disabled={analyzing || !description.trim()}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#235d39] text-white text-sm font-medium hover:bg-[#1b482c] disabled:opacity-40 transition"
                >
                  {analyzing && followUpQuestions.length === 0 ? (
                    <><Loader2 className="w-4 h-4 animate-spin" /> AI analizira...</>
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
                <div>
                  <div className="font-bold">Vnos ni povezan s popravili ali opravili doma</div>
                  <p className="mt-1 text-red-800">{rejectionWarning}</p>
                </div>
              </div>
            )}

            {/* KORAK 2: ZAPOREDNA PODVPRAŠANJA */}
            {followUpQuestions.length > 0 && (() => {
              const currentQ = followUpQuestions[currentQuestionIdx];
              const isLastQuestion = currentQuestionIdx === followUpQuestions.length - 1;

              return (
                <div className="bg-white rounded-2xl border-2 border-[#235d39]/40 p-5 space-y-5 shadow-sm">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-[#235d39]/10 text-[#235d39] flex items-center justify-center shrink-0">
                        <HelpCircle className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-xs font-bold uppercase tracking-wider text-[#235d39]">
                          Vprašanje {currentQuestionIdx + 1} od {followUpQuestions.length}
                        </div>
                        <div className="text-[11px] text-zinc-500">
                          Izberite odgovor za takojšen premik naprej
                        </div>
                      </div>
                    </div>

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

                  <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200/80 space-y-3">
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
                                  : 'bg-white text-zinc-800 border-zinc-200 hover:border-[#235d39] hover:bg-[#235d39]/5'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    <div className="pt-1 flex items-center gap-2">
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
                        placeholder="Ali vpišite svoj odgovor in pritisnite Naprej..."
                        className="flex-1 px-3 py-2 rounded-xl border border-zinc-200 bg-white text-xs sm:text-sm focus:border-[#235d39] focus:ring-0"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-zinc-100">
                    <div className="flex items-center gap-3">
                      {currentQuestionIdx > 0 && (
                        <button
                          type="button"
                          disabled={analyzing}
                          onClick={() => setCurrentQuestionIdx((prev) => prev - 1)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-zinc-600 hover:text-zinc-900"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" /> Nazaj
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={analyzing}
                        onClick={() => handleFollowUpSubmit(true)}
                        className="text-xs font-medium text-zinc-400 hover:text-zinc-700 underline"
                      >
                        Preskoči vsa vprašanja
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={analyzing}
                      onClick={() => handleAnswerStep()}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#235d39] text-white text-xs sm:text-sm font-medium hover:bg-[#1b482c] disabled:opacity-50 transition"
                    >
                      {analyzing ? (
                        <><Loader2 className="w-4 h-4 animate-spin" /> Pripravljam načrt...</>
                      ) : isLastQuestion ? (
                        <><Sparkles className="w-4 h-4 text-emerald-200" /> Pripravi tehnični načrt</>
                      ) : (
                        <>Naprej <ArrowRight className="w-4 h-4" /></>
                      )}
                    </button>
                  </div>
                </div>
              );
            })()}

            {/* KONČNI AI REZULTAT + SHRANJEVANJE / KOPIRANJE / NUJNOST / OBJAVA */}
            {aiResult && aiResult.steps && (
              <div className="space-y-5">
                <div className="bg-white rounded-2xl border border-zinc-200 p-5 space-y-5 shadow-sm">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <span className="text-xs font-semibold uppercase tracking-wider text-[#235d39]">
                        {aiResult.category}
                      </span>
                      <h2 className="text-xl font-bold mt-0.5">{aiResult.title}</h2>
                      {aiResult.summary && (
                        <p className="text-sm text-zinc-600 mt-1.5 leading-relaxed">{aiResult.summary}</p>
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
                        ? 'Visoko tveganje / Mojster'
                        : aiResult.riskLevel === 'medium'
                        ? 'Potrebna previdnost'
                        : 'Varno opravilo'}
                    </span>
                  </div>

                  <AIPlanDetails plan={aiResult} copyKey="current-analysis" />

                  <div className="p-3.5 rounded-xl bg-zinc-50 border border-zinc-200/80 flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs text-zinc-600">
                      <strong className="text-zinc-900">Želite projekt urediti sami?</strong> Shranite ta načrt v zavihek Moji načrti.
                    </div>
                    {savedDiySuccess ? (
                      <button
                        type="button"
                        onClick={() => selectTab('my_plans')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#235d39]/10 text-[#235d39] text-xs font-semibold hover:bg-[#235d39]/20 transition"
                      >
                        <CheckCircle2 className="w-4 h-4" /> Odpri Moje načrte →
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleSavePrivateDiyPlan}
                        disabled={savingDiyPlan}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-zinc-300 text-zinc-800 text-xs font-semibold hover:border-[#235d39] hover:text-[#235d39] transition"
                      >
                        {savingDiyPlan ? (
                          <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Shranjujem...</>
                        ) : (
                          <><Bookmark className="w-3.5 h-3.5 text-[#235d39]" /> {currentUser ? 'Shrani v Moje načrte' : 'Prijavi se in shrani načrt'}</>
                        )}
                      </button>
                    )}
                  </div>

                  <div className="pt-5 border-t border-zinc-200 space-y-4">
                    <div>
                      <h3 className="text-base font-bold text-zinc-900">
                        Potrebujete pomoč pri izvedbi?
                      </h3>
                      <p className="text-xs text-zinc-500 mt-0.5">
                        Označite eno ali <strong>obe možnosti hkrati</strong>, če želite projekt objaviti sosedom in/ali mojstrom v kraju {city} ({getRegionForCity(city)}):
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button
                        type="button"
                        disabled={aiResult.riskLevel === 'high'}
                        onClick={() => setPublishNeighbors(!publishNeighbors)}
                        className={`p-4 rounded-xl border-2 text-left transition flex items-start justify-between gap-3 ${
                          aiResult.riskLevel === 'high'
                            ? 'opacity-40 cursor-not-allowed bg-zinc-50 border-zinc-200'
                            : publishNeighbors
                            ? 'border-[#235d39] bg-[#235d39]/5'
                            : 'border-zinc-200 hover:border-zinc-300 bg-white'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <HeartHandshake className="w-5 h-5 text-[#235d39] shrink-0 mt-0.5" />
                          <div>
                            <div className="font-bold text-sm text-zinc-900">Objavi sosedom</div>
                            <div className="text-xs text-zinc-500 mt-0.5">
                              {aiResult.riskLevel === 'high'
                                ? 'Zaklenjeno zaradi visokega tveganja'
                                : 'Brezplačna medsosedska pomoč'}
                            </div>
                          </div>
                        </div>
                        <div
                          className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${
                            publishNeighbors && aiResult.riskLevel !== 'high'
                              ? 'bg-[#235d39] border-[#235d39] text-white'
                              : 'border-zinc-300 bg-white'
                          }`}
                        >
                          {publishNeighbors && aiResult.riskLevel !== 'high' && <Check className="w-3.5 h-3.5" />}
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPublishContractors(!publishContractors)}
                        className={`p-4 rounded-xl border-2 text-left transition flex items-start justify-between gap-3 ${
                          publishContractors
                            ? 'border-[#235d39] bg-[#235d39]/5'
                            : 'border-zinc-200 hover:border-zinc-300 bg-white'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <HardHat className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                          <div>
                            <div className="font-bold text-sm text-zinc-900">Objavi mojstrom</div>
                            <div className="text-xs text-zinc-500 mt-0.5">
                              Zberi ponudbe preverjenih izvajalcev
                            </div>
                          </div>
                        </div>
                        <div
                          className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${
                            publishContractors
                              ? 'bg-[#235d39] border-[#235d39] text-white'
                              : 'border-zinc-300 bg-white'
                          }`}
                        >
                          {publishContractors && <Check className="w-3.5 h-3.5" />}
                        </div>
                      </button>
                    </div>

                    {(publishNeighbors || publishContractors) && (
                      <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200/80 space-y-3">
                        <div className="space-y-1.5">
                          <div className="text-xs font-medium text-zinc-700">Nujnost / rok izvedbe:</div>
                          <div className="flex flex-wrap gap-2">
                            {[
                              { key: 'urgent', label: 'Nujno (danes/jutri)' },
                              { key: 'this_week', label: 'V tem tednu' },
                              { key: 'flexible', label: 'Po dogovoru' },
                            ].map((opt) => (
                              <button
                                key={opt.key}
                                type="button"
                                onClick={() => setProjectUrgency(opt.key as 'urgent' | 'this_week' | 'flexible')}
                                className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition ${
                                  projectUrgency === opt.key
                                    ? 'bg-[#235d39] text-white border-[#235d39]'
                                    : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-300'
                                }`}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="text-xs text-zinc-700">
                          <strong className="text-zinc-900">Opis objave:</strong>{' '}
                          {aiResult.summary || aiResult.contractorSummary || aiResult.title}
                        </div>

                        <button
                          type="button"
                          onClick={handlePublishSelected}
                          disabled={publishing}
                          className="w-full py-3 rounded-xl bg-[#235d39] text-white font-semibold text-sm hover:bg-[#1b482c] transition shadow-xs"
                        >
                          {publishing
                            ? 'Objavljam projekt...'
                            : !currentUser
                            ? 'Prijavi se in objavi projekt'
                            : publishNeighbors && publishContractors
                            ? 'Objavi projekt sosedom in mojstrom'
                            : publishNeighbors
                            ? 'Objavi projekt sosedom'
                            : 'Objavi projekt mojstrom'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 2. ZAVIHEK: MOJI PROJEKTI */}
        {activeTab === 'my_projects' && currentUser && (
          <div className="space-y-4">
            <div>
              <h1 className="text-xl font-bold">Moji projekti ({myPublishedProjects.length})</h1>
              <p className="text-sm text-zinc-500">
                Projekti, ki ste jih objavili sosedom ali mojstrom, in prejete ponudbe.
              </p>
            </div>

            {myPublishedProjects.length === 0 ? (
              <div className="bg-white rounded-2xl border border-zinc-200 p-8 text-center text-sm text-zinc-500">
                Nimate še nobenega objavljenega projekta. Kliknite <strong>+ Nov projekt</strong> zgoraj.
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
                          <span className="font-medium text-[#235d39]">{req.category}</span>
                          <span>•</span>
                          <span>{req.city}</span>
                          <span>•</span>
                          {hasNeighborTag && (
                            <span className="px-2 py-0.5 rounded-full font-medium bg-[#235d39]/10 text-[#235d39]">
                              Sosed
                            </span>
                          )}
                          {hasContractorTag && (
                            <span className="px-2 py-0.5 rounded-full font-medium bg-amber-100 text-amber-800">
                              Mojster
                            </span>
                          )}
                          <UrgencyBadge urgency={req.urgency} />
                          <span>•</span>
                          {req.status === 'open' && <span className="px-2 py-0.5 rounded-full bg-zinc-100 text-zinc-700 font-medium">Odprto</span>}
                          {req.status === 'assigned' && <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-medium">V izvajanju</span>}
                          {req.status === 'completed' && <span className="px-2 py-0.5 rounded-full bg-[#235d39]/15 text-[#235d39] font-medium">Zaključeno ✓</span>}
                          {req.status === 'cancelled' && <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-700 font-medium">Preklicano</span>}
                        </div>
                        <h2 className="text-lg font-bold mt-1">{req.title}</h2>
                        <p className="text-sm text-zinc-600 mt-1 whitespace-pre-line">{req.description}</p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDeleteRequest(req.id)}
                        className="p-2 rounded-xl text-zinc-400 hover:text-red-600 hover:bg-red-50 transition shrink-0"
                        title="Izbriši projekt"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {(req.status === 'assigned' || req.status === 'open' || req.status === 'cancelled') && (
                      <div className="flex flex-wrap items-center gap-2">
                        {(req.status === 'assigned' || req.status === 'cancelled') && (
                          <button
                            type="button"
                            onClick={() => handleReopenProject(req)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 bg-white text-zinc-700 text-xs font-medium hover:border-[#235d39] hover:text-[#235d39] transition"
                          >
                            <RotateCcw className="w-3.5 h-3.5" /> Ponovno odpri projekt
                          </button>
                        )}
                        {(req.status === 'open' || req.status === 'assigned') && (
                          <button
                            type="button"
                            onClick={() => handleCancelProject(req)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 bg-red-50/50 text-red-700 text-xs font-medium hover:bg-red-50 transition"
                          >
                            <Ban className="w-3.5 h-3.5" /> Prekliči projekt
                          </button>
                        )}
                      </div>
                    )}

                    {req.ai_analysis && req.ai_analysis.steps && (
                      <div className="pt-2 border-t border-zinc-100 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedPlanIds((prev) => ({ ...prev, [req.id]: !isPlanExpanded }))
                            }
                            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-zinc-100 hover:bg-zinc-200/80 text-zinc-900 text-xs font-semibold transition"
                          >
                            <Wrench className="w-3.5 h-3.5 text-[#235d39]" />
                            <span>{isPlanExpanded ? 'Skrij načrt' : 'Prikaži načrt'}</span>
                            {isPlanExpanded ? (
                              <ChevronUp className="w-3.5 h-3.5 text-zinc-500" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5 text-zinc-500" />
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleCopyPlan(req.ai_analysis, `proj-${req.id}`)}
                            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium border transition ${
                              copiedId === `proj-${req.id}`
                                ? 'bg-[#235d39] text-white border-[#235d39]'
                                : 'bg-white text-zinc-800 border-zinc-200 hover:border-[#235d39]/50'
                            }`}
                          >
                            {copiedId === `proj-${req.id}` ? (
                              <>
                                <Check className="w-3.5 h-3.5" /> Kopirano
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5 text-[#235d39]" /> Kopiraj načrt
                              </>
                            )}
                          </button>
                        </div>

                        {isPlanExpanded && (
                          <div className="pt-2">
                            <AIPlanDetails plan={req.ai_analysis} />
                          </div>
                        )}
                      </div>
                    )}

                    <div className="pt-3 border-t border-zinc-100 space-y-3">
                      <div className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                        Prejete ponudbe ({req.offers?.length || 0})
                      </div>

                      {(!req.offers || req.offers.length === 0) ? (
                        <p className="text-sm text-zinc-500">Čakamo na prve odzive sosedov ali mojstrov...</p>
                      ) : (
                        req.offers.map((offer) => (
                          <div
                            key={offer.id}
                            className={`p-3.5 rounded-xl border text-sm space-y-2.5 ${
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
                                  Brezplačna pomoč
                                </span>
                              )}
                            </div>

                            <p className="text-zinc-700">{offer.message}</p>

                            <ContactInfoBar profile={offer.provider} label="Kontakt prijavljenega" />

                            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                              <span className="text-xs text-zinc-500 flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5" /> {offer.availability}
                              </span>

                              <div className="flex flex-wrap items-center gap-2">
                                {req.status === 'open' && (
                                  <button
                                    type="button"
                                    onClick={() => handleSelectOffer(req, offer)}
                                    className="px-3 py-1.5 rounded-lg bg-[#235d39] text-white text-xs font-medium hover:bg-[#1b482c]"
                                  >
                                    Izberi tega ponudnika
                                  </button>
                                )}

                                {offer.status === 'accepted' && (
                                  <span className="text-xs font-semibold text-[#235d39]">✓ Izbran ponudnik</span>
                                )}

                                {offer.status === 'accepted' && req.status === 'assigned' && (
                                  <button
                                    type="button"
                                    onClick={() => handleCompleteProject(req, acceptedOffer)}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#235d39] text-white text-xs font-medium hover:bg-[#1b482c]"
                                  >
                                    <CheckCircle className="w-3.5 h-3.5" /> Zaključi projekt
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
                                      className="px-3 py-1.5 rounded-lg bg-amber-500 text-white text-xs font-medium hover:bg-amber-600"
                                    >
                                      Oceni izvajalca
                                    </button>
                                  ) : (
                                    <span className="text-xs text-zinc-500 font-medium">Ocena oddana ✓</span>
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

        {/* ZAVIHEK: MOJI NAČRTI */}
        {activeTab === 'my_plans' && currentUser && (
          <div className="space-y-4">
            <div>
              <h1 className="text-xl font-bold">Moji načrti ({myPrivatePlans.length})</h1>
              <p className="text-sm text-zinc-500">
                Zasebno shranjeni AI načrti, navodila in seznami materiala za samostojno izvedbo.
              </p>
            </div>

            {myPrivatePlans.length === 0 ? (
              <div className="bg-white rounded-2xl border border-zinc-200 p-8 text-center text-sm text-zinc-500">
                Nimate še nobenega shranjenega načrta. Ko naredite AI analizo pod <strong>+ Nov projekt</strong>, kliknite <strong>Shrani v Moje načrte</strong>.
              </div>
            ) : (
              myPrivatePlans.map((planReq) => {
                const isPlanExpanded = !!expandedPlanIds[planReq.id];
                const selection = planPublishTargets[planReq.id] || {
                  neighbor: false,
                  contractor: false,
                  urgency: planReq.urgency || 'flexible',
                };
                const canSelectNeighbor = planReq.risk_level !== 'high';
                const hasSelection = (canSelectNeighbor && selection.neighbor) || selection.contractor;

                return (
                  <div key={planReq.id} className="bg-white rounded-2xl border border-zinc-200 p-5 space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                          <span className="font-medium text-[#235d39]">{planReq.category}</span>
                          <span>•</span>
                          <span>{planReq.city}</span>
                          <span>•</span>
                          <span className="px-2 py-0.5 rounded-full font-medium bg-zinc-100 text-zinc-700">
                            Zasebni načrt
                          </span>
                        </div>
                        <h2 className="text-lg font-bold mt-1">{planReq.title}</h2>
                        <p className="text-sm text-zinc-600 mt-1 whitespace-pre-line">{planReq.description}</p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDeleteRequest(planReq.id)}
                        className="p-2 rounded-xl text-zinc-400 hover:text-red-600 hover:bg-red-50 transition shrink-0"
                        title="Izbriši načrt"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {planReq.ai_analysis && planReq.ai_analysis.steps && (
                      <div className="pt-2 border-t border-zinc-100 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedPlanIds((prev) => ({ ...prev, [planReq.id]: !isPlanExpanded }))
                            }
                            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-zinc-100 hover:bg-zinc-200/80 text-zinc-900 text-xs font-semibold transition"
                          >
                            <Wrench className="w-3.5 h-3.5 text-[#235d39]" />
                            <span>{isPlanExpanded ? 'Skrij načrt' : 'Prikaži načrt'}</span>
                            {isPlanExpanded ? (
                              <ChevronUp className="w-3.5 h-3.5 text-zinc-500" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5 text-zinc-500" />
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleCopyPlan(planReq.ai_analysis, `plan-${planReq.id}`)}
                            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium border transition ${
                              copiedId === `plan-${planReq.id}`
                                ? 'bg-[#235d39] text-white border-[#235d39]'
                                : 'bg-white text-zinc-800 border-zinc-200 hover:border-[#235d39]/50'
                            }`}
                          >
                            {copiedId === `plan-${planReq.id}` ? (
                              <>
                                <Check className="w-3.5 h-3.5" /> Kopirano
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5 text-[#235d39]" /> Kopiraj načrt
                              </>
                            )}
                          </button>
                        </div>

                        {isPlanExpanded && (
                          <div className="pt-2">
                            <AIPlanDetails plan={planReq.ai_analysis} />
                          </div>
                        )}
                      </div>
                    )}

                    <div className="pt-3 border-t border-zinc-100 space-y-2.5">
                      <div className="text-xs font-medium text-zinc-600">
                        Delite načrt in poiščite pomoč (lahko izberete oba):
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={!canSelectNeighbor}
                            onClick={() =>
                              setPlanPublishTargets((prev) => ({
                                ...prev,
                                [planReq.id]: { ...selection, neighbor: !selection.neighbor },
                              }))
                            }
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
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
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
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
                          <div className="flex flex-wrap items-center gap-2">
                            <select
                              value={selection.urgency}
                              onChange={(e) =>
                                setPlanPublishTargets((prev) => ({
                                  ...prev,
                                  [planReq.id]: {
                                    ...selection,
                                    urgency: e.target.value as 'urgent' | 'this_week' | 'flexible',
                                  },
                                }))
                              }
                              className="px-2.5 py-1.5 rounded-xl border border-zinc-200 text-xs bg-white"
                            >
                              <option value="urgent">Nujno</option>
                              <option value="this_week">V tem tednu</option>
                              <option value="flexible">Po dogovoru</option>
                            </select>

                            <button
                              type="button"
                              disabled={publishingPlanId === planReq.id}
                              onClick={() => handlePublishSavedPlan(planReq)}
                              className="px-4 py-1.5 rounded-xl bg-[#235d39] text-white text-xs font-semibold hover:bg-[#1b482c] disabled:opacity-50 transition"
                            >
                              {publishingPlanId === planReq.id
                                ? 'Objavljam...'
                                : selection.neighbor && canSelectNeighbor && selection.contractor
                                ? 'Objavi sosedom in mojstrom'
                                : selection.neighbor && canSelectNeighbor
                                ? 'Objavi sosedom'
                                : 'Objavi mojstrom'}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* ZAVIHEK: MOJE PONUDBE */}
        {activeTab === 'my_offers' && currentUser && (
          <div className="space-y-4">
            <div>
              <h1 className="text-xl font-bold">Moje ponudbe ({myOffersCount})</h1>
              <p className="text-sm text-zinc-500">
                Pregled vseh projektov, na katere ste se prijavili s ponudbo.
              </p>
            </div>

            {mySubmittedOffers.length === 0 ? (
              <div className="bg-white rounded-2xl border border-zinc-200 p-8 text-center text-sm text-zinc-500 space-y-2">
                <p>Trenutno nimate še nobene oddane ponudbe.</p>
                <button
                  type="button"
                  onClick={() => selectTab(currentUser.role === 'contractor' ? 'contractor_feed' : 'neighbor_feed')}
                  className="text-[#235d39] font-medium hover:underline"
                >
                  Poglej odprte prošnje →
                </button>
              </div>
            ) : (
              mySubmittedOffers.map(({ req, offer }) => {
                const alreadyReviewed = allReviews.some(
                  (rev) => rev.request_id === req.id && rev.reviewer_id === currentUser.id
                );

                return (
                  <div
                    key={offer.id}
                    className={`bg-white rounded-2xl border p-5 space-y-3.5 ${
                      offer.status === 'accepted'
                        ? 'border-[#235d39]'
                        : 'border-zinc-200'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 mb-1">
                          <span className="font-semibold text-[#235d39]">{req.category}</span>
                          <span>•</span>
                          <span className="font-medium text-zinc-700">{req.city}</span>
                          <UrgencyBadge urgency={req.urgency} />
                          <span>•</span>
                          <span>Naročnik: <UserBadge profile={req.author} /></span>
                        </div>
                        <h2 className="text-lg font-bold">{req.title}</h2>
                      </div>

                      <div>
                        {offer.status === 'accepted' ? (
                          req.status === 'completed' ? (
                            <span className="px-2.5 py-1 rounded-full bg-[#235d39]/15 text-[#235d39] text-xs font-semibold">
                              ✓ Projekt zaključen
                            </span>
                          ) : (
                            <span className="px-2.5 py-1 rounded-full bg-[#235d39] text-white text-xs font-semibold">
                              🎉 Izbrani ste!
                            </span>
                          )
                        ) : offer.status === 'rejected' ? (
                          <span className="px-2.5 py-1 rounded-full bg-zinc-100 text-zinc-500 text-xs font-medium">
                            Izbran drug ponudnik
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-medium">
                            Čaka na izbiro
                          </span>
                        )}
                      </div>
                    </div>

                    <p className="text-sm text-zinc-600 whitespace-pre-line">{req.description}</p>

                    <div className="p-3.5 rounded-xl bg-zinc-50 border border-zinc-200/80 space-y-2 text-sm">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                          Vaša ponudba
                        </span>
                        {offer.offer_type === 'contractor' ? (
                          <span className="font-bold text-base text-zinc-900">{offer.price} €</span>
                        ) : (
                          <span className="text-xs font-medium text-[#235d39] bg-[#235d39]/10 px-2 py-0.5 rounded-full">
                            Brezplačna pomoč
                          </span>
                        )}
                      </div>
                      <p className="text-zinc-700 text-xs sm:text-sm">{offer.message}</p>
                      <div className="text-xs text-zinc-500 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" /> {offer.availability}
                      </div>
                    </div>

                    {offer.status === 'accepted' && (
                      <ContactInfoBar profile={req.author} label="Kontakt naročnika" />
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      {offer.status === 'pending' && (
                        <button
                          type="button"
                          onClick={() => handleDeleteOffer(offer.id)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:text-red-700 hover:underline"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Umakni ponudbo
                        </button>
                      )}

                      {offer.status === 'accepted' && req.author && (
                        req.status === 'completed' ? (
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
                              className="px-3.5 py-1.5 rounded-lg bg-amber-500 text-white text-xs font-medium hover:bg-amber-600"
                            >
                              Oceni naročnika
                            </button>
                          ) : (
                            <span className="text-xs text-zinc-500 font-medium">Ocena oddana ✓</span>
                          )
                        ) : (
                          <span className="text-xs text-[#235d39]">
                            Ocenjevanje bo na voljo, ko naročnik zaključi projekt.
                          </span>
                        )
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* 3. ZAVIHEK: MEDSOSEDSKA POMOČ */}
        {activeTab === 'neighbor_feed' && currentUser?.role === 'user' && (
          <div className="space-y-4">
            <div>
              <h1 className="text-xl font-bold">Medsosedska pomoč</h1>
              <p className="text-sm text-zinc-500">Brezplačna medsebojna pomoč med sosedi.</p>
            </div>

            <CityFilterBar showRegions />

            {(() => {
              const filtered = requests.filter(
                (r) =>
                  (r.service_level === 'neighbor' || r.service_level === 'both') &&
                  r.status !== 'cancelled' &&
                  r.user_id !== currentUser.id &&
                  (regionFilter === 'ALL' || getRegionForCity(r.city) === regionFilter) &&
                  matchesCityOrPostalFilter(r.city, cityFilter)
              );

              if (filtered.length === 0) {
                return (
                  <div className="bg-white rounded-2xl border border-zinc-200 p-8 text-center text-sm text-zinc-500">
                    Za izbrani filter trenutno ni odprtih prošenj za sosedsko pomoč.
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
                      <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 mb-1">
                        <UserBadge profile={req.author} />
                        <span>•</span>
                        <span className="font-medium text-zinc-700">{req.city}</span>
                        <UrgencyBadge urgency={req.urgency} />
                      </div>
                      <h2 className="text-lg font-bold">{req.title}</h2>
                      <p className="text-sm text-zinc-600 mt-1 whitespace-pre-line">{req.description}</p>
                    </div>

                    {myOffer ? (
                      <div className="p-3.5 rounded-xl bg-[#235d39]/5 border border-[#235d39]/30 text-sm space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-[#235d39]">
                            {myOffer.status === 'accepted'
                              ? req.status === 'completed'
                                ? '✓ Projekt je zaključen!'
                                : '🎉 Naročnik vas je izbral za pomoč!'
                              : '✓ Vaša ponudba za pomoč je oddana.'}
                          </span>

                          {myOffer.status === 'pending' && (
                            <button
                              type="button"
                              onClick={() => handleDeleteOffer(myOffer.id)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:text-red-700 hover:underline"
                            >
                              <Trash2 className="w-3.5 h-3.5" /> Umakni ponudbo
                            </button>
                          )}
                        </div>

                        {myOffer.status === 'accepted' && req.author && (
                          <>
                            <ContactInfoBar profile={req.author} label="Kontakt naročnika" />

                            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                              {req.status === 'completed' ? (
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
                                    className="px-3 py-1.5 rounded-lg bg-amber-500 text-white text-xs font-medium hover:bg-amber-600"
                                  >
                                    Oceni naročnika
                                  </button>
                                ) : (
                                  <span className="text-xs text-zinc-500 font-medium">Ocena oddana ✓</span>
                                )
                              ) : (
                                <span className="text-[11px] text-[#235d39]">
                                  Ocenjevanje bo mogoče, ko naročnik zaključi projekt.
                                </span>
                              )}
                            </div>
                          </>
                        )}
                      </div>
                    ) : req.status === 'open' ? (
                      offeringRequestId === req.id ? (
                        <div className="pt-3 border-t border-zinc-100 space-y-3">
                          <input
                            type="text"
                            value={offerAvailability}
                            onChange={(e) => setOfferAvailability(e.target.value)}
                            placeholder="Kdaj imate čas? (npr. Danes po 17h)"
                            className="w-full px-3 py-2 rounded-xl border border-zinc-200 text-sm"
                          />
                          <textarea
                            rows={2}
                            value={offerMessage}
                            onChange={(e) => setOfferMessage(e.target.value)}
                            placeholder="Kratko sporočilo sosedu (npr. Imam potrebno orodje, z veseljem priskočim na pomoč)..."
                            className="w-full px-3 py-2 rounded-xl border border-zinc-200 text-sm"
                          />
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => handleSubmitOffer(req)}
                              disabled={submittingOffer || !offerMessage.trim()}
                              className="px-4 py-2 rounded-xl bg-[#235d39] text-white text-sm font-medium hover:bg-[#1b482c]"
                            >
                              {submittingOffer ? 'Pošiljam...' : 'Potrdi brezplačno pomoč'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setOfferingRequestId(null)}
                              className="px-3 py-2 rounded-xl border border-zinc-200 text-sm"
                            >
                              Prekliči
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => { setOfferingRequestId(req.id); setOfferMessage(''); }}
                          className="px-4 py-2 rounded-xl bg-[#235d39] text-white text-sm font-medium hover:bg-[#1b482c]"
                        >
                          Ponudi brezplačno pomoč
                        </button>
                      )
                    ) : (
                      <span className="text-xs text-zinc-400">Oglas je že oddan ali zaključen.</span>
                    )}
                  </div>
                );
              });
            })()}
          </div>
        )}

        {/* 4. ZAVIHEK: POVPRAŠEVANJA ZA MOJSTRE */}
        {activeTab === 'contractor_feed' && currentUser?.role === 'contractor' && (
          <div className="space-y-4">
            <div>
              <h1 className="text-xl font-bold">Povpraševanja strank</h1>
              <p className="text-sm text-zinc-500">Preglejte opise projektov in oddajte okvirno ponudbo.</p>
            </div>

            <CityFilterBar showRegions showCategories />

            {(() => {
              const filtered = requests.filter(
                (r) =>
                  (r.service_level === 'contractor' || r.service_level === 'both') &&
                  r.status !== 'cancelled' &&
                  (regionFilter === 'ALL' || getRegionForCity(r.city) === regionFilter) &&
                  matchesCityOrPostalFilter(r.city, cityFilter) &&
                  (categoryFilter === 'ALL' ||
                    r.category.toLowerCase().includes(categoryFilter.toLowerCase()) ||
                    categoryFilter.toLowerCase().includes(r.category.toLowerCase()))
              );

              if (filtered.length === 0) {
                return (
                  <div className="bg-white rounded-2xl border border-zinc-200 p-8 text-center text-sm text-zinc-500">
                    Za izbrani filter trenutno ni objavljenih povpraševanj.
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
                      <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 mb-1">
                        <span className="font-semibold text-[#235d39]">{req.category}</span>
                        <span>•</span>
                        <span className="font-medium text-zinc-700">{req.city}</span>
                        <UrgencyBadge urgency={req.urgency} />
                        <span>•</span>
                        <UserBadge profile={req.author} />
                      </div>
                      <h2 className="text-lg font-bold">{req.title}</h2>
                      <p className="text-sm text-zinc-600 mt-1 whitespace-pre-line">{req.description}</p>
                    </div>

                    {myOffer ? (
                      <div className="p-3.5 rounded-xl bg-zinc-50 border border-zinc-200 text-sm space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium">
                            {myOffer.status === 'accepted'
                              ? req.status === 'completed'
                                ? `✓ Projekt zaključen (${myOffer.price} €)`
                                : `🎉 Stranka vas je izbrala! (${myOffer.price} €)`
                              : `✓ Oddana ponudba: ${myOffer.price} € (${myOffer.availability})`}
                          </span>

                          {myOffer.status === 'pending' && (
                            <button
                              type="button"
                              onClick={() => handleDeleteOffer(myOffer.id)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:text-red-700 hover:underline"
                            >
                              <Trash2 className="w-3.5 h-3.5" /> Umakni ponudbo
                            </button>
                          )}
                        </div>

                        {myOffer.status === 'accepted' && req.author && (
                          <>
                            <ContactInfoBar profile={req.author} label="Kontakt stranke" />

                            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                              {req.status === 'completed' ? (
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
                                    className="px-3 py-1.5 rounded-lg bg-amber-500 text-white text-xs font-medium hover:bg-amber-600"
                                  >
                                    Oceni stranko
                                  </button>
                                ) : (
                                  <span className="text-xs text-zinc-500 font-medium">Ocena oddana ✓</span>
                                )
                              ) : (
                                <span className="text-[11px] text-zinc-500">
                                  Ocenjevanje bo na voljo, ko stranka zaključi projekt.
                                </span>
                              )}
                            </div>
                          </>
                        )}
                      </div>
                    ) : req.status === 'open' ? (
                      offeringRequestId === req.id ? (
                        <div className="pt-3 border-t border-zinc-100 space-y-3">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <input
                              type="number"
                              value={offerPrice}
                              onChange={(e) => setOfferPrice(e.target.value)}
                              placeholder="Okvirna cena v € (npr. 80)"
                              className="px-3 py-2 rounded-xl border border-zinc-200 text-sm"
                            />
                            <input
                              type="text"
                              value={offerAvailability}
                              onChange={(e) => setOfferAvailability(e.target.value)}
                              placeholder="Možen termin (npr. V četrtek ob 10h)"
                              className="px-3 py-2 rounded-xl border border-zinc-200 text-sm"
                            />
                          </div>
                          <textarea
                            rows={2}
                            value={offerMessage}
                            onChange={(e) => setOfferMessage(e.target.value)}
                            placeholder="Opis ponudbe, kaj je vključeno v ceno..."
                            className="w-full px-3 py-2 rounded-xl border border-zinc-200 text-sm"
                          />
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => handleSubmitOffer(req)}
                              disabled={submittingOffer || !offerPrice || !offerMessage.trim()}
                              className="px-4 py-2 rounded-xl bg-[#235d39] text-white text-sm font-medium hover:bg-[#1b482c]"
                            >
                              {submittingOffer ? 'Pošiljam...' : 'Pošlji ponudbo stranki'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setOfferingRequestId(null)}
                              className="px-3 py-2 rounded-xl border border-zinc-200 text-sm"
                            >
                              Prekliči
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => { setOfferingRequestId(req.id); setOfferPrice(''); setOfferMessage(''); }}
                          className="px-4 py-2 rounded-xl bg-[#235d39] text-white text-sm font-medium hover:bg-[#1b482c]"
                        >
                          Oddaj ponudbo
                        </button>
                      )
                    ) : (
                      <span className="text-xs text-zinc-400">Povpraševanje je že oddano ali zaključeno.</span>
                    )}
                  </div>
                );
              });
            })()}
          </div>
        )}

        {/* ZAVIHEK: SEZNAM MOJSTROV (REGISTRIRANI + DINAMIČNI AJPES REGISTER S PAGINACIJO) */}
        {activeTab === 'contractors_list' && currentUser && (
          <div className="space-y-4">
            <div>
              <h1 className="text-xl font-bold">Seznam mojstrov</h1>
              <p className="text-sm text-zinc-500">
                Registrirani mojstri in podjetja iz poslovnega registra AJPES ({ajpesFilteredCount.toLocaleString('sl-SI')} zadetkov v bazi).
              </p>
            </div>

            <CityFilterBar showSearch showCategories showRegions />

            {(() => {
              const query = directorySearch.trim().toLowerCase();
              const registeredFiltered = Object.values(allProfiles).filter((p) => {
                if (p.role !== 'contractor') return false;
                const pRegions =
                  p.service_regions && p.service_regions.length > 0
                    ? p.service_regions
                    : [getRegionForCity(p.city)];

                if (regionFilter !== 'ALL' && !pRegions.includes(regionFilter)) return false;
                if (!matchesCityOrPostalFilter(p.city, cityFilter)) return false;
                if (categoryFilter !== 'ALL' && !(p.skills || []).includes(categoryFilter)) return false;
                if (!query) return true;
                const haystack = `${p.company_name || ''} ${p.full_name} ${p.city} ${p.bio || ''} ${(p.skills || []).join(' ')}`.toLowerCase();
                return haystack.includes(query);
              });

              const combined = [...registeredFiltered, ...ajpesCompanies];

              if (combined.length === 0 && !loadingAjpes) {
                return (
                  <div className="bg-white rounded-2xl border border-zinc-200 p-8 text-center text-sm text-zinc-500">
                    Za izbrani filter trenutno ni najdenih podjetij.
                  </div>
                );
              }

              return (
                <div className="space-y-3">
                  {combined.map((contractor) => {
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
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setViewedProfile(contractor)}
                                className="text-base font-bold text-zinc-900 hover:underline text-left"
                              >
                                {contractor.company_name || contractor.full_name}
                              </button>

                              {isRegistered ? (
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#235d39] bg-[#235d39]/10 px-2 py-0.5 rounded-full">
                                  <CheckCircle2 className="w-3 h-3" /> Registriran
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-500 bg-zinc-100 px-2 py-0.5 rounded-full">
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

                            <div className="text-xs text-zinc-500 flex flex-wrap items-center gap-2 mt-1">
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="w-3.5 h-3.5 text-amber-600" />{' '}
                                {contractor.postal_code ? `${contractor.postal_code} ` : ''}
                                {contractor.city}
                              </span>
                              {isRegistered && contractor.service_radius_km && (
                                <>
                                  <span>•</span>
                                  <span>Radij: {contractor.service_radius_km} km</span>
                                </>
                              )}
                              {isRegistered && contractor.company_name && contractor.full_name && (
                                <>
                                  <span>•</span>
                                  <span>Kontaktna oseba: {contractor.full_name}</span>
                                </>
                              )}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => setViewedProfile(contractor)}
                            className="text-xs font-medium text-[#235d39] hover:underline shrink-0"
                          >
                            Podrobnosti →
                          </button>
                        </div>

                        {contractor.bio && (
                          <p className="text-sm text-zinc-600">{contractor.bio}</p>
                        )}

                        {contractor.skills && contractor.skills.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {contractor.skills.map((skill, idx) => (
                              <span
                                key={idx}
                                className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-900 text-xs font-medium"
                              >
                                {skill}
                              </span>
                            ))}
                          </div>
                        )}

                        {isRegistered && (
                          <ContactInfoBar profile={contractor} label="Kontakt" />
                        )}
                      </div>
                    );
                  })}

                  {loadingAjpes && (
                    <div className="flex items-center justify-center py-6 text-sm text-zinc-500">
                      <Loader2 className="w-4 h-4 animate-spin mr-2 text-[#235d39]" /> Nalagam podjetja iz AJPES registra...
                    </div>
                  )}

                  {!loadingAjpes && ajpesHasMore && (
                    <button
                      type="button"
                      onClick={() => fetchAjpesCompanies(ajpesPage + 1, false)}
                      className="w-full py-2.5 rounded-xl border border-zinc-200 bg-white text-sm font-medium text-zinc-700 hover:border-[#235d39] hover:text-[#235d39] transition"
                    >
                      Prikaži več podjetij ({ajpesCompanies.length} / {ajpesFilteredCount.toLocaleString('sl-SI')})
                    </button>
                  )}
                </div>
              );
            })()}
          </div>
        )}

        {/* 5. ZAVIHEK: MOJ RAČUN */}
        {activeTab === 'profile' && currentUser && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h1 className="text-xl font-bold">Moj račun</h1>
              <button
                onClick={() => setViewedProfile(currentUser)}
                className="text-sm text-[#235d39] font-medium hover:underline"
              >
                Poglej javni profil →
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="bg-white rounded-2xl border border-zinc-200 p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                    <label className="block text-xs font-medium text-zinc-500 mb-1">Naziv podjetja / s.p.</label>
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
                  <label className="block text-xs font-medium text-zinc-500 mb-1">Pošta / kraj</label>
                  <CitySearchSelect value={editCity} onChange={setEditCity} fullWidth />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-500 mb-1">
                    {currentUser.role === 'contractor'
                      ? 'Telefonska številka (vidna v imeniku mojstrov in ob ponudbah)'
                      : 'Telefonska številka (vidna le ob oddaji ponudbe)'}
                  </label>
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
                <>
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between text-xs font-medium text-zinc-700">
                      <span>Radij delovanja (od kraja {editCity}):</span>
                      <span className="font-bold text-[#235d39]">{editRadiusKm} km</span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={150}
                      step={5}
                      value={editRadiusKm}
                      onChange={(e) => setEditRadiusKm(Number(e.target.value))}
                      className="w-full accent-[#235d39]"
                    />
                    <div className="flex justify-between text-[10px] text-zinc-400">
                      <span>5 km</span>
                      <span>50 km</span>
                      <span>100 km</span>
                      <span>150 km (cela Slovenija)</span>
                    </div>
                  </div>

                  <div className="space-y-2 pt-1">
                    <label className="block text-xs font-medium text-zinc-700">
                      Regije delovanja (obvestila boste prejemali za izbrane regije ali znotraj radija):
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {SLOVENIAN_REGIONS.map((reg) => {
                        const selected = editRegions.includes(reg);
                        return (
                          <button
                            key={reg}
                            type="button"
                            onClick={() => toggleSelection(reg, editRegions, setEditRegions)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition ${
                              selected
                                ? 'bg-[#235d39] text-white border-[#235d39]'
                                : 'bg-zinc-50 text-zinc-700 border-zinc-200 hover:border-zinc-300'
                            }`}
                          >
                            {selected ? `✓ ${reg}` : reg}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2 pt-1">
                    <label className="block text-xs font-medium text-zinc-700">
                      Kategorije del, ki jih opravljate (izberite eno ali več):
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {SERVICE_CATEGORIES.map((cat) => {
                        const selected = editCategories.includes(cat);
                        return (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => toggleSelection(cat, editCategories, setEditCategories)}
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
                </>
              )}

              <div>
                <label className="block text-xs font-medium text-zinc-500 mb-1">Kratka predstavitev (Bio)</label>
                <textarea
                  rows={3}
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  placeholder="Opišite svoje izkušnje, orodje, ki ga imate doma, ali storitve..."
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-500 mb-1">
                  {currentUser.role === 'contractor'
                    ? 'Dodatne specializacije / oprema (ločeno z vejico, opcijsko)'
                    : 'Veščine / Orodje (ločeno z vejico)'}
                </label>
                <input
                  type="text"
                  value={editSkills}
                  onChange={(e) => setEditSkills(e.target.value)}
                  placeholder="npr. Sestavljanje pohištva, Košnja, Akumulatorski vrtalnik"
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 text-sm"
                />
              </div>

              {currentUser.role === 'user' && (
                <label className="flex items-center gap-2.5 pt-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editNeighborAvailable}
                    onChange={(e) => setEditNeighborAvailable(e.target.checked)}
                    className="rounded border-zinc-300 text-[#235d39] focus:ring-[#235d39]"
                  />
                  <span className="text-sm text-zinc-700">Želim prejemati prošnje za medsosedsko pomoč v bližini</span>
                </label>
              )}

              <button
                type="submit"
                disabled={savingProfile}
                className="px-5 py-2.5 rounded-xl bg-[#235d39] text-white text-sm font-medium hover:bg-[#1b482c]"
              >
                {savingProfile ? 'Shranjujem...' : 'Shrani spremembe'}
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
                {authMode === 'login' ? 'Prijava v kdo zna?' : 'Ustvari nov račun'}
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
                      Fizična oseba<br />
                      <span className="font-normal text-zinc-500">Naročnik & Sosed</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setRegRole('contractor')}
                      className={`p-3 rounded-xl border text-left text-xs ${
                        regRole === 'contractor' ? 'border-[#235d39] bg-[#235d39]/5 font-semibold' : 'border-zinc-200'
                      }`}
                    >
                      <HardHat className="w-4 h-4 mb-1 text-amber-600" />
                      Podjetje / s.p.<br />
                      <span className="font-normal text-zinc-500">Izvajalec storitev</span>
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
                          placeholder="Naziv podjetja / s.p."
                          className="px-3 py-2 rounded-xl border border-zinc-200 text-sm"
                        />
                        <input
                          type="text"
                          required
                          value={regTaxId}
                          onChange={(e) => setRegTaxId(e.target.value)}
                          placeholder="Davčna št. (npr. 12345678)"
                          className="px-3 py-2 rounded-xl border border-zinc-200 text-sm"
                        />
                      </div>

                      <div className="space-y-1 pt-1">
                        <div className="flex items-center justify-between text-xs font-medium text-zinc-700">
                          <span>Radij delovanja:</span>
                          <span className="font-bold text-[#235d39]">{regRadiusKm} km</span>
                        </div>
                        <input
                          type="range"
                          min={5}
                          max={150}
                          step={5}
                          value={regRadiusKm}
                          onChange={(e) => setRegRadiusKm(Number(e.target.value))}
                          className="w-full accent-[#235d39]"
                        />
                      </div>

                      <div className="space-y-1.5 pt-1">
                        <label className="block text-xs font-medium text-zinc-700">
                          Regije delovanja (izberite eno ali več):
                        </label>
                        <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-2 rounded-xl border border-zinc-200 bg-zinc-50/60">
                          {SLOVENIAN_REGIONS.map((reg) => {
                            const selected = regRegions.includes(reg);
                            return (
                              <button
                                key={reg}
                                type="button"
                                onClick={() => toggleSelection(reg, regRegions, setRegRegions)}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition ${
                                  selected
                                    ? 'bg-[#235d39] text-white border-[#235d39]'
                                    : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-300'
                                }`}
                              >
                                {selected ? `✓ ${reg}` : reg}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="space-y-1.5 pt-1">
                        <label className="block text-xs font-medium text-zinc-700">
                          Kategorije storitev (izberite eno ali več):
                        </label>
                        <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto p-2 rounded-xl border border-zinc-200 bg-zinc-50/60">
                          {SERVICE_CATEGORIES.map((cat) => {
                            const selected = regCategories.includes(cat);
                            return (
                              <button
                                key={cat}
                                type="button"
                                onClick={() => toggleSelection(cat, regCategories, setRegCategories)}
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
                      </div>
                    </>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <CitySearchSelect
                      value={regCity}
                      onChange={(newCity) => {
                        setRegCity(newCity);
                        const reg = getRegionForCity(newCity);
                        if (!regRegions.includes(reg)) {
                          setRegRegions((prev) => [...prev, reg]);
                        }
                      }}
                      fullWidth
                    />
                    <input
                      type="text"
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      placeholder="Telefon (opcijsko)"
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
                placeholder="E-poštni naslov"
                className="w-full px-3 py-2 rounded-xl border border-zinc-200 text-sm"
              />
              <input
                type="password"
                required
                minLength={6}
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                placeholder="Geslo (najmanj 6 znakov)"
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
                      ? 'Strinjam se s pogoji uporabe in potrjujem, da bom sosedsko pomoč opravljal izključno brezplačno kot medsebojno uslugo.'
                      : 'Potrjujem, da imam registrirano dejavnost (s.p. / d.o.o.) za opravljanje navedenih storitev.'}
                  </span>
                </label>
              )}

              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full py-2.5 rounded-xl bg-[#235d39] text-white text-sm font-medium hover:bg-[#1b482c]"
              >
                {authSubmitting ? 'Prosim počakajte...' : authMode === 'login' ? 'Prijavi se' : 'Dokončaj registracijo'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: JAVNI PROFIL UPORABNIKA / PODJETJA */}
      {viewedProfile && (() => {
        const prof = viewedProfile;
        const isRegistered = prof.is_registered !== false;
        const stats = isRegistered ? getUserRatingStats(prof.id) : { avg: null, count: 0, reviews: [] };

        return (
          <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl max-h-[85vh] overflow-y-auto">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#235d39]">
                      {prof.role === 'contractor' ? 'Podjetje / s.p.' : 'Član skupnosti'}
                    </span>
                    {prof.role === 'contractor' && (
                      isRegistered ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#235d39] bg-[#235d39]/10 px-2 py-0.5 rounded-full">
                          <CheckCircle2 className="w-3 h-3" /> Registriran
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-500 bg-zinc-100 px-2 py-0.5 rounded-full">
                          Še ni registriran
                        </span>
                      )
                    )}
                  </div>
                  <h2 className="text-xl font-bold mt-0.5">
                    {prof.role === 'contractor' && prof.company_name ? prof.company_name : prof.full_name}
                  </h2>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    {prof.postal_code ? `${prof.postal_code} ` : ''}
                    {prof.city} ({getRegionForCity(prof.postal_code || prof.city)})
                    {isRegistered && prof.service_radius_km ? ` • Radij: ${prof.service_radius_km} km` : ''}{' '}
                    {isRegistered && prof.role === 'contractor' && prof.full_name ? `• Kontaktna oseba: ${prof.full_name}` : ''}
                  </p>
                </div>
                <button onClick={() => setViewedProfile(null)} className="text-zinc-400 hover:text-zinc-600">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {isRegistered && (
                <div className="flex items-center gap-4 p-3.5 rounded-xl bg-zinc-50 border border-zinc-100">
                  <div className="flex items-center gap-1.5">
                    <Star className="w-5 h-5 fill-amber-400 text-amber-400" />
                    <span className="text-lg font-bold">{stats.avg || 'Brez ocen'}</span>
                    <span className="text-xs text-zinc-500">({stats.count} mnenj)</span>
                  </div>
                </div>
              )}

              {isRegistered && prof.role === 'contractor' && (
                <ContactInfoBar profile={prof} label="Kontakt" />
              )}

              {prof.bio && <p className="text-sm text-zinc-700">{prof.bio}</p>}

              {isRegistered && prof.role === 'contractor' && prof.service_regions && prof.service_regions.length > 0 && (
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-zinc-500">Regije delovanja:</div>
                  <div className="flex flex-wrap gap-1.5">
                    {prof.service_regions.map((r, idx) => (
                      <span key={idx} className="px-2 py-0.5 rounded-md bg-zinc-100 text-zinc-700 text-xs">
                        {r}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {prof.skills && prof.skills.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {prof.skills.map((s, idx) => (
                    <span
                      key={idx}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium ${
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

              {!isRegistered && prof.role === 'contractor' && (
                <div className="p-3.5 rounded-xl bg-zinc-50 border border-zinc-200/80 text-xs text-zinc-600 space-y-2">
                  <p>
                    To podjetje še nima aktivnega računa na platformi <strong>kdo zna?</strong>. Ko se registrira, bo lahko neposredno oddajalo ponudbe na vaša povpraševanja.
                  </p>
                  <button
                    type="button"
                    onClick={() => handleClaimProfile(prof)}
                    className="w-full py-2 rounded-xl bg-[#235d39] text-white text-xs font-semibold hover:bg-[#1b482c] transition"
                  >
                    Je to vaše podjetje? Prevzemi profil
                  </button>
                </div>
              )}

              {isRegistered && (
                <div className="pt-3 border-t border-zinc-100 space-y-3">
                  <h3 className="text-sm font-bold">Prejeta mnenja ({stats.count})</h3>
                  {stats.reviews.length === 0 ? (
                    <p className="text-xs text-zinc-500">Uporabnik še nima prejetih ocen.</p>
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
                        {rev.comment && <p className="text-zinc-600 pt-1">{rev.comment}</p>}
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
              Kako ste bili zadovoljni z uporabnikom <strong>{reviewModal.targetUser.company_name || reviewModal.targetUser.full_name}</strong>?
            </p>

            <div className="flex gap-2 justify-center py-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setReviewRating(star)}
                  className="p-1"
                >
                  <Star className={`w-8 h-8 ${star <= reviewRating ? 'fill-amber-400 text-amber-400' : 'text-zinc-300'}`} />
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
                    className={`px-2.5 py-1 rounded-lg text-xs border transition ${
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
              placeholder="Kratek komentar za ostale uporabnike..."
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