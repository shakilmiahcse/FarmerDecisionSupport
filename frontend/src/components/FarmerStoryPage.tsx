import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Beaker,
  BookOpen,
  CheckCircle2,
  CloudRain,
  Coins,
  Layers,
  Lightbulb,
  MapPin,
  ShieldCheck,
  Sprout,
  TrendingDown,
  XCircle,
} from './Icons';
import { Reveal } from './Reveal';
import type { Lang } from '../types/api';

interface Props {
  lang: Lang;
  isAuthenticated: boolean;
  demoLoading: boolean;
  onBackHome: () => void;
  onOpenRegister: () => void;
  onOpenLogin: () => void;
  onDemoLogin: (identifier: string) => void;
  onOpenDashboard: () => void;
}

interface StoryChapter {
  id: string;
  chapterNumBn: string;
  chapterNumEn: string;
  shortBn: string;
  shortEn: string;
  seasonTagBn: string;
  seasonTagEn: string;
  titleBn: string;
  titleEn: string;
  quoteBn: string;
  quoteEn: string;
  storyBn: string[];
  storyEn: string[];
  image: string;
  imageAltBn: string;
  imageAltEn: string;
  imageCaptionBn: string;
  imageCaptionEn: string;
  insightTitleBn: string;
  insightTitleEn: string;
  insightPointsBn: string[];
  insightPointsEn: string[];
  metricLabelBn: string;
  metricLabelEn: string;
  metricValueBn: string;
  metricValueEn: string;
  accent: 'amber' | 'emerald' | 'rose' | 'sky' | 'teal' | 'violet';
  icon: React.FC<{ className?: string }>;
}

const ACCENT_STYLES: Record<
  StoryChapter['accent'],
  {
    pill: string;
    card: string;
    iconBox: string;
    metricText: string;
  }
> = {
  amber: {
    pill: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70',
    card: 'border-amber-200/80 bg-amber-50/60 dark:border-amber-900/60 dark:bg-amber-950/30',
    iconBox: 'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300',
    metricText: 'text-amber-800 dark:text-amber-300',
  },
  emerald: {
    pill: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70',
    card: 'border-emerald-200/80 bg-emerald-50/60 dark:border-emerald-900/60 dark:bg-emerald-950/30',
    iconBox: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300',
    metricText: 'text-emerald-800 dark:text-emerald-300',
  },
  rose: {
    pill: 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/70',
    card: 'border-rose-200/80 bg-rose-50/60 dark:border-rose-900/60 dark:bg-rose-950/30',
    iconBox: 'bg-rose-100 text-rose-800 dark:bg-rose-900/60 dark:text-rose-300',
    metricText: 'text-rose-800 dark:text-rose-300',
  },
  sky: {
    pill: 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800/70',
    card: 'border-sky-200/80 bg-sky-50/60 dark:border-sky-900/60 dark:bg-sky-950/30',
    iconBox: 'bg-sky-100 text-sky-800 dark:bg-sky-900/60 dark:text-sky-300',
    metricText: 'text-sky-800 dark:text-sky-300',
  },
  teal: {
    pill: 'bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800/70',
    card: 'border-teal-200/80 bg-teal-50/60 dark:border-teal-900/60 dark:bg-teal-950/30',
    iconBox: 'bg-teal-100 text-teal-800 dark:bg-teal-900/60 dark:text-teal-300',
    metricText: 'text-teal-800 dark:text-teal-300',
  },
  violet: {
    pill: 'bg-violet-50 text-violet-800 border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800/70',
    card: 'border-violet-200/80 bg-violet-50/60 dark:border-violet-900/60 dark:bg-violet-950/30',
    iconBox: 'bg-violet-100 text-violet-800 dark:bg-violet-900/60 dark:text-violet-300',
    metricText: 'text-violet-800 dark:text-violet-300',
  },
};

