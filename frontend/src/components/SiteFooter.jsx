export default function SiteFooter({ lastDataDate, formatDate }) {
  return (
    <footer className="site-footer bg-[#e4e2d7] px-5 py-8 text-ink/60 md:px-10">
      <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-5 border-t border-ink/15 pt-5 text-[10px] uppercase tracking-[.12em] sm:flex-row sm:items-end" data-reveal>
        <div><span className="font-editorial text-xl normal-case tracking-normal text-ink">Ruang Pangan</span><p className="mt-1">Catatan harga dan proyeksi pangan Indonesia</p></div>
        <div className="sm:text-right"><p>Data PIHPS · Snapshot model eksperimen</p><p className="mt-1 normal-case tracking-normal">Pembaruan data terakhir: {lastDataDate ? formatDate(lastDataDate) : "belum tersedia"}</p></div>
      </div>
    </footer>
  );
}
