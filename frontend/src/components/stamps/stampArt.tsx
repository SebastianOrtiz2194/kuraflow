import React from 'react';

/* One stamp for each day of the week, from Monday. They draw with the current colour, on --stamp-paper. */

export const japanStamps: React.ReactNode[] = [
  <React.Fragment key="sun">
    <circle cx="56" cy="45" r="18" fill="currentColor" />
    <path d="M27 55H60M44 65H79" fill="none" stroke="var(--stamp-paper)" strokeWidth="10" />
    <path d="M27 55H60M44 65H79M32 75H60" fill="none" stroke="currentColor" strokeWidth="4" />
  </React.Fragment>,
  <React.Fragment key="lantern">
    <path d="M53 19V25" fill="none" stroke="currentColor" strokeWidth="3.5" />
    <path d="M43 27H63M43 76H63" fill="none" stroke="currentColor" strokeWidth="6" />
    <path d="M41 32Q27 51 41 71H65Q79 51 65 32z" fill="none" stroke="currentColor" strokeWidth="4" />
    <path d="M35 42H71M33 51.5H73M35 61H71" fill="none" stroke="currentColor" strokeWidth="2.6" />
    <path d="M53 79V86" fill="none" stroke="currentColor" strokeWidth="3.5" />
  </React.Fragment>,
  <React.Fragment key="wave">
    <path d="M19 64C30 63 34 51 40 43C48 31 63 27 76 36C67 34 62 37 61 42C67 40 73 43 74 49C68 46 62 48 61 53C60 61 70 65 87 63" fill="none" stroke="currentColor" strokeWidth="4.4" />
    <path d="M23 74q7.5 -7 15 0t15 0t15 0t15 0" fill="none" stroke="currentColor" strokeWidth="3.6" />
  </React.Fragment>,
  <React.Fragment key="pine">
    <ellipse cx="55" cy="31" rx="18" ry="8.5" fill="currentColor" />
    <ellipse cx="37" cy="47" rx="15" ry="7.5" fill="currentColor" />
    <ellipse cx="70" cy="50" rx="14" ry="7" fill="currentColor" />
    <path d="M54 34C50 46 60 56 51 78M53 56L40 50M55 58L68 53" fill="none" stroke="currentColor" strokeWidth="4.2" />
    <path d="M35 80H70" fill="none" stroke="currentColor" strokeWidth="4" />
  </React.Fragment>,
  <React.Fragment key="cat">
    <path d="M33 45L31 25L43 32Q53 29 63 32L75 25L73 45Q75 62 53 63Q31 62 33 45z" fill="none" stroke="currentColor" strokeWidth="4" />
    <path d="M41 47q4 -5 8 0M57 47q4 -5 8 0M50 54q1.5 2.5 3 0q1.5 2.5 3 0" fill="none" stroke="currentColor" strokeWidth="3" />
    <ellipse cx="53" cy="76" rx="13" ry="7.5" fill="currentColor" />
    <path d="M47 76H59" fill="none" stroke="var(--stamp-paper)" strokeWidth="2.4" />
  </React.Fragment>,
  <React.Fragment key="mountain">
    <path d="M20 72L42 38Q47 32 53 32Q59 32 64 38L86 72" fill="none" stroke="currentColor" strokeWidth="4.4" />
    <path d="M35 50L42 56L48 48L54 57L60 48L66 56L71 50" fill="none" stroke="currentColor" strokeWidth="3.8" />
    <path d="M28 80H57M66 80H78" fill="none" stroke="currentColor" strokeWidth="4" />
    <circle cx="77" cy="35" r="6" fill="currentColor" />
  </React.Fragment>,
  <React.Fragment key="gate">
    <path d="M42 77A11 11 0 0 1 64 77z" fill="currentColor" />
    <path d="M26 34Q53 41 80 34" fill="none" stroke="currentColor" strokeWidth="6" />
    <path d="M34 47H72" fill="none" stroke="currentColor" strokeWidth="4.2" />
    <path d="M42 39L39 78M64 39L67 78" fill="none" stroke="currentColor" strokeWidth="4.8" />
  </React.Fragment>,
];

