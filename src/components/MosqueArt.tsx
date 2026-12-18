export function MosqueArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 320 140" className={className} aria-hidden fill="currentColor">
      <rect x="18" y="40" width="10" height="100" rx="2" />
      <path d="M23 18l7 22H16z" />
      <rect x="292" y="40" width="10" height="100" rx="2" />
      <path d="M297 18l7 22h-14z" />
      <rect x="70" y="70" width="8" height="70" rx="2" />
      <path d="M74 54l5 16h-10z" />
      <rect x="242" y="70" width="8" height="70" rx="2" />
      <path d="M246 54l5 16h-10z" />
      <path d="M160 22c-36 10-56 38-56 70h112c0-32-20-60-56-70z" />
      <rect x="156" y="8" width="8" height="16" rx="3" />
      <path d="M100 92h120v48H100z" />
      <path d="M86 104c0-14 10-24 22-24s22 10 22 24zM190 104c0-14 10-24 22-24s22 10 22 24z" />
      <path d="M84 104h48v36H84zM188 104h48v36h-48z" />
      <path d="M0 132h320v8H0z" />
    </svg>
  );
}
