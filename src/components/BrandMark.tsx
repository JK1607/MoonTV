import { Moon } from 'lucide-react';

interface WordmarkProps {
  name: string;
  className?: string;
  moonClassName?: string;
}

/** 新月圖案，和電視 App 的 banner 相同 */
export const Crescent = ({ className = '' }: { className?: string }) => (
  <Moon
    aria-hidden
    className={`fill-brand-400 text-brand-400 ${className}`}
    strokeWidth={1}
  />
);

/** 網站字標：名稱有兩個字以上時，最後一個字用月光金 */
export const Wordmark = ({
  name,
  className = '',
  moonClassName = 'h-5 w-5',
}: WordmarkProps) => {
  const words = name.trim().split(/\s+/);
  const last = words.length > 1 ? words.pop() : undefined;

  return (
    <span
      className={`inline-flex items-center gap-2 whitespace-nowrap font-wordmark font-bold tracking-wide text-gray-900 dark:text-white ${className}`}
    >
      <Crescent className={`flex-shrink-0 ${moonClassName}`} />
      <span>
        {words.join(' ')}
        {last && (
          <span className='text-brand-600 dark:text-brand-400'> {last}</span>
        )}
      </span>
    </span>
  );
};
