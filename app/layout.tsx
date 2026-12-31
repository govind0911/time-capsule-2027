import "./globals.css";
export const metadata = { title: "2027 Time Capsule", description: "Today is a memory. Send it to tomorrow." };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Caveat:wght@500;600&family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600&family=DM+Sans:wght@400;500;600&display=swap" />
      </head>
      <body>{children}<footer className="py-6 text-center"><a href="/privacy" className="paper inline-block px-4 py-1 text-sm">Privacy</a></footer></body>
    </html>
  );
}
