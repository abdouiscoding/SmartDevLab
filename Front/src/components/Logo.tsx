import { Server } from 'lucide-react';
import { APP_NAME } from '../config';

export default function Logo({ size = 'md' }: { size?: 'md' | 'lg' }) {
  return (
    <div className={`logo logo--${size}`}>
      <span className="logo-mark" aria-hidden="true">
        <Server size={size === 'lg' ? 22 : 18} strokeWidth={2.2} />
      </span>
      <span className="logo-text">{APP_NAME}</span>
    </div>
  );
}