export const sydneyStamps: React.ReactNode[] = [
  <React.Fragment key="southernCross">
    <path d="M53.0 11.5L55.5 18.8L62.8 16.2L58.6 22.7L65.2 26.8L57.5 27.6L58.4 35.3L53.0 29.8L47.6 35.3L48.5 27.6L40.8 26.8L47.4 22.7L43.2 16.2L50.5 18.8z" fill="currentColor" />
    <path d="M29.0 37.5L31.3 44.2L38.0 41.8L34.2 47.8L40.2 51.6L33.1 52.3L34.0 59.4L29.0 54.3L24.0 59.4L24.9 52.3L17.8 51.6L23.8 47.8L20.0 41.8L26.7 44.2z" fill="currentColor" />
    <path d="M76.0 32.0L78.2 38.4L84.6 36.1L80.9 41.9L86.7 45.4L80.0 46.2L80.8 52.9L76.0 48.1L71.2 52.9L72.0 46.2L65.3 45.4L71.1 41.9L67.4 36.1L73.8 38.4z" fill="currentColor" />
    <path d="M53.0 65.5L55.7 73.4L63.6 70.6L59.1 77.6L66.2 82.0L57.9 82.9L58.9 91.2L53.0 85.2L47.1 91.2L48.1 82.9L39.8 82.0L46.9 77.6L42.4 70.6L50.3 73.4z" fill="currentColor" />
    <path d="M66.0 54.5L67.7 58.6L72.2 59.0L68.8 61.9L69.8 66.3L66.0 63.9L62.2 66.3L63.2 61.9L59.8 59.0L64.3 58.6z" fill="currentColor" />
  </React.Fragment>,
  <React.Fragment key="kangaroo">
    <path d="M86 34.5C84 30 79 26.5 74.5 25.5L77 13C72 14 69.5 18 69 23L67 13C62.5 15 62 21 64.5 26C62 29 61.5 33 61 37C57 41 51 43 45 47C35 53 30 61 28.5 69C27 75.5 22 78.5 14.5 77.5C18 84 28 85 34.5 78C36.5 80.5 39 82 42 82.5L38.5 87.5C38 89 39 90 40.5 90H62C62.5 87 59.5 85 54 84.5L56 76.5C62 72 66 65 67 56.5L72 64.5C73 66.5 77 66 76.5 63.5L72.5 52C72.5 48.5 71.5 45 72 42C76 42 82 41 85.5 38.5C87 37.5 87 36 86 34.5z" fill="currentColor" />
    <path d="M44 82C46 74 51 70 56 70" fill="none" stroke="var(--stamp-paper)" strokeWidth="2.2" />
    <circle cx="75" cy="32.5" r="1.7" fill="var(--stamp-paper)" />
  </React.Fragment>,
  <React.Fragment key="operaHouse">
    <path d="M24 66C25 58.3 20.9 53.1 17 52C14 56.2 32 61.1 30 66z" fill="currentColor" />
    <path d="M24.5 66L18 53" fill="none" stroke="var(--stamp-paper)" strokeWidth="2.2" />
    <path d="M29 66C30 41.2 42.5 24.6 59 21C56 34.5 47 50.2 45 66z" fill="currentColor" />
    <path d="M46.5 66Q50 40 60.5 21" fill="none" stroke="var(--stamp-paper)" strokeWidth="2.2" />
    <path d="M46 66C47 47.8 60.0 35.6 77 33C74 42.9 64 54.5 62 66z" fill="currentColor" />
    <path d="M63.5 66Q67 47 78.5 33" fill="none" stroke="var(--stamp-paper)" strokeWidth="2.2" />
    <path d="M63 66C64 55.0 75.2 47.6 90 46C87 52.0 81 59.0 79 66z" fill="currentColor" />
    <path d="M15 68.5H91V74H15z" fill="currentColor" />
    <path d="M22 81.5q7.7 -5 15.5 0t15.5 0t15.5 0t15.5 0" fill="none" stroke="currentColor" strokeWidth="3.4" />
  </React.Fragment>,
  <React.Fragment key="gumLeaves">
    <path d="M80 20C66 22 55 28 49 38" fill="none" stroke="currentColor" strokeWidth="4" />
    <g transform="translate(66 24) rotate(150)">
    <path d="M0 0C11.5 -8.5 32.2 -7.7 46 2C32.2 6.4 11.5 5.9 0 0z" fill="currentColor" />
    <path d="M3 0Q23.0 -1 39 1.2" fill="none" stroke="var(--stamp-paper)" strokeWidth="1.7" />
    </g>
    <g transform="translate(53 33) rotate(102)">
    <path d="M0 0C12.5 -9 35.0 -8.1 50 2C35.0 6.8 12.5 6.3 0 0z" fill="currentColor" />
    <path d="M3 0Q25.0 -1 43 1.2" fill="none" stroke="var(--stamp-paper)" strokeWidth="1.7" />
    </g>
    <g transform="translate(58 28) rotate(58)">
    <path d="M0 0C12.5 -9 35.0 -8.1 50 2C35.0 6.8 12.5 6.3 0 0z" fill="currentColor" />
    <path d="M3 0Q25.0 -1 43 1.2" fill="none" stroke="var(--stamp-paper)" strokeWidth="1.7" />
    </g>
    <path d="M74 22C76 28 78 31 80 33" fill="none" stroke="currentColor" strokeWidth="3" />
    <path d="M74 36L86 31C91 38 87 46 81 46.5S72 42 74 36z" fill="currentColor" />
    <path d="M73 37L86.5 31" fill="none" stroke="currentColor" strokeWidth="3" />
  </React.Fragment>,
  <React.Fragment key="koala">
    <path d="M33 43C22 45 17 35 22 28C27 21 38 23 41 30M73 43C84 45 89 35 84 28C79 21 68 23 65 30" fill="none" stroke="currentColor" strokeWidth="4.2" />
    <path d="M31 50C31 34 40 27 53 27S75 34 75 50S66 76 53 76S31 66 31 50z" fill="none" stroke="currentColor" strokeWidth="4.2" />
    <path d="M46.5 50Q46.5 42 53 42T59.5 50V58Q59.5 64 53 64T46.5 58z" fill="currentColor" />
    <circle cx="41.5" cy="47" r="3" fill="currentColor" />
    <circle cx="64.5" cy="47" r="3" fill="currentColor" />
    <path d="M48 69.5q5 3 10 0" fill="none" stroke="currentColor" strokeWidth="2.6" />
  </React.Fragment>,
  <React.Fragment key="surfboard">
    <g transform="rotate(20 55 46)">
    <path d="M55 8C68 22 71 50 64 76H46C39 50 42 22 55 8z" fill="currentColor" />
    <path d="M55 15V76" fill="none" stroke="var(--stamp-paper)" strokeWidth="2.4" />
    <path d="M42 41H68M42.5 49H67.5" fill="none" stroke="var(--stamp-paper)" strokeWidth="3" />
    </g>
    <path d="M15 80C24 78 27 62 42 60C54 58.5 61 66 59 74C55 69 49 69 47 73C45.5 77 48 80 52 80H91V84H15z" fill="var(--stamp-paper)" />
    <path d="M17 83C26 80 29 66 42 64C52 63 57 68 56 73C52 69.5 46 70 44.5 74.5C43.5 79 47 83 52 83z" fill="currentColor" />
    <path d="M50 83q7 -5 14 0t14 0t9 -1" fill="none" stroke="currentColor" strokeWidth="3.6" />
  </React.Fragment>,
  <React.Fragment key="flatWhite">
    <path d="M26 45H72V58C72 69 65 76 55 76H43C33 76 26 69 26 58z" fill="currentColor" />
    <path d="M73 50H77C84 50 84 64 76 64H71" fill="none" stroke="currentColor" strokeWidth="4.4" />
    <path d="M24 82.5H75" fill="none" stroke="currentColor" strokeWidth="4.6" />
    <path d="M40 37C35 31 45 27 40 19M56 37C51 31 61 27 56 19" fill="none" stroke="currentColor" strokeWidth="3.6" />
    <path d="M36 58q6 -5 12 0t12 0" fill="none" stroke="var(--stamp-paper)" strokeWidth="2.8" />
  </React.Fragment>,
];

/** A day that a streak freeze saved. */
export const snowStamp = (
  <>
    {[0, 60, 120, 180, 240, 300].map(angle => (
      <path
        key={angle}
        d="M53 53V22M53 33L45 26M53 33L61 26M53 42L47 37M53 42L59 37"
        transform={`rotate(${angle} 53 53)`}
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
      />
    ))}
  </>
);

/** A day off: the cat slept in. */
export const sleepingCat = (
  <>
    <path d="M17 67Q16 47 34 41Q52 33 72 40Q92 48 90 68Q88 80 72 80H34Q18 80 17 67z" fill="currentColor" />
    <path d="M18 58L19 40L30 47Q36 45 41 47L52 41L53 60z" fill="currentColor" />
    <path d="M56 50Q60 66 46 74M82 72Q66 82 52 74" fill="none" stroke="var(--stamp-paper)" strokeWidth="3.4" />
    <path d="M24 60q4 4 8 0M39 60q4 4 8 0" fill="none" stroke="var(--stamp-paper)" strokeWidth="3" />
    <path d="M62 28H72L62 38H72M78 14H86L78 22H86" fill="none" stroke="currentColor" strokeWidth="3.4" />
  </>
);
