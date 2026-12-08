import React from 'react'
import { isAssetRef } from '@utils/assetRef'
import { useAssetStore } from '@store/assetStore'
import {
  Activity,
  AlertTriangle,
  AlignLeft,
  Anchor,
  Archive,
  ArrowDown,
  ArrowDownToLine,
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUpFromLine,
  ArrowUp,
  AtSign,
  Award,
  BadgeCheck,
  Banknote,
  BarChart3,
  Battery,
  Bike,
  Bot,
  Book,
  BookOpen,
  Bookmark,
  Box,
  Briefcase,
  BriefcaseBusiness,
  Building2,
  Bus,
  Calculator,
  Calendar,
  Camera,
  Car,
  ChartLine,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronsDown,
  ChevronsUp,
  Circle,
  CircleHelp,
  Clipboard,
  ClipboardCheck,
  ClipboardList,
  CloudUpload,
  Code2,
  Cog,
  Compass,
  Contact,
  Code,
  Copy,
  CreditCard,
  Database,
  Download,
  Droplet,
  ExternalLink,
  Facebook,
  Cuboid,
  Eye,
  EyeOff,
  Feather,
  File,
  FileArchive,
  FileAudio,
  FileCheck,
  FileCode,
  FileCode2,
  FileDown,
  FileImage,
  FileKey,
  FileLock,
  FilePlus,
  FileSearch,
  FileSpreadsheet,
  FileText,
  FileX,
  Filter,
  Flag,
  Folder,
  FolderOpen,
  Footprints,
  Gem,
  Github,
  Gift,
  Globe,
  Grid3X3,
  GripHorizontal,
  Handshake,
  Heading,
  Heart,
  History,
  Home,
  Image,
  Info,
  Inbox,
  Key,
  Landmark,
  Layers,
  LayoutGrid,
  Leaf,
  LoaderCircle,
  Link,
  List,
  ListChecks,
  Lock,
  LogIn,
  LogOut,
  Menu,
  Map,
  MapPin,
  Mail,
  MessageCircle,
  Monitor,
  MoreHorizontal,
  Minus,
  Newspaper,
  Palette,
  Paperclip,
  PenTool,
  Pilcrow,
  Phone,
  PhoneCall,
  Plane,
  Play,
  Plus,
  Quote,
  Rocket,
  Redo2,
  RotateCcw,
  RotateCw,
  Search,
  Server,
  Send,
  Settings,
  Shield,
  ShoppingCart,
  Ship,
  SlidersHorizontal,
  Smartphone,
  Square,
  SquareArrowOutUpRight,
  Star,
  StarHalf,
  SwatchBook,
  Tag,
  Target,
  Trash2,
  TrainFront,
  Truck,
  Undo2,
  Upload,
  User,
  Users,
  Video,
  WandSparkles,
  Instagram,
  Linkedin,
  Twitter,
  Youtube,
  Wrench,
  X,
  XCircle,
  Zap,
  type LucideProps,
} from 'lucide-react'

export type NbIconRef = string

type Props = Omit<LucideProps, 'ref'> & {
  icon?: NbIconRef
  title?: string
}

