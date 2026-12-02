import {
  Activity, ArrowLeft, ArrowRight, BadgeCheck, Banknote, ChartColumn, Building2, CalendarCheck, CalendarClock, CalendarPlus,
  Car, Check, ChevronDown, CircleCheck, ClipboardCheck, Clock, CreditCard, Download, Droplets, ExternalLink, FileBadge,
  FileCheck2, Gauge, Globe, Headphones, Inbox, Layers, LayoutDashboard, LayoutGrid, ListChecks, LoaderCircle, LogOut, Mail,
  Map, MapPin, Menu, MessageCircle, MessageSquare, Phone, Plus, Receipt, RefreshCw, Search, Send, Settings, Shield,
  ShieldCheck, SlidersHorizontal, Star, Tag, Timer, Trash2, TrendingUp, User, Users, Wallet, Wrench, X, CalendarDays,
  type LucideIcon,
} from "lucide-react";
import type { CSSProperties } from "react";

const ICONS = {
  activity: Activity, "arrow-left": ArrowLeft, "arrow-right": ArrowRight, "badge-check": BadgeCheck, banknote: Banknote,
  "bar-chart-3": ChartColumn, "building-2": Building2, "calendar-check": CalendarCheck, "calendar-clock": CalendarClock,
  "calendar-plus": CalendarPlus, "calendar-days": CalendarDays, car: Car, check: Check, "chevron-down": ChevronDown,
  "check-circle-2": CircleCheck, "clipboard-check": ClipboardCheck, clock: Clock, "credit-card": CreditCard, download: Download,
  droplets: Droplets, "external-link": ExternalLink, "file-badge": FileBadge, "file-check-2": FileCheck2, gauge: Gauge,
  globe: Globe, headphones: Headphones, inbox: Inbox, layers: Layers, "layout-dashboard": LayoutDashboard,
  "layout-grid": LayoutGrid, "list-checks": ListChecks, loader: LoaderCircle, "log-out": LogOut, mail: Mail, map: Map,
  "map-pin": MapPin, menu: Menu, "message-circle": MessageCircle, "message-square": MessageSquare, phone: Phone, plus: Plus,
  receipt: Receipt, refresh: RefreshCw, search: Search, send: Send, settings: Settings, shield: Shield,
  "shield-check": ShieldCheck, "sliders-horizontal": SlidersHorizontal, star: Star, tag: Tag, timer: Timer, trash: Trash2,
  "trending-up": TrendingUp, user: User, users: Users, wallet: Wallet, wrench: Wrench, x: X,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof ICONS;

export function Icon({ name, size, style, className }: { name: IconName; size?: number; style?: CSSProperties; className?: string }) {
  const C = ICONS[name];
  return <C aria-hidden="true" className={className} style={size ? { width: size, height: size, ...style } : style} />;
}
