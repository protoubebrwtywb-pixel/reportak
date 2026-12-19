import {fmt,rowLengths,cycles} from './physics.js'
export const title='The Simple Pendulum'
export const guideTitle='دليل فهم ومناقشة تقرير البندول البسيط'
export const defaults={university:'جامعة القاسم الخضراء',college:'كلية العلوم',department:'قسم علوم الحياة'}
const institutions=['Al-Qasim Green University','College of Science','Department of Biology']
export const stages=['First','Second','Third','Fourth','Fifth','Sixth']
export const academic=info=>Object.keys(defaults).map((key,i)=>!info[key]||info[key]===defaults[key]?institutions[i]:info[key])
export const sectionNames={
 intro:['Introduction','المقدمة'],purpose:['Purpose','الهدف'],tools:['Apparatus','الأدوات'],
 theory:['Theory','النظرية'],procedure:['Procedure','خطوات العمل'],readings:['Readings and Calculations','القراءات والحسابات'],
 graph:['Graph','الرسم البياني'],discussion:['Discussion','المناقشة'],conclusion:['Conclusion','الاستنتاج'],refs:['References','المراجع']
}
export function order(d){
  return [...(d.order&1?['purpose','intro']:['intro','purpose']),...(d.order&2?['theory','tools']:['tools','theory']),'procedure','readings','graph','discussion','conclusion','refs']
}
export const math=value=>({math:value})
export const sub=value=>({sub:value})
export const modeText=(data,training)=>training?'Practice data only':data?'Laboratory measurements':'Blank worksheet'
export const resultText=a=>fmt(a.avg)+' ± '+fmt(a.sd)+' cm/s²'
export function worked(a){
  const r=a.rows[0],t=Number(r.t.toFixed(5))
  return [
    't avg = ('+r.a+' + '+r.b+') / 2 = '+t+' s',
    'T = '+t+' / '+a.cycles+' ≈ '+fmt(r.T,6)+' s',
    'T² ≈ '+fmt(r.q,6)+' s²',
    'g = 4π² × '+r.L+' / T² ≈ '+fmt(r.g)+' cm/s²'
  ]
}
export const slopeText=a=>'m ≈ '+fmt(a.m,6)+' s²/cm'+(a.bySlope?'     g ≈ '+fmt(a.bySlope)+' cm/s²':'')
export function content(d,a,training,blank,count=a?.cycles??cycles){
  const ls=rowLengths(a,blank), n=ls.length
  const pick=(i,...items)=>items[d.words[i]]
  const positive=a?.bySlope!=null
  const consistent=positive&&a.r2>=0.98
  const context=training?'In the practice data, ':'In these readings, '
  return {
    intro:[pick(0,
      'A small mass suspended from a fixed point swings about its equilibrium position. The time for one complete return to the same position and direction is the period.',
      'When a suspended bob is released to one side, gravity draws it back towards the vertical. Its repeated motion provides a way to measure the local acceleration of free fall.',
      'A simple pendulum models a compact bob on a light, inextensible string. Its oscillations link a measurable length and time to the strength of local gravity.')],
    purpose:[pick(1,
      'Determine the acceleration of free fall, g, from the periods of a simple pendulum at the recorded lengths.',
      'Estimate local gravitational acceleration from individual periods and from the slope of T² against length.',
      'Measure g using a simple pendulum and examine how the square of the period varies with length.')],
    tools:[{apparatus:[
      'Metal bob with a hook or central hole and cotton thread long enough for the selected lengths.',
      'Rigid stand and clamp with two small plates to hold the thread.',
      'Metre rule, stopwatch and paper with a vertical reference mark.'
    ]}],
    theory:[pick(2,
      'For a small angular displacement, the restoring force along the arc is approximately proportional to displacement and directed towards equilibrium.',
      'At small angles the sine of the angle is nearly the angle in radians. With negligible air drag and pivot friction, the motion is approximately simple harmonic.',
      'The small-angle model treats the bob as a point mass. It neglects air resistance and assumes a fixed pivot and a string of negligible mass.'),
      math('T = 2π √(L / g)       T² = (4π² / g) L       g = 4π²L / T²'),
      'L is measured from the pivot to the centre of the bob in cm. T is the period in seconds and g is expressed in cm/s².'],
    procedure:[
      '1. Tie the cotton to the bob and secure it in the clamp. Set the pivot-to-centre length to '+ls[0]+' cm with the metre rule.',
      '2. Place the marked paper behind the bob. Look straight at it so that the stationary bob hides the vertical line.',
      pick(3,'3. Displace the bob by about 10° and release it without a push. Start timing at a crossing of the mark.',
        '3. Release the bob gently from about 10° to the vertical. Start the stopwatch as the bob passes the mark.',
        '3. Draw the bob aside through a small angle of about 10°. Let go without pushing and start at the marked crossing.'),
      '4. Count '+count+' complete oscillation'+(count===1?'':'s')+'. Stop at the mark in the starting direction. Repeat and record both times.',
      '5. Check the length for each row in the table. Adjust the thread as needed and repeat both trials at each new setting.'],
    readings:[training?'Practice data only. These times are for calculation exercises.':a?
      'Complete oscillations per trial: '+count+'. Calculations use unrounded values.':
      'No times supplied. Enter two times at each length. Complete oscillations per trial: '+count+'.',
      {table:true,ls,count},math('t avg = (t₁ + t₂) / 2       T = t avg / '+count+'       g = 4π²L / T²')],
    calculation:[sub(a?'Calculation at L = '+ls[0]+' cm':'How to process each row'),
      ...(a?worked(a).map(math):['Average the two times, divide by '+count+' and square the period. Divide 4π²L by this square to find the acceleration at that length. Keep the full precision until the end.']),
      ...(a?['Individual g values in row order (cm/s²): '+a.rows.map(r=>fmt(r.g)).join(', ')+'.']:[]),
      sub('Mean and spread of the estimates'),
      math('G = Σgᵢ / n       V = Σ(gᵢ − G)² / n       S = √V       n = '+n),
      'Each g value is one estimate. G is their mean, V is the variance of the estimates and S is their standard deviation.',
      ...(a?[math('V ≈ '+fmt(a.variance,4)+' (cm/s²)²       S ≈ '+fmt(a.sd)+' cm/s²'),math('G ± S = '+resultText(a))]:[math('Final result = G ± S   (cm/s²)')])],
    graph:[pick(4,
      'Plot T² vertically against L horizontally. The slope is the rise in T² divided by the change in length.',
      'Use L on the horizontal axis and T² on the vertical axis. The small-angle model predicts a straight line.',
      'The theoretical plot of squared period against length is a straight line through the origin.'),
      {graph:true,ls}, math('m = ΔT² / ΔL = AB / BC       g = 4π² / m = 4π² BC / AB'),
      ...(a?[a.m===null?'A fitted slope requires at least two distinct lengths. Only measured points are shown.':positive?'The red line is the least-squares fit with a free intercept. For two points A and C on the line, divide their vertical separation by their horizontal separation.':
      'The fitted slope is non-positive. A physical estimate of g cannot be obtained from this slope. Recheck lengths and timing.',
      ...(a.m===null?[]:[math(slopeText(a))])]:['Choose two widely separated points C and A on the best-fit line. B lies below A at the height of C. AB is the rise and BC is the run.'])],
    discussion:[sub('Does the weight of the bob affect g?'),
      pick(5,'No. The mass cancels in the ideal equation of motion. At a given location the free-fall acceleration is independent of bob weight.',
      'No. Increasing the mass increases both the restoring force and inertia in the same proportion. The local value of g is unchanged.',
      'The local gravitational acceleration does not depend on the weight of the bob. The ideal period also contains no mass term.'),
      sub('How does displacement affect the period?'),
      pick(6,'Small amplitudes give nearly the same period. At larger amplitudes the period increases because the small-angle approximation loses accuracy.',
      'For a small initial angle, T is nearly independent of amplitude. A larger release angle gives a longer period than the small-angle formula predicts.',
      'The amplitude has little effect near equilibrium. At large angles the restoring force is weaker than the linear approximation predicts, so T increases.'),
      sub('How are length and period related?'),
      pick(7,'At fixed g, T varies as the square root of L and T² is directly proportional to L.',
      'Multiplying L by four doubles T. Squaring the period therefore gives a quantity proportional to length at fixed g.',
      'At the same location and small amplitude, a longer pendulum has a longer period. Doubling L multiplies T by √2.')],
    errors:[sub('Sources of error'),
      d.explain?'Starting late or stopping early reduces the measured period and raises the calculated g. Measuring to the bottom of the bob overestimates L and also raises g.':
      'Reaction time, parallax and an incorrect reference point for L can change the result. Use the same crossing direction to start and stop the timer.'],
    conclusion:[a?context+'the mean and standard deviation give '+resultText(a)+'. '+
      (a.m===null?'Use at least two distinct lengths to obtain a slope.':positive?'The fit gives '+fmt(a.bySlope)+' cm/s². '+(new Set(ls).size===2?'Two distinct lengths alone cannot test linearity.':consistent?'The observed trend is close to linear.':'The scatter about the line warrants a check of the readings.'):'The slope does not support a physical value of g. The observations should be checked.'):
      'The expected relationship is T² proportional to L at small amplitudes. Numerical conclusions require measured times for the selected lengths.'],
    refs:['Medical Physics Laboratory, First Class, Second Course. College of Pharmacy, Mustansiriyah University, pp. 2–5.',
      ...(training?['Classroom worksheet, simple pendulum. Practice calculations.']:[])]
  }
}

