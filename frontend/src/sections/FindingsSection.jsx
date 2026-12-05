import ResearchMap from "../components/ResearchMap.jsx";
export default function FindingsSection({ selectedProvince, setSelectedProvince, mapCommodityId, setMapCommodityId }) {
  return (
<section id="hasil-horizon" className="relative bg-gradient-to-b from-paper via-[#f7f6f0] to-[#f7f6f0]">
          <ResearchMap province={selectedProvince} onProvinceChange={setSelectedProvince} activeCommodityId={mapCommodityId} onCommodityChange={setMapCommodityId} />
        </section>
  );
}
