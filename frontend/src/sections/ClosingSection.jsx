export default function ClosingSection({ point, chosenName, formatMoney }) {
  return (
<section className="closing-section relative overflow-hidden px-5 py-28 md:px-10 md:py-40" data-closing>
          <div className="closing-orbit absolute -right-24 -top-20 size-[32rem] rounded-full border border-forest/10 md:right-10 md:top-0" />
          <div className="relative mx-auto max-w-[1440px]" data-reveal>
            <p className="eyebrow">Akhir catatan · awal pembacaanmu</p>
            <h2 className="max-w-5xl font-editorial text-[clamp(3.3rem,8vw,8rem)] leading-[.88] tracking-[-.055em]">Lihat perubahan.<br /><em className="pl-[8vw] text-forest/55">Baca kemungkinan.</em></h2>
            <a href="#joblib" className="closing-button mt-10 inline-flex items-center gap-6 rounded-full bg-forest px-7 py-4 text-sm text-white transition-colors hover:bg-[#315941]">Pilih komoditas <span className="text-lime">↗</span></a>
          </div>
          {point && <p className="absolute bottom-8 right-8 hidden text-right text-[10px] uppercase tracking-[.16em] text-ink/50 md:block">Pembacaan terakhir<br /><span className="font-editorial text-xl normal-case tracking-normal text-ink">{chosenName} · Rp {formatMoney(point)}/kg</span></p>}
        </section>
  );
}
