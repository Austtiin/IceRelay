'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { trackLakeSearch, trackLocationUsage, trackReportStep, trackReportSubmission } from '../lib/analytics';
import { api, ApiUnavailableError } from '../../lib/api';
import { findLake, formatSurface, guessLakeAt, mapHref, plainLakeName, searchLakeDirectory } from '../../lib/reports';
import { normalizeLakeName, textProblem } from '../../lib/sanitize';
import Modal, { closeModal } from './Modal';
import SaveLakeButton from './SaveLakeButton';
import ShareButton from './ShareButton';

interface SubmitReportFormProps {
  initialLake?: string;
  onClose: () => void;
  onSubmitted: () => void;
}

interface FormValues {
  lake: string;
  latitude: number | null;
  longitude: number | null;
  thickness: string;
  surfaceType: string;
  isMeasured: boolean;
  iceQuality: string[];
  location: string;
  notes: string;
}

type Field = 'position' | 'lake' | 'thickness' | 'surfaceType' | 'isMeasured' | 'location' | 'notes';
type Errors = Partial<Record<Field, string>>;

const emptyForm: FormValues = {
  lake: '',
  latitude: null,
  longitude: null,
  thickness: '',
  surfaceType: '',
  isMeasured: false,
  iceQuality: [],
  location: '',
  notes: '',
};

const steps = ['Your lake', 'The ice', 'Review and send'];
const surfaces = ['clear', 'snow-covered', 'slush', 'refrozen'];
const conditions = [
  'Pressure cracks', 'Pressure ridges', 'Thin ice', 'Weak ice', 'Fair ice', 'Great ice',
  'Be careful', 'Foot traffic only', 'ATV broke through', 'Vehicle broke through',
];

// Signal is often poor on the ice. Keep an unsent report on this device, but not long enough for
// an old reading to be posted as a new one.
const DRAFT_KEY = 'ice-relay-report-draft';
const DRAFT_LIFETIME = 2 * 60 * 60 * 1000;

function loadDraft(): FormValues | null {
  try {
    const draft = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? 'null');
    if (draft && Date.now() - draft.savedAt < DRAFT_LIFETIME) return { ...emptyForm, ...draft.values };
    localStorage.removeItem(DRAFT_KEY);
  } catch {
    // Storage can be blocked or hold something unreadable; start with an empty form.
  }
  return null;
}

function saveDraft(values: FormValues) {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify({ savedAt: Date.now(), values }));
  } catch {
    // The form still works without a saved draft.
  }
}

function clearDraft() {
  try {
    localStorage.removeItem(DRAFT_KEY);
  } catch {
    // Nothing was saved.
  }
}

function validate(step: number, values: FormValues): Errors {
  const errors: Errors = {};
  if (step === 0) {
    if (values.latitude === null) errors.position = 'Use your location so the report lands in the right spot.';
    const problem = textProblem(values.lake, 'Lake name');
    if (values.lake.trim().length < 3) errors.lake = 'Enter the lake name (at least 3 letters).';
    else if (problem) errors.lake = problem;
  }
  if (step === 1) {
    const thickness = Number(values.thickness);
    if (!values.thickness || !(thickness > 0 && thickness <= 50)) {
      errors.thickness = 'Enter the thickness you measured, above 0 and up to 50 inches.';
    }
    if (!values.surfaceType) errors.surfaceType = 'Choose what the surface looks like.';
    if (!values.isMeasured) {
      errors.isMeasured = 'Ice Relay only takes measured readings. If you did not measure, please do not guess.';
    }
  }
  if (step === 2) {
    const location = textProblem(values.location, 'Location');
    const notes = textProblem(values.notes, 'Notes');
    if (location) errors.location = location;
    if (notes) errors.notes = notes;
  }
  return errors;
}

