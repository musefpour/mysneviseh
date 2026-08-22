import type { ReactNode } from 'react'
import type { EditorLocale } from './editorLocale'

function Flag({ children, viewBox = '0 0 21 15' }: { children: ReactNode; viewBox?: string }) {
  return (
    <svg className="editor-flag" viewBox={viewBox} aria-hidden>
      {children}
    </svg>
  )
}

export function LocaleFlag({ locale }: { locale: EditorLocale }) {
  switch (locale) {
    case 'fa':
      return (
        <Flag>
          <rect width="21" height="5" fill="#239F40" />
          <rect y="5" width="21" height="5" fill="#fff" />
          <rect y="10" width="21" height="5" fill="#DA0000" />
          <g fill="#DA0000" transform="translate(10.5 7.5)">
            <path d="M0-2.22C-1.18-1.18-1.62-.05-1.12 1.02c.28-.62.68-.95 1.12-1.08.44.13.84.46 1.12 1.08C1.62-.05 1.18-1.18 0-2.22z" />
            <path d="M-1.28.22c-.58.82-.32 1.78.62 2.08-.38-.72-.58-1.32-.62-2.08z" />
            <path d="M1.28.22c.58.82.32 1.78-.62 2.08.38-.72.58-1.32.62-2.08z" />
            <rect x="-0.18" y="-0.42" width="0.36" height="2.58" rx="0.08" />
          </g>
        </Flag>
      )
    case 'en':
      return (
        <Flag viewBox="0 0 60 30">
          <rect width="60" height="30" fill="#012169" />
          <path d="M0 0 L60 30 M60 0 L0 30" stroke="#fff" strokeWidth="10" />
          <path d="M0 0 L60 30 M60 0 L0 30" stroke="#C8102E" strokeWidth="4" />
          <path d="M30 0 V30 M0 15 H60" stroke="#fff" strokeWidth="16" />
          <path d="M30 0 V30 M0 15 H60" stroke="#C8102E" strokeWidth="10" />
        </Flag>
      )
    case 'ar':
      return (
        <Flag>
          <rect width="21" height="15" fill="#006C35" />
          <path d="M4 10.5 H16.5" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" />
          <path
            d="M15.4 9.4 L17 10.5 L15.4 11.6"
            fill="none"
            stroke="#fff"
            strokeWidth="1.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Flag>
      )
    case 'zh':
      return (
        <Flag>
          <rect width="21" height="15" fill="#DE2910" />
          <g fill="#FFDE00">
            <polygon points="4.2,2.2 5,4.8 2.5,3.2 5.9,3.2 3.4,4.8" />
            <polygon points="8.4,1.6 8.7,2.6 7.7,2 8.7,2 7.8,2.6" transform="rotate(18 8.2 2.1)" />
            <polygon points="9.6,3.4 9.9,4.4 8.9,3.8 9.9,3.8 9,4.4" transform="rotate(36 9.4 3.9)" />
            <polygon points="9.6,5.8 9.9,6.8 8.9,6.2 9.9,6.2 9,6.8" transform="rotate(36 9.4 6.3)" />
            <polygon points="8.2,7.4 8.5,8.4 7.5,7.8 8.5,7.8 7.6,8.4" transform="rotate(18 8 7.9)" />
          </g>
        </Flag>
      )
    case 'hi':
      return (
        <Flag>
          <rect width="21" height="5" fill="#FF9933" />
          <rect y="5" width="21" height="5" fill="#fff" />
          <rect y="10" width="21" height="5" fill="#138808" />
          <circle cx="10.5" cy="7.5" r="1.7" fill="none" stroke="#000080" strokeWidth="0.45" />
          <circle cx="10.5" cy="7.5" r="0.28" fill="#000080" />
        </Flag>
      )
    case 'es':
      return (
        <Flag>
          <rect width="21" height="15" fill="#AA151B" />
          <rect y="4" width="21" height="7" fill="#F1BF00" />
        </Flag>
      )
    case 'fr':
      return (
        <Flag>
          <rect width="7" height="15" fill="#002395" />
          <rect x="7" width="7" height="15" fill="#fff" />
          <rect x="14" width="7" height="15" fill="#ED2939" />
        </Flag>
      )
    case 'bn':
      return (
        <Flag>
          <rect width="21" height="15" fill="#006A4E" />
          <circle cx="9.2" cy="7.5" r="3.4" fill="#F42A41" />
        </Flag>
      )
    case 'pt':
      return (
        <Flag>
          <rect width="21" height="15" fill="#FF0000" />
          <rect width="8.4" height="15" fill="#006600" />
          <circle cx="8.4" cy="7.5" r="2.4" fill="#FFD700" />
          <circle cx="8.4" cy="7.5" r="1.5" fill="#fff" />
        </Flag>
      )
    case 'ru':
      return (
        <Flag>
          <rect width="21" height="5" fill="#fff" />
          <rect y="5" width="21" height="5" fill="#0039A6" />
          <rect y="10" width="21" height="5" fill="#D52B1E" />
        </Flag>
      )
    case 'ur':
      return (
        <Flag>
          <rect width="21" height="15" fill="#01411C" />
          <rect width="5.2" height="15" fill="#fff" />
          <circle cx="13.2" cy="7.5" r="2.6" fill="#fff" />
          <circle cx="14.1" cy="7.1" r="2.15" fill="#01411C" />
          <polygon points="16.6,5.4 17.1,6.8 15.6,6 17.6,6 16.1,6.8" fill="#fff" />
        </Flag>
      )
    case 'id':
      return (
        <Flag>
          <rect width="21" height="7.5" fill="#CE1126" />
          <rect y="7.5" width="21" height="7.5" fill="#fff" />
        </Flag>
      )
    case 'de':
      return (
        <Flag>
          <rect width="21" height="5" fill="#000" />
          <rect y="5" width="21" height="5" fill="#DD0000" />
          <rect y="10" width="21" height="5" fill="#FFCE00" />
        </Flag>
      )
    case 'ja':
      return (
        <Flag>
          <rect width="21" height="15" fill="#fff" />
          <circle cx="10.5" cy="7.5" r="3.4" fill="#BC002D" />
        </Flag>
      )
    case 'tr':
      return (
        <Flag>
          <rect width="21" height="15" fill="#E30A17" />
          <circle cx="8.2" cy="7.5" r="3.1" fill="#fff" />
          <circle cx="9.3" cy="7.5" r="2.45" fill="#E30A17" />
          <polygon points="12.4,5.2 13.1,7 11.3,6 13.5,6 11.7,7" fill="#fff" />
        </Flag>
      )
    case 'ko':
      return (
        <Flag>
          <rect width="21" height="15" fill="#fff" />
          <circle cx="10.5" cy="7.5" r="3.1" fill="#CD2E3A" />
          <path d="M7.4 7.5 A3.1 3.1 0 0 0 13.6 7.5 A1.55 1.55 0 0 1 10.5 7.5 A1.55 1.55 0 0 0 7.4 7.5" fill="#0047A0" />
        </Flag>
      )
    case 'vi':
      return (
        <Flag>
          <rect width="21" height="15" fill="#DA251D" />
          <polygon points="10.5,3.2 11.6,6.6 15.2,6.6 12.3,8.7 13.4,12.1 10.5,10 7.6,12.1 8.7,8.7 5.8,6.6 9.4,6.6" fill="#FFCD00" />
        </Flag>
      )
    case 'it':
      return (
        <Flag>
          <rect width="7" height="15" fill="#009246" />
          <rect x="7" width="7" height="15" fill="#fff" />
          <rect x="14" width="7" height="15" fill="#CE2B37" />
        </Flag>
      )
    case 'th':
      return (
        <Flag>
          <rect width="21" height="15" fill="#A51931" />
          <rect y="2.5" width="21" height="10" fill="#F4F5F8" />
          <rect y="5" width="21" height="5" fill="#2D2A4A" />
        </Flag>
      )
  }
}