const CHAPTERS: StoryChapter[] = [
  {
    id: 'chapter-1',
    chapterNumBn: 'অধ্যায় ০১',
    chapterNumEn: 'CHAPTER 01',
    shortBn: '১. ভোরের দুশ্চিন্তা',
    shortEn: '1. Morning Worry',
    seasonTagBn: 'কার্তিকের ভোর · বগুড়া',
    seasonTagEn: 'Early November · Bogura',
    titleBn: '“গত মৌসুমে সবাই আলু লাগালো—আমিও লাগালাম, কিন্তু বাজারে দামই পেলাম না!”',
    titleEn: '“Last season everyone planted potato—so did I, and prices crashed at harvest.”',
    quoteBn: '“আকাশে মেঘ দেখে বুঝি না আজ পাম্প চালাবো নাকি বৃষ্টি হবে—প্রতিবার আন্দাজে সিদ্ধান্ত নিলে খরচ শুধু বাড়ে।”',
    quoteEn: '“Looking at clouds never tells me whether to run the diesel pump or wait for rain—guessing costs real money.”',
    storyBn: [
      'বগুড়ার শেরপুরের কৃষক রহিম চাচার ৩ বিঘা জমি। গত বিশ বছর ধরে মাটির সাথেই তার জীবন। কিন্তু গত দুই মৌসুমে দুটি বড় ধাক্কা তার ঘুম কেড়ে নিয়েছে।',
      'প্রথমত, পাশের বাড়ির সবাই আলু চাষ করছে দেখে তিনিও পুরো জমিতে আলু দিয়েছিলেন। ফসল খুব ভালো হয়েছিল—কিন্তু একসাথে সবার আলু বাজারে ওঠায় দাম পড়ে গেলো অর্ধেকে। দ্বিতীয়ত, জমিতে ডিজেল পাম্প চালিয়ে সেচ দেওয়ার কয়েক ঘণ্টা পরই ঝুম বৃষ্টি নেমে পুরো জ্বালানি ও লেবার খরচ জলে গেলো।',
      'তখনই রহিম চাচা বুঝলেন—শুধু পরিশ্রম নয়, আজকের কৃষিতে দরকার সঠিক সময়ে সঠিক তথ্য।',
    ],
    storyEn: [
      'Rahim Chacha farms 3 bighas in Bogura. He knows his soil by heart, yet two recurring shocks kept eroding his hard-earned savings.',
      'First, following the village rush into potatoes meant bumper yields met an oversupplied market and collapsed prices. Second, paying for diesel irrigation hours before an unexpected downpour wasted both fuel and labor.',
      'Hard work was never missing—what was missing was timely, farm-specific decision support before spending money.',
    ],
    image: '/images/story-1-morning-worry.jpg',
    imageAltBn: 'ভোরের কুয়াশায় মেঘলা আকাশের দিকে তাকিয়ে চিন্তিত কৃষক ও সেচ নালা',
    imageAltEn: 'Thoughtful Bangladeshi farmer looking at morning clouds beside an earthen irrigation channel',
    imageCaptionBn: 'অনুমানের ওপর চাষাবাদ: কখন বৃষ্টি আসবে আর কোন ফসলের দাম পড়বে—এই দুটি প্রশ্নেই সবচেয়ে বেশি লোকসান হয়।',
    imageCaptionEn: 'Farming by guesswork: unplanned irrigation and crowded crop choices cause the biggest preventable losses.',
    insightTitleBn: 'কেন এখানেই AgriPulse DSS জরুরি?',
    insightTitleEn: 'Why AgriPulse DSS matters from Day 1',
    insightPointsBn: [
      'আন্দাজের বদলে লাইভ আবহাওয়া, মাটির রস ও বাজার-চাপ একসাথে বিশ্লেষণ করে',
      'কৃষকের নিজস্ব জমির অবস্থান, বাজেট ও লেবার মজুরি অনুযায়ী পরামর্শ দেয়',
    ],
    insightPointsEn: [
      'Replaces guesswork with live weather, soil moisture, and market-pressure signals',
      'Tailors every insight to the farmer’s own location, budget, and local labor wage',
    ],
    metricLabelBn: 'সবচেয়ে বড় ঝুঁকি',
    metricLabelEn: 'Biggest Pain Points',
    metricValueBn: 'অযথা সেচ + হুজুগে চাষ',
    metricValueEn: 'Wasted Irrigation + Gluts',
    accent: 'amber',
    icon: Lightbulb,
  },
  {
    id: 'chapter-2',
    chapterNumBn: 'অধ্যায় ০২',
    chapterNumEn: 'CHAPTER 02',
    shortBn: '২. জমির পরিচয়',
    shortEn: '2. Mapping Land',
    seasonTagBn: 'প্রথম সেটআপ · ৫ মিনিট',
    seasonTagEn: 'First Setup · 5 Minutes',
    titleBn: 'একবারেই জমির ম্যাপ তৈরি: নিচু জমি আলাদা, মাঝারি জমি আলাদা',
    titleEn: 'Mapping His Land Once: Low Land Separate from Medium Land',
    quoteBn: '“আগে প্রতিবার হিসাব করতে গিয়ে গুলিয়ে যেতো—এখন আমার ০.৯০ বিঘা নিচু আর ২.১০ বিঘা সমতল জমি আলাদাভাবেই মনে রাখে!”',
    quoteEn: '“Now my 0.90 bigha low section and 2.10 bigha medium section stay configured once and forever.”',
    storyBn: [
      'রহিম চাচা তার ছেলের সাহায্যে AgriPulse DSS-এ খামার খুললেন। প্রথমেই তিনি জানালেন—তার এলাকায় ৩৩ শতাংশে ১ বিঘা (অন্য জেলায় ৫০ শতাংশ বা কাস্টম মাপও দেওয়া যায়)।',
      'এরপর ‘জমি কনফিগার’ অপশনে গিয়ে ৩ বিঘা জমিকে ঠিক বাস্তবের মতোই ২টি অংশে ভাগ করলেন: দক্ষিণের ০.৯০ বিঘা নিচু জমি (যেখানে পানি জমে থাকে) এবং উত্তরের ২.১০ বিঘা মাঝারি বেলে-দোআঁশ জমি।',
      'সবচেয়ে ভালো ব্যাপার হলো—একবার কনফিগার করে রাখার পর যখনই তিনি নতুন ফসল শুরু করেন, সেকশন বাছাই করলেই জমির ধরন ও মাটির তথ্য স্বয়ংক্রিয়ভাবে নিয়ে নেয়। একই তথ্য দু’বার দিতে হয় না!',
    ],
    storyEn: [
      'With his son’s help, Rahim set up his farm in AgriPulse DSS using the local 33-decimal Bigha standard (while supporting other regional presets or custom m²).',
      'In Land Configuration, he split his 3-bigha plot into two realistic sections: a 0.90-bigha low-lying south parcel and a 2.10-bigha medium sandy-loam parcel.',
      'Once configured, every future crop allocation inherits that section’s land type and soil profile automatically—no duplicate typing, ever.',
    ],
    image: '/images/farm-sunrise-paddy.jpg',
    imageAltBn: 'ভোরের আলোয় বাংলাদেশের সবুজ ধাপে ধাপে বিস্তৃত ধানক্ষেত ও কৃষক',
    imageAltEn: 'Lush green rural Bangladeshi fields at golden sunrise with farmer inspecting crops',
    imageCaptionBn: 'প্রতিটি জমির অংশের ঢাল, পানি ধরে রাখার ক্ষমতা ও মাটির ধরন আলাদা—তাই ফসলের পরিকল্পনাও হতে হয় অংশভিত্তিক।',
    imageCaptionEn: 'Every parcel has different elevation and drainage—section-level mapping keeps crop planning realistic.',
    insightTitleBn: 'AgriPulse DSS যা সহজ করে দেয়',
    insightTitleEn: 'How AgriPulse DSS simplifies land setup',
    insightPointsBn: [
      'আঞ্চলিক বিঘা প্রিসেট (৩৩ শতাংশ, ৫০ শতাংশ, শতাংশ, একর বা বর্গমিটার)',
      'প্লট ও সেকশন একবার কনফিগার করলে ফসল বরাদ্দে জমির ধরন স্বয়ংক্রিয়ভাবে যুক্ত হয়',
    ],
    insightPointsEn: [
      'Regional Bigha presets (33 decimal, 50 decimal, decimal, acre, or m²)',
      'Auto-inherited terrain and soil metadata whenever starting a new crop cycle',
    ],
    metricLabelBn: 'জমির নিখুঁত হিসাব',
    metricLabelEn: 'Plot Allocation',
    metricValueBn: '৩.০০ বিঘা · ২টি সেকশন',
    metricValueEn: '3.00 Bigha · 2 Sections',
    accent: 'emerald',
    icon: Layers,
  },
  {
    id: 'chapter-3',
    chapterNumBn: 'অধ্যায় ০৩',
    chapterNumEn: 'CHAPTER 03',
    shortBn: '৩. হুজুগে চাষ থেকে বাঁচা',
    shortEn: '3. Smart Crop Choice',
    seasonTagBn: 'রোপণের আগে · ML ও বাজার রাডার',
    seasonTagEn: 'Pre-Planting · ML & Market Radar',
    titleBn: 'হুজুগে চাষে দাম পতনের আগেই লাল সংকেত দেখাল বাজার ঝুঁকি রাডার',
    titleEn: 'Spotting the Potato Oversupply Trap Before Planting a Single Seed',
    quoteBn: '“এবারো সবাই আলুর বীজ কিনছিলো—অ্যাপের লাল সতর্কতা দেখে আমি অর্ধেক জমিতে টমেটো আর সরিষা দিলাম!”',
    quoteEn: '“Everyone rushed back into potatoes—seeing the red oversupply alert led me to diversify into tomatoes and mustard.”',
    storyBn: [
      'রবি মৌসুমের শুরুতে রহিম চাচা যখন ফসল ঠিক করতে বসলেন, তখন AgriPulse-এর **বাজার ঝুঁকি রাডার (Cobweb মডেল)** সরাসরি দেখিয়ে দিলো: আলুতে অতিরিক্ত আবাদ হওয়ায় হার্ভেস্টের সময় দাম মারাত্মক কমে যাওয়ার ঝুঁকি রয়েছে।',
      'একই সাথে **ML ফসল পরামর্শ** তার মাটির N-P-K, pH, মৌসুম ও বাজেট মিলিয়ে দেখালো—তার মাঝারি জমিতে **শীতকালীন টমেটো** ও **বারি সরিষা-১৪**-র উপযুক্ততা স্কোর অনেক বেশি, এবং বাজার-চাপ তুলনামূলক নিরাপদ।',
      'এমনকি ‘খরচ ও লাভ ল্যাব’-এ তিনি নিজের এলাকার লেবার হাজিরা বসিয়ে দেখলেন: শুধু রাসায়নিক নয়, সমন্বিত/জৈব পদ্ধতিতে চাষ করলে খরচও নিয়ন্ত্রণে থাকবে আর নিট লাভও বাড়বে।',
    ],
    storyEn: [
      'Before buying seeds for the Rabi season, Rahim checked the Market Risk Radar (Cobweb model)—it flagged a high-pressure glut risk on potatoes if regional acreage surged again.',
      'Meanwhile, the ML Crop Advisor scored 104+ crops against his soil chemistry, season, and budget, highlighting winter tomatoes and BARI Mustard-14 as high-suitability, lower-crowding options.',
      'In the Cost & Profit Lab, adjusting his local labor wage revealed that an integrated organic-balanced strategy beat pure chemical input on net margin.',
    ],
    image: '/images/story-3-market-choice.jpg',
    imageAltBn: 'সরিষা ফুল ও সবজি ক্ষেতের পাশে স্মার্টফোনে ফসলের পরামর্শ দেখছেন হাসিখুশি কৃষক',
    imageAltEn: 'Smiling Bangladeshi farmer checking crop advice on his phone beside blooming mustard and vegetable rows',
    imageCaptionBn: 'বীজ কেনার আগেই বাজারের অতিরিক্ত জোগান ও লাভের তুলনা জেনে নেওয়া একজন কৃষকের সবচেয়ে বড় সুরক্ষা।',
    imageCaptionEn: 'Checking market crowding and wage-adjusted ROI before buying seeds protects farmers from predictable crashes.',
    insightTitleBn: 'এই অধ্যায়ে যেসব টুল কাজে লেগেছে',
    insightTitleEn: 'Tools Rahim used in this step',
    insightPointsBn: [
      'Cobweb বাজার ঝুঁকি রাডার: হুজুগে চাষের দাম-পতন আগেভাগে সতর্ক করে',
      '১০৪+ ফসলের ML স্কোর ও জৈব বনাম রাসায়নিক নিট লাভ সিমুলেটর',
    ],
    insightPointsEn: [
      'Cobweb Market Radar: warns against regional oversupply before sowing',
      '104+ crop ML suitability scores & Organic vs Chemical ROI simulator',
    ],
    metricLabelBn: 'নিরাপদ সিদ্ধান্ত',
    metricLabelEn: 'Risk Protection',
    metricValueBn: '১০৪+ ফসল বিশ্লেষণ',
    metricValueEn: '104+ Crops Analyzed',
    accent: 'rose',
    icon: TrendingDown,
  },
  {
    id: 'chapter-4',
    chapterNumBn: 'অধ্যায় ০৪',
    chapterNumEn: 'CHAPTER 04',
    shortBn: '৪. বৃষ্টির আগে স্মার্ট সেচ',
    shortEn: '4. Smart Irrigation',
    seasonTagBn: 'ফসলের মাঝপথে · >৮০% বৃষ্টি নীতি',
    seasonTagEn: 'Mid-Season · >80% Rain Rule',
    titleBn: 'ডিজেল পাম্প চালানোর ঠিক আগে অ্যাপ বললো: “থামুন, রাতে ঝুম বৃষ্টি আসছে!”',
    titleEn: 'Right Before Starting the Diesel Pump: “Hold Off — Heavy Rain Tonight!”',
    quoteBn: '“সেদিন বিকেলে পাম্পটা বন্ধ রাখাতেই ২,৮০০ টাকা জ্বালানি আর মজুরি বেঁচে গেলো—রাতে সত্যিই মুষলধারে বৃষ্টি হলো!”',
    quoteEn: '“Keeping the pump off that afternoon saved ৳2,800 in fuel and labor—the rain arrived right on schedule!”',
    storyBn: [
      'চারা বড় হওয়ার সময় একদিন দুপুরে রোদ দেখে রহিম চাচা ঠিক করলেন বিকেলেই জমিতে সেচ দেবেন। পাম্পের তেলও আনা হয়ে গেছে।',
      'তবুও অভ্যাসমতো একবার AgriPulse-এর **স্মার্ট সেচ** খুললেন। সেখানে স্পষ্ট লেখা: “এখন সেচ দেবেন না — আগামী ১২ ঘণ্টায় ৮৮% বৃষ্টির সম্ভাবনা, আর জমির IoT সেন্সর দেখাচ্ছে মাটিতে এখনো ৬৪% রস আছে।”',
      'AgriPulse কেবল >৮০% নিশ্চিত বৃষ্টির পূর্বাভাস থাকলেই সেচ থামাতে বলে—তাই ফসল শুকিয়ে যাওয়ার ভয় নেই। রহিম চাচা সেদিন পাম্প বন্ধ রাখলেন, আর রাত ১০টায় ঝুম বৃষ্টিতে পুরো জমি প্রাকৃতিকভাবেই ভিজে গেলো!',
    ],
    storyEn: [
      'One sunny afternoon mid-season, Rahim prepared diesel and hired help to irrigate his tomato plot.',
      'Checking Smart Irrigation first showed a clear hold verdict: “Do not irrigate now — 88% rain probability within 12 hours, and soil moisture is still 64%.”',
      'Because AgriPulse enforces a strict >80% rain threshold combined with calibrated soil probe readings, Rahim trusted the call—and that night’s downpour watered the entire field for free.',
    ],
    image: '/images/story-4-rain-relief.jpg',
    imageAltBn: 'সবুজ ফসলের ক্ষেতে মিষ্টি বৃষ্টি পড়ছে আর ছাউনির নিচে দাঁড়িয়ে স্বস্তির হাসি হাসছেন কৃষক',
    imageAltEn: 'Gentle rain nourishing lush green crops in Bangladesh while a smiling farmer watches dry under a shelter',
    imageCaptionBn: 'প্রতিটি অপ্রয়োজনীয় সেচ এড়ানো মানেই সরাসরি জ্বালানি, বিদ্যুৎ, পানি ও শ্রমের খরচ বাঁচানো।',
    imageCaptionEn: 'Every unnecessary irrigation avoided turns directly into cash saved on diesel, electricity, and labor.',
    insightTitleBn: 'স্মার্ট সেচ কীভাবে কাজ করে',
    insightTitleEn: 'How Smart Irrigation protects cashflow',
    insightPointsBn: [
      '৭২ ঘণ্টার লাইভ Open-Meteo পূর্বাভাস ও কঠোর >৮০% বৃষ্টি নীতি',
      'ক্যালিব্রেটেড IoT মাটির আর্দ্রতা সেন্সর ও ফ্রেশনেস যাচাই',
    ],
    insightPointsEn: [
      '72-hour live Open-Meteo forecast with strict >80% rain-hold rule',
      'Calibrated IoT soil moisture probes with freshness & drift checks',
    ],
    metricLabelBn: 'এক সিদ্ধান্তেই সাশ্রয়',
    metricLabelEn: 'Saved in One Hold',
    metricValueBn: '৳২,৮০০+ জ্বালানি ও শ্রম',
    metricValueEn: '৳2,800+ Fuel & Labor',
    accent: 'sky',
    icon: CloudRain,
  },
  {
    id: 'chapter-5',
    chapterNumBn: 'অধ্যায় ০৫',
    chapterNumEn: 'CHAPTER 05',
    shortBn: '৫. হাইড্রোপনিক স্বপ্ন',
    shortEn: '5. Hydroponic Leap',
    seasonTagBn: 'নতুন উদ্যোগ · মাটিবিহীন চাষ',
    seasonTagEn: 'New Venture · Soilless Farming',
    titleBn: 'বাড়ির পাশের এক চিলতে জায়গায় ছেলের নতুন উদ্যোগ: আধুনিক হাইড্রোপনিক খামার',
    titleEn: 'Next Generation Farming: Turning a Small Backyard Into a Hydroponic Bay',
    quoteBn: '“আগে ভাবতাম হাইড্রোপনিক মানে বিদেশের ব্যাপার—এখন পানির pH, EC আর প্রতি গাছের লাভ সব বাংলাতেই দেখা যায়!”',
    quoteEn: '“We thought hydroponics was too technical—now pH, EC, dosing, and profit per plant are crystal clear.”',
    storyBn: [
      'মাটির চাষে আত্মবিশ্বাস ফিরে পেয়ে রহিম চাচার শিক্ষিত ছেলে ভাবলো—বাড়ির পাশের ৩৬ বর্গমিটার ফাঁকা জায়গায় আধুনিক **NFT হাইড্রোপনিক লেটুস** শুরু করবে। কিন্তু পানির pH, EC, Dissolved Oxygen আর নিউট্রিয়েন্ট মাপার জটিলতা নিয়ে সে দ্বিধায় ছিল।',
      'AgriPulse DSS-এ হাইড্রোপনিক ডেটা মাটির ফিল্ডে জোর করে ঢোকানো হয়নি—এর জন্য রয়েছে সম্পূর্ণ আলাদা **হাইড্রোপনিক ল্যাব**। সেখানে ট্যাংক, চ্যানেল, নিউট্রিয়েন্ট রেসিপি, পানির মানের রেঞ্জ ও স্বয়ংক্রিয় সতর্কতা সব আলাদাভাবে সাজানো।',
      'পানির pH একটু বেড়ে গেলেই অ্যাপ অ্যালার্ট দেয়, আর মৌসুম শেষে বিদ্যুৎ, পানি, নিউট্রিয়েন্ট ও প্যাকেজিং খরচ বাদ দিয়ে **প্রতি গাছে ও প্রতি বর্গমিটারে প্রকৃত লাভ** এক ক্লিকেই দেখা যায়!',
    ],
    storyEn: [
      'Inspired by his father’s turnaround, Rahim’s son launched a compact 36 m² NFT hydroponic lettuce bay beside their house.',
      'AgriPulse keeps hydroponics cleanly separated from soil fields—with dedicated bays, reservoirs, versioned A+B nutrient recipes, and pH/EC/DO/temperature monitoring with automatic threshold alerts.',
      'Tracking electricity, water, nutrients, labor, and packaging calculates exact net profit per plant, per channel, per m², and per crop cycle.',
    ],
    image: '/images/farm-hydroponic-greenhouse.jpg',
    imageAltBn: 'রোদেলা আধুনিক হাইড্রোপনিক গ্রিনহাউসে সারি সারি সতেজ সবুজ লেটুস চাষ',
    imageAltEn: 'Sunlit modern hydroponic greenhouse with rows of vibrant green lettuce in white NFT channels',
    imageCaptionBn: 'মাটি ও হাইড্রোপনিক—দুটোই এক প্ল্যাটফর্মে, কিন্তু প্রতিটির জন্য নিজস্ব বৈজ্ঞানিক নিয়ম ও ডেটা মডেল।',
    imageCaptionEn: 'Soil farming and hydroponics in one platform—each backed by its own scientific model and alerts.',
    insightTitleBn: 'হাইড্রোপনিক ল্যাবের বিশেষত্ব',
    insightTitleEn: 'Built for serious soilless growers',
    insightPointsBn: [
      'NFT, DWC ও সাবস্ট্রেট সিস্টেম + পানির pH, EC, DO অটো-অ্যালার্ট',
      'হার্ভেস্ট গ্রেডিং (A/B/Reject) ও প্রতি গাছ, চ্যানেল ও বর্গমিটারে নিট লাভ',
    ],
    insightPointsEn: [
      'NFT, DWC & substrate bays + live pH/EC/DO out-of-range alerts',
      'Marketable harvest grading & exact unit profit per plant, channel, and m²',
    ],
    metricLabelBn: 'আধুনিক উৎপাদন',
    metricLabelEn: 'Soilless Precision',
    metricValueBn: 'NFT · DWC · pH/EC/DO',
    metricValueEn: 'NFT · DWC · pH/EC/DO',
    accent: 'teal',
    icon: Beaker,
  },
  {
    id: 'chapter-6',
    chapterNumBn: 'অধ্যায় ০৬',
    chapterNumEn: 'CHAPTER 06',
    shortBn: '৬. নবান্নের হাসি',
    shortEn: '6. Harvest & Profit',
    seasonTagBn: 'ফসল তোলার দিন · স্বচ্ছ হিসাব',
    seasonTagEn: 'Harvest Day · Proven Results',
    titleBn: 'ঝুড়ি ভরা তাজা ফসল, আর হাতে সাশ্রয় ও লাভের পরিষ্কার খাতা',
    titleEn: 'Baskets Full of Fresh Harvest—and a Clear Ledger of Every Taka Saved',
    quoteBn: '“এখন আর ভাগ্যের ওপর বসে থাকি না। কোন ফসলে কত খরচ, কত বাঁচলো আর কত লাভ হলো—সব নিজের চোখেই দেখি!”',
    quoteEn: '“I no longer leave a whole season to luck. Every decision, task, and taka saved is right in my farm ledger.”',
    storyBn: [
      'মৌসুম শেষে রহিম চাচার মাঠ জুড়ে লাল টুকটুকে টমেটো আর সোনালি সরিষার হাসি। ধাপে ধাপে পরিচর্যার চেকলিস্ট অনুসরণ করায় রোগ-পোকার আক্রমণ ছিল কম, আর বাজারে আলুর ভিড় এড়ানোয় টমেটো ও সরিষায় পেলেন চমৎকার দাম।',
      'সবচেয়ে বড় পরিবর্তনটা এসেছে তার মানসিক শান্তিতে—প্রতিটি সেচ সিদ্ধান্ত, পরিচর্যা ও সাশ্রয়ের হিসাব AgriPulse-এর অ্যাক্টিভিটি লগে সংরক্ষিত আছে, যা আগামী মৌসুমকে আরও স্মার্ট করে তুলবে।',
      'একজন কৃষকের জন্য প্রযুক্তি তখনই সফল, যখন সেটি তার ভাষায় কথা বলে, তার জমিকে চেনে এবং তার ঘামের সঠিক মূল্য নিশ্চিত করে।',
    ],
    storyEn: [
      'By harvest morning, Rahim’s baskets overflowed with vibrant winter tomatoes alongside golden mustard—sold at healthy market prices while neighboring oversupplied crops struggled.',
      'Even more valuable was peace of mind: every care task, rain-hold saving, and harvest batch remained logged in his persistent farm history to guide the next season.',
      'Technology truly serves farmers when it speaks their language, respects their land, and protects every taka of effort.',
    ],
    image: '/images/farm-vegetables-harvest.jpg',
    imageAltBn: 'তাজা লাল টমেটো ও শীতকালীন সবজির ঝুড়ি হাতে হাসিমুখে বাংলাদেশি কৃষক',
    imageAltEn: 'Smiling Bangladeshi farmer holding a woven basket of freshly harvested red tomatoes and vegetables',
    imageCaptionBn: 'সঠিক তথ্য + কৃষকের অভিজ্ঞতা = নিরাপদ ফসল, কম খরচ এবং স্বনির্ভর হাসি।',
    imageCaptionEn: 'Timely data + farmer experience = resilient harvests, lower waste, and lasting prosperity.',
    insightTitleBn: 'আপনিও আজই রহিম চাচার খামার ঘুরে দেখতে পারেন',
    insightTitleEn: 'Explore Rahim’s exact farm live right now',
    insightPointsBn: [
      '১-ক্লিক লাইভ ডেমোতে রহিম চাচার বাস্তব ড্যাশবোর্ড, সেচ সিদ্ধান্ত ও জমির ম্যাপ দেখুন',
      'অথবা ২ মিনিটে ফ্রি অ্যাকাউন্ট খুলে আপনার নিজের খামার কনফিগার করুন',
    ],
    insightPointsEn: [
      'Inspect Rahim’s live workspace, plots, irrigation advice & ML scores in 1 click',
      'Or create your own free account in 2 minutes for soil or hydroponic farming',
    ],
    metricLabelBn: 'চূড়ান্ত ফলাফল',
    metricLabelEn: 'Outcome',
    metricValueBn: 'কম ঝুঁকি · বেশি নিট লাভ',
    metricValueEn: 'Lower Risk · Higher Profit',
    accent: 'violet',
    icon: Coins,
  },
];

