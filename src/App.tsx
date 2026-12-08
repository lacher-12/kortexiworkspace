import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AtSign,
  BookOpen,
  BrainCircuit,
  Check,
  Clock,
  Copy,
  Crown,
  Globe,
  Grid,
  Languages,
  Loader2,
  Lock,
  LogOut,
  MapPin,
  MessageSquare,
  Mic,
  MicOff,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Paperclip,
  Plus,
  RotateCcw,
  Send,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Square,
  Sun,
  Trash2,
  TreePine,
  Volume2,
  X,
  Zap,
} from 'lucide-react';
import { AuthScreen } from './components/AuthScreen';
import { BrandLogo } from './components/BrandLogo';
import { LiveTranslateModal } from './components/LiveTranslateModal';
import { OnboardingGuide } from './components/OnboardingGuide';
import { RichMessageContent } from './components/RichMessageContent';
import { SettingsModal } from './components/SettingsModal';
import { SmartMatchModal } from './components/SmartMatchModal';
import { VipPlansModal } from './components/VipPlansModal';
import { WelcomeAnimationScreen } from './components/WelcomeAnimationScreen';
import { WorkspaceActionModal } from './components/WorkspaceActionModal';
import { WorkspaceAppIcon } from './components/WorkspaceAppIcon';
import {
  clearInMemoryWorkspaceToken,
  clearUserConversationsInFirestore,
  deleteConversationInFirestore,
  loadConversationsFromFirestore,
  loadUserProfileFromFirestore,
  saveConversationAndMessageToFirestore,
  signInWithAppleOAuth,
  signInWithBasicGoogle,
  signInWithEmailAccount,
  signInWithGoogleWorkspace,
  signOutAccount,
  signUpWithEmailAccount,
  subscribeAuth,
  syncUserProfileToFirestore,
  testFirestoreConnection,
} from './services/firebase';
import {
  createCalendarEvent,
  createGoogleDoc,
  createGoogleForm,
  createGoogleMeetSpace,
  createGoogleTask,
  fetchWorkspaceAppContext,
  sendGmailMessage,
  WORKSPACE_APPS,
} from './services/workspaceApi';
import type {
  AppStep,
  AttachmentItem,
  ChatMessage,
  Conversation,
  PendingWorkspaceAction,
  ThemeMode,
  UserPreferences,
  VipEntitlement,
  WelcomeContext,
  WorkspaceAppId,
  WorkspaceMode,
} from './types/kortex';

const DEFAULT_PREFS: UserPreferences = {
  theme: 'neon',
  tvModeEnabled: false,
  enterpriseChatEnabled: false,
  locationEnabled: false,
  iCloudSyncEnabled: false,
  homeWidgets: {
    showModeStrip: true,
    showWorkspaceRow: true,
    showPromptCards: true,
  },
};

const DEFAULT_VIP: VipEntitlement = {
  isActive: false,
  category: 'none',
  planName: 'Free Explorer',
  storageLabel: '5 GB',
  storageGb: 5,
  billingCycle: 'monthly',
};

const MODE_META: Record<
  WorkspaceMode,
  { label: string; subtitle: string; icon: typeof MessageSquare }
> = {
  chat: {
    label: 'Ask & Chat',
    subtitle: 'Ask anything, draft emails, or connect your Google Workspace in one place.',
    icon: MessageSquare,
  },
  study: {
    label: 'Study & Learn',
    subtitle: 'Structured study guides, clear explanations, and interactive flip flashcards.',
    icon: BookOpen,
  },
  search: {
    label: 'Web Search',
    subtitle: 'Ask anything for live Google Search answers with visual previews and cited sources.',
    icon: Globe,
  },
  maps: {
    label: 'Maps & Places',
    subtitle: 'Explore nearby places, reviews, and interactive Google Maps routes.',
    icon: MapPin,
  },
  thinking: {
    label: 'High Thinking',
    subtitle: 'Deep multi-step reasoning powered by Gemini 4 Carbon for complex tasks.',
    icon: BrainCircuit,
  },
};

function createLocalId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function getDateBucket(isoDate: string): 'Today' | 'Yesterday' | 'Older' {
  const date = new Date(isoDate);
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfYesterday = startOfToday - 86400000;
  const t = date.getTime();
  if (t >= startOfToday) return 'Today';
  if (t >= startOfYesterday) return 'Yesterday';
  return 'Older';
}

