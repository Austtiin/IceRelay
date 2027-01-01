import { dnrClearIce, dnrThicknessUrl, doubled } from '../../lib/thickness';

export default function ThicknessTable() {
  return (
    <figure className="ui-table">
      <table>
        <caption>Minnesota DNR general ice thickness guidelines, in inches</caption>
        <thead><tr><th scope="col">Activity</th><th scope="col">New, clear ice</th><th scope="col">White ice (doubled)</th></tr></thead>
        <tbody>
          {dnrClearIce.map(({ inches, use }) => (
            <tr key={use}><th scope="row">{use}</th><td>{inches}</td><td>{doubled(inches)}</td></tr>
          ))}
        </tbody>
      </table>
      <figcaption>
        Source: <a href={dnrThicknessUrl}>Minnesota DNR</a>, checked January 1, 2027. The white ice column applies the DNR&apos;s advice to double the clear ice figures.
        These are general guidelines, not a promise that any ice will hold.
      </figcaption>
    </figure>
  );
}
