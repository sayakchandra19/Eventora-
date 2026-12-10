import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, CalendarCheck2, MailCheck, Search, ShieldCheck } from "lucide-react";
import { getEvents } from "../services/eventService";
import { getErrorMessage } from "../utils/axios";
import EventCard from "../components/EventCard";
import { EmptyState, ErrorState, LoadingState } from "../components/StateBlocks";

export default function HomePage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const navigate = useNavigate();

  async function loadEvents() {
    setLoading(true);
    setError("");
    try {
      const data = await getEvents();
      setEvents(data);
    } catch (err) {
      setError(getErrorMessage(err, "Could not load events from the server."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    getEvents()
      .then((data) => {
        if (active) {
          setEvents(data);
          setError("");
        }
      })
      .catch((err) => {
        if (active) {
          setError(getErrorMessage(err, "Could not load events from the server."));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(() => {
    const map = new Map();
    for (const ev of events) {
      const cat = ev.category || "General";
      map.set(cat, (map.get(cat) || 0) + 1);
    }
    return Array.from(map.entries()).map(([name, count]) => ({ name, count }));
  }, [events]);

  const featuredEvents = useMemo(() => events.slice(0, 6), [events]);

  function handleSearchSubmit(e) {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    navigate(trimmed ? `/events?q=${encodeURIComponent(trimmed)}` : "/events");
  }

  return (
    <div>
      {/* Hero Discovery Section */}
      <section className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-400">
              Eventora Ticketing Platform
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-4xl">
              Discover live events and book verified tickets
            </h1>
            <p className="mt-4 text-base leading-7 text-slate-600 dark:text-slate-400">
              Browse upcoming concerts, conferences, workshops, and community gatherings with real-time seat availability and email OTP booking verification.
            </p>

            <form
              onSubmit={handleSearchSubmit}
              className="mt-7 flex flex-col gap-3 sm:flex-row"
            >
              <label htmlFor="home-event-search" className="sr-only">
                Search events
              </label>
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                <input
                  id="home-event-search"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by event name, venue, or city..."
                  className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
              >
                Explore events
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>

          <div className="mt-10 grid gap-4 border-t border-slate-100 pt-8 dark:border-slate-800 sm:grid-cols-3">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                <CalendarCheck2 className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Live seat counts
                </h2>
                <p className="mt-0.5 text-xs leading-5 text-slate-600 dark:text-slate-400">
                  Availability is checked directly against event capacity before booking.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                <MailCheck className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  OTP verified requests
                </h2>
                <p className="mt-0.5 text-xs leading-5 text-slate-600 dark:text-slate-400">
                  Registrations and ticket bookings are confirmed using one-time email codes.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Track every booking
                </h2>
                <p className="mt-0.5 text-xs leading-5 text-slate-600 dark:text-slate-400">
                  Monitor pending, confirmed, and cancelled bookings from your dashboard.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Section */}
      {categories.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                Browse by category
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Filter upcoming events across available categories.
              </p>
            </div>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
            {categories.map((cat) => (
              <Link
                key={cat.name}
                to={`/events?category=${encodeURIComponent(cat.name)}`}
                className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-800 transition-colors hover:border-blue-600 hover:text-blue-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-blue-500 dark:hover:text-blue-400"
              >
                <span>{cat.name}</span>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {cat.count}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Featured Events Section */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              Upcoming events
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Events currently open for discovery and ticket requests.
            </p>
          </div>
          <Link
            to="/events"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
          >
            View all events
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <LoadingState message="Loading upcoming events..." />
        ) : error ? (
          <ErrorState title="Could not load events" message={error} onRetry={loadEvents} />
        ) : featuredEvents.length === 0 ? (
          <EmptyState
            title="No events scheduled yet"
            message="Check back soon as organizers publish new events on Eventora."
          />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featuredEvents.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