const renderHighlightedText = (text: string) =>
  text.split(/(\*\*[^*]+\*\*)/g).map((part, idx) =>
    part.startsWith('**') && part.endsWith('**') ? (
      <strong key={idx} className="font-bold text-slate-900 dark:text-white">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    ),
  );

/* ========================================================================= */
/* FARMER SEASON JOURNEY ANIMATED VECTOR ILLUSTRATION (STORY HERO RIGHT)     */
/* ========================================================================= */
const FarmerJourneyIllustration: React.FC<{ lang: Lang }> = ({ lang }) => (
  <div className="relative overflow-hidden rounded-3xl border border-emerald-200/80 bg-gradient-to-b from-amber-50/90 via-emerald-50/70 to-sky-50/80 p-4 shadow-md shadow-emerald-900/5 dark:border-emerald-900/60 dark:from-slate-900 dark:via-slate-900 dark:to-emerald-950/50">
    {/* Floating Top Status Pills */}
    <div className="relative z-10 mb-3 flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold">
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-white/90 px-2.5 py-1 text-emerald-800 shadow-2xs dark:border-emerald-800/70 dark:bg-slate-900/90 dark:text-emerald-300">
        <Sprout className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
        {lang === 'bn' ? 'এক মৌসুম · ৬টি বাস্তব অধ্যায়' : 'One Season · 6 Chapters'}
      </span>
      <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-white/90 px-2.5 py-1 text-sky-800 shadow-2xs dark:border-sky-800/70 dark:bg-slate-900/90 dark:text-sky-300">
        <CloudRain className="h-3 w-3 text-sky-600 dark:text-sky-400" />
        {lang === 'bn' ? '>৮০% স্মার্ট সেচ নীতি' : '>80% Rain-Hold Rule'}
      </span>
    </div>

    {/* Animated Bengali Farm-to-Hydroponics Vector Scene */}
    <div className="relative overflow-hidden rounded-2xl border border-emerald-200/60 bg-gradient-to-b from-sky-100/80 via-amber-50/50 to-emerald-100/70 dark:border-slate-800 dark:from-slate-950 dark:via-slate-900 dark:to-emerald-950/60">
      <svg
        viewBox="0 0 480 270"
        className="block h-56 w-full sm:h-64"
        role="img"
        aria-label={lang === 'bn' ? 'বগুড়ার সবুজ ক্ষেত, বৃষ্টির মেঘ ও আধুনিক গ্রিনহাউসের অ্যানিমেটেড চিত্র' : 'Animated Bengali agricultural journey illustration showing fields, rain cloud, sun, and hydroponics'}
      >
        <defs>
          <linearGradient id="storySkyGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.9" />
            <stop offset="55%" stopColor="#fef9c3" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#d1fae5" stopOpacity="0.85" />
          </linearGradient>
          <linearGradient id="storyFieldBack" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#34d399" />
            <stop offset="100%" stopColor="#10b981" />
          </linearGradient>
          <linearGradient id="storyFieldFront" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#059669" />
            <stop offset="100%" stopColor="#047857" />
          </linearGradient>
        </defs>

        <rect width="480" height="270" fill="url(#storySkyGrad)" className="dark:opacity-15" />

        {/* Rotating Bengali Alpana Sun on Top-Right */}
        <g transform="translate(388 64)">
          <circle
            r="34"
            fill="none"
            stroke="#f59e0b"
            strokeWidth="1.6"
            strokeDasharray="3 6"
            opacity="0.7"
            className="heritage-alpana"
          />
          <circle r="24" fill="#fde68a" opacity="0.45" className="heritage-sun" />
          <circle r="16" fill="#f59e0b" />
        </g>

        {/* Animated Smart Rain Cloud + Gentle Raindrops (Left-Center) */}
        <g className="heritage-cloud-1" transform="translate(76 42)">
          <path
            d="M14 28h56a12 12 0 0 0 2-23.8A18 18 0 0 0 38 6a14 14 0 0 0-24 22Z"
            fill="#ffffff"
            stroke="#bae6fd"
            strokeWidth="1.5"
            className="dark:fill-slate-700 dark:stroke-slate-600"
          />
          <g stroke="#0ea5e9" strokeWidth="2.2" strokeLinecap="round" className="heritage-raindrop">
            <line x1="26" y1="36" x2="23" y2="46" />
            <line x1="42" y1="38" x2="39" y2="48" />
            <line x1="58" y1="36" x2="55" y2="46" />
          </g>
        </g>

        {/* Distant Soft Cloud */}
        <g className="heritage-cloud-2" transform="translate(230 34)" opacity="0.8">
          <path
            d="M8 20h42a8 8 0 0 0 1-15.9A12 12 0 0 0 28 3a10 10 0 0 0-20 17Z"
            fill="#ffffff"
            className="dark:fill-slate-800"
          />
        </g>

        {/* Gliding Village Birds */}
        <g className="heritage-bird" stroke="#0f766e" strokeWidth="1.7" fill="none" strokeLinecap="round">
          <path d="M190 92q5-6 10 0q5-6 10 0" />
          <path d="M216 104q4-5 8 0q4-5 8 0" />
        </g>

        {/* Rolling Green Bengal Fields */}
        <path
          d="M0 178 Q125 148 250 170 T480 164 L480 270 L0 270 Z"
          fill="url(#storyFieldBack)"
          opacity="0.88"
        />
        <path
          d="M0 202 Q155 182 310 198 T480 192 L480 270 L0 270 Z"
          fill="url(#storyFieldFront)"
        />

        {/* Animated Flowing Irrigation Channel */}
        <path
          d="M12 232 Q165 218 320 232 T470 226"
          fill="none"
          stroke="#7dd3fc"
          strokeWidth="3.5"
          strokeLinecap="round"
          className="heritage-water"
          opacity="0.85"
        />

        {/* Left: Traditional Farmer with Woven Mathal Hat + IoT Soil Probe */}
        <g transform="translate(106 140)">
          {/* Mathal Hat */}
          <path d="M-16 12 Q0 -4 16 12 Z" fill="#d97706" stroke="#92400e" strokeWidth="1.2" />
          {/* Head & Body */}
          <circle cx="0" cy="17" r="5" fill="#78350f" />
          <path d="M-7 23 L7 23 L10 44 L-10 44 Z" fill="#ecfdf5" stroke="#047857" strokeWidth="1.2" />
          {/* Lungi */}
          <path d="M-8 44 L8 44 L9 60 L-9 60 Z" fill="#0f766e" />
          {/* Small Soil Probe Beacon Beside Farmer */}
          <g transform="translate(26 32)">
            <line x1="0" y1="6" x2="0" y2="26" stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="0" cy="4" r="4" fill="#0ea5e9" />
            <circle cx="0" cy="4" r="9" fill="none" stroke="#38bdf8" strokeWidth="1.5" className="heritage-sun" />
          </g>
        </g>

        {/* Right: Sleek Modern Hydroponic Polyhouse / NFT Arch */}
        <g transform="translate(316 126)">
          <path
            d="M0 64 L0 28 Q56 -12 112 28 L112 64 Z"
            fill="#ffffff"
            fillOpacity="0.82"
            stroke="#0d9488"
            strokeWidth="2"
            className="dark:fill-slate-800/85 dark:stroke-teal-400"
          />
          {/* White NFT Channels inside Greenhouse */}
          <rect x="14" y="34" width="84" height="6" rx="3" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="0.8" />
          <rect x="14" y="48" width="84" height="6" rx="3" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="0.8" />
          {/* Lush Lettuce Leaves in Channels */}
          {[24, 42, 60, 78, 90].map((x) => (
            <g key={x}>
              <circle cx={x} cy="32" r="4.5" fill="#10b981" />
              <circle cx={x} cy="46" r="4.5" fill="#059669" />
            </g>
          ))}
        </g>

        {/* Swaying Golden Paddy Stalks on Left Foreground */}
        <g className="heritage-stalk" transform="translate(34 266)">
          <path d="M0 0 Q-8 -36 -4 -74" stroke="#fbbf24" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <ellipse cx="-6" cy="-64" rx="4" ry="8" fill="#f59e0b" transform="rotate(-18 -6 -64)" />
          <ellipse cx="-1" cy="-52" rx="4" ry="7" fill="#fbbf24" transform="rotate(14 -1 -52)" />
        </g>
        <g className="heritage-stalk heritage-stalk-delay" transform="translate(54 268)">
          <path d="M0 0 Q6 -32 10 -64" stroke="#f59e0b" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <ellipse cx="9" cy="-56" rx="3.8" ry="7.5" fill="#fbbf24" transform="rotate(18 9 -56)" />
          <ellipse cx="5" cy="-44" rx="3.5" ry="6.5" fill="#f59e0b" transform="rotate(-12 5 -44)" />
        </g>
      </svg>
    </div>

    {/* Bottom Story Journey Milestones */}
    <div className="mt-3 grid grid-cols-3 gap-2 text-center">
      <div className="rounded-xl border border-slate-200/80 bg-white/90 px-2 py-2 dark:border-slate-800 dark:bg-slate-900/90">
        <div className="font-mono-num text-xs font-extrabold text-emerald-700 dark:text-emerald-400">
          {lang === 'bn' ? '৳২,৮০০+' : '৳2,800+'}
        </div>
        <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
          {lang === 'bn' ? 'এক সেচে সাশ্রয়' : 'Saved / Rain Hold'}
        </div>
      </div>
      <div className="rounded-xl border border-slate-200/80 bg-white/90 px-2 py-2 dark:border-slate-800 dark:bg-slate-900/90">
        <div className="font-mono-num text-xs font-extrabold text-sky-700 dark:text-sky-400">
          {lang === 'bn' ? '১০৪+ ফসল' : '104+ Crops'}
        </div>
        <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
          {lang === 'bn' ? 'বাজার ও ML গাইড' : 'ML & Market Guide'}
        </div>
      </div>
      <div className="rounded-xl border border-slate-200/80 bg-white/90 px-2 py-2 dark:border-slate-800 dark:bg-slate-900/90">
        <div className="font-mono-num text-xs font-extrabold text-teal-700 dark:text-teal-400">
          {lang === 'bn' ? 'মাটি + হাইড্রো' : 'Soil + Hydro'}
        </div>
        <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
          {lang === 'bn' ? 'একই প্ল্যাটফর্মে' : 'Unified Platform'}
        </div>
      </div>
    </div>
  </div>
);