const LUCIDE: Record<string, React.ComponentType<LucideProps>> = {
  activity: Activity,
  alert: AlertTriangle,
  'align-left': AlignLeft,
  anchor: Anchor,
  archive: Archive,
  'arrow-down': ArrowDown,
  'arrow-down-to-line': ArrowDownToLine,
  'arrow-left': ArrowLeft,
  'arrow-left-right': ArrowLeftRight,
  'arrow-right': ArrowRight,
  'arrow-up': ArrowUp,
  'arrow-up-from-line': ArrowUpFromLine,
  'at-sign': AtSign,
  award: Award,
  'badge-check': BadgeCheck,
  banknote: Banknote,
  'bar-chart-3': BarChart3,
  battery: Battery,
  bot: Bot,
  bike: Bike,
  book: Book,
  'book-open': BookOpen,
  bookmark: Bookmark,
  box: Box,
  briefcase: Briefcase,
  'briefcase-business': BriefcaseBusiness,
  'building-2': Building2,
  bus: Bus,
  calculator: Calculator,
  calendar: Calendar,
  car: Car,
  check: Check,
  'check-circle-2': CheckCircle2,
  'chevron-down': ChevronDown,
  'chevron-left': ChevronLeft,
  'chevron-right': ChevronRight,
  'chevron-up': ChevronUp,
  'chevrons-down': ChevronsDown,
  'chevrons-up': ChevronsUp,
  circle: Circle,
  'circle-help': CircleHelp,
  'cloud-upload': CloudUpload,
  clipboard: Clipboard,
  'clipboard-check': ClipboardCheck,
  code: Code,
  'code-2': Code2,
  cog: Cog,
  compass: Compass,
  contact: Contact,
  copy: Copy,
  'credit-card': CreditCard,
  cubes: Cuboid,
  database: Database,
  droplet: Droplet,
  'external-link': ExternalLink,
  facebook: Facebook,
  image: Image,
  eye: Eye,
  'eye-off': EyeOff,
  feather: Feather,
  file: File,
  'file-archive': FileArchive,
  'file-audio': FileAudio,
  'file-check': FileCheck,
  'file-code': FileCode,
  'file-code-2': FileCode2,
  'file-down': FileDown,
  'file-image': FileImage,
  'file-key': FileKey,
  'file-lock': FileLock,
  'file-plus': FilePlus,
  'file-search': FileSearch,
  'file-spreadsheet': FileSpreadsheet,
  filter: Filter,
  'file-x': FileX,
  flag: Flag,
  folder: Folder,
  'folder-open': FolderOpen,
  footprints: Footprints,
  gem: Gem,
  github: Github,
  gift: Gift,
  globe: Globe,
  grid: Grid3X3,
  'grip-horizontal': GripHorizontal,
  handshake: Handshake,
  heart: Heart,
  home: Home,
  info: Info,
  inbox: Inbox,
  key: Key,
  landmark: Landmark,
  layers: Layers,
  'layout-grid': LayoutGrid,
  leaf: Leaf,
  loader: LoaderCircle,
  link: Link,
  list: List,
  'list-checks': ListChecks,
  lock: Lock,
  login: LogIn,
  logout: LogOut,
  'sliders-horizontal': SlidersHorizontal,
  menu: Menu,
  map: Map,
  'map-pin': MapPin,
  mail: Mail,
  'message-circle': MessageCircle,
  pen: PenTool,
  phone: Phone,
  'phone-call': PhoneCall,
  plane: Plane,
  minus: Minus,
  newspaper: Newspaper,
  plus: Plus,
  quote: Quote,
  rocket: Rocket,
  'star-half': StarHalf,
  search: Search,
  camera: Camera,
  'chart-line': ChartLine,
  'clipboard-list': ClipboardList,
  download: Download,
  'file-text': FileText,
  heading: Heading,
  history: History,
  monitor: Monitor,
  'more-horizontal': MoreHorizontal,
  palette: Palette,
  paperclip: Paperclip,
  pilcrow: Pilcrow,
  play: Play,
  redo: Redo2,
  'rotate-ccw': RotateCcw,
  'rotate-cw': RotateCw,
  server: Server,
  send: Send,
  settings: Settings,
  shield: Shield,
  'shopping-cart': ShoppingCart,
  ship: Ship,
  smartphone: Smartphone,
  square: Square,
  'square-arrow-out-up-right': SquareArrowOutUpRight,
  star: Star,
  'swatch-book': SwatchBook,
  tag: Tag,
  target: Target,
  trash: Trash2,
  'train-front': TrainFront,
  truck: Truck,
  upload: Upload,
  undo: Undo2,
  user: User,
  users: Users,
  video: Video,
  wand: WandSparkles,
  instagram: Instagram,
  linkedin: Linkedin,
  twitter: Twitter,
  youtube: Youtube,
  wrench: Wrench,
  x: X,
  'x-circle': XCircle,
  zap: Zap,
}

export const LUCIDE_ICON_NAMES: readonly string[] = Object.freeze(Object.keys(LUCIDE).sort((a, b) => a.localeCompare(b)))

