export default function TransitionSection() {
  return (
<section className="transition-section relative isolate overflow-hidden bg-paper" data-image-transition>
          <div className="transition-copy-wrap relative z-10 mx-auto flex min-h-[100svh] max-w-[1440px] items-center px-5 py-20 text-ink md:px-10 md:py-24">
            <p className="transition-copy font-editorial" aria-label="Harga pangan berubah dari hari ke hari. Catatan harga membantu kita membaca pergerakan beras, cabai, dan kebutuhan pokok di berbagai daerah.">
              {"Harga pangan berubah dari hari ke hari. Catatan harga membantu kita membaca pergerakan beras, cabai, dan kebutuhan pokok di berbagai daerah."
                .split(" ")
                .map((word, index, words) => (
                  <span className="transition-word" data-transition-word key={`${word}-${index}`}>
                    {word}{index < words.length - 1 ? " " : ""}
                  </span>
                ))}
            </p>
          </div>
        </section>
  );
}