// Optional explanatory steps use only space left after the core material fits.
export const enrichment={
  tools:[
    sub('Reference points'),
    'The clamp defines the upper end of the measured length. At the lower end, include the radius of the bob if the metre rule reaches only its upper surface.',
    'A mark behind the resting bob provides a fixed reference for the observer. Counting crossings in one direction distinguishes full oscillations from half oscillations.'
  ],
  theory:[
    sub('From the period to the straight line'),
    'Squaring the period removes the square root. At the same location, the factor multiplying length is constant. Dividing the squared period by the length therefore gives the predicted gradient.',
    math('T² / L = 4π² / g       (s²/cm)'),
    'If L is expressed in centimetres, divide the resulting acceleration by 100 to express it in metres per second squared.'
  ],
  procedure:[
    sub('Timing check'),
    'Start the count at zero. The first return across the line in the opposite direction marks only half a cycle. A complete cycle ends on the next crossing in the original direction.',
    'Keep the release angle small at every length and sight the scale at eye level. A shift of the thread in the clamp changes the effective length.'
  ],
  discussion:[
    sub('Why time several oscillations?'),
    'The reaction delay occurs at the start and stop of the entire interval. Dividing that interval by the number of cycles reduces the effect of a given timing error on the period of one oscillation.'
  ]
}
