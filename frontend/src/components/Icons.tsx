import React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import {
  faArrowLeft,
  faArrowRight,
  faArrowsRotate,
  faArrowTrendDown,
  faArrowTrendUp,
  faArrowUpRightFromSquare,
  faAward,
  faBars,
  faBell,
  faBookmark,
  faBookOpen,
  faBoxArchive,
  faBrain,
  faCalculator,
  faCalendarCheck,
  faCalendarDays,
  faChartColumn,
  faCheck,
  faChevronDown,
  faChevronLeft,
  faChevronRight,
  faCircleCheck,
  faCircleDot,
  faCircleExclamation,
  faCircleInfo,
  faCircleXmark,
  faClipboardCheck,
  faClipboardList,
  faCloudShowersHeavy,
  faCoins,
  faCompass,
  faCopy,
  faCrosshairs,
  faDatabase,
  faDownload,
  faDroplet,
  faEnvelope,
  faEye,
  faEyeSlash,
  faFlask,
  faFlaskVial,
  faForwardFast,
  faGaugeHigh,
  faGlobe,
  faHouse,
  faLayerGroup,
  faLeaf,
  faLightbulb,
  faLocationArrow,
  faLocationDot,
  faLock,
  faMagnifyingGlass,
  faMicrochip,
  faMobileScreenButton,
  faMoon,
  faPenToSquare,
  faPlay,
  faPlus,
  faRightFromBracket,
  faRightToBracket,
  faSackDollar,
  faScaleBalanced,
  faSeedling,
  faShieldHalved,
  faShareNodes,
  faSliders,
  faSpinner,
  faStar,
  faSun,
  faTemperatureHalf,
  faTrashCan,
  faTriangleExclamation,
  faUser,
  faUserPlus,
  faUsers,
  faWallet,
  faWater,
  faWaveSquare,
  faWifi,
  faWind,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';

export interface IconProps {
  className?: string;
  'aria-hidden'?: boolean;
  title?: string;
}

function makeFaIcon(icon: IconDefinition): React.FC<IconProps> {
  const FaWrapper: React.FC<IconProps> = ({ className = 'h-4 w-4', title, ...rest }) => (
    <FontAwesomeIcon
      icon={icon}
      className={className}
      title={title}
      aria-hidden={rest['aria-hidden'] ?? true}
    />
  );
  return FaWrapper;
}

export const Activity = makeFaIcon(faWaveSquare);
export const AlertOctagon = makeFaIcon(faCircleExclamation);
export const AlertTriangle = makeFaIcon(faTriangleExclamation);
export const Archive = makeFaIcon(faBoxArchive);
export const ArrowLeft = makeFaIcon(faArrowLeft);
export const ArrowRight = makeFaIcon(faArrowRight);
export const ArrowUpRight = makeFaIcon(faArrowUpRightFromSquare);
export const Award = makeFaIcon(faAward);
export const BarChart3 = makeFaIcon(faChartColumn);
export const Beaker = makeFaIcon(faFlask);
export const Bell = makeFaIcon(faBell);
export const BookmarkCheck = makeFaIcon(faBookmark);
export const BookOpen = makeFaIcon(faBookOpen);
export const BrainCircuit = makeFaIcon(faBrain);
export const Calculator = makeFaIcon(faCalculator);
export const Calendar = makeFaIcon(faCalendarDays);
export const CalendarCheck = makeFaIcon(faCalendarCheck);
export const Check = makeFaIcon(faCheck);
export const CheckCircle2 = makeFaIcon(faCircleCheck);
export const ChevronDown = makeFaIcon(faChevronDown);
export const ChevronLeft = makeFaIcon(faChevronLeft);
export const ChevronRight = makeFaIcon(faChevronRight);
export const Circle = makeFaIcon(faCircleDot);
export const ClipboardCheck = makeFaIcon(faClipboardCheck);
export const ClipboardList = makeFaIcon(faClipboardList);
export const CloudRain = makeFaIcon(faCloudShowersHeavy);
export const Coins = makeFaIcon(faCoins);
export const Compass = makeFaIcon(faCompass);
export const Copy = makeFaIcon(faCopy);
export const Cpu = makeFaIcon(faMicrochip);
export const Crosshair = makeFaIcon(faCrosshairs);
export const Database = makeFaIcon(faDatabase);
export const DollarSign = makeFaIcon(faSackDollar);
export const Download = makeFaIcon(faDownload);
export const Droplets = makeFaIcon(faDroplet);
export const ExternalLink = makeFaIcon(faArrowUpRightFromSquare);
export const Eye = makeFaIcon(faEye);
export const EyeOff = makeFaIcon(faEyeSlash);
export const FastForward = makeFaIcon(faForwardFast);
export const FlaskConical = makeFaIcon(faFlaskVial);
export const Globe = makeFaIcon(faGlobe);
export const Home = makeFaIcon(faHouse);
export const Info = makeFaIcon(faCircleInfo);
export const Layers = makeFaIcon(faLayerGroup);
export const LayoutDashboard = makeFaIcon(faGaugeHigh);
export const Leaf = makeFaIcon(faLeaf);
export const Lightbulb = makeFaIcon(faLightbulb);
export const Loader2 = makeFaIcon(faSpinner);
export const Lock = makeFaIcon(faLock);
export const LogIn = makeFaIcon(faRightToBracket);
export const LogOut = makeFaIcon(faRightFromBracket);
export const Mail = makeFaIcon(faEnvelope);
export const MapPin = makeFaIcon(faLocationDot);
export const Menu = makeFaIcon(faBars);
export const Moon = makeFaIcon(faMoon);
export const Navigation = makeFaIcon(faLocationArrow);
export const Pencil = makeFaIcon(faPenToSquare);
export const Play = makeFaIcon(faPlay);
export const Plus = makeFaIcon(faPlus);
export const RefreshCw = makeFaIcon(faArrowsRotate);
export const Scale = makeFaIcon(faScaleBalanced);
export const Search = makeFaIcon(faMagnifyingGlass);
export const Settings2 = makeFaIcon(faSliders);
export const Share2 = makeFaIcon(faShareNodes);
export const ShieldAlert = makeFaIcon(faCircleExclamation);
export const ShieldCheck = makeFaIcon(faShieldHalved);
export const SlidersHorizontal = makeFaIcon(faSliders);
export const Smartphone = makeFaIcon(faMobileScreenButton);
export const Sprout = makeFaIcon(faSeedling);
export const Star = makeFaIcon(faStar);
export const Sun = makeFaIcon(faSun);
export const Thermometer = makeFaIcon(faTemperatureHalf);
export const Trash2 = makeFaIcon(faTrashCan);
export const TrendingDown = makeFaIcon(faArrowTrendDown);
export const TrendingUp = makeFaIcon(faArrowTrendUp);
export const User = makeFaIcon(faUser);
export const UserPlus = makeFaIcon(faUserPlus);
export const Users = makeFaIcon(faUsers);
export const Wallet = makeFaIcon(faWallet);
export const Waves = makeFaIcon(faWater);
export const Wifi = makeFaIcon(faWifi);
export const Wind = makeFaIcon(faWind);
export const X = makeFaIcon(faXmark);
export const XCircle = makeFaIcon(faCircleXmark);
