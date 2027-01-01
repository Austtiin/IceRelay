'use client';

import { useEffect, useState } from 'react';
import { api, type ReportInsights, type SourceReport, type WeatherForecast } from '../../lib/api';
import type { Lake } from '../../lib/lakes';
import { describeAge, findLake } from '../../lib/reports';

const dateTime = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

/** Extra context only: the page stays complete when it is missing, so failures show nothing. */
function useOptional<T>(load: () => Promise<T>, key: string) {
  const [result, setResult] = useState<{ key: string; value: T } | null>(null);
  useEffect(() => {
    let current = true;
    load().then((value) => { if (current) setResult({ key, value }); }, () => {});
    return () => { current = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- key stands for everything load uses
  }, [key]);
  return result?.key === key ? result.value : null;
}

const reading = (report: SourceReport) => (
  <>{report.Thickness}&quot; {report.IsMeasured ? 'measured' : 'estimated'}, {dateTime.format(new Date(report.CreatedAt))} ({describeAge(report.CreatedAt).label.toLowerCase()})</>
);

export function LakeInsights({ lake, name }: { lake: Lake; name: string }) {
  const insights = useOptional<ReportInsights>(() => api.getInsights(lake.bounds), lake.slug);
  if (!insights) return null;
  // The API looks at a rectangle, which can include neighboring water.
  const differing = insights.DifferingReports.filter(({ First }) =>
    findLake(First.LakeName ?? '', lake.latitude, lake.longitude)?.slug === lake.slug);
  // One winter has nothing to compare with.
  const seasons = insights.Seasons.length > 1 ? insights.Seasons : [];
  if (!differing.length && !seasons.length) return null;

  return (
    <section aria-labelledby="lake-insights">
      <h2 id="lake-insights">Comparing readings</h2>
      {differing.length > 0 && (
        <div className="ui-summary">
          <h3>Some recent readings disagree</h3>
          <ul>
            {differing.map(({ First, Second, DifferenceInches, DistanceKm }) => (
              <li key={`${First.Id}-${Second.Id}`}>
                {reading(First)} and {reading(Second)}. That is {DifferenceInches}&quot; apart, {(DistanceKm * 0.621).toFixed(1)} miles from each other.
              </li>
            ))}
          </ul>
          <p>Ice can really vary this much over a short distance, or one reading may be wrong. Plan for the thinner one and measure.</p>
        </div>
      )}
      {seasons.length > 0 && (
        <div className="ui-table">
          <table>
            <caption>Measured readings in a rectangle around {name}, by winter</caption>
            <thead><tr><th scope="col">Winter</th><th scope="col">Readings</th><th scope="col">Thinnest</th><th scope="col">Thickest</th></tr></thead>
            <tbody>
              {seasons.map((season) => (
                <tr key={season.Season}>
                  <th scope="row">{season.Season}</th>
                  <td>{season.MeasuredReports}</td>
                  <td>{season.MinThickness}&quot;</td>
                  <td>{season.MaxThickness}&quot;</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="ui-note">Compared automatically from the community reports on this page and in past winters. {insights.Limitations.join(' ')}</p>
    </section>
  );
}

export function LakeWeather({ lake, name }: { lake: Lake; name: string }) {
  const forecast = useOptional<WeatherForecast>(() => api.getWeather(lake.latitude, lake.longitude), lake.slug);
  if (!forecast?.Periods.length) return null;
  return (
    <section aria-labelledby="lake-weather">
      <h2 id="lake-weather">Weather forecast</h2>
      <div className="ui-table">
        <table>
          <caption>Next forecasts near the middle of {name}</caption>
          <thead><tr><th scope="col">When</th><th scope="col">Temperature</th><th scope="col">Wind</th><th scope="col">Sky</th></tr></thead>
          <tbody>
            {forecast.Periods.slice(0, 4).map((period) => (
              <tr key={period.StartTime}>
                <th scope="row">{period.Name}</th>
                <td>{period.Temperature}°{period.TemperatureUnit}</td>
                <td>{period.WindDirection} {period.WindSpeed}</td>
                <td>{period.ShortForecast}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="ui-note">Source: <a href={forecast.SourceUrl}>{forecast.Source}</a>, updated {dateTime.format(new Date(forecast.UpdatedAt))}. {forecast.Limitation}</p>
    </section>
  );
}