const FA_TO_LUCIDE: Record<string, string> = {
  // UI
  'fa-times': 'x',
  'fa-xmark': 'x',
  'fa-times-circle': 'x-circle',
  'fa-check': 'check',
  'fa-search': 'search',
  'fa-magnifying-glass': 'search',
  'fa-chevron-down': 'chevron-down',
  'fa-caret-down': 'chevron-down',
  'fa-chevron-up': 'chevron-up',
  'fa-chevron-left': 'chevron-left',
  'fa-chevron-right': 'chevron-right',
  'fa-angle-double-down': 'chevrons-down',
  'fa-angle-double-up': 'chevrons-up',
  'fa-bars': 'menu',
  'fa-filter': 'filter',
  'fa-gear': 'settings',
  'fa-plus': 'plus',
  'fa-minus': 'minus',
  'fa-trash': 'trash',
  'fa-arrow-left': 'arrow-left',
  'fa-arrow-right': 'arrow-right',
  'fa-arrow-up': 'arrow-up',
  'fa-arrow-down': 'arrow-down',
  'fa-arrows-alt-h': 'arrow-left-right',

  // Landing/Admin
  'fa-star': 'star',
  'fa-star-half': 'star-half',
  'fa-star-half-alt': 'star-half',
  'fa-feather': 'feather',
  'fa-server': 'server',
  'fa-bolt': 'zap',
  'fa-rocket': 'rocket',
  'fa-calculator': 'calculator',
  'fa-icons': 'grid',
  'fa-globe': 'globe',
  'fa-users': 'users',
  'fa-people-group': 'users',
  'fa-briefcase': 'briefcase',
  'fa-newspaper': 'newspaper',
  'fa-leaf': 'leaf',
  'fa-gem': 'gem',
  'fa-file-arrow-down': 'file-down',
  'fa-layer-group': 'layers',
  'fa-th-large': 'layout-grid',
  'fa-border-all': 'layout-grid',
  'fa-cube': 'cubes',
  'fa-cubes': 'cubes',
  'fa-pen-ruler': 'pen',
  'fa-pen-nib': 'pen',
  'fa-spinner': 'loader',
  'fa-exclamation-triangle': 'alert',
  'fa-inbox': 'inbox',
  'fa-bullseye': 'target',
  'fa-paper-plane': 'send',
  'fa-robot': 'bot',
  'fa-video': 'video',
  'fa-bag-shopping': 'shopping-cart',
  'fa-grip-lines': 'grip-horizontal',
  'fa-phone': 'phone',
  'fa-circle': 'circle',
  'fa-circle-question': 'circle-help',
  'fa-route': 'compass',
  'fa-telegram': 'send',
  'fa-telegram-plane': 'send',
  'fa-whatsapp': 'message-circle',
  'fa-facebook': 'facebook',
  'fa-facebook-f': 'facebook',
  'fa-instagram': 'instagram',
  'fa-twitter': 'twitter',
  'fa-x-twitter': 'twitter',
  'fa-linkedin': 'linkedin',
  'fa-linkedin-in': 'linkedin',
  'fa-youtube': 'youtube',
  'fa-github': 'github',
  'fa-github-alt': 'github',
  'fa-shoe-prints': 'footprints',
  'fa-tags': 'tag',
  'fa-code': 'code',
  'fa-file': 'file',
  'fa-upload': 'upload',
  'fa-cloud-upload': 'cloud-upload',
  'fa-info-circle': 'info',
  'fa-link': 'link',
  'fa-copy': 'copy',
  'fa-trash-alt': 'trash',
  'fa-eye': 'eye',
  'fa-eye-slash': 'eye-off',
  'fa-align-left': 'align-left',
  'fa-fill-drip': 'droplet',
  'fa-image': 'image',
  'fa-sliders': 'sliders-horizontal',

  // Editor chrome
  'fa-sliders-h': 'sliders-horizontal',
  'fa-question-circle': 'circle-help',
  'fa-desktop': 'monitor',
  'fa-mobile-alt': 'smartphone',
  'fa-mobile-screen': 'smartphone',
  'fa-undo': 'undo',
  'fa-redo': 'redo',
  'fa-clock-rotate-left': 'history',
  'fa-download': 'download',
  'fa-file-lines': 'file-text',
  'fa-file-alt': 'file-text',
  'fa-chart-line': 'chart-line',
  'fa-clipboard-list': 'clipboard-list',
  'fa-palette': 'palette',
  'fa-ellipsis-h': 'more-horizontal',
  'fa-trash-restore': 'trash',

  // Misc
  'fa-paperclip': 'paperclip',
  'fa-up-right-from-square': 'square-arrow-out-up-right',
  'fa-arrow-up-right-from-square': 'square-arrow-out-up-right',
  'fa-camera-retro': 'camera',
  'fa-rotate': 'rotate-cw',
  'fa-rotate-left': 'rotate-ccw',
  'fa-cogs': 'settings',
  'fa-anchor': 'anchor',
  'fa-square': 'square',
  'fa-play': 'play',
  'fa-quote-left': 'quote',
  'fa-swatchbook': 'swatch-book',
  'fa-magic': 'wand',
  'fa-wand-magic-sparkles': 'wand',
  'fa-heading': 'heading',
  'fa-paragraph': 'pilcrow',
}

