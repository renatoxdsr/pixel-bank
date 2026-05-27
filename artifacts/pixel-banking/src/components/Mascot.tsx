export function Mascot({ className = "w-24 h-24", ...props }: React.SVGProps<SVGSVGElement>) {
  return (
    <svg 
      xmlns="http://www.w3.org/2000/svg" 
      viewBox="0 0 200 200" 
      className={className}
      fill="currentColor"
      {...props}
    >
      <path d="M100 20C85 20 70 30 60 45C50 60 45 75 50 95C55 115 65 130 80 145C85 150 80 170 65 180L135 180C120 170 115 150 120 145C135 130 145 115 150 95C155 75 150 60 140 45C130 30 115 20 100 20Z" fill="currentColor" />
      <circle cx="80" cy="70" r="10" fill="white" />
      <circle cx="120" cy="70" r="10" fill="white" />
      <circle cx="80" cy="70" r="4" fill="black" />
      <circle cx="120" cy="70" r="4" fill="black" />
      <path d="M90 90 Q100 100 110 90" stroke="white" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M60 45 Q50 30 40 40 Q45 55 55 60" fill="currentColor" />
      <path d="M140 45 Q150 30 160 40 Q155 55 145 60" fill="currentColor" />
      <path d="M85 140 Q100 160 115 140" fill="white" opacity="0.2" />
    </svg>
  );
}
