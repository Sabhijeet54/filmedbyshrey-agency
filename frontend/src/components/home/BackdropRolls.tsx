/** Hero art: seamless paper backdrop rolls (the agency's studio world), optionally framing an editorial photo. */
export default function BackdropRolls({ image, alt }: { image?: string | null; alt?: string }) {
  const rolls = [
    { c: "#f9e1e2", w: "26%", d: "0s" },
    { c: "#c22c36", w: "18%", d: ".12s" },
    { c: "#1e4a3d", w: "22%", d: ".24s" },
    { c: "#b98a2c", w: "14%", d: ".36s" },
  ];
  return (
    <div className="relative aspect-[5/6] w-full max-w-[520px] justify-self-end" aria-hidden={!image}>
      <div className="absolute inset-x-0 top-0 h-3 rounded-full bg-ink/85" />
      <div className="absolute inset-x-[3%] top-1.5 flex h-[92%] items-start gap-[2%]">
        {rolls.map((r, i) => (
          <div key={i} className="roll h-full rounded-b-[44%_14%]" style={{ width: r.w, background: r.c, animationDelay: r.d, boxShadow: "inset -10px 0 24px rgba(0,0,0,.08)" }} />
        ))}
      </div>
      {image && (
        <div className="absolute bottom-0 left-[14%] right-[6%] top-[16%] overflow-hidden rounded-t-full border-[6px] border-white shadow-[0_30px_70px_-30px_rgba(35,39,43,.55)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={image} alt={alt || ""} className="h-full w-full object-cover" />
        </div>
      )}
      <div className="absolute inset-x-[-4%] bottom-0 h-[10%] rounded-[50%] bg-gradient-to-t from-black/10 to-transparent blur-md" />
    </div>
  );
}
