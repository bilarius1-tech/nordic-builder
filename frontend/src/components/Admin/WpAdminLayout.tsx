import type { ReactNode } from 'react'
import NbIcon from '@components/UI/NbIcon'

export type AdminNavItem<TTab extends string> = {
  key: TTab
  label: string
  iconClass?: string
}

type Props<TTab extends string> = {
  brand?: {
    title: string
    subtitle?: string
  }
  tab: TTab
  nav: Array<AdminNavItem<TTab>>
  onTabChange: (tab: TTab) => void
  rightActions?: ReactNode
  notices?: ReactNode
  children: ReactNode
}

export default function WpAdminLayout<TTab extends string>({
  brand = { title: 'Admin', subtitle: undefined },
  tab,
  nav,
  onTabChange,
  rightActions,
  notices,
  children,
}: Props<TTab>) {
  const active = nav.find((n) => n.key === tab)

  return (
    <div className="nb-admin-shell">
      <aside className="nb-admin-sidebar">
        <div className="nb-admin-brand">
          <div className="nb-admin-brandMark">NB</div>
          <div className="min-w-0">
            <div className="nb-admin-brandTitle">{brand.title}</div>
            {brand.subtitle ? <div className="nb-admin-brandSubtitle">{brand.subtitle}</div> : null}
          </div>
        </div>

        <nav className="nb-admin-nav">
          {nav.map((item) => {
            const isActive = item.key === tab
            return (
              <button
                key={item.key}
                type="button"
                className={"nb-admin-navItem " + (isActive ? 'is-active' : '')}
                onClick={() => onTabChange(item.key)}
              >
                {item.iconClass ? <NbIcon icon={item.iconClass} className="nb-admin-navIcon" size={16} aria-hidden="true" /> : null}
                <span className="nb-admin-navLabel">{item.label}</span>
              </button>
            )
          })}
        </nav>
      </aside>

      <div className="nb-admin-main">
        <header className="nb-admin-topbar">
          <div className="nb-admin-topbarInner">
            <div className="min-w-0">
              <div className="nb-admin-pageTitle">{active?.label || 'Admin'}</div>
            </div>
            <div className="nb-admin-topbarActions">{rightActions}</div>
          </div>
        </header>

        <main className="nb-admin-content">
          {notices ? <div className="nb-admin-notices">{notices}</div> : null}
          {children}
        </main>
      </div>
    </div>
  )
}
