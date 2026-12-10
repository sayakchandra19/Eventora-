import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Calendar, MapPin, Users } from "lucide-react";
import { formatCurrency, formatDate } from "../utils/formatters";
import StatusBadge from "./StatusBadge";

export default function EventCard({ event }) {
  const [imgError, setImgError] = useState(false);

  const availabilityStatus =
    event.availableSeats <= 0
      ? "sold_out"
      : event.availableSeats <= 20
      ? "limited"
      : "available";

  const availabilityLabel =
    event.availableSeats <= 0
      ? "Sold out"
      : `${event.availableSeats} seats left`;

  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-shadow hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
      <Link
        to={`/events/${event.id}`}
        className="block aspect-[16/9] w-full overflow-hidden bg-slate-100 dark:bg-slate-800"
      >
        {event.image && !imgError ? (
          <img
            src={event.image}
            alt={event.title}
            onError={() => setImgError(true)}
            className="h-full w-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-slate-100 text-xs font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
            No event image
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
            {event.category}
          </span>
          <StatusBadge status={availabilityStatus} label={availabilityLabel} />
        </div>

        <h3 className="mt-3 line-clamp-2 text-lg font-semibold text-slate-900 dark:text-slate-100">
          <Link
            to={`/events/${event.id}`}
            className="hover:text-blue-700 dark:hover:text-blue-400"
          >
            {event.title}
          </Link>
        </h3>

        <p className="mt-1.5 line-clamp-2 text-sm text-slate-600 dark:text-slate-400">
          {event.description}
        </p>

        <div className="mt-4 space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-slate-400 dark:text-slate-500" />
            <span>{formatDate(event.date)}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-slate-400 dark:text-slate-500" />
            <span className="truncate">
              {event.venue ? `${event.venue}, ${event.location}` : event.location}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 shrink-0 text-slate-400 dark:text-slate-500" />
            <span>
              {event.availableSeats} / {event.totalSeats} seats available
            </span>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Ticket price</p>
            <p className="text-base font-bold text-slate-900 dark:text-slate-100">
              {formatCurrency(event.price)}
            </p>
          </div>
          <Link
            to={`/events/${event.id}`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            View details
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </article>
  );
}
