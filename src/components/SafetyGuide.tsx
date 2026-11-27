export function SafetyGuide() {
  return (
    <div className="space-y-6">
      <div className="ag-panel p-6 space-y-4">
        <div>
          <p className="text-xs font-medium text-[#00C2B8] mb-1">
            Monitoring Scope & Methodology
          </p>
          <h2 className="text-lg font-semibold text-[#F1F5F9]">
            Water-Quality Safety Boundaries & Interpretation Rules
          </h2>
        </div>
        <p className="text-sm text-[#94A3B8] max-w-3xl leading-relaxed">
          AquaGuard AI is a community freshwater monitoring and saltwater-intrusion awareness platform. It is not a certified laboratory, regulatory authority, or substitute for professional water testing.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
          <div className="ag-inset p-4 space-y-2.5">
            <h3 className="text-sm font-semibold text-[#38D9E6]">
              WHO Taste Guidance vs. Health Limits
            </h3>
            <ul className="space-y-1.5 text-xs text-[#F1F5F9] list-disc pl-4 leading-relaxed">
              <li>
                WHO indicates TDS below <span className="font-mono-tabular text-[#38D9E6]">600 mg/L</span> is generally acceptable for taste, while TDS above <span className="font-mono-tabular text-[#F59E0B]">1,000 mg/L</span> may become unpalatable.
              </li>
              <li>
                This is <strong>taste guidance only</strong>, not a health-based threshold. WHO has no health-based guideline value for TDS.
              </li>
              <li>
                A chloride value of <span className="font-mono-tabular">250 mg/L</span> appears in a secondary Kenyan regulatory reference citing KS 05-459, which has not yet been independently verified against current KEBS standards.
              </li>
            </ul>
          </div>

          <div className="ag-inset p-4 space-y-2.5">
            <h3 className="text-sm font-semibold text-[#EF4444]">
              Strict Safety Boundaries
            </h3>
            <ul className="space-y-1.5 text-xs text-[#F1F5F9] list-disc pl-4 leading-relaxed">
              <li>Never claims a single high EC or TDS reading proves seawater intrusion.</li>
              <li>Never certifies water as safe to drink.</li>
              <li>Never confuses salinity with microbial contamination (such as <em>E. coli</em>).</li>
              <li>Never invents lab results, converts units silently, or masks simulated records as real community data.</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="ag-panel p-6 space-y-4">
        <div>
          <h3 className="text-base font-semibold text-[#F1F5F9]">
            Coastal Kenya Hydrogeology Evidence Base
          </h3>
          <p className="text-xs text-[#94A3B8] mt-0.5">
            Distinguishing verified literature from gaps so community monitoring remains transparent.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#1F3756] text-[#94A3B8]">
                <th className="py-2.5 pr-4 font-medium">County / Focus</th>
                <th className="py-2.5 px-4 font-medium">Verified Finding</th>
                <th className="py-2.5 pl-4 font-medium">Known Gap / Caveat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1F3756]">
              <tr>
                <td className="py-3 pr-4 font-medium text-[#F1F5F9] whitespace-nowrap">
                  Mombasa North Coast
                </td>
                <td className="py-3 px-4 text-[#F1F5F9]">
                  2022 aquifer study reported 29% low, 59% moderate, and 12% high seawater-intrusion vulnerability; 68% brackish and 32% saline toward the south.
                </td>
                <td className="py-3 pl-4 text-[#94A3B8]">
                  Authors recommend longer-term monitoring; no live public county telemetry feed confirmed.
                </td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-[#F1F5F9] whitespace-nowrap">
                  Kwale (Mwabungo-Waa)
                </td>
                <td className="py-3 px-4 text-[#F1F5F9]">
                  Historical research identified a saltwater tongue extending ~1.5–6.5 km inland, with tidal salinity increases and resistivity shifts since 1984.
                </td>
                <td className="py-3 pl-4 text-[#94A3B8]">
                  Single-point readings must note tidal stage; continuous automated borehole feeds are unavailable.
                </td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-[#F1F5F9] whitespace-nowrap">
                  Kilifi County
                </td>
                <td className="py-3 px-4 text-[#F1F5F9]">
                  2019 study found groundwater supplies ~50% of demand, with elevated chloride/salinity and <em>E. coli</em> contamination in nearly all sampled sources.
                </td>
                <td className="py-3 pl-4 text-[#94A3B8]">
                  Salinity and microbial <em>E. coli</em> require separate tests; questionable 1500 µS/m unit figure is excluded.
                </td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-[#F1F5F9] whitespace-nowrap">
                  Coastal Agriculture
                </td>
                <td className="py-3 px-4 text-[#F1F5F9]">
                  2023 survey of 60 farmers in Kilifi (86.7%) and Kwale (100%) reported gradual crop yield decline.
                </td>
                <td className="py-3 pl-4 text-[#94A3B8]">
                  Perception-based evidence only — not proof that groundwater salinity alone caused yield decline.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