export default function App() {
  // App always starts on the Quick Guide at launch
  const [appStep, setAppStep] = useState<AppStep>('guide');
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [guestName, setGuestName] = useState<string>('Guest Explorer');
  const [iCloudEmail, setICloudEmail] = useState<string | null>(null);
  const [workspaceToken, setWorkspaceToken] = useState<string | null>(null);
  const [isGuestMode, setIsGuestMode] = useState<boolean>(true);
  const [acceptedTerms, setAcceptedTerms] = useState<boolean>(false);
  const [welcomeContext, setWelcomeContext] = useState<WelcomeContext | null>(null);

  const [prefs, setPrefs] = useState<UserPreferences>(DEFAULT_PREFS);
  const [vip, setVip] = useState<VipEntitlement>(DEFAULT_VIP);

  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const [activeMode, setActiveMode] = useState<WorkspaceMode>('chat');
  const [conversations, setConversations] = useState<Conversation[]>([
    {
      id: 'conv_initial',
      title: 'New Conversation',
      mode: 'chat',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      messages: [],
    },
  ]);
  const [activeConvId, setActiveConvId] = useState<string>('conv_initial');

  // Input & menus
  const [promptInput, setPromptInput] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [chatError, setChatError] = useState<{ message: string; requiresPaidKey?: boolean } | null>(
    null
  );
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
  const [connectedApps, setConnectedApps] = useState<Record<WorkspaceAppId, boolean>>({
    gmail: false,
    docs: false,
    sheets: false,
    forms: false,
    contacts: false,
    drive: false,
    calendar: false,
    slides: false,
    tasks: false,
    chat: false,
    keep: false,
    meet: false,
  });
  const [attachedWorkspaceContext, setAttachedWorkspaceContext] = useState<string>('');
  const [workspaceContextLabel, setWorkspaceContextLabel] = useState<string | null>(null);
  const [workspaceNotes, setWorkspaceNotes] = useState<
    Array<{ id: string; title: string; snippet: string; source: string }>
  >([]);

  // Popovers & Modals
  const [showAppsPopover, setShowAppsPopover] = useState(false);
  const [showPlusMenu, setShowPlusMenu] = useState(false);
  const [showMentionMenu, setShowMentionMenu] = useState(false);
  const [showCustomizeHome, setShowCustomizeHome] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showVipModal, setShowVipModal] = useState(false);
  const [vipReason, setVipReason] = useState<string | null>(null);
  const [showLiveTranslate, setShowLiveTranslate] = useState(false);
  const [showSmartMatch, setShowSmartMatch] = useState(false);
  const [pendingAction, setPendingAction] = useState<PendingWorkspaceAction | null>(null);
  const [quickComposeApp, setQuickComposeApp] = useState<WorkspaceAppId | null>(null);
  const [composeField1, setComposeField1] = useState('');
  const [composeField2, setComposeField2] = useState('');
  const [composeField3, setComposeField3] = useState('');

  // Geolocation, Voice Input & GMP Quota Banner
  const [userLocation, setUserLocation] = useState<{ latitude: number; longitude: number } | null>(
    null
  );
  const [isListeningVoice, setIsListeningVoice] = useState(false);
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((curr) => (curr === msg ? null : curr));
    }, 3600);
  }, []);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleCopyMessage = useCallback(
    async (msgId: string, content: string) => {
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(content);
        } else {
          const area = document.createElement('textarea');
          area.value = content;
          area.style.position = 'fixed';
          area.style.opacity = '0';
          document.body.appendChild(area);
          area.select();
          document.execCommand('copy');
          document.body.removeChild(area);
        }
        setCopiedMsgId(msgId);
        showToast('Answer copied to clipboard');
        setTimeout(() => {
          setCopiedMsgId((curr) => (curr === msgId ? null : curr));
        }, 2000);
      } catch {
        showToast('Could not copy answer');
      }
    },
    [showToast]
  );

  const handleListenMessage = useCallback(
    (msgId: string, content: string) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        showToast('Audio playback is not supported in this browser.');
        return;
      }

      if (speakingMsgId === msgId) {
        window.speechSynthesis.cancel();
        setSpeakingMsgId(null);
        return;
      }

      window.speechSynthesis.cancel();
      const plainText = content
        .replace(/```[\s\S]*?```/g, ' Code block. ')
        .replace(/[#>*_`~[\]()]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

      if (!plainText) return;

      const utterance = new SpeechSynthesisUtterance(plainText);
      utterance.onend = () => {
        setSpeakingMsgId((curr) => (curr === msgId ? null : curr));
      };
      utterance.onerror = () => {
        setSpeakingMsgId((curr) => (curr === msgId ? null : curr));
      };
      setSpeakingMsgId(msgId);
      window.speechSynthesis.speak(utterance);
    },
    [speakingMsgId, showToast]
  );

  // Apply active theme ('light', 'dark', 'neon', 'christmas') and optional 10-foot Smart TV mode
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('dark', 'light', 'neon', 'christmas', 'tv-mode');
    if (prefs.theme === 'light') {
      root.classList.add('light');
    } else {
      root.classList.add('dark');
      if (prefs.theme === 'neon') {
        root.classList.add('neon');
      } else if (prefs.theme === 'christmas') {
        root.classList.add('christmas');
      }
    }
    if (prefs.tvModeEnabled) {
      root.classList.add('tv-mode');
    }
  }, [prefs.theme, prefs.tvModeEnabled]);

  // Listen for Google Maps Platform Demo Key quota exhaustion
  useEffect(() => {
    const onQuota = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  // Test Firestore connectivity & subscribe to Firebase Auth
  useEffect(() => {
    void testFirestoreConnection();
    const unsub = subscribeAuth(async (user, token, ready) => {
      setAuthReady(ready);
      setAuthUser(user);
      setWorkspaceToken(token);
      if (user) {
        setIsGuestMode(false);
        setICloudEmail(null);
        try {
          const [profile, remoteConvs] = await Promise.all([
            loadUserProfileFromFirestore(user),
            loadConversationsFromFirestore(user),
          ]);
          if (profile) {
            setPrefs((prev) => ({
              ...prev,
              ...profile.prefs,
              theme: profile.theme || prev.theme,
            }));
            if (typeof profile.acceptedTerms === 'boolean') {
              setAcceptedTerms(profile.acceptedTerms);
            }
            if (profile.vip) {
              setVip((prev) => ({
                ...prev,
                ...profile.vip,
                storageGb:
                  profile.vip?.storageLabel === '12 TB'
                    ? 12000
                    : profile.vip?.storageLabel === '6 TB'
                      ? 6000
                      : profile.vip?.storageLabel === '2 TB'
                        ? 2000
                        : profile.vip?.storageLabel === '200 GB'
                          ? 200
                          : profile.vip?.storageLabel === '50 GB'
                            ? 50
                            : prev.storageGb,
              }));
            }
          }
          if (remoteConvs.length > 0) {
            setConversations(remoteConvs);
            setActiveConvId(remoteConvs[0].id);
            setActiveMode(remoteConvs[0].mode);
          }
        } catch {
          // Non-blocking if user hasn't verified email yet
        }
      }
    });
    return () => unsub();
  }, []);

  // Geolocation when Location Access is enabled
  useEffect(() => {
    if (!prefs.locationEnabled || !navigator.geolocation) {
      setUserLocation(null);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        });
      },
      () => {
        setUserLocation(null);
      },
      { timeout: 6000 }
    );
  }, [prefs.locationEnabled]);

  // Responsive sidebar auto-collapse on narrow screens
  useEffect(() => {
    if (window.innerWidth < 768) {
      setSidebarOpen(false);
    }
  }, []);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeConvId) || conversations[0],
    [conversations, activeConvId]
  );

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConversation?.messages.length, isGenerating]);

  const updatePreferences = useCallback(
    (patch: Partial<UserPreferences>) => {
      setPrefs((prev) => {
        const next = { ...prev, ...patch };
        if (authUser) {
          void syncUserProfileToFirestore(authUser, next, vip, acceptedTerms).catch(() => {});
        }
        return next;
      });
    },
    [authUser, vip, acceptedTerms]
  );

  const handleActivateVip = useCallback(
    (entitlement: VipEntitlement) => {
      setVip(entitlement);
      setConnectedApps((prev) => ({ ...prev, drive: Boolean(workspaceToken) }));
      if (authUser) {
        void syncUserProfileToFirestore(authUser, prefs, entitlement, acceptedTerms).catch(() => {});
      }
      showToast(`${entitlement.planName} activated! Google Drive is now unlocked.`);
    },
    [authUser, prefs, acceptedTerms, workspaceToken, showToast]
  );

  const handleGoogleSignIn = async (options?: { showWelcome?: boolean }): Promise<string | null> => {
    const showWelcome = options?.showWelcome ?? true;
    const res = await signInWithGoogleWorkspace();
    setAuthUser(res.user);
    setWorkspaceToken(res.accessToken);
    setIsGuestMode(false);
    setICloudEmail(null);
    setAcceptedTerms(true);
    if (showWelcome) {
      setWelcomeContext({
        provider: 'google',
        userName: res.user.displayName || res.user.email?.split('@')[0] || 'Explorer',
        email: res.user.email || '',
        photoUrl: res.user.photoURL || undefined,
      });
      setAppStep('welcome');
    }
    if (res.accessToken) {
      setConnectedApps((prev) => ({
        ...prev,
        gmail: true,
        docs: true,
        sheets: true,
        forms: true,
        contacts: true,
        calendar: true,
        tasks: true,
        slides: true,
        meet: true,
      }));
      showToast('Connected to Google Workspace');
    }
    return res.accessToken;
  };

  const handleBasicGoogleSignIn = async () => {
    const res = await signInWithBasicGoogle();
    setAuthUser(res.user);
    setWorkspaceToken(res.accessToken);
    setIsGuestMode(false);
    setICloudEmail(null);
    setAcceptedTerms(true);
    setWelcomeContext({
      provider: 'google',
      userName: res.user.displayName || res.user.email?.split('@')[0] || 'Explorer',
      email: res.user.email || '',
      photoUrl: res.user.photoURL || undefined,
    });
    setAppStep('welcome');
  };

  const handleAppleOAuthSignIn = async () => {
    const res = await signInWithAppleOAuth();
    setAuthUser(res.user);
    setIsGuestMode(false);
    setAcceptedTerms(true);
    setICloudEmail(res.user.email || null);
    updatePreferences({ iCloudSyncEnabled: true });
    setWelcomeContext({
      provider: 'apple',
      userName: res.user.displayName || res.user.email?.split('@')[0] || 'Apple User',
      email: res.user.email || 'Signed in with Apple',
      photoUrl: res.user.photoURL || undefined,
    });
    setAppStep('welcome');
  };

  const handleEmailSignIn = async (email: string, password: string) => {
    const user = await signInWithEmailAccount(email, password);
    setAuthUser(user);
    setIsGuestMode(false);
    setICloudEmail(null);
    setAppStep('workspace');
  };

  const handleEmailSignUp = async (email: string, password: string, displayName: string) => {
    const user = await signUpWithEmailAccount(email, password, displayName);
    setAuthUser(user);
    setIsGuestMode(false);
    setICloudEmail(null);
    setAcceptedTerms(true);
    setAppStep('workspace');
    showToast('Account created! Check your inbox to verify email for cloud sync.');
  };

  const handleGuestContinue = () => {
    setICloudEmail(null);
    setIsGuestMode(true);
    setGuestName('Guest Explorer');
    setAppStep('workspace');
  };

  const handleICloudContinue = (appleEmail: string) => {
    const cleanEmail = appleEmail.trim();
    const userLabel = cleanEmail.split('@')[0] || 'iCloud User';
    setICloudEmail(cleanEmail);
    setIsGuestMode(false);
    setGuestName(userLabel);
    updatePreferences({ iCloudSyncEnabled: true });
    setWelcomeContext({
      provider: 'apple',
      userName: userLabel,
      email: cleanEmail,
    });
    setAppStep('welcome');
  };

  const handleSignOut = async () => {
    clearInMemoryWorkspaceToken();
    setWorkspaceToken(null);
    setWelcomeContext(null);
    setICloudEmail(null);
    setConnectedApps({
      gmail: false,
      docs: false,
      sheets: false,
      forms: false,
      contacts: false,
      drive: false,
      calendar: false,
      slides: false,
      tasks: false,
      chat: false,
      keep: false,
      meet: false,
    });
    if (authUser) {
      await signOutAccount();
    }
    setAuthUser(null);
    setIsGuestMode(true);
    setAppStep('auth');
  };

  const handleNewChat = (modeOverride?: WorkspaceMode) => {
    const targetMode = modeOverride || activeMode;
    const newId = createLocalId('conv');
    const now = new Date().toISOString();
    const fresh: Conversation = {
      id: newId,
      title: 'New Conversation',
      mode: targetMode,
      createdAt: now,
      updatedAt: now,
      messages: [],
    };
    setConversations((prev) => [fresh, ...prev]);
    setActiveConvId(newId);
    setActiveMode(targetMode);
    setChatError(null);
    if (window.innerWidth < 768) setSidebarOpen(false);
  };

  const handleClearHistory = async () => {
    const prevConvs = [...conversations];
    const freshId = createLocalId('conv');
    const now = new Date().toISOString();
    setConversations([
      {
        id: freshId,
        title: 'New Conversation',
        mode: activeMode,
        createdAt: now,
        updatedAt: now,
        messages: [],
      },
    ]);
    setActiveConvId(freshId);
    if (authUser) {
      await clearUserConversationsInFirestore(authUser, prevConvs).catch(() => {});
    }
    showToast('Chat history cleared');
  };

  const handleDeleteConversation = async (convId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const target = conversations.find((c) => c.id === convId);
    if (!target) return;

    const remaining = conversations.filter((c) => c.id !== convId);
    if (remaining.length === 0) {
      const freshId = createLocalId('conv');
      const now = new Date().toISOString();
      const fresh: Conversation = {
        id: freshId,
        title: 'New Conversation',
        mode: activeMode,
        createdAt: now,
        updatedAt: now,
        messages: [],
      };
      setConversations([fresh]);
      setActiveConvId(freshId);
    } else {
      setConversations(remaining);
      if (activeConvId === convId) {
        setActiveConvId(remaining[0].id);
        setActiveMode(remaining[0].mode);
      }
    }

    if (authUser) {
      await deleteConversationInFirestore(authUser, target).catch(() => {});
    }
    showToast('Chat deleted');
  };

  const handleWorkspaceAppClick = async (appId: WorkspaceAppId) => {
    setShowAppsPopover(false);
    const meta = WORKSPACE_APPS.find((a) => a.id === appId);
    if (!meta) return;

    // VIP Gate for Google Drive
    if (appId === 'drive' && !vip.isActive) {
      setVipReason('Google Drive integration requires a paid Kortex VIP plan.');
      setShowVipModal(true);
      return;
    }

    if (appId === 'keep' || (appId === 'chat' && !prefs.enterpriseChatEnabled)) {
      if (meta.enterpriseNote) {
        showToast(meta.enterpriseNote);
      }
      if (appId === 'keep') return;
    }

    let token = workspaceToken;
    if (!token) {
      showToast(`Connect your Google account to sync ${meta.name} data.`);
      try {
        token = await handleGoogleSignIn({ showWelcome: false });
      } catch (err: unknown) {
        showToast(
          err instanceof Error ? err.message : `Google Workspace sync cancelled for ${meta.name}.`
        );
        return;
      }
    }

    if (!token) return;

    if (appId === 'gmail' || appId === 'forms' || appId === 'tasks' || appId === 'docs' || appId === 'calendar' || appId === 'meet') {
      // Offer quick read/attach OR quick action
      setQuickComposeApp(appId);
      setComposeField1('');
      setComposeField2('');
      setComposeField3('');
    }

    try {
      const res = await fetchWorkspaceAppContext(appId, token);
      setConnectedApps((prev) => ({ ...prev, [appId]: true }));
      setAttachedWorkspaceContext(res.summaryText);
      setWorkspaceContextLabel(`${meta.name} context attached`);
      if (res.items.length > 0) {
        setWorkspaceNotes((prev) => [
          ...res.items.slice(0, 4).map((it) => ({
            id: `${appId}:${it.id}`,
            title: it.title,
            snippet: it.detail,
            source: meta.name,
          })),
          ...prev.slice(0, 8),
        ]);
      }
      showToast(`${meta.name} synced and ready in chat`);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : `Unable to load ${meta.name}`);
    }
  };

  const triggerConfirmedWorkspaceWrite = () => {
    if (!quickComposeApp || !workspaceToken) return;
    const appId = quickComposeApp;
    const f1 = composeField1.trim();
    const f2 = composeField2.trim();
    const f3 = composeField3.trim();

    let action: PendingWorkspaceAction | null = null;
    if (appId === 'gmail' && f1 && f2) {
      action = {
        id: createLocalId('act'),
        appId,
        title: 'Confirm Sending Email via Gmail',
        description: 'Review recipient and message details before sending from your Gmail account.',
        payloadSummary: [`To: ${f1}`, `Subject: ${f2}`, `Message: ${f3 || '(Empty body)'}`],
        execute: () => sendGmailMessage(workspaceToken, f1, f2, f3),
      };
    } else if (appId === 'docs' && f1) {
      action = {
        id: createLocalId('act'),
        appId,
        title: 'Confirm Creating Google Doc',
        description: 'This will create a new document in your Google Docs account.',
        payloadSummary: [`Document Title: ${f1}`],
        execute: () => createGoogleDoc(workspaceToken, f1),
      };
    } else if (appId === 'forms' && f1) {
      action = {
        id: createLocalId('act'),
        appId,
        title: 'Confirm Creating Google Form',
        description: 'This will create a new form in your Google Forms account.',
        payloadSummary: [`Form Title: ${f1}`],
        execute: () => createGoogleForm(workspaceToken, f1),
      };
    } else if (appId === 'tasks' && f1) {
      action = {
        id: createLocalId('act'),
        appId,
        title: 'Confirm Creating Google Task',
        description: 'This will add a new item to your Google Tasks list.',
        payloadSummary: [`Task: ${f1}`, ...(f2 ? [`Notes: ${f2}`] : [])],
        execute: () => createGoogleTask(workspaceToken, f1, f2 || undefined),
      };
    } else if (appId === 'calendar' && f1) {
      const start = f2 ? new Date(f2).toISOString() : new Date(Date.now() + 3600000).toISOString();
      const end = new Date(new Date(start).getTime() + 3600000).toISOString();
      action = {
        id: createLocalId('act'),
        appId,
        title: 'Confirm Scheduling Calendar Event',
        description: 'This will add an event to your primary Google Calendar.',
        payloadSummary: [`Event: ${f1}`, `Start: ${new Date(start).toLocaleString()}`],
        execute: () => createCalendarEvent(workspaceToken, f1, start, end),
      };
    } else if (appId === 'meet') {
      action = {
        id: createLocalId('act'),
        appId,
        title: 'Confirm Creating Google Meet Link',
        description: 'This will provision a new Google Meet conference space.',
        payloadSummary: ['Action: Create new Meet video conference room'],
        execute: () => createGoogleMeetSpace(workspaceToken),
      };
    }

    if (action) {
      setQuickComposeApp(null);
      setPendingAction(action);
    } else {
      showToast('Please fill in the required fields.');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    for (const file of files.slice(0, 3)) {
      const isText = file.type.startsWith('text/') || /\.(csv|json|md|txt)$/i.test(file.name);
      const reader = new FileReader();
      reader.onload = () => {
        const res = reader.result as string;
        if (isText) {
          setAttachments((prev) => [
            ...prev,
            {
              id: createLocalId('att'),
              name: file.name,
              mimeType: file.type || 'text/plain',
              sizeLabel: `${Math.max(1, Math.round(file.size / 1024))} KB`,
              textContent: res.slice(0, 12000),
            },
          ]);
        } else {
          const base64 = res.split(',')[1] || '';
          setAttachments((prev) => [
            ...prev,
            {
              id: createLocalId('att'),
              name: file.name,
              mimeType: file.type || 'application/octet-stream',
              sizeLabel: `${Math.max(1, Math.round(file.size / 1024))} KB`,
              dataBase64: base64,
            },
          ]);
        }
      };
      if (isText) {
        reader.readAsText(file);
      } else {
        reader.readAsDataURL(file);
      }
    }
    e.target.value = '';
    setShowPlusMenu(false);
  };

  const handleVoiceToggle = () => {
    if (isListeningVoice && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListeningVoice(false);
      return;
    }

    const SpeechRecognitionCtor =
      (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition;

    if (!SpeechRecognitionCtor) {
      showToast('Voice dictation is unavailable in this browser; try Live Translate.');
      return;
    }

    const rec = new (SpeechRecognitionCtor as new () => {
      continuous: boolean;
      interimResults: boolean;
      lang: string;
      onresult: (ev: { results: ArrayLike<{ 0: { transcript: string } }> }) => void;
      onerror: () => void;
      onend: () => void;
      start: () => void;
      stop: () => void;
    })();
    rec.continuous = false;
    rec.interimResults = true;
    rec.lang = 'en-US';
    rec.onresult = (ev) => {
      let text = '';
      for (let i = 0; i < ev.results.length; i++) {
        text += ev.results[i][0].transcript;
      }
      setPromptInput(text);
    };
    rec.onerror = () => setIsListeningVoice(false);
    rec.onend = () => setIsListeningVoice(false);
    recognitionRef.current = rec;
    setIsListeningVoice(true);
    rec.start();
  };

  const sendPrompt = async (customPrompt?: string, fallbackToHydrogen = false) => {
    const textToSend = (customPrompt ?? promptInput).trim();
    if (!textToSend || isGenerating) return;

    // Check if @Drive is mentioned without VIP
    if (/@drive\b/i.test(textToSend) && !vip.isActive) {
      setVipReason('Mentioning @Drive requires a paid Kortex VIP plan.');
      setShowVipModal(true);
      return;
    }

    setChatError(null);
    const now = new Date().toISOString();
    const userMsg: ChatMessage = {
      id: createLocalId('msg'),
      role: 'user',
      content: textToSend,
      mode: activeMode,
      createdAt: now,
      attachedLabels: [
        ...(workspaceContextLabel ? [workspaceContextLabel] : []),
        ...attachments.map((a) => a.name),
      ],
    };

    const currentConv = activeConversation;
    const updatedTitle =
      currentConv.messages.length === 0 ? textToSend.slice(0, 48) : currentConv.title;

    setConversations((prev) =>
      prev.map((c) =>
        c.id === currentConv.id
          ? {
              ...c,
              title: updatedTitle,
              mode: activeMode,
              updatedAt: now,
              messages: [...c.messages, userMsg],
            }
          : c
      )
    );

    if (!customPrompt) setPromptInput('');
    const currentAttachments = [...attachments];
    setAttachments([]);
    setIsGenerating(true);

    try {
      const resp = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: textToSend,
          mode: activeMode,
          history: currentConv.messages.slice(-8).map((m) => ({
            role: m.role,
            content: m.content,
          })),
          workspaceContext: attachedWorkspaceContext,
          attachments: currentAttachments,
          userLocation: prefs.locationEnabled ? userLocation : null,
          fallbackToHydrogen,
        }),
      });

      const contentType = resp.headers.get('content-type') || '';

      if (!resp.ok) {
        let errData: { error?: string; requiresPaidKey?: boolean } = {};
        try {
          errData = await resp.json();
        } catch {
          errData = { error: `Server returned status ${resp.status}` };
        }
        setChatError({
          message: errData.error || 'Failed to generate response.',
          requiresPaidKey: Boolean(errData.requiresPaidKey),
        });
        setIsGenerating(false);
        return;
      }

      let finalAssistantMsg: ChatMessage;

      if (contentType.includes('application/x-ndjson') && resp.body) {
        const reader = resp.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let streamedText = '';
        let modeUsed: WorkspaceMode = activeMode;
        let modelUsed: string | undefined;
        let webSources: ChatMessage['webSources'];
        let visualResults: ChatMessage['visualResults'];
        let mapsPlaces: ChatMessage['mapsPlaces'];

        const assistantId = createLocalId('msg');
        const createdAt = new Date().toISOString();

        const upsertStreamingMessage = (textVal: string) => {
          const partialMsg: ChatMessage = {
            id: assistantId,
            role: 'assistant',
            content: textVal || 'Thinking...',
            mode: modeUsed,
            modelUsed,
            createdAt,
            webSources,
            visualResults,
            mapsPlaces,
          };
          setConversations((prev) =>
            prev.map((c) => {
              if (c.id !== currentConv.id) return c;
              const hasMsg = c.messages.some((m) => m.id === assistantId);
              return {
                ...c,
                title: updatedTitle,
                mode: activeMode,
                updatedAt: new Date().toISOString(),
                messages: hasMsg
                  ? c.messages.map((m) => (m.id === assistantId ? partialMsg : m))
                  : [...c.messages, partialMsg],
              };
            })
          );
        };

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() ?? '';

          for (const rawLine of lines) {
            const line = rawLine.trim();
            if (!line) continue;
            try {
              const ev = JSON.parse(line) as {
                type: string;
                text?: string;
                modeUsed?: WorkspaceMode;
                modelUsed?: string;
                webSources?: ChatMessage['webSources'];
                visualResults?: ChatMessage['visualResults'];
                mapsPlaces?: ChatMessage['mapsPlaces'];
                error?: string;
                requiresPaidKey?: boolean;
              };
              if (ev.type === 'meta') {
                if (ev.modeUsed) modeUsed = ev.modeUsed;
                if (ev.modelUsed) modelUsed = ev.modelUsed;
              } else if (ev.type === 'delta' && ev.text) {
                streamedText += ev.text;
                upsertStreamingMessage(streamedText);
              } else if (ev.type === 'sources') {
                webSources = ev.webSources;
                mapsPlaces = ev.mapsPlaces;
                upsertStreamingMessage(streamedText);
              } else if (ev.type === 'visuals') {
                visualResults = ev.visualResults;
                upsertStreamingMessage(streamedText);
              } else if (ev.type === 'error') {
                setChatError({
                  message: ev.error || 'Failed to generate response.',
                  requiresPaidKey: Boolean(ev.requiresPaidKey),
                });
                setIsGenerating(false);
                return;
              }
            } catch {
              // ignore malformed stream line
            }
          }
        }

        finalAssistantMsg = {
          id: assistantId,
          role: 'assistant',
          content: streamedText || 'No response returned.',
          mode: modeUsed,
          modelUsed,
          createdAt,
          webSources,
          visualResults,
          mapsPlaces,
        };
      } else {
        const data = await resp.json();
        finalAssistantMsg = {
          id: createLocalId('msg'),
          role: 'assistant',
          content: data.text || 'No response returned.',
          mode: (data.modeUsed as WorkspaceMode) || activeMode,
          modelUsed: data.modelUsed,
          createdAt: new Date().toISOString(),
          webSources: data.webSources,
          visualResults: data.visualResults,
          mapsPlaces: data.mapsPlaces,
        };
      }

      const nextConv: Conversation = {
        ...currentConv,
        title: updatedTitle,
        mode: activeMode,
        updatedAt: new Date().toISOString(),
        messages: [...currentConv.messages, userMsg, finalAssistantMsg],
      };

      setConversations((prev) =>
        prev.map((c) => (c.id === currentConv.id ? nextConv : c))
      );

      if (authUser) {
        void saveConversationAndMessageToFirestore(authUser, nextConv, [
          userMsg,
          finalAssistantMsg,
        ]).catch(() => {});
      }
    } catch (err: unknown) {
      setChatError({
        message: err instanceof Error ? err.message : 'Network error communicating with server.',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  if (appStep === 'guide') {
    return (
      <OnboardingGuide
        prefs={prefs}
        onUpdatePrefs={updatePreferences}
        onAcceptTerms={() => setAcceptedTerms(true)}
        onComplete={() => setAppStep(authReady && authUser ? 'workspace' : 'auth')}
      />
    );
  }

  if (appStep === 'auth') {
    return (
      <AuthScreen
        initialTermsAccepted={acceptedTerms}
        onGoogleSignIn={() => handleGoogleSignIn({ showWelcome: true }).then(() => undefined)}
        onBasicGoogleSignIn={handleBasicGoogleSignIn}
        onAppleOAuthSignIn={handleAppleOAuthSignIn}
        onEmailSignIn={handleEmailSignIn}
        onEmailSignUp={handleEmailSignUp}
        onGuestContinue={handleGuestContinue}
        onICloudContinue={handleICloudContinue}
        onReplayGuide={() => setAppStep('guide')}
      />
    );
  }

  if (appStep === 'welcome' && welcomeContext) {
    return (
      <WelcomeAnimationScreen
        welcome={welcomeContext}
        onContinue={() => setAppStep('workspace')}
      />
    );
  }

  const groupedHistory: Record<'Today' | 'Yesterday' | 'Older', Conversation[]> = {
    Today: [],
    Yesterday: [],
    Older: [],
  };
  for (const conv of conversations) {
    groupedHistory[getDateBucket(conv.updatedAt)].push(conv);
  }

  const ActiveModeIcon = MODE_META[activeMode].icon;
  const displayUserName = authUser?.displayName || (isGuestMode ? guestName : guestName);
  const userInitials = displayUserName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const isAppleUser =
    Boolean(iCloudEmail) ||
    Boolean(authUser?.providerData?.some((p) => p.providerId === 'apple.com'));

  const cycleTheme = () => {
    const order: ThemeMode[] = ['neon', 'dark', 'christmas', 'light'];
    const idx = order.indexOf(prefs.theme);
    const next = order[(idx + 1) % order.length];
    updatePreferences({ theme: next });
  };

  return (
    <div className="min-h-screen h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)] overflow-hidden relative">
      {/* Google Maps Platform Demo Key Quota Banner */}
      {gmpQuotaExceeded && (
        <div className="bg-amber-950/90 border-b border-amber-500/30 text-amber-100 px-4 py-2 text-xs md:text-sm text-center sticky top-0 z-50 backdrop-blur-md flex items-center justify-center gap-3">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-300 hover:text-amber-100"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
          <button
            type="button"
            onClick={() => setGmpQuotaExceeded(false)}
            aria-label="Dismiss quota notice"
            className="text-amber-300 hover:text-amber-100 font-semibold"
          >
            ×
          </button>
        </div>
      )}

      {/* Ambient Glow & Christmas Snowfall */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        {prefs.theme === 'christmas' ? (
          <>
            <div className="absolute -top-36 left-1/4 w-96 h-96 rounded-full blur-3xl animate-aurora bg-emerald-500/14" />
            <div className="absolute -bottom-36 right-1/4 w-96 h-96 rounded-full blur-3xl animate-aurora bg-rose-600/14" />
            {[
              { left: '6%', delay: '0s', duration: '11s', size: 'w-1.5 h-1.5' },
              { left: '14%', delay: '2.5s', duration: '13s', size: 'w-1 h-1' },
              { left: '22%', delay: '1.2s', duration: '10s', size: 'w-2 h-2' },
              { left: '31%', delay: '4.1s', duration: '14s', size: 'w-1.5 h-1.5' },
              { left: '42%', delay: '0.7s', duration: '12s', size: 'w-1 h-1' },
              { left: '53%', delay: '3.4s', duration: '11.5s', size: 'w-1.5 h-1.5' },
              { left: '64%', delay: '1.9s', duration: '13.5s', size: 'w-2 h-2' },
              { left: '73%', delay: '5.2s', duration: '10.5s', size: 'w-1 h-1' },
              { left: '84%', delay: '2.1s', duration: '12.5s', size: 'w-1.5 h-1.5' },
              { left: '92%', delay: '3.8s', duration: '11s', size: 'w-1.5 h-1.5' },
            ].map((flake, idx) => (
              <span
                key={idx}
                className={`absolute -top-4 rounded-full bg-white/70 animate-snow ${flake.size}`}
                style={{
                  left: flake.left,
                  animationDelay: flake.delay,
                  animationDuration: flake.duration,
                }}
              />
            ))}
          </>
        ) : prefs.theme !== 'light' ? (
          <>
            <div
              className={`absolute -top-36 left-1/4 w-96 h-96 rounded-full blur-3xl animate-aurora ${
                prefs.theme === 'neon' ? 'bg-cyan-500/12' : 'bg-cyan-500/6'
              }`}
            />
            <div
              className={`absolute -bottom-36 right-1/4 w-96 h-96 rounded-full blur-3xl animate-aurora ${
                prefs.theme === 'neon' ? 'bg-purple-600/14' : 'bg-purple-600/7'
              }`}
            />
          </>
        ) : null}
      </div>

      <div className="flex flex-1 min-h-0 relative z-10">
        {/* Mobile Backdrop for Drawer */}
        {sidebarOpen && (
          <div
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-30 md:hidden"
            aria-hidden="true"
          />
        )}

        {/* Collapsible Sidebar */}
        <aside
          className={`${
            sidebarOpen
              ? 'translate-x-0 w-[276px]'
              : '-translate-x-full md:translate-x-0 md:w-0 md:overflow-hidden md:border-r-0'
          } fixed md:static inset-y-0 left-0 z-40 bg-[var(--bg-surface)]/95 backdrop-blur-xl border-r border-[var(--border-hairline)] flex flex-col justify-between transition-all duration-200 shrink-0`}
        >
          <div className="p-4 space-y-4 flex-1 min-h-0 flex flex-col">
            {/* Brand + Close Sidebar button */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <BrandLogo size="sm" />
                <span className="font-display font-bold text-sm tracking-tight truncate text-[var(--text-primary)]">
                  Kortex
                  <span className={prefs.theme === 'christmas' ? 'text-emerald-500' : 'text-cyan-400'}>
                    Workspace
                  </span>
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                title="Close sidebar"
                aria-label="Close sidebar"
                className="p-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-cyan-400/40 transition-colors shrink-0"
              >
                <PanelLeftClose className="w-4 h-4" />
              </button>
            </div>

            {/* + New Chat CTA */}
            <button
              type="button"
              onClick={() => handleNewChat()}
              className={`w-full py-2.5 px-4 rounded-xl text-sm font-semibold text-white hover:opacity-95 transition-opacity flex items-center justify-center gap-2 whitespace-nowrap ${
                prefs.theme === 'christmas'
                  ? 'bg-gradient-to-r from-emerald-600 via-rose-600 to-amber-500 shadow-[0_0_20px_rgba(34,197,94,0.2)]'
                  : 'bg-gradient-to-r from-cyan-500 to-purple-600 shadow-[0_0_20px_rgba(34,211,238,0.16)]'
              }`}
            >
              <Plus className="w-4 h-4" />
              New Chat
            </button>

            {/* 2x2 Mode Switcher + High Thinking */}
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-1.5">
                {(['chat', 'study', 'search', 'maps'] as WorkspaceMode[]).map((m) => {
                  const Icon = MODE_META[m].icon;
                  const active = activeMode === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setActiveMode(m)}
                      className={`px-2 py-2 rounded-xl text-[11px] font-medium flex items-center gap-1.5 border transition-colors min-w-0 ${
                        active
                          ? 'bg-cyan-500/12 text-cyan-600 dark:text-cyan-300 border-cyan-500/45 font-semibold'
                          : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-hairline)] hover:border-cyan-400/35'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{MODE_META[m].label}</span>
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => setActiveMode('thinking')}
                className={`w-full px-3 py-2 rounded-xl text-xs font-medium flex items-center justify-between border transition-colors ${
                  activeMode === 'thinking'
                    ? 'bg-purple-500/15 text-purple-600 dark:text-purple-300 border-purple-500/45 font-semibold'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-hairline)] hover:border-purple-400/35'
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <BrainCircuit className="w-3.5 h-3.5 text-purple-500 dark:text-purple-400" />
                  High Thinking
                </span>
                <span className="text-[10px] text-[var(--text-muted)]">Deep</span>
              </button>
            </div>

            {/* Chat History grouped by Today, Yesterday, Older */}
            <div className="flex-1 overflow-y-auto space-y-3 pr-1">
              {(['Today', 'Yesterday', 'Older'] as const).map((bucket) => {
                const list = groupedHistory[bucket];
                if (list.length === 0) return null;
                return (
                  <div key={bucket} className="space-y-1">
                    <p className="px-2 text-[11px] font-medium text-[var(--text-muted)]">{bucket}</p>
                    {list.map((conv) => (
                      <div
                        key={conv.id}
                        className={`group flex items-center gap-1 rounded-xl transition-colors ${
                          conv.id === activeConvId
                            ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] font-semibold'
                            : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setActiveConvId(conv.id);
                            setActiveMode(conv.mode);
                            if (window.innerWidth < 768) setSidebarOpen(false);
                          }}
                          className="flex-1 min-w-0 text-left px-3 py-2 text-xs truncate"
                        >
                          {conv.title}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => void handleDeleteConversation(conv.id, e)}
                          title={`Delete "${conv.title}"`}
                          aria-label={`Delete chat ${conv.title}`}
                          className="p-1.5 mr-1 rounded-lg text-[var(--text-muted)] hover:text-rose-500 hover:bg-rose-500/10 opacity-75 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition-all shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Sidebar Bottom Section */}
          <div className="p-4 border-t border-[var(--border-hairline)] space-y-2.5 bg-[var(--bg-surface)]/95">
            <button
              type="button"
              onClick={() => {
                setVipReason(null);
                setShowVipModal(true);
              }}
              className="w-full px-3 py-2.5 rounded-xl border border-amber-500/35 bg-amber-500/12 text-amber-700 dark:text-amber-300 hover:bg-amber-500/20 transition-colors flex items-center justify-between text-xs font-semibold"
            >
              <span className="flex items-center gap-2">
                <Crown className="w-4 h-4 text-amber-500 dark:text-amber-400" />
                {vip.isActive ? vip.planName : 'Upgrade to VIP'}
              </span>
              <span className="text-[11px] font-mono">
                {vip.isActive ? vip.storageLabel : 'Drive'}
              </span>
            </button>

            <div className="flex items-center gap-2.5 px-1 py-1">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cyan-500 to-purple-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                {userInitials || 'KU'}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold truncate text-[var(--text-primary)]">
                  {displayUserName}
                </p>
                <p className="text-[11px] text-[var(--text-muted)] truncate">
                  {authUser
                    ? authUser.email
                    : iCloudEmail
                      ? `${iCloudEmail} · iCloud`
                      : isGuestMode
                        ? 'Guest'
                        : 'Synced Profile'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowSettings(true)}
                className="flex-1 py-2 px-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] hover:border-cyan-400/40 transition-colors text-xs font-medium text-[var(--text-primary)] flex items-center justify-center gap-1.5"
              >
                <Settings className="w-3.5 h-3.5 text-cyan-500 dark:text-cyan-400" />
                Settings
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                title="Sign out or switch account"
                aria-label="Sign out or switch account"
                className="p-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </aside>

        {/* Main Viewport */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0 bg-[var(--bg-canvas)]">
          {/* Header */}
          <header className="h-14 px-4 sm:px-6 border-b border-[var(--border-hairline)] bg-[var(--glass-bg)] backdrop-blur-xl shadow-[0_1px_0_rgba(34,211,238,0.08)] flex items-center justify-between gap-4 shrink-0">
            {/* Left Zone */}
            <div className="flex items-center gap-2.5 shrink-0">
              {!sidebarOpen && (
                <button
                  type="button"
                  onClick={() => setSidebarOpen(true)}
                  aria-label="Open sidebar"
                  className="p-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] hover:border-cyan-400/40 text-[var(--text-secondary)] transition-colors"
                >
                  <PanelLeftOpen className="w-4 h-4" />
                </button>
              )}
              <BrandLogo size="sm" />
              <span className="font-display font-semibold text-sm text-[var(--text-primary)] whitespace-nowrap">
                {MODE_META[activeMode].label}
              </span>
            </div>

            {/* Center Zone: Top Quick Workspace Pills */}
            <nav
              aria-label="Google Workspace quick connect"
              className="hidden lg:flex items-center gap-1.5"
            >
              {WORKSPACE_APPS.filter((a) => a.topBarQuick).map((app) => {
                const isConnected = connectedApps[app.id];
                return (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => void handleWorkspaceAppClick(app.id)}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                      isConnected
                        ? 'border-cyan-500/45 bg-cyan-500/12 text-[var(--text-primary)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] hover:border-purple-400/40 text-[var(--text-secondary)]'
                    }`}
                  >
                    <WorkspaceAppIcon appId={app.id} className="w-3.5 h-3.5" />
                    <span>{app.name}</span>
                  </button>
                );
              })}
            </nav>

            {/* Right Zone: Theme, Connect, Apps Popover */}
            <div className="flex items-center gap-2 shrink-0 relative">
              <button
                type="button"
                onClick={cycleTheme}
                title={`Switch theme (Current: ${
                  prefs.theme === 'christmas'
                    ? 'Christmas Festive'
                    : prefs.theme === 'light'
                      ? 'Light'
                      : prefs.theme === 'neon'
                        ? 'Neon Dark'
                        : 'Pure Dark'
                })`}
                aria-label="Switch theme"
                className="p-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] hover:border-cyan-400/45 text-[var(--accent-cyan)] transition-colors"
              >
                {prefs.theme === 'light' ? (
                  <Sun className="w-4 h-4 text-amber-500" />
                ) : prefs.theme === 'christmas' ? (
                  <TreePine className="w-4 h-4 text-emerald-400" />
                ) : prefs.theme === 'neon' ? (
                  <Sparkles className="w-4 h-4" />
                ) : (
                  <Moon className="w-4 h-4" />
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  void handleGoogleSignIn({ showWelcome: false }).catch((err: unknown) => {
                    showToast(
                      err instanceof Error
                        ? err.message
                        : 'Could not connect Google Workspace.'
                    );
                  });
                }}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold border border-cyan-500/40 bg-cyan-500/12 text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/20 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Zap className="w-3.5 h-3.5" />
                {workspaceToken ? 'Synced' : 'Connect'}
              </button>

              <button
                type="button"
                onClick={() => setShowAppsPopover((v) => !v)}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold border border-[var(--border-hairline)] bg-[var(--bg-elevated)] hover:border-purple-400/45 text-[var(--text-primary)] transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Grid className="w-3.5 h-3.5 text-purple-500 dark:text-purple-400" />
                Apps
              </button>

              {/* Compact 3-column Apps Popover for all 12 Google Workspace apps */}
              {showAppsPopover && (
                <div className="absolute right-0 top-12 w-80 sm:w-96 p-4 rounded-2xl bg-[var(--bg-surface)]/95 backdrop-blur-xl border border-[var(--border-hairline)] shadow-2xl z-50 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[var(--text-primary)]">
                      Google Workspace Apps
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowAppsPopover(false)}
                      className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    >
                      Close
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {WORKSPACE_APPS.map((app) => {
                      const locked = app.vipOnly && !vip.isActive;
                      return (
                        <button
                          key={app.id}
                          type="button"
                          onClick={() => void handleWorkspaceAppClick(app.id)}
                          className="p-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] hover:border-cyan-400/45 transition-colors flex flex-col items-center gap-1.5 text-center relative text-[var(--text-primary)]"
                        >
                          {locked && (
                            <Lock className="w-3 h-3 text-amber-400 absolute top-1.5 right-1.5" />
                          )}
                          <WorkspaceAppIcon appId={app.id} className="w-4 h-4" />
                          <span className="text-[11px] font-medium truncate max-w-full">
                            {app.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </header>

          {/* Main Chat / Welcome Scroll Area */}
          <main className="flex-1 overflow-y-auto px-4 sm:px-8 py-6 bg-[var(--bg-canvas)]">
            <div className="max-w-4xl mx-auto">
              {activeConversation.messages.length === 0 ? (
                /* Clean Centered Welcome Dashboard */
                <div className="space-y-7">
                  <div className="flex justify-end relative">
                    <button
                      type="button"
                      onClick={() => setShowCustomizeHome((v) => !v)}
                      className="px-3 py-1.5 rounded-xl text-xs font-medium border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] hover:border-cyan-400/40 text-[var(--text-primary)] transition-colors inline-flex items-center gap-1.5"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5 text-cyan-500 dark:text-cyan-400" />
                      Customize Home
                    </button>

                    {showCustomizeHome && (
                      <div className="absolute right-0 top-10 w-64 p-4 rounded-2xl bg-[var(--bg-surface)]/95 backdrop-blur-xl border border-[var(--border-hairline)] shadow-2xl z-30 space-y-2.5 text-xs text-[var(--text-primary)]">
                        <p className="font-semibold">Home Sections</p>
                        {(
                          [
                            ['showModeStrip', 'Mode Switcher Row'],
                            ['showWorkspaceRow', 'Workspace Quick Row'],
                            ['showPromptCards', 'Prompt Suggestion Cards'],
                          ] as const
                        ).map(([key, label]) => (
                          <label key={key} className="flex items-center justify-between cursor-pointer">
                            <span>{label}</span>
                            <input
                              type="checkbox"
                              checked={prefs.homeWidgets[key]}
                              onChange={(e) =>
                                updatePreferences({
                                  homeWidgets: {
                                    ...prefs.homeWidgets,
                                    [key]: e.target.checked,
                                  },
                                })
                              }
                              className="accent-sky-500"
                            />
                          </label>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Hero Logo + Title */}
                  <div className="text-center space-y-3 pt-2">
                    <div className="flex justify-center">
                      <BrandLogo size="lg" />
                    </div>
                    <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-balance">
                      Kortex Workspace
                    </h1>
                    <p className="text-sm sm:text-base text-[var(--text-secondary)] max-w-xl mx-auto">
                      {MODE_META[activeMode].subtitle}
                    </p>
                  </div>

                  {/* Mode Switcher Strip + Live Translate / Smart Match */}
                  {prefs.homeWidgets.showModeStrip && (
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      {(['chat', 'study', 'search', 'maps', 'thinking'] as WorkspaceMode[]).map(
                        (m) => {
                          const Icon = MODE_META[m].icon;
                          const isActive = activeMode === m;
                          return (
                            <button
                              key={m}
                              type="button"
                              onClick={() => setActiveMode(m)}
                              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                                isActive
                                  ? 'bg-cyan-500/12 border-cyan-500/45 text-cyan-700 dark:text-cyan-300 shadow-[0_0_16px_rgba(34,211,238,0.12)]'
                                  : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:border-purple-400/35'
                              }`}
                            >
                              <Icon className="w-3.5 h-3.5" />
                              {MODE_META[m].label}
                            </button>
                          );
                        }
                      )}
                      <button
                        type="button"
                        onClick={() => setShowLiveTranslate(true)}
                        className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] hover:border-cyan-400/40 text-[var(--text-primary)] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                      >
                        <Languages className="w-3.5 h-3.5 text-cyan-500 dark:text-cyan-400" />
                        Live Translate
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowSmartMatch(true)}
                        className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] hover:border-purple-400/40 text-[var(--text-primary)] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-purple-500 dark:text-purple-400" />
                        Smart Match
                      </button>
                    </div>
                  )}

                  {/* Quick Workspace Row (including Drive 🔒) */}
                  {prefs.homeWidgets.showWorkspaceRow && (
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      {(
                        ['gmail', 'docs', 'sheets', 'forms', 'drive', 'calendar'] as WorkspaceAppId[]
                      ).map((id) => {
                        const meta = WORKSPACE_APPS.find((a) => a.id === id)!;
                        const locked = meta.vipOnly && !vip.isActive;
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={() => void handleWorkspaceAppClick(id)}
                            className="px-3 py-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] hover:border-cyan-400/40 text-[var(--text-primary)] transition-colors text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                          >
                            <WorkspaceAppIcon appId={id} className="w-3.5 h-3.5" />
                            <span>{meta.name}</span>
                            {locked && <Lock className="w-3 h-3 text-amber-500 dark:text-amber-400" />}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* 4 Focused Smart Prompt Suggestion Cards */}
                  {prefs.homeWidgets.showPromptCards && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          void sendPrompt('Check my recent Gmail messages and look up key contacts.')
                        }
                        className="text-left p-5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 hover:border-cyan-400/45 hover:bg-[var(--bg-elevated)]/90 transition-colors space-y-1.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-display text-sm font-bold">
                            Check Gmail & Contacts
                          </span>
                          <WorkspaceAppIcon appId="gmail" className="w-4 h-4" />
                        </div>
                        <p className="text-xs text-[var(--text-muted)]">
                          Summarize unread emails or look up teammates
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setActiveMode('chat');
                          void sendPrompt(
                            'Create a clean quarterly budget table in Markdown with categories, target, and variance columns.'
                          );
                        }}
                        className="text-left p-5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 hover:border-emerald-400/45 hover:bg-[var(--bg-elevated)]/90 transition-colors space-y-1.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-display text-sm font-bold">Analyze a Sheet</span>
                          <WorkspaceAppIcon appId="sheets" className="w-4 h-4" />
                        </div>
                        <p className="text-xs text-[var(--text-muted)]">
                          Inspect Google Sheets in a sortable table
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setActiveMode('study');
                          void sendPrompt(
                            'Explain Quantum Entanglement simply and create 4 Study Flashcards.'
                          );
                        }}
                        className="text-left p-5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 hover:border-purple-400/45 hover:bg-[var(--bg-elevated)]/90 transition-colors space-y-1.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-display text-sm font-bold">
                            Study with Flashcards
                          </span>
                          <Sparkles className="w-4 h-4 text-purple-500 dark:text-purple-400" />
                        </div>
                        <p className="text-xs text-[var(--text-muted)]">
                          Clear summary & interactive flip cards
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setActiveMode('search');
                          void sendPrompt(
                            'Search the latest AI & renewable energy breakthroughs with visual sources.'
                          );
                        }}
                        className="text-left p-5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 hover:border-cyan-400/45 hover:bg-[var(--bg-elevated)]/90 transition-colors space-y-1.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-display text-sm font-bold">
                            Search Web or Maps
                          </span>
                          <MapPin className="w-4 h-4 text-emerald-500" />
                        </div>
                        <p className="text-xs text-[var(--text-muted)]">
                          Live Google Search visuals or nearby Google Maps places
                        </p>
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                /* Active Conversation Message Stream */
                <div className="space-y-5 pb-6">
                  {activeConversation.messages.map((msg, msgIdx) => {
                    const MsgModeIcon = MODE_META[msg.mode]?.icon || ActiveModeIcon;
                    let retryPrompt: string | null = null;
                    if (msg.role === 'assistant') {
                      for (let i = msgIdx - 1; i >= 0; i--) {
                        if (activeConversation.messages[i].role === 'user') {
                          retryPrompt = activeConversation.messages[i].content;
                          break;
                        }
                      }
                    }
                    const isCopied = copiedMsgId === msg.id;
                    const isSpeaking = speakingMsgId === msg.id;

                    return (
                      <div
                        key={msg.id}
                        className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`rounded-2xl p-4 sm:p-5 max-w-[92%] sm:max-w-[85%] ${
                            msg.role === 'user'
                              ? 'bg-gradient-to-br from-cyan-500 to-purple-600 text-white shadow-[0_4px_24px_rgba(34,211,238,0.16)]'
                              : 'bg-[var(--bg-surface)]/95 border border-[var(--border-hairline)] shadow-lg w-full'
                          }`}
                        >
                          {msg.role === 'user' ? (
                            <div className="space-y-1.5">
                              <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                              {msg.attachedLabels && msg.attachedLabels.length > 0 && (
                                <p className="text-[11px] text-white/80">
                                  Attached: {msg.attachedLabels.join(' · ')}
                                </p>
                              )}
                            </div>
                          ) : (
                            <div className="space-y-3">
                              {/* Answer Top Bar: Mode, Time, Copy, Listen, Retry */}
                              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[var(--border-hairline)] text-[11px] text-[var(--text-muted)]">
                                <div className="flex items-center gap-2.5">
                                  <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--text-secondary)]">
                                    <MsgModeIcon className="w-3.5 h-3.5 text-sky-500" />
                                    {MODE_META[msg.mode]?.label || 'Kortex'}
                                  </span>
                                  <span
                                    className="inline-flex items-center gap-1 tabular-nums text-[var(--text-muted)]"
                                    title={new Date(msg.createdAt).toLocaleString()}
                                  >
                                    <Clock className="w-3 h-3" />
                                    {new Date(msg.createdAt).toLocaleTimeString([], {
                                      hour: '2-digit',
                                      minute: '2-digit',
                                    })}
                                  </span>
                                </div>

                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => void handleCopyMessage(msg.id, msg.content)}
                                    title="Copy answer"
                                    aria-label="Copy answer"
                                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] hover:border-sky-500/40 transition-colors font-medium"
                                  >
                                    {isCopied ? (
                                      <>
                                        <Check className="w-3 h-3 text-emerald-500" />
                                        <span className="text-emerald-600 dark:text-emerald-400">
                                          Copied
                                        </span>
                                      </>
                                    ) : (
                                      <>
                                        <Copy className="w-3 h-3" />
                                        <span>Copy</span>
                                      </>
                                    )}
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleListenMessage(msg.id, msg.content)}
                                    title={isSpeaking ? 'Stop listening' : 'Listen to answer'}
                                    aria-label={isSpeaking ? 'Stop listening' : 'Listen to answer'}
                                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border transition-colors font-medium ${
                                      isSpeaking
                                        ? 'border-sky-500/50 bg-sky-500/12 text-sky-600 dark:text-sky-300'
                                        : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] hover:border-sky-500/40'
                                    }`}
                                  >
                                    {isSpeaking ? (
                                      <>
                                        <Square className="w-3 h-3 fill-current" />
                                        <span>Stop</span>
                                      </>
                                    ) : (
                                      <>
                                        <Volume2 className="w-3 h-3" />
                                        <span>Listen</span>
                                      </>
                                    )}
                                  </button>

                                  {retryPrompt && (
                                    <button
                                      type="button"
                                      disabled={isGenerating}
                                      onClick={() => void sendPrompt(retryPrompt!)}
                                      title="Retry answer"
                                      aria-label="Retry answer"
                                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] hover:border-sky-500/40 transition-colors font-medium disabled:opacity-45"
                                    >
                                      <RotateCcw className="w-3 h-3" />
                                      <span>Retry</span>
                                    </button>
                                  )}
                                </div>
                              </div>

                              <RichMessageContent message={msg} userLocation={userLocation} />
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {isGenerating && (
                    <div className="flex items-center gap-3 p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] max-w-md">
                      <Loader2 className="w-4 h-4 animate-spin text-sky-500 shrink-0" />
                      <span className="text-xs font-medium text-[var(--text-secondary)]">
                        {activeMode === 'thinking'
                          ? 'Thinking deeply through your problem...'
                          : activeMode === 'search'
                            ? 'Searching live web & visual cards...'
                            : activeMode === 'maps'
                              ? 'Querying Google Maps & Places...'
                              : 'Generating Kortex response...'}
                      </span>
                    </div>
                  )}

                  {chatError && (
                    <div className="p-4 rounded-2xl border border-rose-500/30 bg-rose-500/10 text-xs text-rose-700 dark:text-rose-300 space-y-2.5">
                      <p className="font-semibold leading-relaxed">{chatError.message}</p>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const lastUser = [...activeConversation.messages]
                              .reverse()
                              .find((m) => m.role === 'user');
                            if (lastUser) {
                              void sendPrompt(lastUser.content, true);
                            }
                          }}
                          className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-cyan-500 to-purple-600 text-white font-semibold hover:opacity-95 transition-opacity"
                        >
                          Retry
                        </button>
                        {chatError.requiresPaidKey && activeMode === 'thinking' && (
                          <button
                            type="button"
                            onClick={() => {
                              const lastUser = [...activeConversation.messages]
                                .reverse()
                                .find((m) => m.role === 'user');
                              if (lastUser) {
                                void sendPrompt(lastUser.content, true);
                              }
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-cyan-500/40 text-cyan-700 dark:text-cyan-300 font-semibold transition-colors"
                          >
                            Use Gemini 4 Hydrogen
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  <div ref={messagesEndRef} />
                </div>
              )}
            </div>
          </main>

          {/* Bottom Smart Input Bar */}
          <footer className="px-4 sm:px-8 pb-4 pt-3 shrink-0 bg-[var(--glass-bg)] backdrop-blur-xl border-t border-[var(--border-hairline)]">
            <div className="max-w-4xl mx-auto relative">
              {/* Attached files / context chips */}
              {(attachments.length > 0 || workspaceContextLabel) && (
                <div className="flex flex-wrap items-center gap-2 mb-2 px-1">
                  {workspaceContextLabel && (
                    <span className="inline-flex items-center gap-1.5 text-xs text-sky-700 dark:text-sky-300 bg-sky-500/10 border border-sky-500/30 px-2.5 py-1 rounded-lg">
                      <span>{workspaceContextLabel}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setAttachedWorkspaceContext('');
                          setWorkspaceContextLabel(null);
                        }}
                        aria-label="Remove Workspace context"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  )}
                  {attachments.map((att) => (
                    <span
                      key={att.id}
                      className="inline-flex items-center gap-1.5 text-xs bg-[var(--bg-surface)] border border-[var(--border-hairline)] px-2.5 py-1 rounded-lg"
                    >
                      <Paperclip className="w-3 h-3 text-sky-500" />
                      <span className="truncate max-w-[140px]">{att.name}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setAttachments((prev) => prev.filter((a) => a.id !== att.id))
                        }
                        aria-label={`Remove ${att.name}`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {/* + Attachment Menu */}
              {showPlusMenu && (
                <div className="absolute left-0 bottom-16 w-64 p-2 rounded-2xl bg-[var(--bg-surface)]/95 backdrop-blur-xl border border-[var(--border-hairline)] shadow-2xl z-40 space-y-1 text-[var(--text-primary)]">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full text-left px-3 py-2 rounded-xl text-xs font-medium hover:bg-[var(--bg-elevated)] flex items-center gap-2"
                  >
                    <Paperclip className="w-3.5 h-3.5 text-cyan-500 dark:text-cyan-400" />
                    Upload file or image
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowPlusMenu(false);
                      void handleWorkspaceAppClick('drive');
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl text-xs font-medium hover:bg-[var(--bg-elevated)] flex items-center justify-between"
                  >
                    <span className="flex items-center gap-2">
                      <WorkspaceAppIcon appId="drive" className="w-3.5 h-3.5" />
                      Attach from Google Drive
                    </span>
                    {!vip.isActive && <Lock className="w-3 h-3 text-amber-500 dark:text-amber-400" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowPlusMenu(false);
                      setShowLiveTranslate(true);
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl text-xs font-medium hover:bg-[var(--bg-elevated)] flex items-center gap-2"
                  >
                    <Languages className="w-3.5 h-3.5 text-purple-500 dark:text-purple-400" />
                    Live Speech Translation
                  </button>
                </div>
              )}

              {/* @ Mention Trigger Menu */}
              {showMentionMenu && (
                <div className="absolute left-10 bottom-16 w-64 max-h-64 overflow-y-auto p-2 rounded-2xl bg-[var(--bg-surface)]/95 backdrop-blur-xl border border-[var(--border-hairline)] shadow-2xl z-40 space-y-1 text-[var(--text-primary)]">
                  <p className="px-2 py-1 text-[11px] font-semibold text-[var(--text-muted)]">
                    Mention Google Workspace
                  </p>
                  {WORKSPACE_APPS.map((app) => {
                    const locked = app.vipOnly && !vip.isActive;
                    return (
                      <button
                        key={app.id}
                        type="button"
                        onClick={() => {
                          setShowMentionMenu(false);
                          if (locked) {
                            setVipReason('Google Drive integration requires a paid Kortex VIP plan.');
                            setShowVipModal(true);
                            return;
                          }
                          setPromptInput((prev) =>
                            prev.endsWith('@')
                              ? `${prev}${app.name} `
                              : `${prev}${prev ? ' ' : ''}${app.mentionTag} `
                          );
                          textareaRef.current?.focus();
                        }}
                        className="w-full text-left px-2.5 py-1.5 rounded-xl text-xs hover:bg-[var(--bg-elevated)] flex items-center justify-between"
                      >
                        <span className="flex items-center gap-2">
                          <WorkspaceAppIcon appId={app.id} className="w-3.5 h-3.5" />
                          <span className="font-medium">{app.mentionTag}</span>
                        </span>
                        {locked && <Lock className="w-3 h-3 text-amber-500 dark:text-amber-400" />}
                      </button>
                    );
                  })}
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                multiple
                className="hidden"
                onChange={handleFileChange}
              />

              {/* Main Smart Input Pill Box */}
              <div className="flex items-end gap-2 px-3 py-2.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-[0_0_24px_rgba(168,85,247,0.08)] focus-within:ring-2 focus-within:ring-cyan-400/30 focus-within:border-cyan-400/60 transition-all">
                <button
                  type="button"
                  onClick={() => {
                    setShowPlusMenu((v) => !v);
                    setShowMentionMenu(false);
                  }}
                  title="Attach file or Drive"
                  aria-label="Attach file or Drive"
                  className="p-2 rounded-xl hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] transition-colors shrink-0"
                >
                  <Plus className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowMentionMenu((v) => !v);
                    setShowPlusMenu(false);
                  }}
                  title="Mention Workspace app"
                  aria-label="Mention Workspace app"
                  className="p-2 rounded-xl hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] transition-colors shrink-0"
                >
                  <AtSign className="w-4 h-4" />
                </button>

                <textarea
                  ref={textareaRef}
                  rows={1}
                  value={promptInput}
                  onChange={(e) => {
                    const val = e.target.value;
                    setPromptInput(val);
                    if (val.endsWith('@')) {
                      setShowMentionMenu(true);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      void sendPrompt();
                    }
                  }}
                  placeholder="Ask anything, study a topic, or type @ to mention Gmail, Sheets, Forms..."
                  className="flex-1 bg-transparent resize-none py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none max-h-36"
                />

                <button
                  type="button"
                  onClick={handleVoiceToggle}
                  title={isListeningVoice ? 'Stop voice input' : 'Voice input'}
                  aria-label={isListeningVoice ? 'Stop voice input' : 'Voice input'}
                  className={`p-2 rounded-xl transition-colors shrink-0 ${
                    isListeningVoice
                      ? 'bg-rose-500/15 text-rose-500 dark:text-rose-400'
                      : 'hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                  }`}
                >
                  {isListeningVoice ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>

                <button
                  type="button"
                  disabled={!promptInput.trim() || isGenerating}
                  onClick={() => void sendPrompt()}
                  aria-label="Send message"
                  className="p-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-purple-600 text-white disabled:opacity-45 hover:opacity-95 transition-opacity shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </div>
          </footer>
        </div>
      </div>

      {/* Quick Workspace Compose Drawer/Modal (triggers Confirmation Modal before executing) */}
      {quickComposeApp && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-3xl p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <WorkspaceAppIcon appId={quickComposeApp} className="w-4 h-4" />
                <h3 className="font-display text-base font-bold capitalize">
                  Quick {quickComposeApp} Action
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setQuickComposeApp(null)}
                className="text-xs text-[var(--text-muted)]"
              >
                Close
              </button>
            </div>

            {quickComposeApp === 'gmail' && (
              <div className="space-y-3">
                <input
                  type="email"
                  value={composeField1}
                  onChange={(e) => setComposeField1(e.target.value)}
                  placeholder="Recipient email"
                  className="w-full px-3.5 py-2 text-sm rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)]"
                />
                <input
                  type="text"
                  value={composeField2}
                  onChange={(e) => setComposeField2(e.target.value)}
                  placeholder="Subject"
                  className="w-full px-3.5 py-2 text-sm rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)]"
                />
                <textarea
                  rows={3}
                  value={composeField3}
                  onChange={(e) => setComposeField3(e.target.value)}
                  placeholder="Email message body..."
                  className="w-full px-3.5 py-2 text-sm rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)]"
                />
              </div>
            )}

            {(quickComposeApp === 'docs' ||
              quickComposeApp === 'forms' ||
              quickComposeApp === 'tasks' ||
              quickComposeApp === 'calendar') && (
              <div className="space-y-3">
                <input
                  type="text"
                  value={composeField1}
                  onChange={(e) => setComposeField1(e.target.value)}
                  placeholder={
                    quickComposeApp === 'calendar'
                      ? 'Event title'
                      : `New ${quickComposeApp} title`
                  }
                  className="w-full px-3.5 py-2 text-sm rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)]"
                />
                {(quickComposeApp === 'tasks' || quickComposeApp === 'calendar') && (
                  <input
                    type={quickComposeApp === 'calendar' ? 'datetime-local' : 'text'}
                    value={composeField2}
                    onChange={(e) => setComposeField2(e.target.value)}
                    placeholder="Optional notes"
                    className="w-full px-3.5 py-2 text-sm rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)]"
                  />
                )}
              </div>
            )}

            {quickComposeApp === 'meet' && (
              <p className="text-xs text-[var(--text-secondary)]">
                Create an instant Google Meet conference space linked to your account.
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setQuickComposeApp(null)}
                className="px-3.5 py-2 rounded-xl text-xs font-medium border border-[var(--border-hairline)]"
              >
                Skip (Use Read Context)
              </button>
              <button
                type="button"
                onClick={triggerConfirmedWorkspaceWrite}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-sky-500 to-violet-600"
              >
                Review & Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <VipPlansModal
        isOpen={showVipModal}
        initialReason={vipReason}
        currentVip={vip}
        onClose={() => {
          setShowVipModal(false);
          setVipReason(null);
        }}
        onActivateVip={handleActivateVip}
      />

      <SettingsModal
        isOpen={showSettings}
        prefs={prefs}
        vip={vip}
        onUpdatePrefs={updatePreferences}
        onReplayGuide={() => setAppStep('guide')}
        onClearHistory={() => void handleClearHistory()}
        onOpenVip={() => setShowVipModal(true)}
        onClose={() => setShowSettings(false)}
      />

      <LiveTranslateModal
        isOpen={showLiveTranslate}
        onClose={() => setShowLiveTranslate(false)}
      />

      <SmartMatchModal
        isOpen={showSmartMatch}
        isAppleUser={isAppleUser}
        conversations={conversations}
        workspaceNotes={workspaceNotes}
        onSelectConversation={(convId) => setActiveConvId(convId)}
        onClose={() => setShowSmartMatch(false)}
      />

      <WorkspaceActionModal
        action={pendingAction}
        onCancel={() => setPendingAction(null)}
        onCompleted={(summary) => {
          setPendingAction(null);
          showToast(summary);
        }}
      />

      {/* Toast */}
      {toastMsg && (
        <div className="fixed bottom-24 right-6 z-50 px-4 py-2.5 rounded-xl bg-[var(--bg-surface)]/95 border border-cyan-500/35 text-[var(--text-primary)] text-xs font-medium shadow-[0_10px_30px_rgba(0,0,0,0.35)] backdrop-blur-xl">
          {toastMsg}
        </div>
      )}
    </div>
  );
}
