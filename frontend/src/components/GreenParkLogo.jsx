import React, { useState } from 'react';
import { useInventory } from '../context/InventoryContext';

/**
 * Green Park Restaurant – Official Logo Component
 * Supports:
 * 1. Custom uploaded logo or URL from settings (settings.restaurantLogo)
 * 2. Official extracted Green Park Restaurant logo (/green_park_logo.png)
 * 3. Pure SVG GP geometric monogram fallback
 */
export const GPMonogram = ({ size = 44, color = '#1E824C', bgColor = 'transparent' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 100 100"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    {bgColor !== 'transparent' && <rect width="100" height="100" fill={bgColor} rx="16" />}
    <path
      d="M 55 14 H 30 C 20 14 12 22 12 32 V 62 C 12 72 20 80 30 80 H 44"
      stroke={color}
      strokeWidth="11"
      strokeLinecap="square"
      strokeLinejoin="round"
      fill="none"
    />
    <path
      d="M 55 14 H 70 C 80 14 88 22 88 32 V 46 C 88 56 80 64 70 64 H 38"
      stroke={color}
      strokeWidth="11"
      strokeLinecap="square"
      strokeLinejoin="round"
      fill="none"
    />
    <path
      d="M 55 59 V 95"
      stroke={color}
      strokeWidth="11"
      strokeLinecap="square"
      fill="none"
    />
  </svg>
);

const GreenParkLogo = ({
  size = 'md',
  showText = true,
  collapsed = false,
  customLogoUrl = null,
  variant = 'dark',
}) => {
  const inventoryContext = useInventory();
  const settings = inventoryContext?.settings || {};
  const [imageError, setImageError] = useState(false);

  // Logo source priority: explicit prop > settings.restaurantLogo > default public logo
  const logoSrc = customLogoUrl || settings.restaurantLogo || '/green_park_logo.png';
  const restaurantName = settings.restaurantName || 'Green Park Restaurant';

  const cfg = {
    sm: { badge: 32, font: 'text-xs', sub: 'text-[9px]', gap: 'gap-2', radius: 'rounded-xl', pad: 'p-1' },
    md: { badge: 44, font: 'text-sm', sub: 'text-[10px]', gap: 'gap-2.5', radius: 'rounded-2xl', pad: 'p-1' },
    lg: { badge: 56, font: 'text-base', sub: 'text-xs', gap: 'gap-3', radius: 'rounded-2xl', pad: 'p-1.5' },
    xl: { badge: 80, font: 'text-xl', sub: 'text-sm', gap: 'gap-4', radius: 'rounded-3xl', pad: 'p-2' },
  }[size] || { badge: 44, font: 'text-sm', sub: 'text-[10px]', gap: 'gap-2.5', radius: 'rounded-2xl', pad: 'p-1' };

  const isDark = variant === 'dark';

  return (
    <div className={`flex items-center ${cfg.gap} select-none`}>
      {/* Badge container with 3D depth */}
      <div
        className={`flex-shrink-0 ${cfg.radius} ${cfg.pad} flex items-center justify-center overflow-hidden transition-all duration-300 hover:scale-105`}
        style={
          isDark
            ? {
                background: 'linear-gradient(145deg, #ffffff 0%, #f0fdf4 100%)',
                boxShadow:
                  '0 6px 20px rgba(0,0,0,0.25), 0 2px 8px rgba(30,130,76,0.35), inset 0 1px 0 rgba(255,255,255,0.9)',
                width: cfg.badge + 8,
                height: cfg.badge + 8,
              }
            : {
                background: 'linear-gradient(145deg, #16a34a 0%, #14532d 100%)',
                boxShadow:
                  '0 6px 20px rgba(22,163,74,0.4), 0 2px 8px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.2)',
                width: cfg.badge + 8,
                height: cfg.badge + 8,
              }
        }
      >
        {!imageError ? (
          <img
            src={logoSrc}
            alt={restaurantName}
            onError={() => setImageError(true)}
            className="w-full h-full object-contain filter drop-shadow-sm"
          />
        ) : (
          <GPMonogram
            size={cfg.badge}
            color={isDark ? '#1E824C' : '#ffffff'}
            bgColor="transparent"
          />
        )}
      </div>

      {/* Brand Text */}
      {showText && !collapsed && (
        <div className="flex flex-col leading-tight min-w-0">
          <span
            className={`font-extrabold tracking-tight truncate ${cfg.font} ${
              isDark ? 'text-[#14532D]' : 'text-white'
            }`}
            style={{ textShadow: isDark ? 'none' : '0 1px 4px rgba(0,0,0,0.3)' }}
          >
            {restaurantName}
          </span>
          <span
            className={`${cfg.sub} font-semibold flex items-center gap-1 ${
              isDark ? 'text-emerald-600' : 'text-emerald-300'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full flex-shrink-0 animate-pulse ${
                isDark ? 'bg-emerald-500' : 'bg-emerald-400'
              }`}
            />
            Smart Store System
          </span>
        </div>
      )}
    </div>
  );
};

export default GreenParkLogo;
