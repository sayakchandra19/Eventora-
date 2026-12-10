export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 sm:p-10">
        <p className="text-xs font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-400">
          Legal Documentation
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Terms and Conditions
        </h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Last updated: December 2026
        </p>

        <div className="mt-8 space-y-6 text-sm leading-7 text-slate-700 dark:text-slate-300">
          <section>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              1. Account Registration
            </h2>
            <p className="mt-1.5">
              Users must provide accurate registration details and verify their email address before signing in or requesting tickets on Eventora. You are responsible for safeguarding your account password and verification codes.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              2. Event Bookings & Seat Allocation
            </h2>
            <p className="mt-1.5">
              Booking requests are subject to real-time seat availability and OTP confirmation. Each confirmed or pending booking receives a unique Eventora booking reference. Seat counts are reserved when a booking request is accepted.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              3. Payment Verification & Approvals
            </h2>
            <p className="mt-1.5">
              Booking requests remain in pending status until payment verification is completed by an Eventora administrator. Eventora reserves the right to reject or cancel unpaid or invalid requests.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              4. Cancellations & Refunds
            </h2>
            <p className="mt-1.5">
              Users may cancel eligible bookings through their Eventora dashboard. Upon cancellation, reserved seats are returned to the event's available capacity, and paid bookings are marked as refunded for processing.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
