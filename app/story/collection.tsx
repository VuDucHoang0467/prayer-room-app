import Link from "next/link";
import { ArrowRight, ArrowUp, ArrowUpRight } from "lucide-react";

export const sections = [
  {
    slug: "tinh-lang",
    image: "silence",
    name: "Một phút tĩnh lặng",
    hint: "Dành một khoảng lặng cho riêng mình.",
  },
  {
    slug: "vuon-biet-on",
    image: "garden",
    name: "Vườn biết ơn",
    hint: "Trồng một bông hoa cho mỗi điều đáng nhớ.",
  },
  {
    slug: "thiep",
    image: "crane",
    name: "Thiệp yêu thương",
    hint: "Viết cho người bạn đang nghĩ tới.",
  },
];

export function Collection() {
  return (
    <section
      className="collection"
      id="goc-binh-an"
      aria-labelledby="garden-title"
      tabIndex={-1}
    >
      <div className="book-inner">
        <div className="collection-title">
          <h2 id="garden-title">
            Góc <em>bình an.</em>
          </h2>
          <Link href="/chu-de" className="ink-action">
            Vào phòng cầu nguyện <ArrowUpRight size={18} />
          </Link>
        </div>
        <div className="prints">
          {sections.map(({ slug, image, name, hint }) => (
            <Link className="print-link" href={"/" + slug} key={slug}>
              <div className="print" aria-hidden="true">
                <div
                  style={{ backgroundImage: "url(/paper/" + image + ".webp)" }}
                />
              </div>
              <div>
                <h3>
                  {name} <ArrowRight size={22} />
                </h3>
                <p>{hint}</p>
              </div>
            </Link>
          ))}
        </div>
        <a className="back-story" href="#cau-chuyen">
          <ArrowUp size={16} /> Xem lại câu chuyện
        </a>
      </div>
    </section>
  );
}
