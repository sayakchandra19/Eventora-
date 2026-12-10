export default function PrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 sm:p-10">
        <p className="text-xs font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-400">
          Legal Documentation
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Privacy Policy
        </h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Last updated: December 2026
        </p>

        <div className="mt-8 space-y-6 text-sm leading-7 text-slate-700 dark:text-slate-300">
          <section>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              1. Information We Collect
            </h2>
            <p className="mt-1.5">
              When you register on Eventora, we collect your name, email address, and an encrypted password hash. When you request tickets, we store your booking reference, selected event, seat count, and payment verification status.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              2. Email OTP Verification
            </h2>
            <p className="mt-1.5">
              We use one-time passwords (OTPs) delivered to your registered email address to verify account ownership, confirm booking requests, and authorize password resets. Verification codes expire after 5 minutes and are stored securely as hashes.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              3. How We Use Your Data
            </h2>
            <p className="mt-1.5">
              Your information is used strictly to authenticate your account, manage event seat availability, process booking confirmations or cancellations, and deliver transactional booking emails. Eventora does not sell your personal information to third parties.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              4. Data Retention & Security
            </h2>
            <p className="mt-1.5">
              Authentication tokens are validated via JWT, passwords are salted and hashed with bcrypt, and expired OTP records are removed automatically. You may cancel pending or confirmed bookings from your personal dashboard in accordance with our Terms and Conditions.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
