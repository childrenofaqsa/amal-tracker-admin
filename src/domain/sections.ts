import type { Section } from './types';

export type SectionMeta = {
  label: string;
  tagline: string;
  hasCount: boolean;
  verse: { text: string; source: string };
};

export const SECTION_META: Record<Section, SectionMeta> = {
  amal: {
    label: 'আমল',
    tagline: 'নেক আমলের পথে...',
    hasCount: false,
    verse: {
      text: 'নিশ্চয়ই আল্লাহ ভালোবাসেন যারা তাঁর কাছে তওবা করে এবং নিজেদেরকে পরিশুদ্ধ করে।',
      source: 'সূরা বাকারা : ২২২',
    },
  },
  azkar: {
    label: 'আযকার',
    tagline: 'আল্লাহর স্মরণে প্রশান্তি',
    hasCount: true,
    verse: { text: 'জেনে রাখো, আল্লাহর স্মরণেই অন্তরসমূহ প্রশান্ত হয়।', source: 'সূরা রা‘দ : ২৮' },
  },
  attoshuddhi: {
    label: 'আত্মশুদ্ধি',
    tagline: 'নিজেকে পরিশুদ্ধ করার পথে',
    hasCount: false,
    verse: { text: 'সে-ই সফলকাম, যে নিজেকে পরিশুদ্ধ করেছে।', source: 'সূরা আশ-শামস : ৯' },
  },
};
