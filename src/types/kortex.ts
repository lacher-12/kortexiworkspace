export type ThemeMode = 'light' | 'dark' | 'neon' | 'christmas';
export type AppStep = 'guide' | 'auth' | 'welcome' | 'workspace';
export type WorkspaceMode = 'chat' | 'study' | 'search' | 'maps' | 'thinking';
export type VipCategory = 'personal' | 'school' | 'office';
export type BillingCycle = 'monthly' | 'yearly';

export interface WelcomeContext {
  provider: 'google' | 'apple';
  userName: string;
  email: string;
  photoUrl?: string;
}

export type WorkspaceAppId =
  | 'gmail'
  | 'docs'
  | 'sheets'
  | 'forms'
  | 'contacts'
  | 'drive'
  | 'calendar'
  | 'slides'
  | 'tasks'
  | 'chat'
  | 'keep'
  | 'meet';

export interface WorkspaceAppMeta {
  id: WorkspaceAppId;
  name: string;
  shortDesc: string;
  mentionTag: string;
  vipOnly?: boolean;
  topBarQuick?: boolean;
  enterpriseNote?: string;
}

export interface SearchVisualResult {
  title: string;
  uri: string;
  domain: string;
  imageUrl: string | null;
  description: string | null;
}

export interface MapsPlaceCitation {
  title: string;
  uri: string;
  placeId?: string;
  reviewSnippets: string[];
}

export interface AttachmentItem {
  id: string;
  name: string;
  mimeType: string;
  sizeLabel: string;
  dataBase64?: string;
  textContent?: string;
  sourceApp?: WorkspaceAppId;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  mode: WorkspaceMode;
  modelUsed?: string;
  createdAt: string;
  webSources?: Array<{ title: string; uri: string }>;
  visualResults?: SearchVisualResult[];
  mapsPlaces?: MapsPlaceCitation[];
  attachedLabels?: string[];
}

export interface Conversation {
  id: string;
  title: string;
  mode: WorkspaceMode;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessage[];
}

export interface VipEntitlement {
  isActive: boolean;
  category: 'none' | VipCategory;
  planName: string;
  storageLabel: string;
  storageGb: number;
  billingCycle: BillingCycle;
  cardLast4?: string;
}

export interface VipPlanTier {
  id: string;
  category: VipCategory;
  name: string;
  audience: string;
  storageLabel: string;
  storageGb: number;
  monthlyPrice: number;
  yearlyPrice: number;
  badge?: string;
  highlights: string[];
}

export interface PendingWorkspaceAction {
  id: string;
  appId: WorkspaceAppId;
  title: string;
  description: string;
  payloadSummary: string[];
  execute: () => Promise<string>;
}

export interface HomeWidgetsConfig {
  showModeStrip: boolean;
  showWorkspaceRow: boolean;
  showPromptCards: boolean;
}

export interface UserPreferences {
  theme: ThemeMode;
  tvModeEnabled: boolean;
  enterpriseChatEnabled: boolean;
  locationEnabled: boolean;
  iCloudSyncEnabled: boolean;
  homeWidgets: HomeWidgetsConfig;
}
