import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { County, SourceType, WaterSource } from '../types';
import { registerWaterSource } from '../api';

interface RegisterSourceModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (source: WaterSource) => void;
}

export function RegisterSourceModal({
  open,
  onClose,
  onCreated,
}: RegisterSourceModalProps) {
  const [name, setName] = useState('');
  const [sourceType, setSourceType] = useState<SourceType>('borehole');
  const [county, setCounty] = useState<County>('Mombasa');
  const [area, setArea] = useState('');
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const hasLat = lat.trim() !== '';
    const hasLng = lng.trim() !== '';
    if (hasLat !== hasLng) {
      setError('Enter both approximate latitude and longitude, or leave both empty.');
      return;
    }

    setSubmitting(true);
    try {
      const { source } = await registerWaterSource({
        name: name.trim(),
        sourceType,
        county,
        area: area.trim(),
        approximateLat: hasLat ? Number(lat) : null,
        approximateLng: hasLng ? Number(lng) : null,
        description: description.trim(),
      });
      setName('');
      setArea('');
      setLat('');
      setLng('');
      setDescription('');
      onCreated(source);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to register water source.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#060E1B]/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="register-source-title"
    >
      <div className="w-full max-w-lg ag-panel p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#1F3756]">
          <div>
            <h2 id="register-source-title" className="text-lg font-semibold text-[#F1F5F9]">
              Register Water Source
            </h2>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              Community entries are saved separately from simulated demonstration records.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-[#94A3B8] hover:text-[#F1F5F9] rounded-md"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error && (
            <div className="border border-[#EF4444]/40 bg-[#EF4444]/10 text-[#F1F5F9] text-xs rounded-md px-3 py-2.5">
              <span className="text-[#EF4444] font-semibold">Error: </span>
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#F1F5F9] mb-1.5">
              Source Name
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Bamburi School Borehole"
              className="w-full ag-input px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#F1F5F9] mb-1.5">
                Source Type
              </label>
              <select
                value={sourceType}
                onChange={(e) => setSourceType(e.target.value as SourceType)}
                className="w-full ag-input px-3 py-2 text-sm"
              >
                <option value="borehole">Borehole</option>
                <option value="shallow_well">Shallow Well</option>
                <option value="other">Other Freshwater Source</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#F1F5F9] mb-1.5">
                County
              </label>
              <select
                value={county}
                onChange={(e) => setCounty(e.target.value as County)}
                className="w-full ag-input px-3 py-2 text-sm"
              >
                <option value="Mombasa">Mombasa</option>
                <option value="Kwale">Kwale</option>
                <option value="Kilifi">Kilifi</option>
                <option value="Other Coastal">Other Coastal</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#F1F5F9] mb-1.5">
              Area or Community
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={100}
              value={area}
              onChange={(e) => setArea(e.target.value)}
              placeholder="e.g. Bamburi / Mtwapa Creek Margin"
              className="w-full ag-input px-3 py-2 text-sm"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium text-[#F1F5F9]">
                Approximate Coordinates (Optional)
              </label>
              <span className="text-[11px] text-[#94A3B8]">
                Rounded to ~1.1 km for privacy
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                step="0.01"
                min="-5.5"
                max="-1.5"
                value={lat}
                onChange={(e) => setLat(e.target.value)}
                placeholder="Lat (e.g. -4.02)"
                className="w-full ag-input px-3 py-2 text-sm font-mono-tabular"
              />
              <input
                type="number"
                step="0.01"
                min="38.5"
                max="41.8"
                value={lng}
                onChange={(e) => setLng(e.target.value)}
                placeholder="Lng (e.g. 39.72)"
                className="w-full ag-input px-3 py-2 text-sm font-mono-tabular"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#F1F5F9] mb-1.5">
              Description (Optional)
            </label>
            <textarea
              rows={2}
              maxLength={500}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Usage context, approximate distance from coast, or seasonal observations..."
              className="w-full ag-input px-3 py-2 text-sm"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#1F3756]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-[#94A3B8] hover:text-[#F1F5F9] rounded-md"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="ag-btn-primary px-4 py-2 text-xs disabled:opacity-50 whitespace-nowrap"
            >
              {submitting ? 'Saving...' : 'Save Water Source'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