function parseFontSizePx(style: unknown): number | undefined {
  if (!style || typeof style !== 'object') return undefined
  const fontSize = (style as any).fontSize
  if (typeof fontSize === 'number' && Number.isFinite(fontSize)) return fontSize
  if (typeof fontSize === 'string') {
    const m = fontSize.trim().match(/^([0-9]+(?:\.[0-9]+)?)px$/)
    if (m) {
      const n = Number(m[1])
      if (Number.isFinite(n)) return n
    }
  }
  return undefined
}

function pickFirstFaToken(classOrName: string): string {
  const raw = String(classOrName || '').trim()
  if (!raw) return ''
  const parts = raw.split(/\s+/g)
  const fa = parts.find((p) => p.startsWith('fa-'))
  return fa || raw
}

export function normalizeIconRef(icon: unknown): string {
  const raw = String(icon || '').trim()
  if (!raw) return ''

  // Support formats like:
  // - "lucide:star"
  // - "lucide lucide:star" (legacy UI stored as "style + ref")
  // - "something lucide:star something" (pick token)
  if (raw.indexOf('lucide:') >= 0) {
    const token = raw
      .split(/\s+/g)
      .map((p) => p.trim())
      .find((p) => p.startsWith('lucide:'))
    if (token) {
      const name = token.slice('lucide:'.length).trim()
      return name
    }
  }

  const token = pickFirstFaToken(raw)
  if (token.startsWith('fa-')) {
    return FA_TO_LUCIDE[token] || token.replace(/^fa-/, '')
  }

  return raw
}

function pickFirstSvgToken(value: string): string {
  const raw = String(value || '').trim()
  if (!raw) return ''
  const parts = raw.split(/\s+/g).map((p) => p.trim()).filter(Boolean)
  const token = parts.find((p) => {
    if (p.startsWith('nb-asset://')) return true
    if (/^data:image\/svg\+xml/i.test(p)) return true
    return /\.svg(?:[?#].*)?$/i.test(p)
  })
  return token || ''
}

export default function NbIcon({ icon, title, size, style, ...props }: Props) {
  const resolveAsset = useAssetStore((s) => s.resolve)

  const raw = String(icon || '').trim()
  const svgToken = pickFirstSvgToken(raw)
  const name = normalizeIconRef(icon)
  const computedSize = size ?? parseFontSizePx(style) ?? '1em'

  if (svgToken) {
    const src = isAssetRef(svgToken) ? resolveAsset(svgToken) : svgToken
    if (!src) return <CircleHelp {...({ ...(props as any), size: computedSize, style } as any)} />

    const className = (props as any).className
    const onClick = (props as any).onClick
    const ariaHidden = title ? undefined : true
    const alt = title ? title : ''

    const imgStyle = {
      ...(style as any),
      width: computedSize,
      height: computedSize,
      display: 'block',
      objectFit: 'contain',
    }

    return <img src={src} alt={alt} aria-hidden={ariaHidden} className={className} style={imgStyle} onClick={onClick} />
  }

  const baseProps = {
    ...props,
    size: computedSize,
    style,
    'aria-hidden': title ? undefined : true,
  } as any

  const Comp = name && LUCIDE[name]
  if (Comp) return <Comp {...baseProps} />

  return <CircleHelp {...baseProps} />
}
