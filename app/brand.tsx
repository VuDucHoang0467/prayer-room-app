import Link from "next/link";

export function Brand() {
  return (
    <Link href="/" className="brand">
      <svg viewBox="0 0 42 48" aria-hidden="true">
        <path
          d="M20 2C23 12 7 16 10 27Q12 33 19 34C12 27 23 22 22 15Q31 26 23 34Q36 31 31 18Q28 11 20 2"
          fill="currentColor"
        />
        <path
          d="M2 29q19 19 38 0M10 40q11 6 22 0"
          stroke="currentColor"
          strokeWidth="2"
          fill="none"
          strokeLinecap="round"
        />
      </svg>
      Hiệp Nguyện
    </Link>
  );
}
