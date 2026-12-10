import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Loader2,
  Mail,
  MapPin,
  Ticket,
  Users,
} from "lucide-react";
import { useAuth } from "../context/authContextValue";
import { getEventById } from "../services/eventService";
import { createBooking, sendBookingOtp } from "../services/bookingService";
import { getErrorMessage } from "../utils/axios";
import { formatCurrency, formatDateTime } from "../utils/formatters";
import StatusBadge from "../components/StatusBadge";
import { ErrorState, LoadingState } from "../components/StateBlocks";

export default function EventDetailsPage() {
  const { id } = useParams();
  const location = useLocation();
  const { isAuthenticated, user } = useAuth();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [imgError, setImgError] = useState(false);

  const [seats, setSeats] = useState(1);
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [submittingBooking, setSubmittingBooking] = useState(false);
  const [bookingError, setBookingError] = useState("");
  const [otpNotice, setOtpNotice] = useState("");
  const [confirmedResult, setConfirmedResult] = useState(null);

  const loadEvent = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getEventById(id);
      setEvent(data);
    } catch (err) {
      setError(getErrorMessage(err, "Unable to load event details."));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    let active = true;
    getEventById(id)
      .then((data) => {
        if (active) {
          setEvent(data);
          setError("");
        }
      })
      .catch((err) => {
        if (active) {
          setError(getErrorMessage(err, "Unable to load event details."));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  async function handleSendOtp() {
    setBookingError("");
    setOtpNotice("");
    setSendingOtp(true);
    try {
      const res = await sendBookingOtp();
      setOtpSent(true);
      setOtpNotice(
        res?.message || `Verification OTP sent to ${user?.email || "your email"}.`
      );
    } catch (err) {
      setBookingError(getErrorMessage(err, "Failed to send booking OTP."));
    } finally {
      setSendingOtp(false);
    }
  }

  async function handleBookingSubmit(e) {
    e.preventDefault();
    setBookingError("");

    const trimmedOtp = otp.trim();
    if (!/^\d{6}$/.test(trimmedOtp)) {
      setBookingError("Please enter the 6-digit verification code sent to your email.");
      return;
    }

    if (seats < 1 || (event && seats > event.availableSeats)) {
      setBookingError("Selected seat count exceeds available seats.");
      return;
    }

    setSubmittingBooking(true);
    try {
      const res = await createBooking({
        eventId: event.id,
        otp: trimmedOtp,
        seats,
      });
      setConfirmedResult(res?.booking || res);
      setOtp("");
      setOtpSent(false);
      await loadEvent();
    } catch (err) {
      setBookingError(getErrorMessage(err, "Unable to complete booking request."));
    } finally {
      setSubmittingBooking(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <LoadingState message="Loading event details..." />
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <Link
          to="/events"
          className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to events
        </Link>
        <ErrorState
          title="Event unavailable"
          message={error || "The requested event could not be found."}
          onRetry={loadEvent}
        />
      </div>
    );
  }

  const isSoldOut = event.availableSeats <= 0;
  const maxSelectableSeats = Math.max(1, Math.min(event.availableSeats, 20));
  const totalAmount = event.price * seats;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/events"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to all events
      </Link>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Main Event Info */}
        <div className="lg:col-span-7">
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <div className="aspect-[16/9] w-full bg-slate-100 dark:bg-slate-800">
              {event.image && !imgError ? (
                <img
                  src={event.image}
                  alt={event.title}
                  onError={() => setImgError(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-sm text-slate-500 dark:text-slate-400">
                  No event banner provided
                </div>
              )}
            </div>

            <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  {event.category}
                </span>
                <StatusBadge
                  status={
                    isSoldOut
                      ? "sold_out"
                      : event.availableSeats <= 20
                      ? "limited"
                      : "available"
                  }
                  label={
                    isSoldOut
                      ? "Sold out"
                      : `${event.availableSeats} seats available`
                  }
                />
              </div>

              <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
                {event.title}
              </h1>

              <div className="mt-6 grid gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/60 sm:grid-cols-2">
                <div className="flex items-start gap-3">
                  <Calendar className="mt-0.5 h-5 w-5 shrink-0 text-blue-700 dark:text-blue-400" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      Date & Time
                    </p>
                    <p className="mt-0.5 text-sm font-medium text-slate-900 dark:text-slate-100">
                      {formatDateTime(event.date, event.time)}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-blue-700 dark:text-blue-400" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      Venue & Location
                    </p>
                    <p className="mt-0.5 text-sm font-medium text-slate-900 dark:text-slate-100">
                      {event.venue ? `${event.venue}, ${event.location}` : event.location}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Users className="mt-0.5 h-5 w-5 shrink-0 text-blue-700 dark:text-blue-400" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      Seat Capacity
                    </p>
                    <p className="mt-0.5 text-sm font-medium text-slate-900 dark:text-slate-100">
                      {event.availableSeats} remaining of {event.totalSeats} total
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Ticket className="mt-0.5 h-5 w-5 shrink-0 text-blue-700 dark:text-blue-400" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      Ticket Price
                    </p>
                    <p className="mt-0.5 text-sm font-medium text-slate-900 dark:text-slate-100">
                      {formatCurrency(event.price)} per seat
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-6">
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  About this event
                </h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-7 text-slate-600 dark:text-slate-400">
                  {event.description}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Booking Request Card */}
        <div className="lg:col-span-5">
          <div className="sticky top-24 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              Request Tickets
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Bookings require one-time email OTP verification before submission.
            </p>

            {confirmedResult ? (
              <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-5 dark:border-emerald-800 dark:bg-emerald-950/50">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-400" />
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      Booking request submitted
                    </h3>
                    <p className="mt-1 text-xs text-slate-700 dark:text-slate-300">
                      A confirmation email has been sent to {user?.email}.
                    </p>
                  </div>
                </div>

                <dl className="mt-4 space-y-2 border-t border-emerald-200 pt-4 text-xs dark:border-emerald-800">
                  <div className="flex justify-between">
                    <dt className="text-slate-600 dark:text-slate-400">Booking Reference</dt>
                    <dd className="font-mono font-bold text-slate-900 dark:text-slate-100">
                      {confirmedResult.bookingCode || confirmedResult._id}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-600 dark:text-slate-400">Seats Booked</dt>
                    <dd className="font-semibold text-slate-900 dark:text-slate-100">
                      {confirmedResult.seats}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-600 dark:text-slate-400">Total Amount</dt>
                    <dd className="font-semibold text-slate-900 dark:text-slate-100">
                      {formatCurrency(confirmedResult.totalAmount)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-slate-600 dark:text-slate-400">Booking Status</dt>
                    <dd>
                      <StatusBadge status={confirmedResult.status || "pending"} />
                    </dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-slate-600 dark:text-slate-400">Payment Status</dt>
                    <dd>
                      <StatusBadge status={confirmedResult.paymentStatus || "pending"} />
                    </dd>
                  </div>
                </dl>

                <div className="mt-5 flex flex-col gap-2 sm:flex-row">
                  <Link
                    to="/dashboard"
                    className="flex-1 rounded-lg bg-slate-900 px-4 py-2.5 text-center text-sm font-medium text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500"
                  >
                    Go to My Bookings
                  </Link>
                  <button
                    type="button"
                    onClick={() => setConfirmedResult(null)}
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    Book again
                  </button>
                </div>
              </div>
            ) : isSoldOut ? (
              <div className="mt-6 rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300">
                No seats remain for this event. Check back later if any cancellations free up seats.
              </div>
            ) : !isAuthenticated ? (
              <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-800/60">
                <p className="text-sm text-slate-700 dark:text-slate-300">
                  Sign in with your verified Eventora account to request tickets and receive your booking OTP.
                </p>
                <div className="mt-4 flex gap-3">
                  <Link
                    to="/login"
                    state={{ from: location }}
                    className="flex-1 rounded-lg bg-blue-700 px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
                  >
                    Sign in to book
                  </Link>
                  <Link
                    to="/register"
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    Register
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleBookingSubmit} className="mt-6 space-y-5">
                <div>
                  <label
                    htmlFor="booking-seats"
                    className="block text-sm font-medium text-slate-700 dark:text-slate-300"
                  >
                    Number of seats
                  </label>
                  <input
                    id="booking-seats"
                    type="number"
                    min={1}
                    max={maxSelectableSeats}
                    value={seats}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setSeats(
                        Number.isFinite(val)
                          ? Math.max(1, Math.min(maxSelectableSeats, val))
                          : 1
                      );
                    }}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm dark:border-slate-800 dark:bg-slate-800/60">
                  <div className="flex justify-between text-slate-600 dark:text-slate-400">
                    <span>
                      {formatCurrency(event.price)} x {seats}{" "}
                      {seats === 1 ? "seat" : "seats"}
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {formatCurrency(totalAmount)}
                    </span>
                  </div>
                </div>

                <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                      Email Verification Code
                    </span>
                    <button
                      type="button"
                      onClick={handleSendOtp}
                      disabled={sendingOtp}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                    >
                      {sendingOtp ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Mail className="h-3.5 w-3.5" />
                      )}
                      {otpSent ? "Resend OTP" : "Send Booking OTP"}
                    </button>
                  </div>

                  {otpNotice && (
                    <p className="mt-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
                      {otpNotice}
                    </p>
                  )}

                  <label htmlFor="booking-otp" className="sr-only">
                    6-digit booking OTP
                  </label>
                  <input
                    id="booking-otp"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                    placeholder="Enter 6-digit OTP from email"
                    className="mt-2.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm tracking-widest text-slate-900 placeholder:font-sans placeholder:tracking-normal placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
                  />
                </div>

                {bookingError && (
                  <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300">
                    {bookingError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submittingBooking}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-800 disabled:opacity-60 dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  {submittingBooking && <Loader2 className="h-4 w-4 animate-spin" />}
                  {submittingBooking ? "Submitting booking..." : "Confirm booking request"}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
