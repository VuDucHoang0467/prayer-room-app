import Link from "next/link";

export default function Missing() {
  return (
    <main className="container-main text-center">
      <h1 className="my-10">Không tìm thấy trang</h1>
      <Link className="text-amber-300" href="/">Về trang chủ</Link>
    </main>
  );
}
