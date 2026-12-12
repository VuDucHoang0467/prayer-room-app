import Story from "./story/story";
import { Collection } from "./story/collection";
import "./story/book.css";
import "./story/story.css";

export const metadata = {
  title: "Một lời chưa gửi · Hiệp Nguyện",
  description:
    "Mở lá thư gửi mẹ, gấp hạc giấy và khám phá góc bình an. Cùng thắp nến, ghi lại điều biết ơn hoặc gửi thiệp cho người thương.",
};
export default function Home() {
  return (
    <main className="paper-home">
      <Story />
      <Collection />
    </main>
  );
}
