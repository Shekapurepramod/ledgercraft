import { motion } from 'framer-motion';
import {
  ArrowLeftRight,
  BookOpen,
  Database,
  LayoutDashboard,
  ShieldCheck,
  Target,
  Upload,
  X
} from 'lucide-react';
import { ROLE_PERMISSIONS } from '../engine/security';
import type { AppRoute, UserRole } from '../types/domain';

interface SidebarProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  role: UserRole;
  onRoleChange: (role: UserRole) => void;
  anomalyCount: number;
  dbBackend: string;
  recordCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{ id: AppRoute; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'transactions', label: 'Transactions', icon: ArrowLeftRight },
  { id: 'etl', label: 'ETL Pipeline', icon: Upload },
  { id: 'budgets', label: 'Budgets & Forecast', icon: Target },
  { id: 'security', label: 'Security & Audit', icon: ShieldCheck },
  { id: 'docs', label: 'Project Report', icon: BookOpen }
];

export function Sidebar({
  activeRoute,
  onNavigate,
  role,
  onRoleChange,
  anomalyCount,
  dbBackend,
  recordCount,
  mobileOpen,
  onCloseMobile
}: SidebarProps) {
  const perm = ROLE_PERMISSIONS[role];

  return (
    <>
      <div
        className={`sidebar-backdrop ${mobileOpen ? 'open' : ''}`}
        onClick={onCloseMobile}
        aria-hidden="true"
      />
      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`} aria-label="Primary navigation">
        <div className="brand-row">
          <div className="brand-mark" aria-hidden="true">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none">
              <path d="M5 4h4.5v11.5H19V20H5V4z" fill="currentColor" />
              <circle cx="17" cy="7.5" r="3" fill="#5eead4" />
            </svg>
          </div>
          <div>
            <div className="brand-title">LedgerCraft</div>
            <div className="brand-sub">Local ETL &amp; Audit Ledger</div>
          </div>
          {mobileOpen && (
            <button
              className="icon-btn"
              style={{ marginLeft: 'auto' }}
              onClick={onCloseMobile}
              aria-label="Close navigation"
            >
              <X size={18} />
            </button>
          )}
        </div>

        <div className="nav-section-label">Workspace</div>
        <ul className="nav-list">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeRoute === id;
            return (
              <li key={id}>
                <button
                  id={`nav-${id}`}
                  type="button"
                  className={`nav-item ${active ? 'active' : ''}`}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => {
                    onNavigate(id);
                    onCloseMobile();
                  }}
                >
                  {active && (
                    <motion.span
                      layoutId="sidebar-active-pill"
                      className="nav-active-pill"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      aria-hidden="true"
                    />
                  )}
                  <Icon size={17} strokeWidth={1.9} />
                  <span>{label}</span>
                  {id === 'overview' && anomalyCount > 0 && (
                    <span className="nav-badge" title={`${anomalyCount} anomaly alert(s)`}>
                      {anomalyCount}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>

        <div className="sidebar-footer">
          <div className="role-box">
            <div className="role-label">
              <span>Demo RBAC Role</span>
              <span className="badge badge-brand" style={{ fontSize: 10, padding: '1px 6px' }}>
                {role}
              </span>
            </div>
            <select
              id="role-switcher"
              aria-label="Switch demo RBAC role"
              className="role-select"
              value={role}
              onChange={(e) => onRoleChange(e.target.value as UserRole)}
            >
              <option value="admin">Owner / Admin</option>
              <option value="accountant">Accountant</option>
              <option value="auditor">External Auditor</option>
            </select>
            <p className="role-desc">{perm.description}</p>
          </div>

          <div className="storage-pill">
            <span className="status-dot" aria-hidden="true" />
            <Database size={13} />
            <span>
              <strong>{dbBackend}</strong> · {recordCount} rows local
            </span>
          </div>
        </div>
      </aside>
    </>
  );
}
