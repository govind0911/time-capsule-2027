import Link from "next/link";

export const metadata = { title: "Terms of Service · 2027 Time Capsule" };

export default function Terms() {
  return (
    <main className="paper mx-4 my-8 max-w-xl space-y-4 p-5 sm:mx-auto sm:p-6">
      <h1 className="font-head text-4xl font-semibold">Terms of Service</h1>
      <p className="text-sm opacity-70">Last updated: December 31, 2026</p>

      <p>Welcome to 2027 Time Capsule. By using this website, you agree to these terms.</p>

      <h2 className="font-head text-xl font-semibold">Using the service</h2>
      <p>You may use the service to create and store a personal time capsule. Keep your Google account secure and provide accurate information. Do not misuse the website, interfere with its operation, attempt to access another person’s account or capsule, or upload content that you do not have the right to use.</p>

      <h2 className="font-head text-xl font-semibold">Your content</h2>
      <p>You remain responsible for the text, photos and other content you submit. You retain your rights to that content. You give this service permission to store and process it only as needed to operate the time capsule features you use.</p>

      <h2 className="font-head text-xl font-semibold">Privacy</h2>
      <p>Your capsule is intended to be private and protected by account access controls. Please read our <Link className="underline" href="/privacy">Privacy Policy</Link> for details about information handling and third-party services.</p>

      <h2 className="font-head text-xl font-semibold">Future delivery</h2>
      <p>If you choose future email delivery, we will make reasonable efforts to send your capsule on the selected date. Delivery depends on the availability of this service and third-party email providers, so a delivery time or successful receipt cannot be guaranteed.</p>

      <h2 className="font-head text-xl font-semibold">Availability and changes</h2>
      <p>The service may change, become temporarily unavailable, or be discontinued. We may update these terms when the service changes. The latest version will be posted on this page.</p>

      <h2 className="font-head text-xl font-semibold">Contact</h2>
      <p>For questions or support, use the support email shown on the Google sign-in consent screen.</p>

      <Link className="underline" href="/">Back to the desk</Link>
    </main>
  );
}
