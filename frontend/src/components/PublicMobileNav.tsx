import React from 'react';
import { BrainCircuit, Home, LogIn, UserPlus } from 'lucide-react';
import type { Lang } from '../types/api';

interface Props {
  lang: Lang;
  onOpenLogin: () => void;
  onOpenRegister: () => void;
  onOpenModelCard: () => void;
}

export const PublicMobileNav: React.FC<Props> = ({
  lang,
  onOpenLogin,
  onOpenRegister,
  onOpenModelCard,
}) => (
  <nav className="public-mobile-nav grid grid-cols-4 md:hidden" aria-label={lang === 'bn' ? 'দ্রুত নেভিগেশন' : 'Quick navigation'}>
    <a className="public-mobile-nav-item" href="#public-home">
      <Home className="h-[18px] w-[18px]" />
      <span>{lang === 'bn' ? 'হোম' : 'Home'}</span>
    </a>
    <button className="public-mobile-nav-item" type="button" onClick={onOpenModelCard}>
      <BrainCircuit className="h-[18px] w-[18px]" />
      <span>{lang === 'bn' ? 'মডেল' : 'Models'}</span>
    </button>
    <button className="public-mobile-nav-item" type="button" onClick={onOpenLogin}>
      <LogIn className="h-[18px] w-[18px]" />
      <span>{lang === 'bn' ? 'লগইন' : 'Sign in'}</span>
    </button>
    <button className="public-mobile-nav-item public-mobile-nav-primary" type="button" onClick={onOpenRegister}>
      <UserPlus className="h-[18px] w-[18px]" />
      <span>{lang === 'bn' ? 'শুরু করুন' : 'Get started'}</span>
    </button>
  </nav>
);
