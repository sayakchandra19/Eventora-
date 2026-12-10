import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import { getEvents } from "../services/eventService";
import { getErrorMessage } from "../utils/axios";
import EventCard from "../components/EventCard";
import { EmptyState, ErrorState, LoadingState } from "../components/StateBlocks";

export default function EventsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [query, setQuery] = useState(() => searchParams.get("q") || "");
  const [selectedCategory, setSelectedCategory] = useState(
    () => searchParams.get("category") || "All"
  );
  const [selectedLocation, setSelectedLocation] = useState(
    () => searchParams.get("location") || "All"
  );
  const [availableOnly, setAvailableOnly] = useState(false);

  async function fetchAllEvents() {
    setLoading(true);
    setError("");
    try {
      const data = await getEvents();
      setEvents(data);
    } catch (err) {
      setError(getErrorMessage(err, "Unable to fetch events."));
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
          setError(getErrorMessage(err, "Unable to fetch events."));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const nextParams = {};
    if (query.trim()) nextParams.q = query.trim();
    if (selectedCategory !== "All") nextParams.category = selectedCategory;
    if (selectedLocation !== "All") nextParams.location = selectedLocation;
    setSearchParams(nextParams, { replace: true });
  }, [query, selectedCategory, selectedLocation, setSearchParams]);

  const categories = useMemo(() => {
    const unique = new Set(events.map((e) => e.category).filter(Boolean));
    return ["All", ...Array.from(unique)];
  }, [events]);

  const locations = useMemo(() => {
    const unique = new Set(events.map((e) => e.location).filter(Boolean));
    return ["All", ...Array.from(unique)];
  }, [events]);

  const filteredEvents = useMemo(() => {
    const q = query.trim().toLowerCase();
    return events.filter((event) => {
      if (selectedCategory !== "All" && event.category !== selectedCategory) {
        return false;
      }
      if (selectedLocation !== "All" && event.location !== selectedLocation) {
        return false;
      }
      if (availableOnly && event.availableSeats <= 0) {
        return false;
      }
      if (q) {
        const haystack = `${event.title} ${event.description} ${event.venue} ${event.location} ${event.category}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [events, query, selectedCategory, selectedLocation, availableOnly]);

  function resetFilters() {
    setQuery("");
    setSelectedCategory("All");
    setSelectedLocation("All");
    setAvailableOnly(false);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-slate-200 pb-6 dark:border-slate-800">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Discover Events
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
          Search upcoming events, compare ticket prices, and check remaining seats.
        </p>
      </div>

      {/* Filters Toolbar */}
      <div className="mt-6 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-5">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <label htmlFor="events-search" className="sr-only">
              Search events
            </label>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
            <input
              id="events-search"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search title, venue, or description..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
          </div>

          <div className="md:col-span-3">
            <label htmlFor="events-category" className="sr-only">
              Filter by category
            </label>
            <select
              id="events-category"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === "All" ? "All categories" : cat}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="events-location" className="sr-only">
              Filter by location
            </label>
            <select
              id="events-location"
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              {locations.map((loc) => (
                <option key={loc} value={loc}>
                  {loc === "All" ? "All locations" : loc}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between gap-2 md:col-span-2">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={availableOnly}
                onChange={(e) => setAvailableOnly(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600 dark:border-slate-700 dark:bg-slate-950"
              />
              Seats open
            </label>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              title="Reset filters"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Showing {filteredEvents.length} of {events.length} events
          </span>
        </div>
      </div>

      {/* Results Grid */}
      <div className="mt-8">
        {loading ? (
          <LoadingState message="Fetching events..." />
        ) : error ? (
          <ErrorState title="Could not load events" message={error} onRetry={fetchAllEvents} />
        ) : filteredEvents.length === 0 ? (
          <EmptyState
            title="No matching events"
            message="Try adjusting your search keywords, category, or city filter."
            action={
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500"
              >
                Clear filters
              </button>
            }
          />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredEvents.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
