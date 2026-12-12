const colors = ["honey", "sage", "lilac", "rose", "sky"];
export function Avatar({ name }: { name: string }) {
  const words = name.trim().split(/\s+/);
  const initials = (
    Array.from(words[0])[0] +
    (words.length > 1 ? Array.from(words[words.length - 1])[0] : "")
  ).toLocaleUpperCase("vi");
  const tone =
    Array.from(name).reduce((a, c) => a + c.charCodeAt(0), 0) % colors.length;
  return (
    <span aria-hidden="true" className={"avatar " + colors[tone]}>
      {initials}
    </span>
  );
}