export const FarmerStoryPage: React.FC<Props> = ({
  lang,
  isAuthenticated,
  demoLoading,
  onBackHome,
  onOpenRegister,
  onOpenLogin,
  onDemoLogin,
  onOpenDashboard,
}) => {
  return (
    <div className="pb-16 sm:pb-20">
      {/* ===================================================================== */}
      {/* 1. FULL-WIDTH STORY HERO & CHAPTER JUMP NAVIGATION                    */}
      {/* ===================================================================== */}
      <section className="relative w-full overflow-hidden border-b border-slate-200/80 bg-gradient-to-b from-white via-emerald-50/40 to-white transition-colors dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-slate-950">
        <div className="saas-grid-bg pointer-events-none absolute inset-0 opacity-65" aria-hidden="true" />
        <div className="pointer-events-none absolute -right-24 -top-24 h-[26rem] w-[26rem] rounded-full bg-emerald-400/15 blur-3xl dark:bg-emerald-500/12" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-24 left-1/4 h-80 w-80 rounded-full bg-amber-300/15 blur-3xl dark:bg-teal-500/10" aria-hidden="true" />

        <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:py-16">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left Column: Story Heading, Narrative Intro & Chapter Jump Pills */}
            <div className="space-y-5 lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={onBackHome}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  {lang === 'bn' ? 'হোম পেজে ফিরুন' : 'Back to Home'}
                </button>

                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300">
                  <BookOpen className="h-3.5 w-3.5" />
                  {lang === 'bn' ? 'গল্পে গল্পে AgriPulse DSS · ৩ মিনিট' : 'Visual Farmer Story · 3 min read'}
                </span>
              </div>

              <div className="space-y-3.5">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-emerald-700 dark:text-emerald-400">
                  <MapPin className="h-3.5 w-3.5" />
                  {lang === 'bn' ? 'রহিম চাচার এক মৌসুমের বাস্তবধর্মী গল্প · বগুড়া' : 'RAHIM CHACHA’S SEASON · BOGURA, BANGLADESH'}
                </div>
                <h1 className="font-display text-3xl font-extrabold leading-[1.15] tracking-tight text-slate-900 dark:text-white sm:text-4xl lg:text-[2.85rem]">
                  {lang === 'bn' ? (
                    <>
                      একজন কৃষকের জন্য{' '}
                      <span className="bg-gradient-to-r from-emerald-700 to-teal-600 bg-clip-text text-transparent dark:from-emerald-400 dark:to-teal-300">
                        AgriPulse DSS কেন জরুরি?
                      </span>
                    </>
                  ) : (
                    <>
                      Why Every Farmer Needs{' '}
                      <span className="bg-gradient-to-r from-emerald-700 to-teal-600 bg-clip-text text-transparent dark:from-emerald-400 dark:to-teal-300">
                        AgriPulse DSS
                      </span>{' '}
                      — Told Through One Season
                    </>
                  )}
                </h1>
                <p className="max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base">
                  {lang === 'bn'
                    ? 'কঠিন প্রযুক্তিগত শব্দের বদলে ছয়টি বাস্তব অধ্যায়ে দেখুন—কীভাবে বগুড়ার সাধারণ কৃষক রহিম চাচা অনুমানের চাষ বাদ দিয়ে সঠিক ফসল বাছাই, বৃষ্টির আগে সেচ সাশ্রয় এবং আধুনিক হাইড্রোপনিক ব্যবস্থাপনায় নিজের খামারকে লাভজনক করে তুললেন।'
                    : 'Skip the technical jargon—follow six visual chapters from Bogura to see how one farmer replaced risky guesswork with timely irrigation holds, market-crash protection, and modern hydroponic tracking.'}
                </p>
              </div>

              {/* Quick Chapter Jump Pills */}
              <div className="flex flex-wrap gap-2 pt-1">
                {CHAPTERS.map((ch) => (
                  <a
                    key={ch.id}
                    href={`#${ch.id}`}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-2xs hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 transition dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:border-emerald-700 dark:hover:bg-emerald-950/60 dark:hover:text-emerald-300"
                  >
                    {lang === 'bn' ? ch.shortBn : ch.shortEn}
                  </a>
                ))}
              </div>
            </div>

            {/* Right Column: Relevant Animated Bengali Agricultural Journey Vector */}
            <div className="lg:col-span-5">
              <FarmerJourneyIllustration lang={lang} />
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-16 px-4 pt-12 sm:space-y-20 sm:px-6 sm:pt-16">
      {/* ===================================================================== */}
      {/* 2. SIX ALTERNATING SIDE-BY-SIDE VISUAL STORY CHAPTERS                 */}
      {/* ===================================================================== */}
      <div className="space-y-12 sm:space-y-16">
        {CHAPTERS.map((ch, idx) => {
          const Icon = ch.icon;
          const style = ACCENT_STYLES[ch.accent];
          const imageFirst = idx % 2 === 0;

          const imageColumn = (
            <div className="lg:col-span-6 space-y-3">
              <figure className="group overflow-hidden rounded-2xl border border-slate-200/90 bg-slate-100 shadow-md shadow-slate-200/40 dark:border-slate-800 dark:bg-slate-800 dark:shadow-black/30">
                <div className="relative aspect-[16/10] w-full overflow-hidden">
                  <img
                    src={ch.image}
                    alt={lang === 'bn' ? ch.imageAltBn : ch.imageAltEn}
                    loading={idx === 0 ? 'eager' : 'lazy'}
                    className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-slate-950/65 via-slate-950/20 to-transparent" />
                  <div className="absolute left-3.5 top-3.5 inline-flex items-center gap-1.5 rounded-full bg-white/92 px-3 py-1 text-[11px] font-extrabold text-slate-900 shadow-xs backdrop-blur-xs dark:bg-slate-900/90 dark:text-white">
                    <Icon className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    {lang === 'bn' ? ch.chapterNumBn : ch.chapterNumEn}
                  </div>
                  <div className="absolute bottom-3 left-3.5 right-3.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-white">
                    <span className="rounded-lg bg-slate-950/55 px-2.5 py-1 backdrop-blur-xs">
                      {lang === 'bn' ? ch.seasonTagBn : ch.seasonTagEn}
                    </span>
                    <span className="rounded-lg bg-emerald-700/90 px-2.5 py-1 font-bold text-white shadow-xs">
                      {lang === 'bn' ? ch.metricValueBn : ch.metricValueEn}
                    </span>
                  </div>
                </div>
              </figure>
              <p className="px-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                {lang === 'bn' ? ch.imageCaptionBn : ch.imageCaptionEn}
              </p>
            </div>
          );

          const storyColumn = (
            <div className="lg:col-span-6 flex flex-col justify-center space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold ${style.pill}`}>
                  <Icon className="h-3.5 w-3.5" />
                  {lang === 'bn' ? ch.chapterNumBn : ch.chapterNumEn} · {lang === 'bn' ? ch.seasonTagBn : ch.seasonTagEn}
                </span>
              </div>

              <h2 className="font-display text-2xl font-extrabold leading-snug tracking-tight text-slate-900 dark:text-white sm:text-[1.7rem]">
                {lang === 'bn' ? ch.titleBn : ch.titleEn}
              </h2>

              <blockquote className="rounded-xl border-l-4 border-emerald-600 bg-slate-50 px-4 py-3 text-sm font-semibold italic text-slate-700 dark:border-emerald-400 dark:bg-slate-800/60 dark:text-slate-200">
                {lang === 'bn' ? ch.quoteBn : ch.quoteEn}
              </blockquote>

              <div className="space-y-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {(lang === 'bn' ? ch.storyBn : ch.storyEn).map((para, pIdx) => (
                  <p key={pIdx}>{renderHighlightedText(para)}</p>
                ))}
              </div>

              {/* Informative AgriPulse Takeaway Box */}
              <div className={`rounded-2xl border p-4 space-y-2.5 ${style.card}`}>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-slate-900 dark:text-white">
                    <span className={`flex h-6 w-6 items-center justify-center rounded-lg ${style.iconBox}`}>
                      <Sprout className="h-3.5 w-3.5" />
                    </span>
                    {lang === 'bn' ? ch.insightTitleBn : ch.insightTitleEn}
                  </div>
                  <span className={`text-[11px] font-bold ${style.metricText}`}>
                    {lang === 'bn' ? ch.metricLabelBn : ch.metricLabelEn}
                  </span>
                </div>
                <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                  {(lang === 'bn' ? ch.insightPointsBn : ch.insightPointsEn).map((pt) => (
                    <li key={pt} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          );

          return (
            <Reveal key={ch.id} delayMs={60}>
            <article
              id={ch.id}
              className="scroll-mt-24 rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs transition hover:border-emerald-300/80 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-emerald-800/70 sm:p-8"
            >
              <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
                {imageFirst ? (
                  <>
                    {imageColumn}
                    {storyColumn}
                  </>
                ) : (
                  <>
                    <div className="order-2 lg:order-1 lg:col-span-6 flex flex-col justify-center space-y-4">
                      {storyColumn.props.children}
                    </div>
                    <div className="order-1 lg:order-2 lg:col-span-6 space-y-3">
                      {imageColumn.props.children}
                    </div>
                  </>
                )}
              </div>
            </article>
            </Reveal>
          );
        })}
      </div>

      {/* ===================================================================== */}
      {/* 3. AT-A-GLANCE COMPARISON: BEFORE VS WITH AGRIPULSE DSS               */}
      {/* ===================================================================== */}
      <Reveal>
      <section className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-8 space-y-6">
        <div className="max-w-2xl space-y-1.5">
          <div className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700 dark:text-emerald-400">
            {lang === 'bn' ? 'এক নজরে পার্থক্য' : 'AT A GLANCE'}
          </div>
          <h2 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
            {lang === 'bn'
              ? 'অনুমাননির্ভর চাষ বনাম AgriPulse DSS-সহ স্মার্ট চাষ'
              : 'Guesswork Farming vs Farming with AgriPulse DSS'}
          </h2>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <div className="rounded-2xl border border-rose-200/80 bg-rose-50/50 p-5 space-y-3 dark:border-rose-900/60 dark:bg-rose-950/25">
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-rose-900 dark:text-rose-300">
              <XCircle className="h-4 w-4 text-rose-600 dark:text-rose-400" />
              {lang === 'bn' ? 'আগে (শুধু অনুমান ও লোকমুখে শোনা)' : 'Before (Guesswork & Word of Mouth)'}
            </h3>
            <ul className="space-y-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
              {(lang === 'bn'
                ? [
                    'সবাই যা চাষ করছে তা-ই লাগানো -> হার্ভেস্টে বাজারে দাম ধস।',
                    'বৃষ্টির কয়েক ঘণ্টা আগে সেচ দিয়ে ডিজেল ও লেবার খরচ নষ্ট।',
                    'কোন জমির অংশে কতটুকু ফসল ও কী খরচ হলো তার হিসাব হারিয়ে যাওয়া।',
                    'হাইড্রোপনিকের pH, EC বা প্রতি গাছের লাভ অনুমান করা কঠিন।',
                  ]
                : [
                    'Planting whatever neighbors plant -> crowded harvest and falling prices.',
                    'Running pumps hours before rain -> wasted fuel, power, and wages.',
                    'No section-level memory of land type, care stages, or seasonal profit.',
                    'Hydroponic water parameters and unit economics left to manual notebooks.',
                  ]
              ).map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-500" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-emerald-200/90 bg-emerald-50/60 p-5 space-y-3 dark:border-emerald-900/60 dark:bg-emerald-950/30">
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-emerald-900 dark:text-emerald-300">
              <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              {lang === 'bn' ? 'AgriPulse DSS-এর সাথে (ডেটা-সমর্থিত সিদ্ধান্ত)' : 'With AgriPulse DSS (Evidence-Led Farming)'}
            </h3>
            <ul className="space-y-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
              {(lang === 'bn'
                ? [
                    'Cobweb বাজার রাডার ও ML স্কোরে আগেই নিরাপদ ও লাভজনক ফসল নির্বাচন।',
                    '>৮০% বৃষ্টির পূর্বাভাস + IoT সেন্সরে নিশ্চিত সেচ বিরতি ও সাশ্রয়।',
                    'জমি একবার কনফিগার করলেই ধরন ও মাটির তথ্য সব ফসলে অটো সংযুক্ত।',
                    'মাটির ফসল ও আধুনিক হাইড্রোপনিক—উভয়ের লাভ, গ্রেডিং ও লগ এক প্ল্যাটফর্মে।',
                  ]
                : [
                    'Cobweb market radar + ML suitability guide crop diversification early.',
                    '>80% rain-hold rule + calibrated soil sensors cut wasted irrigation.',
                    'Configure plots & sections once; terrain and soil inherit automatically.',
                    'Soil and hydroponic operations, alerts, and unit profit tracked cleanly.',
                  ]
              ).map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
      </Reveal>

      {/* ===================================================================== */}
      {/* 4. STORY ENDING CTA: EXPERIENCE RAHIM'S FARM LIVE                     */}
      {/* ===================================================================== */}
      <Reveal>
      <section className="relative overflow-hidden rounded-3xl border border-emerald-200/90 bg-gradient-to-br from-emerald-50 via-white to-teal-50/70 p-7 text-center shadow-sm dark:border-emerald-900/60 dark:from-slate-900 dark:via-slate-900 dark:to-emerald-950/40 sm:p-12">
        <div className="mx-auto max-w-2xl space-y-4">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-white px-3 py-1 text-xs font-bold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
            <Sprout className="h-3.5 w-3.5" />
            {lang === 'bn' ? 'গল্প থেকে বাস্তব অভিজ্ঞতায় আসুন' : 'TURN THE STORY INTO EXPERIENCE'}
          </div>
          <h2 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
            {lang === 'bn'
              ? 'রহিম চাচার খামারটি এখনই ১ ক্লিকে ঘুরে দেখুন—অথবা নিজের খামার শুরু করুন'
              : 'Explore Rahim Chacha’s Live Farm in 1 Click—or Start Your Own'}
          </h2>
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {lang === 'bn'
              ? 'কোনো পাসওয়ার্ড টাইপ না করেই লাইভ ডেমো অ্যাকাউন্টে ঢুকে জমির কনফিগারেশন, স্মার্ট সেচ, ML ফসল পরামর্শ ও হাইড্রোপনিক ল্যাব নিজেই যাচাই করুন।'
              : 'Step right into Rahim’s live demo workspace with zero signup friction, or create your own free account for soil and hydroponic management.'}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
            {isAuthenticated ? (
              <button
                type="button"
                onClick={onOpenDashboard}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-6 py-3 text-sm font-bold text-white shadow-md shadow-emerald-700/20 hover:bg-emerald-800 transition cursor-pointer dark:bg-emerald-600 dark:hover:bg-emerald-500"
              >
                {lang === 'bn' ? 'আমার ড্যাশবোর্ডে যান' : 'Open My Dashboard'}
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <>
                <button
                  type="button"
                  disabled={demoLoading}
                  onClick={() => onDemoLogin('rahim@farm.bd')}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-6 py-3 text-sm font-bold text-white shadow-md shadow-emerald-700/20 hover:bg-emerald-800 transition cursor-pointer disabled:opacity-60 dark:bg-emerald-600 dark:hover:bg-emerald-500"
                >
                  {demoLoading
                    ? lang === 'bn' ? 'ডেমো চালু হচ্ছে...' : 'Opening Demo...'
                    : lang === 'bn' ? 'রহিম চাচার লাইভ ডেমো দেখুন' : 'Open Rahim’s 1-Click Demo'}
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={onOpenRegister}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-slate-800 hover:bg-slate-50 transition cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                >
                  {lang === 'bn' ? 'নিজের ফ্রি খামার খুলুন' : 'Create Free Farm Account'}
                </button>
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="px-3 py-2 text-xs font-bold text-slate-600 hover:text-emerald-700 transition cursor-pointer dark:text-slate-400 dark:hover:text-emerald-400"
                >
                  {lang === 'bn' ? 'লগইন করুন' : 'Sign In'}
                </button>
              </>
            )}
          </div>
        </div>
      </section>
      </Reveal>
      </div>
    </div>
  );
};
