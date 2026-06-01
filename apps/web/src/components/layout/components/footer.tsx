import { Fragment, useMemo } from 'react'
import Link from 'next/link'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import { useSystemConfig } from '@/hooks/use-system-config'

interface FooterLink {
  text: string
  href: string
}

interface FooterColumnProps {
  title: string
  links: FooterLink[]
}

interface FooterProps {
  logo?: string
  name?: string
  columns?: FooterColumnProps[]
  copyright?: string
  className?: string
  compact?: boolean
}

function FooterLinkItem(props: { link: FooterLink }) {
  const { t } = useTranslation()
  const isExternal = props.link.href.startsWith('http')
  const label = t(props.link.text)

  if (isExternal) {
    return (
      <a
        href={props.link.href}
        target='_blank'
        rel='noopener noreferrer'
        className='text-muted-foreground hover:text-foreground text-sm transition-colors duration-200'
      >
        {label}
      </a>
    )
  }

  return (
    <Link
      href={props.link.href}
      className='text-muted-foreground hover:text-foreground text-sm transition-colors duration-200'
    >
      {label}
    </Link>
  )
}

export function Footer(props: FooterProps) {
  const { t } = useTranslation()
  const {
    systemName,
    logo: systemLogo,
    footerHtml,
    icp,
    copyright: systemCopyright,
  } = useSystemConfig()

  const displayLogo = systemLogo || props.logo || '/logo.png'
  const displayName = systemName || props.name || 'alanbulan-admin'
  const currentYear = new Date().getFullYear()

  const fallbackColumns = useMemo<FooterColumnProps[]>(
    () => [],
    []
  )

  const displayColumns = props.columns ?? fallbackColumns

  const hasContent = footerHtml || icp || systemCopyright || props.copyright || displayColumns.length > 0
  const displayCopyright = props.copyright || systemCopyright

  if (!hasContent && props.compact) {
    return (
      <footer
        className={cn('border-border/40 relative z-10 border-t', props.className)}
      >
        <div className='text-muted-foreground/40 flex items-center justify-center px-4 py-2 text-xs'>
          {displayName}
        </div>
      </footer>
    )
  }

  if (footerHtml) {
    return (
      <footer
        className={cn(
          'border-border/40 relative z-10 border-t',
          props.className
        )}
      >
        <div className={cn('mx-auto w-full', props.compact ? 'px-4 py-3' : 'max-w-6xl px-6 py-5')}>
          <div className={cn(
            'flex flex-col items-center justify-between gap-4',
            props.compact
              ? ''
              : 'bg-muted/20 border-border/50 rounded-2xl border px-4 py-4 backdrop-blur-sm sm:flex-row sm:px-5'
          )}>
            <div
              className='custom-footer text-muted-foreground min-w-0 text-center text-sm sm:text-left'
              dangerouslySetInnerHTML={{ __html: footerHtml }}
            />
            {icp && (
              <div className={cn(
                'text-muted-foreground/45 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs',
                props.compact
                  ? ''
                  : 'border-border/60 w-full border-t pt-4 sm:w-auto sm:justify-end sm:border-t-0 sm:border-l sm:pt-0 sm:pl-5'
              )}>
                <span>{icp}</span>
              </div>
            )}
          </div>
        </div>
      </footer>
    )
  }

  if (props.compact) {
    return (
      <footer
        className={cn('border-border/40 relative z-10 border-t', props.className)}
      >
        <div className='text-muted-foreground/40 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 px-4 py-2 text-xs'>
          {displayCopyright ? (
            <span>&copy; {currentYear} {displayCopyright}</span>
          ) : (
            <span>{displayName}</span>
          )}
          {icp && (
            <>
              <span aria-hidden='true' className='text-muted-foreground/30'>·</span>
              <span>{icp}</span>
            </>
          )}
        </div>
      </footer>
    )
  }

  return (
    <footer
      className={cn('border-border/40 relative z-10 border-t', props.className)}
    >
      <div className='mx-auto max-w-6xl px-6 py-12 md:py-16'>
        <div className='flex flex-col justify-between gap-10 md:flex-row md:gap-16'>
          <div className='shrink-0'>
            <Link href='/' className='group flex items-center gap-2.5'>
              <img
                src={displayLogo}
                alt={displayName}
                className='size-7 rounded-lg object-contain'
              />
              <span className='text-sm font-semibold tracking-tight'>
                {displayName}
              </span>
            </Link>
            <p className='text-muted-foreground/60 mt-3 max-w-[200px] text-xs leading-relaxed'>
              {t('Powerful API Management Platform')}
            </p>
          </div>

          {displayColumns.length > 0 && (
            <div className='grid grid-cols-3 gap-8 md:gap-16'>
              {displayColumns.map((column, index) => (
                <div key={index}>
                  <p className='text-muted-foreground/50 mb-3 text-xs font-medium tracking-wider uppercase'>
                    {t(column.title)}
                  </p>
                  <ul className='space-y-2.5'>
                    {column.links.map((link, linkIndex) => (
                      <li key={linkIndex}>
                        <FooterLinkItem link={link} />
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className='border-border/30 mt-12 flex flex-col items-center justify-between gap-x-3 gap-y-2 border-t pt-6 sm:flex-row'>
          <div className='text-muted-foreground/40 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs sm:justify-start'>
            {displayCopyright ? (
              <span>
                &copy; {currentYear} {displayCopyright}
              </span>
            ) : (
              <span>&copy; {currentYear} {displayName}</span>
            )}
            {icp && (
              <>
                <span aria-hidden='true' className='text-muted-foreground/30'>·</span>
                <span>{icp}</span>
              </>
            )}
          </div>
        </div>
      </div>
    </footer>
  )
}
