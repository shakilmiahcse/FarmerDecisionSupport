import React from 'react';
import { BookOpen, BrainCircuit, Home, LogIn, UserPlus } from './Icons';
import type { Lang } from '../types/api';

interface Props {
  lang: Lang;
  activePage: 'home' | 'story' | 'docs';
  onOpenHome: () => void;
  onOpenStory: () => void;
  onOpenDocs: () => void;
  onOpenLogin: () => void;
  onOpenRegister: () => void;
}

export const PublicMobileNav: React.FC<Props> = ({
  lang,
  activePage,
  onOpenHome,
  onOpenStory,
  onOpenDocs,
  onOpenLogin,
  onOpenRegister,
}) => (
  <nav className="public-mobile-nav grid grid-cols-5 md:hidden" aria-label={lang === 'bn' ? 'দ্রুত নেভিগেশন' : 'Quick navigation'}>
    <button
      className={`public-mobile-nav-item ${activePage === 'home' ? 'text-emerald-700 dark:text-emerald-400' : ''}`}
      type="button"
      onClick={onOpenHome}
    >
      <Home className="h-[18px] w-[18px]" />
      <span>{lang === 'bn' ? 'হোম' : 'Home'}</span>
    </button>
    <button
      className={`public-mobile-nav-item ${activePage === 'story' ? 'text-emerald-700 dark:text-emerald-400' : ''}`}
      type="button"
      onClick={onOpenStory}
    >
      <BookOpen className="h-[18px] w-[18px]" />
      <span>{lang === 'bn' ? 'গল্প' : 'Story'}</span>
    </button>
    <button
      className={`public-mobile-nav-item ${activePage === 'docs' ? 'text-emerald-700 dark:text-emerald-400' : ''}`}
      type="button"
      onClick={onOpenDocs}
    >
      <BrainCircuit className="h-[18px] w-[18px]" />
      <span>{lang === 'bn' ? 'গাইড' : 'Docs'}</span>
    </button>
    <button className="public-mobile-nav-item" type="button" onClick={onOpenLogin}>
      <LogIn className="h-[18px] w-[18px]" />
      <span>{lang === 'bn' ? 'লগইন' : 'Sign in'}</span>
    </button>
    <button className="public-mobile-nav-item public-mobile-nav-primary" type="button" onClick={onOpenRegister}>
      <UserPlus className="h-[18px] w-[18px]" />
      <span>{lang === 'bn' ? 'শুরু' : 'Start'}</span>
    </button>
  </nav>
);
