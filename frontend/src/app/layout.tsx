import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import Providers from "@/lib/AppContext";
import Header from "@/components/Header";
import { GlobeIcon } from "@/components/ui";

export const metadata: Metadata = {
  title: "Airbnb | Holiday rentals, cabins, beach houses & more",
  description: "Find unique stays and book them in a few clicks.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>
          <Header />
          <main>{children}</main>
          <footer className="footer">
            <div className="container">
              <div className="footer-cols">
                <div>
                  <h4>Support</h4>
                  <ul>
                    <li><Link href="/messages">Help Centre</Link></li>
                    <li><Link href="/messages">Get help with a safety issue</Link></li>
                    <li><Link href="/trips">AirCover</Link></li>
                    <li><Link href="/">Anti-discrimination</Link></li>
                    <li><Link href="/">Disability support</Link></li>
                    <li><Link href="/trips">Cancellation options</Link></li>
                    <li><Link href="/messages">Report neighbourhood concern</Link></li>
                  </ul>
                </div>
                <div>
                  <h4>Hosting</h4>
                  <ul>
                    <li><Link href="/host">Airbnb your home</Link></li>
                    <li><Link href="/host/listings/new">Airbnb your hotel</Link></li>
                    <li><Link href="/experiences">Airbnb your experience</Link></li>
                    <li><Link href="/services">Airbnb your service</Link></li>
                    <li><Link href="/host">AirCover for Hosts</Link></li>
                    <li><Link href="/host">Hosting resources</Link></li>
                    <li><Link href="/messages">Community Centre</Link></li>
                    <li><Link href="/host">Hosting responsibly</Link></li>
                    <li><Link href="/host">Join a free hosting class</Link></li>
                    <li><Link href="/host">Find a co-host</Link></li>
                    <li><Link href="/host">Refer a host</Link></li>
                  </ul>
                </div>
                <div>
                  <h4>Airbnb</h4>
                  <ul>
                    <li><Link href="/">2026 Summer Release</Link></li>
                    <li><Link href="/">Newsroom</Link></li>
                    <li><Link href="/">Careers</Link></li>
                    <li><Link href="/">Investors</Link></li>
                    <li><Link href="/experiences">Refer a friend to try experiences</Link></li>
                    <li><Link href="/services">Refer a friend to try services</Link></li>
                    <li><Link href="/">Airbnb.org emergency stays</Link></li>
                  </ul>
                </div>
              </div>

              <div className="footer-bottom">
                <div className="footer-meta">
                  <span>© 2026 Airbnb, Inc.</span>
                  <span>·</span>
                  <Link href="/">Privacy</Link>
                  <span>·</span>
                  <Link href="/">Terms</Link>
                  <span>·</span>
                  <Link href="/">Company details</Link>
                </div>
                <div className="footer-locale">
                  <span className="row gap8"><GlobeIcon size={16} /> English (IN)</span>
                  <span>₹ INR</span>
                  <span className="footer-socials" aria-hidden="true">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 2a10 10 0 0 0-1.56 19.88v-6.99H7.9v-2.89h2.54V9.8c0-2.51 1.49-3.89 3.78-3.89 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.45 2.89h-2.33v6.99A10 10 0 0 0 12 2z" />
                    </svg>
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M18.24 2.25h3.31l-7.23 8.26L22.82 21.75h-6.67l-5.22-6.83-5.98 6.83H1.64l7.73-8.84L1.25 2.25h6.84l4.72 6.24 5.43-6.24zm-1.16 17.52h1.83L7.08 4.13H5.11l11.97 15.64z" />
                    </svg>
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="3" width="18" height="18" rx="5" />
                      <circle cx="12" cy="12" r="4" />
                      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                    </svg>
                  </span>
                </div>
              </div>
            </div>
          </footer>
        </Providers>
      </body>
    </html>
  );
}
