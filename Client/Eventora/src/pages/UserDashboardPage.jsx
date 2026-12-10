import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Calendar,
  CheckCircle2,
  Eye,
  Loader2,
  Ticket,
  Trash2,
  User,
  X,
} from "lucide-react";
import { useAuth } from "../context/authContextValue";
import { cancelBooking, getMyBookings } from "../services/bookingService";
import { getErrorMessage } from "../utils/axios";
import { formatCurrency, formatDate } from "../utils/formatters";
import StatusBadge from "../components/StatusBadge";
import { EmptyState, ErrorState, LoadingState } from "../components/StateBlocks";

const STATUS_TABS = [
  { key: "all", label: "All Bookings" },
  { key: "pending", label: "Pending" },
  { key: "confirmed", label: "Confirmed" },
  { key: "cancelled", label: "Cancelled" },
];

export default function UserDashboardPage() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [cancellingId, setCancellingId] = useState("");
  const [actionFeedback, setActionFeedback] = useState("");

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const list = await getMyBookings();
      setBookings(list);
    } catch (err) {
      setError(getErrorMessage(err, "Could not load your bookings."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    getMyBookings()
      .then((list) => {
        if (active) {
          setBookings(list);
          setError("");
        }
      })
      .catch((err) => {
        if (active) {
          setError(getErrorMessage(err, "Could not load your bookings."));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const counts = useMemo(() => {
    return bookings.reduce(
      (acc, b) => {
        acc.total += 1;
        const s = String(b.status || "pending").toLowerCase();
        if (s === "confirmed") acc.confirmed += 1;
        else if (s === "cancelled") acc.cancelled += 1;
        else acc.pending += 1;
        return acc;
      },
      { total: 0, confirmed: 0, pending: 0, cancelled: 0 }
    );
  }, [bookings]);

  const filteredBookings = useMemo(() => {
    if (activeTab === "all") return bookings;
    return bookings.filter(
      (b) => String(b.status || "pending").toLowerCase() === activeTab
    );
  }, [bookings, activeTab]);

  async function handleCancelBooking(bookingId) {
    setActionFeedback("");
    setCancellingId(bookingId);
    try {
      await cancelBooking(bookingId);
      setActionFeedback("Booking cancelled and seats restored.");
      setSelectedBooking(null);
      await loadBookings();
    } catch (err) {
      setError(getErrorMessage(err, "Unable to cancel booking."));
    } finally {
      setCancellingId("");
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header & Profile Summary */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 lg:col-span-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-slate-900 text-white dark:bg-blue-600">
                <User className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  {user?.name}
                </h1>
                <p className="text-sm text-slate-600 dark:text-slate-400">{user?.email}</p>
              </div>
            </div>
            <StatusBadge
              status={user?.isVerified ? "confirmed" : "pending"}
              label={user?.isVerified ? "Email Verified" : "Unverified"}
            />
          </div>
          <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
            <span>
              Account Role:{" "}
              <strong className="capitalize text-slate-900 dark:text-slate-100">
                {user?.role}
              </strong>
            </span>
            <Link
              to="/events"
              className="font-semibold text-blue-700 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
            >
              Browse events
            </Link>
          </div>
        </div>

        {/* Real Booking Counters */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:col-span-7">
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Total Bookings
            </p>
            <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100">
              {counts.total}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Confirmed</p>
            <p className="mt-2 text-2xl font-bold text-emerald-700 dark:text-emerald-400">
              {counts.confirmed}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Pending</p>
            <p className="mt-2 text-2xl font-bold text-amber-700 dark:text-amber-400">
              {counts.pending}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Cancelled</p>
            <p className="mt-2 text-2xl font-bold text-rose-700 dark:text-rose-400">
              {counts.cancelled}
            </p>
          </div>
        </div>
      </div>

      {actionFeedback && (
        <div className="mt-6 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{actionFeedback}</span>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                activeTab === tab.key
                  ? "bg-slate-900 text-white dark:bg-blue-600"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Bookings List */}
      <div className="mt-6">
        {loading ? (
          <LoadingState message="Loading your booking history..." />
        ) : error ? (
          <ErrorState
            title="Could not load bookings"
            message={error}
            onRetry={loadBookings}
          />
        ) : filteredBookings.length === 0 ? (
          <EmptyState
            title={
              activeTab === "all"
                ? "No bookings found"
                : `No ${activeTab} bookings`
            }
            message="Explore upcoming events on Eventora to submit your first booking request."
            action={
              <Link
                to="/events"
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
              >
                <Ticket className="h-4 w-4" />
                Browse events
              </Link>
            }
          />
        ) : (
          <div className="space-y-4">
            {filteredBookings.map((booking) => {
              const ev =
                booking.event && typeof booking.event === "object"
                  ? booking.event
                  : null;
              const eventTitle = ev?.title || "Event Record";
              const bookingRef = booking.bookingCode || booking._id;
              const isCancelled = booking.status === "cancelled";

              return (
                <div
                  key={booking._id}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-slate-700 dark:text-slate-300">
                        {bookingRef}
                      </span>
                      <StatusBadge status={booking.status} />
                      <StatusBadge
                        status={booking.paymentStatus}
                        label={`Payment: ${booking.paymentStatus}`}
                      />
                    </div>
                    <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      {eventTitle}
                    </h3>
                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
                        Booked on {formatDate(booking.bookedAt || booking.createdAt)}
                      </span>
                      <span>
                        {booking.seats} {booking.seats === 1 ? "seat" : "seats"}
                      </span>
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {formatCurrency(booking.totalAmount)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedBooking(booking)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Details
                    </button>

                    {!isCancelled && (
                      <button
                        type="button"
                        disabled={cancellingId === booking._id}
                        onClick={() => handleCancelBooking(booking._id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300 dark:hover:bg-rose-950"
                      >
                        {cancellingId === booking._id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="h-3.5 w-3.5" />
                        )}
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Individual Booking Detail Modal */}
      {selectedBooking && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="booking-detail-title"
        >
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div>
                <p className="font-mono text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {selectedBooking.bookingCode || selectedBooking._id}
                </p>
                <h2
                  id="booking-detail-title"
                  className="mt-1 text-lg font-bold text-slate-900 dark:text-slate-100"
                >
                  Booking Details
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBooking(null)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                aria-label="Close booking details"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <dl className="mt-5 space-y-3 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">Booking ID</dt>
                <dd className="font-mono text-xs text-slate-900 dark:text-slate-100">
                  {selectedBooking._id}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">Event</dt>
                <dd className="text-right font-medium text-slate-900 dark:text-slate-100">
                  {selectedBooking.event?.title || String(selectedBooking.event)}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">Seats</dt>
                <dd className="font-medium text-slate-900 dark:text-slate-100">
                  {selectedBooking.seats}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">Total Amount</dt>
                <dd className="font-bold text-slate-900 dark:text-slate-100">
                  {formatCurrency(selectedBooking.totalAmount)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">Booking Status</dt>
                <dd>
                  <StatusBadge status={selectedBooking.status} />
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">Payment Status</dt>
                <dd>
                  <StatusBadge status={selectedBooking.paymentStatus} />
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">Booked At</dt>
                <dd className="text-slate-900 dark:text-slate-100">
                  {formatDate(selectedBooking.bookedAt || selectedBooking.createdAt)}
                </dd>
              </div>
              {selectedBooking.cancelledAt && (
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500 dark:text-slate-400">Cancelled At</dt>
                  <dd className="text-slate-900 dark:text-slate-100">
                    {formatDate(selectedBooking.cancelledAt)}
                  </dd>
                </div>
              )}
            </dl>

            <div className="mt-6 flex justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
              {selectedBooking.status !== "cancelled" && (
                <button
                  type="button"
                  disabled={cancellingId === selectedBooking._id}
                  onClick={() => handleCancelBooking(selectedBooking._id)}
                  className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300 dark:hover:bg-rose-950"
                >
                  Cancel booking
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedBooking(null)}
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
