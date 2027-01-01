export const dnrThicknessUrl = 'https://www.dnr.state.mn.us/safety/ice/thickness.html';
export const dnrMeasureUrl = 'https://www.dnr.state.mn.us/safety/ice/check-ice-thickness.html';
export const dnrIceTypesUrl = 'https://www.dnr.state.mn.us/safety/ice/ice-formations-conditions.html';
export const dnrSurvivalUrl = 'https://www.dnr.state.mn.us/safety/ice/survival.html';
export const dnrIceInUrl = 'https://www.dnr.state.mn.us/ice_in/index.html';

/** Minnesota DNR general guidelines for new, clear ice only. Checked 2027-01-01. */
export const dnrClearIce = [
  { inches: 'Under 4', use: 'Stay off' },
  { inches: '4', use: 'Ice fishing or other activities on foot' },
  { inches: '5 to 7', use: 'Snowmobile or small ATV' },
  { inches: '7 to 8', use: 'Side-by-side ATV' },
  { inches: '9 to 10', use: 'Small car or SUV' },
  { inches: '11 to 12', use: 'Medium SUV or small truck' },
  { inches: '13', use: 'Medium truck' },
  { inches: '16 to 17', use: 'Heavy-duty truck' },
  { inches: '20 or more', use: 'Heavy-duty truck with wheelhouse shelter' },
];

/** The DNR says to double the guidelines on white ice. */
export const doubled = (inches: string) => inches === 'Under 4' ? 'Under 8' : inches.replace(/\d+/g, (value) => String(Number(value) * 2));
