import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

export function ConnectivityStatus() {
  const [online, setOnline] = useState(() => navigator.onLine);

  useEffect(() => {
    const markOnline = () => setOnline(true);
    const markOffline = () => setOnline(false);
    window.addEventListener('online', markOnline);
    window.addEventListener('offline', markOffline);
    return () => {
      window.removeEventListener('online', markOnline);
      window.removeEventListener('offline', markOffline);
    };
  }, []);

  if (online) return null;

  return (
    <div className="connectivity-banner" role="status" aria-live="polite">
      <WifiOff size={16} />
      Você está sem conexão. Os dados voltarão a ser atualizados quando a internet retornar.
    </div>
  );
}
