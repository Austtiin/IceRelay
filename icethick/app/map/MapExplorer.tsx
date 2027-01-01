'use client';

import { Suspense, useEffect, useEffectEvent, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import type { Map as MapboxMap } from 'mapbox-gl';
import FlagReport from '../components/FlagReport';
import ReportCard from '../components/ReportCard';
import ReportFilters from '../components/ReportFilters';
import { ShareReportButton, useReportFlow } from '../components/ReportFlow';
import { api, ApiUnavailableError, isAbortError } from '../../lib/api';
import { iceCoverageStates } from '../../lib/ice-coverage';
import { regions } from '../../lib/regions';
import { describeAge, filterReports, newestFirst, noFilter, toDisplayReport, type DisplayReport } from '../../lib/reports';

const mapboxToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN || '';
const isPhone = () => window.matchMedia('(max-width: 767px)').matches;

/** A number from the page address, or the fallback when it is missing or not a number. */
function numberParam(params: URLSearchParams, name: string, fallback: number) {
  const value = parseFloat(params.get(name) ?? '');
  return Number.isFinite(value) ? value : fallback;
}

const mapLimits = { west: -104.05, south: 36.99, east: -80.52, north: 49.38 };

/** The area a map of this size shows, so reports can load before the map library does. */
function areaInView(latitude: number, longitude: number, zoom: number, { clientWidth, clientHeight }: HTMLElement) {
  const degreesPerPixel = 360 / (512 * 2 ** zoom);
  const mercator = (degrees: number) => Math.log(Math.tan(Math.PI / 4 + (degrees * Math.PI) / 360)) * (180 / Math.PI);
  const latitudeAt = (y: number) => (Math.atan(Math.exp((y * Math.PI) / 180)) * 360) / Math.PI - 90;
  const middle = mercator(latitude);
  return {
    west: Math.max(mapLimits.west, longitude - (clientWidth / 2) * degreesPerPixel),
    east: Math.min(mapLimits.east, longitude + (clientWidth / 2) * degreesPerPixel),
    south: Math.max(mapLimits.south, latitudeAt(middle - (clientHeight / 2) * degreesPerPixel)),
    north: Math.min(mapLimits.north, latitudeAt(middle + (clientHeight / 2) * degreesPerPixel)),
    zoom,
  };
}

/** Moves an already open map when a link changes the address, such as "See it on the map". */
function AddressListener({ onChange }: { onChange: (params: URLSearchParams) => void }) {
  const query = useSearchParams().toString();
  const change = useEffectEvent(onChange);
  useEffect(() => change(new URLSearchParams(query)), [query]);
  return null;
}

export default function MapExplorer() {
  const { submittedCount } = useReportFlow();
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<MapboxMap | null>(null);
  const [library, setLibrary] = useState<typeof import('mapbox-gl').default | null>(null);
  const [mapFailed, setMapFailed] = useState(false);
  const request = useRef<AbortController | null>(null);
  const [reports, setReports] = useState<DisplayReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [notice, setNotice] = useState('');
  const [panelOpen, setPanelOpen] = useState(false);
  const [selected, setSelected] = useState<DisplayReport | null>(null);
  const [filter, setFilter] = useState(noFilter);
  // A report named in a shared link, selected once it has loaded.
  const linkedReport = useRef<string | null>(null);

  const select = (report: DisplayReport) => {
    setSelected(report);
    setPanelOpen(true);
    if (report.latitude === null || report.longitude === null || !map.current) return;
    map.current.flyTo({
      center: [report.longitude, report.latitude],
      zoom: Math.max(map.current.getZoom(), 10),
      // Keep the marker above the sheet on phones and beside the panel on larger screens.
      offset: isPhone() ? [0, -map.current.getContainer().clientHeight * 0.28] : [120, 0],
      duration: 800,
    });
  };

  const mapArea = () => {
    const bounds = map.current?.getBounds();
    return map.current && bounds && {
      north: bounds.getNorth(),
      south: bounds.getSouth(),
      east: bounds.getEast(),
      west: bounds.getWest(),
      zoom: map.current.getZoom(),
    };
  };
  const lastArea = useRef<ReturnType<typeof areaInView> | null>(null);

  const loadReports = useEffectEvent(async (area = mapArea() ?? lastArea.current) => {
    if (!area) return;
    lastArea.current = area;
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setNotice('');
    try {
      const found = await api.getReportsInBounds(area, controller.signal);
      if (controller.signal.aborted) return;
      const inView = found.map(toDisplayReport).sort(newestFirst);
      setReports(inView);
      setLoadError('');
      const linkedId = linkedReport.current;
      linkedReport.current = null;
      if (!linkedId) return;
      const linked = inView.find((report) => report.id === linkedId);
      if (linked) return select(linked);
      // Busy areas hold more reports than one request returns.
      const single = await api.getReport(linkedId);
      if (controller.signal.aborted) return;
      if (single) select(toDisplayReport(single));
      else setNotice('The report you followed is no longer listed. These are the others in the area.');
    } catch (error) {
      if (isAbortError(error) || controller.signal.aborted) return;
      setReports([]);
      setLoadError(error instanceof ApiUnavailableError
        ? 'Ice reports are not loading right now. Please try again shortly.'
        : 'Ice reports could not be loaded. Move the map to try again.');
    } finally {
      if (request.current === controller) {
        request.current = null;
        setLoading(false);
      }
    }
  });

  const goToArea = (value: string) => {
    const region = regions.find(({ slug }) => slug === value);
    const state = iceCoverageStates.find(({ code }) => code === value);
    setSelected(null);
    if (region) {
      const { west, south, east, north } = region.bounds;
      map.current?.fitBounds([[west, south], [east, north]], { duration: 800 });
    } else if (state) {
      map.current?.flyTo({ center: [state.longitude, state.latitude], zoom: 6, duration: 800 });
    }
  };
  const moveToAddress = (params: URLSearchParams) => {
    linkedReport.current = params.get('report') ?? linkedReport.current;
    if (!map.current) return;
    const center = map.current.getCenter();
    const lat = numberParam(params, 'lat', center.lat);
    const lng = numberParam(params, 'lng', center.lng);
    // The map writes its own position to the address, so only react to a real difference.
    if (Math.abs(lat - center.lat) < 0.0001 && Math.abs(lng - center.lng) < 0.0001) return;
    setSelected(null);
    map.current.jumpTo({ center: [lng, lat], zoom: numberParam(params, 'zoom', map.current.getZoom()) });
  };
  const openOnLargeScreens = useEffectEvent(() => { if (!isPhone()) setPanelOpen(true); });
  const selectFromMarker = useEffectEvent(select);
  // A report chosen from the list before the map was ready.
  const showSelected = useEffectEvent(() => { if (selected) select(selected); });

  useEffect(() => {
    const element = container.current;
    if (!mapboxToken || !element) return;
    const params = new URLSearchParams(window.location.search);
    const longitude = Math.min(mapLimits.east, Math.max(mapLimits.west, numberParam(params, 'lng', -94.5)));
    const latitude = Math.min(mapLimits.north, Math.max(mapLimits.south, numberParam(params, 'lat', 46)));
    const zoom = numberParam(params, 'zoom', 5);
    linkedReport.current = params.get('report');
    // Do not wait for the map: on weak signal the list is useful long before the map is drawn.
    loadReports(areaInView(latitude, longitude, zoom, element));
    openOnLargeScreens();

    let instance: MapboxMap | undefined;
    let left = false;
    const fail = () => {
      if (left) return;
      setMapFailed(true);
      setPanelOpen(true);
    };
    import('../../lib/mapbox').then(({ default: mapboxgl }) => {
      if (left) return;
      mapboxgl.accessToken = mapboxToken;
      const created = new mapboxgl.Map({
        container: element,
        style: 'mapbox://styles/mapbox/light-v11',
        center: [longitude, latitude],
        zoom,
        maxBounds: [[mapLimits.west, mapLimits.south], [mapLimits.east, mapLimits.north]],
      });
      instance = created;
      map.current = created;
      setLibrary(() => mapboxgl);
      created.addControl(new mapboxgl.NavigationControl({ showCompass: false }), 'top-right');
      created.addControl(new mapboxgl.GeolocateControl({ fitBoundsOptions: { maxZoom: 10 } }), 'top-right');
      // Without the style there is no map, for example when Mapbox refuses the token.
      let styled = false;
      created.once('style.load', () => { styled = true; });
      created.on('error', () => { if (!styled) fail(); });
      created.on('moveend', () => {
        const center = created.getCenter();
        const view = new URLSearchParams({
          lat: center.lat.toFixed(5),
          lng: center.lng.toFixed(5),
          zoom: created.getZoom().toFixed(1),
        });
        window.history.replaceState(null, '', `?${view}`);
        loadReports();
      });
      // The limits above can zoom a large window in further than asked.
      if (Math.abs(created.getZoom() - zoom) > 0.05) loadReports();
      showSelected();
    }).catch(fail);
    return () => {
      left = true;
      request.current?.abort();
      instance?.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    if (submittedCount > 0) loadReports();
  }, [submittedCount]);

  const selectedId = selected?.id;
  useEffect(() => {
    const instance = map.current;
    if (!instance || !library) return;
    // Oldest first, so newer readings sit on top where markers overlap.
    const markers = filterReports(reports, filter).reverse().flatMap((report) => {
      if (report.latitude === null || report.longitude === null) return [];
      const age = describeAge(report.createdAt);
      const element = document.createElement('button');
      element.type = 'button';
      element.className = `ui-marker is-${age.freshness}`;
      element.textContent = `${report.thickness}"`;
      element.setAttribute('role', 'button');
      element.setAttribute('aria-label', `${report.lakeName}, ${report.thickness} inches, ${age.label.toLowerCase()}`);
      element.setAttribute('aria-pressed', String(report.id === selectedId));
      element.addEventListener('click', () => selectFromMarker(report));
      return new library.Marker({ element }).setLngLat([report.longitude, report.latitude]).addTo(instance);
    });
    return () => markers.forEach((marker) => marker.remove());
  }, [library, reports, filter, selectedId]);

  const visible = filterReports(reports, filter);
  const count = visible.length === reports.length
    ? `${reports.length} report${reports.length === 1 ? '' : 's'} in view`
    : `${visible.length} of ${reports.length} reports in view`;

  return (
    <>
      <Suspense fallback={null}><AddressListener onChange={moveToAddress} /></Suspense>
      {(loadError || notice || mapFailed) && (
        <p className="ui-map-note is-error" role="alert">
          {loadError || notice || 'The map could not be drawn here. Reports for this area are still listed.'}
        </p>
      )}

      {!mapboxToken ? (
        <div className="ui-map-fallback">
          <h2>The map is temporarily unavailable</h2>
          <p>You can still search for your lake and read the latest reports.</p>
          <Link className="ui-button" href="/near-me/">Find reports</Link>
          {process.env.NODE_ENV === 'development' && <p>Developer setup: set NEXT_PUBLIC_MAPBOX_TOKEN in .env.local and restart. Production needs it as a GitHub Actions secret.</p>}
        </div>
      ) : (
        <div className="ui-map">
          <div ref={container} className="ui-map-canvas" />

          {panelOpen ? (
            <section className="ui-map-panel" aria-label="Reports in this area">
              <header>
                <h2 aria-live="polite">{selected ? 'Selected report' : loading ? 'Updating reports…' : count}</h2>
                <button type="button" className="rf-close" aria-label="Close report list" onClick={() => { setPanelOpen(false); setSelected(null); }}>✕</button>
              </header>
              <div className="ui-map-panel-body">
                {selected ? (
                  <>
                    <ReportCard report={selected} showMapLink={false} />
                    <button type="button" className="ui-button ui-button-quiet" onClick={() => setSelected(null)}>Back to all reports in view</button>
                    <FlagReport key={selected.id} reportId={selected.id} />
                  </>
                ) : (
                  <>
                    <div className="ui-map-tools">
                      <ReportFilters filter={filter} onChange={setFilter} />
                      <select aria-label="Go to an area" value="" disabled={!library || mapFailed} onChange={(event) => goToArea(event.target.value)}>
                        <option value="" disabled>Go to an area…</option>
                        <optgroup label="Minnesota">{regions.map((region) => <option key={region.slug} value={region.slug}>{region.shortName}</option>)}</optgroup>
                        <optgroup label="States">{iceCoverageStates.map((state) => <option key={state.code} value={state.code}>{state.name}</option>)}</optgroup>
                      </select>
                    </div>
                    {visible.length > 0 && <ul className="ui-legend" aria-label="Marker colors show report age, not safety">
                      <li><span className="ui-marker" />Past day</li>
                      <li><span className="ui-marker is-aging" />1 to 3 days</li>
                      <li><span className="ui-marker is-old" />Older</li>
                    </ul>}
                    <ul className="ui-map-list">
                      {visible.map((report) => (
                        <li key={report.id}>
                          <button type="button" onClick={() => select(report)}>
                            <b>{report.thickness}&quot;</b>
                            <span><strong>{report.lakeName}</strong>{describeAge(report.createdAt).label}, {report.surface.toLowerCase()}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                    {!loading && !loadError && visible.length === 0 && (reports.length > 0 ? (
                      <>
                        <p>No reports in view match these filters.</p>
                        <button type="button" className="ui-button ui-button-quiet" onClick={() => setFilter(noFilter)}>Clear filters</button>
                      </>
                    ) : (
                      <>
                        <p>No reports in this area. That does not mean the ice is safe or unsafe. Zoom out to see more.</p>
                        <ShareReportButton>Add a report here</ShareReportButton>
                      </>
                    ))}
                  </>
                )}
              </div>
            </section>
          ) : (
            <button type="button" className="ui-button ui-map-open" onClick={() => setPanelOpen(true)}>{loading ? 'Loading reports…' : `List ${count}`}</button>
          )}
        </div>
      )}
    </>
  );
}
