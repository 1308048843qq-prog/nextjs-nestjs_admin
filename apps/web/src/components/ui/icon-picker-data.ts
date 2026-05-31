// 图标分类数据 —— 基于 lucide-react 精选 ~440 个常用图标，按用途归类。
// 所有名称均已校验在当前 lucide-react 版本中存在。
// 搜索时不受此列表限制，会检索 lucide 全部 1900+ 图标。

export const ICON_CATEGORIES: Record<string, string[]> = {
  common: [
    "LayoutDashboard", "Home", "User", "Users", "Settings", "Search", "Bell",
    "Mail", "File", "FileText", "Folder", "Calendar", "Clock", "ShoppingCart",
    "CreditCard", "BarChart3", "PieChart", "Database", "Lock", "Shield", "Globe",
    "MessageSquare", "Image", "Video", "Edit", "Trash2", "Plus", "Check", "Eye",
    "Star", "Heart", "Tag", "Package", "Wrench", "Key", "Download",
  ],
  navigation: [
    "LayoutDashboard", "LayoutGrid", "LayoutList", "LayoutPanelLeft",
    "LayoutPanelTop", "Layout", "Home", "Menu", "Sidebar", "PanelLeft",
    "PanelRight", "PanelTop", "PanelBottom", "Grid3x3", "Grid2x2", "Rows3",
    "Columns3", "Table", "Table2", "List", "ListTree", "ListChecks",
    "AlignJustify", "Kanban", "GalleryVerticalEnd", "SquareMenu", "Navigation",
    "Compass", "Map", "MapPin", "MapPinned", "Milestone", "Signpost", "Locate",
  ],
  file: [
    "File", "FileText", "FileCode", "FileJson", "FileSpreadsheet", "FilePlus",
    "FileMinus", "FileCheck", "FileX", "FileSearch", "FileEdit", "FileArchive",
    "FileImage", "FileVideo", "FileAudio", "Files", "Folder", "FolderOpen",
    "FolderPlus", "FolderTree", "FolderClosed", "Archive", "Inbox", "Clipboard",
    "ClipboardList", "ClipboardCheck", "ClipboardCopy", "Book", "BookOpen",
    "BookMarked", "Bookmark", "Notebook", "NotebookPen", "StickyNote",
    "ScrollText", "Newspaper", "Receipt", "Paperclip", "Pin",
  ],
  user: [
    "User", "Users", "UserPlus", "UserMinus", "UserCheck", "UserX", "UserCog",
    "UserCircle", "UserRound", "Contact", "CircleUser", "Users2",
    "PersonStanding", "Baby", "Smile", "Frown", "Meh", "ThumbsUp", "ThumbsDown",
    "Heart", "HeartHandshake", "Handshake", "Group",
  ],
  message: [
    "Mail", "MailOpen", "MailPlus", "MailCheck", "Send", "SendHorizontal",
    "MessageSquare", "MessageCircle", "MessagesSquare", "MessageSquareText",
    "Phone", "PhoneCall", "PhoneIncoming", "PhoneOutgoing", "Bell", "BellRing",
    "BellOff", "BellPlus", "AtSign", "Hash", "Reply", "Forward", "Voicemail",
    "Rss", "Share2", "Megaphone",
  ],
  business: [
    "ShoppingCart", "ShoppingBag", "ShoppingBasket", "Store", "CreditCard",
    "Wallet", "Banknote", "Coins", "DollarSign", "Euro", "BadgePercent", "Tag",
    "Tags", "Gift", "Package", "PackageOpen", "PackageCheck", "Truck", "Boxes",
    "Box", "Receipt", "Briefcase", "Building", "Building2", "Factory",
    "Landmark", "Calculator", "BadgeDollarSign", "Percent", "HandCoins",
  ],
  chart: [
    "BarChart3", "BarChart2", "BarChartBig", "LineChart", "PieChart",
    "AreaChart", "TrendingUp", "TrendingDown", "Activity", "Gauge", "Database",
    "DatabaseZap", "Server", "HardDrive", "ChartNoAxesColumn", "ChartPie",
    "ChartLine", "ChartArea", "ChartBar", "Sigma", "Percent", "Binary",
    "Workflow", "GitBranch", "Network",
  ],
  media: [
    "Image", "Images", "Camera", "Video", "VideoOff", "Film", "Clapperboard",
    "Music", "Music2", "Music4", "Play", "Pause", "SkipForward", "SkipBack",
    "FastForward", "Rewind", "Volume2", "Volume1", "VolumeX", "Mic", "MicOff",
    "Headphones", "Radio", "Speaker", "Disc", "Tv", "Tv2", "Podcast",
  ],
  device: [
    "Monitor", "Smartphone", "Tablet", "Laptop", "Computer", "Cpu",
    "MemoryStick", "HardDrive", "Server", "Mouse", "Keyboard", "Printer",
    "Projector", "Webcam", "Battery", "BatteryCharging", "Plug", "PlugZap",
    "Wifi", "WifiOff", "Bluetooth", "Cable", "Usb", "Router",
    "HardDriveDownload", "ScreenShare", "Cast", "CardSim",
  ],
  weather: [
    "Sun", "Moon", "Cloud", "CloudRain", "CloudSnow", "CloudLightning",
    "CloudFog", "CloudDrizzle", "Wind", "Snowflake", "Droplet", "Droplets",
    "Umbrella", "Rainbow", "Sunrise", "Sunset", "Thermometer", "Flame", "Zap",
    "Leaf", "Trees", "TreePine", "Flower", "Sprout", "Mountain", "MountainSnow",
    "Waves", "Star", "Sparkles",
  ],
  time: [
    "Calendar", "CalendarDays", "CalendarCheck", "CalendarPlus", "CalendarClock",
    "CalendarRange", "Clock", "Clock3", "Timer", "TimerReset", "AlarmClock",
    "Hourglass", "History", "CalendarHeart", "CalendarX",
  ],
  arrow: [
    "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowUpRight",
    "ArrowDownRight", "ArrowUpLeft", "ArrowDownLeft", "ChevronUp", "ChevronDown",
    "ChevronLeft", "ChevronRight", "ChevronsUp", "ChevronsDown", "ChevronsLeft",
    "ChevronsRight", "CornerUpRight", "CornerDownRight", "MoveUp", "MoveDown",
    "MoveLeft", "MoveRight", "Move", "RotateCw", "RotateCcw", "RefreshCw",
    "RefreshCcw", "Repeat", "Shuffle", "Maximize", "Minimize", "Expand", "Shrink",
  ],
  edit: [
    "Pencil", "PencilLine", "Edit", "Edit2", "Edit3", "Eraser", "Save", "Copy",
    "Clipboard", "Scissors", "Trash", "Trash2", "Plus", "Minus", "X", "Check",
    "CheckCheck", "Search", "SearchCheck", "Filter", "FilterX",
    "SlidersHorizontal", "Settings2", "Eye", "EyeOff", "Lock", "Unlock", "Pin",
    "PinOff", "Highlighter", "Type", "Bold", "Italic", "Underline",
    "ListOrdered", "Undo", "Redo", "Crop", "Wand2",
  ],
  system: [
    "Settings", "Cog", "Wrench", "Hammer", "SlidersHorizontal", "Power",
    "PowerOff", "Lock", "Unlock", "Key", "KeyRound", "Shield", "ShieldCheck",
    "ShieldAlert", "ShieldOff", "Fingerprint", "ScanFace", "UserCog", "Bug",
    "Terminal", "Code", "Code2", "Command", "CircleHelp", "Info",
    "TriangleAlert", "CircleAlert", "OctagonAlert", "Ban", "CircleCheck",
    "CircleX", "LogIn", "LogOut", "RefreshCw", "Trash2",
  ],
  shape: [
    "Circle", "Square", "Triangle", "Hexagon", "Octagon", "Diamond", "Star",
    "Heart", "Bookmark", "Flag", "Award", "Trophy", "Crown", "Gem", "Sparkle",
    "Sparkles", "Target", "Crosshair", "Dot", "Asterisk", "Slash", "Infinity",
    "Puzzle", "Shapes", "Component", "Atom", "Anchor", "Feather", "Ghost",
    "Rocket", "Bot", "Brain",
  ],
  location: [
    "MapPin", "Map", "Navigation", "Globe", "Globe2", "Plane", "Car", "Bus",
    "Train", "Bike", "Ship", "Fuel", "TrafficCone", "ParkingCircle", "Tent",
    "TreePalm", "Building2", "School", "Hospital", "Hotel", "Warehouse",
    "Church", "Castle",
  ],
};

export const ICON_CATEGORY_NAMES = Object.keys(ICON_CATEGORIES);
