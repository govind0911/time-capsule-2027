import Link from "next/link";
import SubmitButton from "../components/ui/SubmitButton";
import { signOut } from "../lib/auth/actions";
import { getUser } from "../lib/supabase/server";
import Tin from "../components/capsule/Tin";
import Countdown from "../components/scrapbook/Countdown";
import Image from "next/image";

const desk = [
  ["✉️", "write a letter", "Tell future you who you are today."],
  ["📷", "add a photo", "Tuck in Polaroids from the year."],
  ["💿", "add your song", "The one you had on repeat."],
  ["🔮", "guess 2027", "Three predictions to check later."],
];

export default async function Home() {
  const user = await getUser();
  return (
    <main className="overflow-x-hidden pb-16 text-center">
      <header className="plank flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-left font-head text-2xl font-semibold italic">
        <span>2027 time capsule</span>
        {user ? (
          <form action={signOut} className="flex items-center gap-3 font-body text-sm font-normal not-italic">
            <Link href="/dashboard" className="paper max-w-44 truncate px-3 py-1">{user.user_metadata.full_name ?? user.email}</Link>
            <Link href="/admin" className="paper px-3 py-1 underline">Admin</Link>
            <SubmitButton busy="Logging out…" className="paper px-3 py-1 underline">Log out</SubmitButton>
          </form>
        ) : (
          <Link href="/login" className="paper px-4 py-1.5 font-body text-sm font-medium not-italic">Sign in</Link>
        )}
      </header>
      <div className="mx-auto flex max-w-xl flex-col items-center gap-8 px-5 pt-8">
        <section className="paper taped -rotate-1 px-6 py-9 sm:px-10">
          <p className="font-hand text-2xl text-clay">a note to future you</p>
          <h1 className="my-2 font-head text-[2.6rem] font-semibold leading-[1.08] sm:text-6xl">A little piece of 2026, for the you of 2027.</h1>
          <p className="mx-auto mt-4 max-w-md">Some memories deserve to wait. Write down who you are today, seal it away, and let your future self discover it.</p>
        </section>
        <Tin />
        <Countdown />
        <div className="flex flex-wrap justify-center gap-4">
          {user ? (
            <Link href="/create" className="btn">Create your time capsule</Link>
          ) : (
            <button className="btn" disabled>Create your time capsule</button>
          )}
          <a href="#how" className="btn btn-alt">How it works</a>
          {!user && <p className="paper w-full p-2 text-sm"><Link href="/login" className="underline">Sign in with Google</Link> to start your capsule.</p>}
        </div>
        <p className="paper rotate-1 px-6 py-5 font-hand text-2xl">2026 had its struggles, its lessons and its small, good days. Keep them. Then walk into 2027 hoping for more.</p>
        <section id="how" className="w-full">
          <ul className="grid grid-cols-2 gap-4">
            {desk.map(([icon, title, text], i) => (
              <li key={title} className={`paper keepsake p-4 sm:p-5 ${i % 2 ? "rotate-2" : "-rotate-2"}`}>
                <span className="text-4xl" aria-hidden>{icon}</span>
                <h2 className="mt-2 font-head text-2xl font-semibold italic">{title}</h2>
                <p className="text-sm">{text}</p>
              </li>
            ))}
          </ul>
          <p className="paper mt-6 p-4">Then close the lid. Your capsule arrives by email on 31 December 2027.</p>
        </section>
        <footer className="paper flex w-full flex-col items-center gap-2 p-5 sm:p-7">
          <p className="font-hand text-2xl">Here’s to the memories we haven’t made yet ✨</p>
          <Image src="/happy-new-year-2027.svg" alt="Anime-style New Year greeting: Happy New Year 2027" width={300} height={315} className="w-56 max-w-full animate-[sticker-bob_4s_ease-in-out_infinite] sm:w-64" />
        </footer>
      </div>
    </main>
  );
}
