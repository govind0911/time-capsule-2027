import Link from "next/link";

export const metadata = { title: "Privacy · 2027 Time Capsule" };

export default function Privacy() {
  const contact = process.env.CONTACT_EMAIL;
  return (
    <main className="paper mx-4 my-8 max-w-xl space-y-4 p-5 sm:mx-auto sm:p-6">
      <h1 className="font-head text-4xl font-semibold">Privacy</h1>
      <p>We keep your Google name, email address and picture, and what you put in your capsule, so it can be sent back to you. Photos are stored privately. We don’t sell your data or use it for advertising.</p>
      <p>Supabase stores the data and Resend sends email. Site administrators can view account names and email addresses, and export those contact details, to provide Time Capsule support and service-related updates. Administrators can also see delivery status. This admin contact list does not provide access to the private contents or photos in your capsule.</p>
      <p>Song search uses YouTube API Services. By using it you agree to the <a className="underline" href="https://www.youtube.com/t/terms">YouTube Terms of Service</a>. See also the <a className="underline" href="https://policies.google.com/privacy">Google Privacy Policy</a>.</p>
      <p>You can delete your account and data from your dashboard. If that fails, {contact ? `email ${contact}` : "contact the person who invited you"}.</p>
      <Link className="underline" href="/">Back to the desk</Link>
    </main>
  );
}
