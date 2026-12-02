import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-[calc(88px_+_max(28px,env(safe-area-inset-bottom)))] md:bottom-4 left-4 z-40 inline-flex items-center gap-2 rounded-2xl bg-[#2B2111] border border-[#F59E0B]/40 px-3.5 py-2 text-xs font-medium text-[#FDE68A] shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#FBBF24] shrink-0" />
      <span>Offline režim · Deník běží z mezipaměti</span>
    </div>
  );
};
