import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Edit3,
  Info,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import {
  createEvent,
  deleteEvent,
  getEvents,
  updateEvent,
} from "../services/eventService";
import { confirmBooking, getAllBookings } from "../services/bookingService";
import { getErrorMessage } from "../utils/axios";
import { formatCurrency, formatDate, toDateInputValue } from "../utils/formatters";
import StatusBadge from "../components/StatusBadge";
import { EmptyState, ErrorState, LoadingState } from "../components/StateBlocks";

const EMPTY_FORM = {
  title: "",
  description: "",
  date: "",
  time: "18:00",
  location: "",
  venue: "",
  price: "",
  image: "",
  category: "",
  totalSeats: "",
  availableSeats: "",
};

const ADMIN_TABS = [
  { key: "overview", label: "Overview & Analytics", icon: BarChart3 },
  { key: "events", label: "Event Management", icon: CalendarDays },
  { key: "bookings", label: "Booking Approvals & Payments", icon: ShieldCheck },
];

export default function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState("overview");

  // Events state
  const [events, setEvents] = useState([]);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [eventsError, setEventsError] = useState("");

  // All bookings state (from GET /api/bookings)
  const [bookings, setBookings] = useState([]);
  const [loadingBookings, setLoadingBookings] = useState(true);
  const [bookingsError, setBookingsError] = useState("");
  const [bookingSearch, setBookingSearch] = useState("");
  const [bookingStatusFilter, setBookingStatusFilter] = useState("all");
  const [updatingBookingId, setUpdatingBookingId] = useState("");

  const [bannerMessage, setBannerMessage] = useState("");

  // Event modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editingEventId, setEditingEventId] = useState("");
  const [formState, setFormState] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [savingEvent, setSavingEvent] = useState(false);

  // Delete confirmation modal state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deletingEvent, setDeletingEvent] = useState(false);

  // Manual booking ID verification state
  const [bookingIdInput, setBookingIdInput] = useState("");
  const [paymentStatusInput, setPaymentStatusInput] = useState("paid");
  const [confirmingBooking, setConfirmingBooking] = useState(false);
  const [bookingActionError, setBookingActionError] = useState("");
  const [updatedBooking, setUpdatedBooking] = useState(null);

  const loadEvents = useCallback(async () => {
    setLoadingEvents(true);
    setEventsError("");
    try {
      const list = await getEvents();
      setEvents(list);
    } catch (err) {
      setEventsError(getErrorMessage(err, "Unable to fetch events."));
    } finally {
      setLoadingEvents(false);
    }
  }, []);

  const loadBookings = useCallback(async () => {
    setLoadingBookings(true);
    setBookingsError("");
    try {
      const list = await getAllBookings();
      setBookings(list);
    } catch (err) {
      setBookingsError(getErrorMessage(err, "Unable to fetch bookings."));
    } finally {
      setLoadingBookings(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    getEvents()
      .then((list) => {
        if (active) {
          setEvents(list);
          setEventsError("");
        }
      })
      .catch((err) => {
        if (active) {
          setEventsError(getErrorMessage(err, "Unable to fetch events."));
        }
      })
      .finally(() => {
        if (active) setLoadingEvents(false);
      });

    getAllBookings()
      .then((list) => {
        if (active) {
          setBookings(list);
          setBookingsError("");
        }
      })
      .catch((err) => {
        if (active) {
          setBookingsError(getErrorMessage(err, "Unable to fetch bookings."));
        }
      })
      .finally(() => {
        if (active) setLoadingBookings(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const analytics = useMemo(() => {
    let totalCapacity = 0;
    let totalRemaining = 0;
    const categoryMap = new Map();

    for (const ev of events) {
      const cap = Math.max(0, Number(ev.totalSeats) || 0);
      const rem = Math.max(0, Number(ev.availableSeats) || 0);
      totalCapacity += cap;
      totalRemaining += rem;
      const cat = ev.category || "General";
      const prev = categoryMap.get(cat) || { category: cat, count: 0 };
      categoryMap.set(cat, { category: cat, count: prev.count + 1 });
    }

    let confirmedBookings = 0;
    let pendingBookings = 0;
    let cancelledBookings = 0;
    let verifiedRevenue = 0;
    const perEventStats = new Map();

    for (const b of bookings) {
      const status = String(b.status || "pending").toLowerCase();
      if (status === "confirmed") confirmedBookings += 1;
      else if (status === "cancelled") cancelledBookings += 1;
      else pendingBookings += 1;

      const isPaid = b.paymentStatus === "paid" && status !== "cancelled";
      const amount = Number(b.totalAmount) || 0;
      if (isPaid) {
        verifiedRevenue += amount;
      }

      const evObj = b.event && typeof b.event === "object" ? b.event : null;
      const evId = evObj?._id || String(b.event || "");
      const evTitle = evObj?.title || "Unknown Event";
      if (evId) {
        const prev = perEventStats.get(evId) || {
          id: evId,
          title: evTitle,
          bookings: 0,
          tickets: 0,
          revenue: 0,
        };
        perEventStats.set(evId, {
          ...prev,
          bookings: prev.bookings + 1,
          tickets: prev.tickets + (Number(b.seats) || 0),
          revenue: prev.revenue + (isPaid ? amount : 0),
        });
      }
    }

    return {
      totalEvents: events.length,
      totalCapacity,
      totalRemaining,
      totalBookings: bookings.length,
      confirmedBookings,
      pendingBookings,
      cancelledBookings,
      verifiedRevenue,
      categories: Array.from(categoryMap.values()),
      eventPerformance: Array.from(perEventStats.values()).sort(
        (a, b) => b.bookings - a.bookings
      ),
    };
  }, [events, bookings]);

  const filteredBookings = useMemo(() => {
    const q = bookingSearch.trim().toLowerCase();
    return bookings.filter((b) => {
      const status = String(b.status || "pending").toLowerCase();
      if (bookingStatusFilter !== "all" && status !== bookingStatusFilter) {
        return false;
      }
      if (q) {
        const ref = String(b.bookingCode || b._id || "").toLowerCase();
        const userName = String(b.user?.name || "").toLowerCase();
        const userEmail = String(b.user?.email || "").toLowerCase();
        const eventTitle = String(b.event?.title || "").toLowerCase();
        if (
          !ref.includes(q) &&
          !userName.includes(q) &&
          !userEmail.includes(q) &&
          !eventTitle.includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [bookings, bookingSearch, bookingStatusFilter]);

  function openCreateModal() {
    setEditingEventId("");
    setFormState(EMPTY_FORM);
    setFormError("");
    setFormOpen(true);
  }

  function openEditModal(ev) {
    setEditingEventId(ev.id);
    setFormState({
      title: ev.title || "",
      description: ev.description || "",
      date: toDateInputValue(ev.date),
      time: ev.time || "",
      location: ev.location || "",
      venue: ev.venue || "",
      price: String(ev.price ?? ""),
      image: ev.image || "",
      category: ev.category || "",
      totalSeats: String(ev.totalSeats ?? ""),
      availableSeats: String(ev.availableSeats ?? ""),
    });
    setFormError("");
    setFormOpen(true);
  }

  async function handleEventSubmit(e) {
    e.preventDefault();
    setFormError("");
    setBannerMessage("");

    if (
      !formState.title.trim() ||
      !formState.description.trim() ||
      !formState.date ||
      !formState.location.trim() ||
      !formState.venue.trim() ||
      !formState.category.trim() ||
      !formState.totalSeats
    ) {
      setFormError("Please fill in all required event fields.");
      return;
    }

    const numericPrice = Number(formState.price);
    if (!Number.isFinite(numericPrice) || numericPrice < 0) {
      setFormError("Ticket price must be a valid non-negative number.");
      return;
    }

    const payload = {
      title: formState.title.trim(),
      description: formState.description.trim(),
      date: new Date(formState.date).toISOString(),
      time: formState.time.trim(),
      location: formState.location.trim(),
      venue: formState.venue.trim(),
      price: numericPrice,
      ticketPrice: numericPrice,
      image: formState.image.trim(),
      imageUrl: formState.image.trim(),
      catagory: formState.category.trim(),
      category: formState.category.trim(),
      totalSeats: String(formState.totalSeats).trim(),
      availableSeats: String(
        formState.availableSeats || formState.totalSeats
      ).trim(),
    };

    setSavingEvent(true);
    try {
      if (editingEventId) {
        const res = await updateEvent(editingEventId, payload);
        setBannerMessage(res.message || "Event updated successfully.");
      } else {
        const res = await createEvent(payload);
        setBannerMessage(res.message || "Event created successfully.");
      }
      setFormOpen(false);
      await loadEvents();
    } catch (err) {
      setFormError(getErrorMessage(err, "Unable to save event."));
    } finally {
      setSavingEvent(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeletingEvent(true);
    setBannerMessage("");
    try {
      await deleteEvent(deleteTarget.id);
      setBannerMessage(`Deleted "${deleteTarget.title}".`);
      setDeleteTarget(null);
      await loadEvents();
    } catch (err) {
      setEventsError(getErrorMessage(err, "Unable to delete event."));
      setDeleteTarget(null);
    } finally {
      setDeletingEvent(false);
    }
  }

  async function handleQuickPaymentUpdate(bookingId, paymentStatus) {
    setBookingActionError("");
    setBannerMessage("");
    setUpdatingBookingId(bookingId);
    try {
      const res = await confirmBooking(bookingId, paymentStatus);
      setBannerMessage(res?.message || "Booking status updated successfully.");
      await loadBookings();
    } catch (err) {
      setBookingActionError(getErrorMessage(err, "Failed to update booking status."));
    } finally {
      setUpdatingBookingId("");
    }
  }

  async function handleBookingStatusSubmit(e) {
    e.preventDefault();
    setBookingActionError("");
    setUpdatedBooking(null);

    const trimmedId = bookingIdInput.trim();
    if (!trimmedId) {
      setBookingActionError("Enter a valid MongoDB Booking ID.");
      return;
    }

    setConfirmingBooking(true);
    try {
      const res = await confirmBooking(trimmedId, paymentStatusInput);
      setUpdatedBooking(res?.booking || res);
      await loadBookings();
    } catch (err) {
      setBookingActionError(getErrorMessage(err, "Failed to update booking status."));
    } finally {
      setConfirmingBooking(false);
    }
  }

  const inputClass =
    "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500";

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 dark:border-slate-800 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-400">
            Admin Console
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Eventora Administration
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Manage events, monitor real booking analytics, and verify payments.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              loadEvents();
              loadBookings();
            }}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            <Plus className="h-4 w-4" />
            Create event
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="mt-6 flex flex-wrap gap-2">
        {ADMIN_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                active
                  ? "bg-slate-900 text-white dark:bg-blue-600"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {bannerMessage && (
        <div className="mt-6 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{bannerMessage}</span>
        </div>
      )}

      {/* TAB 1: Overview & Analytics */}
      {activeTab === "overview" && (
        <div className="mt-8 space-y-8">
          {loadingEvents || loadingBookings ? (
            <LoadingState message="Loading real-time dashboard analytics..." />
          ) : eventsError || bookingsError ? (
            <ErrorState
              title="Unable to load dashboard analytics"
              message={eventsError || bookingsError}
              onRetry={() => {
                loadEvents();
                loadBookings();
              }}
            />
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Total Events
                  </p>
                  <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100">
                    {analytics.totalEvents}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Total Bookings
                  </p>
                  <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100">
                    {analytics.totalBookings}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Confirmed Bookings
                  </p>
                  <p className="mt-2 text-2xl font-bold text-emerald-700 dark:text-emerald-400">
                    {analytics.confirmedBookings}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Pending Requests
                  </p>
                  <p className="mt-2 text-2xl font-bold text-amber-700 dark:text-amber-400">
                    {analytics.pendingBookings}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Verified Revenue
                  </p>
                  <p className="mt-2 text-2xl font-bold text-blue-700 dark:text-blue-400">
                    {formatCurrency(analytics.verifiedRevenue)}
                  </p>
                </div>
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
                  <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    Booking Status Breakdown
                  </h2>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Calculated from all records in GET /api/bookings
                  </p>
                  {analytics.totalBookings === 0 ? (
                    <p className="mt-6 text-sm text-slate-500 dark:text-slate-400">
                      No booking records yet.
                    </p>
                  ) : (
                    <div className="mt-5 space-y-4">
                      {[
                        {
                          label: "Confirmed",
                          count: analytics.confirmedBookings,
                          color: "bg-emerald-600",
                        },
                        {
                          label: "Pending",
                          count: analytics.pendingBookings,
                          color: "bg-amber-500",
                        },
                        {
                          label: "Cancelled",
                          count: analytics.cancelledBookings,
                          color: "bg-rose-600",
                        },
                      ].map((row) => {
                        const pct = Math.round(
                          (row.count / Math.max(1, analytics.totalBookings)) * 100
                        );
                        return (
                          <div key={row.label}>
                            <div className="flex justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                              <span>{row.label}</span>
                              <span>
                                {row.count} ({pct}%)
                              </span>
                            </div>
                            <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-md bg-slate-100 dark:bg-slate-800">
                              <div
                                className={`h-full rounded-md ${row.color}`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
                  <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    Event Performance
                  </h2>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Tickets requested and verified revenue per event
                  </p>
                  {analytics.eventPerformance.length === 0 ? (
                    <p className="mt-6 text-sm text-slate-500 dark:text-slate-400">
                      No event booking data yet.
                    </p>
                  ) : (
                    <div className="mt-5 space-y-3">
                      {analytics.eventPerformance.slice(0, 6).map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-4 rounded-lg border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-800/50"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-slate-900 dark:text-slate-100">
                              {item.title}
                            </p>
                            <p className="text-slate-500 dark:text-slate-400">
                              {item.bookings} bookings, {item.tickets} tickets
                            </p>
                          </div>
                          <span className="shrink-0 font-bold text-slate-900 dark:text-slate-100">
                            {formatCurrency(item.revenue)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 2: Event Management */}
      {activeTab === "events" && (
        <div className="mt-8 space-y-4">
          <div className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-white p-4 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" />
            <span>
              Publish and unpublish toggles are omitted because the backend Event schema does not include an isPublished or status field. Create, edit, and delete connect directly to /api/events.
            </span>
          </div>

          {loadingEvents ? (
            <LoadingState message="Loading events..." />
          ) : eventsError ? (
            <ErrorState title="Could not load events" message={eventsError} onRetry={loadEvents} />
          ) : events.length === 0 ? (
            <EmptyState
              title="No events created"
              message="Create your first event to list it on Eventora."
              action={
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  Create event
                </button>
              }
            />
          ) : (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-sm dark:divide-slate-800">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
                    <tr>
                      <th className="px-5 py-3.5">Event</th>
                      <th className="px-5 py-3.5">Category</th>
                      <th className="px-5 py-3.5">Date</th>
                      <th className="px-5 py-3.5">Price</th>
                      <th className="px-5 py-3.5">Seats</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {events.map((ev) => (
                      <tr key={ev.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="px-5 py-4">
                          <p className="font-semibold text-slate-900 dark:text-slate-100">
                            {ev.title}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {ev.venue ? `${ev.venue}, ${ev.location}` : ev.location}
                          </p>
                        </td>
                        <td className="px-5 py-4">
                          <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                            {ev.category}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-xs text-slate-600 dark:text-slate-400">
                          {formatDate(ev.date)}
                        </td>
                        <td className="px-5 py-4 font-semibold text-slate-900 dark:text-slate-100">
                          {formatCurrency(ev.price)}
                        </td>
                        <td className="px-5 py-4 text-xs text-slate-700 dark:text-slate-300">
                          {ev.availableSeats} / {ev.totalSeats}
                        </td>
                        <td className="px-5 py-4 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openEditModal(ev)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(ev)}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300 dark:hover:bg-rose-950"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Booking Approvals & Payments */}
      {activeTab === "bookings" && (
        <div className="mt-8 space-y-6">
          {/* Search, Status Filter, and Refresh Toolbar */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-5">
            <div className="grid gap-3 md:grid-cols-12">
              <div className="relative md:col-span-6">
                <label htmlFor="admin-booking-search" className="sr-only">
                  Search bookings
                </label>
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                <input
                  id="admin-booking-search"
                  type="text"
                  value={bookingSearch}
                  onChange={(e) => setBookingSearch(e.target.value)}
                  placeholder="Search by user name, email, event, or booking reference..."
                  className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
                />
              </div>

              <div className="md:col-span-4">
                <label htmlFor="admin-booking-filter" className="sr-only">
                  Filter by booking status
                </label>
                <select
                  id="admin-booking-filter"
                  value={bookingStatusFilter}
                  onChange={(e) => setBookingStatusFilter(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  <option value="all">All booking statuses</option>
                  <option value="pending">Pending</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>

              <div className="flex justify-end md:col-span-2">
                <button
                  type="button"
                  onClick={loadBookings}
                  disabled={loadingBookings}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  <RefreshCw className={`h-4 w-4 ${loadingBookings ? "animate-spin" : ""}`} />
                  Refresh
                </button>
              </div>
            </div>
          </div>

          {bookingActionError && (
            <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <p>{bookingActionError}</p>
            </div>
          )}

          {/* All Bookings Table */}
          {loadingBookings ? (
            <LoadingState message="Loading all user bookings..." />
          ) : bookingsError ? (
            <ErrorState
              title="Could not load bookings"
              message={bookingsError}
              onRetry={loadBookings}
            />
          ) : filteredBookings.length === 0 ? (
            <EmptyState
              title={
                bookings.length === 0
                  ? "No bookings recorded yet"
                  : "No bookings match your search"
              }
              message={
                bookings.length === 0
                  ? "User ticket requests will appear here once submitted."
                  : "Try clearing your search text or selecting a different status filter."
              }
            />
          ) : (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-sm dark:divide-slate-800">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
                    <tr>
                      <th className="px-4 py-3.5">Reference</th>
                      <th className="px-4 py-3.5">User</th>
                      <th className="px-4 py-3.5">Event</th>
                      <th className="px-4 py-3.5">Tickets</th>
                      <th className="px-4 py-3.5">Booked Date</th>
                      <th className="px-4 py-3.5">Status</th>
                      <th className="px-4 py-3.5">Payment</th>
                      <th className="px-4 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {filteredBookings.map((b) => {
                      const isRowBusy = updatingBookingId === b._id;
                      const canConfirm =
                        b.status !== "confirmed" && b.status !== "cancelled";
                      return (
                        <tr
                          key={b._id}
                          className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                        >
                          <td className="px-4 py-3.5">
                            <p className="font-mono text-xs font-bold text-slate-900 dark:text-slate-100">
                              {b.bookingCode || b._id}
                            </p>
                            <p className="font-mono text-[11px] text-slate-400 dark:text-slate-500">
                              {b._id}
                            </p>
                          </td>
                          <td className="px-4 py-3.5">
                            <p className="font-medium text-slate-900 dark:text-slate-100">
                              {b.user?.name || "Unknown user"}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {b.user?.email || "No email"}
                            </p>
                          </td>
                          <td className="px-4 py-3.5">
                            <p className="font-medium text-slate-900 dark:text-slate-100">
                              {b.event?.title || "Event removed"}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {formatCurrency(b.totalAmount)}
                            </p>
                          </td>
                          <td className="px-4 py-3.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                            {b.seats}
                          </td>
                          <td className="px-4 py-3.5 text-xs text-slate-600 dark:text-slate-400">
                            {formatDate(b.bookedAt || b.createdAt)}
                          </td>
                          <td className="px-4 py-3.5">
                            <StatusBadge status={b.status} />
                          </td>
                          <td className="px-4 py-3.5">
                            <StatusBadge status={b.paymentStatus} />
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {canConfirm && (
                                <button
                                  type="button"
                                  disabled={isRowBusy}
                                  onClick={() => handleQuickPaymentUpdate(b._id, "paid")}
                                  className="rounded-lg bg-blue-700 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60 dark:bg-blue-600 dark:hover:bg-blue-500"
                                >
                                  {isRowBusy ? "Saving..." : "Confirm"}
                                </button>
                              )}
                              {b.status === "pending" && b.paymentStatus !== "failed" && (
                                <button
                                  type="button"
                                  disabled={isRowBusy}
                                  onClick={() => handleQuickPaymentUpdate(b._id, "failed")}
                                  className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300"
                                >
                                  Mark Failed
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setBookingIdInput(b._id);
                                  setPaymentStatusInput(b.paymentStatus || "paid");
                                }}
                                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                              >
                                Inspect
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Manual Booking Payment Verification Form */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Update Payment Verification by Booking ID
            </h2>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Calls{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 dark:bg-slate-800 dark:text-slate-200">
                PUT /api/bookings/:id/confirm
              </code>{" "}
              (clicking Inspect on any row above prefills its ID).
            </p>

            <form
              onSubmit={handleBookingStatusSubmit}
              className="mt-4 grid gap-3 sm:grid-cols-12"
            >
              <div className="sm:col-span-6">
                <label htmlFor="admin-booking-id" className="sr-only">
                  Booking ID
                </label>
                <input
                  id="admin-booking-id"
                  type="text"
                  required
                  value={bookingIdInput}
                  onChange={(e) => setBookingIdInput(e.target.value)}
                  placeholder="Enter MongoDB Booking _id"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
                />
              </div>

              <div className="sm:col-span-3">
                <label htmlFor="admin-payment-status" className="sr-only">
                  Payment Status
                </label>
                <select
                  id="admin-payment-status"
                  value={paymentStatusInput}
                  onChange={(e) => setPaymentStatusInput(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  <option value="paid">Paid (confirms booking)</option>
                  <option value="pending">Pending</option>
                  <option value="failed">Failed</option>
                  <option value="refunded">Refunded</option>
                </select>
              </div>

              <div className="sm:col-span-3">
                <button
                  type="submit"
                  disabled={confirmingBooking}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60 dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  {confirmingBooking && <Loader2 className="h-4 w-4 animate-spin" />}
                  Update status
                </button>
              </div>
            </form>

            {updatedBooking && (
              <div className="mt-4 flex flex-wrap items-center gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs dark:border-emerald-800 dark:bg-emerald-950/50">
                <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                  {updatedBooking.bookingCode || updatedBooking._id}
                </span>
                <StatusBadge status={updatedBooking.status} />
                <StatusBadge status={updatedBooking.paymentStatus} />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Create / Edit Event Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="event-modal-title"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
              <h2
                id="event-modal-title"
                className="text-lg font-bold text-slate-900 dark:text-slate-100"
              >
                {editingEventId ? "Edit Event" : "Create New Event"}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {formError && (
              <div className="mt-4 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <p>{formError}</p>
              </div>
            )}

            <form onSubmit={handleEventSubmit} className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Title *
                </label>
                <input
                  type="text"
                  required
                  value={formState.title}
                  onChange={(e) => setFormState({ ...formState, title: e.target.value })}
                  className={inputClass}
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Description *
                </label>
                <textarea
                  rows={3}
                  required
                  value={formState.description}
                  onChange={(e) =>
                    setFormState({ ...formState, description: e.target.value })
                  }
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Category *
                </label>
                <input
                  type="text"
                  required
                  value={formState.category}
                  onChange={(e) => setFormState({ ...formState, category: e.target.value })}
                  placeholder="Music, Tech, Art..."
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Date & Time *
                </label>
                <input
                  type="datetime-local"
                  required
                  value={formState.date}
                  onChange={(e) => setFormState({ ...formState, date: e.target.value })}
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  City *
                </label>
                <input
                  type="text"
                  required
                  value={formState.location}
                  onChange={(e) => setFormState({ ...formState, location: e.target.value })}
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Venue *
                </label>
                <input
                  type="text"
                  required
                  value={formState.venue}
                  onChange={(e) => setFormState({ ...formState, venue: e.target.value })}
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Ticket Price (INR) *
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  value={formState.price}
                  onChange={(e) => setFormState({ ...formState, price: e.target.value })}
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Total Seats *
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={formState.totalSeats}
                  onChange={(e) =>
                    setFormState({ ...formState, totalSeats: e.target.value })
                  }
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Available Seats
                </label>
                <input
                  type="number"
                  min={0}
                  value={formState.availableSeats}
                  onChange={(e) =>
                    setFormState({ ...formState, availableSeats: e.target.value })
                  }
                  placeholder="Defaults to total seats"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Display Time Label
                </label>
                <input
                  type="text"
                  value={formState.time}
                  onChange={(e) => setFormState({ ...formState, time: e.target.value })}
                  placeholder="18:00"
                  className={inputClass}
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Banner Image URL
                </label>
                <input
                  type="url"
                  value={formState.image}
                  onChange={(e) => setFormState({ ...formState, image: e.target.value })}
                  placeholder="https://..."
                  className={inputClass}
                />
              </div>

              <div className="mt-2 flex justify-end gap-3 border-t border-slate-100 pt-4 dark:border-slate-800 sm:col-span-2">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEvent}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60 dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  {savingEvent && <Loader2 className="h-4 w-4 animate-spin" />}
                  {editingEventId ? "Save changes" : "Create event"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Event Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-modal-title"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <h2
              id="delete-modal-title"
              className="text-lg font-bold text-slate-900 dark:text-slate-100"
            >
              Delete Event
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Are you sure you want to permanently delete{" "}
              <strong className="text-slate-900 dark:text-slate-100">
                {deleteTarget.title}
              </strong>
              ? This action cannot be undone.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingEvent}
                onClick={handleConfirmDelete}
                className="inline-flex items-center gap-2 rounded-lg bg-rose-700 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-800 disabled:opacity-60"
              >
                {deletingEvent && <Loader2 className="h-4 w-4 animate-spin" />}
                Delete event
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