export default function SubmitReportForm({ initialLake = '', onClose, onSubmitted }: SubmitReportFormProps) {
  const [restoredDraft] = useState(loadDraft);
  const [values, setValues] = useState<FormValues>(() => {
    const start = restoredDraft ?? emptyForm;
    return initialLake ? { ...start, lake: initialLake } : start;
  });
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Errors>({});
  const [locating, setLocating] = useState(false);
  const [suggestedLake, setSuggestedLake] = useState('');
  const [matches, setMatches] = useState<string[]>([]);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');
  const [sent, setSent] = useState(false);
  const body = useRef<HTMLDivElement>(null);
  const trap = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchId = useRef(0);

  useEffect(() => () => {
    if (searchTimer.current) clearTimeout(searchTimer.current);
  }, []);

  // Move focus before the new step paints, so nothing typed right away is lost.
  const shownView = useRef('');
  const view = sent ? 'sent' : String(step);
  useLayoutEffect(() => {
    if (shownView.current === view) return;
    shownView.current = view;
    body.current?.scrollTo({ top: 0 });
    heading.current?.focus({ preventScroll: true });
  }, [view]);

  const update = (changes: Partial<FormValues>) => {
    const next = { ...values, ...changes };
    setValues(next);
    saveDraft(next);
    setErrors((current) => {
      const remaining = { ...current };
      for (const key of Object.keys(changes)) delete remaining[key as Field];
      return remaining;
    });
  };

  const goTo = (next: number) => {
    setStep(next);
    setMatches([]);
  };

  const locate = () => {
    if (!navigator.geolocation) {
      setErrors({ position: 'This browser cannot share a location. Try opening Ice Relay in Safari or Chrome.' });
      return;
    }
    setLocating(true);
    setErrors({});
    navigator.geolocation.getCurrentPosition(async ({ coords }) => {
      const { latitude, longitude } = coords;
      setValues((current) => {
        const next = { ...current, latitude, longitude };
        saveDraft(next);
        return next;
      });
      trackLocationUsage();
      let found = '';
      try {
        const lake = await api.detectLake({ latitude, longitude });
        found = lake?.LakeName ?? lake?.lakeName ?? '';
      } catch {
        // Detection is a convenience. The name can always be typed.
      }
      if (!found) {
        const guess = guessLakeAt(latitude, longitude);
        if (guess) found = plainLakeName(guess);
      }
      setSuggestedLake(found);
      setLocating(false);
    }, (error) => {
      setLocating(false);
      setErrors({
        position: error.code === error.PERMISSION_DENIED
          ? 'Location is blocked for this site. Allow it in your browser settings, then try again.'
          : 'We could not get your location. Move to open sky and try again.',
      });
    }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
  };

  const searchLakes = (text: string) => {
    update({ lake: text });
    if (searchTimer.current) clearTimeout(searchTimer.current);
    const id = ++searchId.current;
    const listed = searchLakeDirectory(text).map(plainLakeName);
    setMatches([...new Set(listed)].slice(0, 6));
    if (text.trim().length < 2) return;
    searchTimer.current = setTimeout(async () => {
      try {
        const reported = (await api.searchLakes(text)).map((lake) => lake.LakeName ?? lake.lakeName ?? '');
        if (id === searchId.current) {
          const unique = new Map([...listed, ...reported].filter(Boolean).map((name) => [name.toLowerCase(), name]));
          trackLakeSearch(unique.size);
          setMatches([...unique.values()].slice(0, 6));
        }
      } catch {
        // Directory matches remain, and any name can be typed.
      }
    }, 300);
  };

  const pickLake = (lake: string) => {
    searchId.current++;
    if (searchTimer.current) clearTimeout(searchTimer.current);
    setMatches([]);
    setSuggestedLake('');
    update({ lake });
  };

  const nudgeThickness = (amount: number) => {
    const next = Math.min(50, Math.max(0, (Number(values.thickness) || 0) + amount));
    update({ thickness: String(next) });
  };

  const next = () => {
    const found = validate(step, values);
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) {
      body.current?.querySelector<HTMLElement>(`[data-field="${first}"]`)?.focus();
      return;
    }
    trackReportStep(steps[step + 1]);
    goTo(step + 1);
  };

  const submit = async () => {
    for (const index of steps.keys()) {
      const found = validate(index, values);
      if (Object.keys(found).length) {
        goTo(index);
        setErrors(found);
        return;
      }
    }
    if (values.latitude === null || values.longitude === null) return;
    setSending(true);
    setSendError('');
    const lake = normalizeLakeName(values.lake);
    const thickness = Number(values.thickness);
    try {
      await api.createReport({
        lake,
        thickness,
        latitude: values.latitude,
        longitude: values.longitude,
        surfaceType: values.surfaceType,
        isMeasured: values.isMeasured,
        method: 'measured',
        iceQuality: values.iceQuality,
        location: values.location.trim(),
        notes: values.notes.trim(),
        useGPS: true,
        website: trap.current?.value,
      });
      clearDraft();
      trackReportSubmission(findLake(lake, values.latitude, values.longitude)?.name, thickness);
      new Audio('/ding-101377.mp3').play().catch(() => {});
      setSent(true);
      onSubmitted();
    } catch (error) {
      trackReportStep('failed');
      setSendError(error instanceof ApiUnavailableError
        ? 'No connection right now. Your report is saved on this phone for 2 hours, so you can send it when you have signal.'
        : `${error instanceof Error ? error.message : 'The report could not be sent.'} Nothing you entered was lost.`);
    } finally {
      setSending(false);
    }
  };

  // Keeps the lake only. Every reading needs its own measured spot.
  const reportAnotherSpot = () => {
    setValues({ ...emptyForm, lake: values.lake });
    setSuggestedLake('');
    setStep(0);
    setSent(false);
  };

  const errorText = (field: Field) =>
    errors[field] ? <p className="rf-error" id={`rf-${field}-error`} role="alert">{errors[field]}</p> : null;
  const describe = (field: Field) => (errors[field] ? `rf-${field}-error` : undefined);

  const sentLake = sent ? findLake(normalizeLakeName(values.lake), values.latitude, values.longitude) : undefined;
  const sentMap = mapHref(values.latitude ?? 46, values.longitude ?? -94.5);

  return (
    <Modal labelledBy="report-form-title" className="rf-dialog" onClose={onClose} locked={sending}>
      <div className="rf" data-clarity-mask="true">
        <header className="rf-header">
          <div>
            <h2 id="report-form-title">{sent ? 'Report sent' : 'Share an ice report'}</h2>
            {!sent && <p>Step {step + 1} of {steps.length}: {steps[step]}</p>}
          </div>
          <button type="button" className="rf-close" onClick={closeModal} disabled={sending} aria-label="Close report form">✕</button>
          {!sent && (
            <div className="rf-progress" aria-hidden="true">
              {steps.map((name, index) => <span key={name} data-done={index <= step} />)}
            </div>
          )}
        </header>

        {/* Bots fill this in. People, screen readers and autofill should never reach it. */}
        <div hidden>
          <input ref={trap} name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
        </div>

        <div className="rf-body" ref={body}>
          {sent ? (
            <div className="rf-success">
              <h3 ref={heading} tabIndex={-1}>Thanks. Your {values.thickness}&quot; reading is on the map.</h3>
              <p>Others heading to {normalizeLakeName(values.lake)} can now see it, with its age and the spot. It stays one unverified reading, so keep checking as you go.</p>
              <ShareButton
                kind="report"
                className="ui-button"
                path={sentLake ? `/lakes/${sentLake.slug}/` : sentMap}
                text={`I reported ${values.thickness}" of ice on ${normalizeLakeName(values.lake)}. One unverified spot, so always check the ice yourself.`}
              >
                Share with your group
              </ShareButton>
              <div className="ui-actions">
                <Link className="ui-button ui-button-quiet" href={sentMap} onClick={closeModal}>See it on the map</Link>
                {sentLake && <Link className="ui-button ui-button-quiet" href={`/lakes/${sentLake.slug}/`} onClick={closeModal}>Other {plainLakeName(sentLake)} reports</Link>}
                {sentLake && <SaveLakeButton slug={sentLake.slug} />}
              </div>
              <p className="rf-hint">
                Already measured another hole? <button type="button" className="ui-link-button" onClick={reportAnotherSpot}>Add another spot</button>
              </p>
            </div>
          ) : step === 0 ? (
            <>
              <h3 ref={heading} tabIndex={-1}>Where did you measure?</h3>
              <p className="rf-hint">
                Report only while you are at the lake. Your GPS spot is shown publicly with the report.
                Never go onto uncertain ice to get a reading.
              </p>
              <button
                type="button"
                data-field="position"
                className={`rf-locate${values.latitude !== null ? ' is-set' : ''}`}
                onClick={locate}
                disabled={locating}
                aria-describedby={describe('position')}
              >
                {locating ? 'Finding your spot…' : values.latitude !== null ? '✓ Location set. Tap to update' : 'I’m at the lake: use my location'}
              </button>
              {errorText('position')}

              {suggestedLake && suggestedLake !== values.lake && (
                <div className="rf-suggestion" role="status">
                  <p>Are you on <strong>{suggestedLake}</strong>?</p>
                  <button type="button" className="ui-button ui-button-small" onClick={() => pickLake(suggestedLake)}>Yes</button>
                  <button type="button" className="ui-button ui-button-quiet ui-button-small" onClick={() => setSuggestedLake('')}>No, another lake</button>
                </div>
              )}

              <label className="rf-label" htmlFor="rf-lake">Lake name</label>
              <input
                id="rf-lake"
                data-field="lake"
                className="ui-input"
                value={values.lake}
                maxLength={100}
                autoComplete="off"
                placeholder="Start typing, like Gull Lake"
                aria-invalid={Boolean(errors.lake)}
                aria-describedby={describe('lake')}
                onChange={(event) => searchLakes(event.target.value)}
              />
              {errorText('lake')}
              {matches.length > 0 && !matches.includes(values.lake) && (
                <ul className="rf-matches" aria-label="Matching lakes">
                  {matches.map((name) => (
                    <li key={name}><button type="button" onClick={() => pickLake(name)}>{name}</button></li>
                  ))}
                </ul>
              )}
              <p className="rf-hint">Lake not listed? Type its name and keep going.</p>
            </>
          ) : step === 1 ? (
            <>
              <h3 ref={heading} tabIndex={-1}>What did you measure?</h3>
              <label className="rf-label" htmlFor="rf-thickness">Ice thickness in inches</label>
              <div className="rf-thickness">
                <button type="button" onClick={() => nudgeThickness(-0.5)} aria-label="Half an inch less">−</button>
                <div>
                  <input
                    id="rf-thickness"
                    data-field="thickness"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    max="50"
                    step="any"
                    placeholder="0"
                    value={values.thickness}
                    aria-invalid={Boolean(errors.thickness)}
                    aria-describedby={describe('thickness')}
                    onChange={(event) => update({ thickness: event.target.value })}
                  />
                  <span aria-hidden="true">inches</span>
                </div>
                <button type="button" onClick={() => nudgeThickness(0.5)} aria-label="Half an inch more">+</button>
              </div>
              {errorText('thickness')}

              <fieldset className="rf-fieldset">
                <legend className="rf-label">Surface</legend>
                <div className="rf-options">
                  {surfaces.map((surface, index) => (
                    <label key={surface}>
                      <input
                        type="radio"
                        name="surfaceType"
                        data-field={index === 0 ? 'surfaceType' : undefined}
                        checked={values.surfaceType === surface}
                        aria-describedby={describe('surfaceType')}
                        onChange={() => update({ surfaceType: surface })}
                      />
                      <span>{formatSurface(surface)}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              {errorText('surfaceType')}

              <label className="rf-confirm">
                <input
                  type="checkbox"
                  data-field="isMeasured"
                  checked={values.isMeasured}
                  aria-invalid={Boolean(errors.isMeasured)}
                  aria-describedby={describe('isMeasured')}
                  onChange={(event) => update({ isMeasured: event.target.checked })}
                />
                <span>I made a hole and measured this myself</span>
              </label>
              {errorText('isMeasured')}
              <p className="rf-hint">
                Not sure how? <Link href="/how-to-measure-ice-thickness/" onClick={closeModal}>How to measure ice</Link>. Your entries stay saved.
              </p>
            </>
          ) : (
            <>
              <h3 ref={heading} tabIndex={-1}>Look right?</h3>
              <dl className="rf-summary">
                <div><dt>Lake</dt><dd><span>{normalizeLakeName(values.lake)}</span><button type="button" onClick={() => goTo(0)}>Edit<span className="sr-only"> lake</span></button></dd></div>
                <div><dt>Ice</dt><dd><span>{values.thickness}&quot;, {formatSurface(values.surfaceType).toLowerCase()}</span><button type="button" onClick={() => goTo(1)}>Edit<span className="sr-only"> ice</span></button></dd></div>
              </dl>

              <fieldset className="rf-fieldset">
                <legend className="rf-label">Anything others should know? <span>Optional</span></legend>
                <div className="rf-chips">
                  {conditions.map((condition) => (
                    <label key={condition}>
                      <input
                        type="checkbox"
                        checked={values.iceQuality.includes(condition)}
                        onChange={() => update({
                          iceQuality: values.iceQuality.includes(condition)
                            ? values.iceQuality.filter((item) => item !== condition)
                            : [...values.iceQuality, condition],
                        })}
                      />
                      <span>{condition}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <label className="rf-label" htmlFor="rf-location">Where on the lake? <span>Optional</span></label>
              <input
                id="rf-location"
                data-field="location"
                aria-invalid={Boolean(errors.location)}
                className="ui-input"
                value={values.location}
                maxLength={200}
                placeholder="West shore, near the boat launch"
                aria-describedby={describe('location')}
                onChange={(event) => update({ location: event.target.value })}
              />
              {errorText('location')}

              <label className="rf-label" htmlFor="rf-notes">Notes <span>Optional</span></label>
              <textarea
                id="rf-notes"
                data-field="notes"
                aria-invalid={Boolean(errors.notes)}
                className="ui-input"
                value={values.notes}
                maxLength={500}
                rows={3}
                placeholder="What you saw: access, cracks, slush"
                aria-describedby={describe('notes')}
                onChange={(event) => update({ notes: event.target.value })}
              />
              {errorText('notes')}
              <p className="rf-hint">
                This describes one spot at one time. It does not tell anyone the ice is safe.
              </p>
            </>
          )}
        </div>

        <footer className="rf-footer">
          {sendError && <p className="rf-error" role="alert">{sendError}</p>}
          <div>
            {sent ? (
              <button type="button" className="ui-button ui-button-quiet" onClick={closeModal}>Done</button>
            ) : (
              <>
                {step > 0 && <button type="button" className="ui-button ui-button-quiet" onClick={() => goTo(step - 1)} disabled={sending}>Back</button>}
                {step < steps.length - 1
                  ? <button type="button" className="ui-button" onClick={next} disabled={locating}>Continue</button>
                  : <button type="button" className="ui-button" onClick={submit} disabled={sending}>{sending ? 'Sending…' : sendError ? 'Try again' : 'Send report'}</button>}
              </>
            )}
          </div>
        </footer>
      </div>
    </Modal>
  );
}
