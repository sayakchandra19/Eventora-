import { Link } from "react-router-dom";
import { Ticket } from "lucide-react";

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-3">
          <div>
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-slate-900 dark:text-slate-100"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white dark:bg-blue-600">
                <Ticket className="h-4 w-4" />
              </span>
              <span className="text-base font-bold tracking-tight">Eventora</span>
            </Link>
            <p className="mt-3 max-w-xs text-sm leading-6 text-slate-600 dark:text-slate-400">
              Event discovery and verified ticket booking built for transparent seat availability and booking management.
            </p>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-slate-100">
              Platform
            </h2>
            <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <Link to="/events" className="hover:text-slate-900 dark:hover:text-slate-100">
                  Browse Events
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-slate-900 dark:hover:text-slate-100">
                  My Bookings
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-slate-900 dark:hover:text-slate-100">
                  Sign in
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-slate-900 dark:hover:text-slate-100">
                  Register
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-slate-100">
              Legal
            </h2>
            <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <Link
                  to="/privacy-policy"
                  className="hover:text-slate-900 dark:hover:text-slate-100"
                >
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="hover:text-slate-900 dark:hover:text-slate-100">
                  Terms and Conditions
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-2 border-t border-slate-200 pt-6 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400 sm:flex-row sm:items-center">
          <p>&copy; 2026 Eventora. All rights reserved.</p>
          <p>Making every event memorable.</p>
        </div>
      </div>
    </footer>
  );
}
