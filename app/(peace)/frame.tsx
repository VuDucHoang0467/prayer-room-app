"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpLeft, ArrowUpRight } from "lucide-react";
import { MusicControl } from "../music";
import { Brand } from "../brand";
import { MotionSwitch, useMotion } from "../sky/motion";

export default function PeaceFrame({
  children,
}: {
  children: React.ReactNode;
}) {
  const path = usePathname();
  const motion = useMotion();
  return (
    <div
      className="book shell peace-page"
      data-spot={path.slice(1)}
      data-motion={motion ? "full" : "reduced"}
    >
      <header className="book-header book-inner">
        <Brand />
        <nav aria-label="Góc bình an">
          {[
            ["/tinh-lang", "Tĩnh lặng"],
            ["/vuon-biet-on", "Vườn biết ơn"],
            ["/thiep", "Viết thiệp"],
          ].map(([link, label]) => (
            <Link
              key={link}
              href={link}
              aria-current={path === link ? "page" : undefined}
            >
              {label}
            </Link>
          ))}
        </nav>
        <MusicControl />
        <Link href="/chu-de" className="room-door">
          Vào phòng <ArrowUpRight size={17} />
        </Link>
      </header>
      <main className="quiet-main book-inner">{children}</main>
      <footer className="quiet-footer book-inner">
        <Link href="/#goc-binh-an">
          <ArrowUpLeft size={16} /> Góc bình an
        </Link>
        <MotionSwitch inRoom={false} />
      </footer>
    </div>
  );
}
