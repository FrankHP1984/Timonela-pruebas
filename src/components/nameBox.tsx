export default function NameBox({ name }: { name: string }) {
  return (
<div className="px-10 py-2 origin-top-left  bg-white shadow-[5px_5px_18px_0px_rgba(0,0,0,0.40)]  outline-[3px] outline-offset-[-3px] outline-sky-500 inline-flex flex-col justify-center items-center gap-2.5">
    <div className="inline-flex justify-center items-center gap-2.5">
        <div className="justify-start text-white text-xl font-normal font-['Anton'] tracking-wide [text-shadow:_3px_3px_0px_rgb(0_0_0_/_1.00)]"
              style={{
        WebkitTextStroke: `1px #000`,
      }}
        >{name}</div>
    </div>
</div>
  );
}