'use client';

import Link from 'next/link';

import { BackButton } from './BackButton';
import { Wordmark } from './BrandMark';
import { LogoutButton } from './LogoutButton';
import { SettingsButton } from './SettingsButton';
import { useSite } from './SiteProvider';
import { ThemeToggle } from './ThemeToggle';

interface MobileHeaderProps {
  showBackButton?: boolean;
}

const MobileHeader = ({ showBackButton = false }: MobileHeaderProps) => {
  const { siteName } = useSite();
  return (
    <header className='md:hidden depth-panel relative z-10 w-full bg-white border-b border-gray-200 dark:bg-gray-900 dark:border-gray-800'>
      <div className='h-12 flex items-center justify-between px-4'>
        {/* 左侧：返回按钮和设置按钮 */}
        <div className='flex items-center gap-2'>
          {showBackButton && <BackButton />}
          <SettingsButton />
        </div>

        {/* 右侧按钮 */}
        <div className='flex items-center gap-2'>
          <LogoutButton />
          <ThemeToggle />
        </div>
      </div>

      {/* 中间：Logo（绝对居中） */}
      <div className='absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2'>
        <Link
          href='/'
          className='block rounded-md hover:opacity-80 transition-opacity'
        >
          <Wordmark
            name={siteName}
            className='text-base'
            moonClassName='h-4 w-4'
          />
        </Link>
      </div>
    </header>
  );
};

export default MobileHeader;
